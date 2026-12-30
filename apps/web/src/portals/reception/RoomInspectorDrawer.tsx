import React, { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  UserCheck,
  Calendar,
  LogIn,
  LogOut,
  ArrowRightLeft,
  Receipt,
  Sparkles,
  Wrench,
  UtensilsCrossed,
  Shirt,
  ShieldAlert,
  Crown,
  Mail,
  Phone,
  CheckCircle2,
  AlertTriangle,
} from 'lucide-react';
import {
  OccupancyStatus,
  HousekeepingStatus,
  MaintenanceStatus,
  formatMoney,
} from '@hotel-os/shared';
import {
  Drawer,
  Modal,
  Button,
  Badge,
  Input,
  Select,
  Skeleton,
  ErrorBanner,
  useToast,
  cn,
} from '../../design-system/components';
import { api } from '../../lib/api';
import {
  RoomDto,
  FolioSummaryDto,
  getOccupancyMeta,
  getHousekeepingMeta,
  getMaintenanceMeta,
  formatShortDate,
} from './types';

interface RoomInspectorDrawerProps {
  roomId: string | null;
  allRooms: RoomDto[];
  isFa: boolean;
  onClose: () => void;
  onOpenFolio: (stayId: string) => void;
}

export const RoomInspectorDrawer: React.FC<RoomInspectorDrawerProps> = ({
  roomId,
  allRooms,
  isFa,
  onClose,
  onOpenFolio,
}) => {
  const queryClient = useQueryClient();
  const toast = useToast();

  const [checkInOpen, setCheckInOpen] = useState(false);
  const [moveOpen, setMoveOpen] = useState(false);
  const [confirmCheckOutOpen, setConfirmCheckOutOpen] = useState(false);

  // Check-in form state
  const [guestName, setGuestName] = useState('');
  const [guestEmail, setGuestEmail] = useState('');
  const [phone, setPhone] = useState('+98 21 8800 1234');
  const [vipLevel, setVipLevel] = useState('STANDARD');
  const [adults, setAdults] = useState('2');
  const [checkOutDate, setCheckOutDate] = useState(() => {
    const d = new Date(Date.now() + 2 * 24 * 3600 * 1000);
    return d.toISOString().slice(0, 10);
  });

  // Move room form state
  const [targetRoomId, setTargetRoomId] = useState('');
  const [moveReason, setMoveReason] = useState('Guest requested suite upgrade / view');

  useEffect(() => {
    setCheckInOpen(false);
    setMoveOpen(false);
    setConfirmCheckOutOpen(false);
  }, [roomId]);

  const detailQuery = useQuery<{
    room: RoomDto & {
      housekeepingTasks?: Array<{ id: string; taskType: string; status: string; priority: string; notes?: string | null; assignedEmployee?: { fullName?: string } | null }>;
      maintenanceTickets?: Array<{ id: string; title: string; status: string; priority: string; category?: string }>;
      restaurantOrders?: Array<{ id: string; orderNumber: string; status: string; totalCents: number; orderType: string }>;
      laundryOrders?: Array<{ id: string; orderNumber: string; status: string; totalCents: number }>;
    };
    activeStay: RoomDto['stays'] extends Array<infer T> | undefined ? T | null : any;
    folioSummary: FolioSummaryDto | null;
  }>({
    queryKey: ['rooms', 'detail', roomId],
    queryFn: () => api.get(`/api/rooms/${roomId}`),
    enabled: Boolean(roomId),
  });

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ['rooms'] });
    queryClient.invalidateQueries({ queryKey: ['folio'] });
    queryClient.invalidateQueries({ queryKey: ['guests'] });
    queryClient.invalidateQueries({ queryKey: ['reservations'] });
  };

  const statusMutation = useMutation({
    mutationFn: (payload: { occupancyStatus?: string; housekeepingStatus?: string; maintenanceStatus?: string }) =>
      api.patch(`/api/rooms/${roomId}/status`, payload),
    onSuccess: () => {
      invalidate();
      toast.push({
        title: isFa ? 'وضعیت اتاق به‌روزرسانی شد' : 'Room status updated',
        tone: 'success',
      });
    },
    onError: (err: any) => {
      toast.push({ title: isFa ? 'خطا در به‌روزرسانی' : 'Update failed', body: err.message, tone: 'error' });
    },
  });

  const checkInMutation = useMutation({
    mutationFn: () =>
      api.post(`/api/rooms/${roomId}/checkin`, {
        guestName: guestName.trim() || 'Walk-in Guest',
        guestEmail: guestEmail.trim() || undefined,
        phone,
        vipLevel,
        adults: Number(adults) || 2,
        checkOutDate,
      }),
    onSuccess: (res) => {
      setCheckInOpen(false);
      setGuestName('');
      setGuestEmail('');
      invalidate();
      toast.push({
        title: isFa ? 'پذیرش با موفقیت انجام شد' : 'Guest checked in',
        body: `${res.guest?.fullName} → ${res.room?.roomNumber}`,
        tone: 'success',
      });
    },
    onError: (err: any) => {
      toast.push({ title: isFa ? 'خطا در پذیرش' : 'Check-in failed', body: err.message, tone: 'error' });
    },
  });

  const checkOutMutation = useMutation({
    mutationFn: () => api.post(`/api/rooms/${roomId}/checkout`),
    onSuccess: (res) => {
      setConfirmCheckOutOpen(false);
      invalidate();
      toast.push({
        title: isFa ? 'خروج انجام شد و دسترسی تبلت لغو گردید' : 'Checked out & tablet JWT revoked',
        body: isFa
          ? `اتاق ${res.room?.roomNumber} به وضعیت نیازمند نظافت منتقل شد.`
          : `Room ${res.room?.roomNumber} set to Dirty & turnaround task queued.`,
        tone: 'warning',
      });
    },
    onError: (err: any) => {
      toast.push({ title: isFa ? 'خطا در خروج' : 'Check-out failed', body: err.message, tone: 'error' });
    },
  });

  const moveMutation = useMutation({
    mutationFn: () =>
      api.post(`/api/rooms/${roomId}/move`, {
        targetRoomId,
        reason: moveReason,
      }),
    onSuccess: (res) => {
      setMoveOpen(false);
      invalidate();
      toast.push({
        title: isFa ? 'جابجایی اتاق انجام شد' : 'Room move complete',
        body: `${res.from} → ${res.to}`,
        tone: 'success',
      });
      onClose();
    },
    onError: (err: any) => {
      toast.push({ title: isFa ? 'خطا در جابجایی' : 'Room move failed', body: err.message, tone: 'error' });
    },
  });

  const room = detailQuery.data?.room;
  const activeStay = detailQuery.data?.activeStay;
  const folioSummary = detailQuery.data?.folioSummary;

  const vacantTargets = allRooms.filter(
    (r) => r.id !== roomId && r.occupancyStatus === 'VACANT' && r.maintenanceStatus !== 'OUT_OF_ORDER',
  );

  return (
    <>
      <Drawer
        open={Boolean(roomId)}
        onClose={onClose}
        title={room ? `${isFa ? 'اتاق' : 'Room'} ${room.roomNumber}` : isFa ? 'در حال بارگذاری...' : 'Loading room...'}
        subtitle={
          room
            ? `${isFa ? room.roomType.nameFa : room.roomType.nameEn} · ${isFa ? room.floor.nameFa : room.floor.nameEn} · ${formatMoney(room.roomType.baseRateCents)}/${isFa ? 'شب' : 'nt'}`
            : undefined
        }
      >
        {detailQuery.isLoading && (
          <div className="space-y-3">
            <Skeleton className="h-24" />
            <Skeleton className="h-32" />
            <Skeleton className="h-40" />
          </div>
        )}

        {detailQuery.isError && (
          <ErrorBanner
            message={(detailQuery.error as Error)?.message || 'Failed to load room details'}
            onRetry={() => detailQuery.refetch()}
          />
        )}

        {room && (
          <div className="space-y-5">
            {/* Three Independent Axes Badges */}
            <div className="grid grid-cols-3 gap-2">
              {[
                { label: isFa ? 'اشغال' : 'Occupancy', meta: getOccupancyMeta(room.occupancyStatus, isFa) },
                { label: isFa ? 'خانه‌داری' : 'Housekeeping', meta: getHousekeepingMeta(room.housekeepingStatus, isFa) },
                { label: isFa ? 'تأسیسات' : 'Maintenance', meta: getMaintenanceMeta(room.maintenanceStatus, isFa) },
              ].map((axis) => (
                <div
                  key={axis.label}
                  className="rounded-lg border p-2.5 text-center"
                  style={{
                    backgroundColor: axis.meta.bg,
                    borderColor: axis.meta.border,
                    color: axis.meta.fg,
                  }}
                >
                  <div className="text-[10px] font-semibold uppercase tracking-wide opacity-75">{axis.label}</div>
                  <div className="text-xs font-bold mt-0.5 flex items-center justify-center gap-1.5">
                    <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: axis.meta.dot }} />
                    <span className="truncate">{axis.meta.label}</span>
                  </div>
                </div>
              ))}
            </div>

            {/* Primary Front-Desk Actions */}
            <div className="flex flex-wrap gap-2">
              {!activeStay ? (
                <Button
                  className="flex-1 bg-[#2563EB] hover:bg-[#1D4ED8] text-white"
                  onClick={() => setCheckInOpen(true)}
                  disabled={room.maintenanceStatus === 'OUT_OF_ORDER'}
                >
                  <LogIn className="w-4 h-4" />
                  {isFa ? 'پذیرش مهمان (Check-In)' : 'Check In Guest'}
                </Button>
              ) : (
                <>
                  <Button
                    variant="outline"
                    className="flex-1 border-[#CBD5E1]"
                    onClick={() => {
                      setTargetRoomId(vacantTargets[0]?.id || '');
                      setMoveOpen(true);
                    }}
                  >
                    <ArrowRightLeft className="w-4 h-4" />
                    {isFa ? 'جابجایی اتاق' : 'Move Room'}
                  </Button>
                  <Button
                    variant="danger"
                    className="flex-1"
                    onClick={() => setConfirmCheckOutOpen(true)}
                  >
                    <LogOut className="w-4 h-4" />
                    {isFa ? 'خروج مهمان' : 'Check Out'}
                  </Button>
                </>
              )}
            </div>

            {room.maintenanceStatus === 'OUT_OF_ORDER' && !activeStay && (
              <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-800">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>
                  {isFa
                    ? 'این اتاق خارج از رده (OOO) است. تا رفع عیب تأسیسات امکان پذیرش وجود ندارد.'
                    : 'Room is Out of Order (OOO). Resolve maintenance before check-in.'}
                </span>
              </div>
            )}

            {/* Active Guest & Stay Card */}
            {activeStay && (
              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <h4 className="font-bold text-slate-900 text-base">{activeStay.guest.fullName}</h4>
                      {activeStay.guest.vipLevel !== 'STANDARD' && (
                        <Badge tone="gold">
                          <Crown className="w-3 h-3" />
                          {activeStay.guest.vipLevel}
                        </Badge>
                      )}
                    </div>
                    <div className="text-xs text-slate-500 font-mono mt-0.5">
                      {activeStay.reservation.confirmationCode}
                    </div>
                  </div>
                  {activeStay.guest.loyaltyPoints !== undefined && (
                    <div className="text-end">
                      <div className="text-[10px] uppercase tracking-wide text-slate-500 font-semibold">
                        {isFa ? 'امتیاز وفاداری' : 'Loyalty Pts'}
                      </div>
                      <div className="text-sm font-bold text-[#2563EB] tabular-nums">
                        {activeStay.guest.loyaltyPoints.toLocaleString()}
                      </div>
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs text-slate-600">
                  <div className="flex items-center gap-1.5">
                    <Mail className="w-3.5 h-3.5 text-slate-400" />
                    <span className="truncate">{activeStay.guest.email}</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Phone className="w-3.5 h-3.5 text-slate-400" />
                    <span className="tabular-nums">{activeStay.guest.phone}</span>
                  </div>
                  <div className="flex items-center gap-1.5 col-span-2 pt-1 border-t border-slate-200/80">
                    <Calendar className="w-3.5 h-3.5 text-slate-400" />
                    <span>
                      {formatShortDate(activeStay.actualCheckInAt)} → {formatShortDate(activeStay.expectedCheckOutAt)}
                    </span>
                    <span className="ms-auto text-slate-500 font-mono">
                      v{room.guestSessionVersion ?? 1}
                    </span>
                  </div>
                </div>

                {activeStay.guest.preferences && activeStay.guest.preferences.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {activeStay.guest.preferences.map((p) => (
                      <Badge key={p.id} tone="info">
                        {p.category}: {p.value}
                      </Badge>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Quick Folio Preview */}
            {folioSummary && activeStay && (
              <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Receipt className="w-4 h-4 text-[#2563EB]" />
                    <h4 className="text-sm font-semibold text-slate-900">
                      {isFa ? 'پیش‌نمایش صورت‌حساب (Folio)' : 'Quick Folio Preview'}
                    </h4>
                  </div>
                  <span className="text-xs font-mono text-slate-500">{folioSummary.folio.folioNumber}</span>
                </div>
                <div className="grid grid-cols-3 gap-2 text-center">
                  <div className="rounded-lg bg-slate-50 p-2 border border-slate-100">
                    <div className="text-[10px] text-slate-500 uppercase">{isFa ? 'ثبت‌شده' : 'Posted'}</div>
                    <div className="text-sm font-bold text-slate-900 tabular-nums">
                      {formatMoney(folioSummary.totals.postedChargesCents)}
                    </div>
                  </div>
                  <div className="rounded-lg bg-amber-50 p-2 border border-amber-100">
                    <div className="text-[10px] text-amber-700 uppercase">{isFa ? 'در انتظار' : 'Pending'}</div>
                    <div className="text-sm font-bold text-amber-900 tabular-nums">
                      {formatMoney(folioSummary.totals.pendingChargesCents)}
                    </div>
                  </div>
                  <div className="rounded-lg bg-blue-50 p-2 border border-blue-100">
                    <div className="text-[10px] text-blue-700 uppercase">{isFa ? 'مانده بدهی' : 'Balance Due'}</div>
                    <div className="text-sm font-bold text-blue-900 tabular-nums">
                      {formatMoney(folioSummary.totals.balanceDueCents)}
                    </div>
                  </div>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  className="w-full"
                  onClick={() => {
                    onClose();
                    onOpenFolio(activeStay.id);
                  }}
                >
                  {isFa ? 'باز کردن در صندوق فولیو' : 'Open Full Folio Cashier'}
                </Button>
              </div>
            )}

            {/* Quick Status Controls */}
            <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-3">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                {isFa ? 'تغییر سریع وضعیت محورهای مستقل' : 'Quick Independent Status Controls'}
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <Select
                  label={isFa ? 'اشغال' : 'Occupancy'}
                  value={room.occupancyStatus}
                  disabled={statusMutation.isPending}
                  onChange={(e) => statusMutation.mutate({ occupancyStatus: e.target.value })}
                >
                  {Object.values(OccupancyStatus).map((s) => (
                    <option key={s} value={s}>
                      {getOccupancyMeta(s, isFa).label}
                    </option>
                  ))}
                </Select>
                <Select
                  label={isFa ? 'خانه‌داری' : 'Housekeeping'}
                  value={room.housekeepingStatus}
                  disabled={statusMutation.isPending}
                  onChange={(e) => statusMutation.mutate({ housekeepingStatus: e.target.value })}
                >
                  {Object.values(HousekeepingStatus).map((s) => (
                    <option key={s} value={s}>
                      {getHousekeepingMeta(s, isFa).label}
                    </option>
                  ))}
                </Select>
                <Select
                  label={isFa ? 'تأسیسات' : 'Maintenance'}
                  value={room.maintenanceStatus}
                  disabled={statusMutation.isPending}
                  onChange={(e) => statusMutation.mutate({ maintenanceStatus: e.target.value })}
                >
                  {Object.values(MaintenanceStatus).map((s) => (
                    <option key={s} value={s}>
                      {getMaintenanceMeta(s, isFa).label}
                    </option>
                  ))}
                </Select>
              </div>
            </div>

            {/* Recent Department Activity & Open Requests */}
            <div className="space-y-3">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                {isFa ? 'درخواست‌ها و فعالیت‌های اخیر' : 'Open Requests & Recent Activity'}
              </h4>

              {room.housekeepingTasks && room.housekeepingTasks.length > 0 && (
                <div className="rounded-lg border border-slate-200 p-3 space-y-2">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                    <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
                    {isFa ? 'وظایف خانه‌داری' : 'Housekeeping Tasks'}
                  </div>
                  {room.housekeepingTasks.map((t) => (
                    <div key={t.id} className="flex items-center justify-between text-xs bg-slate-50 rounded px-2.5 py-1.5">
                      <span className="truncate font-medium text-slate-800">{t.taskType.replace(/_/g, ' ')}</span>
                      <Badge tone={t.status === 'INSPECTED' || t.status === 'COMPLETED' ? 'success' : 'warning'}>
                        {t.status}
                      </Badge>
                    </div>
                  ))}
                </div>
              )}

              {room.maintenanceTickets && room.maintenanceTickets.length > 0 && (
                <div className="rounded-lg border border-slate-200 p-3 space-y-2">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                    <Wrench className="w-3.5 h-3.5 text-amber-600" />
                    {isFa ? 'تیکت‌های تأسیسات' : 'Maintenance Tickets'}
                  </div>
                  {room.maintenanceTickets.map((t) => (
                    <div key={t.id} className="flex items-center justify-between text-xs bg-slate-50 rounded px-2.5 py-1.5">
                      <span className="truncate font-medium text-slate-800">{t.title}</span>
                      <Badge tone={t.priority === 'URGENT' ? 'danger' : 'warning'}>{t.status}</Badge>
                    </div>
                  ))}
                </div>
              )}

              {room.restaurantOrders && room.restaurantOrders.length > 0 && (
                <div className="rounded-lg border border-slate-200 p-3 space-y-2">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                    <UtensilsCrossed className="w-3.5 h-3.5 text-orange-600" />
                    {isFa ? 'سفارش‌های رستوران' : 'Dining Orders'}
                  </div>
                  {room.restaurantOrders.map((o) => (
                    <div key={o.id} className="flex items-center justify-between text-xs bg-slate-50 rounded px-2.5 py-1.5">
                      <span className="font-mono font-medium text-slate-800">{o.orderNumber}</span>
                      <div className="flex items-center gap-2">
                        <span className="tabular-nums text-slate-600">{formatMoney(o.totalCents)}</span>
                        <Badge tone={o.status === 'DELIVERED' ? 'success' : 'info'}>{o.status}</Badge>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {room.laundryOrders && room.laundryOrders.length > 0 && (
                <div className="rounded-lg border border-slate-200 p-3 space-y-2">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                    <Shirt className="w-3.5 h-3.5 text-teal-600" />
                    {isFa ? 'سفارش‌های لاندری' : 'Laundry Orders'}
                  </div>
                  {room.laundryOrders.map((o) => (
                    <div key={o.id} className="flex items-center justify-between text-xs bg-slate-50 rounded px-2.5 py-1.5">
                      <span className="font-mono font-medium text-slate-800">{o.orderNumber}</span>
                      <div className="flex items-center gap-2">
                        <span className="tabular-nums text-slate-600">{formatMoney(o.totalCents)}</span>
                        <Badge tone={o.status === 'DELIVERED' ? 'success' : 'teal'}>{o.status}</Badge>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {(!room.housekeepingTasks?.length &&
                !room.maintenanceTickets?.length &&
                !room.restaurantOrders?.length &&
                !room.laundryOrders?.length) && (
                <div className="rounded-lg border border-dashed border-slate-200 p-4 text-center text-xs text-slate-500">
                  <CheckCircle2 className="w-4 h-4 mx-auto mb-1 text-emerald-500" />
                  {isFa ? 'هیچ درخواست بازی برای این اتاق ثبت نشده است.' : 'No open requests or recent orders for this room.'}
                </div>
              )}
            </div>
          </div>
        )}
      </Drawer>

      {/* Check-In Modal */}
      <Modal
        open={checkInOpen}
        onClose={() => setCheckInOpen(false)}
        title={isFa ? `پذیرش مهمان — اتاق ${room?.roomNumber}` : `Check In Guest — Room ${room?.roomNumber}`}
        subtitle={
          isFa
            ? 'ثبت اقامت جدید و شارژ اولیه شبانه در فولیو'
            : 'Creates stay record, posts initial room charge, and increments tablet JWT version'
        }
      >
        <form
          className="space-y-3.5"
          onSubmit={(e) => {
            e.preventDefault();
            checkInMutation.mutate();
          }}
        >
          <Input
            label={isFa ? 'نام و نام خانوادگی مهمان' : 'Guest Full Name'}
            required
            placeholder="e.g. Leyla Moradi"
            value={guestName}
            onChange={(e) => setGuestName(e.target.value)}
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              label={isFa ? 'ایمیل' : 'Email'}
              type="email"
              placeholder="guest@example.com"
              value={guestEmail}
              onChange={(e) => setGuestEmail(e.target.value)}
            />
            <Input
              label={isFa ? 'شماره تماس' : 'Phone'}
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Input
              label={isFa ? 'تاریخ خروج' : 'Check-Out Date'}
              type="date"
              required
              value={checkOutDate}
              onChange={(e) => setCheckOutDate(e.target.value)}
            />
            <Input
              label={isFa ? 'تعداد بزرگسال' : 'Adults'}
              type="number"
              min={1}
              max={6}
              value={adults}
              onChange={(e) => setAdults(e.target.value)}
            />
            <Select label={isFa ? 'سطح VIP' : 'VIP Level'} value={vipLevel} onChange={(e) => setVipLevel(e.target.value)}>
              <option value="STANDARD">Standard</option>
              <option value="SILVER">Silver</option>
              <option value="GOLD">Gold</option>
              <option value="PLATINUM">Platinum</option>
              <option value="VIP">VIP</option>
            </Select>
          </div>
          <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
            <Button type="button" variant="ghost" onClick={() => setCheckInOpen(false)}>
              {isFa ? 'انصراف' : 'Cancel'}
            </Button>
            <Button
              type="submit"
              loading={checkInMutation.isPending}
              className="bg-[#2563EB] hover:bg-[#1D4ED8] text-white"
            >
              <UserCheck className="w-4 h-4" />
              {isFa ? 'تأیید و پذیرش' : 'Confirm Check-In'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Move Room Modal */}
      <Modal
        open={moveOpen}
        onClose={() => setMoveOpen(false)}
        title={isFa ? `جابجایی مهمان از اتاق ${room?.roomNumber}` : `Move Guest from Room ${room?.roomNumber}`}
        subtitle={
          isFa
            ? 'انتقال اقامت فعال و صورت‌حساب به یک اتاق خالی و عملیاتی'
            : 'Transfers active stay, folio, and rotates guest tablet sessions on both rooms'
        }
      >
        <form
          className="space-y-3.5"
          onSubmit={(e) => {
            e.preventDefault();
            if (targetRoomId) moveMutation.mutate();
          }}
        >
          <Select
            label={isFa ? 'اتاق مقصد (خالی و سالم)' : 'Target Vacant Operational Room'}
            required
            value={targetRoomId}
            onChange={(e) => setTargetRoomId(e.target.value)}
          >
            <option value="">{isFa ? 'انتخاب اتاق...' : 'Select target room...'}</option>
            {vacantTargets.map((r) => (
              <option key={r.id} value={r.id}>
                {r.roomNumber} — {isFa ? r.roomType.nameFa : r.roomType.nameEn} ({getHousekeepingMeta(r.housekeepingStatus, isFa).label})
              </option>
            ))}
          </Select>
          <Input
            label={isFa ? 'دلیل جابجایی' : 'Reason for Move'}
            value={moveReason}
            onChange={(e) => setMoveReason(e.target.value)}
          />
          <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
            <Button type="button" variant="ghost" onClick={() => setMoveOpen(false)}>
              {isFa ? 'انصراف' : 'Cancel'}
            </Button>
            <Button
              type="submit"
              loading={moveMutation.isPending}
              disabled={!targetRoomId}
              className="bg-[#2563EB] hover:bg-[#1D4ED8] text-white"
            >
              <ArrowRightLeft className="w-4 h-4" />
              {isFa ? 'انجام جابجایی' : 'Confirm Move'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Check-Out Confirmation Modal */}
      <Modal
        open={confirmCheckOutOpen}
        onClose={() => setConfirmCheckOutOpen(false)}
        size="sm"
        title={isFa ? `تأیید خروج اتاق ${room?.roomNumber}` : `Confirm Check-Out — Room ${room?.roomNumber}`}
      >
        <div className="space-y-4">
          <div className="flex items-start gap-3 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
            <ShieldAlert className="w-5 h-5 shrink-0 mt-0.5 text-amber-600" />
            <div className="space-y-1">
              <p className="font-semibold">
                {isFa ? 'لغو فوری نشست امنیتی مهمان (JWT Revocation)' : 'Immediate Tablet Session Revocation'}
              </p>
              <p>
                {isFa
                  ? 'با تکمیل خروج، نسخه توکن تبلت اتاق فوراً افزایش یافته، فولیو بسته شده و وظیفه نظافت خروج برای خانه‌داری ایجاد می‌شود.'
                  : 'Completing check-out immediately revokes the guest tablet JWT, closes the folio, marks the room DIRTY, and dispatches a turnaround clean task.'}
              </p>
            </div>
          </div>
          {folioSummary && folioSummary.totals.balanceDueCents > 0 && (
            <div className="rounded-lg border border-blue-200 bg-blue-50 p-3 text-xs text-blue-900 flex items-center justify-between">
              <span>{isFa ? 'مانده تسویه‌نشده فولیو:' : 'Outstanding Folio Balance:'}</span>
              <span className="font-bold tabular-nums">{formatMoney(folioSummary.totals.balanceDueCents)}</span>
            </div>
          )}
          <div className="flex justify-end gap-2 pt-1">
            <Button variant="ghost" onClick={() => setConfirmCheckOutOpen(false)}>
              {isFa ? 'انصراف' : 'Cancel'}
            </Button>
            <Button variant="danger" loading={checkOutMutation.isPending} onClick={() => checkOutMutation.mutate()}>
              <LogOut className="w-4 h-4" />
              {isFa ? 'تکمیل خروج' : 'Complete Check-Out'}
            </Button>
          </div>
        </div>
      </Modal>
    </>
  );
};
