# Aurelia Hotel OS — Product Requirements Document (PRD)

**Document ID:** `AURELIA-PRD-001`  
**Version:** 1.0 (300-Room Unified Demo & Pilot Specification)  
**Prepared by:** Agent 1 — Hospitality Research & Product Intelligence  
**Date:** 2026-12-29  
**Aligned Contracts:** [`packages/shared/src/index.ts`](file:///C:/Users/parsa/.gemini/antigravity/scratch/hotel-os/packages/shared/src/index.ts) · [`docs/INSPECTION_REPORT.md`](file:///C:/Users/parsa/.gemini/antigravity/scratch/hotel-os/docs/INSPECTION_REPORT.md) · [`docs/IMPLEMENTATION_ROADMAP.md`](file:///C:/Users/parsa/.gemini/antigravity/scratch/hotel-os/docs/IMPLEMENTATION_ROADMAP.md)

---

## 1. Executive Product Vision

**Aurelia Hotel OS** is a unified, cloud-ready operating platform engineered for a **300-room luxury full-service hotel**. Instead of forcing staff to reconcile disconnected PMS, POS, housekeeping, laundry, maintenance, and guest-app silos, Aurelia connects every department and every guestroom around **one real-time database, one exact integer-cent ledger, and one event-driven Socket.IO bus**.

### Strategic Business Outcomes
* **Faster Room Turnover:** Decoupled 3-axis room state (Occupancy × Housekeeping × Maintenance) eliminates check-in bottlenecks and accidental assignment of dirty or OOO rooms.
* **Higher Ancillary Revenue:** Zero-download, multilingual Guest Tablet Portal transforms in-room dining, laundry/valet, spa, concierge, and stay extensions into frictionless one-tap orders.
* **Zero Revenue Leakage:** Every delivered order posts atomically and idempotently to the guest's live folio (`*Cents` integer ledger) with transparent tax and service charge calculations.
* **Lower Operational Cost & Sustainability:** Integrated **Green Option** opt-out lowers linen, chemical, water, and labor consumption while reporting real-time savings to Executive BI.
* **Enterprise-Grade Security:** Strict RBAC, room-scoped guest isolation (no IDOR), and immediate checkout session revocation protect guest privacy from arrival through departure.

---

## 2. Target Environments (4 Unified Portals)

All route mappings align directly with `ROLE_DEFAULT_ROUTE` in `packages/shared/src/index.ts`:

| # | Environment | Primary Routes | Assigned Roles (`RoleCode`) | Core Purpose |
|---|---|---|---|---|
| **1** | **Guest Tablet Portal** | `/guest/room/:roomNumber` *(demo default: `/guest/room/1208`)* | `GUEST` | Privacy-first (camera-less), zero-download digital concierge with **11 modules**: Stay Dashboard, Room Service & Dining, Laundry & Valet, Housekeeping & Green Option, Maintenance Request, Concierge & Transport, Spa & Wellness, Stay Extension, Live Two-Way Chat, Live Folio & Payments, and Hotel Info/EN-FA toggle. |
| **2** | **Operational Department Consoles** | `/reception`, `/restaurant`, `/laundry`, `/housekeeping`, `/maintenance` *(+ Operations Hub for Concierge, Spa, Events, Inventory)* | `RECEPTIONIST`, `RESTAURANT_MANAGER`, `KITCHEN_STAFF`, `LAUNDRY_MANAGER`, `LAUNDRY_STAFF`, `HOUSEKEEPING_MANAGER`, `HOUSEKEEPING_STAFF`, `MAINTENANCE_STAFF` | High-density, real-time operational workspaces tailored for shift execution, status advancement, task assignment, escalation, and cross-department handoffs. |
| **3** | **Executive BI Management** | `/management` | `HOTEL_MANAGER` | Real-time and periodic (daily / weekly / monthly) KPI dashboards: Occupancy, ADR, RevPAR, ancillary revenue by department, SLA adherence, Green Option savings, maintenance OOO impact, and drill-down views. |
| **4** | **System Administration** | `/admin` | `SYSTEM_ADMIN` | Role & user management, permission governance, outlet operating hours & laundry pricing config, **Simulated** integration adapter status (`PMS`, `POS`, `PAYMENT`, `MESSAGING`, `OTA`, `IOT`), audit logs, and one-click Demo Reset (`demo:reset`). |

---

## 3. Functional Requirements (FR)

### FR-01: Unified Authentication, RBAC & Demo Role Switcher
* Enforce role-based access control using canonical `RoleCode` (11 roles) and granular `PermissionCode` (33 permissions) from `@hotel-os/shared`.
* Support room-bound guest sessions tied to `(roomNumber, stayId, sessionVersion)`.
* Provide a clearly labeled Demo Role Switcher in the presentation build to jump instantaneously between environments while keeping backend authorization strictly enforced.

### FR-02: 300-Room Inventory & 3-Axis Room Board (Reception)
* Manage exactly **300 seeded rooms** across floors with distinct status axes:
  * **Occupancy:** `VACANT | OCCUPIED | RESERVED_ARRIVAL | DUE_OUT`
  * **Housekeeping:** `CLEAN | DIRTY | CLEANING | INSPECTED | READY | DO_NOT_DISTURB | OUT_OF_SERVICE`
  * **Maintenance:** `OPERATIONAL | MAINTENANCE_REQUIRED | OUT_OF_ORDER`
* Support check-in (`rooms:checkin`), room move, stay extension review/approval (`extensions:approve`), and checkout (`rooms:checkout`).
* Prevent check-in assignment to rooms marked `DIRTY`, `OUT_OF_SERVICE`, or `OUT_OF_ORDER` (unless explicitly overridden by authorized staff in non-OOO scenarios).

### FR-03: Restaurant & Room Service KDS Pipeline
* Allow guests to browse digital menus (filtered by outlet operating hours and dietary tags) and place room-service orders with automatic tax, service charge, and subtotal computation.
* Provide KDS workflow following `RESTAURANT_STATUS_ORDER`:
  `NEW → ACCEPTED → PREPARING → READY → DELIVERED` (or `CANCELLED`).
* Emit `order:created` and `order:updated` in real time so guest tracking and kitchen queues stay synchronized.
* Upon transition to `DELIVERED`, automatically and idempotently post `ROOM_SERVICE` (or `RESTAURANT`) + `SERVICE_CHARGE` + `TAX` entries to the active stay folio and emit `folio:updated`.

### FR-04: Laundry & Valet 9-Stage Pipeline
* Support service types: `WASH_FOLD`, `DRY_CLEAN`, `PRESS_IRON`, `EXPRESS_WASH`, `DELICATE_CARE`.
* Track itemized garments digitally (photo-free privacy design) with service cutoff indicators.
* Enforce `LAUNDRY_STATUS_ORDER`:
  `NEW → PICKUP_SCHEDULED → COLLECTED → WASHING → DRYING → IRONING → QUALITY_CHECK → READY → DELIVERED` (or `CANCELLED`).
* Emit `laundry:created` and `laundry:updated`; upon `DELIVERED`, auto-post `LAUNDRY` + `SERVICE_CHARGE` + `TAX` idempotently to the guest's folio.

### FR-05: Housekeeping, Amenities & Green Option
* Support `HousekeepingTaskType` (`FULL_CLEAN`, `TURNDOWN`, `INSPECTION`, `AMENITY_REQUEST`, `EXTRA_TOWELS`, `EXTRA_PILLOWS`, `EXTRA_BLANKETS`, `TOILETRIES`, `BOTTLED_WATER`, `BABY_COT`).
* Support `HousekeepingTaskStatus` (`PENDING → ASSIGNED → IN_PROGRESS → COMPLETED → INSPECTED`, or `CANCELLED`).
* Support **Green Option** opt-out for stay-over guests: cancels routine full clean, logs sustainability credit/savings for Executive BI, and updates the room board in real time.
* Broadcast `housekeeping:updated` and `room:updated`.

### FR-06: Maintenance & Cross-Department Escalation
* Support `MaintenanceTicketStatus`: `NEW → ASSIGNED → IN_PROGRESS → WAITING_PARTS → COMPLETED → VERIFIED → CLOSED`.
* Support `PriorityLevel`: `LOW | MEDIUM | HIGH | URGENT`.
* Allow Housekeeping or Front Desk to escalate room defects (`maintenance:escalate`). Marking a ticket as room-blocking sets `MaintenanceStatus = OUT_OF_ORDER`, deducting the room from sellable inventory immediately.
* Completing and verifying repair clears `OUT_OF_ORDER` only after explicit verification (`VERIFIED`) and triggers Housekeeping inspection (`INSPECTED` → `READY`) before Reception can re-sell the room.

### FR-07: Concierge, Spa, Events & Inventory Hub
* Concierge request types: `AIRPORT_TRANSFER`, `TAXI`, `LOCAL_TOUR`, `RESTAURANT_BOOKING`, `LUGGAGE_ASSISTANCE`, `SPECIAL_EXPERIENCE`, `TRAVEL_ASSISTANCE` (`concierge:manage`, `concierge:updated`).
* Spa booking catalog & schedule management (`spa:manage`, `spa:updated`) with optional `SPA` folio posting.
* Events/banquet space booking logs (`events:manage`) and department inventory tracking (`inventory:manage`).

### FR-08: Stay Extension Requests & Live Two-Way Chat
* Guests submit stay extension requests (`PENDING`); Reception reviews room availability, approves or rejects (`APPROVED | REJECTED`), and approved extensions automatically update reservation dates, room board status, and append projected/posted `ROOM_CHARGE` folio lines (`extension:created`, `extension:updated`).
* Real-time two-way messaging thread scoped to the guest stay (`message:created`).

### FR-09: Exact Folio Ledger & Simulated Payment Settlement
* Maintain an append-only, auditable ledger with `FolioEntryStatus` (`PENDING | POSTED | VOIDED`) and `FolioEntryType` (`ROOM_CHARGE`, `RESTAURANT`, `ROOM_SERVICE`, `LAUNDRY`, `SPA`, `CONCIERGE`, `TAX`, `SERVICE_CHARGE`, `DISCOUNT`, `PAYMENT`, `ADJUSTMENT`, `REFUND`).
* Support simulated payments (`CARD_TOKEN`, `CASH`, `BANK_TRANSFER`, `CORPORATE_BILL`, `SIMULATED_GATEWAY`) with idempotency keys preventing double-charging on retries.
* Enforce checkout blocking/warning rules when unsettled balance remains, unless settled via `PAYMENT` or `CORPORATE_BILL`.

### FR-10: Executive BI Analytics & Admin Controls
* Aggregate Occupancy %, ADR, RevPAR, F&B revenue, Laundry revenue, Spa revenue, Green Option eco-savings, open maintenance OOO rooms, and department SLA metrics across Daily / Weekly / Monthly ranges; refresh dynamically on `analytics:refresh`.
* Admin configures outlet hours (`restaurant:hours`, `restaurant:config-updated`), laundry configuration (`laundry:config`, `laundry:config-updated`), user roles (`admin:users`), audit trails (`admin:audit`), and deterministic Demo Reset (`demo:reset`).

---

## 4. Non-Functional Requirements (NFR)

| Category | Requirement | Target / Specification |
|---|---|---|
| **Scale** | Property & data capacity | 300 deterministic rooms, multi-floor layout, concurrent staff & guest sessions |
| **Real-Time Sync** | WebSocket event propagation | Socket.IO gateway on port `4100` (proxied from Vite web port `4200`); UI updates in `< 500 ms` locally with zero manual page reload |
| **Internationalization** | Bilingual EN/FA + RTL/LTR | Full UI translation, dynamic `dir="ltr"` / `dir="rtl"`, localized `ROLE_LABELS`, and currency formatting via `formatMoney()` |
| **Monetary Precision** | Zero floating-point error | All persisted money fields use **integer minor units** (`*Cents`); calculations execute via `decimal.js` |
| **Reliability & Idempotency** | ACID transactions & retries | Prisma transactions + unique idempotency keys on folio postings & orders + durable `OutboxEvent` DB queue processed by `OutboxWorker` |
| **Persistence Parity** | Local zero-dep → Cloud prod | Local: SQLite (`apps/api/prisma/data/hotel-os.db`, Prisma 6). Production: `schema.postgresql.prisma` + `docker-compose.yml` (PostgreSQL 16 + Redis 7) |
| **Security & Privacy** | Room isolation & revocation | HTTP `403` on cross-room IDOR attempts; incrementing `sessionVersion` on checkout emits `session:revoked` and returns HTTP `401` on stale guest tokens; camera-less guestroom UX philosophy |
| **Adapter Honesty** | Simulated external systems | Clean interfaces (`IPmsAdapter`, `IPosAdapter`, `IPaymentAdapter`, `IMessagingAdapter`) visibly badged **Simulated** in Admin & UI; zero fake live gateway claims |
| **Hardware Scope** | Phase 1 exclusions | Smart locks, HVAC controllers, IoT occupancy sensors, and IPTV hardware explicitly **out of scope** for Phase 1 |

---

## 5. Acceptance Criteria & 17-Step Live Demo Scenario

The MVP release passes acceptance only when automated E2E tests (Jest + Supertest) and live browser verification confirm **all 17 steps** execute end-to-end without page refreshes, console errors, or monetary drift:

| Step | Actor / Portal | Action Executed | System / API Effect & Event | Acceptance Check |
|---|---|---|---|---|
| **1** | **System / Reception** | Verify fresh seeded 300-room state | 300 rooms seeded; Room `1208` is `OCCUPIED` with active VIP `Stay` | Total room count = `300`; Room `1208` visible |
| **2** | **Guest (`1208`)** | Open Guest Tablet Portal (`/guest/room/1208`) | Authenticated room-scoped session loads VIP dashboard & EN/FA toggle | Only Room `1208` data accessible; zero camera prompts |
| **3** | **Guest (`1208`)** | Toggle EN ↔ FA (`LTR` ↔ `RTL`) | UI direction flips cleanly; role labels & menus localize | Proper RTL alignment; no clipped layouts |
| **4** | **Guest (`1208`)** | Attempt cross-room access (IDOR check) | API call targeting another room/stay ID | Strictly rejected with HTTP **`403 Forbidden`** |
| **5** | **Guest (`1208`)** | Place Room Service meal order | `RestaurantOrder` created (`NEW`) with exact `*Cents` totals; `order:created` emitted | Appears immediately on Restaurant KDS |
| **6** | **Restaurant / KDS** | Advance order `NEW → ACCEPTED → PREPARING → READY → DELIVERED` | Sequential status updates emit `order:updated`; `DELIVERED` posts `ROOM_SERVICE` + tax/service charge idempotently | Guest tracker updates live; exact folio lines added once (`folio:updated`) |
| **7** | **Guest (`1208`)** | Place Laundry / Valet order (e.g., `DRY_CLEAN` / `EXPRESS_WASH`) | `LaundryOrder` created (`NEW`); `laundry:created` emitted | Appears immediately on Laundry console |
| **8** | **Laundry Team** | Advance laundry `PICKUP_SCHEDULED → COLLECTED → WASHING → DRYING → IRONING → QUALITY_CHECK → READY → DELIVERED` | `laundry:updated` emitted per stage; `DELIVERED` auto-posts `LAUNDRY` + tax/service charge | Guest sees live 9-stage progress; folio balance increments accurately |
| **9** | **Guest (`1208`)** | Submit Green Option or extra towels/housekeeping request | `HousekeepingTask` created / Green Option flag persisted; `housekeeping:updated` & `room:updated` emitted | Housekeeping board reflects request immediately |
| **10** | **Housekeeping** | Complete task & discover/escalate a room maintenance defect | Creates `MaintenanceTicket` (`NEW`), optionally sets target room `OUT_OF_ORDER`; `maintenance:updated` emitted | Reception room board immediately shows room blocked (`OUT_OF_ORDER`) |
| **11** | **Maintenance** | Process ticket `ASSIGNED → IN_PROGRESS → COMPLETED → VERIFIED → CLOSED` | Updates ticket timeline & clears `OUT_OF_ORDER` lock; `maintenance:updated` & `room:updated` emitted | Room returns to operational workflow for HK inspection |
| **12** | **Housekeeping** | Perform post-repair inspection (`INSPECTED` → `READY`) | Updates `HousekeepingStatus` to `INSPECTED` / `READY`; `room:updated` emitted | Reception can safely mark/assign room for arrivals |
| **13** | **Guest (`1208`)** | Send live chat message & submit **Stay Extension** request | `message:created` & `extension:created` emitted; extension status = `PENDING` | Reception sees chat alert & pending extension badge instantly |
| **14** | **Reception** | Approve Stay Extension & inspect updated 300-room board | `ExtensionStatus = APPROVED`; checkout date extended; `ROOM_CHARGE` updated; `extension:updated` & `folio:updated` emitted | Guest portal displays extended departure date & updated folio |
| **15** | **Hotel GM** | Open Management BI (`/management`) | Daily/weekly/monthly KPIs reflect new F&B, Laundry, Green Option & Room revenue (`analytics:refresh`) | Revenue drill-down reconciles **to the exact cent** with folio entries |
| **16** | **Reception** | Process Simulated Payment & Check Out Room `1208` | `PAYMENT` entry settles balance; `StayStatus = CHECKED_OUT`; `OccupancyStatus = VACANT`; `HousekeepingStatus = DIRTY`; `sessionVersion` incremented; `session:revoked` emitted | Departed guest portal loses active access instantly |
| **17** | **Security / Admin** | Verify stale Guest `1208` token rejected & run Demo Reset check | Stale JWT returns HTTP **`401 Unauthorized`**; duplicate idempotency key does **not** double-post; Admin views Audit Log & `demo:reset` restores clean 300-room state | `401` confirmed, zero duplicate ledger lines, clean reset verified |
