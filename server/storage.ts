import { 
  polls, 
  pollOptions, 
  ballots, 
  ballotChoices,
  users,
  auditLog,
  type User, 
  type InsertUser,
  type Poll,
  type InsertPoll,
  type PollOption,
  type InsertPollOption,
  type Ballot,
  type InsertBallot,
  type BallotChoice,
  type InsertBallotChoice,
  type AuditLog,
  type InsertAuditLog,
} from "@shared/schema";
import { db } from "./db";
import { eq, and, desc, asc, inArray } from "drizzle-orm";
import session from "express-session";
import connectPg from "connect-pg-simple";
import { pool } from "./db";
import { sql } from "drizzle-orm";

const PostgresSessionStore = connectPg(session);

export interface IStorage {
  // User methods
  getUser(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  
  // Poll methods
  getPolls(): Promise<Poll[]>;
  getPoll(id: string): Promise<Poll | undefined>;
  createPoll(poll: InsertPoll): Promise<Poll>;
  updatePoll(id: string, poll: Partial<InsertPoll>): Promise<Poll>;
  deletePoll(id: string): Promise<void>;
  
  // Poll options methods
  getPollOptions(pollId: string): Promise<PollOption[]>;
  createPollOption(option: InsertPollOption): Promise<PollOption>;
  updatePollOption(id: string, option: Partial<InsertPollOption>): Promise<PollOption>;
  deletePollOption(id: string): Promise<void>;
  
  // Ballot methods
  getBallots(pollId: string): Promise<Ballot[]>;
  getBallotByParkingSpace(pollId: string, parkingSpace: number): Promise<Ballot | undefined>;
  getVotedSpaces(pollId: string): Promise<number[]>;
  createBallot(ballot: InsertBallot): Promise<Ballot>;
  
  // Ballot choice methods
  createBallotChoice(choice: InsertBallotChoice): Promise<BallotChoice>;
  getBallotChoices(ballotId: string): Promise<BallotChoice[]>;
  
  // Results methods
  getPollResults(pollId: string): Promise<{
    totalBallots: number;
    optionCounts: Array<{ optionId: string; count: number; text: string }>;
  }>;
  
  // Public results methods
  getBallotsByAccessCode(accessCode: string): Promise<Array<Ballot & { choices: Array<BallotChoice & { optionText: string }> }>>;
  getPublicResults(pollId: string): Promise<{
    totalBallots: number;
    optionCounts: Array<{ optionId: string; count: number; text: string }>;
    ballotDetails: Array<{
      id: string;
      lastName: string;
      firstName: string; 
      middleName: string | null;
      phone: string;
      parkingSpace: number;
      isPublic: boolean;
      choices: Array<{ optionId: string; optionText: string }>;
    }>;
  }>;
  
  // Audit log methods
  createAuditLog(audit: InsertAuditLog): Promise<AuditLog>;
  getAuditLogs(limit?: number, offset?: number): Promise<AuditLog[]>;
  getAuditLogsByUser(userId: string, limit?: number): Promise<AuditLog[]>;
  getAuditLogsByEntity(entityType: string, entityId: string): Promise<AuditLog[]>;
  getAuditLogsByFilters(filters: {
    entityType?: string;
    entityId?: string;
    userId?: string;
    limit?: number;
    offset?: number;
  }): Promise<AuditLog[]>;
  
  sessionStore: any;
}

export class DatabaseStorage implements IStorage {
  sessionStore: any;

  constructor() {
    this.sessionStore = new PostgresSessionStore({ 
      pool, 
      createTableIfMissing: true 
    });
  }

  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user || undefined;
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.username, username));
    return user || undefined;
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const [user] = await db
      .insert(users)
      .values(insertUser)
      .returning();
    return user;
  }

  async getPolls(): Promise<Poll[]> {
    return await db.select().from(polls).orderBy(desc(polls.createdAt));
  }

  async getPoll(id: string): Promise<Poll | undefined> {
    const [poll] = await db.select().from(polls).where(eq(polls.id, id));
    return poll || undefined;
  }

  async createPoll(insertPoll: InsertPoll): Promise<Poll> {
    const [poll] = await db
      .insert(polls)
      .values(insertPoll)
      .returning();
    return poll;
  }

  async updatePoll(id: string, updatePoll: Partial<InsertPoll>): Promise<Poll> {
    const [poll] = await db
      .update(polls)
      .set({ ...updatePoll, updatedAt: new Date() })
      .where(eq(polls.id, id))
      .returning();
    return poll;
  }

  async deletePoll(id: string): Promise<void> {
    // Delete poll - cascading deletes will handle options, ballots, and ballot choices
    await db.delete(polls).where(eq(polls.id, id));
  }

  async getPollOptions(pollId: string): Promise<PollOption[]> {
    return await db
      .select()
      .from(pollOptions)
      .where(eq(pollOptions.pollId, pollId))
      .orderBy(asc(pollOptions.order));
  }

  async createPollOption(insertOption: InsertPollOption): Promise<PollOption> {
    const [option] = await db
      .insert(pollOptions)
      .values(insertOption)
      .returning();
    return option;
  }

  async updatePollOption(id: string, updateOption: Partial<InsertPollOption>): Promise<PollOption> {
    const [option] = await db
      .update(pollOptions)
      .set(updateOption)
      .where(eq(pollOptions.id, id))
      .returning();
    return option;
  }

  async deletePollOption(id: string): Promise<void> {
    await db.delete(pollOptions).where(eq(pollOptions.id, id));
  }

  async updatePollOptions(pollId: string, newOptions: Array<{
    id?: string;
    text: string;
    description?: string;
    isNullifying?: boolean;
    order: number;
  }>): Promise<PollOption[]> {
    // Delete all existing options for this poll
    await db.delete(pollOptions).where(eq(pollOptions.pollId, pollId));
    
    // Insert new options
    if (newOptions.length === 0) {
      return [];
    }

    const optionsToInsert = newOptions.map(option => ({
      pollId,
      text: option.text,
      description: option.description || "",
      isNullifying: option.isNullifying || false,
      order: option.order,
    }));

    const insertedOptions = await db
      .insert(pollOptions)
      .values(optionsToInsert)
      .returning();
    
    return insertedOptions;
  }

  async getBallots(pollId: string): Promise<Ballot[]> {
    return await db
      .select()
      .from(ballots)
      .where(eq(ballots.pollId, pollId))
      .orderBy(desc(ballots.submittedAt));
  }

  async getBallotByParkingSpace(pollId: string, parkingSpace: number): Promise<Ballot | undefined> {
    const [ballot] = await db
      .select()
      .from(ballots)
      .where(and(eq(ballots.pollId, pollId), eq(ballots.parkingSpace, parkingSpace)));
    return ballot || undefined;
  }

  async getVotedSpaces(pollId: string): Promise<number[]> {
    const result = await db
      .select({ parkingSpace: ballots.parkingSpace })
      .from(ballots)
      .where(eq(ballots.pollId, pollId));
    return result.map(row => row.parkingSpace);
  }

  // Generate unique access code for ballot
  private generateAccessCode(): string {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    let result = '';
    for (let i = 0; i < 8; i++) {
      result += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return result.substring(0, 4) + '-' + result.substring(4, 8); // Format: XXXX-XXXX
  }

  async createBallot(insertBallot: InsertBallot, accessCode?: string): Promise<Ballot> {
    const finalAccessCode = accessCode || this.generateAccessCode();
    const [ballot] = await db
      .insert(ballots)
      .values({
        ...insertBallot,
        accessCode: finalAccessCode,
      })
      .returning();
    return ballot;
  }

  async createBallotChoice(insertChoice: InsertBallotChoice): Promise<BallotChoice> {
    const [choice] = await db
      .insert(ballotChoices)
      .values(insertChoice)
      .returning();
    return choice;
  }

  async getBallotChoices(ballotId: string): Promise<BallotChoice[]> {
    return await db
      .select()
      .from(ballotChoices)
      .where(eq(ballotChoices.ballotId, ballotId));
  }

  async getPollResults(pollId: string): Promise<{
    totalBallots: number;
    totalOwners: number;
    optionCounts: Array<{ optionId: string; count: number; text: string }>;
  }> {
    const pollBallots = await this.getBallots(pollId);
    const totalBallots = pollBallots.length;
    
    // Count unique owners by phone numbers
    const uniquePhones = await db
      .selectDistinct({ phone: ballots.phone })
      .from(ballots)
      .where(eq(ballots.pollId, pollId));
    const totalOwners = uniquePhones.length;

    const optionCounts = await db
      .select({
        optionId: ballotChoices.optionId,
        count: sql<number>`count(*)::int`,
        text: pollOptions.text,
      })
      .from(ballotChoices)
      .innerJoin(ballots, eq(ballotChoices.ballotId, ballots.id))
      .innerJoin(pollOptions, eq(ballotChoices.optionId, pollOptions.id))
      .where(eq(ballots.pollId, pollId))
      .groupBy(ballotChoices.optionId, pollOptions.text);

    return {
      totalBallots,
      totalOwners,
      optionCounts,
    };
  }

  async getBallotsByAccessCode(accessCode: string): Promise<Array<Ballot & { choices: Array<BallotChoice & { optionText: string }> }>> {
    const userBallots = await db
      .select()
      .from(ballots)
      .where(eq(ballots.accessCode, accessCode));

    const results = [];
    for (const ballot of userBallots) {
      const choices = await db
        .select({
          id: ballotChoices.id,
          ballotId: ballotChoices.ballotId,
          optionId: ballotChoices.optionId,
          optionText: pollOptions.text,
        })
        .from(ballotChoices)
        .innerJoin(pollOptions, eq(ballotChoices.optionId, pollOptions.id))
        .where(eq(ballotChoices.ballotId, ballot.id));

      results.push({
        ...ballot,
        choices,
      });
    }

    return results;
  }

  async getPublicResults(pollId: string): Promise<{
    totalBallots: number;
    totalOwners: number;
    optionCounts: Array<{ optionId: string; count: number; text: string }>;
    ballotDetails: Array<{
      id: string;
      lastName: string;
      firstName: string; 
      middleName: string | null;
      phone: string;
      parkingSpace: number;
      isPublic: boolean;
      choices: Array<{ optionId: string; optionText: string }>;
    }>;
  }> {
    // Get basic poll results
    const basicResults = await this.getPollResults(pollId);

    // Get detailed ballot information with choices
    const allBallots = await db
      .select()
      .from(ballots)
      .where(eq(ballots.pollId, pollId))
      .orderBy(desc(ballots.submittedAt));

    const ballotDetails = [];
    for (const ballot of allBallots) {
      const choices = await db
        .select({
          optionId: ballotChoices.optionId,
          optionText: pollOptions.text,
        })
        .from(ballotChoices)
        .innerJoin(pollOptions, eq(ballotChoices.optionId, pollOptions.id))
        .where(eq(ballotChoices.ballotId, ballot.id));

      // Apply masking based on privacy settings
      const maskedBallot = {
        id: ballot.id,
        // Always hide lastName (фамилия) - even for public ballots
        lastName: "*".repeat(ballot.lastName.length),
        // Show firstName (имя) only if public, otherwise mask it
        firstName: ballot.isPublic ? ballot.firstName : "*".repeat(ballot.firstName.length),
        // Always hide middleName (отчество) - even for public ballots
        middleName: ballot.middleName ? "*".repeat(ballot.middleName.length) : null,
        phone: "+7***-**-**", // Always mask phone numbers
        parkingSpace: ballot.isPublic ? ballot.parkingSpace : 0, // Hide parking space for private
        isPublic: ballot.isPublic,
        choices: choices, // Always show choice options
      };

      ballotDetails.push(maskedBallot);
    }

    return {
      ...basicResults,
      ballotDetails,
    };
  }

  async createAuditLog(insertAudit: InsertAuditLog): Promise<AuditLog> {
    const [audit] = await db
      .insert(auditLog)
      .values(insertAudit)
      .returning();
    return audit;
  }

  async getAuditLogs(limit: number = 100, offset: number = 0): Promise<AuditLog[]> {
    return await db
      .select()
      .from(auditLog)
      .orderBy(desc(auditLog.createdAt))
      .limit(limit)
      .offset(offset);
  }

  async getAuditLogsByUser(userId: string, limit: number = 50): Promise<AuditLog[]> {
    return await db
      .select()
      .from(auditLog)
      .where(eq(auditLog.userId, userId))
      .orderBy(desc(auditLog.createdAt))
      .limit(limit);
  }

  async getAuditLogsByEntity(entityType: string, entityId: string): Promise<AuditLog[]> {
    return await db
      .select()
      .from(auditLog)
      .where(and(eq(auditLog.entityType, entityType), eq(auditLog.entityId, entityId)))
      .orderBy(desc(auditLog.createdAt));
  }

  async getAuditLogsByFilters(filters: {
    entityType?: string;
    entityId?: string;
    userId?: string;
    limit?: number;
    offset?: number;
  }): Promise<AuditLog[]> {
    const conditions = [];
    
    // Build where conditions dynamically based on provided filters
    if (filters.entityType) {
      conditions.push(eq(auditLog.entityType, filters.entityType));
    }
    
    if (filters.entityId) {
      conditions.push(eq(auditLog.entityId, filters.entityId));
    }
    
    if (filters.userId) {
      conditions.push(eq(auditLog.userId, filters.userId));
    }
    
    // Build query with proper Drizzle order: select → from → where → orderBy → limit → offset
    let query = db
      .select()
      .from(auditLog);
    
    // Apply where clause if any conditions exist
    if (conditions.length > 0) {
      query = query.where(conditions.length === 1 ? conditions[0] : and(...conditions));
    }
    
    // Apply ordering
    query = query.orderBy(desc(auditLog.createdAt));
    
    // Apply pagination
    if (filters.limit !== undefined) {
      query = query.limit(filters.limit);
    }
    
    if (filters.offset !== undefined) {
      query = query.offset(filters.offset);
    }
    
    return await query;
  }
}

export const storage = new DatabaseStorage();
