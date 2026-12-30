import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Compass,
  Plane,
  Car,
  MapPin,
  Utensils,
  Luggage,
  Star,
  Send,
} from 'lucide-react';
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
  getStatusTone,
  labelEnum,
  toDateTimeLocalValue,
} from './types';

const REQUEST_TYPES = [
  { type: 'AIRPORT_TRANSFER', labelEn: 'Airport Transfer', labelFa: 'ترانسفر فرودگاهی', icon: Plane },
  { type: 'TAXI', labelEn: 'Private Chauffeur / Taxi', labelFa: 'تاکسی و راننده اختصاصی', icon: Car },
  { type: 'LOCAL_TOUR', labelEn: 'Private City Tour', labelFa: 'تور اختصاصی شهر', icon: MapPin },
  { type: 'RESTAURANT_BOOKING', labelEn: 'Restaurant Booking', labelFa: 'رزرو رستوران', icon: Utensils },
  { type: 'LUGGAGE_ASSISTANCE', labelEn: 'Luggage Assistance', labelFa: 'حمل چمدان', icon: Luggage },
  { type: 'SPECIAL_EXPERIENCE', labelEn: 'Special Experience', labelFa: 'تجربه و سوپرایز ویژه', icon: Star },
];

export const ConciergeTab: React.FC<GuestTabProps> = ({ roomNumber, isRtl }) => {
  const qc = useQueryClient();
  const toast = useToast();

  const [type, setType] = useState('AIRPORT_TRANSFER');
  const [title, setTitle] = useState('');
  const [details, setDetails] = useState('');
  const [scheduledFor, setScheduledFor] = useState(toDateTimeLocalValue(6));

  const requestsQuery = useQuery({
    queryKey: ['guest-concierge', roomNumber],
    queryFn: () => api.get(`/api/guest/room/${roomNumber}/concierge/requests`),
  });

  const submitMutation = useMutation({
    mutationFn: () => {
      const preset = REQUEST_TYPES.find((r) => r.type === type);
      return api.post(`/api/guest/room/${roomNumber}/concierge/requests`, {
        type,
        title: title.trim() || (isRtl ? preset?.labelFa : preset?.labelEn) || 'Concierge Assistance',
        details: details.trim() || undefined,
        scheduledFor: scheduledFor || undefined,
      });
    },
    onSuccess: (req) => {
      setTitle('');
      setDetails('');
      qc.invalidateQueries({ queryKey: ['guest-concierge'] });
      qc.invalidateQueries({ queryKey: ['guest-overview'] });
      toast.push({
        title: isRtl ? 'درخواست برای کانسیرژ ارسال شد' : 'Concierge Request Received',
        body: `${req.requestNumber} · ${req.title}`,
        tone: 'success',
      });
    },
    onError: (err: Error) => {
      toast.push({
        title: isRtl ? 'خطا در ثبت درخواست' : 'Could not submit request',
        body: err.message,
        tone: 'error',
      });
    },
  });

  const requests: any[] = requestsQuery.data || [];

  return (
    <div className="space-y-8">
      <section className="relative overflow-hidden rounded-3xl border border-[#DFD5C5] min-h-[200px] flex items-end">
        <img
          src="/images/concierge-city.jpg"
          alt={isRtl ? 'کانسیرژ و حمل‌ونقل' : 'Concierge city experience'}
          className="absolute inset-0 w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#1C1917]/85 via-[#1C1917]/35 to-transparent" />
        <div className="relative z-10 p-6 sm:p-8 text-[#FAF7F2]">
          <p className="text-[11px] font-semibold uppercase tracking-widest text-[#D4AF6A] flex items-center gap-1.5">
            <Compass className="w-3.5 h-3.5" />
            {isRtl ? 'همراه اختصاصی سفر' : 'Bespoke Guest Services'}
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold mt-1">
            {isRtl ? 'کانسیرژ و حمل‌ونقل' : 'Concierge & Transport'}
          </h1>
          <p className="text-sm text-[#E7DFD1] mt-1 max-w-xl">
            {isRtl
              ? 'ترانسفر فرودگاهی، تورهای اختصاصی، رزرو رستوران‌های منتخب و حمل چمدان.'
              : 'Private transfers, curated excursions, dining reservations, and bespoke celebrations arranged seamlessly.'}
          </p>
        </div>
      </section>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* Request Form */}
        <section className="xl:col-span-2 space-y-4">
          <h2 className="font-display text-2xl font-semibold text-[#1C1917]">
            {isRtl ? 'انتخاب نوع خدمات' : 'Select Request Type'}
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {REQUEST_TYPES.map((item) => {
              const Icon = item.icon;
              const active = type === item.type;
              return (
                <button
                  key={item.type}
                  type="button"
                  onClick={() => setType(item.type)}
                  className={`rounded-2xl border p-4 text-start transition-all min-h-[88px] flex flex-col justify-between cursor-pointer ${
                    active
                      ? 'border-[#B8924A] bg-[#F4ECDC] ring-1 ring-[#B8924A]/40'
                      : 'border-[#E7DFD1] bg-[#FFFDF9] hover:border-[#B8924A]/70'
                  }`}
                >
                  <div
                    className={`w-9 h-9 rounded-xl flex items-center justify-center ${
                      active ? 'bg-[#B8924A] text-[#1C1917]' : 'bg-[#F2ECE1] text-[#8A6A2F]'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                  </div>
                  <span className="text-xs sm:text-sm font-semibold text-[#1C1917] mt-2">
                    {isRtl ? item.labelFa : item.labelEn}
                  </span>
                </button>
              );
            })}
          </div>

          <div className={`${LUXURY_CARD} p-5 space-y-4`}>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                label={isRtl ? 'عنوان کوتاه درخواست' : 'Request Title'}
                placeholder={
                  isRtl ? 'مثال: خودرو لوکس به فرودگاه امام' : 'e.g. Sedan pickup to IKA Airport'
                }
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="min-h-[44px]"
              />
              <Input
                label={isRtl ? 'تاریخ و ساعت مورد نیاز' : 'Preferred Date & Time'}
                type="datetime-local"
                value={scheduledFor}
                onChange={(e) => setScheduledFor(e.target.value)}
                className="min-h-[44px]"
              />
            </div>

            <label className="block">
              <span className="block text-xs font-medium text-slate-600 mb-1.5">
                {isRtl ? 'جزئیات (شماره پرواز، تعداد نفرات، سلیقه...)' : 'Details (flight number, party size, preferences)'}
              </span>
              <textarea
                rows={3}
                value={details}
                onChange={(e) => setDetails(e.target.value)}
                placeholder={
                  isRtl
                    ? 'مثال: ۲ مسافر، پرواز ساعت ۱۸:۴۰، ترجیحاً راننده مسلط به انگلیسی'
                    : 'e.g. 2 guests, flight QR490 departing 18:40, 2 large suitcases'
                }
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm focus:border-[#B8924A] focus:outline-none focus:ring-2 focus:ring-[#B8924A]/25"
              />
            </label>

            <Button
              variant="gold"
              loading={submitMutation.isPending}
              onClick={() => submitMutation.mutate()}
              className="min-h-[46px] px-6 rounded-xl"
            >
              <Send className="w-4 h-4" />
              {isRtl ? 'ارسال درخواست به کانسیرژ' : 'Submit Concierge Request'}
            </Button>
          </div>
        </section>

        {/* Live Requests */}
        <aside className="space-y-4">
          <h2 className="font-display text-2xl font-semibold text-[#1C1917]">
            {isRtl ? 'درخواست‌های من' : 'Your Requests'}
          </h2>
          {requestsQuery.isLoading ? (
            <Skeleton className="h-44 rounded-2xl" />
          ) : requestsQuery.isError ? (
            <ErrorBanner
              message={(requestsQuery.error as Error)?.message || 'Unable to load requests'}
              onRetry={() => requestsQuery.refetch()}
            />
          ) : requests.length === 0 ? (
            <EmptyState
              title={isRtl ? 'درخواست کانسیرژ ندارید' : 'No concierge requests yet'}
              description={
                isRtl
                  ? 'درخواست‌های ترانسفر و تجربه ویژه شما در اینجا نمایش داده می‌شوند.'
                  : 'Submitted requests will appear here with live status updates.'
              }
              icon={<Compass className="w-6 h-6" />}
            />
          ) : (
            <div className="space-y-3">
              {requests.map((r) => (
                <div key={r.id} className={`${LUXURY_CARD} p-4 space-y-2`}>
                  <div className="flex items-start justify-between gap-2">
                    <span className="font-mono text-xs font-bold text-[#8A6A2F]">
                      {r.requestNumber}
                    </span>
                    <Badge tone={getStatusTone(r.status)}>{labelEnum(r.status)}</Badge>
                  </div>
                  <h3 className="text-sm font-semibold text-[#1C1917]">{r.title}</h3>
                  <p className="text-[11px] text-[#57534E]">{labelEnum(r.type)}</p>
                  {r.details && <p className="text-xs text-[#57534E] leading-relaxed">{r.details}</p>}
                  {r.scheduledFor && (
                    <p className="text-[11px] text-[#8A6A2F] tabular-nums pt-1 border-t border-[#EFE8DC]">
                      {isRtl ? 'زمان برنامه‌ریزی‌شده: ' : 'Scheduled: '}
                      {formatDateTime(r.scheduledFor, isRtl)}
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}
        </aside>
      </div>
    </div>
  );
};
