import { RestaurantOrderStatus } from '@hotel-os/shared';

export interface RestaurantOrderItemDto {
  id: string;
  nameEn: string;
  nameFa?: string | null;
  quantity: number;
  unitPriceCents: number;
  lineTotalCents: number;
  modifiersJson?: string | null;
  specialInstructions?: string | null;
}

export interface RestaurantOrderDto {
  id: string;
  orderNumber: string;
  orderType: 'ROOM_SERVICE' | 'DINE_IN' | string;
  tableNumber?: string | null;
  status: RestaurantOrderStatus;
  priority?: string;
  isVip?: boolean;
  guestName?: string | null;
  specialInstructions?: string | null;
  folioStatus: 'NOT_POSTED' | 'PENDING' | 'POSTED' | 'VOIDED' | string;
  subtotalCents: number;
  taxCents: number;
  serviceChargeCents: number;
  totalCents: number;
  createdAt: string;
  acceptedAt?: string | null;
  readyAt?: string | null;
  deliveredAt?: string | null;
  items: RestaurantOrderItemDto[];
  room?: {
    id: string;
    roomNumber: string;
  } | null;
}

export interface RestaurantDashboardDto {
  restaurant?: {
    id: string;
    nameEn: string;
    nameFa: string;
    isOpen: boolean;
  } | null;
  counts: {
    new: number;
    accepted: number;
    preparing: number;
    ready: number;
    delivered: number;
    cancelled: number;
    todayTotal: number;
  };
  todayRevenueCents: number;
  tableStats: {
    total: number;
    occupied: number;
    reserved: number;
    available: number;
  };
  popularItems: Array<{ nameEn: string; qty: number; revenueCents: number }>;
  hours: WorkingHourDto[];
}

export interface MenuItemDto {
  id: string;
  categoryId: string;
  sku: string;
  nameEn: string;
  nameFa: string;
  descriptionEn: string;
  descriptionFa: string;
  priceCents: number;
  imageUrl?: string | null;
  prepTimeMins: number;
  allergensJson?: string | null;
  dietaryTagsJson?: string | null;
  isAvailable: boolean;
  isRoomService: boolean;
  isFeatured: boolean;
}

export interface MenuCategoryDto {
  id: string;
  nameEn: string;
  nameFa: string;
  sortOrder: number;
  items: MenuItemDto[];
}

export interface WorkingHourDto {
  id: string;
  dayOfWeek: number;
  openTime: string;
  closeTime: string;
  isClosed: boolean;
  temporaryClosureReason?: string | null;
}

export interface RestaurantHoursResponse {
  id: string;
  nameEn: string;
  nameFa: string;
  isOpen: boolean;
  hours: WorkingHourDto[];
}

export interface TableReservationDto {
  id: string;
  guestName: string;
  roomNumber?: string | null;
  partySize: number;
  reservedFor: string;
  status: string;
  notes?: string | null;
  table?: {
    id: string;
    tableNumber: string;
    capacity: number;
  } | null;
}

export function getNextKdsStatus(status: RestaurantOrderStatus): RestaurantOrderStatus | null {
  switch (status) {
    case 'NEW':
      return 'ACCEPTED';
    case 'ACCEPTED':
      return 'PREPARING';
    case 'PREPARING':
      return 'READY';
    case 'READY':
      return 'DELIVERED';
    default:
      return null;
  }
}

export function getAdvanceActionLabel(status: RestaurantOrderStatus, isFa: boolean): string {
  switch (status) {
    case 'NEW':
      return isFa ? 'پذیرش سفارش' : 'Accept Ticket';
    case 'ACCEPTED':
      return isFa ? 'شروع پخت' : 'Start Preparing';
    case 'PREPARING':
      return isFa ? 'آماده سرو' : 'Mark Ready';
    case 'READY':
      return isFa ? 'تحویل شد (ثبت فولیو)' : 'Deliver & Post Folio';
    default:
      return '';
  }
}

export function parseJsonList(raw?: string | null): string[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.map((item) => {
      if (typeof item === 'string') return item;
      if (item && typeof item === 'object') return item.label || item.name || item.value || JSON.stringify(item);
      return String(item);
    });
  } catch {
    return [];
  }
}

export function getElapsedMinutes(createdAt: string, nowMs: number): number {
  const diff = nowMs - new Date(createdAt).getTime();
  return Math.max(0, Math.floor(diff / 60000));
}

export const DAY_NAMES: Record<number, { en: string; fa: string }> = {
  0: { en: 'Sunday', fa: 'یکشنبه' },
  1: { en: 'Monday', fa: 'دوشنبه' },
  2: { en: 'Tuesday', fa: 'سه‌شنبه' },
  3: { en: 'Wednesday', fa: 'چهارشنبه' },
  4: { en: 'Thursday', fa: 'پنج‌شنبه' },
  5: { en: 'Friday', fa: 'جمعه' },
  6: { en: 'Saturday', fa: 'شنبه' },
};

export const MENU_IMAGE_PRESETS = [
  { label: 'Saffron Risotto', url: '/images/dining-saffron-risotto.jpg' },
  { label: 'Persian Kebab', url: '/images/dining-persian-kebab.jpg' },
  { label: 'Grilled Sea Bass', url: '/images/dining-grilled-sea-bass.jpg' },
  { label: 'Wagyu Burger', url: '/images/dining-wagyu-burger.jpg' },
  { label: 'Breakfast Tray', url: '/images/dining-breakfast-tray.jpg' },
  { label: 'Pistachio Dessert', url: '/images/dining-dessert-pistachio.jpg' },
];
