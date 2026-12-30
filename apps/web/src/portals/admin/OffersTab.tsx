import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { Plus, Tag, Calendar, Sparkles, Edit3 } from 'lucide-react';
import { api } from '../../lib/api';
import {
  Badge,
  Button,
  EmptyState,
  ErrorBanner,
  Modal,
  Skeleton,
  useToast,
  cn,
} from '../../design-system/components';
import type { AdminSpecialOffer } from './types';

const OFFER_CATEGORIES = ['DINING', 'SPA', 'UPGRADE', 'EXPERIENCE', 'EXTENDED_STAY'];
const IMAGE_PRESETS = [
  { label: 'Spa & Wellness', url: '/images/spa-wellness.jpg' },
  { label: 'Fine Dining', url: '/images/restaurant-hero.jpg' },
  { label: 'Suite Interior', url: '/images/suite-hero.jpg' },
  { label: 'Pool Terrace', url: '/images/pool-terrace.jpg' },
];

export const OffersTab: React.FC = () => {
  const { i18n } = useTranslation();
  const isFa = i18n.language === 'fa';
  const locale = isFa ? 'fa-IR' : 'en-US';
  const toast = useToast();
  const queryClient = useQueryClient();

  const [createOpen, setCreateOpen] = useState(false);
  const [editing, setEditing] = useState<AdminSpecialOffer | null>(null);

  const [code, setCode] = useState('');
  const [titleEn, setTitleEn] = useState('');
  const [titleFa, setTitleFa] = useState('');
  const [descriptionEn, setDescriptionEn] = useState('');
  const [descriptionFa, setDescriptionFa] = useState('');
  const [category, setCategory] = useState('DINING');
  const [discountLabel, setDiscountLabel] = useState('20% OFF');
  const [imageUrl, setImageUrl] = useState('/images/spa-wellness.jpg');
  const [validUntil, setValidUntil] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 30);
    return d.toISOString().slice(0, 10);
  });

  const [editTitleEn, setEditTitleEn] = useState('');
  const [editDiscountLabel, setEditDiscountLabel] = useState('');

  const offersQuery = useQuery<AdminSpecialOffer[]>({
    queryKey: ['admin', 'offers'],
    queryFn: () => api.get('/api/admin/offers'),
  });

  const toggleMutation = useMutation({
    mutationFn: ({ id, isActive }: { id: string; isActive: boolean }) =>
      api.patch(`/api/admin/offers/${id}`, { isActive }),
    onSuccess: (updated: AdminSpecialOffer) => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'offers'] });
      queryClient.invalidateQueries({ queryKey: ['guest-overview'] });
      toast.push({
        title: updated.isActive
          ? isFa
            ? 'پیشنهاد ویژه فعال شد'
            : 'Offer Activated'
          : isFa
            ? 'پیشنهاد ویژه متوقف شد'
            : 'Offer Paused',
        body: isFa
          ? 'تغییر بلافاصله در پورتال مهمان اعمال می‌شود.'
          : 'Immediately reflected in the Guest Portal.',
        tone: updated.isActive ? 'success' : 'info',
      });
    },
    onError: (err: Error) => toast.push({ title: 'Update Failed', body: err.message, tone: 'error' }),
  });

  const editMutation = useMutation({
    mutationFn: () =>
      api.patch(`/api/admin/offers/${editing!.id}`, {
        titleEn: editTitleEn.trim(),
        discountLabel: editDiscountLabel.trim(),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'offers'] });
      queryClient.invalidateQueries({ queryKey: ['guest-overview'] });
      setEditing(null);
      toast.push({
        title: isFa ? 'پیشنهاد ویرایش شد' : 'Offer Updated',
        tone: 'success',
      });
    },
    onError: (err: Error) => toast.push({ title: 'Update Failed', body: err.message, tone: 'error' }),
  });

  const createMutation = useMutation({
    mutationFn: () =>
      api.post('/api/admin/offers', {
        code: code.trim() || undefined,
        titleEn: titleEn.trim(),
        titleFa: titleFa.trim() || titleEn.trim(),
        descriptionEn: descriptionEn.trim(),
        descriptionFa: descriptionFa.trim() || descriptionEn.trim(),
        category,
        discountLabel: discountLabel.trim(),
        imageUrl: imageUrl.trim() || '/images/spa-wellness.jpg',
        validUntil: new Date(validUntil).toISOString(),
        isActive: true,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'offers'] });
      queryClient.invalidateQueries({ queryKey: ['guest-overview'] });
      setCreateOpen(false);
      setCode('');
      setTitleEn('');
      setTitleFa('');
      setDescriptionEn('');
      setDescriptionFa('');
      setDiscountLabel('20% OFF');
      toast.push({
        title: isFa ? 'پیشنهاد جدید منتشر شد' : 'Special Offer Published',
        body: isFa
          ? 'مهمانان هم‌اکنون می‌توانند آن را در پورتال خود ببینند.'
          : 'Now live in the Guest Portal offers showcase.',
        tone: 'success',
      });
    },
    onError: (err: Error) => toast.push({ title: 'Create Failed', body: err.message, tone: 'error' }),
  });

  const offers = offersQuery.data || [];
  const activeCount = offers.filter((o) => o.isActive).length;

  return (
    <div className="space-y-4">
      <div className="rounded-lg border border-zinc-200 bg-zinc-50 p-3.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Badge tone="indigo">
            <Sparkles className="w-3 h-3" />
            {activeCount} / {offers.length} {isFa ? 'پیشنهاد فعال' : 'Live in Guest Portal'}
          </Badge>
          <span className="text-xs text-zinc-500">
            {isFa
              ? 'تغییرات بدون نیاز به بارگذاری مجدد در پورتال مهمان نمایش داده می‌شوند.'
              : 'Active offers appear immediately in Suite 1208 Guest Portal.'}
          </span>
        </div>
        <Button
          size="sm"
          onClick={() => setCreateOpen(true)}
          className="bg-indigo-600 hover:bg-indigo-700 text-white"
        >
          <Plus className="w-3.5 h-3.5" />
          {isFa ? 'افزودن پیشنهاد جدید' : 'Create Offer'}
        </Button>
      </div>

      {offersQuery.isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-52" />
          ))}
        </div>
      ) : offersQuery.isError ? (
        <ErrorBanner message={(offersQuery.error as Error).message} onRetry={() => offersQuery.refetch()} />
      ) : offers.length === 0 ? (
        <EmptyState
          title={isFa ? 'پیشنهادی ثبت نشده است' : 'No special offers yet'}
          description={isFa ? 'نخستین پیشنهاد ویژه مهمانان را ایجاد کنید.' : 'Create your first promotional offer for guests.'}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {offers.map((offer) => (
            <div
              key={offer.id}
              className={cn(
                'rounded-lg border bg-white overflow-hidden flex flex-col transition-all',
                offer.isActive ? 'border-zinc-200 shadow-xs' : 'border-zinc-200/70 bg-zinc-50/70 opacity-80',
              )}
            >
              <div className="p-4 flex-1 space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Badge tone="indigo">{offer.category}</Badge>
                    <Badge tone={offer.isActive ? 'success' : 'neutral'}>
                      {offer.isActive ? (isFa ? 'فعال' : 'Active') : isFa ? 'متوقف' : 'Inactive'}
                    </Badge>
                  </div>
                  <span className="inline-flex items-center gap-1 rounded bg-amber-50 border border-amber-200 px-2 py-0.5 text-[11px] font-bold text-amber-800 whitespace-nowrap">
                    <Tag className="w-3 h-3" />
                    {offer.discountLabel}
                  </span>
                </div>

                <div>
                  <h4 className="font-semibold text-zinc-900 text-sm leading-snug">
                    {isFa ? offer.titleFa : offer.titleEn}
                  </h4>
                  <p className="text-[11px] font-mono text-zinc-400 mt-0.5">{offer.code}</p>
                </div>

                <p className="text-xs text-zinc-600 line-clamp-2 leading-relaxed">
                  {isFa ? offer.descriptionFa : offer.descriptionEn}
                </p>

                <div className="flex items-center gap-1.5 text-[11px] font-mono text-zinc-500 pt-1">
                  <Calendar className="w-3.5 h-3.5" />
                  <span>
                    {isFa ? 'اعتبار تا:' : 'Valid until'}{' '}
                    {new Date(offer.validUntil).toLocaleDateString(locale)}
                  </span>
                </div>
              </div>

              <div className="px-4 py-2.5 bg-zinc-50 border-t border-zinc-200 flex items-center justify-between gap-2">
                <button
                  onClick={() => {
                    setEditing(offer);
                    setEditTitleEn(offer.titleEn);
                    setEditDiscountLabel(offer.discountLabel);
                  }}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-600 hover:text-indigo-700 cursor-pointer"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  {isFa ? 'ویرایش سریع' : 'Quick Edit'}
                </button>

                <button
                  role="switch"
                  aria-checked={offer.isActive}
                  disabled={toggleMutation.isPending && toggleMutation.variables?.id === offer.id}
                  onClick={() => toggleMutation.mutate({ id: offer.id, isActive: !offer.isActive })}
                  className={cn(
                    'relative inline-flex h-6 w-11 items-center rounded-full transition-colors cursor-pointer disabled:opacity-50',
                    offer.isActive ? 'bg-indigo-600' : 'bg-zinc-300',
                  )}
                  aria-label={isFa ? 'تغییر وضعیت فعال بودن' : 'Toggle offer active status'}
                >
                  <span
                    className={cn(
                      'inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform',
                      offer.isActive
                        ? isFa
                          ? '-translate-x-6'
                          : 'translate-x-6'
                        : isFa
                          ? '-translate-x-1'
                          : 'translate-x-1',
                    )}
                  />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Create Offer Modal */}
      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title={isFa ? 'ایجاد پیشنهاد ویژه جدید' : 'Create Guest Special Offer'}
        subtitle={isFa ? 'پیشنهاد بلافاصله در پورتال مهمان نمایش داده می‌شود.' : 'Immediately published to the Guest Portal showcase.'}
        size="lg"
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            createMutation.mutate();
          }}
          className="space-y-4"
        >
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <label className="block">
              <span className="block text-xs font-medium text-zinc-600 mb-1.5">
                {isFa ? 'کد پیشنهاد' : 'Offer Code'}
              </span>
              <input
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="SPA-WEEKEND"
                className="w-full h-10 rounded-md border border-zinc-300 px-3 text-sm font-mono focus:border-indigo-600 focus:outline-none"
              />
            </label>
            <label className="block">
              <span className="block text-xs font-medium text-zinc-600 mb-1.5">
                {isFa ? 'دسته‌بندی' : 'Category'}
              </span>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full h-10 rounded-md border border-zinc-300 px-3 text-sm focus:border-indigo-600 focus:outline-none"
              >
                {OFFER_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c.replace(/_/g, ' ')}
                  </option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="block text-xs font-medium text-zinc-600 mb-1.5">
                {isFa ? 'برچسب تخفیف *' : 'Discount Label *'}
              </span>
              <input
                required
                value={discountLabel}
                onChange={(e) => setDiscountLabel(e.target.value)}
                placeholder="25% OFF"
                className="w-full h-10 rounded-md border border-zinc-300 px-3 text-sm font-semibold focus:border-indigo-600 focus:outline-none"
              />
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="block">
              <span className="block text-xs font-medium text-zinc-600 mb-1.5">
                {isFa ? 'عنوان (انگلیسی) *' : 'Title (EN) *'}
              </span>
              <input
                required
                value={titleEn}
                onChange={(e) => setTitleEn(e.target.value)}
                placeholder="Sunset Rooftop Tasting Menu"
                className="w-full h-10 rounded-md border border-zinc-300 px-3 text-sm focus:border-indigo-600 focus:outline-none"
              />
            </label>
            <label className="block">
              <span className="block text-xs font-medium text-zinc-600 mb-1.5">
                {isFa ? 'عنوان (فارسی)' : 'Title (FA)'}
              </span>
              <input
                dir="rtl"
                value={titleFa}
                onChange={(e) => setTitleFa(e.target.value)}
                placeholder="منوی شام غروب روف‌تاپ"
                className="w-full h-10 rounded-md border border-zinc-300 px-3 text-sm focus:border-indigo-600 focus:outline-none"
              />
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="block">
              <span className="block text-xs font-medium text-zinc-600 mb-1.5">
                {isFa ? 'توضیحات (انگلیسی)' : 'Description (EN)'}
              </span>
              <textarea
                rows={2}
                value={descriptionEn}
                onChange={(e) => setDescriptionEn(e.target.value)}
                className="w-full rounded-md border border-zinc-300 p-2.5 text-sm focus:border-indigo-600 focus:outline-none"
              />
            </label>
            <label className="block">
              <span className="block text-xs font-medium text-zinc-600 mb-1.5">
                {isFa ? 'توضیحات (فارسی)' : 'Description (FA)'}
              </span>
              <textarea
                dir="rtl"
                rows={2}
                value={descriptionFa}
                onChange={(e) => setDescriptionFa(e.target.value)}
                className="w-full rounded-md border border-zinc-300 p-2.5 text-sm focus:border-indigo-600 focus:outline-none"
              />
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="block">
              <span className="block text-xs font-medium text-zinc-600 mb-1.5">
                {isFa ? 'تصویر پیشنهادی' : 'Image URL'}
              </span>
              <select
                value={imageUrl}
                onChange={(e) => setImageUrl(e.target.value)}
                className="w-full h-10 rounded-md border border-zinc-300 px-3 text-sm font-mono focus:border-indigo-600 focus:outline-none"
              >
                {IMAGE_PRESETS.map((p) => (
                  <option key={p.url} value={p.url}>
                    {p.label} ({p.url})
                  </option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="block text-xs font-medium text-zinc-600 mb-1.5">
                {isFa ? 'تاریخ انقضا' : 'Valid Until'}
              </span>
              <input
                type="date"
                required
                value={validUntil}
                onChange={(e) => setValidUntil(e.target.value)}
                className="w-full h-10 rounded-md border border-zinc-300 px-3 text-sm font-mono focus:border-indigo-600 focus:outline-none"
              />
            </label>
          </div>

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-zinc-100">
            <Button type="button" variant="outline" size="sm" onClick={() => setCreateOpen(false)}>
              {isFa ? 'انصراف' : 'Cancel'}
            </Button>
            <Button
              type="submit"
              size="sm"
              loading={createMutation.isPending}
              className="bg-indigo-600 hover:bg-indigo-700 text-white"
            >
              {isFa ? 'انتشار پیشنهاد' : 'Publish Offer'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Quick Edit Modal */}
      <Modal
        open={Boolean(editing)}
        onClose={() => setEditing(null)}
        title={isFa ? 'ویرایش سریع پیشنهاد' : 'Quick Edit Offer'}
        size="sm"
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            editMutation.mutate();
          }}
          className="space-y-4"
        >
          <label className="block">
            <span className="block text-xs font-medium text-zinc-600 mb-1.5">
              {isFa ? 'عنوان انگلیسی' : 'Title (EN)'}
            </span>
            <input
              required
              value={editTitleEn}
              onChange={(e) => setEditTitleEn(e.target.value)}
              className="w-full h-10 rounded-md border border-zinc-300 px-3 text-sm focus:border-indigo-600 focus:outline-none"
            />
          </label>
          <label className="block">
            <span className="block text-xs font-medium text-zinc-600 mb-1.5">
              {isFa ? 'برچسب تخفیف' : 'Discount Label'}
            </span>
            <input
              required
              value={editDiscountLabel}
              onChange={(e) => setEditDiscountLabel(e.target.value)}
              className="w-full h-10 rounded-md border border-zinc-300 px-3 text-sm font-semibold focus:border-indigo-600 focus:outline-none"
            />
          </label>
          <div className="flex items-center justify-end gap-2 pt-2 border-t border-zinc-100">
            <Button type="button" variant="outline" size="sm" onClick={() => setEditing(null)}>
              {isFa ? 'انصراف' : 'Cancel'}
            </Button>
            <Button
              type="submit"
              size="sm"
              loading={editMutation.isPending}
              className="bg-indigo-600 hover:bg-indigo-700 text-white"
            >
              {isFa ? 'ذخیره' : 'Save Changes'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
