import {
  Injectable,
  CanActivate,
  ExecutionContext,
  UnauthorizedException,
  ForbiddenException,
  SetMetadata,
  createParamDecorator,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import * as jwt from 'jsonwebtoken';
import { PrismaService } from '../prisma/prisma.service';
import { PermissionCode, RoleCode } from '@hotel-os/shared';

export const IS_PUBLIC_KEY = 'isPublic';
export const PERMISSIONS_KEY = 'permissions';

export const Public = () => SetMetadata(IS_PUBLIC_KEY, true);
export const RequirePermissions = (...permissions: PermissionCode[]) =>
  SetMetadata(PERMISSIONS_KEY, permissions);

export interface JwtPayload {
  sub: string;
  email: string;
  fullName: string;
  role: RoleCode;
  departmentCode: string | null;
  permissions: PermissionCode[];
  employeeId?: string | null;
  roomNumber?: string | null;
  roomId?: string | null;
  stayId?: string | null;
  guestId?: string | null;
  sessionVersion?: number | null;
  isDemoSession?: boolean;
  iss?: string;
  aud?: string;
}

export const CurrentUser = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): JwtPayload => {
    const request = ctx.switchToHttp().getRequest();
    return request.user;
  },
);

export function getJwtConfig() {
  return {
    secret: process.env.JWT_SECRET || 'aurelia-hotel-os-dev-secret-change-in-production-min-32-chars',
    issuer: process.env.JWT_ISSUER || 'aurelia-hotel-os',
    audience: process.env.JWT_AUDIENCE || 'aurelia-hotel-os-clients',
  };
}

export function signToken(payload: Omit<JwtPayload, 'iss' | 'aud'>, expiresIn: jwt.SignOptions['expiresIn'] = '12h') {
  const cfg = getJwtConfig();
  return jwt.sign(payload, cfg.secret, {
    algorithm: 'HS256',
    issuer: cfg.issuer,
    audience: cfg.audience,
    expiresIn,
  });
}

export function verifyToken(token: string): JwtPayload {
  const cfg = getJwtConfig();
  return jwt.verify(token, cfg.secret, {
    algorithms: ['HS256'], // Strict allowlist per OWASP ASVS 5.0 V9
    issuer: cfg.issuer,
    audience: cfg.audience,
  }) as JwtPayload;
}

@Injectable()
export class AuthGuard implements CanActivate {
  constructor(
    private reflector: Reflector,
    private prisma: PrismaService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic) return true;

    const request = context.switchToHttp().getRequest();
    const authHeader: string | undefined = request.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new UnauthorizedException('Authentication token required');
    }

    const token = authHeader.slice(7).trim();
    let payload: JwtPayload;
    try {
      payload = verifyToken(token);
    } catch {
      throw new UnauthorizedException('Invalid or expired session token');
    }

    // Guest room session revocation check (ASVS 5.0 V7)
    if (payload.role === RoleCode.GUEST) {
      if (!payload.roomNumber || !payload.stayId || typeof payload.sessionVersion !== 'number') {
        throw new UnauthorizedException('Invalid guest room session');
      }
      const room = await this.prisma.room.findUnique({
        where: { roomNumber: payload.roomNumber },
        select: { id: true, guestSessionVersion: true },
      });
      const stay = await this.prisma.stay.findUnique({
        where: { id: payload.stayId },
        select: { status: true, roomId: true },
      });
      if (
        !room ||
        !stay ||
        stay.status !== 'ACTIVE' ||
        stay.roomId !== room.id ||
        room.guestSessionVersion !== payload.sessionVersion
      ) {
        throw new UnauthorizedException('Guest room session has been revoked upon checkout');
      }
    }

    request.user = payload;
    return true;
  }
}

@Injectable()
export class PermissionsGuard implements CanActivate {
  constructor(private reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const required = this.reflector.getAllAndOverride<PermissionCode[]>(PERMISSIONS_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (!required || required.length === 0) return true;

    const request = context.switchToHttp().getRequest();
    const user: JwtPayload | undefined = request.user;
    if (!user) throw new UnauthorizedException('Authentication required');

    // SYSTEM_ADMIN has all permissions except impersonating a guest room scope
    if (user.role === RoleCode.SYSTEM_ADMIN) return true;

    const hasAll = required.every((perm) => user.permissions?.includes(perm));
    if (!hasAll) {
      throw new ForbiddenException(`Insufficient permissions: requires ${required.join(', ')}`);
    }
    return true;
  }
}

/**
 * Strictly enforces anti-IDOR room isolation for guest endpoints (/api/guest/room/:roomNumber/*).
 * Guests can ONLY access their own active room; staff cannot spoof guest endpoints unless room matches.
 */
@Injectable()
export class RoomScopeGuard implements CanActivate {
  constructor(private prisma: PrismaService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();
    const user: JwtPayload | undefined = request.user;
    const requestedRoom = request.params.roomNumber;

    if (!user) throw new UnauthorizedException('Authentication required');

    if (user.role !== RoleCode.GUEST || user.roomNumber !== requestedRoom) {
      await this.prisma.auditLog.create({
        data: {
          actorUserId: user.role === RoleCode.GUEST ? null : user.sub,
          actorRole: user.role,
          action: 'SECURITY_CROSS_ROOM_ACCESS_DENIED',
          entityType: 'Room',
          entityId: requestedRoom || 'unknown',
          afterJson: JSON.stringify({
            attemptedRoom: requestedRoom,
            userRoom: user.roomNumber || null,
            path: request.originalUrl,
          }),
          ipAddress: request.ip || null,
        },
      }).catch(() => undefined);

      throw new ForbiddenException(
        `Access denied: session is not authorized for Room ${requestedRoom}`,
      );
    }

    return true;
  }
}
