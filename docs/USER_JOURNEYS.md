# Aurelia Hotel OS — End-to-End User Journeys

**Document ID:** `AURELIA-UXJ-001`  
**Property:** Aurelia Hotel OS (300-Room Luxury Hotel)  
**Prepared by:** Agent 1 — Hospitality Research & Product Intelligence  
**Date:** 2026-12-29  
**Aligned Contracts:** [`packages/shared/src/index.ts`](file:///C:/Users/parsa/.gemini/antigravity/scratch/hotel-os/packages/shared/src/index.ts)

This document defines the six core operational journeys powering the live management demonstration and daily 300-room hotel execution. Every state transition, permission, and Socket.IO event matches `@hotel-os/shared`.

---

## Journey A — Guest Stay (Room `1208` VIP)

**Persona:** VIP Guest residing in Suite `1208` (`RoleCode.GUEST`)  
**Portal:** Guest Tablet Portal (`/guest/room/1208`) — zero-download, camera-less, EN/FA RTL/LTR  
**Goal:** Order dining, track delivery, arrange laundry, manage room cleaning sustainably, extend stay, and review live folio—without picking up the landline phone.

```mermaid
flowchart LR
    A["Open /guest/room/1208"] --> B["Order Meal (Room Service)"]
    B --> C["Track Live KDS Progress"]
    C --> D["Order Laundry (Dry Clean / Express)"]
    D --> E["Toggle Green Option or Extra Towels"]
    E --> F["Request Stay Extension"]
    F --> G["Inspect Live Folio & Settle"]
```

| Step | Guest Action | System Response & State | Real-Time Event |
|---|---|---|---|
| **1** | Opens tablet portal; toggles EN ↔ FA as preferred. | Loads Room `1208` active `Stay` (`StayStatus.ACTIVE`). UI flips `LTR`/`RTL` seamlessly. Strict room scoping blocks any cross-room IDs (`403`). | — |
| **2** | Browses Room Service menu, adds dishes + dietary note, confirms order. | Server computes exact integer-cent totals (`subtotalCents`, `serviceChargeCents`, `taxCents`, `totalCents`). Creates `RestaurantOrder` in `NEW`. | `order:created` |
| **3** | Watches live order tracker. | Progress bar updates automatically: `NEW → ACCEPTED → PREPARING → READY → DELIVERED`. No page reload needed. | `order:updated` |
| **4** | Opens Laundry & Valet, selects service (e.g., `DRY_CLEAN` or `EXPRESS_WASH`), enters garment count & care notes (photo-free). | Creates `LaundryOrder` in `NEW` with cutoff transparency. Live 9-stage status tracker displayed. | `laundry:created` / `laundry:updated` |
| **5** | Opens Housekeeping module; activates **Green Option** (skip tomorrow's full clean) *or* requests `EXTRA_TOWELS`. | Updates `HousekeepingTask` / sustainability preference immediately on Housekeeping board and GM eco-savings metric. | `housekeeping:updated`, `room:updated` |
| **6** | Submits **Stay Extension** request (+1 night) & sends quick message via Live Chat. | Creates `ExtensionRequest` (`PENDING`) and chat entry; awaits Reception approval. | `extension:created`, `message:created` |
| **7** | Receives approval notification; opens **Live Folio**. | Reviews itemized `ROOM_CHARGE`, `ROOM_SERVICE`, `LAUNDRY`, `SERVICE_CHARGE`, `TAX` lines matching exact kitchen & laundry deliveries. Optional simulated payment preview. | `extension:updated`, `folio:updated` |

---

## Journey B — Receptionist (300-Room Front Desk Lifecycle)

**Persona:** Front Desk Agent (`RoleCode.RECEPTIONIST`)  
**Portal:** Reception Console (`/reception`)  
**Goal:** Maintain accurate 300-room inventory across 3 status axes, handle check-in, room moves, stay extensions, and execute secure checkout with immediate guest session revocation.

| Step | Receptionist Action | Backend Rules & State Transitions | Real-Time Event |
|---|---|---|---|
| **1** | Opens **300-Room Board**; filters by floor, `OccupancyStatus`, `HousekeepingStatus`, and `MaintenanceStatus`. | Displays live matrix across all 300 rooms. `OUT_OF_ORDER` and `DIRTY` badges are visually distinct from `READY` sellable inventory. | `room:updated` |
| **2** | **Check-In:** Assigns arriving guest (`RESERVED_ARRIVAL`) to a `VACANT + READY + OPERATIONAL` room. | Blocks assignment if room is `DIRTY`, `OUT_OF_SERVICE`, or `OUT_OF_ORDER`. Creates active `Stay` (`ACTIVE`), sets `OccupancyStatus = OCCUPIED`, issues room-scoped guest session token (`sessionVersion = 1`). | `room:updated`, `analytics:refresh` |
| **3** | **Room Move:** Moves an occupied guest to an upgraded `VACANT + READY` suite. | Transfers active `Stay` and folio continuity atomically; marks vacated room `VACANT` + `DIRTY` (spawning turnover task) and target room `OCCUPIED`. | `room:updated`, `housekeeping:updated` |
| **4** | **Approve Stay Extension:** Opens pending extension request from Room `1208`, verifies next-night availability, clicks **Approve**. | Sets `ExtensionStatus = APPROVED`, extends departure date, posts/updates `ROOM_CHARGE` folio entry idempotently, and replies via live chat. | `extension:updated`, `folio:updated`, `message:created` |
| **5** | **Check-Out & Session Revocation:** Verifies folio balance, processes settlement (`SIMULATED_GATEWAY` / `CARD_TOKEN` / `CORPORATE_BILL`), clicks **Check Out**. | Marks `StayStatus = CHECKED_OUT`, `ReservationStatus = CHECKED_OUT`, `OccupancyStatus = VACANT`, `HousekeepingStatus = DIRTY`, creates `FULL_CLEAN` turnover task, and **increments `sessionVersion`** so any existing Guest `1208` JWT immediately fails with **`401 Unauthorized`**. | `folio:updated`, `room:updated`, `housekeeping:updated`, `session:revoked`, `analytics:refresh` |

---

## Journey C — Restaurant & Kitchen KDS

**Persona:** Restaurant Manager (`RESTAURANT_MANAGER`) & Kitchen Staff (`KITCHEN_STAFF`)  
**Portal:** Restaurant & KDS Console (`/restaurant`)  
**Goal:** Process dine-in and room-service tickets cleanly, maintain tray quality, and trigger automated folio billing upon delivery.

```mermaid
stateDiagram-v2
    [*] --> NEW: Guest submits order
    NEW --> ACCEPTED: KDS accepts ticket
    ACCEPTED --> PREPARING: Station begins prep
    PREPARING --> READY: Plated / Tray staged
    READY --> DELIVERED: Runner confirms handover
    NEW --> CANCELLED: Manager cancels
    ACCEPTED --> CANCELLED: Manager cancels
    DELIVERED --> [*]: Auto-post ROOM_SERVICE folio
```

| Step | Action | Operational Standard | State & Integration |
|---|---|---|---|
| **1** | Live ticket chimes into KDS queue with **`ROOM SERVICE — 1208`** badge (distinct from dine-in table badges). | Displays guest dietary notes, allergy alerts, item modifiers, and elapsed SLA timer. | `RestaurantOrderStatus.NEW` (`order:created`) |
| **2** | Kitchen clicks **Accept**. | Acknowledges receipt and updates guest tablet immediately. | `ACCEPTED` (`order:updated`) |
| **3** | Kitchen clicks **Start Preparing**. | Active cook timer runs; manager monitors queue load & outlet hours (`restaurant:hours`). | `PREPARING` (`order:updated`) |
| **4** | Kitchen plates dish; expediter verifies completeness and runner stages flatware, linen, glassware, and condiments; clicks **Ready**. | Distinguishes kitchen completion from corridor delivery so food never sits cold unmonitored. | `READY` (`order:updated`) |
| **5** | Runner delivers tray to Suite `1208` and clicks **Delivered**. | Atomically posts `ROOM_SERVICE` (or `RESTAURANT`) + `SERVICE_CHARGE` + `TAX` using an **idempotency key** inside a DB transaction. Duplicate clicks cannot double-bill. | `DELIVERED` (`order:updated`, `folio:updated`, `analytics:refresh`) |

---

## Journey D — Laundry & Valet Team

**Persona:** Laundry Manager (`LAUNDRY_MANAGER`) & Laundry Employee (`LAUNDRY_STAFF`)  
**Portal:** Laundry Console (`/laundry`)  
**Goal:** Track every guest garment from doorstep pickup to crisp return across 9 accountable stages, enforcing cutoff discipline and zero billing leakage.

| Stage | Status (`LaundryOrderStatus`) | Team Action & Check | Guest Visibility / Folio Effect |
|---|---|---|---|
| **1** | `NEW` | Order lands with service type (`WASH_FOLD`, `DRY_CLEAN`, `PRESS_IRON`, `EXPRESS_WASH`, `DELICATE_CARE`), item list & care notes. | "Order received" |
| **2** | `PICKUP_SCHEDULED` | Valet confirms collection window respects same-day/express cutoff SLA. | "Pickup scheduled" |
| **3** | `COLLECTED` | Garment bag retrieved from Room `1208`; item count verified against digital manifest (photo-free privacy). | "Collected from room" |
| **4** | `WASHING` | Sorted by fabric/color & processed according to care label. | "In cleaning" |
| **5** | `DRYING` | Temperature-appropriate drying cycle logged. | "Drying" |
| **6** | `IRONING` | Steamed, pressed, hung or folded to luxury standard. | "Pressing & finishing" |
| **7** | `QUALITY_CHECK` | Supervisor inspects stains, buttons, crease crispness & garment count against manifest. | "Final quality check" |
| **8** | `READY` | Wrapped and staged on valet delivery rack by room number. | "Ready for delivery" |
| **9** | `DELIVERED` | Handed to guest / placed in wardrobe; system atomically & idempotently posts `LAUNDRY` + `SERVICE_CHARGE` + `TAX` to active folio. | "Delivered" + `folio:updated` + `analytics:refresh` |

---

## Journey E — Housekeeping & Maintenance Cross-Department Escalation

**Persona:** Housekeeping Attendant/Manager (`HOUSEKEEPING_STAFF` / `HOUSEKEEPING_MANAGER`) & Maintenance Engineer (`MAINTENANCE_STAFF`)  
**Portals:** Housekeeping (`/housekeeping`) ↔ Maintenance (`/maintenance`) ↔ Reception (`/reception`)  
**Goal:** Prevent a broken room from ever being sold, maintain transparent repair accountability, and verify physical readiness before returning inventory to Front Desk.

```mermaid
sequenceDiagram
    participant HK as Housekeeping (/housekeeping)
    participant SYS as Aurelia Core (API + Socket.IO)
    participant MN as Maintenance (/maintenance)
    participant FD as Reception (/reception)

    HK->>SYS: Start turnover on DIRTY room → finds HVAC/plumbing fault
    HK->>SYS: Escalate Maintenance Ticket (Priority: HIGH, block OOO)
    SYS-->>MN: maintenance:updated (Ticket NEW)
    SYS-->>FD: room:updated (MaintenanceStatus = OUT_OF_ORDER)
    Note over FD: Room deducted from sellable inventory
    MN->>SYS: ASSIGNED → IN_PROGRESS → (WAITING_PARTS) → COMPLETED
    MN->>SYS: Verify fix → VERIFIED → CLOSED
    SYS-->>HK: room:updated (OPERATIONAL; inspection needed)
    HK->>SYS: Post-repair clean & inspection → INSPECTED → READY
    SYS-->>FD: room:updated (READY + OPERATIONAL — sellable again!)
```

| Step | Owner | Action | Status Changes |
|---|---|---|---|
| **1** | Housekeeping | Opens turnover task on a `DIRTY` room (`FULL_CLEAN`), enters `IN_PROGRESS`, discovers broken fixture/leak. | Task `IN_PROGRESS`; room `CLEANING` |
| **2** | Housekeeping | Clicks **Escalate to Maintenance** (`maintenance:escalate`), sets `HIGH`/`URGENT` priority & flags room-blocking defect. | `MaintenanceTicket: NEW`; `MaintenanceStatus: OUT_OF_ORDER` (hard inventory block) |
| **3** | Reception | Immediately sees room locked `OUT_OF_ORDER` on 300-room board; cannot assign arriving guests to it. | Guardrail active |
| **4** | Maintenance | Advances ticket: `ASSIGNED → IN_PROGRESS` (optionally `WAITING_PARTS` if spare part pending) `→ COMPLETED`. | Live repair history updated |
| **5** | Maintenance | Senior engineer verifies safety & function: `VERIFIED → CLOSED`. | `MaintenanceStatus` resets to `OPERATIONAL`; room stays non-sellable until HK checks cleanliness |
| **6** | Housekeeping | Completes post-repair dust/clean & supervisor inspection. | `HousekeepingStatus: INSPECTED → READY` — room automatically becomes sellable on Reception board |

---

## Journey F — Hotel General Manager (Executive BI)

**Persona:** Hotel General Manager (`RoleCode.HOTEL_MANAGER`)  
**Portal:** Executive BI Management (`/management`)  
**Goal:** Monitor property performance in real time across daily, weekly, and monthly horizons—and drill straight from high-level financial KPIs down into department bottlenecks.

| Step | GM Action | Insights & Metrics Surfaced | Real-Time Reactivity |
|---|---|---|---|
| **1** | Opens `/management` Executive Overview; toggles **Daily / Weekly / Monthly** timeframe. | Headline cards display **Occupancy %**, **ADR**, **RevPAR**, **Total Revenue**, **Ancillary Share**, and **Green Option Eco-Savings**. | Updates automatically on `analytics:refresh` as orders/checkouts occur |
| **2** | Inspects **Revenue Mix Breakdown**. | Exact integer-cent totals segmented across `ROOM_CHARGE`, `RESTAURANT` / `ROOM_SERVICE`, `LAUNDRY`, `SPA`, and `CONCIERGE`—reconciling cleanly against the folio ledger. | Reconciles to `$0.00` variance |
| **3** | Checks **Operational Health & Exceptions**. | Live counters for open KDS tickets, laundry backlog, `DIRTY` / `CLEANING` turnover queue, pending stay extensions, and active `OUT_OF_ORDER` maintenance rooms. | Highlights SLA risks before checkout rush |
| **4** | Drills down into a specific department (e.g., Maintenance OOO impact or F&B peak hours). | Navigates directly to live operational details or reviews historical throughput trends to optimize next-shift staffing. | Cross-portal visibility under `analytics:read` |
| **5** | Confirms **Sustainability ROI**. | Reviews cumulative skipped stay-over cleanings via SuitePad-inspired **Green Option** (estimated water, energy, chemical & labor hours saved). | Directly supports ownership ESG reporting |
