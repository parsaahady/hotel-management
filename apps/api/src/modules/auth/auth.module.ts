import {
  Controller,
  Post,
  Get,
  Body,
  UnauthorizedException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import * as bcrypt from 'bcryptjs';
import { PrismaService } from '../../prisma/prisma.service';
import { AuditService } from '../../common/audit.service';
import {
  Public,
  CurrentUser,
  JwtPayload,
  signToken,
} from '../../common/auth.guards';
import {
  DEMO_ROOM_NUMBER,
  PermissionCode,
  ROLE_LABELS,
  ROLE_DEFAULT_ROUTE,
  RoleCode,
} from '@hotel-os/shared';

@Controller('api/auth')
export class AuthController {
  constructor(
    private prisma: PrismaService,
    private audit: AuditService,
  ) {}

  @Public()
  @Post('login')
  async login(@Body() body: { email: string; password: string }) {
    if (!body?.email || !body?.password) {
      throw new UnauthorizedException('Email and password are required');
    }
    const user = await this.prisma.user.findUnique({
      where: { email: body.email.toLowerCase().trim() },
      include: {
        role: { include: { permissions: { include: { permission: true } } } },
        department: true,
        employee: true,
      },
    });
    if (!user || !user.isActive) {
      throw new UnauthorizedException('Invalid credentials');
    }
    const ok = await bcrypt.compare(body.password, user.passwordHash);
    if (!ok) {
      throw new UnauthorizedException('Invalid credentials');
    }

    await this.prisma.user.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date() },
    });

    const permissions = user.role.permissions.map((rp) => rp.permission.code as PermissionCode);
    const payload: Omit<JwtPayload, 'iss' | 'aud'> = {
      sub: user.id,
      email: user.email,
      fullName: user.fullName,
      role: user.role.code as RoleCode,
      departmentCode: user.department?.code ?? null,
      permissions,
      employeeId: user.employee?.id ?? null,
      isDemoSession: false,
    };

    const accessToken = signToken(payload);
    await this.audit.log({
      actorUserId: user.id,
      actorRole: user.role.code,
      action: 'AUTH_LOGIN',
      entityType: 'User',
      entityId: user.id,
    });

    return {
      accessToken,
      user: payload,
      defaultRoute: ROLE_DEFAULT_ROUTE[payload.role] || '/',
    };
  }

  @Public()
  @Post('guest-session')
  async guestSession(@Body() body: { roomNumber: string; accessPin?: string }) {
    const roomNumber = (body?.roomNumber || DEMO_ROOM_NUMBER).trim();
    const room = await this.prisma.room.findUnique({
      where: { roomNumber },
      include: {
        stays: {
          where: { status: 'ACTIVE' },
          include: { guest: true },
          take: 1,
        },
      },
    });
    if (!room || room.stays.length === 0) {
      throw new NotFoundException(`No active guest stay found in Room ${roomNumber}`);
    }
    const stay = room.stays[0];
    const payload: Omit<JwtPayload, 'iss' | 'aud'> = {
      sub: stay.guest.id,
      email: stay.guest.email,
      fullName: stay.guest.fullName,
      role: RoleCode.GUEST,
      departmentCode: null,
      permissions: [],
      roomNumber: room.roomNumber,
      roomId: room.id,
      stayId: stay.id,
      guestId: stay.guest.id,
      sessionVersion: room.guestSessionVersion,
      isDemoSession: true,
    };
    const accessToken = signToken(payload, '24h');
    return {
      accessToken,
      user: payload,
      defaultRoute: `/guest/room/${room.roomNumber}`,
    };
  }

  @Get('me')
  async me(@CurrentUser() user: JwtPayload) {
    return { user };
  }

  @Post('logout')
  async logout(@CurrentUser() user: JwtPayload) {
    await this.audit.log({
      actorUserId: user.role === RoleCode.GUEST ? null : user.sub,
      actorRole: user.role,
      action: 'AUTH_LOGOUT',
      entityType: user.role === RoleCode.GUEST ? 'Room' : 'User',
      entityId: user.roomNumber || user.sub,
    });
    return { ok: true };
  }
}

@Controller('api/demo')
export class DemoController {
  constructor(
    private prisma: PrismaService,
    private audit: AuditService,
  ) {}

  private assertDemoEnabled() {
    if (process.env.DEMO_MODE === 'false') {
      throw new ForbiddenException('Demo mode is disabled in this environment');
    }
  }

  @Public()
  @Get('roles')
  async listDemoRoles() {
    this.assertDemoEnabled();
    const roles = Object.values(RoleCode).map((code) => ({
      role: code,
      labelEn: ROLE_LABELS[code].en,
      labelFa: ROLE_LABELS[code].fa,
      department: ROLE_LABELS[code].department,
      defaultRoute: ROLE_DEFAULT_ROUTE[code],
    }));
    const demoRoom = await this.prisma.room.findUnique({
      where: { roomNumber: DEMO_ROOM_NUMBER },
      include: { stays: { where: { status: 'ACTIVE' }, include: { guest: true }, take: 1 } },
    });
    return {
      demoMode: true,
      demoRoomNumber: DEMO_ROOM_NUMBER,
      demoRoomOccupied: Boolean(demoRoom?.stays.length),
      demoGuestName: demoRoom?.stays[0]?.guest.fullName ?? null,
      roles,
    };
  }

  @Public()
  @Post('switch-role')
  async switchRole(@Body() body: { role: RoleCode; roomNumber?: string }) {
    this.assertDemoEnabled();
    const role = body?.role;
    if (!role || !Object.values(RoleCode).includes(role)) {
      throw new NotFoundException('Unknown role');
    }

    if (role === RoleCode.GUEST) {
      const targetRoom = body.roomNumber || DEMO_ROOM_NUMBER;
      let room = await this.prisma.room.findUnique({
        where: { roomNumber: targetRoom },
        include: { stays: { where: { status: 'ACTIVE' }, include: { guest: true }, take: 1 } },
      });
      if (!room || room.stays.length === 0) {
        // Fallback to any active occupied room if demo room was checked out
        const fallbackStay = await this.prisma.stay.findFirst({
          where: { status: 'ACTIVE' },
          include: { room: true, guest: true },
        });
        if (!fallbackStay) {
          throw new NotFoundException('No active guest stays exist — run Demo Reset');
        }
        room = { ...fallbackStay.room, stays: [fallbackStay] } as any;
      }
      const stay = room!.stays[0];
      const payload: Omit<JwtPayload, 'iss' | 'aud'> = {
        sub: stay.guest.id,
        email: stay.guest.email,
        fullName: stay.guest.fullName,
        role: RoleCode.GUEST,
        departmentCode: null,
        permissions: [],
        roomNumber: room!.roomNumber,
        roomId: room!.id,
        stayId: stay.id,
        guestId: stay.guest.id,
        sessionVersion: room!.guestSessionVersion,
        isDemoSession: true,
      };
      return {
        accessToken: signToken(payload, '24h'),
        user: payload,
        defaultRoute: `/guest/room/${room!.roomNumber}`,
      };
    }

    const user = await this.prisma.user.findFirst({
      where: { role: { code: role }, isActive: true },
      include: {
        role: { include: { permissions: { include: { permission: true } } } },
        department: true,
        employee: true,
      },
    });
    if (!user) {
      throw new NotFoundException(`No seeded demo user found for role ${role}`);
    }

    const permissions = user.role.permissions.map((rp) => rp.permission.code as PermissionCode);
    const payload: Omit<JwtPayload, 'iss' | 'aud'> = {
      sub: user.id,
      email: user.email,
      fullName: user.fullName,
      role: user.role.code as RoleCode,
      departmentCode: user.department?.code ?? null,
      permissions,
      employeeId: user.employee?.id ?? null,
      isDemoSession: true,
    };

    await this.audit.log({
      actorUserId: user.id,
      actorRole: role,
      action: 'DEMO_ROLE_SWITCH',
      entityType: 'User',
      entityId: user.id,
    });

    return {
      accessToken: signToken(payload, '24h'),
      user: payload,
      defaultRoute: ROLE_DEFAULT_ROUTE[role],
    };
  }
}
