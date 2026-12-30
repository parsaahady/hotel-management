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
import { FolioService } from '../folio/folio.module';
import { CurrentUser, JwtPayload, RequirePermissions } from '../../common/auth.guards';
import { FolioEntryStatus, FolioEntryType, PermissionCode, SocketEvents } from '@hotel-os/shared';

@Controller('api')
export class ServicesController {
  constructor(
    private prisma: PrismaService,
    private folioService: FolioService,
    private realtime: RealtimeGateway,
  ) {}

  @Get('concierge/requests')
  @RequirePermissions(PermissionCode.CONCIERGE_MANAGE)
  async listConcierge() {
    return this.prisma.conciergeRequest.findMany({
      include: { room: true, stay: { include: { guest: true } } },
      orderBy: { createdAt: 'desc' },
    });
  }

  @Patch('concierge/requests/:id')
  @RequirePermissions(PermissionCode.CONCIERGE_MANAGE)
  async updateConcierge(@Param('id') id: string, @Body() body: { status: string; priceCents?: number }, @CurrentUser() user: JwtPayload) {
    const existing = await this.prisma.conciergeRequest.findUnique({ where: { id }, include: { room: true } });
    if (!existing) throw new NotFoundException('Concierge request not found');
    const priceCents = body.priceCents !== undefined ? Math.round(Number(body.priceCents)) : existing.priceCents;

    const updated = await this.prisma.conciergeRequest.update({
      where: { id },
      data: { status: body.status, priceCents },
      include: { room: true },
    });

    if (body.status === 'COMPLETED' && priceCents > 0) {
      await this.folioService.postEntry({
        stayId: existing.stayId,
        idempotencyKey: `concierge:${existing.id}`,
        type: FolioEntryType.CONCIERGE,
        status: FolioEntryStatus.POSTED,
        departmentCode: 'CONCIERGE',
        description: `Concierge: ${existing.title} (${existing.requestNumber})`,
        subtotalCents: priceCents,
        applyTaxes: true,
        referenceType: 'CONCIERGE_REQUEST',
        referenceId: existing.id,
        actorUserId: user.sub,
        actorRole: user.role,
      });
    }

    this.realtime.emitAllRelevant([existing.room.roomNumber], ['CONCIERGE', 'RECEPTION'], SocketEvents.CONCIERGE_UPDATED, updated);
    return updated;
  }

  @Get('spa/appointments')
  @RequirePermissions(PermissionCode.SPA_MANAGE)
  async listSpaAppointments() {
    return this.prisma.spaAppointment.findMany({
      include: { spaService: true, room: true, stay: { include: { guest: true } } },
      orderBy: { scheduledFor: 'asc' },
    });
  }

  @Get('spa/services')
  @RequirePermissions(PermissionCode.SPA_MANAGE)
  async listSpaServices() {
    return this.prisma.spaService.findMany({ orderBy: { priceCents: 'asc' } });
  }

  @Patch('spa/appointments/:id')
  @RequirePermissions(PermissionCode.SPA_MANAGE)
  async updateSpaAppointment(@Param('id') id: string, @Body() body: { status: string }, @CurrentUser() user: JwtPayload) {
    const existing = await this.prisma.spaAppointment.findUnique({ where: { id }, include: { room: true, spaService: true } });
    if (!existing) throw new NotFoundException('Appointment not found');
    const updated = await this.prisma.spaAppointment.update({
      where: { id },
      data: { status: body.status },
      include: { room: true, spaService: true },
    });
    if (body.status === 'COMPLETED') {
      await this.folioService.finalizeOrPostOrderCharge({
        stayId: existing.stayId,
        idempotencyKey: `spa:${existing.id}`,
        type: FolioEntryType.SPA,
        departmentCode: 'SPA',
        description: `Spa: ${existing.spaService.nameEn} (${existing.bookingCode})`,
        amountCents: existing.priceCents,
        taxCents: Math.round(existing.priceCents * 0.1),
        serviceChargeCents: 0,
        totalCents: Math.round(existing.priceCents * 1.1),
        referenceType: 'SPA_APPOINTMENT',
        referenceId: existing.id,
        actorUserId: user.sub,
        actorRole: user.role,
      });
    } else if (body.status === 'CANCELLED') {
      await this.folioService.voidPendingEntry(`spa:${existing.id}`, existing.room.roomNumber);
    }
    this.realtime.emitAllRelevant([existing.room.roomNumber], ['SPA'], SocketEvents.SPA_UPDATED, updated);
    return updated;
  }

  @Get('events')
  @RequirePermissions(PermissionCode.EVENTS_MANAGE)
  async listEvents() {
    return this.prisma.eventBooking.findMany({ orderBy: { startTime: 'asc' } });
  }

  @Post('events')
  @RequirePermissions(PermissionCode.EVENTS_MANAGE)
  async createEvent(@Body() body: any) {
    return this.prisma.eventBooking.create({
      data: {
        eventCode: `EVT-${Date.now().toString().slice(-4)}`,
        title: body.title,
        organizer: body.organizer,
        hallName: body.hallName || 'Grand Ballroom',
        startTime: new Date(body.startTime),
        endTime: new Date(body.endTime),
        attendees: Number(body.attendees || 50),
        cateringRequired: Boolean(body.cateringRequired),
        cateringNotes: body.cateringNotes || null,
        revenueCents: Math.round(Number(body.revenueCents || 0)),
        status: 'CONFIRMED',
      },
    });
  }

  @Patch('events/:id')
  @RequirePermissions(PermissionCode.EVENTS_MANAGE)
  async updateEvent(@Param('id') id: string, @Body() body: { status: string }) {
    return this.prisma.eventBooking.update({ where: { id }, data: { status: body.status } });
  }

  @Get('inventory/items')
  @RequirePermissions(PermissionCode.INVENTORY_MANAGE)
  async listInventory() {
    const [items, suppliers, purchaseRequests] = await Promise.all([
      this.prisma.inventoryItem.findMany({
        include: { supplier: true, movements: { orderBy: { createdAt: 'desc' }, take: 5 } },
        orderBy: [{ departmentCode: 'asc' }, { nameEn: 'asc' }],
      }),
      this.prisma.supplier.findMany(),
      this.prisma.purchaseRequest.findMany({
        include: { inventoryItem: true },
        orderBy: { createdAt: 'desc' },
      }),
    ]);
    return {
      items: items.map((i) => ({ ...i, isLowStock: i.quantity <= i.minThreshold })),
      suppliers,
      purchaseRequests,
    };
  }

  @Post('inventory/movements')
  @RequirePermissions(PermissionCode.INVENTORY_MANAGE)
  async recordMovement(@Body() body: { inventoryItemId: string; delta: number; reason: string }, @CurrentUser() user: JwtPayload) {
    const item = await this.prisma.inventoryItem.findUnique({ where: { id: body.inventoryItemId } });
    if (!item) throw new NotFoundException('Inventory item not found');
    const nextQty = Math.max(0, item.quantity + Math.round(Number(body.delta)));
    const [movement, updated] = await this.prisma.$transaction([
      this.prisma.stockMovement.create({
        data: {
          inventoryItemId: item.id,
          delta: Math.round(Number(body.delta)),
          reason: body.reason || 'ADJUSTMENT',
          actorName: user.fullName,
        },
      }),
      this.prisma.inventoryItem.update({
        where: { id: item.id },
        data: { quantity: nextQty },
      }),
    ]);
    return { movement, item: updated };
  }

  @Post('inventory/purchase-requests')
  @RequirePermissions(PermissionCode.INVENTORY_MANAGE)
  async createPurchaseRequest(@Body() body: any, @CurrentUser() user: JwtPayload) {
    return this.prisma.purchaseRequest.create({
      data: {
        inventoryItemId: body.inventoryItemId,
        requestedQty: Math.max(1, Number(body.requestedQty || 10)),
        status: 'PENDING',
        requestedBy: user.fullName,
        notes: body.notes || null,
      },
      include: { inventoryItem: true },
    });
  }

  @Patch('inventory/purchase-requests/:id')
  @RequirePermissions(PermissionCode.INVENTORY_MANAGE)
  async updatePurchaseRequest(@Param('id') id: string, @Body() body: { status: string }) {
    const pr = await this.prisma.purchaseRequest.update({
      where: { id },
      data: { status: body.status },
      include: { inventoryItem: true },
    });
    if (body.status === 'RECEIVED') {
      await this.prisma.inventoryItem.update({
        where: { id: pr.inventoryItemId },
        data: { quantity: { increment: pr.requestedQty } },
      });
    }
    return pr;
  }
}
