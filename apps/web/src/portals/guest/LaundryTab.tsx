import React, { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Shirt, Zap, Minus, Plus, Clock, CheckCircle2 } from 'lucide-react';
import { LAUNDRY_STATUS_ORDER, formatMoney } from '@hotel-os/shared';
import { api } from '../../lib/api';
import {
  Badge,
  Button,
  EmptyState,
  ErrorBanner,
  Select,
  Skeleton,
  StatusStepper,
  useToast,
} from '../../design-system/components';
import {
  GuestTabProps,
  LUXURY_CARD,
  formatDateTime,
  getStatusTone,
  labelEnum,
  pickText,
} from './types';

const PICKUP_WINDOWS = [
  { value: 'Within 30 minutes', labelFa: 'ظرف ۳۰ دقیقه آینده' },
  { value: '09:00 – 11:00', labelFa: '۰۹:۰۰ تا ۱۱:۰۰' },
  { value: '12:00 – 14:00', labelFa: '۱۲:۰۰ تا ۱۴:۰۰' },
  { value: '16:00 – 18:00', labelFa: '۱۶:۰۰ تا ۱۸:۰۰' },
  { value: '19:00 – 21:00', labelFa: '۱۹:۰۰ تا ۲۱:۰۰' },
];

export const LaundryTab: React.FC<GuestTabProps> = ({ roomNumber, isRtl }) => {
  const qc = useQueryClient();
  const toast = useToast();
  const locale = isRtl ? 'fa-IR' : 'en-US';

  const [quantities, setQuantities] = useState<Record<string, number>>({});
  const [isExpress, setIsExpress] = useState(false);
  const [pickupWindow, setPickupWindow] = useState(PICKUP_WINDOWS[0].value);
  const [instructions, setInstructions] = useState('');

  const catalogQuery = useQuery({
    queryKey: ['guest-laundry-catalog', roomNumber],
    queryFn: () => api.get(`/api/guest/room/${roomNumber}/laundry/catalog`),
  });

  const ordersQuery = useQuery({
    queryKey: ['guest-laundry', roomNumber],
    queryFn: () => api.get(`/api/guest/room/${roomNumber}/laundry/orders`),
  });

  const services: any[] = catalogQuery.data?.services || [];

  const summary = useMemo(() => {
    let subtotalCents = 0;
    let expressFeeCents = 0;
    let count = 0;
    for (const s of services) {
      const qty = quantities[s.id] || 0;
      if (qty > 0) {
        count += qty;
        subtotalCents += s.priceCents * qty;
        if (isExpress) expressFeeCents += (s.expressFeeCents || 0) * qty;
      }
    }
    const taxCents = Math.round((subtotalCents + expressFeeCents) * 0.1);
    return {
      count,
      subtotalCents,
      expressFeeCents,
      taxCents,
      totalCents: subtotalCents + expressFeeCents + taxCents,
    };
  }, [services, quantities, isExpress]);

  const submitMutation = useMutation({
    mutationFn: () => {
      const items = Object.entries(quantities)
        .filter(([, q]) => q > 0)
        .map(([serviceConfigId, quantity]) => ({ serviceConfigId, quantity }));
      return api.post(`/api/guest/room/${roomNumber}/laundry/orders`, {
        items,
        isExpress,
        pickupWindow,
        specialInstructions: instructions.trim() || undefined,
      });
    },
    onSuccess: (order) => {
      setQuantities({});
      setIsExpress(false);
      setInstructions('');
      qc.invalidateQueries({ queryKey: ['guest-laundry'] });
      qc.invalidateQueries({ queryKey: ['guest-overview'] });
      qc.invalidateQueries({ queryKey: ['guest-folio'] });
      toast.push({
        title: isRtl ? 'درخواست لاندری ثبت شد' : 'Valet Pickup Requested',
        body: `${order.trackingNumber} · ${pickupWindow}`,
        tone: 'success',
      });
    },
    onError: (err: Error) => {
      toast.push({
        title: isRtl ? 'خطا در ثبت درخواست' : 'Could not submit laundry order',
        body: err.message,
        tone: 'error',
      });
    },
  });

  const adjustQty = (id: string, delta: number) => {
    setQuantities((prev) => ({
      ...prev,
      [id]: Math.max(0, Math.min(30, (prev[id] || 0) + delta)),
    }));
  };

  if (catalogQuery.isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-44 rounded-3xl" />
        <Skeleton className="h-72 rounded-2xl" />
      </div>
    );
  }

  if (catalogQuery.isError) {
    return (
      <ErrorBanner
        message={(catalogQuery.error as Error)?.message || (isRtl ? 'خطا در دریافت لیست خدمات' : 'Unable to load laundry catalog.')}
        onRetry={() => catalogQuery.refetch()}
      />
    );
  }

  const orders: any[] = ordersQuery.data || [];

  return (
    <div className="space-y-8">
      {/* Editorial Hero */}
      <section className="relative overflow-hidden rounded-3xl border border-[#DFD5C5] min-h-[190px] flex items-end">
        <img
          src="/images/laundry-valet.jpg"
          alt={isRtl ? 'خدمات لاندری و خشکشویی' : 'Laundry and valet service'}
          className="absolute inset-0 w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#1C1917]/85 via-[#1C1917]/40 to-transparent" />
        <div className="relative z-10 p-6 sm:p-8 text-[#FAF7F2]">
          <p className="text-[11px] font-semibold uppercase tracking-widest text-[#D4AF6A] flex items-center gap-1.5">
            <Shirt className="w-3.5 h-3.5" />
            {isRtl ? 'مراقبت تخصصی از البسه' : 'Garment Care & Pressing'}
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold mt-1">
            {isRtl ? 'لاندری و خشکشویی' : 'Laundry & Valet'}
          </h1>
          <p className="text-sm text-[#E7DFD1] mt-1 max-w-xl">
            {isRtl
              ? 'جمع‌آوری از اتاق، شستشو و اتوکشی تخصصی با پیگیری لحظه‌ای ۹ مرحله‌ای.'
              : 'Door-to-door garment care with live 9-stage status tracking and 4-hour express service.'}
          </p>
        </div>
      </section>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* Garment Catalog */}
        <section className="xl:col-span-2 space-y-4">
          <h2 className="font-display text-2xl font-semibold text-[#1C1917]">
            {isRtl ? 'انتخاب البسه و نوع سرویس' : 'Select Garments & Service'}
          </h2>
          {services.length === 0 ? (
            <EmptyState title={isRtl ? 'خدماتی تعریف نشده است' : 'No laundry services available'} />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {services.map((svc) => {
                const qty = quantities[svc.id] || 0;
                return (
                  <div
                    key={svc.id}
                    className={`${LUXURY_CARD} p-4 flex items-center justify-between gap-3 transition-colors ${
                      qty > 0 ? 'border-[#B8924A] bg-[#F4ECDC]/45' : ''
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[#1C1917] truncate">
                        {pickText(isRtl, svc.nameEn, svc.nameFa)}
                      </p>
                      <div className="flex flex-wrap items-center gap-2 mt-1 text-[11px] text-[#57534E]">
                        <span className="font-medium text-[#8A6A2F]">{labelEnum(svc.serviceType)}</span>
                        <span>·</span>
                        <span className="inline-flex items-center gap-0.5">
                          <Clock className="w-3 h-3" />
                          {svc.turnaroundHours}h
                        </span>
                      </div>
                      <p className="text-sm font-bold text-[#1C1917] mt-1.5 tabular-nums">
                        {formatMoney(svc.priceCents, 'USD', locale)}
                        {isExpress && svc.expressFeeCents > 0 && (
                          <span className="text-[11px] font-medium text-amber-800 ms-1.5">
                            +{formatMoney(svc.expressFeeCents, 'USD', locale)}
                          </span>
                        )}
                      </p>
                    </div>
                    <div className="inline-flex items-center gap-2 rounded-xl border border-[#DFD5C5] bg-white p-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => adjustQty(svc.id, -1)}
                        className="w-10 h-10 rounded-lg flex items-center justify-center hover:bg-[#F2ECE1] cursor-pointer disabled:opacity-35"
                        disabled={qty === 0}
                        aria-label="Decrease quantity"
                      >
                        <Minus className="w-4 h-4" />
                      </button>
                      <span className="w-6 text-center text-sm font-bold tabular-nums">{qty}</span>
                      <button
                        type="button"
                        onClick={() => adjustQty(svc.id, 1)}
                        className="w-10 h-10 rounded-lg flex items-center justify-center hover:bg-[#F2ECE1] cursor-pointer"
                        aria-label="Increase quantity"
                      >
                        <Plus className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Order Configurator Summary */}
        <aside className={`${LUXURY_CARD} p-5 h-fit space-y-5 xl:sticky xl:top-24`}>
          <h3 className="font-display text-2xl font-semibold text-[#1C1917]">
            {isRtl ? 'تنظیمات جمع‌آوری' : 'Pickup Summary'}
          </h3>

          {/* Express 4-hr Toggle */}
          <button
            type="button"
            onClick={() => setIsExpress((v) => !v)}
            className={`w-full rounded-xl border p-3.5 text-start flex items-center justify-between gap-3 transition-all cursor-pointer min-h-[56px] ${
              isExpress
                ? 'border-[#B8924A] bg-[#F4ECDC] text-[#1C1917]'
                : 'border-[#DFD5C5] bg-[#FAF7F2] text-[#57534E]'
            }`}
          >
            <div className="flex items-center gap-2.5">
              <Zap className={`w-5 h-5 ${isExpress ? 'text-[#B8924A]' : 'text-[#78716C]'}`} />
              <div>
                <p className="text-sm font-semibold text-[#1C1917]">
                  {isRtl ? 'سرویس اکسپرس ۴ ساعته' : 'Express 4-Hour Service'}
                </p>
                <p className="text-[11px] text-[#57534E]">
                  {isRtl ? 'اولویت پردازش و تحویل فوری' : 'Priority wash, press & return'}
                </p>
              </div>
            </div>
            <div
              className={`w-11 h-6 rounded-full p-0.5 transition-colors flex items-center ${
                isExpress ? 'bg-[#B8924A] justify-end' : 'bg-stone-300 justify-start'
              }`}
            >
              <span className="w-5 h-5 rounded-full bg-white shadow-xs" />
            </div>
          </button>

          <Select
            label={isRtl ? 'بازه زمانی تحویل از اتاق' : 'Pickup Window'}
            value={pickupWindow}
            onChange={(e) => setPickupWindow(e.target.value)}
            className="min-h-[44px]"
          >
            {PICKUP_WINDOWS.map((w) => (
              <option key={w.value} value={w.value}>
                {isRtl ? w.labelFa : w.value}
              </option>
            ))}
          </Select>

          <label className="block">
            <span className="block text-xs font-medium text-slate-600 mb-1.5">
              {isRtl ? 'توضیحات پارچه و لکه' : 'Care Instructions (optional)'}
            </span>
            <textarea
              rows={2}
              value={instructions}
              onChange={(e) => setInstructions(e.target.value)}
              placeholder={isRtl ? 'مثال: چوب‌لباسی، نشاسته سبک...' : 'e.g. Light starch on collar, on hangers'}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-[#B8924A] focus:outline-none focus:ring-2 focus:ring-[#B8924A]/25"
            />
          </label>

          <div className="border-t border-[#EFE8DC] pt-3 space-y-1.5 text-sm">
            <div className="flex justify-between text-[#57534E]">
              <span>
                {isRtl ? 'تعداد البسه' : 'Items Selected'}
              </span>
              <span className="font-semibold text-[#1C1917] tabular-nums">{summary.count}</span>
            </div>
            <div className="flex justify-between text-[#57534E]">
              <span>{isRtl ? 'جمع جزء' : 'Subtotal'}</span>
              <span className="tabular-nums">{formatMoney(summary.subtotalCents, 'USD', locale)}</span>
            </div>
            {isExpress && (
              <div className="flex justify-between text-amber-800">
                <span>{isRtl ? 'هزینه اکسپرس' : 'Express Surcharge'}</span>
                <span className="tabular-nums">{formatMoney(summary.expressFeeCents, 'USD', locale)}</span>
              </div>
            )}
            <div className="flex justify-between text-[#57534E]">
              <span>{isRtl ? 'مالیات (۱۰٪)' : 'Tax (10%)'}</span>
              <span className="tabular-nums">{formatMoney(summary.taxCents, 'USD', locale)}</span>
            </div>
            <div className="flex justify-between text-base font-bold text-[#1C1917] pt-2 border-t border-[#EFE8DC]">
              <span>{isRtl ? 'جمع کل تخمینی' : 'Estimated Total'}</span>
              <span className="tabular-nums">{formatMoney(summary.totalCents, 'USD', locale)}</span>
            </div>
          </div>

          <Button
            variant="gold"
            className="w-full min-h-[48px] rounded-xl text-base"
            disabled={summary.count === 0}
            loading={submitMutation.isPending}
            onClick={() => submitMutation.mutate()}
          >
            {isRtl ? 'درخواست جمع‌آوری لباس' : 'Request Laundry Pickup'}
          </Button>
        </aside>
      </div>

      {/* Live 9-Stage Order Tracking */}
      <section className="space-y-4">
        <h2 className="font-display text-2xl font-semibold text-[#1C1917]">
          {isRtl ? 'پیگیری لحظه‌ای سفارش‌های لاندری' : 'Live 9-Stage Garment Tracking'}
        </h2>
        {ordersQuery.isLoading ? (
          <Skeleton className="h-44 rounded-2xl" />
        ) : orders.length === 0 ? (
          <EmptyState
            title={isRtl ? 'سفارش لاندری فعالی ندارید' : 'No laundry orders yet'}
            description={
              isRtl
                ? 'لباس‌های مورد نظر را از فهرست بالا انتخاب کنید.'
                : 'Select garments above to schedule valet pickup.'
            }
            icon={<Shirt className="w-6 h-6" />}
          />
        ) : (
          <div className="space-y-4">
            {orders.map((order) => (
              <div key={order.id} className={`${LUXURY_CARD} p-5 space-y-4`}>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-sm font-bold text-[#1C1917]">
                        {order.trackingNumber}
                      </span>
                      <Badge tone={getStatusTone(order.status)}>{labelEnum(order.status)}</Badge>
                      {order.isExpress && (
                        <Badge tone="warning">
                          <Zap className="w-3 h-3" />
                          {isRtl ? 'اکسپرس' : 'Express'}
                        </Badge>
                      )}
                    </div>
                    <p className="text-xs text-[#57534E] mt-1">
                      {isRtl ? 'بازه تحویل: ' : 'Pickup: '}
                      {order.pickupWindow || '—'} ·{' '}
                      {isRtl ? 'آماده‌سازی تخمینی: ' : 'Est. Ready: '}
                      {formatDateTime(order.estimatedReadyAt, isRtl)}
                    </p>
                  </div>
                  <div className="text-end">
                    <p className="text-base font-bold text-[#1C1917] tabular-nums">
                      {formatMoney(order.totalCents, 'USD', locale)}
                    </p>
                    <p className="text-[11px] text-[#57534E] inline-flex items-center gap-1">
                      <CheckCircle2 className="w-3 h-3 text-[#4A6150]" />
                      {labelEnum(order.folioStatus)}
                    </p>
                  </div>
                </div>

                {order.status !== 'CANCELLED' && (
                  <div className="rounded-xl bg-[#FAF7F2] border border-[#EFE8DC] p-3">
                    <StatusStepper
                      steps={LAUNDRY_STATUS_ORDER}
                      current={order.status}
                      accentColor="#0F766E"
                    />
                  </div>
                )}

                <div className="flex flex-wrap gap-2">
                  {(order.items || []).map((line: any) => (
                    <span
                      key={line.id}
                      className="rounded-lg bg-[#F2ECE1] border border-[#E7DFD1] px-3 py-1.5 text-xs text-[#1C1917]"
                    >
                      <strong>{line.quantity}×</strong>{' '}
                      {pickText(isRtl, line.garmentLabelEn, line.garmentLabelFa)}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
