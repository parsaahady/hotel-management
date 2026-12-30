import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  Plus,
  Edit3,
  Archive,
  Clock,
  CheckCircle2,
  Ban,
  BedDouble,
  Utensils,
} from 'lucide-react';
import { formatMoney } from '@hotel-os/shared';
import {
  Modal,
  Button,
  Skeleton,
  ErrorBanner,
  useToast,
  cn,
} from '../../design-system/components';
import { api } from '../../lib/api';
import { MenuCategoryDto, MenuItemDto, MENU_IMAGE_PRESETS, parseJsonList } from './types';

interface MenuStudioTabProps {
  isFa: boolean;
}

export const MenuStudioTab: React.FC<MenuStudioTabProps> = ({ isFa }) => {
  const queryClient = useQueryClient();
  const toast = useToast();

  const [addOpen, setAddOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<MenuItemDto | null>(null);
  const [archiveItem, setArchiveItem] = useState<MenuItemDto | null>(null);

  // Add item form
  const [categoryId, setCategoryId] = useState('');
  const [nameEn, setNameEn] = useState('');
  const [nameFa, setNameFa] = useState('');
  const [descriptionEn, setDescriptionEn] = useState('');
  const [priceUsd, setPriceUsd] = useState('24.00');
  const [prepTimeMins, setPrepTimeMins] = useState('20');
  const [imageUrl, setImageUrl] = useState(MENU_IMAGE_PRESETS[0].url);
  const [isRoomService, setIsRoomService] = useState(true);

  // Edit price form
  const [editPrice, setEditPrice] = useState('');
  const [editPrep, setEditPrep] = useState('');
  const [editNameEn, setEditNameEn] = useState('');

  const menuQuery = useQuery<MenuCategoryDto[]>({
    queryKey: ['restaurant', 'menu'],
    queryFn: () => api.get('/api/restaurant/menu'),
  });

  const categories = menuQuery.data ?? [];

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ['restaurant'] });
    queryClient.invalidateQueries({ queryKey: ['guest-menu'] });
  };

  const toggleMutation = useMutation({
    mutationFn: ({ id, isAvailable }: { id: string; isAvailable: boolean }) =>
      api.patch(`/api/restaurant/menu/items/${id}`, { isAvailable }),
    onSuccess: (item) => {
      invalidate();
      toast.push({
        title: item.isAvailable
          ? isFa
            ? `${item.nameFa} موجود شد`
            : `${item.nameEn} is now Available`
          : isFa
            ? `${item.nameFa} ناموجود (86) شد`
            : `${item.nameEn} marked 86 Unavailable`,
        tone: item.isAvailable ? 'success' : 'warning',
      });
    },
    onError: (err: any) => toast.push({ title: 'Error', body: err.message, tone: 'error' }),
  });

  const createMutation = useMutation({
    mutationFn: () =>
      api.post('/api/restaurant/menu/items', {
        categoryId: categoryId || categories[0]?.id,
        nameEn: nameEn.trim(),
        nameFa: nameFa.trim() || nameEn.trim(),
        descriptionEn: descriptionEn.trim(),
        priceCents: Math.round(parseFloat(priceUsd) * 100),
        prepTimeMins: Number(prepTimeMins) || 20,
        imageUrl,
        isRoomService,
        isAvailable: true,
      }),
    onSuccess: () => {
      setAddOpen(false);
      setNameEn('');
      setNameFa('');
      setDescriptionEn('');
      invalidate();
      toast.push({
        title: isFa ? 'آیتم جدید به منو اضافه شد' : 'Dish added to menu',
        body: isFa ? 'پورتال مهمان بلافاصله به‌روزرسانی شد.' : 'Guest Portal menu updated in real time.',
        tone: 'success',
      });
    },
    onError: (err: any) => toast.push({ title: 'Error', body: err.message, tone: 'error' }),
  });

  const editMutation = useMutation({
    mutationFn: () =>
      api.patch(`/api/restaurant/menu/items/${editingItem!.id}`, {
        nameEn: editNameEn.trim(),
        priceCents: Math.round(parseFloat(editPrice) * 100),
        prepTimeMins: Number(editPrep) || 20,
      }),
    onSuccess: () => {
      setEditingItem(null);
      invalidate();
      toast.push({ title: isFa ? 'تغییرات قیمت و مشخصات ذخیره شد' : 'Dish updated', tone: 'success' });
    },
    onError: (err: any) => toast.push({ title: 'Error', body: err.message, tone: 'error' }),
  });

  const archiveMutation = useMutation({
    mutationFn: (id: string) => api.del(`/api/restaurant/menu/items/${id}`),
    onSuccess: () => {
      setArchiveItem(null);
      invalidate();
      toast.push({ title: isFa ? 'آیتم بایگانی شد' : 'Dish archived from menu', tone: 'warning' });
    },
    onError: (err: any) => toast.push({ title: 'Error', body: err.message, tone: 'error' }),
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#3A322B] bg-[#1F1B18] p-4">
        <div>
          <h2 className="text-base font-bold text-[#F5EFE6]">
            {isFa ? 'استودیو مدیریت منو (Menu Studio)' : 'Culinary Menu Studio'}
          </h2>
          <p className="text-xs text-[#B8ADA0]">
            {isFa
              ? 'هر تغییر قیمت یا موجودی (86) بلافاصله روی تبلت مهمانان اعمال می‌شود.'
              : 'Availability (86) toggles and price updates broadcast live to all Guest Portals.'}
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            if (!categoryId && categories[0]) setCategoryId(categories[0].id);
            setAddOpen(true);
          }}
          className="inline-flex items-center gap-2 rounded-xl bg-[#D95D39] hover:bg-[#E06A47] text-[#141210] font-bold text-xs px-4 py-2.5 min-h-[44px] transition-colors cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          {isFa ? 'افزودن آیتم جدید' : 'Add Menu Item'}
        </button>
      </div>

      {menuQuery.isLoading && (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <Skeleton key={i} className="h-64 bg-[#1F1B18]" />
          ))}
        </div>
      )}

      {menuQuery.isError && (
        <ErrorBanner
          message={(menuQuery.error as Error)?.message || 'Failed to load menu'}
          onRetry={() => menuQuery.refetch()}
        />
      )}

      {categories.map((cat) => (
        <section key={cat.id} className="space-y-3">
          <div className="flex items-center gap-2 px-1">
            <Utensils className="w-4 h-4 text-[#D95D39]" />
            <h3 className="text-sm font-bold uppercase tracking-wider text-[#F5EFE6]">
              {isFa ? cat.nameFa : cat.nameEn}
            </h3>
            <span className="text-xs text-[#B8ADA0] tabular-nums">({cat.items.length})</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5">
            {cat.items.map((item) => {
              const dietary = parseJsonList(item.dietaryTagsJson);
              return (
                <div
                  key={item.id}
                  className={cn(
                    'rounded-xl border bg-[#1F1B18] overflow-hidden flex flex-col transition-all',
                    item.isAvailable ? 'border-[#3A322B]' : 'border-red-500/40 opacity-80',
                  )}
                >
                  <div className="relative h-40 bg-[#29231F] overflow-hidden">
                    <img
                      src={item.imageUrl || '/images/dining-saffron-risotto.jpg'}
                      alt={item.nameEn}
                      className={cn('w-full h-full object-cover transition-transform duration-300', !item.isAvailable && 'grayscale')}
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#141210]/90 via-transparent to-transparent" />
                    <div className="absolute top-2.5 end-2.5 flex items-center gap-1.5">
                      {item.isRoomService && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#141210]/85 border border-[#3A322B] text-[10px] font-bold text-[#F5EFE6]">
                          <BedDouble className="w-3 h-3 text-[#D95D39]" />
                          RS
                        </span>
                      )}
                      <span
                        className={cn(
                          'inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold border',
                          item.isAvailable
                            ? 'bg-[#0D2E1D]/95 text-[#86EFAC] border-[#2F855A]'
                            : 'bg-[#3B0A0A]/95 text-[#FCA5A5] border-red-500/60',
                        )}
                      >
                        {item.isAvailable ? (isFa ? 'موجود' : 'AVAILABLE') : '86 UNAVAIL'}
                      </span>
                    </div>
                    <div className="absolute bottom-2.5 inset-x-3 flex items-end justify-between gap-2">
                      <h4 className="font-bold text-[#F5EFE6] text-sm leading-tight truncate">
                        {isFa ? item.nameFa : item.nameEn}
                      </h4>
                      <span className="font-mono font-bold text-[#F2B84B] text-base tabular-nums shrink-0">
                        {formatMoney(item.priceCents)}
                      </span>
                    </div>
                  </div>

                  <div className="p-3.5 flex-1 flex flex-col justify-between gap-3">
                    <div className="space-y-2">
                      <p className="text-xs text-[#B8ADA0] line-clamp-2 leading-relaxed">
                        {isFa ? item.descriptionFa || item.descriptionEn : item.descriptionEn}
                      </p>
                      <div className="flex flex-wrap items-center gap-1.5 text-[10px]">
                        <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-[#29231F] text-[#B8ADA0] border border-[#3A322B]">
                          <Clock className="w-3 h-3" /> {item.prepTimeMins}m
                        </span>
                        {dietary.map((d) => (
                          <span key={d} className="px-1.5 py-0.5 rounded bg-[#0D2E1D] text-[#86EFAC] border border-[#2F855A]/50">
                            {d}
                          </span>
                        ))}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 pt-2 border-t border-[#3A322B]">
                      <button
                        type="button"
                        disabled={toggleMutation.isPending}
                        onClick={() => toggleMutation.mutate({ id: item.id, isAvailable: !item.isAvailable })}
                        className={cn(
                          'flex-1 min-h-[40px] rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer',
                          item.isAvailable
                            ? 'bg-[#3B0A0A] hover:bg-red-900/70 text-[#FCA5A5] border border-red-500/40'
                            : 'bg-[#2F855A] hover:bg-[#38A169] text-white',
                        )}
                      >
                        {item.isAvailable ? (
                          <>
                            <Ban className="w-3.5 h-3.5" />
                            {isFa ? 'اعلام ناموجودی (86)' : '86 Mark Unavailable'}
                          </>
                        ) : (
                          <>
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            {isFa ? 'موجود کردن آیتم' : 'Restore Available'}
                          </>
                        )}
                      </button>

                      <button
                        type="button"
                        title={isFa ? 'ویرایش قیمت' : 'Edit price & details'}
                        onClick={() => {
                          setEditingItem(item);
                          setEditNameEn(item.nameEn);
                          setEditPrice((item.priceCents / 100).toFixed(2));
                          setEditPrep(String(item.prepTimeMins));
                        }}
                        className="min-h-[40px] w-10 rounded-lg border border-[#3A322B] bg-[#29231F] hover:bg-[#3A322B] text-[#F5EFE6] flex items-center justify-center cursor-pointer"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>

                      <button
                        type="button"
                        title={isFa ? 'بایگانی' : 'Archive dish'}
                        onClick={() => setArchiveItem(item)}
                        className="min-h-[40px] w-10 rounded-lg border border-[#3A322B] bg-[#29231F] hover:bg-[#3B0A0A] text-[#FCA5A5] flex items-center justify-center cursor-pointer"
                      >
                        <Archive className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      ))}

      {/* Add Menu Item Modal */}
      <Modal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        dark
        title={isFa ? 'افزودن غذای جدید به منو' : 'Add New Menu Item'}
      >
        <form
          className="space-y-3.5"
          onSubmit={(e) => {
            e.preventDefault();
            createMutation.mutate();
          }}
        >
          <label className="block">
            <span className="block text-xs font-medium text-[#B8ADA0] mb-1">Category</span>
            <select
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              className="w-full rounded-lg border border-[#3A322B] bg-[#1E1A17] px-3 py-2 text-sm text-[#F5EFE6] min-h-[40px]"
            >
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {isFa ? c.nameFa : c.nameEn}
                </option>
              ))}
            </select>
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="block">
              <span className="block text-xs font-medium text-[#B8ADA0] mb-1">Name (EN) *</span>
              <input
                required
                value={nameEn}
                onChange={(e) => setNameEn(e.target.value)}
                placeholder="e.g. Truffle Mushroom Pasta"
                className="w-full rounded-lg border border-[#3A322B] bg-[#1E1A17] px-3 py-2 text-sm text-[#F5EFE6] min-h-[40px]"
              />
            </label>
            <label className="block">
              <span className="block text-xs font-medium text-[#B8ADA0] mb-1">Name (FA)</span>
              <input
                value={nameFa}
                onChange={(e) => setNameFa(e.target.value)}
                placeholder="مثلاً پاستا قارچ ترافل"
                className="w-full rounded-lg border border-[#3A322B] bg-[#1E1A17] px-3 py-2 text-sm text-[#F5EFE6] min-h-[40px]"
              />
            </label>
          </div>
          <label className="block">
            <span className="block text-xs font-medium text-[#B8ADA0] mb-1">Description</span>
            <textarea
              rows={2}
              value={descriptionEn}
              onChange={(e) => setDescriptionEn(e.target.value)}
              className="w-full rounded-lg border border-[#3A322B] bg-[#1E1A17] px-3 py-2 text-sm text-[#F5EFE6]"
            />
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label className="block">
              <span className="block text-xs font-medium text-[#B8ADA0] mb-1">Price (USD) *</span>
              <input
                type="number"
                step="0.01"
                min="1"
                required
                value={priceUsd}
                onChange={(e) => setPriceUsd(e.target.value)}
                className="w-full rounded-lg border border-[#3A322B] bg-[#1E1A17] px-3 py-2 text-sm text-[#F5EFE6] min-h-[40px]"
              />
            </label>
            <label className="block">
              <span className="block text-xs font-medium text-[#B8ADA0] mb-1">Prep Time (mins)</span>
              <input
                type="number"
                min="5"
                value={prepTimeMins}
                onChange={(e) => setPrepTimeMins(e.target.value)}
                className="w-full rounded-lg border border-[#3A322B] bg-[#1E1A17] px-3 py-2 text-sm text-[#F5EFE6] min-h-[40px]"
              />
            </label>
          </div>
          <label className="block">
            <span className="block text-xs font-medium text-[#B8ADA0] mb-1">Dish Photography</span>
            <select
              value={imageUrl}
              onChange={(e) => setImageUrl(e.target.value)}
              className="w-full rounded-lg border border-[#3A322B] bg-[#1E1A17] px-3 py-2 text-sm text-[#F5EFE6] min-h-[40px]"
            >
              {MENU_IMAGE_PRESETS.map((p) => (
                <option key={p.url} value={p.url}>
                  {p.label}
                </option>
              ))}
            </select>
          </label>
          <label className="flex items-center gap-2 text-xs text-[#F5EFE6] cursor-pointer">
            <input
              type="checkbox"
              checked={isRoomService}
              onChange={(e) => setIsRoomService(e.target.checked)}
            />
            {isFa ? 'قابل سفارش برای روم سرویس' : 'Available for Room Service delivery'}
          </label>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="ghost" className="text-[#B8ADA0] hover:bg-[#29231F]" onClick={() => setAddOpen(false)}>
              {isFa ? 'انصراف' : 'Cancel'}
            </Button>
            <Button
              type="submit"
              loading={createMutation.isPending}
              className="bg-[#D95D39] hover:bg-[#E06A47] text-[#141210] font-bold"
            >
              {isFa ? 'افزودن به منو' : 'Publish Dish'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Edit Price Modal */}
      <Modal
        open={Boolean(editingItem)}
        onClose={() => setEditingItem(null)}
        dark
        size="sm"
        title={isFa ? 'ویرایش قیمت و زمان آماده‌سازی' : 'Edit Menu Item'}
      >
        {editingItem && (
          <form
            className="space-y-3.5"
            onSubmit={(e) => {
              e.preventDefault();
              editMutation.mutate();
            }}
          >
            <label className="block">
              <span className="block text-xs font-medium text-[#B8ADA0] mb-1">Dish Name (EN)</span>
              <input
                required
                value={editNameEn}
                onChange={(e) => setEditNameEn(e.target.value)}
                className="w-full rounded-lg border border-[#3A322B] bg-[#1E1A17] px-3 py-2 text-sm text-[#F5EFE6] min-h-[40px]"
              />
            </label>
            <div className="grid grid-cols-2 gap-3">
              <label className="block">
                <span className="block text-xs font-medium text-[#B8ADA0] mb-1">Price (USD)</span>
                <input
                  type="number"
                  step="0.01"
                  required
                  value={editPrice}
                  onChange={(e) => setEditPrice(e.target.value)}
                  className="w-full rounded-lg border border-[#3A322B] bg-[#1E1A17] px-3 py-2 text-sm text-[#F5EFE6] min-h-[40px]"
                />
              </label>
              <label className="block">
                <span className="block text-xs font-medium text-[#B8ADA0] mb-1">Prep Mins</span>
                <input
                  type="number"
                  required
                  value={editPrep}
                  onChange={(e) => setEditPrep(e.target.value)}
                  className="w-full rounded-lg border border-[#3A322B] bg-[#1E1A17] px-3 py-2 text-sm text-[#F5EFE6] min-h-[40px]"
                />
              </label>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="ghost" className="text-[#B8ADA0] hover:bg-[#29231F]" onClick={() => setEditingItem(null)}>
                {isFa ? 'انصراف' : 'Cancel'}
              </Button>
              <Button
                type="submit"
                loading={editMutation.isPending}
                className="bg-[#D95D39] hover:bg-[#E06A47] text-[#141210] font-bold"
              >
                {isFa ? 'ذخیره تغییرات' : 'Save Changes'}
              </Button>
            </div>
          </form>
        )}
      </Modal>

      {/* Archive Confirmation Modal */}
      <Modal
        open={Boolean(archiveItem)}
        onClose={() => setArchiveItem(null)}
        dark
        size="sm"
        title={isFa ? 'بایگانی آیتم منو' : 'Archive Menu Item'}
      >
        {archiveItem && (
          <div className="space-y-4">
            <p className="text-sm text-[#B8ADA0]">
              {isFa
                ? `آیا از بایگانی کردن «${archiveItem.nameFa}» مطمئن هستید؟ این آیتم از منوی مهمانان حذف می‌شود.`
                : `Archive "${archiveItem.nameEn}"? It will be immediately removed from the Guest Portal menu.`}
            </p>
            <div className="flex justify-end gap-2">
              <Button variant="ghost" className="text-[#B8ADA0] hover:bg-[#29231F]" onClick={() => setArchiveItem(null)}>
                {isFa ? 'انصراف' : 'Cancel'}
              </Button>
              <Button
                variant="danger"
                loading={archiveMutation.isPending}
                onClick={() => archiveMutation.mutate(archiveItem.id)}
              >
                <Archive className="w-4 h-4" />
                {isFa ? 'تأیید بایگانی' : 'Archive Dish'}
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};
