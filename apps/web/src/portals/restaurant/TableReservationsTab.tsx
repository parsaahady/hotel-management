import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  CalendarPlus,
  Users,
  BedDouble,
  CheckCircle2,
  XCircle,
  Armchair,
  Clock,
} from 'lucide-react';
import {
  Modal,
  Button,
  Skeleton,
  ErrorBanner,
  EmptyState,
  useToast,
  cn,
} from '../../design-system/components';
import { api } from '../../lib/api';
import { TableReservationDto } from './types';

interface TableReservationsTabProps {
  isFa: boolean;
}

export const TableReservationsTab: React.FC<TableReservationsTabProps> = ({ isFa }) => {
  const queryClient = useQueryClient();
  const toast = useToast();

  const [createOpen, setCreateOpen] = useState(false);
  const [filter, setFilter] = useState<string>('ALL');

  // Create form
  const [guestName, setGuestName] = useState('');
  const [roomNumber, setRoomNumber] = useState('');
  const [partySize, setPartySize] = useState('2');
  const [reservedFor, setReservedFor] = useState(() => {
    const d = new Date(Date.now() + 2 * 3600 * 1000);
    return d.toISOString().slice(0, 16);
  });
  const [notes, setNotes] = useState('');

  const resQuery = useQuery<TableReservationDto[]>({
    queryKey: ['restaurant', 'reservations'],
    queryFn: () => api.get('/api/restaurant/reservations'),
  });

  const createMutation = useMutation({
    mutationFn: () =>
      api.post('/api/restaurant/reservations', {
        guestName: guestName.trim(),
        roomNumber: roomNumber.trim() || undefined,
        partySize: Number(partySize) || 2,
        reservedFor,
        notes: notes.trim() || undefined,
      }),
    onSuccess: () => {
      setCreateOpen(false);
      setGuestName('');
      setRoomNumber('');
      setNotes('');
      queryClient.invalidateQueries({ queryKey: ['restaurant', 'reservations'] });
      toast.push({ title: isFa ? 'رزرو میز ثبت شد' : 'Table reservation created', tone: 'success' });
    },
    onError: (err: any) => toast.push({ title: 'Error', body: err.message, tone: 'error' }),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) =>
      api.patch(`/api/restaurant/reservations/${id}`, { status }),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ['restaurant', 'reservations'] });
      toast.push({ title: `${res.guestName} → ${res.status}`, tone: 'info' });
    },
    onError: (err: any) => toast.push({ title: 'Error', body: err.message, tone: 'error' }),
  });

  const bookings = (resQuery.data ?? []).filter((b) => {
    if (filter === 'ALL') return true;
    return b.status === filter;
  });

  const statusPill = (status: string) => {
    switch (status) {
      case 'CONFIRMED':
        return 'bg-[#172554] text-[#93C5FD] border-blue-500/40';
      case 'SEATED':
        return 'bg-[#3B2506] text-[#FCD34D] border-amber-500/50';
      case 'COMPLETED':
        return 'bg-[#0D2E1D] text-[#86EFAC] border-[#2F855A]/60';
      case 'CANCELLED':
        return 'bg-[#3B0A0A] text-[#FCA5A5] border-red-500/50';
      default:
        return 'bg-[#29231F] text-[#B8ADA0] border-[#3A322B]';
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#3A322B] bg-[#1F1B18] p-4">
        <div className="flex items-center gap-1.5 flex-wrap">
          {(['ALL', 'CONFIRMED', 'SEATED', 'COMPLETED', 'CANCELLED'] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setFilter(st)}
              className={cn(
                'px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-colors min-h-[36px]',
                filter === st
                  ? 'bg-[#D95D39] text-[#141210]'
                  : 'text-[#B8ADA0] hover:text-[#F5EFE6] hover:bg-[#29231F]',
              )}
            >
              {st}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => setCreateOpen(true)}
          className="inline-flex items-center gap-2 rounded-xl bg-[#D95D39] hover:bg-[#E06A47] text-[#141210] font-bold text-xs px-4 py-2.5 min-h-[44px] cursor-pointer"
        >
          <CalendarPlus className="w-4 h-4" />
          {isFa ? 'ثبت رزرو میز جدید' : 'New Table Booking'}
        </button>
      </div>

      {resQuery.isLoading && <Skeleton className="h-64 bg-[#1F1B18]" />}
      {resQuery.isError && (
        <ErrorBanner
          message={(resQuery.error as Error)?.message || 'Failed to load table reservations'}
          onRetry={() => resQuery.refetch()}
        />
      )}

      {!resQuery.isLoading && !resQuery.isError && bookings.length === 0 && (
        <div className="rounded-xl border border-dashed border-[#3A322B] bg-[#1F1B18]/60 p-6">
          <EmptyState
            title={isFa ? 'رزرو میزی یافت نشد' : 'No table reservations'}
            description={isFa ? 'رزرو جدید ثبت کنید.' : 'Create a new dining reservation for guests.'}
          />
        </div>
      )}

      {!resQuery.isLoading && bookings.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5">
          {bookings.map((b) => (
            <article
              key={b.id}
              className="rounded-xl border border-[#3A322B] bg-[#1F1B18] p-4 flex flex-col justify-between gap-3"
            >
              <div className="space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="font-bold text-[#F5EFE6] text-base leading-tight">{b.guestName}</h3>
                    <div className="flex items-center gap-2 text-xs text-[#B8ADA0] mt-1">
                      <span className="inline-flex items-center gap-1">
                        <Users className="w-3.5 h-3.5 text-[#D95D39]" /> {b.partySize} {isFa ? 'نفر' : 'guests'}
                      </span>
                      {b.roomNumber && (
                        <span className="inline-flex items-center gap-1 font-mono text-[#FDBA74]">
                          <BedDouble className="w-3.5 h-3.5" /> #{b.roomNumber}
                        </span>
                      )}
                      {b.table && (
                        <span className="font-mono text-[#93C5FD]">T{b.table.tableNumber}</span>
                      )}
                    </div>
                  </div>
                  <span className={cn('px-2 py-0.5 rounded-md border text-[10px] font-bold', statusPill(b.status))}>
                    {b.status}
                  </span>
                </div>

                <div className="flex items-center gap-1.5 text-xs text-[#F2B84B] font-mono bg-[#29231F] rounded-lg px-2.5 py-2 border border-[#3A322B]">
                  <Clock className="w-3.5 h-3.5 shrink-0" />
                  {new Date(b.reservedFor).toLocaleString('en-US', {
                    weekday: 'short',
                    month: 'short',
                    day: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </div>

                {b.notes && (
                  <p className="text-xs text-[#B8ADA0] italic">“{b.notes}”</p>
                )}
              </div>

              {(b.status === 'CONFIRMED' || b.status === 'SEATED') && (
                <div className="flex items-center gap-2 pt-2 border-t border-[#3A322B]">
                  {b.status === 'CONFIRMED' && (
                    <button
                      type="button"
                      disabled={updateMutation.isPending}
                      onClick={() => updateMutation.mutate({ id: b.id, status: 'SEATED' })}
                      className="flex-1 min-h-[40px] rounded-lg bg-[#D95D39] hover:bg-[#E06A47] text-[#141210] font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Armchair className="w-3.5 h-3.5" />
                      {isFa ? 'نشاندن مهمان' : 'Seat Party'}
                    </button>
                  )}
                  {b.status === 'SEATED' && (
                    <button
                      type="button"
                      disabled={updateMutation.isPending}
                      onClick={() => updateMutation.mutate({ id: b.id, status: 'COMPLETED' })}
                      className="flex-1 min-h-[40px] rounded-lg bg-[#2F855A] hover:bg-[#38A169] text-white font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      {isFa ? 'اتمام سرویس' : 'Complete'}
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={updateMutation.isPending}
                    onClick={() => updateMutation.mutate({ id: b.id, status: 'CANCELLED' })}
                    className="min-h-[40px] px-3 rounded-lg border border-[#52473D] bg-[#29231F] hover:bg-[#3B0A0A] text-[#FCA5A5] font-bold text-xs flex items-center justify-center gap-1 cursor-pointer"
                  >
                    <XCircle className="w-3.5 h-3.5" />
                    {isFa ? 'لغو' : 'Cancel'}
                  </button>
                </div>
              )}
            </article>
          ))}
        </div>
      )}

      {/* Create Reservation Modal */}
      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        dark
        size="sm"
        title={isFa ? 'ثبت رزرو میز رستوران' : 'Create Table Reservation'}
      >
        <form
          className="space-y-3.5"
          onSubmit={(e) => {
            e.preventDefault();
            createMutation.mutate();
          }}
        >
          <label className="block">
            <span className="block text-xs font-medium text-[#B8ADA0] mb-1">Guest Name *</span>
            <input
              required
              value={guestName}
              onChange={(e) => setGuestName(e.target.value)}
              placeholder="e.g. Nadia Farhadi"
              className="w-full rounded-lg border border-[#3A322B] bg-[#1E1A17] px-3 py-2 text-sm text-[#F5EFE6] min-h-[40px]"
            />
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label className="block">
              <span className="block text-xs font-medium text-[#B8ADA0] mb-1">Room # (optional)</span>
              <input
                value={roomNumber}
                onChange={(e) => setRoomNumber(e.target.value)}
                placeholder="e.g. 1208"
                className="w-full rounded-lg border border-[#3A322B] bg-[#1E1A17] px-3 py-2 text-sm text-[#F5EFE6] min-h-[40px]"
              />
            </label>
            <label className="block">
              <span className="block text-xs font-medium text-[#B8ADA0] mb-1">Party Size *</span>
              <input
                type="number"
                min={1}
                max={20}
                required
                value={partySize}
                onChange={(e) => setPartySize(e.target.value)}
                className="w-full rounded-lg border border-[#3A322B] bg-[#1E1A17] px-3 py-2 text-sm text-[#F5EFE6] min-h-[40px]"
              />
            </label>
          </div>
          <label className="block">
            <span className="block text-xs font-medium text-[#B8ADA0] mb-1">Date & Time *</span>
            <input
              type="datetime-local"
              required
              value={reservedFor}
              onChange={(e) => setReservedFor(e.target.value)}
              className="w-full rounded-lg border border-[#3A322B] bg-[#1E1A17] px-3 py-2 text-sm text-[#F5EFE6] min-h-[40px]"
            />
          </label>
          <label className="block">
            <span className="block text-xs font-medium text-[#B8ADA0] mb-1">Dietary / Seating Notes</span>
            <input
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. Window table, anniversary dessert"
              className="w-full rounded-lg border border-[#3A322B] bg-[#1E1A17] px-3 py-2 text-sm text-[#F5EFE6] min-h-[40px]"
            />
          </label>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="ghost" className="text-[#B8ADA0] hover:bg-[#29231F]" onClick={() => setCreateOpen(false)}>
              {isFa ? 'انصراف' : 'Cancel'}
            </Button>
            <Button
              type="submit"
              loading={createMutation.isPending}
              className="bg-[#D95D39] hover:bg-[#E06A47] text-[#141210] font-bold"
            >
              {isFa ? 'ثبت رزرو' : 'Confirm Booking'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
