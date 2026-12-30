import React, { useEffect, useRef, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  MessageSquare,
  Send,
  Star,
  Wrench,
  CheckCircle2,
  AlertTriangle,
} from 'lucide-react';
import { api } from '../../lib/api';
import {
  Badge,
  Button,
  EmptyState,
  ErrorBanner,
  Input,
  Select,
  Skeleton,
  useToast,
} from '../../design-system/components';
import {
  GuestTabProps,
  LUXURY_CARD,
  formatDateTime,
  getStatusTone,
  labelEnum,
} from './types';

const MSG_CATEGORIES = [
  { value: 'GENERAL', labelEn: 'General Inquiry', labelFa: 'سؤال عمومی' },
  { value: 'HOUSEKEEPING', labelEn: 'Housekeeping', labelFa: 'خانه‌داری' },
  { value: 'BILLING', labelEn: 'Billing / Folio', labelFa: 'صورت‌حساب' },
  { value: 'COMPLAINT', labelEn: 'Complaint (Priority)', labelFa: 'شکایت (اولویت بالا)' },
  { value: 'URGENT', labelEn: 'Urgent Assistance', labelFa: 'درخواست فوری' },
];

const MAINT_CATEGORIES = [
  'HVAC',
  'PLUMBING',
  'ELECTRICAL',
  'APPLIANCE',
  'CARPENTRY',
  'OTHER',
];

export const MessagesTab: React.FC<GuestTabProps> = ({ roomNumber, isRtl }) => {
  const qc = useQueryClient();
  const toast = useToast();
  const chatEndRef = useRef<HTMLDivElement>(null);

  // Chat state
  const [category, setCategory] = useState('GENERAL');
  const [msgBody, setMsgBody] = useState('');

  // Feedback state
  const [rating, setRating] = useState(5);
  const [fbCategory, setFbCategory] = useState('OVERALL');
  const [fbComment, setFbComment] = useState('');
  const [fbSubmitted, setFbSubmitted] = useState(false);

  // Maintenance state
  const [maintTitle, setMaintTitle] = useState('');
  const [maintCategory, setMaintCategory] = useState('HVAC');
  const [maintPriority, setMaintPriority] = useState('MEDIUM');
  const [maintDesc, setMaintDesc] = useState('');

  const messagesQuery = useQuery({
    queryKey: ['guest-messages', roomNumber],
    queryFn: () => api.get(`/api/guest/room/${roomNumber}/messages`),
  });

  const maintQuery = useQuery({
    queryKey: ['guest-maintenance', roomNumber],
    queryFn: () => api.get(`/api/guest/room/${roomNumber}/maintenance/requests`),
  });

  const messages: any[] = messagesQuery.data || [];

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length]);

  const sendMsgMutation = useMutation({
    mutationFn: () =>
      api.post(`/api/guest/room/${roomNumber}/messages`, {
        category,
        body: msgBody.trim(),
      }),
    onSuccess: () => {
      setMsgBody('');
      qc.invalidateQueries({ queryKey: ['guest-messages'] });
      qc.invalidateQueries({ queryKey: ['guest-overview'] });
      toast.push({
        title: isRtl ? 'پیام به پذیرش ارسال شد' : 'Message Sent',
        body: isRtl ? 'تیم پذیرش به‌زودی پاسخ می‌دهد.' : 'Front desk will reply shortly.',
        tone: 'success',
      });
    },
    onError: (err: Error) => {
      toast.push({ title: 'Message failed', body: err.message, tone: 'error' });
    },
  });

  const feedbackMutation = useMutation({
    mutationFn: () =>
      api.post(`/api/guest/room/${roomNumber}/feedback`, {
        rating,
        category: fbCategory,
        comment: fbComment.trim() || undefined,
      }),
    onSuccess: () => {
      setFbSubmitted(true);
      setFbComment('');
      toast.push({
        title: isRtl ? 'سپاس از بازخورد شما' : 'Thank You for Your Feedback',
        body:
          rating <= 3
            ? isRtl
              ? 'مدیر کشیک جهت پیگیری فوری مطلع شد.'
              : 'Our duty manager has been alerted for immediate service recovery.'
            : isRtl
              ? 'خوشحالیم که اقامت لذت‌بخشی دارید.'
              : 'We are delighted you are enjoying your stay.',
        tone: rating <= 3 ? 'warning' : 'success',
      });
    },
    onError: (err: Error) => {
      toast.push({ title: 'Feedback failed', body: err.message, tone: 'error' });
    },
  });

  const maintMutation = useMutation({
    mutationFn: () =>
      api.post(`/api/guest/room/${roomNumber}/maintenance/requests`, {
        title: maintTitle.trim(),
        category: maintCategory,
        priority: maintPriority,
        description: maintDesc.trim() || maintTitle.trim(),
      }),
    onSuccess: (ticket) => {
      setMaintTitle('');
      setMaintDesc('');
      qc.invalidateQueries({ queryKey: ['guest-maintenance'] });
      qc.invalidateQueries({ queryKey: ['guest-overview'] });
      toast.push({
        title: isRtl ? 'گزارش فنی ثبت شد' : 'Engineering Dispatched',
        body: `${ticket.ticketNumber} · ${ticket.title}`,
        tone: 'success',
      });
    },
    onError: (err: Error) => {
      toast.push({ title: 'Report failed', body: err.message, tone: 'error' });
    },
  });

  const maintTickets: any[] = maintQuery.data || [];

  return (
    <div className="space-y-8">
      <div>
        <p className="text-[11px] font-semibold uppercase tracking-widest text-[#8A6A2F] flex items-center gap-1.5">
          <MessageSquare className="w-3.5 h-3.5" />
          {isRtl ? 'ارتباط مستقیم ۲۴ ساعته' : '24/7 Direct Reception Line'}
        </p>
        <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#1C1917] mt-0.5">
          {isRtl ? 'پیام‌ها، بازخورد و گزارش مشکل' : 'Messages & Feedback'}
        </h1>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* Two-Way Reception Chat */}
        <section className={`${LUXURY_CARD} xl:col-span-2 flex flex-col overflow-hidden min-h-[520px]`}>
          <div className="px-5 py-4 border-b border-[#EFE8DC] bg-[#F4ECDC]/50 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold text-[#1C1917]">
                {isRtl ? 'گفتگو با پذیرش' : 'Chat with Front Desk'}
              </h2>
              <p className="text-xs text-[#57534E]">
                {isRtl ? `سوئیت ${roomNumber} · پاسخ سریع تیم پذیرش` : `Suite ${roomNumber} · Live Reception Sync`}
              </p>
            </div>
            <Select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-auto min-w-[180px] min-h-[42px]"
            >
              {MSG_CATEGORIES.map((c) => (
                <option key={c.value} value={c.value}>
                  {isRtl ? c.labelFa : c.labelEn}
                </option>
              ))}
            </Select>
          </div>

          <div className="flex-1 p-5 overflow-y-auto space-y-3 bg-[#FAF7F2]/60 max-h-[420px]">
            {messagesQuery.isLoading ? (
              <div className="space-y-3">
                <Skeleton className="h-14 w-2/3 rounded-2xl" />
                <Skeleton className="h-14 w-1/2 rounded-2xl ms-auto" />
              </div>
            ) : messagesQuery.isError ? (
              <ErrorBanner
                message={(messagesQuery.error as Error)?.message || 'Unable to load messages'}
                onRetry={() => messagesQuery.refetch()}
              />
            ) : messages.length === 0 ? (
              <EmptyState
                title={isRtl ? 'هنوز پیامی ردوبدل نشده است' : 'Start a conversation with Reception'}
                description={
                  isRtl
                    ? 'هر سؤال، درخواست یا شکایتی را همین‌جا ارسال کنید.'
                    : 'Ask a question, request assistance, or alert us to anything needing attention.'
                }
                icon={<MessageSquare className="w-6 h-6" />}
              />
            ) : (
              messages.map((m) => {
                const isGuest = m.senderType === 'GUEST';
                const isPriority = m.category === 'URGENT' || m.category === 'COMPLAINT';
                return (
                  <div
                    key={m.id}
                    className={`flex flex-col ${isGuest ? 'items-end' : 'items-start'}`}
                  >
                    <div
                      className={`max-w-[82%] rounded-2xl px-4 py-3 text-sm shadow-xs ${
                        isGuest
                          ? 'bg-[#1C1917] text-[#FAF7F2] rounded-ee-sm'
                          : 'bg-[#FFFDF9] border border-[#E7DFD1] text-[#1C1917] rounded-es-sm'
                      }`}
                    >
                      <div className="flex items-center gap-2 mb-1">
                        <span className={`text-[10px] font-semibold uppercase tracking-wider ${isGuest ? 'text-[#D4AF6A]' : 'text-[#8A6A2F]'}`}>
                          {isGuest
                            ? isRtl
                              ? 'شما'
                              : 'You'
                            : isRtl
                              ? 'پذیرش هتل'
                              : 'Reception Desk'}
                        </span>
                        {isPriority && (
                          <span className="inline-flex items-center gap-0.5 text-[10px] font-bold text-red-400">
                            <AlertTriangle className="w-3 h-3" />
                            {labelEnum(m.category)}
                          </span>
                        )}
                      </div>
                      <p className="leading-relaxed whitespace-pre-wrap">{m.body}</p>
                      <p className={`text-[10px] mt-1.5 tabular-nums ${isGuest ? 'text-[#CFC3B0]' : 'text-[#78716C]'}`}>
                        {formatDateTime(m.createdAt, isRtl)}
                      </p>
                    </div>
                  </div>
                );
              })
            )}
            <div ref={chatEndRef} />
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (msgBody.trim()) sendMsgMutation.mutate();
            }}
            className="p-4 border-t border-[#EFE8DC] bg-[#FFFDF9] flex items-center gap-3"
          >
            <input
              type="text"
              value={msgBody}
              onChange={(e) => setMsgBody(e.target.value)}
              placeholder={isRtl ? 'پیام خود را بنویسید...' : 'Write your message to Reception…'}
              className="flex-1 rounded-xl border border-[#DFD5C5] bg-white px-4 py-2.5 text-sm min-h-[46px] focus:border-[#B8924A] focus:outline-none focus:ring-2 focus:ring-[#B8924A]/25"
            />
            <Button
              type="submit"
              variant="gold"
              disabled={!msgBody.trim()}
              loading={sendMsgMutation.isPending}
              className="min-h-[46px] px-5 rounded-xl"
            >
              <Send className="w-4 h-4" />
              {isRtl ? 'ارسال' : 'Send'}
            </Button>
          </form>
        </section>

        {/* Right Column: Satisfaction Rating + Maintenance Report */}
        <aside className="space-y-6">
          {/* Quick 1-5 Star In-Stay Rating */}
          <div className={`${LUXURY_CARD} p-5 space-y-4`}>
            <div>
              <h2 className="font-display text-2xl font-semibold text-[#1C1917]">
                {isRtl ? 'رضایت از اقامت' : 'In-Stay Satisfaction'}
              </h2>
              <p className="text-xs text-[#57534E] mt-0.5">
                {isRtl
                  ? 'امتیاز ۳ یا کمتر فوراً به مدیر کشیک ارجاع داده می‌شود.'
                  : 'Ratings of 3 or below trigger immediate service recovery.'}
              </p>
            </div>

            {fbSubmitted ? (
              <div className="rounded-xl bg-[#E3ECE5] border border-[#4A6150]/30 p-4 text-center space-y-2">
                <CheckCircle2 className="w-7 h-7 text-[#4A6150] mx-auto" />
                <p className="text-sm font-semibold text-[#1C1917]">
                  {isRtl ? 'بازخورد شما ثبت شد' : 'Feedback Recorded'}
                </p>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setFbSubmitted(false)}
                  className="min-h-[40px]"
                >
                  {isRtl ? 'ارسال امتیاز جدید' : 'Submit Another'}
                </Button>
              </div>
            ) : (
              <>
                <div className="flex items-center justify-center gap-2 py-1">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setRating(star)}
                      className="p-1.5 rounded-lg hover:bg-[#F4ECDC] transition-transform hover:scale-110 cursor-pointer min-w-[44px] min-h-[44px] flex items-center justify-center"
                      aria-label={`Rate ${star} stars`}
                    >
                      <Star
                        className={`w-7 h-7 ${
                          star <= rating
                            ? 'fill-[#B8924A] text-[#B8924A]'
                            : 'text-[#CFC3B0]'
                        }`}
                      />
                    </button>
                  ))}
                </div>
                <Select
                  label={isRtl ? 'بخش مورد نظر' : 'Category'}
                  value={fbCategory}
                  onChange={(e) => setFbCategory(e.target.value)}
                  className="min-h-[42px]"
                >
                  <option value="OVERALL">{isRtl ? 'تجربه کلی' : 'Overall Experience'}</option>
                  <option value="ROOM">{isRtl ? 'کیفیت اتاق' : 'Suite Comfort'}</option>
                  <option value="DINING">{isRtl ? 'رستوران' : 'Dining'}</option>
                  <option value="HOUSEKEEPING">{isRtl ? 'خانه‌داری' : 'Housekeeping'}</option>
                  <option value="SERVICE">{isRtl ? 'برخورد کارکنان' : 'Staff & Service'}</option>
                </Select>
                <textarea
                  rows={2}
                  value={fbComment}
                  onChange={(e) => setFbComment(e.target.value)}
                  placeholder={isRtl ? 'نظر یا پیشنهاد شما...' : 'Tell us what we can make exceptional…'}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-[#B8924A] focus:outline-none focus:ring-2 focus:ring-[#B8924A]/25"
                />
                <Button
                  variant="gold"
                  className="w-full min-h-[44px] rounded-xl"
                  loading={feedbackMutation.isPending}
                  onClick={() => feedbackMutation.mutate()}
                >
                  {isRtl ? 'ثبت امتیاز' : 'Submit Rating'}
                </Button>
              </>
            )}
          </div>

          {/* Report Room Issue (Maintenance) */}
          <div className={`${LUXURY_CARD} p-5 space-y-3.5`}>
            <h2 className="font-display text-2xl font-semibold text-[#1C1917] flex items-center gap-2">
              <Wrench className="w-5 h-5 text-[#8A6A2F]" />
              {isRtl ? 'گزارش مشکل فنی اتاق' : 'Report Room Issue'}
            </h2>
            <Input
              label={isRtl ? 'عنوان مشکل' : 'Issue Summary'}
              placeholder={isRtl ? 'مثال: تهویه مطبوع خنک نمی‌کند' : 'e.g. AC thermostat not cooling'}
              value={maintTitle}
              onChange={(e) => setMaintTitle(e.target.value)}
              className="min-h-[42px]"
            />
            <div className="grid grid-cols-2 gap-2.5">
              <Select
                label={isRtl ? 'دسته' : 'Category'}
                value={maintCategory}
                onChange={(e) => setMaintCategory(e.target.value)}
                className="min-h-[42px]"
              >
                {MAINT_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {labelEnum(c)}
                  </option>
                ))}
              </Select>
              <Select
                label={isRtl ? 'اولویت' : 'Priority'}
                value={maintPriority}
                onChange={(e) => setMaintPriority(e.target.value)}
                className="min-h-[42px]"
              >
                <option value="LOW">{isRtl ? 'کم' : 'Low'}</option>
                <option value="MEDIUM">{isRtl ? 'متوسط' : 'Medium'}</option>
                <option value="HIGH">{isRtl ? 'بالا' : 'High'}</option>
                <option value="URGENT">{isRtl ? 'فوری' : 'Urgent'}</option>
              </Select>
            </div>
            <textarea
              rows={2}
              value={maintDesc}
              onChange={(e) => setMaintDesc(e.target.value)}
              placeholder={isRtl ? 'توضیحات بیشتر (اختیاری)' : 'Details for our engineering team…'}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-[#B8924A] focus:outline-none focus:ring-2 focus:ring-[#B8924A]/25"
            />
            <Button
              variant="primary"
              className="w-full min-h-[44px] rounded-xl bg-[#1C1917] hover:bg-[#322C27]"
              disabled={!maintTitle.trim()}
              loading={maintMutation.isPending}
              onClick={() => maintMutation.mutate()}
            >
              {isRtl ? 'اعزام تیم تأسیسات' : 'Report to Engineering'}
            </Button>

            {maintTickets.length > 0 && (
              <div className="pt-3 border-t border-[#EFE8DC] space-y-2">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#57534E]">
                  {isRtl ? 'تیکت‌های ثبت‌شده' : 'Active Room Tickets'}
                </p>
                {maintTickets.slice(0, 3).map((t) => (
                  <div
                    key={t.id}
                    className="flex items-center justify-between gap-2 rounded-lg bg-[#FAF7F2] border border-[#EFE8DC] px-3 py-2 text-xs"
                  >
                    <span className="truncate font-medium text-[#1C1917]">{t.title}</span>
                    <Badge tone={getStatusTone(t.status)}>{labelEnum(t.status)}</Badge>
                  </div>
                ))}
              </div>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
};
