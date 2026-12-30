import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { Tag, ArrowRight, ArrowLeft, CalendarClock } from 'lucide-react';
import { api } from '../../lib/api';
import {
  Badge,
  Button,
  EmptyState,
  ErrorBanner,
  Skeleton,
} from '../../design-system/components';
import {
  GuestTab,
  GuestTabProps,
  LUXURY_CARD,
  formatShortDate,
  labelEnum,
  pickText,
} from './types';

function mapOfferToTab(category?: string): GuestTab {
  switch (category) {
    case 'DINING':
      return 'dining';
    case 'SPA':
      return 'spa';
    case 'EXTENDED_STAY':
      return 'extend';
    case 'EXPERIENCE':
      return 'concierge';
    default:
      return 'concierge';
  }
}

export const OffersTab: React.FC<GuestTabProps> = ({ roomNumber, isRtl, onNavigate }) => {
  const ArrowIcon = isRtl ? ArrowLeft : ArrowRight;

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['guest-offers', roomNumber],
    queryFn: () => api.get(`/api/guest/room/${roomNumber}/offers`),
  });

  if (isLoading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {[1, 2, 3].map((i) => (
          <Skeleton key={i} className="h-80 rounded-2xl" />
        ))}
      </div>
    );
  }

  if (isError) {
    return (
      <ErrorBanner
        message={(error as Error)?.message || 'Unable to load special offers'}
        onRetry={() => refetch()}
      />
    );
  }

  const offers: any[] = data || [];

  return (
    <div className="space-y-8">
      <div>
        <p className="text-[11px] font-semibold uppercase tracking-widest text-[#8A6A2F] flex items-center gap-1.5">
          <Tag className="w-3.5 h-3.5" />
          {isRtl ? 'مزایای اختصاصی مهمانان مقیم' : 'Exclusive In-House Privileges'}
        </p>
        <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#1C1917] mt-0.5">
          {isRtl ? 'پیشنهادهای ویژه' : 'Special Offers'}
        </h1>
        <p className="text-sm text-[#57534E] mt-1">
          {isRtl
            ? 'آفرهای منتخب رستوران، اسپا و تمدید اقامت ویژه مهمانان سوئیت.'
            : 'Curated dining pairings, evening spa sanctuaries, and extended-stay privileges.'}
        </p>
      </div>

      {offers.length === 0 ? (
        <EmptyState
          title={isRtl ? 'پیشنهاد فعالی وجود ندارد' : 'No active offers right now'}
          icon={<Tag className="w-6 h-6" />}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {offers.map((offer) => {
            const targetTab = mapOfferToTab(offer.category);
            const actionLabel =
              targetTab === 'dining'
                ? isRtl
                  ? 'مشاهده منوی رستوران'
                  : 'Explore Dining'
                : targetTab === 'spa'
                  ? isRtl
                    ? 'رزرو اسپا'
                    : 'Reserve Spa'
                  : targetTab === 'extend'
                    ? isRtl
                      ? 'بررسی تمدید اقامت'
                      : 'Extend Stay'
                    : isRtl
                      ? 'تماس با کانسیرژ'
                      : 'Ask Concierge';

            return (
              <article key={offer.id} className={`${LUXURY_CARD} overflow-hidden flex flex-col justify-between group`}>
                <div>
                  <div className="relative h-52 bg-[#F2ECE1] overflow-hidden">
                    <img
                      src={offer.imageUrl || '/images/hotel-hero.jpg'}
                      alt={pickText(isRtl, offer.titleEn, offer.titleFa)}
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#1C1917]/60 via-transparent to-transparent" />
                    <span className="absolute top-3 start-3 rounded-full bg-[#B8924A] text-[#1C1917] px-3 py-1 text-[11px] font-bold uppercase tracking-wider shadow-xs">
                      {offer.discountLabel}
                    </span>
                    <div className="absolute bottom-3 start-3">
                      <Badge tone="dark" className="bg-[#1C1917]/80 border-[#FAF7F2]/20">
                        {labelEnum(offer.category)}
                      </Badge>
                    </div>
                  </div>
                  <div className="p-5 space-y-2.5">
                    <h2 className="font-display text-2xl font-semibold text-[#1C1917] leading-tight">
                      {pickText(isRtl, offer.titleEn, offer.titleFa)}
                    </h2>
                    <p className="text-sm text-[#57534E] leading-relaxed">
                      {pickText(isRtl, offer.descriptionEn, offer.descriptionFa)}
                    </p>
                  </div>
                </div>
                <div className="px-5 pb-5 pt-3 border-t border-[#EFE8DC] flex flex-col gap-3">
                  <div className="flex items-center gap-1.5 text-xs text-[#8A6A2F] tabular-nums">
                    <CalendarClock className="w-3.5 h-3.5" />
                    {isRtl ? 'اعتبار تا: ' : 'Valid until '}
                    {formatShortDate(offer.validUntil, isRtl)}
                  </div>
                  <Button
                    variant="gold"
                    onClick={() => onNavigate(targetTab)}
                    className="w-full min-h-[46px] rounded-xl"
                  >
                    {actionLabel}
                    <ArrowIcon className="w-4 h-4" />
                  </Button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};
