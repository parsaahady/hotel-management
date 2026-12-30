import { Global, Injectable, Module } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class AuditService {
  constructor(private prisma: PrismaService) {}

  async log(params: {
    actorUserId?: string | null;
    actorRole: string;
    action: string;
    entityType: string;
    entityId: string;
    before?: unknown;
    after?: unknown;
    ipAddress?: string | null;
  }) {
    try {
      await this.prisma.auditLog.create({
        data: {
          actorUserId: params.actorUserId || null,
          actorRole: params.actorRole,
          action: params.action,
          entityType: params.entityType,
          entityId: params.entityId,
          beforeJson: params.before !== undefined ? JSON.stringify(params.before) : null,
          afterJson: params.after !== undefined ? JSON.stringify(params.after) : null,
          ipAddress: params.ipAddress || null,
        },
      });
    } catch {
      // Never crash business transaction if non-critical audit serial fails; log in stdout
      console.error('[AuditService] Failed to write audit log:', params.action);
    }
  }
}

@Global()
@Module({
  providers: [AuditService],
  exports: [AuditService],
})
export class AuditModule {}
