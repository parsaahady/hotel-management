import {
  WebSocketGateway,
  WebSocketServer,
  OnGatewayConnection,
  OnGatewayDisconnect,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { RoleCode } from '@hotel-os/shared';
import { verifyToken } from '../common/auth.guards';

@WebSocketGateway({
  cors: {
    origin: '*',
    credentials: true,
  },
  transports: ['websocket', 'polling'],
})
export class RealtimeGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server: Server;

  handleConnection(client: Socket) {
    try {
      const token =
        (client.handshake.auth?.token as string) ||
        (client.handshake.headers?.authorization?.replace('Bearer ', '') ?? '');
      if (!token) {
        client.disconnect();
        return;
      }
      const user = verifyToken(token);
      client.data.user = user;

      if (user.role === RoleCode.GUEST && user.roomNumber) {
        client.join(`room:${user.roomNumber}`);
      } else {
        if (user.departmentCode) client.join(`dept:${user.departmentCode}`);
        if (user.role === RoleCode.HOTEL_MANAGER || user.role === RoleCode.SYSTEM_ADMIN) {
          client.join('management');
          client.join('admin');
          // Managers & Admins observe all operational streams
          ['RECEPTION', 'RESTAURANT', 'KITCHEN', 'LAUNDRY', 'HOUSEKEEPING', 'MAINTENANCE', 'CONCIERGE', 'SPA'].forEach(
            (d) => client.join(`dept:${d}`),
          );
        }
        if (user.role === RoleCode.RESTAURANT_MANAGER || user.role === RoleCode.KITCHEN_STAFF) {
          client.join('dept:RESTAURANT');
          client.join('dept:KITCHEN');
        }
        if (user.role === RoleCode.LAUNDRY_MANAGER || user.role === RoleCode.LAUNDRY_STAFF) {
          client.join('dept:LAUNDRY');
        }
        if (user.role === RoleCode.HOUSEKEEPING_MANAGER || user.role === RoleCode.HOUSEKEEPING_STAFF) {
          client.join('dept:HOUSEKEEPING');
        }
        if (user.role === RoleCode.RECEPTIONIST) {
          client.join('dept:RECEPTION');
          client.join('dept:CONCIERGE');
          client.join('dept:HOUSEKEEPING');
        }
        if (user.role === RoleCode.MAINTENANCE_STAFF) {
          client.join('dept:MAINTENANCE');
        }
      }
    } catch {
      client.disconnect();
    }
  }

  handleDisconnect(_client: Socket) {
    // Cleanup handled automatically by Socket.IO
  }

  emitToRoom(roomNumber: string, event: string, payload: unknown) {
    this.server?.to(`room:${roomNumber}`).emit(event, payload);
  }

  emitToDepartment(departmentCode: string, event: string, payload: unknown) {
    this.server?.to(`dept:${departmentCode}`).emit(event, payload);
  }

  emitToManagement(event: string, payload: unknown) {
    this.server?.to('management').emit(event, payload);
  }

  emitBroadcast(event: string, payload: unknown) {
    this.server?.emit(event, payload);
  }

  emitAllRelevant(rooms: string[], departments: string[], event: string, payload: unknown) {
    const emitter = this.server;
    if (!emitter) return;
    const targets = new Set<string>([
      ...rooms.filter(Boolean).map((r) => `room:${r}`),
      ...departments.filter(Boolean).map((d) => `dept:${d}`),
      'management',
    ]);
    for (const target of targets) {
      emitter.to(target).emit(event, payload);
    }
  }
}
