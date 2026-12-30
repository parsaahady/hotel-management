import {
  Controller,
  Get,
  Post,
  Patch,
  Param,
  Body,
  Query,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { MoneyUtil } from '../../common/money.util';
import { AuditService } from '../../common/audit.service';
import { RealtimeGateway } from '../../realtime/realtime.gateway';
import { SimulatedPmsAdapter } from '../../integrations/integrations.module';
import { FolioService } from '../folio/folio.module';
import {
  CurrentUser,
  JwtPayload,
  RequirePermissions,
} from '../../common/auth.guards';
import {
  FolioEntryStatus,
  FolioEntryType,
  PermissionCode,
  SocketEvents,
} from '@hotel-os/shared';

@Controller('api')
export class RoomsController {
  constructor(
    private prisma: PrismaService,
    private folioService: FolioService,
    private realtime: RealtimeGateway,
    private audit: AuditService,
    private pmsAdapter: SimulatedPmsAdapter,
  ) {}

  @Get('rooms')
  @RequirePermissions(PermissionCode.ROOMS_READ)
  async listRooms(
    @Query('floor') floor?: string,
    @Query('roomType') roomType?: string,
    @Query('occupancy') occupancy?: string,
    @Query('housekeeping') housekeeping?: string,
    @Query('maintenance') maintenance?: string,
    @Query('search') search?: string,
  ) {
    const where: any = {};
    if (floor) where.floor = { number: Number(floor) };
    if (roomType) where.roomType = { code: roomType };
    if (occupancy) where.occupancyStatus = occupancy;
    if (housekeeping) where.housekeepingStatus = housekeeping;
    if (maintenance) where.maintenanceStatus = maintenance;
    if (search) where.roomNumber = { contains: search.trim() };

    const [rooms, floors, roomTypes] = await Promise.all([
      this.prisma.room.findMany({
        where,
        include: {
          floor: true,
          roomType: true,
          stays: {
            where: { status: 'ACTIVE' },
            include: { guest: true, reservation: true, folio: true },
            take: 1,
          },
          _count: {
            select: {
              housekeepingTasks: { where: { status: { notIn: ['INSPECTED', 'CANCELLED'] } } },
              maintenanceTickets: { where: { status: { notIn: ['CLOSED', 'VERIFIED'] } } },
              restaurantOrders: { where: { status: { notIn: ['DELIVERED', 'CANCELLED'] } } },
            },
          },
        },
        orderBy: [{ floor: { number: 'asc' } }, { roomNumber: 'asc' }],
      }),
      this.prisma.floor.findMany({ orderBy: { number: 'asc' } }),
      this.prisma.roomType.findMany({ orderBy: { baseRateCents: 'asc' } }),
    ]);

    const summary = {
      total: rooms.length,
      occupied: rooms.filter((r) => r.occupancyStatus === 'OCCUPIED').length,
      vacant: rooms.filter((r) => r.occupancyStatus === 'VACANT').length,
      arrivals: rooms.filter((r) => r.occupancyStatus === 'RESERVED_ARRIVAL').length,
      dueOut: rooms.filter((r) => r.occupancyStatus === 'DUE_OUT').length,
      clean: rooms.filter((r) => ['CLEAN', 'READY'].includes(r.housekeepingStatus)).length,
      dirty: rooms.filter((r) => r.housekeepingStatus === 'DIRTY').length,
      inspected: rooms.filter((r) => r.housekeepingStatus === 'INSPECTED').length,
      outOfOrder: rooms.filter((r) => r.maintenanceStatus === 'OUT_OF_ORDER').length,
      dnd: rooms.filter((r) => r.housekeepingStatus === 'DO_NOT_DISTURB').length,
    };

    return { rooms, floors, roomTypes, summary };
  }

  @Get('rooms/:id')
  @RequirePermissions(PermissionCode.ROOMS_READ)
  async getRoomDetail(@Param('id') id: string) {
    const room = await this.prisma.room.findFirst({
      where: { OR: [{ id }, { roomNumber: id }] },
      include: {
        floor: true,
        roomType: true,
        stays: {
          where: { status: 'ACTIVE' },
          include: { guest: { include: { preferences: true } }, reservation: true, folio: true },
          take: 1,
        },
        housekeepingTasks: { orderBy: { createdAt: 'desc' }, take: 5, include: { assignedEmployee: true } },
        maintenanceTickets: { orderBy: { createdAt: 'desc' }, take: 5 },
        restaurantOrders: { orderBy: { createdAt: 'desc' }, take: 5, include: { items: true } },
        laundryOrders: { orderBy: { createdAt: 'desc' }, take: 5, include: { items: true } },
      },
    });
    if (!room) throw new NotFoundException('Room not found');
    const activeStay = room.stays[0];
    const folioSummary = activeStay
      ? await this.folioService.getFolioSummaryByStay(activeStay.id)
      : null;
    return { room, activeStay, folioSummary };
  }

  @Patch('rooms/:id/status')
  @RequirePermissions(PermissionCode.ROOMS_WRITE)
  async updateRoomStatus(
    @Param('id') id: string,
    @Body() body: { occupancyStatus?: string; housekeepingStatus?: string; maintenanceStatus?: string; notes?: string },
    @CurrentUser() user: JwtPayload,
  ) {
    const room = await this.prisma.room.findUnique({ where: { id } });
    if (!room) throw new NotFoundException('Room not found');
    const updated = await this.prisma.room.update({
      where: { id },
      data: {
        occupancyStatus: body.occupancyStatus ?? room.occupancyStatus,
        housekeepingStatus: body.housekeepingStatus ?? room.housekeepingStatus,
        maintenanceStatus: body.maintenanceStatus ?? room.maintenanceStatus,
        notes: body.notes !== undefined ? body.notes : room.notes,
      },
    });
    await this.audit.log({
      actorUserId: user.sub,
      actorRole: user.role,
      action: 'ROOM_STATUS_UPDATED',
      entityType: 'Room',
      entityId: room.roomNumber,
      before: room,
      after: updated,
    });
    this.realtime.emitAllRelevant(
      [room.roomNumber],
      ['RECEPTION', 'HOUSEKEEPING', 'MAINTENANCE'],
      SocketEvents.ROOM_UPDATED,
      updated,
    );
    return updated;
  }

  @Post('rooms/:id/checkin')
  @RequirePermissions(PermissionCode.ROOMS_CHECKIN)
  async checkIn(@Param('id') id: string, @Body() body: any, @CurrentUser() user: JwtPayload) {
    const room = await this.prisma.room.findUnique({
      where: { id },
      include: { roomType: true },
    });
    if (!room) throw new NotFoundException('Room not found');
    if (room.maintenanceStatus === 'OUT_OF_ORDER') {
      throw new BadRequestException('Cannot check into an OUT_OF_ORDER room');
    }

    const guestName = (body.guestName || 'Walk-in Guest').trim();
    const guestEmail = (body.guestEmail || `guest.${Date.now()}@example.com`).toLowerCase();
    const checkOutDate = body.checkOutDate
      ? new Date(body.checkOutDate)
      : new Date(Date.now() + 2 * 24 * 3600 * 1000);
    const nights = Math.max(1, Math.ceil((checkOutDate.getTime() - Date.now()) / (24 * 3600 * 1000)));

    const guest = await this.prisma.guest.upsert({
      where: { email: guestEmail },
      update: { fullName: guestName },
      create: {
        fullName: guestName,
        email: guestEmail,
        phone: body.phone || '+98 21 0000 0000',
        vipLevel: body.vipLevel || 'STANDARD',
      },
    });

    const reservation = await this.prisma.reservation.create({
      data: {
        confirmationCode: `AUR-${Math.floor(100000 + Math.random() * 899999)}`,
        guestId: guest.id,
        roomTypeId: room.roomTypeId,
        checkInDate: new Date(),
        checkOutDate,
        adults: Number(body.adults || 2),
        ratePerNightCents: room.roomType.baseRateCents,
        status: 'CHECKED_IN',
        source: 'DIRECT',
      },
    });

    const stay = await this.prisma.stay.create({
      data: {
        reservationId: reservation.id,
        guestId: guest.id,
        roomId: room.id,
        expectedCheckOutAt: checkOutDate,
        status: 'ACTIVE',
      },
    });

    await this.folioService.postEntry({
      stayId: stay.id,
      idempotencyKey: `room_init:${stay.id}`,
      type: FolioEntryType.ROOM_CHARGE,
      status: FolioEntryStatus.POSTED,
      departmentCode: 'RECEPTION',
      description: `${room.roomType.nameEn} (${nights} night${nights > 1 ? 's' : ''})`,
      subtotalCents: MoneyUtil.multiplyCents(room.roomType.baseRateCents, nights),
      applyTaxes: true,
      actorUserId: user.sub,
      actorRole: user.role,
    });

    const updatedRoom = await this.prisma.room.update({
      where: { id: room.id },
      data: {
        occupancyStatus: 'OCCUPIED',
        guestSessionVersion: { increment: 1 },
      },
    });

    await this.audit.log({
      actorUserId: user.sub,
      actorRole: user.role,
      action: 'GUEST_CHECKED_IN',
      entityType: 'Stay',
      entityId: stay.id,
      after: { roomNumber: room.roomNumber, guestName },
    });

    this.realtime.emitAllRelevant([room.roomNumber], ['RECEPTION', 'HOUSEKEEPING'], SocketEvents.ROOM_UPDATED, updatedRoom);
    return { stay, room: updatedRoom, guest, reservation };
  }

  @Post('rooms/:id/checkout')
  @RequirePermissions(PermissionCode.ROOMS_CHECKOUT)
  async checkOut(@Param('id') id: string, @CurrentUser() user: JwtPayload) {
    const room = await this.prisma.room.findUnique({
      where: { id },
      include: { stays: { where: { status: 'ACTIVE' }, take: 1 } },
    });
    if (!room) throw new NotFoundException('Room not found');
    const stay = room.stays[0];
    if (!stay) throw new BadRequestException('No active stay in this room');

    await this.prisma.stay.update({
      where: { id: stay.id },
      data: { status: 'CHECKED_OUT', actualCheckOutAt: new Date() },
    });
    await this.prisma.reservation.update({
      where: { id: stay.reservationId },
      data: { status: 'CHECKED_OUT' },
    });
    await this.prisma.folio.updateMany({
      where: { stayId: stay.id },
      data: { status: 'CLOSED' },
    });

    // Critical security requirement: increment guestSessionVersion to immediately revoke old room JWT!
    const updatedRoom = await this.prisma.room.update({
      where: { id: room.id },
      data: {
        occupancyStatus: 'VACANT',
        housekeepingStatus: 'DIRTY',
        greenOption: false,
        guestSessionVersion: { increment: 1 },
      },
    });

    // Automatically enqueue checkout turnaround housekeeping task
    await this.prisma.housekeepingTask.create({
      data: {
        roomId: room.id,
        taskType: 'FULL_CLEAN',
        status: 'PENDING',
        priority: 'HIGH',
        notes: 'Checkout departure turnaround clean',
        checklistJson: JSON.stringify([
          { label: 'Strip & replace all linens', done: false },
          { label: 'Deep clean bathroom & amenities', done: false },
          { label: 'Inspect minibar & safe', done: false },
          { label: 'Final supervisor inspection', done: false },
        ]),
      },
    });

    // Notify guest tablet to immediately purge session
    this.realtime.emitToRoom(room.roomNumber, SocketEvents.SESSION_REVOKED, {
      roomNumber: room.roomNumber,
      reason: 'CHECKOUT_COMPLETED',
    });
    this.realtime.emitAllRelevant([room.roomNumber], ['RECEPTION', 'HOUSEKEEPING'], SocketEvents.ROOM_UPDATED, updatedRoom);

    await this.audit.log({
      actorUserId: user.sub,
      actorRole: user.role,
      action: 'GUEST_CHECKED_OUT_SESSION_REVOKED',
      entityType: 'Room',
      entityId: room.roomNumber,
      after: { stayId: stay.id, newSessionVersion: updatedRoom.guestSessionVersion },
    });

    return { ok: true, room: updatedRoom, revokedStayId: stay.id };
  }

  @Post('rooms/:id/move')
  @RequirePermissions(PermissionCode.ROOMS_WRITE)
  async moveRoom(
    @Param('id') id: string,
    @Body() body: { targetRoomId: string; reason?: string },
    @CurrentUser() user: JwtPayload,
  ) {
    const source = await this.prisma.room.findUnique({
      where: { id },
      include: { stays: { where: { status: 'ACTIVE' }, take: 1 } },
    });
    const target = await this.prisma.room.findUnique({ where: { id: body.targetRoomId } });
    if (!source || !target) throw new NotFoundException('Source or target room not found');
    const stay = source.stays[0];
    if (!stay) throw new BadRequestException('No active stay to move');
    if (target.occupancyStatus !== 'VACANT' || target.maintenanceStatus === 'OUT_OF_ORDER') {
      throw new BadRequestException('Target room must be VACANT and operational');
    }

    await this.prisma.stay.update({ where: { id: stay.id }, data: { roomId: target.id } });
    await this.prisma.room.update({
      where: { id: source.id },
      data: { occupancyStatus: 'VACANT', housekeepingStatus: 'DIRTY', guestSessionVersion: { increment: 1 } },
    });
    await this.prisma.room.update({
      where: { id: target.id },
      data: { occupancyStatus: 'OCCUPIED', guestSessionVersion: { increment: 1 } },
    });
    await this.prisma.roomAssignment.create({
      data: { stayId: stay.id, roomId: target.id, reason: body.reason || 'Guest room move' },
    });

    await this.audit.log({
      actorUserId: user.sub,
      actorRole: user.role,
      action: 'ROOM_MOVE',
      entityType: 'Stay',
      entityId: stay.id,
      before: { roomNumber: source.roomNumber },
      after: { roomNumber: target.roomNumber, reason: body.reason },
    });

    this.realtime.emitAllRelevant([source.roomNumber, target.roomNumber], ['RECEPTION', 'HOUSEKEEPING'], SocketEvents.ROOM_UPDATED, { moved: true });
    return { ok: true, from: source.roomNumber, to: target.roomNumber };
  }

  @Get('reservations')
  @RequirePermissions(PermissionCode.RESERVATIONS_READ)
  async listReservations(@Query('status') status?: string, @Query('search') search?: string) {
    const where: any = {};
    if (status) where.status = status;
    if (search) {
      where.OR = [
        { confirmationCode: { contains: search } },
        { guest: { fullName: { contains: search } } },
      ];
    }
    return this.prisma.reservation.findMany({
      where,
      include: { guest: true, roomType: true, stay: { include: { room: true } } },
      orderBy: { checkInDate: 'desc' },
      take: 100,
    });
  }

  @Post('reservations')
  @RequirePermissions(PermissionCode.RESERVATIONS_WRITE)
  async createReservation(@Body() body: any, @CurrentUser() user: JwtPayload) {
    const roomType = await this.prisma.roomType.findUnique({ where: { id: body.roomTypeId } });
    if (!roomType) throw new NotFoundException('Room type not found');

    const guest = await this.prisma.guest.upsert({
      where: { email: (body.guestEmail || `res.${Date.now()}@example.com`).toLowerCase() },
      update: { fullName: body.guestName || 'New Guest' },
      create: {
        fullName: body.guestName || 'New Guest',
        email: (body.guestEmail || `res.${Date.now()}@example.com`).toLowerCase(),
        phone: body.phone || '+98 21 0000 0000',
        vipLevel: body.vipLevel || 'STANDARD',
      },
    });

    const res = await this.prisma.reservation.create({
      data: {
        confirmationCode: `AUR-${Math.floor(100000 + Math.random() * 899999)}`,
        guestId: guest.id,
        roomTypeId: roomType.id,
        checkInDate: new Date(body.checkInDate),
        checkOutDate: new Date(body.checkOutDate),
        adults: Number(body.adults || 2),
        children: Number(body.children || 0),
        ratePerNightCents: roomType.baseRateCents,
        status: 'CONFIRMED',
        source: body.source || 'DIRECT',
        specialRequests: body.specialRequests || null,
        isGroupBooking: Boolean(body.isGroupBooking),
        groupName: body.groupName || null,
      },
      include: { guest: true, roomType: true },
    });

    await this.audit.log({
      actorUserId: user.sub,
      actorRole: user.role,
      action: 'RESERVATION_CREATED',
      entityType: 'Reservation',
      entityId: res.id,
      after: res,
    });
    return res;
  }

  @Post('reservations/:id/cancel')
  @RequirePermissions(PermissionCode.RESERVATIONS_WRITE)
  async cancelReservation(@Param('id') id: string, @CurrentUser() user: JwtPayload) {
    const updated = await this.prisma.reservation.update({
      where: { id },
      data: { status: 'CANCELLED' },
    });
    await this.audit.log({
      actorUserId: user.sub,
      actorRole: user.role,
      action: 'RESERVATION_CANCELLED',
      entityType: 'Reservation',
      entityId: id,
    });
    return updated;
  }

  @Get('reservations/extensions')
  @RequirePermissions(PermissionCode.RESERVATIONS_READ)
  async listExtensions() {
    return this.prisma.stayExtensionRequest.findMany({
      include: {
        stay: { include: { room: { include: { roomType: true } }, guest: true } },
        reservation: true,
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  @Post('reservations/extensions/:id/approve')
  @RequirePermissions(PermissionCode.EXTENSIONS_APPROVE)
  async approveExtension(
    @Param('id') id: string,
    @Body() body: { receptionNote?: string },
    @CurrentUser() user: JwtPayload,
  ) {
    const ext = await this.prisma.stayExtensionRequest.findUnique({
      where: { id },
      include: { stay: { include: { room: true } }, reservation: true },
    });
    if (!ext) throw new NotFoundException('Extension request not found');
    if (ext.status !== 'PENDING') {
      throw new BadRequestException('Extension request already reviewed');
    }

    const avail = await this.pmsAdapter.checkRoomExtensionAvailability(
      ext.stay.roomId,
      ext.currentCheckOutDate,
      ext.requestedCheckOutDate,
    );
    if (!avail.available) {
      throw new BadRequestException(avail.message);
    }

    const updated = await this.prisma.stayExtensionRequest.update({
      where: { id },
      data: {
        status: 'APPROVED',
        availabilityChecked: true,
        availabilityResult: 'AVAILABLE',
        receptionNote: body.receptionNote || 'Approved by Front Desk (simulated PMS confirmed)',
        reviewedByUserId: user.sub,
        reviewedAt: new Date(),
      },
      include: { stay: { include: { room: true, guest: true } } },
    });

    await this.prisma.stay.update({
      where: { id: ext.stayId },
      data: { expectedCheckOutAt: ext.requestedCheckOutDate },
    });
    await this.prisma.reservation.update({
      where: { id: ext.reservationId },
      data: { checkOutDate: ext.requestedCheckOutDate },
    });

    // Post additional room nights charge idempotently
    await this.folioService.postEntry({
      stayId: ext.stayId,
      idempotencyKey: `stay_extension:${ext.id}`,
      type: FolioEntryType.ROOM_CHARGE,
      status: FolioEntryStatus.POSTED,
      departmentCode: 'RECEPTION',
      description: `Stay Extension (+${ext.additionalNights} night${ext.additionalNights > 1 ? 's' : ''})`,
      subtotalCents: MoneyUtil.multiplyCents(ext.reservation.ratePerNightCents, ext.additionalNights),
      applyTaxes: true,
      referenceType: 'STAY_EXTENSION',
      referenceId: ext.id,
      actorUserId: user.sub,
      actorRole: user.role,
    });

    await this.prisma.notification.create({
      data: {
        roomNumber: ext.stay.room.roomNumber,
        title: 'Stay Extension Approved',
        body: `Your stay has been extended by ${ext.additionalNights} night(s).`,
        severity: 'SUCCESS',
      },
    });

    this.realtime.emitAllRelevant(
      [ext.stay.room.roomNumber],
      ['RECEPTION'],
      SocketEvents.EXTENSION_UPDATED,
      updated,
    );
    return updated;
  }

  @Post('reservations/extensions/:id/reject')
  @RequirePermissions(PermissionCode.EXTENSIONS_APPROVE)
  async rejectExtension(
    @Param('id') id: string,
    @Body() body: { receptionNote?: string },
    @CurrentUser() user: JwtPayload,
  ) {
    const ext = await this.prisma.stayExtensionRequest.findUnique({
      where: { id },
      include: { stay: { include: { room: true } } },
    });
    if (!ext) throw new NotFoundException('Extension request not found');
    const updated = await this.prisma.stayExtensionRequest.update({
      where: { id },
      data: {
        status: 'REJECTED',
        receptionNote: body.receptionNote || 'Unable to extend due to full occupancy',
        reviewedByUserId: user.sub,
        reviewedAt: new Date(),
      },
      include: { stay: { include: { room: true, guest: true } } },
    });
    this.realtime.emitAllRelevant([ext.stay.room.roomNumber], ['RECEPTION'], SocketEvents.EXTENSION_UPDATED, updated);
    return updated;
  }

  @Get('guests')
  @RequirePermissions(PermissionCode.RESERVATIONS_READ)
  async listGuests(@Query('search') search?: string) {
    return this.prisma.guest.findMany({
      where: search
        ? {
            OR: [
              { fullName: { contains: search } },
              { email: { contains: search } },
            ],
          }
        : undefined,
      include: {
        preferences: true,
        stays: { include: { room: true }, orderBy: { actualCheckInAt: 'desc' }, take: 3 },
      },
      orderBy: [{ vipLevel: 'desc' }, { updatedAt: 'desc' }],
      take: 60,
    });
  }

  @Get('reception/handovers')
  @RequirePermissions(PermissionCode.ROOMS_READ)
  async listHandovers() {
    return this.prisma.shiftHandover.findMany({
      include: { employee: true },
      orderBy: { createdAt: 'desc' },
      take: 20,
    });
  }

  @Post('reception/handovers')
  @RequirePermissions(PermissionCode.ROOMS_WRITE)
  async createHandover(@Body() body: any, @CurrentUser() user: JwtPayload) {
    const emp = user.employeeId
      ? await this.prisma.employee.findUnique({ where: { id: user.employeeId } })
      : await this.prisma.employee.findFirst();
    if (!emp) throw new BadRequestException('No employee profile linked');
    return this.prisma.shiftHandover.create({
      data: {
        employeeId: emp.id,
        shift: body.shift || 'DAY',
        summary: body.summary,
        vipNotes: body.vipNotes || null,
        openIssues: body.openIssues || null,
      },
      include: { employee: true },
    });
  }

  @Get('reception/messages')
  @RequirePermissions(PermissionCode.ROOMS_READ)
  async listMessages() {
    return this.prisma.guestMessage.findMany({
      include: { room: true },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });
  }

  @Patch('reception/messages/:id/reply')
  @RequirePermissions(PermissionCode.ROOMS_WRITE)
  async replyMessage(
    @Param('id') id: string,
    @Body() body: { replyBody: string },
    @CurrentUser() user: JwtPayload,
  ) {
    const updated = await this.prisma.guestMessage.update({
      where: { id },
      data: {
        replyBody: body.replyBody,
        repliedBy: user.fullName,
        repliedAt: new Date(),
        status: 'RESOLVED',
      },
      include: { room: true },
    });
    this.realtime.emitAllRelevant([updated.room.roomNumber], ['RECEPTION'], SocketEvents.MESSAGE_CREATED, updated);
    return updated;
  }
}
