import React, { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { Search, FileJson, RefreshCw, Copy, Check } from 'lucide-react';
import { api } from '../../lib/api';
import {
  Badge,
  Button,
  EmptyState,
  ErrorBanner,
  Modal,
  Skeleton,
  cn,
} from '../../design-system/components';
import type { AdminAuditLog } from './types';

function prettyJson(raw: string | null): string {
  if (!raw) return 'null';
  try {
    return JSON.stringify(JSON.parse(raw), null, 2);
  } catch {
    return raw;
  }
}

export const AuditLogsTab: React.FC = () => {
  const { i18n } = useTranslation();
  const isFa = i18n.language === 'fa';
  const [actionFilter, setActionFilter] = useState('');
  const [entityFilter, setEntityFilter] = useState('');
  const [selected, setSelected] = useState<AdminAuditLog | null>(null);
  const [copiedKey, setCopiedKey] = useState<'before' | 'after' | null>(null);

  const logsQuery = useQuery<AdminAuditLog[]>({
    queryKey: ['admin', 'audit-logs', actionFilter, entityFilter],
    queryFn: () => {
      const params = new URLSearchParams();
      if (actionFilter.trim()) params.set('action', actionFilter.trim());
      if (entityFilter) params.set('entityType', entityFilter);
      const qs = params.toString();
      return api.get(`/api/admin/audit-logs${qs ? `?${qs}` : ''}`);
    },
  });

  const logs = logsQuery.data || [];

  const entityTypes = useMemo(() => {
    const base = new Set(['Hotel', 'User', 'Room', 'Stay', 'Folio', 'RestaurantOrder', 'LaundryOrder', 'MaintenanceTicket']);
    for (const l of logs) base.add(l.entityType);
    return Array.from(base).sort();
  }, [logs]);

  const copyPayload = async (which: 'before' | 'after', content: string) => {
    try {
      await navigator.clipboard.writeText(content);
      setCopiedKey(which);
      setTimeout(() => setCopiedKey(null), 1500);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <div className="space-y-4">
      {/* Filter Bar */}
      <div className="rounded-lg border border-zinc-200 bg-zinc-50 p-3.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-zinc-400 absolute start-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              value={actionFilter}
              onChange={(e) => setActionFilter(e.target.value)}
              placeholder={isFa ? 'فیلتر عملیات (مثلاً USER)...' : 'Filter action (e.g. HOTEL, USER)…'}
              className="h-9 ps-8 pe-3 rounded-md border border-zinc-300 bg-white text-xs font-mono text-zinc-900 focus:border-indigo-600 focus:outline-none w-60"
            />
          </div>

          <select
            value={entityFilter}
            onChange={(e) => setEntityFilter(e.target.value)}
            className="h-9 px-3 rounded-md border border-zinc-300 bg-white text-xs font-mono text-zinc-900 focus:border-indigo-600 focus:outline-none"
          >
            <option value="">{isFa ? 'همه موجودیت‌ها' : 'All Entities'}</option>
            {entityTypes.map((et) => (
              <option key={et} value={et}>
                {et}
              </option>
            ))}
          </select>

          {(actionFilter || entityFilter) && (
            <button
              onClick={() => {
                setActionFilter('');
                setEntityFilter('');
              }}
              className="text-xs font-medium text-indigo-600 hover:text-indigo-800 cursor-pointer"
            >
              {isFa ? 'پاک‌کردن فیلتر' : 'Clear'}
            </button>
          )}
        </div>

        <div className="flex items-center gap-2">
          <span className="text-[11px] font-mono text-zinc-500">
            {logs.length} {isFa ? 'رکورد' : 'events'}
          </span>
          <Button variant="outline" size="sm" onClick={() => logsQuery.refetch()}>
            <RefreshCw className={cn('w-3.5 h-3.5', logsQuery.isFetching && 'animate-spin')} />
            {isFa ? 'تازه‌سازی' : 'Refresh'}
          </Button>
        </div>
      </div>

      {logsQuery.isLoading ? (
        <div className="space-y-2">
          {Array.from({ length: 8 }).map((_, i) => (
            <Skeleton key={i} className="h-11" />
          ))}
        </div>
      ) : logsQuery.isError ? (
        <ErrorBanner message={(logsQuery.error as Error).message} onRetry={() => logsQuery.refetch()} />
      ) : logs.length === 0 ? (
        <EmptyState
          title={isFa ? 'رکوردی در لاگ ممیزی یافت نشد' : 'No audit logs match filters'}
          description={isFa ? 'فیلتر عملیات یا نوع موجودیت را تغییر دهید.' : 'Try clearing the action or entity filters.'}
        />
      ) : (
        <div className="rounded-lg border border-zinc-200 bg-white overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-zinc-50 border-b border-zinc-200 text-[11px] uppercase tracking-wider text-zinc-500">
                <tr>
                  <th className="text-start font-semibold px-4 py-2.5">{isFa ? 'زمان (UTC/Local)' : 'Timestamp'}</th>
                  <th className="text-start font-semibold px-4 py-2.5">{isFa ? 'عملیات' : 'Action'}</th>
                  <th className="text-start font-semibold px-4 py-2.5">{isFa ? 'موجودیت' : 'Entity'}</th>
                  <th className="text-start font-semibold px-4 py-2.5">{isFa ? 'عامل / نقش' : 'Actor / Role'}</th>
                  <th className="text-end font-semibold px-4 py-2.5">{isFa ? 'داده JSON' : 'Payload'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-200/75">
                {logs.map((log) => (
                  <tr
                    key={log.id}
                    onClick={() => setSelected(log)}
                    className="hover:bg-indigo-50/40 transition-colors cursor-pointer"
                  >
                    <td className="px-4 py-2.5 font-mono text-[11px] text-zinc-600 whitespace-nowrap">
                      {new Date(log.createdAt).toISOString().replace('T', ' ').slice(0, 19)}
                    </td>
                    <td className="px-4 py-2.5 whitespace-nowrap">
                      <Badge tone="indigo" className="font-mono text-[10px]">
                        {log.action}
                      </Badge>
                    </td>
                    <td className="px-4 py-2.5 whitespace-nowrap font-mono">
                      <span className="font-semibold text-zinc-900">{log.entityType}</span>
                      <span className="text-zinc-400 ms-1.5 text-[10px]">{log.entityId.slice(0, 12)}</span>
                    </td>
                    <td className="px-4 py-2.5 whitespace-nowrap">
                      <p className="text-zinc-900 font-medium">{log.actor?.fullName || 'System'}</p>
                      <p className="text-[10px] font-mono text-zinc-500">{log.actorRole}</p>
                    </td>
                    <td className="px-4 py-2.5 text-end whitespace-nowrap">
                      <span className="inline-flex items-center gap-1 rounded border border-zinc-200 bg-zinc-50 px-2 py-1 text-[10.5px] font-mono text-indigo-700 hover:bg-indigo-50">
                        <FileJson className="w-3 h-3" />
                        {isFa ? 'مشاهده' : 'Inspect'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* JSON Diff Inspection Modal */}
      <Modal
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={selected?.action || 'Audit Entry'}
        subtitle={
          selected
            ? `${new Date(selected.createdAt).toISOString()} · ${selected.entityType} (${selected.entityId})`
            : undefined
        }
        size="xl"
      >
        {selected && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              <div className="rounded-md border border-zinc-200 bg-zinc-50 p-2.5">
                <p className="text-[10px] uppercase text-zinc-500">{isFa ? 'عامل' : 'Actor'}</p>
                <p className="font-medium text-zinc-900 mt-0.5 truncate">{selected.actor?.fullName || 'System'}</p>
              </div>
              <div className="rounded-md border border-zinc-200 bg-zinc-50 p-2.5">
                <p className="text-[10px] uppercase text-zinc-500">{isFa ? 'نقش' : 'Role'}</p>
                <p className="font-mono font-medium text-indigo-700 mt-0.5">{selected.actorRole}</p>
              </div>
              <div className="rounded-md border border-zinc-200 bg-zinc-50 p-2.5">
                <p className="text-[10px] uppercase text-zinc-500">{isFa ? 'شناسه رکورد' : 'Entity ID'}</p>
                <p className="font-mono text-zinc-800 mt-0.5 truncate">{selected.entityId}</p>
              </div>
              <div className="rounded-md border border-zinc-200 bg-zinc-50 p-2.5">
                <p className="text-[10px] uppercase text-zinc-500">IP Address</p>
                <p className="font-mono text-zinc-800 mt-0.5">{selected.ipAddress || 'local'}</p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {(['before', 'after'] as const).map((side) => {
                const text = prettyJson(side === 'before' ? selected.beforeJson : selected.afterJson);
                return (
                  <div key={side} className="rounded-lg border border-zinc-200 overflow-hidden flex flex-col">
                    <div className="px-3 py-2 bg-zinc-100 border-b border-zinc-200 flex items-center justify-between">
                      <span className="text-[11px] font-mono font-semibold uppercase text-zinc-700">
                        {side === 'before' ? 'BEFORE JSON' : 'AFTER JSON'}
                      </span>
                      <button
                        onClick={() => copyPayload(side, text)}
                        className="inline-flex items-center gap-1 text-[11px] text-indigo-700 hover:text-indigo-900 cursor-pointer"
                      >
                        {copiedKey === side ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                        {copiedKey === side ? (isFa ? 'کپی شد' : 'Copied') : isFa ? 'کپی' : 'Copy'}
                      </button>
                    </div>
                    <pre className="p-3 bg-zinc-950 text-zinc-100 text-[11px] font-mono overflow-auto max-h-80 leading-relaxed flex-1">
                      {text}
                    </pre>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};
