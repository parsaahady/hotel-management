import React, { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  Cell,
  PieChart,
  Pie,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
} from 'recharts';
import {
  ArrowLeft,
  ArrowUpDown,
  BedDouble,
  Clock,
  Crown,
  DollarSign,
  Globe,
  RefreshCw,
  Search,
  Sparkles,
  Star,
  TrendingUp,
  Users,
  UtensilsCrossed,
  Shirt,
  Wrench,
  AlertTriangle,
  CheckCircle2,
  ClipboardList,
  ChevronRight,
  ShieldAlert,
  BarChart3,
  PieChart as PieChartIcon,
  Activity,
} from 'lucide-react';
import { RoleCode, formatMoney } from '@hotel-os/shared';
import { api, ApiError } from '../../lib/api';
import { useAuth } from '../../context/AuthContext';
import { applyDocumentDirection } from '../../i18n';
import {
  AnimatedCounter,
  Badge,
  Button,
  EmptyState,
  Skeleton,
  cn,
} from '../../design-system/components';
import { DepartmentDrawer } from './DepartmentDrawer';
import type {
  AnalyticsOverview,
  AnalyticsPeriod,
  AnalyticsTrendPoint,
  StaffPerformanceRow,
} from './types';

const DEPT_COLORS: Record<string, string> = {
  RECEPTION: '#D4AF6A',
  FINANCE: '#D4AF6A',
  RESTAURANT: '#E07A5F',
  KITCHEN: '#D95D39',
  LAUNDRY: '#2DD4BF',
  SPA: '#A78BFA',
  CONCIERGE: '#60A5FA',
  HOUSEKEEPING: '#34D399',
  EVENTS: '#FBBF24',
  MAINTENANCE: '#94A3B8',
};

const MIX_COLORS = ['#D4AF6A', '#E07A5F', '#2DD4BF', '#A78BFA', '#64748B'];

const PERIOD_OPTIONS: Array<{ value: AnalyticsPeriod; en: string; fa: string }> = [
  { value: 'daily', en: 'Daily', fa: 'روزانه' },
  { value: 'weekly', en: 'Weekly', fa: 'هفتگی' },
  { value: 'monthly', en: 'Monthly', fa: 'ماهانه' },
];

const DEPT_LABELS: Record<string, { en: string; fa: string }> = {
  RECEPTION: { en: 'Reception', fa: 'پذیرش' },
  RESTAURANT: { en: 'Restaurant & F&B', fa: 'رستوران' },
  KITCHEN: { en: 'Kitchen', fa: 'آشپزخانه' },
  LAUNDRY: { en: 'Laundry & Valet', fa: 'لاندری' },
  HOUSEKEEPING: { en: 'Housekeeping', fa: 'خانه‌داری' },
  MAINTENANCE: { en: 'Maintenance', fa: 'تأسیسات' },
  CONCIERGE: { en: 'Concierge', fa: 'کانسیرژ' },
  SPA: { en: 'Spa & Wellness', fa: 'اسپا' },
  EVENTS: { en: 'Events', fa: 'رویدادها' },
  FINANCE: { en: 'Finance', fa: 'مالی' },
  MANAGEMENT: { en: 'Management', fa: 'مدیریت' },
  ADMIN: { en: 'System Admin', fa: 'ادمین' },
};

const DarkChartTooltip: React.FC<{
  active?: boolean;
  payload?: Array<{ name?: string; value?: number; color?: string; dataKey?: string }>;
  label?: string;
  mode?: 'currency' | 'percent';
  locale?: string;
}> = ({ active, payload, label, mode = 'currency', locale = 'en-US' }) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-xl border border-[#344057] bg-[#0B0E14]/95 backdrop-blur-md px-3.5 py-2.5 shadow-2xl text-xs">
      {label && <p className="font-mono text-[#D4AF6A] mb-1.5 pb-1 border-b border-[#242C3D]">{label}</p>}
      <div className="space-y-1">
        {payload.map((entry, idx) => (
          <div key={`${entry.dataKey || entry.name}-${idx}`} className="flex items-center justify-between gap-4">
            <span className="inline-flex items-center gap-1.5 text-[#9EA7B8]">
              <span
                className="w-2 h-2 rounded-full shrink-0"
                style={{ backgroundColor: entry.color || '#D4AF6A' }}
              />
              {entry.name}
            </span>
            <span className="font-mono font-semibold text-[#F4F1EA] tabular-nums">
              {mode === 'percent'
                ? `${Number(entry.value ?? 0).toFixed(1)}%`
                : formatMoney(Math.round(Number(entry.value ?? 0) * 100), 'USD', locale)}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
};

interface KpiCardProps {
  label: string;
  icon: React.ReactNode;
  valueNode: React.ReactNode;
  sublabel?: string;
  accent?: 'gold' | 'emerald' | 'amber' | 'rose' | 'teal' | 'slate';
  progressPct?: number;
}

const KpiTile: React.FC<KpiCardProps> = ({
  label,
  icon,
  valueNode,
  sublabel,
  accent = 'gold',
  progressPct,
}) => {
  const accentMap = {
    gold: { icon: 'text-[#D4AF6A] bg-[#2A251B] border-[#D4AF6A]/30', bar: 'bg-[#D4AF6A]' },
    emerald: { icon: 'text-emerald-400 bg-emerald-950/60 border-emerald-500/30', bar: 'bg-emerald-400' },
    amber: { icon: 'text-amber-400 bg-amber-950/60 border-amber-500/30', bar: 'bg-amber-400' },
    rose: { icon: 'text-rose-400 bg-rose-950/60 border-rose-500/30', bar: 'bg-rose-400' },
    teal: { icon: 'text-teal-400 bg-teal-950/60 border-teal-500/30', bar: 'bg-teal-400' },
    slate: { icon: 'text-slate-300 bg-[#1A2130] border-[#344057]', bar: 'bg-slate-400' },
  }[accent];

  return (
    <div className="group rounded-xl border border-[#242C3D] bg-[#131822] hover:border-[#D4AF6A]/45 transition-colors p-4 flex flex-col justify-between relative overflow-hidden">
      <div className="flex items-start justify-between gap-2">
        <span className="text-[11px] font-medium uppercase tracking-wider text-[#9EA7B8] leading-tight">
          {label}
        </span>
        <span className={cn('w-7 h-7 rounded-lg border flex items-center justify-center shrink-0', accentMap.icon)}>
          {icon}
        </span>
      </div>
      <div className="mt-3 text-2xl font-display font-semibold text-[#F4F1EA] leading-none tabular-nums">
        {valueNode}
      </div>
      {sublabel && <p className="mt-2 text-[11px] text-[#9EA7B8] truncate">{sublabel}</p>}
      {typeof progressPct === 'number' && (
        <div className="mt-2.5 h-1.5 w-full rounded-full bg-[#1A2130] overflow-hidden">
          <div
            className={cn('h-full rounded-full transition-all duration-500', accentMap.bar)}
            style={{ width: `${Math.min(100, Math.max(0, progressPct))}%` }}
          />
        </div>
      )}
    </div>
  );
};

export const ManagementPortal: React.FC = () => {
  const { i18n } = useTranslation();
  const isFa = i18n.language === 'fa';
  const locale = isFa ? 'fa-IR' : 'en-US';
  const reduce = useReducedMotion();
  const { user, socketConnected, switchRole } = useAuth();

  const [period, setPeriod] = useState<AnalyticsPeriod>('monthly');
  const [selectedDept, setSelectedDept] = useState<string | null>(null);
  const [staffSearch, setStaffSearch] = useState('');
  const [staffDeptFilter, setStaffDeptFilter] = useState('ALL');
  const [staffDutyFilter, setStaffDutyFilter] = useState<'ALL' | 'ON' | 'OFF'>('ALL');
  const [staffSort, setStaffSort] = useState<'tasks' | 'name'>('tasks');

  const overviewQuery = useQuery<AnalyticsOverview>({
    queryKey: ['analytics', 'overview', period],
    queryFn: () => api.get(`/api/analytics/overview?period=${period}`),
  });

  const trendsQuery = useQuery<AnalyticsTrendPoint[]>({
    queryKey: ['analytics', 'trends', period],
    queryFn: () => api.get(`/api/analytics/trends?period=${period}`),
  });

  const staffQuery = useQuery<StaffPerformanceRow[]>({
    queryKey: ['analytics', 'staff-performance'],
    queryFn: () => api.get('/api/analytics/staff-performance'),
  });

  const toggleLanguage = () => {
    const next = isFa ? 'en' : 'fa';
    i18n.changeLanguage(next);
    applyDocumentDirection(next);
  };

  const refetchAll = () => {
    overviewQuery.refetch();
    trendsQuery.refetch();
    staffQuery.refetch();
  };

  const isForbidden =
    (overviewQuery.error as ApiError)?.status === 403 ||
    (trendsQuery.error as ApiError)?.status === 403;

  const isRefreshing =
    overviewQuery.isFetching || trendsQuery.isFetching || staffQuery.isFetching;

  const kpis = overviewQuery.data?.kpis;
  const serviceCounts = overviewQuery.data?.serviceCounts;
  const departmentRevenue = overviewQuery.data?.departmentRevenue || [];

  const trendChartData = useMemo(() => {
    const points = trendsQuery.data || [];
    return points.map((p) => ({
      date: p.date,
      shortDate: p.date.slice(5),
      Room: Number((p.roomCents / 100).toFixed(2)),
      'F&B': Number((p.fnbCents / 100).toFixed(2)),
      Laundry: Number((p.laundryCents / 100).toFixed(2)),
      Other: Number((p.otherCents / 100).toFixed(2)),
      total: Number((p.totalCents / 100).toFixed(2)),
      occupancyPct: p.occupancyPct,
    }));
  }, [trendsQuery.data]);

  const departmentChartData = useMemo(() => {
    const total = departmentRevenue.reduce((s, d) => s + d.revenueCents, 0);
    return departmentRevenue.map((d) => ({
      department: d.department,
      label: isFa ? DEPT_LABELS[d.department]?.fa || d.department : DEPT_LABELS[d.department]?.en || d.department,
      revenue: Number((d.revenueCents / 100).toFixed(2)),
      revenueCents: d.revenueCents,
      sharePct: total > 0 ? Number(((d.revenueCents / total) * 100).toFixed(1)) : 0,
      color: DEPT_COLORS[d.department] || '#D4AF6A',
    }));
  }, [departmentRevenue, isFa]);

  const serviceMixData = useMemo(() => {
    if (!kpis) return [];
    const roomCents = departmentRevenue
      .filter((d) => d.department === 'RECEPTION' || d.department === 'FINANCE')
      .reduce((s, d) => s + d.revenueCents, 0);
    const fnbCents = kpis.restaurantRevenueCents;
    const laundryCents = kpis.laundryRevenueCents;
    const spaCents = kpis.spaRevenueCents;
    const otherCents = Math.max(0, kpis.totalRevenueCents - (roomCents + fnbCents + laundryCents + spaCents));
    return [
      { name: isFa ? 'اتاق و اقامت' : 'Rooms', value: Number((roomCents / 100).toFixed(2)), cents: roomCents },
      { name: isFa ? 'غذا و نوشیدنی' : 'F&B', value: Number((fnbCents / 100).toFixed(2)), cents: fnbCents },
      { name: isFa ? 'لاندری' : 'Laundry', value: Number((laundryCents / 100).toFixed(2)), cents: laundryCents },
      { name: isFa ? 'اسپا و تندرستی' : 'Spa', value: Number((spaCents / 100).toFixed(2)), cents: spaCents },
      { name: isFa ? 'سایر خدمات' : 'Other', value: Number((otherCents / 100).toFixed(2)), cents: otherCents },
    ].filter((s) => s.value > 0);
  }, [kpis, departmentRevenue, isFa]);

  const staffDepartments = useMemo(() => {
    const rows = staffQuery.data || [];
    return Array.from(new Set(rows.map((r) => r.department))).sort();
  }, [staffQuery.data]);

  const filteredStaff = useMemo(() => {
    const rows = staffQuery.data || [];
    const q = staffSearch.trim().toLowerCase();
    return rows
      .filter((r) => {
        if (staffDeptFilter !== 'ALL' && r.department !== staffDeptFilter) return false;
        if (staffDutyFilter === 'ON' && !r.isOnDuty) return false;
        if (staffDutyFilter === 'OFF' && r.isOnDuty) return false;
        if (q && !r.fullName.toLowerCase().includes(q) && !r.title.toLowerCase().includes(q) && !r.department.toLowerCase().includes(q)) {
          return false;
        }
        return true;
      })
      .sort((a, b) =>
        staffSort === 'tasks'
          ? b.completedTasks - a.completedTasks || a.fullName.localeCompare(b.fullName)
          : a.fullName.localeCompare(b.fullName),
      );
  }, [staffQuery.data, staffSearch, staffDeptFilter, staffDutyFilter, staffSort]);

  const maxStaffTasks = useMemo(
    () => Math.max(1, ...(staffQuery.data || []).map((s) => s.completedTasks)),
    [staffQuery.data],
  );

  const onDutyCount = useMemo(
    () => (staffQuery.data || []).filter((s) => s.isOnDuty).length,
    [staffQuery.data],
  );

  return (
    <div className="min-h-screen bg-[#0B0E14] text-[#F4F1EA] pb-24">
      {/* Executive Chrome Top Bar */}
      <header className="sticky top-0 z-30 border-b border-[#242C3D] bg-[#080A0F]/95 backdrop-blur-md">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <Link
              to="/"
              className="w-9 h-9 rounded-lg border border-[#242C3D] bg-[#131822] hover:border-[#D4AF6A]/60 text-[#9EA7B8] hover:text-[#D4AF6A] flex items-center justify-center transition-colors shrink-0"
              aria-label={isFa ? 'بازگشت به لانچر' : 'Back to launcher'}
            >
              <ArrowLeft className={cn('w-4 h-4', isFa && 'rotate-180')} />
            </Link>
            <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-[#D4AF6A] to-[#8A6A2F] flex items-center justify-center text-[#0B0E14] shrink-0 shadow-lg shadow-[#D4AF6A]/15">
              <Crown className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h1 className="font-display text-lg sm:text-xl font-semibold tracking-tight text-[#F4F1EA] leading-none truncate">
                {isFa ? 'داشبورد مدیریت کل آئورلیا' : 'Aurelia Executive Intelligence'}
              </h1>
              <p className="text-[11px] text-[#9EA7B8] mt-0.5 truncate">
                {isFa ? 'اتاق هیئت‌مدیره · شاخص‌های زنده درآمد و بهره‌وری' : 'Boardroom Obsidian · Live RevPAR, ADR & Departmental SLA'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <div className="hidden md:flex items-center gap-1.5 rounded-full border border-[#242C3D] bg-[#131822] px-2.5 py-1 text-[11px] font-medium">
              <span
                className={cn(
                  'w-2 h-2 rounded-full',
                  socketConnected ? 'bg-emerald-400 animate-pulse' : 'bg-amber-400',
                )}
              />
              <span className={socketConnected ? 'text-emerald-300' : 'text-amber-300'}>
                {socketConnected ? (isFa ? 'زنده' : 'Live Sync') : isFa ? 'در حال اتصال' : 'Polling'}
              </span>
            </div>

            <button
              onClick={refetchAll}
              className="inline-flex items-center justify-center gap-1.5 h-9 px-3 rounded-lg border border-[#242C3D] bg-[#131822] hover:border-[#D4AF6A]/60 text-xs text-[#F4F1EA] transition-colors cursor-pointer"
              aria-label={isFa ? 'به‌روزرسانی' : 'Refresh data'}
            >
              <RefreshCw className={cn('w-3.5 h-3.5 text-[#D4AF6A]', isRefreshing && 'animate-spin')} />
              <span className="hidden sm:inline">{isFa ? 'به‌روزرسانی' : 'Refresh'}</span>
            </button>

            <button
              onClick={toggleLanguage}
              className="inline-flex items-center justify-center gap-1.5 h-9 px-3 rounded-lg border border-[#242C3D] bg-[#131822] hover:border-[#D4AF6A]/60 text-xs text-[#F4F1EA] transition-colors cursor-pointer"
            >
              <Globe className="w-3.5 h-3.5 text-[#D4AF6A]" />
              <span>{isFa ? 'EN' : 'فا'}</span>
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 pt-6 space-y-6">
        {/* Permission Gate */}
        {isForbidden ? (
          <div className="rounded-2xl border border-[#D4AF6A]/30 bg-[#131822] p-10 text-center max-w-lg mx-auto mt-12">
            <div className="w-12 h-12 rounded-xl bg-[#2A251B] border border-[#D4AF6A]/40 flex items-center justify-center mx-auto text-[#D4AF6A]">
              <ShieldAlert className="w-6 h-6" />
            </div>
            <h2 className="font-display text-2xl font-semibold mt-4">
              {isFa ? 'نیازمند سطح دسترسی مدیریت' : 'Executive Role Required'}
            </h2>
            <p className="text-sm text-[#9EA7B8] mt-2">
              {isFa
                ? `نقش فعلی شما (${user?.role}) مجوز دسترسی به گزارش‌های تحلیلی را ندارد.`
                : `Your current session (${user?.role}) does not include the analytics:read permission.`}
            </p>
            <Button
              variant="gold"
              className="mt-6"
              onClick={() => switchRole(RoleCode.HOTEL_MANAGER)}
            >
              {isFa ? 'ورود با نقش مدیر کل هتل' : 'Switch to Hotel General Manager'}
            </Button>
          </div>
        ) : (
          <>
            {/* Executive Control Strip & Period Switcher */}
            <motion.div
              initial={reduce ? false : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.25 }}
              className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#242C3D] pb-5"
            >
              <div>
                <div className="flex items-center gap-2">
                  <Badge tone="gold" className="bg-[#2A251B] text-[#D4AF6A] border-[#D4AF6A]/40">
                    {isFa ? 'داده زنده API' : 'Live Telemetry'}
                  </Badge>
                  <span className="text-xs font-mono text-[#9EA7B8]">
                    {user?.fullName || (isFa ? 'مدیر کل' : 'General Manager')}
                  </span>
                </div>
                <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[#F4F1EA] mt-2 tracking-tight">
                  {isFa ? 'گزارش عملکرد اجرایی هتل' : 'Executive Performance Overview'}
                </h2>
              </div>

              {/* Period Switcher */}
              <div
                className="inline-flex items-center rounded-xl border border-[#242C3D] bg-[#131822] p-1 self-start sm:self-auto"
                role="tablist"
                aria-label={isFa ? 'انتخاب بازه زمانی' : 'Reporting period'}
              >
                {PERIOD_OPTIONS.map((opt) => {
                  const active = period === opt.value;
                  return (
                    <button
                      key={opt.value}
                      role="tab"
                      aria-selected={active}
                      onClick={() => setPeriod(opt.value)}
                      className={cn(
                        'px-4 py-2 rounded-lg text-xs font-semibold transition-all cursor-pointer min-w-[78px]',
                        active
                          ? 'bg-[#D4AF6A] text-[#0B0E14] shadow-md shadow-[#D4AF6A]/20'
                          : 'text-[#9EA7B8] hover:text-[#F4F1EA] hover:bg-[#1A2130]',
                      )}
                    >
                      {isFa ? opt.fa : opt.en}
                    </button>
                  );
                })}
              </div>
            </motion.div>

            {/* Error banner for Overview */}
            {overviewQuery.isError && !isForbidden && (
              <div className="rounded-xl border border-rose-500/30 bg-rose-950/30 px-4 py-3 flex items-center justify-between gap-3 text-sm text-rose-200">
                <div className="flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
                  <span>{(overviewQuery.error as Error)?.message || 'Unable to load analytics overview.'}</span>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => overviewQuery.refetch()}
                  className="border-rose-400/40 text-rose-100 hover:bg-rose-900/40"
                >
                  {isFa ? 'تلاش مجدد' : 'Retry'}
                </Button>
              </div>
            )}

            {/* Animated Executive KPI Strip */}
            <section aria-label={isFa ? 'شاخص‌های کلیدی عملکرد' : 'Key Performance Indicators'}>
              {overviewQuery.isLoading || !kpis ? (
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-7 gap-3">
                  {Array.from({ length: 14 }).map((_, i) => (
                    <Skeleton key={i} className="h-[118px] bg-[#131822] border border-[#242C3D]" />
                  ))}
                </div>
              ) : (
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-7 gap-3">
                  <KpiTile
                    label={isFa ? 'نرخ اشغال' : 'Occupancy Rate'}
                    icon={<BedDouble className="w-4 h-4" />}
                    accent="gold"
                    valueNode={<AnimatedCounter value={kpis.occupancyRate} suffix="%" decimals={1} />}
                    sublabel={`${kpis.occupiedRooms} / ${kpis.totalRooms - kpis.oooRooms} ${isFa ? 'اتاق فعال' : 'sellable'}`}
                    progressPct={kpis.occupancyRate}
                  />
                  <KpiTile
                    label={isFa ? 'موجودی اتاق‌ها' : 'Room Inventory'}
                    icon={<Activity className="w-4 h-4" />}
                    accent="emerald"
                    valueNode={<AnimatedCounter value={kpis.availableRooms} />}
                    sublabel={
                      isFa
                        ? `اشغال: ${kpis.occupiedRooms} · OOO: ${kpis.oooRooms}`
                        : `Occ ${kpis.occupiedRooms} · OOO ${kpis.oooRooms}`
                    }
                  />
                  <KpiTile
                    label={isFa ? 'میانگین نرخ روزانه (ADR)' : 'ADR'}
                    icon={<DollarSign className="w-4 h-4" />}
                    accent="gold"
                    valueNode={<AnimatedCounter value={kpis.adrCents / 100} prefix="$" decimals={2} />}
                    sublabel={isFa ? 'درآمد اتاق / شب‌اقامت' : 'Avg Daily Rate'}
                  />
                  <KpiTile
                    label="RevPAR"
                    icon={<TrendingUp className="w-4 h-4" />}
                    accent="emerald"
                    valueNode={<AnimatedCounter value={kpis.revParCents / 100} prefix="$" decimals={2} />}
                    sublabel={isFa ? 'درآمد به ازای هر اتاق' : 'Per Available Room'}
                  />
                  <KpiTile
                    label={isFa ? 'کل درآمد دوره' : 'Total Revenue'}
                    icon={<Crown className="w-4 h-4" />}
                    accent="gold"
                    valueNode={<AnimatedCounter value={kpis.totalRevenueCents / 100} prefix="$" decimals={0} />}
                    sublabel={isFa ? `دوره ${PERIOD_OPTIONS.find((p) => p.value === period)?.fa}` : `${period} posted ledger`}
                  />
                  <KpiTile
                    label={isFa ? 'فروش رستوران' : 'Restaurant Sales'}
                    icon={<UtensilsCrossed className="w-4 h-4" />}
                    accent="amber"
                    valueNode={<AnimatedCounter value={kpis.restaurantRevenueCents / 100} prefix="$" decimals={0} />}
                    sublabel={`${serviceCounts?.restaurantOrders ?? 0} ${isFa ? 'سفارش' : 'orders'}`}
                  />
                  <KpiTile
                    label={isFa ? 'فروش لاندری' : 'Laundry Sales'}
                    icon={<Shirt className="w-4 h-4" />}
                    accent="teal"
                    valueNode={<AnimatedCounter value={kpis.laundryRevenueCents / 100} prefix="$" decimals={0} />}
                    sublabel={`${serviceCounts?.laundryOrders ?? 0} ${isFa ? 'درخواست' : 'valet orders'}`}
                  />
                  <KpiTile
                    label={isFa ? 'فروش اسپا' : 'Spa Sales'}
                    icon={<Sparkles className="w-4 h-4" />}
                    accent="slate"
                    valueNode={<AnimatedCounter value={kpis.spaRevenueCents / 100} prefix="$" decimals={0} />}
                    sublabel={isFa ? 'تندرستی و ماساژ' : 'Wellness ledger'}
                  />
                  <KpiTile
                    label={isFa ? 'میانگین هزینه مهمان' : 'Avg Guest Spend'}
                    icon={<Users className="w-4 h-4" />}
                    accent="gold"
                    valueNode={<AnimatedCounter value={kpis.avgGuestSpendCents / 100} prefix="$" decimals={0} />}
                    sublabel={isFa ? 'به ازای هر اتاق اشغال' : 'Per occupied room'}
                  />
                  <KpiTile
                    label={isFa ? 'درخواست‌های باز' : 'Pending Requests'}
                    icon={<ClipboardList className="w-4 h-4" />}
                    accent={kpis.pendingRequests > 15 ? 'amber' : 'teal'}
                    valueNode={<AnimatedCounter value={kpis.pendingRequests} />}
                    sublabel={`${serviceCounts?.pendingExtensions ?? 0} ${isFa ? 'تمدید اقامت' : 'extensions pending'}`}
                  />
                  <KpiTile
                    label={isFa ? 'میانگین زمان پاسخ' : 'Avg Response Time'}
                    icon={<Clock className="w-4 h-4" />}
                    accent={kpis.avgResponseMins <= 10 ? 'emerald' : 'amber'}
                    valueNode={<AnimatedCounter value={kpis.avgResponseMins} suffix={isFa ? ' د' : 'm'} />}
                    sublabel={isFa ? 'تأیید سفارش رستوران' : 'Order acceptance SLA'}
                  />
                  <KpiTile
                    label={isFa ? 'بهره‌وری خانه‌داری' : 'HK Efficiency'}
                    icon={<CheckCircle2 className="w-4 h-4" />}
                    accent={kpis.hkEfficiency >= 80 ? 'emerald' : 'amber'}
                    valueNode={<AnimatedCounter value={kpis.hkEfficiency} suffix="%" />}
                    sublabel={`${serviceCounts?.housekeepingTasks ?? 0} ${isFa ? 'وظیفه ثبت‌شده' : 'tasks tracked'}`}
                    progressPct={kpis.hkEfficiency}
                  />
                  <KpiTile
                    label={isFa ? 'صف تعمیرات' : 'Maint. Backlog'}
                    icon={<Wrench className="w-4 h-4" />}
                    accent={kpis.maintenanceBacklog > 10 ? 'rose' : 'amber'}
                    valueNode={<AnimatedCounter value={kpis.maintenanceBacklog} />}
                    sublabel={`${kpis.oooRooms} ${isFa ? 'اتاق OOO' : 'rooms OOO'}`}
                  />
                  <KpiTile
                    label={isFa ? 'رضایت مهمان' : 'Guest Satisfaction'}
                    icon={<Star className="w-4 h-4" />}
                    accent="gold"
                    valueNode={<AnimatedCounter value={kpis.avgSatisfaction} suffix=" ★" decimals={2} />}
                    sublabel={`${serviceCounts?.feedbackCount ?? 0} ${isFa ? 'نظر ثبت‌شده' : 'reviews'} / 5.00`}
                    progressPct={(kpis.avgSatisfaction / 5) * 100}
                  />
                </div>
              )}
            </section>

            {/* Primary Charts Row: Revenue Trend AreaChart + Service Mix Donut */}
            <section className="grid grid-cols-1 xl:grid-cols-3 gap-5">
              {/* 1. Revenue Trend AreaChart */}
              <div className="xl:col-span-2 rounded-2xl border border-[#242C3D] bg-[#131822] p-5 flex flex-col">
                <div className="flex flex-wrap items-start justify-between gap-3 mb-5">
                  <div>
                    <h3 className="font-display text-xl font-semibold text-[#F4F1EA]">
                      {isFa ? 'روند درآمد تجمعی بر اساس بخش' : 'Revenue Trend by Stream'}
                    </h3>
                    <p className="text-xs text-[#9EA7B8] mt-0.5">
                      {isFa
                        ? 'اقامت، غذا و نوشیدنی، لاندری و سایر خدمات (USD)'
                        : 'Layered room, F&B, laundry & ancillary revenue posted to guest folios'}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-3 text-[11px] text-[#9EA7B8]">
                    {[
                      { label: isFa ? 'اتاق' : 'Room', color: '#D4AF6A' },
                      { label: isFa ? 'غذا و نوشیدنی' : 'F&B', color: '#E07A5F' },
                      { label: isFa ? 'لاندری' : 'Laundry', color: '#2DD4BF' },
                      { label: isFa ? 'سایر' : 'Other', color: '#818CF8' },
                    ].map((s) => (
                      <span key={s.label} className="inline-flex items-center gap-1.5">
                        <span className="w-2.5 h-2.5 rounded-sm" style={{ backgroundColor: s.color }} />
                        {s.label}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="h-[310px] w-full">
                  {trendsQuery.isLoading ? (
                    <Skeleton className="h-full bg-[#1A2130]" />
                  ) : trendsQuery.isError ? (
                    <div className="h-full flex items-center justify-center text-sm text-rose-300">
                      {isFa ? 'خطا در بارگذاری روند درآمد' : 'Unable to load revenue trend data.'}
                    </div>
                  ) : trendChartData.length === 0 ? (
                    <EmptyState title={isFa ? 'داده‌ای موجود نیست' : 'No trend data'} />
                  ) : (
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={trendChartData} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                        <defs>
                          <linearGradient id="gradRoom" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#D4AF6A" stopOpacity={0.55} />
                            <stop offset="95%" stopColor="#D4AF6A" stopOpacity={0.02} />
                          </linearGradient>
                          <linearGradient id="gradFnb" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#E07A5F" stopOpacity={0.5} />
                            <stop offset="95%" stopColor="#E07A5F" stopOpacity={0.02} />
                          </linearGradient>
                          <linearGradient id="gradLaundry" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#2DD4BF" stopOpacity={0.45} />
                            <stop offset="95%" stopColor="#2DD4BF" stopOpacity={0.02} />
                          </linearGradient>
                          <linearGradient id="gradOther" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#818CF8" stopOpacity={0.4} />
                            <stop offset="95%" stopColor="#818CF8" stopOpacity={0.02} />
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" stroke="#242C3D" vertical={false} />
                        <XAxis
                          dataKey="shortDate"
                          tick={{ fill: '#9EA7B8', fontSize: 11 }}
                          axisLine={{ stroke: '#242C3D' }}
                          tickLine={false}
                        />
                        <YAxis
                          tick={{ fill: '#9EA7B8', fontSize: 11 }}
                          axisLine={false}
                          tickLine={false}
                          tickFormatter={(v) => `$${v >= 1000 ? `${(v / 1000).toFixed(0)}k` : v}`}
                        />
                        <Tooltip content={<DarkChartTooltip mode="currency" locale={locale} />} />
                        <Area
                          type="monotone"
                          dataKey="Room"
                          stackId="1"
                          stroke="#D4AF6A"
                          strokeWidth={2}
                          fill="url(#gradRoom)"
                          isAnimationActive={!reduce}
                        />
                        <Area
                          type="monotone"
                          dataKey="F&B"
                          stackId="1"
                          stroke="#E07A5F"
                          strokeWidth={1.8}
                          fill="url(#gradFnb)"
                          isAnimationActive={!reduce}
                        />
                        <Area
                          type="monotone"
                          dataKey="Laundry"
                          stackId="1"
                          stroke="#2DD4BF"
                          strokeWidth={1.6}
                          fill="url(#gradLaundry)"
                          isAnimationActive={!reduce}
                        />
                        <Area
                          type="monotone"
                          dataKey="Other"
                          stackId="1"
                          stroke="#818CF8"
                          strokeWidth={1.5}
                          fill="url(#gradOther)"
                          isAnimationActive={!reduce}
                        />
                      </AreaChart>
                    </ResponsiveContainer>
                  )}
                </div>
              </div>

              {/* 4. Service Revenue Mix Donut PieChart */}
              <div className="rounded-2xl border border-[#242C3D] bg-[#131822] p-5 flex flex-col">
                <div className="flex items-start justify-between gap-2 mb-3">
                  <div>
                    <h3 className="font-display text-xl font-semibold text-[#F4F1EA]">
                      {isFa ? 'ترکیب درآمد خدمات' : 'Service Revenue Mix'}
                    </h3>
                    <p className="text-xs text-[#9EA7B8] mt-0.5">
                      {isFa ? 'سهم نسبی هر جریان درآمدی' : 'Share of posted period revenue'}
                    </p>
                  </div>
                  <PieChartIcon className="w-4 h-4 text-[#D4AF6A] shrink-0 mt-1" />
                </div>

                {overviewQuery.isLoading ? (
                  <Skeleton className="h-[260px] bg-[#1A2130]" />
                ) : serviceMixData.length === 0 ? (
                  <div className="flex-1 flex items-center justify-center text-xs text-[#9EA7B8]">
                    {isFa ? 'داده‌ای برای نمایش وجود ندارد' : 'No posted revenue in this period.'}
                  </div>
                ) : (
                  <>
                    <div className="relative h-[215px] w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie
                            data={serviceMixData}
                            cx="50%"
                            cy="50%"
                            innerRadius={62}
                            outerRadius={88}
                            paddingAngle={3}
                            dataKey="value"
                            stroke="#131822"
                            strokeWidth={2}
                            isAnimationActive={!reduce}
                          >
                            {serviceMixData.map((entry, idx) => (
                              <Cell key={entry.name} fill={MIX_COLORS[idx % MIX_COLORS.length]} />
                            ))}
                          </Pie>
                          <Tooltip content={<DarkChartTooltip mode="currency" locale={locale} />} />
                        </PieChart>
                      </ResponsiveContainer>
                      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
                        <span className="text-[10px] uppercase tracking-widest text-[#9EA7B8]">
                          {isFa ? 'مجموع' : 'Total'}
                        </span>
                        <span className="font-display text-xl font-semibold text-[#F4F1EA] tabular-nums">
                          {formatMoney(kpis?.totalRevenueCents || 0, 'USD', locale).replace(/\.00$/, '')}
                        </span>
                      </div>
                    </div>

                    <div className="mt-2 space-y-2 flex-1">
                      {serviceMixData.map((slice, idx) => {
                        const pct =
                          kpis && kpis.totalRevenueCents > 0
                            ? ((slice.cents / kpis.totalRevenueCents) * 100).toFixed(1)
                            : '0.0';
                        return (
                          <div key={slice.name} className="flex items-center justify-between text-xs">
                            <span className="inline-flex items-center gap-2 text-[#9EA7B8]">
                              <span
                                className="w-2.5 h-2.5 rounded-full shrink-0"
                                style={{ backgroundColor: MIX_COLORS[idx % MIX_COLORS.length] }}
                              />
                              <span className="text-[#F4F1EA] font-medium">{slice.name}</span>
                            </span>
                            <span className="font-mono tabular-nums text-[#9EA7B8]">
                              <strong className="text-[#F4F1EA]">{pct}%</strong> · {formatMoney(slice.cents, 'USD', locale).replace(/\.00$/, '')}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </>
                )}
              </div>
            </section>

            {/* Secondary Charts Row: Departmental BarChart + Occupancy % Trend */}
            <section className="grid grid-cols-1 xl:grid-cols-2 gap-5">
              {/* 2. Departmental Revenue BarChart (Clickable Drill-Down) */}
              <div className="rounded-2xl border border-[#242C3D] bg-[#131822] p-5 flex flex-col">
                <div className="flex items-start justify-between gap-2 mb-4">
                  <div>
                    <h3 className="font-display text-xl font-semibold text-[#F4F1EA]">
                      {isFa ? 'درآمد دپارتمان‌ها (قابل کلیک)' : 'Departmental Revenue'}
                    </h3>
                    <p className="text-xs text-[#9EA7B8] mt-0.5">
                      {isFa
                        ? 'روی هر ستون یا ردیف کلیک کنید تا دفتر کل آن باز شود'
                        : 'Click any bar or department row to inspect its live folio ledger'}
                    </p>
                  </div>
                  <BarChart3 className="w-4 h-4 text-[#D4AF6A] shrink-0 mt-1" />
                </div>

                <div className="h-[245px] w-full">
                  {overviewQuery.isLoading ? (
                    <Skeleton className="h-full bg-[#1A2130]" />
                  ) : departmentChartData.length === 0 ? (
                    <EmptyState title={isFa ? 'درآمدی ثبت نشده' : 'No departmental revenue'} />
                  ) : (
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart
                        data={departmentChartData}
                        margin={{ top: 6, right: 8, left: 0, bottom: 0 }}
                        onClick={(state: any) => {
                          const code = state?.activePayload?.[0]?.payload?.department;
                          if (code) setSelectedDept(code);
                        }}
                      >
                        <CartesianGrid strokeDasharray="3 3" stroke="#242C3D" vertical={false} />
                        <XAxis
                          dataKey="department"
                          tick={{ fill: '#9EA7B8', fontSize: 10 }}
                          axisLine={{ stroke: '#242C3D' }}
                          tickLine={false}
                        />
                        <YAxis
                          tick={{ fill: '#9EA7B8', fontSize: 11 }}
                          axisLine={false}
                          tickLine={false}
                          tickFormatter={(v) => `$${v >= 1000 ? `${(v / 1000).toFixed(0)}k` : v}`}
                        />
                        <Tooltip
                          cursor={{ fill: 'rgba(212, 175, 106, 0.08)' }}
                          content={<DarkChartTooltip mode="currency" locale={locale} />}
                        />
                        <Bar
                          dataKey="revenue"
                          name={isFa ? 'درآمد' : 'Revenue'}
                          radius={[6, 6, 0, 0]}
                          className="cursor-pointer"
                          isAnimationActive={!reduce}
                          onClick={(barData: any) => {
                            if (barData?.department) setSelectedDept(barData.department);
                          }}
                        >
                          {departmentChartData.map((entry) => (
                            <Cell
                              key={entry.department}
                              fill={entry.color}
                              fillOpacity={selectedDept === entry.department ? 1 : 0.85}
                            />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  )}
                </div>

                {/* Clickable Department Drill-Down Rows */}
                {departmentChartData.length > 0 && (
                  <div className="mt-4 pt-3 border-t border-[#242C3D] space-y-2 max-h-[210px] overflow-y-auto pe-1">
                    {departmentChartData.map((d) => (
                      <button
                        key={d.department}
                        onClick={() => setSelectedDept(d.department)}
                        className="w-full text-start rounded-lg border border-[#242C3D] bg-[#1A2130]/60 hover:border-[#D4AF6A]/60 hover:bg-[#1C2432] transition-all px-3 py-2.5 flex items-center gap-3 cursor-pointer group"
                      >
                        <span
                          className="w-2.5 h-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: d.color }}
                        />
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between gap-2 text-xs">
                            <span className="font-semibold text-[#F4F1EA] truncate">{d.label}</span>
                            <span className="font-mono font-semibold text-[#F4F1EA] tabular-nums">
                              {formatMoney(d.revenueCents, 'USD', locale)}
                            </span>
                          </div>
                          <div className="mt-1.5 h-1.5 w-full rounded-full bg-[#0B0E14] overflow-hidden">
                            <div
                              className="h-full rounded-full transition-all duration-500"
                              style={{ width: `${d.sharePct}%`, backgroundColor: d.color }}
                            />
                          </div>
                        </div>
                        <span className="font-mono text-[11px] text-[#9EA7B8] w-11 text-end shrink-0">
                          {d.sharePct}%
                        </span>
                        <ChevronRight
                          className={cn(
                            'w-4 h-4 text-[#9EA7B8] group-hover:text-[#D4AF6A] transition-colors shrink-0',
                            isFa && 'rotate-180',
                          )}
                        />
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* 3. Occupancy % Trend Chart + Room Status Summary */}
              <div className="rounded-2xl border border-[#242C3D] bg-[#131822] p-5 flex flex-col">
                <div className="flex items-start justify-between gap-2 mb-4">
                  <div>
                    <h3 className="font-display text-xl font-semibold text-[#F4F1EA]">
                      {isFa ? 'روند نرخ اشغال اتاق‌ها (%)' : 'Occupancy % Trend'}
                    </h3>
                    <p className="text-xs text-[#9EA7B8] mt-0.5">
                      {isFa
                        ? 'مقایسه روزانه با میانگین فعلی اشغال هتل'
                        : 'Daily occupancy percentage vs. current live baseline'}
                    </p>
                  </div>
                  {kpis && (
                    <Badge tone="gold" className="bg-[#2A251B] text-[#D4AF6A] border-[#D4AF6A]/40 font-mono">
                      {kpis.occupancyRate}% {isFa ? 'فعلی' : 'NOW'}
                    </Badge>
                  )}
                </div>

                <div className="h-[245px] w-full">
                  {trendsQuery.isLoading ? (
                    <Skeleton className="h-full bg-[#1A2130]" />
                  ) : (
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={trendChartData} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                        <defs>
                          <linearGradient id="gradOcc" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#34D399" stopOpacity={0.45} />
                            <stop offset="95%" stopColor="#34D399" stopOpacity={0.02} />
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" stroke="#242C3D" vertical={false} />
                        <XAxis
                          dataKey="shortDate"
                          tick={{ fill: '#9EA7B8', fontSize: 11 }}
                          axisLine={{ stroke: '#242C3D' }}
                          tickLine={false}
                        />
                        <YAxis
                          domain={[0, 100]}
                          tick={{ fill: '#9EA7B8', fontSize: 11 }}
                          axisLine={false}
                          tickLine={false}
                          tickFormatter={(v) => `${v}%`}
                        />
                        <Tooltip content={<DarkChartTooltip mode="percent" locale={locale} />} />
                        {kpis && (
                          <ReferenceLine
                            y={kpis.occupancyRate}
                            stroke="#D4AF6A"
                            strokeDasharray="4 4"
                            strokeWidth={1.5}
                          />
                        )}
                        <Area
                          type="monotone"
                          dataKey="occupancyPct"
                          name={isFa ? 'اشغال' : 'Occupancy'}
                          stroke="#34D399"
                          strokeWidth={2.2}
                          fill="url(#gradOcc)"
                          activeDot={{ r: 5, fill: '#D4AF6A', stroke: '#0B0E14', strokeWidth: 2 }}
                          isAnimationActive={!reduce}
                        />
                      </AreaChart>
                    </ResponsiveContainer>
                  )}
                </div>

                {/* Live Service Counts Grid */}
                {serviceCounts && (
                  <div className="mt-4 pt-4 border-t border-[#242C3D] grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                    {[
                      {
                        label: isFa ? 'سفارش رستوران' : 'Dining Orders',
                        value: serviceCounts.restaurantOrders,
                        icon: <UtensilsCrossed className="w-3.5 h-3.5 text-amber-400" />,
                      },
                      {
                        label: isFa ? 'سفارش لاندری' : 'Laundry Orders',
                        value: serviceCounts.laundryOrders,
                        icon: <Shirt className="w-3.5 h-3.5 text-teal-400" />,
                      },
                      {
                        label: isFa ? 'وظایف خانه‌داری' : 'HK Tasks',
                        value: serviceCounts.housekeepingTasks,
                        icon: <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />,
                      },
                      {
                        label: isFa ? 'تیکت تعمیرات' : 'Maint. Tickets',
                        value: serviceCounts.maintenanceTickets,
                        icon: <Wrench className="w-3.5 h-3.5 text-slate-300" />,
                      },
                      {
                        label: isFa ? 'بازخورد مهمان' : 'Guest Reviews',
                        value: serviceCounts.feedbackCount,
                        icon: <Star className="w-3.5 h-3.5 text-[#D4AF6A]" />,
                      },
                      {
                        label: isFa ? 'تمدید در انتظار' : 'Ext. Pending',
                        value: serviceCounts.pendingExtensions,
                        icon: <Clock className="w-3.5 h-3.5 text-rose-400" />,
                      },
                    ].map((item) => (
                      <div
                        key={item.label}
                        className="rounded-lg border border-[#242C3D] bg-[#1A2130]/70 px-3 py-2.5 flex items-center justify-between gap-2"
                      >
                        <div className="min-w-0">
                          <p className="text-[10px] uppercase tracking-wider text-[#9EA7B8] truncate">
                            {item.label}
                          </p>
                          <p className="text-lg font-display font-semibold text-[#F4F1EA] tabular-nums leading-tight mt-0.5">
                            <AnimatedCounter value={item.value} />
                          </p>
                        </div>
                        <span className="w-7 h-7 rounded-md bg-[#0B0E14] border border-[#242C3D] flex items-center justify-center shrink-0">
                          {item.icon}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </section>

            {/* Staff Productivity Table */}
            <section className="rounded-2xl border border-[#242C3D] bg-[#131822] overflow-hidden">
              <div className="p-5 border-b border-[#242C3D] flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2.5">
                    <h3 className="font-display text-xl font-semibold text-[#F4F1EA]">
                      {isFa ? 'بهره‌وری و عملکرد کارکنان' : 'Staff Productivity Ledger'}
                    </h3>
                    {staffQuery.data && (
                      <Badge tone="dark" className="bg-emerald-950/60 border-emerald-500/30 text-emerald-300">
                        {onDutyCount} / {staffQuery.data.length} {isFa ? 'در شیفت' : 'On Duty'}
                      </Badge>
                    )}
                  </div>
                  <p className="text-xs text-[#9EA7B8] mt-0.5">
                    {isFa
                      ? 'توزیع وظایف خانه‌داری، لاندری و تأسیسات به تفکیک پرسنل'
                      : 'Assigned & completed tasks across Housekeeping, Laundry & Engineering'}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-[#9EA7B8] absolute start-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      value={staffSearch}
                      onChange={(e) => setStaffSearch(e.target.value)}
                      placeholder={isFa ? 'جستجوی نام یا سمت...' : 'Search name or title…'}
                      className="h-9 ps-8 pe-3 rounded-lg border border-[#344057] bg-[#0B0E14] text-xs text-[#F4F1EA] placeholder:text-[#64748B] focus:outline-none focus:border-[#D4AF6A] w-48"
                    />
                  </div>

                  <select
                    value={staffDeptFilter}
                    onChange={(e) => setStaffDeptFilter(e.target.value)}
                    aria-label={isFa ? 'فیلتر دپارتمان' : 'Filter by department'}
                    className="h-9 px-3 rounded-lg border border-[#344057] bg-[#0B0E14] text-xs text-[#F4F1EA] focus:outline-none focus:border-[#D4AF6A]"
                  >
                    <option value="ALL">{isFa ? 'همه دپارتمان‌ها' : 'All Departments'}</option>
                    {staffDepartments.map((d) => (
                      <option key={d} value={d}>
                        {isFa ? DEPT_LABELS[d]?.fa || d : DEPT_LABELS[d]?.en || d}
                      </option>
                    ))}
                  </select>

                  <select
                    value={staffDutyFilter}
                    onChange={(e) => setStaffDutyFilter(e.target.value as 'ALL' | 'ON' | 'OFF')}
                    aria-label={isFa ? 'فیلتر وضعیت شیفت' : 'Filter by duty status'}
                    className="h-9 px-3 rounded-lg border border-[#344057] bg-[#0B0E14] text-xs text-[#F4F1EA] focus:outline-none focus:border-[#D4AF6A]"
                  >
                    <option value="ALL">{isFa ? 'همه وضعیت‌ها' : 'All Shifts'}</option>
                    <option value="ON">{isFa ? 'در شیفت' : 'On Duty'}</option>
                    <option value="OFF">{isFa ? 'خارج از شیفت' : 'Off Duty'}</option>
                  </select>

                  <button
                    onClick={() => setStaffSort((s) => (s === 'tasks' ? 'name' : 'tasks'))}
                    className="h-9 px-3 rounded-lg border border-[#344057] bg-[#1A2130] hover:border-[#D4AF6A]/60 text-xs text-[#F4F1EA] inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <ArrowUpDown className="w-3.5 h-3.5 text-[#D4AF6A]" />
                    {staffSort === 'tasks'
                      ? isFa
                        ? 'مرتب: وظایف'
                        : 'Sort: Tasks'
                      : isFa
                        ? 'مرتب: نام'
                        : 'Sort: Name'}
                  </button>
                </div>
              </div>

              {staffQuery.isLoading ? (
                <div className="p-5 space-y-2.5">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Skeleton key={i} className="h-12 bg-[#1A2130]" />
                  ))}
                </div>
              ) : staffQuery.isError ? (
                <div className="p-6 text-center text-sm text-rose-300">
                  {isFa ? 'خطا در دریافت لیست کارکنان' : 'Unable to load staff performance metrics.'}
                </div>
              ) : filteredStaff.length === 0 ? (
                <div className="p-8 text-center text-sm text-[#9EA7B8]">
                  {isFa ? 'هیچ کارمندی مطابق فیلتر یافت نشد.' : 'No staff members match the active filters.'}
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead className="bg-[#0B0E14]/80 border-b border-[#242C3D] text-[11px] uppercase tracking-wider text-[#9EA7B8]">
                      <tr>
                        <th className="text-start font-semibold px-5 py-3">{isFa ? 'کارمند' : 'Team Member'}</th>
                        <th className="text-start font-semibold px-4 py-3">{isFa ? 'سمت' : 'Role / Title'}</th>
                        <th className="text-start font-semibold px-4 py-3">{isFa ? 'دپارتمان' : 'Department'}</th>
                        <th className="text-start font-semibold px-4 py-3">{isFa ? 'وضعیت' : 'Status'}</th>
                        <th className="text-end font-semibold px-4 py-3">{isFa ? 'وظایف' : 'Tasks'}</th>
                        <th className="text-start font-semibold px-5 py-3 w-48">{isFa ? 'بار کاری نسبی' : 'Relative Load'}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#242C3D]/70">
                      {filteredStaff.map((emp) => {
                        const initials = emp.fullName
                          .split(' ')
                          .map((p) => p[0])
                          .slice(0, 2)
                          .join('')
                          .toUpperCase();
                        const loadPct = Math.round((emp.completedTasks / maxStaffTasks) * 100);
                        return (
                          <tr
                            key={emp.id}
                            className="hover:bg-[#1A2130]/60 transition-colors"
                          >
                            <td className="px-5 py-3 whitespace-nowrap">
                              <div className="flex items-center gap-3">
                                <span className="w-8 h-8 rounded-full bg-[#2A251B] border border-[#D4AF6A]/35 text-[#D4AF6A] text-xs font-semibold flex items-center justify-center shrink-0">
                                  {initials}
                                </span>
                                <span className="font-medium text-[#F4F1EA]">{emp.fullName}</span>
                              </div>
                            </td>
                            <td className="px-4 py-3 text-xs text-[#9EA7B8] whitespace-nowrap">{emp.title}</td>
                            <td className="px-4 py-3 whitespace-nowrap">
                              <button
                                onClick={() => setSelectedDept(emp.department)}
                                className="inline-flex items-center gap-1.5 rounded-md border border-[#344057] bg-[#0B0E14] hover:border-[#D4AF6A]/60 px-2 py-0.5 text-[11px] font-mono text-[#F4F1EA] transition-colors cursor-pointer"
                              >
                                <span
                                  className="w-1.5 h-1.5 rounded-full"
                                  style={{ backgroundColor: DEPT_COLORS[emp.department] || '#D4AF6A' }}
                                />
                                {emp.department}
                              </button>
                            </td>
                            <td className="px-4 py-3 whitespace-nowrap">
                              <span
                                className={cn(
                                  'inline-flex items-center gap-1.5 text-xs font-medium',
                                  emp.isOnDuty ? 'text-emerald-400' : 'text-[#9EA7B8]',
                                )}
                              >
                                <span
                                  className={cn(
                                    'w-2 h-2 rounded-full',
                                    emp.isOnDuty ? 'bg-emerald-400' : 'bg-slate-500',
                                  )}
                                />
                                {emp.isOnDuty ? (isFa ? 'در شیفت' : 'On Duty') : isFa ? 'خارج از شیفت' : 'Off Duty'}
                              </span>
                            </td>
                            <td className="px-4 py-3 text-end font-mono font-semibold text-[#F4F1EA] tabular-nums whitespace-nowrap">
                              {emp.completedTasks}
                            </td>
                            <td className="px-5 py-3">
                              <div className="flex items-center gap-2">
                                <div className="h-2 flex-1 rounded-full bg-[#0B0E14] overflow-hidden">
                                  <div
                                    className="h-full rounded-full bg-gradient-to-r from-[#8A6A2F] to-[#D4AF6A] transition-all duration-500"
                                    style={{ width: `${loadPct}%` }}
                                  />
                                </div>
                                <span className="font-mono text-[10px] text-[#9EA7B8] w-8 text-end">
                                  {loadPct}%
                                </span>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          </>
        )}
      </main>

      {/* Departmental Drill-Down Drawer */}
      <DepartmentDrawer deptCode={selectedDept} onClose={() => setSelectedDept(null)} />
    </div>
  );
};
