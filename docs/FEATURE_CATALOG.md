# Aurelia Hotel OS — Complete Feature Catalog & MoSCoW Roadmap

**Document ID:** `AURELIA-CAT-001`  
**Scope:** 12 Hospitality Domains (covering all 16 functional areas) · 300-Room Luxury Hotel  
**Prepared by:** Agent 1 — Hospitality Research & Product Intelligence  
**Date:** 2026-12-29  
**Aligned Contracts:** [`packages/shared/src/index.ts`](file:///C:/Users/parsa/.gemini/antigravity/scratch/hotel-os/packages/shared/src/index.ts)

### Prioritization Legend (MoSCoW)
* **MVP Demo Release (Must / Should):** Delivered and verified in the local 300-room Aurelia Hotel OS release (`ports 4100/4200`).
* **Phase 2 (Should / Could):** Operational depth & enterprise expansion scheduled post-pilot using the existing modular monolith + PostgreSQL schema.
* **Future Integrations (Won't — Phase 1):** External third-party SaaS marketplaces, distribution channels, or physical room hardware excluded from Phase 1.

---

## Domain Summary Matrix

| # | Hospitality Domain | Included Functional Areas | MVP Demo | Phase 2 | Future Integrations | Total |
|---|---|---|---|---|---|---|
| 1 | **Guest Experience** | Guest Tablet Portal, Chat, Info, i18n | 9 | 3 | 2 | 14 |
| 2 | **Reception & Front Desk** | Front Office, 300-Room Board, Stays | 7 | 4 | 1 | 12 |
| 3 | **Restaurant & KDS** | Outlet Dining, KDS, Menu & Hours | 6 | 3 | 1 | 10 |
| 4 | **Room Service** | In-Room Dining, Live Tracking, Staging | 5 | 2 | 1 | 8 |
| 5 | **Laundry & Valet** | 9-Stage Pipeline, Manifests, Cutoffs | 6 | 3 | 1 | 10 |
| 6 | **Housekeeping** | 3-Axis Status, Tasks, Green Option | 7 | 3 | 1 | 11 |
| 7 | **Maintenance & Engineering** | Tickets, OOO Escalation, PM/Assets | 5 | 4 | 1 | 10 |
| 8 | **Concierge & Transport** | Transfers, Tours, Luggage, Requests | 4 | 2 | 1 | 7 |
| 9 | **Spa & Wellness** | Catalog, Bookings, Folio Charge | 4 | 2 | 1 | 7 |
| 10 | **Events, Inventory & Back-Office** | Events & Banquets, Inventory/Procurement | 4 | 4 | 1 | 9 |
| 11 | **Finance, CRM & Lost & Found** | Folios & Payments, CRM/Loyalty, Lost & Found | 6 | 5 | 2 | 13 |
| 12 | **Executive BI & System Admin** | Executive BI, Admin, Audit, Adapters | 8 | 3 | 2 | 13 |
| | **TOTAL** | **All 16 Listed Hospitality Areas** | **71** | **38** | **15** | **124** |

---

## 1. Guest Experience (Zero-Download Tablet & Web Portal)

| ID | Feature | Role / Permission | Priority | Release Horizon |
|---|---|---|---|---|
| GX-01 | Room-scoped digital welcome dashboard (`/guest/room/:roomNumber`) | `GUEST` | **Must** | MVP Demo Release |
| GX-02 | Bilingual EN / FA switcher with full RTL / LTR layout adaptation | `GUEST` | **Must** | MVP Demo Release |
| GX-03 | Camera-less, privacy-first UX (zero hardware camera/mic access) | `GUEST` | **Must** | MVP Demo Release |
| GX-04 | Digital hotel compendium (outlet hours, Wi-Fi info, policies) | `GUEST` | **Must** | MVP Demo Release |
| GX-05 | Real-time two-way guest-to-staff chat (`message:created`) | `GUEST` / `RECEPTIONIST` | **Must** | MVP Demo Release |
| GX-06 | Live order & request status tracker (Dining, Laundry, HK, Maint.) | `GUEST` | **Must** | MVP Demo Release |
| GX-07 | Stay extension request submission with live approval feedback | `GUEST` | **Must** | MVP Demo Release |
| GX-08 | Live read-only stay folio with itemized tax & service breakdown | `GUEST` (`folio:read`) | **Must** | MVP Demo Release |
| GX-09 | Instant checkout session revocation notice (`session:revoked`) | `GUEST` | **Must** | MVP Demo Release |
| GX-10 | In-stay micro-feedback surveys with automated service recovery alert | `GUEST` / `HOTEL_MANAGER` | **Should** | Phase 2 |
| GX-11 | QR/NFC deep-linking for pool deck, lobby, and terrace guests | `GUEST` | **Could** | Phase 2 |
| GX-12 | Additional languages (AR, FR, DE, RU, ZH) & dietary profile persistence | `GUEST` | **Could** | Phase 2 |
| GX-13 | Mobile BLE/NFC digital room key control | External Lock Vendor | **Won't** | Future Integrations |
| GX-14 | In-room TV casting, IPTV & HVAC/lighting smart control | IoT / AV Vendors | **Won't** | Future Integrations |

---

## 2. Reception & Front Desk

| ID | Feature | Role / Permission | Priority | Release Horizon |
|---|---|---|---|---|
| FD-01 | 300-room visual board with floor, wing & 3-axis status filters | `RECEPTIONIST` (`rooms:read`) | **Must** | MVP Demo Release |
| FD-02 | Guest check-in with active `Stay` & room-scoped session creation | `RECEPTIONIST` (`rooms:checkin`) | **Must** | MVP Demo Release |
| FD-03 | Room move / upgrade with active folio & stay continuity | `RECEPTIONIST` (`rooms:write`) | **Must** | MVP Demo Release |
| FD-04 | Stay extension review & approve/reject workflow | `RECEPTIONIST` (`extensions:approve`) | **Must** | MVP Demo Release |
| FD-05 | Checkout settlement workflow with `sessionVersion` revocation (`401`) | `RECEPTIONIST` (`rooms:checkout`) | **Must** | MVP Demo Release |
| FD-06 | Guardrail blocking check-in to `DIRTY`, `OUT_OF_SERVICE`, or `OUT_OF_ORDER` rooms | `RECEPTIONIST` | **Must** | MVP Demo Release |
| FD-07 | Reservation lookup & arrivals/departures queue list | `RECEPTIONIST` (`reservations:read`) | **Must** | MVP Demo Release |
| FD-08 | Queue Rooms prioritization linked directly to Housekeeping | `RECEPTIONIST` / `HOUSEKEEPING_MANAGER` | **Should** | Phase 2 |
| FD-09 | Automated FO vs. HK Discrepancy Report (*Skip / Sleep / Person*) | `RECEPTIONIST` / `HOUSEKEEPING_MANAGER` | **Should** | Phase 2 |
| FD-10 | Group block allocation & multi-room master check-in | `RECEPTIONIST` (`reservations:write`) | **Could** | Phase 2 |
| FD-11 | Passport OCR scanner & automated government police reporting | External Hardware | **Could** | Phase 2 |
| FD-12 | Live two-way OTA channel manager sync (Booking.com, Expedia) | `OTA` Adapter | **Won't** | Future Integrations |

---

## 3. Restaurant & Kitchen Display System (KDS)

| ID | Feature | Role / Permission | Priority | Release Horizon |
|---|---|---|---|---|
| RS-01 | Real-time KDS ticket queue with WebSocket alerts (`order:created`) | `KITCHEN_STAFF` / `RESTAURANT_MANAGER` (`restaurant:read`) | **Must** | MVP Demo Release |
| RS-02 | Order state progression (`NEW → ACCEPTED → PREPARING → READY → DELIVERED`) | `KITCHEN_STAFF` (`restaurant:orders`) | **Must** | MVP Demo Release |
| RS-03 | Channel badges differentiating `ROOM_SERVICE` vs. Dine-In orders | `KITCHEN_STAFF` | **Must** | MVP Demo Release |
| RS-04 | Menu catalog & item availability (86'd toggle) management | `RESTAURANT_MANAGER` (`restaurant:menu`) | **Must** | MVP Demo Release |
| RS-05 | Outlet operating hours control (`restaurant:config-updated`) | `RESTAURANT_MANAGER` (`restaurant:hours`) | **Must** | MVP Demo Release |
| RS-06 | Order cancellation with reason & automatic audit trail | `RESTAURANT_MANAGER` | **Should** | MVP Demo Release |
| RS-07 | Multi-station KDS routing (hot line, cold/garde manger, pastry, bar) | `KITCHEN_STAFF` | **Should** | Phase 2 |
| RS-08 | Course **Hold / Fire** pacing & expediter master pass screen | `KITCHEN_STAFF` | **Should** | Phase 2 |
| RS-09 | Table floorplan & visual seat cover management | `RESTAURANT_MANAGER` | **Could** | Phase 2 |
| RS-10 | External enterprise POS two-way sync (e.g., Simphony / Lightspeed) | `POS` Adapter | **Won't** | Future Integrations |

---

## 4. Room Service (In-Room Dining)

| ID | Feature | Role / Permission | Priority | Release Horizon |
|---|---|---|---|---|
| IRD-01 | Visual luxury digital menu with dietary tags & modifier notes | `GUEST` | **Must** | MVP Demo Release |
| IRD-02 | Exact server-side cart calculation (`subtotal + serviceCharge + tax` in `*Cents`) | `GUEST` | **Must** | MVP Demo Release |
| IRD-03 | Real-time prep & delivery progress bar inside Guest Portal | `GUEST` | **Must** | MVP Demo Release |
| IRD-04 | Automated idempotent folio posting (`ROOM_SERVICE`) upon `DELIVERED` | System / `RESTAURANT_MANAGER` | **Must** | MVP Demo Release |
| IRD-05 | Tray/delivery notes & room-number verification on KDS ticket | `KITCHEN_STAFF` | **Should** | MVP Demo Release |
| IRD-06 | Scheduled future delivery slots (e.g., morning breakfast pre-order) | `GUEST` / `KITCHEN_STAFF` | **Should** | Phase 2 |
| IRD-07 | Digital tray-staging checklist & automated tray-pickup reminder | `KITCHEN_STAFF` / `HOUSEKEEPING_STAFF` | **Could** | Phase 2 |
| IRD-08 | Delivery robot fleet orchestration | External Robotics API | **Won't** | Future Integrations |

---

## 5. Laundry & Valet

| ID | Feature | Role / Permission | Priority | Release Horizon |
|---|---|---|---|---|
| LD-01 | Digital garment ordering across 5 service types (`WASH_FOLD`, `DRY_CLEAN`, `PRESS_IRON`, `EXPRESS_WASH`, `DELICATE_CARE`) | `GUEST` | **Must** | MVP Demo Release |
| LD-02 | Full 9-stage operational pipeline (`NEW` through `DELIVERED`) | `LAUNDRY_STAFF` (`laundry:orders`) | **Must** | MVP Demo Release |
| LD-03 | Dedicated `QUALITY_CHECK` stage before `READY` | `LAUNDRY_MANAGER` / `LAUNDRY_STAFF` | **Must** | MVP Demo Release |
| LD-04 | Photo-free privacy garment notes & item count manifest | `LAUNDRY_STAFF` (`laundry:read`) | **Must** | MVP Demo Release |
| LD-05 | Laundry pricing & service-cutoff configuration (`laundry:config-updated`) | `LAUNDRY_MANAGER` (`laundry:config`) | **Must** | MVP Demo Release |
| LD-06 | Automated idempotent folio posting (`LAUNDRY`) upon `DELIVERED` | System / `LAUNDRY_MANAGER` | **Must** | MVP Demo Release |
| LD-07 | Printable thermal barcode garment tag & bag manifest | `LAUNDRY_STAFF` | **Should** | Phase 2 |
| LD-08 | Express SLA countdown alerts (3–4 hr surcharge window) | `LAUNDRY_MANAGER` | **Should** | Phase 2 |
| LD-09 | House linen / uniform batch tracking module | `LAUNDRY_MANAGER` | **Could** | Phase 2 |
| LD-10 | Automated RFID tunnel scanners for hotel textiles | Hardware Vendor | **Won't** | Future Integrations |

---

## 6. Housekeeping

| ID | Feature | Role / Permission | Priority | Release Horizon |
|---|---|---|---|---|
| HK-01 | Real-time room readiness board (`CLEAN`, `DIRTY`, `CLEANING`, `INSPECTED`, `READY`, `DO_NOT_DISTURB`, `OUT_OF_SERVICE`) | `HOUSEKEEPING_MANAGER` / `STAFF` (`housekeeping:read`) | **Must** | MVP Demo Release |
| HK-02 | Task workflow (`PENDING → ASSIGNED → IN_PROGRESS → COMPLETED → INSPECTED`) | `HOUSEKEEPING_STAFF` (`housekeeping:update`) | **Must** | MVP Demo Release |
| HK-03 | Task assignment to attendants across floors | `HOUSEKEEPING_MANAGER` (`housekeeping:assign`) | **Must** | MVP Demo Release |
| HK-04 | Support for 10 task types (`FULL_CLEAN`, `TURNDOWN`, `INSPECTION`, towels, pillows, blankets, toiletries, water, baby cot, amenity) | `HOUSEKEEPING_STAFF` / `GUEST` | **Must** | MVP Demo Release |
| HK-05 | Guest **Green Option** opt-out toggle linked to HK board & BI savings | `GUEST` / `HOUSEKEEPING_MANAGER` | **Must** | MVP Demo Release |
| HK-06 | Automatic `DIRTY` room status & turnover task creation on guest checkout | System | **Must** | MVP Demo Release |
| HK-07 | One-click defect escalation to Maintenance (`maintenance:escalate`) | `HOUSEKEEPING_STAFF` | **Must** | MVP Demo Release |
| HK-08 | Digital room inspection checklist with mandatory pass/fail items | `HOUSEKEEPING_MANAGER` | **Should** | Phase 2 |
| HK-09 | Automated attendant credit/point workload balancing | `HOUSEKEEPING_MANAGER` | **Should** | Phase 2 |
| HK-10 | Automated evening turndown roster generation | `HOUSEKEEPING_MANAGER` | **Could** | Phase 2 |
| HK-11 | Physical corridor DND/MUR door panel hardware sync | `IOT` Adapter | **Won't** | Future Integrations |

---

## 7. Maintenance & Engineering

| ID | Feature | Role / Permission | Priority | Release Horizon |
|---|---|---|---|---|
| MN-01 | Ticket queue & 7-stage lifecycle (`NEW → ASSIGNED → IN_PROGRESS → WAITING_PARTS → COMPLETED → VERIFIED → CLOSED`) | `MAINTENANCE_STAFF` (`maintenance:read`, `write`) | **Must** | MVP Demo Release |
| MN-02 | Priority triage (`LOW`, `MEDIUM`, `HIGH`, `URGENT`) with SLA badges | `MAINTENANCE_STAFF` | **Must** | MVP Demo Release |
| MN-03 | `OUT_OF_ORDER` inventory lock & `MAINTENANCE_REQUIRED` flagging | `MAINTENANCE_STAFF` | **Must** | MVP Demo Release |
| MN-04 | Post-repair verification gate triggering HK re-inspection (`INSPECTED`) | `MAINTENANCE_STAFF` / `HOUSEKEEPING_MANAGER` | **Must** | MVP Demo Release |
| MN-05 | Guest-submitted room maintenance requests routed directly to queue | `GUEST` / `MAINTENANCE_STAFF` | **Must** | MVP Demo Release |
| MN-06 | Preventive Maintenance (PM) recurring calendar (daily/weekly/annual) | `MAINTENANCE_STAFF` | **Should** | Phase 2 |
| MN-07 | Equipment asset registry, repair history & utility meter logs | `MAINTENANCE_STAFF` | **Should** | Phase 2 |
| MN-08 | Automated SLA breach escalation alerts to GM / Chief Engineer | `HOTEL_MANAGER` | **Should** | Phase 2 |
| MN-09 | Spare-parts stock deduction linked to Inventory module | `MAINTENANCE_STAFF` (`inventory:manage`) | **Could** | Phase 2 |
| MN-10 | BMS / smart thermostat / leak-sensor real-time telemetry | `IOT` Adapter | **Won't** | Future Integrations |

---

## 8. Concierge & Transport

| ID | Feature | Role / Permission | Priority | Release Horizon |
|---|---|---|---|---|
| CG-01 | Guest request portal for 7 types (`AIRPORT_TRANSFER`, `TAXI`, `LOCAL_TOUR`, `RESTAURANT_BOOKING`, `LUGGAGE_ASSISTANCE`, `SPECIAL_EXPERIENCE`, `TRAVEL_ASSISTANCE`) | `GUEST` | **Must** | MVP Demo Release |
| CG-02 | Real-time Concierge dispatch & fulfillment queue (`concierge:updated`) | Staff (`concierge:manage`) | **Must** | MVP Demo Release |
| CG-03 | Flight/pickup notes & guest schedule fields | `GUEST` / Staff | **Should** | MVP Demo Release |
| CG-04 | Optional `CONCIERGE` fee posting to stay folio | Staff (`folio:post`) | **Should** | MVP Demo Release |
| CG-05 | Curated partner experience catalog with commission tracking | Staff (`concierge:manage`) | **Should** | Phase 2 |
| CG-06 | Live flight-status lookup & automated driver SMS dispatch | `MESSAGING` Adapter | **Could** | Phase 2 |
| CG-07 | Live taxi/chauffeur fleet API integration (e.g., Uber/Blacklane) | External API | **Won't** | Future Integrations |

---

## 9. Spa & Wellness

| ID | Feature | Role / Permission | Priority | Release Horizon |
|---|---|---|---|---|
| SP-01 | Visual Spa treatment catalog with duration & pricing | `GUEST` | **Must** | MVP Demo Release |
| SP-02 | Guest appointment booking request & status confirmation (`spa:updated`) | `GUEST` / Staff (`spa:manage`) | **Must** | MVP Demo Release |
| SP-03 | Operations Hub booking management queue | Staff (`spa:manage`) | **Should** | MVP Demo Release |
| SP-04 | Automated / triggered `SPA` folio charge posting | Staff (`folio:post`) | **Should** | MVP Demo Release |
| SP-05 | Therapist & treatment-room conflict prevention calendar | Staff (`spa:manage`) | **Should** | Phase 2 |
| SP-06 | Digital health intake & waiver forms (paperless) | `GUEST` | **Could** | Phase 2 |
| SP-07 | Retail wellness POS & membership billing integration | External Spa Software | **Won't** | Future Integrations |

---

## 10. Events, Banquets, Inventory & Procurement

| ID | Feature | Role / Permission | Priority | Release Horizon |
|---|---|---|---|---|
| EV-01 | Banquet & meeting room booking log (Operations Hub) | Staff (`events:manage`) | **Should** | MVP Demo Release |
| EV-02 | Core department stock tracker (linens, amenities, F&B, laundry supplies) | Staff (`inventory:manage`) | **Should** | MVP Demo Release |
| EV-03 | Low-stock threshold visual warnings in Operations Hub | Staff (`inventory:manage`) | **Should** | MVP Demo Release |
| EV-04 | Supplier directory & par-level definitions | Staff (`inventory:manage`) | **Could** | MVP Demo Release |
| EV-05 | Banquet Event Orders (BEO) generator & catering package builder | Staff (`events:manage`) | **Should** | Phase 2 |
| EV-06 | Automated Purchase Orders (PO) & Goods Received Notes (GRN) | Staff (`inventory:manage`) | **Should** | Phase 2 |
| EV-07 | Recipe-level F&B ingredient depletion linked to KDS orders | `RESTAURANT_MANAGER` | **Could** | Phase 2 |
| EV-08 | Multi-venue interactive 3D floorplan diagramming | Staff (`events:manage`) | **Could** | Phase 2 |
| EV-09 | Automated ERP / supplier EDI procurement feeds | External ERP | **Won't** | Future Integrations |

---

## 11. Finance, Folios, CRM/Loyalty & Lost & Found

| ID | Feature | Role / Permission | Priority | Release Horizon |
|---|---|---|---|---|
| FN-01 | Append-only integer-cent folio ledger (`*Cents` + `decimal.js`) | `RECEPTIONIST` (`folio:read`, `folio:post`) | **Must** | MVP Demo Release |
| FN-02 | Full entry taxonomy (`ROOM_CHARGE`, `RESTAURANT`, `ROOM_SERVICE`, `LAUNDRY`, `SPA`, `CONCIERGE`, `TAX`, `SERVICE_CHARGE`, `DISCOUNT`, `PAYMENT`, `ADJUSTMENT`, `REFUND`) | Finance / `RECEPTIONIST` | **Must** | MVP Demo Release |
| FN-03 | Idempotent posting keys guaranteeing zero duplicate charges | System | **Must** | MVP Demo Release |
| FN-04 | Simulated Payment capture (`CARD_TOKEN`, `CASH`, `BANK_TRANSFER`, `CORPORATE_BILL`, `SIMULATED_GATEWAY`) | `RECEPTIONIST` (`folio:pay`) | **Must** | MVP Demo Release |
| FN-05 | Folio adjustment / void audit controls (`PENDING`, `POSTED`, `VOIDED`) | `RECEPTIONIST` / `HOTEL_MANAGER` (`folio:adjust`) | **Should** | MVP Demo Release |
| FN-06 | VIP guest profile flag & preference tags surfaced across departments | `RECEPTIONIST` / `GUEST` | **Should** | MVP Demo Release |
| FN-07 | Split / merge folios (guest vs. corporate/group accounts) | Finance / `RECEPTIONIST` | **Should** | Phase 2 |
| FN-08 | Automated nightly room-charge Night Audit run & tax report | Finance / `HOTEL_MANAGER` | **Should** | Phase 2 |
| FN-09 | CRM repeat-stay history, loyalty tiers & points redemption | `RECEPTIONIST` / `HOTEL_MANAGER` | **Should** | Phase 2 |
| FN-10 | Digital **Lost & Found** registry (item log, location, claim status, handover receipt) | `HOUSEKEEPING_MANAGER` / `RECEPTIONIST` | **Should** | Phase 2 |
| FN-11 | PDF invoice export & multi-currency display conversion | Finance | **Could** | Phase 2 |
| FN-12 | Live PCI-DSS payment gateway & physical EMV card terminals | `PAYMENT` Adapter | **Won't** | Future Integrations |
| FN-13 | Two-way accounting ERP sync (Xero, NetSuite, SAP) | External ERP | **Won't** | Future Integrations |

---

## 12. Executive BI & System Administration

| ID | Feature | Role / Permission | Priority | Release Horizon |
|---|---|---|---|---|
| BI-01 | Executive KPIs: Occupancy %, ADR, RevPAR, Total Revenue (Daily / Weekly / Monthly) | `HOTEL_MANAGER` (`analytics:read`) | **Must** | MVP Demo Release |
| BI-02 | Department revenue breakdown (Rooms, F&B/IRD, Laundry, Spa, Concierge) | `HOTEL_MANAGER` (`analytics:read`) | **Must** | MVP Demo Release |
| BI-03 | Green Option sustainability & skipped-cleanings savings card | `HOTEL_MANAGER` (`analytics:read`) | **Must** | MVP Demo Release |
| BI-04 | Live operational counters (open KDS orders, laundry queue, OOO rooms, dirty rooms) refreshed via `analytics:refresh` | `HOTEL_MANAGER` (`analytics:read`) | **Must** | MVP Demo Release |
| AD-01 | User, employee & role management panel | `SYSTEM_ADMIN` (`admin:users`) | **Must** | MVP Demo Release |
| AD-02 | Global hotel configuration & outlet/laundry parameter editor | `SYSTEM_ADMIN` (`admin:config`) | **Must** | MVP Demo Release |
| AD-03 | Immutable security & operational audit log viewer | `SYSTEM_ADMIN` (`admin:audit`) | **Must** | MVP Demo Release |
| AD-04 | Adapter registry showing **Simulated** status (`PMS`, `POS`, `PAYMENT`, `MESSAGING`, `OTA`, `IOT`) + one-click Demo Reset (`demo:reset`) | `SYSTEM_ADMIN` (`demo:reset`) | **Must** | MVP Demo Release |
| BI-05 | Scheduled PDF/CSV executive board packs & anomaly email digests | `HOTEL_MANAGER` | **Should** | Phase 2 |
| BI-06 | Staff productivity & SLA compliance trend analytics by shift | `HOTEL_MANAGER` | **Should** | Phase 2 |
| AD-05 | SSO / SAML 2.0 / OIDC enterprise identity integration | `SYSTEM_ADMIN` | **Could** | Phase 2 |
| BI-07 | Multi-property portfolio rollup benchmarking | Group Executive | **Won't** | Future Integrations |
| AD-06 | Live external PMS / OHIP / Mews API production credentials | `PMS` Adapter | **Won't** | Future Integrations |
