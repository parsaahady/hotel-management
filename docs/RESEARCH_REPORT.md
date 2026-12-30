# Aurelia Hotel OS — Industry Research & Product Intelligence Report

**Document ID:** `AURELIA-RES-001`  
**Property Profile:** 300-Room Luxury Full-Service Hotel  
**Prepared by:** Agent 1 — Hospitality Research & Product Intelligence  
**Date:** 2026-12-29  
**Aligned Contracts:** [`packages/shared/src/index.ts`](file:///C:/Users/parsa/.gemini/antigravity/scratch/hotel-os/packages/shared/src/index.ts) · [`docs/INSPECTION_REPORT.md`](file:///C:/Users/parsa/.gemini/antigravity/scratch/hotel-os/docs/INSPECTION_REPORT.md)

---

## 1. Executive Summary

Luxury 300-room properties historically suffer from **fragmented software silos**: a legacy PMS at the front desk, disconnected F&B POS terminals, paper laundry manifests, radio-driven housekeeping, and reactive engineering logs. The result is delayed room turnover, lost ancillary revenue, billing disputes at checkout, and zero real-time visibility for general management.

This report benchmarks five industry-leading platforms across PMS, service optimization, and digital guest experience—extracting the exact operational patterns that deliver measurable ROI for a 300-room hotel while filtering out premature complexity and unnecessary hardware CapEx. Every architectural insight maps directly to the **Aurelia Hotel OS** shared domain model (`@hotel-os/shared`).

---

## 2. Industry Platform Benchmarks

### 2.1 Mews PMS — Cloud-Native Automation & Embedded Commerce
* **Verified Sources:** [https://www.mews.com/](https://www.mews.com/) · [https://www.exploretech.io/](https://www.exploretech.io/)
* **Market Role:** Cloud-native SaaS PMS for modern independent hotels, luxury lifestyle properties, and multi-property groups.
* **Core Strengths Extracted:**
  1. **True Cloud-Native & API-First Architecture:** Zero on-premise server footprint, background updates, and open APIs designed for event-driven interoperability rather than brittle nightly batch syncs.
  2. **Tokenized Embedded Payments (Mews Payments):** Payment credentials captured once (online or at check-in) support automated pre-authorizations, virtual credit cards (VCCs), incidental charges, and single-click checkout settlement—dramatically cutting front-desk keying errors.
  3. **Flexible Split/Merge Folios:** Clean routing between guest personal folios, corporate accounts, and group masters with transparent tax breakdowns and automated invoicing.
  4. **Real-Time Housekeeping Sync:** Room cleanliness changes reflect immediately across front-desk and staff devices, aligning assignments to departure times and stay-over priorities.
  5. **Open Marketplace Philosophy:** Over 1,000 plug-and-play integrations (RMS, POS, channel managers, digital keys) reinforce why Aurelia exposes clean adapter boundaries (`IPmsAdapter`, `IPosAdapter`, `IPaymentAdapter`, `IMessagingAdapter`) rather than reinventing third-party ecosystems.
* **Aurelia Translation:** Exact integer-cent folio ledger (`*Cents` + `decimal.js`), `CARD_TOKEN` / `CORPORATE_BILL` / `SIMULATED_GATEWAY` payment methods, idempotent folio posting, and instant WebSocket room/folio broadcasts (`room:updated`, `folio:updated`).

---

### 2.2 Oracle OPERA Cloud PMS — Enterprise Room-State Precision
* **Verified Sources:** [https://www.oracle.com/hospitality/](https://www.oracle.com/hospitality/) (Oracle OPERA Cloud & Oracle Hospitality Integration Platform — **OHIP** REST APIs)
* **Market Role:** Global enterprise standard for large full-service, convention, and luxury hotels requiring rigorous auditability and room-inventory discipline.
* **Core Strengths Extracted:**
  1. **Decoupled Front Office vs. Housekeeping Statuses:** OPERA strictly separates *occupancy* (Front Office) from *physical readiness* (Housekeeping: **Dirty / Clean / Inspected / Pickup**). A vacant room is never conflated with a sellable room until supervisor inspection confirms brand standards.
  2. **OOO vs. OOS Inventory Deduction:**
     * **Out of Order (OOO):** Hard deduction from sellable room inventory (major repair/safety), impacting occupancy forecasts and ADR/RevPAR denominators.
     * **Out of Service (OOS):** Temporary soft block for minor upkeep or touch-ups; remains visible for management override when demand peaks.
  3. **Discrepancy Reporting:** Systematic detection of **Skip** (FO Occupied vs. HK Vacant), **Sleep** (FO Vacant vs. HK Occupied), and **Person** (headcount mismatch) discrepancies between Reception and Housekeeping.
  4. **Queue Rooms & Turndown Management:** Waiting arrivals placed on a priority cleaning queue trigger urgent HK dispatch; evening turndown runs as a distinct service track independent of morning stay-over cleans.
  5. **OHIP Event-Driven Integration:** Modern integrations subscribe to **OHIP Streaming Business Events** (including guest `DND` / `MUR` requests) instead of hammering REST endpoints with polling.
* **Aurelia Translation:** Three-axis room state model in `@hotel-os/shared`:
  * `OccupancyStatus`: `VACANT | OCCUPIED | RESERVED_ARRIVAL | DUE_OUT`
  * `HousekeepingStatus`: `CLEAN | DIRTY | CLEANING | INSPECTED | READY | DO_NOT_DISTURB | OUT_OF_SERVICE`
  * `MaintenanceStatus`: `OPERATIONAL | MAINTENANCE_REQUIRED | OUT_OF_ORDER`
  * Distinct `HousekeepingTaskType` entries including `FULL_CLEAN`, `TURNDOWN`, and `INSPECTION`, plus real-time Socket.IO event streaming mirroring OHIP Business Events.

---

### 2.3 Amadeus HotSOS — Service Optimization & Engineering Discipline
* **Verified Sources:** [https://www.amadeus-hospitality.com/](https://www.amadeus-hospitality.com/) · [https://www.amadeus.com/](https://www.amadeus.com/)
* **Market Role:** Enterprise hotel service optimization, preventive maintenance, and workforce SLA orchestration platform.
* **Core Strengths Extracted:**
  1. **Automated Service Order (SO) Routing:** Issue codes (plumbing, electrical, HVAC, guest supplies) automatically dispatch jobs to the right technician or shift without phone tag.
  2. **Preventive Maintenance (PM) Scheduling:** Recurring daily/weekly/monthly/annual schedules transition engineering from reactive firefighting to proactive uptime protection.
  3. **Asset Lifecycle Management:** Equipment registry tracks meter readings, repair logs, replaced parts, and cumulative downtime—directly informing CapEx repair-vs-replace decisions.
  4. **Digital Inspection Checklists:** Standardized audits replace paper clipboards; any failed checklist item immediately spawns a linked corrective work order.
  5. **Cross-Department SLA Optimization & Escalations:** Configurable response/resolution timers by priority level (`LOW` → `URGENT`) trigger automatic escalations to managers before a minor fault becomes a negative guest review.
* **Aurelia Translation:** Full `MaintenanceTicketStatus` lifecycle (`NEW → ASSIGNED → IN_PROGRESS → WAITING_PARTS → COMPLETED → VERIFIED → CLOSED`), `PriorityLevel` triage, cross-department HK→Maintenance escalation (`maintenance:escalate`), and automated `OUT_OF_ORDER` room locking until engineering verification and HK re-inspection complete.

---

### 2.4 SuitePad — In-Room Luxury Tablet Concierge & Sustainability
* **Verified Sources:** [https://www.suitepad.de/](https://www.suitepad.de/)
* **Market Role:** Premier in-room digital concierge tablet replacing paper compendiums, room directories, and static dining binders.
* **Core Strengths Extracted:**
  1. **Camera-Less, Privacy-First Hardware/UX Philosophy:** Purpose-built guestroom devices deliberately exclude cameras and open USB ports, fostering absolute trust inside private luxury suites.
  2. **The "Green Option" (Sustainability & Direct ROI):** One-tap opt-out of daily stay-over cleaning lowers water, energy, chemical, and housekeeping labor costs. A dedicated **Green Option Dashboard** quantifies savings—often covering the platform's annual software subscription on its own.
  3. **Multilingual Digital Hub:** Native multi-language UI removes friction for international luxury travelers browsing menus, hotel hours, spa treatments, and concierge guidance.
  4. **Smart Visual Upselling:** High-resolution interactive catalogs and contextual prompts (room service, spa upgrades, late checkout) reliably lift in-stay ancillary spend and average basket size via centralized CMS control.
* **Aurelia Translation:** Room-scoped Guest Tablet Portal (`/guest/room/1208`) with zero camera permissions, bilingual EN/FA RTL/LTR interface, Green Option toggle integrated with Housekeeping tasks and GM sustainability KPIs, luxury photography across 11 guest modules, and one-tap stay extension / F&B / spa requests.

---

### 2.5 STAY — Zero-Download Guest Experience & Real-Time Recovery
* **Verified Sources:** [https://stay-app.com/](https://stay-app.com/)
* **Market Role:** Progressive web / zero-download Guest Experience OS connecting QR/NFC guest touchpoints to unified hotel request inboxes.
* **Core Strengths Extracted:**
  1. **Zero-Download QR/Web Accessibility:** Eliminating native App Store downloads dramatically raises guest adoption—guests open a responsive web experience instantaneously from the in-room tablet or QR code.
  2. **Ordering PRO (F&B & In-Room Dining):** Streamlines menu customization, digital ordering, and direct routing to kitchen workflows—turning pool decks, lobbies, and guest rooms into frictionless revenue channels while reducing staff bottlenecks.
  3. **Live Two-Way Guest Chat & Unified Request Manager:** Replaces jammed PBX switchboard lines with asynchronous real-time messaging linked to accountable department inboxes.
  4. **In-Stay Feedback & Service Recovery:** Captures micro-sentiment *during* the stay rather than waiting for post-checkout public reviews; low ratings trigger immediate recovery alerts to duty managers before the guest departs.
* **Aurelia Translation:** Zero-install React web portal accessible via in-room tablet or browser URL, real-time `message:created` Socket.IO chat between guest and hotel teams, structured `RestaurantOrder` / `LaundryOrder` / `ConciergeRequest` lifecycles, and live department dashboards.

---

## 3. Comparative Benchmark Matrix

| Capability | Mews PMS | Oracle OPERA Cloud | Amadeus HotSOS | SuitePad | STAY | **Aurelia Hotel OS (Phase 1)** |
|---|---|---|---|---|---|---|
| Cloud-Native / API-First | Core strength | Strong (OHIP REST) | Cloud SaaS | Cloud CMS | Cloud PWA | Yes — NestJS modular monolith + OpenAPI-ready REST & Socket.IO |
| Separate Occupancy / HK / Maint. Axes | Partial (basic HK) | **Gold standard** | Work-order linked | Via PMS sync | Via PMS sync | **Yes — 3 independent enums** |
| OOO vs. OOS Inventory Rules | Yes | **Gold standard** | Triggers PMS sync | N/A | N/A | **Yes — hard OOO vs. soft OOS** |
| Discrepancy & Queue Rooms | Basic | **Gold standard** | Escalation support | N/A | N/A | Phase 2 (Schema ready) |
| PM & Asset Lifecycle Checklists | No | Basic | **Gold standard** | N/A | N/A | Core tickets + PM/Asset Phase 2 |
| Exact Folio Ledger & Split/Merge | **Gold standard** | Strong | No (routes fees) | Upsell posts to PMS | Ordering posts to PMS | **Exact integer-cent ledger; split/merge Phase 2** |
| In-Room Tablet & Green Option | No (marketplace) | No (marketplace) | No | **Gold standard** | Basic QR | **Yes — Room-scoped Tablet Portal + Green Option** |
| Zero-Download Web Access | Web check-in | No | Staff mobile | Dedicated tablet | **Gold standard** | **Yes — Responsive PWA/web** |
| Integrated F&B KDS & Laundry | Via Marketplace POS | Via Symphony POS | Request routing | Order routing | **Ordering PRO** | **Yes — Native unified KDS + Laundry console** |
| Live Two-Way Chat & Feedback | Via Marketplace | No | Internal only | Chat add-on | **Gold standard** | **Yes — Real-time chat (`message:created`)** |
| Open Adapter Ecosystem | 1,000+ apps | OHIP Marketplace | Partner hub | PMS integrations | PMS/POS partners | **Simulated adapters (`IPms/IPos/IPayment/IMessaging`)** |

---

## 4. Operational Best Practices: Hotel KDS & Laundry/Valet

### 4.1 Hotel Kitchen Display System (KDS) Best Practices
Unlike standalone restaurants, a 300-room luxury hotel kitchen simultaneously fulfills **dine-in covers** and **in-room dining (IRD) deliveries**. Industry-best KDS implementations enforce:

1. **Order-Channel Badges:** High-contrast visual badges distinguish **ROOM SERVICE** (e.g., `Room 1208` with runner SLA) from **DINE-IN** (table number + server) and **POOL/LOUNGE** orders. This prevents plated dine-in food from being packed under cloches or room-service items missing napkins and tray linens.
2. **Tray & Trolley Staging:** Before hot entrées hit the pass, an IRD runner stages flatware, linen napkins, glassware, condiments, salt/pepper mills, printed bill folder (if unposted), and warming boxes. The KDS tracks `READY` (kitchen complete) separately from `DELIVERED` (handed to guest) so hot food never sits idle.
3. **Expediter Pass Alerts:** Multi-station kitchens (hot line, garde manger, pastry, beverage) synchronize around a central expediter view. Tickets turn amber at 70% of prep SLA and red past SLA, preventing one forgotten side dish from spoiling an entire VIP tray.
4. **Course Hold / Fire Control:** VIP dine-in tables and private-dining suites use **Hold** (keep entrée queued without starting prep) and **Fire** (start cooking on command) commands so courses arrive sequentially at peak temperature. *In Aurelia: `NEW → ACCEPTED → PREPARING → READY → DELIVERED` powers MVP room service; course hold/fire and multi-station routing are mapped to Phase 2.*

### 4.2 Hotel Laundry & Valet Best Practices
Guest garment loss or missed flight departures destroy luxury brand trust. Leading 300-room valet operations rely on:

1. **Barcode / RFID Manifest Philosophy:** Every guest bag generates a unique itemized manifest linked to the room/stay ID (`LaundryOrder`). Individual garments receive temporary heat-seal barcodes (or RFID tags for house linens/robes) scanned at intake, wash, press, QC, and hanging—eliminating handwritten carbon slips and room mix-ups.
2. **Clear Cutoff SLAs:** Guest portals prominently display **Regular Same-Day Cutoff** (e.g., collected by 09:00 → returned by 18:00), **Express Turnaround** (3–4 hours at surcharge), and **Next-Day** rules. Accepting orders past cutoff automatically adjusts promised delivery windows so expectations are never breached.
3. **Photo-Free / Digital Garment Tracking & QC:** High-privacy luxury guests prefer digital itemization over intrusive camera photos inside suites or closets. Digital condition notes (e.g., *"loose button, delicate silk, pre-existing collar mark"*) paired with a dedicated **`QUALITY_CHECK`** stage prior to **`READY`** ensure crisp presentation and zero surprise claims.
4. **Automated PMS Folio Posting:** Upon `DELIVERED` confirmation, itemized charges (`WASH_FOLD`, `DRY_CLEAN`, `PRESS_IRON`, `EXPRESS_WASH`, `DELICATE_CARE`) plus service charge and tax post atomically and idempotently to the active stay folio under `FolioEntryType.LAUNDRY`—never relying on manual night-audit re-keying.

---

## 5. 300-Room Value Filter: Build Now vs. Defer vs. Exclude

A disciplined product strategy differentiates capabilities that move P&L and guest satisfaction immediately from features that introduce operational drag or hardware risk.

| Capability / Feature | Classification | Commercial Rationale for a 300-Room Hotel |
|---|---|---|
| **3-Axis Room Board (FO / HK / Maint.)** | **High Value — Build Now** | Eliminates accidental check-ins into dirty or broken rooms; speeds turnover on peak checkout days. |
| **Unified Guest Tablet Portal (EN/FA RTL/LTR)** | **High Value — Build Now** | Replaces paper collateral, captures 24/7 F&B/laundry/spa spend, and serves international VIP guests without app downloads. |
| **Green Option Housekeeping Toggle** | **High Value — Build Now** | Proven sustainability KPI and direct labor/utility savings on multi-night stays (SuitePad benchmark). |
| **Exact Integer-Cent Folio & Auto-Posting** | **High Value — Build Now** | Eliminates unbilled room-service/laundry leakage and speeds checkout dispute resolution. |
| **Live KDS + Laundry 9-Stage Pipeline** | **High Value — Build Now** | Cuts phone bottlenecks, gives guests transparent live tracking, and automates `folio:updated` posting. |
| **HK → Engineering OOO Escalation Loop** | **High Value — Build Now** | Protects sellable inventory accuracy and guest safety with verified closure checklists. |
| **Checkout Session Revocation (`sessionVersion`)** | **High Value — Build Now** | Essential security & privacy control—prevents departed guests from viewing or charging the next guest's room. |
| **Simulated PMS/POS/Payment Adapters** | **High Value — Build Now** | Enables full demo & enterprise pilot evaluation with zero live merchant/PCI risk or vendor lock-in. |
| **Course Hold/Fire, Discrepancy Reports, PM Assets** | **Medium Value — Phase 2** | Valuable as operations mature past launch; schema designed to accommodate without blocking MVP workflows. |
| **Split/Merge Group Folios & OTA Channel Sync** | **Medium Value — Phase 2** | Critical for large conference/group blocks; connect via `IPmsAdapter` / external channel manager later. |
| **Smart Locks, BLE Keys & Door Sensors** | **Unnecessary Complexity — Out of Scope (Phase 1)** | High CapEx, physical retrofit downtime, locksmith liability, and hardware vendor lock-in before core software ROI is proven. |
| **HVAC / Lighting / IoT Room Controllers** | **Unnecessary Complexity — Out of Scope (Phase 1)** | Property-specific BMS wiring; distracts from core operational workflows. Better integrated later via clean adapter specs. |
| **In-Room TV Casting / IPTV Hardware** | **Unnecessary Complexity — Out of Scope (Phase 1)** | Separate hospitality AV ecosystem; delivers low incremental margin compared to F&B/laundry/spa ordering. |
| **Native iOS/Android Guest App Store Apps** | **Unnecessary Complexity — Out of Scope** | High friction ("app fatigue") lowers adoption; zero-download web/tablet achieves far higher engagement at a fraction of maintenance cost. |

---

## 6. Key Source References

1. **Mews PMS:** [https://www.mews.com/](https://www.mews.com/) — Cloud-native PMS, Mews Payments, automated housekeeping, split/merge folios, open marketplace.
2. **ExploreTech Hospitality Directory (Mews Profile):** [https://www.exploretech.io/](https://www.exploretech.io/) — Regional hospitality SaaS evaluation & integration ecosystem benchmarks.
3. **Oracle Hospitality / OPERA Cloud & OHIP:** [https://www.oracle.com/hospitality/](https://www.oracle.com/hospitality/) — Room status matrix, OOO/OOS inventory deduction, discrepancy reporting, queue rooms, turndown, OHIP REST APIs & streaming business events.
4. **Amadeus Hospitality / HotSOS:** [https://www.amadeus-hospitality.com/](https://www.amadeus-hospitality.com/) · [https://www.amadeus.com/](https://www.amadeus.com/) — Service order routing, preventive maintenance, asset lifecycle registry, digital inspection checklists, SLA escalation.
5. **SuitePad:** [https://www.suitepad.de/](https://www.suitepad.de/) — In-room digital concierge tablet, camera-less privacy-first UX, Green Option dashboard, multilingual CMS upselling.
6. **STAY Guest Experience OS:** [https://stay-app.com/](https://stay-app.com/) — Zero-download QR/web guest experience, Ordering PRO, live two-way chat, instant in-stay feedback recovery.
