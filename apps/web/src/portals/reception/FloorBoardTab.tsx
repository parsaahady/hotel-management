import React, { useState, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  Search,
  RotateCcw,
  Wrench,
  Sparkles,
  UtensilsCrossed,
  BellOff,
  AlertTriangle,
  Building2,
} from 'lucide-react';
import {
  OccupancyStatus,
  HousekeepingStatus,
  MaintenanceStatus,
} from '@hotel-os/shared';
import {
  Button,
  Skeleton,
  EmptyState,
  ErrorBanner,
  cn,
} from '../../design-system/components';
import { api } from '../../lib/api';
import {
  RoomsResponse,
  RoomDto,
  getOccupancyMeta,
  getHousekeepingMeta,
  getMaintenanceMeta,
  getHkShortCode,
} from './types';
import { RoomInspectorDrawer } from './RoomInspectorDrawer';

interface FloorBoardTabProps {
  isFa: boolean;
  onOpenFolio: (stayId: string) => void;
}

export const FloorBoardTab: React.FC<FloorBoardTabProps> = ({ isFa, onOpenFolio }) => {
  const [floorFilter, setFloorFilter] = useState<string>('');
  const [roomTypeFilter, setRoomTypeFilter] = useState<string>('');
  const [occupancyFilter, setOccupancyFilter] = useState<string>('');
  const [hkFilter, setHkFilter] = useState<string>('');
  const [maintFilter, setMaintFilter] = useState<string>('');
  const [search, setSearch] = useState<string>('');
  const [selectedRoomId, setSelectedRoomId] = useState<string | null>(null);

  const queryParams = new URLSearchParams();
  if (floorFilter) queryParams.set('floor', floorFilter);
  if (roomTypeFilter) queryParams.set('roomType', roomTypeFilter);
  if (occupancyFilter) queryParams.set('occupancy', occupancyFilter);
  if (hkFilter) queryParams.set('housekeeping', hkFilter);
  if (maintFilter) queryParams.set('maintenance', maintFilter);
  if (search.trim()) queryParams.set('search', search.trim());

  const { data, isLoading, isError, error, refetch } = useQuery<RoomsResponse>({
    queryKey: ['rooms', queryParams.toString()],
    queryFn: () => api.get(`/api/rooms${queryParams.toString() ? `?${queryParams.toString()}` : ''}`),
  });

  // Always fetch unfiltered count summary separately when filters are active so KPIs remain accurate
  const fullRoomsQuery = useQuery<RoomsResponse>({
    queryKey: ['rooms', 'all-summary'],
    queryFn: () => api.get('/api/rooms'),
  });

  const summary = fullRoomsQuery.data?.summary ?? data?.summary;
  const floors = fullRoomsQuery.data?.floors ?? data?.floors ?? [];
  const roomTypes = fullRoomsQuery.data?.roomTypes ?? data?.roomTypes ?? [];
  const allRooms = fullRoomsQuery.data?.rooms ?? data?.rooms ?? [];

  const groupedByFloor = useMemo(() => {
    const map = new Map<number, { floorNumber: number; nameEn: string; nameFa: string; rooms: RoomDto[] }>();
    for (const r of data?.rooms ?? []) {
      const f = r.floor.number;
      if (!map.has(f)) {
        map.set(f, { floorNumber: f, nameEn: r.floor.nameEn, nameFa: r.floor.nameFa, rooms: [] });
      }
      map.get(f)!.rooms.push(r);
    }
    return Array.from(map.values()).sort((a, b) => b.floorNumber - a.floorNumber);
  }, [data?.rooms]);

  const hasFilters = Boolean(floorFilter || roomTypeFilter || occupancyFilter || hkFilter || maintFilter || search.trim());

  const clearFilters = () => {
    setFloorFilter('');
    setRoomTypeFilter('');
    setOccupancyFilter('');
    setHkFilter('');
    setMaintFilter('');
    setSearch('');
  };

  const kpiCards = [
    { key: 'total', label: isFa ? 'کل اتاق‌ها' : 'Total', val: summary?.total ?? 300, color: '#0F172A', bg: '#FFFFFF', filter: () => clearFilters() },
    { key: 'occ', label: isFa ? 'اشغال' : 'Occupied', val: summary?.occupied ?? 0, color: '#1D4ED8', bg: '#EFF6FF', filter: () => { clearFilters(); setOccupancyFilter('OCCUPIED'); } },
    { key: 'vac', label: isFa ? 'خالی' : 'Vacant', val: summary?.vacant ?? 0, color: '#334155', bg: '#F8FAFC', filter: () => { clearFilters(); setOccupancyFilter('VACANT'); } },
    { key: 'arr', label: isFa ? 'ورود امروز' : 'Arrivals', val: summary?.arrivals ?? 0, color: '#6D28D9', bg: '#F5F3FF', filter: () => { clearFilters(); setOccupancyFilter('RESERVED_ARRIVAL'); } },
    { key: 'dirty', label: isFa ? 'نیاز به نظافت' : 'Dirty', val: summary?.dirty ?? 0, color: '#B45309', bg: '#FFFBEB', filter: () => { clearFilters(); setHkFilter('DIRTY'); } },
    { key: 'clean', label: isFa ? 'تمیز/آماده' : 'Clean', val: summary?.clean ?? 0, color: '#0F766E', bg: '#F0FDFA', filter: () => { clearFilters(); setHkFilter('CLEAN'); } },
    { key: 'insp', label: isFa ? 'بازرسی شده' : 'Inspected', val: summary?.inspected ?? 0, color: '#15803D', bg: '#F0FDF4', filter: () => { clearFilters(); setHkFilter('INSPECTED'); } },
    { key: 'ooo', label: isFa ? 'خارج از رده' : 'OOO', val: summary?.outOfOrder ?? 0, color: '#B91C1C', bg: '#FEF2F2', filter: () => { clearFilters(); setMaintFilter('OUT_OF_ORDER'); } },
    { key: 'dnd', label: isFa ? 'مزاحم نشوید' : 'DND', val: summary?.dnd ?? 0, color: '#BE123C', bg: '#FFF1F2', filter: () => { clearFilters(); setHkFilter('DO_NOT_DISTURB'); } },
  ];

  return (
    <div className="space-y-4">
      {/* KPI Strip */}
      <div className="grid grid-cols-3 sm:grid-cols-5 lg:grid-cols-9 gap-2">
        {kpiCards.map((k) => (
          <button
            key={k.key}
            type="button"
            onClick={k.filter}
            style={{ backgroundColor: k.bg }}
            className="rounded-lg border border-slate-200/90 px-3 py-2 text-start hover:border-[#2563EB]/60 hover:shadow-xs transition-all cursor-pointer"
          >
            <div className="text-[10px] font-semibold uppercase tracking-wide text-slate-500 truncate">
              {k.label}
            </div>
            <div className="text-xl font-bold tabular-nums leading-tight mt-0.5" style={{ color: k.color }}>
              {fullRoomsQuery.isLoading ? '—' : k.val}
            </div>
          </button>
        ))}
      </div>

      {/* Filter Bar */}
      <div className="rounded-xl border border-slate-200 bg-white p-3.5 shadow-2xs space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="w-4 h-4 text-slate-400 absolute start-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={isFa ? 'جستجوی شماره اتاق (مثلاً 1208)...' : 'Search room # (e.g. 1208)...'}
              className="w-full ps-9 pe-3 py-2 rounded-lg border border-slate-300 text-sm focus:border-[#2563EB] focus:ring-2 focus:ring-blue-100 focus:outline-none min-h-[38px]"
            />
          </div>

          <select
            value={roomTypeFilter}
            onChange={(e) => setRoomTypeFilter(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 min-h-[38px] focus:border-[#2563EB] focus:outline-none"
          >
            <option value="">{isFa ? 'همه تیپ اتاق‌ها' : 'All Room Types'}</option>
            {roomTypes.map((rt) => (
              <option key={rt.id} value={rt.code}>
                {isFa ? rt.nameFa : rt.nameEn}
              </option>
            ))}
          </select>

          <select
            value={occupancyFilter}
            onChange={(e) => setOccupancyFilter(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 min-h-[38px] focus:border-[#2563EB] focus:outline-none"
          >
            <option value="">{isFa ? 'اشغال: همه' : 'Occupancy: All'}</option>
            {Object.values(OccupancyStatus).map((s) => (
              <option key={s} value={s}>
                {getOccupancyMeta(s, isFa).label}
              </option>
            ))}
          </select>

          <select
            value={hkFilter}
            onChange={(e) => setHkFilter(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 min-h-[38px] focus:border-[#2563EB] focus:outline-none"
          >
            <option value="">{isFa ? 'خانه‌داری: همه' : 'HK: All'}</option>
            {Object.values(HousekeepingStatus).map((s) => (
              <option key={s} value={s}>
                {getHousekeepingMeta(s, isFa).label}
              </option>
            ))}
          </select>

          <select
            value={maintFilter}
            onChange={(e) => setMaintFilter(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 min-h-[38px] focus:border-[#2563EB] focus:outline-none"
          >
            <option value="">{isFa ? 'تأسیسات: همه' : 'Maint: All'}</option>
            {Object.values(MaintenanceStatus).map((s) => (
              <option key={s} value={s}>
                {getMaintenanceMeta(s, isFa).label}
              </option>
            ))}
          </select>

          {hasFilters && (
            <Button variant="ghost" size="sm" onClick={clearFilters}>
              <RotateCcw className="w-3.5 h-3.5" />
              {isFa ? 'پاک‌کردن' : 'Reset'}
            </Button>
          )}
        </div>

        {/* Floor Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
          <span className="text-[11px] font-semibold text-slate-500 uppercase me-1 shrink-0">
            {isFa ? 'طبقات:' : 'Floor:'}
          </span>
          <button
            type="button"
            onClick={() => setFloorFilter('')}
            className={cn(
              'px-2.5 py-1 rounded-md text-xs font-semibold transition-colors cursor-pointer shrink-0',
              !floorFilter
                ? 'bg-[#0F172A] text-white'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200',
            )}
          >
            {isFa ? 'همه (۱۲)' : 'All (12)'}
          </button>
          {floors.map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setFloorFilter(String(f.number))}
              className={cn(
                'px-2.5 py-1 rounded-md text-xs font-semibold tabular-nums transition-colors cursor-pointer shrink-0',
                floorFilter === String(f.number)
                  ? 'bg-[#2563EB] text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200',
              )}
            >
              {f.number}
            </button>
          ))}
        </div>

        {/* Dual-Axis Legend */}
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 pt-2 border-t border-slate-100 text-[11px] text-slate-600">
          <span className="font-bold text-slate-500 uppercase tracking-wide">
            {isFa ? 'محور اشغال (کادر/نقطه):' : 'Occupancy (border/dot):'}
          </span>
          {(['OCCUPIED', 'VACANT', 'RESERVED_ARRIVAL', 'DUE_OUT'] as const).map((s) => {
            const m = getOccupancyMeta(s, isFa);
            return (
              <span key={s} className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: m.dot }} />
                {m.label}
              </span>
            );
          })}
          <span className="text-slate-300">|</span>
          <span className="font-bold text-slate-500 uppercase tracking-wide">
            {isFa ? 'محور خانه‌داری (نشان):' : 'HK (badge):'}
          </span>
          {(['INSPECTED', 'CLEAN', 'DIRTY', 'CLEANING', 'DO_NOT_DISTURB'] as const).map((s) => {
            const m = getHousekeepingMeta(s, isFa);
            return (
              <span
                key={s}
                className="inline-flex items-center gap-1 px-1.5 py-0.2 rounded text-[10px] font-bold border"
                style={{ backgroundColor: m.bg, color: m.fg, borderColor: m.border }}
              >
                {getHkShortCode(s)} · {m.label}
              </span>
            );
          })}
        </div>
      </div>

      {/* Room Grid */}
      {isLoading && (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-32" />
          ))}
        </div>
      )}

      {isError && (
        <ErrorBanner
          message={(error as Error)?.message || 'Failed to load rooms'}
          onRetry={() => refetch()}
        />
      )}

      {!isLoading && !isError && groupedByFloor.length === 0 && (
        <EmptyState
          title={isFa ? 'اتاقی با این فیلتر یافت نشد' : 'No rooms match these filters'}
          description={
            isFa ? 'فیلترها را پاک کنید تا همه ۳۰۰ اتاق نمایش داده شوند.' : 'Reset filters to inspect all 300 rooms.'
          }
          icon={<Building2 className="w-6 h-6" />}
          action={
            <Button variant="outline" size="sm" onClick={clearFilters}>
              {isFa ? 'نمایش همه اتاق‌ها' : 'Show All Rooms'}
            </Button>
          }
        />
      )}

      {!isLoading && !isError && groupedByFloor.length > 0 && (
        <div className="space-y-3">
          {groupedByFloor.map((group) => {
            const occCount = group.rooms.filter((r) => r.occupancyStatus === 'OCCUPIED').length;
            return (
              <section key={group.floorNumber} className="rounded-xl border border-slate-200 bg-white overflow-hidden shadow-2xs">
                <div className="flex items-center justify-between px-4 py-2 bg-slate-50 border-b border-slate-200/80">
                  <div className="flex items-center gap-2">
                    <span className="inline-flex items-center justify-center w-6 h-6 rounded bg-[#0F172A] text-white text-xs font-bold font-mono tabular-nums">
                      {group.floorNumber}
                    </span>
                    <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wide">
                      {isFa ? group.nameFa : group.nameEn}
                    </h3>
                  </div>
                  <div className="text-[11px] text-slate-500 tabular-nums font-medium">
                    {occCount}/{group.rooms.length} {isFa ? 'اشغال' : 'occupied'}
                  </div>
                </div>
                <div className="p-3 grid grid-cols-3 sm:grid-cols-5 md:grid-cols-8 lg:grid-cols-10 xl:grid-cols-[repeat(13,minmax(0,1fr))] gap-1.5">
                  {group.rooms.map((room) => {
                    const occ = getOccupancyMeta(room.occupancyStatus, isFa);
                    const hk = getHousekeepingMeta(room.housekeepingStatus, isFa);
                    const isOOO = room.maintenanceStatus === 'OUT_OF_ORDER';
                    const isMaintReq = room.maintenanceStatus === 'MAINTENANCE_REQUIRED';
                    const is1208 = room.roomNumber === '1208';
                    const openHk = room._count?.housekeepingTasks ?? 0;
                    const openMaint = room._count?.maintenanceTickets ?? 0;
                    const openFood = room._count?.restaurantOrders ?? 0;

                    return (
                      <button
                        key={room.id}
                        type="button"
                        onClick={() => setSelectedRoomId(room.id)}
                        title={`${room.roomNumber} · ${occ.label} · ${hk.label}${isOOO ? ' · OOO' : ''}${room.stays?.[0]?.guest?.fullName ? ` · ${room.stays[0].guest.fullName}` : ''}`}
                        className={cn(
                          'group relative rounded-md border-s-[3px] border border-slate-200/90 bg-white p-1.5 text-start transition-all cursor-pointer hover:shadow-md hover:border-[#2563EB] hover:-translate-y-0.5 focus:outline-none focus:ring-2 focus:ring-[#2563EB]',
                          isOOO && 'bg-red-50/70 border-red-300',
                          is1208 && 'ring-1 ring-[#B8924A] bg-[#FAF7F2]',
                        )}
                        style={{
                          borderInlineStartColor: isOOO ? '#DC2626' : occ.dot,
                        }}
                      >
                        <div className="flex items-center justify-between gap-0.5">
                          <span className="font-mono text-xs font-bold text-slate-900 tabular-nums leading-none">
                            {room.roomNumber}
                          </span>
                          <span
                            className="w-1.5 h-1.5 rounded-full shrink-0"
                            style={{ backgroundColor: isOOO ? '#DC2626' : occ.dot }}
                          />
                        </div>

                        <div className="mt-1.5 flex items-center justify-between gap-0.5">
                          <span
                            className="inline-flex items-center rounded px-1 py-0.2 text-[9px] font-bold border leading-tight tracking-tight"
                            style={{
                              backgroundColor: hk.bg,
                              color: hk.fg,
                              borderColor: hk.border,
                            }}
                          >
                            {isOOO ? 'OOO' : getHkShortCode(room.housekeepingStatus)}
                          </span>

                          <div className="flex items-center gap-0.5">
                            {room.housekeepingStatus === 'DO_NOT_DISTURB' && (
                              <BellOff className="w-2.5 h-2.5 text-rose-600" />
                            )}
                            {isOOO && <AlertTriangle className="w-2.5 h-2.5 text-red-600" />}
                            {!isOOO && (isMaintReq || openMaint > 0) && (
                              <Wrench className="w-2.5 h-2.5 text-amber-600" />
                            )}
                            {openFood > 0 && <UtensilsCrossed className="w-2.5 h-2.5 text-orange-500" />}
                            {openHk > 0 && !isOOO && (
                              <Sparkles className="w-2.5 h-2.5 text-teal-600" />
                            )}
                          </div>
                        </div>

                        {room.stays?.[0]?.guest?.fullName && (
                          <div className="mt-1 text-[9px] text-slate-500 truncate leading-none">
                            {room.stays[0].guest.fullName.split(' ')[0]}
                          </div>
                        )}
                      </button>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </div>
      )}

      <RoomInspectorDrawer
        roomId={selectedRoomId}
        allRooms={allRooms}
        isFa={isFa}
        onClose={() => setSelectedRoomId(null)}
        onOpenFolio={onOpenFolio}
      />
    </div>
  );
};
