import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Flower2, Clock, Calendar, XCircle } from 'lucide-react';
import { formatMoney } from '@hotel-os/shared';
import { api } from '../../lib/api';
import {
  Badge,
  Button,
  EmptyState,
  ErrorBanner,
  Input,
  Modal,
  Select,
  Skeleton,
  useToast,
} from '../../design-system/components';
import {
  GuestTabProps,
  LUXURY_CARD,
  formatDateTime,
  getStatusTone,
  labelEnum,
  pickText,
  toDateTimeLocalValue,
} from './types';

const THERAPISTS = [
  'Aurelia Master Therapist',
  'Leila Farzin',
  'Sina Moradi',
  'No Preference',
];

export const SpaTab: React.FC<GuestTabProps> = ({ roomNumber, isRtl }) => {
  const qc = useQueryClient();
  const toast = useToast();
  const locale = isRtl ? 'fa-IR' : 'en-US';

  const [bookingService, setBookingService] = useState<any | null>(null);
  const [scheduledFor, setScheduledFor] = useState(toDateTimeLocalValue(4));
  const [therapist, setTherapist] = useState(THERAPISTS[0]);
  const [notes, setNotes] = useState('');

  const servicesQuery = useQuery({
    queryKey: ['guest-spa-services', roomNumber],
    queryFn: () => api.get(`/api/guest/room/${roomNumber}/spa/services`),
  });

  const apptsQuery = useQuery({
    queryKey: ['guest-spa', roomNumber],
    queryFn: () => api.get(`/api/guest/room/${roomNumber}/spa/appointments`),
  });

  const bookMutation = useMutation({
    mutationFn: () =>
      api.post(`/api/guest/room/${roomNumber}/spa/appointments`, {
        spaServiceId: bookingService.id,
        scheduledFor,
        therapist,
        notes: notes.trim() || undefined,
      }),
    onSuccess: (appt) => {
      setBookingService(null);
      setNotes('');
      qc.invalidateQueries({ queryKey: ['guest-spa'] });
      qc.invalidateQueries({ queryKey: ['guest-folio'] });
      qc.invalidateQueries({ queryKey: ['guest-overview'] });
      toast.push({
        title: isRtl ? 'نوبت اسپا با موفقیت رزرو شد' : 'Spa Ritual Confirmed',
        body: `${appt.bookingCode} · ${formatDateTime(appt.scheduledFor, isRtl)}`,
        tone: 'success',
      });
    },
    onError: (err: Error) => {
      toast.push({
        title: isRtl ? 'خطا در رزرو' : 'Booking failed',
        body: err.message,
        tone: 'error',
      });
    },
  });

  const cancelMutation = useMutation({
    mutationFn: (id: string) =>
      api.patch(`/api/guest/room/${roomNumber}/spa/appointments/${id}/cancel`, {}),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['guest-spa'] });
      qc.invalidateQueries({ queryKey: ['guest-folio'] });
      qc.invalidateQueries({ queryKey: ['guest-overview'] });
      toast.push({
        title: isRtl ? 'نوبت لغو شد' : 'Appointment Cancelled',
        body: isRtl
          ? 'هزینه در انتظار از صورت‌حساب حذف شد.'
          : 'Any pending folio hold has been voided.',
        tone: 'info',
      });
    },
    onError: (err: Error) => {
      toast.push({ title: isRtl ? 'خطا' : 'Cancellation failed', body: err.message, tone: 'error' });
    },
  });

  const services: any[] = servicesQuery.data || [];
  const appointments: any[] = apptsQuery.data || [];

  return (
    <div className="space-y-8">
      <section className="relative overflow-hidden rounded-3xl border border-[#DFD5C5] min-h-[200px] flex items-end">
        <img
          src="/images/spa-wellness.jpg"
          alt={isRtl ? 'اسپا و آرامش' : 'Aurelia Thermal Spa sanctuary'}
          className="absolute inset-0 w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#1C1917]/85 via-[#1C1917]/35 to-transparent" />
        <div className="relative z-10 p-6 sm:p-8 text-[#FAF7F2]">
          <p className="text-[11px] font-semibold uppercase tracking-widest text-[#D4AF6A] flex items-center gap-1.5">
            <Flower2 className="w-3.5 h-3.5" />
            {isRtl ? 'طبقه B1 · ۰۸:۰۰ تا ۲۲:۰۰' : 'Level B1 · 08:00 – 22:00'}
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold mt-1">
            {isRtl ? 'اسپا و سلامت' : 'Spa & Wellness'}
          </h1>
          <p className="text-sm text-[#E7DFD1] mt-1 max-w-xl">
            {isRtl
              ? 'آیین‌های حرارتی، ماساژ آروماتراپی زعفران و فیشیال گیاهی در محیطی آرام.'
              : 'Restore harmony with basalt thermal immersion, Persian rose aromatherapy, and cellular botanical facials.'}
          </p>
        </div>
      </section>

      {/* Treatment Cards */}
      <section className="space-y-4">
        <h2 className="font-display text-2xl font-semibold text-[#1C1917]">
          {isRtl ? 'خدمات و درمان‌های ویژه' : 'Signature Treatments'}
        </h2>
        {servicesQuery.isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {[1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-80 rounded-2xl" />
            ))}
          </div>
        ) : servicesQuery.isError ? (
          <ErrorBanner
            message={(servicesQuery.error as Error)?.message || 'Unable to load spa menu'}
            onRetry={() => servicesQuery.refetch()}
          />
        ) : services.length === 0 ? (
          <EmptyState title={isRtl ? 'سرویس اسپایی یافت نشد' : 'No treatments available'} />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {services.map((svc) => (
              <article key={svc.id} className={`${LUXURY_CARD} overflow-hidden flex flex-col justify-between`}>
                <div>
                  <div className="relative h-44 bg-[#F2ECE1]">
                    <img
                      src={svc.imageUrl || '/images/spa-wellness.jpg'}
                      alt={pickText(isRtl, svc.nameEn, svc.nameFa)}
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute top-3 start-3 rounded-full bg-[#FFFDF9]/90 border border-[#E7DFD1] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#8A6A2F]">
                      {labelEnum(svc.category)}
                    </div>
                  </div>
                  <div className="p-5 space-y-2">
                    <h3 className="font-display text-2xl font-semibold text-[#1C1917] leading-tight">
                      {pickText(isRtl, svc.nameEn, svc.nameFa)}
                    </h3>
                    <p className="text-xs text-[#57534E] leading-relaxed">
                      {pickText(isRtl, svc.descriptionEn, svc.descriptionFa)}
                    </p>
                  </div>
                </div>
                <div className="px-5 pb-5 pt-2 flex items-center justify-between gap-3 border-t border-[#EFE8DC]">
                  <div>
                    <p className="text-base font-bold text-[#1C1917] tabular-nums">
                      {formatMoney(svc.priceCents, 'USD', locale)}
                    </p>
                    <p className="text-[11px] text-[#57534E] inline-flex items-center gap-1">
                      <Clock className="w-3 h-3 text-[#8A6A2F]" />
                      {svc.durationMins} {isRtl ? 'دقیقه' : 'mins'}
                    </p>
                  </div>
                  <Button
                    variant="gold"
                    onClick={() => {
                      setBookingService(svc);
                      setScheduledFor(toDateTimeLocalValue(4));
                    }}
                    className="min-h-[44px] px-5 rounded-xl"
                  >
                    {isRtl ? 'رزرو نوبت' : 'Reserve'}
                  </Button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* Upcoming Appointments */}
      <section className="space-y-4">
        <h2 className="font-display text-2xl font-semibold text-[#1C1917]">
          {isRtl ? 'نوبت‌های رزروشده من' : 'My Spa Appointments'}
        </h2>
        {apptsQuery.isLoading ? (
          <Skeleton className="h-32 rounded-2xl" />
        ) : appointments.length === 0 ? (
          <EmptyState
            title={isRtl ? 'نوبت اسپایی ثبت نشده است' : 'No upcoming spa appointments'}
            description={
              isRtl
                ? 'یکی از خدمات بالا را برای رزرو انتخاب کنید.'
                : 'Select a treatment above to reserve your sanctuary session.'
            }
            icon={<Calendar className="w-6 h-6" />}
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {appointments.map((appt) => (
              <div key={appt.id} className={`${LUXURY_CARD} p-5 flex flex-col gap-3`}>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-bold text-[#8A6A2F]">
                        {appt.bookingCode}
                      </span>
                      <Badge tone={getStatusTone(appt.status)}>{labelEnum(appt.status)}</Badge>
                    </div>
                    <h3 className="text-base font-semibold text-[#1C1917] mt-1">
                      {pickText(isRtl, appt.spaService?.nameEn, appt.spaService?.nameFa)}
                    </h3>
                  </div>
                  <span className="text-sm font-bold text-[#1C1917] tabular-nums">
                    {formatMoney(appt.priceCents, 'USD', locale)}
                  </span>
                </div>
                <div className="text-xs text-[#57534E] space-y-1">
                  <p className="tabular-nums">
                    <strong className="text-[#1C1917]">{isRtl ? 'زمان: ' : 'When: '}</strong>
                    {formatDateTime(appt.scheduledFor, isRtl)}
                  </p>
                  {appt.therapist && (
                    <p>
                      <strong className="text-[#1C1917]">{isRtl ? 'تراپیست: ' : 'Therapist: '}</strong>
                      {appt.therapist}
                    </p>
                  )}
                  {appt.notes && <p className="italic">“{appt.notes}”</p>}
                </div>
                {appt.status === 'CONFIRMED' && (
                  <div className="pt-2 border-t border-[#EFE8DC] flex justify-end">
                    <Button
                      variant="outline"
                      size="sm"
                      loading={cancelMutation.isPending}
                      onClick={() => cancelMutation.mutate(appt.id)}
                      className="min-h-[40px] border-red-200 text-red-700 hover:bg-red-50"
                    >
                      <XCircle className="w-4 h-4" />
                      {isRtl ? 'لغو نوبت' : 'Cancel Appointment'}
                    </Button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Book Modal */}
      <Modal
        open={Boolean(bookingService)}
        onClose={() => setBookingService(null)}
        title={bookingService ? pickText(isRtl, bookingService.nameEn, bookingService.nameFa) : ''}
        subtitle={
          bookingService
            ? `${bookingService.durationMins} mins · ${formatMoney(bookingService.priceCents, 'USD', locale)}`
            : undefined
        }
      >
        {bookingService && (
          <div className="space-y-4">
            <Input
              label={isRtl ? 'تاریخ و ساعت دلخواه' : 'Date & Time'}
              type="datetime-local"
              value={scheduledFor}
              onChange={(e) => setScheduledFor(e.target.value)}
              className="min-h-[44px]"
            />
            <Select
              label={isRtl ? 'انتخاب تراپیست' : 'Therapist Preference'}
              value={therapist}
              onChange={(e) => setTherapist(e.target.value)}
              className="min-h-[44px]"
            >
              {THERAPISTS.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </Select>
            <label className="block">
              <span className="block text-xs font-medium text-slate-600 mb-1.5">
                {isRtl ? 'نکات یا حساسیت پوستی (اختیاری)' : 'Pressure / Health Notes (optional)'}
              </span>
              <textarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder={isRtl ? 'مثال: فشار ملایم، روغن بدون عطر' : 'e.g. Medium pressure, unscented oil'}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-[#B8924A] focus:outline-none focus:ring-2 focus:ring-[#B8924A]/25"
              />
            </label>
            <p className="text-[11px] text-[#57534E] bg-[#F4ECDC]/60 rounded-lg px-3 py-2">
              {isRtl
                ? 'مبلغ به‌صورت «در انتظار» به صورت‌حساب سوئیت شما اضافه می‌شود و تا زمان انجام قابل لغو است.'
                : 'Added as a pending charge to your suite folio; freely cancellable prior to your session.'}
            </p>
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="outline" onClick={() => setBookingService(null)} className="min-h-[44px]">
                {isRtl ? 'انصراف' : 'Cancel'}
              </Button>
              <Button
                variant="gold"
                loading={bookMutation.isPending}
                onClick={() => bookMutation.mutate()}
                className="min-h-[44px] px-6"
              >
                {isRtl ? 'تایید رزرو' : 'Confirm Reservation'}
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};
