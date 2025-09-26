import { Request } from "express";
import { storage } from "./storage";
import { InsertAuditLog } from "@shared/schema";

export interface AuditContext {
  userId: string;
  action: string;
  entityType: string;
  entityId?: string;
  oldValues?: any;
  newValues?: any;
  ipAddress?: string;
  userAgent?: string;
}

export class AuditLogger {
  private static failureCount = 0;
  private static lastFailureTime: Date | null = null;
  
  static async log(context: AuditContext): Promise<void> {
    try {
      const auditEntry: InsertAuditLog = {
        userId: context.userId,
        action: context.action,
        entityType: context.entityType,
        entityId: context.entityId || undefined,
        oldValues: context.oldValues || undefined,
        newValues: context.newValues || undefined,
        ipAddress: context.ipAddress || undefined,
        userAgent: context.userAgent || undefined,
      };

      await storage.createAuditLog(auditEntry);
      
      // Reset failure count on successful audit log
      this.failureCount = 0;
    } catch (error) {
      this.failureCount++;
      this.lastFailureTime = new Date();
      
      // Enhanced error logging with context
      console.error("AUDIT LOG FAILURE:", {
        error: error instanceof Error ? error.message : error,
        failureCount: this.failureCount,
        context: {
          userId: context.userId,
          action: context.action,
          entityType: context.entityType,
          entityId: context.entityId,
        },
        timestamp: this.lastFailureTime.toISOString(),
      });
      
      // Alert on repeated failures
      if (this.failureCount >= 3) {
        console.error("CRITICAL: Multiple audit log failures detected. Check database connectivity and audit_log table integrity.");
      }
      
      // Don't throw - audit logging should not break the application flow
    }
  }
  
  // Method to check audit system health
  static getAuditHealthStatus(): {
    isHealthy: boolean;
    failureCount: number;
    lastFailureTime: Date | null;
  } {
    return {
      isHealthy: this.failureCount < 3,
      failureCount: this.failureCount,
      lastFailureTime: this.lastFailureTime,
    };
  }

  static extractRequestInfo(req: Request): Pick<AuditContext, 'ipAddress' | 'userAgent'> {
    return {
      ipAddress: req.ip || req.connection.remoteAddress || undefined,
      userAgent: req.get('User-Agent') || undefined,
    };
  }

  static async logPollAction(
    userId: string,
    action: 'create' | 'update' | 'delete',
    pollId: string,
    oldValues?: any,
    newValues?: any,
    req?: Request
  ): Promise<void> {
    const requestInfo = req ? this.extractRequestInfo(req) : {};
    
    await this.log({
      userId,
      action: `${action}_poll`,
      entityType: 'poll',
      entityId: pollId,
      oldValues,
      newValues,
      ...requestInfo,
    });
  }

  static async logPollOptionAction(
    userId: string,
    action: 'create' | 'update' | 'delete',
    optionId: string,
    oldValues?: any,
    newValues?: any,
    req?: Request
  ): Promise<void> {
    const requestInfo = req ? this.extractRequestInfo(req) : {};
    
    await this.log({
      userId,
      action: `${action}_poll_option`,
      entityType: 'poll_option',
      entityId: optionId,
      oldValues,
      newValues,
      ...requestInfo,
    });
  }

  static async logUserAction(
    userId: string,
    action: 'create' | 'update' | 'delete' | 'login' | 'logout',
    targetUserId: string,
    oldValues?: any,
    newValues?: any,
    req?: Request
  ): Promise<void> {
    const requestInfo = req ? this.extractRequestInfo(req) : {};
    
    await this.log({
      userId,
      action: `${action}_user`,
      entityType: 'user',
      entityId: targetUserId,
      oldValues,
      newValues,
      ...requestInfo,
    });
  }

  static async logSystemAction(
    userId: string,
    action: string,
    description?: any,
    req?: Request
  ): Promise<void> {
    const requestInfo = req ? this.extractRequestInfo(req) : {};
    
    await this.log({
      userId,
      action,
      entityType: 'system',
      newValues: description,
      ...requestInfo,
    });
  }
}

// Action constants for consistency
export const AUDIT_ACTIONS = {
  POLL: {
    CREATE: 'create_poll',
    UPDATE: 'update_poll',
    DELETE: 'delete_poll',
    ACTIVATE: 'activate_poll',
    DEACTIVATE: 'deactivate_poll',
  },
  POLL_OPTION: {
    CREATE: 'create_poll_option',
    UPDATE: 'update_poll_option',
    DELETE: 'delete_poll_option',
    REORDER: 'reorder_poll_options',
  },
  USER: {
    CREATE: 'create_user',
    UPDATE: 'update_user',
    DELETE: 'delete_user',
    LOGIN: 'login_user',
    LOGOUT: 'logout_user',
  },
  SYSTEM: {
    EXPORT_RESULTS: 'export_poll_results',
    VIEW_AUDIT_LOG: 'view_audit_log',
    BACKUP_DATA: 'backup_data',
  },
} as const;