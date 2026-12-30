import React, { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { motion, useReducedMotion } from 'framer-motion';
import {
  Sparkles,
  CheckSquare,
  Square,
  BedDouble,
  Search,
  Plus,
  Leaf,
  BellOff,
  Clock,
  ShieldCheck,
  Play,
  CheckCircle2,
  PackageSearch,
  RefreshCw,
  AlertTriangle,
  LayoutGrid,
  ClipboardList,
  Wrench,
  UserCheck,
} from 'lucide-react';
import { HousekeepingTaskType, PriorityLevel } from '@hotel-os/shared';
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

interface ChecklistItem {
  label: string;
  done: boolean;
}

function parseChecklist(raw: string | null | undefined): ChecklistItem[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

const PRIORITY_TONE: Record<string, 'neutral' | 'info' | 'warning' | 'danger'> = {
  LOW: 'neutral',
  MEDIUM: 'info',
  HIGH: 'warning',
  URGENT: 'danger',
};

const TASK_STATUS_TONE: Record<string, 'neutral' | 'info' | 'warning' | 'teal' | 'success' | 'danger'> = {
  PENDING: 'neutral',
  ASSIGNED: 'info',
  IN_PROGRESS: 'warning',
  COMPLETED: 'teal',
  INSPECTED: 'success',
  CANCELLED: 'danger',
};

const HK_ROOM_STYLES: Record<string, { bg: string; border: string; badge: 'warning' | 'info' | 'teal' | 'success' | 'danger' | 'neutral'; label: string }> = {
  DIRTY: { bg: 'bg-amber-50/90', border: 'border-amber-300', badge: 'warning', label: 'Dirty' },
  CLEANING: { bg: 'bg-sky-50/90', border: 'border-sky-300', badge: 'info', label: 'Cleaning' },
  CLEAN: { bg: 'bg-teal-50/90', border: 'border-teal-300', badge: 'teal', label: 'Clean' },
  INSPECTED: { bg: 'bg-emerald-50/90', border: 'border-emerald-300', badge: 'success', label: 'Inspected' },
  READY: { bg: 'bg-emerald-50', border: 'border-emerald-400', badge: 'success', label: 'Ready' },
  DO_NOT_DISTURB: { bg: 'bg-rose-50/90', border: 'border-rose-300', badge: 'danger', label: 'DND' },
  OUT_OF_SERVICE: { bg: 'bg-slate-200/80', border: 'border-slate-400', badge: 'neutral', label: 'OOS' },
};

const OCC_DOT: Record<string, { dot: string; label: string }> = {
  VACANT: { dot: 'bg-slate-400', label: 'VAC' },
  OCCUPIED: { dot: 'bg-blue-600', label: 'OCC' },
  RESERVED_ARRIVAL: { dot: 'bg-violet-600', label: 'ARR' },
  DUE_OUT: { dot: 'bg-amber-500', label: 'DUE' },
};

export const HousekeepingPortal: React.FC = () => {
  const { i18n } = useTranslation();
  const isFa = i18n.language === 'fa';
  const reduce = useReducedMotion();
  const toast = useToast();
  const queryClient = useQueryClient();

  const [tab, setTab] = useState<'tasks' | 'board' | 'lost'>('tasks');
  const [taskFilter, setTaskFilter] = useState('ACTIVE');
  const [taskSearch, setTaskSearch] = useState('');
  const [floorFilter, setFloorFilter] = useState('ALL');
  const [hkFilter, setHkFilter] = useState('ALL');
  const [boardSearch, setBoardSearch] = useState('');

  const [showCreateTask, setShowCreateTask] = useState(false);
  const [taskForm, setTaskForm] = useState({
    roomNumber: '1208',
    taskType: 'FULL_CLEAN',
    priority: 'MEDIUM',
    assignedEmployeeId: '',
    notes: '',
  });

  const [showCreateLF, setShowCreateLF] = useState(false);
  const [lfForm, setLfForm] = useState({
    roomNumber: '',
    location: '',
    itemName: '',
    description: '',
    category: 'PERSONAL',
  });
  const [claimItem, setClaimItem] = useState<any | null>(null);
  const [claimGuest, setClaimGuest] = useState('');

  const dashboardQuery = useQuery({
    queryKey: ['housekeeping', 'dashboard'],
    queryFn: () => api.get('/api/housekeeping/dashboard'),
  });

  const tasksQuery = useQuery({
    queryKey: ['housekeeping', 'tasks'],
    queryFn: () => api.get('/api/housekeeping/tasks'),
  });

  const boardQuery = useQuery({
    queryKey: ['housekeeping', 'board'],
    queryFn: () => api.get('/api/housekeeping/board'),
  });

  const lfQuery = useQuery({
    queryKey: ['housekeeping', 'lost-and-found'],
    queryFn: () => api.get('/api/housekeeping/lost-and-found'),
  });

  const createTaskMutation = useMutation({
    mutationFn: (payload: any) => api.post('/api/housekeeping/tasks', payload),
    onSuccess: (task: any) => {
      queryClient.invalidateQueries({ queryKey: ['housekeeping'] });
      setShowCreateTask(false);
      toast.push({
        title: isFa ? 'وظیفه ایجاد شد' : 'Housekeeping Task Created',
        body: `Room ${task.room?.roomNumber} • ${task.taskType.replace(/_/g, ' ')}`,
        tone: 'success',
      });
    },
    onError: (err: any) => toast.push({ title: 'Creation Failed', body: err.message, tone: 'error' }),
  });

  const assignTaskMutation = useMutation({
    mutationFn: ({ id, employeeId }: { id: string; employeeId: string }) =>
      api.patch(`/api/housekeeping/tasks/${id}/assign`, { employeeId }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['housekeeping'] });
      toast.push({ title: isFa ? 'کارمند تخصیص یافت' : 'Attendant Assigned', tone: 'success' });
    },
    onError: (err: any) => toast.push({ title: 'Assignment Failed', body: err.message, tone: 'error' }),
  });

  const updateTaskStatusMutation = useMutation({
    mutationFn: ({ id, status, checklist }: { id: string; status: string; checklist?: ChecklistItem[] }) =>
      api.patch(`/api/housekeeping/tasks/${id}/status`, { status, checklist }),
    onSuccess: (updated: any, vars) => {
      queryClient.invalidateQueries({ queryKey: ['housekeeping'] });
      queryClient.invalidateQueries({ queryKey: ['rooms'] });
      if (!vars.checklist || updated.status !== vars.status) {
        toast.push({
          title: `${updated.room?.roomNumber ? `Room ${updated.room.roomNumber}: ` : ''}${updated.status.replace(/_/g, ' ')}`,
          body:
            updated.status === 'INSPECTED'
              ? isFa
                ? 'اتاق بازرسی شد و آماده تحویل است.'
                : 'Room status synced to INSPECTED.'
              : updated.status === 'COMPLETED'
                ? isFa
                  ? 'اتاق تمیز علامت‌گذاری شد.'
                  : 'Room status synced to CLEAN.'
                : updated.status === 'IN_PROGRESS'
                  ? isFa
                    ? 'نظافت آغاز شد.'
                    : 'Room status synced to CLEANING.'
                  : undefined,
          tone: 'success',
        });
      }
    },
    onError: (err: any) => toast.push({ title: 'Update Failed', body: err.message, tone: 'error' }),
  });

  const createLFMutation = useMutation({
    mutationFn: (payload: any) => api.post('/api/housekeeping/lost-and-found', payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['housekeeping'] });
      setShowCreateLF(false);
      setLfForm({ roomNumber: '', location: '', itemName: '', description: '', category: 'PERSONAL' });
      toast.push({ title: isFa ? 'مورد ثبت شد' : 'Item Logged in Lost & Found', tone: 'success' });
    },
    onError: (err: any) => toast.push({ title: 'Failed', body: err.message, tone: 'error' }),
  });

  const updateLFMutation = useMutation({
    mutationFn: ({ id, status, claimedByGuest }: { id: string; status: string; claimedByGuest?: string }) =>
      api.patch(`/api/housekeeping/lost-and-found/${id}`, { status, claimedByGuest }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['housekeeping'] });
      setClaimItem(null);
      setClaimGuest('');
      toast.push({ title: isFa ? 'وضعیت به‌روزرسانی شد' : 'Lost & Found Updated', tone: 'success' });
    },
    onError: (err: any) => toast.push({ title: 'Failed', body: err.message, tone: 'error' }),
  });

  const dashboard = dashboardQuery.data;
  const rc = dashboard?.roomCounts || { total: 0, dirty: 0, cleaning: 0, clean: 0, inspected: 0, dnd: 0, greenOption: 0 };
  const employees: any[] = dashboard?.employees || [];
  const tasks: any[] = tasksQuery.data || [];
  const boardRooms: any[] = boardQuery.data || [];
  const lfItems: any[] = lfQuery.data || [];

  const filteredTasks = useMemo(() => {
    return tasks.filter((t) => {
      if (taskFilter === 'ACTIVE' && ['INSPECTED', 'CANCELLED'].includes(t.status)) return false;
      if (taskFilter !== 'ALL' && taskFilter !== 'ACTIVE' && t.status !== taskFilter) return false;
      if (taskSearch.trim()) {
        const q = taskSearch.toLowerCase();
        const hit =
          t.room?.roomNumber?.toLowerCase().includes(q) ||
          t.taskType?.toLowerCase().includes(q) ||
          t.assignedEmployee?.fullName?.toLowerCase().includes(q) ||
          t.notes?.toLowerCase().includes(q);
        if (!hit) return false;
      }
      return true;
    });
  }, [tasks, taskFilter, taskSearch]);

  const floors = useMemo(() => {
    const map = new Map<number, { number: number; name: string; rooms: any[] }>();
    for (const r of boardRooms) {
      const fNum = r.floor?.number ?? 0;
      if (!map.has(fNum)) {
        map.set(fNum, {
          number: fNum,
          name: isFa ? r.floor?.nameFa || `طبقه ${fNum}` : r.floor?.nameEn || `Floor ${fNum}`,
          rooms: [],
        });
      }
      if (hkFilter !== 'ALL' && hkFilter !== 'GREEN' && r.housekeepingStatus !== hkFilter) continue;
      if (hkFilter === 'GREEN' && !r.greenOption) continue;
      if (boardSearch.trim() && !r.roomNumber.toLowerCase().includes(boardSearch.toLowerCase())) continue;
      map.get(fNum)!.rooms.push(r);
    }
    return Array.from(map.values())
      .filter((f) => (floorFilter === 'ALL' || String(f.number) === floorFilter) && f.rooms.length > 0)
      .sort((a, b) => a.number - b.number);
  }, [boardRooms, floorFilter, hkFilter, boardSearch, isFa]);

  const allFloorNumbers = useMemo(() => {
    const s = new Set<number>();
    boardRooms.forEach((r) => {
      if (r.floor?.number !== undefined) s.add(r.floor.number);
    });
    return Array.from(s).sort((a, b) => a - b);
  }, [boardRooms]);

  const handleToggleChecklist = (task: any, idx: number) => {
    const list = parseChecklist(task.checklistJson);
    const updated = list.map((item, i) => (i === idx ? { ...item, done: !item.done } : item));
    updateTaskStatusMutation.mutate({ id: task.id, status: task.status, checklist: updated });
  };

  const handleCreateTask = (e: React.FormEvent) => {
    e.preventDefault();
    createTaskMutation.mutate({
      roomNumber: taskForm.roomNumber.trim(),
      taskType: taskForm.taskType,
      priority: taskForm.priority,
      assignedEmployeeId: taskForm.assignedEmployeeId || undefined,
      notes: taskForm.notes || undefined,
    });
  };

  return (
    <PageTransition className="min-h-screen bg-[#F6F7F4] text-[#1F2921] pb-24">
      {/* Botanical Linen & Sage Header */}
      <header className="sticky top-0 z-30 bg-[#3F6248] text-white shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3.5 flex flex-col md:flex-row md:items-center md:justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-white/15 border border-white/25 flex items-center justify-center shrink-0">
              <Sparkles className="w-5 h-5 text-[#E3ECE5]" />
            </div>
            <div>
              <h1 className="text-lg font-bold tracking-tight leading-tight">
                {isFa ? 'خانه‌داری و کنترل اتاق‌ها' : 'Housekeeping & Room Readiness'}
              </h1>
              <p className="text-xs text-[#DCE1D8]">
                {isFa ? 'چک‌لیست‌های نظافت، تابلوی ۳۰۰ اتاق و اشیای گمشده' : 'Serene checklists, dual-axis 300-room board & lost-and-found'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <div className="inline-flex rounded-lg bg-black/15 p-1 border border-white/15">
              {[
                { key: 'tasks', label: isFa ? 'وظایف و چک‌لیست' : 'Tasks & Checklists', icon: ClipboardList },
                { key: 'board', label: isFa ? 'تابلوی ۳۰۰ اتاق' : '300-Room HK Board', icon: LayoutGrid },
                {
                  key: 'lost',
                  label: isFa ? `اشیای گمشده (${dashboard?.lostAndFoundCount ?? 0})` : `Lost & Found (${dashboard?.lostAndFoundCount ?? 0})`,
                  icon: PackageSearch,
                },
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
                        ? 'bg-white text-[#2F4B37] shadow-xs'
                        : 'text-[#E3ECE5] hover:bg-white/10',
                    )}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">{item.label}</span>
                    <span className="sm:hidden">{item.key === 'tasks' ? 'Tasks' : item.key === 'board' ? 'Board' : 'L&F'}</span>
                  </button>
                );
              })}
            </div>
            <button
              type="button"
              onClick={() => {
                dashboardQuery.refetch();
                tasksQuery.refetch();
                boardQuery.refetch();
                lfQuery.refetch();
              }}
              className="p-2 rounded-lg bg-white/10 hover:bg-white/20 text-white transition-colors cursor-pointer"
              aria-label="Refresh"
            >
              <RefreshCw className={cn('w-4 h-4', (dashboardQuery.isFetching || tasksQuery.isFetching) && 'animate-spin')} />
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 pt-6 space-y-6">
        {(dashboardQuery.isError || tasksQuery.isError) && (
          <ErrorBanner
            message={(dashboardQuery.error as Error)?.message || (tasksQuery.error as Error)?.message || 'Failed to load housekeeping data.'}
            onRetry={() => {
              dashboardQuery.refetch();
              tasksQuery.refetch();
              boardQuery.refetch();
            }}
          />
        )}

        {/* KPI Strip: Dirty, Cleaning, Clean, Inspected, DND, Green Option, Avg Clean Time */}
        <section className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2.5">
          {[
            { label: isFa ? 'نیازمند نظافت' : 'Dirty', value: rc.dirty, tone: 'text-amber-800', border: 'border-s-amber-500', icon: AlertTriangle },
            { label: isFa ? 'در حال نظافت' : 'Cleaning', value: rc.cleaning, tone: 'text-sky-800', border: 'border-s-sky-500', icon: Sparkles },
            { label: isFa ? 'تمیز' : 'Clean', value: rc.clean, tone: 'text-teal-800', border: 'border-s-teal-500', icon: CheckCircle2 },
            { label: isFa ? 'بازرسی شده' : 'Inspected', value: rc.inspected, tone: 'text-emerald-800', border: 'border-s-emerald-600', icon: ShieldCheck },
            { label: isFa ? 'مزاحم نشوید' : 'DND', value: rc.dnd, tone: 'text-rose-800', border: 'border-s-rose-500', icon: BellOff },
            { label: isFa ? 'گزینه سبز' : 'Green Opt', value: rc.greenOption, tone: 'text-[#3F6248]', border: 'border-s-[#3F6248]', icon: Leaf },
            { label: isFa ? 'میانگین نظافت' : 'Avg Clean', value: dashboard?.avgCleanMins ?? 0, suffix: 'm', tone: 'text-slate-800', border: 'border-s-slate-500', icon: Clock },
          ].map((kpi) => {
            const Icon = kpi.icon;
            return (
              <Card key={kpi.label} className={cn('p-3 border-[#DCE1D8] border-s-4', kpi.border)}>
                <div className="flex items-center justify-between gap-1 text-[11px] font-medium text-[#5C584E]">
                  <span className="truncate">{kpi.label}</span>
                  <Icon className={cn('w-3.5 h-3.5 shrink-0', kpi.tone)} />
                </div>
                <div className={cn('mt-1.5 text-xl font-bold', kpi.tone)}>
                  {dashboardQuery.isLoading ? (
                    <Skeleton className="h-7 w-10" />
                  ) : (
                    <AnimatedCounter value={kpi.value} suffix={kpi.suffix || ''} />
                  )}
                </div>
              </Card>
            );
          })}
        </section>

        {/* TAB 1: Tasks & Checklists */}
        {tab === 'tasks' && (
          <div className="space-y-4">
            <Card className="p-3.5 border-[#DCE1D8] flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 flex-1">
                <div className="relative flex-1 max-w-xs">
                  <Search className="w-4 h-4 text-[#5C584E] absolute top-1/2 -translate-y-1/2 start-3" />
                  <input
                    value={taskSearch}
                    onChange={(e) => setTaskSearch(e.target.value)}
                    placeholder={isFa ? 'جستجوی اتاق یا کارمند...' : 'Search room, type, attendant...'}
                    className="w-full ps-9 pe-3 py-2 text-sm rounded-lg border border-[#DCE1D8] bg-[#F6F7F4] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#3F6248]/25 focus:border-[#3F6248]"
                  />
                </div>
                <div className="flex items-center gap-1.5 flex-wrap">
                  {['ACTIVE', 'PENDING', 'ASSIGNED', 'IN_PROGRESS', 'COMPLETED', 'INSPECTED', 'ALL'].map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setTaskFilter(st)}
                      className={cn(
                        'px-2.5 py-1.5 rounded-full text-[11px] font-semibold border transition-colors cursor-pointer',
                        taskFilter === st
                          ? 'bg-[#3F6248] text-white border-[#3F6248]'
                          : 'bg-white text-[#5C584E] border-[#DCE1D8] hover:bg-[#ECEFE9]',
                      )}
                    >
                      {st.replace(/_/g, ' ')}
                    </button>
                  ))}
                </div>
              </div>

              <button
                type="button"
                onClick={() => setShowCreateTask(true)}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-[#3F6248] hover:bg-[#314E39] text-white text-xs font-semibold shadow-xs cursor-pointer shrink-0 min-h-[38px]"
              >
                <Plus className="w-4 h-4" />
                {isFa ? 'ایجاد وظیفه جدید' : 'Create Task'}
              </button>
            </Card>

            {tasksQuery.isLoading ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Skeleton className="h-56" />
                <Skeleton className="h-56" />
              </div>
            ) : filteredTasks.length === 0 ? (
              <EmptyState
                title={isFa ? 'وظیفه‌ای یافت نشد' : 'No housekeeping tasks match'}
                description="Create a new task or adjust your status filter."
                icon={<Sparkles className="w-6 h-6 text-[#3F6248]" />}
                action={
                  <Button variant="outline" size="sm" onClick={() => setShowCreateTask(true)}>
                    <Plus className="w-3.5 h-3.5" />
                    {isFa ? 'ایجاد وظیفه' : 'Create Task'}
                  </Button>
                }
              />
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {filteredTasks.map((task) => {
                  const checklist = parseChecklist(task.checklistJson);
                  const doneCount = checklist.filter((c) => c.done).length;
                  const pct = checklist.length > 0 ? Math.round((doneCount / checklist.length) * 100) : 0;

                  return (
                    <motion.div
                      key={task.id}
                      layout={!reduce}
                      initial={reduce ? false : { opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                    >
                      <Card className="p-4 sm:p-5 border-[#DCE1D8] flex flex-col gap-3.5 h-full hover:shadow-md transition-shadow">
                        {/* Header */}
                        <div className="flex items-start justify-between gap-2 pb-3 border-b border-[#ECEFE9]">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#E3ECE5] text-[#2F4B37] font-bold text-sm">
                              <BedDouble className="w-4 h-4" />
                              {isFa ? `اتاق ${task.room?.roomNumber}` : `Room ${task.room?.roomNumber}`}
                            </span>
                            <Badge tone={TASK_STATUS_TONE[task.status] || 'neutral'}>
                              {task.status.replace(/_/g, ' ')}
                            </Badge>
                            <Badge tone={PRIORITY_TONE[task.priority] || 'info'}>
                              {task.priority}
                            </Badge>
                            {task.requestedByGuest && (
                              <Badge tone="gold">{isFa ? 'درخواست مهمان' : 'Guest Req'}</Badge>
                            )}
                          </div>
                          <span className="text-[11px] font-semibold text-[#5C584E] whitespace-nowrap">
                            {task.taskType.replace(/_/g, ' ')}
                          </span>
                        </div>

                        {/* Notes */}
                        {task.notes && (
                          <p className="text-xs text-[#5C584E] bg-[#F6F7F4] rounded-lg px-3 py-2 border border-[#DCE1D8]/70">
                            {task.notes}
                          </p>
                        )}

                        {/* Interactive Cleaning Checklist */}
                        {checklist.length > 0 && (
                          <div className="space-y-2">
                            <div className="flex items-center justify-between text-[11px] font-semibold text-[#5C584E]">
                              <span>{isFa ? 'چک‌لیست نظافت' : 'Cleaning Checklist'}</span>
                              <span className="tabular-nums text-[#3F6248]">
                                {doneCount}/{checklist.length} ({pct}%)
                              </span>
                            </div>
                            <div className="h-1.5 rounded-full bg-[#ECEFE9] overflow-hidden">
                              <div
                                className="h-full bg-[#3F6248] transition-all duration-300"
                                style={{ width: `${pct}%` }}
                              />
                            </div>
                            <div className="space-y-1">
                              {checklist.map((item, idx) => (
                                <button
                                  key={`${task.id}-${idx}`}
                                  type="button"
                                  disabled={task.status === 'INSPECTED' || updateTaskStatusMutation.isPending}
                                  onClick={() => handleToggleChecklist(task, idx)}
                                  className={cn(
                                    'w-full flex items-center gap-2.5 text-start px-2.5 py-2 rounded-lg text-xs transition-colors cursor-pointer disabled:cursor-default',
                                    item.done
                                      ? 'bg-[#E3ECE5]/70 text-[#2F4B37] line-through'
                                      : 'bg-[#F6F7F4] text-[#1F2921] hover:bg-[#ECEFE9]',
                                  )}
                                >
                                  {item.done ? (
                                    <CheckSquare className="w-4 h-4 text-[#3F6248] shrink-0" />
                                  ) : (
                                    <Square className="w-4 h-4 text-[#5C584E] shrink-0" />
                                  )}
                                  <span>{item.label}</span>
                                </button>
                              ))}
                            </div>
                          </div>
                        )}

                        {/* Footer: Assignment + Start -> Complete -> Inspect */}
                        <div className="mt-auto pt-3 border-t border-[#ECEFE9] flex flex-col sm:flex-row sm:items-center gap-2.5 justify-between">
                          <div className="flex items-center gap-2 min-w-0 flex-1">
                            <UserCheck className="w-4 h-4 text-[#3F6248] shrink-0" />
                            <select
                              value={task.assignedEmployeeId || ''}
                              disabled={task.status === 'INSPECTED' || assignTaskMutation.isPending}
                              onChange={(e) => {
                                if (e.target.value) {
                                  assignTaskMutation.mutate({ id: task.id, employeeId: e.target.value });
                                }
                              }}
                              className="w-full max-w-[200px] rounded-lg border border-[#DCE1D8] bg-white px-2 py-1.5 text-xs font-medium text-[#1F2921] focus:border-[#3F6248] focus:outline-none min-h-[34px]"
                            >
                              <option value="">{isFa ? 'تخصیص کارمند...' : 'Assign attendant...'}</option>
                              {employees.map((emp) => (
                                <option key={emp.id} value={emp.id}>
                                  {emp.fullName}
                                </option>
                              ))}
                            </select>
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            {(task.status === 'PENDING' || task.status === 'ASSIGNED') && (
                              <button
                                type="button"
                                disabled={updateTaskStatusMutation.isPending}
                                onClick={() => updateTaskStatusMutation.mutate({ id: task.id, status: 'IN_PROGRESS' })}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-sky-700 hover:bg-sky-800 text-white text-xs font-semibold cursor-pointer min-h-[34px]"
                              >
                                <Play className="w-3.5 h-3.5" />
                                {isFa ? 'شروع' : 'Start'}
                              </button>
                            )}
                            {task.status === 'IN_PROGRESS' && (
                              <button
                                type="button"
                                disabled={updateTaskStatusMutation.isPending}
                                onClick={() => updateTaskStatusMutation.mutate({ id: task.id, status: 'COMPLETED' })}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-teal-700 hover:bg-teal-800 text-white text-xs font-semibold cursor-pointer min-h-[34px]"
                              >
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                {isFa ? 'اتمام نظافت' : 'Complete'}
                              </button>
                            )}
                            {task.status === 'COMPLETED' && (
                              <button
                                type="button"
                                disabled={updateTaskStatusMutation.isPending}
                                onClick={() => updateTaskStatusMutation.mutate({ id: task.id, status: 'INSPECTED' })}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#3F6248] hover:bg-[#314E39] text-white text-xs font-semibold cursor-pointer min-h-[34px]"
                              >
                                <ShieldCheck className="w-3.5 h-3.5" />
                                {isFa ? 'بازرسی و تأیید' : 'Inspect'}
                              </button>
                            )}
                            {task.status === 'INSPECTED' && (
                              <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                                <ShieldCheck className="w-4 h-4" />
                                {task.inspectedBy ? task.inspectedBy.fullName : isFa ? 'تأیید شده' : 'Verified'}
                              </span>
                            )}
                          </div>
                        </div>
                      </Card>
                    </motion.div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* TAB 2: 300-Room HK Board */}
        {tab === 'board' && (
          <div className="space-y-4">
            <Card className="p-3.5 border-[#DCE1D8] flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <div className="relative w-44">
                  <Search className="w-3.5 h-3.5 text-[#5C584E] absolute top-1/2 -translate-y-1/2 start-2.5" />
                  <input
                    value={boardSearch}
                    onChange={(e) => setBoardSearch(e.target.value)}
                    placeholder={isFa ? 'شماره اتاق...' : 'Room #...'}
                    className="w-full ps-8 pe-2.5 py-1.5 text-xs rounded-lg border border-[#DCE1D8] bg-[#F6F7F4] focus:bg-white focus:outline-none"
                  />
                </div>
                <select
                  value={floorFilter}
                  onChange={(e) => setFloorFilter(e.target.value)}
                  className="rounded-lg border border-[#DCE1D8] bg-white px-2.5 py-1.5 text-xs font-medium"
                >
                  <option value="ALL">{isFa ? 'همه طبقات' : 'All Floors'}</option>
                  {allFloorNumbers.map((fn) => (
                    <option key={fn} value={String(fn)}>
                      {isFa ? `طبقه ${fn}` : `Floor ${fn}`}
                    </option>
                  ))}
                </select>
                <select
                  value={hkFilter}
                  onChange={(e) => setHkFilter(e.target.value)}
                  className="rounded-lg border border-[#DCE1D8] bg-white px-2.5 py-1.5 text-xs font-medium"
                >
                  <option value="ALL">{isFa ? 'همه وضعیت‌های نظافت' : 'All Cleaning States'}</option>
                  <option value="DIRTY">Dirty</option>
                  <option value="CLEANING">Cleaning</option>
                  <option value="CLEAN">Clean</option>
                  <option value="INSPECTED">Inspected</option>
                  <option value="READY">Ready</option>
                  <option value="DO_NOT_DISTURB">Do Not Disturb</option>
                  <option value="OUT_OF_SERVICE">Out of Service</option>
                  <option value="GREEN">Green Option Only</option>
                </select>
              </div>

              {/* Dual-axis Legend */}
              <div className="flex flex-wrap items-center gap-3 text-[11px] text-[#5C584E]">
                <span className="font-semibold text-[#1F2921]">{isFa ? 'اشغال:' : 'Occupancy:'}</span>
                {Object.entries(OCC_DOT).map(([k, v]) => (
                  <span key={k} className="inline-flex items-center gap-1">
                    <span className={cn('w-2 h-2 rounded-full', v.dot)} />
                    {v.label}
                  </span>
                ))}
                <span className="inline-flex items-center gap-1 text-[#3F6248]">
                  <Leaf className="w-3 h-3" /> Eco
                </span>
              </div>
            </Card>

            {boardQuery.isLoading ? (
              <div className="space-y-4">
                <Skeleton className="h-40" />
                <Skeleton className="h-40" />
              </div>
            ) : floors.length === 0 ? (
              <EmptyState title="No rooms match your filters" icon={<BedDouble className="w-6 h-6" />} />
            ) : (
              <div className="space-y-4">
                {floors.map((floor) => (
                  <Card key={floor.number} className="p-4 border-[#DCE1D8]">
                    <div className="flex items-center justify-between mb-3 pb-2 border-b border-[#ECEFE9]">
                      <h3 className="text-sm font-bold text-[#1F2921]">{floor.name}</h3>
                      <span className="text-xs text-[#5C584E] tabular-nums">
                        {floor.rooms.length} {isFa ? 'اتاق' : 'rooms'}
                      </span>
                    </div>
                    <div className="grid grid-cols-3 sm:grid-cols-5 md:grid-cols-8 lg:grid-cols-10 gap-2">
                      {floor.rooms.map((room: any) => {
                        const hk = HK_ROOM_STYLES[room.housekeepingStatus] || HK_ROOM_STYLES.CLEAN;
                        const occ = OCC_DOT[room.occupancyStatus] || OCC_DOT.VACANT;
                        const isOOO = room.maintenanceStatus === 'OUT_OF_ORDER';

                        return (
                          <button
                            key={room.id}
                            type="button"
                            onClick={() => {
                              setTaskForm({
                                roomNumber: room.roomNumber,
                                taskType: 'FULL_CLEAN',
                                priority: room.housekeepingStatus === 'DIRTY' ? 'HIGH' : 'MEDIUM',
                                assignedEmployeeId: '',
                                notes: '',
                              });
                              setShowCreateTask(true);
                            }}
                            title={`Room ${room.roomNumber} • Occ: ${room.occupancyStatus} • HK: ${room.housekeepingStatus} • Maint: ${room.maintenanceStatus}`}
                            className={cn(
                              'rounded-lg border p-2 text-start transition-all hover:shadow-sm hover:-translate-y-0.5 cursor-pointer flex flex-col gap-1',
                              hk.bg,
                              hk.border,
                              isOOO && 'ring-1 ring-red-400',
                            )}
                          >
                            {/* Top: Room # + Occupancy Dot */}
                            <div className="flex items-center justify-between gap-1">
                              <span className="font-mono text-xs font-bold text-[#1F2921]">
                                {room.roomNumber}
                              </span>
                              <span className="inline-flex items-center gap-0.5 text-[9px] font-bold text-slate-600">
                                <span className={cn('w-2 h-2 rounded-full', occ.dot)} />
                                {occ.label}
                              </span>
                            </div>

                            {/* Cleaning state pill */}
                            <div className="flex items-center justify-between gap-1">
                              <span className="text-[10px] font-semibold text-slate-700 truncate">
                                {hk.label}
                              </span>
                              <span className="flex items-center gap-0.5 shrink-0">
                                {room.greenOption && <Leaf className="w-2.5 h-2.5 text-[#3F6248]" />}
                                {isOOO && <Wrench className="w-2.5 h-2.5 text-red-600" />}
                              </span>
                            </div>

                            {/* Active task indicator */}
                            {room.housekeepingTasks?.length > 0 && (
                              <span className="text-[9px] text-[#3F6248] font-medium truncate">
                                {room.housekeepingTasks[0].assignedEmployee?.fullName?.split(' ')[0] || 'Queued'}
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </Card>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB 3: Lost & Found */}
        {tab === 'lost' && (
          <div className="space-y-4">
            <Card className="p-4 border-[#DCE1D8] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-bold text-[#1F2921]">
                  {isFa ? 'دفتر اشیای گمشده و پیداشده' : 'Lost & Found Register'}
                </h2>
                <p className="text-xs text-[#5C584E]">
                  {isFa ? 'ثبت اقلام پیداشده و پیگیری تحویل به مهمان' : 'Track found belongings from storage through verified guest return.'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowCreateLF(true)}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-[#3F6248] hover:bg-[#314E39] text-white text-xs font-semibold cursor-pointer min-h-[38px]"
              >
                <Plus className="w-4 h-4" />
                {isFa ? 'ثبت شیء جدید' : 'Register Found Item'}
              </button>
            </Card>

            {lfQuery.isLoading ? (
              <div className="space-y-3">
                <Skeleton className="h-24" />
                <Skeleton className="h-24" />
              </div>
            ) : lfItems.length === 0 ? (
              <EmptyState
                title={isFa ? 'موردی ثبت نشده است' : 'No Lost & Found items recorded'}
                icon={<PackageSearch className="w-6 h-6 text-[#3F6248]" />}
              />
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {lfItems.map((item) => (
                  <Card key={item.id} className="p-4 border-[#DCE1D8] flex flex-col gap-3">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="font-mono text-[11px] font-bold text-[#3F6248]">{item.code}</span>
                        <h3 className="text-sm font-bold text-[#1F2921] mt-0.5">{item.itemName}</h3>
                      </div>
                      <Badge
                        tone={
                          item.status === 'RETURNED'
                            ? 'success'
                            : item.status === 'CLAIMED'
                              ? 'info'
                              : item.status === 'DISPOSED'
                                ? 'neutral'
                                : 'warning'
                        }
                      >
                        {item.status}
                      </Badge>
                    </div>
                    <p className="text-xs text-[#5C584E]">{item.description || '—'}</p>
                    <div className="text-[11px] text-[#5C584E] space-y-1 bg-[#F6F7F4] rounded-lg p-2.5 border border-[#ECEFE9]">
                      <div>
                        <span className="font-semibold text-[#1F2921]">{isFa ? 'مکان:' : 'Location:'}</span> {item.location}
                      </div>
                      <div>
                        <span className="font-semibold text-[#1F2921]">{isFa ? 'دسته‌بندی:' : 'Category:'}</span> {item.category}
                      </div>
                      <div>
                        <span className="font-semibold text-[#1F2921]">{isFa ? 'پیداشده توسط:' : 'Found by:'}</span> {item.foundBy}
                      </div>
                      {item.claimedByGuest && (
                        <div>
                          <span className="font-semibold text-[#3F6248]">{isFa ? 'تحویل به:' : 'Claimed by:'}</span> {item.claimedByGuest}
                        </div>
                      )}
                    </div>
                    <div className="mt-auto flex flex-wrap gap-2 pt-2">
                      {item.status === 'STORED' && (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            setClaimItem(item);
                            setClaimGuest('');
                          }}
                          className="border-[#3F6248] text-[#3F6248] hover:bg-[#E3ECE5]"
                        >
                          {isFa ? 'اعلام مالکیت / تحویل' : 'Claim / Return'}
                        </Button>
                      )}
                      {item.status === 'CLAIMED' && (
                        <Button
                          size="sm"
                          onClick={() => updateLFMutation.mutate({ id: item.id, status: 'RETURNED', claimedByGuest: item.claimedByGuest })}
                          className="bg-[#3F6248] hover:bg-[#314E39] text-white"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          {isFa ? 'تحویل نهایی' : 'Mark Returned'}
                        </Button>
                      )}
                      {item.status === 'STORED' && (
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => updateLFMutation.mutate({ id: item.id, status: 'DISPOSED' })}
                          className="text-slate-500"
                        >
                          {isFa ? 'امحا' : 'Dispose'}
                        </Button>
                      )}
                    </div>
                  </Card>
                ))}
              </div>
            )}
          </div>
        )}
      </main>

      {/* Create Task Modal */}
      <Modal
        open={showCreateTask}
        onClose={() => setShowCreateTask(false)}
        title={isFa ? 'ایجاد وظیفه خانه‌داری' : 'Create Housekeeping Task'}
        subtitle={isFa ? 'تعریف وظیفه نظافت یا درخواست رفاهی جدید' : 'Schedule room cleaning, turndown, or inspection'}
      >
        <form onSubmit={handleCreateTask} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <Input
              label={isFa ? 'شماره اتاق' : 'Room Number'}
              required
              placeholder="1208"
              value={taskForm.roomNumber}
              onChange={(e) => setTaskForm((f) => ({ ...f, roomNumber: e.target.value }))}
            />
            <Select
              label={isFa ? 'اولویت' : 'Priority'}
              value={taskForm.priority}
              onChange={(e) => setTaskForm((f) => ({ ...f, priority: e.target.value }))}
            >
              {Object.values(PriorityLevel).map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </Select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Select
              label={isFa ? 'نوع وظیفه' : 'Task Type'}
              value={taskForm.taskType}
              onChange={(e) => setTaskForm((f) => ({ ...f, taskType: e.target.value }))}
            >
              {Object.values(HousekeepingTaskType).map((t) => (
                <option key={t} value={t}>
                  {t.replace(/_/g, ' ')}
                </option>
              ))}
            </Select>
            <Select
              label={isFa ? 'کارمند مسئول (اختیاری)' : 'Assign Attendant'}
              value={taskForm.assignedEmployeeId}
              onChange={(e) => setTaskForm((f) => ({ ...f, assignedEmployeeId: e.target.value }))}
            >
              <option value="">{isFa ? 'بدون تخصیص' : 'Leave unassigned'}</option>
              {employees.map((e) => (
                <option key={e.id} value={e.id}>
                  {e.fullName}
                </option>
              ))}
            </Select>
          </div>
          <label className="block">
            <span className="block text-xs font-medium text-slate-600 mb-1.5">{isFa ? 'یادداشت' : 'Notes'}</span>
            <textarea
              rows={2}
              value={taskForm.notes}
              onChange={(e) => setTaskForm((f) => ({ ...f, notes: e.target.value }))}
              placeholder="VIP turn-down, hypoallergenic pillows..."
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#3F6248] focus:outline-none focus:ring-2 focus:ring-[#3F6248]/20"
            />
          </label>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setShowCreateTask(false)}>
              {isFa ? 'انصراف' : 'Cancel'}
            </Button>
            <Button
              type="submit"
              loading={createTaskMutation.isPending}
              className="bg-[#3F6248] hover:bg-[#314E39] text-white"
            >
              {isFa ? 'ثبت وظیفه' : 'Create Task'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Register Lost & Found Modal */}
      <Modal
        open={showCreateLF}
        onClose={() => setShowCreateLF(false)}
        title={isFa ? 'ثبت شیء گمشده' : 'Register Found Item'}
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            createLFMutation.mutate(lfForm);
          }}
          className="space-y-4"
        >
          <Input
            label={isFa ? 'نام شیء' : 'Item Name'}
            required
            placeholder="Silver Watch / AirPods Pro"
            value={lfForm.itemName}
            onChange={(e) => setLfForm((f) => ({ ...f, itemName: e.target.value }))}
          />
          <div className="grid grid-cols-2 gap-3">
            <Input
              label={isFa ? 'شماره اتاق (اختیاری)' : 'Room # (optional)'}
              placeholder="1208"
              value={lfForm.roomNumber}
              onChange={(e) => setLfForm((f) => ({ ...f, roomNumber: e.target.value }))}
            />
            <Select
              label={isFa ? 'دسته‌بندی' : 'Category'}
              value={lfForm.category}
              onChange={(e) => setLfForm((f) => ({ ...f, category: e.target.value }))}
            >
              <option value="PERSONAL">Personal</option>
              <option value="ELECTRONICS">Electronics</option>
              <option value="JEWELRY">Jewelry</option>
              <option value="CLOTHING">Clothing</option>
              <option value="DOCUMENTS">Documents</option>
            </Select>
          </div>
          <Input
            label={isFa ? 'محل پیدایش' : 'Location Details'}
            placeholder="Bedside drawer / Main Lobby"
            value={lfForm.location}
            onChange={(e) => setLfForm((f) => ({ ...f, location: e.target.value }))}
          />
          <Input
            label={isFa ? 'توضیحات' : 'Description'}
            placeholder="Brand, color, condition..."
            value={lfForm.description}
            onChange={(e) => setLfForm((f) => ({ ...f, description: e.target.value }))}
          />
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setShowCreateLF(false)}>
              {isFa ? 'انصراف' : 'Cancel'}
            </Button>
            <Button
              type="submit"
              loading={createLFMutation.isPending}
              className="bg-[#3F6248] hover:bg-[#314E39] text-white"
            >
              {isFa ? 'ثبت' : 'Log Item'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Claim / Return Modal */}
      <Modal
        open={Boolean(claimItem)}
        onClose={() => setClaimItem(null)}
        title={isFa ? 'اعلام مالکیت و تحویل' : 'Claim / Return Item'}
        subtitle={claimItem ? `${claimItem.code} • ${claimItem.itemName}` : ''}
      >
        <div className="space-y-4">
          <Input
            label={isFa ? 'نام مهمان تحویل‌گیرنده' : 'Guest / Claimant Name'}
            required
            placeholder="e.g. Elena Rostova"
            value={claimGuest}
            onChange={(e) => setClaimGuest(e.target.value)}
          />
          <div className="flex flex-wrap justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              disabled={!claimGuest.trim() || updateLFMutation.isPending}
              onClick={() =>
                updateLFMutation.mutate({ id: claimItem.id, status: 'CLAIMED', claimedByGuest: claimGuest.trim() })
              }
            >
              {isFa ? 'ثبت به عنوان ادعاشده' : 'Mark Claimed'}
            </Button>
            <Button
              type="button"
              disabled={!claimGuest.trim() || updateLFMutation.isPending}
              onClick={() =>
                updateLFMutation.mutate({ id: claimItem.id, status: 'RETURNED', claimedByGuest: claimGuest.trim() })
              }
              className="bg-[#3F6248] hover:bg-[#314E39] text-white"
            >
              <CheckCircle2 className="w-4 h-4" />
              {isFa ? 'تحویل نهایی به مهمان' : 'Confirm Returned'}
            </Button>
          </div>
        </div>
      </Modal>
    </PageTransition>
  );
};
