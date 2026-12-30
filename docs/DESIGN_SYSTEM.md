# Aurelia Hotel OS — Design System & Brand Architecture

> **Brand Identity:** *Aurelia Grand Hotel & Residences* — Editorial quiet luxury meets crisp Swiss operational precision.
> **Version:** 1.0.0 · **Stack:** React 19 + Tailwind CSS v4 + Framer Motion + `@hotel-os/shared`
> **Token Source of Truth:** [`apps/web/src/design-system/tokens.ts`](../apps/web/src/design-system/tokens.ts)

---

## 1. Design Philosophy

Aurelia Hotel OS serves **two fundamentally different environments** inside one unified platform for a 300-room flagship property:

1. **Guest-Facing Sanctuary** — Warm, unhurried, editorial quiet luxury reminiscent of Aman, Rosewood, and The Connaught. Generous whitespace, serif display typography, alabaster surfaces, champagne brass accents, and tactile 44px+ in-room tablet controls.
2. **Department Operational Consoles** — Purpose-built Swiss instrumentation tailored to the physical lighting, distance, urgency, and cognitive load of each department. A chef standing 1.5 meters from a dark Kitchen Display System (KDS) in steam and warm pass light needs high-contrast charcoal and ember typography; a front-desk agent managing 300 rooms simultaneously needs cool slate clarity and dual-axis status matrices; a General Manager reviewing RevPAR and ADR needs obsidian boardroom restraint.

**Anti-Generic Rule:** Never reuse one identical admin shell with a swapped accent color. Every one of the **8 department portals** has a distinct surface polarity (light vs. dark), typographic balance, border/elevation grammar, density profile, and signature visual component — while sharing one unified spacing grid, logical RTL architecture, status semantics, and motion language.

### Core Principles
- **Quiet Hierarchy Over Visual Noise:** Use whitespace, weight, scale, and hairlines before heavy drop shadows or nested cards.
- **Data Integrity at a Glance:** All room numbers, ticket codes, folio amounts, ADR/RevPAR KPIs, and SLA timers render in `JetBrains Mono` with `font-variant-numeric: tabular-nums`.
- **Dual-Axis Precision:** Never collapse Occupancy (`VACANT`/`OCCUPIED`), Housekeeping (`DIRTY`/`CLEAN`/`INSPECTED`), and Maintenance (`OPERATIONAL`/`OUT_OF_ORDER`) into a single status chip.
- **Bilingual Native (EN / FA):** English (`ltr`) and Persian/Farsi (`rtl`) are equal first-class layouts using logical CSS properties and `Vazirmatn` glyph metrics.
- **Calm, Physical Motion:** Transitions confirm spatial continuity and live state changes (Socket.IO updates), never decorate. Fully respects `prefers-reduced-motion`.

---

## 2. Typography System

### Font Families

| Token | Font Stack | Role & Usage | OpenType / CSS Features |
|---|---|---|---|
| `--font-display` | `'Cormorant Garamond', 'Vazirmatn', Georgia, serif` | Editorial headings, Guest Portal greetings, luxury suite names, Executive BI masthead | `font-optical-sizing: auto`, tight tracking (`-0.02em`) on headings >= 28px |
| `--font-sans` | `'Plus Jakarta Sans', 'Vazirmatn', system-ui, -apple-system, sans-serif` | Primary UI copy, navigation, buttons, forms, table cells, operational labels | Default proportional numerals in prose |
| `--font-mono` | `'JetBrains Mono', 'Vazirmatn', ui-monospace, SFMono-Regular, monospace` | Room numbers (`1208`), ticket codes (`MNT-4091`), currency (`$148.50`), SLA timers (`04:12`), audit hashes, API IDs | `font-variant-numeric: tabular-nums lining-nums` |
| `--font-fa` | `'Vazirmatn', 'Plus Jakarta Sans', system-ui, sans-serif` | Forced Persian/Farsi parity when `dir="rtl"` (`lang="fa"`) | `font-feature-settings: "ss01"` (Persian numerals when localized) |

> **Persian (`dir="rtl"`) Typography Rule:** `Cormorant Garamond` does not contain Arabic/Persian glyphs. When `html[lang="fa"]` is active, display headings automatically resolve to `Vazirmatn` with `font-weight: 600–700`, `letter-spacing: 0` (never negative tracking on connected Arabic scripts!), and `line-height` increased by `+0.1` to preserve diacritics and descenders.

### Type Scale (Fluid & Crisp)

| Step | Size (rem / px) | Line Height | Weight | Letter Spacing | Typical Use |
|---|---|---|---|---|---|
| `display-xl` | `3.00rem / 48px` | `1.08` | `500` | `-0.025em` | Guest Portal welcome hero, Login editorial lockup |
| `display-lg` | `2.25rem / 36px` | `1.12` | `500` | `-0.02em` | Portal masthead, Suite 1208 title, BI hero KPI |
| `heading-lg` | `1.75rem / 28px` | `1.20` | `600` | `-0.015em` | Section headers, KDS ticket room number |
| `heading-md` | `1.375rem / 22px` | `1.25` | `600` | `-0.01em` | Card titles, Drawer/Modal titles |
| `heading-sm` | `1.125rem / 18px` | `1.35` | `600` | `-0.005em` | Panel headers, Table group headers |
| `body-lg` | `1.00rem / 16px` | `1.55` | `400` | `0em` | Guest Portal body, tablet descriptions, KDS dish notes |
| `body-md` | `0.875rem / 14px` | `1.50` | `400` | `0em` | Standard operational UI, inputs, table rows |
| `body-sm` | `0.8125rem / 13px` | `1.45` | `500` | `0.005em` | Secondary metadata, drawer sub-labels |
| `label-xs` | `0.75rem / 12px` | `1.33` | `600` | `0.06em` (EN uppercase only) | Status badges, table column headers, eyebrow tags |
| `mono-kpi` | `1.75rem / 28px` | `1.15` | `600` | `-0.02em` | Monetary totals, Occupancy %, SLA countdowns |
| `mono-code` | `0.8125rem / 13px` | `1.40` | `500` | `0.02em` | Ticket IDs, room tags, folio reference numbers |

*Minimum legible font size:* **12px** across desktop operations, **14px** for guest body copy, and **15px–16px** for KDS active item lines read from arm's length.

---

## 3. Shared Foundation Tokens

### Spacing Scale (4px Base Grid)

All layout gaps, padding, margins, and icon clearances strictly adhere to the 4px harmonic scale:

| Token | Value | Use Case |
|---|---|---|
| `space-0` | `0px` | Reset |
| `space-0.5` | `2px` | Hairline offsets, badge internal fine-tuning |
| `space-1` | `4px` | Tight icon-to-label gap, micro dividers |
| `space-2` | `8px` | Compact pill/chip gap, tight control spacing |
| `space-3` | `12px` | Compact table cell padding, KDS line spacing |
| `space-4` | `16px` | Standard card padding (mobile/dense), input groups |
| `space-5` | `20px` | Standard drawer section spacing, toolbar gap |
| `space-6` | `24px` | Primary card padding (desktop), modal body padding |
| `space-8` | `32px` | Section separation, Guest Portal module grid gap |
| `space-10` | `40px` | Page header bottom breathing room |
| `space-12` | `48px` | Editorial Guest Portal vertical rhythm |
| `space-16` | `64px` | Hero section margins, login split-screen padding |

### Border Radii (Architectural Restraint)

Aurelia avoids overly bubbly SaaS pill-soup. Corners are sharp-yet-tactile (`6px–12px`), keeping pills strictly reserved for compact status badges and segmented filter dots.

| Token | Value | Usage |
|---|---|---|
| `radius-none` | `0px` | Full-bleed bars, sticky table headers |
| `radius-sm` | `6px` | Inputs, checkboxes, compact table buttons, KDS tags, Admin rows |
| `radius-md` | `8px` | Primary buttons, operational cards, room rack tiles, tooltips |
| `radius-lg` | `12px` | Modals, slide-over drawers, Guest editorial cards, Executive BI panels |
| `radius-xl` | `16px` | Guest Portal hero media frames ONLY |
| `radius-full` | `9999px` | Status dots, avatars, compact semantic badges, live pulse indicators |

### Elevation & Hairline System

Light portals rely primarily on crisp `1px` architectural borders (`border-color`) paired with subtle warm-tinted or slate-tinted shadows; dark portals rely on **luminance stepping** (`canvas < surface < surfaceElevated`) + crisp `1px` translucent borders instead of heavy black drop shadows.

| Token | Light Portals | Dark Portals (KDS / Executive BI) |
|---|---|---|
| `elevation-0` | `none` (flat with `1px solid border`) | `none` (luminance step only) |
| `elevation-1` | `0 1px 2px 0 rgb(15 23 42 / 0.05)` | `inset 0 1px 0 0 rgb(255 255 255 / 0.04)` |
| `elevation-2` | `0 4px 12px -2px rgb(15 23 42 / 0.08), 0 1px 3px 0 rgb(15 23 42 / 0.04)` | `0 8px 24px -4px rgb(0 0 0 / 0.45), inset 0 1px 0 0 rgb(255 255 255 / 0.06)` |
| `elevation-3` | `0 16px 40px -8px rgb(15 23 42 / 0.14), 0 4px 12px -2px rgb(15 23 42 / 0.06)` | `0 24px 56px -12px rgb(0 0 0 / 0.65), inset 0 1px 0 0 rgb(255 255 255 / 0.08)` |

### Z-Index Layers
`base (0)` → `sticky (20)` → `sidebar/nav (30)` → `demoBar (40)` → `dropdown/popover (50)` → `backdrop (60)` → `modal/drawer (70)` → `toast (80)` → `tooltip (90)`.

---

## 4. The 8 Distinct Department Visual Identities

Each portal binds a `data-theme="<id>"` attribute on its root layout shell, applying its custom surface, typography, accent, border, and density personality.

| # | Portal (`themeId`) | Route(s) | Polarity | Personality | Canvas / Surface / Ink | Primary Accent (UI / Text-Safe) | Signature Component |
|---|---|---|---|---|---|---|---|
| **1** | **Guest Portal** (`guest`) | `/guest/room/1208` | Light (Warm) | Quiet Luxury Editorial | `#FAF7F2` / `#FFFDF9` / `#1C1917` | Champagne Gold `#B8924A` (borders/buttons w/ Espresso ink) · `#8A6A2F` (text on Ivory) · Sage `#4A6150` | Full-bleed Suite 1208 Hero + Editorial Service Tiles + Folio Receipt |
| **2** | **Reception & Front Desk** (`reception`) | `/reception` | Hybrid (Navy Chrome + Light Workspace) | Precision Control Tower | `#F1F5F9` (`#0F172A` chrome) / `#FFFFFF` / `#0F172A` | Royal Cobalt `#2563EB` | 300-Room Dual-Axis Status Matrix Rack + Fast Check-In/Out Drawer |
| **3** | **Restaurant & KDS** (`restaurant`) | `/restaurant` | Dark (High-Legibility Kitchen) | Culinary Craft Pass | `#141210` / `#1E1A17` / `#F5EFE6` | Terracotta Ember `#D95D39` (buttons w/ `#141210` ink) · `#E06A47` (text on dark) · Herb `#6BB07D` · Amber `#F2B84B` | Multi-Column Live KDS Ticket Board with Color-Shifting SLA Timers |
| **4** | **Laundry & Valet** (`laundry`) | `/laundry` | Light (Crisp Clinical) | Tactile Garment Care | `#F8FAFC` / `#FFFFFF` / `#0F172A` | Fresh Teal/Cerulean `#0F766E` | 9-Stage Horizontal Garment Pipeline Stepper + Express Turnaround Tag |
| **5** | **Housekeeping** (`housekeeping`) | `/housekeeping` | Light (Organic Calm) | Botanical Linen Order | `#F6F7F4` / `#FFFFFF` / `#1F2921` | Botanical Sage `#3F6248` · Warm Taupe `#5C584E` | Floor-by-Floor Readiness Cards + Touch Inspection Checklist |
| **6** | **Maintenance & Engineering** (`maintenance`) | `/maintenance` | Hybrid (Graphite Chrome + Zinc Workspace) | Industrial Telemetry | `#F4F4F5` (`#18181B` header) / `#FFFFFF` / `#18181B` | Safety Amber `#D97706` (text `#B45309`) · Crimson Urgent `#DC2626` (text on `#F4F4F5`: `#B91C1C`) | Escalation Ticket Queue + Out-of-Order Room Lock Banner |
| **7** | **Management Executive BI** (`management`) | `/management` | Dark (Boardroom Obsidian) | Quiet Financial Authority | `#0B0E14` / `#131822` / `#F4F1EA` | Burnished Gold `#D4AF6A` · Emerald `#34D399` · Coral `#FB7185` | RevPAR/ADR Obsidian KPI Strip + Department SLA Trend Charts |
| **8** | **System Administration** (`admin`) | `/admin` | Light (Technical Minimal) | Developer-Grade Auditability | `#FFFFFF` / `#F4F4F5` / `#18181B` | Technical Indigo `#4F46E5` | Monospace Immutable Audit Log Table + RBAC Matrix Inspector |

### Detailed Palette Breakdown & Surface Behavior

#### 1. Guest Portal — Quiet Luxury Warm Ivory
- **Canvas:** `#FAF7F2` (Warm Ivory) · **Card Surface:** `#FFFDF9` (Alabaster) · **Subtle Well:** `#F2ECE1`
- **Primary Ink:** `#1C1917` (Espresso) · **Muted Ink:** `#57534E` (Stone) · **Divider:** `#E5DDD0`
- **Gold Accent:** `#B8924A` for decorative hairlines, active tab underlines, icons, and solid primary CTAs paired with `#1C1917` Espresso text. **Never** use `#B8924A` as small body text on Ivory — use `#8A6A2F`.
- **Secondary Accent:** Sage `#4A6150` (confirmed requests, complimentary amenities, spa wellness).
- **Density:** Relaxed (`24px–32px` card padding, `48px` touch targets, editorial photography ratio `16:10` / `4:3`).
- **Typography Tilt:** Heavy use of `Cormorant Garamond` for greetings and category titles; `Plus Jakarta Sans` for descriptions; `JetBrains Mono` for room `1208` and folio charges.

#### 2. Reception & Front Desk — Precision Control Slate Navy
- **Chrome (Sidebar / Top Bar):** `#0F172A` (Slate Navy) with `#F8FAFC` text · **Workspace Canvas:** `#F1F5F9` · **Card/Rack Surface:** `#FFFFFF`
- **Primary Ink:** `#0F172A` · **Muted Ink:** `#475569` · **Divider:** `#CBD5E1`
- **Accent:** Royal Cobalt `#2563EB` (`hover: #1D4ED8`)
- **Dual-Axis Room Matrix Encoding (OPERA/Mews standard):**
  - **Axis 1 — Occupancy (tile border-inline-start `4px` bar + primary badge):**
    - `VACANT`: Slate `#64748B`
    - `OCCUPIED`: Cobalt `#1E40AF`
    - `RESERVED_ARRIVAL`: Indigo `#5B21B6`
    - `DUE_OUT`: Amber `#92400E`
  - **Axis 2 — Housekeeping (compact corner dot + icon label):**
    - `READY` / `INSPECTED`: Emerald `#166534`
    - `CLEAN`: Teal `#115E59`
    - `CLEANING`: Sky `#0369A1`
    - `DIRTY`: Amber-Orange `#9A3412`
    - `DO_NOT_DISTURB`: Rose `#9F1239`
    - `OUT_OF_SERVICE`: Zinc `#3F3F46`
  - **Axis 3 — Maintenance (hazard triangle overlay, never hidden):**
    - `MAINTENANCE_REQUIRED`: Amber `#B45309`
    - `OUT_OF_ORDER`: Crimson `#B91C1C` (blocks check-in!)

#### 3. Restaurant & KDS — Culinary Craft Deep Charcoal
- **Canvas:** `#141210` (Deep Charcoal) · **Ticket Surface:** `#1E1A17` · **Elevated / Hover:** `#29231F`
- **Primary Ink:** `#F5EFE6` (Warm Linen) · **Muted Ink:** `#B8ADA0` · **Divider:** `#3A322B`
- **Primary Accent:** Terracotta Ember `#D95D39` (with `#141210` text on solid fills for AA `4.96:1`) or `#B84524` (with `#FFFFFF` text for `5.36:1`). Text links/highlights on dark canvas use `#E06A47`.
- **Semantic Pass Colors:** Herb Green `#6BB07D` (`READY`), Warm Linen `#F5EFE6` (`NEW`), Amber SLA Warning `#F2B84B` (`> 12 min`), Critical Ember `#F87171` (`> 20 min`).
- **Density:** High-legibility distance mode — `16px` item titles, `28px` mono room number, oversized `48px` action buttons (`Accept`, `Start`, `Mark Ready`, `Delivered`).

#### 4. Laundry & Valet — Crisp Porcelain & Cerulean Teal
- **Canvas:** `#F8FAFC` (Porcelain) · **Surface:** `#FFFFFF` · **Subtle Tint:** `#F0FDFA`
- **Primary Ink:** `#0F172A` · **Muted Ink:** `#475569` · **Divider:** `#E2E8F0`
- **Accent:** Fresh Teal `#0F766E` (`hover: #115E59`)
- **Timeline Clarity:** Displays the 9 canonical `LAUNDRY_STATUS_ORDER` stages (`NEW` → `PICKUP_SCHEDULED` → `COLLECTED` → `WASHING` → `DRYING` → `IRONING` → `QUALITY_CHECK` → `READY` → `DELIVERED`) with crisp directional arrows that automatically mirror in RTL.

#### 5. Housekeeping — Calm Linen & Botanical Sage
- **Canvas:** `#F6F7F4` (Calm Linen) · **Surface:** `#FFFFFF` · **Muted Well:** `#ECEFE9`
- **Primary Ink:** `#1F2921` · **Muted Ink:** `#5C584E` (Warm Taupe) · **Divider:** `#DCE1D8`
- **Accent:** Botanical Sage `#3F6248` (`hover: #314E39`)
- **Checklist Hierarchy:** Large touch-friendly checkbox rows (`44px` minimum height) separating `FULL_CLEAN`, `TURNDOWN`, `INSPECTION`, and guest amenity requests (`EXTRA_TOWELS`, `EXTRA_PILLOWS`, `BABY_COT`, etc.).

#### 6. Maintenance & Engineering — Industrial Graphite & Safety Amber
- **Header/Chrome:** `#18181B` (Industrial Graphite) · **Workspace Canvas:** `#F4F4F5` · **Card Surface:** `#FFFFFF`
- **Primary Ink:** `#18181B` · **Muted Ink:** `#52525B` · **Divider:** `#D4D4D8`
- **Accents:** Safety Amber `#D97706` (text on `#F4F4F5`: `#B45309`; solid button ink: `#18181B`) and Crimson Urgent `#DC2626` (solid button ink: `#FFFFFF`; text on `#F4F4F5`: `#B91C1C`).
- **Priority Escalation Band:** Tickets with `URGENT` priority display a `4px` `border-inline-start` Crimson bar and a persistent badge indicating whether the room is `OUT_OF_ORDER`.

#### 7. Management Executive BI — Obsidian & Burnished Gold
- **Canvas:** `#0B0E14` (Obsidian) · **Panel Surface:** `#131822` · **Elevated Tooltip/Modal:** `#1C2432`
- **Primary Ink:** `#F4F1EA` · **Muted Ink:** `#9EA7B8` · **Divider:** `#242C3D`
- **Accents:** Burnished Gold `#D4AF6A` (primary brand KPIs, active trend series, primary button w/ `#0B0E14` ink), Emerald `#34D399` (positive variance), Coral `#FB7185` (negative variance / SLA breaches).
- **Chart Restraint:** Gridlines at `rgba(255,255,255,0.06)`, subtle `1px` gold/emerald strokes, no garish neon rainbows. Maximum 4 series per chart.

#### 8. System Administration — Technical Zinc & Indigo
- **Canvas:** `#FFFFFF` · **Sidebar / Sub-surface:** `#F4F4F5` · **Code/Log Well:** `#FAFAFA`
- **Primary Ink:** `#18181B` · **Muted Ink:** `#52525B` · **Divider:** `#E4E4E7`
- **Accent:** Technical Indigo `#4F46E5` (`hover: #4338CA`)
- **Auditability:** Dense `36px–40px` monospace table rows, copyable UUID pills, JSON diff inspector wells, role-permission boolean matrices, and clearly guarded dangerous actions (`DEMO_RESET`, user suspension).

---

## 5. Responsive Breakpoints & Device Ergonomics

| Breakpoint | Width Range | Primary Hardware Context | Layout Behavior |
|---|---|---|---|
| `mobile` | `< 640px` | Housekeeping / Maintenance staff phones | Single column stack, bottom tab bar or collapsible drawer, `44px+` full-width CTAs, horizontally scrollable data tables inside card container |
| `tablet-portrait` | `640px – 1023px` | In-room Guest tablet (portrait), Laundry runner tablet | 2-column editorial grid, slide-over navigation, `48px` primary buttons |
| `tablet-landscape` | `1024px – 1279px` | In-room Guest tablet (mounted landscape), Kitchen KDS 11–13" | 2–3 column KDS board, compact collapsible icon sidebar (`64px` / expanded `240px`), persistent header metrics |
| `laptop` | `1280px – 1535px` | Front Desk dual-window, Restaurant/Laundry manager laptops | Full 240px sidebar, 3–4 column KDS, split-pane table + inspector drawer |
| `widescreen` | `>= 1536px` | Executive BI wall display, 300-room Reception monitor, Kitchen 27" pass screen | Max content width `1680px` (unbounded for 300-room rack & KDS), 10–12 room tiles per floor row, 5-column KDS |

**Global Demo Switcher Consideration:** The bottom/top Demo Role Switcher bar (`height: 44px`, `z-40`) must never obscure sticky primary actions, toast notifications, or bottom mobile navigation. Add matching padding (`pb-14` or `pt-12`) to portal scroll containers when the demo bar is active.

---

## 6. Accessibility (WCAG 2.2 AA) & Contrast Verification

Every foreground/background pairing in Aurelia Hotel OS was mathematically verified against the **WCAG 2.2 AA** relative luminance formula (`>= 4.5:1` normal text, `>= 3.0:1` large text / UI components & borders).

### Measured Contrast Matrix

| Portal / Token Pair | Background | Foreground | Ratio | WCAG 2.2 Result |
|---|---|---|---|---|
| Guest: Canvas / Espresso | `#FAF7F2` | `#1C1917` | **16.37:1** | AAA Pass |
| Guest: Canvas / Muted Stone | `#FAF7F2` | `#57534E` | **7.14:1** | AAA Pass |
| Guest: Canvas / Gold Text | `#FAF7F2` | `#8A6A2F` | **4.70:1** | AA Pass |
| Guest: Alabaster / Gold Text | `#FFFDF9` | `#8A6A2F` | **4.94:1** | AA Pass |
| Guest: Gold Button / Espresso Ink | `#B8924A` | `#1C1917` | **6.04:1** | AA Pass (AAA large) |
| Guest: Alabaster / Sage Text | `#FFFDF9` | `#4A6150` | **6.63:1** | AA Pass |
| Reception: Navy Chrome / Light Text | `#0F172A` | `#F8FAFC` | **17.06:1** | AAA Pass |
| Reception: Light Canvas / Ink | `#F1F5F9` | `#0F172A` | **16.30:1** | AAA Pass |
| Reception: Light Canvas / Cobalt | `#F1F5F9` | `#2563EB` | **4.72:1** | AA Pass |
| Reception: Cobalt Button / White | `#2563EB` | `#FFFFFF` | **5.17:1** | AA Pass |
| Restaurant KDS: Charcoal / Warm Linen | `#141210` | `#F5EFE6` | **16.35:1** | AAA Pass |
| Restaurant KDS: Ticket / Warm Linen | `#1E1A17` | `#F5EFE6` | **15.12:1** | AAA Pass |
| Restaurant KDS: Charcoal / Muted | `#141210` | `#B8ADA0` | **8.47:1** | AAA Pass |
| Restaurant KDS: Charcoal / Terracotta Text | `#141210` | `#E06A47` | **5.63:1** | AA Pass |
| Restaurant KDS: Terracotta Btn / Charcoal | `#D95D39` | `#141210` | **4.96:1** | AA Pass |
| Restaurant KDS: Deep Ember Btn / White | `#B84524` | `#FFFFFF` | **5.36:1** | AA Pass |
| Restaurant KDS: Charcoal / Herb Green | `#141210` | `#6BB07D` | **7.24:1** | AAA Pass |
| Restaurant KDS: Charcoal / Amber SLA | `#141210` | `#F2B84B` | **10.44:1** | AAA Pass |
| Laundry: Porcelain / Slate Ink | `#F8FAFC` | `#0F172A` | **17.06:1** | AAA Pass |
| Laundry: Porcelain / Teal Text | `#F8FAFC` | `#0F766E` | **5.23:1** | AA Pass |
| Laundry: Teal Button / White | `#0F766E` | `#FFFFFF` | **5.47:1** | AA Pass |
| Housekeeping: Linen / Ink | `#F6F7F4` | `#1F2921` | **13.98:1** | AAA Pass |
| Housekeeping: Linen / Botanical Sage | `#F6F7F4` | `#3F6248` | **6.40:1** | AA Pass |
| Housekeeping: Sage Button / White | `#3F6248` | `#FFFFFF` | **6.88:1** | AA Pass |
| Housekeeping: Linen / Warm Taupe | `#F6F7F4` | `#5C584E` | **6.60:1** | AA Pass |
| Maintenance: Header / Light Text | `#18181B` | `#FAFAFA` | **16.97:1** | AAA Pass |
| Maintenance: Surface / Ink | `#F4F4F5` | `#18181B` | **16.12:1** | AAA Pass |
| Maintenance: Surface / Amber Text | `#F4F4F5` | `#B45309` | **4.57:1** | AA Pass |
| Maintenance: Amber Btn / Graphite Ink | `#D97706` | `#18181B` | **5.56:1** | AA Pass |
| Maintenance: Surface / Crimson Text | `#F4F4F5` | `#B91C1C` | **5.89:1** | AA Pass |
| Maintenance: Crimson Btn / White | `#DC2626` | `#FFFFFF` | **4.83:1** | AA Pass |
| Management BI: Obsidian / Ink | `#0B0E14` | `#F4F1EA` | **17.12:1** | AAA Pass |
| Management BI: Panel / Ink | `#131822` | `#F4F1EA` | **15.76:1** | AAA Pass |
| Management BI: Panel / Muted | `#131822` | `#9EA7B8` | **7.34:1** | AAA Pass |
| Management BI: Panel / Burnished Gold | `#131822` | `#D4AF6A` | **8.58:1** | AAA Pass |
| Management BI: Panel / Emerald | `#131822` | `#34D399` | **9.25:1** | AAA Pass |
| Management BI: Panel / Coral | `#131822` | `#FB7185` | **6.60:1** | AA Pass |
| Management BI: Gold Btn / Obsidian Ink | `#D4AF6A` | `#0B0E14` | **9.33:1** | AAA Pass |
| Admin: White / Zinc Ink | `#FFFFFF` | `#18181B` | **17.72:1** | AAA Pass |
| Admin: Surface / Indigo | `#F4F4F5` | `#4F46E5` | **5.72:1** | AA Pass |
| Admin: Indigo Button / White | `#4F46E5` | `#FFFFFF` | **6.29:1** | AA Pass |

> **Important Do-Not-Violate Contrast Guardrails:**
> - Never place `#FFFFFF` text on Guest Gold (`#B8924A`), KDS Terracotta (`#D95D39`), Maintenance Amber (`#D97706`), or Management Gold (`#D4AF6A`) — always pair those fills with their dark ink token (`#1C1917`, `#141210`, `#18181B`, `#0B0E14`).
> - Never use `#B8924A` for small text on Warm Ivory (`2.71:1` fails AA); always use `#8A6A2F` (`4.70:1`).
> - Never use `#DC2626` directly on `#F4F4F5` (`4.39:1` borderline fail); always use `#B91C1C` (`5.89:1`).

### WCAG 2.2 AA Operational Checklist
- **Focus Indicators (SC 2.4.11 & 2.4.13):** Visible `:focus-visible` ring on every interactive control: `2px solid <departmentAccentTextSafe>` with `2px` offset matching the surface background. Never use `outline: none` without a replacement.
- **Target Size (SC 2.5.8):**
  - Minimum `24×24px` globally (desktop compact controls).
  - Minimum **`44×44px`** for Guest Portal tablet, Housekeeping mobile, Maintenance mobile, and Laundry runners.
  - Minimum **`48×48px`** for Restaurant KDS primary workflow buttons.
- **Non-Color Status Meaning (SC 1.4.1):** Every status badge, room rack tile, and SLA warning pairs color with **both** a text label and a distinct Lucide icon or border pattern.
- **Semantic Structure & ARIA:** Proper `h1`–`h3` hierarchy per portal, `aria-live="polite"` for live Socket.IO order toasts, `aria-live="assertive"` for Urgent Maintenance alerts and session revocation modals, `role="dialog"` with focus trap on Modals/Drawers.
- **Keyboard Navigation:** Full `Tab` / `Shift+Tab` traversal, `Escape` closes drawers/modals, `Arrow` keys move between Tabs and segmented controls, `Enter`/`Space` activates room tiles.

---

## 7. Bilingual RTL / LTR Logical CSS Rules

Aurelia switches dynamically between English (`dir="ltr"`, `lang="en"`) and Persian/Farsi (`dir="rtl"`, `lang="fa"`) via the root `<html>` element.

### Strict Logical Property Mandate

| Forbidden Physical Class / Property | Required Logical Replacement |
|---|---|
| `ml-*` / `margin-left` | `ms-*` / `margin-inline-start` |
| `mr-*` / `margin-right` | `me-*` / `margin-inline-end` |
| `pl-*` / `padding-left` | `ps-*` / `padding-inline-start` |
| `pr-*` / `padding-right` | `pe-*` / `padding-inline-end` |
| `left-*` / `right-*` | `start-*` / `end-*` |
| `text-left` / `text-right` | `text-start` / `text-end` |
| `border-l-*` / `border-r-*` | `border-s-*` / `border-e-*` |
| `rounded-l-*` / `rounded-r-*` | `rounded-s-*` / `rounded-e-*` |
| `translate-x-*` on slide-over drawers | Directional sign driven by `dir` (`rtl` slides from `-100%`, `ltr` from `+100%`) |

### Bidirectional Exceptions (Always Stay LTR)
Wrap these elements in `dir="ltr"` with `unicode-bidi: isolate` inside Persian UI so characters never scramble:
- Room numbers (`1208`), ticket codes (`KDS-204`, `MNT-019`, `LND-112`)
- Email addresses (`guest.1208@aureliahotel.com`), URLs, API paths (`/api/v1/...`)
- Currency codes & international amounts (`$1,240.00 USD`)
- Phone numbers (`+1 (212) 555-0198`) and ISO timestamps (`2026-12-29 14:30`)

### Directional Icon Mirroring
- **Mirror in RTL (`rtl:-scale-x-100`):** `ArrowRight`, `ArrowLeft`, `ChevronRight`, `ChevronLeft`, `LogOut`, `Reply`, `Send`, progress steppers.
- **Do NOT mirror:** `Check`, `X`, `Plus`, `Clock`, `Utensils`, `Bed`, `Shirt`, `Wrench`, `Shield`, circular loaders, brand monogram.

---

## 8. Motion System (Framer Motion)

All animation presets live in [`MOTION_PRESETS`](../apps/web/src/design-system/tokens.ts).

| Preset | Physics / Duration | Easing | Usage |
|---|---|---|---|
| `pageTransition` | `0.28s` enter / `0.18s` exit | `[0.22, 1, 0.36, 1]` | Subtle opacity + `8px` vertical settle on portal route switches |
| `cardStagger` | `0.04s` stagger (capped at 8 items) | `[0.22, 1, 0.36, 1]` | Initial render of KPI strip or editorial service cards |
| `springSnappy` | `stiffness: 420, damping: 34, mass: 0.8` | Spring | Tab active indicator (`layoutId`), segmented switch, toggle thumb |
| `springDrawer` | `stiffness: 340, damping: 36, mass: 0.9` | Spring | Slide-over room/order inspector drawers |
| `springModal` | `stiffness: 380, damping: 32, mass: 0.85` | Spring | Confirmation dialogs, payment checkout modal |
| `livePulse` | `2.0s` infinite easeInOut | Opacity `0.45 → 1 → 0.45`, scale `1 → 1.6` | Socket.IO live dot & incoming `NEW` KDS/Laundry orders |
| `skeletonShimmer` | `1.5s` infinite linear | CSS gradient translate | DataTable, room rack, and editorial card loading placeholders |
| `counterRoll` | `0.65s` cubic ease-out | `[0.16, 1, 0.3, 1]` | `AnimatedCounter` KPI values in Executive BI & Reception totals |

### `prefers-reduced-motion` Compliance
Every animated component wraps Framer Motion at the app root with `<MotionConfig reducedMotion="user">` and uses the `useReducedMotion()` hook (or `getMotionTransition(preset, shouldReduce)`) to:
- Collapse spatial translations (`y`, `x`, `scale`) to instant opacity crossfades (`duration: 0.12s`).
- Disable infinite shimmer sweeps and pulsing rings (showing a static solid indicator dot instead).
- Snap `AnimatedCounter` straight to the final numeric value.

---

## 9. Core Component Inventory

All primitives adapt automatically to the active portal's CSS custom properties (`var(--ds-*)`).

| Component | Variants & Sizes | Key States & A11y Requirements |
|---|---|---|
| **Button** | `primary`, `secondary`, `ghost`, `danger`, `subtle` · sizes: `sm` (`32px`), `md` (`40px`), `lg` (`44px`), `kds` (`48px`) | `default`, `hover`, `active`, `focus-visible`, `disabled`, `loading` (preserves width w/ spinner). |
| **Card** | `default`, `elevated`, `interactive`, `tinted`, `media` | Optional `header`, `footer`, accent `border-inline-start` status stripe. |
| **Badge** | Mapped strictly via `STATUS_BADGE_STYLES` (all 12 domain enums) | Pill radius, optional `dot` or Lucide `icon`, light & dark mode calibrated contrast. |
| **Modal** | `sm` (`400px`), `md` (`560px`), `lg` (`760px`) | Backdrop blur (subtle `4px`), `Escape` close, focus trap, restores focus to trigger on unmount. |
| **SlideOverDrawer** | `md` (`440px`), `lg` (`640px`), `xl` (`800px`) | Anchored to `inline-end` (auto-flips right in LTR, left in RTL); used for Room 1208 folio & order inspection. |
| **DataTable** | `comfortable` (`52px`), `compact` (`38px`) | Sticky header, sortable columns, tabular numerals, horizontal scroll shell on mobile, row keyboard focus. |
| **Tabs** | `underline` (Guest / Admin), `segmented` (Reception filters), `pill` (KDS stations) | Animated `layoutId` indicator, full `role="tablist"` + arrow-key navigation. |
| **StatusStepper** | `horizontal` (Laundry 9-step / Room Service 5-step), `vertical` (Maintenance timeline) | Clear completed/active/upcoming states, mirrors direction in RTL, wraps gracefully on mobile. |
| **EmptyState** | Compact (inside panel) & Full (portal view) | Refined monochrome icon, concise title, 1-line explanation, optional primary action button. |
| **ErrorBanner** | `inline`, `toast`, `blocking` (e.g., 401 session revoked / 403 scope block) | High-contrast alert icon, `role="alert"`, optional retry button, request ID in mono for support. |
| **Toast** | `success`, `info`, `warning`, `error`, `realtime` | Stacked at `inline-end` / `top` (or above demo bar), auto-dismiss `5s` (sticky for errors), pause on hover. |
| **AnimatedCounter** | `integer`, `currency`, `percent`, `duration` | Always `font-mono tabular-nums`, respects `useReducedMotion()`, announces final value cleanly to screen readers. |

---

## 10. Photography & Art Direction Guidelines

- **Color Grading:** Warm architectural daylight, natural travertine, oak, brushed brass, soft linen, dark walnut. Zero oversaturated stock photography.
- **Aspect Ratios:** `16:9` (portal banners, login split hero), `16:10` (suite showcase), `4:3` (menu dishes, spa treatments), `1:1` (amenity cards).
- **Overlays:** Always apply a subtle bottom scrim gradient (`linear-gradient(to top, rgb(20 18 16 / 0.72), transparent 55%)`) before placing text over photography to guarantee WCAG AA contrast.
- **Loading:** Always reserve exact aspect-ratio boxes (`aspect-[16/10]`) to eliminate Cumulative Layout Shift (`CLS = 0`).
