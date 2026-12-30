import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { motion } from 'framer-motion';
import {
  BedDouble, Building2, UtensilsCrossed, Shirt, Sparkles,
  Wrench, Compass, BarChart3, ShieldCheck, ArrowRight, Globe, LogIn,
} from 'lucide-react';
import { RoleCode } from '@hotel-os/shared';
import { useAuth } from '../../context/AuthContext';
import { applyDocumentDirection } from '../../i18n';
import { Button } from '../../design-system/components';

const PORTAL_CARDS = [
  {
    role: RoleCode.GUEST,
    route: '/guest/room/1208',
    titleEn: 'Guest Suite Tablet',
    titleFa: 'تبلت اختصاصی مهمان (اتاق ۱۲۰۸)',
    descEn: 'Room 1208 — Dining, Laundry, Housekeeping, Spa, Concierge, Live Folio & Stay Extension.',
    descFa: 'رستوران، لاندری، خانه‌داری، اسپا، صورت‌حساب زنده و تمدید اقامت.',
    accent: 'from-[#B8924A]/90 to-[#8A6A2F]/90',
    tag: 'EXPERIENCE',
    icon: BedDouble,
    image: '/images/suite-interior.jpg',
  },
  {
    role: RoleCode.RECEPTIONIST,
    route: '/reception',
    titleEn: 'Reception & Front Desk',
    titleFa: 'پذیرش و فرانت دسک',
    descEn: '300-room visual floor board, check-in/out, stay extension approvals, folios & CRM.',
    descFa: 'نقشه ۳۰۰ اتاق، ورود و خروج، تایید تمدید اقامت و مدیریت مالی.',
    accent: 'from-slate-800 to-blue-900',
    tag: 'FRONT OFFICE',
    icon: Building2,
    image: '/images/hotel-hero.jpg',
  },
  {
    role: RoleCode.RESTAURANT_MANAGER,
    route: '/restaurant',
    titleEn: 'Restaurant & KDS',
    titleFa: 'رستوران و آشپزخانه (KDS)',
    descEn: 'Real-time kitchen display board, menu studio, live working hours & table reservations.',
    descFa: 'نمایشگر زنده سفارش‌های آشپزخانه، منو، ساعات کاری و رزرو میز.',
    accent: 'from-[#2A1A14] to-[#B44422]',
    tag: 'CULINARY',
    icon: UtensilsCrossed,
    image: '/images/dining-saffron-risotto.jpg',
  },
  {
    role: RoleCode.LAUNDRY_MANAGER,
    route: '/laundry',
    titleEn: 'Laundry & Valet',
    titleFa: 'لاندری و خشکشویی',
    descEn: '9-stage garment workflow, staff dispatch, express SLAs & automatic folio posting.',
    descFa: 'پیگیری ۹ مرحله‌ای، تخصیص نیرو، اکسپرس و ثبت خودکار هزینه.',
    accent: 'from-teal-800 to-cyan-900',
    tag: 'VALET CARE',
    icon: Shirt,
    image: '/images/laundry-valet.jpg',
  },
  {
    role: RoleCode.HOUSEKEEPING_MANAGER,
    route: '/housekeeping',
    titleEn: 'Housekeeping Ops',
    titleFa: 'عملیات خانه‌داری',
    descEn: 'Dual-axis room status board, cleaning checklists, inspections & Lost and Found.',
    descFa: 'وضعیت ۳۰۰ اتاق، چک‌لیست نظافت، بازرسی و اشیای گم‌شده.',
    accent: 'from-[#2D4735] to-[#1F3124]',
    tag: 'ROOM CARE',
    icon: Sparkles,
    image: '/images/housekeeping-suite.jpg',
  },
  {
    role: RoleCode.MAINTENANCE_STAFF,
    route: '/maintenance',
    titleEn: 'Maintenance & Engineering',
    titleFa: 'تأسیسات و مهندسی',
    descEn: 'Work orders, OOO room blocking, escalation, asset register & preventive schedules.',
    descFa: 'تیکت‌های فنی، مسدودسازی اتاق، دارایی‌ها و نگهداری پیشگیرانه.',
    accent: 'from-zinc-800 to-amber-800',
    tag: 'ENGINEERING',
    icon: Wrench,
    image: '/images/hotel-hero.jpg',
  },
  {
    role: RoleCode.HOTEL_MANAGER,
    route: '/operations',
    titleEn: 'Concierge, Spa, Events & Stock',
    titleFa: 'کانسیرژ، اسپا، رویدادها و انبار',
    descEn: 'Unified hub for transfers, wellness appointments, banquet halls & low-stock alerts.',
    descFa: 'مرکز یکپارچه ترانسفر، نوبت اسپا، سالن همایش و موجودی انبار.',
    accent: 'from-stone-800 to-emerald-900',
    tag: 'SERVICES HUB',
    icon: Compass,
    image: '/images/concierge-city.jpg',
  },
  {
    role: RoleCode.HOTEL_MANAGER,
    route: '/management',
    titleEn: 'Executive BI Dashboard',
    titleFa: 'داشبورد مدیریت اجرایی (BI)',
    descEn: 'Occupancy, ADR, RevPAR, live revenue trends, department drill-downs & staff metrics.',
    descFa: 'نرخ اشغال، ADR، RevPAR، نمودار درآمد و تحلیل دپارتمان‌ها.',
    accent: 'from-[#0B0E14] to-[#2B2416]',
    tag: 'EXECUTIVE BI',
    icon: BarChart3,
    image: '/images/spa-wellness.jpg',
  },
  {
    role: RoleCode.SYSTEM_ADMIN,
    route: '/admin',
    titleEn: 'System Administration',
    titleFa: 'مدیریت و تنظیمات سیستم',
    descEn: 'Hotel config, taxes, RBAC permissions matrix, simulated integrations & immutable audit log.',
    descFa: 'تنظیمات هتل، مالیات، دسترسی‌ها، یکپارچه‌سازی‌ها و گزارش ممیزی.',
    accent: 'from-indigo-900 to-slate-900',
    tag: 'PLATFORM',
    icon: ShieldCheck,
    image: '/images/hotel-hero.jpg',
  },
];

export const LauncherPage: React.FC = () => {
  const { switchRole } = useAuth();
  const navigate = useNavigate();
  const { i18n } = useTranslation();
  const isFa = i18n.language === 'fa';
  const [busyIdx, setBusyIdx] = useState<number | null>(null);

  const launch = async (card: typeof PORTAL_CARDS[number], idx: number) => {
    setBusyIdx(idx);
    try {
      await switchRole(card.role);
      navigate(card.route);
    } finally {
      setBusyIdx(null);
    }
  };

  return (
    <div className="min-h-screen bg-[#0B0E14] text-slate-100 pb-20">
      {/* Hero Banner */}
      <div className="relative overflow-hidden border-b border-slate-800/80">
        <img
          src="/images/hotel-hero.jpg"
          alt="Aurelia Grand Hotel Lobby"
          className="absolute inset-0 w-full h-full object-cover opacity-35"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[#0B0E14]/70 via-[#0B0E14]/75 to-[#0B0E14]" />
        <div className="relative max-w-7xl mx-auto px-6 pt-10 pb-14">
          <div className="flex items-center justify-between gap-4 mb-10">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-[#B8924A] text-slate-950 font-display text-2xl font-bold flex items-center justify-center shadow-lg">
                A
              </div>
              <div>
                <p className="font-display text-xl tracking-wide text-white leading-none">
                  AURELIA
                </p>
                <p className="text-[10px] tracking-[0.22em] text-[#D4AF6A] uppercase mt-1">
                  Hotel Operating System
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => {
                  const next = isFa ? 'en' : 'fa';
                  i18n.changeLanguage(next);
                  applyDocumentDirection(next);
                }}
                className="flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900/70 px-3 py-2 text-xs text-slate-200 hover:bg-slate-800 cursor-pointer"
              >
                <Globe className="w-3.5 h-3.5" />
                {isFa ? 'English' : 'فارسی (RTL)'}
              </button>
              <Button variant="outline" size="sm" className="border-slate-600 text-slate-200 hover:bg-slate-800" onClick={() => navigate('/login')}>
                <LogIn className="w-3.5 h-3.5" />
                {isFa ? 'ورود با ایمیل' : 'Staff Login'}
              </Button>
            </div>
          </div>

          <div className="max-w-3xl">
            <span className="inline-flex items-center gap-2 rounded-full border border-[#D4AF6A]/40 bg-[#D4AF6A]/10 px-3.5 py-1 text-[11px] font-medium tracking-wider uppercase text-[#E2C686] mb-5">
              300-Room Unified Live Demo · Simulated PMS & Payments
            </span>
            <h1 className="font-display text-4xl sm:text-6xl font-semibold text-white leading-[1.08]">
              {isFa
                ? 'پلتفرم یکپارچه تجربه مهمان و عملیات هوشمند هتل'
                : 'One intelligent operating platform for every room and department.'}
            </h1>
            <p className="text-slate-300 text-base sm:text-lg mt-4 max-w-2xl leading-relaxed">
              {isFa
                ? 'مهمان، پذیرش، رستوران، لاندری، خانه‌داری، تأسیسات، مدیریت اجرایی و سیستم مالی در یک بستر زنده و همگام.'
                : 'Explore a live 300-room hotel ecosystem connecting guests in Room 1208 with Front Desk, Kitchen KDS, Laundry, Housekeeping, Maintenance, Executive BI, and Administration in real time.'}
            </p>
            <div className="flex flex-wrap gap-3 mt-7">
              <Button variant="gold" size="lg" onClick={() => launch(PORTAL_CARDS[0], 0)} loading={busyIdx === 0}>
                {isFa ? 'شروع تجربه مهمان (اتاق ۱۲۰۸)' : 'Launch Guest Tablet — Room 1208'}
                <ArrowRight className="w-4 h-4 rtl:rotate-180" />
              </Button>
              <Button
                variant="outline"
                size="lg"
                className="border-slate-500 text-white hover:bg-white/10"
                onClick={() => launch(PORTAL_CARDS[7], 7)}
                loading={busyIdx === 7}
              >
                {isFa ? 'مشاهده داشبورد مدیریت' : 'Open Executive BI'}
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* Portal Grid */}
      <div className="max-w-7xl mx-auto px-6 py-12">
        <div className="flex items-end justify-between mb-6">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl text-white">
              {isFa ? 'محیط‌های دپارتمان‌ها' : 'Department Environments'}
            </h2>
            <p className="text-sm text-slate-400 mt-1">
              {isFa
                ? 'هر دپارتمان دارای هویت بصری اختصاصی و متصل به یک پایگاه‌داده متمرکز است.'
                : 'Each department features its own tailored visual identity connected to one centralized backend & folio ledger.'}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {PORTAL_CARDS.map((card, idx) => {
            const Icon = card.icon;
            return (
              <motion.button
                key={card.route}
                whileHover={{ y: -3 }}
                transition={{ duration: 0.16 }}
                onClick={() => launch(card, idx)}
                className="group relative text-start rounded-xl overflow-hidden border border-slate-800 bg-[#131822] hover:border-[#D4AF6A]/60 transition-colors cursor-pointer flex flex-col"
              >
                <div className="relative h-36 overflow-hidden">
                  <img
                    src={card.image}
                    alt={card.titleEn}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 opacity-75"
                  />
                  <div className={`absolute inset-0 bg-gradient-to-tr ${card.accent} opacity-75`} />
                  <div className="absolute top-3 start-3 flex items-center gap-2">
                    <span className="p-2 rounded-lg bg-black/35 backdrop-blur-sm text-white">
                      <Icon className="w-4 h-4" />
                    </span>
                    <span className="text-[10px] font-mono tracking-widest uppercase text-white/90 bg-black/30 backdrop-blur-sm px-2 py-0.5 rounded">
                      {card.tag}
                    </span>
                  </div>
                </div>
                <div className="p-5 flex-1 flex flex-col justify-between">
                  <div>
                    <h3 className="text-lg font-semibold text-white group-hover:text-[#E2C686] transition-colors">
                      {isFa ? card.titleFa : card.titleEn}
                    </h3>
                    <p className="text-xs text-slate-400 mt-1.5 leading-relaxed">
                      {isFa ? card.descFa : card.descEn}
                    </p>
                  </div>
                  <div className="flex items-center justify-between mt-4 pt-3 border-t border-slate-800/80 text-xs font-medium text-[#D4AF6A]">
                    <span>{busyIdx === idx ? 'Opening…' : isFa ? 'ورود به محیط' : 'Enter Environment'}</span>
                    <ArrowRight className="w-4 h-4 rtl:rotate-180 group-hover:translate-x-1 rtl:group-hover:-translate-x-1 transition-transform" />
                  </div>
                </div>
              </motion.button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
