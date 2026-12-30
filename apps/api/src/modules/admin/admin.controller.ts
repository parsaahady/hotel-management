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
import * as bcrypt from 'bcryptjs';
import { PrismaService } from '../../prisma/prisma.service';
import { AuditService } from '../../common/audit.service';
import { RealtimeGateway } from '../../realtime/realtime.gateway';
import { CurrentUser, JwtPayload, RequirePermissions } from '../../common/auth.guards';
import { PermissionCode, SocketEvents } from '@hotel-os/shared';

@Controller('api/admin')
export class AdminController {
  constructor(
    private prisma: PrismaService,
    private audit: AuditService,
    private realtime: RealtimeGateway,
  ) {}

  @Get('hotel')
  @RequirePermissions(PermissionCode.ADMIN_CONFIG)
  async getHotel() {
    const hotel = await this.prisma.hotel.findFirst({
      include: { config: true, floors: { orderBy: { number: 'asc' } }, roomTypes: true, departments: true },
    });
    return hotel;
  }

  @Patch('hotel')
  @RequirePermissions(PermissionCode.ADMIN_CONFIG)
  async updateHotel(@Body() body: any, @CurrentUser() user: JwtPayload) {
    const hotel = await this.prisma.hotel.findFirst({ include: { config: true } });
    if (!hotel) throw new NotFoundException('Hotel not found');

    if (body.nameEn || body.nameFa || body.city || body.phone || body.email) {
      await this.prisma.hotel.update({
        where: { id: hotel.id },
        data: {
          nameEn: body.nameEn ?? hotel.nameEn,
          nameFa: body.nameFa ?? hotel.nameFa,
          city: body.city ?? hotel.city,
          phone: body.phone ?? hotel.phone,
          email: body.email ?? hotel.email,
        },
      });
    }
    if (body.config && hotel.config) {
      await this.prisma.hotelConfig.update({
        where: { id: hotel.config.id },
        data: {
          currencyCode: body.config.currencyCode ?? hotel.config.currencyCode,
          taxRateBps: body.config.taxRateBps !== undefined ? Number(body.config.taxRateBps) : hotel.config.taxRateBps,
          serviceChargeBps:
            body.config.serviceChargeBps !== undefined
              ? Number(body.config.serviceChargeBps)
              : hotel.config.serviceChargeBps,
          timezone: body.config.timezone ?? hotel.config.timezone,
          defaultLang: body.config.defaultLang ?? hotel.config.defaultLang,
          wifiSsid: body.config.wifiSsid ?? hotel.config.wifiSsid,
          wifiPassword: body.config.wifiPassword ?? hotel.config.wifiPassword,
        },
      });
    }

    await this.audit.log({
      actorUserId: user.sub,
      actorRole: user.role,
      action: 'HOTEL_CONFIG_UPDATED',
      entityType: 'Hotel',
      entityId: hotel.id,
      after: body,
    });
    return this.prisma.hotel.findFirst({ include: { config: true } });
  }

  @Get('users')
  @RequirePermissions(PermissionCode.ADMIN_USERS)
  async listUsers() {
    return this.prisma.user.findMany({
      select: {
        id: true,
        email: true,
        fullName: true,
        phone: true,
        isActive: true,
        preferredLang: true,
        lastLoginAt: true,
        role: true,
        department: true,
        employee: true,
      },
      orderBy: { fullName: 'asc' },
    });
  }

  @Post('users')
  @RequirePermissions(PermissionCode.ADMIN_USERS)
  async createUser(@Body() body: any, @CurrentUser() user: JwtPayload) {
    if (!body.email || !body.fullName || !body.roleId) {
      throw new BadRequestException('email, fullName, and roleId are required');
    }
    const hash = await bcrypt.hash(body.password || 'Aurelia@2026!', 10);
    const created = await this.prisma.user.create({
      data: {
        email: body.email.toLowerCase().trim(),
        passwordHash: hash,
        fullName: body.fullName,
        phone: body.phone || null,
        roleId: body.roleId,
        departmentId: body.departmentId || null,
        isActive: true,
      },
      select: { id: true, email: true, fullName: true, role: true, department: true, isActive: true },
    });
    await this.audit.log({
      actorUserId: user.sub,
      actorRole: user.role,
      action: 'USER_CREATED',
      entityType: 'User',
      entityId: created.id,
      after: { email: created.email, fullName: created.fullName },
    });
    return created;
  }

  @Patch('users/:id')
  @RequirePermissions(PermissionCode.ADMIN_USERS)
  async updateUser(@Param('id') id: string, @Body() body: any, @CurrentUser() user: JwtPayload) {
    const updated = await this.prisma.user.update({
      where: { id },
      data: {
        isActive: body.isActive,
        fullName: body.fullName,
        roleId: body.roleId,
      },
      select: { id: true, email: true, fullName: true, isActive: true, role: true },
    });
    await this.audit.log({
      actorUserId: user.sub,
      actorRole: user.role,
      action: 'USER_UPDATED',
      entityType: 'User',
      entityId: id,
      after: body,
    });
    return updated;
  }

  @Get('roles')
  @RequirePermissions(PermissionCode.ADMIN_USERS)
  async listRoles() {
    const [roles, permissions] = await Promise.all([
      this.prisma.role.findMany({
        include: { permissions: { include: { permission: true } } },
        orderBy: { code: 'asc' },
      }),
      this.prisma.permission.findMany({ orderBy: [{ category: 'asc' }, { code: 'asc' }] }),
    ]);
    return {
      roles: roles.map((r) => ({
        ...r,
        permissionCodes: r.permissions.map((p) => p.permission.code),
      })),
      permissions,
    };
  }

  @Get('offers')
  @RequirePermissions(PermissionCode.ADMIN_CONFIG)
  async listOffers() {
    return this.prisma.specialOffer.findMany({ orderBy: { sortOrder: 'asc' } });
  }

  @Post('offers')
  @RequirePermissions(PermissionCode.ADMIN_CONFIG)
  async createOffer(@Body() body: any) {
    return this.prisma.specialOffer.create({
      data: {
        code: body.code || `OFR-${Date.now().toString().slice(-4)}`,
        titleEn: body.titleEn,
        titleFa: body.titleFa || body.titleEn,
        descriptionEn: body.descriptionEn || '',
        descriptionFa: body.descriptionFa || body.descriptionEn || '',
        category: body.category || 'DINING',
        discountLabel: body.discountLabel || '15% OFF',
        imageUrl: body.imageUrl || '/images/spa-wellness.jpg',
        validUntil: new Date(body.validUntil || Date.now() + 30 * 24 * 3600 * 1000),
        isActive: body.isActive ?? true,
      },
    });
  }

  @Patch('offers/:id')
  @RequirePermissions(PermissionCode.ADMIN_CONFIG)
  async updateOffer(@Param('id') id: string, @Body() body: any) {
    return this.prisma.specialOffer.update({
      where: { id },
      data: { isActive: body.isActive, discountLabel: body.discountLabel, titleEn: body.titleEn },
    });
  }

  @Get('integrations')
  @RequirePermissions(PermissionCode.ADMIN_CONFIG)
  async listIntegrations() {
    return this.prisma.integrationConfig.findMany({ orderBy: { type: 'asc' } });
  }

  @Patch('integrations/:id')
  @RequirePermissions(PermissionCode.ADMIN_CONFIG)
  async updateIntegration(@Param('id') id: string, @Body() body: any) {
    return this.prisma.integrationConfig.update({
      where: { id },
      data: { status: body.status, lastSyncAt: new Date() },
    });
  }

  @Get('audit-logs')
  @RequirePermissions(PermissionCode.ADMIN_AUDIT)
  async listAuditLogs(@Query('action') action?: string, @Query('entityType') entityType?: string) {
    const where: any = {};
    if (action) where.action = { contains: action };
    if (entityType) where.entityType = entityType;
    return this.prisma.auditLog.findMany({
      where,
      include: { actor: { select: { fullName: true, email: true } } },
      orderBy: { createdAt: 'desc' },
      take: 100,
    });
  }
}
