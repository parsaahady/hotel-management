import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  ClipboardList,
  MessageSquare,
  Send,
  Plus,
  CheckCircle2,
  AlertTriangle,
  Crown,
} from 'lucide-react';
import {
  Button,
  Badge,
  Select,
  Skeleton,
  EmptyState,
  ErrorBanner,
  useToast,
  cn,
} from '../../design-system/components';
import { api } from '../../lib/api';
import { HandoverDto, GuestMessageDto, formatDateTime } from './types';

interface HandoverMessagesTabProps {
  isFa: boolean;
}

export const HandoverMessagesTab: React.FC<HandoverMessagesTabProps> = ({ isFa }) => {
  const queryClient = useQueryClient();
  const toast = useToast();

  // Handover form
  const [shift, setShift] = useState('DAY');
  const [summary, setSummary] = useState('');
  const [vipNotes, setVipNotes] = useState('');
  const [openIssues, setOpenIssues] = useState('');

  // Message filter & inline reply state
  const [msgFilter, setMsgFilter] = useState<'ALL' | 'OPEN' | 'RESOLVED'>('ALL');
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});

  const handoversQuery = useQuery<HandoverDto[]>({
    queryKey: ['handovers'],
    queryFn: () => api.get('/api/reception/handovers'),
  });

  const messagesQuery = useQuery<GuestMessageDto[]>({
    queryKey: ['messages'],
    queryFn: () => api.get('/api/reception/messages'),
  });

  const createHandoverMutation = useMutation({
    mutationFn: () =>
      api.post('/api/reception/handovers', {
        shift,
        summary: summary.trim(),
        vipNotes: vipNotes.trim() || undefined,
        openIssues: openIssues.trim() || undefined,
      }),
    onSuccess: () => {
      setSummary('');
      setVipNotes('');
      setOpenIssues('');
      queryClient.invalidateQueries({ queryKey: ['handovers'] });
      toast.push({ title: isFa ? 'گزارش تحویل شیفت ثبت شد' : 'Shift handover logged', tone: 'success' });
    },
    onError: (err: any) => toast.push({ title: 'Error', body: err.message, tone: 'error' }),
  });

  const replyMutation = useMutation({
    mutationFn: ({ id, replyBody }: { id: string; replyBody: string }) =>
      api.patch(`/api/reception/messages/${id}/reply`, { replyBody }),
    onSuccess: (_data, vars) => {
      setReplyDrafts((prev) => {
        const next = { ...prev };
        delete next[vars.id];
        return next;
      });
      queryClient.invalidateQueries({ queryKey: ['messages'] });
      toast.push({
        title: isFa ? 'پاسخ به تبلت مهمان ارسال شد' : 'Reply sent to guest room',
        tone: 'success',
      });
    },
    onError: (err: any) => toast.push({ title: 'Error', body: err.message, tone: 'error' }),
  });

  const messages = (messagesQuery.data ?? []).filter((m) => {
    if (msgFilter === 'ALL') return true;
    if (msgFilter === 'RESOLVED') return m.status === 'RESOLVED';
    return m.status !== 'RESOLVED';
  });

  const openMsgCount = (messagesQuery.data ?? []).filter((m) => m.status !== 'RESOLVED').length;

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
      {/* Live Guest Messages Inbox */}
      <section className="xl:col-span-7 rounded-xl border border-slate-200 bg-white overflow-hidden shadow-2xs flex flex-col">
        <div className="px-5 py-3.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2 bg-slate-50/70">
          <div className="flex items-center gap-2">
            <MessageSquare className="w-4 h-4 text-[#2563EB]" />
            <h2 className="text-sm font-bold text-slate-900">
              {isFa ? 'صندوق پیام‌های زنده مهمانان' : 'Live Guest Messages Inbox'}
            </h2>
            {openMsgCount > 0 && <Badge tone="warning">{openMsgCount} open</Badge>}
          </div>

          <div className="flex items-center gap-1 bg-slate-200/70 p-0.5 rounded-lg">
            {(['ALL', 'OPEN', 'RESOLVED'] as const).map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setMsgFilter(f)}
                className={cn(
                  'px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors cursor-pointer',
                  msgFilter === f ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-600 hover:text-slate-900',
                )}
              >
                {f}
              </button>
            ))}
          </div>
        </div>

        <div className="p-4 space-y-3 flex-1">
          {messagesQuery.isLoading && <Skeleton className="h-40" />}
          {messagesQuery.isError && (
            <ErrorBanner
              message={(messagesQuery.error as Error)?.message || 'Failed to load messages'}
              onRetry={() => messagesQuery.refetch()}
            />
          )}
          {!messagesQuery.isLoading && !messagesQuery.isError && messages.length === 0 && (
            <EmptyState
              icon={<MessageSquare className="w-6 h-6" />}
              title={isFa ? 'پیامی در این بخش نیست' : 'No guest messages'}
              description={isFa ? 'پیام‌های مهمانان به‌صورت آنی نمایش داده می‌شوند.' : 'Messages from room tablets appear here in real time.'}
            />
          )}

          {messages.map((msg) => {
            const isResolved = msg.status === 'RESOLVED';
            const draft = replyDrafts[msg.id] ?? '';
            return (
              <div
                key={msg.id}
                className={cn(
                  'rounded-xl border p-4 space-y-3',
                  isResolved ? 'border-slate-200 bg-slate-50/60' : 'border-blue-200 bg-white shadow-2xs',
                )}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="inline-flex items-center justify-center rounded-md bg-[#0F172A] text-white font-mono font-bold text-xs px-2 py-1 tabular-nums">
                      {msg.room.roomNumber}
                    </span>
                    <div>
                      <div className="text-xs font-bold text-slate-900">
                        {msg.subject || (isFa ? 'پیام از اتاق مهمان' : 'Guest Inquiry')}
                      </div>
                      <div className="text-[10px] text-slate-500">{formatDateTime(msg.createdAt)}</div>
                    </div>
                  </div>
                  <Badge tone={isResolved ? 'success' : 'warning'}>
                    {isResolved ? (
                      <>
                        <CheckCircle2 className="w-3 h-3" /> RESOLVED
                      </>
                    ) : (
                      msg.status
                    )}
                  </Badge>
                </div>

                <p className="text-sm text-slate-800 bg-slate-50 rounded-lg p-3 border border-slate-100 leading-relaxed">
                  {msg.body}
                </p>

                {msg.replyBody ? (
                  <div className="rounded-lg border border-emerald-200 bg-emerald-50/70 p-3 text-xs text-emerald-950 space-y-1">
                    <div className="font-bold flex items-center justify-between">
                      <span>{isFa ? 'پاسخ پذیرش:' : 'Front Desk Reply:'}</span>
                      <span className="text-[10px] opacity-70">
                        {msg.repliedBy} · {formatDateTime(msg.repliedAt)}
                      </span>
                    </div>
                    <p>{msg.replyBody}</p>
                  </div>
                ) : (
                  <form
                    className="flex items-center gap-2"
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (!draft.trim()) return;
                      replyMutation.mutate({ id: msg.id, replyBody: draft.trim() });
                    }}
                  >
                    <input
                      type="text"
                      value={draft}
                      onChange={(e) => setReplyDrafts((prev) => ({ ...prev, [msg.id]: e.target.value }))}
                      placeholder={isFa ? 'پاسخ سریع به تبلت مهمان...' : 'Type inline reply to guest tablet...'}
                      className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-xs min-h-[38px] focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-blue-100"
                    />
                    <Button
                      type="submit"
                      size="sm"
                      className="bg-[#2563EB] hover:bg-[#1D4ED8] text-white"
                      loading={replyMutation.isPending && replyMutation.variables?.id === msg.id}
                      disabled={!draft.trim()}
                    >
                      <Send className="w-3.5 h-3.5" />
                      {isFa ? 'ارسال' : 'Reply'}
                    </Button>
                  </form>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Shift Handover Notes */}
      <section className="xl:col-span-5 space-y-4">
        <div className="rounded-xl border border-slate-200 bg-white overflow-hidden shadow-2xs">
          <div className="px-5 py-3.5 border-b border-slate-200 bg-slate-50/70 flex items-center gap-2">
            <ClipboardList className="w-4 h-4 text-[#0F172A]" />
            <h2 className="text-sm font-bold text-slate-900">
              {isFa ? 'ثبت یادداشت تحویل شیفت' : 'Log Shift Handover Note'}
            </h2>
          </div>
          <form
            className="p-4 space-y-3"
            onSubmit={(e) => {
              e.preventDefault();
              if (!summary.trim()) return;
              createHandoverMutation.mutate();
            }}
          >
            <Select label={isFa ? 'شیفت' : 'Shift'} value={shift} onChange={(e) => setShift(e.target.value)}>
              <option value="MORNING">Morning (07:00 – 15:00)</option>
              <option value="DAY">Day (08:00 – 16:00)</option>
              <option value="EVENING">Evening (15:00 – 23:00)</option>
              <option value="NIGHT">Night Audit (23:00 – 07:00)</option>
            </Select>
            <label className="block">
              <span className="block text-xs font-medium text-slate-600 mb-1.5">
                {isFa ? 'خلاصه وضعیت شیفت *' : 'Shift Summary *'}
              </span>
              <textarea
                rows={3}
                required
                value={summary}
                onChange={(e) => setSummary(e.target.value)}
                placeholder={isFa ? 'وضعیت ورودها، خروج‌ها و نکات کلیدی...' : 'Arrivals completed, late check-outs, key notes...'}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-blue-100"
              />
            </label>
            <input
              type="text"
              value={vipNotes}
              onChange={(e) => setVipNotes(e.target.value)}
              placeholder={isFa ? 'نکات VIP (اختیاری)' : 'VIP arrival / preference notes (optional)'}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs min-h-[38px] focus:border-[#2563EB] focus:outline-none"
            />
            <input
              type="text"
              value={openIssues}
              onChange={(e) => setOpenIssues(e.target.value)}
              placeholder={isFa ? 'موارد باز / پیگیری (اختیاری)' : 'Open issues / pending follow-ups (optional)'}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs min-h-[38px] focus:border-[#2563EB] focus:outline-none"
            />
            <Button
              type="submit"
              loading={createHandoverMutation.isPending}
              disabled={!summary.trim()}
              className="w-full bg-[#0F172A] hover:bg-slate-800 text-white"
            >
              <Plus className="w-4 h-4" />
              {isFa ? 'ثبت گزارش شیفت' : 'Save Handover Note'}
            </Button>
          </form>
        </div>

        {/* Handover Feed */}
        <div className="space-y-2.5">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 px-1">
            {isFa ? 'سوابق اخیر تحویل شیفت' : 'Recent Shift Logs'}
          </h3>
          {handoversQuery.isLoading && <Skeleton className="h-28" />}
          {handoversQuery.isError && (
            <ErrorBanner
              message={(handoversQuery.error as Error)?.message || 'Failed to load handovers'}
              onRetry={() => handoversQuery.refetch()}
            />
          )}
          {(handoversQuery.data ?? []).map((h) => (
            <div key={h.id} className="rounded-xl border border-slate-200 bg-white p-3.5 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Badge tone="indigo">{h.shift}</Badge>
                  <span className="text-xs font-semibold text-slate-800">
                    {h.employee?.fullName || h.employee?.position || 'Front Desk Staff'}
                  </span>
                </div>
                <span className="text-[10px] text-slate-500 tabular-nums">{formatDateTime(h.createdAt)}</span>
              </div>
              <p className="text-xs text-slate-700 leading-relaxed">{h.summary}</p>
              {h.vipNotes && (
                <div className="flex items-start gap-1.5 text-[11px] text-[#785A21] bg-[#FAF7F2] border border-[#E5DDD0] rounded px-2 py-1">
                  <Crown className="w-3.5 h-3.5 shrink-0 mt-0.5 text-[#B8924A]" />
                  <span>{h.vipNotes}</span>
                </div>
              )}
              {h.openIssues && (
                <div className="flex items-start gap-1.5 text-[11px] text-amber-900 bg-amber-50 border border-amber-200 rounded px-2 py-1">
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5 text-amber-600" />
                  <span>{h.openIssues}</span>
                </div>
              )}
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
