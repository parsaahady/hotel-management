import React, { useState } from 'react';
import { useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useQuery } from '@tanstack/react-query';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  Home,
  UtensilsCrossed,
  Shirt,
  Sparkles,
  Compass,
  Flower2,
  BookOpen,
  MessageSquare,
  Receipt,
  CalendarPlus,
  Tag,
  ShoppingBag,
  Globe,
  Menu,
  X,
} from 'lucide-react';
import { api } from '../../lib/api';
import { useAuth } from '../../context/AuthContext';
import { CartItem, GuestTab } from './types';
import { HomeTab } from './HomeTab';
import { DiningTab } from './DiningTab';
import { LaundryTab } from './LaundryTab';
import { HousekeepingTab } from './HousekeepingTab';
import { ConciergeTab } from './ConciergeTab';
import { SpaTab } from './SpaTab';
import { DirectoryTab } from './DirectoryTab';
import { MessagesTab } from './MessagesTab';
import { FolioTab } from './FolioTab';
import { ExtendStayTab } from './ExtendStayTab';
import { OffersTab } from './OffersTab';

interface NavDef {
  id: GuestTab;
  labelEn: string;
  labelFa: string;
  icon: React.FC<{ className?: string }>;
}

const NAV_ITEMS: NavDef[] = [
  { id: 'home', labelEn: 'Home', labelFa: 'صفحه اصلی', icon: Home },
  { id: 'dining', labelEn: 'Dining & Room Service', labelFa: 'رستوران و روم‌سرویس', icon: UtensilsCrossed },
  { id: 'laundry', labelEn: 'Laundry & Valet', labelFa: 'لاندری و خشکشویی', icon: Shirt },
  { id: 'housekeeping', labelEn: 'Housekeeping', labelFa: 'خانه‌داری', icon: Sparkles },
  { id: 'concierge', labelEn: 'Concierge & Transport', labelFa: 'کانسیرژ و ترانسفر', icon: Compass },
  { id: 'spa', labelEn: 'Spa & Wellness', labelFa: 'اسپا و سلامت', icon: Flower2 },
  { id: 'directory', labelEn: 'Hotel Directory', labelFa: 'راهنمای هتل', icon: BookOpen },
  { id: 'messages', labelEn: 'Messages & Feedback', labelFa: 'پیام‌ها و بازخورد', icon: MessageSquare },
  { id: 'folio', labelEn: 'My Bill & Folio', labelFa: 'صورت‌حساب من', icon: Receipt },
  { id: 'extend', labelEn: 'Extend My Stay', labelFa: 'تمدید اقامت', icon: CalendarPlus },
  { id: 'offers', labelEn: 'Special Offers', labelFa: 'پیشنهادهای ویژه', icon: Tag },
];

export const GuestPortal: React.FC = () => {
  const params = useParams<{ roomNumber: string }>();
  const roomNumber = params.roomNumber || '1208';
  const { i18n } = useTranslation();
  const { socketConnected } = useAuth();
  const reduce = useReducedMotion();
  const isRtl = i18n.language.startsWith('fa');

  const [activeTab, setActiveTab] = useState<GuestTab>('home');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  // Lifted dining cart so header tray pill works from any tab
  const [cart, setCart] = useState<CartItem[]>([]);
  const [cartOpen, setCartOpen] = useState(false);
  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);

  const overviewQuery = useQuery({
    queryKey: ['guest-overview', roomNumber],
    queryFn: () => api.get(`/api/guest/room/${roomNumber}/overview`),
  });

  const activeCounts = overviewQuery.data?.activeCounts;

  const navigateTo = (tab: GuestTab) => {
    setActiveTab(tab);
    setMobileNavOpen(false);
    window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
  };

  const toggleLanguage = () => {
    const next = isRtl ? 'en' : 'fa';
    i18n.changeLanguage(next);
    document.documentElement.dir = next === 'fa' ? 'rtl' : 'ltr';
    document.documentElement.lang = next;
  };

  const openTray = () => {
    setActiveTab('dining');
    setCartOpen(true);
  };

  const getBadgeCount = (id: GuestTab): number => {
    if (!activeCounts) return 0;
    if (id === 'dining') return activeCounts.orders || 0;
    if (id === 'laundry') return activeCounts.laundry || 0;
    if (id === 'housekeeping') return activeCounts.housekeeping || 0;
    if (id === 'messages') return activeCounts.unreadMessages || 0;
    return 0;
  };

  const renderContent = () => {
    const shared = { roomNumber, isRtl, onNavigate: navigateTo };
    switch (activeTab) {
      case 'home':
        return <HomeTab {...shared} />;
      case 'dining':
        return (
          <DiningTab
            {...shared}
            cart={cart}
            setCart={setCart}
            cartOpen={cartOpen}
            setCartOpen={setCartOpen}
          />
        );
      case 'laundry':
        return <LaundryTab {...shared} />;
      case 'housekeeping':
        return <HousekeepingTab {...shared} />;
      case 'concierge':
        return <ConciergeTab {...shared} />;
      case 'spa':
        return <SpaTab {...shared} />;
      case 'directory':
        return <DirectoryTab {...shared} />;
      case 'messages':
        return <MessagesTab {...shared} />;
      case 'folio':
        return <FolioTab {...shared} />;
      case 'extend':
        return <ExtendStayTab {...shared} />;
      case 'offers':
        return <OffersTab {...shared} />;
      default:
        return <HomeTab {...shared} />;
    }
  };

  return (
    <div
      dir={isRtl ? 'rtl' : 'ltr'}
      className="min-h-screen bg-[#FAF7F2] text-[#1C1917] flex"
    >
      {/* Desktop / Tablet Landscape Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-72 shrink-0 border-e border-[#E7DFD1] bg-[#FFFDF9] sticky top-0 h-screen">
        {/* Brand Monogram */}
        <div className="px-6 py-6 border-b border-[#EFE8DC]">
          <button
            type="button"
            onClick={() => navigateTo('home')}
            className="text-start w-full cursor-pointer group"
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#1C1917] text-[#D4AF6A] font-display text-2xl font-semibold flex items-center justify-center shadow-xs">
                A
              </div>
              <div className="leading-tight">
                <p className="font-display text-2xl font-semibold tracking-tight text-[#1C1917]">
                  Aurelia
                </p>
                <p className="text-[10px] uppercase tracking-[0.2em] text-[#8A6A2F] font-semibold">
                  {isRtl ? `سوئیت ${roomNumber}` : `Suite ${roomNumber}`}
                </p>
              </div>
            </div>
          </button>
        </div>

        {/* Nav Links */}
        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            const badge = getBadgeCount(item.id);
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => navigateTo(item.id)}
                className={`w-full flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all min-h-[44px] cursor-pointer ${
                  active
                    ? 'bg-[#F4ECDC] text-[#1C1917] font-semibold border border-[#E2D0AB]'
                    : 'text-[#57534E] hover:bg-[#F2ECE1]/60 hover:text-[#1C1917] border border-transparent'
                }`}
              >
                <span className="flex items-center gap-3 min-w-0">
                  <Icon
                    className={`w-[18px] h-[18px] shrink-0 ${
                      active ? 'text-[#8A6A2F]' : 'text-[#78716C]'
                    }`}
                  />
                  <span className="truncate">{isRtl ? item.labelFa : item.labelEn}</span>
                </span>
                {badge > 0 && (
                  <span className="rounded-full bg-[#B8924A] text-[#1C1917] px-2 py-0.5 text-[10px] font-bold tabular-nums">
                    {badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Bottom Status Footer (with room above DemoSwitcherBar) */}
        <div className="px-5 py-4 pb-16 border-t border-[#EFE8DC] text-xs text-[#57534E] space-y-2">
          <div className="flex items-center gap-2">
            <span
              className={`w-2 h-2 rounded-full ${
                socketConnected ? 'bg-emerald-500' : 'bg-amber-500 animate-pulse'
              }`}
            />
            <span>
              {socketConnected
                ? isRtl
                  ? 'همگام‌سازی زنده فعال'
                  : 'Live Concierge Sync'
                : isRtl
                  ? 'در حال اتصال...'
                  : 'Connecting…'}
            </span>
          </div>
          <p className="text-[11px] text-[#8A6A2F]">
            {isRtl ? 'پورتال اختصاصی تبلت داخل اتاق' : 'In-Room Tablet Sanctuary'}
          </p>
        </div>
      </aside>

      {/* Mobile Navigation Drawer */}
      <AnimatePresence>
        {mobileNavOpen && (
          <div className="fixed inset-0 z-50 lg:hidden flex">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileNavOpen(false)}
              className="absolute inset-0 bg-[#1C1917]/50 backdrop-blur-xs"
            />
            <motion.aside
              initial={reduce ? false : { x: isRtl ? '100%' : '-100%' }}
              animate={{ x: 0 }}
              exit={reduce ? undefined : { x: isRtl ? '100%' : '-100%' }}
              transition={{ type: 'spring', stiffness: 320, damping: 32 }}
              className="relative z-10 w-80 max-w-[85vw] bg-[#FFFDF9] h-full shadow-2xl border-e border-[#E7DFD1] flex flex-col"
            >
              <div className="px-5 py-5 border-b border-[#EFE8DC] flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-[#1C1917] text-[#D4AF6A] font-display text-xl font-semibold flex items-center justify-center">
                    A
                  </div>
                  <div>
                    <p className="font-display text-xl font-semibold">Aurelia</p>
                    <p className="text-[10px] uppercase tracking-widest text-[#8A6A2F] font-semibold">
                      {isRtl ? `سوئیت ${roomNumber}` : `Suite ${roomNumber}`}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setMobileNavOpen(false)}
                  className="p-2 rounded-xl hover:bg-[#F2ECE1] min-w-[44px] min-h-[44px] flex items-center justify-center cursor-pointer"
                  aria-label="Close navigation"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <nav className="flex-1 overflow-y-auto px-3 py-4 pb-20 space-y-1">
                {NAV_ITEMS.map((item) => {
                  const Icon = item.icon;
                  const active = activeTab === item.id;
                  const badge = getBadgeCount(item.id);
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => navigateTo(item.id)}
                      className={`w-full flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium min-h-[46px] cursor-pointer ${
                        active
                          ? 'bg-[#F4ECDC] text-[#1C1917] font-semibold border border-[#E2D0AB]'
                          : 'text-[#57534E] hover:bg-[#F2ECE1]/60'
                      }`}
                    >
                      <span className="flex items-center gap-3">
                        <Icon className={`w-5 h-5 ${active ? 'text-[#8A6A2F]' : 'text-[#78716C]'}`} />
                        {isRtl ? item.labelFa : item.labelEn}
                      </span>
                      {badge > 0 && (
                        <span className="rounded-full bg-[#B8924A] text-[#1C1917] px-2 py-0.5 text-[10px] font-bold">
                          {badge}
                        </span>
                      )}
                    </button>
                  );
                })}
              </nav>
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Sticky Editorial Top Bar */}
        <header className="sticky top-0 z-30 bg-[#FAF7F2]/90 backdrop-blur-md border-b border-[#E7DFD1] px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              className="lg:hidden p-2 rounded-xl border border-[#DFD5C5] bg-[#FFFDF9] min-w-[44px] min-h-[44px] flex items-center justify-center cursor-pointer"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5 text-[#1C1917]" />
            </button>
            <div className="min-w-0">
              <p className="text-[10px] uppercase tracking-[0.18em] text-[#8A6A2F] font-semibold truncate">
                {isRtl ? `سوئیت ${roomNumber} · آورلیا` : `Suite ${roomNumber} · Aurelia Grand`}
              </p>
              <p className="text-sm font-semibold text-[#1C1917] truncate">
                {(() => {
                  const current = NAV_ITEMS.find((n) => n.id === activeTab);
                  return current ? (isRtl ? current.labelFa : current.labelEn) : '';
                })()}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={openTray}
              className="inline-flex items-center gap-2 rounded-xl border border-[#DFD5C5] bg-[#FFFDF9] hover:border-[#B8924A] px-3.5 py-2 text-xs font-semibold text-[#1C1917] min-h-[42px] transition-colors cursor-pointer"
            >
              <ShoppingBag className="w-4 h-4 text-[#8A6A2F]" />
              <span className="hidden sm:inline">{isRtl ? 'سبد غذا' : 'Tray'}</span>
              {cartCount > 0 && (
                <span className="rounded-full bg-[#B8924A] text-[#1C1917] px-1.5 py-0.5 text-[10px] font-bold tabular-nums">
                  {cartCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={toggleLanguage}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#DFD5C5] bg-[#FFFDF9] hover:border-[#B8924A] px-3 py-2 text-xs font-semibold text-[#1C1917] min-h-[42px] transition-colors cursor-pointer"
            >
              <Globe className="w-4 h-4 text-[#8A6A2F]" />
              <span>{isRtl ? 'EN' : 'فارسی'}</span>
            </button>
          </div>
        </header>

        {/* Scrollable Quick Tab Pill Strip for Tablet Portrait / Mobile */}
        <div className="lg:hidden border-b border-[#EFE8DC] bg-[#FFFDF9] px-4 py-2 overflow-x-auto flex items-center gap-1.5">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => navigateTo(item.id)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-medium whitespace-nowrap min-h-[40px] border transition-all cursor-pointer ${
                  active
                    ? 'bg-[#1C1917] text-[#FAF7F2] border-[#1C1917]'
                    : 'bg-[#FAF7F2] text-[#57534E] border-[#E7DFD1]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {isRtl ? item.labelFa : item.labelEn}
              </button>
            );
          })}
        </div>

        {/* Active View Content — pb-24 ensures clearance over DemoSwitcherBar */}
        <main className="flex-1 px-4 sm:px-6 lg:px-10 py-6 lg:py-8 pb-24 max-w-[1440px] w-full mx-auto">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={reduce ? false : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reduce ? undefined : { opacity: 0, y: -6 }}
              transition={{ duration: 0.2 }}
            >
              {renderContent()}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>
    </div>
  );
};
