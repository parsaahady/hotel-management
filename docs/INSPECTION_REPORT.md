# Phase 0 — Environment & Repository Inspection Report

**Date:** 2026-12-29  
**Prepared by:** Agent 0 — Executive Orchestrator

## 1. Workspace Status
- No active repository/workspace existed when the project started.
- Created a clean monorepo at `C:\Users\parsa\.gemini\antigravity\scratch\hotel-os` using **npm workspaces** (`packages/shared`, `apps/api`, `apps/web`).
- Existing scratch projects (`dcpc-portfolio`, `uav-tools`, `xerox-uav-agent`, `xeroxuav_guide`) were untouched.

## 2. Host Tooling & Constraints
| Component | Status | Notes |
|---|---|---|
| OS / Shell | Windows (PowerShell 5.1) | Use `;` and `$LASTEXITCODE` (no `&&`/`||`) |
| Node.js | `v24.19.0` | Installed & ready |
| npm | `11.17.0` | Installed & ready |
| Git | Installed | Ready |
| Python | `3.14` | Available for auxiliary checks |
| SQLite3 | Installed | Ready |
| PostgreSQL (`psql`) | Not installed | `schema.postgresql.prisma` + `docker-compose.yml` provided for production |
| Redis (`redis-server`) | Not installed | Durable `OutboxEvent` DB queue + in-process worker active locally; BullMQ/Redis adapter ready via `docker-compose.yml` |
| Docker Desktop | CLI installed, Linux Engine stopped | Not required for local demo execution |
| Host Memory | ~15.7 GB RAM | Ample for NestJS + Vite + Chromium |

## 3. Port Allocation
- Ports `5173` and `8000` were already occupied by unrelated processes on the host.
- **Assigned Ports:**
  - Backend API + Socket.IO Gateway: **`http://localhost:4100`**
  - Frontend Web Application (Vite): **`http://localhost:4200`** (proxies `/api` and `/socket.io` to `4100`)

## 4. Architectural Decisions Derived from Inspection
1. **Zero-Dependency Local Persistence:** Use **NestJS + TypeScript + Prisma 6 (`^6.6.0`) + SQLite** (`apps/api/prisma/data/hotel-os.db`) with full ACID transactions, foreign keys, indexes, and unique idempotency constraints.
2. **Production Parity:** Ship `apps/api/prisma/schema.postgresql.prisma` and `docker-compose.yml` (PostgreSQL 16 + Redis 7) so migrating to production requires no application rewrite.
3. **Exact Monetary Integrity:** Persist all currency amounts as **integer minor units** (`*Cents`) and execute tax, service charge, and discount math with `decimal.js` (zero floating-point arithmetic).
4. **Durable Async Messaging:** Implement an `OutboxEvent` database table processed by an in-process `OutboxWorker` (with clean interface for future BullMQ/Redis dispatch).
5. **Hardware Out of Scope:** Smart locks, HVAC, IoT sensors, and TV controllers are excluded; clean software integration interfaces (`IPmsAdapter`, `IPosAdapter`, `IPaymentAdapter`, `IMessagingAdapter`) are implemented with clearly labeled **Simulated** adapters.
