import React, { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Clock, Power, Save, Radio, AlertTriangle, CheckCircle2 } from 'lucide-react';
import { Skeleton, ErrorBanner, useToast, cn } from '../../design-system/components';
import { api } from '../../lib/api';
import { RestaurantHoursResponse, WorkingHourDto, DAY_NAMES } from './types';

interface WorkingHoursTabProps {
  isFa: boolean;
}

export const WorkingHoursTab: React.FC<WorkingHoursTabProps> = ({ isFa }) => {
  const queryClient = useQueryClient();
  const toast = useToast();

  const hoursQuery = useQuery<RestaurantHoursResponse>({
    queryKey: ['restaurant', 'hours'],
    queryFn: () => api.get('/api/restaurant/hours'),
  });

  const [isOpen, setIsOpen] = useState(true);
  const [rows, setRows] = useState<WorkingHourDto[]>([]);

  useEffect(() => {
    if (hoursQuery.data) {
      setIsOpen(hoursQuery.data.isOpen);
      setRows(hoursQuery.data.hours ?? []);
    }
  }, [hoursQuery.data]);

  const saveMutation = useMutation({
    mutationFn: (payload: { isOpen?: boolean; hours?: WorkingHourDto[] }) =>
      api.patch('/api/restaurant/hours', payload),
    onSuccess: (updated) => {
      setIsOpen(updated.isOpen);
      setRows(updated.hours ?? []);
      queryClient.invalidateQueries({ queryKey: ['restaurant'] });
      queryClient.invalidateQueries({ queryKey: ['guest-menu'] });
      toast.push({
        title: isFa ? 'ساعات کاری به‌روزرسانی و پخش زنده شد' : 'Operating hours broadcast live',
        body: updated.isOpen
          ? isFa
            ? 'رستوران برای مهمانان باز است.'
            : 'Guest Portal now shows restaurant as OPEN.'
          : isFa
            ? 'رستوران موقتاً بسته اعلام شد.'
            : 'Guest Portal now shows restaurant as TEMPORARILY CLOSED.',
        tone: updated.isOpen ? 'success' : 'warning',
      });
    },
    onError: (err: any) => toast.push({ title: 'Error', body: err.message, tone: 'error' }),
  });

  const updateRow = (id: string, patch: Partial<WorkingHourDto>) => {
    setRows((prev) => prev.map((r) => (r.id === id ? { ...r, ...patch } : r)));
  };

  if (hoursQuery.isLoading) {
    return (
      <div className="space-y-3">
        <Skeleton className="h-28 bg-[#1F1B18]" />
        <Skeleton className="h-80 bg-[#1F1B18]" />
      </div>
    );
  }

  if (hoursQuery.isError) {
    return (
      <ErrorBanner
        message={(hoursQuery.error as Error)?.message || 'Failed to load working hours'}
        onRetry={() => hoursQuery.refetch()}
      />
    );
  }

  return (
    <div className="space-y-5 max-w-4xl">
      {/* Master Open / Closed Kill Switch */}
      <section
        className={cn(
          'rounded-2xl border p-5 flex flex-wrap items-center justify-between gap-4 transition-all',
          isOpen
            ? 'border-[#2F855A]/60 bg-gradient-to-r from-[#0D2E1D]/60 to-[#1F1B18]'
            : 'border-red-500/60 bg-gradient-to-r from-[#3B0A0A]/80 to-[#1F1B18]',
        )}
      >
        <div className="space-y-1.5">
          <div className="flex items-center gap-2">
            {isOpen ? (
              <CheckCircle2 className="w-5 h-5 text-[#6BB07D]" />
            ) : (
              <AlertTriangle className="w-5 h-5 text-[#FCA5A5]" />
            )}
            <h2 className="text-lg font-bold text-[#F5EFE6]">
              {isOpen
                ? isFa
                  ? 'رستوران هم‌اکنون باز است و سفارش می‌پذیرد'
                  : 'Restaurant is OPEN for Service'
                : isFa
                  ? 'رستوران موقتاً بسته است'
                  : 'Restaurant is TEMPORARILY CLOSED'}
            </h2>
          </div>
          <p className="text-xs text-[#B8ADA0] flex items-center gap-1.5">
            <Radio className="w-3.5 h-3.5 text-[#D95D39]" />
            {isFa
              ? 'تغییر این کلید بلافاصله رویداد restaurant:config-updated را به تبلت تمام مهمانان ارسال می‌کند.'
              : 'Immediately broadcasts restaurant:config-updated to every connected Guest Portal.'}
          </p>
        </div>

        <button
          type="button"
          disabled={saveMutation.isPending}
          onClick={() => {
            const next = !isOpen;
            setIsOpen(next);
            saveMutation.mutate({ isOpen: next });
          }}
          className={cn(
            'min-h-[48px] px-5 rounded-xl font-bold text-sm inline-flex items-center gap-2 transition-all cursor-pointer disabled:opacity-50',
            isOpen
              ? 'bg-[#B84524] hover:bg-red-700 text-white'
              : 'bg-[#2F855A] hover:bg-[#38A169] text-white',
          )}
        >
          <Power className="w-4 h-4" />
          {isOpen
            ? isFa
              ? 'بستن موقت رستوران'
              : 'Close Restaurant Temporarily'
            : isFa
              ? 'بازگشایی رستوران'
              : 'Re-Open Restaurant'}
        </button>
      </section>

      {/* Weekly Schedule Editor */}
      <section className="rounded-xl border border-[#3A322B] bg-[#1F1B18] overflow-hidden">
        <div className="px-5 py-3.5 border-b border-[#3A322B] flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Clock className="w-4 h-4 text-[#D95D39]" />
            <h3 className="text-sm font-bold text-[#F5EFE6]">
              {isFa ? 'ساعات کاری هفتگی و دلیل تعطیلی موقت' : 'Daily Operating Hours & Closure Reasons'}
            </h3>
          </div>
          <button
            type="button"
            disabled={saveMutation.isPending}
            onClick={() => saveMutation.mutate({ isOpen, hours: rows })}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#D95D39] hover:bg-[#E06A47] text-[#141210] font-bold text-xs px-4 py-2 min-h-[40px] cursor-pointer disabled:opacity-50"
          >
            <Save className="w-4 h-4" />
            {isFa ? 'ذخیره و پخش زنده' : 'Save & Broadcast'}
          </button>
        </div>

        <div className="divide-y divide-[#3A322B]">
          {rows.map((row) => {
            const day = DAY_NAMES[row.dayOfWeek] ?? { en: `Day ${row.dayOfWeek}`, fa: `روز ${row.dayOfWeek}` };
            return (
              <div
                key={row.id}
                className={cn(
                  'px-5 py-3.5 grid grid-cols-1 md:grid-cols-12 gap-3 items-center',
                  row.isClosed && 'bg-[#171412]/70',
                )}
              >
                <div className="md:col-span-3 flex items-center justify-between md:justify-start gap-3">
                  <span className="font-bold text-sm text-[#F5EFE6] w-24">
                    {isFa ? day.fa : day.en}
                  </span>
                  <button
                    type="button"
                    onClick={() => updateRow(row.id, { isClosed: !row.isClosed })}
                    className={cn(
                      'px-2.5 py-1 rounded-md text-[11px] font-bold border cursor-pointer transition-colors',
                      row.isClosed
                        ? 'bg-[#3B0A0A] text-[#FCA5A5] border-red-500/50'
                        : 'bg-[#0D2E1D] text-[#86EFAC] border-[#2F855A]/60',
                    )}
                  >
                    {row.isClosed ? (isFa ? 'تعطیل' : 'CLOSED') : isFa ? 'باز' : 'OPEN'}
                  </button>
                </div>

                <div className="md:col-span-4 flex items-center gap-2">
                  <input
                    type="time"
                    disabled={row.isClosed}
                    value={row.openTime}
                    onChange={(e) => updateRow(row.id, { openTime: e.target.value })}
                    className="flex-1 rounded-lg border border-[#3A322B] bg-[#141210] px-2.5 py-1.5 text-xs font-mono text-[#F5EFE6] disabled:opacity-40 min-h-[38px]"
                  />
                  <span className="text-[#B8ADA0] text-xs">→</span>
                  <input
                    type="time"
                    disabled={row.isClosed}
                    value={row.closeTime}
                    onChange={(e) => updateRow(row.id, { closeTime: e.target.value })}
                    className="flex-1 rounded-lg border border-[#3A322B] bg-[#141210] px-2.5 py-1.5 text-xs font-mono text-[#F5EFE6] disabled:opacity-40 min-h-[38px]"
                  />
                </div>

                <div className="md:col-span-5">
                  <input
                    type="text"
                    value={row.temporaryClosureReason ?? ''}
                    onChange={(e) => updateRow(row.id, { temporaryClosureReason: e.target.value })}
                    placeholder={isFa ? 'دلیل تعطیلی موقت (اختیاری)...' : 'Closure reason / note (e.g. Private event)...'}
                    className="w-full rounded-lg border border-[#3A322B] bg-[#141210] px-3 py-1.5 text-xs text-[#F5EFE6] placeholder:text-[#786D63] min-h-[38px]"
                  />
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
