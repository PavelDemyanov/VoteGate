import type { Express } from "express";
import { createServer, type Server } from "http";
import { setupAuth } from "./auth";
import { storage } from "./storage";
import { votingDataSchema, insertPollSchema } from "@shared/schema";
import { AuditLogger, AUDIT_ACTIONS } from "./audit";
import { z } from "zod";

// Schema for access code lookup
const accessCodeLookupSchema = z.object({
  accessCode: z.string()
    .min(1, "Код доступа обязателен")
    .regex(/^[A-Z0-9]{4}-[A-Z0-9]{4}$/, "Неверный формат кода доступа (ожидается XXXX-XXXX)")
    .transform((code) => code.toUpperCase()),
});

export function registerRoutes(app: Express): Server {
  // Setup authentication routes
  setupAuth(app);

  // Middleware to check admin role
  const requireAdmin = (req: any, res: any, next: any) => {
    if (!req.isAuthenticated() || req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Admin access required' });
    }
    next();
  };

  // Public routes

  // Get active polls for public voting
  app.get("/api/polls/active", async (req, res) => {
    try {
      const polls = await storage.getPolls();
      const now = new Date();
      const activePolls = polls.filter(poll => 
        poll.isActive && 
        now >= new Date(poll.startAt) && 
        now <= new Date(poll.endAt)
      );
      res.json(activePolls);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch active polls" });
    }
  });

  // Get poll details with options
  app.get("/api/polls/:id/details", async (req, res) => {
    try {
      const poll = await storage.getPoll(req.params.id);
      if (!poll) {
        return res.status(404).json({ message: "Poll not found" });
      }

      const options = await storage.getPollOptions(poll.id);
      res.json({ ...poll, options });
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch poll details" });
    }
  });

  // Submit vote
  app.post("/api/polls/:id/vote", async (req, res) => {
    try {
      const pollId = req.params.id;
      const poll = await storage.getPoll(pollId);
      
      if (!poll) {
        return res.status(404).json({ message: "Poll not found" });
      }

      // Check if poll is active and within time range
      const now = new Date();
      if (!poll.isActive || now < new Date(poll.startAt) || now > new Date(poll.endAt)) {
        return res.status(400).json({ message: "Voting period has ended or poll is inactive" });
      }

      // Validate input data
      const validatedData = votingDataSchema.parse(req.body);
      
      const ballotIds: string[] = [];
      // Generate single access code for all ballots of this voter  
      const generateAccessCode = () => {
        const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
        let result = '';
        for (let i = 0; i < 8; i++) {
          result += chars.charAt(Math.floor(Math.random() * chars.length));
        }
        return result.substring(0, 4) + '-' + result.substring(4, 8);
      };
      const sharedAccessCode = generateAccessCode();

      // Validate all parking spaces first before creating any ballots
      for (const parkingSpace of validatedData.parkingSpaces) {
        // Check if parking space is allowed
        const isAllowed = poll.allowedSpaces.includes(parkingSpace) || 
          poll.allowedRanges.some(range => parkingSpace >= range.from && parkingSpace <= range.to);
        
        if (!isAllowed) {
          return res.status(400).json({ 
            message: `Parking space ${parkingSpace} is not allowed for this poll` 
          });
        }

        // Check if already voted for this parking space
        const existingBallot = await storage.getBallotByParkingSpace(pollId, parkingSpace);
        if (existingBallot) {
          return res.status(400).json({ 
            message: `Vote already submitted for parking space ${parkingSpace}` 
          });
        }
      }

      // Create ballots for each parking space (all validations passed)
      for (const parkingSpace of validatedData.parkingSpaces) {
        // Create ballot with shared access code
        const ballot = await storage.createBallot({
          pollId,
          lastName: validatedData.lastName,
          firstName: validatedData.firstName,
          middleName: validatedData.middleName,
          phone: validatedData.phone,
          parkingSpace,
          isPublic: validatedData.isPublic,
        }, sharedAccessCode);

        ballotIds.push(ballot.id);

        // Create ballot choices
        for (const optionId of validatedData.selectedOptions) {
          await storage.createBallotChoice({
            ballotId: ballot.id,
            optionId,
          });
        }
      }

      // Return the shared access code for all ballots from this voter
      res.json({ 
        message: "Vote submitted successfully", 
        ballotIds,
        ballotCount: ballotIds.length,
        accessCode: sharedAccessCode
      });
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ 
          message: "Validation error", 
          errors: error.errors 
        });
      }
      res.status(500).json({ message: "Failed to submit vote" });
    }
  });

  // Results lookup endpoints

  // Check phone and get personal results
  app.post("/api/polls/:id/code-lookup", async (req, res) => {
    try {
      const pollId = req.params.id;
      const poll = await storage.getPoll(pollId);
      
      if (!poll) {
        return res.status(404).json({ message: "Poll not found" });
      }

      // Validate access code
      const validatedData = accessCodeLookupSchema.parse(req.body);
      
      // Check if access code has any ballots
      const userBallots = await storage.getBallotsByAccessCode(validatedData.accessCode);
      
      // Filter ballots for the specific poll
      const pollBallots = userBallots.filter(ballot => ballot.pollId === pollId);
      
      if (pollBallots.length === 0) {
        return res.status(404).json({ 
          message: "Код доступа не найден или не относится к данному голосованию" 
        });
      }

      // Return personal ballots with choices
      res.json({
        message: "Результаты найдены",
        ballots: pollBallots
      });
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ 
          message: "Validation error", 
          errors: error.errors 
        });
      }
      res.status(500).json({ message: "Failed to lookup results" });
    }
  });

  // Get public results with privacy masking
  app.get("/api/polls/:id/public-results", async (req, res) => {
    try {
      const pollId = req.params.id;
      const poll = await storage.getPoll(pollId);
      
      if (!poll) {
        return res.status(404).json({ message: "Poll not found" });
      }

      // Get public results with masking
      const results = await storage.getPublicResults(pollId);
      
      res.json(results);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch public results" });
    }
  });

  // Admin routes

  // Get all polls (admin)
  app.get("/api/admin/polls", requireAdmin, async (req, res) => {
    try {
      const polls = await storage.getPolls();
      const pollsWithStats = await Promise.all(
        polls.map(async (poll) => {
          const ballots = await storage.getBallots(poll.id);
          return {
            ...poll,
            ballotCount: ballots.length,
          };
        })
      );
      res.json(pollsWithStats);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch polls" });
    }
  });

  // Create poll (admin)
  app.post("/api/admin/polls", requireAdmin, async (req, res) => {
    try {
      const validatedData = insertPollSchema.parse(req.body);
      
      // Extract options from validated data to handle separately
      const { options, ...pollData } = validatedData as any;
      
      // Create the poll first
      const poll = await storage.createPoll(pollData);
      
      // Create poll options if provided
      if (options && Array.isArray(options)) {
        await storage.updatePollOptions(poll.id, options);
      }
      
      // Log the poll creation
      await AuditLogger.logPollAction(
        req.user!.id,
        'create',
        poll.id,
        undefined,
        validatedData,
        req
      );
      
      res.json(poll);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ 
          message: "Validation error", 
          errors: error.errors 
        });
      }
      res.status(500).json({ message: "Failed to create poll" });
    }
  });

  // Update poll (admin)
  app.put("/api/admin/polls/:id", requireAdmin, async (req, res) => {
    try {
      const pollId = req.params.id;
      const updates = insertPollSchema.partial().parse(req.body);
      
      // Get old values for audit
      const oldPoll = await storage.getPoll(pollId);
      
      // Extract options from updates to handle separately
      const { options, ...pollUpdates } = updates as any;
      
      // Update main poll fields
      const poll = await storage.updatePoll(pollId, pollUpdates);
      
      // Update poll options if provided
      if (options && Array.isArray(options)) {
        await storage.updatePollOptions(pollId, options);
      }
      
      // Log the poll update
      await AuditLogger.logPollAction(
        req.user!.id,
        'update',
        poll.id,
        oldPoll,
        updates,
        req
      );
      
      res.json(poll);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ 
          message: "Validation error", 
          errors: error.errors 
        });
      }
      res.status(500).json({ message: "Failed to update poll" });
    }
  });

  // Delete poll (admin)
  app.delete("/api/admin/polls/:id", requireAdmin, async (req, res) => {
    try {
      const pollId = req.params.id;
      
      // Get poll data for audit before deletion
      const poll = await storage.getPoll(pollId);
      if (!poll) {
        return res.status(404).json({ message: "Poll not found" });
      }

      // Get poll statistics before deletion
      const ballots = await storage.getBallots(pollId);
      const options = await storage.getPollOptions(pollId);
      
      // Delete poll (cascades to options, ballots, and ballot choices)
      await storage.deletePoll(pollId);
      
      // Log the poll deletion
      await AuditLogger.logPollAction(
        req.user!.id,
        'delete',
        poll.id,
        poll,
        undefined,
        req
      );

      // Log summary of what was deleted
      await AuditLogger.logSystemAction(
        req.user!.id,
        'delete_poll_cascade',
        { 
          pollId: poll.id, 
          pollTitle: poll.title,
          ballotsDeleted: ballots.length,
          optionsDeleted: options.length 
        },
        req
      );
      
      res.json({ 
        message: "Poll deleted successfully",
        deletedItems: {
          poll: 1,
          options: options.length,
          ballots: ballots.length
        }
      });
    } catch (error) {
      res.status(500).json({ message: "Failed to delete poll" });
    }
  });

  // Get poll options (admin)
  app.get("/api/admin/polls/:id/options", requireAdmin, async (req, res) => {
    try {
      const options = await storage.getPollOptions(req.params.id);
      res.json(options);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch poll options" });
    }
  });

  // Create poll option (admin)
  app.post("/api/admin/polls/:id/options", requireAdmin, async (req, res) => {
    try {
      const optionData = {
        ...req.body,
        pollId: req.params.id,
      };
      const option = await storage.createPollOption(optionData);
      
      // Log the poll option creation using validated data
      await AuditLogger.logPollOptionAction(
        req.user.id,
        'create',
        option.id,
        undefined,
        option, // Use validated data returned from storage
        req
      );
      
      res.json(option);
    } catch (error) {
      res.status(500).json({ message: "Failed to create poll option" });
    }
  });

  // Get available parking spaces for voting
  app.get("/api/polls/:id/available-spaces", async (req, res) => {
    try {
      const poll = await storage.getPoll(req.params.id);
      if (!poll) {
        return res.status(404).json({ message: "Poll not found" });
      }

      // Get all spaces that are allowed for this poll
      const allowedSpaces: number[] = [];
      
      // Add individual allowed spaces
      allowedSpaces.push(...poll.allowedSpaces);
      
      // Add spaces from ranges
      poll.allowedRanges.forEach(range => {
        for (let i = range.from; i <= range.to; i++) {
          if (!allowedSpaces.includes(i)) {
            allowedSpaces.push(i);
          }
        }
      });

      // Get already voted spaces
      const votedSpaces = await storage.getVotedSpaces(req.params.id);
      
      // Filter out already voted spaces
      const availableSpaces = allowedSpaces.filter(space => !votedSpaces.includes(space));
      
      res.json({ availableSpaces: availableSpaces.sort((a, b) => a - b) });
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch available spaces" });
    }
  });

  // Get poll results (admin)
  app.get("/api/admin/polls/:id/results", requireAdmin, async (req, res) => {
    try {
      const results = await storage.getPollResults(req.params.id);
      const ballots = await storage.getBallots(req.params.id);
      
      const detailedBallots = await Promise.all(
        ballots.map(async (ballot) => {
          const choices = await storage.getBallotChoices(ballot.id);
          return {
            ...ballot,
            choices,
          };
        })
      );

      // Log access to sensitive poll results
      await AuditLogger.logSystemAction(
        req.user.id,
        AUDIT_ACTIONS.SYSTEM.EXPORT_RESULTS,
        { pollId: req.params.id, resultsCount: detailedBallots.length },
        req
      );

      res.json({
        ...results,
        ballots: detailedBallots,
      });
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch poll results" });
    }
  });

  // Audit log routes (admin)
  
  // Get audit logs (admin)
  app.get("/api/admin/audit-logs", requireAdmin, async (req, res) => {
    try {
      const limit = parseInt(req.query.limit as string) || 50;
      const offset = parseInt(req.query.offset as string) || 0;
      const entityType = req.query.entityType as string;
      const entityId = req.query.entityId as string;
      const userId = req.query.userId as string;
      
      let auditLogs;
      
      // Use database-level filtering for all requests
      auditLogs = await storage.getAuditLogsByFilters({
        entityType,
        entityId,
        userId,
        limit,
        offset,
      });
      
      // Log access to audit trail
      await AuditLogger.logSystemAction(
        req.user.id,
        AUDIT_ACTIONS.SYSTEM.VIEW_AUDIT_LOG,
        { limit, offset, entityType, entityId, userId, recordsReturned: auditLogs.length },
        req
      );
      
      res.json(auditLogs);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch audit logs" });
    }
  });

  // Get audit logs for specific entity (admin)
  app.get("/api/admin/audit-logs/entity/:entityType/:entityId", requireAdmin, async (req, res) => {
    try {
      const { entityType, entityId } = req.params;
      const auditLogs = await storage.getAuditLogsByEntity(entityType, entityId);
      
      // Log access to specific entity audit trail
      await AuditLogger.logSystemAction(
        req.user.id,
        'view_entity_audit_log',
        { entityType, entityId, recordsReturned: auditLogs.length },
        req
      );
      
      res.json(auditLogs);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch entity audit logs" });
    }
  });

  // Get audit logs for specific user (admin)
  app.get("/api/admin/audit-logs/user/:userId", requireAdmin, async (req, res) => {
    try {
      const userId = req.params.userId;
      const limit = parseInt(req.query.limit as string) || 50;
      const auditLogs = await storage.getAuditLogsByUser(userId, limit);
      
      // Log access to user audit trail
      await AuditLogger.logSystemAction(
        req.user.id,
        'view_user_audit_log',
        { targetUserId: userId, recordsReturned: auditLogs.length },
        req
      );
      
      res.json(auditLogs);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch user audit logs" });
    }
  });

  // Get audit system health status (admin)
  app.get("/api/admin/audit-health", requireAdmin, async (req, res) => {
    try {
      const healthStatus = AuditLogger.getAuditHealthStatus();
      
      res.json({
        ...healthStatus,
        status: healthStatus.isHealthy ? 'healthy' : 'degraded',
        timestamp: new Date().toISOString(),
      });
    } catch (error) {
      res.status(500).json({ 
        message: "Failed to fetch audit health status",
        status: 'unknown',
        isHealthy: false,
        failureCount: -1,
        lastFailureTime: null,
        timestamp: new Date().toISOString(),
      });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
