import { Injectable, OnModuleInit, OnModuleDestroy } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { RealtimeGateway } from '../realtime/realtime.gateway';

/**
 * Durable OutboxEvent Worker (in-process polling replacement for BullMQ/Redis in local zero-dep mode).
 * Events written inside ACID DB transactions are reliably dispatched over Socket.IO.
 */
@Injectable()
export class OutboxWorker implements OnModuleInit, OnModuleDestroy {
  private timer: NodeJS.Timeout | null = null;
  private processing = false;

  constructor(
    private prisma: PrismaService,
    private realtime: RealtimeGateway,
  ) {}

  onModuleInit() {
    this.timer = setInterval(() => {
      void this.flushPending();
    }, 1500);
  }

  onModuleDestroy() {
    if (this.timer) clearInterval(this.timer);
  }

  async enqueue(eventType: string, payload: Record<string, unknown>) {
    await this.prisma.outboxEvent.create({
      data: {
        eventType,
        payloadJson: JSON.stringify(payload),
        status: 'PENDING',
      },
    });
  }

  async flushPending() {
    if (this.processing) return;
    this.processing = true;
    try {
      const events = await this.prisma.outboxEvent.findMany({
        where: { status: 'PENDING' },
        orderBy: { createdAt: 'asc' },
        take: 25,
      });

      for (const evt of events) {
        try {
          const payload = JSON.parse(evt.payloadJson);
          this.realtime.emitToManagement(evt.eventType, payload);
          await this.prisma.outboxEvent.update({
            where: { id: evt.id },
            data: { status: 'PROCESSED', processedAt: new Date(), attempts: evt.attempts + 1 },
          });
        } catch {
          await this.prisma.outboxEvent.update({
            where: { id: evt.id },
            data: {
              attempts: evt.attempts + 1,
              status: evt.attempts + 1 >= 5 ? 'FAILED' : 'PENDING',
            },
          });
        }
      }
    } finally {
      this.processing = false;
    }
  }
}
