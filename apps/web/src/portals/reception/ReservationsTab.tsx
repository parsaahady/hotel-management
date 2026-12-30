import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  CalendarPlus,
  CheckCircle2,
  XCircle,
  Clock,
  Crown,
  Search,
  Sparkles,
  Ban,
  Database,
} from 'lucide-react';
import { formatMoney } from '@hotel-os/shared';
import {
  Button,
  Badge,
  Modal,
  Input,
  Select,
  Skeleton,
  EmptyState,
  ErrorBanner,
  useToast,
  cn,
} from '../../design-system/components';
import { api } from '../../lib/api';
import {
  ExtensionRequestDto,
  ReservationDto,
  RoomsResponse,
  formatShortDate,
} from './types';

interface ReservationsTabProps {
  isFa: boolean;
}

export const ReservationsTab: React.FC<ReservationsTabProps> = ({ isFa }) => {
  const queryClient = useQueryClient();
  const toast = useToast();

  const [statusFilter, setStatusFilter] = useState('');
  const [search, setSearch] = useState('');
  const [createOpen, setCreateOpen] = useState(false);

  // Extension review modal
  const [reviewingExt, setReviewingExt] = useState<{ ext: ExtensionRequestDto; action: 'approve' | 'reject' } | null>(null);
  const [reviewNote, setReviewNote] = useState('');

  // Create Reservation form
  const [guestName, setGuestName] = useState('');
  const [guestEmail, setGuestEmail] = useState('');
  const [phone, setPhone] = useState('+98 21 8800 4422');
  const [roomTypeId, setRoomTypeId] = useState('');
  const [checkInDate, setCheckInDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [checkOutDate, setCheckOutDate] = useState(() => new Date(Date.now() + 3 * 24 * 3600 * 1000).toISOString().slice(0, 10));
  const [adults, setAdults] = useState('2');
  const [source, setSource] = useState('DIRECT');
  const [specialRequests, setSpecialRequests] = useState('');

  const extensionsQuery = useQuery<ExtensionRequestDto[]>({
    queryKey: ['extensions'],
    queryFn: () => api.get('/api/reservations/extensions'),
  });

  const resParams = new URLSearchParams();
  if (statusFilter) resParams.set('status', statusFilter);
  if (search.trim()) resParams.set('search', search.trim());

  const reservationsQuery = useQuery<ReservationDto[]>({
    queryKey: ['reservations', resParams.toString()],
    queryFn: () => api.get(`/api/reservations${resParams.toString() ? `?${resParams.toString()}` : ''}`),
  });

  const roomsMetaQuery = useQuery<RoomsResponse>({
    queryKey: ['rooms', 'all-summary'],
    queryFn: () => api.get('/api/rooms'),
  });

  const roomTypes = roomsMetaQuery.data?.roomTypes ?? [];

  const reviewMutation = useMutation({
    mutationFn: ({ id, action, note }: { id: string; action: 'approve' | 'reject'; note: string }) =>
      api.post(`/api/reservations/extensions/${id}/${action}`, {
        receptionNote: note.trim() || undefined,
      }),
    onSuccess: (_data, vars) => {
      setReviewingExt(null);
      setReviewNote('');
      queryClient.invalidateQueries({ queryKey: ['extensions'] });
      queryClient.invalidateQueries({ queryKey: ['reservations'] });
      queryClient.invalidateQueries({ queryKey: ['rooms'] });
      queryClient.invalidateQueries({ queryKey: ['folio'] });
      toast.push({
        title:
          vars.action === 'approve'
            ? isFa
              ? 'درخواست تمدید اقامت تأیید و در فولیو ثبت شد'
              : 'Extension approved & charged to folio'
            : isFa
              ? 'درخواست تمدید رد شد'
              : 'Extension request rejected',
        tone: vars.action === 'approve' ? 'success' : 'warning',
      });
    },
    onError: (err: any) => {
      toast.push({ title: isFa ? 'خطا در ثبت تصمیم' : 'Action failed', body: err.message, tone: 'error' });
    },
  });

  const createResMutation = useMutation({
    mutationFn: () =>
      api.post('/api/reservations', {
        guestName: guestName.trim(),
        guestEmail: guestEmail.trim() || undefined,
        phone,
        roomTypeId: roomTypeId || roomTypes[0]?.id,
        checkInDate,
        checkOutDate,
        adults: Number(adults) || 2,
        source,
        specialRequests: specialRequests.trim() || undefined,
      }),
    onSuccess: (res) => {
      setCreateOpen(false);
      setGuestName('');
      setGuestEmail('');
      setSpecialRequests('');
      queryClient.invalidateQueries({ queryKey: ['reservations'] });
      queryClient.invalidateQueries({ queryKey: ['guests'] });
      toast.push({
        title: isFa ? 'رزرو جدید ثبت شد' : 'Reservation created',
        body: res.confirmationCode,
        tone: 'success',
      });
    },
    onError: (err: any) => {
      toast.push({ title: isFa ? 'خطا در ایجاد رزرو' : 'Create failed', body: err.message, tone: 'error' });
    },
  });

  const cancelMutation = useMutation({
    mutationFn: (id: string) => api.post(`/api/reservations/${id}/cancel`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['reservations'] });
      toast.push({ title: isFa ? 'رزرو لغو شد' : 'Reservation cancelled', tone: 'warning' });
    },
    onError: (err: any) => {
      toast.push({ title: isFa ? 'خطا در لغو رزرو' : 'Cancel failed', body: err.message, tone: 'error' });
    },
  });

  const extensions = extensionsQuery.data ?? [];
  const pendingExts = extensions.filter((e) => e.status === 'PENDING');
  const reviewedExts = extensions.filter((e) => e.status !== 'PENDING');

  const statusTone = (status: string) => {
    switch (status) {
      case 'CHECKED_IN':
        return 'info';
      case 'CONFIRMED':
        return 'success';
      case 'CHECKED_OUT':
        return 'neutral';
      case 'CANCELLED':
      case 'NO_SHOW':
        return 'danger';
      default:
        return 'neutral';
    }
  };

  return (
    <div className="space-y-6">
      {/* Prominent Stay Extension Approval Queue */}
      <section className="rounded-xl border border-amber-300/80 bg-gradient-to-b from-amber-50/70 to-white overflow-hidden shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 border-b border-amber-200/80 bg-amber-50">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-amber-500 text-white flex items-center justify-center">
              <Clock className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                {isFa ? 'صف تأیید تمدید اقامت مهمانان' : 'Stay Extension Approval Queue'}
                <Badge tone={pendingExts.length > 0 ? 'warning' : 'success'}>
                  {pendingExts.length} {isFa ? 'در انتظار بررسی' : 'Pending'}
                </Badge>
              </h2>
              <p className="text-[11px] text-slate-600">
                {isFa
                  ? 'بررسی موجودی شبیه‌سازی‌شده PMS و ثبت خودکار شب اضافه در فولیو'
                  : 'Verified against simulated PMS inventory — approval posts night charges idempotently'}
              </p>
            </div>
          </div>
          <Badge tone="indigo">
            <Database className="w-3 h-3" />
            {isFa ? 'PMS شبیه‌سازی‌شده' : 'Simulated PMS Sync'}
          </Badge>
        </div>

        <div className="p-4">
          {extensionsQuery.isLoading && <Skeleton className="h-24" />}
          {extensionsQuery.isError && (
            <ErrorBanner
              message={(extensionsQuery.error as Error)?.message || 'Failed to load extension queue'}
              onRetry={() => extensionsQuery.refetch()}
            />
          )}

          {!extensionsQuery.isLoading && !extensionsQuery.isError && extensions.length === 0 && (
            <EmptyState
              title={isFa ? 'درخواست تمدیدی ثبت نشده است' : 'No stay extension requests'}
              description={
                isFa ? 'درخواست‌های ارسالی از تبلت اتاق‌ها بلافاصله اینجا ظاهر می‌شوند.' : 'Requests submitted from guest tablets appear here in real time.'
              }
            />
          )}

          {!extensionsQuery.isLoading && extensions.length > 0 && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
              {[...pendingExts, ...reviewedExts].map((ext) => {
                const is1208 = ext.stay.room.roomNumber === '1208';
                const estCharge = ext.reservation.ratePerNightCents * ext.additionalNights;
                return (
                  <div
                    key={ext.id}
                    className={cn(
                      'rounded-xl border p-4 bg-white transition-all',
                      ext.status === 'PENDING'
                        ? is1208
                          ? 'border-[#B8924A] ring-1 ring-[#B8924A]/40 shadow-sm'
                          : 'border-amber-300 shadow-2xs'
                        : 'border-slate-200 opacity-85',
                    )}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <span className="inline-flex items-center justify-center rounded-lg bg-[#0F172A] text-white font-mono font-bold text-sm px-2.5 py-1.5 tabular-nums">
                          {ext.stay.room.roomNumber}
                        </span>
                        <div>
                          <div className="flex items-center gap-1.5">
                            <span className="font-bold text-slate-900 text-sm">{ext.stay.guest.fullName}</span>
                            {ext.stay.guest.vipLevel !== 'STANDARD' && (
                              <Crown className="w-3.5 h-3.5 text-[#B8924A]" />
                            )}
                          </div>
                          <div className="text-[11px] text-slate-500 font-mono">
                            {ext.reservation.confirmationCode} · {isFa ? ext.stay.room.roomType.nameFa : ext.stay.room.roomType.nameEn}
                          </div>
                        </div>
                      </div>

                      <Badge
                        tone={
                          ext.status === 'APPROVED'
                            ? 'success'
                            : ext.status === 'REJECTED'
                              ? 'danger'
                              : 'warning'
                        }
                      >
                        {ext.status}
                      </Badge>
                    </div>

                    <div className="mt-3 grid grid-cols-3 gap-2 text-xs bg-slate-50 rounded-lg p-2.5 border border-slate-100">
                      <div>
                        <div className="text-[10px] uppercase text-slate-500">{isFa ? 'خروج فعلی' : 'Current'}</div>
                        <div className="font-semibold text-slate-800">{formatShortDate(ext.currentCheckOutDate)}</div>
                      </div>
                      <div>
                        <div className="text-[10px] uppercase text-slate-500">{isFa ? 'خروج درخواستی' : 'Requested'}</div>
                        <div className="font-bold text-[#2563EB]">{formatShortDate(ext.requestedCheckOutDate)}</div>
                      </div>
                      <div className="text-end">
                        <div className="text-[10px] uppercase text-slate-500">+{ext.additionalNights} {isFa ? 'شب' : 'night(s)'}</div>
                        <div className="font-bold text-slate-900 tabular-nums">{formatMoney(estCharge)}</div>
                      </div>
                    </div>

                    <div className="mt-2.5 flex flex-wrap items-center gap-2">
                      <Badge tone="teal">
                        <Sparkles className="w-3 h-3" />
                        {isFa ? 'PMS شبیه‌سازی‌شده: موجود' : 'Simulated PMS: Available'}
                      </Badge>
                      {ext.guestNote && (
                        <span className="text-xs text-slate-600 italic truncate">“{ext.guestNote}”</span>
                      )}
                    </div>

                    {ext.receptionNote && ext.status !== 'PENDING' && (
                      <div className="mt-2 text-xs text-slate-600 bg-slate-50 rounded px-2.5 py-1.5 border border-slate-100">
                        <span className="font-semibold">{isFa ? 'یادداشت پذیرش:' : 'Note:'}</span> {ext.receptionNote}
                      </div>
                    )}

                    {ext.status === 'PENDING' && (
                      <div className="mt-3 flex items-center gap-2 pt-2 border-t border-slate-100">
                        <Button
                          size="sm"
                          className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white"
                          onClick={() => {
                            setReviewNote(isFa ? 'تأیید شده توسط پذیرش — اتاق خالی است.' : 'Approved by Front Desk — simulated PMS confirmed.');
                            setReviewingExt({ ext, action: 'approve' });
                          }}
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          {isFa ? 'تأیید تمدید' : 'Approve'}
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          className="flex-1 border-red-200 text-red-700 hover:bg-red-50"
                          onClick={() => {
                            setReviewNote(isFa ? 'متأسفانه اتاق برای تاریخ درخواستی رزرو است.' : 'Unable to extend due to committed arrival.');
                            setReviewingExt({ ext, action: 'reject' });
                          }}
                        >
                          <XCircle className="w-3.5 h-3.5" />
                          {isFa ? 'رد درخواست' : 'Reject'}
                        </Button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* Reservations Table */}
      <section className="rounded-xl border border-slate-200 bg-white overflow-hidden shadow-2xs">
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 border-b border-slate-200">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              {isFa ? 'فهرست رزرواسیون‌ها' : 'Reservations Ledger'}
            </h2>
            <p className="text-xs text-slate-500">
              {isFa ? 'جستجو، ثبت رزرو جدید و مدیریت وضعیت اقامت‌ها' : 'Search confirmations, create bookings, and manage cancellations'}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute start-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={isFa ? 'کد رزرو یا نام مهمان...' : 'Code or guest name...'}
                className="ps-9 pe-3 py-1.5 rounded-lg border border-slate-300 text-xs min-h-[36px] focus:border-[#2563EB] focus:outline-none"
              />
            </div>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs min-h-[36px]"
            >
              <option value="">{isFa ? 'همه وضعیت‌ها' : 'All Statuses'}</option>
              <option value="CONFIRMED">Confirmed</option>
              <option value="CHECKED_IN">Checked In</option>
              <option value="CHECKED_OUT">Checked Out</option>
              <option value="CANCELLED">Cancelled</option>
            </select>
            <Button
              size="sm"
              className="bg-[#2563EB] hover:bg-[#1D4ED8] text-white"
              onClick={() => {
                if (!roomTypeId && roomTypes[0]) setRoomTypeId(roomTypes[0].id);
                setCreateOpen(true);
              }}
            >
              <CalendarPlus className="w-4 h-4" />
              {isFa ? 'رزرو جدید' : 'New Reservation'}
            </Button>
          </div>
        </div>

        {reservationsQuery.isLoading && (
          <div className="p-4 space-y-2">
            <Skeleton className="h-10" />
            <Skeleton className="h-10" />
            <Skeleton className="h-10" />
          </div>
        )}

        {reservationsQuery.isError && (
          <div className="p-4">
            <ErrorBanner
              message={(reservationsQuery.error as Error)?.message || 'Failed to load reservations'}
              onRetry={() => reservationsQuery.refetch()}
            />
          </div>
        )}

        {!reservationsQuery.isLoading && !reservationsQuery.isError && (reservationsQuery.data?.length ?? 0) === 0 && (
          <div className="p-6">
            <EmptyState title={isFa ? 'رزروی یافت نشد' : 'No reservations found'} />
          </div>
        )}

        {!reservationsQuery.isLoading && (reservationsQuery.data?.length ?? 0) > 0 && (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 border-b border-slate-200 text-[11px] uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="py-2.5 px-4 text-start font-semibold">{isFa ? 'کد رزرو' : 'Confirmation'}</th>
                  <th className="py-2.5 px-4 text-start font-semibold">{isFa ? 'مهمان' : 'Guest'}</th>
                  <th className="py-2.5 px-4 text-start font-semibold">{isFa ? 'نوع اتاق / شماره' : 'Room Type / #'}</th>
                  <th className="py-2.5 px-4 text-start font-semibold">{isFa ? 'تاریخ اقامت' : 'Dates'}</th>
                  <th className="py-2.5 px-4 text-end font-semibold">{isFa ? 'نرخ شبانه' : 'Rate/nt'}</th>
                  <th className="py-2.5 px-4 text-start font-semibold">{isFa ? 'وضعیت' : 'Status'}</th>
                  <th className="py-2.5 px-4 text-end font-semibold">{isFa ? 'عملیات' : 'Actions'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {reservationsQuery.data!.map((res) => (
                  <tr key={res.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-2.5 px-4 font-mono text-xs font-semibold text-slate-900 whitespace-nowrap">
                      {res.confirmationCode}
                      <div className="text-[10px] font-sans text-slate-400 font-normal">{res.source}</div>
                    </td>
                    <td className="py-2.5 px-4">
                      <div className="flex items-center gap-1.5 font-medium text-slate-900">
                        {res.guest.fullName}
                        {res.guest.vipLevel !== 'STANDARD' && (
                          <Crown className="w-3.5 h-3.5 text-[#B8924A]" />
                        )}
                      </div>
                      <div className="text-[11px] text-slate-500">{res.guest.email}</div>
                    </td>
                    <td className="py-2.5 px-4 text-xs text-slate-700">
                      <div className="font-medium">{isFa ? res.roomType.nameFa : res.roomType.nameEn}</div>
                      {res.stay?.room && (
                        <span className="font-mono text-[11px] text-[#2563EB] font-bold">
                          #{res.stay.room.roomNumber}
                        </span>
                      )}
                    </td>
                    <td className="py-2.5 px-4 text-xs text-slate-600 whitespace-nowrap tabular-nums">
                      {formatShortDate(res.checkInDate)} → {formatShortDate(res.checkOutDate)}
                    </td>
                    <td className="py-2.5 px-4 text-end font-semibold text-slate-900 tabular-nums whitespace-nowrap text-xs">
                      {formatMoney(res.ratePerNightCents)}
                    </td>
                    <td className="py-2.5 px-4">
                      <Badge tone={statusTone(res.status) as any}>{res.status.replace(/_/g, ' ')}</Badge>
                    </td>
                    <td className="py-2.5 px-4 text-end">
                      {res.status === 'CONFIRMED' && (
                        <Button
                          variant="ghost"
                          size="sm"
                          className="text-red-600 hover:bg-red-50 hover:text-red-700"
                          loading={cancelMutation.isPending}
                          onClick={() => cancelMutation.mutate(res.id)}
                        >
                          <Ban className="w-3.5 h-3.5" />
                          {isFa ? 'لغو' : 'Cancel'}
                        </Button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Extension Review Modal */}
      <Modal
        open={Boolean(reviewingExt)}
        onClose={() => setReviewingExt(null)}
        size="sm"
        title={
          reviewingExt?.action === 'approve'
            ? isFa
              ? `تأیید تمدید اتاق ${reviewingExt.ext.stay.room.roomNumber}`
              : `Approve Extension — Room ${reviewingExt.ext.stay.room.roomNumber}`
            : isFa
              ? `رد تمدید اتاق ${reviewingExt?.ext.stay.room.roomNumber}`
              : `Reject Extension — Room ${reviewingExt?.ext.stay.room.roomNumber}`
        }
      >
        {reviewingExt && (
          <form
            className="space-y-4"
            onSubmit={(e) => {
              e.preventDefault();
              reviewMutation.mutate({
                id: reviewingExt.ext.id,
                action: reviewingExt.action,
                note: reviewNote,
              });
            }}
          >
            <div className="text-xs text-slate-600 bg-slate-50 p-3 rounded-lg border border-slate-200 space-y-1">
              <div className="font-semibold text-slate-900">{reviewingExt.ext.stay.guest.fullName}</div>
              <div>
                {formatShortDate(reviewingExt.ext.currentCheckOutDate)} →{' '}
                <strong className="text-[#2563EB]">{formatShortDate(reviewingExt.ext.requestedCheckOutDate)}</strong> (+
                {reviewingExt.ext.additionalNights} night(s))
              </div>
            </div>
            <label className="block">
              <span className="block text-xs font-medium text-slate-600 mb-1.5">
                {isFa ? 'یادداشت پذیرش (ارسال به مهمان)' : 'Reception Note (sent to guest)'}
              </span>
              <textarea
                rows={3}
                value={reviewNote}
                onChange={(e) => setReviewNote(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-blue-100"
              />
            </label>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="ghost" onClick={() => setReviewingExt(null)}>
                {isFa ? 'انصراف' : 'Cancel'}
              </Button>
              <Button
                type="submit"
                loading={reviewMutation.isPending}
                className={
                  reviewingExt.action === 'approve'
                    ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                    : 'bg-red-600 hover:bg-red-700 text-white'
                }
              >
                {reviewingExt.action === 'approve'
                  ? isFa
                    ? 'تأیید و ثبت در فولیو'
                    : 'Approve & Post Charge'
                  : isFa
                    ? 'ثبت رد درخواست'
                    : 'Confirm Reject'}
              </Button>
            </div>
          </form>
        )}
      </Modal>

      {/* Create Reservation Modal */}
      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title={isFa ? 'ثبت رزرواسیون جدید' : 'Create New Reservation'}
        subtitle={isFa ? 'ایجاد کد تأیید و ثبت پروفایل مهمان' : 'Issues confirmation code and links guest profile'}
      >
        <form
          className="space-y-3.5"
          onSubmit={(e) => {
            e.preventDefault();
            createResMutation.mutate();
          }}
        >
          <Input
            label={isFa ? 'نام کامل مهمان' : 'Guest Full Name'}
            required
            value={guestName}
            onChange={(e) => setGuestName(e.target.value)}
            placeholder="e.g. Darius Rahimi"
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              label={isFa ? 'ایمیل' : 'Email'}
              type="email"
              value={guestEmail}
              onChange={(e) => setGuestEmail(e.target.value)}
              placeholder="darius@example.com"
            />
            <Input label={isFa ? 'شماره تماس' : 'Phone'} value={phone} onChange={(e) => setPhone(e.target.value)} />
          </div>
          <Select
            label={isFa ? 'تیپ اتاق' : 'Room Type'}
            required
            value={roomTypeId}
            onChange={(e) => setRoomTypeId(e.target.value)}
          >
            {roomTypes.map((rt) => (
              <option key={rt.id} value={rt.id}>
                {isFa ? rt.nameFa : rt.nameEn} — {formatMoney(rt.baseRateCents)}/nt
              </option>
            ))}
          </Select>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Input
              label={isFa ? 'تاریخ ورود' : 'Check-In'}
              type="date"
              required
              value={checkInDate}
              onChange={(e) => setCheckInDate(e.target.value)}
            />
            <Input
              label={isFa ? 'تاریخ خروج' : 'Check-Out'}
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
          </div>
          <Select label={isFa ? 'کانال رزرو' : 'Booking Source'} value={source} onChange={(e) => setSource(e.target.value)}>
            <option value="DIRECT">Direct</option>
            <option value="WEBSITE">Website</option>
            <option value="BOOKING_COM">Booking.com</option>
            <option value="CORPORATE">Corporate</option>
            <option value="WALK_IN">Walk-In</option>
          </Select>
          <Input
            label={isFa ? 'درخواست ویژه' : 'Special Requests'}
            value={specialRequests}
            onChange={(e) => setSpecialRequests(e.target.value)}
            placeholder={isFa ? 'مثلاً طبقه بالا، بالشت اضافی' : 'e.g. High floor, hypoallergenic pillows'}
          />
          <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
            <Button type="button" variant="ghost" onClick={() => setCreateOpen(false)}>
              {isFa ? 'انصراف' : 'Cancel'}
            </Button>
            <Button
              type="submit"
              loading={createResMutation.isPending}
              className="bg-[#2563EB] hover:bg-[#1D4ED8] text-white"
            >
              <CalendarPlus className="w-4 h-4" />
              {isFa ? 'ثبت رزرو' : 'Create Reservation'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
