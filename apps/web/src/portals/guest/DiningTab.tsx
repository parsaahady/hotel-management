import React, { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Clock,
  Plus,
  Minus,
  ShoppingBag,
  Trash2,
  AlertTriangle,
  Leaf,
  CheckCircle2,
  UtensilsCrossed,
  CalendarClock,
  SlidersHorizontal,
} from 'lucide-react';
import { RESTAURANT_STATUS_ORDER, formatMoney } from '@hotel-os/shared';
import { api } from '../../lib/api';
import {
  Badge,
  Button,
  Drawer,
  EmptyState,
  ErrorBanner,
  Input,
  Modal,
  Skeleton,
  StatusStepper,
  useToast,
} from '../../design-system/components';
import {
  CartItem,
  GuestTabProps,
  LUXURY_CARD,
  formatDateTime,
  getStatusTone,
  labelEnum,
  pickText,
  safeParseStringArray,
} from './types';

interface DiningTabProps extends GuestTabProps {
  cart: CartItem[];
  setCart: React.Dispatch<React.SetStateAction<CartItem[]>>;
  cartOpen: boolean;
  setCartOpen: React.Dispatch<React.SetStateAction<boolean>>;
}

export const DiningTab: React.FC<DiningTabProps> = ({
  roomNumber,
  isRtl,
  cart,
  setCart,
  cartOpen,
  setCartOpen,
}) => {
  const qc = useQueryClient();
  const toast = useToast();
  const locale = isRtl ? 'fa-IR' : 'en-US';

  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [viewMode, setViewMode] = useState<'menu' | 'orders'>('menu');
  const [activeItem, setActiveItem] = useState<any | null>(null);
  const [selectedMods, setSelectedMods] = useState<string[]>([]);
  const [itemNotes, setItemNotes] = useState('');
  const [itemQty, setItemQty] = useState(1);

  const [specialInstructions, setSpecialInstructions] = useState('');
  const [scheduledFor, setScheduledFor] = useState('');

  const menuQuery = useQuery({
    queryKey: ['guest-menu', roomNumber],
    queryFn: () => api.get(`/api/guest/room/${roomNumber}/menu`),
  });

  const ordersQuery = useQuery({
    queryKey: ['guest-orders', roomNumber],
    queryFn: () => api.get(`/api/guest/room/${roomNumber}/orders`),
  });

  const placeOrderMutation = useMutation({
    mutationFn: () =>
      api.post(`/api/guest/room/${roomNumber}/orders`, {
        orderType: 'ROOM_SERVICE',
        specialInstructions: specialInstructions.trim() || undefined,
        scheduledFor: scheduledFor || undefined,
        items: cart.map((c) => ({
          menuItemId: c.menuItemId,
          quantity: c.quantity,
          modifiers: c.modifiers,
          notes: c.notes || undefined,
        })),
      }),
    onSuccess: (order) => {
      setCart([]);
      setSpecialInstructions('');
      setScheduledFor('');
      setCartOpen(false);
      setViewMode('orders');
      qc.invalidateQueries({ queryKey: ['guest-orders'] });
      qc.invalidateQueries({ queryKey: ['guest-overview'] });
      qc.invalidateQueries({ queryKey: ['guest-folio'] });
      toast.push({
        title: isRtl ? 'سفارش با موفقیت ثبت شد' : 'Order Sent to Kitchen',
        body: isRtl
          ? `شماره پیگیری: ${order.orderNumber} · تحویل حدود ${order.estimatedMins} دقیقه`
          : `Order ${order.orderNumber} · Estimated ${order.estimatedMins} min`,
        tone: 'success',
      });
    },
    onError: (err: Error) => {
      toast.push({
        title: isRtl ? 'خطا در ثبت سفارش' : 'Could not place order',
        body: err.message,
        tone: 'error',
      });
    },
  });

  const restaurant = menuQuery.data?.restaurant;
  const categories: any[] = menuQuery.data?.categories || [];

  const filteredCategories = useMemo(() => {
    if (selectedCategory === 'ALL') return categories;
    return categories.filter((c) => c.id === selectedCategory);
  }, [categories, selectedCategory]);

  const subtotalCents = useMemo(
    () => cart.reduce((acc, c) => acc + c.unitPriceCents * c.quantity, 0),
    [cart],
  );
  const serviceChargeCents = Math.round(subtotalCents * 0.05);
  const taxCents = Math.round((subtotalCents + serviceChargeCents) * 0.1);
  const totalCents = subtotalCents + serviceChargeCents + taxCents;
  const totalCount = cart.reduce((a, b) => a + b.quantity, 0);

  const openItemModal = (item: any) => {
    setActiveItem(item);
    setSelectedMods([]);
    setItemNotes('');
    setItemQty(1);
  };

  const addItemToCart = () => {
    if (!activeItem) return;
    const key = `${activeItem.id}|${[...selectedMods].sort().join(',')}|${itemNotes.trim()}`;
    setCart((prev) => {
      const existing = prev.find((x) => x.key === key);
      if (existing) {
        return prev.map((x) =>
          x.key === key ? { ...x, quantity: Math.min(20, x.quantity + itemQty) } : x,
        );
      }
      return [
        ...prev,
        {
          key,
          menuItemId: activeItem.id,
          nameEn: activeItem.nameEn,
          nameFa: activeItem.nameFa,
          unitPriceCents: activeItem.priceCents,
          imageUrl: activeItem.imageUrl,
          quantity: itemQty,
          modifiers: selectedMods,
          notes: itemNotes.trim(),
        },
      ];
    });
    toast.push({
      title: isRtl ? 'به سبد اضافه شد' : 'Added to Tray',
      body: `${itemQty}× ${pickText(isRtl, activeItem.nameEn, activeItem.nameFa)}`,
      tone: 'success',
    });
    setActiveItem(null);
  };

  const updateCartQty = (key: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((c) => (c.key === key ? { ...c, quantity: c.quantity + delta } : c))
        .filter((c) => c.quantity > 0),
    );
  };

  const toggleMod = (mod: string) => {
    setSelectedMods((prev) =>
      prev.includes(mod) ? prev.filter((m) => m !== mod) : [...prev, mod],
    );
  };

  if (menuQuery.isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-24 rounded-2xl" />
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <Skeleton key={n} className="h-80 rounded-2xl" />
          ))}
        </div>
      </div>
    );
  }

  if (menuQuery.isError) {
    return (
      <ErrorBanner
        message={(menuQuery.error as Error)?.message || (isRtl ? 'خطا در بارگذاری منو' : 'Unable to load menu.')}
        onRetry={() => menuQuery.refetch()}
      />
    );
  }

  const orders: any[] = ordersQuery.data || [];

  return (
    <div className="space-y-6">
      {/* Header & View Switch */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-widest text-[#8A6A2F]">
            {pickText(isRtl, restaurant?.nameEn, restaurant?.nameFa)}
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#1C1917] mt-0.5">
            {isRtl ? 'رستوران و روم‌سرویس' : 'Dining & In-Room Service'}
          </h1>
          <p className="text-sm text-[#57534E] mt-1">
            {restaurant?.todayHours
              ? isRtl
                ? `ساعت کاری امروز: ${restaurant.todayHours.openTime} تا ${restaurant.todayHours.closeTime}`
                : `Today's hours: ${restaurant.todayHours.openTime} – ${restaurant.todayHours.closeTime}`
              : isRtl
                ? 'سرویس ۲۴ ساعته سوئیت'
                : 'Curated culinary service delivered to your suite'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="inline-flex rounded-xl border border-[#DFD5C5] bg-[#F2ECE1] p-1">
            <button
              type="button"
              onClick={() => setViewMode('menu')}
              className={`px-4 py-2 rounded-lg text-sm font-medium min-h-[40px] transition-colors cursor-pointer ${
                viewMode === 'menu'
                  ? 'bg-[#FFFDF9] text-[#1C1917] shadow-xs'
                  : 'text-[#57534E] hover:text-[#1C1917]'
              }`}
            >
              {isRtl ? 'منو' : 'Menu'}
            </button>
            <button
              type="button"
              onClick={() => setViewMode('orders')}
              className={`px-4 py-2 rounded-lg text-sm font-medium min-h-[40px] transition-colors cursor-pointer inline-flex items-center gap-2 ${
                viewMode === 'orders'
                  ? 'bg-[#FFFDF9] text-[#1C1917] shadow-xs'
                  : 'text-[#57534E] hover:text-[#1C1917]'
              }`}
            >
              {isRtl ? 'سفارش‌های من' : 'My Orders'}
              {orders.length > 0 && (
                <span className="rounded-full bg-[#B8924A]/20 text-[#8A6A2F] px-2 py-0.5 text-[11px] font-bold tabular-nums">
                  {orders.length}
                </span>
              )}
            </button>
          </div>

          <Button
            variant="gold"
            onClick={() => setCartOpen(true)}
            className="min-h-[46px] px-5 rounded-xl"
          >
            <ShoppingBag className="w-4 h-4" />
            {isRtl ? 'سبد سفارش' : 'Your Tray'}
            <span className="rounded-full bg-[#1C1917] text-[#FAF7F2] px-2 py-0.5 text-xs font-bold tabular-nums">
              {totalCount}
            </span>
          </Button>
        </div>
      </div>

      {/* Closed Banner */}
      {restaurant && !restaurant.isOpen && (
        <div className="rounded-2xl border border-amber-300 bg-amber-50 px-5 py-4 flex items-start gap-3 text-amber-900">
          <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5 text-amber-700" />
          <div>
            <p className="text-sm font-semibold">
              {isRtl ? 'رستوران در حال حاضر بسته است' : 'Kitchen is Currently Closed'}
            </p>
            <p className="text-xs mt-0.5 opacity-90">
              {restaurant.temporaryClosureReason ||
                (isRtl
                  ? 'شما می‌توانید منو را مشاهده کرده و برای بازگشایی مجدد سفارش خود را آماده نمایید.'
                  : 'You are welcome to browse the menu and schedule an order for our next service window.')}
            </p>
          </div>
        </div>
      )}

      {viewMode === 'menu' ? (
        <>
          {/* Category Filter Pills */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            <button
              type="button"
              onClick={() => setSelectedCategory('ALL')}
              className={`px-4 py-2.5 rounded-full text-sm font-medium whitespace-nowrap border transition-all min-h-[44px] cursor-pointer ${
                selectedCategory === 'ALL'
                  ? 'bg-[#1C1917] text-[#FAF7F2] border-[#1C1917]'
                  : 'bg-[#FFFDF9] text-[#57534E] border-[#DFD5C5] hover:border-[#B8924A]'
              }`}
            >
              {isRtl ? 'همه دسته‌ها' : 'All Courses'}
            </button>
            {categories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSelectedCategory(cat.id)}
                className={`px-4 py-2.5 rounded-full text-sm font-medium whitespace-nowrap border transition-all min-h-[44px] cursor-pointer ${
                  selectedCategory === cat.id
                    ? 'bg-[#1C1917] text-[#FAF7F2] border-[#1C1917]'
                    : 'bg-[#FFFDF9] text-[#57534E] border-[#DFD5C5] hover:border-[#B8924A]'
                }`}
              >
                {pickText(isRtl, cat.nameEn, cat.nameFa)}
              </button>
            ))}
          </div>

          {/* Menu Sections */}
          <div className="space-y-8">
            {filteredCategories.map((cat) => (
              <section key={cat.id} className="space-y-4">
                <div className="flex items-center justify-between border-b border-[#E7DFD1] pb-2">
                  <h2 className="font-display text-2xl font-semibold text-[#1C1917]">
                    {pickText(isRtl, cat.nameEn, cat.nameFa)}
                  </h2>
                  <span className="text-xs uppercase tracking-wider text-[#8A6A2F] font-semibold">
                    {labelEnum(cat.mealPeriod)}
                  </span>
                </div>

                {(!cat.items || cat.items.length === 0) ? (
                  <EmptyState
                    title={isRtl ? 'آیتمی در این دسته موجود نیست' : 'No dishes available in this course'}
                    icon={<UtensilsCrossed className="w-5 h-5" />}
                  />
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
                    {cat.items.map((item: any) => {
                      const tags = safeParseStringArray(item.dietaryTags);
                      const allergens = safeParseStringArray(item.allergens);
                      const mods = safeParseStringArray(item.modifiers);
                      return (
                        <article
                          key={item.id}
                          className={`${LUXURY_CARD} overflow-hidden flex flex-col justify-between group ${
                            !item.isAvailable ? 'opacity-65' : ''
                          }`}
                        >
                          <div>
                            <div className="relative h-48 overflow-hidden bg-[#F2ECE1]">
                              <img
                                src={item.imageUrl || '/images/dining-saffron-risotto.jpg'}
                                alt={pickText(isRtl, item.nameEn, item.nameFa)}
                                className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                              />
                              <div className="absolute top-3 start-3 flex flex-wrap gap-1.5">
                                {tags.slice(0, 2).map((tag) => (
                                  <span
                                    key={tag}
                                    className="inline-flex items-center gap-1 rounded-full bg-[#FFFDF9]/92 backdrop-blur-xs text-[#1C1917] px-2.5 py-0.5 text-[10px] font-semibold border border-[#E7DFD1]"
                                  >
                                    <Leaf className="w-2.5 h-2.5 text-[#4A6150]" />
                                    {tag}
                                  </span>
                                ))}
                              </div>
                              <div className="absolute bottom-3 end-3 rounded-full bg-[#1C1917]/85 backdrop-blur-xs text-[#FAF7F2] px-3 py-1 text-sm font-semibold tabular-nums">
                                {formatMoney(item.priceCents, 'USD', locale)}
                              </div>
                            </div>

                            <div className="p-4 space-y-2.5">
                              <div className="flex items-start justify-between gap-2">
                                <h3 className="text-base font-semibold text-[#1C1917] leading-snug">
                                  {pickText(isRtl, item.nameEn, item.nameFa)}
                                </h3>
                                <span className="inline-flex items-center gap-1 text-[11px] text-[#57534E] shrink-0 pt-0.5">
                                  <Clock className="w-3.5 h-3.5 text-[#8A6A2F]" />
                                  {item.prepTimeMins}m
                                </span>
                              </div>
                              <p className="text-xs text-[#57534E] leading-relaxed">
                                {pickText(isRtl, item.descriptionEn, item.descriptionFa)}
                              </p>
                              {item.ingredientsEn && (
                                <p className="text-[11px] text-[#78716C]">
                                  <span className="font-semibold text-[#57534E]">
                                    {isRtl ? 'مواد: ' : 'Ingredients: '}
                                  </span>
                                  {item.ingredientsEn}
                                </p>
                              )}
                              {allergens.length > 0 && (
                                <div className="flex flex-wrap items-center gap-1.5 pt-1">
                                  <span className="text-[10px] uppercase tracking-wider text-amber-800 font-semibold">
                                    {isRtl ? 'آلرژن:' : 'Allergens:'}
                                  </span>
                                  {allergens.map((a) => (
                                    <span
                                      key={a}
                                      className="rounded-md bg-amber-50 border border-amber-200 text-amber-900 px-1.5 py-0.5 text-[10px]"
                                    >
                                      {a}
                                    </span>
                                  ))}
                                </div>
                              )}
                            </div>
                          </div>

                          <div className="px-4 pb-4 pt-2 flex items-center justify-between gap-2">
                            <span className="text-[11px] text-[#8A6A2F] inline-flex items-center gap-1">
                              {mods.length > 0 && (
                                <>
                                  <SlidersHorizontal className="w-3 h-3" />
                                  {isRtl ? `${mods.length} گزینه سفارشی` : `${mods.length} options`}
                                </>
                              )}
                            </span>
                            <Button
                              variant={item.isAvailable ? 'gold' : 'secondary'}
                              size="sm"
                              disabled={!item.isAvailable}
                              onClick={() => openItemModal(item)}
                              className="min-h-[44px] px-4 rounded-xl"
                            >
                              {item.isAvailable ? (
                                <>
                                  <Plus className="w-4 h-4" />
                                  {isRtl ? 'افزودن' : 'Add to Tray'}
                                </>
                              ) : isRtl ? (
                                'ناموجود'
                              ) : (
                                'Unavailable'
                              )}
                            </Button>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                )}
              </section>
            ))}
          </div>
        </>
      ) : (
        /* My Orders Live Tracker */
        <section className="space-y-4">
          {ordersQuery.isLoading ? (
            <Skeleton className="h-44 rounded-2xl" />
          ) : orders.length === 0 ? (
            <EmptyState
              title={isRtl ? 'هنوز سفارشی ثبت نکرده‌اید' : 'No dining orders yet'}
              description={
                isRtl
                  ? 'از منوی رستوران غذای دلخواه خود را انتخاب کنید.'
                  : 'Browse our menu to have freshly prepared dishes delivered to your suite.'
              }
              icon={<UtensilsCrossed className="w-6 h-6" />}
              action={
                <Button variant="gold" onClick={() => setViewMode('menu')} className="min-h-[44px] rounded-xl">
                  {isRtl ? 'مشاهده منو' : 'Explore Menu'}
                </Button>
              }
            />
          ) : (
            <div className="space-y-4">
              {orders.map((order) => (
                <div key={order.id} className={`${LUXURY_CARD} p-5 space-y-4`}>
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-sm font-bold text-[#1C1917]">
                          {order.orderNumber}
                        </span>
                        <Badge tone={getStatusTone(order.status)}>
                          {labelEnum(order.status)}
                        </Badge>
                        {order.priority === 'VIP' && <Badge tone="gold">VIP</Badge>}
                      </div>
                      <p className="text-xs text-[#57534E] mt-1">
                        {formatDateTime(order.createdAt, isRtl)} ·{' '}
                        {isRtl
                          ? `زمان تخمینی: ${order.estimatedMins} دقیقه`
                          : `Est. ${order.estimatedMins} mins`}
                      </p>
                    </div>
                    <div className="text-end">
                      <p className="text-base font-bold text-[#1C1917] tabular-nums">
                        {formatMoney(order.totalCents, 'USD', locale)}
                      </p>
                      <p className="text-[11px] text-[#57534E]">
                        {labelEnum(order.folioStatus)}
                      </p>
                    </div>
                  </div>

                  {order.status !== 'CANCELLED' && (
                    <div className="rounded-xl bg-[#FAF7F2] border border-[#EFE8DC] p-3">
                      <StatusStepper
                        steps={RESTAURANT_STATUS_ORDER}
                        current={order.status}
                        accentColor="#B8924A"
                      />
                    </div>
                  )}

                  <ul className="divide-y divide-[#EFE8DC] text-sm">
                    {(order.items || []).map((line: any) => {
                      const lineMods = safeParseStringArray(line.modifiersJson);
                      return (
                        <li key={line.id} className="py-2 flex items-start justify-between gap-3">
                          <div>
                            <p className="font-medium text-[#1C1917]">
                              {line.quantity}× {pickText(isRtl, line.nameEn, line.nameFa)}
                            </p>
                            {lineMods.length > 0 && (
                              <p className="text-xs text-[#8A6A2F]">{lineMods.join(' · ')}</p>
                            )}
                            {line.notes && (
                              <p className="text-xs text-[#57534E] italic">“{line.notes}”</p>
                            )}
                          </div>
                          <span className="text-xs font-semibold text-[#1C1917] tabular-nums shrink-0">
                            {formatMoney(line.lineTotalCents, 'USD', locale)}
                          </span>
                        </li>
                      );
                    })}
                  </ul>

                  {order.specialInstructions && (
                    <p className="text-xs text-[#57534E] bg-[#F2ECE1]/60 rounded-lg px-3 py-2">
                      <strong className="text-[#1C1917]">{isRtl ? 'توضیحات: ' : 'Note: '}</strong>
                      {order.specialInstructions}
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Modifier & Add-to-Cart Modal */}
      <Modal
        open={Boolean(activeItem)}
        onClose={() => setActiveItem(null)}
        title={activeItem ? pickText(isRtl, activeItem.nameEn, activeItem.nameFa) : ''}
        subtitle={
          activeItem
            ? `${formatMoney(activeItem.priceCents, 'USD', locale)} · ${activeItem.prepTimeMins} ${isRtl ? 'دقیقه' : 'min'}`
            : undefined
        }
        size="md"
      >
        {activeItem && (
          <div className="space-y-5">
            <img
              src={activeItem.imageUrl || '/images/dining-saffron-risotto.jpg'}
              alt={pickText(isRtl, activeItem.nameEn, activeItem.nameFa)}
              className="w-full h-44 object-cover rounded-xl"
            />
            <p className="text-sm text-[#57534E] leading-relaxed">
              {pickText(isRtl, activeItem.descriptionEn, activeItem.descriptionFa)}
            </p>

            {safeParseStringArray(activeItem.modifiers).length > 0 && (
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[#8A6A2F] mb-2">
                  {isRtl ? 'شخصی‌سازی سفارش' : 'Preferences & Modifiers'}
                </p>
                <div className="flex flex-wrap gap-2">
                  {safeParseStringArray(activeItem.modifiers).map((mod) => {
                    const active = selectedMods.includes(mod);
                    return (
                      <button
                        key={mod}
                        type="button"
                        onClick={() => toggleMod(mod)}
                        className={`px-3.5 py-2 rounded-xl text-xs font-medium border transition-all min-h-[42px] cursor-pointer inline-flex items-center gap-1.5 ${
                          active
                            ? 'bg-[#B8924A]/20 border-[#B8924A] text-[#1C1917] font-semibold'
                            : 'bg-[#FAF7F2] border-[#DFD5C5] text-[#57534E] hover:border-[#B8924A]'
                        }`}
                      >
                        {active && <CheckCircle2 className="w-3.5 h-3.5 text-[#8A6A2F]" />}
                        {mod}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <Input
              label={isRtl ? 'درخواست ویژه برای سرآشپز' : 'Special Instructions (optional)'}
              placeholder={isRtl ? 'مثال: کم‌نمک، سس جدا...' : 'e.g. No cilantro, sauce on the side'}
              value={itemNotes}
              onChange={(e) => setItemNotes(e.target.value)}
            />

            <div className="flex items-center justify-between gap-4 pt-2 border-t border-[#EFE8DC]">
              <div className="inline-flex items-center gap-3 rounded-xl border border-[#DFD5C5] bg-[#FAF7F2] p-1">
                <button
                  type="button"
                  onClick={() => setItemQty((q) => Math.max(1, q - 1))}
                  className="w-10 h-10 rounded-lg flex items-center justify-center hover:bg-[#FFFDF9] cursor-pointer"
                  aria-label="Decrease quantity"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <span className="w-6 text-center font-semibold tabular-nums">{itemQty}</span>
                <button
                  type="button"
                  onClick={() => setItemQty((q) => Math.min(20, q + 1))}
                  className="w-10 h-10 rounded-lg flex items-center justify-center hover:bg-[#FFFDF9] cursor-pointer"
                  aria-label="Increase quantity"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
              <Button variant="gold" onClick={addItemToCart} className="flex-1 min-h-[46px] rounded-xl">
                {isRtl ? 'افزودن به سبد' : 'Add to Tray'} ·{' '}
                {formatMoney(activeItem.priceCents * itemQty, 'USD', locale)}
              </Button>
            </div>
          </div>
        )}
      </Modal>

      {/* Interactive Cart Drawer */}
      <Drawer
        open={cartOpen}
        onClose={() => setCartOpen(false)}
        title={isRtl ? 'سبد روم‌سرویس' : 'Your Dining Tray'}
        subtitle={isRtl ? `تحویل به سوئیت ${roomNumber}` : `Delivering to Suite ${roomNumber}`}
      >
        {cart.length === 0 ? (
          <EmptyState
            title={isRtl ? 'سبد سفارش خالی است' : 'Your tray is empty'}
            description={
              isRtl
                ? 'آیتم‌های دلخواه خود را از منو انتخاب کنید.'
                : 'Add dishes from the menu to submit your in-suite dining request.'
            }
            icon={<ShoppingBag className="w-6 h-6" />}
          />
        ) : (
          <div className="flex flex-col h-full justify-between gap-6">
            <div className="space-y-3">
              {cart.map((line) => (
                <div
                  key={line.key}
                  className="flex gap-3 rounded-xl border border-[#E7DFD1] bg-[#FAF7F2] p-3"
                >
                  <img
                    src={line.imageUrl || '/images/dining-saffron-risotto.jpg'}
                    alt={pickText(isRtl, line.nameEn, line.nameFa)}
                    className="w-16 h-16 rounded-lg object-cover shrink-0"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-sm font-semibold text-[#1C1917] leading-snug">
                        {pickText(isRtl, line.nameEn, line.nameFa)}
                      </p>
                      <button
                        type="button"
                        onClick={() => updateCartQty(line.key, -line.quantity)}
                        className="text-red-600 p-1 hover:bg-red-50 rounded-md cursor-pointer"
                        aria-label="Remove item"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                    {line.modifiers.length > 0 && (
                      <p className="text-[11px] text-[#8A6A2F] mt-0.5">{line.modifiers.join(' · ')}</p>
                    )}
                    {line.notes && (
                      <p className="text-[11px] text-[#57534E] italic">“{line.notes}”</p>
                    )}
                    <div className="flex items-center justify-between mt-2">
                      <div className="inline-flex items-center gap-2 rounded-lg border border-[#DFD5C5] bg-white px-1 py-0.5">
                        <button
                          type="button"
                          onClick={() => updateCartQty(line.key, -1)}
                          className="w-7 h-7 flex items-center justify-center rounded hover:bg-[#F2ECE1] cursor-pointer"
                          aria-label="Decrease"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className="text-xs font-bold tabular-nums w-5 text-center">
                          {line.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => updateCartQty(line.key, 1)}
                          className="w-7 h-7 flex items-center justify-center rounded hover:bg-[#F2ECE1] cursor-pointer"
                          aria-label="Increase"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <span className="text-sm font-semibold text-[#1C1917] tabular-nums">
                        {formatMoney(line.unitPriceCents * line.quantity, 'USD', locale)}
                      </span>
                    </div>
                  </div>
                </div>
              ))}

              <div className="pt-2 space-y-3">
                <Input
                  label={isRtl ? 'زمان تحویل دلخواه (اختیاری)' : 'Schedule Delivery (optional)'}
                  type="datetime-local"
                  value={scheduledFor}
                  onChange={(e) => setScheduledFor(e.target.value)}
                />
                <label className="block">
                  <span className="block text-xs font-medium text-slate-600 mb-1.5 flex items-center gap-1">
                    <CalendarClock className="w-3.5 h-3.5 text-[#8A6A2F]" />
                    {isRtl ? 'یادداشت برای آشپزخانه و گارسون' : 'Tray & Allergy Instructions'}
                  </span>
                  <textarea
                    rows={2}
                    value={specialInstructions}
                    onChange={(e) => setSpecialInstructions(e.target.value)}
                    placeholder={isRtl ? 'مثال: زنگ نزنید، روی میز کنار پنجره قرار دهید' : 'e.g. Ring softly, extra napkins, nut allergy'}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#B8924A] focus:outline-none focus:ring-2 focus:ring-[#B8924A]/25"
                  />
                </label>
              </div>
            </div>

            <div className="border-t border-[#E7DFD1] pt-4 space-y-3">
              <div className="space-y-1.5 text-sm">
                <div className="flex justify-between text-[#57534E]">
                  <span>{isRtl ? 'جمع جزء' : 'Subtotal'}</span>
                  <span className="tabular-nums">{formatMoney(subtotalCents, 'USD', locale)}</span>
                </div>
                <div className="flex justify-between text-[#57534E]">
                  <span>{isRtl ? 'حق سرویس (۵٪)' : 'Service Charge (5%)'}</span>
                  <span className="tabular-nums">{formatMoney(serviceChargeCents, 'USD', locale)}</span>
                </div>
                <div className="flex justify-between text-[#57534E]">
                  <span>{isRtl ? 'مالیات (۱۰٪)' : 'Tax (10%)'}</span>
                  <span className="tabular-nums">{formatMoney(taxCents, 'USD', locale)}</span>
                </div>
                <div className="flex justify-between text-base font-bold text-[#1C1917] pt-2 border-t border-[#EFE8DC]">
                  <span>{isRtl ? 'جمع کل' : 'Total'}</span>
                  <span className="tabular-nums">{formatMoney(totalCents, 'USD', locale)}</span>
                </div>
              </div>
              <Button
                variant="gold"
                className="w-full min-h-[48px] rounded-xl text-base"
                loading={placeOrderMutation.isPending}
                onClick={() => placeOrderMutation.mutate()}
              >
                {isRtl ? 'ثبت نهایی سفارش' : 'Place Room Service Order'}
              </Button>
              <p className="text-[11px] text-center text-[#57534E]">
                {isRtl
                  ? 'هزینه پس از تحویل به صورت‌حساب اتاق افزوده می‌شود.'
                  : 'Charged to your suite folio upon delivery.'}
              </p>
            </div>
          </div>
        )}
      </Drawer>
    </div>
  );
};
