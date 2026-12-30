import React, { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { Search, UserPlus, CheckCircle2, Ban } from 'lucide-react';
import { api } from '../../lib/api';
import {
  Badge,
  Button,
  EmptyState,
  ErrorBanner,
  Modal,
  Skeleton,
  useToast,
  cn,
} from '../../design-system/components';
import type { AdminHotel, AdminRolesResponse, AdminUser } from './types';

export const UsersTab: React.FC = () => {
  const { i18n } = useTranslation();
  const isFa = i18n.language === 'fa';
  const locale = isFa ? 'fa-IR' : 'en-US';
  const toast = useToast();
  const queryClient = useQueryClient();

  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'ACTIVE' | 'DISABLED'>('ALL');
  const [createOpen, setCreateOpen] = useState(false);

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [roleId, setRoleId] = useState('');
  const [departmentId, setDepartmentId] = useState('');

  const usersQuery = useQuery<AdminUser[]>({
    queryKey: ['admin', 'users'],
    queryFn: () => api.get('/api/admin/users'),
  });

  const rolesQuery = useQuery<AdminRolesResponse>({
    queryKey: ['admin', 'roles'],
    queryFn: () => api.get('/api/admin/roles'),
  });

  const hotelQuery = useQuery<AdminHotel>({
    queryKey: ['admin', 'hotel'],
    queryFn: () => api.get('/api/admin/hotel'),
  });

  const toggleActiveMutation = useMutation({
    mutationFn: ({ id, isActive }: { id: string; isActive: boolean }) =>
      api.patch(`/api/admin/users/${id}`, { isActive }),
    onSuccess: (updated) => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'users'] });
      queryClient.invalidateQueries({ queryKey: ['admin', 'audit-logs'] });
      toast.push({
        title: updated.isActive
          ? isFa
            ? 'حساب کاربری فعال شد'
            : 'User Activated'
          : isFa
            ? 'حساب کاربری غیرفعال شد'
            : 'User Disabled',
        body: updated.email,
        tone: updated.isActive ? 'success' : 'warning',
      });
    },
    onError: (err: Error) => {
      toast.push({ title: 'Update Failed', body: err.message, tone: 'error' });
    },
  });

  const createMutation = useMutation({
    mutationFn: () =>
      api.post('/api/admin/users', {
        fullName: fullName.trim(),
        email: email.trim(),
        phone: phone.trim() || undefined,
        password: password || undefined,
        roleId,
        departmentId: departmentId || undefined,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'users'] });
      queryClient.invalidateQueries({ queryKey: ['admin', 'audit-logs'] });
      setCreateOpen(false);
      setFullName('');
      setEmail('');
      setPhone('');
      setPassword('');
      setRoleId('');
      setDepartmentId('');
      toast.push({
        title: isFa ? 'کاربر جدید ایجاد شد' : 'User Account Created',
        body: isFa ? 'دسترسی کاربر در لاگ ممیزی ثبت شد.' : 'New staff account added to directory and audit log.',
        tone: 'success',
      });
    },
    onError: (err: Error) => {
      toast.push({ title: isFa ? 'خطا در ایجاد کاربر' : 'Creation Failed', body: err.message, tone: 'error' });
    },
  });

  const roles = rolesQuery.data?.roles || [];
  const departments = hotelQuery.data?.departments || [];

  const filteredUsers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (usersQuery.data || []).filter((u) => {
      if (roleFilter !== 'ALL' && u.role.code !== roleFilter) return false;
      if (statusFilter === 'ACTIVE' && !u.isActive) return false;
      if (statusFilter === 'DISABLED' && u.isActive) return false;
      if (
        q &&
        !u.fullName.toLowerCase().includes(q) &&
        !u.email.toLowerCase().includes(q) &&
        !u.role.code.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [usersQuery.data, search, roleFilter, statusFilter]);

  const activeCount = (usersQuery.data || []).filter((u) => u.isActive).length;

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="rounded-lg border border-zinc-200 bg-zinc-50 p-3.5 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-zinc-400 absolute start-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={isFa ? 'جستجوی نام، ایمیل یا نقش...' : 'Search name, email, role…'}
              className="h-9 ps-8 pe-3 rounded-md border border-zinc-300 bg-white text-xs text-zinc-900 focus:border-indigo-600 focus:outline-none w-56"
            />
          </div>

          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            className="h-9 px-3 rounded-md border border-zinc-300 bg-white text-xs text-zinc-900 focus:border-indigo-600 focus:outline-none"
          >
            <option value="ALL">{isFa ? 'همه نقش‌ها' : 'All Roles'}</option>
            {roles.map((r) => (
              <option key={r.id} value={r.code}>
                {isFa ? r.nameFa : r.nameEn}
              </option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'ALL' | 'ACTIVE' | 'DISABLED')}
            className="h-9 px-3 rounded-md border border-zinc-300 bg-white text-xs text-zinc-900 focus:border-indigo-600 focus:outline-none"
          >
            <option value="ALL">{isFa ? 'همه وضعیت‌ها' : 'All Statuses'}</option>
            <option value="ACTIVE">{isFa ? 'فعال' : 'Active Only'}</option>
            <option value="DISABLED">{isFa ? 'غیرفعال' : 'Disabled Only'}</option>
          </select>

          {usersQuery.data && (
            <span className="text-xs font-mono text-zinc-500 ps-1">
              {activeCount}/{usersQuery.data.length} {isFa ? 'فعال' : 'active'}
            </span>
          )}
        </div>

        <Button
          size="sm"
          onClick={() => {
            if (!roleId && roles[0]) setRoleId(roles[0].id);
            setCreateOpen(true);
          }}
          className="bg-indigo-600 hover:bg-indigo-700 focus:ring-indigo-500 text-white self-start lg:self-auto"
        >
          <UserPlus className="w-3.5 h-3.5" />
          {isFa ? 'ایجاد کاربر جدید' : 'Create User'}
        </Button>
      </div>

      {usersQuery.isLoading ? (
        <div className="space-y-2.5">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-14" />
          ))}
        </div>
      ) : usersQuery.isError ? (
        <ErrorBanner message={(usersQuery.error as Error).message} onRetry={() => usersQuery.refetch()} />
      ) : filteredUsers.length === 0 ? (
        <EmptyState
          title={isFa ? 'کاربری یافت نشد' : 'No matching users'}
          description={isFa ? 'فیلترها را تغییر دهید یا کاربر جدیدی بسازید.' : 'Adjust your search filters or create a new account.'}
        />
      ) : (
        <div className="rounded-lg border border-zinc-200 bg-white overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-zinc-50 border-b border-zinc-200 text-[11px] uppercase tracking-wider text-zinc-500">
                <tr>
                  <th className="text-start font-semibold px-4 py-2.5">{isFa ? 'کاربر' : 'User'}</th>
                  <th className="text-start font-semibold px-4 py-2.5">{isFa ? 'نقش سیستمی' : 'Role'}</th>
                  <th className="text-start font-semibold px-4 py-2.5">{isFa ? 'دپارتمان' : 'Department'}</th>
                  <th className="text-start font-semibold px-4 py-2.5">{isFa ? 'آخرین ورود' : 'Last Login'}</th>
                  <th className="text-start font-semibold px-4 py-2.5">{isFa ? 'وضعیت' : 'Status'}</th>
                  <th className="text-end font-semibold px-4 py-2.5">{isFa ? 'عملیات' : 'Access'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-200/80">
                {filteredUsers.map((u) => {
                  const initials = u.fullName
                    .split(' ')
                    .map((n) => n[0])
                    .slice(0, 2)
                    .join('')
                    .toUpperCase();
                  return (
                    <tr key={u.id} className={cn('hover:bg-zinc-50 transition-colors', !u.isActive && 'opacity-65')}>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <div className="flex items-center gap-3">
                          <span
                            className={cn(
                              'w-8 h-8 rounded-md text-xs font-semibold font-mono flex items-center justify-center shrink-0',
                              u.isActive
                                ? 'bg-indigo-50 text-indigo-700 border border-indigo-200'
                                : 'bg-zinc-100 text-zinc-500 border border-zinc-200',
                            )}
                          >
                            {initials}
                          </span>
                          <div>
                            <p className="font-medium text-zinc-900 leading-tight">{u.fullName}</p>
                            <p className="text-[11px] font-mono text-zinc-500 mt-0.5">{u.email}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <Badge tone="indigo" className="font-mono text-[10px]">
                          {u.role.code}
                        </Badge>
                        <p className="text-[11px] text-zinc-500 mt-0.5">{isFa ? u.role.nameFa : u.role.nameEn}</p>
                      </td>
                      <td className="px-4 py-3 text-xs text-zinc-700 whitespace-nowrap">
                        {u.department ? (
                          <div>
                            <span className="font-medium">{isFa ? u.department.nameFa : u.department.nameEn}</span>
                            {u.employee && (
                              <p className="text-[10px] font-mono text-zinc-500">{u.employee.employeeCode} · {u.employee.shift}</p>
                            )}
                          </div>
                        ) : (
                          <span className="text-zinc-400 font-mono">—</span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-[11px] font-mono text-zinc-500 whitespace-nowrap">
                        {u.lastLoginAt
                          ? new Date(u.lastLoginAt).toLocaleString(locale, {
                              dateStyle: 'short',
                              timeStyle: 'short',
                            })
                          : isFa
                            ? 'هرگز'
                            : 'Never'}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        {u.isActive ? (
                          <Badge tone="success">
                            <CheckCircle2 className="w-3 h-3" />
                            {isFa ? 'فعال' : 'Active'}
                          </Badge>
                        ) : (
                          <Badge tone="danger">
                            <Ban className="w-3 h-3" />
                            {isFa ? 'غیرفعال' : 'Disabled'}
                          </Badge>
                        )}
                      </td>
                      <td className="px-4 py-3 text-end whitespace-nowrap">
                        <Button
                          variant="outline"
                          size="sm"
                          loading={toggleActiveMutation.isPending && toggleActiveMutation.variables?.id === u.id}
                          onClick={() => toggleActiveMutation.mutate({ id: u.id, isActive: !u.isActive })}
                          className={cn(
                            'text-xs',
                            u.isActive
                              ? 'border-red-200 text-red-700 hover:bg-red-50'
                              : 'border-emerald-200 text-emerald-700 hover:bg-emerald-50',
                          )}
                        >
                          {u.isActive ? (isFa ? 'غیرفعال‌سازی' : 'Disable') : isFa ? 'فعال‌سازی' : 'Enable'}
                        </Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Create User Modal */}
      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title={isFa ? 'ایجاد حساب کاربری جدید' : 'Create Staff Account'}
        subtitle={isFa ? 'دسترسی کاربر فوراً بر اساس نقش اختصاص‌یافته تنظیم می‌شود.' : 'Assign an RBAC role and optional department.'}
        size="md"
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            createMutation.mutate();
          }}
          className="space-y-4"
        >
          <label className="block">
            <span className="block text-xs font-medium text-zinc-600 mb-1.5">
              {isFa ? 'نام و نام خانوادگی *' : 'Full Name *'}
            </span>
            <input
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder={isFa ? 'مثلاً سارا احمدی' : 'e.g. Sara Ahmadi'}
              className="w-full h-10 rounded-md border border-zinc-300 px-3 text-sm focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-100"
            />
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="block">
              <span className="block text-xs font-medium text-zinc-600 mb-1.5">
                {isFa ? 'ایمیل سازمانی *' : 'Email Address *'}
              </span>
              <input
                required
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="staff@aureliahotel.com"
                className="w-full h-10 rounded-md border border-zinc-300 px-3 text-sm font-mono focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-100"
              />
            </label>
            <label className="block">
              <span className="block text-xs font-medium text-zinc-600 mb-1.5">
                {isFa ? 'شماره تماس' : 'Phone (optional)'}
              </span>
              <input
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+98 912 000 0000"
                className="w-full h-10 rounded-md border border-zinc-300 px-3 text-sm font-mono focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-100"
              />
            </label>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="block">
              <span className="block text-xs font-medium text-zinc-600 mb-1.5">
                {isFa ? 'نقش سیستمی *' : 'Role *'}
              </span>
              <select
                required
                value={roleId}
                onChange={(e) => setRoleId(e.target.value)}
                className="w-full h-10 rounded-md border border-zinc-300 px-3 text-sm focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-100"
              >
                <option value="">{isFa ? 'انتخاب نقش...' : 'Select role…'}</option>
                {roles.map((r) => (
                  <option key={r.id} value={r.id}>
                    {isFa ? r.nameFa : r.nameEn} ({r.code})
                  </option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="block text-xs font-medium text-zinc-600 mb-1.5">
                {isFa ? 'دپارتمان' : 'Department (optional)'}
              </span>
              <select
                value={departmentId}
                onChange={(e) => setDepartmentId(e.target.value)}
                className="w-full h-10 rounded-md border border-zinc-300 px-3 text-sm focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-100"
              >
                <option value="">{isFa ? 'بدون دپارتمان' : 'None / Global'}</option>
                {departments.map((d) => (
                  <option key={d.id} value={d.id}>
                    {isFa ? d.nameFa : d.nameEn}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <label className="block">
            <span className="block text-xs font-medium text-zinc-600 mb-1.5">
              {isFa ? 'رمز عبور اولیه (اختیاری)' : 'Temporary Password (optional)'}
            </span>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={isFa ? 'پیش‌فرض: Aurelia@2026!' : 'Leave blank for default demo password'}
              className="w-full h-10 rounded-md border border-zinc-300 px-3 text-sm font-mono focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-100"
            />
          </label>
          <div className="flex items-center justify-end gap-2 pt-2 border-t border-zinc-100">
            <Button type="button" variant="outline" size="sm" onClick={() => setCreateOpen(false)}>
              {isFa ? 'انصراف' : 'Cancel'}
            </Button>
            <Button
              type="submit"
              size="sm"
              loading={createMutation.isPending}
              className="bg-indigo-600 hover:bg-indigo-700 text-white"
            >
              {isFa ? 'ساخت حساب' : 'Create Account'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
