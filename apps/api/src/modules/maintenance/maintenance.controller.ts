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
import { CurrentUser, JwtPayload, RequirePermissions } from '../../common/auth.guards';
import { PermissionCode, SocketEvents } from '@hotel-os/shared';

@Controller('api/maintenance')
export class MaintenanceController {
  constructor(
    private prisma: PrismaService,
    private realtime: RealtimeGateway,
    private audit: AuditService,
  ) {}

  @Get('dashboard')
  @RequirePermissions(PermissionCode.MAINTENANCE_READ)
  async getDashboard() {
    const [tickets, assets, preventive, employees] = await Promise.all([
      this.prisma.maintenanceTicket.findMany({
        include: { room: true, asset: true, assignedEmployee: true },
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.asset.findMany({ include: { room: true } }),
      this.prisma.preventiveSchedule.findMany({ orderBy: { nextDueAt: 'asc' } }),
      this.prisma.employee.findMany({ where: { department: { code: 'MAINTENANCE' } } }),
    ]);

    return {
      counts: {
        total: tickets.length,
        open: tickets.filter((t) => !['CLOSED', 'VERIFIED'].includes(t.status)).length,
        urgent: tickets.filter((t) => t.priority === 'URGENT' && t.status !== 'CLOSED').length,
        escalated: tickets.filter((t) => t.escalatedToManagement).length,
        blockedRooms: tickets.filter((t) => t.blocksRoom && !['VERIFIED', 'CLOSED'].includes(t.status)).length,
      },
      assetsCount: assets.length,
      preventiveDue: preventive.filter((p) => p.status !== 'COMPLETED').length,
      employees,
    };
  }

  @Get('tickets')
  @RequirePermissions(PermissionCode.MAINTENANCE_READ)
  async listTickets() {
    return this.prisma.maintenanceTicket.findMany({
      include: { room: true, asset: true, assignedEmployee: true },
      orderBy: { createdAt: 'desc' },
    });
  }

  @Post('tickets')
  @RequirePermissions(PermissionCode.MAINTENANCE_WRITE)
  async createTicket(@Body() body: any, @CurrentUser() user: JwtPayload) {
    const room = body.roomNumber
      ? await this.prisma.room.findUnique({ where: { roomNumber: body.roomNumber } })
      : null;

    const ticket = await this.prisma.maintenanceTicket.create({
      data: {
        ticketNumber: `MNT-${Date.now().toString().slice(-5)}`,
        roomId: room?.id || null,
        assetId: body.assetId || null,
        title: body.title,
        description: body.description || body.title,
        category: body.category || 'OTHER',
        priority: body.priority || 'MEDIUM',
        status: body.assignedEmployeeId ? 'ASSIGNED' : 'NEW',
        blocksRoom: Boolean(body.blocksRoom),
        escalatedToManagement: body.priority === 'URGENT',
        assignedEmployeeId: body.assignedEmployeeId || null,
      },
      include: { room: true, asset: true, assignedEmployee: true },
    });

    if (room && body.blocksRoom) {
      const updatedRoom = await this.prisma.room.update({
        where: { id: room.id },
        data: { maintenanceStatus: 'OUT_OF_ORDER', housekeepingStatus: 'OUT_OF_SERVICE' },
      });
      this.realtime.emitAllRelevant([room.roomNumber], ['RECEPTION', 'HOUSEKEEPING', 'MAINTENANCE'], SocketEvents.ROOM_UPDATED, updatedRoom);
    }

    await this.audit.log({
      actorUserId: user.sub,
      actorRole: user.role,
      action: 'MAINTENANCE_TICKET_CREATED',
      entityType: 'MaintenanceTicket',
      entityId: ticket.id,
      after: ticket,
    });

    this.realtime.emitAllRelevant(
      room ? [room.roomNumber] : [],
      ['MAINTENANCE', 'RECEPTION'],
      SocketEvents.MAINTENANCE_UPDATED,
      ticket,
    );
    return ticket;
  }

  @Patch('tickets/:id')
  @RequirePermissions(PermissionCode.MAINTENANCE_WRITE)
  async updateTicket(
    @Param('id') id: string,
    @Body() body: any,
    @CurrentUser() user: JwtPayload,
  ) {
    const existing = await this.prisma.maintenanceTicket.findUnique({ where: { id }, include: { room: true } });
    if (!existing) throw new NotFoundException('Ticket not found');

    const blocksRoom = body.blocksRoom !== undefined ? Boolean(body.blocksRoom) : existing.blocksRoom;
    const status = body.status ?? existing.status;

    const updated = await this.prisma.maintenanceTicket.update({
      where: { id },
      data: {
        status,
        priority: body.priority ?? existing.priority,
        assignedEmployeeId: body.assignedEmployeeId !== undefined ? body.assignedEmployeeId : existing.assignedEmployeeId,
        blocksRoom,
        escalatedToManagement: body.escalatedToManagement ?? existing.escalatedToManagement,
        resolutionNotes: body.resolutionNotes !== undefined ? body.resolutionNotes : existing.resolutionNotes,
        completedAt: status === 'COMPLETED' ? new Date() : existing.completedAt,
        verifiedAt: status === 'VERIFIED' || status === 'CLOSED' ? new Date() : existing.verifiedAt,
      },
      include: { room: true, asset: true, assignedEmployee: true },
    });

    if (existing.roomId) {
      if (['VERIFIED', 'CLOSED'].includes(status)) {
        const updatedRoom = await this.prisma.room.update({
          where: { id: existing.roomId },
          data: { maintenanceStatus: 'OPERATIONAL', housekeepingStatus: 'DIRTY' },
        });
        this.realtime.emitAllRelevant([existing.room!.roomNumber], ['RECEPTION', 'HOUSEKEEPING', 'MAINTENANCE'], SocketEvents.ROOM_UPDATED, updatedRoom);
      } else if (blocksRoom) {
        const updatedRoom = await this.prisma.room.update({
          where: { id: existing.roomId },
          data: { maintenanceStatus: 'OUT_OF_ORDER', housekeepingStatus: 'OUT_OF_SERVICE' },
        });
        this.realtime.emitAllRelevant([existing.room!.roomNumber], ['RECEPTION', 'HOUSEKEEPING', 'MAINTENANCE'], SocketEvents.ROOM_UPDATED, updatedRoom);
      }
    }

    await this.audit.log({
      actorUserId: user.sub,
      actorRole: user.role,
      action: 'MAINTENANCE_TICKET_UPDATED',
      entityType: 'MaintenanceTicket',
      entityId: id,
      after: { status, blocksRoom, escalated: updated.escalatedToManagement },
    });

    this.realtime.emitAllRelevant(
      existing.room ? [existing.room.roomNumber] : [],
      ['MAINTENANCE', 'RECEPTION'],
      SocketEvents.MAINTENANCE_UPDATED,
      updated,
    );
    return updated;
  }

  @Get('assets')
  @RequirePermissions(PermissionCode.MAINTENANCE_READ)
  async listAssets() {
    return this.prisma.asset.findMany({
      include: { room: true, _count: { select: { tickets: true } } },
      orderBy: { assetCode: 'asc' },
    });
  }

  @Post('assets')
  @RequirePermissions(PermissionCode.MAINTENANCE_WRITE)
  async createAsset(@Body() body: any) {
    return this.prisma.asset.create({
      data: {
        assetCode: body.assetCode || `AST-${Date.now().toString().slice(-4)}`,
        name: body.name,
        category: body.category || 'HVAC',
        location: body.location || 'Mechanical Room',
        status: 'OPERATIONAL',
      },
    });
  }

  @Get('preventive')
  @RequirePermissions(PermissionCode.MAINTENANCE_READ)
  async listPreventive() {
    return this.prisma.preventiveSchedule.findMany({ orderBy: { nextDueAt: 'asc' } });
  }

  @Patch('preventive/:id')
  @RequirePermissions(PermissionCode.MAINTENANCE_WRITE)
  async markPreventiveDone(@Param('id') id: string) {
    const existing = await this.prisma.preventiveSchedule.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('Schedule not found');
    const next = new Date(Date.now() + existing.frequencyDays * 24 * 3600 * 1000);
    return this.prisma.preventiveSchedule.update({
      where: { id },
      data: { lastRunAt: new Date(), nextDueAt: next, status: 'SCHEDULED' },
    });
  }
}
