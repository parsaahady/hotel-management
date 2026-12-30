import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Search, Crown, Mail, Phone, Award, BedDouble, Sparkles, Users } from 'lucide-react';
import { Badge, Skeleton, EmptyState, ErrorBanner } from '../../design-system/components';
import { api } from '../../lib/api';
import { GuestDto, formatShortDate } from './types';

interface GuestsTabProps {
  isFa: boolean;
}

export const GuestsTab: React.FC<GuestsTabProps> = ({ isFa }) => {
  const [search, setSearch] = useState('');

  const { data, isLoading, isError, error, refetch } = useQuery<GuestDto[]>({
    queryKey: ['guests', search.trim()],
    queryFn: () =>
      api.get(`/api/guests${search.trim() ? `?search=${encodeURIComponent(search.trim())}` : ''}`),
  });

  const vipTone = (level: string) => {
    switch (level) {
      case 'VIP':
      case 'PLATINUM':
        return 'gold';
      case 'GOLD':
        return 'warning';
      case 'SILVER':
        return 'indigo';
      default:
        return 'neutral';
    }
  };

  const guests = data ?? [];
  const vipCount = guests.filter((g) => g.vipLevel !== 'STANDARD').length;

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-slate-200 bg-white p-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-slate-900">
            {isFa ? 'بانک مهمانان و مشتریان VIP (CRM)' : 'Guests & VIP Directory'}
          </h2>
          <p className="text-xs text-slate-500">
            {isFa
              ? `${guests.length} پروفایل (${vipCount} مهمان ویژه)`
              : `${guests.length} profiles · ${vipCount} VIP / loyalty tier`}
          </p>
        </div>

        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute start-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={isFa ? 'جستجو با نام یا ایمیل...' : 'Search by guest name or email...'}
            className="w-full ps-9 pe-3 py-2 rounded-lg border border-slate-300 text-sm focus:border-[#2563EB] focus:ring-2 focus:ring-blue-100 focus:outline-none min-h-[40px]"
          />
        </div>
      </div>

      {isLoading && (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <Skeleton key={i} className="h-44" />
          ))}
        </div>
      )}

      {isError && (
        <ErrorBanner
          message={(error as Error)?.message || 'Failed to load guest directory'}
          onRetry={() => refetch()}
        />
      )}

      {!isLoading && !isError && guests.length === 0 && (
        <EmptyState
          icon={<Users className="w-6 h-6" />}
          title={isFa ? 'مهمانی یافت نشد' : 'No guests found'}
          description={isFa ? 'عبارت جستجو را تغییر دهید.' : 'Try searching with a different name or email.'}
        />
      )}

      {!isLoading && !isError && guests.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
          {guests.map((guest) => (
            <div
              key={guest.id}
              className="rounded-xl border border-slate-200 bg-white p-4 flex flex-col justify-between gap-3 hover:shadow-sm hover:border-[#2563EB]/40 transition-all"
            >
              <div className="space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h3 className="font-bold text-slate-900 truncate flex items-center gap-1.5">
                      {guest.fullName}
                      {guest.vipLevel !== 'STANDARD' && (
                        <Crown className="w-3.5 h-3.5 text-[#B8924A] shrink-0" />
                      )}
                    </h3>
                    <div className="flex items-center gap-1.5 text-xs text-slate-500 mt-0.5 truncate">
                      <Mail className="w-3 h-3 shrink-0" />
                      <span className="truncate">{guest.email}</span>
                    </div>
                    <div className="flex items-center gap-1.5 text-xs text-slate-500 mt-0.5">
                      <Phone className="w-3 h-3 shrink-0" />
                      <span className="tabular-nums">{guest.phone}</span>
                    </div>
                  </div>
                  <div className="flex flex-col items-end gap-1 shrink-0">
                    <Badge tone={vipTone(guest.vipLevel) as any}>{guest.vipLevel}</Badge>
                    <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#2563EB] tabular-nums">
                      <Award className="w-3 h-3" />
                      {(guest.loyaltyPoints ?? 0).toLocaleString()} pts
                    </span>
                  </div>
                </div>

                {guest.preferences && guest.preferences.length > 0 && (
                  <div className="flex flex-wrap gap-1 pt-1">
                    {guest.preferences.map((pref) => (
                      <Badge key={pref.id} tone="info" className="normal-case text-[10px]">
                        <Sparkles className="w-2.5 h-2.5" />
                        {pref.category}: {pref.value}
                      </Badge>
                    ))}
                  </div>
                )}
              </div>

              {/* Stay History */}
              <div className="pt-2.5 border-t border-slate-100 space-y-1.5">
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  {isFa ? 'سوابق اقامت' : 'Recent Stays'}
                </div>
                {guest.stays && guest.stays.length > 0 ? (
                  guest.stays.map((st) => (
                    <div
                      key={st.id}
                      className="flex items-center justify-between text-xs bg-slate-50 rounded px-2 py-1"
                    >
                      <span className="inline-flex items-center gap-1.5 font-mono font-semibold text-slate-800">
                        <BedDouble className="w-3 h-3 text-[#2563EB]" />
                        {st.room?.roomNumber ?? '—'}
                      </span>
                      <span className="text-[11px] text-slate-500 tabular-nums">
                        {formatShortDate(st.actualCheckInAt)} → {formatShortDate(st.expectedCheckOutAt)}
                      </span>
                      <Badge tone={st.status === 'ACTIVE' ? 'success' : 'neutral'} className="text-[9px] px-1.5">
                        {st.status}
                      </Badge>
                    </div>
                  ))
                ) : (
                  <div className="text-xs text-slate-400 italic">
                    {isFa ? 'بدون سابقه اقامت ثبت‌شده' : 'No completed stays yet'}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
