import {
  Controller,
  Get,
  Post,
  Patch,
  Param,
  Body,
  UseGuards,
  BadRequestException,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { MoneyUtil } from '../../common/money.util';
import { RealtimeGateway } from '../../realtime/realtime.gateway';
import { AuditService } from '../../common/audit.service';
import { SimulatedPmsAdapter } from '../../integrations/integrations.module';
import { CurrentUser, JwtPayload, RoomScopeGuard } from '../../common/auth.guards';
import { FolioService } from '../folio/folio.module';
import {
  FolioEntryStatus,
  FolioEntryType,
  SocketEvents,
} from '@hotel-os/shared';

@Controller('api/guest/room/:roomNumber')
@UseGuards(RoomScopeGuard)
export class GuestController {
  constructor(
    private prisma: PrismaService,
    private folioService: FolioService,
    private realtime: RealtimeGateway,
    private audit: AuditService,
    private pmsAdapter: SimulatedPmsAdapter,
  ) {}

  private async resolveActiveStay(user: JwtPayload) {
    const stay = await this.prisma.stay.findUnique({
      where: { id: user.stayId! },
      include: {
        room: { include: { roomType: true, floor: true } },
        guest: { include: { preferences: true } },
        reservation: true,
      },
    });
    if (!stay || stay.status !== 'ACTIVE') {
      throw new NotFoundException('No active stay found for this room');
    }
    return stay;
  }

  @Get('overview')
  async getOverview(@CurrentUser() user: JwtPayload) {
    const stay = await this.resolveActiveStay(user);
    const [
      hotelConfig,
      folioSummary,
      activeOrders,
      activeLaundry,
      activeHk,
      activeMaintenance,
      unreadMessages,
      offers,
      featuredItems,
      pendingExtensions,
      restaurant,
    ] = await Promise.all([
      this.prisma.hotelConfig.findFirst(),
      this.folioService.getFolioSummaryByStay(stay.id),
      this.prisma.restaurantOrder.findMany({
        where: { stayId: stay.id, status: { notIn: ['DELIVERED', 'CANCELLED'] } },
        include: { items: true },
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.laundryOrder.findMany({
        where: { stayId: stay.id, status: { notIn: ['DELIVERED', 'CANCELLED'] } },
        include: { items: true },
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.housekeepingTask.findMany({
        where: { roomId: stay.roomId, status: { notIn: ['INSPECTED', 'CANCELLED'] } },
        orderBy: { createdAt: 'desc' },
        take: 5,
      }),
      this.prisma.maintenanceTicket.findMany({
        where: { roomId: stay.roomId, status: { notIn: ['CLOSED', 'VERIFIED'] } },
        orderBy: { createdAt: 'desc' },
        take: 5,
      }),
      this.prisma.guestMessage.count({
        where: { roomId: stay.roomId, senderType: 'STAFF', status: 'OPEN' },
      }),
      this.prisma.specialOffer.findMany({
        where: { isActive: true },
        orderBy: { sortOrder: 'asc' },
        take: 4,
      }),
      this.prisma.menuItem.findMany({
        where: { isFeatured: true, isAvailable: true, isArchived: false },
        take: 4,
      }),
      this.prisma.stayExtensionRequest.findMany({
        where: { stayId: stay.id },
        orderBy: { createdAt: 'desc' },
        take: 3,
      }),
      this.prisma.restaurant.findFirst({ include: { hours: true } }),
    ]);

    const notifications = await this.prisma.notification.findMany({
      where: { roomNumber: stay.room.roomNumber },
      orderBy: { createdAt: 'desc' },
      take: 8,
    });

    return {
      room: stay.room,
      guest: stay.guest,
      stay: {
        id: stay.id,
        actualCheckInAt: stay.actualCheckInAt,
        expectedCheckOutAt: stay.expectedCheckOutAt,
        confirmationCode: stay.reservation.confirmationCode,
        ratePerNightCents: stay.reservation.ratePerNightCents,
        adults: stay.reservation.adults,
        children: stay.reservation.children,
      },
      hotelConfig,
      weather: {
        city: 'Tehran',
        tempC: 22,
        condition: 'Clear & Mild',
        conditionFa: 'صاف و مطبوع',
        humidity: 34,
        isSimulated: true,
      },
      billSummary: folioSummary.totals,
      activeCounts: {
        orders: activeOrders.length,
        laundry: activeLaundry.length,
        housekeeping: activeHk.length,
        maintenance: activeMaintenance.length,
        unreadMessages,
      },
      restaurantStatus: {
        nameEn: restaurant?.nameEn,
        nameFa: restaurant?.nameFa,
        isOpen: restaurant?.isOpen ?? true,
        hours: restaurant?.hours ?? [],
      },
      offers,
      featuredItems,
      pendingExtensions,
      notifications,
    };
  }

  @Get('menu')
  async getMenu() {
    const restaurant = await this.prisma.restaurant.findFirst({
      include: {
        hours: { orderBy: { dayOfWeek: 'asc' } },
        categories: {
          orderBy: { sortOrder: 'asc' },
          include: {
            items: {
              where: { isArchived: false },
              orderBy: { nameEn: 'asc' },
            },
          },
        },
      },
    });
    if (!restaurant) throw new NotFoundException('Restaurant not configured');
    const todayDow = new Date().getDay();
    const todayHours = restaurant.hours.find((h) => h.dayOfWeek === todayDow);
    const isEffectivelyOpen = restaurant.isOpen && !(todayHours?.isClosed);
    return {
      restaurant: {
        id: restaurant.id,
        nameEn: restaurant.nameEn,
        nameFa: restaurant.nameFa,
        description: restaurant.description,
        isOpen: isEffectivelyOpen,
        temporaryClosureReason: todayHours?.temporaryClosureReason ?? null,
        todayHours,
        hours: restaurant.hours,
      },
      categories: restaurant.categories.map((cat) => ({
        ...cat,
        items: cat.items.map((item) => ({
          ...item,
          allergens: JSON.parse(item.allergensJson || '[]'),
          dietaryTags: JSON.parse(item.dietaryTagsJson || '[]'),
          modifiers: JSON.parse(item.modifiersJson || '[]'),
        })),
      })),
    };
  }

  @Get('orders')
  async getOrders(@CurrentUser() user: JwtPayload) {
    const stay = await this.resolveActiveStay(user);
    return this.prisma.restaurantOrder.findMany({
      where: { stayId: stay.id },
      include: { items: true },
      orderBy: { createdAt: 'desc' },
    });
  }

  @Post('orders')
  async createOrder(@CurrentUser() user: JwtPayload, @Body() body: any) {
    const stay = await this.resolveActiveStay(user);
    const itemsInput: Array<{ menuItemId: string; quantity: number; modifiers?: string[]; notes?: string }> =
      body.items || [];
    if (!Array.isArray(itemsInput) || itemsInput.length === 0) {
      throw new BadRequestException('Order must contain at least one item');
    }

    const restaurant = await this.prisma.restaurant.findFirst({ include: { hours: true } });
    if (!restaurant) throw new NotFoundException('Restaurant not configured');

    const cfg = await this.prisma.hotelConfig.findFirst();
    const menuItems = await this.prisma.menuItem.findMany({
      where: { id: { in: itemsInput.map((i) => i.menuItemId) }, isArchived: false },
    });
    const itemMap = new Map(menuItems.map((m) => [m.id, m]));

    let subtotalCents = 0;
    let maxPrepMins = 18;
    const orderItemsData = itemsInput.map((line) => {
      const m = itemMap.get(line.menuItemId);
      if (!m) throw new BadRequestException(`Menu item ${line.menuItemId} not found`);
      if (!m.isAvailable) {
        throw new BadRequestException(`${m.nameEn} is currently unavailable`);
      }
      const qty = Math.max(1, Math.min(20, Math.round(Number(line.quantity || 1))));
      const lineTotal = MoneyUtil.multiplyCents(m.priceCents, qty);
      subtotalCents += lineTotal;
      if (m.prepTimeMins > maxPrepMins) maxPrepMins = m.prepTimeMins;
      return {
        menuItemId: m.id,
        nameEn: m.nameEn,
        nameFa: m.nameFa,
        quantity: qty,
        unitPriceCents: m.priceCents,
        lineTotalCents: lineTotal,
        modifiersJson: JSON.stringify(line.modifiers || []),
        notes: line.notes || null,
      };
    });

    const totals = MoneyUtil.computeCharge(
      subtotalCents,
      cfg?.taxRateBps ?? 1000,
      cfg?.serviceChargeBps ?? 500,
      0,
    );

    const orderNumber = `ORD-${stay.room.roomNumber}-${Date.now().toString().slice(-4)}`;
    const order = await this.prisma.restaurantOrder.create({
      data: {
        orderNumber,
        restaurantId: restaurant.id,
        roomId: stay.roomId,
        stayId: stay.id,
        orderType: body.orderType === 'DINE_IN' ? 'DINE_IN' : 'ROOM_SERVICE',
        tableNumber: body.tableNumber || null,
        guestName: stay.guest.fullName,
        status: 'NEW',
        priority: stay.guest.vipLevel !== 'STANDARD' ? 'VIP' : 'NORMAL',
        specialInstructions: body.specialInstructions || null,
        scheduledFor: body.scheduledFor ? new Date(body.scheduledFor) : null,
        estimatedMins: maxPrepMins + 10,
        subtotalCents: totals.subtotalCents,
        serviceChargeCents: totals.serviceChargeCents,
        taxCents: totals.taxCents,
        totalCents: totals.totalCents,
        folioStatus: 'NOT_POSTED',
        items: { create: orderItemsData },
      },
      include: { items: true, room: true },
    });

    await this.prisma.notification.create({
      data: {
        departmentCode: 'RESTAURANT',
        roomNumber: stay.room.roomNumber,
        title: `New Order ${order.orderNumber}`,
        body: `Room ${stay.room.roomNumber} ordered ${orderItemsData.length} item(s).`,
        severity: order.priority === 'VIP' ? 'WARNING' : 'INFO',
      },
    });

    await this.prisma.outboxEvent.create({
      data: {
        eventType: SocketEvents.ORDER_CREATED,
        payloadJson: JSON.stringify({ orderId: order.id, orderNumber: order.orderNumber, roomNumber: stay.room.roomNumber }),
      },
    });

    this.realtime.emitAllRelevant(
      [stay.room.roomNumber],
      ['RESTAURANT', 'KITCHEN', 'RECEPTION'],
      SocketEvents.ORDER_CREATED,
      order,
    );

    return order;
  }

  @Get('laundry/catalog')
  async getLaundryCatalog() {
    const [services, hours] = await Promise.all([
      this.prisma.laundryServiceConfig.findMany({
        where: { isAvailable: true },
        orderBy: [{ garmentType: 'asc' }, { priceCents: 'asc' }],
      }),
      this.prisma.laundryWorkingHours.findMany({ orderBy: { dayOfWeek: 'asc' } }),
    ]);
    return { services, hours };
  }

  @Get('laundry/orders')
  async getLaundryOrders(@CurrentUser() user: JwtPayload) {
    const stay = await this.resolveActiveStay(user);
    return this.prisma.laundryOrder.findMany({
      where: { stayId: stay.id },
      include: { items: true, assignedEmployee: true },
      orderBy: { createdAt: 'desc' },
    });
  }

  @Post('laundry/orders')
  async createLaundryOrder(@CurrentUser() user: JwtPayload, @Body() body: any) {
    const stay = await this.resolveActiveStay(user);
    const itemsInput: Array<{ serviceConfigId: string; quantity: number; notes?: string }> =
      body.items || [];
    if (!Array.isArray(itemsInput) || itemsInput.length === 0) {
      throw new BadRequestException('Laundry order must contain at least one garment item');
    }

    const configs = await this.prisma.laundryServiceConfig.findMany({
      where: { id: { in: itemsInput.map((i) => i.serviceConfigId) } },
    });
    const map = new Map(configs.map((c) => [c.id, c]));
    const isExpress = Boolean(body.isExpress);
    const cfg = await this.prisma.hotelConfig.findFirst();

    let subtotalCents = 0;
    let expressFeeCents = 0;
    let maxHours = 12;

    const lineData = itemsInput.map((line) => {
      const c = map.get(line.serviceConfigId);
      if (!c) throw new BadRequestException(`Laundry service ${line.serviceConfigId} not found`);
      const qty = Math.max(1, Math.min(30, Math.round(Number(line.quantity || 1))));
      const lineTotal = MoneyUtil.multiplyCents(c.priceCents, qty);
      subtotalCents += lineTotal;
      if (isExpress) expressFeeCents += MoneyUtil.multiplyCents(c.expressFeeCents, qty);
      if (c.turnaroundHours > maxHours) maxHours = c.turnaroundHours;
      return {
        serviceConfigId: c.id,
        garmentLabelEn: c.nameEn,
        garmentLabelFa: c.nameFa,
        serviceType: c.serviceType,
        quantity: qty,
        unitPriceCents: c.priceCents,
        lineTotalCents: lineTotal,
        notes: line.notes || null,
      };
    });

    const totals = MoneyUtil.computeCharge(
      subtotalCents + expressFeeCents,
      cfg?.taxRateBps ?? 1000,
      0,
      0,
    );

    const readyAt = new Date(Date.now() + (isExpress ? 4 : maxHours) * 3600 * 1000);
    const trackingNumber = `LND-${stay.room.roomNumber}-${Date.now().toString().slice(-4)}`;

    const order = await this.prisma.laundryOrder.create({
      data: {
        trackingNumber,
        roomId: stay.roomId,
        stayId: stay.id,
        status: 'NEW',
        isExpress,
        pickupWindow: body.pickupWindow || 'Within 30 minutes',
        estimatedReadyAt: readyAt,
        specialInstructions: body.specialInstructions || null,
        subtotalCents,
        expressFeeCents,
        taxCents: totals.taxCents,
        totalCents: totals.totalCents,
        folioStatus: 'NOT_POSTED',
        items: { create: lineData },
      },
      include: { items: true, room: true },
    });

    this.realtime.emitAllRelevant(
      [stay.room.roomNumber],
      ['LAUNDRY', 'RECEPTION'],
      SocketEvents.LAUNDRY_CREATED,
      order,
    );
    return order;
  }

  @Get('housekeeping/requests')
  async getHousekeepingRequests(@CurrentUser() user: JwtPayload) {
    const stay = await this.resolveActiveStay(user);
    return this.prisma.housekeepingTask.findMany({
      where: { roomId: stay.roomId },
      include: { assignedEmployee: true },
      orderBy: { createdAt: 'desc' },
    });
  }

  @Post('housekeeping/requests')
  async createHousekeepingRequest(@CurrentUser() user: JwtPayload, @Body() body: any) {
    const stay = await this.resolveActiveStay(user);
    const taskType = body.taskType || 'FULL_CLEAN';
    const checklist =
      taskType === 'FULL_CLEAN'
        ? [
            { label: 'Strip & refresh linens', done: false },
            { label: 'Sanitize marble bath & mirror', done: false },
            { label: 'Vacuum & dust surfaces', done: false },
            { label: 'Restock water & amenities', done: false },
          ]
        : [{ label: `Deliver requested item: ${taskType.replace(/_/g, ' ')}`, done: false }];

    const task = await this.prisma.housekeepingTask.create({
      data: {
        roomId: stay.roomId,
        stayId: stay.id,
        taskType,
        status: 'PENDING',
        priority: body.priority || (stay.guest.vipLevel !== 'STANDARD' ? 'HIGH' : 'MEDIUM'),
        notes: body.notes || null,
        checklistJson: JSON.stringify(checklist),
        requestedByGuest: true,
      },
      include: { room: true },
    });

    if (taskType === 'FULL_CLEAN' && stay.room.housekeepingStatus === 'CLEAN') {
      await this.prisma.room.update({
        where: { id: stay.roomId },
        data: { housekeepingStatus: 'DIRTY' },
      });
    }

    this.realtime.emitAllRelevant(
      [stay.room.roomNumber],
      ['HOUSEKEEPING', 'RECEPTION'],
      SocketEvents.HOUSEKEEPING_UPDATED,
      task,
    );
    return task;
  }

  @Patch('green-option')
  async toggleGreenOption(@CurrentUser() user: JwtPayload, @Body() body: { greenOption: boolean }) {
    const stay = await this.resolveActiveStay(user);
    const updated = await this.prisma.room.update({
      where: { id: stay.roomId },
      data: {
        greenOption: Boolean(body.greenOption),
        housekeepingStatus: body.greenOption ? 'DO_NOT_DISTURB' : stay.room.housekeepingStatus === 'DO_NOT_DISTURB' ? 'CLEAN' : stay.room.housekeepingStatus,
      },
    });
    this.realtime.emitAllRelevant(
      [stay.room.roomNumber],
      ['HOUSEKEEPING', 'RECEPTION'],
      SocketEvents.ROOM_UPDATED,
      updated,
    );
    return updated;
  }

  @Get('maintenance/requests')
  async getMaintenanceRequests(@CurrentUser() user: JwtPayload) {
    const stay = await this.resolveActiveStay(user);
    return this.prisma.maintenanceTicket.findMany({
      where: { roomId: stay.roomId },
      orderBy: { createdAt: 'desc' },
    });
  }

  @Post('maintenance/requests')
  async createMaintenanceRequest(@CurrentUser() user: JwtPayload, @Body() body: any) {
    const stay = await this.resolveActiveStay(user);
    if (!body.title) throw new BadRequestException('Issue title is required');
    const ticket = await this.prisma.maintenanceTicket.create({
      data: {
        ticketNumber: `MNT-${stay.room.roomNumber}-${Date.now().toString().slice(-4)}`,
        roomId: stay.roomId,
        title: body.title,
        description: body.description || body.title,
        category: body.category || 'OTHER',
        priority: body.priority || 'MEDIUM',
        status: 'NEW',
        reportedByGuest: true,
      },
      include: { room: true },
    });
    this.realtime.emitAllRelevant(
      [stay.room.roomNumber],
      ['MAINTENANCE', 'RECEPTION'],
      SocketEvents.MAINTENANCE_UPDATED,
      ticket,
    );
    return ticket;
  }

  @Get('concierge/requests')
  async getConciergeRequests(@CurrentUser() user: JwtPayload) {
    const stay = await this.resolveActiveStay(user);
    return this.prisma.conciergeRequest.findMany({
      where: { stayId: stay.id },
      orderBy: { createdAt: 'desc' },
    });
  }

  @Post('concierge/requests')
  async createConciergeRequest(@CurrentUser() user: JwtPayload, @Body() body: any) {
    const stay = await this.resolveActiveStay(user);
    const req = await this.prisma.conciergeRequest.create({
      data: {
        requestNumber: `CNC-${stay.room.roomNumber}-${Date.now().toString().slice(-4)}`,
        roomId: stay.roomId,
        stayId: stay.id,
        type: body.type || 'TRAVEL_ASSISTANCE',
        title: body.title || 'Concierge Assistance',
        details: body.details || null,
        scheduledFor: body.scheduledFor ? new Date(body.scheduledFor) : null,
        priceCents: Number(body.priceCents || 0),
        status: 'NEW',
      },
      include: { room: true },
    });
    this.realtime.emitAllRelevant(
      [stay.room.roomNumber],
      ['CONCIERGE', 'RECEPTION'],
      SocketEvents.CONCIERGE_UPDATED,
      req,
    );
    return req;
  }

  @Get('spa/services')
  async getSpaServices() {
    return this.prisma.spaService.findMany({ where: { isAvailable: true } });
  }

  @Get('spa/appointments')
  async getSpaAppointments(@CurrentUser() user: JwtPayload) {
    const stay = await this.resolveActiveStay(user);
    return this.prisma.spaAppointment.findMany({
      where: { stayId: stay.id },
      include: { spaService: true },
      orderBy: { scheduledFor: 'asc' },
    });
  }

  @Post('spa/appointments')
  async bookSpaAppointment(@CurrentUser() user: JwtPayload, @Body() body: any) {
    const stay = await this.resolveActiveStay(user);
    const service = await this.prisma.spaService.findUnique({ where: { id: body.spaServiceId } });
    if (!service) throw new NotFoundException('Spa service not found');

    const appt = await this.prisma.spaAppointment.create({
      data: {
        bookingCode: `SPA-${stay.room.roomNumber}-${Date.now().toString().slice(-4)}`,
        spaServiceId: service.id,
        roomId: stay.roomId,
        stayId: stay.id,
        scheduledFor: body.scheduledFor ? new Date(body.scheduledFor) : new Date(Date.now() + 4 * 3600 * 1000),
        therapist: body.therapist || 'Aurelia Master Therapist',
        priceCents: service.priceCents,
        status: 'CONFIRMED',
        notes: body.notes || null,
      },
      include: { spaService: true, room: true },
    });

    await this.folioService.postEntry({
      stayId: stay.id,
      idempotencyKey: `spa:${appt.id}`,
      type: FolioEntryType.SPA,
      status: FolioEntryStatus.PENDING,
      departmentCode: 'SPA',
      description: `Spa Booking: ${service.nameEn} (${appt.bookingCode})`,
      subtotalCents: service.priceCents,
      applyTaxes: true,
      referenceType: 'SPA_APPOINTMENT',
      referenceId: appt.id,
    });

    this.realtime.emitAllRelevant([stay.room.roomNumber], ['SPA', 'RECEPTION'], SocketEvents.SPA_UPDATED, appt);
    return appt;
  }

  @Patch('spa/appointments/:id/cancel')
  async cancelSpaAppointment(@CurrentUser() user: JwtPayload, @Param('id') id: string) {
    const stay = await this.resolveActiveStay(user);
    const existing = await this.prisma.spaAppointment.findFirst({
      where: { id, stayId: stay.id },
    });
    if (!existing) throw new NotFoundException('Appointment not found');
    const updated = await this.prisma.spaAppointment.update({
      where: { id },
      data: { status: 'CANCELLED' },
      include: { spaService: true },
    });
    await this.folioService.voidPendingEntry(`spa:${id}`, stay.room.roomNumber);
    this.realtime.emitAllRelevant([stay.room.roomNumber], ['SPA'], SocketEvents.SPA_UPDATED, updated);
    return updated;
  }

  @Get('directory')
  async getDirectory() {
    const [items, config] = await Promise.all([
      this.prisma.hotelDirectoryItem.findMany({ orderBy: [{ category: 'asc' }, { sortOrder: 'asc' }] }),
      this.prisma.hotelConfig.findFirst(),
    ]);
    return { items, wifi: { ssid: config?.wifiSsid, password: config?.wifiPassword } };
  }

  @Get('offers')
  async getOffers() {
    return this.prisma.specialOffer.findMany({ where: { isActive: true }, orderBy: { sortOrder: 'asc' } });
  }

  @Get('messages')
  async getMessages(@CurrentUser() user: JwtPayload) {
    const stay = await this.resolveActiveStay(user);
    return this.prisma.guestMessage.findMany({
      where: { roomId: stay.roomId },
      orderBy: { createdAt: 'asc' },
    });
  }

  @Post('messages')
  async sendMessage(@CurrentUser() user: JwtPayload, @Body() body: any) {
    const stay = await this.resolveActiveStay(user);
    if (!body.body?.trim()) throw new BadRequestException('Message body is required');
    const msg = await this.prisma.guestMessage.create({
      data: {
        roomId: stay.roomId,
        stayId: stay.id,
        senderType: 'GUEST',
        category: body.category || 'GENERAL',
        subject: body.subject || null,
        body: body.body.trim(),
        status: 'OPEN',
      },
      include: { room: true },
    });
    this.realtime.emitAllRelevant(
      [stay.room.roomNumber],
      ['RECEPTION'],
      SocketEvents.MESSAGE_CREATED,
      msg,
    );
    return msg;
  }

  @Post('feedback')
  async submitFeedback(@CurrentUser() user: JwtPayload, @Body() body: any) {
    const stay = await this.resolveActiveStay(user);
    const rating = Math.max(1, Math.min(5, Math.round(Number(body.rating || 5))));
    const fb = await this.prisma.feedback.create({
      data: {
        roomId: stay.roomId,
        stayId: stay.id,
        guestId: stay.guestId,
        rating,
        category: body.category || 'OVERALL',
        comment: body.comment || null,
        resolved: rating >= 4,
      },
    });
    if (rating <= 3) {
      await this.prisma.notification.create({
        data: {
          departmentCode: 'RECEPTION',
          roomNumber: stay.room.roomNumber,
          title: `Service Recovery Alert — Room ${stay.room.roomNumber}`,
          body: `Guest rated ${body.category || 'OVERALL'} ${rating}/5: ${body.comment || 'No comment'}`,
          severity: 'URGENT',
        },
      });
    }
    return fb;
  }

  @Get('folio')
  async getFolio(@CurrentUser() user: JwtPayload) {
    const stay = await this.resolveActiveStay(user);
    return this.folioService.getFolioSummaryByStay(stay.id);
  }

  @Get('stay-extension')
  async getExtensions(@CurrentUser() user: JwtPayload) {
    const stay = await this.resolveActiveStay(user);
    return this.prisma.stayExtensionRequest.findMany({
      where: { stayId: stay.id },
      orderBy: { createdAt: 'desc' },
    });
  }

  @Post('stay-extension/quote')
  async quoteExtension(@CurrentUser() user: JwtPayload, @Body() body: { requestedCheckOutDate: string }) {
    const stay = await this.resolveActiveStay(user);
    const requested = new Date(body.requestedCheckOutDate);
    if (isNaN(requested.getTime()) || requested <= stay.expectedCheckOutAt) {
      throw new BadRequestException('Requested check-out date must be after your current check-out date');
    }
    const diffMs = requested.getTime() - stay.expectedCheckOutAt.getTime();
    const additionalNights = Math.max(1, Math.ceil(diffMs / (24 * 3600 * 1000)));
    const avail = await this.pmsAdapter.checkRoomExtensionAvailability(
      stay.roomId,
      stay.expectedCheckOutAt,
      requested,
    );
    const cfg = await this.prisma.hotelConfig.findFirst();
    const rawSubtotal = MoneyUtil.multiplyCents(stay.reservation.ratePerNightCents, additionalNights);
    const breakdown = MoneyUtil.computeCharge(rawSubtotal, cfg?.taxRateBps ?? 1000, 0, 0);

    return {
      currentCheckOutDate: stay.expectedCheckOutAt,
      requestedCheckOutDate: requested,
      additionalNights,
      ratePerNightCents: stay.reservation.ratePerNightCents,
      ...breakdown,
      currencyCode: cfg?.currencyCode ?? 'USD',
      availability: avail,
      note: 'Subject to final reception confirmation — reservation is not yet modified.',
    };
  }

  @Post('stay-extension')
  async submitExtension(@CurrentUser() user: JwtPayload, @Body() body: any) {
    const stay = await this.resolveActiveStay(user);
    const requested = new Date(body.requestedCheckOutDate);
    if (isNaN(requested.getTime()) || requested <= stay.expectedCheckOutAt) {
      throw new BadRequestException('Requested check-out date must be after current check-out date');
    }
    const diffMs = requested.getTime() - stay.expectedCheckOutAt.getTime();
    const additionalNights = Math.max(1, Math.ceil(diffMs / (24 * 3600 * 1000)));
    const avail = await this.pmsAdapter.checkRoomExtensionAvailability(
      stay.roomId,
      stay.expectedCheckOutAt,
      requested,
    );
    const cfg = await this.prisma.hotelConfig.findFirst();
    const rawSubtotal = MoneyUtil.multiplyCents(stay.reservation.ratePerNightCents, additionalNights);
    const breakdown = MoneyUtil.computeCharge(rawSubtotal, cfg?.taxRateBps ?? 1000, 0, 0);

    const ext = await this.prisma.stayExtensionRequest.create({
      data: {
        reservationId: stay.reservationId,
        stayId: stay.id,
        currentCheckOutDate: stay.expectedCheckOutAt,
        requestedCheckOutDate: requested,
        additionalNights,
        estimatedTotalCents: breakdown.totalCents,
        availabilityChecked: true,
        availabilityResult: avail.available ? 'AVAILABLE' : 'UNAVAILABLE',
        status: 'PENDING', // NEVER auto-confirmed without Reception approval!
        guestNote: body.guestNote || null,
      },
      include: {
        stay: { include: { room: true, guest: true } },
      },
    });

    await this.audit.log({
      actorRole: 'GUEST',
      action: 'STAY_EXTENSION_REQUESTED',
      entityType: 'StayExtensionRequest',
      entityId: ext.id,
      after: ext,
    });

    this.realtime.emitAllRelevant(
      [stay.room.roomNumber],
      ['RECEPTION'],
      SocketEvents.EXTENSION_CREATED,
      ext,
    );

    return { ...ext, availability: avail };
  }
}
