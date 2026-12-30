import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { PrismaModule } from './prisma/prisma.module';
import { AuditModule } from './common/audit.service';
import { RealtimeModule } from './realtime/realtime.module';
import { IntegrationsModule } from './integrations/integrations.module';
import { OutboxWorker } from './outbox/outbox.worker';
import { AuthGuard, PermissionsGuard } from './common/auth.guards';
import { HealthAndResetController } from './health.controller';
import { AuthController, DemoController } from './modules/auth/auth.module';
import { FolioController, FolioService } from './modules/folio/folio.module';
import { GuestController } from './modules/guest/guest.controller';
import { RoomsController } from './modules/rooms/rooms.controller';
import { RestaurantController } from './modules/restaurant/restaurant.controller';
import { LaundryController } from './modules/laundry/laundry.controller';
import { HousekeepingController } from './modules/housekeeping/housekeeping.controller';
import { MaintenanceController } from './modules/maintenance/maintenance.controller';
import { ServicesController } from './modules/services/services.controller';
import { AnalyticsController } from './modules/analytics/analytics.controller';
import { AdminController } from './modules/admin/admin.controller';

@Module({
  imports: [PrismaModule, AuditModule, RealtimeModule, IntegrationsModule],
  controllers: [
    HealthAndResetController,
    AuthController,
    DemoController,
    FolioController,
    GuestController,
    RoomsController,
    RestaurantController,
    LaundryController,
    HousekeepingController,
    MaintenanceController,
    ServicesController,
    AnalyticsController,
    AdminController,
  ],
  providers: [
    FolioService,
    OutboxWorker,
    { provide: APP_GUARD, useClass: AuthGuard },
    { provide: APP_GUARD, useClass: PermissionsGuard },
  ],
})
export class AppModule {}
