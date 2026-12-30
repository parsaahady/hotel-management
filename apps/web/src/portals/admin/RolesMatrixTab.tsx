import React, { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { Check, Lock, Search, Shield } from 'lucide-react';
import { api } from '../../lib/api';
import { Badge, ErrorBanner, Skeleton, cn } from '../../design-system/components';
import type { AdminRolesResponse } from './types';

export const RolesMatrixTab: React.FC = () => {
  const { i18n } = useTranslation();
  const isFa = i18n.language === 'fa';
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('ALL');

  const rolesQuery = useQuery<AdminRolesResponse>({
    queryKey: ['admin', 'roles'],
    queryFn: () => api.get('/api/admin/roles'),
  });

  const roles = rolesQuery.data?.roles || [];
  const permissions = rolesQuery.data?.permissions || [];

  const categories = useMemo(
    () => Array.from(new Set(permissions.map((p) => p.category))).sort(),
    [permissions],
  );

  const filteredPerms = useMemo(() => {
    const q = search.trim().toLowerCase();
    return permissions.filter((p) => {
      if (categoryFilter !== 'ALL' && p.category !== categoryFilter) return false;
      if (
        q &&
        !p.code.toLowerCase().includes(q) &&
        !p.description.toLowerCase().includes(q) &&
        !p.category.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [permissions, search, categoryFilter]);

  if (rolesQuery.isLoading) {
    return <Skeleton className="h-96" />;
  }

  if (rolesQuery.isError) {
    return <ErrorBanner message={(rolesQuery.error as Error).message} onRetry={() => rolesQuery.refetch()} />;
  }

  return (
    <div className="space-y-4">
      <div className="rounded-lg border border-zinc-200 bg-zinc-50 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-zinc-400 absolute start-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={isFa ? 'فیلتر کد دسترسی...' : 'Filter permission code…'}
              className="h-9 ps-8 pe-3 rounded-md border border-zinc-300 bg-white text-xs font-mono text-zinc-900 focus:border-indigo-600 focus:outline-none w-56"
            />
          </div>
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="h-9 px-3 rounded-md border border-zinc-300 bg-white text-xs text-zinc-900 focus:border-indigo-600 focus:outline-none"
          >
            <option value="ALL">{isFa ? 'همه دسته‌ها' : 'All Categories'}</option>
            {categories.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-2 text-xs text-zinc-600">
          <Badge tone="indigo">
            <Shield className="w-3 h-3" />
            {roles.length} {isFa ? 'نقش' : 'Roles'} × {permissions.length} {isFa ? 'مجوز' : 'Permissions'}
          </Badge>
          <span className="inline-flex items-center gap-1 rounded-md border border-zinc-200 bg-white px-2 py-1 text-[11px] font-medium text-zinc-600">
            <Lock className="w-3 h-3" />
            {isFa ? 'فقط خواندنی' : 'Read-Only Governance'}
          </span>
        </div>
      </div>

      {/* Scrollable RBAC Matrix */}
      <div className="rounded-lg border border-zinc-200 bg-white overflow-hidden">
        <div className="overflow-auto max-h-[620px]">
          <table className="w-full border-collapse text-xs">
            <thead className="sticky top-0 z-20 bg-zinc-100 border-b border-zinc-200">
              <tr>
                <th className="sticky start-0 z-30 bg-zinc-100 text-start font-semibold text-zinc-700 px-4 py-3 min-w-[240px] border-e border-zinc-200">
                  {isFa ? 'کد مجوز (PermissionCode)' : 'Permission Code'}
                </th>
                {roles.map((r) => (
                  <th
                    key={r.id}
                    className="px-2.5 py-2.5 text-center font-semibold text-zinc-700 min-w-[104px] border-e border-zinc-200/70 align-bottom"
                  >
                    <div className="flex flex-col items-center gap-1">
                      <span className="font-mono text-[9.5px] leading-tight text-zinc-900 uppercase tracking-tight">
                        {r.code.replace(/_/g, ' ')}
                      </span>
                      <span className="inline-flex items-center rounded bg-indigo-50 border border-indigo-200 px-1.5 py-0.5 text-[9px] font-mono text-indigo-700">
                        {r.permissionCodes.length}/{permissions.length}
                      </span>
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-200/80">
              {filteredPerms.map((perm, rowIdx) => (
                <tr
                  key={perm.id}
                  className={cn(
                    'transition-colors hover:bg-indigo-50/35',
                    rowIdx % 2 === 1 && 'bg-zinc-50/40',
                  )}
                >
                  <td className="sticky start-0 z-10 bg-white px-4 py-2.5 border-e border-zinc-200 align-middle">
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-semibold text-zinc-900 text-[11px]">{perm.code}</span>
                      <span className="rounded bg-zinc-100 px-1.5 py-0.5 text-[9px] uppercase font-semibold text-zinc-500">
                        {perm.category}
                      </span>
                    </div>
                    <p className="text-[10.5px] text-zinc-500 mt-0.5 line-clamp-1">{perm.description}</p>
                  </td>
                  {roles.map((r) => {
                    const granted = r.permissionCodes.includes(perm.code);
                    return (
                      <td
                        key={`${perm.id}-${r.id}`}
                        className="px-2 py-2.5 text-center border-e border-zinc-100"
                        title={`${r.code} — ${perm.code}: ${granted ? 'Granted' : 'Denied'}`}
                      >
                        <div className="flex items-center justify-center">
                          <span
                            aria-checked={granted}
                            role="checkbox"
                            className={cn(
                              'w-5 h-5 rounded flex items-center justify-center border transition-colors',
                              granted
                                ? 'bg-indigo-600 border-indigo-600 text-white shadow-xs'
                                : 'bg-zinc-50 border-zinc-200 text-transparent',
                            )}
                          >
                            {granted && <Check className="w-3.5 h-3.5 stroke-[2.75]" />}
                          </span>
                        </div>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
