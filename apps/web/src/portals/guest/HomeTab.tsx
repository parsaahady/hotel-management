import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { motion, useReducedMotion } from 'framer-motion';
import {
  UtensilsCrossed,
  Shirt,
  Sparkles,
  CalendarPlus,
  Sun,
  Droplets,
  Receipt,
  Bell,
  ArrowRight,
  ArrowLeft,
  Clock,
  Crown,
  MessageSquare,
  Wrench,
  Flower2,
  Compass,
  Tag,
} from 'lucide-react';
import { formatMoney } from '@hotel-os/shared';
import { api } from '../../lib/api';
import {
  AnimatedCounter,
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
  formatDateTime,
  formatShortDate,
  pickText,
} from './types';

export const HomeTab: React.FC<GuestTabProps> = ({ roomNumber, isRtl, onNavigate }) => {
  const reduce = useReducedMotion();
  const ArrowIcon = isRtl ? ArrowLeft : ArrowRight;

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['guest-overview', roomNumber],
    queryFn: () => api.get(`/api/guest/room/${roomNumber}/overview`),
  });

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-72 rounded-3xl" />
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <Skeleton className="h-28 rounded-2xl" />
          <Skeleton className="h-28 rounded-2xl" />
          <Skeleton className="h-28 rounded-2xl" />
          <Skeleton className="h-28 rounded-2xl" />
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <Skeleton className="h-64 rounded-2xl lg:col-span-2" />
          <Skeleton className="h-64 rounded-2xl" />
        </div>
      </div>
    );
  }

  if (isError || !data) {
    return (
      <ErrorBanner
        message={(error as Error)?.message || (isRtl ? 'خطا در دریافت اطلاعات اتاق' : 'Unable to load suite overview.')}
        onRetry={() => refetch()}
      />
    );
  }

  const {
    room,
    guest,
    stay,
    weather,
    billSummary,
    activeCounts,
    restaurantStatus,
    featuredItems = [],
    offers = [],
    notifications = [],
  } = data;

  const currency = data.hotelConfig?.currencyCode || 'USD';
  const locale = isRtl ? 'fa-IR' : 'en-US';
  const isVip = guest?.vipLevel && guest.vipLevel !== 'STANDARD';

  const quickActions: Array<{
    tab: GuestTab;
    title: string;
    subtitle: string;
    icon: React.ReactNode;
    accent: string;
    badge?: number;
  }> = [
    {
      tab: 'dining',
      title: isRtl ? 'رستوران و روم‌سرویس' : 'In-Room Dining',
      subtitle: restaurantStatus?.isOpen
        ? isRtl
          ? 'باز · تحویل داخل سوئیت'
          : 'Open · 24h Suite Service'
        : isRtl
          ? 'بسته · مشاهده منو'
          : 'Closed · Preview Menu',
      icon: <UtensilsCrossed className="w-5 h-5" />,
      accent: 'bg-[#F4ECDC] text-[#8A6A2F]',
      badge: activeCounts?.orders,
    },
    {
      tab: 'laundry',
      title: isRtl ? 'لاندری و خشکشویی' : 'Laundry & Valet',
      subtitle: isRtl ? 'تحویل اکسپرس ۴ ساعته' : 'Express 4-hr Garment Care',
      icon: <Shirt className="w-5 h-5" />,
      accent: 'bg-teal-50 text-teal-800',
      badge: activeCounts?.laundry,
    },
    {
      tab: 'housekeeping',
      title: isRtl ? 'خانه‌داری' : 'Housekeeping',
      subtitle: room?.greenOption
        ? isRtl
          ? 'گزینه سبز فعال است'
          : 'Green Option Active'
        : isRtl
          ? 'نظافت و اقلام رفاهی'
          : 'Cleaning & Amenities',
      icon: <Sparkles className="w-5 h-5" />,
      accent: 'bg-[#E3ECE5] text-[#4A6150]',
      badge: activeCounts?.housekeeping,
    },
    {
      tab: 'extend',
      title: isRtl ? 'تمدید اقامت' : 'Extend My Stay',
      subtitle: isRtl ? `خروج: ${formatShortDate(stay?.expectedCheckOutAt, true)}` : `Until ${formatShortDate(stay?.expectedCheckOutAt)}`,
      icon: <CalendarPlus className="w-5 h-5" />,
      accent: 'bg-amber-50 text-amber-800',
    },
  ];

  const activeTotal =
    (activeCounts?.orders || 0) +
    (activeCounts?.laundry || 0) +
    (activeCounts?.housekeeping || 0) +
    (activeCounts?.maintenance || 0);

  return (
    <div className="space-y-8">
      {/* Editorial Hero Banner */}
      <motion.section
        initial={reduce ? false : { opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35 }}
        className="relative overflow-hidden rounded-3xl border border-[#DFD5C5] min-h-[280px] sm:min-h-[320px] flex items-end"
      >
        <img
          src="/images/suite-interior.jpg"
          alt={isRtl ? 'نمای داخلی سوئیت' : 'Aurelia luxury suite interior'}
          className="absolute inset-0 w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#1C1917]/90 via-[#1C1917]/45 to-[#1C1917]/15" />

        {/* Floating Weather Pill */}
        {weather && (
          <div className="absolute top-5 end-5 flex items-center gap-3 rounded-2xl bg-[#FFFDF9]/90 backdrop-blur-md border border-[#E7DFD1] px-4 py-2.5 text-[#1C1917] shadow-lg">
            <Sun className="w-5 h-5 text-[#B8924A]" />
            <div className="leading-tight">
              <div className="flex items-center gap-2">
                <span className="text-sm font-semibold tabular-nums">{weather.tempC}°C</span>
                <span className="text-xs text-[#57534E]">{weather.city}</span>
              </div>
              <div className="flex items-center gap-2 text-[11px] text-[#57534E] mt-0.5">
                <span>{pickText(isRtl, weather.condition, weather.conditionFa)}</span>
                <span className="inline-flex items-center gap-0.5">
                  <Droplets className="w-3 h-3" />
                  {weather.humidity}%
                </span>
              </div>
            </div>
          </div>
        )}

        {/* Personalized Welcome */}
        <div className="relative z-10 w-full p-6 sm:p-8 flex flex-col md:flex-row md:items-end md:justify-between gap-6">
          <div className="text-[#FAF7F2]">
            <div className="flex flex-wrap items-center gap-2 mb-3">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#B8924A] text-[#1C1917] px-3 py-1 text-[11px] font-bold uppercase tracking-widest">
                {isRtl ? `سوئیت ${room?.roomNumber}` : `Suite ${room?.roomNumber}`}
              </span>
              {isVip && (
                <span className="inline-flex items-center gap-1 rounded-full border border-[#D4AF6A]/60 bg-[#1C1917]/60 backdrop-blur-xs text-[#F2DEC0] px-3 py-1 text-[11px] font-semibold uppercase tracking-wider">
                  <Crown className="w-3 h-3 text-[#D4AF6A]" />
                  {guest.vipLevel}
                </span>
              )}
              <span className="text-xs text-[#E7DFD1]/90">
                {pickText(isRtl, room?.roomType?.nameEn, room?.roomType?.nameFa)}
              </span>
            </div>
            <h1 className="font-display text-3xl sm:text-5xl font-semibold tracking-tight leading-none">
              {isRtl ? `خوش آمدید، ${guest?.fullName}` : `Welcome, ${guest?.fullName}`}
            </h1>
            <p className="mt-2.5 text-sm text-[#E7DFD1]/90 max-w-xl">
              {isRtl
                ? 'تمامی خدمات لوکس هتل آورلیا، سفارش غذا، اسپا و ارتباط مستقیم با پذیرش تنها با یک لمس در اختیار شماست.'
                : 'Your private sanctuary console — dine in-suite, arrange valet care, book thermal rituals, or speak with our desk anytime.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <div className="rounded-xl bg-[#FAF7F2]/12 backdrop-blur-md border border-[#FAF7F2]/20 px-4 py-2.5 text-[#FAF7F2]">
              <p className="text-[10px] uppercase tracking-wider text-[#E7DFD1]/80">
                {isRtl ? 'ورود' : 'Check-in'}
              </p>
              <p className="text-sm font-semibold tabular-nums mt-0.5">
                {formatShortDate(stay?.actualCheckInAt, isRtl)}
              </p>
            </div>
            <div className="rounded-xl bg-[#FAF7F2]/12 backdrop-blur-md border border-[#FAF7F2]/20 px-4 py-2.5 text-[#FAF7F2]">
              <p className="text-[10px] uppercase tracking-wider text-[#E7DFD1]/80">
                {isRtl ? 'خروج' : 'Check-out'}
              </p>
              <p className="text-sm font-semibold tabular-nums mt-0.5">
                {formatShortDate(stay?.expectedCheckOutAt, isRtl)}
              </p>
            </div>
          </div>
        </div>
      </motion.section>

      {/* Quick Service Cards */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {quickActions.map((act) => (
          <button
            key={act.tab}
            type="button"
            onClick={() => onNavigate(act.tab)}
            className={`${LUXURY_CARD} group p-5 text-start transition-all hover:border-[#B8924A] hover:shadow-md min-h-[112px] flex flex-col justify-between cursor-pointer`}
          >
            <div className="flex items-start justify-between gap-3">
              <div className={`w-11 h-11 rounded-xl flex items-center justify-center ${act.accent}`}>
                {act.icon}
              </div>
              {act.badge && act.badge > 0 ? (
                <Badge tone="gold">
                  {act.badge} {isRtl ? 'فعال' : 'Active'}
                </Badge>
              ) : (
                <ArrowIcon className="w-4 h-4 text-[#8A6A2F] opacity-60 group-hover:opacity-100 transition-opacity" />
              )}
            </div>
            <div className="mt-4">
              <h3 className="text-sm font-semibold text-[#1C1917]">{act.title}</h3>
              <p className="text-xs text-[#57534E] mt-0.5">{act.subtitle}</p>
            </div>
          </button>
        ))}
      </section>

      {/* Active Requests Live Strip */}
      {activeTotal > 0 && (
        <section className="rounded-2xl border border-[#DFD2B8] bg-[#F4ECDC]/65 p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="w-2.5 h-2.5 rounded-full bg-[#B8924A] animate-pulse" />
            <span className="text-sm font-semibold text-[#1C1917]">
              {isRtl
                ? `${activeTotal} درخواست فعال در حال انجام`
                : `${activeTotal} active service request${activeTotal > 1 ? 's' : ''} in progress`}
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {activeCounts?.orders > 0 && (
              <Button variant="outline" size="sm" onClick={() => onNavigate('dining')} className="border-[#CFC3B0] bg-[#FFFDF9] min-h-[38px]">
                <UtensilsCrossed className="w-3.5 h-3.5" />
                {activeCounts.orders} {isRtl ? 'سفارش غذا' : 'Dining'}
              </Button>
            )}
            {activeCounts?.laundry > 0 && (
              <Button variant="outline" size="sm" onClick={() => onNavigate('laundry')} className="border-[#CFC3B0] bg-[#FFFDF9] min-h-[38px]">
                <Shirt className="w-3.5 h-3.5" />
                {activeCounts.laundry} {isRtl ? 'لاندری' : 'Laundry'}
              </Button>
            )}
            {activeCounts?.housekeeping > 0 && (
              <Button variant="outline" size="sm" onClick={() => onNavigate('housekeeping')} className="border-[#CFC3B0] bg-[#FFFDF9] min-h-[38px]">
                <Sparkles className="w-3.5 h-3.5" />
                {activeCounts.housekeeping} {isRtl ? 'خانه‌داری' : 'Housekeeping'}
              </Button>
            )}
            {activeCounts?.maintenance > 0 && (
              <Button variant="outline" size="sm" onClick={() => onNavigate('messages')} className="border-[#CFC3B0] bg-[#FFFDF9] min-h-[38px]">
                <Wrench className="w-3.5 h-3.5" />
                {activeCounts.maintenance} {isRtl ? 'تأسیسات' : 'Engineering'}
              </Button>
            )}
          </div>
        </section>
      )}

      {/* Main Editorial Grid: Featured Dining + Live Bill & Notifications */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* Restaurant Highlights */}
        <section className="xl:col-span-2 space-y-4">
          <div className="flex items-end justify-between gap-4">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-widest text-[#8A6A2F]">
                {pickText(isRtl, restaurantStatus?.nameEn || 'Maison Aurelia', restaurantStatus?.nameFa)}
              </p>
              <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#1C1917] mt-0.5">
                {isRtl ? 'پیشنهادهای ویژه سرآشپز' : 'Chef’s In-Suite Highlights'}
              </h2>
            </div>
            <Button
              variant="gold"
              size="sm"
              onClick={() => onNavigate('dining')}
              className="min-h-[42px] px-4 rounded-xl"
            >
              {isRtl ? 'مشاهده منوی کامل' : 'Full Menu'}
              <ArrowIcon className="w-4 h-4" />
            </Button>
          </div>

          {featuredItems.length === 0 ? (
            <EmptyState
              title={isRtl ? 'آیتم ویژه‌ای ثبت نشده' : 'No featured dishes right now'}
              description={isRtl ? 'منوی کامل رستوران در دسترس است.' : 'Explore the full menu in Dining.'}
            />
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {featuredItems.map((item: any) => (
                <div
                  key={item.id}
                  onClick={() => onNavigate('dining')}
                  className={`${LUXURY_CARD} overflow-hidden group cursor-pointer transition-all hover:border-[#B8924A] hover:shadow-md`}
                >
                  <div className="relative h-44 overflow-hidden bg-[#F2ECE1]">
                    <img
                      src={item.imageUrl || '/images/dining-saffron-risotto.jpg'}
                      alt={pickText(isRtl, item.nameEn, item.nameFa)}
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                    <div className="absolute top-3 end-3 rounded-full bg-[#1C1917]/80 backdrop-blur-xs text-[#FAF7F2] px-3 py-1 text-xs font-semibold tabular-nums">
                      {formatMoney(item.priceCents, currency, locale)}
                    </div>
                  </div>
                  <div className="p-4">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-sm font-semibold text-[#1C1917] truncate">
                        {pickText(isRtl, item.nameEn, item.nameFa)}
                      </h3>
                      <span className="inline-flex items-center gap-1 text-[11px] text-[#57534E] shrink-0">
                        <Clock className="w-3 h-3 text-[#8A6A2F]" />
                        {item.prepTimeMins} {isRtl ? 'دقیقه' : 'min'}
                      </span>
                    </div>
                    <p className="text-xs text-[#57534E] mt-1.5 line-clamp-2">
                      {pickText(isRtl, item.descriptionEn, item.descriptionFa)}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Right Column: Live Bill Summary + Notifications */}
        <aside className="space-y-6">
          {/* Live Bill Summary Card */}
          <div className="rounded-2xl bg-[#1C1917] text-[#FAF7F2] p-6 shadow-lg border border-[#322C27] flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-widest text-[#D4AF6A]">
                  <Receipt className="w-3.5 h-3.5" />
                  {isRtl ? 'صورت‌حساب لحظه‌ای' : 'Live Suite Folio'}
                </span>
                <span className="text-[11px] text-[#CFC3B0] tabular-nums">
                  {stay?.confirmationCode}
                </span>
              </div>
              <div className="mt-4">
                <p className="text-xs text-[#CFC3B0]">
                  {isRtl ? 'مانده نهایی‌شده' : 'Finalized Balance Due'}
                </p>
                <p className="font-display text-4xl font-semibold text-[#FAF7F2] mt-1 tabular-nums">
                  <AnimatedCounter
                    value={(billSummary?.balanceDueCents ?? 0) / 100}
                    prefix={currency === 'USD' ? '$' : ''}
                    suffix={currency !== 'USD' ? ` ${currency}` : ''}
                    decimals={2}
                  />
                </p>
              </div>
              <div className="mt-4 pt-4 border-t border-[#FAF7F2]/12 space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-[#CFC3B0]">{isRtl ? 'هزینه‌های در انتظار' : 'Pending Charges'}</span>
                  <span className="font-semibold text-[#E6CA8E] tabular-nums">
                    {formatMoney(billSummary?.pendingChargesCents ?? 0, currency, locale)}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[#CFC3B0]">{isRtl ? 'پرداخت‌شده' : 'Payments Received'}</span>
                  <span className="font-semibold text-emerald-300 tabular-nums">
                    {formatMoney(billSummary?.paymentsCents ?? 0, currency, locale)}
                  </span>
                </div>
              </div>
            </div>
            <Button
              variant="gold"
              onClick={() => onNavigate('folio')}
              className="w-full mt-5 min-h-[44px] rounded-xl"
            >
              {isRtl ? 'مشاهده جزئیات صورت‌حساب' : 'View Full Statement'}
              <ArrowIcon className="w-4 h-4" />
            </Button>
          </div>

          {/* Concierge / Spa / Messages shortcuts */}
          <div className={`${LUXURY_CARD} p-4 grid grid-cols-3 gap-2`}>
            <button
              type="button"
              onClick={() => onNavigate('spa')}
              className="flex flex-col items-center justify-center gap-1.5 rounded-xl p-3 hover:bg-[#F4ECDC] transition-colors cursor-pointer min-h-[72px]"
            >
              <Flower2 className="w-5 h-5 text-[#8A6A2F]" />
              <span className="text-[11px] font-medium text-[#1C1917]">{isRtl ? 'اسپا' : 'Spa'}</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('concierge')}
              className="flex flex-col items-center justify-center gap-1.5 rounded-xl p-3 hover:bg-[#F4ECDC] transition-colors cursor-pointer min-h-[72px]"
            >
              <Compass className="w-5 h-5 text-[#8A6A2F]" />
              <span className="text-[11px] font-medium text-[#1C1917]">{isRtl ? 'کانسیرژ' : 'Concierge'}</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('messages')}
              className="relative flex flex-col items-center justify-center gap-1.5 rounded-xl p-3 hover:bg-[#F4ECDC] transition-colors cursor-pointer min-h-[72px]"
            >
              <MessageSquare className="w-5 h-5 text-[#8A6A2F]" />
              <span className="text-[11px] font-medium text-[#1C1917]">{isRtl ? 'پیام‌ها' : 'Messages'}</span>
              {activeCounts?.unreadMessages > 0 && (
                <span className="absolute top-2 end-2 w-4 h-4 rounded-full bg-[#B91C1C] text-white text-[10px] font-bold flex items-center justify-center">
                  {activeCounts.unreadMessages}
                </span>
              )}
            </button>
          </div>

          {/* Notifications */}
          <div className={`${LUXURY_CARD} p-5`}>
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-semibold text-[#1C1917] flex items-center gap-2">
                <Bell className="w-4 h-4 text-[#8A6A2F]" />
                {isRtl ? 'اعلان‌های اتاق' : 'Suite Updates'}
              </h3>
              <span className="text-[11px] text-[#57534E] tabular-nums">{notifications.length}</span>
            </div>
            {notifications.length === 0 ? (
              <p className="text-xs text-[#57534E] py-4 text-center">
                {isRtl ? 'اعلان جدیدی وجود ندارد.' : 'All caught up — no recent alerts.'}
              </p>
            ) : (
              <ul className="space-y-3 max-h-60 overflow-y-auto pe-1">
                {notifications.map((n: any) => (
                  <li
                    key={n.id}
                    className="rounded-xl border border-[#EFE8DC] bg-[#FAF7F2] p-3 text-xs"
                  >
                    <p className="font-semibold text-[#1C1917]">{n.title}</p>
                    <p className="text-[#57534E] mt-0.5 leading-relaxed">{n.body}</p>
                    <p className="text-[10px] text-[#8A6A2F] mt-1 tabular-nums">
                      {formatDateTime(n.createdAt, isRtl)}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </aside>
      </div>

      {/* Special Offers Teaser */}
      {offers.length > 0 && (
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-2xl font-semibold text-[#1C1917] flex items-center gap-2">
              <Tag className="w-5 h-5 text-[#8A6A2F]" />
              {isRtl ? 'پیشنهادهای انحصاری اقامت' : 'Curated Stay Privileges'}
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('offers')}
              className="text-xs font-semibold text-[#8A6A2F] hover:underline flex items-center gap-1 cursor-pointer min-h-[44px]"
            >
              {isRtl ? 'مشاهده همه' : 'Explore all'}
              <ArrowIcon className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {offers.slice(0, 3).map((offer: any) => (
              <button
                key={offer.id}
                type="button"
                onClick={() => onNavigate('offers')}
                className={`${LUXURY_CARD} overflow-hidden text-start group cursor-pointer hover:border-[#B8924A] transition-all`}
              >
                <div className="relative h-32 bg-[#F2ECE1]">
                  <img
                    src={offer.imageUrl || '/images/hotel-hero.jpg'}
                    alt={pickText(isRtl, offer.titleEn, offer.titleFa)}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                  <span className="absolute top-2.5 start-2.5 rounded-full bg-[#B8924A] text-[#1C1917] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider">
                    {offer.discountLabel}
                  </span>
                </div>
                <div className="p-4">
                  <h3 className="text-sm font-semibold text-[#1C1917]">
                    {pickText(isRtl, offer.titleEn, offer.titleFa)}
                  </h3>
                  <p className="text-xs text-[#57534E] mt-1 line-clamp-2">
                    {pickText(isRtl, offer.descriptionEn, offer.descriptionFa)}
                  </p>
                </div>
              </button>
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
