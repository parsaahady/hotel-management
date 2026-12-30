# Aurelia Hotel OS — REST & WebSocket API Contracts

**Document ID:** `API-001`  
**Version:** `1.0.0`  
**Status:** Baseline Contract Specification (Phase 1)  
**Base REST URL:** `http://localhost:4100/api` (prod: `https://<host>/api`)  
**WebSocket Namespace:** `ws://localhost:4100/ws` (prod: `wss://<host>/ws`)  
**Shared Contracts:** `@hotel-os/shared` (`PermissionCode`, `RoleCode`, `SocketEvents`)

---

## 1. Global Conventions & Standards

### Authentication & Headers
| Header | Required | Purpose |
|---|---|---|
| `Authorization` | Protected routes | `Bearer <HS256 JWT>` |
| `Content-Type` | `POST`/`PATCH`/`PUT` | `application/json` |
| `Idempotency-Key` | Mutating financial/order endpoints | Client-generated UUID/key (max 128 chars). Replays with same key return original committed resource (`200 OK` / `201 Created`) without duplicate DB writes |
| `X-Correlation-Id` | Optional (server generates if absent) | Distributed trace / audit correlation ID echoed in responses and `AuditLog` |
| `Accept-Language` | Optional | `en` (default) or `fa` for localized labels/errors |

### Standard Success & Paginated Response
- **Single resource:** Returns entity DTO directly (or `{ data, meta }` on list endpoints).
- **Pagination query params:** `?page=1&limit=25&sortBy=createdAt&sortDir=desc` (server clamps `limit <= 100`).
- **Paginated envelope:**
  ```json
  {
    "items": [],
    "meta": { "page": 1, "limit": 25, "total": 300, "totalPages": 12 }
  }
  ```

### Standard Error Response
```json
{
  "statusCode": 403,
  "error": "Forbidden",
  "code": "ROOM_SCOPE_VIOLATION",
  "message": "Guest token is not authorized to access room 1209",
  "correlationId": "req_9f38b1a2",
  "timestamp": "2026-12-29T12:20:00.000Z",
  "path": "/api/guest/room/1209/folio"
}
```

### Permission Legend
- `Public` — No JWT required (rate-limited).
- `Auth` — Any valid authenticated JWT (`JwtAuthGuard`).
- `GUEST (RoomScope)` — `GUEST` role enforced by `RoomScopeGuard` (`jwt.roomNumber === :roomNumber` and `jwt.stayId === activeStay.id` and `jwt.sessionVersion === activeStay.guestSessionVersion`). Staff with explicit domain permission may also query where noted.
- `DEMO_MODE` — Endpoint strictly active only when server env `DEMO_MODE=true`; returns `404 Not Found` / `403 Forbidden` when `DEMO_MODE=false`.
- All other tokens correspond verbatim to `PermissionCode` in `packages/shared/src/index.ts`.

---

## 2. Health & System Endpoints

| Method | Path | Required Permission | Idempotency | Emitted Socket.IO Event | Notes |
|---|---|---|---|---|---|
| `GET` | `/api/health` | `Public` | Safe (read) | — | Liveness probe (`status`, `version`, `uptimeSec`, `demoMode`) |
| `GET` | `/api/health/ready` | `Public` | Safe (read) | — | Readiness probe (DB `SELECT 1`, outbox pending count, Redis status if enabled) |

---

## 3. Auth Endpoints (`/api/auth`)

| Method | Path | Required Permission | Idempotency | Emitted Socket.IO Event | Notes |
|---|---|---|---|---|---|
| `POST` | `/api/auth/login` | `Public` (strict rate limit) | Non-idempotent | — | Email + password login (bcrypt); returns `{ accessToken, expiresIn, user }` |
| `POST` | `/api/auth/guest-login` | `Public` (strict rate limit) | Non-idempotent | — | Room number + guest surname / access code for active stay; issues room-scoped JWT with `stayId` + `sessionVersion` |
| `GET` | `/api/auth/me` | `Auth` | Safe (read) | — | Returns `AuthUserSummary` with active role, permissions, `roomNumber`, `stayId`, `isDemoSession` |
| `POST` | `/api/auth/logout` | `Auth` | Idempotent | — | Invalidates current session (optional `tokenVersion` bump for full staff logout) |

---

## 4. Demo Endpoints (`/api/demo` — Guarded by `DEMO_MODE=true`)

| Method | Path | Required Permission | Idempotency | Emitted Socket.IO Event | Notes |
|---|---|---|---|---|---|
| `GET` | `/api/demo/accounts` | `Public` (`DEMO_MODE`) | Safe (read) | — | Lists available demo personas & target routes (no plaintext secrets exposed in prod) |
| `POST` | `/api/demo/switch-role` | `Public` (`DEMO_MODE`, rate-limited) | Non-idempotent | — | Body `{ role: RoleCode, roomNumber?: string }`; mints demo JWT (`isDemoSession: true`) for instant presentation switching |
| `POST` | `/api/demo/reset` | `demo:reset` (`DEMO_MODE`) | Serialized mutex | `demo:reset` | Drops/re-seeds deterministic 300-room dataset (room `1208` restored); revokes stale sessions |

---

## 5. Guest Portal Endpoints (`/api/guest/room/:roomNumber/...`)

All routes under this prefix enforce **`RoomScopeGuard`**: a `GUEST` JWT issued for Room `1208` attempting to access `/api/guest/room/1209/*` is immediately rejected with **`403 Forbidden`** and logged in `AuditLog`.

| Method | Path | Required Permission | Idempotency | Emitted Socket.IO Event | Notes |
|---|---|---|---|---|---|
| `GET` | `/api/guest/room/:roomNumber/overview` | `GUEST (RoomScope)` | Safe (read) | — | Active stay summary, room info, hotel info, unread message count, quick status badges |
| `GET` | `/api/guest/room/:roomNumber/folio` | `GUEST (RoomScope)` | Safe (read) | — | Read-only itemized folio entries + `MoneyBreakdown` balance |
| `POST` | `/api/guest/room/:roomNumber/extensions` | `GUEST (RoomScope)` | `Idempotency-Key` | `extension:created` | Submit `StayExtensionRequest` (`requestedCheckOutAt`, `guestNotes`) with quoted minor-unit preview |
| `GET` | `/api/guest/room/:roomNumber/extensions` | `GUEST (RoomScope)` | Safe (read) | — | List extension requests for current stay |
| `GET` | `/api/guest/room/:roomNumber/restaurants` | `GUEST (RoomScope)` | Safe (read) | — | Active restaurants, working hours, open/closed status, bilingual categories & menu items |
| `GET` | `/api/guest/room/:roomNumber/restaurant/orders` | `GUEST (RoomScope)` | Safe (read) | — | Guest's room-service / dine-in orders for current stay |
| `POST` | `/api/guest/room/:roomNumber/restaurant/orders` | `GUEST (RoomScope)` | `Idempotency-Key` | `order:created`, `folio:updated` | Creates `RestaurantOrder` + posts `FolioEntry` atomically (server recalculates totals via `decimal.js`) |
| `POST` | `/api/guest/room/:roomNumber/restaurant/reservations` | `GUEST (RoomScope)` | `Idempotency-Key` | — | Book a dining table within working hours |
| `GET` | `/api/guest/room/:roomNumber/laundry/config` | `GUEST (RoomScope)` | Safe (read) | — | Laundry pricing catalog, working hours, turnaround times |
| `GET` | `/api/guest/room/:roomNumber/laundry/orders` | `GUEST (RoomScope)` | Safe (read) | — | Guest's laundry orders for current stay |
| `POST` | `/api/guest/room/:roomNumber/laundry/orders` | `GUEST (RoomScope)` | `Idempotency-Key` | `laundry:created`, `folio:updated` | Creates `LaundryOrder` + posts `FolioEntry` atomically |
| `GET` | `/api/guest/room/:roomNumber/housekeeping/tasks` | `GUEST (RoomScope)` | Safe (read) | — | List cleaning/amenity requests for this room |
| `POST` | `/api/guest/room/:roomNumber/housekeeping/tasks` | `GUEST (RoomScope)` | `Idempotency-Key` | `housekeeping:updated` | Request full clean, turndown, extra towels/pillows/water/toiletries/baby cot |
| `PATCH` | `/api/guest/room/:roomNumber/dnd` | `GUEST (RoomScope)` | Idempotent | `room:updated`, `housekeeping:updated` | Toggle Do Not Disturb (`{ dndActive: boolean }`) |
| `GET` | `/api/guest/room/:roomNumber/maintenance/tickets` | `GUEST (RoomScope)` | Safe (read) | — | List maintenance issues reported by guest for this room |
| `POST` | `/api/guest/room/:roomNumber/maintenance/tickets` | `GUEST (RoomScope)` | `Idempotency-Key` | `maintenance:updated` | Report room issue (`title`, `description`, `category`, `priority`) |
| `GET` | `/api/guest/room/:roomNumber/concierge/requests` | `GUEST (RoomScope)` | Safe (read) | — | List guest concierge requests |
| `POST` | `/api/guest/room/:roomNumber/concierge/requests` | `GUEST (RoomScope)` | `Idempotency-Key` | `concierge:updated` | Request airport transfer, taxi, tour, luggage, special experience |
| `GET` | `/api/guest/room/:roomNumber/spa/services` | `GUEST (RoomScope)` | Safe (read) | — | Browse wellness/spa treatments |
| `GET` | `/api/guest/room/:roomNumber/spa/appointments` | `GUEST (RoomScope)` | Safe (read) | — | Guest's booked spa appointments |
| `POST` | `/api/guest/room/:roomNumber/spa/appointments` | `GUEST (RoomScope)` | `Idempotency-Key` | `spa:updated`, `folio:updated` | Book spa treatment & post charge to folio |
| `GET` | `/api/guest/room/:roomNumber/directory` | `GUEST (RoomScope)` | Safe (read) | — | Bilingual hotel A–Z directory |
| `GET` | `/api/guest/room/:roomNumber/offers` | `GUEST (RoomScope)` | Safe (read) | — | Active `SpecialOffer` promotions |
| `GET` | `/api/guest/room/:roomNumber/messages` | `GUEST (RoomScope)` | Safe (read) | — | Room ↔ Reception message thread |
| `POST` | `/api/guest/room/:roomNumber/messages` | `GUEST (RoomScope)` | `Idempotency-Key` | `message:created` | Send message to front desk |
| `POST` | `/api/guest/room/:roomNumber/feedback` | `GUEST (RoomScope)` | `Idempotency-Key` | `analytics:refresh` | Submit rating (`1–5`), NPS (`0–10`), department comment |

---

## 6. Rooms & Reception Endpoints (`/api/rooms`)

| Method | Path | Required Permission | Idempotency | Emitted Socket.IO Event | Notes |
|---|---|---|---|---|---|
| `GET` | `/api/rooms` | `rooms:read` | Safe (read) | — | 300-room board with filters (`floor`, `roomType`, `occupancyStatus`, `housekeepingStatus`, `maintenanceStatus`, `search`) |
| `GET` | `/api/rooms/summary` | `rooms:read` | Safe (read) | — | Aggregated counts across all 3 status axes for KPI chips |
| `GET` | `/api/rooms/:roomNumber` | `rooms:read` | Safe (read) | — | Full room detail, active stay, open tasks/tickets, folio balance |
| `PATCH` | `/api/rooms/:roomNumber/status` | `rooms:write` | Optimistic `version` | `room:updated` | Update `housekeepingStatus` or `maintenanceStatus` (reason logged) |
| `POST` | `/api/rooms/:roomNumber/check-in` | `rooms:checkin` | `Idempotency-Key` | `room:updated`, `analytics:refresh` | Activates `Stay`, opens `Folio`, assigns room (`OCCUPIED`), creates `RoomAssignment`, posts room charge if enabled |
| `POST` | `/api/rooms/:roomNumber/check-out` | `rooms:checkout` | `Idempotency-Key` | `session:revoked`, `room:updated`, `housekeeping:updated`, `analytics:refresh` | Settles/verifies folio, bumps `Stay.guestSessionVersion` (revokes guest JWT), sets room `VACANT` + `DIRTY`, spawns `FULL_CLEAN` task |
| `POST` | `/api/rooms/:roomNumber/move` | `rooms:write` | `Idempotency-Key` | `room:updated` | Moves active stay to target vacant/ready room, updates `RoomAssignment` history |
| `GET` | `/api/rooms/:roomNumber/messages` | `rooms:read` | Safe (read) | — | Staff view of room message thread |
| `POST` | `/api/rooms/:roomNumber/messages` | `rooms:write` | `Idempotency-Key` | `message:created` | Reception replies to guest room |

---

## 7. Reservations & Stay Extensions (`/api/reservations`, `/api/extensions`)

| Method | Path | Required Permission | Idempotency | Emitted Socket.IO Event | Notes |
|---|---|---|---|---|---|
| `GET` | `/api/reservations` | `reservations:read` | Safe (read) | — | Search/filter by status, date window, room type, guest name, confirmation code |
| `GET` | `/api/reservations/:id` | `reservations:read` | Safe (read) | — | Reservation detail with guest & preferences |
| `POST` | `/api/reservations` | `reservations:write` | `Idempotency-Key` | `room:updated`, `analytics:refresh` | Creates booking with overlap check & `decimal.js` rate quote |
| `PATCH` | `/api/reservations/:id` | `reservations:write` | Idempotent | `room:updated` | Modify dates, room type, assigned room, special requests |
| `POST` | `/api/reservations/:id/cancel` | `reservations:write` | Idempotent | `room:updated`, `analytics:refresh` | Transitions to `CANCELLED` with cancellation reason |
| `GET` | `/api/extensions` | `reservations:read` | Safe (read) | — | List all `StayExtensionRequest` items (filter by `status=PENDING`) |
| `POST` | `/api/extensions/:id/approve` | `extensions:approve` | `Idempotency-Key` | `extension:updated`, `folio:updated`, `room:updated`, `analytics:refresh` | Approves extension, checks availability, updates `Stay.plannedCheckOutAt`, posts additional room charge to folio |
| `POST` | `/api/extensions/:id/reject` | `extensions:approve` | Idempotent | `extension:updated` | Rejects extension with `decisionNotes` |

---

## 8. Folio & Finance Ledger (`/api/folios`, `/api/payments`, `/api/refunds`)

| Method | Path | Required Permission | Idempotency | Emitted Socket.IO Event | Notes |
|---|---|---|---|---|---|
| `GET` | `/api/folios` | `folio:read` | Safe (read) | — | List active/settled folios with balance filters |
| `GET` | `/api/folios/:folioId` | `folio:read` | Safe (read) | — | Full folio statement, entries, payments, refunds & reconciliation check |
| `GET` | `/api/folios/by-room/:roomNumber` | `folio:read` | Safe (read) | — | Active stay folio lookup by room number |
| `POST` | `/api/folios/:folioId/entries` | `folio:post` | `Idempotency-Key` (**Required**) | `folio:updated`, `analytics:refresh` | Post immutable charge (`ROOM_CHARGE`, `RESTAURANT`, `LAUNDRY`, `SPA`, `CONCIERGE`, etc.); recomputes totals |
| `POST` | `/api/folios/:folioId/entries/:entryId/void` | `folio:adjust` | `Idempotency-Key` (**Required**) | `folio:updated`, `analytics:refresh` | Marks original `VOIDED` and inserts linked compensating `ADJUSTMENT` entry (never deletes) |
| `POST` | `/api/folios/:folioId/adjustments` | `folio:adjust` | `Idempotency-Key` (**Required**) | `folio:updated`, `analytics:refresh` | Post signed compensating adjustment or discount with mandatory `reason` |
| `POST` | `/api/folios/:folioId/payments` | `folio:pay` | `Idempotency-Key` (**Required**) | `folio:updated`, `analytics:refresh` | Charges via `IPaymentAdapter` (tokenized/simulated, zero raw PAN/CVV), records `Payment` + credit `FolioEntry` |
| `POST` | `/api/payments/:paymentId/refunds` | `folio:adjust` | `Idempotency-Key` (**Required**) | `folio:updated`, `analytics:refresh` | Issues partial/full refund via `IPaymentAdapter`, creates `Refund` + compensating `REFUND` `FolioEntry` |

---

## 9. Restaurant, Menu & KDS Endpoints (`/api/restaurant`)

| Method | Path | Required Permission | Idempotency | Emitted Socket.IO Event | Notes |
|---|---|---|---|---|---|
| `GET` | `/api/restaurant/outlets` | `restaurant:read` | Safe (read) | — | List outlets with working hours & current open/closed status |
| `GET` | `/api/restaurant/menu` | `restaurant:read` | Safe (read) | — | Full categories & items (`?restaurantId=...`) |
| `POST` | `/api/restaurant/menu/items` | `restaurant:menu` | `Idempotency-Key` | `restaurant:config-updated` | Create menu item (price in `*Cents`) |
| `PATCH` | `/api/restaurant/menu/items/:id` | `restaurant:menu` | Idempotent | `restaurant:config-updated` | Update price, bilingual copy, allergens, or availability (86'd) |
| `PUT` | `/api/restaurant/outlets/:id/hours` | `restaurant:hours` | Idempotent | `restaurant:config-updated` | Replace 7-day `RestaurantWorkingHours` schedule |
| `PATCH` | `/api/restaurant/outlets/:id/toggle` | `restaurant:hours` | Idempotent | `restaurant:config-updated` | Enable/disable outlet or room service acceptance |
| `GET` | `/api/restaurant/orders` | `restaurant:read` | Safe (read) | — | KDS board / order queue filterable by `status`, `restaurantId`, `channel`, `roomNumber` |
| `POST` | `/api/restaurant/orders` | `restaurant:orders` | `Idempotency-Key` | `order:created`, `folio:updated` | Staff-entered POS/phone order (links to room folio if `ROOM_SERVICE`) |
| `PATCH` | `/api/restaurant/orders/:id/status` | `restaurant:orders` | Validated FSM | `order:updated`, `analytics:refresh` | Transitions: `NEW → ACCEPTED → PREPARING → READY → DELIVERED` (or `CANCELLED` with compensating void) |
| `GET` | `/api/restaurant/tables` | `restaurant:read` | Safe (read) | — | Dining room table map |
| `GET` | `/api/restaurant/reservations` | `restaurant:read` | Safe (read) | — | Table reservation list |
| `POST` | `/api/restaurant/reservations` | `restaurant:orders` | `Idempotency-Key` | — | Create/confirm table reservation |
| `PATCH` | `/api/restaurant/reservations/:id` | `restaurant:orders` | Idempotent | — | Seat/cancel/update table reservation |

---

## 10. Laundry Endpoints (`/api/laundry`)

| Method | Path | Required Permission | Idempotency | Emitted Socket.IO Event | Notes |
|---|---|---|---|---|---|
| `GET` | `/api/laundry/config` | `laundry:read` | Safe (read) | — | Rates, express surcharge bps, turnaround hours, working hours |
| `PATCH` | `/api/laundry/config` | `laundry:config` | Idempotent | `laundry:config-updated` | Update surcharge, turnaround, accepting-orders toggle, price catalog |
| `PUT` | `/api/laundry/hours` | `laundry:config` | Idempotent | `laundry:config-updated` | Update 7-day `LaundryWorkingHours` |
| `GET` | `/api/laundry/orders` | `laundry:read` | Safe (read) | — | Operational queue filtered by `status`, `serviceType`, `isExpress`, `roomNumber` |
| `POST` | `/api/laundry/orders` | `laundry:orders` | `Idempotency-Key` | `laundry:created`, `folio:updated` | Staff-entered laundry order posted to room folio |
| `PATCH` | `/api/laundry/orders/:id/status` | `laundry:orders` | Validated FSM | `laundry:updated`, `analytics:refresh` | Transitions: `NEW → PICKUP_SCHEDULED → COLLECTED → WASHING → DRYING → IRONING → QUALITY_CHECK → READY → DELIVERED` |
| `PATCH` | `/api/laundry/orders/:id/assign` | `laundry:orders` | Idempotent | `laundry:updated` | Assign laundry employee |

---

## 11. Housekeeping & Lost & Found (`/api/housekeeping`)

| Method | Path | Required Permission | Idempotency | Emitted Socket.IO Event | Notes |
|---|---|---|---|---|---|
| `GET` | `/api/housekeeping/board` | `housekeeping:read` | Safe (read) | — | Room cleaning matrix grouped by floor & `HousekeepingStatus` |
| `GET` | `/api/housekeeping/tasks` | `housekeeping:read` | Safe (read) | — | Task queue filterable by `status`, `priority`, `taskType`, `assignedToEmployeeId` |
| `POST` | `/api/housekeeping/tasks` | `housekeeping:assign` | `Idempotency-Key` | `housekeeping:updated` | Create cleaning/turndown/inspection/amenity task |
| `PATCH` | `/api/housekeeping/tasks/:id/assign` | `housekeeping:assign` | Idempotent | `housekeeping:updated` | Assign task to housekeeping employee |
| `PATCH` | `/api/housekeeping/tasks/:id/status` | `housekeeping:update` | Validated FSM | `housekeeping:updated`, `room:updated` | `PENDING → ASSIGNED → IN_PROGRESS → COMPLETED → INSPECTED`; updates room `HousekeepingStatus` |
| `GET` | `/api/housekeeping/lost-and-found` | `housekeeping:read` | Safe (read) | — | List lost-and-found ledger |
| `POST` | `/api/housekeeping/lost-and-found` | `housekeeping:update` | `Idempotency-Key` | — | Log newly found item |
| `PATCH` | `/api/housekeeping/lost-and-found/:id` | `housekeeping:assign` | Idempotent | — | Mark item claimed/disposed |

---

## 12. Maintenance, Assets & Preventive Schedules (`/api/maintenance`)

| Method | Path | Required Permission | Idempotency | Emitted Socket.IO Event | Notes |
|---|---|---|---|---|---|
| `GET` | `/api/maintenance/tickets` | `maintenance:read` | Safe (read) | — | Filterable by `status`, `priority`, `roomNumber`, `blocksRoom` |
| `POST` | `/api/maintenance/tickets` | `maintenance:write` | `Idempotency-Key` | `maintenance:updated`, `room:updated` | Create ticket; if `blocksRoom=true`, sets `Room.maintenanceStatus = OUT_OF_ORDER` |
| `PATCH` | `/api/maintenance/tickets/:id/status` | `maintenance:write` | Validated FSM | `maintenance:updated`, `room:updated` | `NEW → ASSIGNED → IN_PROGRESS → WAITING_PARTS → COMPLETED → VERIFIED → CLOSED`; restores `OPERATIONAL` when blocking tickets clear |
| `POST` | `/api/maintenance/tickets/:id/escalate` | `maintenance:escalate` | Idempotent | `maintenance:updated` | Escalates priority to `URGENT` and alerts management |
| `GET` | `/api/maintenance/assets` | `maintenance:read` | Safe (read) | — | Physical asset inventory (no live IoT telemetry) |
| `POST` | `/api/maintenance/assets` | `maintenance:write` | `Idempotency-Key` | — | Register new asset |
| `GET` | `/api/maintenance/preventive-schedules` | `maintenance:read` | Safe (read) | — | Upcoming PM schedules |
| `POST` | `/api/maintenance/preventive-schedules` | `maintenance:write` | `Idempotency-Key` | — | Create recurring PM interval |
| `POST` | `/api/maintenance/preventive-schedules/:id/run` | `maintenance:write` | `Idempotency-Key` | `maintenance:updated` | Generates `MaintenanceTicket` from PM schedule |

---

## 13. Concierge, Spa, Events, Inventory & Operations Hub

| Method | Path | Required Permission | Idempotency | Emitted Socket.IO Event | Notes |
|---|---|---|---|---|---|
| `GET` | `/api/concierge/requests` | `concierge:manage` | Safe (read) | — | Queue of guest concierge requests |
| `PATCH` | `/api/concierge/requests/:id` | `concierge:manage` | Idempotent | `concierge:updated`, `folio:updated` | Update status/vendor ref; optional folio posting when confirmed/completed |
| `GET` | `/api/spa/services` | `spa:manage` | Safe (read) | — | Spa treatment catalog |
| `POST` | `/api/spa/services` | `spa:manage` | `Idempotency-Key` | — | Add spa service |
| `GET` | `/api/spa/appointments` | `spa:manage` | Safe (read) | — | Spa schedule |
| `PATCH` | `/api/spa/appointments/:id` | `spa:manage` | Idempotent | `spa:updated` | Check-in, complete, or cancel appointment |
| `GET` | `/api/events` | `events:manage` | Safe (read) | — | Banquet / conference bookings |
| `POST` | `/api/events` | `events:manage` | `Idempotency-Key` | `analytics:refresh` | Create event booking |
| `PATCH` | `/api/events/:id` | `events:manage` | Idempotent | `analytics:refresh` | Update status / pricing |
| `GET` | `/api/inventory/items` | `inventory:manage` | Safe (read) | — | Stock items with low-stock indicator (`quantityOnHand <= reorderPoint`) |
| `POST` | `/api/inventory/items` | `inventory:manage` | `Idempotency-Key` | — | Create inventory SKU |
| `POST` | `/api/inventory/items/:id/movements` | `inventory:manage` | `Idempotency-Key` | — | Atomic `RECEIPT/ISSUE/ADJUSTMENT/WASTE` stock movement |
| `GET` | `/api/inventory/suppliers` | `inventory:manage` | Safe (read) | — | Approved supplier registry |
| `GET` | `/api/inventory/purchase-requests` | `inventory:manage` | Safe (read) | — | Replenishment requests |
| `POST` | `/api/inventory/purchase-requests` | `inventory:manage` | `Idempotency-Key` | — | Submit new purchase request |
| `PATCH` | `/api/inventory/purchase-requests/:id` | `inventory:manage` | Idempotent | — | Approve, order, receive, or reject PO |
| `GET` | `/api/operations/feedback` | `analytics:read` | Safe (read) | — | Guest feedback & NPS list |
| `GET` | `/api/operations/shift-handovers` | `Auth` (dept scoped) | Safe (read) | — | Department shift handovers |
| `POST` | `/api/operations/shift-handovers` | `Auth` (dept scoped) | `Idempotency-Key` | — | Create shift handover log |
| `GET` | `/api/operations/notifications` | `Auth` | Safe (read) | — | Current user's notification inbox |
| `PATCH` | `/api/operations/notifications/:id/read` | `Auth` | Idempotent | — | Mark notification read |

---

## 14. Analytics BI Endpoints (`/api/analytics`)

| Method | Path | Required Permission | Idempotency | Emitted Socket.IO Event | Notes |
|---|---|---|---|---|---|
| `GET` | `/api/analytics/executive-summary` | `analytics:read` | Safe (read) | — | Occupancy %, ADR, RevPAR, total revenue (`*Cents`), guest satisfaction, open urgent tickets |
| `GET` | `/api/analytics/revenue` | `analytics:read` | Safe (read) | — | Time-series revenue breakdown (`ROOM_CHARGE`, `RESTAURANT`, `LAUNDRY`, `SPA`, `CONCIERGE`, `TAX`) |
| `GET` | `/api/analytics/departments` | `analytics:read` | Safe (read) | — | Order volumes, average prep/turnaround SLA, completion rates per department |
| `GET` | `/api/analytics/rooms-health` | `analytics:read` | Safe (read) | — | Out-of-order rooms, dirty backlog, maintenance MTTR, top recurring asset faults |
| `GET` | `/api/analytics/feedback-summary` | `analytics:read` | Safe (read) | — | Average rating, NPS score distribution, rating by department |

Query params supported on BI routes: `?from=2026-12-01&to=2026-12-31&granularity=day|week|month`.

---

## 15. Admin Endpoints (`/api/admin`)

| Method | Path | Required Permission | Idempotency | Emitted Socket.IO Event | Notes |
|---|---|---|---|---|---|
| `GET` | `/api/admin/config` | `admin:config` | Safe (read) | — | Read `Hotel` & `HotelConfig` (rates in bps, check-in/out times, `demoModeEnabled`) |
| `PATCH` | `/api/admin/config` | `admin:config` | Idempotent | — | Update hotel configuration (logged in `AuditLog`) |
| `GET` | `/api/admin/integrations` | `admin:config` | Safe (read) | — | List `IntegrationConfig` entries (secrets masked; `IOT` marked out-of-scope/disabled) |
| `PATCH` | `/api/admin/integrations/:type` | `admin:config` | Idempotent | — | Enable/disable or switch mode (`SIMULATED/LIVE`) for software adapter |
| `GET` | `/api/admin/users` | `admin:users` | Safe (read) | — | List staff/admin users & employee links |
| `POST` | `/api/admin/users` | `admin:users` | `Idempotency-Key` | — | Create staff account (bcrypt hash, role assignment) |
| `PATCH` | `/api/admin/users/:id` | `admin:users` | Idempotent | — | Update role, active state (deactivating or changing role increments `tokenVersion`) |
| `GET` | `/api/admin/roles` | `admin:users` | Safe (read) | — | List all 11 roles and their mapped `PermissionCode` matrix |
| `GET` | `/api/admin/audit-logs` | `admin:audit` | Safe (read) | — | Search immutable `AuditLog` by actor, action, entityType, entityId, date range |
| `GET` | `/api/admin/outbox` | `admin:audit` | Safe (read) | — | Inspect `OutboxEvent` queue health, pending/failed counts, retry errors |
| `POST` | `/api/admin/outbox/:id/retry` | `admin:audit` | Idempotent | — | Re-queue a `FAILED` outbox event |

---

## 16. WebSocket `/ws` Event Catalog (All 18 Canonical `SocketEvents`)

### Connection Handshake
```ts
import { io } from 'socket.io-client';

const socket = io('http://localhost:4100/ws', {
  auth: { token: accessToken }, // HS256 JWT (no query-string tokens in production)
  transports: ['websocket', 'polling'],
});
```

### Canonical Server → Client Events
| Event Name (`SocketEvents`) | Routed Rooms | Payload Key Fields |
|---|---|---|
| `order:created` | `dept:RESTAURANT`, `dept:KITCHEN`, `room:{n}`, `management` | `orderId`, `orderNumber`, `roomNumber`, `channel`, `status`, `totalCents`, `currencyCode` |
| `order:updated` | `dept:RESTAURANT`, `dept:KITCHEN`, `room:{n}`, `management` | `orderId`, `orderNumber`, `roomNumber`, `status`, `previousStatus`, `updatedAt` |
| `laundry:created` | `dept:LAUNDRY`, `room:{n}`, `management` | `orderId`, `orderNumber`, `roomNumber`, `serviceType`, `isExpress`, `totalCents` |
| `laundry:updated` | `dept:LAUNDRY`, `room:{n}`, `management` | `orderId`, `orderNumber`, `roomNumber`, `status`, `previousStatus`, `estimatedReadyAt` |
| `housekeeping:updated` | `dept:HOUSEKEEPING`, `dept:RECEPTION`, `room:{n}` | `taskId`, `roomNumber`, `taskType`, `status`, `housekeepingStatus`, `assignedTo` |
| `room:updated` | `dept:RECEPTION`, `dept:HOUSEKEEPING`, `dept:MAINTENANCE`, `room:{n}`, `management` | `roomNumber`, `occupancyStatus`, `housekeepingStatus`, `maintenanceStatus`, `dndActive` |
| `maintenance:updated` | `dept:MAINTENANCE`, `dept:RECEPTION`, `room:{n}`, `management` | `ticketId`, `ticketNumber`, `roomNumber`, `status`, `priority`, `blocksRoom` |
| `folio:updated` | `dept:RECEPTION`, `room:{n}`, `management` | `folioId`, `folioNumber`, `roomNumber`, `balanceCents`, `entryId`, `entryType`, `amountCents` |
| `extension:created` | `dept:RECEPTION`, `room:{n}`, `management` | `extensionId`, `stayId`, `roomNumber`, `requestedCheckOutAt`, `quotedAdditionalCents` |
| `extension:updated` | `dept:RECEPTION`, `room:{n}`, `management` | `extensionId`, `stayId`, `roomNumber`, `status`, `plannedCheckOutAt` |
| `message:created` | `dept:RECEPTION`, `room:{n}` | `messageId`, `stayId`, `roomNumber`, `senderType`, `preview`, `createdAt` |
| `restaurant:config-updated` | `dept:RESTAURANT`, `dept:KITCHEN`, `management` | `restaurantId`, `isActive`, `changeType` (`MENU|HOURS|TOGGLE`) |
| `laundry:config-updated` | `dept:LAUNDRY`, `management` | `laundryServiceConfigId`, `isAcceptingOrders`, `changeType` |
| `concierge:updated` | `dept:CONCIERGE`, `dept:RECEPTION`, `room:{n}`, `management` | `requestId`, `roomNumber`, `requestType`, `status` |
| `spa:updated` | `dept:SPA`, `room:{n}`, `management` | `appointmentId`, `roomNumber`, `serviceName`, `startsAt`, `status` |
| `session:revoked` | `room:{n}` (matching `stayId` sockets) | `stayId`, `roomNumber`, `revokedVersion`, `reason` (`CHECKED_OUT`) |
| `demo:reset` | `global` (only when `DEMO_MODE=true`) | `resetAt`, `message` |
| `analytics:refresh` | `management` | `scope` (`REVENUE|OCCUPANCY|OPERATIONS|FEEDBACK`), `updatedAt` |

### Client → Server Events
No privileged mutations are executed purely over WebSockets. All state changes go through authenticated, validated, idempotent REST endpoints. The gateway supports only lightweight protocol events:
- `ping` → `pong` (heartbeat / latency check)
- `room:resync` → triggers client REST refetch hint (does **not** allow joining unauthorized rooms)
