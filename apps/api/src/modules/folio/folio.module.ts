import {
  Injectable,
  NotFoundException,
  BadRequestException,
  Controller,
  Get,
  Post,
  Param,
  Body,
  Req,
} from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { MoneyUtil } from '../../common/money.util';
import { AuditService } from '../../common/audit.service';
import { RealtimeGateway } from '../../realtime/realtime.gateway';
import { SimulatedPaymentAdapter } from '../../integrations/integrations.module';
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

@Injectable()
export class FolioService {
  constructor(
    private prisma: PrismaService,
    private audit: AuditService,
    private realtime: RealtimeGateway,
    private paymentAdapter: SimulatedPaymentAdapter,
  ) {}

  async getHotelTaxConfig() {
    const cfg = await this.prisma.hotelConfig.findFirst();
    return {
      currencyCode: cfg?.currencyCode ?? 'USD',
      taxRateBps: cfg?.taxRateBps ?? 1000,
      serviceChargeBps: cfg?.serviceChargeBps ?? 500,
    };
  }

  async ensureFolioForStay(stayId: string) {
    let folio = await this.prisma.folio.findUnique({ where: { stayId } });
    if (!folio) {
      const stay = await this.prisma.stay.findUnique({
        where: { id: stayId },
        include: { room: true },
      });
      if (!stay) throw new NotFoundException('Stay not found');
      const cfg = await this.getHotelTaxConfig();
      folio = await this.prisma.folio.create({
        data: {
          folioNumber: `FOL-${stay.room.roomNumber}-${Date.now().toString().slice(-5)}`,
          stayId,
          currencyCode: cfg.currencyCode,
          status: 'OPEN',
        },
      });
    }
    return folio;
  }

  /**
   * Idempotent ledger entry creation.
   * Never duplicates charges sharing the same idempotencyKey.
   */
  async postEntry(params: {
    stayId: string;
    idempotencyKey?: string;
    type: string;
    status: string;
    departmentCode: string;
    description: string;
    subtotalCents: number;
    applyTaxes?: boolean;
    serviceChargeBpsOverride?: number;
    isCredit?: boolean;
    referenceType?: string;
    referenceId?: string;
    parentEntryId?: string;
    actorUserId?: string | null;
    actorRole?: string;
  }) {
    if (params.idempotencyKey) {
      const existing = await this.prisma.folioEntry.findUnique({
        where: { idempotencyKey: params.idempotencyKey },
      });
      if (existing) {
        return { entry: existing, duplicatePrevented: true };
      }
    }

    const folio = await this.ensureFolioForStay(params.stayId);
    const cfg = await this.getHotelTaxConfig();
    const isCredit = params.isCredit === true;

    let amountCents = Math.abs(Math.round(params.subtotalCents));
    let taxCents = 0;
    let serviceChargeCents = 0;
    let totalCents = amountCents;

    if (params.applyTaxes && !isCredit) {
      const breakdown = MoneyUtil.computeCharge(
        amountCents,
        cfg.taxRateBps,
        params.serviceChargeBpsOverride ?? 0,
        0,
      );
      amountCents = breakdown.subtotalCents;
      taxCents = breakdown.taxCents;
      serviceChargeCents = breakdown.serviceChargeCents;
      totalCents = breakdown.totalCents;
    }

    if (isCredit) {
      amountCents = -amountCents;
      totalCents = -Math.abs(totalCents);
    }

    const entry = await this.prisma.folioEntry.create({
      data: {
        folioId: folio.id,
        parentEntryId: params.parentEntryId || null,
        idempotencyKey: params.idempotencyKey || null,
        type: params.type,
        status: params.status,
        departmentCode: params.departmentCode,
        description: params.description,
        amountCents,
        taxCents,
        serviceChargeCents,
        totalCents,
        currencyCode: cfg.currencyCode,
        referenceType: params.referenceType || null,
        referenceId: params.referenceId || null,
        createdByUserId: params.actorUserId || null,
      },
    });

    const stay = await this.prisma.stay.findUnique({
      where: { id: params.stayId },
      include: { room: true },
    });
    if (stay) {
      this.realtime.emitAllRelevant(
        [stay.room.roomNumber],
        ['RECEPTION', 'FINANCE'],
        SocketEvents.FOLIO_UPDATED,
        { stayId: params.stayId, roomNumber: stay.room.roomNumber, entry },
      );
    }

    return { entry, duplicatePrevented: false };
  }

  /**
   * Finalize a PENDING charge entry into POSTED (or create POSTED directly if missing)
   * without duplicating the financial impact.
   */
  async finalizeOrPostOrderCharge(params: {
    stayId: string;
    idempotencyKey: string;
    type: string;
    departmentCode: string;
    description: string;
    amountCents: number;
    taxCents: number;
    serviceChargeCents: number;
    totalCents: number;
    referenceType: string;
    referenceId: string;
    actorUserId?: string | null;
    actorRole?: string;
  }) {
    const existing = await this.prisma.folioEntry.findUnique({
      where: { idempotencyKey: params.idempotencyKey },
    });
    const folio = await this.ensureFolioForStay(params.stayId);
    const stay = await this.prisma.stay.findUnique({
      where: { id: params.stayId },
      include: { room: true },
    });

    let entry;
    if (existing) {
      if (existing.status === FolioEntryStatus.POSTED) {
        return { entry: existing, duplicatePrevented: true };
      }
      entry = await this.prisma.folioEntry.update({
        where: { id: existing.id },
        data: { status: FolioEntryStatus.POSTED, postedAt: new Date() },
      });
    } else {
      entry = await this.prisma.folioEntry.create({
        data: {
          folioId: folio.id,
          idempotencyKey: params.idempotencyKey,
          type: params.type,
          status: FolioEntryStatus.POSTED,
          departmentCode: params.departmentCode,
          description: params.description,
          amountCents: params.amountCents,
          taxCents: params.taxCents,
          serviceChargeCents: params.serviceChargeCents,
          totalCents: params.totalCents,
          currencyCode: folio.currencyCode,
          referenceType: params.referenceType,
          referenceId: params.referenceId,
          createdByUserId: params.actorUserId || null,
          postedAt: new Date(),
        },
      });
    }

    await this.audit.log({
      actorUserId: params.actorUserId,
      actorRole: params.actorRole || 'SYSTEM',
      action: 'FOLIO_CHARGE_FINALIZED',
      entityType: 'FolioEntry',
      entityId: entry.id,
      after: entry,
    });

    if (stay) {
      this.realtime.emitAllRelevant(
        [stay.room.roomNumber],
        ['RECEPTION', 'FINANCE'],
        SocketEvents.FOLIO_UPDATED,
        { stayId: params.stayId, roomNumber: stay.room.roomNumber, entry },
      );
    }

    return { entry, duplicatePrevented: false };
  }

  async voidPendingEntry(idempotencyKey: string, roomNumber?: string) {
    const existing = await this.prisma.folioEntry.findUnique({
      where: { idempotencyKey },
    });
    if (!existing || existing.status === FolioEntryStatus.POSTED) return null;
    const updated = await this.prisma.folioEntry.update({
      where: { id: existing.id },
      data: { status: FolioEntryStatus.VOIDED },
    });
    if (roomNumber) {
      this.realtime.emitAllRelevant(
        [roomNumber],
        ['RECEPTION', 'FINANCE'],
        SocketEvents.FOLIO_UPDATED,
        { roomNumber, entry: updated },
      );
    }
    return updated;
  }

  async getFolioSummaryByStay(stayId: string) {
    const stay = await this.prisma.stay.findUnique({
      where: { id: stayId },
      include: {
        room: { include: { roomType: true } },
        guest: true,
        reservation: true,
        folio: {
          include: {
            entries: { orderBy: { createdAt: 'desc' } },
            payments: { orderBy: { createdAt: 'desc' } },
            refunds: { orderBy: { createdAt: 'desc' } },
          },
        },
      },
    });
    if (!stay) throw new NotFoundException('Stay not found');

    const folio = stay.folio || (await this.ensureFolioForStay(stayId));
    const entries = await this.prisma.folioEntry.findMany({
      where: { folioId: folio.id },
      orderBy: { createdAt: 'desc' },
    });
    const payments = await this.prisma.payment.findMany({
      where: { folioId: folio.id },
      orderBy: { createdAt: 'desc' },
    });
    const refunds = await this.prisma.refund.findMany({
      where: { folioId: folio.id },
      orderBy: { createdAt: 'desc' },
    });

    const postedEntries = entries.filter((e) => e.status === FolioEntryStatus.POSTED);
    const pendingEntries = entries.filter((e) => e.status === FolioEntryStatus.PENDING);

    const postedChargesCents = MoneyUtil.sumCents(
      postedEntries
        .filter((e) => e.totalCents > 0 && e.type !== FolioEntryType.PAYMENT)
        .map((e) => e.totalCents),
    );
    const pendingChargesCents = MoneyUtil.sumCents(
      pendingEntries.filter((e) => e.totalCents > 0).map((e) => e.totalCents),
    );
    const creditsAndAdjustmentsCents = MoneyUtil.sumCents(
      postedEntries
        .filter((e) => e.totalCents < 0 && e.type !== FolioEntryType.PAYMENT)
        .map((e) => Math.abs(e.totalCents)),
    );
    const paymentsCents = MoneyUtil.sumCents(payments.map((p) => p.amountCents));
    const refundsCents = MoneyUtil.sumCents(refunds.map((r) => r.amountCents));
    const totalTaxCents = MoneyUtil.sumCents(postedEntries.map((e) => e.taxCents));
    const totalServiceChargeCents = MoneyUtil.sumCents(
      postedEntries.map((e) => e.serviceChargeCents),
    );

    const finalizedBalanceCents =
      postedChargesCents - creditsAndAdjustmentsCents - paymentsCents + refundsCents;
    const projectedBalanceCents = finalizedBalanceCents + pendingChargesCents;

    return {
      folio: {
        id: folio.id,
        folioNumber: folio.folioNumber,
        currencyCode: folio.currencyCode,
        status: folio.status,
      },
      stay: {
        id: stay.id,
        roomNumber: stay.room.roomNumber,
        roomTypeName: stay.room.roomType.nameEn,
        guestName: stay.guest.fullName,
        checkInAt: stay.actualCheckInAt,
        expectedCheckOutAt: stay.expectedCheckOutAt,
        confirmationCode: stay.reservation.confirmationCode,
      },
      totals: {
        postedChargesCents,
        pendingChargesCents,
        creditsAndAdjustmentsCents,
        paymentsCents,
        refundsCents,
        totalTaxCents,
        totalServiceChargeCents,
        balanceDueCents: finalizedBalanceCents,
        projectedBalanceCents,
      },
      entries,
      postedEntries,
      pendingEntries,
      payments,
      refunds,
    };
  }

  async addManualCharge(stayId: string, body: any, user: JwtPayload, idempotencyKey?: string) {
    if (!body.amountCents || Number(body.amountCents) <= 0) {
      throw new BadRequestException('Charge amountCents must be positive');
    }
    const result = await this.postEntry({
      stayId,
      idempotencyKey: idempotencyKey || body.idempotencyKey,
      type: body.type || FolioEntryType.ADJUSTMENT,
      status: FolioEntryStatus.POSTED,
      departmentCode: body.departmentCode || 'RECEPTION',
      description: body.description || 'Manual front-desk charge',
      subtotalCents: Math.round(Number(body.amountCents)),
      applyTaxes: body.applyTaxes ?? true,
      referenceType: 'MANUAL_CHARGE',
      actorUserId: user.sub,
      actorRole: user.role,
    });
    await this.audit.log({
      actorUserId: user.sub,
      actorRole: user.role,
      action: 'FOLIO_MANUAL_CHARGE',
      entityType: 'FolioEntry',
      entityId: result.entry.id,
      after: result.entry,
    });
    return result;
  }

  async addAdjustment(stayId: string, body: any, user: JwtPayload) {
    if (!body.amountCents || Number(body.amountCents) === 0 || !body.reason) {
      throw new BadRequestException('Adjustment requires non-zero amountCents and reason');
    }
    const raw = Math.round(Number(body.amountCents));
    const result = await this.postEntry({
      stayId,
      idempotencyKey: body.idempotencyKey,
      type: raw < 0 ? FolioEntryType.DISCOUNT : FolioEntryType.ADJUSTMENT,
      status: FolioEntryStatus.POSTED,
      departmentCode: 'FINANCE',
      description: `Adjustment: ${body.reason}`,
      subtotalCents: Math.abs(raw),
      isCredit: raw < 0,
      parentEntryId: body.parentEntryId,
      referenceType: 'ADJUSTMENT',
      actorUserId: user.sub,
      actorRole: user.role,
    });
    await this.audit.log({
      actorUserId: user.sub,
      actorRole: user.role,
      action: 'FOLIO_ADJUSTMENT_CREATED',
      entityType: 'FolioEntry',
      entityId: result.entry.id,
      after: { reason: body.reason, amountCents: raw },
    });
    return result;
  }

  async recordPayment(stayId: string, body: any, user: JwtPayload) {
    const amountCents = Math.round(Number(body.amountCents));
    if (!amountCents || amountCents <= 0) {
      throw new BadRequestException('Payment amountCents must be positive');
    }
    const folio = await this.ensureFolioForStay(stayId);
    const method = body.method || 'SIMULATED_GATEWAY';
    const capture = await this.paymentAdapter.capturePayment(amountCents, method);

    const payment = await this.prisma.payment.create({
      data: {
        folioId: folio.id,
        amountCents,
        currencyCode: folio.currencyCode,
        method,
        providerRef: capture.providerRef,
        maskedCard: capture.maskedCard,
        status: capture.status,
        isSimulated: true,
        note: body.note || 'Simulated payment captured',
        createdByUserId: user.sub,
      },
    });

    await this.postEntry({
      stayId,
      idempotencyKey: `payment:${payment.id}`,
      type: FolioEntryType.PAYMENT,
      status: FolioEntryStatus.POSTED,
      departmentCode: 'FINANCE',
      description: `Payment (${method} ${capture.maskedCard}) — SIMULATED`,
      subtotalCents: amountCents,
      isCredit: true,
      referenceType: 'PAYMENT',
      referenceId: payment.id,
      actorUserId: user.sub,
      actorRole: user.role,
    });

    await this.audit.log({
      actorUserId: user.sub,
      actorRole: user.role,
      action: 'FOLIO_PAYMENT_CAPTURED',
      entityType: 'Payment',
      entityId: payment.id,
      after: payment,
    });

    return { payment, isSimulated: true };
  }

  async recordRefund(stayId: string, body: any, user: JwtPayload) {
    const amountCents = Math.round(Number(body.amountCents));
    if (!amountCents || amountCents <= 0 || !body.reason) {
      throw new BadRequestException('Refund requires positive amountCents and reason');
    }
    const folio = await this.ensureFolioForStay(stayId);
    const sim = await this.paymentAdapter.refundPayment(amountCents);
    const refund = await this.prisma.refund.create({
      data: {
        folioId: folio.id,
        paymentId: body.paymentId || null,
        amountCents,
        currencyCode: folio.currencyCode,
        reason: body.reason,
        providerRef: sim.providerRef,
        isSimulated: true,
        createdByUserId: user.sub,
      },
    });
    await this.postEntry({
      stayId,
      idempotencyKey: `refund:${refund.id}`,
      type: FolioEntryType.REFUND,
      status: FolioEntryStatus.POSTED,
      departmentCode: 'FINANCE',
      description: `Refund: ${body.reason} (SIMULATED)`,
      subtotalCents: amountCents,
      isCredit: false,
      referenceType: 'REFUND',
      referenceId: refund.id,
      actorUserId: user.sub,
      actorRole: user.role,
    });
    return { refund, isSimulated: true };
  }
}

@Controller('api/folio')
export class FolioController {
  constructor(private folioService: FolioService) {}

  @Get(':stayId')
  @RequirePermissions(PermissionCode.FOLIO_READ)
  getFolio(@Param('stayId') stayId: string) {
    return this.folioService.getFolioSummaryByStay(stayId);
  }

  @Post(':stayId/charges')
  @RequirePermissions(PermissionCode.FOLIO_POST)
  addCharge(
    @Param('stayId') stayId: string,
    @Body() body: any,
    @Req() req: any,
    @CurrentUser() user: JwtPayload,
  ) {
    const idempotencyKey = req.headers['idempotency-key'] as string | undefined;
    return this.folioService.addManualCharge(stayId, body, user, idempotencyKey);
  }

  @Post(':stayId/adjustments')
  @RequirePermissions(PermissionCode.FOLIO_ADJUST)
  addAdjustment(
    @Param('stayId') stayId: string,
    @Body() body: any,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.folioService.addAdjustment(stayId, body, user);
  }

  @Post(':stayId/payments')
  @RequirePermissions(PermissionCode.FOLIO_PAY)
  recordPayment(
    @Param('stayId') stayId: string,
    @Body() body: any,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.folioService.recordPayment(stayId, body, user);
  }

  @Post(':stayId/refunds')
  @RequirePermissions(PermissionCode.FOLIO_ADJUST)
  recordRefund(
    @Param('stayId') stayId: string,
    @Body() body: any,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.folioService.recordRefund(stayId, body, user);
  }

  @Get(':stayId/invoice')
  @RequirePermissions(PermissionCode.FOLIO_READ)
  async getInvoice(@Param('stayId') stayId: string) {
    const summary = await this.folioService.getFolioSummaryByStay(stayId);
    return {
      invoiceNumber: `INV-${summary.folio.folioNumber}`,
      issuedAt: new Date().toISOString(),
      hotelName: 'Aurelia Grand Hotel & Residences',
      ...summary,
    };
  }
}
