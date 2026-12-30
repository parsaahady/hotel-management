import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import {
  Building,
  CreditCard,
  Globe2,
  MessageSquare,
  PlugZap,
  RefreshCw,
  Cpu,
  AlertTriangle,
  ChevronDown,
  ChevronUp,
  Info,
} from 'lucide-react';
import { api } from '../../lib/api';
import { Badge, Button, ErrorBanner, Skeleton, useToast, cn } from '../../design-system/components';
import type { AdminIntegration } from './types';

const TYPE_META: Record<
  string,
  { icon: React.ReactNode; labelEn: string; labelFa: string; adapterNoteEn: string; adapterNoteFa: string }
> = {
  PMS: {
    icon: <Building className="w-5 h-5" />,
    labelEn: 'Property Management System (PMS)',
    labelFa: 'سیستم مدیریت هتل (PMS)',
    adapterNoteEn: 'Oracle OPERA / Mews REST adapter-ready contract',
    adapterNoteFa: 'آماده اتصال به Oracle OPERA / Mews',
  },
  POS: {
    icon: <PlugZap className="w-5 h-5" />,
    labelEn: 'Point of Sale (POS)',
    labelFa: 'صندوق فروش رستوران (POS)',
    adapterNoteEn: 'Dining & bar revenue posting bridge',
    adapterNoteFa: 'پل ثبت خودکار سفارش‌های رستوران و بار',
  },
  PAYMENT: {
    icon: <CreditCard className="w-5 h-5" />,
    labelEn: 'Payment Gateway',
    labelFa: 'درگاه پرداخت',
    adapterNoteEn: 'Tokenized settlement — zero raw PAN storage',
    adapterNoteFa: 'تسویه با توکن — بدون ذخیره اطلاعات خام کارت',
  },
  MESSAGING: {
    icon: <MessageSquare className="w-5 h-5" />,
    labelEn: 'Guest Messaging',
    labelFa: 'پیام‌رسان مهمان',
    adapterNoteEn: 'Email / SMS / WhatsApp notification dispatch',
    adapterNoteFa: 'ارسال اعلان ایمیل / پیامک / واتساپ',
  },
  OTA: {
    icon: <Globe2 className="w-5 h-5" />,
    labelEn: 'OTA Channel Manager',
    labelFa: 'مدیریت کانال‌های رزرو (OTA)',
    adapterNoteEn: 'Booking.com / Expedia inventory sync contract',
    adapterNoteFa: 'قرارداد همگام‌سازی Booking.com / Expedia',
  },
  IOT: {
    icon: <Cpu className="w-5 h-5" />,
    labelEn: 'In-Room IoT & Smart Locks',
    labelFa: 'اینترنت اشیا و قفل هوشمند اتاق',
    adapterNoteEn: 'Explicitly excluded from current delivery scope',
    adapterNoteFa: 'خارج از محدوده فاز فعلی پروژه',
  },
};

function formatPrettyJson(raw: string): string {
  try {
    return JSON.stringify(JSON.parse(raw), null, 2);
  } catch {
    return raw || '{}';
  }
}

export const IntegrationsTab: React.FC = () => {
  const { i18n } = useTranslation();
  const isFa = i18n.language === 'fa';
  const locale = isFa ? 'fa-IR' : 'en-US';
  const toast = useToast();
  const queryClient = useQueryClient();
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const integrationsQuery = useQuery<AdminIntegration[]>({
    queryKey: ['admin', 'integrations'],
    queryFn: () => api.get('/api/admin/integrations'),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) =>
      api.patch(`/api/admin/integrations/${id}`, { status }),
    onSuccess: (updated: AdminIntegration) => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'integrations'] });
      toast.push({
        title: isFa ? 'وضعیت اتصال به‌روز شد' : 'Integration Updated',
        body: `${updated.type} → ${updated.status} (SIMULATED)`,
        tone: 'info',
      });
    },
    onError: (err: Error) => toast.push({ title: 'Update Failed', body: err.message, tone: 'error' }),
  });

  if (integrationsQuery.isLoading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {Array.from({ length: 6 }).map((_, i) => (
          <Skeleton key={i} className="h-44" />
        ))}
      </div>
    );
  }

  if (integrationsQuery.isError) {
    return <ErrorBanner message={(integrationsQuery.error as Error).message} onRetry={() => integrationsQuery.refetch()} />;
  }

  const items = integrationsQuery.data || [];

  return (
    <div className="space-y-4">
      {/* Transparency Banner */}
      <div className="rounded-lg border border-indigo-200 bg-indigo-50/70 px-4 py-3 flex items-start gap-3 text-xs text-indigo-900">
        <Info className="w-4 h-4 text-indigo-600 shrink-0 mt-0.5" />
        <div>
          <p className="font-semibold">
            {isFa
              ? 'شفافیت دمو: تمام اتصال‌های خارجی شبیه‌سازی شده‌اند'
              : 'Simulation Transparency Notice'}
          </p>
          <p className="text-indigo-800/85 mt-0.5 leading-relaxed">
            {isFa
              ? 'تمام کانکتورهای فعال در این محیط دارای برچسب SIMULATED هستند و هیچ تراکنش واقعی با درگاه یا PMS خارجی برقرار نمی‌کنند. سخت‌افزار IoT اتاق‌ها عمداً خارج از محدوده (OUT OF SCOPE) علامت‌گذاری شده است.'
              : 'Every active external connector in this workspace is explicitly badged SIMULATED and executes safely against local adapter contracts. Physical in-room IoT hardware is explicitly marked OUT OF SCOPE.'}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {items.map((item) => {
          const isIot = item.type === 'IOT';
          const isActive = item.status === 'SIMULATED_ACTIVE';
          const meta = TYPE_META[item.type] || {
            icon: <PlugZap className="w-5 h-5" />,
            labelEn: item.type,
            labelFa: item.type,
            adapterNoteEn: 'Adapter contract',
            adapterNoteFa: 'قرارداد آداپتور',
          };
          const expanded = expandedId === item.id;

          return (
            <div
              key={item.id}
              className={cn(
                'rounded-lg border bg-white overflow-hidden flex flex-col transition-all',
                isIot ? 'border-zinc-300 border-dashed bg-zinc-50/70' : 'border-zinc-200',
              )}
            >
              <div className="p-4 flex-1 space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3 min-w-0">
                    <span
                      className={cn(
                        'w-10 h-10 rounded-lg border flex items-center justify-center shrink-0',
                        isIot
                          ? 'bg-zinc-200/70 border-zinc-300 text-zinc-500'
                          : isActive
                            ? 'bg-indigo-50 border-indigo-200 text-indigo-700'
                            : 'bg-zinc-100 border-zinc-200 text-zinc-500',
                      )}
                    >
                      {meta.icon}
                    </span>
                    <div className="min-w-0">
                      <h4 className="font-semibold text-zinc-900 text-sm leading-tight">
                        {isFa ? meta.labelFa : meta.labelEn}
                      </h4>
                      <p className="text-xs font-mono text-zinc-500 mt-0.5 truncate">{item.providerName}</p>
                    </div>
                  </div>

                  <div className="flex flex-col items-end gap-1 shrink-0">
                    {isIot ? (
                      <Badge tone="danger">
                        <AlertTriangle className="w-3 h-3" />
                        OUT OF SCOPE
                      </Badge>
                    ) : isActive ? (
                      <>
                        <Badge tone="warning">SIMULATED</Badge>
                        <Badge tone="success">{isFa ? 'فعال' : 'Connected'}</Badge>
                      </>
                    ) : (
                      <Badge tone="neutral">{item.status.replace(/_/g, ' ')}</Badge>
                    )}
                  </div>
                </div>

                <p className="text-xs text-zinc-600 leading-relaxed">{item.description}</p>
                <p className="text-[11px] font-medium text-indigo-700/90">
                  {isFa ? meta.adapterNoteFa : meta.adapterNoteEn}
                </p>

                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-zinc-500 pt-1 border-t border-zinc-100">
                  <span>
                    {isFa ? 'آخرین همگام‌سازی:' : 'Last sync:'}{' '}
                    {item.lastSyncAt
                      ? new Date(item.lastSyncAt).toLocaleString(locale, {
                          dateStyle: 'short',
                          timeStyle: 'short',
                        })
                      : isFa
                        ? 'هرگز'
                        : 'Never'}
                  </span>
                  <button
                    onClick={() => setExpandedId(expanded ? null : item.id)}
                    className="inline-flex items-center gap-1 text-indigo-600 hover:text-indigo-800 cursor-pointer"
                  >
                    {expanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                    {isFa ? 'پیکربندی JSON' : 'Config JSON'}
                  </button>
                </div>

                {expanded && (
                  <pre className="rounded-md bg-zinc-900 text-zinc-100 p-3 text-[11px] font-mono overflow-x-auto leading-relaxed">
                    {formatPrettyJson(item.configJson)}
                  </pre>
                )}
              </div>

              <div className="px-4 py-2.5 bg-zinc-50 border-t border-zinc-200 flex items-center justify-between gap-2">
                {isIot ? (
                  <span className="text-[11px] text-zinc-500 font-medium">
                    {isFa ? 'خارج از محدوده تحویل فعلی (بدون کنترل سخت‌افزار)' : 'No live smart-room hardware attached in demo scope.'}
                  </span>
                ) : (
                  <>
                    <Button
                      variant="outline"
                      size="sm"
                      loading={updateMutation.isPending && updateMutation.variables?.id === item.id}
                      onClick={() =>
                        updateMutation.mutate({
                          id: item.id,
                          status: isActive ? 'DISCONNECTED' : 'SIMULATED_ACTIVE',
                        })
                      }
                    >
                      {isActive ? (isFa ? 'قطع شبیه‌سازی' : 'Disconnect') : isFa ? 'فعال‌سازی (شبیه‌سازی)' : 'Activate (Simulated)'}
                    </Button>
                    {isActive && (
                      <Button
                        size="sm"
                        loading={updateMutation.isPending && updateMutation.variables?.id === item.id}
                        onClick={() => updateMutation.mutate({ id: item.id, status: 'SIMULATED_ACTIVE' })}
                        className="bg-indigo-600 hover:bg-indigo-700 text-white"
                      >
                        <RefreshCw className="w-3.5 h-3.5" />
                        {isFa ? 'همگام‌سازی آزمایشی' : 'Simulate Sync'}
                      </Button>
                    )}
                  </>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
