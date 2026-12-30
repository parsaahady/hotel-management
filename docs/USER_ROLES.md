# Aurelia Hotel OS — User Roles, Permissions & Security Matrix

> **Canonical Source of Truth:** [`packages/shared/src/index.ts`](../packages/shared/src/index.ts) (`RoleCode`, `PermissionCode`, `ROLE_DEFAULT_ROUTE`, `ROLE_LABELS`)
> **Enforcement Layer:** Server-side NestJS Guards (`JwtAuthGuard`, `PermissionsGuard`, `RoomScopeGuard`) — frontend navigation hiding is UX only, **never** the security boundary.

---

## 1. Role Overview & Portal Routing

All 11 canonical `RoleCode` values map to one of the 8 department visual identities (`themeId`) defined in [`DESIGN_SYSTEM.md`](./DESIGN_SYSTEM.md).

| # | `RoleCode` | Display Label (EN / FA) | Department | Default Route | Portal Theme | Scope Boundary |
|---|---|---|---|---|---|---|
| 1 | `GUEST` | Guest — Room 1208 / مهمان — اتاق ۱۲۰۸ | Guest Portal | `/guest/room/1208` | `guest` | Strictly bound to active `stayId` & `roomNumber` (`1208`) |
| 2 | `RECEPTIONIST` | Reception & Front Desk / پذیرش و فرانت دسک | Front Office | `/reception` | `reception` | All 300 rooms (operational desk actions) |
| 3 | `RESTAURANT_MANAGER` | Restaurant Manager / مدیر رستوران | F&B | `/restaurant` | `restaurant` | F&B orders, menu, pricing, hours, inventory |
| 4 | `KITCHEN_STAFF` | Kitchen Staff (KDS) / کارکنان آشپزخانه | Kitchen | `/restaurant` | `restaurant` | Active KDS queue & order progression only |
| 5 | `LAUNDRY_MANAGER` | Laundry Manager / مدیر لاندری | Laundry | `/laundry` | `laundry` | Laundry orders, pricing, service catalog, turnaround |
| 6 | `LAUNDRY_STAFF` | Laundry Employee / کارمند لاندری | Laundry | `/laundry` | `laundry` | Active laundry queue & pipeline status transitions |
| 7 | `HOUSEKEEPING_MANAGER` | Housekeeping Manager / مدیر خانه‌داری | Housekeeping | `/housekeeping` | `housekeeping` | All 300 rooms HK status, task assignment, inspections |
| 8 | `HOUSEKEEPING_STAFF` | Housekeeping Staff / کارمند خانه‌داری | Housekeeping | `/housekeeping` | `housekeeping` | Assigned rooms & tasks, cleaning status updates |
| 9 | `MAINTENANCE_STAFF` | Maintenance & Engineering / تأسیسات و مهندسی | Engineering | `/maintenance` | `maintenance` | Engineering tickets, parts waiting, room OOO escalation |
| 10 | `HOTEL_MANAGER` | Hotel General Manager / مدیر کل هتل | Executive | `/management` | `management` | Property-wide read/BI, approvals, folio adjustments, ops oversight |
| 11 | `SYSTEM_ADMIN` | System Administrator / مدیر سیستم | IT Admin | `/admin` | `admin` | System config, users/RBAC, immutable audit logs, demo reset |

---

## 2. Full Role × Permission Matrix (11 Roles × 33 Permissions)

Legend: **●** = Granted · **◐** = Scoped to active guest stay/room (`stayId` + `roomNumber`) · **—** = Denied (`403 Forbidden`)

| `PermissionCode` | `GUEST` | `RECEPTIONIST` | `RESTAURANT_MGR` | `KITCHEN_STAFF` | `LAUNDRY_MGR` | `LAUNDRY_STAFF` | `HK_MGR` | `HK_STAFF` | `MAINT_STAFF` | `HOTEL_MGR` | `SYSTEM_ADMIN` |
|---|:---:|:---:|:---:|:---:|:---:|:---:|:---:|:---:|:---:|:---:|:---:|
| **Rooms & Stays** | | | | | | | | | | | |
| `rooms:read` | ◐ | ● | ● | — | ● | — | ● | ● | ● | ● | ● |
| `rooms:write` | — | ● | — | — | — | — | — | — | — | ● | ● |
| `rooms:checkin` | — | ● | — | — | — | — | — | — | — | ● | — |
| `rooms:checkout` | — | ● | — | — | — | — | — | — | — | ● | — |
| **Reservations & Extensions** | | | | | | | | | | | |
| `reservations:read` | ◐ | ● | — | — | — | — | — | — | — | ● | ● |
| `reservations:write` | — | ● | — | — | — | — | — | — | — | ● | — |
| `extensions:approve` | — | ● | — | — | — | — | — | — | — | ● | — |
| **Folio & Finance** | | | | | | | | | | | |
| `folio:read` | ◐ | ● | — | — | — | — | — | — | — | ● | ● |
| `folio:post` | — | ● | ● | — | ● | — | — | — | — | ● | — |
| `folio:adjust` | — | — | — | — | — | — | — | — | — | ● | — |
| `folio:pay` | ◐ | ● | — | — | — | — | — | — | — | ● | — |
| **Restaurant & KDS** | | | | | | | | | | | |
| `restaurant:read` | ◐ | ● | ● | ● | — | — | — | — | — | ● | ● |
| `restaurant:orders` | ◐¹ | — | ● | ● | — | — | — | — | — | ● | — |
| `restaurant:menu` | — | — | ● | — | — | — | — | — | — | ● | ● |
| `restaurant:hours` | — | — | ● | — | — | — | — | — | — | ● | ● |
| **Laundry & Valet** | | | | | | | | | | | |
| `laundry:read` | ◐ | ● | — | — | ● | ● | — | — | — | ● | ● |
| `laundry:orders` | ◐¹ | — | — | — | ● | ● | — | — | — | ● | — |
| `laundry:config` | — | — | — | — | ● | — | — | — | — | ● | ● |
| **Housekeeping** | | | | | | | | | | | |
| `housekeeping:read` | ◐ | ● | — | — | — | — | ● | ● | — | ● | ● |
| `housekeeping:assign` | — | — | — | — | — | — | ● | — | — | ● | — |
| `housekeeping:update` | ◐² | — | — | — | — | — | ● | ● | — | ● | — |
| **Maintenance & Engineering** | | | | | | | | | | | |
| `maintenance:read` | ◐ | ● | — | — | — | — | ● | — | ● | ● | ● |
| `maintenance:write` | ◐³ | ● | — | — | — | — | ● | ●³ | ● | ● | — |
| `maintenance:escalate` | — | ● | — | — | — | — | ● | — | ● | ● | — |
| **Guest Experience & Operations Hub** | | | | | | | | | | | |
| `concierge:manage` | — | ● | — | — | — | — | — | — | — | ● | — |
| `spa:manage` | — | ● | — | — | — | — | — | — | — | ● | — |
| `events:manage` | — | ● | — | — | — | — | — | — | — | ● | — |
| `inventory:manage` | — | — | ● | — | ● | — | ● | — | ● | ● | ● |
| **Executive BI & Administration** | | | | | | | | | | | |
| `analytics:read` | — | — | ● | — | ● | — | ● | — | — | ● | ● |
| `admin:config` | — | — | — | — | — | — | — | — | — | — | ● |
| `admin:users` | — | — | — | — | — | — | — | — | — | — | ● |
| `admin:audit` | — | — | — | — | — | — | — | — | — | ● | ● |
| `demo:reset` | — | — | — | — | — | — | — | — | — | — | ● |

### Scoped Guest Notes (`◐`)
1. **`GUEST` (`restaurant:orders`, `laundry:orders`):** May **create** and **view** orders strictly for their own active `stayId` / room `1208`. May **never** transition kitchen/laundry fulfillment states (`ACCEPTED`, `PREPARING`, `WASHING`, `READY`, `DELIVERED`) or set prices/totals (server computes all totals authoritatively from catalog items).
2. **`GUEST` (`housekeeping:update`):** May **submit** amenity/cleaning requests (`AMENITY_REQUEST`, `EXTRA_TOWELS`, `TURNDOWN`, etc.) and toggle `DO_NOT_DISTURB` for their own room only. Cannot mark rooms `INSPECTED` or `READY`.
3. **`GUEST` / `HOUSEKEEPING_STAFF` (`maintenance:write`):** May **report** new issues scoped to their room (`GUEST`) or inspected rooms (`HOUSEKEEPING_STAFF`). Cannot verify, close, or lift an `OUT_OF_ORDER` lock on rooms.

> **Least-Privilege Separation Note:** `SYSTEM_ADMIN` intentionally does **not** hold transactional operational write permissions like `rooms:checkin`, `rooms:checkout`, `folio:post`, `folio:adjust`, or `folio:pay` — preventing silent financial manipulation by IT administrators. Every privileged administrative mutation is recorded in the immutable audit log.

---

## 3. Visible Navigation Items by Role

| Role | Primary Portal Navigation Items |
|---|---|
| **`GUEST`** (`/guest/room/1208`) | Suite Overview · In-Room Dining · Laundry & Valet · Housekeeping & Amenities · Maintenance Request · Concierge · Spa & Wellness · Stay Extension · My Folio & Payment · Messages · Hotel Guide |
| **`RECEPTIONIST`** (`/reception`) | 300-Room Rack · Arrivals & Departures · Check-In / Check-Out · Reservations · Extension Requests · Guest Folios & Payments · Messages · Concierge / Spa / Events |
| **`RESTAURANT_MANAGER`** (`/restaurant`) | Live KDS Board · Order Queue · Menu & Pricing · Operating Hours · Room-Service Analytics · F&B Inventory |
| **`KITCHEN_STAFF`** (`/restaurant`) | Live KDS Board (Station View) · Active Prep Queue · Completed Orders |
| **`LAUNDRY_MANAGER`** (`/laundry`) | Order Pipeline (9-Stage) · Express Queue · Service Catalog & Pricing · Turnaround Analytics · Linen Inventory |
| **`LAUNDRY_STAFF`** (`/laundry`) | Active Pickup Queue · Processing Pipeline · Ready for Delivery |
| **`HOUSEKEEPING_MANAGER`** (`/housekeeping`) | Floor Readiness Board · Room Assignment · Inspection Queue · Guest Requests · Turndown Schedule · Supplies Inventory |
| **`HOUSEKEEPING_STAFF`** (`/housekeeping`) | My Assigned Rooms · Cleaning Checklists · Guest Amenity Requests · Report Maintenance Issue |
| **`MAINTENANCE_STAFF`** (`/maintenance`) | Ticket Queue · Urgent / OOO Rooms · Preventive Tasks · Spare Parts Inventory |
| **`HOTEL_MANAGER`** (`/management`) | Executive KPI Dashboard · Revenue & ADR/RevPAR · Department SLA Performance · Folio Adjustments & Exceptions · Approvals · Audit Log (Read) · Operations Hub |
| **`SYSTEM_ADMIN`** (`/admin`) | System Overview · Users & RBAC Matrix · Hotel & Integration Config · Immutable Audit Log · API / Socket Health · Demo Environment Reset |

---

## 4. Critical Security Invariants

These invariants are **non-negotiable** across both backend API guards and frontend UX handling:

### 1. Strict Guest Room Scope Isolation (`Room 1208` / Anti-IDOR)
- A `GUEST` token carries `{ sub, role: 'GUEST', roomNumber: '1208', stayId, sessionVersion }`.
- Any API request or Socket.IO subscription attempting to read or mutate another room (e.g., `/rooms/1209`, `/folio/1209`, `/guest/room/0501`) **MUST** return **`403 Forbidden`**, even if the resource UUID is valid and known.
- `roomNumber` and `stayId` are **always derived from the verified JWT session**, never trusted from request body/query/route params.
- On the frontend, visiting `/guest/room/:otherRoom` while authenticated as Room `1208` renders a blocking `ErrorBanner` (`403 Scope Violation`) and offers a safe redirect back to `/guest/room/1208`.

### 2. Immediate Checkout Session Revocation (`sessionVersion`)
- Every stay maintains an integer `sessionVersion` (incremented atomically on checkout, room move, or forced sign-out).
- The `JwtAuthGuard` compares the token's `sessionVersion` against the active database record on every protected HTTP request and Socket.IO handshake.
- Immediately upon Front Desk check-out of Room `1208`:
  1. `stay.status` transitions to `CHECKED_OUT` and `stay.sessionVersion` increments.
  2. Server emits `SocketEvents.SESSION_REVOKED` (`session:revoked`) to the guest's socket room.
  3. All subsequent API calls using the old guest JWT return **`401 Unauthorized`**.
  4. The Guest Portal client immediately clears local session tokens, disconnects Socket.IO, and displays the graceful checkout farewell state.

### 3. No Self-Escalation & Role Integrity
- Users can **never** modify their own `role`, `permissions`, `departmentCode`, or `isActive` flag (`PATCH /users/:self` strictly strips/rejects privilege fields).
- `SYSTEM_ADMIN` cannot silently grant themselves operational financial permissions without creating a tamper-evident audit entry.
- Demo Role Switcher endpoints are gated strictly behind the server environment flag (`DEMO_MODE=true`) and must never be enabled in production deployments.

### 4. Server-Authoritative Pricing & Folio Integrity
- Cart prices, service charges, taxes, discounts, and currency conversions are **always recalculated server-side** from the canonical catalog database (`MoneyBreakdown`). Client-supplied `totalCents` or `unitPriceCents` are ignored/rejected.
- Folio mutations are append-only ledger entries (`PENDING` → `POSTED` → `VOIDED`). Voiding or adjusting a posted entry requires `folio:adjust` (`HOTEL_MANAGER` only), a mandatory reason string, and writes an offsetting entry rather than deleting history.

### 5. Immutable Audit Trail (`admin:audit`)
- Every security-sensitive and operational state mutation writes an append-only audit record capturing:
  - `actorId`, `actorRole`, `impersonation/isDemoSession`
  - `action` (e.g., `ROOM_CHECKOUT`, `FOLIO_ADJUST`, `EXTENSION_APPROVE`, `USER_ROLE_CHANGE`, `MAINTENANCE_OOO_SET`, `DEMO_RESET`)
  - `entityType`, `entityId`, `roomNumber`
  - `beforeSnapshot` / `afterSnapshot` (redacting PII tokens, passwords, and card data)
  - `requestId`, `ipAddress`, `userAgent`, `createdAt` (UTC ISO-8601)
- No role — including `SYSTEM_ADMIN` — can update or delete existing audit rows via the API.

### 6. Idempotency & Real-Time Channel Isolation
- Mutating financial/order endpoints (`POST /restaurant/orders`, `POST /laundry/orders`, `POST /folio/payments`) require an `Idempotency-Key` header to prevent duplicate charges on double-taps or flaky Wi-Fi.
- Socket.IO rooms are partitioned by role/department and stay (`stay:<stayId>`, `dept:kitchen`, `dept:laundry`, `dept:housekeeping`, `dept:maintenance`, `dept:reception`, `dept:management`). A `GUEST` socket can join **only** its own `stay:<stayId>` room — never `dept:*` operational broadcasts.

---

## 5. Demo Reset Guardrail (`demo:reset`)
- `demo:reset` is restricted solely to `SYSTEM_ADMIN` (and gated by `DEMO_MODE=true`).
- Confirming a reset in the Admin UI requires an explicit typed/modal confirmation and broadcasts `SocketEvents.DEMO_RESET` (`demo:reset`) so all connected portals cleanly reload fresh seeded state for the 300-room hotel.
