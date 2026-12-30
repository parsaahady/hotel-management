import React, { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  BookOpen,
  Wifi,
  Copy,
  Check,
  Phone,
  Clock,
  ShieldAlert,
  HelpCircle,
  Building2,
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
import { GuestTabProps, LUXURY_CARD, labelEnum, pickText } from './types';

export const DirectoryTab: React.FC<GuestTabProps> = ({ roomNumber, isRtl }) => {
  const toast = useToast();
  const [activeCategory, setActiveCategory] = useState<string>('ALL');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['guest-directory', roomNumber],
    queryFn: () => api.get(`/api/guest/room/${roomNumber}/directory`),
  });

  const items: any[] = data?.items || [];
  const wifi = data?.wifi;

  const categories = useMemo(
    () => Array.from(new Set(items.map((i) => i.category))),
    [items],
  );

  const filtered = useMemo(
    () => (activeCategory === 'ALL' ? items : items.filter((i) => i.category === activeCategory)),
    [items, activeCategory],
  );

  const copyText = async (value: string, key: string, label: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(key);
      toast.push({
        title: isRtl ? 'کپی شد' : 'Copied to Clipboard',
        body: label,
        tone: 'success',
      });
      setTimeout(() => setCopiedKey(null), 1800);
    } catch {
      toast.push({ title: value, tone: 'info' });
    }
  };

  const categoryIcon = (cat: string) => {
    switch (cat) {
      case 'EMERGENCY':
        return <ShieldAlert className="w-4 h-4 text-red-700" />;
      case 'HOURS':
      case 'DINING':
        return <Clock className="w-4 h-4 text-[#8A6A2F]" />;
      case 'FAQ':
        return <HelpCircle className="w-4 h-4 text-[#4A6150]" />;
      default:
        return <Building2 className="w-4 h-4 text-[#8A6A2F]" />;
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-36 rounded-2xl" />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[1, 2, 3, 4].map((n) => (
            <Skeleton key={n} className="h-32 rounded-2xl" />
          ))}
        </div>
      </div>
    );
  }

  if (isError) {
    return (
      <ErrorBanner
        message={(error as Error)?.message || 'Unable to load hotel directory'}
        onRetry={() => refetch()}
      />
    );
  }

  return (
    <div className="space-y-8">
      <div>
        <p className="text-[11px] font-semibold uppercase tracking-widest text-[#8A6A2F] flex items-center gap-1.5">
          <BookOpen className="w-3.5 h-3.5" />
          {isRtl ? 'اطلاعات و امکانات مجموعه' : 'Aurelia Grand Compendium'}
        </p>
        <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#1C1917] mt-0.5">
          {isRtl ? 'راهنمای هتل' : 'Hotel Directory'}
        </h1>
      </div>

      {/* Prominent Wi-Fi Card */}
      <section className="rounded-3xl bg-[#1C1917] text-[#FAF7F2] p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6 border border-[#322C27]">
        <div className="flex items-start gap-4">
          <div className="w-12 h-12 rounded-2xl bg-[#B8924A]/20 border border-[#B8924A]/40 flex items-center justify-center shrink-0">
            <Wifi className="w-6 h-6 text-[#D4AF6A]" />
          </div>
          <div>
            <p className="text-[11px] uppercase tracking-widest text-[#D4AF6A] font-semibold">
              {isRtl ? 'اینترنت پرسرعت رایگان' : 'Complimentary High-Speed Wi-Fi'}
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-semibold mt-0.5">
              {wifi?.ssid || 'Aurelia_Guest_5G'}
            </h2>
            <p className="text-xs text-[#CFC3B0] mt-1">
              {isRtl
                ? 'اتصال نامحدود و ایمن در تمامی سوئیت‌ها و فضاهای عمومی هتل.'
                : 'Unlimited fiber connection throughout your suite and all lounges.'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="rounded-xl bg-[#FAF7F2]/10 border border-[#FAF7F2]/15 px-4 py-2.5">
            <p className="text-[10px] uppercase tracking-wider text-[#CFC3B0]">
              {isRtl ? 'رمز عبور' : 'Password'}
            </p>
            <p className="font-mono text-sm font-semibold text-[#FAF7F2] mt-0.5">
              {wifi?.password || 'Aurelia2026'}
            </p>
          </div>
          <Button
            variant="gold"
            onClick={() =>
              copyText(wifi?.ssid || 'Aurelia_Guest_5G', 'ssid', wifi?.ssid || 'Aurelia_Guest_5G')
            }
            className="min-h-[44px] rounded-xl"
          >
            {copiedKey === 'ssid' ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
            {isRtl ? 'کپی نام شبکه' : 'Copy SSID'}
          </Button>
          <Button
            variant="outline"
            onClick={() =>
              copyText(wifi?.password || 'Aurelia2026', 'pass', isRtl ? 'رمز وای‌فای کپی شد' : 'Wi-Fi password copied')
            }
            className="min-h-[44px] rounded-xl border-[#FAF7F2]/30 text-[#FAF7F2] hover:bg-[#FAF7F2]/10"
          >
            {copiedKey === 'pass' ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
            {isRtl ? 'کپی رمز' : 'Copy Password'}
          </Button>
        </div>
      </section>

      {/* Category Pills */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        <button
          type="button"
          onClick={() => setActiveCategory('ALL')}
          className={`px-4 py-2.5 rounded-full text-sm font-medium border min-h-[44px] whitespace-nowrap cursor-pointer ${
            activeCategory === 'ALL'
              ? 'bg-[#1C1917] text-[#FAF7F2] border-[#1C1917]'
              : 'bg-[#FFFDF9] text-[#57534E] border-[#DFD5C5] hover:border-[#B8924A]'
          }`}
        >
          {isRtl ? 'همه موارد' : 'All'}
        </button>
        {categories.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setActiveCategory(cat)}
            className={`px-4 py-2.5 rounded-full text-sm font-medium border min-h-[44px] whitespace-nowrap cursor-pointer ${
              activeCategory === cat
                ? 'bg-[#1C1917] text-[#FAF7F2] border-[#1C1917]'
                : 'bg-[#FFFDF9] text-[#57534E] border-[#DFD5C5] hover:border-[#B8924A]'
            }`}
          >
            {labelEnum(cat)}
          </button>
        ))}
      </div>

      {/* Directory Grid */}
      {filtered.length === 0 ? (
        <EmptyState title={isRtl ? 'موردی یافت نشد' : 'No directory entries'} />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.map((item) => (
            <article
              key={item.id}
              className={`${LUXURY_CARD} p-5 flex flex-col justify-between gap-3 ${
                item.category === 'EMERGENCY' ? 'border-red-200 bg-red-50/40' : ''
              }`}
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#8A6A2F]">
                    {categoryIcon(item.category)}
                    {labelEnum(item.category)}
                  </span>
                  {item.phoneExt && (
                    <Badge tone={item.category === 'EMERGENCY' ? 'danger' : 'gold'}>
                      <Phone className="w-3 h-3" />
                      {isRtl ? `داخلی ${item.phoneExt}` : `Ext. ${item.phoneExt}`}
                    </Badge>
                  )}
                </div>
                <h3 className="font-display text-2xl font-semibold text-[#1C1917]">
                  {pickText(isRtl, item.titleEn, item.titleFa)}
                </h3>
                <p className="text-sm text-[#57534E] leading-relaxed">
                  {pickText(isRtl, item.contentEn, item.contentFa)}
                </p>
              </div>
              {item.hours && (
                <div className="pt-2 border-t border-[#EFE8DC] flex items-center gap-1.5 text-xs font-medium text-[#8A6A2F] tabular-nums">
                  <Clock className="w-3.5 h-3.5" />
                  {item.hours}
                </div>
              )}
            </article>
          ))}
        </div>
      )}
    </div>
  );
};
