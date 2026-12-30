import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Leaf,
  Sparkles,
  Droplets,
  Baby,
  BedDouble,
  Layers,
  Bath,
  GlassWater,
  Send,
  CheckCircle2,
} from 'lucide-react';
import { api } from '../../lib/api';
import {
  Badge,
  Button,
  EmptyState,
  ErrorBanner,
  Skeleton,
  useToast,
} from '../../design-system/components';
import {
  GuestTabProps,
  LUXURY_CARD,
  formatDateTime,
  getStatusTone,
  labelEnum,
} from './types';

const HK_TILES = [
  { type: 'FULL_CLEAN', labelEn: 'Full Suite Clean', labelFa: 'نظافت کامل اتاق', descEn: 'Fresh linens & bath refresh', descFa: 'تعویض ملحفه و نظافت کامل', icon: Sparkles },
  { type: 'EXTRA_TOWELS', labelEn: 'Extra Towels', labelFa: 'حوله اضافه', descEn: 'Plush bath & hand towels', descFa: 'ست حوله حمام و دست', icon: Bath },
  { type: 'EXTRA_PILLOWS', labelEn: 'Extra Pillows', labelFa: 'بالش اضافه', descEn: 'Hypoallergenic feather or foam', descFa: 'بالش پر یا طبی ضد حساسیت', icon: BedDouble },
  { type: 'EXTRA_BLANKETS', labelEn: 'Blankets & Duvet', labelFa: 'پتو و لحاف اضافه', descEn: 'Extra warm bedding layer', descFa: 'ملحفه و پتو گرم اضافه', icon: Layers },
  { type: 'TOILETRIES', labelEn: 'Luxury Toiletries', labelFa: 'لوازم بهداشتی', descEn: 'Bath salts, soap & vanity kit', descFa: 'شامپو، صابون و کیت بهداشتی', icon: Droplets },
  { type: 'BOTTLED_WATER', labelEn: 'Bottled Water', labelFa: 'آب معدنی', descEn: 'Still or sparkling glass bottles', descFa: 'آب معدنی ساده یا گازدار', icon: GlassWater },
  { type: 'BABY_COT', labelEn: 'Baby Cot / Crib', labelFa: 'تخت نوزاد', descEn: 'Sanitized crib with soft linens', descFa: 'تخت استاندارد کودک با ملحفه', icon: Baby },
];

export const HousekeepingTab: React.FC<GuestTabProps> = ({ roomNumber, isRtl }) => {
  const qc = useQueryClient();
  const toast = useToast();
  const [selectedType, setSelectedType] = useState<string>('FULL_CLEAN');
  const [notes, setNotes] = useState('');

  const overviewQuery = useQuery({
    queryKey: ['guest-overview', roomNumber],
    queryFn: () => api.get(`/api/guest/room/${roomNumber}/overview`),
  });

  const requestsQuery = useQuery({
    queryKey: ['guest-hk', roomNumber],
    queryFn: () => api.get(`/api/guest/room/${roomNumber}/housekeeping/requests`),
  });

  const greenOption = Boolean(overviewQuery.data?.room?.greenOption);

  const greenMutation = useMutation({
    mutationFn: (nextValue: boolean) =>
      api.patch(`/api/guest/room/${roomNumber}/green-option`, { greenOption: nextValue }),
    onSuccess: (room) => {
      qc.invalidateQueries({ queryKey: ['guest-overview'] });
      toast.push({
        title: room.greenOption
          ? isRtl
            ? 'گزینه سبز فعال شد'
            : 'Green Option Activated'
          : isRtl
            ? 'گزینه سبز غیرفعال شد'
            : 'Daily Cleaning Resumed',
        body: room.greenOption
          ? isRtl
            ? 'سپاس از همراهی شما در حفظ محیط زیست.'
            : 'Thank you for conserving water & energy today.'
          : isRtl
            ? 'نظافت روزانه طبق روال انجام می‌شود.'
            : 'Our team will refresh your suite on schedule.',
        tone: 'success',
      });
    },
    onError: (err: Error) => {
      toast.push({ title: 'Update failed', body: err.message, tone: 'error' });
    },
  });

  const requestMutation = useMutation({
    mutationFn: (payload: { taskType: string; notes?: string }) =>
      api.post(`/api/guest/room/${roomNumber}/housekeeping/requests`, payload),
    onSuccess: (task) => {
      setNotes('');
      qc.invalidateQueries({ queryKey: ['guest-hk'] });
      qc.invalidateQueries({ queryKey: ['guest-overview'] });
      toast.push({
        title: isRtl ? 'درخواست ارسال شد' : 'Housekeeping Notified',
        body: `${labelEnum(task.taskType)} — ${isRtl ? 'به‌زودی در اتاق شما' : 'Our attendant will assist shortly'}`,
        tone: 'success',
      });
    },
    onError: (err: Error) => {
      toast.push({ title: isRtl ? 'خطا' : 'Request failed', body: err.message, tone: 'error' });
    },
  });

  const requests: any[] = requestsQuery.data || [];

  return (
    <div className="space-y-8">
      {/* Header Hero */}
      <section className="relative overflow-hidden rounded-3xl border border-[#DFD5C5] min-h-[190px] flex items-end">
        <img
          src="/images/housekeeping-suite.jpg"
          alt={isRtl ? 'خدمات خانه‌داری' : 'Aurelia housekeeping suite'}
          className="absolute inset-0 w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#1C1917]/85 via-[#1C1917]/35 to-transparent" />
        <div className="relative z-10 p-6 sm:p-8 text-[#FAF7F2]">
          <p className="text-[11px] font-semibold uppercase tracking-widest text-[#D4AF6A] flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5" />
            {isRtl ? 'آسایش و پاکیزگی' : 'Suite Care & Comfort'}
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold mt-1">
            {isRtl ? 'خانه‌داری و اقلام رفاهی' : 'Housekeeping'}
          </h1>
          <p className="text-sm text-[#E7DFD1] mt-1 max-w-xl">
            {isRtl
              ? 'درخواست نظافت اتاق، حوله و بالش اضافه یا فعال‌سازی گزینه سبز برای حفاظت از محیط زیست.'
              : 'Schedule suite care, request bespoke amenities, or opt into our sustainability program.'}
          </p>
        </div>
      </section>

      {/* SuitePad-style Green Option Toggle */}
      <section
        className={`rounded-2xl border p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-colors ${
          greenOption
            ? 'border-[#4A6150] bg-[#E3ECE5]/75'
            : 'border-[#E7DFD1] bg-[#FFFDF9]'
        }`}
      >
        <div className="flex items-start gap-4">
          <div
            className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 ${
              greenOption ? 'bg-[#4A6150] text-white' : 'bg-[#E3ECE5] text-[#4A6150]'
            }`}
          >
            <Leaf className="w-6 h-6" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-base font-semibold text-[#1C1917]">
                {isRtl ? 'گزینه سبز — عدم نیاز به نظافت روزانه' : 'Green Option — Skip Daily Clean'}
              </h2>
              {greenOption && <Badge tone="success">{isRtl ? 'فعال' : 'Eco Active'}</Badge>}
            </div>
            <p className="text-sm text-[#57534E] mt-1 max-w-2xl">
              {isRtl
                ? 'با چشم‌پوشی از نظافت امروز، در صرفه‌جویی آب و انرژی همراه هتل آورلیا باشید. وضعیت اتاق شما به‌صورت خودکار به «مزاحم نشوید» تغییر می‌کند.'
                : 'Partner with Aurelia to conserve water and energy today. Your suite status is automatically updated to Do Not Disturb for housekeeping.'}
            </p>
          </div>
        </div>
        <button
          type="button"
          disabled={greenMutation.isPending}
          onClick={() => greenMutation.mutate(!greenOption)}
          className={`shrink-0 inline-flex items-center gap-3 rounded-full px-4 py-2 min-h-[48px] border transition-all cursor-pointer ${
            greenOption
              ? 'bg-[#4A6150] border-[#4A6150] text-white'
              : 'bg-[#FAF7F2] border-[#CFC3B0] text-[#1C1917]'
          }`}
          aria-pressed={greenOption}
        >
          <span className="text-sm font-semibold">
            {greenOption ? (isRtl ? 'فعال است' : 'Enabled') : isRtl ? 'فعال‌سازی' : 'Enable'}
          </span>
          <span
            className={`w-11 h-6 rounded-full p-0.5 flex items-center transition-colors ${
              greenOption ? 'bg-white/25 justify-end' : 'bg-stone-300 justify-start'
            }`}
          >
            <span className="w-5 h-5 rounded-full bg-white shadow-xs" />
          </span>
        </button>
      </section>

      {/* Quick Request Tiles + Notes */}
      <section className="space-y-4">
        <h2 className="font-display text-2xl font-semibold text-[#1C1917]">
          {isRtl ? 'درخواست سریع' : 'Request Service or Amenity'}
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3.5">
          {HK_TILES.map((tile) => {
            const Icon = tile.icon;
            const active = selectedType === tile.type;
            return (
              <button
                key={tile.type}
                type="button"
                onClick={() => setSelectedType(tile.type)}
                className={`rounded-2xl border p-4 text-start transition-all min-h-[96px] flex flex-col justify-between cursor-pointer ${
                  active
                    ? 'border-[#B8924A] bg-[#F4ECDC] shadow-sm ring-1 ring-[#B8924A]/40'
                    : 'border-[#E7DFD1] bg-[#FFFDF9] hover:border-[#B8924A]/70'
                }`}
              >
                <div className="flex items-start justify-between">
                  <div
                    className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                      active ? 'bg-[#B8924A] text-[#1C1917]' : 'bg-[#F2ECE1] text-[#8A6A2F]'
                    }`}
                  >
                    <Icon className="w-5 h-5" />
                  </div>
                  {active && <CheckCircle2 className="w-5 h-5 text-[#8A6A2F]" />}
                </div>
                <div className="mt-3">
                  <p className="text-sm font-semibold text-[#1C1917]">
                    {isRtl ? tile.labelFa : tile.labelEn}
                  </p>
                  <p className="text-xs text-[#57534E] mt-0.5">
                    {isRtl ? tile.descFa : tile.descEn}
                  </p>
                </div>
              </button>
            );
          })}
        </div>

        <div className={`${LUXURY_CARD} p-5 flex flex-col md:flex-row gap-4 items-stretch md:items-end`}>
          <label className="flex-1 block">
            <span className="block text-xs font-medium text-[#57534E] mb-1.5">
              {isRtl ? 'توضیحات تکمیلی (اختیاری)' : 'Additional Notes (optional)'}
            </span>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder={
                isRtl
                  ? 'مثال: ۲ عدد حوله بزرگ و ۴ بطری آب گازدار'
                  : 'e.g. 2 bath sheets, firm pillows, please knock softly'
              }
              className="w-full rounded-xl border border-[#DFD5C5] bg-white px-3.5 py-2.5 text-sm min-h-[46px] focus:border-[#B8924A] focus:outline-none focus:ring-2 focus:ring-[#B8924A]/25"
            />
          </label>
          <Button
            variant="gold"
            loading={requestMutation.isPending}
            onClick={() =>
              requestMutation.mutate({
                taskType: selectedType,
                notes: notes.trim() || undefined,
              })
            }
            className="min-h-[46px] px-6 rounded-xl shrink-0"
          >
            <Send className="w-4 h-4" />
            {isRtl ? 'ارسال درخواست' : 'Send Request'}
          </Button>
        </div>
      </section>

      {/* Request History */}
      <section className="space-y-4">
        <h2 className="font-display text-2xl font-semibold text-[#1C1917]">
          {isRtl ? 'وضعیت درخواست‌های اتاق' : 'Recent Housekeeping Requests'}
        </h2>
        {requestsQuery.isLoading ? (
          <Skeleton className="h-36 rounded-2xl" />
        ) : requestsQuery.isError ? (
          <ErrorBanner
            message={(requestsQuery.error as Error)?.message || 'Unable to load requests'}
            onRetry={() => requestsQuery.refetch()}
          />
        ) : requests.length === 0 ? (
          <EmptyState
            title={isRtl ? 'درخواستی ثبت نشده است' : 'No housekeeping requests yet'}
            description={
              isRtl
                ? 'با انتخاب یکی از کارت‌های بالا درخواست خود را ثبت کنید.'
                : 'Tap any service tile above to alert our housekeeping team.'
            }
            icon={<Sparkles className="w-6 h-6" />}
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {requests.map((task) => (
              <div key={task.id} className={`${LUXURY_CARD} p-4 flex flex-col gap-2`}>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-semibold text-[#1C1917]">
                      {labelEnum(task.taskType)}
                    </h3>
                    <p className="text-[11px] text-[#57534E] tabular-nums">
                      {formatDateTime(task.createdAt, isRtl)}
                    </p>
                  </div>
                  <Badge tone={getStatusTone(task.status)}>{labelEnum(task.status)}</Badge>
                </div>
                {task.notes && <p className="text-xs text-[#57534E]">“{task.notes}”</p>}
                {task.assignedEmployee?.fullName && (
                  <p className="text-[11px] text-[#8A6A2F]">
                    {isRtl ? 'مسئول: ' : 'Attendant: '}
                    {task.assignedEmployee.fullName}
                  </p>
                )}
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
