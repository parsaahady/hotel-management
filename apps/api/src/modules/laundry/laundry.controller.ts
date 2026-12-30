import {
  Controller,
  Get,
  Post,
  Patch,
  Param,
  Body,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { RealtimeGateway } from '../../realtime/realtime.gateway';
import { AuditService } from '../../common/audit.service';
import { FolioService } from '../folio/folio.module';
import { CurrentUser, JwtPayload, RequirePermissions } from '../../common/auth.guards';
import {
  FolioEntryStatus,
  FolioEntryType,
  PermissionCode,
  SocketEvents,
} from '@hotel-os/shared';

@Controller('api/laundry')
export class LaundryController {
  constructor(
    private prisma: PrismaService,
    private folioService: FolioService,
    private realtime: RealtimeGateway,
    private audit: AuditService,
  ) {}

  @Get('dashboard')
  @RequirePermissions(PermissionCode.LAUNDRY_READ)
  async getDashboard() {
    const [orders, employees, services, hours] = await Promise.all([
      this.prisma.laundryOrder.findMany({
        include: { items: true, room: true, assignedEmployee: true },
        orderBy: { createdAt: 'desc' },
        take: 100,
      }),
      this.prisma.employee.findMany({
        where: { department: { code: 'LAUNDRY' } },
      }),
      this.prisma.laundryServiceConfig.findMany({ orderBy: { garmentType: 'asc' } }),
      this.prisma.laundryWorkingHours.findMany({ orderBy: { dayOfWeek: 'asc' } }),
    ]);

    const statusCounts: Record<string, number> = {};
    for (const o of orders) {
      statusCounts[o.status] = (statusCounts[o.status] || 0) + 1;
    }

    return {
      statusCounts,
      totalActive: orders.filter((o) => !['DELIVERED', 'CANCELLED'].includes(o.status)).length,
      expressCount: orders.filter((o) => o.isExpress && o.status !== 'DELIVERED').length,
      revenueCents: orders.filter((o) => o.status !== 'CANCELLED').reduce((s, o) => s + o.totalCents, 0),
      employees,
      services,
      hours,
    };
  }

  @Get('orders')
  @RequirePermissions(PermissionCode.LAUNDRY_READ)
  async listOrders() {
    return this.prisma.laundryOrder.findMany({
      include: { items: true, room: true, assignedEmployee: true },
      orderBy: { createdAt: 'desc' },
      take: 100,
    });
  }

  @Patch('orders/:id/assign')
  @RequirePermissions(PermissionCode.LAUNDRY_ORDERS)
  async assignOrder(
    @Param('id') id: string,
    @Body() body: { employeeId: string },
    @CurrentUser() user: JwtPayload,
  ) {
    const updated = await this.prisma.laundryOrder.update({
      where: { id },
      data: { assignedEmployeeId: body.employeeId },
      include: { items: true, room: true, assignedEmployee: true },
    });
    await this.audit.log({
      actorUserId: user.sub,
      actorRole: user.role,
      action: 'LAUNDRY_ASSIGNED',
      entityType: 'LaundryOrder',
      entityId: id,
      after: { employeeId: body.employeeId },
    });
    this.realtime.emitAllRelevant([updated.room.roomNumber], ['LAUNDRY'], SocketEvents.LAUNDRY_UPDATED, updated);
    return updated;
  }

  @Patch('orders/:id/status')
  @RequirePermissions(PermissionCode.LAUNDRY_ORDERS)
  async updateStatus(
    @Param('id') id: string,
    @Body() body: { status: string },
    @CurrentUser() user: JwtPayload,
  ) {
    const order = await this.prisma.laundryOrder.findUnique({
      where: { id },
      include: { room: true, items: true },
    });
    if (!order) throw new NotFoundException('Laundry order not found');

    const newStatus = body.status;
    let folioStatus = order.folioStatus;
    const idempotencyKey = `laundry_order:${order.id}`;

    if (newStatus === 'COLLECTED' && order.folioStatus === 'NOT_POSTED') {
      await this.folioService.postEntry({
        stayId: order.stayId,
        idempotencyKey,
        type: FolioEntryType.LAUNDRY,
        status: FolioEntryStatus.PENDING,
        departmentCode: 'LAUNDRY',
        description: `Laundry ${order.trackingNumber} (${order.items.length} items${order.isExpress ? ' • Express' : ''})`,
        subtotalCents: order.subtotalCents + order.expressFeeCents,
        applyTaxes: true,
        referenceType: 'LAUNDRY_ORDER',
        referenceId: order.id,
        actorUserId: user.sub,
        actorRole: user.role,
      });
      folioStatus = 'PENDING';
    } else if (newStatus === 'DELIVERED') {
      await this.folioService.finalizeOrPostOrderCharge({
        stayId: order.stayId,
        idempotencyKey,
        type: FolioEntryType.LAUNDRY,
        departmentCode: 'LAUNDRY',
        description: `Laundry ${order.trackingNumber} (${order.items.length} items${order.isExpress ? ' • Express' : ''})`,
        amountCents: order.subtotalCents + order.expressFeeCents,
        taxCents: order.taxCents,
        serviceChargeCents: 0,
        totalCents: order.totalCents,
        referenceType: 'LAUNDRY_ORDER',
        referenceId: order.id,
        actorUserId: user.sub,
        actorRole: user.role,
      });
      folioStatus = 'POSTED';
    } else if (newStatus === 'CANCELLED') {
      await this.folioService.voidPendingEntry(idempotencyKey, order.room.roomNumber);
      folioStatus = 'VOIDED';
    }

    const updated = await this.prisma.laundryOrder.update({
      where: { id },
      data: {
        status: newStatus,
        folioStatus,
        collectedAt: newStatus === 'COLLECTED' ? new Date() : order.collectedAt,
        deliveredAt: newStatus === 'DELIVERED' ? new Date() : order.deliveredAt,
      },
      include: { items: true, room: true, assignedEmployee: true },
    });

    await this.prisma.notification.create({
      data: {
        roomNumber: order.room.roomNumber,
        title: `Laundry ${order.trackingNumber}: ${newStatus.replace(/_/g, ' ')}`,
        body: `Your laundry order is now ${newStatus.replace(/_/g, ' ').toLowerCase()}.`,
        severity: newStatus === 'DELIVERED' || newStatus === 'READY' ? 'SUCCESS' : 'INFO',
      },
    });

    this.realtime.emitAllRelevant([order.room.roomNumber], ['LAUNDRY', 'RECEPTION'], SocketEvents.LAUNDRY_UPDATED, updated);
    return updated;
  }

  @Patch('config/:id')
  @RequirePermissions(PermissionCode.LAUNDRY_CONFIG)
  async updateServiceConfig(@Param('id') id: string, @Body() body: any) {
    return this.prisma.laundryServiceConfig.update({
      where: { id },
      data: {
        priceCents: body.priceCents !== undefined ? Math.round(Number(body.priceCents)) : undefined,
        expressFeeCents: body.expressFeeCents !== undefined ? Math.round(Number(body.expressFeeCents)) : undefined,
        turnaroundHours: body.turnaroundHours,
        isAvailable: body.isAvailable,
      },
    });
  }

  @Post('config')
  @RequirePermissions(PermissionCode.LAUNDRY_CONFIG)
  async createServiceConfig(@Body() body: any) {
    return this.prisma.laundryServiceConfig.create({
      data: {
        code: body.code || `LND-${Date.now().toString().slice(-5)}`,
        garmentType: body.garmentType || 'SHIRT',
        serviceType: body.serviceType || 'WASH_FOLD',
        nameEn: body.nameEn,
        nameFa: body.nameFa || body.nameEn,
        priceCents: Math.round(Number(body.priceCents)),
        expressFeeCents: Math.round(Number(body.expressFeeCents || 600)),
        turnaroundHours: Number(body.turnaroundHours || 24),
        isAvailable: true,
      },
    });
  }
}
