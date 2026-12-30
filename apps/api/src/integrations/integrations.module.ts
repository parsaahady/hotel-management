import { Global, Injectable, Module } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import * as crypto from 'crypto';

export interface AvailabilityResult {
  available: boolean;
  provider: string;
  isSimulated: true;
  message: string;
  checkedAt: string;
}

export interface PaymentCaptureResult {
  providerRef: string;
  maskedCard: string;
  status: 'CAPTURED';
  isSimulated: true;
  provider: string;
}

/**
 * Software Integration Adapters — Hardware/IoT are explicitly OUT OF SCOPE.
 * All external connectors are cleanly abstracted and clearly labeled SIMULATED in demo mode.
 */
@Injectable()
export class SimulatedPmsAdapter {
  constructor(private prisma: PrismaService) {}

  async checkRoomExtensionAvailability(
    roomId: string,
    currentCheckOut: Date,
    requestedCheckOut: Date,
  ): Promise<AvailabilityResult> {
    const room = await this.prisma.room.findUnique({ where: { id: roomId } });
    if (!room) {
      return {
        available: false,
        provider: 'Simulated PMS (Oracle OPERA / Mews Ready Adapter)',
        isSimulated: true,
        message: 'Room not found in PMS inventory',
        checkedAt: new Date().toISOString(),
      };
    }

    if (room.maintenanceStatus === 'OUT_OF_ORDER') {
      return {
        available: false,
        provider: 'Simulated PMS (Oracle OPERA / Mews Ready Adapter)',
        isSimulated: true,
        message: `Room ${room.roomNumber} is scheduled OUT_OF_ORDER during the requested window`,
        checkedAt: new Date().toISOString(),
      };
    }

    // Check overlapping confirmed reservations on same room type vs inventory
    const totalOfType = await this.prisma.room.count({
      where: {
        roomTypeId: room.roomTypeId,
        maintenanceStatus: { not: 'OUT_OF_ORDER' },
      },
    });
    const overlapping = await this.prisma.reservation.count({
      where: {
        roomTypeId: room.roomTypeId,
        status: { in: ['CONFIRMED', 'CHECKED_IN'] },
        checkInDate: { lt: requestedCheckOut },
        checkOutDate: { gt: currentCheckOut },
      },
    });
    const hasCapacity = overlapping < totalOfType;

    return {
      available: hasCapacity,
      provider: 'Simulated PMS (Oracle OPERA / Mews Ready Adapter)',
      isSimulated: true,
      message: hasCapacity
        ? `Available (simulated PMS check: ${totalOfType - overlapping} rooms of this category free)`
        : 'Unavailable — category sold out for requested dates',
      checkedAt: new Date().toISOString(),
    };
  }
}

@Injectable()
export class SimulatedPaymentAdapter {
  // Never accepts or stores raw PAN or CVV! Tokenized demo reference only.
  async capturePayment(amountCents: number, method: string): Promise<PaymentCaptureResult> {
    const suffix = crypto.randomBytes(4).toString('hex').toUpperCase();
    return {
      providerRef: `SIM-PAY-${Date.now()}-${suffix}`,
      maskedCard: method === 'CASH' ? 'CASH' : method === 'BANK_TRANSFER' ? 'WIRE' : '•••• 4242',
      status: 'CAPTURED',
      isSimulated: true,
      provider: `Simulated Payment Gateway (${amountCents} minor units)`,
    };
  }

  async refundPayment(amountCents: number) {
    const suffix = crypto.randomBytes(4).toString('hex').toUpperCase();
    return {
      providerRef: `SIM-REF-${Date.now()}-${suffix}`,
      isSimulated: true,
      status: 'REFUNDED',
      amountCents,
    };
  }
}

@Global()
@Module({
  providers: [SimulatedPmsAdapter, SimulatedPaymentAdapter],
  exports: [SimulatedPmsAdapter, SimulatedPaymentAdapter],
})
export class IntegrationsModule {}
