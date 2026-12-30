/**
 * Aurelia Hotel OS — Design System Tokens & Typed Helpers
 *
 * Single source of truth for all 8 distinct department visual identities,
 * contrast-verified WCAG 2.2 AA status badges, typography, spacing, radii,
 * elevation, and Framer Motion presets.
 *
 * Docs: docs/DESIGN_SYSTEM.md
 */

import {
  RoleCode,
  OccupancyStatus,
  HousekeepingStatus,
  MaintenanceStatus,
  RestaurantOrderStatus,
  LaundryOrderStatus,
  HousekeepingTaskStatus,
  MaintenanceTicketStatus,
  PriorityLevel,
  FolioEntryStatus,
  ReservationStatus,
  ExtensionStatus,
  StayStatus,
} from '@hotel-os/shared';

/* -------------------------------------------------------------------------- */
/*  Typography                                                                */
/* -------------------------------------------------------------------------- */

export const FONT_FAMILIES = {
  display: "'Cormorant Garamond', 'Vazirmatn', Georgia, serif",
  sans: "'Plus Jakarta Sans', 'Vazirmatn', system-ui, -apple-system, BlinkMacSystemFont, sans-serif",
  mono: "'JetBrains Mono', 'Vazirmatn', ui-monospace, SFMono-Regular, Menlo, monospace",
  fa: "'Vazirmatn', 'Plus Jakarta Sans', system-ui, sans-serif",
} as const;

export type FontFamilyKey = keyof typeof FONT_FAMILIES;

export const TYPOGRAPHY_FEATURES = {
  tabularNums: 'tabular-nums lining-nums',
  persianDigits: '"ss01"',
} as const;

/* -------------------------------------------------------------------------- */
/*  Spacing, Radii, Elevation, Z-Index & Responsive Breakpoints               */
/* -------------------------------------------------------------------------- */

/** 4px base harmonic spacing scale */
export const SPACING_SCALE = {
  0: '0px',
  0.5: '2px',
  1: '4px',
  2: '8px',
  3: '12px',
  4: '16px',
  5: '20px',
  6: '24px',
  8: '32px',
  10: '40px',
  12: '48px',
  16: '64px',
} as const;

/** Architectural border radii (avoid overly bubbly SaaS pill soup) */
export const RADII_SCALE = {
  none: '0px',
  sm: '6px',
  md: '8px',
  lg: '12px',
  xl: '16px', // Reserved for Guest Portal editorial hero frames only
  full: '9999px', // Reserved for status dots, avatars, compact badges
} as const;

export const ELEVATION_TOKENS = {
  light: {
    0: 'none',
    1: '0 1px 2px 0 rgb(15 23 42 / 0.05)',
    2: '0 4px 12px -2px rgb(15 23 42 / 0.08), 0 1px 3px 0 rgb(15 23 42 / 0.04)',
    3: '0 16px 40px -8px rgb(15 23 42 / 0.14), 0 4px 12px -2px rgb(15 23 42 / 0.06)',
  },
  dark: {
    0: 'none',
    1: 'inset 0 1px 0 0 rgb(255 255 255 / 0.04)',
    2: '0 8px 24px -4px rgb(0 0 0 / 0.45), inset 0 1px 0 0 rgb(255 255 255 / 0.06)',
    3: '0 24px 56px -12px rgb(0 0 0 / 0.65), inset 0 1px 0 0 rgb(255 255 255 / 0.08)',
  },
} as const;

export const Z_INDEX = {
  base: 0,
  sticky: 20,
  nav: 30,
  demoBar: 40,
  dropdown: 50,
  backdrop: 60,
  modal: 70,
  toast: 80,
  tooltip: 90,
} as const;

export const BREAKPOINTS = {
  mobileMax: 639,
  tabletPortraitMin: 640,
  tabletLandscapeMin: 1024,
  laptopMin: 1280,
  widescreenMin: 1536,
} as const;

export const TOUCH_TARGETS = {
  desktopMinPx: 24,
  mobileMinPx: 44,
  guestTabletMinPx: 44,
  kdsPrimaryMinPx: 48,
} as const;

/* -------------------------------------------------------------------------- */
/*  8 Distinct Department Visual Identities                                   */
/* -------------------------------------------------------------------------- */

export type DepartmentThemeId =
  | 'guest'
  | 'reception'
  | 'restaurant'
  | 'laundry'
  | 'housekeeping'
  | 'maintenance'
  | 'management'
  | 'admin';

export interface DepartmentColorPalette {
  /** Main page background */
  canvas: string;
  /** Primary card / panel surface */
  surface: string;
  /** Hover, nested well, or table header surface */
  surfaceMuted: string;
  /** Elevated modal / popover surface */
  surfaceElevated: string;
  /** Navigation rail / top bar surface */
  chrome: string;
  /** Foreground text on chrome */
  chromeInk: string;
  /** Primary readable body text on canvas/surface */
  ink: string;
  /** Secondary metadata text on canvas/surface (>= 4.5:1) */
  inkMuted: string;
  /** Architectural 1px divider / border */
  border: string;
  /** Stronger border for inputs / interactive focus base */
  borderStrong: string;
  /** Signature decorative/fill accent color */
  accent: string;
  /** Hover state for solid accent button */
  accentHover: string;
  /** WCAG 2.2 AA (>= 4.5:1) foreground ink placed ON TOP of solid accent */
  accentInk: string;
  /** WCAG 2.2 AA (>= 4.5:1) accent color used as TEXT on canvas/surface */
  accentText: string;
  /** Soft translucent / tinted background for active nav or selected rows */
  accentSoft: string;
  /** Secondary semantic accent (e.g., Sage, Herb Green, Emerald, Crimson) */
  secondary: string;
  /** Secondary accent text safe on canvas/surface */
  secondaryText: string;
  /** Warning / SLA alert color (text safe on canvas/surface) */
  warning: string;
  /** Urgent / destructive color (solid fill with white ink or text-safe variant) */
  danger: string;
  /** Text-safe danger color on canvas/surface */
  dangerText: string;
  /** Focus ring color */
  focusRing: string;
}

export interface DepartmentTheme {
  id: DepartmentThemeId;
  name: string;
  nameFa: string;
  tagline: string;
  polarity: 'light' | 'dark' | 'hybrid';
  isDarkCanvas: boolean;
  defaultRoute: string;
  density: 'relaxed' | 'comfortable' | 'balanced' | 'compact' | 'kds';
  cardRadius: string;
  controlRadius: string;
  minTouchTargetPx: number;
  headingFont: FontFamilyKey;
  colors: DepartmentColorPalette;
}

export const DEPARTMENT_THEMES: Record<DepartmentThemeId, DepartmentTheme> = {
  /**
   * 1. Guest Portal — Quiet Luxury Warm Ivory
   * Gold #B8924A on Espresso #1C1917 = 6.04:1 | #8A6A2F on Ivory #FAF7F2 = 4.70:1
   */
  guest: {
    id: 'guest',
    name: 'Guest Portal',
    nameFa: 'پورتال مهمان',
    tagline: 'Quiet luxury editorial sanctuary for Suite 1208',
    polarity: 'light',
    isDarkCanvas: false,
    defaultRoute: '/guest/room/1208',
    density: 'relaxed',
    cardRadius: RADII_SCALE.lg,
    controlRadius: RADII_SCALE.md,
    minTouchTargetPx: TOUCH_TARGETS.guestTabletMinPx,
    headingFont: 'display',
    colors: {
      canvas: '#FAF7F2',
      surface: '#FFFDF9',
      surfaceMuted: '#F2ECE1',
      surfaceElevated: '#FFFFFF',
      chrome: '#FAF7F2',
      chromeInk: '#1C1917',
      ink: '#1C1917',
      inkMuted: '#57534E',
      border: '#E5DDD0',
      borderStrong: '#CFC3B0',
      accent: '#B8924A',
      accentHover: '#A37E3A',
      accentInk: '#1C1917',
      accentText: '#8A6A2F',
      accentSoft: '#F4ECDC',
      secondary: '#4A6150',
      secondaryText: '#4A6150',
      warning: '#92400E',
      danger: '#B91C1C',
      dangerText: '#991B1B',
      focusRing: '#8A6A2F',
    },
  },

  /**
   * 2. Reception & Front Desk — Precision Control Slate Navy
   * Navy #0F172A / White #F8FAFC = 17.06:1 | Cobalt #2563EB / White = 5.17:1
   */
  reception: {
    id: 'reception',
    name: 'Reception & Front Desk',
    nameFa: 'پذیرش و فرانت دسک',
    tagline: 'Precision control tower for the 300-room dual-axis matrix',
    polarity: 'hybrid',
    isDarkCanvas: false,
    defaultRoute: '/reception',
    density: 'balanced',
    cardRadius: RADII_SCALE.md,
    controlRadius: RADII_SCALE.sm,
    minTouchTargetPx: 36,
    headingFont: 'sans',
    colors: {
      canvas: '#F1F5F9',
      surface: '#FFFFFF',
      surfaceMuted: '#E2E8F0',
      surfaceElevated: '#FFFFFF',
      chrome: '#0F172A',
      chromeInk: '#F8FAFC',
      ink: '#0F172A',
      inkMuted: '#475569',
      border: '#CBD5E1',
      borderStrong: '#94A3B8',
      accent: '#2563EB',
      accentHover: '#1D4ED8',
      accentInk: '#FFFFFF',
      accentText: '#1D4ED8',
      accentSoft: '#DBEAFE',
      secondary: '#0F766E',
      secondaryText: '#0F766E',
      warning: '#92400E',
      danger: '#DC2626',
      dangerText: '#B91C1C',
      focusRing: '#2563EB',
    },
  },

  /**
   * 3. Restaurant & KDS — Culinary Craft Deep Charcoal
   * Charcoal #141210 / Linen #F5EFE6 = 16.35:1 | Terracotta #D95D39 / #141210 = 4.96:1
   */
  restaurant: {
    id: 'restaurant',
    name: 'Restaurant & KDS',
    nameFa: 'رستوران و آشپزخانه (KDS)',
    tagline: 'High-legibility dark pass display with live SLA timers',
    polarity: 'dark',
    isDarkCanvas: true,
    defaultRoute: '/restaurant',
    density: 'kds',
    cardRadius: RADII_SCALE.md,
    controlRadius: RADII_SCALE.md,
    minTouchTargetPx: TOUCH_TARGETS.kdsPrimaryMinPx,
    headingFont: 'sans',
    colors: {
      canvas: '#141210',
      surface: '#1E1A17',
      surfaceMuted: '#29231F',
      surfaceElevated: '#312A24',
      chrome: '#0E0C0B',
      chromeInk: '#F5EFE6',
      ink: '#F5EFE6',
      inkMuted: '#B8ADA0',
      border: '#3A322B',
      borderStrong: '#52473D',
      accent: '#D95D39',
      accentHover: '#E06A47',
      accentInk: '#141210',
      accentText: '#E06A47',
      accentSoft: '#3B2019',
      secondary: '#6BB07D',
      secondaryText: '#6BB07D',
      warning: '#F2B84B',
      danger: '#B84524',
      dangerText: '#F87171',
      focusRing: '#E06A47',
    },
  },

  /**
   * 4. Laundry & Valet — Crisp Porcelain & Cerulean Teal
   * Porcelain #F8FAFC / Slate #0F172A = 17.06:1 | Teal #0F766E / White = 5.47:1
   */
  laundry: {
    id: 'laundry',
    name: 'Laundry & Valet',
    nameFa: 'لاندری و خشک‌شویی',
    tagline: 'Crisp clinical garment care with 9-stage timeline clarity',
    polarity: 'light',
    isDarkCanvas: false,
    defaultRoute: '/laundry',
    density: 'comfortable',
    cardRadius: RADII_SCALE.md,
    controlRadius: RADII_SCALE.sm,
    minTouchTargetPx: TOUCH_TARGETS.mobileMinPx,
    headingFont: 'sans',
    colors: {
      canvas: '#F8FAFC',
      surface: '#FFFFFF',
      surfaceMuted: '#F0FDFA',
      surfaceElevated: '#FFFFFF',
      chrome: '#FFFFFF',
      chromeInk: '#0F172A',
      ink: '#0F172A',
      inkMuted: '#475569',
      border: '#E2E8F0',
      borderStrong: '#CBD5E1',
      accent: '#0F766E',
      accentHover: '#115E59',
      accentInk: '#FFFFFF',
      accentText: '#0F766E',
      accentSoft: '#CCFBF1',
      secondary: '#0369A1',
      secondaryText: '#0369A1',
      warning: '#92400E',
      danger: '#DC2626',
      dangerText: '#B91C1C',
      focusRing: '#0F766E',
    },
  },

  /**
   * 5. Housekeeping — Calm Linen & Botanical Sage
   * Linen #F6F7F4 / Ink #1F2921 = 13.98:1 | Sage #3F6248 / White = 6.88:1
   */
  housekeeping: {
    id: 'housekeeping',
    name: 'Housekeeping',
    nameFa: 'خانه‌داری',
    tagline: 'Botanical calm with crisp floor checklists and readiness states',
    polarity: 'light',
    isDarkCanvas: false,
    defaultRoute: '/housekeeping',
    density: 'comfortable',
    cardRadius: RADII_SCALE.lg,
    controlRadius: RADII_SCALE.md,
    minTouchTargetPx: TOUCH_TARGETS.mobileMinPx,
    headingFont: 'sans',
    colors: {
      canvas: '#F6F7F4',
      surface: '#FFFFFF',
      surfaceMuted: '#ECEFE9',
      surfaceElevated: '#FFFFFF',
      chrome: '#FFFFFF',
      chromeInk: '#1F2921',
      ink: '#1F2921',
      inkMuted: '#5C584E',
      border: '#DCE1D8',
      borderStrong: '#BFC8B8',
      accent: '#3F6248',
      accentHover: '#314E39',
      accentInk: '#FFFFFF',
      accentText: '#3F6248',
      accentSoft: '#E3ECE5',
      secondary: '#5C584E',
      secondaryText: '#5C584E',
      warning: '#92400E',
      danger: '#B91C1C',
      dangerText: '#991B1B',
      focusRing: '#3F6248',
    },
  },

  /**
   * 6. Maintenance & Engineering — Industrial Graphite & Safety Amber
   * Header #18181B / #FAFAFA = 16.97:1 | Amber #D97706 / #18181B = 5.56:1 | Crimson #B91C1C on #F4F4F5 = 5.89:1
   */
  maintenance: {
    id: 'maintenance',
    name: 'Maintenance & Engineering',
    nameFa: 'تأسیسات و مهندسی',
    tagline: 'Industrial dispatch board for rapid escalation and OOO locks',
    polarity: 'hybrid',
    isDarkCanvas: false,
    defaultRoute: '/maintenance',
    density: 'balanced',
    cardRadius: RADII_SCALE.sm,
    controlRadius: RADII_SCALE.sm,
    minTouchTargetPx: TOUCH_TARGETS.mobileMinPx,
    headingFont: 'sans',
    colors: {
      canvas: '#F4F4F5',
      surface: '#FFFFFF',
      surfaceMuted: '#E4E4E7',
      surfaceElevated: '#FFFFFF',
      chrome: '#18181B',
      chromeInk: '#FAFAFA',
      ink: '#18181B',
      inkMuted: '#52525B',
      border: '#D4D4D8',
      borderStrong: '#A1A1AA',
      accent: '#D97706',
      accentHover: '#B45309',
      accentInk: '#18181B',
      accentText: '#B45309',
      accentSoft: '#FEF3C7',
      secondary: '#52525B',
      secondaryText: '#3F3F46',
      warning: '#B45309',
      danger: '#DC2626',
      dangerText: '#B91C1C',
      focusRing: '#B45309',
    },
  },

  /**
   * 7. Management Executive BI — Obsidian & Burnished Gold
   * Obsidian #0B0E14 / #F4F1EA = 17.12:1 | Gold #D4AF6A / #0B0E14 = 9.33:1
   */
  management: {
    id: 'management',
    name: 'Management Executive BI',
    nameFa: 'داشبورد مدیریت کل',
    tagline: 'Boardroom obsidian intelligence for RevPAR, ADR & SLA command',
    polarity: 'dark',
    isDarkCanvas: true,
    defaultRoute: '/management',
    density: 'comfortable',
    cardRadius: RADII_SCALE.lg,
    controlRadius: RADII_SCALE.md,
    minTouchTargetPx: 36,
    headingFont: 'display',
    colors: {
      canvas: '#0B0E14',
      surface: '#131822',
      surfaceMuted: '#1A2130',
      surfaceElevated: '#1C2432',
      chrome: '#080A0F',
      chromeInk: '#F4F1EA',
      ink: '#F4F1EA',
      inkMuted: '#9EA7B8',
      border: '#242C3D',
      borderStrong: '#344057',
      accent: '#D4AF6A',
      accentHover: '#E0C082',
      accentInk: '#0B0E14',
      accentText: '#D4AF6A',
      accentSoft: '#2A251B',
      secondary: '#34D399',
      secondaryText: '#34D399',
      warning: '#FBBF24',
      danger: '#E11D48',
      dangerText: '#FB7185',
      focusRing: '#D4AF6A',
    },
  },

  /**
   * 8. System Administration — Technical Zinc & Indigo
   * White #FFFFFF / Zinc #18181B = 17.72:1 | Indigo #4F46E5 / White = 6.29:1
   */
  admin: {
    id: 'admin',
    name: 'System Administration',
    nameFa: 'مدیریت سیستم و امنیت',
    tagline: 'Technical zinc console for RBAC governance and immutable audit trails',
    polarity: 'light',
    isDarkCanvas: false,
    defaultRoute: '/admin',
    density: 'compact',
    cardRadius: RADII_SCALE.sm,
    controlRadius: RADII_SCALE.sm,
    minTouchTargetPx: 32,
    headingFont: 'sans',
    colors: {
      canvas: '#FFFFFF',
      surface: '#F4F4F5',
      surfaceMuted: '#FAFAFA',
      surfaceElevated: '#FFFFFF',
      chrome: '#FAFAFA',
      chromeInk: '#18181B',
      ink: '#18181B',
      inkMuted: '#52525B',
      border: '#E4E4E7',
      borderStrong: '#D4D4D8',
      accent: '#4F46E5',
      accentHover: '#4338CA',
      accentInk: '#FFFFFF',
      accentText: '#4338CA',
      accentSoft: '#EEF2FF',
      secondary: '#0F766E',
      secondaryText: '#0F766E',
      warning: '#B45309',
      danger: '#DC2626',
      dangerText: '#B91C1C',
      focusRing: '#4F46E5',
    },
  },
};

export const ROLE_TO_DEPARTMENT_THEME: Record<RoleCode, DepartmentThemeId> = {
  [RoleCode.GUEST]: 'guest',
  [RoleCode.RECEPTIONIST]: 'reception',
  [RoleCode.RESTAURANT_MANAGER]: 'restaurant',
  [RoleCode.KITCHEN_STAFF]: 'restaurant',
  [RoleCode.LAUNDRY_MANAGER]: 'laundry',
  [RoleCode.LAUNDRY_STAFF]: 'laundry',
  [RoleCode.HOUSEKEEPING_MANAGER]: 'housekeeping',
  [RoleCode.HOUSEKEEPING_STAFF]: 'housekeeping',
  [RoleCode.MAINTENANCE_STAFF]: 'maintenance',
  [RoleCode.HOTEL_MANAGER]: 'management',
  [RoleCode.SYSTEM_ADMIN]: 'admin',
};

/* -------------------------------------------------------------------------- */
/*  Semantic Status Badge Styles (WCAG 2.2 AA Light + Dark)                   */
/* -------------------------------------------------------------------------- */

export interface BadgeTone {
  bg: string;
  fg: string;
  border: string;
  dot: string;
}

export interface StatusBadgeDefinition {
  labelEn: string;
  labelFa: string;
  icon: string; // Lucide icon identifier
  light: BadgeTone;
  dark: BadgeTone;
}

const TONE = {
  slate: {
    light: { bg: '#E2E8F0', fg: '#334155', border: '#CBD5E1', dot: '#64748B' },
    dark: { bg: '#1E293B', fg: '#CBD5E1', border: '#334155', dot: '#94A3B8' },
  },
  blue: {
    light: { bg: '#DBEAFE', fg: '#1E40AF', border: '#BFDBFE', dot: '#2563EB' },
    dark: { bg: '#172554', fg: '#93C5FD', border: '#1D4ED8', dot: '#60A5FA' },
  },
  violet: {
    light: { bg: '#EDE9FE', fg: '#5B21B6', border: '#DDD6FE', dot: '#7C3AED' },
    dark: { bg: '#2E1065', fg: '#C4B5FD', border: '#6D28D9', dot: '#A78BFA' },
  },
  teal: {
    light: { bg: '#CCFBF1', fg: '#115E59', border: '#99F6E4', dot: '#0F766E' },
    dark: { bg: '#042F2E', fg: '#5EEAD4', border: '#0F766E', dot: '#2DD4BF' },
  },
  green: {
    light: { bg: '#DCFCE7', fg: '#166534', border: '#BBF7D0', dot: '#16A34A' },
    dark: { bg: '#052E16', fg: '#86EFAC', border: '#15803D', dot: '#4ADE80' },
  },
  amber: {
    light: { bg: '#FEF3C7', fg: '#92400E', border: '#FDE68A', dot: '#D97706' },
    dark: { bg: '#3B2506', fg: '#FCD34D', border: '#B45309', dot: '#FBBF24' },
  },
  rose: {
    light: { bg: '#FFE4E6', fg: '#9F1239', border: '#FECDD3', dot: '#E11D48' },
    dark: { bg: '#3B0A19', fg: '#FDA4AF', border: '#BE123C', dot: '#FB7185' },
  },
  red: {
    light: { bg: '#FEE2E2', fg: '#991B1B', border: '#FECACA', dot: '#DC2626' },
    dark: { bg: '#3B0A0A', fg: '#FCA5A5', border: '#B91C1C', dot: '#F87171' },
  },
  gold: {
    light: { bg: '#F4ECDC', fg: '#785A21', border: '#E2D0AB', dot: '#B8924A' },
    dark: { bg: '#2A251B', fg: '#E6CA8E', border: '#8A6A2F', dot: '#D4AF6A' },
  },
} as const satisfies Record<string, { light: BadgeTone; dark: BadgeTone }>;

export const STATUS_BADGE_STYLES = {
  occupancy: {
    [OccupancyStatus.VACANT]: {
      labelEn: 'Vacant',
      labelFa: 'خالی',
      icon: 'DoorOpen',
      ...TONE.slate,
    },
    [OccupancyStatus.OCCUPIED]: {
      labelEn: 'Occupied',
      labelFa: 'اشغال',
      icon: 'UserCheck',
      ...TONE.blue,
    },
    [OccupancyStatus.RESERVED_ARRIVAL]: {
      labelEn: 'Arrival',
      labelFa: 'ورود امروز',
      icon: 'CalendarCheck',
      ...TONE.violet,
    },
    [OccupancyStatus.DUE_OUT]: {
      labelEn: 'Due Out',
      labelFa: 'خروج امروز',
      icon: 'LogOut',
      ...TONE.amber,
    },
  } satisfies Record<OccupancyStatus, StatusBadgeDefinition>,

  housekeeping: {
    [HousekeepingStatus.READY]: {
      labelEn: 'Ready',
      labelFa: 'آماده تحویل',
      icon: 'BadgeCheck',
      ...TONE.green,
    },
    [HousekeepingStatus.INSPECTED]: {
      labelEn: 'Inspected',
      labelFa: 'بازرسی شده',
      icon: 'ShieldCheck',
      ...TONE.green,
    },
    [HousekeepingStatus.CLEAN]: {
      labelEn: 'Clean',
      labelFa: 'تمیز',
      icon: 'Sparkles',
      ...TONE.teal,
    },
    [HousekeepingStatus.CLEANING]: {
      labelEn: 'Cleaning',
      labelFa: 'در حال نظافت',
      icon: 'Loader',
      ...TONE.blue,
    },
    [HousekeepingStatus.DIRTY]: {
      labelEn: 'Dirty',
      labelFa: 'نیازمند نظافت',
      icon: 'Brush',
      ...TONE.amber,
    },
    [HousekeepingStatus.DO_NOT_DISTURB]: {
      labelEn: 'Do Not Disturb',
      labelFa: 'مزاحم نشوید',
      icon: 'BellOff',
      ...TONE.rose,
    },
    [HousekeepingStatus.OUT_OF_SERVICE]: {
      labelEn: 'Out of Service',
      labelFa: 'خارج از سرویس',
      icon: 'Ban',
      ...TONE.slate,
    },
  } satisfies Record<HousekeepingStatus, StatusBadgeDefinition>,

  maintenance: {
    [MaintenanceStatus.OPERATIONAL]: {
      labelEn: 'Operational',
      labelFa: 'فعال',
      icon: 'CheckCircle2',
      ...TONE.green,
    },
    [MaintenanceStatus.MAINTENANCE_REQUIRED]: {
      labelEn: 'Maint. Required',
      labelFa: 'نیاز به تعمیر',
      icon: 'Wrench',
      ...TONE.amber,
    },
    [MaintenanceStatus.OUT_OF_ORDER]: {
      labelEn: 'Out of Order',
      labelFa: 'خارج از رده (OOO)',
      icon: 'AlertTriangle',
      ...TONE.red,
    },
  } satisfies Record<MaintenanceStatus, StatusBadgeDefinition>,

  restaurantOrder: {
    [RestaurantOrderStatus.NEW]: {
      labelEn: 'New',
      labelFa: 'جدید',
      icon: 'BellRing',
      ...TONE.gold,
    },
    [RestaurantOrderStatus.ACCEPTED]: {
      labelEn: 'Accepted',
      labelFa: 'تأیید شده',
      icon: 'ClipboardCheck',
      ...TONE.blue,
    },
    [RestaurantOrderStatus.PREPARING]: {
      labelEn: 'Preparing',
      labelFa: 'در حال پخت',
      icon: 'Flame',
      ...TONE.amber,
    },
    [RestaurantOrderStatus.READY]: {
      labelEn: 'Ready',
      labelFa: 'آماده سرو',
      icon: 'UtensilsCrossed',
      ...TONE.green,
    },
    [RestaurantOrderStatus.DELIVERED]: {
      labelEn: 'Delivered',
      labelFa: 'تحویل شده',
      icon: 'CheckCheck',
      ...TONE.slate,
    },
    [RestaurantOrderStatus.CANCELLED]: {
      labelEn: 'Cancelled',
      labelFa: 'لغو شده',
      icon: 'XCircle',
      ...TONE.red,
    },
  } satisfies Record<RestaurantOrderStatus, StatusBadgeDefinition>,

  laundryOrder: {
    [LaundryOrderStatus.NEW]: {
      labelEn: 'New',
      labelFa: 'ثبت شده',
      icon: 'PlusCircle',
      ...TONE.slate,
    },
    [LaundryOrderStatus.PICKUP_SCHEDULED]: {
      labelEn: 'Pickup Scheduled',
      labelFa: 'زمان‌بندی تحویل',
      icon: 'Clock',
      ...TONE.violet,
    },
    [LaundryOrderStatus.COLLECTED]: {
      labelEn: 'Collected',
      labelFa: 'دریافت از اتاق',
      icon: 'ShoppingBag',
      ...TONE.blue,
    },
    [LaundryOrderStatus.WASHING]: {
      labelEn: 'Washing',
      labelFa: 'شستشو',
      icon: 'Waves',
      ...TONE.teal,
    },
    [LaundryOrderStatus.DRYING]: {
      labelEn: 'Drying',
      labelFa: 'خشک‌کردن',
      icon: 'Wind',
      ...TONE.teal,
    },
    [LaundryOrderStatus.IRONING]: {
      labelEn: 'Ironing',
      labelFa: 'اتوکشی',
      icon: 'Sparkles',
      ...TONE.amber,
    },
    [LaundryOrderStatus.QUALITY_CHECK]: {
      labelEn: 'Quality Check',
      labelFa: 'کنترل کیفیت',
      icon: 'SearchCheck',
      ...TONE.violet,
    },
    [LaundryOrderStatus.READY]: {
      labelEn: 'Ready',
      labelFa: 'آماده ارسال',
      icon: 'Shirt',
      ...TONE.green,
    },
    [LaundryOrderStatus.DELIVERED]: {
      labelEn: 'Delivered',
      labelFa: 'تحویل به اتاق',
      icon: 'CheckCheck',
      ...TONE.slate,
    },
    [LaundryOrderStatus.CANCELLED]: {
      labelEn: 'Cancelled',
      labelFa: 'لغو شده',
      icon: 'XCircle',
      ...TONE.red,
    },
  } satisfies Record<LaundryOrderStatus, StatusBadgeDefinition>,

  housekeepingTask: {
    [HousekeepingTaskStatus.PENDING]: {
      labelEn: 'Pending',
      labelFa: 'در انتظار',
      icon: 'Clock',
      ...TONE.amber,
    },
    [HousekeepingTaskStatus.ASSIGNED]: {
      labelEn: 'Assigned',
      labelFa: 'تخصیص یافته',
      icon: 'UserPlus',
      ...TONE.blue,
    },
    [HousekeepingTaskStatus.IN_PROGRESS]: {
      labelEn: 'In Progress',
      labelFa: 'در حال انجام',
      icon: 'Loader',
      ...TONE.teal,
    },
    [HousekeepingTaskStatus.COMPLETED]: {
      labelEn: 'Completed',
      labelFa: 'تکمیل شده',
      icon: 'CheckCircle2',
      ...TONE.green,
    },
    [HousekeepingTaskStatus.INSPECTED]: {
      labelEn: 'Inspected',
      labelFa: 'تأیید نهایی',
      icon: 'ShieldCheck',
      ...TONE.green,
    },
    [HousekeepingTaskStatus.CANCELLED]: {
      labelEn: 'Cancelled',
      labelFa: 'لغو شده',
      icon: 'XCircle',
      ...TONE.slate,
    },
  } satisfies Record<HousekeepingTaskStatus, StatusBadgeDefinition>,

  maintenanceTicket: {
    [MaintenanceTicketStatus.NEW]: {
      labelEn: 'New',
      labelFa: 'جدید',
      icon: 'AlertCircle',
      ...TONE.rose,
    },
    [MaintenanceTicketStatus.ASSIGNED]: {
      labelEn: 'Assigned',
      labelFa: 'ارجاع شده',
      icon: 'UserCheck',
      ...TONE.blue,
    },
    [MaintenanceTicketStatus.IN_PROGRESS]: {
      labelEn: 'In Progress',
      labelFa: 'در حال تعمیر',
      icon: 'Wrench',
      ...TONE.amber,
    },
    [MaintenanceTicketStatus.WAITING_PARTS]: {
      labelEn: 'Waiting Parts',
      labelFa: 'انتظار قطعه',
      icon: 'Package',
      ...TONE.violet,
    },
    [MaintenanceTicketStatus.COMPLETED]: {
      labelEn: 'Completed',
      labelFa: 'تکمیل شده',
      icon: 'CheckCircle2',
      ...TONE.teal,
    },
    [MaintenanceTicketStatus.VERIFIED]: {
      labelEn: 'Verified',
      labelFa: 'تأیید فنی',
      icon: 'ShieldCheck',
      ...TONE.green,
    },
    [MaintenanceTicketStatus.CLOSED]: {
      labelEn: 'Closed',
      labelFa: 'بسته شده',
      icon: 'Archive',
      ...TONE.slate,
    },
  } satisfies Record<MaintenanceTicketStatus, StatusBadgeDefinition>,

  priority: {
    [PriorityLevel.LOW]: {
      labelEn: 'Low',
      labelFa: 'کم',
      icon: 'ArrowDown',
      ...TONE.slate,
    },
    [PriorityLevel.MEDIUM]: {
      labelEn: 'Medium',
      labelFa: 'متوسط',
      icon: 'Minus',
      ...TONE.blue,
    },
    [PriorityLevel.HIGH]: {
      labelEn: 'High',
      labelFa: 'بالا',
      icon: 'ArrowUp',
      ...TONE.amber,
    },
    [PriorityLevel.URGENT]: {
      labelEn: 'Urgent',
      labelFa: 'فوری',
      icon: 'AlertTriangle',
      ...TONE.red,
    },
  } satisfies Record<PriorityLevel, StatusBadgeDefinition>,

  folioEntry: {
    [FolioEntryStatus.PENDING]: {
      labelEn: 'Pending',
      labelFa: 'معلق',
      icon: 'Clock',
      ...TONE.amber,
    },
    [FolioEntryStatus.POSTED]: {
      labelEn: 'Posted',
      labelFa: 'ثبت قطعی',
      icon: 'CheckCircle2',
      ...TONE.green,
    },
    [FolioEntryStatus.VOIDED]: {
      labelEn: 'Voided',
      labelFa: 'باطل شده',
      icon: 'Ban',
      ...TONE.slate,
    },
  } satisfies Record<FolioEntryStatus, StatusBadgeDefinition>,

  reservation: {
    [ReservationStatus.CONFIRMED]: {
      labelEn: 'Confirmed',
      labelFa: 'قطعی',
      icon: 'CalendarCheck',
      ...TONE.blue,
    },
    [ReservationStatus.CHECKED_IN]: {
      labelEn: 'Checked In',
      labelFa: 'مقیم',
      icon: 'KeyRound',
      ...TONE.green,
    },
    [ReservationStatus.CHECKED_OUT]: {
      labelEn: 'Checked Out',
      labelFa: 'تسویه شده',
      icon: 'LogOut',
      ...TONE.slate,
    },
    [ReservationStatus.CANCELLED]: {
      labelEn: 'Cancelled',
      labelFa: 'لغو شده',
      icon: 'XCircle',
      ...TONE.red,
    },
    [ReservationStatus.NO_SHOW]: {
      labelEn: 'No-Show',
      labelFa: 'عدم حضور',
      icon: 'UserX',
      ...TONE.rose,
    },
  } satisfies Record<ReservationStatus, StatusBadgeDefinition>,

  extension: {
    [ExtensionStatus.PENDING]: {
      labelEn: 'Pending Review',
      labelFa: 'در انتظار بررسی',
      icon: 'Clock',
      ...TONE.amber,
    },
    [ExtensionStatus.APPROVED]: {
      labelEn: 'Approved',
      labelFa: 'تأیید شده',
      icon: 'CheckCircle2',
      ...TONE.green,
    },
    [ExtensionStatus.REJECTED]: {
      labelEn: 'Rejected',
      labelFa: 'رد شده',
      icon: 'XCircle',
      ...TONE.red,
    },
  } satisfies Record<ExtensionStatus, StatusBadgeDefinition>,

  stay: {
    [StayStatus.ACTIVE]: {
      labelEn: 'Active Stay',
      labelFa: 'اقامت فعال',
      icon: 'KeyRound',
      ...TONE.green,
    },
    [StayStatus.CHECKED_OUT]: {
      labelEn: 'Checked Out',
      labelFa: 'پایان اقامت',
      icon: 'LogOut',
      ...TONE.slate,
    },
  } satisfies Record<StayStatus, StatusBadgeDefinition>,
} as const;

export type StatusCategory = keyof typeof STATUS_BADGE_STYLES;

/* -------------------------------------------------------------------------- */
/*  Motion System (Framer Motion Presets)                                     */
/* -------------------------------------------------------------------------- */

const LUXURY_EASE = [0.22, 1, 0.36, 1] as const;
const COUNTER_EASE = [0.16, 1, 0.3, 1] as const;

export const MOTION_PRESETS = {
  pageTransition: {
    initial: { opacity: 0, y: 8 },
    animate: { opacity: 1, y: 0 },
    exit: { opacity: 0, y: -4 },
    transition: { duration: 0.28, ease: LUXURY_EASE },
    reducedTransition: { duration: 0.12 },
  },
  cardStagger: {
    container: {
      hidden: { opacity: 0 },
      show: {
        opacity: 1,
        transition: { staggerChildren: 0.04, delayChildren: 0.02 },
      },
    },
    item: {
      hidden: { opacity: 0, y: 10 },
      show: {
        opacity: 1,
        y: 0,
        transition: { duration: 0.26, ease: LUXURY_EASE },
      },
    },
  },
  springSnappy: {
    type: 'spring' as const,
    stiffness: 420,
    damping: 34,
    mass: 0.8,
  },
  springDrawer: {
    type: 'spring' as const,
    stiffness: 340,
    damping: 36,
    mass: 0.9,
  },
  springModal: {
    type: 'spring' as const,
    stiffness: 380,
    damping: 32,
    mass: 0.85,
  },
  livePulse: {
    animate: {
      scale: [1, 1.65, 1],
      opacity: [0.65, 0, 0.65],
    },
    transition: {
      duration: 2,
      repeat: Infinity,
      ease: 'easeInOut' as const,
    },
  },
  skeletonShimmer: {
    durationSeconds: 1.5,
    timingFunction: 'linear',
  },
  counterRoll: {
    duration: 0.65,
    ease: COUNTER_EASE,
  },
} as const;

/* -------------------------------------------------------------------------- */
/*  Typed Helpers                                                             */
/* -------------------------------------------------------------------------- */

export function getDepartmentTheme(themeId: DepartmentThemeId): DepartmentTheme {
  return DEPARTMENT_THEMES[themeId];
}

export function getRoleTheme(role: RoleCode): DepartmentTheme {
  return DEPARTMENT_THEMES[ROLE_TO_DEPARTMENT_THEME[role]];
}

export function isDarkDepartmentTheme(themeId: DepartmentThemeId): boolean {
  return DEPARTMENT_THEMES[themeId].isDarkCanvas;
}

/**
 * Generates CSS custom properties for binding onto a portal root element
 * (`style={getDepartmentCssVars('restaurant')}`).
 */
export function getDepartmentCssVars(themeId: DepartmentThemeId): Record<string, string> {
  const theme = DEPARTMENT_THEMES[themeId];
  const { colors } = theme;
  return {
    '--ds-canvas': colors.canvas,
    '--ds-surface': colors.surface,
    '--ds-surface-muted': colors.surfaceMuted,
    '--ds-surface-elevated': colors.surfaceElevated,
    '--ds-chrome': colors.chrome,
    '--ds-chrome-ink': colors.chromeInk,
    '--ds-ink': colors.ink,
    '--ds-ink-muted': colors.inkMuted,
    '--ds-border': colors.border,
    '--ds-border-strong': colors.borderStrong,
    '--ds-accent': colors.accent,
    '--ds-accent-hover': colors.accentHover,
    '--ds-accent-ink': colors.accentInk,
    '--ds-accent-text': colors.accentText,
    '--ds-accent-soft': colors.accentSoft,
    '--ds-secondary': colors.secondary,
    '--ds-secondary-text': colors.secondaryText,
    '--ds-warning': colors.warning,
    '--ds-danger': colors.danger,
    '--ds-danger-text': colors.dangerText,
    '--ds-focus-ring': colors.focusRing,
    '--ds-radius-card': theme.cardRadius,
    '--ds-radius-control': theme.controlRadius,
    '--ds-touch-min': `${theme.minTouchTargetPx}px`,
    '--ds-font-heading': FONT_FAMILIES[theme.headingFont],
    '--ds-font-sans': FONT_FAMILIES.sans,
    '--ds-font-mono': FONT_FAMILIES.mono,
  };
}

/**
 * Returns the localized badge label, Lucide icon name, and WCAG 2.2 AA colors
 * calibrated for either light or dark portal canvases.
 */
export function getStatusBadgeStyle<C extends StatusCategory>(
  category: C,
  status: keyof (typeof STATUS_BADGE_STYLES)[C] | string,
  options?: { isDark?: boolean; locale?: 'en' | 'fa' },
): BadgeTone & { label: string; icon: string } {
  const group = STATUS_BADGE_STYLES[category] as Record<string, StatusBadgeDefinition>;
  const def = group[String(status)];
  const isDark = options?.isDark ?? false;
  const locale = options?.locale ?? 'en';

  if (!def) {
    const fallbackTone = isDark ? TONE.slate.dark : TONE.slate.light;
    return {
      ...fallbackTone,
      label: String(status).replace(/_/g, ' '),
      icon: 'Circle',
    };
  }

  const tone = isDark ? def.dark : def.light;
  return {
    ...tone,
    label: locale === 'fa' ? def.labelFa : def.labelEn,
    icon: def.icon,
  };
}

/**
 * Returns a Framer Motion transition honoring `prefers-reduced-motion`.
 */
export function getMotionTransition(
  preset: 'pageTransition' | 'springSnappy' | 'springDrawer' | 'springModal',
  shouldReduceMotion: boolean | null,
) {
  if (shouldReduceMotion) {
    return { duration: 0.12 };
  }
  if (preset === 'pageTransition') {
    return MOTION_PRESETS.pageTransition.transition;
  }
  return MOTION_PRESETS[preset];
}

/**
 * Utility class string for crisp tabular numerals (room numbers, money, timers).
 */
export const TABULAR_MONO_CLASS = 'font-mono tabular-nums [direction:ltr] [unicode-bidi:isolate]';
