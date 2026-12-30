import React, { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { motion, useReducedMotion } from 'framer-motion';
import {
  ChefHat,
  Flame,
  BookOpen,
  Clock,
  CalendarDays,
  RefreshCw,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { cn } from '../../design-system/components';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../lib/api';
import { RestaurantDashboardDto } from './types';
import { KdsTab } from './KdsTab';
import { MenuStudioTab } from './MenuStudioTab';
import { WorkingHoursTab } from './WorkingHoursTab';
import { TableReservationsTab } from './TableReservationsTab';

type RestaurantTab = 'kds' | 'menu' | 'hours' | 'reservations';

export const RestaurantPortal: React.FC = () => {
  const { i18n } = useTranslation();
  const isFa = i18n.language === 'fa';
  const reduce = useReducedMotion();
  const { user, socketConnected } = useAuth();
  const queryClient = useQueryClient();

  const [tab, setTab] = useState<RestaurantTab>('kds');
  const [refreshing, setRefreshing] = useState(false);

  const dashQuery = useQuery<RestaurantDashboardDto>({
    queryKey: ['restaurant', 'dashboard'],
    queryFn: () => api.get('/api/restaurant/dashboard'),
  });

  const isRestaurantOpen = dashQuery.data?.restaurant?.isOpen ?? true;
  const activeOrdersCount =
    (dashQuery.data?.counts.new ?? 0) +
    (dashQuery.data?.counts.accepted ?? 0) +
    (dashQuery.data?.counts.preparing ?? 0) +
    (dashQuery.data?.counts.ready ?? 0);

  const handleRefresh = async () => {
    setRefreshing(true);
    await queryClient.invalidateQueries({ queryKey: ['restaurant'] });
    setTimeout(() => setRefreshing(false), 350);
  };

  const tabs: Array<{ id: RestaurantTab; label: string; icon: React.ReactNode; badge?: number }> = [
    {
      id: 'kds',
      label: isFa ? 'نمایشگر زنده آشپزخانه (KDS)' : 'Live Kitchen Display (KDS)',
      icon: <Flame className="w-4 h-4" />,
      badge: activeOrdersCount || undefined,
    },
    {
      id: 'menu',
      label: isFa ? 'استودیو منو' : 'Menu Studio',
      icon: <BookOpen className="w-4 h-4" />,
    },
    {
      id: 'hours',
      label: isFa ? 'ساعات کاری' : 'Working Hours',
      icon: <Clock className="w-4 h-4" />,
    },
    {
      id: 'reservations',
      label: isFa ? 'رزرو میزها' : 'Table Reservations',
      icon: <CalendarDays className="w-4 h-4" />,
    },
  ];

  return (
    <div className="min-h-screen bg-[#141210] text-[#F5EFE6] pb-24">
      {/* Dark Culinary Pass Chrome */}
      <header className="sticky top-0 z-30 bg-[#0E0C0B] border-b border-[#3A322B] shadow-md">
        <div className="max-w-[1720px] mx-auto px-4 sm:px-6">
          <div className="flex items-center justify-between gap-4 py-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-9 h-9 rounded-lg bg-[#D95D39] flex items-center justify-center shrink-0">
                <ChefHat className="w-5 h-5 text-[#141210]" />
              </div>
              <div className="min-w-0">
                <h1 className="text-sm sm:text-base font-bold leading-tight truncate text-[#F5EFE6]">
                  {isFa
                    ? dashQuery.data?.restaurant?.nameFa || 'رستوران و نمایشگر آشپزخانه اورلیا'
                    : dashQuery.data?.restaurant?.nameEn || 'Aurelia Culinary Craft & KDS'}
                </h1>
                <p className="text-[11px] text-[#B8ADA0] truncate">
                  {isFa ? 'مدیریت زنده تیکت‌ها، تایمر SLA و اتصال آنی به فولیو' : 'High-Legibility Kitchen Pass · Live SLA Timers · Folio Sync'}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2.5 shrink-0">
              <span
                className={cn(
                  'inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold border',
                  isRestaurantOpen
                    ? 'bg-[#0D2E1D] text-[#86EFAC] border-[#2F855A]/70'
                    : 'bg-[#3B0A0A] text-[#FCA5A5] border-red-500/60',
                )}
              >
                <span
                  className={cn(
                    'w-2 h-2 rounded-full',
                    isRestaurantOpen ? 'bg-[#6BB07D] animate-pulse' : 'bg-red-500',
                  )}
                />
                {isRestaurantOpen ? (isFa ? 'باز' : 'OPEN') : isFa ? 'موقتاً بسته' : 'CLOSED'}
              </span>

              <span
                className={cn(
                  'hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold border',
                  socketConnected
                    ? 'bg-[#1F1B18] text-[#86EFAC] border-[#2F855A]/40'
                    : 'bg-[#3B0A0A] text-[#FCA5A5] border-red-500/40',
                )}
              >
                {socketConnected ? <Wifi className="w-3 h-3" /> : <WifiOff className="w-3 h-3" />}
                {socketConnected ? (isFa ? 'زنده' : 'Live') : isFa ? 'قطع' : 'Offline'}
              </span>

              <button
                type="button"
                onClick={handleRefresh}
                className="inline-flex items-center justify-center w-9 h-9 rounded-lg bg-[#1F1B18] border border-[#3A322B] hover:bg-[#29231F] text-[#F5EFE6] transition-colors cursor-pointer"
                title={isFa ? 'به‌روزرسانی' : 'Refresh'}
                aria-label="Refresh"
              >
                <RefreshCw className={cn('w-4 h-4', refreshing && 'animate-spin')} />
              </button>

              {user && (
                <div className="hidden md:flex flex-col text-end">
                  <span className="text-xs font-semibold leading-tight text-[#F5EFE6]">{user.fullName}</span>
                  <span className="text-[10px] text-[#B8ADA0] font-mono">{user.role}</span>
                </div>
              )}
            </div>
          </div>

          {/* Tabs */}
          <nav className="flex items-center gap-1 overflow-x-auto -mb-px pb-px" aria-label="Restaurant navigation">
            {tabs.map((item) => {
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id)}
                  className={cn(
                    'relative inline-flex items-center gap-2 px-4 py-2.5 text-xs sm:text-sm font-semibold whitespace-nowrap transition-colors cursor-pointer rounded-t-lg min-h-[44px]',
                    active
                      ? 'text-[#F5EFE6] bg-[#1F1B18]'
                      : 'text-[#B8ADA0] hover:text-[#F5EFE6] hover:bg-[#191614]',
                  )}
                >
                  {item.icon}
                  <span>{item.label}</span>
                  {item.badge !== undefined && (
                    <span className="inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-full bg-[#D95D39] text-[#141210] text-[10px] font-bold tabular-nums">
                      {item.badge}
                    </span>
                  )}
                  {active && (
                    <motion.span
                      layoutId="restaurant-active-tab"
                      transition={{ type: 'spring', stiffness: 450, damping: 35 }}
                      className="absolute bottom-0 inset-x-0 h-[3px] bg-[#D95D39]"
                    />
                  )}
                </button>
              );
            })}
          </nav>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-[1720px] mx-auto px-4 sm:px-6 pt-5">
        <motion.div
          key={tab}
          initial={reduce ? false : { opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.18 }}
        >
          {tab === 'kds' && <KdsTab isFa={isFa} />}
          {tab === 'menu' && <MenuStudioTab isFa={isFa} />}
          {tab === 'hours' && <WorkingHoursTab isFa={isFa} />}
          {tab === 'reservations' && <TableReservationsTab isFa={isFa} />}
        </motion.div>
      </main>
    </div>
  );
};

export default RestaurantPortal;
