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
import { CurrentUser, JwtPayload, RequirePermissions } from '../../common/auth.guards';
import { PermissionCode, SocketEvents } from '@hotel-os/shared';

@Controller('api/housekeeping')
export class HousekeepingController {
  constructor(
    private prisma: PrismaService,
    private realtime: RealtimeGateway,
  ) {}

  @Get('dashboard')
  @RequirePermissions(PermissionCode.HOUSEKEEPING_READ)
  async getDashboard() {
    const [rooms, tasks, employees, lostAndFound] = await Promise.all([
      this.prisma.room.findMany({ include: { floor: true, roomType: true } }),
      this.prisma.housekeepingTask.findMany({
        include: { room: true, assignedEmployee: true, inspectedBy: true },
        orderBy: [{ priority: 'desc' }, { createdAt: 'desc' }],
        take: 120,
      }),
      this.prisma.employee.findMany({ where: { department: { code: 'HOUSEKEEPING' } } }),
      this.prisma.lostAndFoundItem.findMany({ include: { room: true }, orderBy: { foundAt: 'desc' }, take: 30 }),
    ]);

    const completedWithTimes = tasks.filter((t) => t.startedAt && t.completedAt);
    const avgCleanMins =
      completedWithTimes.length > 0
        ? Math.round(
            completedWithTimes.reduce(
              (s, t) => s + (new Date(t.completedAt!).getTime() - new Date(t.startedAt!).getTime()) / 60000,
              0,
            ) / completedWithTimes.length,
          )
        : 24;

    return {
      roomCounts: {
        total: rooms.length,
        dirty: rooms.filter((r) => r.housekeepingStatus === 'DIRTY').length,
        cleaning: rooms.filter((r) => r.housekeepingStatus === 'CLEANING').length,
        clean: rooms.filter((r) => r.housekeepingStatus === 'CLEAN').length,
        inspected: rooms.filter((r) => ['INSPECTED', 'READY'].includes(r.housekeepingStatus)).length,
        dnd: rooms.filter((r) => r.housekeepingStatus === 'DO_NOT_DISTURB').length,
        greenOption: rooms.filter((r) => r.greenOption).length,
      },
      pendingTasks: tasks.filter((t) => ['PENDING', 'ASSIGNED', 'IN_PROGRESS'].includes(t.status)).length,
      avgCleanMins,
      employees,
      lostAndFoundCount: lostAndFound.filter((i) => i.status === 'STORED').length,
    };
  }

  @Get('board')
  @RequirePermissions(PermissionCode.HOUSEKEEPING_READ)
  async getBoard() {
    return this.prisma.room.findMany({
      include: {
        floor: true,
        roomType: true,
        housekeepingTasks: {
          where: { status: { notIn: ['INSPECTED', 'CANCELLED'] } },
          include: { assignedEmployee: true },
          take: 2,
        },
      },
      orderBy: [{ floor: { number: 'asc' } }, { roomNumber: 'asc' }],
    });
  }

  @Get('tasks')
  @RequirePermissions(PermissionCode.HOUSEKEEPING_READ)
  async listTasks() {
    return this.prisma.housekeepingTask.findMany({
      include: { room: true, assignedEmployee: true, inspectedBy: true },
      orderBy: { createdAt: 'desc' },
      take: 100,
    });
  }

  @Post('tasks')
  @RequirePermissions(PermissionCode.HOUSEKEEPING_ASSIGN)
  async createTask(@Body() body: any) {
    const room = await this.prisma.room.findFirst({
      where: { OR: [{ id: body.roomId }, { roomNumber: body.roomNumber }] },
    });
    if (!room) throw new NotFoundException('Room not found');
    const task = await this.prisma.housekeepingTask.create({
      data: {
        roomId: room.id,
        taskType: body.taskType || 'FULL_CLEAN',
        priority: body.priority || 'MEDIUM',
        status: body.assignedEmployeeId ? 'ASSIGNED' : 'PENDING',
        assignedEmployeeId: body.assignedEmployeeId || null,
        notes: body.notes || null,
        checklistJson: JSON.stringify(body.checklist || [
          { label: 'Refresh linens & pillows', done: false },
          { label: 'Sanitize bathroom', done: false },
          { label: 'Restock amenities', done: false },
        ]),
      },
      include: { room: true, assignedEmployee: true },
    });
    this.realtime.emitAllRelevant([room.roomNumber], ['HOUSEKEEPING', 'RECEPTION'], SocketEvents.HOUSEKEEPING_UPDATED, task);
    return task;
  }

  @Patch('tasks/:id/assign')
  @RequirePermissions(PermissionCode.HOUSEKEEPING_ASSIGN)
  async assignTask(@Param('id') id: string, @Body() body: { employeeId: string }) {
    const updated = await this.prisma.housekeepingTask.update({
      where: { id },
      data: { assignedEmployeeId: body.employeeId, status: 'ASSIGNED' },
      include: { room: true, assignedEmployee: true },
    });
    this.realtime.emitAllRelevant([updated.room.roomNumber], ['HOUSEKEEPING'], SocketEvents.HOUSEKEEPING_UPDATED, updated);
    return updated;
  }

  @Patch('tasks/:id/status')
  @RequirePermissions(PermissionCode.HOUSEKEEPING_UPDATE)
  async updateTaskStatus(
    @Param('id') id: string,
    @Body() body: { status: string; checklist?: any[] },
    @CurrentUser() user: JwtPayload,
  ) {
    const task = await this.prisma.housekeepingTask.findUnique({ where: { id }, include: { room: true } });
    if (!task) throw new NotFoundException('Task not found');

    const updated = await this.prisma.housekeepingTask.update({
      where: { id },
      data: {
        status: body.status,
        checklistJson: body.checklist ? JSON.stringify(body.checklist) : task.checklistJson,
        startedAt: body.status === 'IN_PROGRESS' ? new Date() : task.startedAt,
        completedAt: body.status === 'COMPLETED' ? new Date() : task.completedAt,
        inspectedAt: body.status === 'INSPECTED' ? new Date() : task.inspectedAt,
        inspectedByEmployeeId: body.status === 'INSPECTED' ? user.employeeId || null : task.inspectedByEmployeeId,
      },
      include: { room: true, assignedEmployee: true },
    });

    // Synchronize room housekeeping state independently from occupancy
    const roomHkMap: Record<string, string> = {
      IN_PROGRESS: 'CLEANING',
      COMPLETED: 'CLEAN',
      INSPECTED: 'INSPECTED',
    };
    if (roomHkMap[body.status]) {
      const updatedRoom = await this.prisma.room.update({
        where: { id: task.roomId },
        data: {
          housekeepingStatus: roomHkMap[body.status],
          lastCleanedAt: body.status === 'COMPLETED' ? new Date() : undefined,
          lastInspectedAt: body.status === 'INSPECTED' ? new Date() : undefined,
        },
      });
      this.realtime.emitAllRelevant([task.room.roomNumber], ['HOUSEKEEPING', 'RECEPTION'], SocketEvents.ROOM_UPDATED, updatedRoom);
    }

    this.realtime.emitAllRelevant([task.room.roomNumber], ['HOUSEKEEPING', 'RECEPTION'], SocketEvents.HOUSEKEEPING_UPDATED, updated);
    return updated;
  }

  @Get('lost-and-found')
  @RequirePermissions(PermissionCode.HOUSEKEEPING_READ)
  async listLostAndFound() {
    return this.prisma.lostAndFoundItem.findMany({
      include: { room: true },
      orderBy: { foundAt: 'desc' },
    });
  }

  @Post('lost-and-found')
  @RequirePermissions(PermissionCode.HOUSEKEEPING_UPDATE)
  async createLostAndFound(@Body() body: any, @CurrentUser() user: JwtPayload) {
    const room = body.roomNumber
      ? await this.prisma.room.findUnique({ where: { roomNumber: body.roomNumber } })
      : null;
    return this.prisma.lostAndFoundItem.create({
      data: {
        code: `LF-${Date.now().toString().slice(-5)}`,
        roomId: room?.id || null,
        location: body.location || (room ? `Room ${room.roomNumber}` : 'Lobby'),
        itemName: body.itemName,
        description: body.description || '',
        category: body.category || 'PERSONAL',
        foundBy: body.foundBy || user.fullName,
        status: 'STORED',
      },
      include: { room: true },
    });
  }

  @Patch('lost-and-found/:id')
  @RequirePermissions(PermissionCode.HOUSEKEEPING_UPDATE)
  async updateLostAndFound(@Param('id') id: string, @Body() body: any) {
    return this.prisma.lostAndFoundItem.update({
      where: { id },
      data: {
        status: body.status,
        claimedByGuest: body.claimedByGuest,
        resolvedAt: ['RETURNED', 'DISPOSED'].includes(body.status) ? new Date() : null,
      },
      include: { room: true },
    });
  }
}
