import React from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  Receipt,
  CreditCard,
  Clock,
  CheckCircle2,
  Landmark,
  ShieldCheck,
} from 'lucide-react';
import { formatMoney } from '@hotel-os/shared';
import { api } from '../../lib/api';
import {
  AnimatedCounter,
  Badge,
  EmptyState,
  ErrorBanner,
  Skeleton,
} from '../../design-system/components';
import {
  GuestTabProps,
  LUXURY_CARD,
  formatDateTime,
  formatShortDate,
  labelEnum,
} from './types';

export const FolioTab: React.FC<GuestTabProps> = ({ roomNumber, isRtl }) => {
  const locale = isRtl ? 'fa-IR' : 'en-US';

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['guest-folio', roomNumber],
    queryFn: () => api.get(`/api/guest/room/${roomNumber}/folio`),
  });

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <Skeleton key={i} className="h-28 rounded-2xl" />
          ))}
        </div>
        <Skeleton className="h-64 rounded-2xl" />
      </div>
    );
  }

  if (isError || !data) {
    return (
      <ErrorBanner
        message={(error as Error)?.message || 'Unable to load suite folio'}
        onRetry={() => refetch()}
      />
    );
  }

  const { folio, stay, totals, pendingEntries = [], postedEntries = [], payments = [] } = data;
  const currency = folio?.currencyCode || 'USD';
  const totalTaxAll = (totals?.totalTaxCents || 0) + (totals?.totalServiceChargeCents || 0);

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-widest text-[#8A6A2F] flex items-center gap-1.5">
            <Receipt className="w-3.5 h-3.5" />
            {folio?.folioNumber} · {stay?.confirmationCode}
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#1C1917] mt-0.5">
            {isRtl ? 'صورت‌حساب و فولیو من' : 'My Bill & Folio'}
          </h1>
          <p className="text-sm text-[#57534E] mt-1">
            {stay?.roomTypeName} · {formatShortDate(stay?.checkInAt, isRtl)} –{' '}
            {formatShortDate(stay?.expectedCheckOutAt, isRtl)}
          </p>
        </div>
        <Badge tone="gold" className="self-start sm:self-auto px-3 py-1.5 text-xs">
          <ShieldCheck className="w-3.5 h-3.5" />
          {labelEnum(folio?.status)}
        </Badge>
      </div>

      {/* Prominent Summary Cards */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl bg-[#1C1917] text-[#FAF7F2] p-5 border border-[#322C27] shadow-md">
          <p className="text-[11px] uppercase tracking-wider text-[#D4AF6A] font-semibold">
            {isRtl ? 'مانده نهایی‌شده' : 'Finalized Balance'}
          </p>
          <p className="font-display text-3xl font-semibold mt-2 tabular-nums">
            <AnimatedCounter
              value={(totals?.balanceDueCents ?? 0) / 100}
              prefix={currency === 'USD' ? '$' : ''}
              suffix={currency !== 'USD' ? ` ${currency}` : ''}
              decimals={2}
            />
          </p>
          <p className="text-[11px] text-[#CFC3B0] mt-1 tabular-nums">
            {isRtl ? 'تخمینی با موارد در انتظار: ' : 'Projected: '}
            {formatMoney(totals?.projectedBalanceCents ?? 0, currency, locale)}
          </p>
        </div>

        <div className={`${LUXURY_CARD} p-5`}>
          <p className="text-[11px] uppercase tracking-wider text-amber-800 font-semibold flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5" />
            {isRtl ? 'هزینه‌های در انتظار' : 'Pending Charges'}
          </p>
          <p className="font-display text-3xl font-semibold text-[#1C1917] mt-2 tabular-nums">
            {formatMoney(totals?.pendingChargesCents ?? 0, currency, locale)}
          </p>
          <p className="text-[11px] text-[#57534E] mt-1">
            {isRtl
              ? `${pendingEntries.length} تراکنش در حال بررسی`
              : `${pendingEntries.length} awaiting final posting`}
          </p>
        </div>

        <div className={`${LUXURY_CARD} p-5`}>
          <p className="text-[11px] uppercase tracking-wider text-[#4A6150] font-semibold flex items-center gap-1.5">
            <CreditCard className="w-3.5 h-3.5" />
            {isRtl ? 'پرداخت‌های انجام‌شده' : 'Payments'}
          </p>
          <p className="font-display text-3xl font-semibold text-[#4A6150] mt-2 tabular-nums">
            {formatMoney(totals?.paymentsCents ?? 0, currency, locale)}
          </p>
          <p className="text-[11px] text-[#57534E] mt-1">
            {isRtl ? `${payments.length} پرداخت ثبت‌شده` : `${payments.length} recorded payment(s)`}
          </p>
        </div>

        <div className={`${LUXURY_CARD} p-5`}>
          <p className="text-[11px] uppercase tracking-wider text-[#8A6A2F] font-semibold flex items-center gap-1.5">
            <Landmark className="w-3.5 h-3.5" />
            {isRtl ? 'مالیات و حق سرویس' : 'Taxes & Fees'}
          </p>
          <p className="font-display text-3xl font-semibold text-[#1C1917] mt-2 tabular-nums">
            {formatMoney(totalTaxAll, currency, locale)}
          </p>
          <p className="text-[11px] text-[#57534E] mt-1 tabular-nums">
            {isRtl ? 'مالیات: ' : 'Tax: '}
            {formatMoney(totals?.totalTaxCents ?? 0, currency, locale)}
          </p>
        </div>
      </section>

      {/* Pending Transactions Table */}
      <section className={`${LUXURY_CARD} overflow-hidden`}>
        <div className="px-5 py-4 border-b border-[#EFE8DC] bg-amber-50/60 flex items-center justify-between">
          <h2 className="text-base font-semibold text-[#1C1917] flex items-center gap-2">
            <Clock className="w-4 h-4 text-amber-700" />
            {isRtl ? 'تراکنش‌های در انتظار نهایی‌شدن' : 'Pending Transactions'}
          </h2>
          <Badge tone="warning">{pendingEntries.length}</Badge>
        </div>
        {pendingEntries.length === 0 ? (
          <div className="p-6 text-center text-sm text-[#57534E]">
            {isRtl
              ? 'در حال حاضر هیچ هزینه در انتظاری وجود ندارد.'
              : 'No pending holds or unposted charges at the moment.'}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-start">
              <thead className="bg-[#FAF7F2] text-[#57534E] text-xs uppercase tracking-wider">
                <tr>
                  <th className="px-5 py-3 text-start font-semibold">{isRtl ? 'تاریخ' : 'Date'}</th>
                  <th className="px-5 py-3 text-start font-semibold">{isRtl ? 'شرح' : 'Description'}</th>
                  <th className="px-5 py-3 text-start font-semibold">{isRtl ? 'بخش' : 'Department'}</th>
                  <th className="px-5 py-3 text-end font-semibold">{isRtl ? 'مبلغ کل' : 'Amount'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EFE8DC]">
                {pendingEntries.map((e: any) => (
                  <tr key={e.id} className="hover:bg-[#FAF7F2]/60">
                    <td className="px-5 py-3.5 text-xs text-[#57534E] whitespace-nowrap tabular-nums">
                      {formatDateTime(e.createdAt, isRtl)}
                    </td>
                    <td className="px-5 py-3.5 font-medium text-[#1C1917]">{e.description}</td>
                    <td className="px-5 py-3.5">
                      <Badge tone="neutral">{labelEnum(e.departmentCode)}</Badge>
                    </td>
                    <td className="px-5 py-3.5 text-end font-semibold text-amber-900 tabular-nums whitespace-nowrap">
                      {formatMoney(e.totalCents, currency, locale)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Finalized Ledger Table */}
      <section className={`${LUXURY_CARD} overflow-hidden`}>
        <div className="px-5 py-4 border-b border-[#EFE8DC] bg-[#F4ECDC]/45 flex items-center justify-between">
          <h2 className="text-base font-semibold text-[#1C1917] flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-[#4A6150]" />
            {isRtl ? 'دفترکل نهایی‌شده (Posted Ledger)' : 'Finalized Ledger'}
          </h2>
          <Badge tone="success">{postedEntries.length}</Badge>
        </div>
        {postedEntries.length === 0 ? (
          <div className="p-6">
            <EmptyState
              title={isRtl ? 'تراکنش نهایی‌شده‌ای ثبت نشده' : 'No finalized charges yet'}
              icon={<Receipt className="w-5 h-5" />}
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-start">
              <thead className="bg-[#FAF7F2] text-[#57534E] text-xs uppercase tracking-wider">
                <tr>
                  <th className="px-5 py-3 text-start font-semibold">{isRtl ? 'تاریخ ثبت' : 'Posted'}</th>
                  <th className="px-5 py-3 text-start font-semibold">{isRtl ? 'شرح' : 'Description'}</th>
                  <th className="px-5 py-3 text-start font-semibold">{isRtl ? 'نوع' : 'Type'}</th>
                  <th className="px-5 py-3 text-end font-semibold">{isRtl ? 'مالیات' : 'Tax'}</th>
                  <th className="px-5 py-3 text-end font-semibold">{isRtl ? 'مبلغ' : 'Total'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EFE8DC]">
                {postedEntries.map((e: any) => {
                  const isCredit = e.totalCents < 0;
                  return (
                    <tr key={e.id} className="hover:bg-[#FAF7F2]/60">
                      <td className="px-5 py-3.5 text-xs text-[#57534E] whitespace-nowrap tabular-nums">
                        {formatDateTime(e.postedAt || e.createdAt, isRtl)}
                      </td>
                      <td className="px-5 py-3.5 font-medium text-[#1C1917]">{e.description}</td>
                      <td className="px-5 py-3.5">
                        <Badge tone={isCredit ? 'success' : 'neutral'}>{labelEnum(e.type)}</Badge>
                      </td>
                      <td className="px-5 py-3.5 text-end text-xs text-[#57534E] tabular-nums whitespace-nowrap">
                        {e.taxCents > 0 ? formatMoney(e.taxCents, currency, locale) : '—'}
                      </td>
                      <td
                        className={`px-5 py-3.5 text-end font-semibold tabular-nums whitespace-nowrap ${
                          isCredit ? 'text-emerald-700' : 'text-[#1C1917]'
                        }`}
                      >
                        {formatMoney(e.totalCents, currency, locale)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <p className="text-xs text-center text-[#57534E]">
        {isRtl
          ? 'برای تسویه یا دریافت فاکتور رسمی می‌توانید در هر لحظه به پذیرش مراجعه کرده یا در بخش پیام‌ها درخواست خود را ارسال کنید.'
          : 'For split folios, corporate invoicing, or early settlement, please contact our Front Desk via Messages.'}
      </p>
    </div>
  );
};
