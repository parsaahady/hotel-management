import React, { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import {
  ConciergeBell,
  Flower2,
  CalendarHeart,
  PackageCheck,
  AlertTriangle,
  Plus,
  RefreshCw,
  CheckCircle2,
  XCircle,
  ArrowUpDown,
  ShoppingCart,
  Receipt,
  Users,
  Clock,
  BedDouble,
  DollarSign,
} from 'lucide-react';
import { formatMoney } from '@hotel-os/shared';
import { api } from '../../lib/api';
import {
  AnimatedCounter,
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
  cn,
  useToast,
} from '../../design-system/components';

export const OperationsHub: React.FC = () => {
  const { i18n } = useTranslation();
  const isFa = i18n.language === 'fa';
  const toast = useToast();
  const queryClient = useQueryClient();

  const [tab, setTab] = useState<'concierge' | 'spa' | 'events' | 'inventory'>('concierge');
  const [invDept, setInvDept] = useState('ALL');
  const [lowStockOnly, setLowStockOnly] = useState(false);

  // Concierge fee edit modal
  const [editConcierge, setEditConcierge] = useState<any | null>(null);
  const [conciergePrice, setConciergePrice] = useState('0');

  // Event creation modal
  const [showCreateEvent, setShowCreateEvent] = useState(false);
  const [eventForm, setEventForm] = useState({
    title: '',
    organizer: '',
    hallName: 'Grand Ballroom',
    startTime: new Date(Date.now() + 86400000).toISOString().slice(0, 16),
    endTime: new Date(Date.now() + 97200000).toISOString().slice(0, 16),
    attendees: '80',
    cateringRequired: true,
    cateringNotes: '',
    revenueDollars: '4500',
  });

  // Inventory movement modal
  const [moveItem, setMoveItem] = useState<any | null>(null);
  const [moveForm, setMoveForm] = useState({
    type: 'RESTOCK' as 'RESTOCK' | 'CONSUMPTION' | 'ADJUSTMENT' | 'WASTE',
    qty: '10',
  });

  // Purchase request modal
  const [prItem, setPrItem] = useState<any | null>(null);
  const [prForm, setPrForm] = useState({ requestedQty: '25', notes: '' });

  const conciergeQuery = useQuery({
    queryKey: ['concierge', 'requests'],
    queryFn: () => api.get('/api/concierge/requests'),
  });

  const spaApptQuery = useQuery({
    queryKey: ['spa', 'appointments'],
    queryFn: () => api.get('/api/spa/appointments'),
  });

  const spaServicesQuery = useQuery({
    queryKey: ['spa', 'services'],
    queryFn: () => api.get('/api/spa/services'),
  });

  const eventsQuery = useQuery({
    queryKey: ['events'],
    queryFn: () => api.get('/api/events'),
  });

  const inventoryQuery = useQuery({
    queryKey: ['inventory'],
    queryFn: () => api.get('/api/inventory/items'),
  });

  const updateConciergeMutation = useMutation({
    mutationFn: ({ id, status, priceCents }: { id: string; status: string; priceCents?: number }) =>
      api.patch(`/api/concierge/requests/${id}`, { status, priceCents }),
    onSuccess: (updated: any) => {
      queryClient.invalidateQueries({ queryKey: ['concierge'] });
      queryClient.invalidateQueries({ queryKey: ['guest-folio'] });
      setEditConcierge(null);
      toast.push({
        title: `Concierge ${updated.requestNumber}: ${updated.status}`,
        body:
          updated.status === 'COMPLETED' && updated.priceCents > 0
            ? `${formatMoney(updated.priceCents)} auto-posted to room folio.`
            : undefined,
        tone: updated.status === 'CANCELLED' ? 'warning' : 'success',
      });
    },
    onError: (err: any) => toast.push({ title: 'Update Failed', body: err.message, tone: 'error' }),
  });

  const updateSpaMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) =>
      api.patch(`/api/spa/appointments/${id}`, { status }),
    onSuccess: (updated: any) => {
      queryClient.invalidateQueries({ queryKey: ['spa'] });
      queryClient.invalidateQueries({ queryKey: ['guest-folio'] });
      toast.push({
        title: `Spa ${updated.bookingCode}: ${updated.status}`,
        body:
          updated.status === 'COMPLETED'
            ? isFa
              ? 'هزینه اسپا با مالیات در صورتحساب مهمان ثبت شد.'
              : 'Spa charge + 10% tax auto-posted to room folio.'
            : updated.status === 'CANCELLED'
              ? isFa
                ? 'پیش‌ثبت صورتحساب لغو شد.'
                : 'Pending folio charge voided.'
              : undefined,
        tone: updated.status === 'CANCELLED' ? 'warning' : 'success',
      });
    },
    onError: (err: any) => toast.push({ title: 'Update Failed', body: err.message, tone: 'error' }),
  });

  const createEventMutation = useMutation({
    mutationFn: (payload: any) => api.post('/api/events', payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['events'] });
      setShowCreateEvent(false);
      toast.push({ title: isFa ? 'رویداد ثبت شد' : 'Event Booking Created', tone: 'success' });
    },
    onError: (err: any) => toast.push({ title: 'Creation Failed', body: err.message, tone: 'error' }),
  });

  const updateEventMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) =>
      api.patch(`/api/events/${id}`, { status }),
    onSuccess: (updated: any) => {
      queryClient.invalidateQueries({ queryKey: ['events'] });
      toast.push({ title: `Event ${updated.eventCode}: ${updated.status}`, tone: 'success' });
    },
    onError: (err: any) => toast.push({ title: 'Update Failed', body: err.message, tone: 'error' }),
  });

  const movementMutation = useMutation({
    mutationFn: (payload: { inventoryItemId: string; delta: number; reason: string }) =>
      api.post('/api/inventory/movements', payload),
    onSuccess: (res: any) => {
      queryClient.invalidateQueries({ queryKey: ['inventory'] });
      setMoveItem(null);
      toast.push({
        title: isFa ? 'موجودی انبار به‌روز شد' : 'Stock Movement Recorded',
        body: `${res.item.nameEn}: ${res.item.quantity} ${res.item.unit}`,
        tone: 'success',
      });
    },
    onError: (err: any) => toast.push({ title: 'Failed', body: err.message, tone: 'error' }),
  });

  const createPrMutation = useMutation({
    mutationFn: (payload: any) => api.post('/api/inventory/purchase-requests', payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['inventory'] });
      setPrItem(null);
      setPrForm({ requestedQty: '25', notes: '' });
      toast.push({ title: isFa ? 'درخواست خرید ثبت شد' : 'Purchase Request Submitted', tone: 'success' });
    },
    onError: (err: any) => toast.push({ title: 'Failed', body: err.message, tone: 'error' }),
  });

  const updatePrMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) =>
      api.patch(`/api/inventory/purchase-requests/${id}`, { status }),
    onSuccess: (pr: any) => {
      queryClient.invalidateQueries({ queryKey: ['inventory'] });
      toast.push({
        title: `PR Status: ${pr.status}`,
        body:
          pr.status === 'RECEIVED'
            ? `+${pr.requestedQty} ${pr.inventoryItem?.unit || ''} added to ${pr.inventoryItem?.nameEn}.`
            : undefined,
        tone: pr.status === 'REJECTED' ? 'warning' : 'success',
      });
    },
    onError: (err: any) => toast.push({ title: 'Failed', body: err.message, tone: 'error' }),
  });

  const conciergeRequests: any[] = conciergeQuery.data || [];
  const spaAppointments: any[] = spaApptQuery.data || [];
  const spaServices: any[] = spaServicesQuery.data || [];
  const events: any[] = eventsQuery.data || [];
  const invData = inventoryQuery.data || { items: [], suppliers: [], purchaseRequests: [] };
  const invItems: any[] = invData.items || [];
  const purchaseRequests: any[] = invData.purchaseRequests || [];

  const filteredInvItems = useMemo(() => {
    return invItems.filter((item) => {
      if (invDept !== 'ALL' && item.departmentCode !== invDept) return false;
      if (lowStockOnly && !item.isLowStock) return false;
      return true;
    });
  }, [invItems, invDept, lowStockOnly]);

  const lowStockCount = invItems.filter((i) => i.isLowStock).length;

  return (
    <PageTransition className="min-h-screen bg-[#F5F5F4] text-[#1C1917] pb-24">
      {/* Warm Stone & Emerald Header */}
      <header className="sticky top-0 z-30 bg-[#064E3B] text-white shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3.5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/25 border border-emerald-300/30 flex items-center justify-center shrink-0">
              <ConciergeBell className="w-5 h-5 text-emerald-100" />
            </div>
            <div>
              <h1 className="text-lg font-bold tracking-tight leading-tight">
                {isFa ? 'مرکز عملیات و خدمات مهمان' : 'Hospitality Operations Hub'}
              </h1>
              <p className="text-xs text-emerald-100/80">
                {isFa ? 'کانسیرژ، اسپا، رویدادها و مدیریت انبار و تدارکات' : 'Concierge, Spa & Wellness, Events & Procurement Control'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <div className="inline-flex rounded-lg bg-black/20 p-1 border border-white/15 overflow-x-auto max-w-full">
              {[
                { key: 'concierge', label: isFa ? 'کانسیرژ و ترانسفر' : 'Concierge & Transport', icon: ConciergeBell },
                { key: 'spa', label: isFa ? 'اسپا و تندرستی' : 'Spa & Wellness', icon: Flower2 },
                { key: 'events', label: isFa ? 'رویدادها و ضیافت' : 'Events & Banquets', icon: CalendarHeart },
                {
                  key: 'inventory',
                  label: isFa ? `انبار (${lowStockCount})` : `Inventory (${lowStockCount})`,
                  icon: PackageCheck,
                },
              ].map((t) => {
                const Icon = t.icon;
                return (
                  <button
                    key={t.key}
                    type="button"
                    onClick={() => setTab(t.key as any)}
                    className={cn(
                      'px-3 py-1.5 rounded-md text-xs font-semibold transition-all cursor-pointer inline-flex items-center gap-1.5 whitespace-nowrap',
                      tab === t.key
                        ? 'bg-white text-[#064E3B] shadow-xs'
                        : 'text-emerald-50 hover:bg-white/10',
                    )}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">{t.label}</span>
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => {
                conciergeQuery.refetch();
                spaApptQuery.refetch();
                eventsQuery.refetch();
                inventoryQuery.refetch();
              }}
              className="p-2 rounded-lg bg-white/10 hover:bg-white/20 text-white cursor-pointer"
              aria-label="Refresh"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 pt-6 space-y-6">
        {/* TAB 1: Concierge & Transport */}
        {tab === 'concierge' && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              <Card className="p-4 border-[#E7E5E4] border-s-4 border-s-emerald-600">
                <span className="text-xs font-medium text-stone-500">{isFa ? 'کل درخواست‌ها' : 'Total Requests'}</span>
                <div className="mt-1 text-2xl font-bold text-stone-900">
                  <AnimatedCounter value={conciergeRequests.length} />
                </div>
              </Card>
              <Card className="p-4 border-[#E7E5E4] border-s-4 border-s-amber-500">
                <span className="text-xs font-medium text-stone-500">{isFa ? 'در انتظار' : 'Pending / New'}</span>
                <div className="mt-1 text-2xl font-bold text-amber-800">
                  <AnimatedCounter value={conciergeRequests.filter((r) => r.status === 'NEW').length} />
                </div>
              </Card>
              <Card className="p-4 border-[#E7E5E4] border-s-4 border-s-sky-600">
                <span className="text-xs font-medium text-stone-500">{isFa ? 'در حال انجام' : 'Active / Confirmed'}</span>
                <div className="mt-1 text-2xl font-bold text-sky-800">
                  <AnimatedCounter value={conciergeRequests.filter((r) => ['CONFIRMED', 'IN_PROGRESS'].includes(r.status)).length} />
                </div>
              </Card>
              <Card className="p-4 border-[#E7E5E4] border-s-4 border-s-emerald-700">
                <span className="text-xs font-medium text-stone-500">{isFa ? 'درآمد کانسیرژ' : 'Posted Revenue'}</span>
                <div className="mt-1 text-2xl font-bold text-emerald-800 tabular-nums">
                  {formatMoney(conciergeRequests.filter((r) => r.status === 'COMPLETED').reduce((s, r) => s + r.priceCents, 0))}
                </div>
              </Card>
            </div>

            {conciergeQuery.isError && <ErrorBanner message={(conciergeQuery.error as Error).message} onRetry={() => conciergeQuery.refetch()} />}

            {conciergeQuery.isLoading ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Skeleton className="h-44" />
                <Skeleton className="h-44" />
              </div>
            ) : conciergeRequests.length === 0 ? (
              <EmptyState title="No concierge requests yet" icon={<ConciergeBell className="w-6 h-6 text-emerald-700" />} />
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {conciergeRequests.map((req) => (
                  <Card key={req.id} className="p-4 sm:p-5 border-[#E7E5E4] space-y-3">
                    <div className="flex items-start justify-between gap-2 pb-2.5 border-b border-stone-100">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs font-bold text-emerald-800 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded">
                          {req.requestNumber}
                        </span>
                        <span className="inline-flex items-center gap-1 text-xs font-bold text-stone-800 bg-stone-100 px-2 py-0.5 rounded">
                          <BedDouble className="w-3 h-3" />
                          {req.room?.roomNumber}
                        </span>
                        <Badge tone="neutral">{req.type.replace(/_/g, ' ')}</Badge>
                      </div>
                      <Badge
                        tone={
                          req.status === 'COMPLETED'
                            ? 'success'
                            : req.status === 'CANCELLED'
                              ? 'danger'
                              : req.status === 'NEW'
                                ? 'warning'
                                : 'info'
                        }
                      >
                        {req.status.replace(/_/g, ' ')}
                      </Badge>
                    </div>

                    <div>
                      <h3 className="text-sm font-bold text-stone-900">{req.title}</h3>
                      {req.stay?.guest?.fullName && (
                        <p className="text-xs text-stone-500 mt-0.5">Guest: {req.stay.guest.fullName}</p>
                      )}
                      {req.details && <p className="text-xs text-stone-600 mt-1">{req.details}</p>}
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-stone-100">
                      <div className="flex items-center gap-3 text-xs text-stone-600">
                        {req.scheduledFor && (
                          <span className="inline-flex items-center gap-1">
                            <Clock className="w-3.5 h-3.5 text-emerald-700" />
                            {new Date(req.scheduledFor).toLocaleString()}
                          </span>
                        )}
                        <span className="font-bold text-stone-900 tabular-nums">
                          {req.priceCents > 0 ? formatMoney(req.priceCents) : 'Complimentary'}
                        </span>
                      </div>

                      {!['COMPLETED', 'CANCELLED'].includes(req.status) && (
                        <div className="flex flex-wrap items-center gap-1.5">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              setEditConcierge(req);
                              setConciergePrice((req.priceCents / 100).toFixed(2));
                            }}
                          >
                            <DollarSign className="w-3 h-3" />
                            {isFa ? 'تعرفه' : 'Fee'}
                          </Button>
                          {req.status === 'NEW' && (
                            <Button
                              size="sm"
                              onClick={() => updateConciergeMutation.mutate({ id: req.id, status: 'CONFIRMED' })}
                              className="bg-sky-700 hover:bg-sky-800 text-white"
                            >
                              {isFa ? 'تأیید' : 'Confirm'}
                            </Button>
                          )}
                          <Button
                            size="sm"
                            onClick={() => updateConciergeMutation.mutate({ id: req.id, status: 'COMPLETED' })}
                            className="bg-[#065F46] hover:bg-[#064E3B] text-white"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            {isFa ? 'تکمیل و ثبت' : 'Complete'}
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => updateConciergeMutation.mutate({ id: req.id, status: 'CANCELLED' })}
                            className="text-red-600 hover:bg-red-50"
                          >
                            <XCircle className="w-3.5 h-3.5" />
                          </Button>
                        </div>
                      )}
                    </div>
                  </Card>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB 2: Spa & Wellness */}
        {tab === 'spa' && (
          <div className="space-y-6">
            {spaApptQuery.isError && <ErrorBanner message={(spaApptQuery.error as Error).message} onRetry={() => spaApptQuery.refetch()} />}

            <div className="space-y-3">
              <h2 className="text-base font-bold text-stone-900 flex items-center gap-2">
                <Flower2 className="w-4 h-4 text-emerald-700" />
                {isFa ? 'نوبت‌های اسپا و تندرستی' : 'Scheduled Spa & Wellness Appointments'}
              </h2>
              {spaApptQuery.isLoading ? (
                <Skeleton className="h-48" />
              ) : spaAppointments.length === 0 ? (
                <EmptyState title="No spa appointments scheduled" icon={<Flower2 className="w-6 h-6 text-emerald-700" />} />
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {spaAppointments.map((appt) => (
                    <Card key={appt.id} className="p-4 border-[#E7E5E4] flex flex-col gap-3">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <span className="font-mono text-[11px] font-bold text-emerald-800">{appt.bookingCode}</span>
                          <h3 className="text-sm font-bold text-stone-900 mt-0.5">
                            {isFa ? appt.spaService?.nameFa : appt.spaService?.nameEn}
                          </h3>
                        </div>
                        <Badge
                          tone={
                            appt.status === 'COMPLETED'
                              ? 'success'
                              : appt.status === 'CANCELLED'
                                ? 'danger'
                                : 'teal'
                          }
                        >
                          {appt.status}
                        </Badge>
                      </div>

                      <div className="text-xs text-stone-600 space-y-1 bg-stone-50 p-2.5 rounded-lg border border-stone-200/70">
                        <div>Room <strong>{appt.room?.roomNumber}</strong> {appt.stay?.guest?.fullName ? `• ${appt.stay.guest.fullName}` : ''}</div>
                        <div>{new Date(appt.scheduledFor).toLocaleString()}</div>
                        <div>{appt.spaService?.durationMins} mins {appt.therapist ? `• Therapist: ${appt.therapist}` : ''}</div>
                        <div className="font-bold text-stone-900 tabular-nums pt-0.5">
                          {formatMoney(appt.priceCents)} <span className="text-[10px] font-normal text-stone-500">(+10% tax on folio)</span>
                        </div>
                      </div>

                      {appt.status === 'CONFIRMED' && (
                        <div className="mt-auto flex items-center gap-2 pt-1">
                          <Button
                            size="sm"
                            disabled={updateSpaMutation.isPending}
                            onClick={() => updateSpaMutation.mutate({ id: appt.id, status: 'COMPLETED' })}
                            className="flex-1 bg-[#065F46] hover:bg-[#064E3B] text-white"
                          >
                            <Receipt className="w-3.5 h-3.5" />
                            {isFa ? 'تکمیل و ثبت صورتحساب' : 'Complete & Post Folio'}
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            disabled={updateSpaMutation.isPending}
                            onClick={() => updateSpaMutation.mutate({ id: appt.id, status: 'CANCELLED' })}
                            className="border-red-200 text-red-700 hover:bg-red-50"
                          >
                            {isFa ? 'لغو' : 'Cancel'}
                          </Button>
                        </div>
                      )}
                    </Card>
                  ))}
                </div>
              )}
            </div>

            {/* Spa Services Catalog Strip */}
            {spaServices.length > 0 && (
              <div className="space-y-3">
                <h3 className="text-sm font-bold text-stone-700">
                  {isFa ? 'فهرست خدمات اسپا' : 'Treatment Catalog'}
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  {spaServices.map((s) => (
                    <Card key={s.id} className="p-3.5 border-[#E7E5E4]">
                      <div className="flex items-center justify-between gap-2">
                        <Badge tone="teal">{s.category}</Badge>
                        <span className="font-bold text-xs text-stone-900 tabular-nums">{formatMoney(s.priceCents)}</span>
                      </div>
                      <h4 className="text-sm font-semibold text-stone-900 mt-2">{isFa ? s.nameFa : s.nameEn}</h4>
                      <p className="text-[11px] text-stone-500 mt-0.5">{s.durationMins} minutes</p>
                    </Card>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB 3: Events & Banquets */}
        {tab === 'events' && (
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex flex-wrap gap-3">
                <Card className="px-4 py-2.5 border-[#E7E5E4] flex items-center gap-3">
                  <CalendarHeart className="w-5 h-5 text-emerald-700" />
                  <div>
                    <div className="text-[10px] uppercase text-stone-500 font-semibold">Events</div>
                    <div className="text-lg font-bold text-stone-900">{events.length}</div>
                  </div>
                </Card>
                <Card className="px-4 py-2.5 border-[#E7E5E4] flex items-center gap-3">
                  <Users className="w-5 h-5 text-emerald-700" />
                  <div>
                    <div className="text-[10px] uppercase text-stone-500 font-semibold">Guests</div>
                    <div className="text-lg font-bold text-stone-900 tabular-nums">
                      {events.reduce((s, e) => s + (e.attendees || 0), 0)}
                    </div>
                  </div>
                </Card>
                <Card className="px-4 py-2.5 border-[#E7E5E4] flex items-center gap-3">
                  <DollarSign className="w-5 h-5 text-emerald-700" />
                  <div>
                    <div className="text-[10px] uppercase text-stone-500 font-semibold">Revenue</div>
                    <div className="text-lg font-bold text-emerald-800 tabular-nums">
                      {formatMoney(events.filter((e) => e.status !== 'CANCELLED').reduce((s, e) => s + (e.revenueCents || 0), 0))}
                    </div>
                  </div>
                </Card>
              </div>
              <Button
                onClick={() => setShowCreateEvent(true)}
                className="bg-[#065F46] hover:bg-[#064E3B] text-white"
              >
                <Plus className="w-4 h-4" />
                {isFa ? 'ثبت رویداد جدید' : 'New Event Booking'}
              </Button>
            </div>

            {eventsQuery.isLoading ? (
              <Skeleton className="h-48" />
            ) : events.length === 0 ? (
              <EmptyState title="No events booked" icon={<CalendarHeart className="w-6 h-6 text-emerald-700" />} />
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {events.map((ev) => (
                  <Card key={ev.id} className="p-4 sm:p-5 border-[#E7E5E4] space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="font-mono text-[11px] font-bold text-emerald-800">{ev.eventCode}</span>
                        <h3 className="text-base font-bold text-stone-900">{ev.title}</h3>
                        <p className="text-xs text-stone-500">{ev.organizer} • {ev.hallName}</p>
                      </div>
                      <Badge
                        tone={
                          ev.status === 'COMPLETED'
                            ? 'success'
                            : ev.status === 'CANCELLED'
                              ? 'danger'
                              : ev.status === 'IN_PROGRESS'
                                ? 'warning'
                                : 'teal'
                        }
                      >
                        {ev.status.replace(/_/g, ' ')}
                      </Badge>
                    </div>
                    <div className="flex flex-wrap items-center gap-3 text-xs text-stone-600 bg-stone-50 rounded-lg p-2.5 border border-stone-200/60">
                      <span>{new Date(ev.startTime).toLocaleString()} → {new Date(ev.endTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                      <span className="font-semibold">{ev.attendees} attendees</span>
                      {ev.cateringRequired && <Badge tone="gold">Catering</Badge>}
                      <span className="font-bold text-emerald-800 tabular-nums ms-auto">{formatMoney(ev.revenueCents)}</span>
                    </div>
                    {ev.cateringNotes && <p className="text-xs text-stone-500">{ev.cateringNotes}</p>}
                    <div className="flex flex-wrap gap-2 pt-1">
                      {ev.status === 'INQUIRY' && (
                        <Button size="sm" onClick={() => updateEventMutation.mutate({ id: ev.id, status: 'CONFIRMED' })} className="bg-sky-700 text-white">
                          Confirm
                        </Button>
                      )}
                      {ev.status === 'CONFIRMED' && (
                        <Button size="sm" onClick={() => updateEventMutation.mutate({ id: ev.id, status: 'IN_PROGRESS' })} className="bg-amber-600 text-white">
                          Start Event
                        </Button>
                      )}
                      {['CONFIRMED', 'IN_PROGRESS'].includes(ev.status) && (
                        <Button size="sm" onClick={() => updateEventMutation.mutate({ id: ev.id, status: 'COMPLETED' })} className="bg-[#065F46] text-white">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Complete
                        </Button>
                      )}
                      {!['COMPLETED', 'CANCELLED'].includes(ev.status) && (
                        <Button size="sm" variant="ghost" onClick={() => updateEventMutation.mutate({ id: ev.id, status: 'CANCELLED' })} className="text-red-600">
                          Cancel
                        </Button>
                      )}
                    </div>
                  </Card>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB 4: Inventory & Procurement */}
        {tab === 'inventory' && (
          <div className="space-y-6">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              <Card className="p-4 border-[#E7E5E4] border-s-4 border-s-emerald-700">
                <span className="text-xs font-medium text-stone-500">{isFa ? 'اقلام انبار' : 'Tracked SKUs'}</span>
                <div className="mt-1 text-2xl font-bold text-stone-900">{invItems.length}</div>
              </Card>
              <Card className="p-4 border-[#E7E5E4] border-s-4 border-s-red-600">
                <span className="text-xs font-medium text-stone-500">{isFa ? 'هشدار کمبود موجودی' : 'Low Stock Alerts'}</span>
                <div className="mt-1 text-2xl font-bold text-red-700">{lowStockCount}</div>
              </Card>
              <Card className="p-4 border-[#E7E5E4] border-s-4 border-s-amber-500">
                <span className="text-xs font-medium text-stone-500">{isFa ? 'درخواست‌های خرید باز' : 'Open Purchase Reqs'}</span>
                <div className="mt-1 text-2xl font-bold text-amber-800">
                  {purchaseRequests.filter((p) => !['RECEIVED', 'REJECTED'].includes(p.status)).length}
                </div>
              </Card>
              <Card className="p-4 border-[#E7E5E4] border-s-4 border-s-stone-600">
                <span className="text-xs font-medium text-stone-500">{isFa ? 'تأمین‌کنندگان' : 'Suppliers'}</span>
                <div className="mt-1 text-2xl font-bold text-stone-900">{invData.suppliers?.length || 0}</div>
              </Card>
            </div>

            {/* Filter & Items Table */}
            <Card className="overflow-hidden border-[#E7E5E4]">
              <div className="p-4 border-b border-stone-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-stone-50/70">
                <div className="flex flex-wrap items-center gap-1.5">
                  {['ALL', 'RESTAURANT', 'LAUNDRY', 'HOUSEKEEPING', 'MAINTENANCE'].map((d) => (
                    <button
                      key={d}
                      type="button"
                      onClick={() => setInvDept(d)}
                      className={cn(
                        'px-2.5 py-1.5 rounded-full text-[11px] font-semibold border cursor-pointer',
                        invDept === d
                          ? 'bg-[#065F46] text-white border-[#065F46]'
                          : 'bg-white text-stone-600 border-stone-300 hover:bg-stone-100',
                      )}
                    >
                      {d}
                    </button>
                  ))}
                </div>
                <label className="inline-flex items-center gap-2 text-xs font-semibold text-red-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={lowStockOnly}
                    onChange={(e) => setLowStockOnly(e.target.checked)}
                    className="rounded border-red-300 text-red-600"
                  />
                  {isFa ? 'فقط کمبود موجودی' : 'Low stock only'}
                </label>
              </div>

              {inventoryQuery.isLoading ? (
                <div className="p-5"><Skeleton className="h-48" /></div>
              ) : filteredInvItems.length === 0 ? (
                <div className="p-6"><EmptyState title="No inventory items match" /></div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead className="bg-stone-100 border-b border-stone-200 text-xs text-stone-600 uppercase tracking-wide">
                      <tr>
                        <th className="py-3 px-4 text-start">SKU</th>
                        <th className="py-3 px-4 text-start">{isFa ? 'نام کالا' : 'Item'}</th>
                        <th className="py-3 px-4 text-start">{isFa ? 'بخش' : 'Department'}</th>
                        <th className="py-3 px-4 text-end">{isFa ? 'موجودی' : 'Stock Qty'}</th>
                        <th className="py-3 px-4 text-end">{isFa ? 'حداقل' : 'Min'}</th>
                        <th className="py-3 px-4 text-end">{isFa ? 'قیمت واحد' : 'Unit Cost'}</th>
                        <th className="py-3 px-4 text-end">{isFa ? 'عملیات' : 'Actions'}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-stone-100">
                      {filteredInvItems.map((item) => (
                        <tr key={item.id} className={cn('hover:bg-emerald-50/30', item.isLowStock && 'bg-red-50/40')}>
                          <td className="py-3 px-4 font-mono text-xs text-stone-500">{item.sku}</td>
                          <td className="py-3 px-4">
                            <div className="font-semibold text-stone-900 flex items-center gap-2">
                              {isFa ? item.nameFa : item.nameEn}
                              {item.isLowStock && (
                                <Badge tone="danger">
                                  <AlertTriangle className="w-3 h-3" />
                                  Low
                                </Badge>
                              )}
                            </div>
                            {item.supplier && (
                              <div className="text-[11px] text-stone-500">{item.supplier.name}</div>
                            )}
                          </td>
                          <td className="py-3 px-4"><Badge tone="neutral">{item.departmentCode}</Badge></td>
                          <td className={cn('py-3 px-4 text-end font-bold tabular-nums', item.isLowStock ? 'text-red-700' : 'text-stone-900')}>
                            {item.quantity} <span className="text-xs font-normal text-stone-500">{item.unit}</span>
                          </td>
                          <td className="py-3 px-4 text-end tabular-nums text-stone-500">{item.minThreshold}</td>
                          <td className="py-3 px-4 text-end tabular-nums text-stone-700">{formatMoney(item.unitCostCents)}</td>
                          <td className="py-3 px-4 text-end">
                            <div className="inline-flex items-center gap-1.5">
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => {
                                  setMoveItem(item);
                                  setMoveForm({ type: 'RESTOCK', qty: '10' });
                                }}
                              >
                                <ArrowUpDown className="w-3.5 h-3.5" />
                                Move
                              </Button>
                              <Button
                                size="sm"
                                onClick={() => {
                                  setPrItem(item);
                                  setPrForm({ requestedQty: String(Math.max(10, item.minThreshold * 2)), notes: '' });
                                }}
                                className="bg-[#065F46] hover:bg-[#064E3B] text-white"
                              >
                                <ShoppingCart className="w-3.5 h-3.5" />
                                PR
                              </Button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </Card>

            {/* Purchase Requests Queue */}
            <Card className="overflow-hidden border-[#E7E5E4]">
              <div className="px-5 py-3.5 border-b border-stone-200 bg-stone-50/70">
                <h3 className="text-sm font-bold text-stone-900 flex items-center gap-2">
                  <ShoppingCart className="w-4 h-4 text-emerald-700" />
                  {isFa ? 'صف درخواست‌های خرید (Procurement)' : 'Purchase Requests Queue'}
                </h3>
              </div>
              {purchaseRequests.length === 0 ? (
                <div className="p-6"><EmptyState title="No purchase requests" /></div>
              ) : (
                <div className="divide-y divide-stone-100">
                  {purchaseRequests.map((pr) => (
                    <div key={pr.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-sm text-stone-900">
                            {pr.inventoryItem?.nameEn} × <span className="tabular-nums text-emerald-800">{pr.requestedQty}</span> {pr.inventoryItem?.unit}
                          </span>
                          <Badge
                            tone={
                              pr.status === 'RECEIVED'
                                ? 'success'
                                : pr.status === 'REJECTED'
                                  ? 'danger'
                                  : pr.status === 'ORDERED'
                                    ? 'info'
                                    : 'warning'
                            }
                          >
                            {pr.status}
                          </Badge>
                        </div>
                        <p className="text-xs text-stone-500 mt-0.5">
                          Requested by {pr.requestedBy} {pr.notes ? `• ${pr.notes}` : ''}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        {pr.status === 'PENDING' && (
                          <>
                            <Button size="sm" onClick={() => updatePrMutation.mutate({ id: pr.id, status: 'APPROVED' })} className="bg-sky-700 text-white">
                              Approve
                            </Button>
                            <Button size="sm" variant="ghost" onClick={() => updatePrMutation.mutate({ id: pr.id, status: 'REJECTED' })} className="text-red-600">
                              Reject
                            </Button>
                          </>
                        )}
                        {pr.status === 'APPROVED' && (
                          <Button size="sm" onClick={() => updatePrMutation.mutate({ id: pr.id, status: 'ORDERED' })} className="bg-amber-600 text-white">
                            Mark Ordered
                          </Button>
                        )}
                        {pr.status === 'ORDERED' && (
                          <Button size="sm" onClick={() => updatePrMutation.mutate({ id: pr.id, status: 'RECEIVED' })} className="bg-[#065F46] text-white">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            Receive & Increment Stock
                          </Button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          </div>
        )}
      </main>

      {/* Edit Concierge Fee Modal */}
      <Modal
        open={Boolean(editConcierge)}
        onClose={() => setEditConcierge(null)}
        title="Adjust Concierge Charge"
        subtitle={editConcierge ? `${editConcierge.requestNumber} • ${editConcierge.title}` : ''}
      >
        <div className="space-y-4">
          <Input
            label="Charge Amount (USD)"
            type="number"
            step="0.01"
            min="0"
            value={conciergePrice}
            onChange={(e) => setConciergePrice(e.target.value)}
          />
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setEditConcierge(null)}>Cancel</Button>
            <Button
              loading={updateConciergeMutation.isPending}
              onClick={() =>
                updateConciergeMutation.mutate({
                  id: editConcierge.id,
                  status: editConcierge.status,
                  priceCents: Math.round(Number(conciergePrice || 0) * 100),
                })
              }
              className="bg-[#065F46] text-white"
            >
              Save Fee
            </Button>
          </div>
        </div>
      </Modal>

      {/* Create Event Modal */}
      <Modal
        open={showCreateEvent}
        onClose={() => setShowCreateEvent(false)}
        title="Create Event / Banquet Booking"
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            createEventMutation.mutate({
              title: eventForm.title,
              organizer: eventForm.organizer,
              hallName: eventForm.hallName,
              startTime: eventForm.startTime,
              endTime: eventForm.endTime,
              attendees: Number(eventForm.attendees || 50),
              cateringRequired: eventForm.cateringRequired,
              cateringNotes: eventForm.cateringNotes,
              revenueCents: Math.round(Number(eventForm.revenueDollars || 0) * 100),
            });
          }}
          className="space-y-4"
        >
          <Input
            label="Event Title"
            required
            placeholder="Annual Tech Summit Gala"
            value={eventForm.title}
            onChange={(e) => setEventForm((f) => ({ ...f, title: e.target.value }))}
          />
          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Organizer"
              required
              value={eventForm.organizer}
              onChange={(e) => setEventForm((f) => ({ ...f, organizer: e.target.value }))}
            />
            <Select
              label="Hall / Venue"
              value={eventForm.hallName}
              onChange={(e) => setEventForm((f) => ({ ...f, hallName: e.target.value }))}
            >
              <option>Grand Ballroom</option>
              <option>Emerald Salon</option>
              <option>Rooftop Terrace</option>
              <option>Executive Boardroom</option>
            </Select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Start Time"
              type="datetime-local"
              required
              value={eventForm.startTime}
              onChange={(e) => setEventForm((f) => ({ ...f, startTime: e.target.value }))}
            />
            <Input
              label="End Time"
              type="datetime-local"
              required
              value={eventForm.endTime}
              onChange={(e) => setEventForm((f) => ({ ...f, endTime: e.target.value }))}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Expected Attendees"
              type="number"
              min="1"
              value={eventForm.attendees}
              onChange={(e) => setEventForm((f) => ({ ...f, attendees: e.target.value }))}
            />
            <Input
              label="Contract Revenue (USD)"
              type="number"
              min="0"
              step="10"
              value={eventForm.revenueDollars}
              onChange={(e) => setEventForm((f) => ({ ...f, revenueDollars: e.target.value }))}
            />
          </div>
          <label className="flex items-center gap-2 text-sm cursor-pointer">
            <input
              type="checkbox"
              checked={eventForm.cateringRequired}
              onChange={(e) => setEventForm((f) => ({ ...f, cateringRequired: e.target.checked }))}
            />
            Catering Required
          </label>
          <Input
            label="Catering Notes"
            placeholder="Buffet lunch, coffee break..."
            value={eventForm.cateringNotes}
            onChange={(e) => setEventForm((f) => ({ ...f, cateringNotes: e.target.value }))}
          />
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setShowCreateEvent(false)}>Cancel</Button>
            <Button type="submit" loading={createEventMutation.isPending} className="bg-[#065F46] text-white">
              Create Booking
            </Button>
          </div>
        </form>
      </Modal>

      {/* Stock Movement Modal */}
      <Modal
        open={Boolean(moveItem)}
        onClose={() => setMoveItem(null)}
        title="Restock / Consume Inventory"
        subtitle={moveItem ? `${moveItem.nameEn} • Current: ${moveItem.quantity} ${moveItem.unit}` : ''}
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const q = Math.abs(Math.round(Number(moveForm.qty || 0)));
            const delta = moveForm.type === 'RESTOCK' ? q : -q;
            movementMutation.mutate({ inventoryItemId: moveItem.id, delta, reason: moveForm.type });
          }}
          className="space-y-4"
        >
          <Select
            label="Movement Type"
            value={moveForm.type}
            onChange={(e) => setMoveForm((f) => ({ ...f, type: e.target.value as any }))}
          >
            <option value="RESTOCK">Restock (+ Add to inventory)</option>
            <option value="CONSUMPTION">Consume (- Deduct usage)</option>
            <option value="WASTE">Waste (- Damaged/Expired)</option>
            <option value="ADJUSTMENT">Adjustment (- Correction)</option>
          </Select>
          <Input
            label={`Quantity (${moveItem?.unit || 'units'})`}
            type="number"
            min="1"
            required
            value={moveForm.qty}
            onChange={(e) => setMoveForm((f) => ({ ...f, qty: e.target.value }))}
          />
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setMoveItem(null)}>Cancel</Button>
            <Button type="submit" loading={movementMutation.isPending} className="bg-[#065F46] text-white">
              Record Movement
            </Button>
          </div>
        </form>
      </Modal>

      {/* Create Purchase Request Modal */}
      <Modal
        open={Boolean(prItem)}
        onClose={() => setPrItem(null)}
        title="Create Purchase Request"
        subtitle={prItem ? `${prItem.sku} • ${prItem.nameEn}` : ''}
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            createPrMutation.mutate({
              inventoryItemId: prItem.id,
              requestedQty: Number(prForm.requestedQty || 10),
              notes: prForm.notes,
            });
          }}
          className="space-y-4"
        >
          <Input
            label={`Requested Quantity (${prItem?.unit || 'units'})`}
            type="number"
            min="1"
            required
            value={prForm.requestedQty}
            onChange={(e) => setPrForm((f) => ({ ...f, requestedQty: e.target.value }))}
          />
          <Input
            label="Notes / Urgency"
            placeholder="Restock before weekend peak occupancy"
            value={prForm.notes}
            onChange={(e) => setPrForm((f) => ({ ...f, notes: e.target.value }))}
          />
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setPrItem(null)}>Cancel</Button>
            <Button type="submit" loading={createPrMutation.isPending} className="bg-[#065F46] text-white">
              Submit Purchase Request
            </Button>
          </div>
        </form>
      </Modal>
    </PageTransition>
  );
};
