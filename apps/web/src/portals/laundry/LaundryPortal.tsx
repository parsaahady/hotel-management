import React, { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { motion, useReducedMotion } from 'framer-motion';
import {
  Shirt,
  Sparkles,
  Clock,
  DollarSign,
  Zap,
  CheckCircle2,
  XCircle,
  ArrowRight,
  ArrowLeft,
  Plus,
  Search,
  Settings,
  UserCheck,
  Receipt,
  CalendarClock,
  Edit3,
  Layers,
  RefreshCw,
} from 'lucide-react';
import {
  LAUNDRY_STATUS_ORDER,
  LaundryOrderStatus,
  LaundryServiceType,
  formatMoney,
} from '@hotel-os/shared';
import { api } from '../../lib/api';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  ErrorBanner,
  Input,
  Modal,
  PageTransition,
  Select,
  Skeleton,
  StatusStepper,
  AnimatedCounter,
  cn,
  useToast,
} from '../../design-system/components';

const DAY_NAMES_EN = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const DAY_NAMES_FA = ['یکشنبه', 'دوشنبه', 'سه‌شنبه', 'چهارشنبه', 'پنجشنبه', 'جمعه', 'شنبه'];

const GARMENT_TYPES = ['SHIRT', 'SUIT', 'DRESS', 'TROUSERS', 'COAT', 'LINEN', 'DELICATE'];
const SERVICE_TYPES = Object.values(LaundryServiceType);

const STATUS_TONE: Record<string, 'neutral' | 'info' | 'teal' | 'warning' | 'success' | 'danger' | 'indigo'> = {
  NEW: 'neutral',
  PICKUP_SCHEDULED: 'indigo',
  COLLECTED: 'info',
  WASHING: 'teal',
  DRYING: 'teal',
  IRONING: 'warning',
  QUALITY_CHECK: 'indigo',
  READY: 'success',
  DELIVERED: 'neutral',
  CANCELLED: 'danger',
};

const FOLIO_BADGE_MAP: Record<string, { tone: 'neutral' | 'warning' | 'success' | 'danger'; en: string; fa: string }> = {
  NOT_POSTED: { tone: 'neutral', en: 'Folio: Not Posted', fa: 'صورتحساب: ثبت نشده' },
  PENDING: { tone: 'warning', en: 'Folio: Pending Auto-Post', fa: 'صورتحساب: در انتظار ثبت' },
  POSTED: { tone: 'success', en: 'Folio: Auto-Posted', fa: 'صورتحساب: ثبت شده' },
  VOIDED: { tone: 'danger', en: 'Folio: Voided', fa: 'صورتحساب: باطل شده' },
};

function labelStatus(s: string) {
  return s.replace(/_/g, ' ');
}

function getNextStatus(current: string): string | null {
  const idx = LAUNDRY_STATUS_ORDER.indexOf(current as LaundryOrderStatus);
  if (idx === -1 || idx >= LAUNDRY_STATUS_ORDER.length - 1) return null;
  return LAUNDRY_STATUS_ORDER[idx + 1];
}

export const LaundryPortal: React.FC = () => {
  const { i18n } = useTranslation();
  const isFa = i18n.language === 'fa';
  const reduce = useReducedMotion();
  const toast = useToast();
  const queryClient = useQueryClient();

  const [tab, setTab] = useState<'queue' | 'config'>('queue');
  const [statusFilter, setStatusFilter] = useState<string>('ACTIVE');
  const [search, setSearch] = useState('');
  const [editingService, setEditingService] = useState<any | null>(null);
  const [showCreateService, setShowCreateService] = useState(false);

  const [serviceForm, setServiceForm] = useState({
    code: '',
    garmentType: 'SHIRT',
    serviceType: 'WASH_FOLD',
    nameEn: '',
    nameFa: '',
    priceDollars: '12.00',
    expressFeeDollars: '6.00',
    turnaroundHours: '24',
    isAvailable: true,
  });

  const dashboardQuery = useQuery({
    queryKey: ['laundry', 'dashboard'],
    queryFn: () => api.get('/api/laundry/dashboard'),
  });

  const ordersQuery = useQuery({
    queryKey: ['laundry', 'orders'],
    queryFn: () => api.get('/api/laundry/orders'),
  });

  const assignMutation = useMutation({
    mutationFn: ({ id, employeeId }: { id: string; employeeId: string }) =>
      api.patch(`/api/laundry/orders/${id}/assign`, { employeeId }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['laundry'] });
      toast.push({
        title: isFa ? 'کارمند تخصیص داده شد' : 'Staff Assigned',
        body: isFa ? 'سفارش لاندری به کارمند منتخب واگذار شد.' : 'Order assigned to valet specialist.',
        tone: 'success',
      });
    },
    onError: (err: any) => toast.push({ title: 'Assignment Failed', body: err.message, tone: 'error' }),
  });

  const statusMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) =>
      api.patch(`/api/laundry/orders/${id}/status`, { status }),
    onSuccess: (updated: any) => {
      queryClient.invalidateQueries({ queryKey: ['laundry'] });
      queryClient.invalidateQueries({ queryKey: ['guest-folio'] });
      queryClient.invalidateQueries({ queryKey: ['guest-laundry'] });
      toast.push({
        title: isFa ? `وضعیت: ${labelStatus(updated.status)}` : `Moved to ${labelStatus(updated.status)}`,
        body:
          updated.status === 'DELIVERED'
            ? isFa
              ? 'هزینه به صورت خودکار در صورتحساب اتاق ثبت نهایی شد.'
              : 'Charge finalized & auto-posted to room folio.'
            : updated.status === 'COLLECTED'
              ? isFa
                ? 'پیش‌ثبت صورتحساب اتاق ایجاد شد.'
                : 'Pending folio charge created for guest stay.'
              : `${updated.trackingNumber} updated.`,
        tone: updated.status === 'CANCELLED' ? 'warning' : 'success',
      });
    },
    onError: (err: any) => toast.push({ title: 'Update Failed', body: err.message, tone: 'error' }),
  });

  const updateServiceMutation = useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: any }) =>
      api.patch(`/api/laundry/config/${id}`, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['laundry'] });
      setEditingService(null);
      toast.push({
        title: isFa ? 'تنظیمات سرویس ذخیره شد' : 'Service Updated',
        tone: 'success',
      });
    },
    onError: (err: any) => toast.push({ title: 'Update Failed', body: err.message, tone: 'error' }),
  });

  const createServiceMutation = useMutation({
    mutationFn: (payload: any) => api.post('/api/laundry/config', payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['laundry'] });
      setShowCreateService(false);
      setServiceForm({
        code: '',
        garmentType: 'SHIRT',
        serviceType: 'WASH_FOLD',
        nameEn: '',
        nameFa: '',
        priceDollars: '12.00',
        expressFeeDollars: '6.00',
        turnaroundHours: '24',
        isAvailable: true,
      });
      toast.push({
        title: isFa ? 'سرویس جدید اضافه شد' : 'Service Created',
        tone: 'success',
      });
    },
    onError: (err: any) => toast.push({ title: 'Creation Failed', body: err.message, tone: 'error' }),
  });

  const dashboard = dashboardQuery.data;
  const orders: any[] = ordersQuery.data || [];
  const employees: any[] = dashboard?.employees || [];
  const services: any[] = dashboard?.services || [];
  const hours: any[] = dashboard?.hours || [];
  const statusCounts: Record<string, number> = dashboard?.statusCounts || {};

  const filteredOrders = useMemo(() => {
    return orders.filter((o) => {
      if (statusFilter === 'ACTIVE' && ['DELIVERED', 'CANCELLED'].includes(o.status)) return false;
      if (statusFilter === 'EXPRESS' && (!o.isExpress || ['DELIVERED', 'CANCELLED'].includes(o.status))) return false;
      if (
        !['ALL', 'ACTIVE', 'EXPRESS'].includes(statusFilter) &&
        o.status !== statusFilter
      ) {
        return false;
      }
      if (search.trim()) {
        const q = search.toLowerCase();
        const hit =
          o.trackingNumber?.toLowerCase().includes(q) ||
          o.room?.roomNumber?.toLowerCase().includes(q) ||
          o.assignedEmployee?.fullName?.toLowerCase().includes(q) ||
          o.items?.some((it: any) =>
            it.garmentLabelEn?.toLowerCase().includes(q) || it.garmentLabelFa?.toLowerCase().includes(q),
          );
        if (!hit) return false;
      }
      return true;
    });
  }, [orders, statusFilter, search]);

  const openEditService = (svc: any) => {
    setEditingService(svc);
    setServiceForm({
      code: svc.code,
      garmentType: svc.garmentType,
      serviceType: svc.serviceType,
      nameEn: svc.nameEn,
      nameFa: svc.nameFa,
      priceDollars: (svc.priceCents / 100).toFixed(2),
      expressFeeDollars: (svc.expressFeeCents / 100).toFixed(2),
      turnaroundHours: String(svc.turnaroundHours),
      isAvailable: Boolean(svc.isAvailable),
    });
  };

  const handleSaveEditService = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingService) return;
    updateServiceMutation.mutate({
      id: editingService.id,
      payload: {
        priceCents: Math.round(Number(serviceForm.priceDollars || 0) * 100),
        expressFeeCents: Math.round(Number(serviceForm.expressFeeDollars || 0) * 100),
        turnaroundHours: Number(serviceForm.turnaroundHours || 24),
        isAvailable: serviceForm.isAvailable,
      },
    });
  };

  const handleCreateService = (e: React.FormEvent) => {
    e.preventDefault();
    createServiceMutation.mutate({
      code: serviceForm.code || undefined,
      garmentType: serviceForm.garmentType,
      serviceType: serviceForm.serviceType,
      nameEn: serviceForm.nameEn,
      nameFa: serviceForm.nameFa || serviceForm.nameEn,
      priceCents: Math.round(Number(serviceForm.priceDollars || 0) * 100),
      expressFeeCents: Math.round(Number(serviceForm.expressFeeDollars || 0) * 100),
      turnaroundHours: Number(serviceForm.turnaroundHours || 24),
    });
  };

  const AdvanceIcon = isFa ? ArrowLeft : ArrowRight;

  return (
    <PageTransition className="min-h-screen bg-[#F8FAFC] text-slate-900 pb-24">
      {/* Crisp Porcelain & Cerulean Teal Header */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-slate-200/90">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#0F766E] text-white flex items-center justify-center shadow-xs shrink-0">
              <Shirt className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-lg font-bold tracking-tight text-slate-900 leading-tight">
                {isFa ? 'لاندری و خشک‌شویی اورلیا' : 'Laundry & Valet Care'}
              </h1>
              <p className="text-xs text-slate-500">
                {isFa ? 'پیگیری ۹ مرحله‌ای مراقبت از پوشاک و ثبت خودکار صورتحساب' : '9-stage garment workflow with automated folio posting'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="inline-flex rounded-lg bg-slate-100 p-1 border border-slate-200/80">
              <button
                type="button"
                onClick={() => setTab('queue')}
                className={cn(
                  'px-3.5 py-1.5 rounded-md text-xs font-semibold transition-all cursor-pointer inline-flex items-center gap-1.5',
                  tab === 'queue'
                    ? 'bg-[#0F766E] text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900',
                )}
              >
                <Layers className="w-3.5 h-3.5" />
                {isFa ? 'صف فعال' : 'Active Queue'}
              </button>
              <button
                type="button"
                onClick={() => setTab('config')}
                className={cn(
                  'px-3.5 py-1.5 rounded-md text-xs font-semibold transition-all cursor-pointer inline-flex items-center gap-1.5',
                  tab === 'config'
                    ? 'bg-[#0F766E] text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900',
                )}
              >
                <Settings className="w-3.5 h-3.5" />
                {isFa ? 'تعرفه‌ها و ساعات کار' : 'Service Pricing & Config'}
              </button>
            </div>

            <button
              type="button"
              onClick={() => {
                dashboardQuery.refetch();
                ordersQuery.refetch();
              }}
              className="p-2 rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-teal-50 hover:text-[#0F766E] hover:border-teal-200 transition-colors cursor-pointer"
              title={isFa ? 'به‌روزرسانی' : 'Refresh'}
              aria-label="Refresh"
            >
              <RefreshCw className={cn('w-4 h-4', (dashboardQuery.isFetching || ordersQuery.isFetching) && 'animate-spin')} />
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 pt-6 space-y-6">
        {(dashboardQuery.isError || ordersQuery.isError) && (
          <ErrorBanner
            message={
              (dashboardQuery.error as Error)?.message ||
              (ordersQuery.error as Error)?.message ||
              'Failed to load laundry operations data.'
            }
            onRetry={() => {
              dashboardQuery.refetch();
              ordersQuery.refetch();
            }}
          />
        )}

        {/* KPI Strip */}
        <section className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          <Card className="p-4 border-s-4 border-s-[#0F766E]">
            <div className="flex items-center justify-between text-slate-500 text-xs font-medium">
              <span>{isFa ? 'سفارش‌های فعال' : 'Active Orders'}</span>
              <Shirt className="w-4 h-4 text-[#0F766E]" />
            </div>
            <div className="mt-2 text-2xl font-bold text-slate-900">
              {dashboardQuery.isLoading ? (
                <Skeleton className="h-8 w-16" />
              ) : (
                <AnimatedCounter value={dashboard?.totalActive ?? 0} />
              )}
            </div>
            <p className="text-[11px] text-slate-500 mt-1">
              {isFa ? `${orders.length} کل سفارش‌ها` : `${orders.length} total tracked`}
            </p>
          </Card>

          <Card className="p-4 border-s-4 border-s-amber-500">
            <div className="flex items-center justify-between text-slate-500 text-xs font-medium">
              <span>{isFa ? 'سرویس اکسپرس' : 'Express Priority'}</span>
              <Zap className="w-4 h-4 text-amber-600" />
            </div>
            <div className="mt-2 text-2xl font-bold text-slate-900">
              {dashboardQuery.isLoading ? (
                <Skeleton className="h-8 w-16" />
              ) : (
                <AnimatedCounter value={dashboard?.expressCount ?? 0} />
              )}
            </div>
            <p className="text-[11px] text-amber-700 mt-1">
              {isFa ? 'اولویت تحویل سریع' : 'Same-day turnaround SLA'}
            </p>
          </Card>

          <Card className="p-4 border-s-4 border-s-sky-600">
            <div className="flex items-center justify-between text-slate-500 text-xs font-medium">
              <span>{isFa ? 'درآمد لاندری' : 'Laundry Revenue'}</span>
              <DollarSign className="w-4 h-4 text-sky-600" />
            </div>
            <div className="mt-2 text-2xl font-bold text-slate-900 tabular-nums">
              {dashboardQuery.isLoading ? (
                <Skeleton className="h-8 w-24" />
              ) : (
                formatMoney(dashboard?.revenueCents ?? 0)
              )}
            </div>
            <p className="text-[11px] text-slate-500 mt-1">
              {isFa ? 'سفارش‌های لغونشده' : 'Excluding cancelled orders'}
            </p>
          </Card>

          <Card className="p-4 border-s-4 border-s-emerald-600">
            <div className="flex items-center justify-between text-slate-500 text-xs font-medium">
              <span>{isFa ? 'کادر حاضر' : 'Valet Team'}</span>
              <UserCheck className="w-4 h-4 text-emerald-600" />
            </div>
            <div className="mt-2 text-2xl font-bold text-slate-900">
              {dashboardQuery.isLoading ? (
                <Skeleton className="h-8 w-16" />
              ) : (
                <AnimatedCounter value={employees.filter((e) => e.isOnDuty).length} />
              )}
            </div>
            <p className="text-[11px] text-slate-500 mt-1">
              {isFa ? `از ${employees.length} کارمند ثبت‌شده` : `of ${employees.length} assigned staff`}
            </p>
          </Card>
        </section>

        {tab === 'queue' && (
          <div className="space-y-4">
            {/* Status Breakdown Strip & Filter Bar */}
            <Card className="p-3.5 space-y-3">
              <div className="flex flex-col md:flex-row md:items-center gap-3 justify-between">
                <div className="relative flex-1 max-w-sm">
                  <Search className="w-4 h-4 text-slate-400 absolute top-1/2 -translate-y-1/2 start-3" />
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder={isFa ? 'جستجو با شماره پیگیری، اتاق، لباس...' : 'Search tracking #, room, garment, staff...'}
                    className="w-full ps-9 pe-3 py-2 text-sm rounded-lg border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0F766E]/25 focus:border-[#0F766E]"
                  />
                </div>

                <div className="flex items-center gap-1.5 flex-wrap">
                  {[
                    { key: 'ACTIVE', label: isFa ? 'فعال' : 'Active', count: dashboard?.totalActive ?? 0 },
                    { key: 'EXPRESS', label: isFa ? 'اکسپرس' : 'Express', count: dashboard?.expressCount ?? 0 },
                    { key: 'ALL', label: isFa ? 'همه' : 'All', count: orders.length },
                  ].map((f) => (
                    <button
                      key={f.key}
                      type="button"
                      onClick={() => setStatusFilter(f.key)}
                      className={cn(
                        'px-3 py-1.5 rounded-full text-xs font-semibold transition-colors cursor-pointer inline-flex items-center gap-1.5 border',
                        statusFilter === f.key
                          ? 'bg-[#0F766E] text-white border-[#0F766E]'
                          : 'bg-white text-slate-700 border-slate-200 hover:bg-teal-50 hover:border-teal-200',
                      )}
                    >
                      {f.label}
                      <span
                        className={cn(
                          'px-1.5 py-0.2 rounded-full text-[10px] tabular-nums',
                          statusFilter === f.key ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-600',
                        )}
                      >
                        {f.count}
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Stage breakdown pills */}
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                {[...LAUNDRY_STATUS_ORDER, 'CANCELLED'].map((st) => {
                  const count = statusCounts[st] || 0;
                  const active = statusFilter === st;
                  return (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setStatusFilter(active ? 'ACTIVE' : st)}
                      className={cn(
                        'shrink-0 px-2.5 py-1 rounded-md text-[11px] font-medium border transition-colors cursor-pointer inline-flex items-center gap-1.5',
                        active
                          ? 'bg-teal-700 text-white border-teal-700'
                          : count > 0
                            ? 'bg-teal-50/70 text-teal-900 border-teal-200/80 hover:bg-teal-100'
                            : 'bg-slate-50 text-slate-400 border-slate-200/70 hover:text-slate-600',
                      )}
                    >
                      <span>{labelStatus(st)}</span>
                      <span className="font-bold tabular-nums">{count}</span>
                    </button>
                  );
                })}
              </div>
            </Card>

            {/* Orders Queue */}
            {ordersQuery.isLoading ? (
              <div className="space-y-4">
                <Skeleton className="h-52" />
                <Skeleton className="h-52" />
              </div>
            ) : filteredOrders.length === 0 ? (
              <EmptyState
                title={isFa ? 'سفارشی یافت نشد' : 'No laundry orders match this filter'}
                description={
                  isFa
                    ? 'فیلتر وضعیت یا جستجو را تغییر دهید تا سفارش‌های دیگر نمایش داده شوند.'
                    : 'Try switching to All orders or clearing your search query.'
                }
                icon={<Shirt className="w-6 h-6 text-[#0F766E]" />}
                action={
                  <Button variant="outline" size="sm" onClick={() => { setStatusFilter('ALL'); setSearch(''); }}>
                    {isFa ? 'نمایش همه سفارش‌ها' : 'Show All Orders'}
                  </Button>
                }
              />
            ) : (
              <div className="space-y-4">
                {filteredOrders.map((order) => {
                  const nextStage = getNextStatus(order.status);
                  const isTerminal = ['DELIVERED', 'CANCELLED'].includes(order.status);
                  const folioMeta = FOLIO_BADGE_MAP[order.folioStatus] || FOLIO_BADGE_MAP.NOT_POSTED;

                  return (
                    <motion.div
                      key={order.id}
                      layout={!reduce}
                      initial={reduce ? false : { opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.18 }}
                    >
                      <Card
                        className={cn(
                          'p-4 sm:p-5 border transition-shadow hover:shadow-md',
                          order.isExpress && !isTerminal && 'border-amber-300 bg-gradient-to-b from-amber-50/40 to-white',
                        )}
                      >
                        {/* Top row: tracking, room, badges, price */}
                        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-3.5 border-b border-slate-100">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-mono text-sm font-bold text-[#0F766E] bg-teal-50 border border-teal-200 px-2.5 py-0.5 rounded-md">
                              {order.trackingNumber}
                            </span>
                            <span className="text-sm font-bold text-slate-900 px-2.5 py-0.5 rounded-md bg-slate-100">
                              {isFa ? `اتاق ${order.room?.roomNumber}` : `Room ${order.room?.roomNumber}`}
                            </span>
                            <Badge tone={STATUS_TONE[order.status] || 'neutral'}>
                              {labelStatus(order.status)}
                            </Badge>
                            {order.isExpress && (
                              <Badge tone="warning">
                                <Zap className="w-3 h-3" />
                                {isFa ? 'اکسپرس' : 'Express'}
                              </Badge>
                            )}
                            <Badge tone={folioMeta.tone}>
                              <Receipt className="w-3 h-3" />
                              {isFa ? folioMeta.fa : folioMeta.en}
                            </Badge>
                          </div>

                          <div className="flex items-center gap-4 text-sm">
                            {order.pickupWindow && (
                              <span className="inline-flex items-center gap-1 text-xs text-slate-500">
                                <Clock className="w-3.5 h-3.5 text-teal-600" />
                                {order.pickupWindow}
                              </span>
                            )}
                            <span className="font-bold text-slate-900 tabular-nums text-base">
                              {formatMoney(order.totalCents)}
                            </span>
                          </div>
                        </div>

                        {/* 9-Stage StatusStepper */}
                        {order.status !== 'CANCELLED' && (
                          <div className="py-3.5 border-b border-slate-100">
                            <StatusStepper
                              steps={LAUNDRY_STATUS_ORDER}
                              current={order.status}
                              accentColor="#0F766E"
                            />
                          </div>
                        )}

                        {/* Garments & Assignment & Actions */}
                        <div className="pt-3.5 grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
                          {/* Garment List */}
                          <div className="lg:col-span-6 space-y-2">
                            <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                              {isFa ? 'لیست پوشاک' : `Garment Manifest (${order.items?.length || 0})`}
                            </div>
                            <div className="flex flex-wrap gap-1.5">
                              {(order.items || []).map((it: any) => (
                                <div
                                  key={it.id}
                                  className="inline-flex items-center gap-2 px-2.5 py-1.5 rounded-lg bg-slate-50 border border-slate-200/80 text-xs"
                                >
                                  <span className="w-5 h-5 rounded bg-teal-100 text-teal-800 font-bold flex items-center justify-center tabular-nums">
                                    {it.quantity}
                                  </span>
                                  <div>
                                    <span className="font-medium text-slate-800">
                                      {isFa ? it.garmentLabelFa : it.garmentLabelEn}
                                    </span>
                                    <span className="text-slate-400 ms-1.5 text-[10px]">
                                      {labelStatus(it.serviceType)}
                                    </span>
                                  </div>
                                  <span className="text-slate-500 font-mono text-[11px] ms-1">
                                    {formatMoney(it.lineTotalCents)}
                                  </span>
                                </div>
                              ))}
                            </div>
                            {order.specialInstructions && (
                              <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200/70 rounded-lg px-2.5 py-1.5">
                                {order.specialInstructions}
                              </p>
                            )}
                          </div>

                          {/* Employee Assignment */}
                          <div className="lg:col-span-3">
                            <label className="block">
                              <span className="block text-[11px] font-semibold uppercase tracking-wide text-slate-400 mb-1.5">
                                {isFa ? 'کارمند مسئول' : 'Assigned Valet'}
                              </span>
                              <select
                                value={order.assignedEmployeeId || ''}
                                disabled={isTerminal || assignMutation.isPending}
                                onChange={(e) => {
                                  if (e.target.value) {
                                    assignMutation.mutate({ id: order.id, employeeId: e.target.value });
                                  }
                                }}
                                className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs font-medium text-slate-800 focus:border-[#0F766E] focus:outline-none focus:ring-2 focus:ring-teal-100 disabled:opacity-60 min-h-[38px]"
                              >
                                <option value="">{isFa ? 'انتخاب کارمند...' : 'Unassigned — Select staff'}</option>
                                {employees.map((emp) => (
                                  <option key={emp.id} value={emp.id}>
                                    {emp.fullName} ({emp.shift})
                                  </option>
                                ))}
                              </select>
                            </label>
                          </div>

                          {/* One-Click Actions */}
                          <div className="lg:col-span-3 flex flex-col gap-2 lg:items-end">
                            <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                              {isFa ? 'عملیات سریع' : 'Workflow Actions'}
                            </span>
                            {!isTerminal ? (
                              <div className="flex flex-wrap gap-2 lg:justify-end">
                                {nextStage && (
                                  <button
                                    type="button"
                                    disabled={statusMutation.isPending}
                                    onClick={() => statusMutation.mutate({ id: order.id, status: nextStage })}
                                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-[#0F766E] hover:bg-[#115E59] text-white transition-colors shadow-xs cursor-pointer disabled:opacity-50 min-h-[38px]"
                                  >
                                    <span>{isFa ? `مرحله بعد: ${labelStatus(nextStage)}` : `Advance: ${labelStatus(nextStage)}`}</span>
                                    <AdvanceIcon className="w-3.5 h-3.5" />
                                  </button>
                                )}
                                {order.status !== 'DELIVERED' && nextStage !== 'DELIVERED' && (
                                  <Button
                                    variant="outline"
                                    size="sm"
                                    disabled={statusMutation.isPending}
                                    onClick={() => statusMutation.mutate({ id: order.id, status: 'DELIVERED' })}
                                    className="border-emerald-300 text-emerald-800 hover:bg-emerald-50 min-h-[38px]"
                                  >
                                    <CheckCircle2 className="w-3.5 h-3.5" />
                                    {isFa ? 'تحویل' : 'Deliver'}
                                  </Button>
                                )}
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  disabled={statusMutation.isPending}
                                  onClick={() => statusMutation.mutate({ id: order.id, status: 'CANCELLED' })}
                                  className="text-red-600 hover:bg-red-50 hover:text-red-700 min-h-[38px]"
                                >
                                  <XCircle className="w-3.5 h-3.5" />
                                  {isFa ? 'لغو' : 'Cancel'}
                                </Button>
                              </div>
                            ) : (
                              <span className="text-xs text-slate-400 italic py-2">
                                {order.status === 'DELIVERED'
                                  ? isFa
                                    ? 'تحویل داده شده و در صورتحساب ثبت شد'
                                    : 'Completed & posted to stay folio'
                                  : isFa
                                    ? 'سفارش لغو شده'
                                    : 'Order cancelled — folio voided'}
                              </span>
                            )}
                          </div>
                        </div>
                      </Card>
                    </motion.div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {tab === 'config' && (
          <div className="space-y-6">
            {/* Service Pricing Table */}
            <Card className="overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-teal-50/40">
                <div>
                  <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-[#0F766E]" />
                    {isFa ? 'کاتالوگ خدمات و تعرفه‌های لاندری' : 'Service Pricing & Turnaround Catalog'}
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {isFa
                      ? 'تغییرات قیمت بلافاصله در پورتال مهمان اعمال می‌شود.'
                      : 'Updates immediately reflect in the Guest Portal laundry builder.'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setServiceForm({
                      code: '',
                      garmentType: 'SHIRT',
                      serviceType: 'WASH_FOLD',
                      nameEn: '',
                      nameFa: '',
                      priceDollars: '12.00',
                      expressFeeDollars: '6.00',
                      turnaroundHours: '24',
                      isAvailable: true,
                    });
                    setShowCreateService(true);
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#0F766E] hover:bg-[#115E59] text-white text-xs font-semibold cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  {isFa ? 'افزودن سرویس جدید' : 'Add Service'}
                </button>
              </div>

              {dashboardQuery.isLoading ? (
                <div className="p-5 space-y-3">
                  <Skeleton className="h-10" />
                  <Skeleton className="h-10" />
                  <Skeleton className="h-10" />
                </div>
              ) : services.length === 0 ? (
                <div className="p-6">
                  <EmptyState title="No services configured" description="Add your first laundry service rate." />
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead className="bg-slate-50 border-b border-slate-200 text-xs text-slate-500 uppercase tracking-wide">
                      <tr>
                        <th className="py-3 px-4 text-start">{isFa ? 'کد' : 'Code'}</th>
                        <th className="py-3 px-4 text-start">{isFa ? 'سرویس' : 'Service'}</th>
                        <th className="py-3 px-4 text-start">{isFa ? 'نوع لباس' : 'Garment'}</th>
                        <th className="py-3 px-4 text-start">{isFa ? 'نوع شستشو' : 'Care Type'}</th>
                        <th className="py-3 px-4 text-end">{isFa ? 'قیمت پایه' : 'Base Price'}</th>
                        <th className="py-3 px-4 text-end">{isFa ? 'هزینه اکسپرس' : 'Express Fee'}</th>
                        <th className="py-3 px-4 text-center">{isFa ? 'زمان تحویل' : 'SLA (hrs)'}</th>
                        <th className="py-3 px-4 text-center">{isFa ? 'وضعیت' : 'Status'}</th>
                        <th className="py-3 px-4 text-end">{isFa ? 'ویرایش' : 'Actions'}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {services.map((svc) => (
                        <tr key={svc.id} className="hover:bg-teal-50/30 transition-colors">
                          <td className="py-3 px-4 font-mono text-xs text-slate-500">{svc.code}</td>
                          <td className="py-3 px-4 font-semibold text-slate-900">
                            {isFa ? svc.nameFa : svc.nameEn}
                          </td>
                          <td className="py-3 px-4">
                            <Badge tone="neutral">{svc.garmentType}</Badge>
                          </td>
                          <td className="py-3 px-4 text-xs text-slate-600">{labelStatus(svc.serviceType)}</td>
                          <td className="py-3 px-4 text-end font-semibold tabular-nums text-slate-900">
                            {formatMoney(svc.priceCents)}
                          </td>
                          <td className="py-3 px-4 text-end tabular-nums text-amber-700">
                            +{formatMoney(svc.expressFeeCents)}
                          </td>
                          <td className="py-3 px-4 text-center tabular-nums text-slate-700">
                            {svc.turnaroundHours}h
                          </td>
                          <td className="py-3 px-4 text-center">
                            <button
                              type="button"
                              onClick={() =>
                                updateServiceMutation.mutate({
                                  id: svc.id,
                                  payload: { isAvailable: !svc.isAvailable },
                                })
                              }
                              className="cursor-pointer"
                            >
                              <Badge tone={svc.isAvailable ? 'success' : 'danger'}>
                                {svc.isAvailable ? (isFa ? 'فعال' : 'Available') : isFa ? 'غیرفعال' : 'Paused'}
                              </Badge>
                            </button>
                          </td>
                          <td className="py-3 px-4 text-end">
                            <Button variant="ghost" size="sm" onClick={() => openEditService(svc)}>
                              <Edit3 className="w-3.5 h-3.5" />
                              {isFa ? 'ویرایش' : 'Edit'}
                            </Button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </Card>

            {/* Working Hours Schedule */}
            <Card className="overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-100 bg-slate-50/70">
                <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                  <CalendarClock className="w-4 h-4 text-[#0F766E]" />
                  {isFa ? 'ساعات کاری و جمع‌آوری هفتگی' : 'Weekly Pickup, Delivery & Express Cutoff Hours'}
                </h2>
              </div>
              {hours.length === 0 ? (
                <div className="p-6">
                  <EmptyState title="No working hours defined" />
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead className="bg-slate-50 border-b border-slate-200 text-xs text-slate-500 uppercase tracking-wide">
                      <tr>
                        <th className="py-2.5 px-4 text-start">{isFa ? 'روز' : 'Day'}</th>
                        <th className="py-2.5 px-4 text-center">{isFa ? 'بازه جمع‌آوری' : 'Pickup Window'}</th>
                        <th className="py-2.5 px-4 text-center">{isFa ? 'بازه تحویل' : 'Delivery Window'}</th>
                        <th className="py-2.5 px-4 text-center">{isFa ? 'مهلت اکسپرس' : 'Express Cutoff'}</th>
                        <th className="py-2.5 px-4 text-center">{isFa ? 'وضعیت' : 'Status'}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {hours.map((h) => (
                        <tr key={h.id} className="hover:bg-slate-50/70">
                          <td className="py-2.5 px-4 font-medium text-slate-900">
                            {isFa ? DAY_NAMES_FA[h.dayOfWeek] : DAY_NAMES_EN[h.dayOfWeek]}
                          </td>
                          <td className="py-2.5 px-4 text-center font-mono text-xs text-slate-700">
                            {h.pickupStart} – {h.pickupEnd}
                          </td>
                          <td className="py-2.5 px-4 text-center font-mono text-xs text-slate-700">
                            {h.deliveryStart} – {h.deliveryEnd}
                          </td>
                          <td className="py-2.5 px-4 text-center font-mono text-xs text-amber-700 font-semibold">
                            {h.expressCutoffTime}
                          </td>
                          <td className="py-2.5 px-4 text-center">
                            <Badge tone={h.isClosed ? 'danger' : 'teal'}>
                              {h.isClosed ? (isFa ? 'تعطیل' : 'Closed') : isFa ? 'باز' : 'Open'}
                            </Badge>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </Card>
          </div>
        )}
      </main>

      {/* Edit Service Modal */}
      <Modal
        open={Boolean(editingService)}
        onClose={() => setEditingService(null)}
        title={isFa ? 'ویرایش تعرفه سرویس' : 'Edit Laundry Service Rate'}
        subtitle={editingService ? `${editingService.code} • ${editingService.nameEn}` : ''}
      >
        <form onSubmit={handleSaveEditService} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <Input
              label={isFa ? 'قیمت پایه (دلار)' : 'Base Price (USD)'}
              type="number"
              step="0.01"
              min="0"
              required
              value={serviceForm.priceDollars}
              onChange={(e) => setServiceForm((f) => ({ ...f, priceDollars: e.target.value }))}
            />
            <Input
              label={isFa ? 'هزینه اکسپرس (دلار)' : 'Express Surcharge (USD)'}
              type="number"
              step="0.01"
              min="0"
              required
              value={serviceForm.expressFeeDollars}
              onChange={(e) => setServiceForm((f) => ({ ...f, expressFeeDollars: e.target.value }))}
            />
          </div>
          <Input
            label={isFa ? 'زمان تحویل استاندارد (ساعت)' : 'Standard Turnaround (Hours)'}
            type="number"
            min="1"
            max="168"
            required
            value={serviceForm.turnaroundHours}
            onChange={(e) => setServiceForm((f) => ({ ...f, turnaroundHours: e.target.value }))}
          />
          <label className="flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={serviceForm.isAvailable}
              onChange={(e) => setServiceForm((f) => ({ ...f, isAvailable: e.target.checked }))}
              className="rounded border-slate-300 text-[#0F766E] focus:ring-[#0F766E]"
            />
            {isFa ? 'در دسترس مهمانان' : 'Available for guest ordering'}
          </label>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setEditingService(null)}>
              {isFa ? 'انصراف' : 'Cancel'}
            </Button>
            <Button
              type="submit"
              loading={updateServiceMutation.isPending}
              className="bg-[#0F766E] hover:bg-[#115E59] text-white"
            >
              {isFa ? 'ذخیره تغییرات' : 'Save Changes'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Create Service Modal */}
      <Modal
        open={showCreateService}
        onClose={() => setShowCreateService(false)}
        title={isFa ? 'افزودن سرویس لاندری جدید' : 'Add Laundry Service Item'}
        subtitle={isFa ? 'ایجاد نرخ جدید برای لباس یا خدمت مراقبتی' : 'Configure a new garment care offering'}
      >
        <form onSubmit={handleCreateService} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <Input
              label={isFa ? 'نام انگلیسی' : 'Service Name (EN)'}
              required
              placeholder="Silk Blouse Dry Clean"
              value={serviceForm.nameEn}
              onChange={(e) => setServiceForm((f) => ({ ...f, nameEn: e.target.value }))}
            />
            <Input
              label={isFa ? 'نام فارسی' : 'Service Name (FA)'}
              placeholder="خشک‌شویی بلوز ابریشمی"
              value={serviceForm.nameFa}
              onChange={(e) => setServiceForm((f) => ({ ...f, nameFa: e.target.value }))}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Select
              label={isFa ? 'نوع لباس' : 'Garment Type'}
              value={serviceForm.garmentType}
              onChange={(e) => setServiceForm((f) => ({ ...f, garmentType: e.target.value }))}
            >
              {GARMENT_TYPES.map((g) => (
                <option key={g} value={g}>
                  {g}
                </option>
              ))}
            </Select>
            <Select
              label={isFa ? 'نوع شستشو' : 'Care Type'}
              value={serviceForm.serviceType}
              onChange={(e) => setServiceForm((f) => ({ ...f, serviceType: e.target.value }))}
            >
              {SERVICE_TYPES.map((s) => (
                <option key={s} value={s}>
                  {labelStatus(s)}
                </option>
              ))}
            </Select>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <Input
              label={isFa ? 'قیمت پایه ($)' : 'Base Price ($)'}
              type="number"
              step="0.01"
              min="0"
              required
              value={serviceForm.priceDollars}
              onChange={(e) => setServiceForm((f) => ({ ...f, priceDollars: e.target.value }))}
            />
            <Input
              label={isFa ? 'اکسپرس ($)' : 'Express Fee ($)'}
              type="number"
              step="0.01"
              min="0"
              required
              value={serviceForm.expressFeeDollars}
              onChange={(e) => setServiceForm((f) => ({ ...f, expressFeeDollars: e.target.value }))}
            />
            <Input
              label={isFa ? 'زمان (ساعت)' : 'SLA (hrs)'}
              type="number"
              min="1"
              required
              value={serviceForm.turnaroundHours}
              onChange={(e) => setServiceForm((f) => ({ ...f, turnaroundHours: e.target.value }))}
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setShowCreateService(false)}>
              {isFa ? 'انصراف' : 'Cancel'}
            </Button>
            <Button
              type="submit"
              loading={createServiceMutation.isPending}
              className="bg-[#0F766E] hover:bg-[#115E59] text-white"
            >
              {isFa ? 'ایجاد سرویس' : 'Create Service'}
            </Button>
          </div>
        </form>
      </Modal>
    </PageTransition>
  );
};
