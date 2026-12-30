import React, { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  Users, RotateCcw, Globe, Wifi, WifiOff, ChevronUp, ChevronDown,
  Home, Sparkles, CheckSquare, Square,
} from 'lucide-react';
import { RoleCode, ROLE_LABELS } from '@hotel-os/shared';
import { useAuth } from '../context/AuthContext';
import { applyDocumentDirection } from '../i18n';
import { Button, Modal } from '../design-system/components';

const DEMO_SCENARIO_STEPS = [
  'Open Guest Tablet — Room 1208',
  'Order a meal from Dining & Room Service',
  'Open Restaurant KDS → see order arrive live',
  'Accept → Prepare → Mark Delivered',
  'Verify charge appears on Room 1208 Folio',
  'Submit a Laundry request from Room 1208',
  'Open Laundry → assign staff & update status',
  'Confirm live progress on Guest Laundry tracker',
  'Request room cleaning from Guest Portal',
  'Confirm task appears in Housekeeping board',
  'Submit a Stay Extension request (Room 1208)',
  'Open Reception → check PMS sim & approve',
  'Open Management BI → review live KPIs & charts',
];

export const DemoSwitcherBar: React.FC = () => {
  const { user, socketConnected, switchRole, resetDemo } = useAuth();
  const { i18n, t } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();
  const [collapsed, setCollapsed] = useState(false);
  const [switcherOpen, setSwitcherOpen] = useState(false);
  const [checklistOpen, setChecklistOpen] = useState(false);
  const [checkedSteps, setCheckedSteps] = useState<number[]>([]);
  const [busy, setBusy] = useState<string | null>(null);
  const [resetting, setResetting] = useState(false);

  const isFa = i18n.language === 'fa';

  const toggleLanguage = () => {
    const next = isFa ? 'en' : 'fa';
    i18n.changeLanguage(next);
    applyDocumentDirection(next);
  };

  const handleSwitch = async (role: RoleCode) => {
    setBusy(role);
    try {
      const route = await switchRole(role);
      setSwitcherOpen(false);
      navigate(route);
    } finally {
      setBusy(null);
    }
  };

  const handleReset = async () => {
    if (!window.confirm('Reset all 300 rooms and demo transactions to baseline?')) return;
    setResetting(true);
    try {
      await resetDemo();
      setCheckedSteps([]);
    } finally {
      setResetting(false);
    }
  };

  const toggleStep = (idx: number) => {
    setCheckedSteps((prev) =>
      prev.includes(idx) ? prev.filter((x) => x !== idx) : [...prev, idx],
    );
  };

  if (location.pathname === '/login') return null;

  return (
    <>
      <div className="fixed bottom-0 inset-x-0 z-40 pointer-events-none flex justify-center px-3 pb-2.5">
        <div className="pointer-events-auto flex items-center gap-1.5 rounded-full bg-slate-950/92 text-slate-100 border border-slate-700/80 shadow-2xl backdrop-blur-md px-3 py-1.5 text-xs">
          <button
            onClick={() => navigate('/')}
            className="flex items-center gap-1.5 px-2 py-1 rounded-full hover:bg-slate-800 transition-colors cursor-pointer"
            title={t('nav.launcher')}
          >
            <Home className="w-3.5 h-3.5 text-[#D4AF6A]" />
            {!collapsed && <span className="font-semibold hidden sm:inline text-[#D4AF6A]">AURELIA OS</span>}
          </button>

          {!collapsed && (
            <>
              <span className="h-4 w-px bg-slate-700" />
              <div className="flex items-center gap-1.5 px-2 py-0.5 text-[11px] text-slate-300">
                {socketConnected ? (
                  <Wifi className="w-3.5 h-3.5 text-emerald-400" />
                ) : (
                  <WifiOff className="w-3.5 h-3.5 text-amber-400 animate-pulse" />
                )}
                <span className="hidden md:inline font-mono">
                  {user ? (isFa ? ROLE_LABELS[user.role]?.fa : ROLE_LABELS[user.role]?.en) : 'Guest'}
                </span>
              </div>

              <button
                onClick={() => setSwitcherOpen(true)}
                className="flex items-center gap-1.5 rounded-full bg-[#B8924A] text-slate-950 font-semibold px-3 py-1 hover:bg-[#cfa85f] transition-colors cursor-pointer"
              >
                <Users className="w-3.5 h-3.5" />
                <span>{t('common.switchRole')}</span>
              </button>

              <button
                onClick={() => setChecklistOpen(true)}
                className="flex items-center gap-1 rounded-full bg-slate-800 hover:bg-slate-700 px-2.5 py-1 text-slate-200 transition-colors cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5 text-[#D4AF6A]" />
                <span className="hidden sm:inline">Demo Script</span>
                <span className="font-mono text-[10px] text-[#D4AF6A]">{checkedSteps.length}/{DEMO_SCENARIO_STEPS.length}</span>
              </button>

              <button
                onClick={toggleLanguage}
                className="flex items-center gap-1 rounded-full bg-slate-800 hover:bg-slate-700 px-2.5 py-1 text-slate-200 transition-colors cursor-pointer"
              >
                <Globe className="w-3.5 h-3.5" />
                <span>{isFa ? 'EN' : 'فا'}</span>
              </button>

              <button
                onClick={handleReset}
                disabled={resetting}
                className="flex items-center gap-1 rounded-full bg-slate-800 hover:bg-red-900/70 px-2.5 py-1 text-slate-300 hover:text-red-100 transition-colors cursor-pointer"
                title={t('common.resetDemo')}
              >
                <RotateCcw className={`w-3.5 h-3.5 ${resetting ? 'animate-spin' : ''}`} />
                <span className="hidden lg:inline">{t('common.resetDemo')}</span>
              </button>
            </>
          )}

          <button
            onClick={() => setCollapsed((c) => !c)}
            className="p-1 rounded-full hover:bg-slate-800 text-slate-400 cursor-pointer"
            aria-label="Toggle demo bar"
          >
            {collapsed ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>

      <Modal
        open={switcherOpen}
        onClose={() => setSwitcherOpen(false)}
        title={isFa ? 'لانچر نقش‌های دمو (۱۱ نقش)' : 'Demo Role Switcher (11 Roles)'}
        subtitle={
          isFa
            ? 'با یک کلیک وارد محیط عملیاتی هر دپارتمان شوید — هر نقش توکن امنیتی واقعی خود را دریافت می‌کند.'
            : 'Switch instantaneously into any department environment. Each click issues a real scoped JWT.'
        }
        size="lg"
        dark
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {Object.values(RoleCode).map((role) => {
            const meta = ROLE_LABELS[role];
            const active = user?.role === role;
            return (
              <button
                key={role}
                onClick={() => handleSwitch(role)}
                disabled={busy !== null}
                className={`flex items-center justify-between gap-3 rounded-lg border px-4 py-3 text-start transition-all cursor-pointer ${
                  active
                    ? 'border-[#D4AF6A] bg-[#D4AF6A]/15 text-white'
                    : 'border-slate-700/80 bg-slate-900/60 hover:border-slate-500 text-slate-200'
                }`}
              >
                <div>
                  <p className="text-sm font-semibold">{isFa ? meta.fa : meta.en}</p>
                  <p className="text-[11px] text-slate-400 mt-0.5">{meta.department}</p>
                </div>
                {busy === role ? (
                  <span className="text-[10px] font-mono text-[#D4AF6A]">Switching…</span>
                ) : active ? (
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-[#D4AF6A] text-slate-950 font-bold">
                    ACTIVE
                  </span>
                ) : null}
              </button>
            );
          })}
        </div>
      </Modal>

      <Modal
        open={checklistOpen}
        onClose={() => setChecklistOpen(false)}
        title="Executive Presentation Walkthrough"
        subtitle="Track live end-to-end steps across Guest, Restaurant, Laundry, Housekeeping, Reception & Management."
        size="md"
        dark
      >
        <div className="space-y-2">
          {DEMO_SCENARIO_STEPS.map((step, i) => {
            const done = checkedSteps.includes(i);
            return (
              <button
                key={step}
                onClick={() => toggleStep(i)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg border text-start text-sm transition-colors cursor-pointer ${
                  done
                    ? 'border-emerald-700/60 bg-emerald-950/40 text-emerald-200 line-through opacity-80'
                    : 'border-slate-800 bg-slate-900/50 text-slate-200 hover:border-slate-600'
                }`}
              >
                {done ? <CheckSquare className="w-4 h-4 text-emerald-400 shrink-0" /> : <Square className="w-4 h-4 text-slate-500 shrink-0" />}
                <span>
                  <span className="font-mono text-xs text-slate-400 me-2">{String(i + 1).padStart(2, '0')}</span>
                  {step}
                </span>
              </button>
            );
          })}
        </div>
        <div className="mt-4 flex justify-end gap-2">
          <Button variant="ghost" size="sm" className="text-slate-300" onClick={() => setCheckedSteps([])}>
            Clear Checks
          </Button>
          <Button variant="gold" size="sm" onClick={() => handleSwitch(RoleCode.GUEST)}>
            Start at Room 1208
          </Button>
        </div>
      </Modal>
    </>
  );
};
