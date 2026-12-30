export type AnalyticsPeriod = 'daily' | 'weekly' | 'monthly';

export interface AnalyticsKpis {
  totalRooms: number;
  occupiedRooms: number;
  availableRooms: number;
  oooRooms: number;
  occupancyRate: number;
  adrCents: number;
  revParCents: number;
  totalRevenueCents: number;
  restaurantRevenueCents: number;
  laundryRevenueCents: number;
  spaRevenueCents: number;
  avgGuestSpendCents: number;
  pendingRequests: number;
  avgResponseMins: number;
  hkEfficiency: number;
  maintenanceBacklog: number;
  avgSatisfaction: number;
}

export interface DepartmentRevenueRow {
  department: string;
  revenueCents: number;
}

export interface ServiceCounts {
  restaurantOrders: number;
  laundryOrders: number;
  housekeepingTasks: number;
  maintenanceTickets: number;
  feedbackCount: number;
  pendingExtensions: number;
}

export interface AnalyticsOverview {
  period: AnalyticsPeriod;
  kpis: AnalyticsKpis;
  departmentRevenue: DepartmentRevenueRow[];
  serviceCounts: ServiceCounts;
}

export interface AnalyticsTrendPoint {
  date: string;
  roomCents: number;
  fnbCents: number;
  laundryCents: number;
  otherCents: number;
  totalCents: number;
  occupancyPct: number;
}

export interface DepartmentDrilldownTransaction {
  id: string;
  description: string;
  totalCents: number;
  type: string;
  postedAt: string;
  roomNumber: string;
  guestName: string;
}

export interface DepartmentDrilldown {
  departmentCode: string;
  totalRevenueCents: number;
  transactionCount: number;
  transactions: DepartmentDrilldownTransaction[];
}

export interface StaffPerformanceRow {
  id: string;
  fullName: string;
  title: string;
  department: string;
  isOnDuty: boolean;
  completedTasks: number;
}
