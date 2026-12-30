import React, { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  CalendarPlus,
  SearchCheck,
  AlertCircle,
  CheckCircle2,
  XCircle,
  Clock,
  Info,
} from 'lucide-react';
import { formatMoney } from '@hotel-os/shared';
import { api } from '../../lib/api';
import {
  Badge,
  Button,
  EmptyState,
  ErrorBanner,
  Input,
  Skeleton,
  useToast,
} from '../../design-system/components';
import {
  GuestTabProps,
  LUXURY_CARD,
  formatDateTime,
  formatShortDate,
  getStatusTone,
  labelEnum,
  toDateInputValue,
} from './types';

export const ExtendStayTab: React.FC<GuestTabProps> = ({ roomNumber, isRtl }) => {
  const qc = useQueryClient();
  const toast = useToast();
  const locale = isRtl ? 'fa-IR' : 'en-US';

  const [requestedDate, setRequestedDate] = useState('');
  const [guestNote, setGuestNote] = useState('');
  const [quote, setQuote] = useState<any | null>(null);

  const overviewQuery = useQuery({
    queryKey: ['guest-overview', roomNumber],
    queryFn: () => api.get(`/api/guest/room/${roomNumber}/overview`),
  });

  const extQuery = useQuery({
    queryKey: ['guest-extensions', roomNumber],
    queryFn: () => api.get(`/api/guest/room/${roomNumber}/stay-extension`),
  });

  const currentCheckOut = overviewQuery.data?.stay?.expectedCheckOutAt;

  useEffect(() => {
    if (currentCheckOut && !requestedDate) {
      setRequestedDate(toDateInputValue(currentCheckOut, 2));
    }
  }, [currentCheckOut, requestedDate]);

  const quoteMutation = useMutation({
    mutationFn: () =>
      api.post(`/api/guest/room/${roomNumber}/stay-extension/quote`, {
        requestedCheckOutDate: requestedDate,
      }),
    onSuccess: (res) => {
      setQuote(res);
      toast.push({
        title: res.availability?.available
          ? isRtl
            ? 'اتاق موجود است'
            : 'Room Available (Pending Approval)'
          : isRtl
            ? 'عدم موجودی مستقیم'
            : 'Room Has Upcoming Conflict',
        body: isRtl
          ? `${res.additionalNights} شب اضافه — بررسی قیمت انجام شد.`
          : `${res.additionalNights} extra night(s) quoted.`,
        tone: res.availability?.available ? 'success' : 'warning',
      });
    },
    onError: (err: Error) => {
      setQuote(null);
      toast.push({
        title: isRtl ? 'تاریخ نامعتبر' : 'Quote unavailable',
        body: err.message,
        tone: 'error',
      });
    },
  });

  const submitMutation = useMutation({
    mutationFn: () =>
      api.post(`/api/guest/room/${roomNumber}/stay-extension`, {
        requestedCheckOutDate: requestedDate,
        guestNote: guestNote.trim() || undefined,
      }),
    onSuccess: () => {
      setQuote(null);
      setGuestNote('');
      qc.invalidateQueries({ queryKey: ['guest-extensions'] });
      qc.invalidateQueries({ queryKey: ['guest-overview'] });
      toast.push({
        title: isRtl ? 'درخواست تمدید ارسال شد' : 'Extension Request Submitted',
        body: isRtl
          ? 'رزرو شما هنوز تغییر نکرده است و در انتظار تایید پذیرش است.'
          : 'Awaiting Reception approval — reservation is not modified yet.',
        tone: 'info',
      });
    },
    onError: (err: Error) => {
      toast.push({ title: 'Submission failed', body: err.message, tone: 'error' });
    },
  });

  const extensions: any[] = extQuery.data || [];
  const minDate = currentCheckOut ? toDateInputValue(currentCheckOut, 1) : toDateInputValue(null, 1);

  if (overviewQuery.isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-36 rounded-2xl" />
        <Skeleton className="h-64 rounded-2xl" />
      </div>
    );
  }

  if (overviewQuery.isError) {
    return (
      <ErrorBanner
        message={(overviewQuery.error as Error)?.message || 'Unable to load stay details'}
        onRetry={() => overviewQuery.refetch()}
      />
    );
  }

  return (
    <div className="space-y-8">
      <div>
        <p className="text-[11px] font-semibold uppercase tracking-widest text-[#8A6A2F] flex items-center gap-1.5">
          <CalendarPlus className="w-3.5 h-3.5" />
          {isRtl ? `سوئیت ${roomNumber}` : `Suite ${roomNumber} · Flexible Stay`}
        </p>
        <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#1C1917] mt-0.5">
          {isRtl ? 'تمدید اقامت' : 'Extend My Stay'}
        </h1>
        <p className="text-sm text-[#57534E] mt-1">
          {isRtl
            ? 'تاریخ خروج جدید را انتخاب کنید تا ظرفیت واقعی PMS و مبلغ تخمینی نمایش داده شود.'
            : 'Check live availability and estimated rate for additional nights in your current suite.'}
        </p>
      </div>

      {/* Current Check-Out Highlight */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <section className={`${LUXURY_CARD} xl:col-span-2 p-6 space-y-6`}>
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-[#F4ECDC]/70 border border-[#DFD2B8] p-4">
            <div>
              <p className="text-xs font-medium text-[#8A6A2F]">
                {isRtl ? 'تاریخ خروج فعلی شما' : 'Current Scheduled Check-Out'}
              </p>
              <p className="font-display text-3xl font-semibold text-[#1C1917] mt-0.5 tabular-nums">
                {formatShortDate(currentCheckOut, isRtl)}
              </p>
            </div>
            <div className="text-end">
              <p className="text-xs text-[#57534E]">{isRtl ? 'نرخ فعلی هر شب' : 'Current Nightly Rate'}</p>
              <p className="text-lg font-bold text-[#1C1917] tabular-nums">
                {formatMoney(overviewQuery.data?.stay?.ratePerNightCents ?? 0, 'USD', locale)}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-end">
            <Input
              label={isRtl ? 'تاریخ خروج جدید' : 'Requested New Check-Out Date'}
              type="date"
              min={minDate}
              value={requestedDate}
              onChange={(e) => {
                setRequestedDate(e.target.value);
                setQuote(null);
              }}
              className="min-h-[46px]"
            />
            <Button
              variant="primary"
              loading={quoteMutation.isPending}
              disabled={!requestedDate}
              onClick={() => quoteMutation.mutate()}
              className="min-h-[46px] rounded-xl bg-[#1C1917] hover:bg-[#322C27]"
            >
              <SearchCheck className="w-4 h-4" />
              {isRtl ? 'بررسی ظرفیت و قیمت' : 'Check Availability & Quote'}
            </Button>
          </div>

          {/* Quote Result Card */}
          {quote && (
            <div
              className={`rounded-2xl border p-5 space-y-4 ${
                quote.availability?.available
                  ? 'border-[#4A6150]/45 bg-[#E3ECE5]/50'
                  : 'border-amber-300 bg-amber-50/70'
              }`}
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex items-start gap-3">
                  {quote.availability?.available ? (
                    <CheckCircle2 className="w-6 h-6 text-[#4A6150] shrink-0 mt-0.5" />
                  ) : (
                    <AlertCircle className="w-6 h-6 text-amber-700 shrink-0 mt-0.5" />
                  )}
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-base font-semibold text-[#1C1917]">
                        {quote.availability?.available
                          ? isRtl
                            ? 'ظرفیت سوئیت برای تمدید موجود است'
                            : 'Suite Available for Requested Dates'
                          : isRtl
                            ? 'نیاز به بررسی پذیرش برای جابه‌جایی اتاق'
                            : 'Room Conflict — Reception Review Needed'}
                      </h3>
                      <Badge tone="neutral">PMS {isRtl ? 'شبیه‌سازی‌شده' : 'SIMULATED'}</Badge>
                    </div>
                    {quote.availability?.reason && (
                      <p className="text-xs text-[#57534E] mt-1">{quote.availability.reason}</p>
                    )}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-[#FFFDF9] rounded-xl border border-[#E7DFD1] p-4 text-sm">
                <div className="flex justify-between">
                  <span className="text-[#57534E]">{isRtl ? 'تعداد شب‌های اضافه' : 'Additional Nights'}</span>
                  <span className="font-semibold text-[#1C1917] tabular-nums">{quote.additionalNights}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#57534E]">{isRtl ? 'نرخ هر شب' : 'Nightly Rate'}</span>
                  <span className="tabular-nums">{formatMoney(quote.ratePerNightCents, quote.currencyCode, locale)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#57534E]">{isRtl ? 'جمع جزء' : 'Subtotal'}</span>
                  <span className="tabular-nums">{formatMoney(quote.subtotalCents, quote.currencyCode, locale)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#57534E]">{isRtl ? 'مالیات' : 'Taxes'}</span>
                  <span className="tabular-nums">{formatMoney(quote.taxCents, quote.currencyCode, locale)}</span>
                </div>
                <div className="flex justify-between sm:col-span-2 pt-2 border-t border-[#EFE8DC] text-base font-bold text-[#1C1917]">
                  <span>{isRtl ? 'برآورد کل' : 'Estimated Total'}</span>
                  <span className="tabular-nums">{formatMoney(quote.totalCents, quote.currencyCode, locale)}</span>
                </div>
              </div>

              <div className="flex items-start gap-2 rounded-xl bg-[#FFFDF9] border border-[#DFD2B8] px-3.5 py-2.5 text-xs text-[#8A6A2F]">
                <Info className="w-4 h-4 shrink-0 mt-0.5" />
                <span>
                  {isRtl
                    ? 'توجه مهم: این استعلام به معنای تایید نهایی نیست. رزرو شما تا پیش از تایید رسمی پذیرش تغییر نخواهد کرد.'
                    : 'Important: This extension is NOT confirmed yet. Your reservation will only be modified after Reception approves your request.'}
                </span>
              </div>
            </div>
          )}

          <label className="block">
            <span className="block text-xs font-medium text-slate-600 mb-1.5">
              {isRtl ? 'یادداشت برای پذیرش (اختیاری)' : 'Note for Front Desk (optional)'}
            </span>
            <textarea
              rows={2}
              value={guestNote}
              onChange={(e) => setGuestNote(e.target.value)}
              placeholder={
                isRtl
                  ? 'مثال: تمایل دارم در همین اتاق بمانم و ساعت خروج دیرتر باشد.'
                  : 'e.g. Would love to keep the same suite if available'
              }
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm focus:border-[#B8924A] focus:outline-none focus:ring-2 focus:ring-[#B8924A]/25"
            />
          </label>

          <Button
            variant="gold"
            loading={submitMutation.isPending}
            disabled={!requestedDate}
            onClick={() => submitMutation.mutate()}
            className="w-full sm:w-auto min-h-[48px] px-8 rounded-xl text-base"
          >
            {isRtl ? 'ارسال درخواست تمدید به پذیرش' : 'Submit Extension Request'}
          </Button>
        </section>

        {/* Live Extension Request History */}
        <aside className="space-y-4">
          <h2 className="font-display text-2xl font-semibold text-[#1C1917]">
            {isRtl ? 'وضعیت درخواست‌های تمدید' : 'Request History'}
          </h2>
          {extQuery.isLoading ? (
            <Skeleton className="h-44 rounded-2xl" />
          ) : extensions.length === 0 ? (
            <EmptyState
              title={isRtl ? 'درخواستی ثبت نشده است' : 'No extension requests yet'}
              description={
                isRtl
                  ? 'درخواست‌های تمدید و پاسخ پذیرش در اینجا نمایش داده می‌شوند.'
                  : 'Your requests and Reception decisions appear here live.'
              }
              icon={<CalendarPlus className="w-6 h-6" />}
            />
          ) : (
            <div className="space-y-3">
              {extensions.map((ext) => {
                const Icon =
                  ext.status === 'APPROVED'
                    ? CheckCircle2
                    : ext.status === 'REJECTED'
                      ? XCircle
                      : Clock;
                return (
                  <div key={ext.id} className={`${LUXURY_CARD} p-4 space-y-2.5`}>
                    <div className="flex items-center justify-between gap-2">
                      <Badge tone={getStatusTone(ext.status)}>
                        <Icon className="w-3 h-3" />
                        {labelEnum(ext.status)}
                      </Badge>
                      <span className="text-[11px] text-[#57534E] tabular-nums">
                        +{ext.additionalNights} {isRtl ? 'شب' : ext.additionalNights === 1 ? 'night' : 'nights'}
                      </span>
                    </div>
                    <p className="text-sm font-semibold text-[#1C1917] tabular-nums">
                      {formatShortDate(ext.currentCheckOutDate, isRtl)} →{' '}
                      {formatShortDate(ext.requestedCheckOutDate, isRtl)}
                    </p>
                    <p className="text-xs font-bold text-[#8A6A2F] tabular-nums">
                      {formatMoney(ext.estimatedTotalCents, 'USD', locale)}
                    </p>
                    {ext.guestNote && (
                      <p className="text-xs text-[#57534E] italic">“{ext.guestNote}”</p>
                    )}
                    {ext.receptionNote && (
                      <p className="text-xs text-[#1C1917] bg-[#F2ECE1] rounded-lg px-3 py-2">
                        <strong>{isRtl ? 'پاسخ پذیرش: ' : 'Reception: '}</strong>
                        {ext.receptionNote}
                      </p>
                    )}
                    <p className="text-[10px] text-[#78716C] tabular-nums">
                      {formatDateTime(ext.createdAt, isRtl)}
                    </p>
                  </div>
                );
              })}
            </div>
          )}
        </aside>
      </div>
    </div>
  );
};
