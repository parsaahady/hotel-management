# Aurelia Hotel OS — Security Architecture & OWASP ASVS 5.0 L2 Mapping

**Document ID:** `SEC-001`  
**Version:** `1.0.0`  
**Status:** Baseline Security Specification (Phase 1)  
**Target Assurance Standard:** **OWASP ASVS 5.0 Level 2** (Standard / Business-Critical Applications Handling Financial & PII Data)  
**Owner:** Agent 4 — Backend, Database & Systems Architect

---

## 1. Security Posture & Threat Model Overview

Aurelia Hotel OS handles **multi-role hospitality operations**, **in-room guest self-service**, and **guest financial folios**. The primary threat vectors addressed by this architecture are:
1. **Broken Object Level Authorization (IDOR):** A guest in Room `1208` attempting to read or order against Room `1209`.
2. **Stale Session Post-Checkout:** A checked-out guest reusing an old tablet/phone JWT to view the next occupant's data or post fraudulent charges.
3. **Financial Tampering & Race Conditions:** Floating-point drift, client-supplied pricing overrides, duplicate order/payment submissions on retry, or silent deletion of posted ledger lines.
4. **Privilege Escalation:** Staff tokens invoking admin, finance adjustment, or cross-department mutations.
5. **JWT Forgery & Misconfiguration:** Algorithm confusion (`alg: none`, RS/HS confusion), missing claim validation, or weak signing secrets.
6. **Demo Surface Exposure in Production:** Accidental exposure of `/api/demo/switch-role` or `/api/demo/reset` outside evaluation environments.

> **Scope Reminder:** Physical hardware/IoT (BLE door locks, HVAC, IPTV) is out of scope; therefore physical OT/firmware attack surfaces do not exist in this deployment.

---

## 2. Explicit OWASP ASVS 5.0 Level 2 Control Mapping

### 2.1 Chapter V4 — API & WebSocket Security

| ASVS Control Area | Requirement Summary | Aurelia Hotel OS Implementation | Verification Method |
|---|---|---|---|
| **V4.1 — Generic Web & API Hygiene** | Strict request parsing, content-type enforcement, safe headers | Global NestJS `ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true })`. Helmet middleware sets `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: no-referrer`, strict `CSP` on API. Body size capped (`1mb` JSON). | Unit/E2E tests sending extra unknown JSON properties → `400 Bad Request` |
| **V4.2 — CORS & Origin Control** | Restrict cross-origin access to explicit allowlist | `CORS_ORIGINS` env allowlist (local: `http://localhost:4200`; prod: exact HTTPS origin). Wildcard `*` with `credentials: true` prohibited. | E2E preflight test with untrusted origin |
| **V4.3 — Error Handling & Information Leakage** | Never leak stack traces, SQL errors, or internal paths | Global `AllExceptionsFilter` maps Prisma/domain errors to safe HTTP codes + `correlationId` + generic prod messages. Full stack logged server-side only. | Negative API test verifying no stack traces in `5xx` responses |
| **V4.4 — WebSocket Security (`/ws`)** | Authenticated handshake, origin validation, WSS in prod, server-enforced room ACL | Socket.IO `/ws` verifies HS256 JWT in `handshake.auth.token` (no URL query tokens in prod), checks `Origin` allowlist, derives room memberships (`room:{n}`, `dept:{code}`, `management`, `admin`) exclusively server-side, validates heartbeat payloads, and enforces `wss://` (TLS 1.3) in production. | WS test connecting without JWT → rejected; guest attempting foreign room → denied |
| **V4.5 — Rate Limiting & DoS Defense** | Protect APIs and sockets from abuse | `@nestjs/throttler` with tiered limits: strict on `/api/auth/*` (e.g., 10 req/min/IP) and `/api/demo/reset` (2 req/min); standard on general API (120 req/min). | Automated burst test → `429 Too Many Requests` |

---

### 2.2 Chapter V6 — Authentication

| ASVS Control Area | Requirement Summary | Aurelia Hotel OS Implementation | Verification Method |
|---|---|---|---|
| **V6.1 — Credential Storage** | Strong adaptive password hashing | Passwords hashed with **bcrypt** (cost factor `>= 12`, per-user cryptographic salt). Plaintext passwords never logged, returned, or stored. | DB inspection confirms `$2b$12$...` prefix |
| **V6.2 — Authentication Flow & Enumeration Defense** | Uniform error messaging & timing consistency | `/api/auth/login` returns generic `401 Invalid credentials` for both unknown email and wrong password. Always performs a dummy bcrypt compare when user is not found to flatten timing. | Auth E2E comparing error body/code for missing vs bad password |
| **V6.3 — Brute-Force & Lockout Controls** | Throttling + progressive lockout | Tracks `User.failedLoginAttempts` and `User.lockedUntil` (e.g., 5 consecutive failures → temporary lockout window, logged to `AuditLog`). Combined with IP-based `@nestjs/throttler`. | E2E verifying `429` / `423` / lockout behavior |
| **V6.4 — Guest Stay Authentication** | Room access bound to active stay | `/api/auth/guest-login` validates room number + active `Stay` + guest verification code/surname; refuses vacant or checked-out rooms. | Attempt guest login on `VACANT` room → `401` |
| **V6.5 — MFA Readiness (Production)** | Strong phishing-resistant factor for privileged roles | `SYSTEM_ADMIN` and `HOTEL_MANAGER` architecture reserves TOTP/WebAuthn step-up verification hooks for production deployments (`NODE_ENV=production`). | Config/design review |

---

### 2.3 Chapter V7 — Session Management

| ASVS Control Area | Requirement Summary | Aurelia Hotel OS Implementation | Verification Method |
|---|---|---|---|
| **V7.1 — Bounded Token Lifetimes** | Short-lived session validity | Staff access JWTs expire within `15m–8h` (demo default `4h`; prod recommended `15m–30m` with rotating refresh tokens). Guest JWTs expire at `min(24h, Stay.plannedCheckOutAt + grace)`. | JWT decode verification of `exp` claim |
| **V7.2 — Instant Guest Checkout Revocation** | Invalidate guest access immediately on checkout | Every `Stay` stores `guestSessionVersion` (int, starts at `1`). Guest JWT embeds `stayId` and `sessionVersion`. On `POST /api/rooms/:roomNumber/check-out`, transaction increments `guestSessionVersion` and emits `session:revoked` via `OutboxEvent`. Both `JwtAuthGuard` and `RealtimeGateway` validate `jwt.sessionVersion === stay.guestSessionVersion` against DB. Old tokens immediately receive **`401 Unauthorized`**. | E2E test: Guest logs in → Reception checks out → Guest hits `/folio` → `401` + socket disconnected |
| **V7.3 — Staff Session Revocation** | Revoke tokens on role change, deactivation, or logout | `User.tokenVersion` (int) embedded in staff JWT. Deactivating a user, changing their role, or calling logout increments `tokenVersion`, immediately invalidating previously issued tokens. | E2E test: Change staff role → old token rejected with `401` |
| **V7.4 — Transport & Storage Hygiene** | Protect bearer tokens on client & wire | Production enforces HTTPS + HSTS (`max-age=31536000; includeSubDomains`) and WSS. If cookie transport is enabled in prod, flags are strictly `HttpOnly; Secure; SameSite=Strict`. Local dev uses memory/session-scoped bearer token without URL query leakage. | Header & browser inspection |

---

### 2.4 Chapter V8 — Authorization

| ASVS Control Area | Requirement Summary | Aurelia Hotel OS Implementation | Verification Method |
|---|---|---|---|
| **V8.1 — Default-Deny Access Control** | Every endpoint requires explicit authorization policy | Global `JwtAuthGuard` protects all routes by default; only explicitly annotated `@Public()` routes bypass auth (health, login). | Route reflection check + unauthenticated request sweep → `401` |
| **V8.2 — Fine-Grained RBAC (`PermissionsGuard`)** | Role-to-permission enforcement at backend boundary | Uses 11 `RoleCode` roles and 33 `PermissionCode` capabilities loaded from DB (`RolePermission`). Routes declare `@RequirePermissions(...)`; missing permission yields `403 Forbidden`. Frontend route guards are strictly UX conveniences — never the security boundary. | E2E matrix: `KITCHEN_STAFF` calling `POST /api/folios/:id/adjustments` → `403` |
| **V8.3 — Anti-IDOR (`RoomScopeGuard`)** | Prevent horizontal privilege escalation across rooms | Enforced on all `/api/guest/room/:roomNumber/*` endpoints. Checks: (1) `jwt.role === 'GUEST'`, (2) `jwt.roomNumber === req.params.roomNumber`, (3) `jwt.stayId` matches room's `ACTIVE` `Stay`, (4) `jwt.sessionVersion === stay.guestSessionVersion`. Violations return `403 Forbidden` and write an `AuditLog` security event. | E2E IDOR test: Room `1208` JWT calling `/api/guest/room/1209/folio` → `403` |
| **V8.4 — Server-Derived Multi-Tenant Scope** | Enforce `hotelId` isolation | Every authenticated principal carries `hotelId`. Services scope queries by `hotelId` derived from the verified JWT — never trusting client-supplied `hotelId` in request bodies or query strings. | Code review + unit tests |
| **V8.5 — Mass-Assignment Prevention** | Clients cannot set server-owned fields | Strict DTO allowlisting rejects fields like `role`, `status`, `priceCents`, `totalCents`, `postedByUserId`, `hotelId`, `isActive` on untrusted guest/create payloads. Server recalculates all prices and status transitions via FSM rules. | E2E test sending `totalCents: 1` on restaurant order → ignored / `400` |

### Summary Role → Permission Matrix (Canonical Reference)
| Role (`RoleCode`) | Core Permission Scope |
|---|---|
| `GUEST` | Room-scoped portal only (`/api/guest/room/:roomNumber/*` via `RoomScopeGuard`) |
| `RECEPTIONIST` | `rooms:*`, `reservations:*`, `extensions:approve`, `folio:read/post/pay`, `housekeeping:read`, `maintenance:read`, `concierge:manage` |
| `RESTAURANT_MANAGER` | `restaurant:read/orders/menu/hours`, `analytics:read` (scoped) |
| `KITCHEN_STAFF` | `restaurant:read`, `restaurant:orders` |
| `LAUNDRY_MANAGER` | `laundry:read/orders/config` |
| `LAUNDRY_STAFF` | `laundry:read`, `laundry:orders` |
| `HOUSEKEEPING_MANAGER` | `housekeeping:read/assign/update`, `rooms:read` |
| `HOUSEKEEPING_STAFF` | `housekeeping:read`, `housekeeping:update` |
| `MAINTENANCE_STAFF` | `maintenance:read/write`, `rooms:read` |
| `HOTEL_MANAGER` | Broad read + `extensions:approve`, `folio:adjust`, `maintenance:escalate`, `concierge:manage`, `spa:manage`, `events:manage`, `inventory:manage`, `analytics:read`, `rooms:read` |
| `SYSTEM_ADMIN` | All management/admin permissions (`admin:config`, `admin:users`, `admin:audit`, `demo:reset` when `DEMO_MODE=true`) + full visibility |

---

### 2.5 Chapter V9 — Self-Contained Tokens (JWT)

| ASVS Control Area | Requirement Summary | Aurelia Hotel OS Implementation | Verification Method |
|---|---|---|---|
| **V9.1 — Algorithm Allowlist** | Eliminate `alg: none` and algorithm confusion | `@nestjs/jwt` explicitly configured with `algorithms: ['HS256']` on both signing and verification. Tokens declaring `none`, `HS512`, `RS256`, etc. are rejected immediately. | E2E test submitting forged `alg: none` token → `401` |
| **V9.2 — Mandatory Claim Validation** | Enforce issuer, audience, expiry, subject | Verifier strictly validates `iss === JWT_ISSUER` (`'aurelia-hotel-os'`), `aud === JWT_AUDIENCE` (`'aurelia-hotel-os-clients'`), `exp` (with small clock tolerance `<= 10s`), `iat`, `sub` (userId), and `jti` (unique token ID). | Unit test with wrong `iss`/`aud` or expired `exp` → `401` |
| **V9.3 — Key Strength & Secret Hygiene** | High-entropy signing secret & rotation path | `JWT_SECRET` must be `>= 256` bits (64 hex chars). App startup asserts `JWT_SECRET` presence & minimum length in `NODE_ENV=production` (never uses hardcoded fallback in prod). Supports `kid` header for zero-downtime key rotation and future migration to asymmetric EdDSA/RS256 if split into microservices. | Boot assertion test with short secret in prod mode |
| **V9.4 — Minimal Token Payload** | No sensitive PII/secrets in JWT claims | Payload carries only: `sub`, `role`, `hotelId`, `departmentCode`, `tokenVersion` (staff) OR `roomNumber`, `stayId`, `sessionVersion` (guest), plus `isDemoSession`. Never includes password hash, email PII (optional), phone, or payment data. | Base64 payload inspection |

---

## 3. Financial Integrity & Payment Data Security

### 3.1 Immutable Compensating Ledger
- **No Destructive Mutation:** `FolioEntry` rows with `status = POSTED` can **never** be `DELETE`d or have `amountCents`, `taxCents`, `serviceChargeCents`, or `type` updated in place.
- **Compensating Entries Only:** Reversals mark the original entry `status = VOIDED` and atomically insert a linked compensating `ADJUSTMENT` or `REFUND` entry (`reversesEntryId = original.id`) signed oppositely so the ledger sum remains auditable and self-reconciling.
- **Exact Server-Side Math:** Clients submit **item IDs and quantities**, never authoritative totals. Backend loads canonical prices from DB, computes breakdown in integer minor units (`*Cents`) with `decimal.js` (`ROUND_HALF_UP`), and enforces `amountCents` sign invariants.

### 3.2 Idempotency & Concurrency Control
- Mutating financial/order endpoints require or honor `Idempotency-Key`, backed by database `UNIQUE` constraints on:
  - `FolioEntry.idempotencyKey`
  - `Payment.idempotencyKey`
  - `Refund.idempotencyKey`
  - `RestaurantOrder.idempotencyKey`, `LaundryOrder.idempotencyKey`, `ConciergeRequest.idempotencyKey`, `SpaAppointment.idempotencyKey`, `StayExtensionRequest.idempotencyKey`
- Double-clicking "Pay" or retrying after a network drop returns the original committed record without charging twice.
- All multi-table financial operations run inside `prisma.$transaction(...)` (with row-level `SELECT ... FOR UPDATE` locks when running on PostgreSQL 16).

### 3.3 Zero Raw PAN / CVV Storage (PCI-DSS Scope Reduction)
- **Strict Prohibition:** Aurelia Hotel OS **never** accepts, logs, transmits, or persists raw Primary Account Numbers (PAN), CVV/CVC codes, PIN blocks, or magnetic stripe data.
- `Payment` stores only **tokenized references**: `provider`, `providerRef`, `providerToken`, optional masked `cardBrand` (`'VISA'`) and `cardLast4` (`'4242'`).
- In local/demo environments, `SimulatedPaymentAdapter` emits deterministic fake tokens clearly tagged `SIMULATED_GATEWAY`. In production, a PCI-DSS SAQ-A gateway (Stripe Elements / Adyen Drop-in) collects card data directly in the browser iframe.

### 3.4 Comprehensive `AuditLog` Coverage
Every security-sensitive and financial action appends an immutable `AuditLog` row inside the same transaction where possible:
- Authentication events (login success/failure, lockout, logout, demo role switch)
- Authorization & security violations (`403` `RoomScopeGuard` IDOR attempts, invalid JWT anomalies)
- Stay lifecycle (check-in, room move, check-out + `guestSessionVersion` revocation, extension approve/reject)
- Financial mutations (folio posting, void, compensating adjustment, payment capture, refund)
- Operational config & admin actions (`HotelConfig`, `IntegrationConfig`, menu prices, laundry hours, user role/status changes, `demo:reset`)
- **Log Redaction:** Secrets, `password`, `passwordHash`, `authorization`, `token`, `cookie`, and any payment token strings are scrubbed (`'[REDACTED]'`) before writing to `AuditLog` or stdout JSON logs.

---

## 4. Demo Mode Isolation (`DEMO_MODE` Flag)

Aurelia Hotel OS includes a presentation-friendly **Demo Mode** for executive walkthroughs (instant role switching + deterministic 300-room reset). It is strictly isolated by the environment flag **`DEMO_MODE`**:

| Behavior | `DEMO_MODE=true` (Local Evaluation Only) | `DEMO_MODE=false` (Production Hardened) |
|---|---|---|
| `/api/demo/accounts` | Enabled | Returns **`404 Not Found`** |
| `/api/demo/switch-role` | Enabled (rate-limited; mints JWT with `isDemoSession: true`) | Returns **`404 Not Found`** |
| `/api/demo/reset` | Enabled (`demo:reset` perm, serialized mutex, emits `demo:reset`) | Returns **`404 Not Found`** |
| Demo banner in UI | Displayed with quick Role Switcher bar | Hidden completely |
| `demo:reset` WS broadcast | Enabled | Disabled |
| Startup guard (`NODE_ENV=production`) | Logs critical warning / **fails fast** unless explicit override `ALLOW_DEMO_IN_PROD=true` (never set in real hotels) | Clean boot |

**Rule:** Real customer deployments must **always** run with `NODE_ENV=production` and `DEMO_MODE=false`, ensuring zero unauthenticated role-switch or destructive reset endpoints exist in the live router.

---

## 5. Additional Defense-in-Depth Controls

- **SQL Injection Immunity:** All database access uses Prisma 6 parameterized queries. Raw SQL (`$queryRawUnsafe`) is strictly forbidden; health checks use static parameterized `SELECT 1`.
- **XSS Prevention:** API returns strict JSON (`application/json`). React 19 auto-escapes rendered text; `dangerouslySetInnerHTML` is prohibited for guest/staff-supplied strings (names, notes, feedback, messages).
- **Secrets Management:** `.env` files are git-ignored; production secrets injected via Vault / cloud KMS / container secrets. `IntegrationConfig.secretRef` stores only a logical secret key name, never raw third-party API keys in DB columns returned by the API.
- **Dependency & Supply Chain Hygiene:** Lockfile committed (`package-lock.json`), `npm audit --omit=dev` run in CI before releases, zero runtime dependencies inside `@hotel-os/shared`.
- **Backup & Recovery (Production):** Daily encrypted PostgreSQL snapshots (`pg_dump` / managed PITR 7–30 days), Redis AOF persistence, quarterly restore drills.

---

## 6. Security Verification Test Matrix (E2E / Agent 6 Acceptance Gates)

| Test ID | Scenario | Expected Result | ASVS Ref |
|---|---|---|---|
| `SEC-T01` | Unauthenticated `GET /api/rooms` | `401 Unauthorized` | `V8.1` |
| `SEC-T02` | Guest JWT (Room `1208`) requests `GET /api/guest/room/1209/folio` | `403 Forbidden` + `AuditLog` entry | `V8.3` (Anti-IDOR) |
| `SEC-T03` | Guest JWT submits `POST /api/guest/room/1208/restaurant/orders` with forged `totalCents: 1` | Rejected (`400`) or server recalculates true price | `V4.1`, `V8.5` |
| `SEC-T04` | Repeat same `Idempotency-Key` on order/payment/folio post | Returns original record; **exactly 1** `FolioEntry` row in DB | Financial Integrity |
| `SEC-T05` | Guest checks out → old guest JWT calls `/api/guest/room/1208/overview` | **`401 Unauthorized`** + WS disconnected via `session:revoked` | `V7.2` |
| `SEC-T06` | `KITCHEN_STAFF` calls `POST /api/folios/:id/adjustments` | `403 Forbidden` | `V8.2` |
| `SEC-T07` | Request with `alg: none` or wrong `iss`/`aud` JWT | `401 Unauthorized` | `V9.1`, `V9.2` |
| `SEC-T08` | Burst 20 invalid logins on `/api/auth/login` | `429 Too Many Requests` / account lockout | `V6.3`, `V4.5` |
| `SEC-T09` | Boot with `DEMO_MODE=false` → call `POST /api/demo/reset` & `/api/demo/switch-role` | `404 Not Found` | Demo Isolation |
| `SEC-T10` | Void/adjust posted `FolioEntry` → inspect DB | Original entry preserved (`VOIDED`), linked compensating entry added, `balanceCents == SUM(POSTED)` | Financial Integrity |
| `SEC-T11` | Scan DB `Payment` & `AuditLog` tables for raw card PAN / bcrypt hashes | Zero raw PAN/CVV; hashes absent from `AuditLog` | PCI / Logging |
| `SEC-T12` | Connect to Socket.IO `/ws` without JWT or with revoked stay token | Immediate disconnect (`4001`) | `V4.4`, `V7.2` |
