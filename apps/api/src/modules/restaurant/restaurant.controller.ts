import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Param,
  Body,
  Query,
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

@Controller('api/restaurant')
export class RestaurantController {
  constructor(
    private prisma: PrismaService,
    private folioService: FolioService,
    private realtime: RealtimeGateway,
    private audit: AuditService,
  ) {}

  @Get('dashboard')
  @RequirePermissions(PermissionCode.RESTAURANT_READ)
  async getDashboard() {
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);

    const [orders, tables, hours, restaurant] = await Promise.all([
      this.prisma.restaurantOrder.findMany({
        include: { items: true, room: true },
        orderBy: { createdAt: 'desc' },
        take: 100,
      }),
      this.prisma.restaurantTable.findMany({ orderBy: { tableNumber: 'asc' } }),
      this.prisma.restaurantWorkingHours.findMany({ orderBy: { dayOfWeek: 'asc' } }),
      this.prisma.restaurant.findFirst(),
    ]);

    const todayOrders = orders.filter((o) => new Date(o.createdAt) >= todayStart);
    const revenueCents = todayOrders
      .filter((o) => o.status !== 'CANCELLED')
      .reduce((sum, o) => sum + o.totalCents, 0);

    // Popular items from live orders
    const popularityMap = new Map<string, { nameEn: string; qty: number; revenueCents: number }>();
    for (const o of orders) {
      if (o.status === 'CANCELLED') continue;
      for (const item of o.items) {
        const cur = popularityMap.get(item.nameEn) || { nameEn: item.nameEn, qty: 0, revenueCents: 0 };
        cur.qty += item.quantity;
        cur.revenueCents += item.lineTotalCents;
        popularityMap.set(item.nameEn, cur);
      }
    }

    return {
      restaurant,
      counts: {
        new: orders.filter((o) => o.status === 'NEW').length,
        accepted: orders.filter((o) => o.status === 'ACCEPTED').length,
        preparing: orders.filter((o) => o.status === 'PREPARING').length,
        ready: orders.filter((o) => o.status === 'READY').length,
        delivered: orders.filter((o) => o.status === 'DELIVERED').length,
        cancelled: orders.filter((o) => o.status === 'CANCELLED').length,
        todayTotal: todayOrders.length,
      },
      todayRevenueCents: revenueCents,
      tableStats: {
        total: tables.length,
        occupied: tables.filter((t) => t.status === 'OCCUPIED').length,
        reserved: tables.filter((t) => t.status === 'RESERVED').length,
        available: tables.filter((t) => t.status === 'AVAILABLE').length,
      },
      popularItems: Array.from(popularityMap.values()).sort((a, b) => b.qty - a.qty).slice(0, 6),
      hours,
    };
  }

  @Get('orders')
  @RequirePermissions(PermissionCode.RESTAURANT_READ)
  async listOrders(@Query('status') status?: string) {
    return this.prisma.restaurantOrder.findMany({
      where: status ? { status } : undefined,
      include: { items: true, room: true },
      orderBy: { createdAt: 'desc' },
      take: 100,
    });
  }

  @Patch('orders/:id/status')
  @RequirePermissions(PermissionCode.RESTAURANT_ORDERS)
  async updateOrderStatus(
    @Param('id') id: string,
    @Body() body: { status: string },
    @CurrentUser() user: JwtPayload,
  ) {
    const order = await this.prisma.restaurantOrder.findUnique({
      where: { id },
      include: { room: true, items: true },
    });
    if (!order) throw new NotFoundException('Order not found');

    const newStatus = body.status;
    let folioStatus = order.folioStatus;
    const idempotencyKey = `restaurant_order:${order.id}`;

    // Centralized folio lifecycle integration
    if (order.stayId && newStatus === 'ACCEPTED' && order.folioStatus === 'NOT_POSTED') {
      await this.folioService.postEntry({
        stayId: order.stayId,
        idempotencyKey,
        type: order.orderType === 'ROOM_SERVICE' ? FolioEntryType.ROOM_SERVICE : FolioEntryType.RESTAURANT,
        status: FolioEntryStatus.PENDING,
        departmentCode: 'RESTAURANT',
        description: `Dining Order ${order.orderNumber} (${order.items.length} ${order.items.length === 1 ? 'item' : 'items'})`,
        subtotalCents: order.subtotalCents,
        applyTaxes: true,
        serviceChargeBpsOverride: 500,
        referenceType: 'RESTAURANT_ORDER',
        referenceId: order.id,
        actorUserId: user.sub,
        actorRole: user.role,
      });
      folioStatus = 'PENDING';
    } else if (order.stayId && newStatus === 'DELIVERED') {
      await this.folioService.finalizeOrPostOrderCharge({
        stayId: order.stayId,
        idempotencyKey,
        type: order.orderType === 'ROOM_SERVICE' ? FolioEntryType.ROOM_SERVICE : FolioEntryType.RESTAURANT,
        departmentCode: 'RESTAURANT',
        description: `Dining Order ${order.orderNumber} (${order.items.length} ${order.items.length === 1 ? 'item' : 'items'})`,
        amountCents: order.subtotalCents,
        taxCents: order.taxCents,
        serviceChargeCents: order.serviceChargeCents,
        totalCents: order.totalCents,
        referenceType: 'RESTAURANT_ORDER',
        referenceId: order.id,
        actorUserId: user.sub,
        actorRole: user.role,
      });
      folioStatus = 'POSTED';
    } else if (newStatus === 'CANCELLED') {
      await this.folioService.voidPendingEntry(idempotencyKey, order.room?.roomNumber);
      folioStatus = 'VOIDED';
    }

    const updated = await this.prisma.restaurantOrder.update({
      where: { id },
      data: {
        status: newStatus,
        folioStatus,
        acceptedAt: newStatus === 'ACCEPTED' ? new Date() : order.acceptedAt,
        readyAt: newStatus === 'READY' ? new Date() : order.readyAt,
        deliveredAt: newStatus === 'DELIVERED' ? new Date() : order.deliveredAt,
      },
      include: { items: true, room: true },
    });

    if (order.room) {
      await this.prisma.notification.create({
        data: {
          roomNumber: order.room.roomNumber,
          title: `Order ${order.orderNumber}: ${newStatus}`,
          body: newStatus === 'DELIVERED'
            ? 'Your order has been delivered and posted to your folio.'
            : `Your order status is now ${newStatus.toLowerCase()}.`,
          severity: newStatus === 'DELIVERED' ? 'SUCCESS' : 'INFO',
        },
      });
    }

    await this.audit.log({
      actorUserId: user.sub,
      actorRole: user.role,
      action: 'RESTAURANT_ORDER_STATUS',
      entityType: 'RestaurantOrder',
      entityId: order.id,
      before: { status: order.status, folioStatus: order.folioStatus },
      after: { status: newStatus, folioStatus },
    });

    this.realtime.emitAllRelevant(
      order.room ? [order.room.roomNumber] : [],
      ['RESTAURANT', 'KITCHEN', 'RECEPTION'],
      SocketEvents.ORDER_UPDATED,
      updated,
    );
    return updated;
  }

  @Get('menu')
  @RequirePermissions(PermissionCode.RESTAURANT_READ)
  async getMenu() {
    const categories = await this.prisma.menuCategory.findMany({
      orderBy: { sortOrder: 'asc' },
      include: { items: { where: { isArchived: false }, orderBy: { nameEn: 'asc' } } },
    });
    return categories;
  }

  @Post('menu/items')
  @RequirePermissions(PermissionCode.RESTAURANT_MENU)
  async createMenuItem(@Body() body: any) {
    const restaurant = await this.prisma.restaurant.findFirst();
    if (!restaurant) throw new NotFoundException('Restaurant not found');
    const item = await this.prisma.menuItem.create({
      data: {
        restaurantId: restaurant.id,
        categoryId: body.categoryId,
        sku: body.sku || `MENU-${Date.now().toString().slice(-5)}`,
        nameEn: body.nameEn,
        nameFa: body.nameFa || body.nameEn,
        descriptionEn: body.descriptionEn || '',
        descriptionFa: body.descriptionFa || body.descriptionEn || '',
        ingredientsEn: body.ingredientsEn || '',
        priceCents: Math.round(Number(body.priceCents)),
        imageUrl: body.imageUrl || '/images/dining-saffron-risotto.jpg',
        prepTimeMins: Number(body.prepTimeMins || 20),
        allergensJson: JSON.stringify(body.allergens || []),
        dietaryTagsJson: JSON.stringify(body.dietaryTags || []),
        modifiersJson: JSON.stringify(body.modifiers || []),
        isAvailable: body.isAvailable ?? true,
        isRoomService: body.isRoomService ?? true,
        isFeatured: body.isFeatured ?? false,
      },
    });
    this.realtime.emitBroadcast(SocketEvents.RESTAURANT_CONFIG_UPDATED, { itemId: item.id });
    return item;
  }

  @Patch('menu/items/:id')
  @RequirePermissions(PermissionCode.RESTAURANT_MENU)
  async updateMenuItem(@Param('id') id: string, @Body() body: any) {
    const item = await this.prisma.menuItem.update({
      where: { id },
      data: {
        nameEn: body.nameEn,
        nameFa: body.nameFa,
        descriptionEn: body.descriptionEn,
        descriptionFa: body.descriptionFa,
        priceCents: body.priceCents !== undefined ? Math.round(Number(body.priceCents)) : undefined,
        isAvailable: body.isAvailable,
        isFeatured: body.isFeatured,
        isRoomService: body.isRoomService,
        prepTimeMins: body.prepTimeMins,
      },
    });
    this.realtime.emitBroadcast(SocketEvents.RESTAURANT_CONFIG_UPDATED, { itemId: item.id });
    return item;
  }

  @Delete('menu/items/:id')
  @RequirePermissions(PermissionCode.RESTAURANT_MENU)
  async archiveMenuItem(@Param('id') id: string) {
    const item = await this.prisma.menuItem.update({
      where: { id },
      data: { isArchived: true, isAvailable: false },
    });
    this.realtime.emitBroadcast(SocketEvents.RESTAURANT_CONFIG_UPDATED, { itemId: item.id });
    return item;
  }

  @Get('hours')
  @RequirePermissions(PermissionCode.RESTAURANT_READ)
  async getHours() {
    const restaurant = await this.prisma.restaurant.findFirst({
      include: { hours: { orderBy: { dayOfWeek: 'asc' } } },
    });
    return restaurant;
  }

  @Patch('hours')
  @RequirePermissions(PermissionCode.RESTAURANT_HOURS)
  async updateHours(@Body() body: { isOpen?: boolean; hours?: Array<any> }) {
    const restaurant = await this.prisma.restaurant.findFirst();
    if (!restaurant) throw new NotFoundException('Restaurant not found');
    if (body.isOpen !== undefined) {
      await this.prisma.restaurant.update({
        where: { id: restaurant.id },
        data: { isOpen: body.isOpen },
      });
    }
    if (Array.isArray(body.hours)) {
      for (const h of body.hours) {
        await this.prisma.restaurantWorkingHours.update({
          where: { id: h.id },
          data: {
            openTime: h.openTime,
            closeTime: h.closeTime,
            isClosed: h.isClosed,
            temporaryClosureReason: h.temporaryClosureReason ?? null,
          },
        });
      }
    }
    const updated = await this.prisma.restaurant.findFirst({
      include: { hours: { orderBy: { dayOfWeek: 'asc' } } },
    });
    this.realtime.emitBroadcast(SocketEvents.RESTAURANT_CONFIG_UPDATED, updated);
    return updated;
  }

  @Get('reservations')
  @RequirePermissions(PermissionCode.RESTAURANT_READ)
  async listReservations() {
    return this.prisma.restaurantReservation.findMany({
      include: { table: true },
      orderBy: { reservedFor: 'asc' },
    });
  }

  @Post('reservations')
  @RequirePermissions(PermissionCode.RESTAURANT_ORDERS)
  async createReservation(@Body() body: any) {
    const restaurant = await this.prisma.restaurant.findFirst();
    if (!restaurant) throw new NotFoundException('Restaurant not found');
    return this.prisma.restaurantReservation.create({
      data: {
        restaurantId: restaurant.id,
        tableId: body.tableId || null,
        guestName: body.guestName,
        roomNumber: body.roomNumber || null,
        partySize: Number(body.partySize || 2),
        reservedFor: new Date(body.reservedFor),
        status: 'CONFIRMED',
        notes: body.notes || null,
      },
      include: { table: true },
    });
  }

  @Patch('reservations/:id')
  @RequirePermissions(PermissionCode.RESTAURANT_ORDERS)
  async updateReservation(@Param('id') id: string, @Body() body: { status: string }) {
    return this.prisma.restaurantReservation.update({
      where: { id },
      data: { status: body.status },
      include: { table: true },
    });
  }
}
