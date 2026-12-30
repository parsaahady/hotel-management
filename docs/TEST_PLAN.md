# Aurelia Hotel OS — QA, Security & Reliability Test Plan and Live Verification Report

**Document ID:** `QA-001`  
**Owner:** Agent 6 — QA, Security & Reliability Engineer  
**Execution Date (UTC):** `2026-12-29T12:15:36Z` – `2026-12-29T12:15:44Z`  
**Target Environments:**
- Backend REST & WebSocket API: `http://localhost:4100`
- Frontend Web App: `http://localhost:4200`

**Verification Verdict:** **36 / 36 LIVE CHECKS PASSED (0 FAIL)**  
**Source Code Integrity:** Zero application source files modified (read-only audit + live HTTP tests).  
**Database Hygiene:** Cleanly reset via `POST /api/demo/reset` and re-verified (`roomsCount=300`, `occupiedCount=215`, `activeOrders=4`, Room `1208` active guest = `Darius Rostami`, `guestSessionVersion=1`, `entriesCount=11`, `balanceDueCents=10322901`).

---

## 1. Test Strategy & Scope

### 1.1 Objectives
1. **Live Availability & Baseline Health:** Confirm backend API (`GET /api/health`) reports the seeded 300-room hotel with `demoMode: true`, and frontend serves HTTP `200` at `http://localhost:4200`.
2. **Authentication & Session Security (OWASP ASVS 5.0 V6, V7, V9):** Verify password login (`manager@aurelia.demo`), negative auth checks (missing token, invalid token, wrong password, unknown email enumeration consistency, forged `alg: none` JWT), minimal JWT claims, and instant post-checkout guest session revocation (`guestSessionVersion` bump).
3. **Authorization & Tenant/Room Isolation (OWASP ASVS 5.0 V8):** Verify role switching across 7 roles (`GUEST`, `RECEPTIONIST`, `RESTAURANT_MANAGER`, `LAUNDRY_MANAGER`, `HOUSEKEEPING_MANAGER`, `HOTEL_MANAGER`, `SYSTEM_ADMIN`), cross-room anti-IDOR protection (`1208` → `1209` returns `403` and logs an `AuditLog` entry), and RBAC enforcement against privileged endpoints (`/api/rooms`, `/api/admin/audit-logs`).
4. **Financial Integrity & Order-to-Folio E2E:** Verify server-side price recalculation against client tampering (`totalCents: 1` ignored), `Idempotency-Key` deduplication on `POST /api/folio/:stayId/charges`, and end-to-end room-service lifecycle (`NEW` → `ACCEPTED` [`PENDING` folio] → `DELIVERED` [`POSTED` folio]).
5. **Reliability & Clean Reset:** Verify `POST /api/demo/reset` restores the deterministic 300-room baseline with zero leftover test mutations.
6. **Code-Level Security & WCAG 2.2 AA Review:** Cross-check live API behavior against implementation (`apps/api/src`) and perform static accessibility + color contrast checks on `apps/web/src`.

### 1.2 Test Execution Method
- Primary live suite executed via PowerShell (`verify_live.ps1` stored outside repo in agent scratch dir) using `Invoke-WebRequest` against live `http://localhost:4100` and `http://localhost:4200`.
- Raw JSON error bodies independently confirmed via `curl.exe` (`401` responses).
- No mock servers or fabricated results used; every status code, ID, and timestamp below is copied verbatim from the live run JSON output (`verify_results.json`).

### 1.3 Out of Scope (Phase 1 Local Evaluation)
- Physical hardware/IoT devices (BLE locks, HVAC, IPTV).
- Live payment card PAN/CVV processing (only `SimulatedPaymentAdapter` is active; zero raw PAN is accepted).
- Automated headless-browser Lighthouse/axe-core runtime crawl and manual screen-reader session (flagged as follow-up in Section 4).

---

## 2. Live Verification Results (36 / 36 PASS)

> **Run Window:** `2026-12-29T12:15:36.3784340Z` → `2026-12-29T12:15:40.5063560Z`  
> **Summary:** **36 Total | 36 PASS | 0 FAIL**

| Test ID | Category | Verification Case | Endpoint | Expected | Status | Outcome | Timestamp (UTC) | Exact Observed Evidence |
|---|---|---|---|---|---:|---|---|---|
| `SYS-01` | Health | API health check (`roomsCount=300`, `demoMode=true`) | `GET /api/health` | `200` | `200` | **PASS** | `2026-12-29T12:15:36.400Z` | `roomsCount=300, occupiedCount=215, activeOrders=5, demoMode=True` *(pre-reset)* |
| `SEC-HDR` | ASVS V4.1 | Security response headers via Helmet | `GET /api/health` (headers) | `nosniff + XFO + CSP` | `200` | **PASS** | `2026-12-29T12:15:36.400Z` | `X-Content-Type-Options=nosniff; X-Frame-Options=SAMEORIGIN; Referrer-Policy=no-referrer; CSP-present=True` |
| `WEB-01` | Availability | Frontend web responds HTTP 200 | `GET http://localhost:4200/` | `200` | `200` | **PASS** | `2026-12-29T12:15:36.521Z` | `bytes=1055, titleMatch=True` |
| `ROLE-GUEST` | Auth/Demo | Switch role to `GUEST` (Room 1208) | `POST /api/demo/switch-role` | `200/201` | `201` | **PASS** | `2026-12-29T12:15:36.591Z` | `room=1208, guest=Darius Rostami, stayId=cmy8nyxvw01bmmiiwxbvj583d, sessVer=1` |
| `ROLE-RECEPTIONIST` | Auth/Demo | Switch role to `RECEPTIONIST` | `POST /api/demo/switch-role` | `200/201` | `201` | **PASS** | `2026-12-29T12:15:36.625Z` | `user=reception@aurelia.demo, permsCount=12, defaultRoute=/reception` |
| `ROLE-RESTAURANT_MANAGER` | Auth/Demo | Switch role to `RESTAURANT_MANAGER` | `POST /api/demo/switch-role` | `200/201` | `201` | **PASS** | `2026-12-29T12:15:36.646Z` | `user=restaurant@aurelia.demo, permsCount=6, defaultRoute=/restaurant` |
| `ROLE-LAUNDRY_MANAGER` | Auth/Demo | Switch role to `LAUNDRY_MANAGER` | `POST /api/demo/switch-role` | `200/201` | `201` | **PASS** | `2026-12-29T12:15:36.679Z` | `user=laundry.mgr@aurelia.demo, permsCount=4, defaultRoute=/laundry` |
| `ROLE-HOUSEKEEPING_MANAGER` | Auth/Demo | Switch role to `HOUSEKEEPING_MANAGER` | `POST /api/demo/switch-role` | `200/201` | `201` | **PASS** | `2026-12-29T12:15:36.701Z` | `user=hk.mgr@aurelia.demo, permsCount=5, defaultRoute=/housekeeping` |
| `ROLE-HOTEL_MANAGER` | Auth/Demo | Switch role to `HOTEL_MANAGER` | `POST /api/demo/switch-role` | `200/201` | `201` | **PASS** | `2026-12-29T12:15:36.715Z` | `user=manager@aurelia.demo, permsCount=16, defaultRoute=/management` |
| `ROLE-SYSTEM_ADMIN` | Auth/Demo | Switch role to `SYSTEM_ADMIN` | `POST /api/demo/switch-role` | `200/201` | `201` | **PASS** | `2026-12-29T12:15:36.732Z` | `user=admin@aurelia.demo, permsCount=33, defaultRoute=/admin` |
| `SEC-JWT-CLAIMS` | ASVS V9.2/V9.4 | Guest JWT claims minimal & complete | Local JWT decode | `iss/aud/exp/stayId/sessionVersion` | `200` | **PASS** | `2026-12-29T12:15:36.768Z` | `iss=aurelia-hotel-os, aud=aurelia-hotel-os-clients, room=1208, sessionVersion=1, hasPasswordHash=False` |
| `SEC-AUTH-01` | ASVS V6/V8.1 | Unauthenticated access rejected | `GET /api/rooms` | `401` | `401` | **PASS** | `2026-12-29T12:15:36.769Z` | Confirmed via `curl.exe`: `{"message":"Authentication token required","error":"Unauthorized","statusCode":401}` |
| `SEC-AUTH-02` | ASVS V6/V9 | Invalid bearer token rejected | `GET /api/rooms` (bad JWT) | `401` | `401` | **PASS** | `2026-12-29T12:15:36.790Z` | Confirmed via `curl.exe`: `{"message":"Invalid or expired session token","error":"Unauthorized","statusCode":401}` |
| `SEC-JWT-NONE` | ASVS V9.1 | Forged `alg: none` JWT rejected | `GET /api/rooms` (`alg:none`) | `401` | `401` | **PASS** | `2026-12-29T12:15:36.797Z` | HTTP `401 Unauthorized` |
| `AUTH-LOGIN-OK` | ASVS V6 | Valid login `manager@aurelia.demo` / `Aurelia@2026!` | `POST /api/auth/login` | `200/201` | `201` | **PASS** | `2026-12-29T12:15:36.800Z` | `role=HOTEL_MANAGER, tokenIssued=True, isDemoSession=False` |
| `AUTH-LOGIN-BAD` | ASVS V6 | Wrong password login rejected | `POST /api/auth/login` (bad pwd) | `401` | `401` | **PASS** | `2026-12-29T12:15:36.883Z` | Confirmed via `curl.exe`: `{"message":"Invalid credentials","error":"Unauthorized","statusCode":401}` |
| `AUTH-ENUM` | ASVS V6.2 | Unknown email matches bad-password error | `POST /api/auth/login` (unknown) | `401 uniform` | `401` | **PASS** | `2026-12-29T12:15:36.943Z` | Confirmed via `curl.exe`: identical `{"message":"Invalid credentials","error":"Unauthorized","statusCode":401}` |
| `SEC-IDOR-01` | ASVS V8.3 | Room `1208` guest denied Room `1209` folio | `GET /api/guest/room/1209/folio` | `403` | `403` | **PASS** | `2026-12-29T12:15:36.946Z` | HTTP `403 Forbidden` |
| `IDOR-CTRL-OK` | ASVS V8.3 | Room `1208` guest allowed own Room `1208` folio | `GET /api/guest/room/1208/folio` | `200` | `200` | **PASS** | `2026-12-29T12:15:36.956Z` | `stayId=cmy8nyxvw01bmmiiwxbvj583d, guest=Darius Rostami, balanceDueCents=10322901` |
| `SEC-AUDIT-IDOR` | ASVS V16/V8.3 | IDOR denial recorded in `AuditLog` | `GET /api/admin/audit-logs?action=SECURITY_CROSS_ROOM_ACCESS_DENIED` | `200 + >=1 row` | `200` | **PASS** | `2026-12-29T12:15:36.979Z` | `count=1, latestEntity=1209, latestRole=GUEST` |
| `SEC-RBAC-01` | ASVS V8.2 | Laundry manager denied audit logs | `GET /api/admin/audit-logs` | `403` | `403` | **PASS** | `2026-12-29T12:15:36.998Z` | HTTP `403 Forbidden` |
| `SEC-RBAC-02` | ASVS V8.2 | Guest denied staff room board | `GET /api/rooms` | `403` | `403` | **PASS** | `2026-12-29T12:15:37.001Z` | HTTP `403 Forbidden` |
| `SEC-RBAC-03` | ASVS V8.2 | Receptionist denied audit logs | `GET /api/admin/audit-logs` | `403` | `403` | **PASS** | `2026-12-29T12:15:37.005Z` | HTTP `403 Forbidden` |
| `RBAC-CTRL-OK` | ASVS V8.2 | Receptionist allowed staff room board | `GET /api/rooms` | `200 + total=300` | `200` | **PASS** | `2026-12-29T12:15:37.007Z` | `summaryTotal=300, occupied=215, vacant=57` |
| `FIN-IDEM-01` | Financial Integrity | Manual folio charge (1st call) | `POST /api/folio/cmy8nyxvw01bmmiiwxbvj583d/charges` | `200/201 duplicatePrevented=false` | `201` | **PASS** | `2026-12-29T12:15:37.232Z` | `entryId=cmy8o65uc000nmie4umcvhek4, totalCents=2750, duplicatePrevented=False` |
| `FIN-IDEM-02` | Financial Integrity | Manual folio charge (2nd call, same `Idempotency-Key`) | `POST /api/folio/cmy8nyxvw01bmmiiwxbvj583d/charges` | `200/201 duplicatePrevented=true` | `201` | **PASS** | `2026-12-29T12:15:37.252Z` | `sameEntryId=True, duplicatePrevented=True` |
| `FIN-IDEM-03` | Financial Integrity | Exactly 1 `FolioEntry` persisted for key | `GET /api/folio/cmy8nyxvw01bmmiiwxbvj583d` | `count==1` | `200` | **PASS** | `2026-12-29T12:15:37.271Z` | `matchingEntriesCount=1` |
| `E2E-ORD-01` | Order / ASVS V8.5 | Guest creates order (forged `totalCents: 1` ignored) | `POST /api/guest/room/1208/orders` | `200/201 server-priced` | `201` | **PASS** | `2026-12-29T12:15:37.341Z` | `orderNumber=ORD-1208-7349, item='Aurelia Grand Breakfast Tray' (2800c), serverTotalCents=3234` |
| `E2E-ORD-02` | Order Lifecycle | Restaurant manager accepts order | `PATCH /api/restaurant/orders/cmy8o65xi000tmie4jixsd072/status` | `200 ACCEPTED/PENDING` | `200` | **PASS** | `2026-12-29T12:15:37.372Z` | `status=ACCEPTED, folioStatus=PENDING` |
| `E2E-ORD-03` | Order Lifecycle | Restaurant manager delivers order | `PATCH /api/restaurant/orders/cmy8o65xi000tmie4jixsd072/status` | `200 DELIVERED/POSTED` | `200` | **PASS** | `2026-12-29T12:15:37.415Z` | `status=DELIVERED, folioStatus=POSTED` |
| `E2E-ORD-04` | Order → Folio | Delivered charge visible as `POSTED` in guest folio | `GET /api/guest/room/1208/folio` | `200 + POSTED entry` | `200` | **PASS** | `2026-12-29T12:15:37.455Z` | `entryId=cmy8o65yl000zmie4t8155gp9, status=POSTED, totalCents=3234, description='Dining Order ORD-1208-7349 (1 items)'` |
| `SEC-SESS-01` | ASVS V7.2 | Reception checks out Room `1208` | `POST /api/rooms/cmy8nyxv001axmiiwjl5p8nhl/checkout` | `200/201 VACANT/DIRTY` | `201` | **PASS** | `2026-12-29T12:15:37.502Z` | `occupancy=VACANT, hk=DIRTY, newSessionVersion=2` |
| `SEC-SESS-02` | ASVS V7.2 | Checked-out guest JWT immediately revoked | `GET /api/guest/room/1208/overview` (stale JWT) | `401` | `401` | **PASS** | `2026-12-29T12:15:37.554Z` | HTTP `401 Unauthorized` |
| `RST-01` | Reliability/Reset | Demo reset restores baseline | `POST /api/demo/reset` | `200/201 ok=true` | `201` | **PASS** | `2026-12-29T12:15:37.559Z` | `message=Demo environment reset to clean 300-room baseline` |
| `RST-02` | Reliability/Reset | Post-reset baseline verified | `GET /api/health` + `switch-role` GUEST `1208` | `200 + Darius Rostami` | `200` | **PASS** | `2026-12-29T12:15:40.404Z` | `roomsCount=300, occupiedCount=215, activeOrders=4, room1208Guest='Darius Rostami', sessVer=1` |
| `RST-03` | Reliability/Reset | Zero QA mutations remain in Room `1208` folio | `GET /api/guest/room/1208/folio` | `clean` | `200` | **PASS** | `2026-12-29T12:15:40.426Z` | `entriesCount=11, balanceDueCents=10322901` |

> **Note on PowerShell 5.1 error body capture:** During the automated script run, `Invoke-WebRequest`'s `catch` block yielded empty strings for `message=` on 401/403 responses due to stream positioning in Windows PowerShell 5.1. Raw JSON error bodies were immediately re-verified via `curl.exe` (`2026-12-29T12:15:44Z`) and returned exact NestJS error payloads:
> - `GET /api/rooms` (no token) → `401` `{"message":"Authentication token required","error":"Unauthorized","statusCode":401}`
> - `GET /api/rooms` (invalid token) → `401` `{"message":"Invalid or expired session token","error":"Unauthorized","statusCode":401}`
> - `POST /api/auth/login` (wrong password) → `401` `{"message":"Invalid credentials","error":"Unauthorized","statusCode":401}`
> - `POST /api/auth/login` (unknown email) → `401` `{"message":"Invalid credentials","error":"Unauthorized","statusCode":401}`

---

## 3. OWASP ASVS 5.0 Level 2 Verification Matrix

| ASVS 5.0 Area | Requirement | Verification Type | Status | Evidence / Exact Finding |
|---|---|---|---|---|
| **V4.1 — API Hygiene & Headers** | Security headers (`nosniff`, `XFO`, `CSP`, `Referrer-Policy`, `HSTS`) | Live HTTP | **PASS (Partial Gap)** | Helmet headers present on `GET /api/health`. **Finding:** `X-Frame-Options` is `SAMEORIGIN` (Helmet default) vs `DENY` documented in `docs/SECURITY.md`. `ValidationPipe` in `apps/api/src/main.ts` has `whitelist: false` (must enable `whitelist: true, forbidNonWhitelisted: true` before prod). |
| **V4.2 — CORS Allowlist** | Explicit origin allowlist for HTTP & WS | Code Review | **GAP (Prod Hardening)** | HTTP CORS in `main.ts` uses explicit `CORS_ORIGIN` allowlist (`http://localhost:4200,http://127.0.0.1:4200`), **but** `realtime.gateway.ts` line 13 sets `cors: { origin: '*', credentials: true }`. Restrict Socket.IO origin allowlist before prod. |
| **V4.4 — WebSocket Security** | Authenticated handshake + revocation parity | Code Review | **GAP (Prod Hardening)** | `RealtimeGateway.handleConnection` validates HS256 JWT signature/claims and assigns server-derived rooms (`room:{n}`, `dept:{code}`), **but** does not query DB `guestSessionVersion` at WS connect time (HTTP endpoints do enforce DB check). |
| **V4.5 — Rate Limiting** | Throttling on auth/demo/API routes | Code Review | **GAP (Not Implemented)** | `@nestjs/throttler` is not wired in `app.module.ts`. Add tiered rate limiting before production deployment. |
| **V6.1 — Credential Storage** | Adaptive bcrypt hashing | Code Review | **PASS** | `bcryptjs` hash comparison in `auth.module.ts`; cost factor `10` observed in `admin.controller.ts` line 109 (recommend bumping to `>= 12` for prod ASVS L2). |
| **V6.2 — Enumeration Defense** | Uniform error message & timing | Live HTTP + Code Review | **PASS (Minor Hardening)** | Wrong password and unknown email both return `401` `{"message":"Invalid credentials"}` (`AUTH-ENUM`). **Hardening:** add dummy `bcrypt.compare` on missing user to flatten response timing. |
| **V6.3 — Brute-Force / Lockout** | Progressive account lockout | Code Review | **GAP (Not Implemented)** | No `failedLoginAttempts` / `lockedUntil` enforcement observed in `auth.module.ts`. Required for prod L2. |
| **V7.1 — Bounded Token Lifetime** | Finite `exp` claim | Live JWT Decode | **PASS** | `signToken` defaults to `12h` staff / `24h` guest; `exp` claim present (`SEC-JWT-CLAIMS`). Recommend shortening prod access JWTs to `15m–30m` with refresh rotation. |
| **V7.2 — Checkout Session Revocation** | Checked-out guest JWT immediately rejected | Live HTTP E2E | **PASS** | `SEC-SESS-01` bumped `guestSessionVersion` `1 → 2` on checkout; `SEC-SESS-02` confirmed stale Room `1208` JWT immediately returned `401 Unauthorized` on `GET /api/guest/room/1208/overview`. |
| **V8.1 — Default-Deny Auth** | Global guard requires JWT unless `@Public()` | Live HTTP + Code Review | **PASS** | `APP_GUARD` registers `AuthGuard` & `PermissionsGuard` globally (`app.module.ts`); unauthenticated `GET /api/rooms` → `401` (`SEC-AUTH-01`). |
| **V8.2 — Fine-Grained RBAC** | Server-side permission enforcement | Live HTTP | **PASS** | `SEC-RBAC-01` (`LAUNDRY_MANAGER` → audit logs: `403`), `SEC-RBAC-02` (`GUEST` → rooms: `403`), `SEC-RBAC-03` (`RECEPTIONIST` → audit logs: `403`), `RBAC-CTRL-OK` (`RECEPTIONIST` → rooms: `200`). |
| **V8.3 — Anti-IDOR (`RoomScopeGuard`)** | Room-scoped isolation on guest endpoints | Live HTTP | **PASS** | `SEC-IDOR-01` (`1208` → `1209/folio`: `403`), `IDOR-CTRL-OK` (`1208` → `1208/folio`: `200`), `SEC-AUDIT-IDOR` verified `SECURITY_CROSS_ROOM_ACCESS_DENIED` logged in `AuditLog`. |
| **V8.5 — Server-Side Price Integrity** | Client cannot tamper order totals | Live HTTP | **PASS** | `E2E-ORD-01` submitted forged `totalCents: 1`; server ignored it and calculated `3234` cents (`2800c` item + tax + service charge). |
| **V9.1 — Algorithm Allowlist** | Reject `alg: none` / alg confusion | Live HTTP + Code Review | **PASS** | `verifyToken` pins `algorithms: ['HS256']`; forged `alg: none` JWT returned `401` (`SEC-JWT-NONE`). |
| **V9.2 — Mandatory Claims** | Verify `iss`, `aud`, `exp` | Live JWT Decode + Code Review | **PASS** | Verified `iss=aurelia-hotel-os`, `aud=aurelia-hotel-os-clients`, `exp` present (`SEC-JWT-CLAIMS`). |
| **V9.3 — Secret Hygiene** | No hardcoded fallback secret in prod | Code Review | **GAP (Prod Hardening)** | `getJwtConfig()` in `auth.guards.ts` line 49 falls back to a hardcoded dev string if `JWT_SECRET` is unset. Add boot-time fail-fast assertion when `NODE_ENV=production`. |
| **V9.4 — Minimal Token Payload** | No password hashes/secrets in JWT | Live JWT Decode | **PASS** | `hasPasswordHash=False` (`SEC-JWT-CLAIMS`). |
| **Financial Integrity — Idempotency** | Duplicate financial calls prevented | Live HTTP | **PASS** | `FIN-IDEM-01`/`02`/`03`: 2 calls with identical `Idempotency-Key` returned `duplicatePrevented: false` then `true`, same `entry.id`, exactly `1` DB entry. |
| **Demo Mode Isolation** | Guard `/api/demo/*` with `DEMO_MODE` | Code Review | **PASS (Policy Note)** | Disabled when `DEMO_MODE === 'false'` (returns `403` vs `404` noted in `docs/SECURITY.md`). `POST /api/demo/reset` is `@Public()` when demo mode is enabled; restrict to `SYSTEM_ADMIN` / `demo:reset` if exposed on shared staging. |
| **API Contract Alignment** | `docs/API_CONTRACTS.md` matches live routes | Live HTTP + Code Review | **DRIFT NOTE** | Live routes use `/api/auth/guest-session`, `/api/demo/roles`, `/api/folio/:stayId/charges`, `/api/guest/room/:roomNumber/orders`, and `/api/rooms/:id/checkout`. Sync `API_CONTRACTS.md` in next docs pass. |

---

## 4. WCAG 2.2 AA Accessibility Checklist (`apps/web`)

Grounded in static inspection of `apps/web/index.html`, `apps/web/src/index.css`, and TSX scan across `apps/web/src` (automated Lighthouse/axe + live screen-reader audit still recommended prior to production launch).

### 4.1 Static Scan Counts (`apps/web/src`)
- `aria-*` attributes: **37**
- `role=` attributes: **15**
- `alt=` image attributes: **16**
- `prefers-reduced-motion` rules/checks: **2** (global CSS reset in `index.css`)
- `skip` link references: **2**
- `dir=` / `document.documentElement.dir` / `document.documentElement.lang`: **6 / 2 / 2**
- `focus-visible`: **0** *(flagged below)*
- `tabIndex`: **0** *(flagged below)*

### 4.2 Calculated Color Contrast Ratios (`apps/web/src/index.css`)
| Foreground Token | Background Token | Computed Ratio | WCAG 2.2 AA Normal Text (`>= 4.5:1`) | WCAG 2.2 AA Large / UI (`>= 3.0:1`) | Notes |
|---|---|---:|---|---|---|
| `#1C1917` (`--color-aurelia-espresso`) | `#FAF7F2` (`--color-aurelia-ivory`) | **16.37:1** | **PASS (AAA)** | **PASS (AAA)** | Primary body copy |
| `#1C1917` (`--color-aurelia-espresso`) | `#FFFFFF` | **17.49:1** | **PASS (AAA)** | **PASS (AAA)** | Cards & modals |
| `#8A6A2F` (`--color-aurelia-gold-text`) | `#FAF7F2` (`--color-aurelia-ivory`) | **4.70:1** | **PASS (AA)** | **PASS (AA)** | Safe accessible gold for labels/text |
| `#8A6A2F` (`--color-aurelia-gold-text`) | `#FFFFFF` | **5.02:1** | **PASS (AA)** | **PASS (AA)** | Safe accessible gold on white cards |
| `#B8924A` (`--color-aurelia-gold`) | `#FAF7F2` (`--color-aurelia-ivory`) | **2.71:1** | **FAIL** | **FAIL** | Decorative borders/icons only — never use for body or small label text |

### 4.3 WCAG 2.2 AA Checklist Matrix
| Criterion | Requirement | Status | Evidence / Action Item |
|---|---|---|---|
| **1.1.1 Non-text Content (A)** | Informative images have `alt` text | **PARTIAL / REVIEW** | `16` `alt=` occurrences found; run axe-core to confirm zero missing/duplicate `alt` values on dynamic cards. |
| **1.3.1 Info & Relationships (A)** | Semantic landmarks & ARIA roles | **PASS (Static)** | `37` `aria-*` and `15` `role=` attributes found across views. |
| **1.4.3 Contrast Minimum (AA)** | Text contrast `>= 4.5:1` | **PASS (Tokens)** | Espresso (`16.37:1`–`17.49:1`) and gold-text (`4.70:1`–`5.02:1`) pass AA; audit TSX to ensure `#B8924A` is never used for text. |
| **2.3.3 / Motion Safety (AAA/Best Practice)** | Respect `prefers-reduced-motion` | **PASS** | `apps/web/src/index.css` lines 56–62 collapses animation/transition durations to `0.01ms`. |
| **2.4.1 Bypass Blocks (A)** | Skip-to-content navigation | **PASS (Static)** | `2` `skip` matches found; verify keyboard focus visibility in live browser. |
| **2.4.7 / 2.4.11 Focus Visible & Not Obscured (AA)** | Clear keyboard focus indicators | **GAP / ACTION** | `0` explicit `focus-visible` selectors found in CSS/TSX. Add consistent high-contrast `:focus-visible` ring tokens (`>= 2px` outline). |
| **2.5.8 Target Size Minimum (AA)** | Interactive targets `>= 24×24px` | **NEEDS RUNTIME AUDIT** | Verify icon buttons, room grid tiles, and tablet order +/- steppers via DevTools/axe. |
| **3.1.1 / 3.1.2 Language & RTL Direction (A/AA)** | Valid `<html lang dir>` switching | **PASS (Static)** | `index.html` declares `lang="en" dir="ltr"`; runtime updates both `document.documentElement.lang` and `.dir` with `Vazirmatn` font & `letter-spacing: 0 !important` for RTL Persian (`fa`). |
| **4.1.2 Name, Role, Value (A)** | Interactive controls properly labeled | **NEEDS RUNTIME AUDIT** | Run automated axe-core / Playwright a11y pass + NVDA/VoiceOver keyboard walkthrough on Guest Portal, Reception Room Board, and KDS. |

---

## 5. Remediation Backlog Before Production Deployment (Non-Blocking for Local Demo)

1. **P1 — Auth & Brute-Force (`V4.5`, `V6.3`):** Wire `@nestjs/throttler` (strict on `/api/auth/*` and `/api/demo/reset`) and DB-backed account lockout (`failedLoginAttempts` / `lockedUntil`).
2. **P1 — Prod JWT Secret Guard (`V9.3`):** Fail fast on startup in `NODE_ENV=production` if `JWT_SECRET` is unset or `< 32` chars (remove hardcoded fallback).
3. **P1 — WebSocket Parity (`V4.2`, `V4.4`):** Replace `origin: '*'` on `RealtimeGateway` with explicit `CORS_ORIGIN` allowlist, and verify `guestSessionVersion` in DB during WS `handleConnection` (and disconnect active sockets on checkout).
4. **P2 — Strict Input Validation (`V4.1`):** Enable `whitelist: true, forbidNonWhitelisted: true` in `ValidationPipe` and define explicit DTO classes for mutating endpoints.
5. **P2 — Helmet & Timing (`V4.1`, `V6.2`):** Set `frameguard: { action: 'deny' }` if aligning strictly with `SECURITY.md`, bump bcrypt cost to `>= 12`, and add a dummy `bcrypt.compare` on unknown email login.
6. **P2 — WCAG Focus Indicators (`2.4.7` / `2.4.11`):** Add global `:focus-visible` outline styling in `apps/web/src/index.css` and run a live Chrome DevTools / axe-core audit across EN (LTR) and FA (RTL).
7. **P3 — Contract Documentation Drift:** Sync `docs/API_CONTRACTS.md` with the implemented route paths listed in Section 3.
