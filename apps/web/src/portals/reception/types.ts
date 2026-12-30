import {
  OccupancyStatus,
  HousekeepingStatus,
  MaintenanceStatus,
} from '@hotel-os/shared';
import { STATUS_BADGE_STYLES } from '../../design-system/tokens';

export interface FloorDto {
  id: string;
  number: number;
  nameEn: string;
  nameFa: string;
}

export interface RoomTypeDto {
  id: string;
  code: string;
  nameEn: string;
  nameFa: string;
  baseRateCents: number;
  maxOccupancy?: number;
}

export interface GuestPreferenceDto {
  id: string;
  category: string;
  value: string;
}

export interface GuestDto {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  vipLevel: string;
  loyaltyPoints?: number;
  nationality?: string | null;
  language?: string;
  notes?: string | null;
  preferences?: GuestPreferenceDto[];
  stays?: Array<{
    id: string;
    status: string;
    actualCheckInAt: string;
    expectedCheckOutAt: string;
    actualCheckOutAt?: string | null;
    room?: { roomNumber: string };
  }>;
}

export interface StaySummaryDto {
  id: string;
  status: string;
  actualCheckInAt: string;
  expectedCheckOutAt: string;
  actualCheckOutAt?: string | null;
  guest: GuestDto;
  reservation: {
    id: string;
    confirmationCode: string;
    ratePerNightCents: number;
    adults: number;
    children?: number;
    checkInDate: string;
    checkOutDate: string;
    source?: string;
  };
  folio?: {
    id: string;
    folioNumber: string;
    currencyCode: string;
    status: string;
  } | null;
}

export interface RoomDto {
  id: string;
  roomNumber: string;
  floorId: string;
  roomTypeId: string;
  occupancyStatus: OccupancyStatus;
  housekeepingStatus: HousekeepingStatus;
  maintenanceStatus: MaintenanceStatus;
  greenOption?: boolean;
  notes?: string | null;
  guestSessionVersion?: number;
  floor: FloorDto;
  roomType: RoomTypeDto;
  stays?: StaySummaryDto[];
  _count?: {
    housekeepingTasks: number;
    maintenanceTickets: number;
    restaurantOrders: number;
  };
}

export interface RoomsSummary {
  total: number;
  occupied: number;
  vacant: number;
  arrivals: number;
  dueOut: number;
  clean: number;
  dirty: number;
  inspected: number;
  outOfOrder: number;
  dnd: number;
}

export interface RoomsResponse {
  rooms: RoomDto[];
  floors: FloorDto[];
  roomTypes: RoomTypeDto[];
  summary: RoomsSummary;
}

export interface ExtensionRequestDto {
  id: string;
  stayId: string;
  reservationId: string;
  currentCheckOutDate: string;
  requestedCheckOutDate: string;
  additionalNights: number;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  availabilityChecked: boolean;
  availabilityResult?: string | null;
  guestNote?: string | null;
  receptionNote?: string | null;
  createdAt: string;
  reviewedAt?: string | null;
  stay: {
    id: string;
    room: { id: string; roomNumber: string; roomType: RoomTypeDto };
    guest: GuestDto;
  };
  reservation: {
    id: string;
    confirmationCode: string;
    ratePerNightCents: number;
  };
}

export interface ReservationDto {
  id: string;
  confirmationCode: string;
  checkInDate: string;
  checkOutDate: string;
  adults: number;
  children: number;
  ratePerNightCents: number;
  status: string;
  source: string;
  specialRequests?: string | null;
  isGroupBooking?: boolean;
  groupName?: string | null;
  guest: GuestDto;
  roomType: RoomTypeDto;
  stay?: {
    id: string;
    room: { id: string; roomNumber: string };
  } | null;
}

export interface FolioEntryDto {
  id: string;
  type: string;
  status: 'PENDING' | 'POSTED' | 'VOIDED';
  departmentCode: string;
  description: string;
  amountCents: number;
  taxCents: number;
  serviceChargeCents: number;
  totalCents: number;
  currencyCode: string;
  createdAt: string;
  postedAt?: string | null;
}

export interface FolioPaymentDto {
  id: string;
  amountCents: number;
  currencyCode: string;
  method: string;
  providerRef?: string | null;
  maskedCard?: string | null;
  status: string;
  isSimulated: boolean;
  note?: string | null;
  createdAt: string;
}

export interface FolioSummaryDto {
  invoiceNumber?: string;
  issuedAt?: string;
  hotelName?: string;
  folio: {
    id: string;
    folioNumber: string;
    currencyCode: string;
    status: string;
  };
  stay: {
    id: string;
    roomNumber: string;
    roomTypeName: string;
    guestName: string;
    checkInAt: string;
    expectedCheckOutAt: string;
    confirmationCode: string;
  };
  totals: {
    postedChargesCents: number;
    pendingChargesCents: number;
    creditsAndAdjustmentsCents: number;
    paymentsCents: number;
    refundsCents: number;
    totalTaxCents: number;
    totalServiceChargeCents: number;
    balanceDueCents: number;
    projectedBalanceCents: number;
  };
  entries: FolioEntryDto[];
  postedEntries: FolioEntryDto[];
  pendingEntries: FolioEntryDto[];
  payments: FolioPaymentDto[];
  refunds: Array<{
    id: string;
    amountCents: number;
    reason: string;
    createdAt: string;
    isSimulated: boolean;
  }>;
}

export interface HandoverDto {
  id: string;
  shift: string;
  summary: string;
  vipNotes?: string | null;
  openIssues?: string | null;
  createdAt: string;
  employee?: {
    id: string;
    fullName?: string;
    position?: string;
    employeeCode?: string;
  } | null;
}

export interface GuestMessageDto {
  id: string;
  subject?: string | null;
  body: string;
  replyBody?: string | null;
  repliedBy?: string | null;
  repliedAt?: string | null;
  status: string;
  createdAt: string;
  room: {
    id: string;
    roomNumber: string;
  };
}

export function getOccupancyMeta(status: string, isFa: boolean) {
  const def =
    STATUS_BADGE_STYLES.occupancy[status as OccupancyStatus] ??
    STATUS_BADGE_STYLES.occupancy.VACANT;
  return {
    label: isFa ? def.labelFa : def.labelEn,
    ...def.light,
  };
}

export function getHousekeepingMeta(status: string, isFa: boolean) {
  const def =
    STATUS_BADGE_STYLES.housekeeping[status as HousekeepingStatus] ??
    STATUS_BADGE_STYLES.housekeeping.CLEAN;
  return {
    label: isFa ? def.labelFa : def.labelEn,
    ...def.light,
  };
}

export function getMaintenanceMeta(status: string, isFa: boolean) {
  const def =
    STATUS_BADGE_STYLES.maintenance[status as MaintenanceStatus] ??
    STATUS_BADGE_STYLES.maintenance.OPERATIONAL;
  return {
    label: isFa ? def.labelFa : def.labelEn,
    ...def.light,
  };
}

export function getHkShortCode(status: string): string {
  switch (status) {
    case 'INSPECTED':
      return 'IN';
    case 'READY':
      return 'RD';
    case 'CLEAN':
      return 'CL';
    case 'CLEANING':
      return 'IP';
    case 'DIRTY':
      return 'DR';
    case 'DO_NOT_DISTURB':
      return 'DN';
    case 'OUT_OF_SERVICE':
      return 'OS';
    default:
      return status.slice(0, 2);
  }
}

export function formatShortDate(iso?: string | null): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

export function formatDateTime(iso?: string | null): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}
