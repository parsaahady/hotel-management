import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  Building2,
  Globe,
  PlugZap,
  RotateCcw,
  ScrollText,
  Shield,
  ShieldAlert,
  Sparkles,
  TerminalSquare,
  Users,
  AlertTriangle,
} from 'lucide-react';
import { RoleCode } from '@hotel-os/shared';
import { useAuth } from '../../context/AuthContext';
import { applyDocumentDirection } from '../../i18n';
import { Badge, Button, PageTransition, cn } from '../../design-system/components';
import { HotelConfigTab } from './HotelConfigTab';
import { UsersTab } from './UsersTab';
import { RolesMatrixTab } from './RolesMatrixTab';
import { OffersTab } from './OffersTab';
import { IntegrationsTab } from './IntegrationsTab';
import { AuditLogsTab } from './AuditLogsTab';

type AdminTabId =
  | 'hotel'
  | 'users'
  | 'roles'
  | 'offers'
  | 'integrations'
  | 'audit'
  | 'reset';

const TABS: Array<{ id: AdminTabId; en: string; fa: string; icon: React.ReactNode }> = [
  { id: 'hotel', en: 'Hotel & Tax Config', fa: 'تنظیمات هتل و مالیات', icon: <Building2 className="w-4 h-4" /> },
  { id: 'users', en: 'Users & Employees', fa: 'کاربران و کارکنان', icon: <Users className="w-4 h-4" /> },
  { id: 'roles', en: 'Roles & Permissions', fa: 'نقش‌ها و ماتریس مجوز', icon: <Shield className="w-4 h-4" /> },
  { id: 'offers', en: 'Special Offers', fa: 'پیشنهادهای ویژه', icon: <Sparkles className="w-4 h-4" /> },
  { id: 'integrations', en: 'Integrations (Sim)', fa: 'اتصال‌ها (شبیه‌سازی)', icon: <PlugZap className="w-4 h-4" /> },
  { id: 'audit', en: 'Audit Log Explorer', fa: 'کاوشگر لاگ ممیزی', icon: <ScrollText className="w-4 h-4" /> },
  { id: 'reset', en: 'Demo Reset', fa: 'بازنشانی دمو', icon: <RotateCcw className="w-4 h-4" /> },
];

export const AdminPortal: React.FC = () => {
  const { i18n } = useTranslation();
  const isFa = i18n.language === 'fa';
  const { user, socketConnected, resetDemo, switchRole } = useAuth();

  const [activeTab, setActiveTab] = useState<AdminTabId>('hotel');
  const [confirmText, setConfirmText] = useState('');
  const [resetting, setResetting] = useState(false);

  const toggleLanguage = () => {
    const next = isFa ? 'en' : 'fa';
    i18n.changeLanguage(next);
    applyDocumentDirection(next);
  };

  const hasAdminAccess =
    user?.permissions?.includes('admin:config') ||
    user?.permissions?.includes('admin:users') ||
    user?.permissions?.includes('admin:audit');

  const handleReset = async () => {
    if (confirmText.trim().toUpperCase() !== 'RESET') return;
    setResetting(true);
    try {
      await resetDemo();
      setConfirmText('');
    } finally {
      setResetting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F4F4F5] text-zinc-900 pb-24">
      {/* Precision Top Chrome */}
      <header className="sticky top-0 z-30 border-b border-zinc-200 bg-white/95 backdrop-blur-md">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <Link
              to="/"
              className="w-9 h-9 rounded-md border border-zinc-200 bg-zinc-50 hover:border-indigo-400 text-zinc-600 hover:text-indigo-700 flex items-center justify-center transition-colors shrink-0"
              aria-label={isFa ? 'بازگشت به لانچر' : 'Back to launcher'}
            >
              <ArrowLeft className={cn('w-4 h-4', isFa && 'rotate-180')} />
            </Link>
            <div className="w-9 h-9 rounded-md bg-indigo-600 text-white flex items-center justify-center shrink-0">
              <TerminalSquare className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="text-base sm:text-lg font-semibold text-zinc-900 tracking-tight truncate leading-none">
                  {isFa ? 'کنسول مدیریت سیستم آئورلیا' : 'Aurelia System Administration'}
                </h1>
                <Badge tone="indigo" className="hidden sm:inline-flex font-mono text-[10px]">
                  SYS-ADMIN
                </Badge>
              </div>
              <p className="text-[11px] font-mono text-zinc-500 mt-0.5 truncate">
                {isFa
                  ? 'حاکمیت RBAC · پیکربندی مالی · لاگ ممیزی تغییرناپذیر'
                  : 'RBAC governance · hotel & tax config · immutable audit trail'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <div className="hidden md:flex items-center gap-1.5 rounded-md border border-zinc-200 bg-zinc-50 px-2.5 py-1 text-[11px] font-mono">
              <span
                className={cn(
                  'w-2 h-2 rounded-full',
                  socketConnected ? 'bg-emerald-500' : 'bg-amber-500',
                )}
              />
              <span className={socketConnected ? 'text-emerald-700' : 'text-amber-700'}>
                {socketConnected ? 'WS:LIVE' : 'WS:SYNC'}
              </span>
            </div>

            <button
              onClick={toggleLanguage}
              className="inline-flex items-center gap-1.5 h-9 px-3 rounded-md border border-zinc-200 bg-zinc-50 hover:border-indigo-400 text-xs font-medium text-zinc-800 cursor-pointer"
            >
              <Globe className="w-3.5 h-3.5 text-indigo-600" />
              <span>{isFa ? 'EN' : 'فا'}</span>
            </button>
          </div>
        </div>

        {/* Horizontal Tab Navigation Rail */}
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 border-t border-zinc-100">
          <nav
            className="flex items-center gap-1 overflow-x-auto py-2"
            role="tablist"
            aria-label={isFa ? 'بخش‌های مدیریت سیستم' : 'Admin console sections'}
          >
            {TABS.map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  role="tab"
                  aria-selected={active}
                  onClick={() => setActiveTab(tab.id)}
                  className={cn(
                    'inline-flex items-center gap-2 px-3.5 py-2 rounded-md text-xs font-medium whitespace-nowrap transition-colors cursor-pointer shrink-0',
                    active
                      ? 'bg-indigo-600 text-white shadow-xs'
                      : tab.id === 'reset'
                        ? 'text-red-700 hover:bg-red-50'
                        : 'text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900',
                  )}
                >
                  {tab.icon}
                  <span>{isFa ? tab.fa : tab.en}</span>
                </button>
              );
            })}
          </nav>
        </div>
      </header>

      <main className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 pt-6">
        {!hasAdminAccess ? (
          <div className="rounded-lg border border-zinc-200 bg-white p-10 text-center max-w-lg mx-auto mt-10">
            <div className="w-12 h-12 rounded-lg bg-indigo-50 border border-indigo-200 flex items-center justify-center mx-auto text-indigo-600">
              <ShieldAlert className="w-6 h-6" />
            </div>
            <h2 className="text-xl font-semibold text-zinc-900 mt-4">
              {isFa ? 'نیازمند دسترسی مدیر سیستم' : 'System Administrator Role Required'}
            </h2>
            <p className="text-sm text-zinc-500 mt-2">
              {isFa
                ? `نقش فعلی شما (${user?.role}) مجوز دسترسی به کنسول مدیریت سیستم را ندارد.`
                : `Your current session (${user?.role}) does not hold admin:config / admin:users permissions.`}
            </p>
            <Button
              className="mt-6 bg-indigo-600 hover:bg-indigo-700 text-white"
              onClick={() => switchRole(RoleCode.SYSTEM_ADMIN)}
            >
              {isFa ? 'ورود با نقش مدیر سیستم' : 'Switch to System Administrator'}
            </Button>
          </div>
        ) : (
          <PageTransition key={activeTab}>
            {activeTab === 'hotel' && <HotelConfigTab />}
            {activeTab === 'users' && <UsersTab />}
            {activeTab === 'roles' && <RolesMatrixTab />}
            {activeTab === 'offers' && <OffersTab />}
            {activeTab === 'integrations' && <IntegrationsTab />}
            {activeTab === 'audit' && <AuditLogsTab />}
            {activeTab === 'reset' && (
              <div className="max-w-2xl space-y-4">
                <div className="rounded-lg border border-red-200 bg-white overflow-hidden">
                  <div className="px-5 py-4 bg-red-50 border-b border-red-200 flex items-start gap-3">
                    <AlertTriangle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
                    <div>
                      <h3 className="text-sm font-semibold text-red-900">
                        {isFa ? 'بازنشانی ایمن محیط دمو' : 'Safe Demo Environment Reset'}
                      </h3>
                      <p className="text-xs text-red-800/85 mt-1 leading-relaxed">
                        {isFa
                          ? 'این عملیات تمام داده‌های آزمایشی را به وضعیت استاندارد اولیه (۳۰۰ اتاق، مهمان اتاق ۱۲۰۸، منو، لاندری، صورت‌حساب و تیکت‌ها) برمی‌گرداند و یک توکن نشست تازه صادر می‌کند.'
                          : 'Restores the entire SQLite/PostgreSQL demo database to its deterministic baseline (300 rooms, Suite 1208 active stay, seeded orders, laundry, folios & maintenance tickets) and refreshes active sessions.'}
                      </p>
                    </div>
                  </div>
                  <div className="p-5 space-y-4">
                    <div className="rounded-md border border-zinc-200 bg-zinc-50 p-3.5 text-xs font-mono text-zinc-700 space-y-1">
                      <p>POST /api/demo/reset</p>
                      <p className="text-zinc-500">
                        {isFa
                          ? 'کاربر فعلی: '
                          : 'Current Actor: '}
                        {user?.email} ({user?.role})
                      </p>
                    </div>

                    <label className="block">
                      <span className="block text-xs font-medium text-zinc-700 mb-1.5">
                        {isFa
                          ? 'برای تأیید، عبارت RESET را تایپ کنید:'
                          : 'Type RESET to enable the reset trigger:'}
                      </span>
                      <input
                        value={confirmText}
                        onChange={(e) => setConfirmText(e.target.value)}
                        placeholder="RESET"
                        className="w-full max-w-xs h-10 rounded-md border border-zinc-300 px-3 text-sm font-mono uppercase focus:border-red-500 focus:outline-none focus:ring-2 focus:ring-red-100"
                      />
                    </label>

                    <Button
                      variant="danger"
                      loading={resetting}
                      disabled={confirmText.trim().toUpperCase() !== 'RESET'}
                      onClick={handleReset}
                    >
                      <RotateCcw className="w-4 h-4" />
                      {isFa ? 'بازنشانی کامل محیط دمو' : 'Reset Demo Environment'}
                    </Button>
                  </div>
                </div>
              </div>
            )}
          </PageTransition>
        )}
      </main>
    </div>
  );
};
