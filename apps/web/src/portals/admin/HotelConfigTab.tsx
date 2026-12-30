import React, { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import {
  Building2,
  Eye,
  EyeOff,
  Save,
  Wifi,
  Receipt,
  Star,
  Layers,
  BedDouble,
  Users,
  RotateCcw,
} from 'lucide-react';
import { api } from '../../lib/api';
import { Badge, Button, ErrorBanner, Skeleton, useToast } from '../../design-system/components';
import type { AdminHotel } from './types';

interface HotelFormState {
  nameEn: string;
  nameFa: string;
  city: string;
  phone: string;
  email: string;
  currencyCode: string;
  taxRateBps: number;
  serviceChargeBps: number;
  timezone: string;
  defaultLang: string;
  wifiSsid: string;
  wifiPassword: string;
}

function toFormState(hotel: AdminHotel): HotelFormState {
  return {
    nameEn: hotel.nameEn || '',
    nameFa: hotel.nameFa || '',
    city: hotel.city || '',
    phone: hotel.phone || '',
    email: hotel.email || '',
    currencyCode: hotel.config?.currencyCode || 'USD',
    taxRateBps: hotel.config?.taxRateBps ?? 1000,
    serviceChargeBps: hotel.config?.serviceChargeBps ?? 500,
    timezone: hotel.config?.timezone || 'Asia/Tehran',
    defaultLang: hotel.config?.defaultLang || 'en',
    wifiSsid: hotel.config?.wifiSsid || '',
    wifiPassword: hotel.config?.wifiPassword || '',
  };
}

export const HotelConfigTab: React.FC = () => {
  const { i18n } = useTranslation();
  const isFa = i18n.language === 'fa';
  const toast = useToast();
  const queryClient = useQueryClient();

  const [form, setForm] = useState<HotelFormState | null>(null);
  const [showWifiPass, setShowWifiPass] = useState(false);

  const hotelQuery = useQuery<AdminHotel>({
    queryKey: ['admin', 'hotel'],
    queryFn: () => api.get('/api/admin/hotel'),
  });

  useEffect(() => {
    if (hotelQuery.data) {
      setForm(toFormState(hotelQuery.data));
    }
  }, [hotelQuery.data]);

  const saveMutation = useMutation({
    mutationFn: (payload: HotelFormState) =>
      api.patch('/api/admin/hotel', {
        nameEn: payload.nameEn.trim(),
        nameFa: payload.nameFa.trim(),
        city: payload.city.trim(),
        phone: payload.phone.trim(),
        email: payload.email.trim(),
        config: {
          currencyCode: payload.currencyCode.trim().toUpperCase(),
          taxRateBps: Math.max(0, Math.round(Number(payload.taxRateBps) || 0)),
          serviceChargeBps: Math.max(0, Math.round(Number(payload.serviceChargeBps) || 0)),
          timezone: payload.timezone.trim(),
          defaultLang: payload.defaultLang,
          wifiSsid: payload.wifiSsid,
          wifiPassword: payload.wifiPassword,
        },
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'hotel'] });
      queryClient.invalidateQueries({ queryKey: ['admin', 'audit-logs'] });
      toast.push({
        title: isFa ? 'تنظیمات ذخیره شد' : 'Hotel Configuration Saved',
        body: isFa ? 'تغییرات در پایگاه داده ثبت و در لاگ ممیزی ضبط شد.' : 'Changes persisted to database and logged in audit trail.',
        tone: 'success',
      });
    },
    onError: (err: Error) => {
      toast.push({
        title: isFa ? 'خطا در ذخیره‌سازی' : 'Save Failed',
        body: err.message,
        tone: 'error',
      });
    },
  });

  if (hotelQuery.isLoading || !form) {
    return (
      <div className="space-y-4">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-20" />
          ))}
        </div>
        <Skeleton className="h-64" />
        <Skeleton className="h-48" />
      </div>
    );
  }

  if (hotelQuery.isError) {
    return <ErrorBanner message={(hotelQuery.error as Error).message} onRetry={() => hotelQuery.refetch()} />;
  }

  const hotel = hotelQuery.data!;
  const baseline = toFormState(hotel);
  const isDirty = JSON.stringify(form) !== JSON.stringify(baseline);

  const updateField = <K extends keyof HotelFormState>(key: K, value: HotelFormState[K]) => {
    setForm((prev) => (prev ? { ...prev, [key]: value } : prev));
  };

  return (
    <div className="space-y-5">
      {/* Property Metadata Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[
          {
            label: isFa ? 'رتبه ستاره' : 'Classification',
            value: `${hotel.starRating} ★`,
            icon: <Star className="w-4 h-4 text-indigo-600" />,
          },
          {
            label: isFa ? 'تعداد اتاق' : 'Inventory Capacity',
            value: `${hotel.totalRooms}`,
            icon: <BedDouble className="w-4 h-4 text-indigo-600" />,
          },
          {
            label: isFa ? 'طبقات / تیپ اتاق' : 'Floors / Room Types',
            value: `${hotel.floors?.length ?? 0} / ${hotel.roomTypes?.length ?? 0}`,
            icon: <Layers className="w-4 h-4 text-indigo-600" />,
          },
          {
            label: isFa ? 'دپارتمان‌ها' : 'Departments',
            value: `${hotel.departments?.length ?? 0}`,
            icon: <Users className="w-4 h-4 text-indigo-600" />,
          },
        ].map((item) => (
          <div key={item.label} className="rounded-lg border border-zinc-200 bg-zinc-50 px-4 py-3 flex items-center justify-between">
            <div>
              <p className="text-[11px] font-medium uppercase tracking-wide text-zinc-500">{item.label}</p>
              <p className="text-xl font-semibold text-zinc-900 font-mono tabular-nums mt-0.5">{item.value}</p>
            </div>
            <span className="w-8 h-8 rounded-md bg-indigo-50 border border-indigo-200/70 flex items-center justify-center">
              {item.icon}
            </span>
          </div>
        ))}
      </div>

      {/* Main Editable Form */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          saveMutation.mutate(form);
        }}
        className="space-y-5"
      >
        {/* Property Identity */}
        <section className="rounded-lg border border-zinc-200 bg-white overflow-hidden">
          <div className="px-5 py-3.5 bg-zinc-50 border-b border-zinc-200 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Building2 className="w-4 h-4 text-indigo-600" />
              <h3 className="text-sm font-semibold text-zinc-900">
                {isFa ? 'هویت و اطلاعات تماس هتل' : 'Property Identity & Contact'}
              </h3>
            </div>
            <span className="font-mono text-[11px] text-zinc-500">{hotel.code}</span>
          </div>
          <div className="p-5 grid grid-cols-1 md:grid-cols-2 gap-4">
            <label className="block">
              <span className="block text-xs font-medium text-zinc-600 mb-1.5">
                {isFa ? 'نام هتل (انگلیسی)' : 'Hotel Name (English)'}
              </span>
              <input
                value={form.nameEn}
                onChange={(e) => updateField('nameEn', e.target.value)}
                required
                className="w-full h-10 rounded-md border border-zinc-300 bg-white px-3 text-sm text-zinc-900 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-100"
              />
            </label>
            <label className="block">
              <span className="block text-xs font-medium text-zinc-600 mb-1.5">
                {isFa ? 'نام هتل (فارسی)' : 'Hotel Name (Persian / FA)'}
              </span>
              <input
                dir="rtl"
                value={form.nameFa}
                onChange={(e) => updateField('nameFa', e.target.value)}
                required
                className="w-full h-10 rounded-md border border-zinc-300 bg-white px-3 text-sm text-zinc-900 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-100"
              />
            </label>
            <label className="block">
              <span className="block text-xs font-medium text-zinc-600 mb-1.5">
                {isFa ? 'شهر' : 'City'}
              </span>
              <input
                value={form.city}
                onChange={(e) => updateField('city', e.target.value)}
                required
                className="w-full h-10 rounded-md border border-zinc-300 bg-white px-3 text-sm text-zinc-900 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-100"
              />
            </label>
            <label className="block">
              <span className="block text-xs font-medium text-zinc-600 mb-1.5">
                {isFa ? 'تلفن پذیرش' : 'Primary Phone'}
              </span>
              <input
                value={form.phone}
                onChange={(e) => updateField('phone', e.target.value)}
                className="w-full h-10 rounded-md border border-zinc-300 bg-white px-3 text-sm font-mono text-zinc-900 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-100"
              />
            </label>
            <label className="block md:col-span-2">
              <span className="block text-xs font-medium text-zinc-600 mb-1.5">
                {isFa ? 'ایمیل رسمی هتل' : 'Official Email'}
              </span>
              <input
                type="email"
                value={form.email}
                onChange={(e) => updateField('email', e.target.value)}
                className="w-full h-10 rounded-md border border-zinc-300 bg-white px-3 text-sm font-mono text-zinc-900 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-100"
              />
            </label>
          </div>
        </section>

        {/* Tax, Currency & Locale Config */}
        <section className="rounded-lg border border-zinc-200 bg-white overflow-hidden">
          <div className="px-5 py-3.5 bg-zinc-50 border-b border-zinc-200 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Receipt className="w-4 h-4 text-indigo-600" />
              <h3 className="text-sm font-semibold text-zinc-900">
                {isFa ? 'مالیات، واحد پول و منطقه زمانی' : 'Financial Tax, Service Charge & Locale'}
              </h3>
            </div>
            <Badge tone="indigo">BPS Precision</Badge>
          </div>
          <div className="p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <label className="block">
              <span className="block text-xs font-medium text-zinc-600 mb-1.5">
                {isFa ? 'کد ارز (ISO)' : 'Currency Code'}
              </span>
              <select
                value={form.currencyCode}
                onChange={(e) => updateField('currencyCode', e.target.value)}
                className="w-full h-10 rounded-md border border-zinc-300 bg-white px-3 text-sm font-mono text-zinc-900 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-100"
              >
                <option value="USD">USD ($)</option>
                <option value="EUR">EUR (€)</option>
                <option value="GBP">GBP (£)</option>
                <option value="AED">AED (د.إ)</option>
                <option value="IRR">IRR (﷼)</option>
              </select>
            </label>

            <label className="block">
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-xs font-medium text-zinc-600">
                  {isFa ? 'نرخ مالیات (bps)' : 'Tax Rate (bps)'}
                </span>
                <span className="font-mono text-xs font-semibold text-indigo-700">
                  {(Number(form.taxRateBps) / 100).toFixed(2)}%
                </span>
              </div>
              <input
                type="number"
                min={0}
                max={5000}
                step={25}
                value={form.taxRateBps}
                onChange={(e) => updateField('taxRateBps', Number(e.target.value))}
                className="w-full h-10 rounded-md border border-zinc-300 bg-white px-3 text-sm font-mono text-zinc-900 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-100"
              />
              <span className="text-[10px] text-zinc-500 mt-1 block">
                {isFa ? '۱۰۰ bps معادل ۱.۰۰٪ است' : '100 bps = 1.00% (e.g. 1000 = 10%)'}
              </span>
            </label>

            <label className="block">
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-xs font-medium text-zinc-600">
                  {isFa ? 'حق سرویس (%)' : 'Service Charge (%)'}
                </span>
                <span className="font-mono text-xs font-semibold text-indigo-700">
                  {form.serviceChargeBps} bps
                </span>
              </div>
              <input
                type="number"
                min={0}
                max={30}
                step={0.25}
                value={Number((form.serviceChargeBps / 100).toFixed(2))}
                onChange={(e) => updateField('serviceChargeBps', Math.round(Number(e.target.value) * 100))}
                className="w-full h-10 rounded-md border border-zinc-300 bg-white px-3 text-sm font-mono text-zinc-900 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-100"
              />
              <span className="text-[10px] text-zinc-500 mt-1 block">
                {isFa ? 'به صورت bps در سرور ذخیره می‌شود' : 'Stored strictly as integer basis points'}
              </span>
            </label>

            <label className="block sm:col-span-2">
              <span className="block text-xs font-medium text-zinc-600 mb-1.5">
                {isFa ? 'منطقه زمانی (IANA)' : 'Timezone (IANA)'}
              </span>
              <select
                value={form.timezone}
                onChange={(e) => updateField('timezone', e.target.value)}
                className="w-full h-10 rounded-md border border-zinc-300 bg-white px-3 text-sm font-mono text-zinc-900 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-100"
              >
                <option value="Asia/Tehran">Asia/Tehran (UTC+03:30)</option>
                <option value="Asia/Dubai">Asia/Dubai (UTC+04:00)</option>
                <option value="Europe/London">Europe/London (UTC+00:00)</option>
                <option value="Europe/Paris">Europe/Paris (UTC+01:00)</option>
                <option value="America/New_York">America/New_York (UTC-05:00)</option>
              </select>
            </label>

            <label className="block">
              <span className="block text-xs font-medium text-zinc-600 mb-1.5">
                {isFa ? 'زبان پیش‌فرض' : 'Default Language'}
              </span>
              <select
                value={form.defaultLang}
                onChange={(e) => updateField('defaultLang', e.target.value)}
                className="w-full h-10 rounded-md border border-zinc-300 bg-white px-3 text-sm text-zinc-900 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-100"
              >
                <option value="en">English (LTR)</option>
                <option value="fa">فارسی (RTL)</option>
              </select>
            </label>
          </div>
        </section>

        {/* Guest Wi-Fi Credentials */}
        <section className="rounded-lg border border-zinc-200 bg-white overflow-hidden">
          <div className="px-5 py-3.5 bg-zinc-50 border-b border-zinc-200 flex items-center gap-2">
            <Wifi className="w-4 h-4 text-indigo-600" />
            <h3 className="text-sm font-semibold text-zinc-900">
              {isFa ? 'شبکه وای‌فای مهمانان' : 'Guest Wi-Fi Credentials'}
            </h3>
          </div>
          <div className="p-5 grid grid-cols-1 md:grid-cols-2 gap-4">
            <label className="block">
              <span className="block text-xs font-medium text-zinc-600 mb-1.5">
                {isFa ? 'نام شبکه (SSID)' : 'Network SSID'}
              </span>
              <input
                value={form.wifiSsid}
                onChange={(e) => updateField('wifiSsid', e.target.value)}
                className="w-full h-10 rounded-md border border-zinc-300 bg-white px-3 text-sm font-mono text-zinc-900 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-100"
              />
            </label>
            <label className="block">
              <span className="block text-xs font-medium text-zinc-600 mb-1.5">
                {isFa ? 'رمز عبور وای‌فای' : 'Wi-Fi Password'}
              </span>
              <div className="relative">
                <input
                  type={showWifiPass ? 'text' : 'password'}
                  value={form.wifiPassword}
                  onChange={(e) => updateField('wifiPassword', e.target.value)}
                  className="w-full h-10 rounded-md border border-zinc-300 bg-white ps-3 pe-10 text-sm font-mono text-zinc-900 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-100"
                />
                <button
                  type="button"
                  onClick={() => setShowWifiPass((s) => !s)}
                  className="absolute end-2.5 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-700 cursor-pointer"
                  aria-label={showWifiPass ? 'Hide password' : 'Show password'}
                >
                  {showWifiPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </label>
          </div>
        </section>

        {/* Action Bar */}
        <div className="sticky bottom-20 z-10 rounded-lg border border-zinc-200 bg-white/95 backdrop-blur-sm shadow-sm px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="text-xs text-zinc-600">
            {isDirty ? (
              <span className="inline-flex items-center gap-1.5 font-medium text-amber-700">
                <span className="w-2 h-2 rounded-full bg-amber-500" />
                {isFa ? 'تغییرات ذخیره‌نشده وجود دارد' : 'Unsaved configuration changes'}
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 text-emerald-700">
                <span className="w-2 h-2 rounded-full bg-emerald-500" />
                {isFa ? 'همگام با پایگاه داده' : 'Synced with database'}
              </span>
            )}
          </div>
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={!isDirty || saveMutation.isPending}
              onClick={() => setForm(baseline)}
            >
              <RotateCcw className="w-3.5 h-3.5" />
              {isFa ? 'بازگردانی' : 'Revert'}
            </Button>
            <Button
              type="submit"
              size="sm"
              loading={saveMutation.isPending}
              disabled={!isDirty}
              className="bg-indigo-600 hover:bg-indigo-700 focus:ring-indigo-500 text-white"
            >
              <Save className="w-3.5 h-3.5" />
              {isFa ? 'ذخیره تنظیمات' : 'Save Configuration'}
            </Button>
          </div>
        </div>
      </form>
    </div>
  );
};
