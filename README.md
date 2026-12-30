# Aurelia Hotel OS — Intelligent Hotel Experience & Operations Platform

A unified, full-stack hospitality operating platform built for a **300-room luxury hotel** connecting Guests, Reception, Restaurant & Kitchen (KDS), Laundry & Valet, Housekeeping, Maintenance & Engineering, Concierge, Spa & Wellness, Events & Banquets, Inventory & Procurement, Executive BI Management, and System Administration on one centralized backend and real-time event bus.

---

## Live Preview URLs

| Environment | URL |
|---|---|
| **Web Platform & Demo Launcher** | http://localhost:4200 |
| **Guest In-Room Tablet (Room 1208)** | http://localhost:4200/guest/room/1208 |
| **Reception & Front Desk (300-Room Board)** | http://localhost:4200/reception |
| **Restaurant & Kitchen Display (KDS)** | http://localhost:4200/restaurant |
| **Laundry & Valet Operations** | http://localhost:4200/laundry |
| **Housekeeping Operations** | http://localhost:4200/housekeeping |
| **Maintenance & Engineering** | http://localhost:4200/maintenance |
| **Operations Hub (Concierge / Spa / Events / Stock)** | http://localhost:4200/operations |
| **Executive BI Management Dashboard** | http://localhost:4200/management |
| **System Administration & Audit Logs** | http://localhost:4200/admin |
| **Backend REST API & Health Check** | http://localhost:4100/api/health |

---

## Architecture Overview

- **Monorepo (`npm` workspaces)**:
  - `packages/shared` — Canonical TypeScript enums, 33 `PermissionCode` constants, 11 `RoleCode` values, `SocketEvents`, and money formatting utilities.
  - `apps/api` — **NestJS 10 + TypeScript + Prisma 6 + Socket.IO + `decimal.js`**.
    - Zero-dependency local persistence via **SQLite** (`apps/api/prisma/data/hotel-os.db`), with full foreign keys, indexes, and unique idempotency keys.
    - Production **PostgreSQL 16 + Redis 7** parity provided via `apps/api/prisma/schema.postgresql.prisma` and `docker-compose.yml`.
    - Immutable integer minor-unit (`*Cents`) financial folio ledger with `decimal.js` tax/service charge math and idempotent charge posting.
    - Durable `OutboxEvent` queue processed by `OutboxWorker` (BullMQ/Redis adapter-ready).
    - Strict **OWASP ASVS 5.0 L2** controls: HS256 JWT allowlist, `PermissionsGuard` RBAC, `RoomScopeGuard` anti-IDOR room isolation (`403`), and checkout session revocation via `guestSessionVersion` (`401`).
  - `apps/web` — **React 19 + TypeScript + Vite 6 + Tailwind CSS v4 + Framer Motion + Recharts + TanStack Query + `socket.io-client` + `i18next`**.
    - **8 distinct department visual identities** built on a shared WCAG 2.2 AA design system (`Cormorant Garamond`, `Plus Jakarta Sans`, `JetBrains Mono`, `Vazirmatn`).
    - Full **English (LTR) & Persian/Farsi (RTL)** localization with logical Tailwind CSS (`ms-`, `me-`, `ps-`, `pe-`, `text-start`, `text-end`).
    - 12 original generated luxury hotel & culinary photographs under `apps/web/public/images/`.

---

## Quick Start (Windows PowerShell)

```powershell
# 1. Install dependencies
Set-Location "C:\Users\parsa\.gemini\antigravity\scratch\hotel-os"
npm install

# 2. Build shared contracts, generate Prisma client, push schema & seed 300 rooms
npm run build:shared
Set-Location "C:\Users\parsa\.gemini\antigravity\scratch\hotel-os\apps\api"
npx prisma generate
npx prisma db push --accept-data-loss
npm run seed
npm run build

# 3. Start Backend API (port 4100) — Terminal 1
node dist/src/main.js

# 4. Start Frontend Web App (port 4200) — Terminal 2
Set-Location "C:\Users\parsa\.gemini\antigravity\scratch\hotel-os\apps\web"
npx vite --port 4200 --host 0.0.0.0
```

### Optional: Production PostgreSQL 16 + Redis 7 Stack
```powershell
Set-Location "C:\Users\parsa\.gemini\antigravity\scratch\hotel-os"
docker compose up -d
# Point apps/api/.env DATABASE_URL to PostgreSQL and generate/push with --schema=prisma/schema.postgresql.prisma
```

---

## Automated Testing

```powershell
Set-Location "C:\Users\parsa\.gemini\antigravity\scratch\hotel-os\apps\api"
npm run test:e2e
```

Verified E2E & security specs cover: `GET /api/health` (300 rooms), Anti-IDOR (`403` cross-room block), RBAC (`403` unauthorized admin access), unauthenticated guard (`401`), full dining → KDS → idempotent folio posting, laundry assignment & progress tracking, housekeeping requests, stay extension PMS quote & reception approval, Executive BI & Audit Log queries, and immediate checkout JWT revocation (`401`).

---

## Demo Credentials & Role Switcher

The floating **Demo Switcher Bar** at the bottom of the screen lets presenters switch instantaneously between all 11 roles (issuing real scoped JWTs via `POST /api/demo/switch-role` when `DEMO_MODE=true`), open the interactive demo script checklist, toggle **EN / فا (RTL)**, or **Reset Demo Data** back to the clean 300-room baseline.

For standard email/password sign-in at `/login`, all staff accounts share the demo password **`Aurelia@2026!`**:

| Role | Email | Default Route |
|---|---|---|
| Receptionist | `reception@aurelia.demo` | `/reception` |
| Restaurant Manager | `restaurant@aurelia.demo` | `/restaurant` |
| Kitchen Staff (KDS) | `kitchen@aurelia.demo` | `/restaurant` |
| Laundry Manager | `laundry.mgr@aurelia.demo` | `/laundry` |
| Laundry Staff | `laundry@aurelia.demo` | `/laundry` |
| Housekeeping Manager | `hk.mgr@aurelia.demo` | `/housekeeping` |
| Housekeeping Staff | `hk@aurelia.demo` | `/housekeeping` |
| Maintenance Engineer | `maintenance@aurelia.demo` | `/maintenance` |
| Hotel General Manager | `manager@aurelia.demo` | `/management` |
| System Administrator | `admin@aurelia.demo` | `/admin` |
| Guest — Room 1208 (VIP) | **Darius Rostami** (auto room session) | `/guest/room/1208` |

---

## 17-Step Executive Live Presentation Walkthrough

1. Open **Portal Launcher** (`/`) and enter **Guest Tablet — Room 1208**.
2. Review Darius Rostami's stay info, weather, live folio summary, and featured dishes.
3. Open **Dining & Room Service**, add **Saffron Seafood Risotto** to the tray, and submit the order.
4. Switch via the bottom bar to **Restaurant Manager** (`/restaurant`) and watch the order appear in `NEW`.
5. Advance the ticket: `ACCEPTED → PREPARING → READY → DELIVERED`.
6. Switch back to **Guest — Room 1208 → My Bill & Folio** and verify the finalized charge posted **exactly once**.
7. Submit a **Laundry & Valet** request (e.g., express shirt press).
8. Switch to **Laundry Manager** (`/laundry`) and see the new request.
9. Assign a laundry employee.
10. Advance the garment status (e.g., `COLLECTED → WASHING → IRONING → READY`).
11. Return to **Guest — Room 1208 → Laundry** and verify the live 9-stage status tracker updated.
12. Request **Room Cleaning** (or extra towels) from **Housekeeping**.
13. Switch to **Housekeeping Manager** (`/housekeeping`) and verify the task & interactive checklist appear immediately.
14. Return to **Guest — Room 1208 → Extend Stay**, pick a new check-out date, check simulated PMS availability & quote, and submit.
15. Switch to **Reception** (`/reception`) → **Reservations & Extensions** to review the pending request.
16. Approve (or reject) using the simulated PMS availability indicator — confirm stay dates & room charge update.
17. Open **Management BI** (`/management`) to show live aggregated Occupancy, ADR, RevPAR, revenue trends, and click-to-drill-down department transactions.

---

## Simulated Integrations Disclosure

Physical room hardware (**smart locks, HVAC, IoT sensors, TV control**) is explicitly **out of scope** for this phase. All external software connectors are abstracted behind typed adapter interfaces and **clearly marked `SIMULATED`** in the UI and database:

- **PMS Adapter** (`SimulatedPmsAdapter`) — Checks real local 300-room inventory with simulated Oracle OPERA / Mews sync metadata.
- **Payment Gateway** (`SimulatedPaymentAdapter`) — Generates tokenized references (`SIM-PAY-*`); **never accepts or stores raw PAN or CVV**.
- **POS / Messaging / OTA** — Prepared adapter configs flagged as `SIMULATED` / `CONFIG_REQUIRED` in `/admin`.

---

## Documentation Index

- [Inspection Report](docs/INSPECTION_REPORT.md)
- [Hospitality Industry Research Report](docs/RESEARCH_REPORT.md)
- [Product Requirements (PRD)](docs/PRODUCT_REQUIREMENTS.md)
- [Feature Catalog (124 Features, MoSCoW)](docs/FEATURE_CATALOG.md)
- [User Journeys](docs/USER_JOURNEYS.md)
- [Design System & 8 Department Themes](docs/DESIGN_SYSTEM.md)
- [User Roles & Permissions Matrix (11 × 33)](docs/USER_ROLES.md)
- [Asset Credits & Photography](docs/ASSET_CREDITS.md)
- [System Architecture](docs/SYSTEM_ARCHITECTURE.md)
- [Database Schema & ER Diagram](docs/DATABASE_SCHEMA.md)
- [API & WebSocket Contracts](docs/API_CONTRACTS.md)
- [Security Specification (OWASP ASVS 5.0 L2)](docs/SECURITY.md)
- [Test Plan & QA Verification Report](docs/TEST_PLAN.md)
- [Implementation Roadmap](docs/IMPLEMENTATION_ROADMAP.md)
