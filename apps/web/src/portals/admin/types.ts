export interface AdminHotelConfig {
  id: string;
  currencyCode: string;
  taxRateBps: number;
  serviceChargeBps: number;
  timezone: string;
  defaultLang: string;
  checkInTime: string;
  checkOutTime: string;
  wifiSsid: string;
  wifiPassword: string;
}

export interface AdminDepartment {
  id: string;
  code: string;
  nameEn: string;
  nameFa: string;
}

export interface AdminHotel {
  id: string;
  code: string;
  nameEn: string;
  nameFa: string;
  city: string;
  country: string;
  address: string;
  phone: string;
  email: string;
  starRating: number;
  totalRooms: number;
  config: AdminHotelConfig | null;
  floors?: Array<{ id: string; number: number; nameEn: string; nameFa: string }>;
  roomTypes?: Array<{ id: string; code: string; nameEn: string; baseRateCents: number }>;
  departments?: AdminDepartment[];
}

export interface AdminRoleRef {
  id: string;
  code: string;
  nameEn: string;
  nameFa: string;
  description: string;
}

export interface AdminUser {
  id: string;
  email: string;
  fullName: string;
  phone: string | null;
  isActive: boolean;
  preferredLang: string;
  lastLoginAt: string | null;
  role: AdminRoleRef;
  department: AdminDepartment | null;
  employee: {
    id: string;
    employeeCode: string;
    title: string;
    shift: string;
    isOnDuty: boolean;
  } | null;
}

export interface AdminPermission {
  id: string;
  code: string;
  category: string;
  description: string;
}

export interface AdminRoleWithPerms extends AdminRoleRef {
  permissionCodes: string[];
}

export interface AdminRolesResponse {
  roles: AdminRoleWithPerms[];
  permissions: AdminPermission[];
}

export interface AdminSpecialOffer {
  id: string;
  code: string;
  titleEn: string;
  titleFa: string;
  descriptionEn: string;
  descriptionFa: string;
  category: string;
  discountLabel: string;
  imageUrl: string | null;
  validUntil: string;
  isActive: boolean;
  sortOrder: number;
}

export interface AdminIntegration {
  id: string;
  type: 'PMS' | 'POS' | 'PAYMENT' | 'MESSAGING' | 'OTA' | 'IOT' | string;
  providerName: string;
  status: 'SIMULATED_ACTIVE' | 'DISCONNECTED' | 'CONFIG_REQUIRED' | string;
  isSimulated: boolean;
  description: string;
  configJson: string;
  lastSyncAt: string | null;
  updatedAt: string;
}

export interface AdminAuditLog {
  id: string;
  actorUserId: string | null;
  actor: { fullName: string; email: string } | null;
  actorRole: string;
  action: string;
  entityType: string;
  entityId: string;
  beforeJson: string | null;
  afterJson: string | null;
  ipAddress: string | null;
  createdAt: string;
}
