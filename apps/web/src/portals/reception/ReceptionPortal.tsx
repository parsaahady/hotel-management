import React, { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { motion, useReducedMotion } from 'framer-motion';
import {
  LayoutGrid,
  CalendarClock,
  Users,
  Receipt,
  MessageSquare,
  RefreshCw,
  Building2,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { cn } from '../../design-system/components';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../lib/api';
import { ExtensionRequestDto, GuestMessageDto } from './types';
import { FloorBoardTab } from './FloorBoardTab';
import { ReservationsTab } from './ReservationsTab';
import { GuestsTab } from './GuestsTab';
import { FolioCashierTab } from './FolioCashierTab';
import { HandoverMessagesTab } from './HandoverMessagesTab';

type ReceptionTab = 'floor' | 'reservations' | 'guests' | 'folio' | 'handovers';

export const ReceptionPortal: React.FC = () => {
  const { i18n } = useTranslation();
  const isFa = i18n.language === 'fa';
  const reduce = useReducedMotion();
  const { user, socketConnected } = useAuth();
  const queryClient = useQueryClient();

  const [tab, setTab] = useState<ReceptionTab>('floor');
  const [folioStayId, setFolioStayId] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const extensionsQuery = useQuery<ExtensionRequestDto[]>({
    queryKey: ['extensions'],
    queryFn: () => api.get('/api/reservations/extensions'),
  });
  const messagesQuery = useQuery<GuestMessageDto[]>({
    queryKey: ['messages'],
    queryFn: () => api.get('/api/reception/messages'),
  });

  const pendingExtCount = (extensionsQuery.data ?? []).filter((e) => e.status === 'PENDING').length;
  const openMsgCount = (messagesQuery.data ?? []).filter((m) => m.status !== 'RESOLVED').length;

  const handleOpenFolio = (stayId: string) => {
    setFolioStayId(stayId);
    setTab('folio');
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ['rooms'] }),
      queryClient.invalidateQueries({ queryKey: ['extensions'] }),
      queryClient.invalidateQueries({ queryKey: ['reservations'] }),
      queryClient.invalidateQueries({ queryKey: ['messages'] }),
      queryClient.invalidateQueries({ queryKey: ['folio'] }),
      queryClient.invalidateQueries({ queryKey: ['handovers'] }),
    ]);
    setTimeout(() => setRefreshing(false), 350);
  };

  const tabs: Array<{ id: ReceptionTab; label: string; icon: React.ReactNode; badge?: number; badgeColor?: string }> = [
    { id: 'floor', label: isFa ? 'ماتریس ۳۰۰ اتاق' : '300-Room Floor Board', icon: <LayoutGrid className="w-4 h-4" /> },
    {
      id: 'reservations',
      label: isFa ? 'رزروها و تمدید اقامت' : 'Reservations & Extensions',
      icon: <CalendarClock className="w-4 h-4" />,
      badge: pendingExtCount || undefined,
      badgeColor: 'bg-amber-500 text-slate-950',
    },
    { id: 'guests', label: isFa ? 'مهمانان و CRM' : 'Guests & CRM', icon: <Users className="w-4 h-4" /> },
    { id: 'folio', label: isFa ? 'صندوق فولیو' : 'Folio Cashier', icon: <Receipt className="w-4 h-4" /> },
    {
      id: 'handovers',
      label: isFa ? 'تحویل شیفت و پیام‌ها' : 'Handover & Messages',
      icon: <MessageSquare className="w-4 h-4" />,
      badge: openMsgCount || undefined,
      badgeColor: 'bg-[#2563EB] text-white',
    },
  ];

  return (
    <div className="min-h-screen bg-[#F1F5F9] text-[#0F172A] pb-24">
      {/* Slate Navy Precision Top Chrome */}
      <header className="sticky top-0 z-30 bg-[#0F172A] text-[#F8FAFC] border-b border-slate-800 shadow-sm">
        <div className="max-w-[1680px] mx-auto px-4 sm:px-6">
          <div className="flex items-center justify-between gap-4 py-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-9 h-9 rounded-lg bg-[#2563EB] flex items-center justify-center shrink-0 shadow-sm">
                <Building2 className="w-5 h-5 text-white" />
              </div>
              <div className="min-w-0">
                <h1 className="text-sm sm:text-base font-bold leading-tight truncate">
                  {isFa ? 'مرکز کنترل پذیرش و فرانت دسک' : 'Aurelia Front Office Control Center'}
                </h1>
                <p className="text-[11px] text-slate-400 truncate">
                  {isFa ? 'ماتریس دو محوره ۳۰۰ اتاق · صورت‌حساب · تمدید اقامت' : 'Precision 300-Room Dual-Axis PMS · Cashier · Extensions'}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2.5 shrink-0">
              <span
                className={cn(
                  'hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold border',
                  socketConnected
                    ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                    : 'bg-red-500/15 text-red-300 border-red-500/30',
                )}
              >
                {socketConnected ? <Wifi className="w-3 h-3" /> : <WifiOff className="w-3 h-3" />}
                {socketConnected ? (isFa ? 'زنده' : 'Live Sync') : isFa ? 'قطع' : 'Offline'}
              </span>

              <button
                type="button"
                onClick={handleRefresh}
                className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 transition-colors cursor-pointer"
                title={isFa ? 'به‌روزرسانی' : 'Refresh data'}
                aria-label="Refresh"
              >
                <RefreshCw className={cn('w-4 h-4', refreshing && 'animate-spin')} />
              </button>

              {user && (
                <div className="hidden md:flex flex-col text-end">
                  <span className="text-xs font-semibold leading-tight">{user.fullName}</span>
                  <span className="text-[10px] text-slate-400 font-mono">{user.role}</span>
                </div>
              )}
            </div>
          </div>

          {/* Tab Navigation */}
          <nav className="flex items-center gap-1 overflow-x-auto -mb-px pb-px" aria-label="Reception navigation">
            {tabs.map((item) => {
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id)}
                  className={cn(
                    'relative inline-flex items-center gap-2 px-3.5 py-2.5 text-xs sm:text-sm font-semibold whitespace-nowrap transition-colors cursor-pointer rounded-t-lg',
                    active
                      ? 'text-white bg-slate-800/80'
                      : 'text-slate-400 hover:text-slate-100 hover:bg-slate-800/40',
                  )}
                >
                  {item.icon}
                  <span>{item.label}</span>
                  {item.badge !== undefined && (
                    <span
                      className={cn(
                        'inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 rounded-full text-[10px] font-bold tabular-nums',
                        item.badgeColor,
                      )}
                    >
                      {item.badge}
                    </span>
                  )}
                  {active && (
                    <motion.span
                      layoutId="reception-active-tab"
                      transition={{ type: 'spring', stiffness: 450, damping: 35 }}
                      className="absolute bottom-0 inset-x-0 h-[2.5px] bg-[#2563EB]"
                    />
                  )}
                </button>
              );
            })}
          </nav>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-[1680px] mx-auto px-4 sm:px-6 pt-5">
        <motion.div
          key={tab}
          initial={reduce ? false : { opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.18 }}
        >
          {tab === 'floor' && <FloorBoardTab isFa={isFa} onOpenFolio={handleOpenFolio} />}
          {tab === 'reservations' && <ReservationsTab isFa={isFa} />}
          {tab === 'guests' && <GuestsTab isFa={isFa} />}
          {tab === 'folio' && <FolioCashierTab isFa={isFa} initialStayId={folioStayId} />}
          {tab === 'handovers' && <HandoverMessagesTab isFa={isFa} />}
        </motion.div>
      </main>
    </div>
  );
};

export default ReceptionPortal;
