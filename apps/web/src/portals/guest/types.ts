export type GuestTab =
  | 'home'
  | 'dining'
  | 'laundry'
  | 'housekeeping'
  | 'concierge'
  | 'spa'
  | 'directory'
  | 'messages'
  | 'folio'
  | 'extend'
  | 'offers';

export interface GuestTabProps {
  roomNumber: string;
  isRtl: boolean;
  onNavigate: (tab: GuestTab) => void;
}

export interface CartItem {
  key: string;
  menuItemId: string;
  nameEn: string;
  nameFa: string;
  unitPriceCents: number;
  imageUrl?: string | null;
  quantity: number;
  modifiers: string[];
  notes: string;
}

export function pickText(isRtl: boolean, en?: string | null, fa?: string | null): string {
  if (isRtl) return fa || en || '';
  return en || fa || '';
}

export function formatShortDate(value?: string | Date | null, isRtl = false): string {
  if (!value) return '—';
  const d = typeof value === 'string' ? new Date(value) : value;
  if (Number.isNaN(d.getTime())) return '—';
  try {
    return new Intl.DateTimeFormat(isRtl ? 'fa-IR' : 'en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    }).format(d);
  } catch {
    return d.toLocaleDateString();
  }
}

export function formatDateTime(value?: string | Date | null, isRtl = false): string {
  if (!value) return '—';
  const d = typeof value === 'string' ? new Date(value) : value;
  if (Number.isNaN(d.getTime())) return '—';
  try {
    return new Intl.DateTimeFormat(isRtl ? 'fa-IR' : 'en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(d);
  } catch {
    return d.toLocaleString();
  }
}

export function toDateInputValue(value?: string | Date | null, addDays = 0): string {
  const base = value ? new Date(value) : new Date();
  if (Number.isNaN(base.getTime())) return '';
  base.setDate(base.getDate() + addDays);
  const y = base.getFullYear();
  const m = String(base.getMonth() + 1).padStart(2, '0');
  const d = String(base.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function toDateTimeLocalValue(hoursAhead = 4): string {
  const d = new Date(Date.now() + hoursAhead * 3600 * 1000);
  d.setMinutes(0, 0, 0);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  const h = String(d.getHours()).padStart(2, '0');
  const min = String(d.getMinutes()).padStart(2, '0');
  return `${y}-${m}-${day}T${h}:${min}`;
}

export function getStatusTone(
  status?: string,
): 'neutral' | 'success' | 'warning' | 'danger' | 'info' | 'gold' | 'teal' | 'indigo' | 'dark' {
  switch (status) {
    case 'APPROVED':
    case 'CONFIRMED':
    case 'COMPLETED':
    case 'DELIVERED':
    case 'READY':
    case 'INSPECTED':
    case 'VERIFIED':
    case 'POSTED':
    case 'AVAILABLE':
      return 'success';
    case 'PENDING':
    case 'PREPARING':
    case 'IN_PROGRESS':
    case 'WASHING':
    case 'DRYING':
    case 'IRONING':
    case 'WAITING_PARTS':
    case 'HIGH':
      return 'warning';
    case 'NEW':
    case 'VIP':
      return 'gold';
    case 'ACCEPTED':
    case 'ASSIGNED':
    case 'PICKUP_SCHEDULED':
    case 'COLLECTED':
    case 'QUALITY_CHECK':
      return 'info';
    case 'REJECTED':
    case 'CANCELLED':
    case 'UNAVAILABLE':
    case 'URGENT':
    case 'VOIDED':
      return 'danger';
    default:
      return 'neutral';
  }
}

export function safeParseStringArray(raw?: unknown): string[] {
  if (Array.isArray(raw)) return raw.map((x) => (typeof x === 'string' ? x : String(x)));
  if (typeof raw === 'string') {
    try {
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed.map(String) : [];
    } catch {
      return [];
    }
  }
  return [];
}

export function labelEnum(val?: string | null): string {
  if (!val) return '';
  return val
    .replace(/_/g, ' ')
    .toLowerCase()
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

export const LUXURY_CARD =
  'rounded-2xl border border-[#E7DFD1] bg-[#FFFDF9] shadow-[0_2px_12px_-4px_rgba(28,25,23,0.06)]';
