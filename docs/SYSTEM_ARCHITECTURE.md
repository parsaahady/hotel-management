# Aurelia Hotel OS — System Architecture Specification

**Document ID:** `ARCH-001`  
**Version:** `1.0.0`  
**Status:** Baseline Architecture (Phase 1)  
**Owner:** Agent 4 — Backend, Database & Systems Architect  
**Scope:** Backend API (`apps/api`), Database Layer (`prisma`), Real-Time Gateway (`/ws`), Async Outbox, Shared Contracts (`packages/shared`), Production Topology

---

## 1. Architectural Style & Guiding Principles

Aurelia Hotel OS is designed as a **Modular Monolith** built on **NestJS + TypeScript + Prisma 6 + Socket.IO**. This delivers single-deploy operational simplicity for a 300-room luxury hotel while preserving clean bounded-context module boundaries that can be extracted into independent services only if future multi-property scale demands it.

### Core Architectural Principles
1. **Single Transactional Core:** Domain state mutations, financial folio postings, audit records, and outbound integration events (`OutboxEvent`) commit inside a **single ACID database transaction** (`prisma.$transaction`).
2. **Exact Monetary Arithmetic:** All monetary values are stored and transmitted as **integer minor units** (`*Cents`, ISO 4217 currency code). Taxes, service charges, discounts, and folio balances are computed exclusively with `decimal.js` (`ROUND_HALF_UP`). Floating-point arithmetic is prohibited for money.
3. **Three-Axis Room State Model:** Following enterprise PMS best practices (OPERA / Mews), room status is modeled as three orthogonal state machines rather than one overloaded enum:
   - `OccupancyStatus`: `VACANT | OCCUPIED | RESERVED_ARRIVAL | DUE_OUT`
   - `HousekeepingStatus`: `CLEAN | DIRTY | CLEANING | INSPECTED | READY | DO_NOT_DISTURB | OUT_OF_SERVICE`
   - `MaintenanceStatus`: `OPERATIONAL | MAINTENANCE_REQUIRED | OUT_OF_ORDER`
4. **Local Zero-Dependency Parity with Production:** Local development and executive demos run cleanly on **SQLite** + an **in-process `OutboxWorker`**. Production switches seamlessly to **PostgreSQL 16 + Redis 7 (BullMQ + Socket.IO Redis Adapter)** without rewriting domain logic.
5. **Strict Software-Only Boundary:** Physical hardware/IoT integrations (smart locks, HVAC, energy relays, occupancy sensors, TV controllers) are **strictly out of scope**. External software integrations (PMS, POS, Payment, Messaging, OTA) sit behind typed adapter interfaces with clearly labeled **Simulated** adapters in local/demo environments.
6. **Zero-Trust Authorization & Anti-IDOR:** Every REST endpoint and WebSocket room subscription is guarded by default-deny authentication, fine-grained RBAC (`PermissionsGuard`), and guest room scoping (`RoomScopeGuard`) with instant checkout session revocation via `guestSessionVersion`.

---

## 2. Monorepo & Runtime Topology

```text
hotel-os/
├── packages/shared/       # @hotel-os/shared — canonical enums, permissions, SocketEvents, DTO types (zero runtime deps)
├── apps/api/              # @hotel-os/api — NestJS modular monolith, Prisma 6, Socket.IO (/ws), OutboxWorker
│   └── prisma/
│       ├── schema.prisma             # Active SQLite schema (local zero-dependency)
│       ├── schema.postgresql.prisma  # Production PostgreSQL 16 mirror schema
│       ├── seed.ts                   # Deterministic 300-room dataset & demo identities
│       └── data/hotel-os.db          # Local SQLite database file (WAL mode, FK enforced)
├── apps/web/              # @hotel-os/web — React 19 + Vite + Tailwind v4 (EN/FA RTL/LTR)
├── docs/                  # Architecture, PRD, design system, security, QA artifacts
└── docker-compose.yml     # Production PostgreSQL 16 + Redis 7 stack
```

### Assigned Network Ports (Host Environment)
| Service | Local Address | Notes |
|---|---|---|
| Backend API (REST + Swagger) | `http://localhost:4100/api` | Global prefix `/api`; health check at `/api/health` |
| Socket.IO Gateway | `http://localhost:4100/ws` | Dedicated namespace `/ws` (upgrade to `wss://` in prod) |
| Frontend Web App (Vite) | `http://localhost:4200` | Dev proxy routes `/api` and `/socket.io` / `/ws` → `:4100` |
| PostgreSQL 16 (Prod / Docker) | `postgres:5432` | Defined in `docker-compose.yml` |
| Redis 7 (Prod / Docker) | `redis:6379` | Defined in `docker-compose.yml` (AOF persistence enabled) |

---

## 3. High-Level System Architecture Diagram

```mermaid
flowchart LR
  subgraph Clients["Presentation Layer (React 19 + Vite :4200)"]
    GT["Guest Tablet Portal (/guest/room/:roomNumber)"]
    DC["Dept Consoles (Reception, KDS, Laundry, HK, Maint)"]
    OPS["Operations Hub (Concierge, Spa, Events, Inventory)"]
    BI["Management BI & Executive Console"]
    ADM["System Admin & Demo Switcher"]
  end

  subgraph Edge["Transport & Security Edge (:4100)"]
    REST["REST API (/api/*) - Helmet, CORS, Throttler, ValidationPipe"]
    WS["Socket.IO Gateway (/ws) - JWT Auth, Room Scoping"]
    GUARDS["AuthGuard (HS256) + PermissionsGuard + RoomScopeGuard"]
  end

  subgraph Core["NestJS Modular Monolith (Domain Modules)"]
    AUTH["Auth & Demo Module"]
    FRONT["Rooms, Reservations & Extensions"]
    FB["Restaurant / KDS & Menu Module"]
    LAUNDRY["Laundry & Services Module"]
    HK["Housekeeping & Lost-and-Found"]
    MAINT["Maintenance, Assets & PM Module"]
    CONC["Concierge, Spa, Events & Inventory"]
    MSG["Guest Messages, Feedback & Handovers"]
    ANALYTICS["Analytics BI & Reporting Module"]
    ADMIN["Admin, Config & Audit Module"]
  end

  subgraph Ledger["Transactional Integrity Core"]
    FOLIO["Financial Folio Ledger (decimal.js, *Cents, Idempotent)"]
    AUDIT["Append-Only AuditLog"]
    OUTBOX["OutboxEvent Table (ACID Same-TX Write)"]
  end

  subgraph DB["Persistence Layer (Prisma 6)"]
    STORE["SQLite (Local Dev) / PostgreSQL 16 (Prod)"]
  end

  subgraph Async["Async Dispatch Layer"]
    WORKER["OutboxWorker (In-Process Poller / BullMQ + Redis Adapter)"]
  end

  subgraph Adapters["External Integration Adapters (Simulated Locally)"]
    PMS["IPmsAdapter (Simulated PMS)"]
    POS["IPosAdapter (Simulated POS)"]
    PAY["IPaymentAdapter (Tokenized Payment Gateway)"]
    NOTIFY["IMessagingAdapter (Email / SMS / Push)"]
    OTA["IOtaAdapter (Simulated Channel Manager)"]
  end

  GT --> REST
  DC --> REST
  OPS --> REST
  BI --> REST
  ADM --> REST

  GT <--> WS
  DC <--> WS
  OPS <--> WS
  BI <--> WS
  ADM <--> WS

  REST --> GUARDS
  WS --> GUARDS
  GUARDS --> Core

  FRONT --> FOLIO
  FB --> FOLIO
  LAUNDRY --> FOLIO
  CONC --> FOLIO
  Core --> AUDIT
  Core --> OUTBOX

  FOLIO --> STORE
  AUDIT --> STORE
  OUTBOX --> STORE
  Core --> STORE
  ANALYTICS --> STORE

  STORE --> WORKER
  WORKER --> WS
  WORKER --> PMS
  WORKER --> POS
  WORKER --> PAY
  WORKER --> NOTIFY
  WORKER --> OTA
```

---

## 4. NestJS Domain Module Architecture

Each bounded context resides under `apps/api/src/modules/<domain>/` with a consistent layered structure:
`controller` (HTTP boundary + DTOs) → `service` (business rules + state transitions + `prisma.$transaction`) → `prisma` / `adapters` (infrastructure).

| Module | Primary Responsibilities | Key Dependencies |
|---|---|---|
| `CoreModule` (Global) | `PrismaService`, `ConfigModule`, `AuditService`, `OutboxService`, `DecimalMoneyService`, `IdempotencyService` | Prisma 6, `decimal.js`, `@hotel-os/shared` |
| `AuthModule` | Credential login (bcrypt), HS256 JWT issuance, `/auth/me`, token & `guestSessionVersion` validation, `PermissionsGuard`, `RoomScopeGuard` | `CoreModule`, `JwtModule`, `@nestjs/throttler` |
| `DemoModule` | Conditional `DEMO_MODE` quick role-switch token minting, deterministic database reset (`POST /api/demo/reset`), emits `demo:reset` | `AuthModule`, `SeedRunner`, `RealtimeModule` |
| `RealtimeModule` | Socket.IO `/ws` gateway, JWT handshake verification, room membership enforcement, `emitToDept`, `emitToRoom`, `emitToManagement`, `emitToAdmin` | `AuthModule`, `@nestjs/websockets` |
| `OutboxModule` | Transactional event enqueueing, `OutboxWorker` polling loop, exponential backoff, dead-letter handling, `IOutboxQueueDriver` abstraction | `CoreModule`, `RealtimeModule`, `IntegrationsModule` |
| `IntegrationsModule` | Adapter registry & factory resolving `IPmsAdapter`, `IPosAdapter`, `IPaymentAdapter`, `IMessagingAdapter`, `IOtaAdapter` from `IntegrationConfig` | `CoreModule` |
| `RoomsModule` | 300-room board, 3-axis status management, check-in/check-out workflow, checkout `guestSessionVersion` bump, room moves | `CoreModule`, `FolioModule`, `HousekeepingModule` |
| `ReservationsModule` | Reservations lifecycle, availability conflict checks, stay creation, `StayExtensionRequest` workflow & reception approval | `RoomsModule`, `FolioModule` |
| `FolioModule` | Append-only financial ledger, idempotent posting, tax/service charge/discount math (`decimal.js`), payments, refunds, compensating adjustments | `CoreModule`, `IntegrationsModule` |
| `RestaurantModule` | Restaurants, working hours, menus, table bookings, dining/room-service orders, KDS status machine, auto-posting to guest folio | `CoreModule`, `FolioModule` |
| `LaundryModule` | Service catalog, working hours, pickup/wash/dry/iron/QC/deliver workflow, folio posting | `CoreModule`, `FolioModule` |
| `HousekeepingModule` | Room cleaning/turndown/amenity tasks, assignments, DND toggling, lost-and-found ledger, sync with room `HousekeepingStatus` | `CoreModule`, `RoomsModule` |
| `MaintenanceModule` | Assets, repair tickets, priority/escalation, preventive maintenance schedules, sync with room `MaintenanceStatus` (`OUT_OF_ORDER`) | `CoreModule`, `RoomsModule` |
| `OperationsModule` | Concierge requests, spa services & appointments, event bookings, suppliers, inventory items, stock movements, purchase requests | `CoreModule`, `FolioModule` |
| `GuestPortalModule` | Room-scoped aggregator serving `/api/guest/room/:roomNumber/*` (stay summary, directory, offers, orders, requests, messages, feedback, folio) | `RoomScopeGuard` + domain services |
| `CommunicationsModule` | `GuestMessage` threads, `Feedback` submissions, `Notification` inbox, `ShiftHandover` logs | `CoreModule`, `RealtimeModule` |
| `AnalyticsModule` | Read-only KPI aggregation (Occupancy, ADR, RevPAR, Dept SLA, F&B/Laundry revenue, Maintenance MTTR, Guest satisfaction) | `CoreModule` |
| `AdminModule` | `HotelConfig`, RBAC roles/permissions inspection, user/employee management, `AuditLog` viewer, `IntegrationConfig` management | `CoreModule`, `AuthModule` |

### Dependency Rule
- **No circular module imports:** Modules communicate via exported service interfaces or durable `OutboxEvent` records.
- **No cross-domain direct table mutation on financial tables:** Only `FolioService` writes to `Folio`, `FolioEntry`, `Payment`, and `Refund`.
- **No direct Socket.IO emits before DB commit:** Controllers/services **never** call `gateway.emit()` inside an uncommitted transaction; events are emitted either via `OutboxWorker` after commit or explicitly after `await prisma.$transaction(...)` resolves.

---

## 5. Transactional Outbox & Async Event Flow

To guarantee **at-least-once delivery** and eliminate dual-write drift between database state and real-time / external notifications, domain mutations use the **Transactional Outbox Pattern**.

```mermaid
sequenceDiagram
  autonumber
  participant C as Client (Guest / Staff)
  participant API as NestJS Service
  participant DB as SQLite / PostgreSQL
  participant W as OutboxWorker
  participant WS as Socket.IO (/ws)
  participant ADP as Integration Adapter

  C->>API: POST /api/guest/room/1208/restaurant/orders (Idempotency-Key)
  API->>DB: BEGIN TRANSACTION
  API->>DB: Check Idempotency-Key uniqueness
  API->>DB: Compute totals (decimal.js, *Cents)
  API->>DB: INSERT RestaurantOrder + Items
  API->>DB: INSERT FolioEntry (RESTAURANT / ROOM_SERVICE, idempotencyKey)
  API->>DB: INSERT AuditLog
  API->>DB: INSERT OutboxEvent (type: order:created, status: PENDING)
  API->>DB: COMMIT TRANSACTION
  API-->>C: 201 Created (Order + MoneyBreakdown)

  loop Poll every 250ms (local) / BullMQ Consumer (prod)
    W->>DB: Claim batch of PENDING/RETRY OutboxEvent rows
    W->>WS: Emit order:created to dept:RESTAURANT, dept:KITCHEN, room:1208, management
    W->>ADP: Dispatch to IPosAdapter / IPmsAdapter (if enabled)
    W->>DB: UPDATE OutboxEvent SET status = PROCESSED, processedAt = NOW()
  end
```

### Outbox Delivery Guarantees & Retry Policy
- **States:** `PENDING` → `PROCESSING` → `PROCESSED` | `FAILED` (after `maxAttempts`, default `5`).
- **Backoff Formula:** `nextAttemptAt = now + min(60s, 1s * 2^(attempts - 1))` with small random jitter.
- **Idempotent Consumers:** Every `OutboxEvent` carries a deterministic `dedupeKey` / `eventId` so downstream adapters and Socket.IO clients safely ignore duplicate deliveries.
- **Crash Recovery:** Events stuck in `PROCESSING` longer than `lockTimeoutSeconds` (default `30s`) are automatically reclaimed on worker restart.
- **Driver Abstraction (`IOutboxQueueDriver`):**
  - `InProcessOutboxDriver` (default locally, zero external deps).
  - `BullMqOutboxDriver` (activated when `OUTBOX_DRIVER=bullmq` and `REDIS_URL` is configured).

---

## 6. Real-Time Event Routing (Socket.IO `/ws`)

All real-time traffic flows through a single Socket.IO namespace: **`/ws`**.

### Handshake & Authentication
1. Client connects with `auth: { token: "<JWT>" }` (or `Authorization: Bearer <JWT>` header).
2. `RealtimeGateway.handleConnection()` verifies the HS256 JWT (`iss`, `aud`, `exp`), checks revocation (`guestSessionVersion` for guests; `tokenVersion` / `isActive` for staff), and disconnects immediately (`4001 Unauthorized`) if invalid.
3. Clients **cannot arbitrarily join rooms**. Room membership is strictly derived server-side from verified JWT claims.

### Channel Naming & Server-Assigned Membership Matrix
| Socket.IO Room Pattern | Eligible Roles / Actors | Primary Events Routed |
|---|---|---|
| `room:{roomNumber}` | `GUEST` (matching `jwt.roomNumber` only), `RECEPTIONIST`, `HOTEL_MANAGER`, `SYSTEM_ADMIN` | `order:updated`, `laundry:updated`, `housekeeping:updated`, `maintenance:updated`, `folio:updated`, `extension:updated`, `message:created`, `concierge:updated`, `spa:updated`, `session:revoked` |
| `dept:RECEPTION` | `RECEPTIONIST`, `HOTEL_MANAGER`, `SYSTEM_ADMIN` | `room:updated`, `extension:created`, `extension:updated`, `folio:updated`, `message:created`, `housekeeping:updated` |
| `dept:RESTAURANT` | `RESTAURANT_MANAGER`, `HOTEL_MANAGER`, `SYSTEM_ADMIN` | `order:created`, `order:updated`, `restaurant:config-updated` |
| `dept:KITCHEN` | `KITCHEN_STAFF`, `RESTAURANT_MANAGER`, `HOTEL_MANAGER`, `SYSTEM_ADMIN` | `order:created`, `order:updated`, `restaurant:config-updated` |
| `dept:LAUNDRY` | `LAUNDRY_MANAGER`, `LAUNDRY_STAFF`, `HOTEL_MANAGER`, `SYSTEM_ADMIN` | `laundry:created`, `laundry:updated`, `laundry:config-updated` |
| `dept:HOUSEKEEPING` | `HOUSEKEEPING_MANAGER`, `HOUSEKEEPING_STAFF`, `RECEPTIONIST`, `HOTEL_MANAGER`, `SYSTEM_ADMIN` | `housekeeping:updated`, `room:updated` |
| `dept:MAINTENANCE` | `MAINTENANCE_STAFF`, `HOUSEKEEPING_MANAGER`, `RECEPTIONIST`, `HOTEL_MANAGER`, `SYSTEM_ADMIN` | `maintenance:updated`, `room:updated` |
| `dept:CONCIERGE` | `RECEPTIONIST`, `HOTEL_MANAGER`, `SYSTEM_ADMIN` (or role with `concierge:manage`) | `concierge:updated` |
| `dept:SPA` | Staff with `spa:manage`, `HOTEL_MANAGER`, `SYSTEM_ADMIN` | `spa:updated` |
| `management` | `HOTEL_MANAGER`, `SYSTEM_ADMIN` | `analytics:refresh`, `room:updated`, `folio:updated`, `extension:created`, `maintenance:updated`, `order:created`, `laundry:created`, `demo:reset` |
| `admin` | `SYSTEM_ADMIN` | `demo:reset`, system config changes, integration alerts |
| `global` (all authenticated) | Every connected socket | `demo:reset` (only when `DEMO_MODE=true`) |

### Standard WebSocket Envelope
```json
{
  "eventId": "evt_01JXYZ9ABCD12345",
  "event": "order:created",
  "occurredAt": "2026-12-29T12:15:30.120Z",
  "hotelId": "hotel_aurelia_flagship",
  "roomNumber": "1208",
  "departmentCode": "KITCHEN",
  "correlationId": "req_9f38b1a2",
  "payload": {
    "orderId": "ord_...",
    "orderNumber": "FB-2026-0042",
    "status": "NEW",
    "totalCents": 6850,
    "currencyCode": "USD"
  }
}
```

### Instant Checkout Session Revocation
When reception completes `POST /api/rooms/:roomNumber/check-out`:
1. DB transaction increments `Stay.guestSessionVersion`, sets `Stay.status = CHECKED_OUT`, and inserts an `OutboxEvent` (`session:revoked`).
2. `OutboxWorker` emits `session:revoked` to `room:{roomNumber}` containing `{ stayId, revokedVersion }`.
3. Gateway forcibly disconnects all sockets associated with the revoked `(stayId, sessionVersion)`.
4. Any subsequent REST or WS reconnect using the old guest JWT is rejected with `401 Unauthorized`.

---

## 7. External Integration Boundaries & Hardware Exclusion

> **Important Scope Boundary — Hardware / IoT Excluded:**  
> Smart door locks (BLE/RFID), HVAC thermostats, in-room lighting relays, occupancy/motion sensors, IPTV set-top boxes, and physical payment terminals are **strictly out of scope** for Aurelia Hotel OS. No hardware drivers, serial/Modbus bridges, MQTT brokers, or vendor firmware SDKs exist in this architecture.

### Software Adapter Interfaces (`apps/api/src/modules/integrations/`)
| Interface | `IntegrationType` | Local/Demo Implementation | Responsibility & Production Swap Target |
|---|---|---|---|
| `IPmsAdapter` | `PMS` | `SimulatedPmsAdapter` | Sync reservations, check-in/out events, room status mirroring (e.g., Opera Cloud / Mews / Protel API) |
| `IPosAdapter` | `POS` | `SimulatedPosAdapter` | Mirror F&B checks and kitchen routing slips (e.g., Micros Simphony / Lightspeed) |
| `IPaymentAdapter` | `PAYMENT` | `SimulatedPaymentAdapter` | Tokenize cards, authorize/capture/refund in minor units; zero raw PAN/CVV (e.g., Stripe / Adyen) |
| `IMessagingAdapter` | `MESSAGING` | `SimulatedMessagingAdapter` | Transactional SMS/Email/Push notifications (e.g., Twilio / SendGrid / FCM) |
| `IOtaAdapter` | `OTA` | `SimulatedOtaAdapter` | Ingest booking updates & push inventory rates (e.g., SiteMinder / Booking.com Connectivity) |
| *(Out of Scope)* | `IOT` | *Disabled (`enabled: false`)* | Reserved configuration enum only; no active runtime hardware connector |

Every adapter returns a structured result including `{ simulated: boolean, providerRef: string, status: 'ACCEPTED' | 'FAILED', latencyMs: number }` so UI consoles can transparently badge simulated responses.

---

## 8. Local Dev vs. Production Deployment Matrix

| Concern | Local Dev / Demo (Current Default) | Production Stack (`docker-compose.yml` / Cloud) |
|---|---|---|
| **Database** | SQLite 3 (`apps/api/prisma/data/hotel-os.db`, WAL + FK ON) | PostgreSQL 16 (`schema.postgresql.prisma`, PgBouncer optional) |
| **Prisma Schema** | `apps/api/prisma/schema.prisma` | `apps/api/prisma/schema.postgresql.prisma` |
| **Async Queue** | `InProcessOutboxDriver` (DB polling every 250ms) | `BullMqOutboxDriver` backed by Redis 7 (AOF enabled) |
| **Socket.IO Scaling** | Single-node in-memory adapter | `@socket.io/redis-adapter` backed by Redis 7 Pub/Sub |
| **Transport** | HTTP / WS (`localhost:4100`) | HTTPS / WSS (TLS 1.3 via Nginx / Envoy / ALB) |
| **Demo Mode** | `DEMO_MODE=true` (enables `/api/demo/*`) | `DEMO_MODE=false` (hard-disabled at boot) |
| **Secrets** | `.env` local dev secret | KMS / Vault / Secret Manager (`JWT_SECRET` ≥ 256-bit) |
| **Payment Adapter** | `SimulatedPaymentAdapter` | Live PCI-DSS SAQ-A tokenized gateway (Stripe/Adyen) |
| **Observability** | Structured JSON Pino/Nest logger | JSON logs → Loki/Datadog + OpenTelemetry traces + `/api/health` readiness probes |

### Switching from SQLite to PostgreSQL 16 + Redis 7 in Production

1. **Start infrastructure services** (or point to managed Postgres 16 + Redis 7):
   ```powershell
   docker compose up -d postgres redis
   ```
2. **Update environment variables** (`apps/api/.env` or container runtime secrets):
   ```env
   NODE_ENV=production
   DEMO_MODE=false
   DATABASE_URL=postgresql://hotelos:<strong-password>@postgres:5432/aurelia_hotel_os?schema=public
   REDIS_URL=redis://redis:6379
   OUTBOX_DRIVER=bullmq
   SOCKET_ADAPTER=redis
   PAYMENT_PROVIDER=stripe
   JWT_SECRET=<cryptographically-random-64-byte-hex>
   JWT_ISSUER=aurelia-hotel-os
   JWT_AUDIENCE=aurelia-hotel-os-clients
   CORS_ORIGINS=https://ops.aureliahotel.example
   ```
3. **Generate Prisma client & apply migrations using the PostgreSQL mirror schema:**
   ```powershell
   npx prisma generate --schema apps/api/prisma/schema.postgresql.prisma
   npx prisma migrate deploy --schema apps/api/prisma/schema.postgresql.prisma
   ```
4. **Verify readiness:**
   - Call `GET /api/health/ready` (verifies PostgreSQL `SELECT 1`, Redis `PING`, and active `OutboxWorker` heartbeat).
   - Confirm `DEMO_MODE=false` by checking `POST /api/demo/reset` returns `404 Not Found` / `403 Forbidden`.
5. **Scale horizontally:**
   - Run 2+ stateless `apps/api` replicas behind a TLS-terminating load balancer with sticky sessions optional (Socket.IO Redis adapter broadcasts across nodes; BullMQ worker concurrency avoids double-processing `OutboxEvent` rows).
   - Keep PostgreSQL row-level locking (`SELECT ... FOR UPDATE`) on folio balance checks and room assignments during concurrent check-ins.

---

## 9. Observability, Health & Resilience

- **Correlation IDs:** Every incoming HTTP request gets or propagates `X-Correlation-Id`, written to logs, `AuditLog.correlationId`, and `OutboxEvent.correlationId`.
- **Health Endpoints:**
  - `GET /api/health` — Liveness probe (process uptime, version, `demoMode` boolean).
  - `GET /api/health/ready` — Readiness probe (DB connectivity, outbox lag count, Redis status if enabled).
- **Graceful Shutdown:** `app.enableShutdownHooks()` drains in-flight HTTP requests, pauses `OutboxWorker` claim loop so active jobs finish cleanly, closes Socket.IO sockets, and disconnects Prisma cleanly.
