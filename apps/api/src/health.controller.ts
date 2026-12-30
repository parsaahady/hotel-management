import { Controller, Get, Post, ForbiddenException } from '@nestjs/common';
import { PrismaService } from './prisma/prisma.service';
import { RealtimeGateway } from './realtime/realtime.gateway';
import { Public } from './common/auth.guards';
import { SocketEvents } from '@hotel-os/shared';
import { seedDatabase } from '../prisma/seed-core';

@Controller('api')
export class HealthAndResetController {
  constructor(
    private prisma: PrismaService,
    private realtime: RealtimeGateway,
  ) {}

  @Public()
  @Get('health')
  async health() {
    const [roomsCount, occupiedCount, activeOrders] = await Promise.all([
      this.prisma.room.count(),
      this.prisma.room.count({ where: { occupancyStatus: 'OCCUPIED' } }),
      this.prisma.restaurantOrder.count({ where: { status: { notIn: ['DELIVERED', 'CANCELLED'] } } }),
    ]);
    return {
      status: 'ok',
      platform: 'Aurelia Hotel OS',
      roomsCount,
      occupiedCount,
      activeOrders,
      demoMode: process.env.DEMO_MODE !== 'false',
      timestamp: new Date().toISOString(),
    };
  }

  @Public()
  @Post('demo/reset')
  async resetDemo() {
    if (process.env.DEMO_MODE === 'false') {
      throw new ForbiddenException('Demo reset is disabled outside demo mode');
    }
    const result = await seedDatabase(this.prisma, { reset: true });
    this.realtime.emitBroadcast(SocketEvents.DEMO_RESET, { resetAt: new Date().toISOString() });
    return {
      ok: true,
      message: 'Demo environment reset to clean 300-room baseline',
      ...result,
    };
  }
}
