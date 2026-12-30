import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { Building2, Receipt, TrendingUp, AlertCircle } from 'lucide-react';
import { formatMoney } from '@hotel-os/shared';
import { api } from '../../lib/api';
import { Drawer, Skeleton, EmptyState, AnimatedCounter, Badge, Button } from '../../design-system/components';
import type { DepartmentDrilldown } from './types';

interface DepartmentDrawerProps {
  deptCode: string | null;
  onClose: () => void;
}

const DEPT_LABELS: Record<string, { en: string; fa: string }> = {
  RECEPTION: { en: 'Reception & Front Office', fa: 'پذیرش و فرانت آفیس' },
  RESTAURANT: { en: 'Restaurant & F&B', fa: 'رستوران و غذا و نوشیدنی' },
  KITCHEN: { en: 'Kitchen & Culinary', fa: 'آشپزخانه و کترینگ' },
  LAUNDRY: { en: 'Laundry & Valet', fa: 'لاندری و خشک‌شویی' },
  HOUSEKEEPING: { en: 'Housekeeping', fa: 'خانه‌داری' },
  MAINTENANCE: { en: 'Maintenance & Engineering', fa: 'تأسیسات و مهندسی' },
  CONCIERGE: { en: 'Concierge & Experiences', fa: 'کانسیرژ و تجربه‌ها' },
  SPA: { en: 'Spa & Wellness', fa: 'اسپا و تندرستی' },
  EVENTS: { en: 'Events & Banquets', fa: 'رویدادها و همایش‌ها' },
  FINANCE: { en: 'Finance & Folio', fa: 'مالی و صورت‌حساب' },
  MANAGEMENT: { en: 'Executive Management', fa: 'مدیریت اجرایی' },
};

export const DepartmentDrawer: React.FC<DepartmentDrawerProps> = ({ deptCode, onClose }) => {
  const { i18n } = useTranslation();
  const isFa = i18n.language === 'fa';
  const locale = isFa ? 'fa-IR' : 'en-US';

  const { data, isLoading, isError, error, refetch } = useQuery<DepartmentDrilldown>({
    queryKey: ['analytics', 'department', deptCode],
    queryFn: () => api.get(`/api/analytics/departments/${deptCode}`),
    enabled: Boolean(deptCode),
  });

  const label = deptCode ? DEPT_LABELS[deptCode] : null;
  const title = deptCode
    ? isFa
      ? label?.fa || deptCode
      : label?.en || deptCode
    : isFa
      ? 'جزئیات دپارتمان'
      : 'Department Drill-Down';

  return (
    <Drawer
      open={Boolean(deptCode)}
      onClose={onClose}
      dark
      title={title}
      subtitle={
        deptCode
          ? isFa
            ? `دفتر کل درآمد زنده — کد ${deptCode}`
            : `Live posted folio ledger · Code ${deptCode}`
          : undefined
      }
    >
      {isLoading && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <Skeleton className="h-24 bg-[#1A2130]" />
            <Skeleton className="h-24 bg-[#1A2130]" />
          </div>
          <Skeleton className="h-14 bg-[#1A2130]" />
          <Skeleton className="h-14 bg-[#1A2130]" />
          <Skeleton className="h-14 bg-[#1A2130]" />
        </div>
      )}

      {isError && (
        <div className="rounded-xl border border-rose-500/30 bg-rose-950/30 p-4 text-sm text-rose-200">
          <div className="flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 mt-0.5 shrink-0 text-rose-400" />
            <div className="flex-1 min-w-0">
              <p className="font-semibold">{isFa ? 'خطا در دریافت داده‌های دپارتمان' : 'Failed to load department ledger'}</p>
              <p className="text-xs text-rose-300/80 mt-1">{(error as Error)?.message}</p>
            </div>
          </div>
          <div className="mt-3">
            <Button variant="outline" size="sm" onClick={() => refetch()} className="border-rose-400/40 text-rose-100 hover:bg-rose-900/40">
              {isFa ? 'تلاش مجدد' : 'Retry'}
            </Button>
          </div>
        </div>
      )}

      {data && !isLoading && (
        <div className="space-y-5">
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-xl border border-[#D4AF6A]/30 bg-[#1A2130] p-4">
              <div className="flex items-center gap-2 text-[11px] uppercase tracking-wider text-[#D4AF6A]">
                <TrendingUp className="w-3.5 h-3.5" />
                <span>{isFa ? 'کل درآمد ثبت‌شده' : 'Posted Revenue'}</span>
              </div>
              <div className="mt-2 text-2xl font-display font-semibold text-[#F4F1EA] tabular-nums">
                <AnimatedCounter value={data.totalRevenueCents / 100} prefix="$" decimals={2} />
              </div>
            </div>

            <div className="rounded-xl border border-[#242C3D] bg-[#1A2130] p-4">
              <div className="flex items-center gap-2 text-[11px] uppercase tracking-wider text-[#9EA7B8]">
                <Receipt className="w-3.5 h-3.5" />
                <span>{isFa ? 'تعداد تراکنش' : 'Ledger Entries'}</span>
              </div>
              <div className="mt-2 text-2xl font-display font-semibold text-[#F4F1EA] tabular-nums">
                <AnimatedCounter value={data.transactionCount} />
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between text-xs text-[#9EA7B8] border-b border-[#242C3D] pb-2">
            <span className="inline-flex items-center gap-1.5 font-medium text-[#F4F1EA]">
              <Building2 className="w-3.5 h-3.5 text-[#D4AF6A]" />
              {isFa ? 'آخرین ۴۰ تراکنش دفتر کل' : 'Latest 40 Posted Folio Transactions'}
            </span>
            <span className="font-mono text-[11px]">{data.departmentCode}</span>
          </div>

          {data.transactions.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[#344057] bg-[#1A2130]/50 p-6">
              <EmptyState
                title={isFa ? 'تراکنشی ثبت نشده است' : 'No posted entries yet'}
                description={
                  isFa
                    ? 'برای این دپارتمان هنوز تراکنش ثبت‌شده‌ای وجود ندارد.'
                    : 'No posted folio transactions were found for this department.'
                }
              />
            </div>
          ) : (
            <div className="space-y-2.5">
              {data.transactions.map((tx) => {
                const isCredit = tx.totalCents < 0;
                return (
                  <div
                    key={tx.id}
                    className="rounded-xl border border-[#242C3D] bg-[#1A2130]/80 hover:border-[#D4AF6A]/40 transition-colors p-3.5"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-medium text-[#F4F1EA] leading-snug">
                          {tx.description}
                        </p>
                        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 mt-1.5 text-[11px] text-[#9EA7B8]">
                          <span className="font-mono text-[#D4AF6A]">
                            {isFa ? `اتاق ${tx.roomNumber}` : `Rm ${tx.roomNumber}`}
                          </span>
                          <span>•</span>
                          <span className="truncate">{tx.guestName}</span>
                          <span>•</span>
                          <span className="font-mono">
                            {new Date(tx.postedAt).toLocaleString(locale, {
                              month: 'short',
                              day: '2-digit',
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </span>
                        </div>
                      </div>
                      <div className="text-end shrink-0">
                        <p
                          className={`text-sm font-semibold tabular-nums font-mono ${
                            isCredit ? 'text-rose-400' : 'text-emerald-400'
                          }`}
                        >
                          {formatMoney(tx.totalCents, 'USD', locale)}
                        </p>
                        <Badge
                          tone="dark"
                          className="mt-1 bg-[#0B0E14] border-[#344057] text-[#9EA7B8] text-[9px] px-1.5 py-0"
                        >
                          {tx.type.replace(/_/g, ' ')}
                        </Badge>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </Drawer>
  );
};
