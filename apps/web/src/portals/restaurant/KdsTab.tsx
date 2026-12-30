import React, { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  BellRing,
  ClipboardCheck,
  Flame,
  UtensilsCrossed,
  CheckCheck,
  XCircle,
  Clock,
  Crown,
  BedDouble,
  ChefHat,
  ArrowRight,
  Ban,
  DollarSign,
  Users,
  Receipt,
} from 'lucide-react';
import { RestaurantOrderStatus, RESTAURANT_STATUS_ORDER, formatMoney } from '@hotel-os/shared';
import {
  Drawer,
  Skeleton,
  ErrorBanner,
  useToast,
  cn,
} from '../../design-system/components';
import { api } from '../../lib/api';
import {
  RestaurantDashboardDto,
  RestaurantOrderDto,
  getNextKdsStatus,
  getAdvanceActionLabel,
  getElapsedMinutes,
  parseJsonList,
} from './types';

interface KdsTabProps {
  isFa: boolean;
}

const COLUMN_META: Record<
  RestaurantOrderStatus,
  { en: string; fa: string; accent: string; badgeBg: string; badgeText: string; icon: React.ReactNode }
> = {
  NEW: {
    en: 'New',
    fa: 'جدید',
    accent: '#D95D39',
    badgeBg: '#3B2019',
    badgeText: '#FDBA74',
    icon: <BellRing className="w-4 h-4" />,
  },
  ACCEPTED: {
    en: 'Accepted',
    fa: 'تأیید شده',
    accent: '#60A5FA',
    badgeBg: '#172554',
    badgeText: '#93C5FD',
    icon: <ClipboardCheck className="w-4 h-4" />,
  },
  PREPARING: {
    en: 'Preparing',
    fa: 'در حال پخت',
    accent: '#F2B84B',
    badgeBg: '#3B2506',
    badgeText: '#FCD34D',
    icon: <Flame className="w-4 h-4" />,
  },
  READY: {
    en: 'Ready',
    fa: 'آماده سرو',
    accent: '#2F855A',
    badgeBg: '#0D2E1D',
    badgeText: '#86EFAC',
    icon: <UtensilsCrossed className="w-4 h-4" />,
  },
  DELIVERED: {
    en: 'Delivered',
    fa: 'تحویل شده',
    accent: '#78716C',
    badgeBg: '#292524',
    badgeText: '#D6D3D1',
    icon: <CheckCheck className="w-4 h-4" />,
  },
  CANCELLED: {
    en: 'Cancelled',
    fa: 'لغو شده',
    accent: '#DC2626',
    badgeBg: '#3B0A0A',
    badgeText: '#FCA5A5',
    icon: <XCircle className="w-4 h-4" />,
  },
};

export const KdsTab: React.FC<KdsTabProps> = ({ isFa }) => {
  const queryClient = useQueryClient();
  const toast = useToast();

  const [typeFilter, setTypeFilter] = useState<'ALL' | 'ROOM_SERVICE' | 'DINE_IN'>('ALL');
  const [cancelledOpen, setCancelledOpen] = useState(false);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [pendingOrderId, setPendingOrderId] = useState<string | null>(null);

  // Live ticking SLA timer every 20 seconds
  useEffect(() => {
    const id = setInterval(() => setNowMs(Date.now()), 20000);
    return () => clearInterval(id);
  }, []);

  const dashQuery = useQuery<RestaurantDashboardDto>({
    queryKey: ['restaurant', 'dashboard'],
    queryFn: () => api.get('/api/restaurant/dashboard'),
  });

  const ordersQuery = useQuery<RestaurantOrderDto[]>({
    queryKey: ['restaurant', 'orders'],
    queryFn: () => api.get('/api/restaurant/orders'),
  });

  const statusMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: RestaurantOrderStatus }) =>
      api.patch(`/api/restaurant/orders/${id}/status`, { status }),
    onMutate: ({ id }) => setPendingOrderId(id),
    onSettled: () => setPendingOrderId(null),
    onSuccess: (updated) => {
      queryClient.invalidateQueries({ queryKey: ['restaurant'] });
      queryClient.invalidateQueries({ queryKey: ['folio'] });
      toast.push({
        title: `${updated.orderNumber} → ${updated.status}`,
        body:
          updated.status === 'DELIVERED'
            ? isFa
              ? 'هزینه سفارش به صورت‌حساب اتاق منتقل شد.'
              : 'Order delivered & finalized on guest folio.'
            : updated.status === 'CANCELLED'
              ? isFa
                ? 'سفارش لغو و قلم معلق ابطال شد.'
                : 'Order cancelled & pending folio charge voided.'
              : undefined,
        tone:
          updated.status === 'CANCELLED'
            ? 'warning'
            : updated.status === 'DELIVERED'
              ? 'success'
              : 'info',
      });
    },
    onError: (err: any) => {
      toast.push({ title: isFa ? 'خطا در تغییر وضعیت' : 'Status update failed', body: err.message, tone: 'error' });
    },
  });

  const allOrders = ordersQuery.data ?? [];
  const filtered = allOrders.filter((o) => {
    if (typeFilter === 'ALL') return true;
    return o.orderType === typeFilter;
  });

  const cancelledOrders = allOrders.filter((o) => o.status === 'CANCELLED');
  const counts = dashQuery.data?.counts;

  const kpiTiles = [
    { label: isFa ? 'جدید' : 'New', value: counts?.new ?? 0, color: '#D95D39' },
    { label: isFa ? 'تأیید شده' : 'Accepted', value: counts?.accepted ?? 0, color: '#60A5FA' },
    { label: isFa ? 'در حال پخت' : 'Preparing', value: counts?.preparing ?? 0, color: '#F2B84B' },
    { label: isFa ? 'آماده' : 'Ready', value: counts?.ready ?? 0, color: '#6BB07D' },
    { label: isFa ? 'تحویل شده' : 'Delivered', value: counts?.delivered ?? 0, color: '#B8ADA0' },
  ];

  const folioBadge = (folioStatus: string) => {
    switch (folioStatus) {
      case 'POSTED':
        return { bg: '#0D2E1D', fg: '#86EFAC', border: '#2F855A', label: 'POSTED' };
      case 'PENDING':
        return { bg: '#3B2506', fg: '#FCD34D', border: '#B45309', label: 'PENDING' };
      case 'VOIDED':
        return { bg: '#3B0A0A', fg: '#FCA5A5', border: '#B91C1C', label: 'VOIDED' };
      default:
        return { bg: '#29231F', fg: '#B8ADA0', border: '#3A322B', label: 'UNPOSTED' };
    }
  };

  return (
    <div className="space-y-4">
      {/* KPI Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 xl:grid-cols-7 gap-2.5">
        {kpiTiles.map((k) => (
          <div
            key={k.label}
            className="rounded-xl border border-[#3A322B] bg-[#1F1B18] px-3.5 py-2.5"
          >
            <div className="text-[11px] font-semibold uppercase tracking-wide text-[#B8ADA0]">
              {k.label}
            </div>
            <div className="text-2xl font-bold tabular-nums mt-0.5" style={{ color: k.color }}>
              {dashQuery.isLoading ? '—' : k.value}
            </div>
          </div>
        ))}

        <div className="rounded-xl border border-[#3A322B] bg-[#1F1B18] px-3.5 py-2.5">
          <div className="text-[11px] font-semibold uppercase tracking-wide text-[#B8ADA0] flex items-center gap-1">
            <DollarSign className="w-3.5 h-3.5 text-[#6BB07D]" />
            {isFa ? 'فروش امروز' : "Today's Revenue"}
          </div>
          <div className="text-xl font-bold tabular-nums text-[#F5EFE6] mt-0.5">
            {dashQuery.isLoading ? '—' : formatMoney(dashQuery.data?.todayRevenueCents ?? 0)}
          </div>
        </div>

        <div className="rounded-xl border border-[#3A322B] bg-[#1F1B18] px-3.5 py-2.5">
          <div className="text-[11px] font-semibold uppercase tracking-wide text-[#B8ADA0] flex items-center gap-1">
            <Users className="w-3.5 h-3.5 text-[#F2B84B]" />
            {isFa ? 'میزهای اشغال' : 'Occupied Tables'}
          </div>
          <div className="text-xl font-bold tabular-nums text-[#F5EFE6] mt-0.5">
            {dashQuery.isLoading
              ? '—'
              : `${dashQuery.data?.tableStats.occupied ?? 0}/${dashQuery.data?.tableStats.total ?? 0}`}
          </div>
        </div>
      </div>

      {/* Filter & Cancelled Toggle Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 bg-[#1F1B18] border border-[#3A322B] p-1 rounded-xl">
          {(
            [
              { id: 'ALL', label: isFa ? 'همه سفارش‌ها' : 'All Tickets' },
              { id: 'ROOM_SERVICE', label: isFa ? 'روم سرویس' : 'Room Service' },
              { id: 'DINE_IN', label: isFa ? 'داخل رستوران' : 'Dine In' },
            ] as const
          ).map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setTypeFilter(f.id)}
              className={cn(
                'px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer min-h-[36px]',
                typeFilter === f.id
                  ? 'bg-[#D95D39] text-[#141210]'
                  : 'text-[#B8ADA0] hover:text-[#F5EFE6] hover:bg-[#29231F]',
              )}
            >
              {f.label}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => setCancelledOpen(true)}
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-[#3A322B] bg-[#1F1B18] hover:bg-[#29231F] text-xs font-semibold text-[#FCA5A5] transition-colors cursor-pointer min-h-[40px]"
        >
          <Ban className="w-4 h-4" />
          {isFa ? 'سفارش‌های لغو شده' : 'Cancelled Tickets'}
          <span className="inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-full bg-[#3B0A0A] text-[#FCA5A5] text-[11px] font-bold tabular-nums">
            {cancelledOrders.length}
          </span>
        </button>
      </div>

      {/* Loading / Error */}
      {ordersQuery.isLoading && (
        <div className="grid grid-cols-1 md:grid-cols-3 xl:grid-cols-5 gap-3">
          {[1, 2, 3, 4, 5].map((i) => (
            <Skeleton key={i} className="h-96 bg-[#1F1B18]" />
          ))}
        </div>
      )}

      {ordersQuery.isError && (
        <ErrorBanner
          message={(ordersQuery.error as Error)?.message || 'Failed to load kitchen tickets'}
          onRetry={() => ordersQuery.refetch()}
        />
      )}

      {/* 5-Column KDS Kanban Board */}
      {!ordersQuery.isLoading && !ordersQuery.isError && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-5 gap-3 items-start">
          {RESTAURANT_STATUS_ORDER.map((colStatus) => {
            const meta = COLUMN_META[colStatus];
            const tickets = filtered.filter((o) => o.status === colStatus);

            return (
              <div
                key={colStatus}
                className="rounded-xl border border-[#3A322B] bg-[#191614] overflow-hidden flex flex-col min-h-[260px]"
              >
                {/* Column Header */}
                <div
                  className="px-3.5 py-2.5 border-b border-[#3A322B] flex items-center justify-between"
                  style={{ borderTopWidth: '3px', borderTopColor: meta.accent }}
                >
                  <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#F5EFE6]">
                    <span style={{ color: meta.accent }}>{meta.icon}</span>
                    {isFa ? meta.fa : meta.en}
                  </div>
                  <span
                    className="inline-flex items-center justify-center min-w-[24px] h-5 px-1.5 rounded-md text-xs font-bold tabular-nums"
                    style={{ backgroundColor: meta.badgeBg, color: meta.badgeText }}
                  >
                    {tickets.length}
                  </span>
                </div>

                {/* Tickets List */}
                <div className="p-2.5 space-y-2.5 flex-1">
                  {tickets.length === 0 && (
                    <div className="py-10 px-3 text-center text-xs text-[#7E7368] border border-dashed border-[#3A322B] rounded-lg">
                      <ChefHat className="w-5 h-5 mx-auto mb-1.5 opacity-40" />
                      {isFa ? 'تیکتی در این ستون نیست' : 'No active tickets'}
                    </div>
                  )}

                  {tickets.map((order) => {
                    const elapsed = getElapsedMinutes(order.createdAt, nowMs);
                    const isLate = elapsed >= 15 && colStatus !== 'DELIVERED';
                    const isWarn = elapsed >= 10 && elapsed < 15 && colStatus !== 'DELIVERED';
                    const isRoomService = order.orderType === 'ROOM_SERVICE';
                    const isVip = order.isVip || order.priority === 'HIGH' || order.priority === 'URGENT';
                    const nextStatus = getNextKdsStatus(order.status);
                    const fb = folioBadge(order.folioStatus);
                    const isUpdating = statusMutation.isPending && pendingOrderId === order.id;

                    return (
                      <article
                        key={order.id}
                        className={cn(
                          'rounded-xl border bg-[#1F1B18] p-3.5 space-y-3 transition-all',
                          isLate
                            ? 'border-red-500/70 shadow-[0_0_0_1px_rgba(239,68,68,0.25)]'
                            : isVip
                              ? 'border-[#D4AF6A]/60'
                              : 'border-[#3A322B]',
                        )}
                      >
                        {/* Ticket Top Row */}
                        <div className="flex items-start justify-between gap-2">
                          <div className="space-y-1 min-w-0">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="font-mono text-sm font-bold text-[#F5EFE6] tabular-nums">
                                {order.orderNumber}
                              </span>
                              {isVip && (
                                <span className="inline-flex items-center gap-0.5 rounded px-1.5 py-0.5 text-[10px] font-bold bg-[#3B2F15] text-[#F2D18B] border border-[#D4AF6A]/40">
                                  <Crown className="w-2.5 h-2.5" /> VIP
                                </span>
                              )}
                            </div>

                            <div className="flex items-center gap-1.5 flex-wrap">
                              {isRoomService ? (
                                <span className="inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-bold bg-[#3B2019] text-[#FDBA74] border border-[#D95D39]/50">
                                  <BedDouble className="w-3 h-3" />
                                  {isFa ? `اتاق ${order.room?.roomNumber ?? '—'}` : `ROOM ${order.room?.roomNumber ?? '—'}`}
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-bold bg-[#172554] text-[#93C5FD] border border-blue-500/40">
                                  <UtensilsCrossed className="w-3 h-3" />
                                  {isFa ? `میز ${order.tableNumber ?? 'سالن'}` : `DINE IN${order.tableNumber ? ` · T${order.tableNumber}` : ''}`}
                                </span>
                              )}
                            </div>
                          </div>

                          {/* SLA Elapsed Timer */}
                          <span
                            className={cn(
                              'inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-bold font-mono tabular-nums shrink-0 border',
                              isLate
                                ? 'bg-[#3B0A0A] text-[#F87171] border-red-500/60 animate-pulse'
                                : isWarn
                                  ? 'bg-[#3B2506] text-[#F2B84B] border-amber-500/50'
                                  : 'bg-[#29231F] text-[#B8ADA0] border-[#3A322B]',
                            )}
                          >
                            <Clock className="w-3 h-3" />
                            {elapsed}m
                          </span>
                        </div>

                        {/* Itemized List */}
                        <div className="space-y-1.5 border-t border-b border-[#3A322B] py-2.5">
                          {order.items.map((item) => {
                            const mods = parseJsonList(item.modifiersJson);
                            return (
                              <div key={item.id} className="text-xs space-y-0.5">
                                <div className="flex items-start justify-between gap-2 text-[#F5EFE6]">
                                  <span className="font-semibold leading-snug">
                                    <span className="text-[#D95D39] font-mono me-1.5">{item.quantity}×</span>
                                    {isFa ? item.nameFa || item.nameEn : item.nameEn}
                                  </span>
                                  <span className="text-[#B8ADA0] tabular-nums shrink-0 text-[11px]">
                                    {formatMoney(item.lineTotalCents)}
                                  </span>
                                </div>
                                {mods.length > 0 && (
                                  <div className="ps-5 text-[11px] text-[#F2B84B]">
                                    + {mods.join(', ')}
                                  </div>
                                )}
                                {item.specialInstructions && (
                                  <div className="ps-5 text-[11px] text-[#F87171] italic">
                                    “{item.specialInstructions}”
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>

                        {order.specialInstructions && (
                          <div className="rounded-lg bg-[#29231F] border border-[#52473D] px-2.5 py-1.5 text-[11px] text-[#F2D18B] italic">
                            Note: {order.specialInstructions}
                          </div>
                        )}

                        {/* Footer: Folio Status + Total */}
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <span
                            className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-bold border"
                            style={{ backgroundColor: fb.bg, color: fb.fg, borderColor: fb.border }}
                          >
                            <Receipt className="w-2.5 h-2.5" />
                            FOLIO: {fb.label}
                          </span>
                          <span className="font-bold text-[#F5EFE6] tabular-nums">
                            {formatMoney(order.totalCents)}
                          </span>
                        </div>

                        {/* Bold One-Click Actions */}
                        {nextStatus && (
                          <div className="flex items-center gap-2 pt-0.5">
                            <button
                              type="button"
                              disabled={isUpdating}
                              onClick={() => statusMutation.mutate({ id: order.id, status: nextStatus })}
                              className={cn(
                                'flex-1 min-h-[44px] rounded-lg px-3 py-2 text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer disabled:opacity-50',
                                colStatus === 'READY'
                                  ? 'bg-[#2F855A] hover:bg-[#38A169] text-white'
                                  : 'bg-[#D95D39] hover:bg-[#E06A47] text-[#141210]',
                              )}
                            >
                              <span>{getAdvanceActionLabel(order.status, isFa)}</span>
                              <ArrowRight className={cn('w-4 h-4', isFa && 'rotate-180')} />
                            </button>

                            <button
                              type="button"
                              disabled={isUpdating}
                              title={isFa ? 'لغو سفارش' : 'Cancel ticket'}
                              aria-label="Cancel ticket"
                              onClick={() => statusMutation.mutate({ id: order.id, status: 'CANCELLED' })}
                              className="min-h-[44px] w-11 rounded-lg border border-[#52473D] bg-[#29231F] hover:bg-[#3B0A0A] hover:border-red-500/60 text-[#FCA5A5] flex items-center justify-center transition-colors cursor-pointer disabled:opacity-50 shrink-0"
                            >
                              <XCircle className="w-4 h-4" />
                            </button>
                          </div>
                        )}
                      </article>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Cancelled Tickets Drawer */}
      <Drawer
        open={cancelledOpen}
        onClose={() => setCancelledOpen(false)}
        dark
        title={isFa ? 'سفارش‌های لغو شده (Voided)' : 'Cancelled Orders Drawer'}
        subtitle={
          isFa
            ? 'اقلام معلق فولیو به‌صورت خودکار ابطال شده‌اند.'
            : 'Pending folio postings for these tickets have been voided.'
        }
      >
        {cancelledOrders.length === 0 ? (
          <div className="py-12 text-center text-sm text-[#B8ADA0]">
            {isFa ? 'هیچ سفارش لغوشده‌ای وجود ندارد.' : 'No cancelled tickets today.'}
          </div>
        ) : (
          <div className="space-y-3">
            {cancelledOrders.map((order) => (
              <div key={order.id} className="rounded-xl border border-[#3A322B] bg-[#1F1B18] p-3.5 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-mono font-bold text-[#F5EFE6]">{order.orderNumber}</span>
                  <span className="text-xs font-bold text-[#FCA5A5] bg-[#3B0A0A] px-2 py-0.5 rounded">
                    CANCELLED · {order.folioStatus}
                  </span>
                </div>
                <div className="text-xs text-[#B8ADA0]">
                  {order.room ? `Room ${order.room.roomNumber}` : 'Dine In'} · {order.items.length} item(s) ·{' '}
                  <span className="tabular-nums">{formatMoney(order.totalCents)}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </Drawer>
    </div>
  );
};
