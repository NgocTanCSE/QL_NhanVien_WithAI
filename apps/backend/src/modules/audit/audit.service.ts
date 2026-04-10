import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class AuditService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Log an action to the audit_logs table
   */
  async log(data: {
    userId?: string | null;
    action: string;
    entity: string;
    entityId: string;
    details?: any;
  }) {
    try {
      return await (this.prisma as any).auditLog.create({
        data: {
          userId: data.userId || null,
          action: data.action,
          entity: data.entity,
          entityId: data.entityId,
          details: data.details || {},
        },
      });
    } catch (error) {
      console.error('Failed to create audit log:', error);
      // We don't throw here to avoid breaking the main business logic
    }
  }

  /**
   * Get logs for admin view
   */
  async getLogs(limit = 100) {
    return (this.prisma as any).auditLog.findMany({
      include: {
        user: { select: { email: true, fullName: true, role: true } }
      },
      orderBy: { createdAt: 'desc' },
      take: limit
    });
  }
}
