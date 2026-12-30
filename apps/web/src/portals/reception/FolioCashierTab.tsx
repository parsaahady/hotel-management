import React, { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  Receipt,
  Plus,
  Percent,
  CreditCard,
  Printer,
  Clock,
  CheckCircle2,
  ShieldCheck,
  Building2,
} from 'lucide-react';
import { formatMoney, FolioEntryType, PaymentMethod } from '@hotel-os/shared';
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
import { RoomsResponse, FolioSummaryDto, formatDateTime, formatShortDate } from './types';

interface FolioCashierTabProps {
  isFa: boolean;
  initialStayId?: string | null;
}

export const FolioCashierTab: React.FC<FolioCashierTabProps> = ({ isFa, initialStayId }) => {
  const queryClient = useQueryClient();
  const toast = useToast();

  const [selectedStayId, setSelectedStayId] = useState<string>(initialStayId || '');
  const [chargeOpen, setChargeOpen] = useState(false);
  const [adjustOpen, setAdjustOpen] = useState(false);
  const [payOpen, setPayOpen] = useState(false);
  const [invoiceOpen, setInvoiceOpen] = useState(false);

  // Charge form
  const [chargeDesc, setChargeDesc] = useState('');
  const [chargeAmount, setChargeAmount] = useState('45.00');
  const [chargeType, setChargeType] = useState<string>(FolioEntryType.ADJUSTMENT);
  const [chargeApplyTax, setChargeApplyTax] = useState(true);

  // Adjustment form
  const [adjAmount, setAdjAmount] = useState('-25.00');
  const [adjReason, setAdjReason] = useState('');

  // Payment form
  const [payAmount, setPayAmount] = useState('');
  const [payMethod, setPayMethod] = useState<string>(PaymentMethod.SIMULATED_GATEWAY);
  const [payNote, setPayNote] = useState('Front desk checkout settlement (SIMULATED)');

  useEffect(() => {
    if (initialStayId) setSelectedStayId(initialStayId);
  }, [initialStayId]);

  const occupiedQuery = useQuery<RoomsResponse>({
    queryKey: ['rooms', 'occupied-stays'],
    queryFn: () => api.get('/api/rooms?occupancy=OCCUPIED'),
  });

  const activeRoomsWithStays = (occupiedQuery.data?.rooms ?? []).filter(
    (r) => r.stays && r.stays.length > 0,
  );

  // Auto-select Room 1208 or first occupied room
  useEffect(() => {
    if (!selectedStayId && activeRoomsWithStays.length > 0) {
      const r1208 = activeRoomsWithStays.find((r) => r.roomNumber === '1208');
      setSelectedStayId((r1208 ?? activeRoomsWithStays[0]).stays![0].id);
    }
  }, [selectedStayId, activeRoomsWithStays]);

  const folioQuery = useQuery<FolioSummaryDto>({
    queryKey: ['folio', selectedStayId],
    queryFn: () => api.get(`/api/folio/${selectedStayId}`),
    enabled: Boolean(selectedStayId),
  });

  const invoiceQuery = useQuery<FolioSummaryDto>({
    queryKey: ['folio', 'invoice', selectedStayId],
    queryFn: () => api.get(`/api/folio/${selectedStayId}/invoice`),
    enabled: Boolean(selectedStayId) && invoiceOpen,
  });

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ['folio'] });
    queryClient.invalidateQueries({ queryKey: ['rooms'] });
  };

  const chargeMutation = useMutation({
    mutationFn: () =>
      api.post(`/api/folio/${selectedStayId}/charges`, {
        description: chargeDesc.trim() || 'Manual front-desk charge',
        amountCents: Math.round(parseFloat(chargeAmount) * 100),
        type: chargeType,
        applyTaxes: chargeApplyTax,
      }, `manual:${selectedStayId}:${Date.now()}`),
    onSuccess: () => {
      setChargeOpen(false);
      setChargeDesc('');
      invalidate();
      toast.push({ title: isFa ? 'شارژ دستی در فولیو ثبت شد' : 'Manual charge posted', tone: 'success' });
    },
    onError: (err: any) => toast.push({ title: 'Error', body: err.message, tone: 'error' }),
  });

  const adjustMutation = useMutation({
    mutationFn: () =>
      api.post(`/api/folio/${selectedStayId}/adjustments`, {
        amountCents: Math.round(parseFloat(adjAmount) * 100),
        reason: adjReason.trim(),
      }),
    onSuccess: () => {
      setAdjustOpen(false);
      setAdjReason('');
      invalidate();
      toast.push({ title: isFa ? 'تعدیل/تخفیف ثبت شد' : 'Adjustment posted', tone: 'success' });
    },
    onError: (err: any) => toast.push({ title: 'Error', body: err.message, tone: 'error' }),
  });

  const payMutation = useMutation({
    mutationFn: () =>
      api.post(`/api/folio/${selectedStayId}/payments`, {
        amountCents: Math.round(parseFloat(payAmount) * 100),
        method: payMethod,
        note: payNote,
      }),
    onSuccess: (res) => {
      setPayOpen(false);
      invalidate();
      toast.push({
        title: isFa ? 'پرداخت شبیه‌سازی‌شده ثبت شد' : 'Simulated payment captured',
        body: res.payment?.providerRef,
        tone: 'success',
      });
    },
    onError: (err: any) => toast.push({ title: 'Error', body: err.message, tone: 'error' }),
  });

  const folio = folioQuery.data;

  return (
    <div className="space-y-4">
      {/* Room Stay Picker */}
      <div className="rounded-xl border border-slate-200 bg-white p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 flex-1 min-w-[260px]">
          <div className="w-10 h-10 rounded-lg bg-[#0F172A] text-white flex items-center justify-center shrink-0">
            <Receipt className="w-5 h-5" />
          </div>
          <div className="flex-1 max-w-md">
            <Select
              label={isFa ? 'انتخاب اقامت فعال (اتاق اشغال)' : 'Select Active Occupied Room Stay'}
              value={selectedStayId}
              onChange={(e) => setSelectedStayId(e.target.value)}
            >
              {activeRoomsWithStays.map((r) => (
                <option key={r.id} value={r.stays![0].id}>
                  Room {r.roomNumber} — {r.stays![0].guest.fullName} ({r.stays![0].reservation.confirmationCode})
                </option>
              ))}
            </Select>
          </div>
        </div>

        {folio && (
          <div className="flex flex-wrap items-center gap-2">
            <Button size="sm" variant="outline" onClick={() => setChargeOpen(true)}>
              <Plus className="w-4 h-4" />
              {isFa ? 'شارژ دستی' : 'Add Charge'}
            </Button>
            <Button size="sm" variant="outline" onClick={() => setAdjustOpen(true)}>
              <Percent className="w-4 h-4" />
              {isFa ? 'تعدیل / تخفیف' : 'Adjustment'}
            </Button>
            <Button
              size="sm"
              className="bg-emerald-600 hover:bg-emerald-700 text-white"
              onClick={() => {
                setPayAmount(
                  Math.max(0, folio.totals.balanceDueCents / 100).toFixed(2),
                );
                setPayOpen(true);
              }}
            >
              <CreditCard className="w-4 h-4" />
              {isFa ? 'دریافت پرداخت (شبیه‌سازی)' : 'Simulated Payment'}
            </Button>
            <Button
              size="sm"
              className="bg-[#0F172A] hover:bg-slate-800 text-white"
              onClick={() => setInvoiceOpen(true)}
            >
              <Printer className="w-4 h-4" />
              {isFa ? 'صورت‌حساب چاپی' : 'Invoice'}
            </Button>
          </div>
        )}
      </div>

      {occupiedQuery.isLoading || folioQuery.isLoading ? (
        <div className="space-y-3">
          <Skeleton className="h-24" />
          <Skeleton className="h-64" />
        </div>
      ) : folioQuery.isError ? (
        <ErrorBanner
          message={(folioQuery.error as Error)?.message || 'Failed to load folio'}
          onRetry={() => folioQuery.refetch()}
        />
      ) : !folio ? (
        <EmptyState
          title={isFa ? 'اقامت فعالی انتخاب نشده است' : 'No occupied room selected'}
          description={isFa ? 'یک اتاق اشغال را برای مدیریت فولیو انتخاب کنید.' : 'Choose an active stay to inspect ledger entries.'}
        />
      ) : (
        <>
          {/* Totals KPI Grid */}
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-2.5">
            {[
              { label: isFa ? 'شارژهای قطعی' : 'Posted Charges', val: folio.totals.postedChargesCents, cls: 'text-slate-900 bg-white' },
              { label: isFa ? 'در انتظار تأیید' : 'Pending Orders', val: folio.totals.pendingChargesCents, cls: 'text-amber-800 bg-amber-50 border-amber-200' },
              { label: isFa ? 'تخفیف / تعدیل' : 'Credits / Adj', val: -folio.totals.creditsAndAdjustmentsCents, cls: 'text-teal-800 bg-teal-50 border-teal-200' },
              { label: isFa ? 'پرداخت‌ها' : 'Payments', val: -folio.totals.paymentsCents, cls: 'text-emerald-800 bg-emerald-50 border-emerald-200' },
              { label: isFa ? 'مانده قطعی' : 'Balance Due', val: folio.totals.balanceDueCents, cls: 'text-[#1D4ED8] bg-blue-50 border-blue-200 font-extrabold' },
              { label: isFa ? 'مانده با پیش‌فاکتور' : 'Projected Bal.', val: folio.totals.projectedBalanceCents, cls: 'text-white bg-[#0F172A] border-[#0F172A]' },
            ].map((k) => (
              <div key={k.label} className={cn('rounded-xl border border-slate-200 p-3', k.cls)}>
                <div className="text-[10px] font-semibold uppercase tracking-wide opacity-75">{k.label}</div>
                <div className="text-lg font-bold tabular-nums mt-1">
                  {formatMoney(k.val, folio.folio.currencyCode)}
                </div>
              </div>
            ))}
          </div>

          {/* Pending Entries */}
          {folio.pendingEntries.length > 0 && (
            <section className="rounded-xl border border-amber-200 bg-amber-50/40 overflow-hidden">
              <div className="px-4 py-2.5 bg-amber-50 border-b border-amber-200 flex items-center gap-2 text-xs font-bold text-amber-900">
                <Clock className="w-4 h-4" />
                {isFa ? 'اقلام در انتظار قطعی‌شدن (سفارش‌های باز)' : 'Pending Ledger Entries (Open Orders)'}
                <Badge tone="warning">{folio.pendingEntries.length}</Badge>
              </div>
              <div className="divide-y divide-amber-100">
                {folio.pendingEntries.map((e) => (
                  <div key={e.id} className="px-4 py-2.5 flex items-center justify-between gap-3 text-sm bg-white/80">
                    <div>
                      <div className="font-medium text-slate-900">{e.description}</div>
                      <div className="text-[11px] text-slate-500">
                        {e.departmentCode} · {formatDateTime(e.createdAt)}
                      </div>
                    </div>
                    <div className="text-end">
                      <div className="font-bold text-amber-900 tabular-nums">{formatMoney(e.totalCents)}</div>
                      <Badge tone="warning">PENDING</Badge>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Finalized Ledger Table */}
          <section className="rounded-xl border border-slate-200 bg-white overflow-hidden shadow-2xs">
            <div className="px-5 py-3.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                <h3 className="text-sm font-bold text-slate-900">
                  {isFa ? 'دفتر کل قطعی (Posted Ledger)' : 'Finalized Folio Ledger'}
                </h3>
                <span className="font-mono text-xs text-slate-500">{folio.folio.folioNumber}</span>
              </div>
              <div className="text-xs text-slate-500">
                {folio.stay.guestName} · {folio.stay.roomTypeName} · {formatShortDate(folio.stay.checkInAt)} → {formatShortDate(folio.stay.expectedCheckOutAt)}
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-slate-50 border-b border-slate-200 text-[11px] uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="py-2.5 px-4 text-start font-semibold">{isFa ? 'تاریخ' : 'Date'}</th>
                    <th className="py-2.5 px-4 text-start font-semibold">{isFa ? 'شرح قلم' : 'Description'}</th>
                    <th className="py-2.5 px-4 text-start font-semibold">{isFa ? 'بخش' : 'Dept'}</th>
                    <th className="py-2.5 px-4 text-end font-semibold">{isFa ? 'پایه' : 'Subtotal'}</th>
                    <th className="py-2.5 px-4 text-end font-semibold">{isFa ? 'مالیات/سرویس' : 'Tax/Svc'}</th>
                    <th className="py-2.5 px-4 text-end font-semibold">{isFa ? 'مبلغ کل' : 'Total'}</th>
                    <th className="py-2.5 px-4 text-start font-semibold">{isFa ? 'وضعیت' : 'Status'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {folio.entries.filter((e) => e.status !== 'PENDING').map((e) => (
                    <tr
                      key={e.id}
                      className={cn(
                        'hover:bg-slate-50/70',
                        e.status === 'VOIDED' && 'opacity-50 line-through',
                      )}
                    >
                      <td className="py-2.5 px-4 text-xs text-slate-500 whitespace-nowrap tabular-nums">
                        {formatDateTime(e.createdAt)}
                      </td>
                      <td className="py-2.5 px-4 font-medium text-slate-900">
                        {e.description}
                        <div className="text-[10px] text-slate-400 font-mono">{e.type}</div>
                      </td>
                      <td className="py-2.5 px-4">
                        <Badge tone="neutral">{e.departmentCode}</Badge>
                      </td>
                      <td className="py-2.5 px-4 text-end text-xs tabular-nums text-slate-700">
                        {formatMoney(e.amountCents)}
                      </td>
                      <td className="py-2.5 px-4 text-end text-xs tabular-nums text-slate-500">
                        {formatMoney(e.taxCents + e.serviceChargeCents)}
                      </td>
                      <td
                        className={cn(
                          'py-2.5 px-4 text-end font-bold tabular-nums',
                          e.totalCents < 0 ? 'text-emerald-700' : 'text-slate-900',
                        )}
                      >
                        {formatMoney(e.totalCents)}
                      </td>
                      <td className="py-2.5 px-4">
                        <Badge tone={e.status === 'POSTED' ? 'success' : 'danger'}>{e.status}</Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* Payments History */}
          {folio.payments.length > 0 && (
            <section className="rounded-xl border border-slate-200 bg-white overflow-hidden">
              <div className="px-5 py-3 border-b border-slate-200 flex items-center gap-2 text-sm font-bold text-slate-900">
                <CreditCard className="w-4 h-4 text-emerald-600" />
                {isFa ? 'پرداخت‌های ثبت‌شده' : 'Captured Payments'}
              </div>
              <div className="divide-y divide-slate-100">
                {folio.payments.map((p) => (
                  <div key={p.id} className="px-5 py-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div>
                      <div className="font-semibold text-slate-900 flex items-center gap-2">
                        {p.method} {p.maskedCard && <span className="font-mono text-slate-500">{p.maskedCard}</span>}
                        {p.isSimulated && <Badge tone="indigo">SIMULATED</Badge>}
                      </div>
                      <div className="text-slate-500 mt-0.5">
                        Ref: <span className="font-mono">{p.providerRef}</span> · {formatDateTime(p.createdAt)}
                      </div>
                    </div>
                    <div className="font-bold text-emerald-700 text-sm tabular-nums">
                      -{formatMoney(p.amountCents)}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}
        </>
      )}

      {/* Manual Charge Modal */}
      <Modal
        open={chargeOpen}
        onClose={() => setChargeOpen(false)}
        title={isFa ? 'ثبت شارژ دستی در فولیو' : 'Add Manual Charge'}
        size="sm"
      >
        <form
          className="space-y-3.5"
          onSubmit={(e) => {
            e.preventDefault();
            chargeMutation.mutate();
          }}
        >
          <Input
            label={isFa ? 'شرح شارژ' : 'Description'}
            required
            placeholder="e.g. Minibar Premium Selection"
            value={chargeDesc}
            onChange={(e) => setChargeDesc(e.target.value)}
          />
          <div className="grid grid-cols-2 gap-3">
            <Input
              label={isFa ? 'مبلغ (USD)' : 'Amount (USD)'}
              type="number"
              step="0.01"
              min="0.01"
              required
              value={chargeAmount}
              onChange={(e) => setChargeAmount(e.target.value)}
            />
            <Select label={isFa ? 'نوع قلم' : 'Charge Type'} value={chargeType} onChange={(e) => setChargeType(e.target.value)}>
              <option value="ADJUSTMENT">Misc / Charge</option>
              <option value="ROOM_CHARGE">Room Charge</option>
              <option value="RESTAURANT">Restaurant</option>
              <option value="SPA">Spa & Wellness</option>
              <option value="CONCIERGE">Concierge</option>
            </Select>
          </div>
          <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={chargeApplyTax}
              onChange={(e) => setChargeApplyTax(e.target.checked)}
              className="rounded border-slate-300"
            />
            {isFa ? 'اعمال خودکار مالیات هتل (۱۰٪)' : 'Apply hotel tax automatically (10%)'}
          </label>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="ghost" onClick={() => setChargeOpen(false)}>
              {isFa ? 'انصراف' : 'Cancel'}
            </Button>
            <Button type="submit" loading={chargeMutation.isPending} className="bg-[#2563EB] hover:bg-[#1D4ED8] text-white">
              {isFa ? 'ثبت شارژ' : 'Post Charge'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Adjustment / Discount Modal */}
      <Modal
        open={adjustOpen}
        onClose={() => setAdjustOpen(false)}
        title={isFa ? 'ثبت تعدیل یا تخفیف' : 'Add Adjustment / Discount'}
        subtitle={isFa ? 'برای تخفیف مبلغ منفی (مثلاً -25.00) وارد کنید.' : 'Enter negative amount (e.g. -25.00) for a discount/credit.'}
        size="sm"
      >
        <form
          className="space-y-3.5"
          onSubmit={(e) => {
            e.preventDefault();
            adjustMutation.mutate();
          }}
        >
          <Input
            label={isFa ? 'مبلغ تعدیل (USD)' : 'Adjustment Amount (USD)'}
            type="number"
            step="0.01"
            required
            value={adjAmount}
            onChange={(e) => setAdjAmount(e.target.value)}
          />
          <Input
            label={isFa ? 'دلیل تعدیل (الزامی)' : 'Reason (required for audit log)'}
            required
            placeholder="e.g. Late arrival courtesy discount"
            value={adjReason}
            onChange={(e) => setAdjReason(e.target.value)}
          />
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="ghost" onClick={() => setAdjustOpen(false)}>
              {isFa ? 'انصراف' : 'Cancel'}
            </Button>
            <Button type="submit" loading={adjustMutation.isPending} className="bg-[#0F172A] text-white">
              {isFa ? 'ثبت تعدیل' : 'Post Adjustment'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Simulated Payment Modal */}
      <Modal
        open={payOpen}
        onClose={() => setPayOpen(false)}
        title={isFa ? 'دریافت پرداخت — درگاه شبیه‌سازی‌شده' : 'Capture Payment (SIMULATED)'}
        size="sm"
      >
        <form
          className="space-y-3.5"
          onSubmit={(e) => {
            e.preventDefault();
            payMutation.mutate();
          }}
        >
          <div className="flex items-start gap-2 rounded-lg border border-indigo-200 bg-indigo-50 p-3 text-xs text-indigo-900">
            <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5" />
            <span>
              {isFa
                ? 'این تراکنش کاملاً شبیه‌سازی‌شده است و هیچ پول واقعی برداشت نمی‌شود.'
                : 'SIMULATED PAYMENT GATEWAY — no real funds are charged. Generates auditable folio receipt.'}
            </span>
          </div>
          <Input
            label={isFa ? 'مبلغ پرداخت (USD)' : 'Amount (USD)'}
            type="number"
            step="0.01"
            min="0.01"
            required
            value={payAmount}
            onChange={(e) => setPayAmount(e.target.value)}
          />
          <Select label={isFa ? 'روش پرداخت' : 'Payment Method'} value={payMethod} onChange={(e) => setPayMethod(e.target.value)}>
            <option value="SIMULATED_GATEWAY">Simulated Card Gateway</option>
            <option value="CARD_TOKEN">Card Token (Simulated)</option>
            <option value="CASH">Cash</option>
            <option value="BANK_TRANSFER">Bank Transfer</option>
            <option value="CORPORATE_BILL">Corporate Direct Bill</option>
          </Select>
          <Input label={isFa ? 'یادداشت' : 'Note'} value={payNote} onChange={(e) => setPayNote(e.target.value)} />
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="ghost" onClick={() => setPayOpen(false)}>
              {isFa ? 'انصراف' : 'Cancel'}
            </Button>
            <Button type="submit" loading={payMutation.isPending} className="bg-emerald-600 hover:bg-emerald-700 text-white">
              <CreditCard className="w-4 h-4" />
              {isFa ? 'تأیید پرداخت شبیه‌سازی' : 'Capture Simulated Payment'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Printable Invoice Modal */}
      <Modal
        open={invoiceOpen}
        onClose={() => setInvoiceOpen(false)}
        size="lg"
        title={isFa ? 'پیش‌نمایش صورت‌حساب رسمی (Invoice)' : 'Printable Guest Invoice'}
      >
        {invoiceQuery.isLoading && <Skeleton className="h-64" />}
        {invoiceQuery.data && (
          <div className="space-y-5">
            <div className="rounded-lg border border-slate-200 p-6 bg-white space-y-5 print:border-0 print:p-0">
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-4">
                <div>
                  <div className="flex items-center gap-2 text-[#0F172A]">
                    <Building2 className="w-5 h-5 text-[#B8924A]" />
                    <h3 className="font-display text-2xl font-bold">{invoiceQuery.data.hotelName || 'Aurelia Grand Hotel & Residences'}</h3>
                  </div>
                  <p className="text-xs text-slate-500 mt-1">Tax Invoice / Statement of Account (Demo Environment)</p>
                </div>
                <div className="text-end text-xs">
                  <div className="font-mono font-bold text-slate-900">{invoiceQuery.data.invoiceNumber}</div>
                  <div className="text-slate-500">Issued: {formatDateTime(invoiceQuery.data.issuedAt)}</div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 text-xs">
                <div>
                  <div className="text-slate-400 uppercase font-semibold">Guest</div>
                  <div className="font-bold text-slate-900 text-sm">{invoiceQuery.data.stay.guestName}</div>
                  <div className="text-slate-600 font-mono">{invoiceQuery.data.stay.confirmationCode}</div>
                </div>
                <div className="text-end">
                  <div className="text-slate-400 uppercase font-semibold">Room & Stay</div>
                  <div className="font-bold text-slate-900 text-sm">
                    Room {invoiceQuery.data.stay.roomNumber} · {invoiceQuery.data.stay.roomTypeName}
                  </div>
                  <div className="text-slate-600">
                    {formatShortDate(invoiceQuery.data.stay.checkInAt)} → {formatShortDate(invoiceQuery.data.stay.expectedCheckOutAt)}
                  </div>
                </div>
              </div>

              <table className="w-full text-xs border-t border-b border-slate-200">
                <thead className="bg-slate-50 text-slate-500 uppercase">
                  <tr>
                    <th className="py-2 px-2 text-start">Description</th>
                    <th className="py-2 px-2 text-end">Subtotal</th>
                    <th className="py-2 px-2 text-end">Tax/Svc</th>
                    <th className="py-2 px-2 text-end">Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {invoiceQuery.data.postedEntries.map((e) => (
                    <tr key={e.id}>
                      <td className="py-2 px-2 font-medium text-slate-800">{e.description}</td>
                      <td className="py-2 px-2 text-end tabular-nums">{formatMoney(e.amountCents)}</td>
                      <td className="py-2 px-2 text-end tabular-nums">{formatMoney(e.taxCents + e.serviceChargeCents)}</td>
                      <td className="py-2 px-2 text-end font-semibold tabular-nums">{formatMoney(e.totalCents)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>

              <div className="flex justify-end">
                <div className="w-64 space-y-1.5 text-xs">
                  <div className="flex justify-between">
                    <span className="text-slate-500">Posted Charges</span>
                    <span className="tabular-nums font-medium">{formatMoney(invoiceQuery.data.totals.postedChargesCents)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Credits / Adjustments</span>
                    <span className="tabular-nums font-medium text-emerald-700">
                      -{formatMoney(invoiceQuery.data.totals.creditsAndAdjustmentsCents)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Payments Captured</span>
                    <span className="tabular-nums font-medium text-emerald-700">
                      -{formatMoney(invoiceQuery.data.totals.paymentsCents)}
                    </span>
                  </div>
                  <div className="flex justify-between pt-2 border-t border-slate-300 text-sm font-bold text-slate-900">
                    <span>Balance Due</span>
                    <span className="tabular-nums">{formatMoney(invoiceQuery.data.totals.balanceDueCents)}</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-2">
              <Button variant="ghost" onClick={() => setInvoiceOpen(false)}>
                {isFa ? 'بستن' : 'Close'}
              </Button>
              <Button className="bg-[#0F172A] text-white" onClick={() => window.print()}>
                <Printer className="w-4 h-4" />
                {isFa ? 'چاپ صورت‌حساب' : 'Print Invoice'}
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};
