/**
 * @hotel-os/shared — Canonical domain enums, permissions, socket events & DTO contracts
 * Shared between apps/api (NestJS) and apps/web (React + Vite).
 * Zero runtime dependencies.
 */

export const RoleCode = {
  GUEST: 'GUEST',
  RECEPTIONIST: 'RECEPTIONIST',
  RESTAURANT_MANAGER: 'RESTAURANT_MANAGER',
  KITCHEN_STAFF: 'KITCHEN_STAFF',
  LAUNDRY_MANAGER: 'LAUNDRY_MANAGER',
  LAUNDRY_STAFF: 'LAUNDRY_STAFF',
  HOUSEKEEPING_MANAGER: 'HOUSEKEEPING_MANAGER',
  HOUSEKEEPING_STAFF: 'HOUSEKEEPING_STAFF',
  MAINTENANCE_STAFF: 'MAINTENANCE_STAFF',
  HOTEL_MANAGER: 'HOTEL_MANAGER',
  SYSTEM_ADMIN: 'SYSTEM_ADMIN',
} as const;
export type RoleCode = (typeof RoleCode)[keyof typeof RoleCode];

export const PermissionCode = {
  ROOMS_READ: 'rooms:read',
  ROOMS_WRITE: 'rooms:write',
  ROOMS_CHECKIN: 'rooms:checkin',
  ROOMS_CHECKOUT: 'rooms:checkout',
  RESERVATIONS_READ: 'reservations:read',
  RESERVATIONS_WRITE: 'reservations:write',
  EXTENSIONS_APPROVE: 'extensions:approve',
  FOLIO_READ: 'folio:read',
  FOLIO_POST: 'folio:post',
  FOLIO_ADJUST: 'folio:adjust',
  FOLIO_PAY: 'folio:pay',
  RESTAURANT_READ: 'restaurant:read',
  RESTAURANT_ORDERS: 'restaurant:orders',
  RESTAURANT_MENU: 'restaurant:menu',
  RESTAURANT_HOURS: 'restaurant:hours',
  LAUNDRY_READ: 'laundry:read',
  LAUNDRY_ORDERS: 'laundry:orders',
  LAUNDRY_CONFIG: 'laundry:config',
  HOUSEKEEPING_READ: 'housekeeping:read',
  HOUSEKEEPING_ASSIGN: 'housekeeping:assign',
  HOUSEKEEPING_UPDATE: 'housekeeping:update',
  MAINTENANCE_READ: 'maintenance:read',
  MAINTENANCE_WRITE: 'maintenance:write',
  MAINTENANCE_ESCALATE: 'maintenance:escalate',
  CONCIERGE_MANAGE: 'concierge:manage',
  SPA_MANAGE: 'spa:manage',
  EVENTS_MANAGE: 'events:manage',
  INVENTORY_MANAGE: 'inventory:manage',
  ANALYTICS_READ: 'analytics:read',
  ADMIN_CONFIG: 'admin:config',
  ADMIN_USERS: 'admin:users',
  ADMIN_AUDIT: 'admin:audit',
  DEMO_RESET: 'demo:reset',
} as const;
export type PermissionCode = (typeof PermissionCode)[keyof typeof PermissionCode];

export const ROLE_DEFAULT_ROUTE: Record<RoleCode, string> = {
  [RoleCode.GUEST]: '/guest/room/1208',
  [RoleCode.RECEPTIONIST]: '/reception',
  [RoleCode.RESTAURANT_MANAGER]: '/restaurant',
  [RoleCode.KITCHEN_STAFF]: '/restaurant',
  [RoleCode.LAUNDRY_MANAGER]: '/laundry',
  [RoleCode.LAUNDRY_STAFF]: '/laundry',
  [RoleCode.HOUSEKEEPING_MANAGER]: '/housekeeping',
  [RoleCode.HOUSEKEEPING_STAFF]: '/housekeeping',
  [RoleCode.MAINTENANCE_STAFF]: '/maintenance',
  [RoleCode.HOTEL_MANAGER]: '/management',
  [RoleCode.SYSTEM_ADMIN]: '/admin',
};

export const DepartmentCode = {
  RECEPTION: 'RECEPTION',
  RESTAURANT: 'RESTAURANT',
  KITCHEN: 'KITCHEN',
  LAUNDRY: 'LAUNDRY',
  HOUSEKEEPING: 'HOUSEKEEPING',
  MAINTENANCE: 'MAINTENANCE',
  CONCIERGE: 'CONCIERGE',
  SPA: 'SPA',
  EVENTS: 'EVENTS',
  FINANCE: 'FINANCE',
  INVENTORY: 'INVENTORY',
  MANAGEMENT: 'MANAGEMENT',
  ADMIN: 'ADMIN',
} as const;
export type DepartmentCode = (typeof DepartmentCode)[keyof typeof DepartmentCode];

// Separate Occupancy, Housekeeping, and Maintenance room axes (OPERA/Mews best practice)
export const OccupancyStatus = {
  VACANT: 'VACANT',
  OCCUPIED: 'OCCUPIED',
  RESERVED_ARRIVAL: 'RESERVED_ARRIVAL',
  DUE_OUT: 'DUE_OUT',
} as const;
export type OccupancyStatus = (typeof OccupancyStatus)[keyof typeof OccupancyStatus];

export const HousekeepingStatus = {
  CLEAN: 'CLEAN',
  DIRTY: 'DIRTY',
  CLEANING: 'CLEANING',
  INSPECTED: 'INSPECTED',
  READY: 'READY',
  DO_NOT_DISTURB: 'DO_NOT_DISTURB',
  OUT_OF_SERVICE: 'OUT_OF_SERVICE',
} as const;
export type HousekeepingStatus = (typeof HousekeepingStatus)[keyof typeof HousekeepingStatus];

export const MaintenanceStatus = {
  OPERATIONAL: 'OPERATIONAL',
  MAINTENANCE_REQUIRED: 'MAINTENANCE_REQUIRED',
  OUT_OF_ORDER: 'OUT_OF_ORDER',
} as const;
export type MaintenanceStatus = (typeof MaintenanceStatus)[keyof typeof MaintenanceStatus];

export const RestaurantOrderStatus = {
  NEW: 'NEW',
  ACCEPTED: 'ACCEPTED',
  PREPARING: 'PREPARING',
  READY: 'READY',
  DELIVERED: 'DELIVERED',
  CANCELLED: 'CANCELLED',
} as const;
export type RestaurantOrderStatus =
  (typeof RestaurantOrderStatus)[keyof typeof RestaurantOrderStatus];

export const LaundryOrderStatus = {
  NEW: 'NEW',
  PICKUP_SCHEDULED: 'PICKUP_SCHEDULED',
  COLLECTED: 'COLLECTED',
  WASHING: 'WASHING',
  DRYING: 'DRYING',
  IRONING: 'IRONING',
  QUALITY_CHECK: 'QUALITY_CHECK',
  READY: 'READY',
  DELIVERED: 'DELIVERED',
  CANCELLED: 'CANCELLED',
} as const;
export type LaundryOrderStatus = (typeof LaundryOrderStatus)[keyof typeof LaundryOrderStatus];

export const LaundryServiceType = {
  WASH_FOLD: 'WASH_FOLD',
  DRY_CLEAN: 'DRY_CLEAN',
  PRESS_IRON: 'PRESS_IRON',
  EXPRESS_WASH: 'EXPRESS_WASH',
  DELICATE_CARE: 'DELICATE_CARE',
} as const;
export type LaundryServiceType = (typeof LaundryServiceType)[keyof typeof LaundryServiceType];

export const HousekeepingTaskStatus = {
  PENDING: 'PENDING',
  ASSIGNED: 'ASSIGNED',
  IN_PROGRESS: 'IN_PROGRESS',
  COMPLETED: 'COMPLETED',
  INSPECTED: 'INSPECTED',
  CANCELLED: 'CANCELLED',
} as const;
export type HousekeepingTaskStatus =
  (typeof HousekeepingTaskStatus)[keyof typeof HousekeepingTaskStatus];

export const HousekeepingTaskType = {
  FULL_CLEAN: 'FULL_CLEAN',
  TURNDOWN: 'TURNDOWN',
  INSPECTION: 'INSPECTION',
  AMENITY_REQUEST: 'AMENITY_REQUEST',
  EXTRA_TOWELS: 'EXTRA_TOWELS',
  EXTRA_PILLOWS: 'EXTRA_PILLOWS',
  EXTRA_BLANKETS: 'EXTRA_BLANKETS',
  TOILETRIES: 'TOILETRIES',
  BOTTLED_WATER: 'BOTTLED_WATER',
  BABY_COT: 'BABY_COT',
} as const;
export type HousekeepingTaskType = (typeof HousekeepingTaskType)[keyof typeof HousekeepingTaskType];

export const MaintenanceTicketStatus = {
  NEW: 'NEW',
  ASSIGNED: 'ASSIGNED',
  IN_PROGRESS: 'IN_PROGRESS',
  WAITING_PARTS: 'WAITING_PARTS',
  COMPLETED: 'COMPLETED',
  VERIFIED: 'VERIFIED',
  CLOSED: 'CLOSED',
} as const;
export type MaintenanceTicketStatus =
  (typeof MaintenanceTicketStatus)[keyof typeof MaintenanceTicketStatus];

export const PriorityLevel = {
  LOW: 'LOW',
  MEDIUM: 'MEDIUM',
  HIGH: 'HIGH',
  URGENT: 'URGENT',
} as const;
export type PriorityLevel = (typeof PriorityLevel)[keyof typeof PriorityLevel];

export const FolioEntryStatus = {
  PENDING: 'PENDING',
  POSTED: 'POSTED',
  VOIDED: 'VOIDED',
} as const;
export type FolioEntryStatus = (typeof FolioEntryStatus)[keyof typeof FolioEntryStatus];

export const FolioEntryType = {
  ROOM_CHARGE: 'ROOM_CHARGE',
  RESTAURANT: 'RESTAURANT',
  ROOM_SERVICE: 'ROOM_SERVICE',
  LAUNDRY: 'LAUNDRY',
  SPA: 'SPA',
  CONCIERGE: 'CONCIERGE',
  TAX: 'TAX',
  SERVICE_CHARGE: 'SERVICE_CHARGE',
  DISCOUNT: 'DISCOUNT',
  PAYMENT: 'PAYMENT',
  ADJUSTMENT: 'ADJUSTMENT',
  REFUND: 'REFUND',
} as const;
export type FolioEntryType = (typeof FolioEntryType)[keyof typeof FolioEntryType];

export const ReservationStatus = {
  CONFIRMED: 'CONFIRMED',
  CHECKED_IN: 'CHECKED_IN',
  CHECKED_OUT: 'CHECKED_OUT',
  CANCELLED: 'CANCELLED',
  NO_SHOW: 'NO_SHOW',
} as const;
export type ReservationStatus = (typeof ReservationStatus)[keyof typeof ReservationStatus];

export const StayStatus = {
  ACTIVE: 'ACTIVE',
  CHECKED_OUT: 'CHECKED_OUT',
} as const;
export type StayStatus = (typeof StayStatus)[keyof typeof StayStatus];

export const ExtensionStatus = {
  PENDING: 'PENDING',
  APPROVED: 'APPROVED',
  REJECTED: 'REJECTED',
} as const;
export type ExtensionStatus = (typeof ExtensionStatus)[keyof typeof ExtensionStatus];

export const ConciergeRequestType = {
  AIRPORT_TRANSFER: 'AIRPORT_TRANSFER',
  TAXI: 'TAXI',
  LOCAL_TOUR: 'LOCAL_TOUR',
  RESTAURANT_BOOKING: 'RESTAURANT_BOOKING',
  LUGGAGE_ASSISTANCE: 'LUGGAGE_ASSISTANCE',
  SPECIAL_EXPERIENCE: 'SPECIAL_EXPERIENCE',
  TRAVEL_ASSISTANCE: 'TRAVEL_ASSISTANCE',
} as const;
export type ConciergeRequestType = (typeof ConciergeRequestType)[keyof typeof ConciergeRequestType];

export const PaymentMethod = {
  CARD_TOKEN: 'CARD_TOKEN',
  CASH: 'CASH',
  BANK_TRANSFER: 'BANK_TRANSFER',
  CORPORATE_BILL: 'CORPORATE_BILL',
  SIMULATED_GATEWAY: 'SIMULATED_GATEWAY',
} as const;
export type PaymentMethod = (typeof PaymentMethod)[keyof typeof PaymentMethod];

export const IntegrationType = {
  PMS: 'PMS',
  POS: 'POS',
  PAYMENT: 'PAYMENT',
  MESSAGING: 'MESSAGING',
  OTA: 'OTA',
  IOT: 'IOT',
} as const;
export type IntegrationType = (typeof IntegrationType)[keyof typeof IntegrationType];

export const SocketEvents = {
  ORDER_CREATED: 'order:created',
  ORDER_UPDATED: 'order:updated',
  LAUNDRY_CREATED: 'laundry:created',
  LAUNDRY_UPDATED: 'laundry:updated',
  HOUSEKEEPING_UPDATED: 'housekeeping:updated',
  ROOM_UPDATED: 'room:updated',
  MAINTENANCE_UPDATED: 'maintenance:updated',
  FOLIO_UPDATED: 'folio:updated',
  EXTENSION_CREATED: 'extension:created',
  EXTENSION_UPDATED: 'extension:updated',
  MESSAGE_CREATED: 'message:created',
  RESTAURANT_CONFIG_UPDATED: 'restaurant:config-updated',
  LAUNDRY_CONFIG_UPDATED: 'laundry:config-updated',
  CONCIERGE_UPDATED: 'concierge:updated',
  SPA_UPDATED: 'spa:updated',
  SESSION_REVOKED: 'session:revoked',
  DEMO_RESET: 'demo:reset',
  ANALYTICS_REFRESH: 'analytics:refresh',
} as const;
export type SocketEventName = (typeof SocketEvents)[keyof typeof SocketEvents];

export const DEMO_ROOM_NUMBER = '1208';
export const API_PORT = 4100;
export const WEB_PORT = 4200;

export const ROLE_LABELS: Record<RoleCode, { en: string; fa: string; department: string }> = {
  [RoleCode.GUEST]: { en: 'Guest — Room 1208', fa: 'مهمان — اتاق ۱۲۰۸', department: 'Guest Portal' },
  [RoleCode.RECEPTIONIST]: { en: 'Reception & Front Desk', fa: 'پذیرش و فرانت دسک', department: 'Front Office' },
  [RoleCode.RESTAURANT_MANAGER]: { en: 'Restaurant Manager', fa: 'مدیر رستوران', department: 'F&B' },
  [RoleCode.KITCHEN_STAFF]: { en: 'Kitchen Staff (KDS)', fa: 'کارکنان آشپزخانه', department: 'Kitchen' },
  [RoleCode.LAUNDRY_MANAGER]: { en: 'Laundry Manager', fa: 'مدیر لاندری', department: 'Laundry' },
  [RoleCode.LAUNDRY_STAFF]: { en: 'Laundry Employee', fa: 'کارمند لاندری', department: 'Laundry' },
  [RoleCode.HOUSEKEEPING_MANAGER]: { en: 'Housekeeping Manager', fa: 'مدیر خانه‌داری', department: 'Housekeeping' },
  [RoleCode.HOUSEKEEPING_STAFF]: { en: 'Housekeeping Staff', fa: 'کارمند خانه‌داری', department: 'Housekeeping' },
  [RoleCode.MAINTENANCE_STAFF]: { en: 'Maintenance & Engineering', fa: 'تأسیسات و مهندسی', department: 'Engineering' },
  [RoleCode.HOTEL_MANAGER]: { en: 'Hotel General Manager', fa: 'مدیر کل هتل', department: 'Executive' },
  [RoleCode.SYSTEM_ADMIN]: { en: 'System Administrator', fa: 'مدیر سیستم', department: 'IT Admin' },
};

export interface AuthUserSummary {
  id: string;
  email: string;
  fullName: string;
  role: RoleCode;
  departmentCode: string | null;
  permissions: PermissionCode[];
  roomNumber?: string | null;
  stayId?: string | null;
  sessionVersion?: number | null;
  employeeId?: string | null;
  isDemoSession?: boolean;
}

export interface MoneyBreakdown {
  subtotalCents: number;
  serviceChargeCents: number;
  taxCents: number;
  discountCents: number;
  totalCents: number;
  currencyCode: string;
}

export function formatMoney(cents: number, currencyCode = 'USD', locale = 'en-US'): string {
  const amount = cents / 100;
  try {
    return new Intl.NumberFormat(locale, {
      style: 'currency',
      currency: currencyCode,
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(amount);
  } catch {
    return `$${amount.toFixed(2)}`;
  }
}

export const RESTAURANT_STATUS_ORDER: RestaurantOrderStatus[] = [
  RestaurantOrderStatus.NEW,
  RestaurantOrderStatus.ACCEPTED,
  RestaurantOrderStatus.PREPARING,
  RestaurantOrderStatus.READY,
  RestaurantOrderStatus.DELIVERED,
];

export const LAUNDRY_STATUS_ORDER: LaundryOrderStatus[] = [
  LaundryOrderStatus.NEW,
  LaundryOrderStatus.PICKUP_SCHEDULED,
  LaundryOrderStatus.COLLECTED,
  LaundryOrderStatus.WASHING,
  LaundryOrderStatus.DRYING,
  LaundryOrderStatus.IRONING,
  LaundryOrderStatus.QUALITY_CHECK,
  LaundryOrderStatus.READY,
  LaundryOrderStatus.DELIVERED,
];

export const MAINTENANCE_STATUS_ORDER: MaintenanceTicketStatus[] = [
  MaintenanceTicketStatus.NEW,
  MaintenanceTicketStatus.ASSIGNED,
  MaintenanceTicketStatus.IN_PROGRESS,
  MaintenanceTicketStatus.WAITING_PARTS,
  MaintenanceTicketStatus.COMPLETED,
  MaintenanceTicketStatus.VERIFIED,
  MaintenanceTicketStatus.CLOSED,
];
