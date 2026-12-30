import React, { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { motion, useReducedMotion } from 'framer-motion';
import {
  Wrench,
  AlertTriangle,
  ShieldAlert,
  Ban,
  Plus,
  Search,
  CalendarCheck,
  Boxes,
  ClipboardList,
  ArrowRight,
  ArrowLeft,
  CheckCircle2,
  RefreshCw,
  Columns3,
  List,
  Flame,
  UserCheck,
  BedDouble,
} from 'lucide-react';
import { MAINTENANCE_STATUS_ORDER, MaintenanceTicketStatus, PriorityLevel } from '@hotel-os/shared';
import { api } from '../../lib/api';
import {
  AnimatedCounter,
  Badge,
  Button,
  Card,
  EmptyState,
  ErrorBanner,
  Input,
  Modal,
  PageTransition,
  Select,
  Skeleton,
  cn,
  useToast,
} from '../../design-system/components';

const TICKET_CATEGORIES = ['HVAC', 'PLUMBING', 'ELECTRICAL', 'CARPENTRY', 'APPLIANCE', 'OTHER'];
const ASSET_CATEGORIES = ['HVAC', 'PLUMBING', 'ELECTRICAL', 'ELEVATOR', 'KITCHEN', 'LAUNDRY', 'FURNITURE'];

const PRIORITY_BADGE: Record<string, 'neutral' | 'info' | 'warning' | 'danger'> = {
  LOW: 'neutral',
  MEDIUM: 'info',
  HIGH: 'warning',
  URGENT: 'danger',
};

const STATUS_BADGE: Record<string, 'neutral' | 'info' | 'warning' | 'teal' | 'success' | 'indigo' | 'danger'> = {
  NEW: 'warning',
  ASSIGNED: 'info',
  IN_PROGRESS: 'teal',
  WAITING_PARTS: 'indigo',
  COMPLETED: 'success',
  VERIFIED: 'success',
  CLOSED: 'neutral',
};

function labelStatus(s: string) {
  return s.replace(/_/g, ' ');
}

function getNextTicketStatus(current: string): string | null {
  const idx = MAINTENANCE_STATUS_ORDER.indexOf(current as MaintenanceTicketStatus);
  if (idx === -1 || idx >= MAINTENANCE_STATUS_ORDER.length - 1) return null;
  return MAINTENANCE_STATUS_ORDER[idx + 1];
}

export const MaintenancePortal: React.FC = () => {
  const { i18n } = useTranslation();
  const isFa = i18n.language === 'fa';
  const reduce = useReducedMotion();
  const toast = useToast();
  const queryClient = useQueryClient();

  const [tab, setTab] = useState<'tickets' | 'assets' | 'preventive'>('tickets');
  const [viewMode, setViewMode] = useState<'board' | 'list'>('board');
  const [search, setSearch] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('ALL');
  const [assetCategoryFilter, setAssetCategoryFilter] = useState('ALL');

  const [showCreateTicket, setShowCreateTicket] = useState(false);
  const [ticketForm, setTicketForm] = useState({
    title: '',
    description: '',
    roomNumber: '',
    assetId: '',
    category: 'HVAC',
    priority: 'MEDIUM',
    assignedEmployeeId: '',
    blocksRoom: false,
  });

  const [verifyTicket, setVerifyTicket] = useState<any | null>(null);
  const [resolutionNotes, setResolutionNotes] = useState('');

  const [showCreateAsset, setShowCreateAsset] = useState(false);
  const [assetForm, setAssetForm] = useState({
    assetCode: '',
    name: '',
    category: 'HVAC',
    location: '',
  });

  const dashboardQuery = useQuery({
    queryKey: ['maintenance', 'dashboard'],
    queryFn: () => api.get('/api/maintenance/dashboard'),
  });

  const ticketsQuery = useQuery({
    queryKey: ['maintenance', 'tickets'],
    queryFn: () => api.get('/api/maintenance/tickets'),
  });

  const assetsQuery = useQuery({
    queryKey: ['maintenance', 'assets'],
    queryFn: () => api.get('/api/maintenance/assets'),
  });

  const preventiveQuery = useQuery({
    queryKey: ['maintenance', 'preventive'],
    queryFn: () => api.get('/api/maintenance/preventive'),
  });

  const createTicketMutation = useMutation({
    mutationFn: (payload: any) => api.post('/api/maintenance/tickets', payload),
    onSuccess: (created: any) => {
      queryClient.invalidateQueries({ queryKey: ['maintenance'] });
      queryClient.invalidateQueries({ queryKey: ['rooms'] });
      queryClient.invalidateQueries({ queryKey: ['housekeeping'] });
      setShowCreateTicket(false);
      setTicketForm({
        title: '',
        description: '',
        roomNumber: '',
        assetId: '',
        category: 'HVAC',
        priority: 'MEDIUM',
        assignedEmployeeId: '',
        blocksRoom: false,
      });
      toast.push({
        title: isFa ? 'تیکت تعمیر ایجاد شد' : `Work Order ${created.ticketNumber} Created`,
        body: created.blocksRoom
          ? isFa
            ? `اتاق ${created.room?.roomNumber} به عنوان خارج از رده (OOO) قفل شد.`
            : `Room ${created.room?.roomNumber} locked as OUT OF ORDER.`
          : undefined,
        tone: created.blocksRoom ? 'warning' : 'success',
      });
    },
    onError: (err: any) => toast.push({ title: 'Creation Failed', body: err.message, tone: 'error' }),
  });

  const updateTicketMutation = useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: any }) =>
      api.patch(`/api/maintenance/tickets/${id}`, payload),
    onSuccess: (updated: any) => {
      queryClient.invalidateQueries({ queryKey: ['maintenance'] });
      queryClient.invalidateQueries({ queryKey: ['rooms'] });
      queryClient.invalidateQueries({ queryKey: ['housekeeping'] });
      setVerifyTicket(null);
      setResolutionNotes('');
      toast.push({
        title: `${updated.ticketNumber}: ${labelStatus(updated.status)}`,
        body:
          ['VERIFIED', 'CLOSED'].includes(updated.status) && updated.room
            ? isFa
              ? `اتاق ${updated.room.roomNumber} از حالت OOO خارج شد.`
              : `Room ${updated.room.roomNumber} auto-restored to OPERATIONAL (Dirty for HK).`
            : updated.escalatedToManagement && updated.priority === 'URGENT'
              ? isFa
                ? 'تیکت با اولویت فوری به مدیریت ارجاع شد.'
                : 'Escalated to management as URGENT.'
              : undefined,
        tone: ['VERIFIED', 'CLOSED'].includes(updated.status) ? 'success' : 'info',
      });
    },
    onError: (err: any) => toast.push({ title: 'Update Failed', body: err.message, tone: 'error' }),
  });

  const createAssetMutation = useMutation({
    mutationFn: (payload: any) => api.post('/api/maintenance/assets', payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['maintenance'] });
      setShowCreateAsset(false);
      setAssetForm({ assetCode: '', name: '', category: 'HVAC', location: '' });
      toast.push({ title: isFa ? 'تجهیز جدید ثبت شد' : 'Asset Registered', tone: 'success' });
    },
    onError: (err: any) => toast.push({ title: 'Failed', body: err.message, tone: 'error' }),
  });

  const completePreventiveMutation = useMutation({
    mutationFn: (id: string) => api.patch(`/api/maintenance/preventive/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['maintenance'] });
      toast.push({
        title: isFa ? 'سرویس دوره‌ای تکمیل شد' : 'Preventive Task Completed',
        body: isFa ? 'سررسید بعدی بر اساس دوره زمانی به‌روز شد.' : 'Next due date automatically rolled forward.',
        tone: 'success',
      });
    },
    onError: (err: any) => toast.push({ title: 'Failed', body: err.message, tone: 'error' }),
  });

  const dashboard = dashboardQuery.data;
  const counts = dashboard?.counts || { total: 0, open: 0, urgent: 0, escalated: 0, blockedRooms: 0 };
  const employees: any[] = dashboard?.employees || [];
  const tickets: any[] = ticketsQuery.data || [];
  const assets: any[] = assetsQuery.data || [];
  const preventive: any[] = preventiveQuery.data || [];

  const filteredTickets = useMemo(() => {
    return tickets.filter((t) => {
      if (priorityFilter !== 'ALL' && t.priority !== priorityFilter) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        const hit =
          t.ticketNumber?.toLowerCase().includes(q) ||
          t.title?.toLowerCase().includes(q) ||
          t.room?.roomNumber?.toLowerCase().includes(q) ||
          t.category?.toLowerCase().includes(q) ||
          t.assignedEmployee?.fullName?.toLowerCase().includes(q);
        if (!hit) return false;
      }
      return true;
    });
  }, [tickets, priorityFilter, search]);

  const filteredAssets = useMemo(() => {
    return assets.filter((a) => {
      if (assetCategoryFilter !== 'ALL' && a.category !== assetCategoryFilter) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        return (
          a.assetCode?.toLowerCase().includes(q) ||
          a.name?.toLowerCase().includes(q) ||
          a.location?.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [assets, assetCategoryFilter, search]);

  const AdvanceIcon = isFa ? ArrowLeft : ArrowRight;

  const renderTicketCard = (ticket: any, compact = false) => {
    const nextStatus = getNextTicketStatus(ticket.status);
    const isClosed = ['VERIFIED', 'CLOSED'].includes(ticket.status);
    const isUrgent = ticket.priority === 'URGENT' && !isClosed;

    return (
      <motion.div
        key={ticket.id}
        layout={!reduce}
        initial={reduce ? false : { opacity: 0, y: 4 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <Card
          className={cn(
            'p-3.5 border-[#D4D4D8] bg-white rounded-lg space-y-2.5 transition-shadow hover:shadow-md',
            isUrgent && 'border-s-4 border-s-[#DC2626] bg-red-50/30',
            !isUrgent && ticket.blocksRoom && !isClosed && 'border-s-4 border-s-[#D97706]',
          )}
        >
          <div className="flex items-start justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="font-mono text-[11px] font-bold text-[#18181B] bg-[#E4E4E7] px-2 py-0.5 rounded">
                {ticket.ticketNumber}
              </span>
              {ticket.room && (
                <span className="inline-flex items-center gap-1 text-[11px] font-bold text-slate-800 bg-slate-100 px-2 py-0.5 rounded">
                  <BedDouble className="w-3 h-3" />
                  {ticket.room.roomNumber}
                </span>
              )}
              <Badge tone={PRIORITY_BADGE[ticket.priority] || 'info'}>
                {isUrgent && <Flame className="w-3 h-3" />}
                {ticket.priority}
              </Badge>
            </div>
            {!compact && (
              <Badge tone={STATUS_BADGE[ticket.status] || 'neutral'}>
                {labelStatus(ticket.status)}
              </Badge>
            )}
          </div>

          <div>
            <h4 className="text-sm font-bold text-[#18181B] leading-snug">{ticket.title}</h4>
            {!compact && ticket.description && (
              <p className="text-xs text-[#52525B] mt-0.5 line-clamp-2">{ticket.description}</p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <Badge tone="neutral">{ticket.category}</Badge>
            {ticket.blocksRoom && !isClosed && (
              <Badge tone="danger">
                <Ban className="w-3 h-3" />
                {isFa ? 'اتاق قفل (OOO)' : 'Room OOO Locked'}
              </Badge>
            )}
            {ticket.escalatedToManagement && (
              <Badge tone="warning">
                <ShieldAlert className="w-3 h-3" />
                {isFa ? 'ارجاع به مدیریت' : 'Escalated'}
              </Badge>
            )}
            {ticket.asset && (
              <span className="text-[10px] font-mono text-[#52525B] bg-zinc-100 px-1.5 py-0.5 rounded">
                {ticket.asset.assetCode}
              </span>
            )}
          </div>

          {/* Employee Assignment */}
          <div className="flex items-center gap-1.5 pt-1">
            <UserCheck className="w-3.5 h-3.5 text-[#52525B] shrink-0" />
            <select
              value={ticket.assignedEmployeeId || ''}
              disabled={isClosed || updateTicketMutation.isPending}
              onChange={(e) =>
                updateTicketMutation.mutate({
                  id: ticket.id,
                  payload: { assignedEmployeeId: e.target.value || null },
                })
              }
              className="w-full rounded border border-[#D4D4D8] bg-[#FAFAFA] px-2 py-1 text-[11px] font-medium text-[#18181B] focus:border-[#D97706] focus:outline-none min-h-[30px]"
            >
              <option value="">{isFa ? 'تخصیص تکنسین...' : 'Unassigned technician'}</option>
              {employees.map((emp) => (
                <option key={emp.id} value={emp.id}>
                  {emp.fullName}
                </option>
              ))}
            </select>
          </div>

          {/* Actions */}
          {!isClosed ? (
            <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-[#E4E4E7]">
              {nextStatus && nextStatus !== 'VERIFIED' && nextStatus !== 'CLOSED' && (
                <button
                  type="button"
                  disabled={updateTicketMutation.isPending}
                  onClick={() => updateTicketMutation.mutate({ id: ticket.id, payload: { status: nextStatus } })}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded bg-[#D97706] hover:bg-[#B45309] text-[#18181B] text-[11px] font-bold cursor-pointer transition-colors"
                >
                  <span>{labelStatus(nextStatus)}</span>
                  <AdvanceIcon className="w-3 h-3" />
                </button>
              )}

              {(ticket.status === 'COMPLETED' || ticket.status === 'IN_PROGRESS') && (
                <button
                  type="button"
                  onClick={() => {
                    setVerifyTicket(ticket);
                    setResolutionNotes(ticket.resolutionNotes || '');
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded bg-emerald-700 hover:bg-emerald-800 text-white text-[11px] font-semibold cursor-pointer"
                >
                  <CheckCircle2 className="w-3 h-3" />
                  {isFa ? 'تأیید و بستن' : 'Verify / Close'}
                </button>
              )}

              {!(ticket.priority === 'URGENT' && ticket.escalatedToManagement) && (
                <button
                  type="button"
                  disabled={updateTicketMutation.isPending}
                  onClick={() =>
                    updateTicketMutation.mutate({
                      id: ticket.id,
                      payload: { priority: 'URGENT', escalatedToManagement: true },
                    })
                  }
                  className="inline-flex items-center gap-1 px-2 py-1.5 rounded border border-[#DC2626]/40 text-[#B91C1C] hover:bg-red-50 text-[11px] font-semibold cursor-pointer ms-auto"
                >
                  <AlertTriangle className="w-3 h-3" />
                  {isFa ? 'تشدید' : 'Escalate'}
                </button>
              )}
            </div>
          ) : (
            <div className="text-[11px] text-emerald-700 font-medium pt-1 border-t border-[#E4E4E7] flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5" />
              {ticket.resolutionNotes || (isFa ? 'بسته شده و اتاق فعال است.' : 'Verified & room restored.')}
            </div>
          )}
        </Card>
      </motion.div>
    );
  };

  return (
    <PageTransition className="min-h-screen bg-[#F4F4F5] text-[#18181B] pb-24">
      {/* Industrial Graphite & Safety Amber Header */}
      <header className="sticky top-0 z-30 bg-[#18181B] text-[#FAFAFA] border-b-2 border-[#D97706] shadow-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3.5 flex flex-col md:flex-row md:items-center md:justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-[#D97706] text-[#18181B] flex items-center justify-center shadow-xs shrink-0">
              <Wrench className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-lg font-bold tracking-tight leading-tight">
                {isFa ? 'تأسیسات و مهندسی' : 'Engineering & Maintenance'}
              </h1>
              <p className="text-xs text-zinc-400">
                {isFa ? 'دستور کارهای فنی، قفل اتاق‌های OOO و سرویس دوره‌ای' : 'Work order dispatch, OOO room locks & preventive schedules'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <div className="inline-flex rounded-lg bg-zinc-900 p-1 border border-zinc-700">
              {[
                { key: 'tickets', label: isFa ? 'دستور کارها' : 'Work Orders', icon: ClipboardList },
                { key: 'assets', label: isFa ? 'دارایی‌ها' : 'Assets Register', icon: Boxes },
                { key: 'preventive', label: isFa ? 'سرویس دوره‌ای' : 'Preventive', icon: CalendarCheck },
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => setTab(item.key as any)}
                    className={cn(
                      'px-3 py-1.5 rounded-md text-xs font-semibold transition-all cursor-pointer inline-flex items-center gap-1.5',
                      tab === item.key
                        ? 'bg-[#D97706] text-[#18181B] font-bold'
                        : 'text-zinc-300 hover:bg-zinc-800',
                    )}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">{item.label}</span>
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => {
                dashboardQuery.refetch();
                ticketsQuery.refetch();
                assetsQuery.refetch();
                preventiveQuery.refetch();
              }}
              className="p-2 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-200 border border-zinc-700 cursor-pointer"
              aria-label="Refresh"
            >
              <RefreshCw className={cn('w-4 h-4', (dashboardQuery.isFetching || ticketsQuery.isFetching) && 'animate-spin')} />
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 pt-6 space-y-5">
        {(dashboardQuery.isError || ticketsQuery.isError) && (
          <ErrorBanner
            message={(dashboardQuery.error as Error)?.message || (ticketsQuery.error as Error)?.message || 'Failed to load maintenance data.'}
            onRetry={() => {
              dashboardQuery.refetch();
              ticketsQuery.refetch();
            }}
          />
        )}

        {/* KPI Strip */}
        <section className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
          {[
            { label: isFa ? 'تیکت‌های باز' : 'Open Work Orders', value: counts.open, border: 'border-s-[#D97706]', tone: 'text-[#18181B]', icon: ClipboardList },
            { label: isFa ? 'فوری' : 'Urgent Flags', value: counts.urgent, border: 'border-s-[#DC2626]', tone: 'text-[#B91C1C]', icon: Flame },
            { label: isFa ? 'ارجاع به مدیریت' : 'Escalated', value: counts.escalated, border: 'border-s-amber-600', tone: 'text-amber-800', icon: ShieldAlert },
            { label: isFa ? 'اتاق‌های OOO' : 'Blocked Rooms (OOO)', value: counts.blockedRooms, border: 'border-s-red-700', tone: 'text-red-800', icon: Ban },
            { label: isFa ? 'سرویس دوره‌ای' : 'Preventive Due', value: dashboard?.preventiveDue ?? 0, border: 'border-s-zinc-700', tone: 'text-zinc-800', icon: CalendarCheck },
          ].map((k) => {
            const Icon = k.icon;
            return (
              <Card key={k.label} className={cn('p-3.5 rounded-lg border-[#D4D4D8] border-s-4', k.border)}>
                <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wide text-[#52525B]">
                  <span className="truncate">{k.label}</span>
                  <Icon className={cn('w-4 h-4 shrink-0', k.tone)} />
                </div>
                <div className={cn('mt-1.5 text-2xl font-bold', k.tone)}>
                  {dashboardQuery.isLoading ? <Skeleton className="h-8 w-12" /> : <AnimatedCounter value={k.value} />}
                </div>
              </Card>
            );
          })}
        </section>

        {/* TAB 1: Work Orders */}
        {tab === 'tickets' && (
          <div className="space-y-4">
            <Card className="p-3.5 rounded-lg border-[#D4D4D8] flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2.5 flex-1">
                <div className="relative flex-1 min-w-[200px] max-w-xs">
                  <Search className="w-4 h-4 text-[#52525B] absolute top-1/2 -translate-y-1/2 start-3" />
                  <input
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder={isFa ? 'جستجوی تیکت، اتاق، تجهیز...' : 'Search ticket #, room, title...'}
                    className="w-full ps-9 pe-3 py-2 text-xs rounded-lg border border-[#D4D4D8] bg-[#FAFAFA] focus:bg-white focus:border-[#D97706] focus:outline-none"
                  />
                </div>
                <div className="flex items-center gap-1">
                  {['ALL', 'URGENT', 'HIGH', 'MEDIUM', 'LOW'].map((p) => (
                    <button
                      key={p}
                      type="button"
                      onClick={() => setPriorityFilter(p)}
                      className={cn(
                        'px-2.5 py-1.5 rounded text-[11px] font-semibold border cursor-pointer',
                        priorityFilter === p
                          ? 'bg-[#18181B] text-[#FAFAFA] border-[#18181B]'
                          : 'bg-white text-[#52525B] border-[#D4D4D8] hover:bg-zinc-100',
                      )}
                    >
                      {p}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex items-center gap-2">
                <div className="inline-flex rounded border border-[#D4D4D8] bg-zinc-100 p-0.5">
                  <button
                    type="button"
                    onClick={() => setViewMode('board')}
                    className={cn(
                      'px-2.5 py-1 rounded text-xs font-semibold inline-flex items-center gap-1 cursor-pointer',
                      viewMode === 'board' ? 'bg-white text-[#18181B] shadow-xs' : 'text-[#52525B]',
                    )}
                  >
                    <Columns3 className="w-3.5 h-3.5" />
                    {isFa ? 'برد' : 'Board'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewMode('list')}
                    className={cn(
                      'px-2.5 py-1 rounded text-xs font-semibold inline-flex items-center gap-1 cursor-pointer',
                      viewMode === 'list' ? 'bg-white text-[#18181B] shadow-xs' : 'text-[#52525B]',
                    )}
                  >
                    <List className="w-3.5 h-3.5" />
                    {isFa ? 'لیست' : 'List'}
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => setShowCreateTicket(true)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#D97706] hover:bg-[#B45309] text-[#18181B] text-xs font-bold shadow-xs cursor-pointer min-h-[36px]"
                >
                  <Plus className="w-4 h-4" />
                  {isFa ? 'ثبت دستور کار' : 'Create Ticket'}
                </button>
              </div>
            </Card>

            {ticketsQuery.isLoading ? (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <Skeleton className="h-64" />
                <Skeleton className="h-64" />
                <Skeleton className="h-64" />
              </div>
            ) : filteredTickets.length === 0 ? (
              <EmptyState
                title={isFa ? 'تیکتی یافت نشد' : 'No work orders match'}
                icon={<Wrench className="w-6 h-6 text-[#D97706]" />}
                action={
                  <Button size="sm" onClick={() => setShowCreateTicket(true)}>
                    <Plus className="w-3.5 h-3.5" />
                    {isFa ? 'ثبت تیکت جدید' : 'Create Work Order'}
                  </Button>
                }
              />
            ) : viewMode === 'board' ? (
              <div className="overflow-x-auto pb-2">
                <div className="grid grid-flow-col auto-cols-[minmax(280px,1fr)] gap-3">
                  {MAINTENANCE_STATUS_ORDER.map((colStatus) => {
                    const colTickets = filteredTickets.filter((t) => t.status === colStatus);
                    return (
                      <div key={colStatus} className="rounded-lg bg-[#E4E4E7]/65 border border-[#D4D4D8] p-2.5 flex flex-col gap-2.5 min-h-[260px]">
                        <div className="flex items-center justify-between px-1 pb-1.5 border-b border-[#D4D4D8]">
                          <span className="text-[11px] font-bold uppercase tracking-wider text-[#18181B]">
                            {labelStatus(colStatus)}
                          </span>
                          <span className="px-1.5 py-0.5 rounded bg-[#18181B] text-[#FAFAFA] text-[10px] font-bold tabular-nums">
                            {colTickets.length}
                          </span>
                        </div>
                        <div className="space-y-2.5">
                          {colTickets.length === 0 ? (
                            <div className="text-[11px] text-[#71717A] text-center py-6 border border-dashed border-[#CBD5E1] rounded-md">
                              {isFa ? 'خالی' : 'No tickets'}
                            </div>
                          ) : (
                            colTickets.map((t) => renderTicketCard(t, true))
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {filteredTickets.map((t) => renderTicketCard(t, false))}
              </div>
            )}
          </div>
        )}

        {/* TAB 2: Assets Register */}
        {tab === 'assets' && (
          <div className="space-y-4">
            <Card className="p-3.5 rounded-lg border-[#D4D4D8] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={assetCategoryFilter}
                  onChange={(e) => setAssetCategoryFilter(e.target.value)}
                  className="rounded-lg border border-[#D4D4D8] bg-white px-3 py-2 text-xs font-medium"
                >
                  <option value="ALL">{isFa ? 'همه دسته‌ها' : 'All Categories'}</option>
                  {ASSET_CATEGORIES.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
                <span className="text-xs text-[#52525B] tabular-nums">
                  {filteredAssets.length} {isFa ? 'تجهیز ثبت‌شده' : 'assets'}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setShowCreateAsset(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#D97706] hover:bg-[#B45309] text-[#18181B] text-xs font-bold cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                {isFa ? 'افزودن تجهیز' : 'Register Asset'}
              </button>
            </Card>

            {assetsQuery.isLoading ? (
              <Skeleton className="h-64" />
            ) : filteredAssets.length === 0 ? (
              <EmptyState title="No assets found" icon={<Boxes className="w-6 h-6" />} />
            ) : (
              <Card className="overflow-hidden rounded-lg border-[#D4D4D8]">
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead className="bg-[#18181B] text-[#FAFAFA] text-xs uppercase tracking-wide">
                      <tr>
                        <th className="py-3 px-4 text-start">{isFa ? 'کد' : 'Code'}</th>
                        <th className="py-3 px-4 text-start">{isFa ? 'نام تجهیز' : 'Asset Name'}</th>
                        <th className="py-3 px-4 text-start">{isFa ? 'دسته‌بندی' : 'Category'}</th>
                        <th className="py-3 px-4 text-start">{isFa ? 'موقعیت' : 'Location'}</th>
                        <th className="py-3 px-4 text-center">{isFa ? 'تعداد تیکت' : 'Tickets'}</th>
                        <th className="py-3 px-4 text-center">{isFa ? 'وضعیت' : 'Status'}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-200">
                      {filteredAssets.map((a) => (
                        <tr key={a.id} className="hover:bg-amber-50/40">
                          <td className="py-3 px-4 font-mono text-xs font-bold text-[#18181B]">{a.assetCode}</td>
                          <td className="py-3 px-4 font-semibold text-[#18181B]">{a.name}</td>
                          <td className="py-3 px-4"><Badge tone="neutral">{a.category}</Badge></td>
                          <td className="py-3 px-4 text-xs text-[#52525B]">
                            {a.location} {a.room ? `• Room ${a.room.roomNumber}` : ''}
                          </td>
                          <td className="py-3 px-4 text-center tabular-nums font-bold text-[#18181B]">
                            {a._count?.tickets ?? 0}
                          </td>
                          <td className="py-3 px-4 text-center">
                            <Badge tone={a.status === 'OPERATIONAL' ? 'success' : a.status === 'DEGRADED' ? 'warning' : 'danger'}>
                              {a.status}
                            </Badge>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </Card>
            )}
          </div>
        )}

        {/* TAB 3: Preventive Maintenance */}
        {tab === 'preventive' && (
          <div className="space-y-4">
            {preventiveQuery.isLoading ? (
              <div className="space-y-3">
                <Skeleton className="h-20" />
                <Skeleton className="h-20" />
              </div>
            ) : preventive.length === 0 ? (
              <EmptyState title="No preventive schedules defined" icon={<CalendarCheck className="w-6 h-6" />} />
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {preventive.map((pm) => {
                  const dueTime = new Date(pm.nextDueAt).getTime();
                  const daysLeft = Math.ceil((dueTime - Date.now()) / (24 * 3600 * 1000));
                  const isOverdue = daysLeft < 0 || pm.status === 'DUE';

                  return (
                    <Card
                      key={pm.id}
                      className={cn(
                        'p-4 rounded-lg border-[#D4D4D8] flex flex-col gap-3',
                        isOverdue && 'border-s-4 border-s-[#D97706] bg-amber-50/40',
                      )}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <h3 className="text-sm font-bold text-[#18181B]">{pm.title}</h3>
                          <p className="text-xs text-[#52525B] mt-0.5">
                            {pm.location} • {pm.assignedTeam}
                          </p>
                        </div>
                        <Badge tone={isOverdue ? 'warning' : 'success'}>
                          {isOverdue ? (daysLeft < 0 ? `${Math.abs(daysLeft)}d Overdue` : 'DUE') : `In ${daysLeft}d`}
                        </Badge>
                      </div>
                      <div className="flex flex-wrap items-center gap-3 text-xs text-[#52525B]">
                        <Badge tone="neutral">{pm.category}</Badge>
                        <span>{isFa ? `هر ${pm.frequencyDays} روز` : `Every ${pm.frequencyDays} days`}</span>
                        <span>
                          {isFa ? 'سررسید:' : 'Next Due:'}{' '}
                          <strong className="text-[#18181B]">{new Date(pm.nextDueAt).toLocaleDateString()}</strong>
                        </span>
                      </div>
                      <div className="flex items-center justify-between pt-2 border-t border-zinc-200">
                        <span className="text-[11px] text-[#52525B]">
                          {pm.lastRunAt ? `Last run: ${new Date(pm.lastRunAt).toLocaleDateString()}` : 'Not yet executed'}
                        </span>
                        <button
                          type="button"
                          disabled={completePreventiveMutation.isPending}
                          onClick={() => completePreventiveMutation.mutate(pm.id)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-[#18181B] hover:bg-zinc-800 text-white text-xs font-semibold cursor-pointer"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5 text-[#D97706]" />
                          {isFa ? 'ثبت انجام' : 'Mark Completed'}
                        </button>
                      </div>
                    </Card>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </main>

      {/* Create Ticket Modal */}
      <Modal
        open={showCreateTicket}
        onClose={() => setShowCreateTicket(false)}
        title={isFa ? 'ایجاد دستور کار تأسیسات' : 'Create Maintenance Work Order'}
        subtitle={isFa ? 'ثبت خرابی اتاق یا تجهیزات هتل' : 'Dispatch engineering crew with optional OOO room lock'}
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            createTicketMutation.mutate({
              ...ticketForm,
              roomNumber: ticketForm.roomNumber.trim() || undefined,
              assetId: ticketForm.assetId || undefined,
              assignedEmployeeId: ticketForm.assignedEmployeeId || undefined,
            });
          }}
          className="space-y-4"
        >
          <Input
            label={isFa ? 'عنوان مشکل' : 'Issue Title'}
            required
            placeholder="HVAC thermostat unresponsive"
            value={ticketForm.title}
            onChange={(e) => setTicketForm((f) => ({ ...f, title: e.target.value }))}
          />
          <label className="block">
            <span className="block text-xs font-medium text-slate-600 mb-1.5">{isFa ? 'توضیحات تکمیلی' : 'Description'}</span>
            <textarea
              rows={2}
              value={ticketForm.description}
              onChange={(e) => setTicketForm((f) => ({ ...f, description: e.target.value }))}
              placeholder="Detail observed symptom or guest report..."
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#D97706] focus:outline-none focus:ring-2 focus:ring-amber-200"
            />
          </label>
          <div className="grid grid-cols-2 gap-3">
            <Input
              label={isFa ? 'شماره اتاق (اختیاری)' : 'Room # (optional)'}
              placeholder="1208"
              value={ticketForm.roomNumber}
              onChange={(e) => setTicketForm((f) => ({ ...f, roomNumber: e.target.value }))}
            />
            <Select
              label={isFa ? 'تجهیز مرتبط (اختیاری)' : 'Linked Asset'}
              value={ticketForm.assetId}
              onChange={(e) => setTicketForm((f) => ({ ...f, assetId: e.target.value }))}
            >
              <option value="">None</option>
              {assets.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.assetCode} — {a.name}
                </option>
              ))}
            </Select>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <Select
              label={isFa ? 'دسته' : 'Category'}
              value={ticketForm.category}
              onChange={(e) => setTicketForm((f) => ({ ...f, category: e.target.value }))}
            >
              {TICKET_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
            </Select>
            <Select
              label={isFa ? 'اولویت' : 'Priority'}
              value={ticketForm.priority}
              onChange={(e) => setTicketForm((f) => ({ ...f, priority: e.target.value }))}
            >
              {Object.values(PriorityLevel).map((p) => <option key={p} value={p}>{p}</option>)}
            </Select>
            <Select
              label={isFa ? 'تکنسین' : 'Assignee'}
              value={ticketForm.assignedEmployeeId}
              onChange={(e) => setTicketForm((f) => ({ ...f, assignedEmployeeId: e.target.value }))}
            >
              <option value="">Unassigned</option>
              {employees.map((e) => <option key={e.id} value={e.id}>{e.fullName}</option>)}
            </Select>
          </div>

          <label className="flex items-start gap-2.5 p-3 rounded-lg border border-red-200 bg-red-50/70 cursor-pointer">
            <input
              type="checkbox"
              checked={ticketForm.blocksRoom}
              onChange={(e) => setTicketForm((f) => ({ ...f, blocksRoom: e.target.checked }))}
              className="mt-0.5 rounded border-red-400 text-[#DC2626] focus:ring-[#DC2626]"
            />
            <div>
              <span className="block text-xs font-bold text-[#991B1B]">
                {isFa ? 'قفل اتاق به عنوان خارج از رده (Block Room as Out of Order)' : 'Block Room as Out of Order (OOO)'}
              </span>
              <span className="block text-[11px] text-[#B91C1C]">
                {isFa
                  ? 'اتاق بلافاصله در پذیرش و خانه‌داری قفل می‌شود و پس از بستن تیکت آزاد می‌گردد.'
                  : 'Immediately locks room across Reception & Housekeeping until ticket is Verified/Closed.'}
              </span>
            </div>
          </label>

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setShowCreateTicket(false)}>
              {isFa ? 'انصراف' : 'Cancel'}
            </Button>
            <Button
              type="submit"
              loading={createTicketMutation.isPending}
              className="bg-[#D97706] hover:bg-[#B45309] text-[#18181B] font-bold"
            >
              {isFa ? 'ثبت دستور کار' : 'Dispatch Ticket'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Verify & Close Modal */}
      <Modal
        open={Boolean(verifyTicket)}
        onClose={() => setVerifyTicket(null)}
        title={isFa ? 'تأیید و بستن دستور کار' : 'Verify & Close Work Order'}
        subtitle={verifyTicket ? `${verifyTicket.ticketNumber} • ${verifyTicket.title}` : ''}
      >
        <div className="space-y-4">
          {verifyTicket?.blocksRoom && verifyTicket?.room && (
            <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs text-emerald-900">
              {isFa
                ? `بستن این تیکت، اتاق ${verifyTicket.room.roomNumber} را به صورت خودکار از وضعیت OOO خارج و برای نظافت آماده می‌کند.`
                : `Verifying/closing will auto-restore Room ${verifyTicket.room.roomNumber} from OUT OF ORDER to OPERATIONAL (Dirty for Housekeeping).`}
            </div>
          )}
          <label className="block">
            <span className="block text-xs font-medium text-slate-600 mb-1.5">{isFa ? 'گزارش رفع مشکل' : 'Resolution Notes'}</span>
            <textarea
              rows={3}
              value={resolutionNotes}
              onChange={(e) => setResolutionNotes(e.target.value)}
              placeholder="Replaced valve / recalibrated thermostat and verified..."
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
            />
          </label>
          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              disabled={updateTicketMutation.isPending}
              onClick={() =>
                updateTicketMutation.mutate({
                  id: verifyTicket.id,
                  payload: { status: 'VERIFIED', resolutionNotes },
                })
              }
            >
              {isFa ? 'تأیید فنی' : 'Mark Verified'}
            </Button>
            <Button
              type="button"
              loading={updateTicketMutation.isPending}
              onClick={() =>
                updateTicketMutation.mutate({
                  id: verifyTicket.id,
                  payload: { status: 'CLOSED', resolutionNotes },
                })
              }
              className="bg-emerald-700 hover:bg-emerald-800 text-white"
            >
              <CheckCircle2 className="w-4 h-4" />
              {isFa ? 'بستن نهایی تیکت' : 'Close & Restore Room'}
            </Button>
          </div>
        </div>
      </Modal>

      {/* Register Asset Modal */}
      <Modal
        open={showCreateAsset}
        onClose={() => setShowCreateAsset(false)}
        title={isFa ? 'ثبت تجهیز جدید' : 'Register Facility Asset'}
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            createAssetMutation.mutate(assetForm);
          }}
          className="space-y-4"
        >
          <div className="grid grid-cols-2 gap-3">
            <Input
              label={isFa ? 'کد تجهیز (اختیاری)' : 'Asset Code (optional)'}
              placeholder="AST-302"
              value={assetForm.assetCode}
              onChange={(e) => setAssetForm((f) => ({ ...f, assetCode: e.target.value }))}
            />
            <Select
              label={isFa ? 'دسته' : 'Category'}
              value={assetForm.category}
              onChange={(e) => setAssetForm((f) => ({ ...f, category: e.target.value }))}
            >
              {ASSET_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
            </Select>
          </div>
          <Input
            label={isFa ? 'نام تجهیز' : 'Asset Name'}
            required
            placeholder="Chiller Compressor Unit B"
            value={assetForm.name}
            onChange={(e) => setAssetForm((f) => ({ ...f, name: e.target.value }))}
          />
          <Input
            label={isFa ? 'محل نصب' : 'Location'}
            placeholder="Rooftop Mechanical Room"
            value={assetForm.location}
            onChange={(e) => setAssetForm((f) => ({ ...f, location: e.target.value }))}
          />
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setShowCreateAsset(false)}>
              {isFa ? 'انصراف' : 'Cancel'}
            </Button>
            <Button
              type="submit"
              loading={createAssetMutation.isPending}
              className="bg-[#D97706] hover:bg-[#B45309] text-[#18181B] font-bold"
            >
              {isFa ? 'ثبت' : 'Save Asset'}
            </Button>
          </div>
        </form>
      </Modal>
    </PageTransition>
  );
};
