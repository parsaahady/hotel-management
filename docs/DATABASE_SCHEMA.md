# Aurelia Hotel OS — Database Schema & Data Architecture

**Document ID:** `DATA-001`  
**Version:** `1.0.0`  
**Status:** Baseline Schema Specification (Phase 1)  
**ORM:** Prisma 6 (`^6.6.0`)  
**Local Engine:** SQLite 3 (`apps/api/prisma/data/hotel-os.db`, WAL mode, `PRAGMA foreign_keys = ON`)  
**Production Engine:** PostgreSQL 16 (`apps/api/prisma/schema.postgresql.prisma`)

---

## 1. Design Standards & Conventions

1. **Primary Keys:** String opaque UUID/CUID (`@id @default(cuid())` or UUID v4/v7) to avoid enumerable sequential IDs (IDOR mitigation) and ease multi-property federation.
2. **Naming Conventions:**
   - Prisma models in `PascalCase` (all 55 canonical entities listed below).
   - Fields in `camelCase`; timestamps standardized as `createdAt`, `updatedAt`, and domain timestamps (`checkedInAt`, `postedAt`, `processedAt`, etc.).
   - Monetary integer fields strictly suffixed with `Cents` (e.g., `unitPriceCents`, `subtotalCents`, `taxCents`, `serviceChargeCents`, `discountCents`, `totalCents`, `amountCents`, `balanceCents`).
3. **Zero Floating-Point Money:** Every currency column is stored as an integer minor unit (`Int` or `BigInt` for aggregate ledger totals in PostgreSQL) paired with ISO 4217 `currencyCode` (default `'USD'`). Tax, service charge, and discount math uses `decimal.js` (`ROUND_HALF_UP`).
4. **SQLite / PostgreSQL Parity:** Canonical enum fields use string types validated at the application boundary against `@hotel-os/shared` constants so `schema.prisma` (SQLite) and `schema.postgresql.prisma` (PostgreSQL 16) maintain identical field semantics. In PostgreSQL, `Json` columns map to `jsonb` and timestamps map to `TIMESTAMPTZ(3)`.
5. **Append-Only Financial Ledger:** `FolioEntry` rows with status `POSTED` are **never deleted or amount-modified**. Reversals use `status = VOIDED` plus an immutable compensating entry (`ADJUSTMENT` / `REFUND`) referencing `reversesEntryId`.
6. **Multi-Property Readiness:** Every tenant-scoped root entity carries `hotelId` referencing `Hotel.id`, with composite uniqueness scoped to `(hotelId, ...)`.

---

## 2. Complete Entity-Relationship Diagram (All 55 Entities)

```mermaid
erDiagram
  Hotel ||--o| HotelConfig : configures
  Hotel ||--o{ Floor : has
  Hotel ||--o{ RoomType : defines
  Hotel ||--o{ Room : owns
  Floor ||--o{ Room : contains
  RoomType ||--o{ Room : classifies

  Hotel ||--o{ Department : organizes
  Department ||--o{ Employee : employs
  Role ||--o{ RolePermission : grants
  Permission ||--o{ RolePermission : mapped
  Role ||--o{ User : assigned
  User ||--o| Employee : profile
  User ||--o| Guest : portal_account

  Hotel ||--o{ Guest : serves
  Guest ||--o| GuestPreference : stores
  Guest ||--o{ Reservation : books
  RoomType ||--o{ Reservation : requested
  Reservation ||--o| Stay : activates
  Guest ||--o{ Stay : resides
  Room ||--o{ Stay : current_room
  Stay ||--o{ RoomAssignment : history
  Room ||--o{ RoomAssignment : occupied_in
  Stay ||--o{ StayExtensionRequest : requests

  Stay ||--o{ Folio : billed_on
  Folio ||--o{ FolioEntry : records
  FolioEntry ||--o| FolioEntry : reverses
  Folio ||--o{ Payment : settles
  Payment ||--o{ Refund : refunds

  Hotel ||--o{ Restaurant : operates
  Restaurant ||--o{ RestaurantWorkingHours : schedule
  Restaurant ||--o{ MenuCategory : organizes
  MenuCategory ||--o{ MenuItem : contains
  Restaurant ||--o{ RestaurantTable : seats
  Restaurant ||--o{ RestaurantReservation : books
  RestaurantTable ||--o{ RestaurantReservation : assigned
  Restaurant ||--o{ RestaurantOrder : fulfills
  Stay ||--o{ RestaurantOrder : ordered_by
  RestaurantOrder ||--o{ RestaurantOrderItem : items
  MenuItem ||--o{ RestaurantOrderItem : references

  Hotel ||--o| LaundryServiceConfig : configures
  LaundryServiceConfig ||--o{ LaundryWorkingHours : schedule
  Stay ||--o{ LaundryOrder : requests
  LaundryOrder ||--o{ LaundryOrderItem : garments

  Room ||--o{ HousekeepingTask : target
  Employee ||--o{ HousekeepingTask : assigned_to
  Hotel ||--o{ LostAndFoundItem : logs
  Room ||--o{ LostAndFoundItem : found_in

  Hotel ||--o{ Asset : tracks
  Room ||--o{ Asset : installed_in
  Asset ||--o{ MaintenanceTicket : serviced_by
  Room ||--o{ MaintenanceTicket : reported_for
  Employee ||--o{ MaintenanceTicket : assigned_to
  Asset ||--o{ PreventiveSchedule : maintains

  Stay ||--o{ ConciergeRequest : submits
  Hotel ||--o{ SpaService : offers
  SpaService ||--o{ SpaAppointment : booked_as
  Stay ||--o{ SpaAppointment : attends
  Hotel ||--o{ EventBooking : hosts
  Hotel ||--o{ SpecialOffer : promotes
  Hotel ||--o{ HotelDirectoryItem : publishes

  Hotel ||--o{ Supplier : contracts
  Supplier ||--o{ InventoryItem : supplies
  InventoryItem ||--o{ StockMovement : adjusts
  Hotel ||--o{ PurchaseRequest : raises
  InventoryItem ||--o{ PurchaseRequest : restocks

  Stay ||--o{ GuestMessage : exchanges
  Stay ||--o{ Feedback : rates
  User ||--o{ Notification : receives
  Department ||--o{ ShiftHandover : logs
  Hotel ||--o{ AuditLog : audits
  Hotel ||--o{ IntegrationConfig : configures
  Hotel ||--o{ OutboxEvent : queues

  Hotel {
    string id PK
    string code UK
    string name
    string currencyCode
    string timezone
  }
  HotelConfig {
    string id PK
    string hotelId FK_UK
    int defaultTaxRateBps
    int defaultServiceChargeBps
    boolean demoModeEnabled
  }
  Floor {
    string id PK
    string hotelId FK
    int number
    string label
  }
  RoomType {
    string id PK
    string hotelId FK
    string code
    int baseRateCents
    int maxOccupancy
  }
  Room {
    string id PK
    string hotelId FK
    string roomNumber
    string occupancyStatus
    string housekeepingStatus
    string maintenanceStatus
  }
  Department {
    string id PK
    string hotelId FK
    string code
    string name
  }
  Role {
    string id PK
    string code UK
    string name
  }
  Permission {
    string id PK
    string code UK
    string module
  }
  RolePermission {
    string roleId PK_FK
    string permissionId PK_FK
  }
  User {
    string id PK
    string hotelId FK
    string email UK
    string passwordHash
    string roleId FK
    int tokenVersion
    boolean isActive
  }
  Employee {
    string id PK
    string userId FK_UK
    string departmentId FK
    string employeeCode UK
  }
  Guest {
    string id PK
    string hotelId FK
    string fullName
    string email
    string vipTier
  }
  GuestPreference {
    string id PK
    string guestId FK_UK
    string language
    string pillowType
    string dietaryNotes
  }
  Reservation {
    string id PK
    string hotelId FK
    string confirmationCode UK
    string status
    datetime checkInDate
    datetime checkOutDate
  }
  Stay {
    string id PK
    string hotelId FK
    string roomId FK
    string status
    int guestSessionVersion
    datetime plannedCheckOutAt
  }
  RoomAssignment {
    string id PK
    string stayId FK
    string roomId FK
    datetime assignedAt
    datetime releasedAt
  }
  StayExtensionRequest {
    string id PK
    string stayId FK
    datetime requestedCheckOutAt
    int quotedAdditionalCents
    string status
  }
  Folio {
    string id PK
    string stayId FK
    string folioNumber UK
    string status
    string currencyCode
  }
  FolioEntry {
    string id PK
    string folioId FK
    string type
    string status
    int amountCents
    string idempotencyKey UK
    string reversesEntryId FK
  }
  Payment {
    string id PK
    string folioId FK
    string method
    int amountCents
    string idempotencyKey UK
    string providerToken
  }
  Refund {
    string id PK
    string paymentId FK
    int amountCents
    string idempotencyKey UK
    string status
  }
  Restaurant {
    string id PK
    string hotelId FK
    string code
    boolean isActive
  }
  RestaurantWorkingHours {
    string id PK
    string restaurantId FK
    int dayOfWeek
    string openTime
    string closeTime
  }
  MenuCategory {
    string id PK
    string restaurantId FK
    string name
    int sortOrder
  }
  MenuItem {
    string id PK
    string categoryId FK
    int priceCents
    boolean isAvailable
  }
  RestaurantTable {
    string id PK
    string restaurantId FK
    string tableNumber
    int capacity
  }
  RestaurantReservation {
    string id PK
    string restaurantId FK
    datetime reservedFor
    int partySize
    string status
  }
  RestaurantOrder {
    string id PK
    string orderNumber UK
    string status
    int totalCents
    string idempotencyKey UK
  }
  RestaurantOrderItem {
    string id PK
    string orderId FK
    string menuItemId FK
    int quantity
    int unitPriceCents
  }
  LaundryServiceConfig {
    string id PK
    string hotelId FK_UK
    int expressSurchargeBps
    boolean isAcceptingOrders
  }
  LaundryWorkingHours {
    string id PK
    string laundryServiceConfigId FK
    int dayOfWeek
    string openTime
    string closeTime
  }
  LaundryOrder {
    string id PK
    string orderNumber UK
    string serviceType
    string status
    int totalCents
    string idempotencyKey UK
  }
  LaundryOrderItem {
    string id PK
    string laundryOrderId FK
    string garmentType
    int quantity
    int unitPriceCents
  }
  HousekeepingTask {
    string id PK
    string roomId FK
    string taskType
    string status
    string priority
  }
  LostAndFoundItem {
    string id PK
    string hotelId FK
    string itemCode UK
    string status
  }
  Asset {
    string id PK
    string hotelId FK
    string assetTag UK
    string category
    string status
  }
  MaintenanceTicket {
    string id PK
    string ticketNumber UK
    string roomId FK
    string status
    string priority
  }
  PreventiveSchedule {
    string id PK
    string assetId FK
    int intervalDays
    datetime nextDueAt
  }
  ConciergeRequest {
    string id PK
    string stayId FK
    string requestType
    string status
    int quotedPriceCents
  }
  SpaService {
    string id PK
    string hotelId FK
    int durationMinutes
    int priceCents
  }
  SpaAppointment {
    string id PK
    string spaServiceId FK
    string stayId FK
    datetime startsAt
    string status
  }
  EventBooking {
    string id PK
    string hotelId FK
    string eventCode UK
    string status
    int totalCents
  }
  SpecialOffer {
    string id PK
    string hotelId FK
    string code
    boolean isActive
  }
  HotelDirectoryItem {
    string id PK
    string hotelId FK
    string category
    string titleEn
    string titleFa
  }
  Supplier {
    string id PK
    string hotelId FK
    string code
    string name
  }
  InventoryItem {
    string id PK
    string hotelId FK
    string sku
    int quantityOnHand
    int reorderPoint
  }
  StockMovement {
    string id PK
    string inventoryItemId FK
    string movementType
    int quantityDelta
  }
  PurchaseRequest {
    string id PK
    string requestNumber UK
    string inventoryItemId FK
    int requestedQty
    string status
  }
  GuestMessage {
    string id PK
    string stayId FK
    string senderType
    string body
    boolean isRead
  }
  Feedback {
    string id PK
    string stayId FK
    string departmentCode
    int rating
  }
  Notification {
    string id PK
    string userId FK
    string title
    boolean isRead
  }
  ShiftHandover {
    string id PK
    string departmentId FK
    string shiftLabel
    string summary
  }
  AuditLog {
    string id PK
    string hotelId FK
    string action
    string entityType
    string entityId
    datetime createdAt
  }
  IntegrationConfig {
    string id PK
    string hotelId FK
    string integrationType
    string mode
    boolean isEnabled
  }
  OutboxEvent {
    string id PK
    string hotelId FK
    string eventType
    string status
    int attempts
    datetime nextAttemptAt
  }
```

---

## 3. Domain Entity Catalog (All 55 Tables)

### 3.1 Property & Room Inventory (5 Entities)
| Entity | Purpose | Key Columns | Constraints & Notes |
|---|---|---|---|
| `Hotel` | Root tenant/property record | `id`, `code`, `name`, `legalName`, `currencyCode` (`'USD'`), `timezone`, `defaultLocale` (`'en'`), `address`, `starRating`, `isActive` | `code` `@unique`; root for multi-property scoping |
| `HotelConfig` | Property operational & tax settings | `id`, `hotelId`, `defaultTaxRateBps` (e.g., `1000` = 10.00%), `defaultServiceChargeBps` (`1200` = 12.00%), `checkInTime` (`'15:00'`), `checkOutTime` (`'12:00'`), `demoModeEnabled`, `supportedLocalesJson`, `settingsJson` | `hotelId` `@unique` (1:1 with `Hotel`) |
| `Floor` | Physical building floors | `id`, `hotelId`, `number`, `labelEn`, `labelFa`, `wing`, `totalRooms` | `@@unique([hotelId, number])` |
| `RoomType` | Room classification & base rate | `id`, `hotelId`, `code`, `nameEn`, `nameFa`, `baseRateCents`, `maxOccupancy`, `sizeSqm`, `bedConfig`, `amenitiesJson`, `imageUrl` | `@@unique([hotelId, code])` |
| `Room` | Physical hotel room (300 rooms) | `id`, `hotelId`, `floorId`, `roomTypeId`, `roomNumber`, `wing`, `occupancyStatus`, `housekeepingStatus`, `maintenanceStatus`, `dndActive`, `rateOverrideCents`, `notes`, `version` | `@@unique([hotelId, roomNumber])`; 3 orthogonal status axes; optimistic `version` |

### 3.2 Organization, Identity & RBAC (6 Entities)
| Entity | Purpose | Key Columns | Constraints & Notes |
|---|---|---|---|
| `Department` | Hotel operating departments | `id`, `hotelId`, `code` (`DepartmentCode`), `nameEn`, `nameFa`, `isActive` | `@@unique([hotelId, code])` |
| `Role` | Canonical RBAC role | `id`, `code` (`RoleCode`), `nameEn`, `nameFa`, `description`, `isSystem` | `code` `@unique` (11 seeded roles) |
| `Permission` | Atomic authorization capability | `id`, `code` (`PermissionCode`), `module`, `description` | `code` `@unique` (33 seeded permissions) |
| `RolePermission` | Many-to-many role↔permission map | `roleId`, `permissionId`, `grantedAt` | `@@id([roleId, permissionId])` |
| `User` | Authenticated principal (staff or guest portal) | `id`, `hotelId`, `roleId`, `email`, `passwordHash` (bcrypt cost ≥12), `fullName`, `locale`, `isActive`, `tokenVersion`, `lastLoginAt`, `failedLoginAttempts`, `lockedUntil` | `email` `@unique`; `tokenVersion` supports instant staff revocation |
| `Employee` | Staff HR/operational metadata | `id`, `hotelId`, `userId`, `departmentId`, `employeeCode`, `jobTitle`, `shiftSchedule`, `phone`, `hiredAt`, `isActive` | `userId` `@unique`; `employeeCode` `@unique` |

### 3.3 Guests, Reservations & Stays (6 Entities)
| Entity | Purpose | Key Columns | Constraints & Notes |
|---|---|---|---|
| `Guest` | Guest profile (non-sensitive PII) | `id`, `hotelId`, `userId?`, `fullName`, `email`, `phone`, `nationality`, `vipTier`, `loyaltyNumber`, `notes` | No raw payment card PAN/CVV stored; passport/ID numbers masked or omitted in demo |
| `GuestPreference` | Personalization profile | `id`, `guestId`, `language`, `pillowType`, `temperaturePrefC`, `dietaryNotes`, `allergiesJson`, `beddingNotes`, `newspaperPref`, `wakeUpPref` | `guestId` `@unique` (1:1 with `Guest`) |
| `Reservation` | Booking before/during/after stay | `id`, `hotelId`, `guestId`, `roomTypeId`, `assignedRoomId?`, `confirmationCode`, `status` (`ReservationStatus`), `source` (`DIRECT/OTA/CORP`), `checkInDate`, `checkOutDate`, `adults`, `children`, `nightlyRateCents`, `totalQuotedCents`, `specialRequests`, `externalRef` | `confirmationCode` `@unique` |
| `Stay` | Active or completed occupancy | `id`, `hotelId`, `reservationId?`, `guestId`, `roomId`, `status` (`StayStatus`), `checkedInAt`, `plannedCheckOutAt`, `actualCheckOutAt`, `guestSessionVersion`, `adults`, `children`, `currencyCode` | `reservationId` `@unique` (nullable for walk-ins); `guestSessionVersion` incremented on check-out to revoke guest JWTs immediately |
| `RoomAssignment` | Immutable history of room moves | `id`, `stayId`, `roomId`, `assignedAt`, `releasedAt`, `reason`, `assignedByUserId` | Tracks upgrades/moves without losing folio continuity |
| `StayExtensionRequest` | Guest-requested stay extension | `id`, `hotelId`, `stayId`, `roomId`, `currentCheckOutAt`, `requestedCheckOutAt`, `additionalNights`, `quotedAdditionalCents`, `taxCents`, `serviceChargeCents`, `status` (`ExtensionStatus`), `guestNotes`, `decisionNotes`, `reviewedByUserId`, `reviewedAt`, `idempotencyKey` | `idempotencyKey` `@unique` |

### 3.4 Financial Folio Ledger (4 Entities)
| Entity | Purpose | Key Columns | Constraints & Notes |
|---|---|---|---|
| `Folio` | Guest stay billing container | `id`, `hotelId`, `stayId`, `folioNumber`, `status` (`OPEN/SETTLED/CLOSED`), `currencyCode`, `subtotalCents`, `taxCents`, `serviceChargeCents`, `discountCents`, `totalChargesCents`, `totalPaymentsCents`, `balanceCents`, `closedAt` | `folioNumber` `@unique`; cached totals always reconcilable to `SUM(FolioEntry)` where `status = POSTED` |
| `FolioEntry` | **Immutable** ledger line item | `id`, `hotelId`, `folioId`, `stayId`, `type` (`FolioEntryType`), `status` (`FolioEntryStatus`), `description`, `quantity`, `unitAmountCents`, `subtotalCents`, `serviceChargeCents`, `taxCents`, `discountCents`, `amountCents` (signed: charges `> 0`, payments/credits `< 0`), `currencyCode`, `referenceType`, `referenceId`, `idempotencyKey`, `reversesEntryId?`, `postedByUserId?`, `postedAt` | **`idempotencyKey` `@unique`**; `reversesEntryId` self-FK for compensating entries; **no hard DELETE allowed** |
| `Payment` | Settled or authorized payment | `id`, `hotelId`, `folioId`, `stayId`, `folioEntryId?`, `method` (`PaymentMethod`), `amountCents`, `currencyCode`, `status` (`PENDING/CAPTURED/FAILED/REFUNDED`), `provider` (`SIMULATED_GATEWAY/STRIPE/...`), `providerRef`, `providerToken`, `cardBrand`, `cardLast4`, `idempotencyKey`, `processedByUserId`, `capturedAt` | **`idempotencyKey` `@unique`**; **Zero raw PAN/CVV/track storage** |
| `Refund` | Refund against a captured payment | `id`, `hotelId`, `paymentId`, `folioId`, `folioEntryId?`, `amountCents`, `currencyCode`, `reason`, `status` (`PENDING/COMPLETED/FAILED`), `providerRefundRef`, `idempotencyKey`, `approvedByUserId`, `processedAt` | **`idempotencyKey` `@unique`** |

### 3.5 Restaurant, Menu & KDS (8 Entities)
| Entity | Purpose | Key Columns | Constraints & Notes |
|---|---|---|---|
| `Restaurant` | F&B outlet | `id`, `hotelId`, `code`, `nameEn`, `nameFa`, `cuisineType`, `supportsRoomService`, `serviceChargeBps`, `taxRateBps`, `prepEstimateMin`, `isActive`, `imageUrl` | `@@unique([hotelId, code])` |
| `RestaurantWorkingHours` | Outlet schedule per weekday | `id`, `restaurantId`, `dayOfWeek` (`0..6`), `openTime` (`'07:00'`), `closeTime` (`'23:00'`), `isClosed`, `lastOrderMinutesBeforeClose` | `@@unique([restaurantId, dayOfWeek])` |
| `MenuCategory` | Menu grouping | `id`, `restaurantId`, `nameEn`, `nameFa`, `sortOrder`, `isActive` | Ordered display on Guest Portal & POS |
| `MenuItem` | Dish / beverage SKU | `id`, `categoryId`, `sku`, `nameEn`, `nameFa`, `descriptionEn`, `descriptionFa`, `priceCents`, `prepTimeMinutes`, `allergensJson`, `dietaryTagsJson`, `isAvailable`, `isRoomServiceEligible`, `imageUrl`, `sortOrder` | `@@unique([categoryId, sku])` |
| `RestaurantTable` | Dining room table inventory | `id`, `restaurantId`, `tableNumber`, `capacity`, `zone`, `status` (`AVAILABLE/OCCUPIED/RESERVED`) | `@@unique([restaurantId, tableNumber])` |
| `RestaurantReservation` | Guest table booking | `id`, `hotelId`, `restaurantId`, `tableId?`, `stayId?`, `guestName`, `roomNumber`, `partySize`, `reservedFor`, `status`, `specialNotes` | Checked against `RestaurantWorkingHours` |
| `RestaurantOrder` | Dining or room-service ticket | `id`, `hotelId`, `restaurantId`, `stayId?`, `roomId?`, `roomNumber`, `tableId?`, `orderNumber`, `channel` (`ROOM_SERVICE/DINE_IN`), `status` (`RestaurantOrderStatus`), `subtotalCents`, `serviceChargeCents`, `taxCents`, `discountCents`, `totalCents`, `currencyCode`, `notes`, `idempotencyKey`, `acceptedAt`, `preparingAt`, `readyAt`, `deliveredAt`, `cancelledReason` | `orderNumber` `@unique`; **`idempotencyKey` `@unique`** |
| `RestaurantOrderItem` | Line item on F&B order | `id`, `orderId`, `menuItemId`, `itemNameSnapshot`, `quantity`, `unitPriceCents`, `totalCents`, `modifiersJson`, `specialInstructions` | Snapshots price & name at order time |

### 3.6 Laundry Services (4 Entities)
| Entity | Purpose | Key Columns | Constraints & Notes |
|---|---|---|---|
| `LaundryServiceConfig` | Hotel laundry operational settings | `id`, `hotelId`, `serviceChargeBps`, `taxRateBps`, `expressSurchargeBps`, `standardTurnaroundHours`, `expressTurnaroundHours`, `isAcceptingOrders`, `priceCatalogJson` | `hotelId` `@unique` |
| `LaundryWorkingHours` | Laundry hours per weekday | `id`, `laundryServiceConfigId`, `dayOfWeek` (`0..6`), `openTime`, `closeTime`, `isClosed` | `@@unique([laundryServiceConfigId, dayOfWeek])` |
| `LaundryOrder` | Guest garment order | `id`, `hotelId`, `stayId`, `roomId`, `roomNumber`, `orderNumber`, `serviceType` (`LaundryServiceType`), `status` (`LaundryOrderStatus`), `isExpress`, `pickupRequestedAt`, `estimatedReadyAt`, `subtotalCents`, `serviceChargeCents`, `taxCents`, `discountCents`, `totalCents`, `currencyCode`, `specialNotes`, `idempotencyKey`, `assignedEmployeeId?`, `deliveredAt` | `orderNumber` `@unique`; **`idempotencyKey` `@unique`** |
| `LaundryOrderItem` | Garment line item | `id`, `laundryOrderId`, `garmentType`, `serviceType`, `quantity`, `unitPriceCents`, `totalCents`, `careNotes` | Snapshots unit rate at order time |

### 3.7 Housekeeping & Lost & Found (2 Entities)
| Entity | Purpose | Key Columns | Constraints & Notes |
|---|---|---|---|
| `HousekeepingTask` | Cleaning, turndown, inspection, amenity request | `id`, `hotelId`, `roomId`, `stayId?`, `roomNumber`, `taskType` (`HousekeepingTaskType`), `status` (`HousekeepingTaskStatus`), `priority` (`PriorityLevel`), `assignedToEmployeeId?`, `requestedByGuest`, `notes`, `checklistJson`, `startedAt`, `completedAt`, `inspectedAt`, `inspectedByEmployeeId?` | Updates `Room.housekeepingStatus` atomically on key transitions |
| `LostAndFoundItem` | Found item chain of custody | `id`, `hotelId`, `roomId?`, `itemCode`, `description`, `category`, `foundLocation`, `foundByEmployeeId?`, `foundAt`, `status` (`STORED/CLAIMED/DISPOSED`), `claimedByGuestName`, `claimedAt`, `storageLocation`, `notes` | `itemCode` `@unique` |

### 3.8 Maintenance, Assets & Preventive Engineering (3 Entities)
| Entity | Purpose | Key Columns | Constraints & Notes |
|---|---|---|---|
| `Asset` | Maintainable physical asset (no live IoT link) | `id`, `hotelId`, `roomId?`, `assetTag`, `name`, `category` (`HVAC/PLUMBING/ELECTRICAL/FURNITURE/APPLIANCE`), `manufacturer`, `model`, `serialNumber`, `installedAt`, `warrantyExpiresAt`, `status` (`ACTIVE/NEEDS_SERVICE/RETIRED`) | `assetTag` `@unique` |
| `MaintenanceTicket` | Reactive or preventive work order | `id`, `hotelId`, `roomId?`, `assetId?`, `stayId?`, `ticketNumber`, `title`, `description`, `category`, `status` (`MaintenanceTicketStatus`), `priority` (`PriorityLevel`), `reportedByUserId?`, `assignedToEmployeeId?`, `blocksRoom` (boolean), `resolutionNotes`, `estimatedCostCents`, `actualCostCents`, `escalatedAt`, `completedAt`, `verifiedAt`, `closedAt` | `ticketNumber` `@unique`; setting `blocksRoom=true` sets `Room.maintenanceStatus = OUT_OF_ORDER` |
| `PreventiveSchedule` | Recurring engineering maintenance plan | `id`, `hotelId`, `assetId`, `title`, `description`, `intervalDays`, `priority`, `nextDueAt`, `lastExecutedAt`, `isActive` | Spawns `MaintenanceTicket` when due |

### 3.9 Concierge, Spa, Events & Guest Content (6 Entities)
| Entity | Purpose | Key Columns | Constraints & Notes |
|---|---|---|---|
| `ConciergeRequest` | Transfers, tours, bookings, luggage | `id`, `hotelId`, `stayId`, `roomId`, `roomNumber`, `requestType` (`ConciergeRequestType`), `status` (`NEW/IN_PROGRESS/CONFIRMED/COMPLETED/CANCELLED`), `priority`, `requestedFor`, `details`, `quotedPriceCents`, `currencyCode`, `assignedToEmployeeId?`, `vendorRef`, `idempotencyKey` | `idempotencyKey` `@unique` |
| `SpaService` | Wellness & spa treatment catalog | `id`, `hotelId`, `code`, `nameEn`, `nameFa`, `category`, `durationMinutes`, `priceCents`, `descriptionEn`, `descriptionFa`, `imageUrl`, `isActive` | `@@unique([hotelId, code])` |
| `SpaAppointment` | Guest spa booking | `id`, `hotelId`, `spaServiceId`, `stayId`, `roomNumber`, `therapistName`, `startsAt`, `endsAt`, `status` (`CONFIRMED/CHECKED_IN/COMPLETED/CANCELLED`), `priceCents`, `currencyCode`, `notes`, `idempotencyKey` | `idempotencyKey` `@unique` |
| `EventBooking` | Banquet / conference / private event | `id`, `hotelId`, `eventCode`, `title`, `organizerName`, `organizerEmail`, `venueName`, `startsAt`, `endsAt`, `guestCount`, `status` (`INQUIRY/CONFIRMED/IN_PROGRESS/COMPLETED/CANCELLED`), `subtotalCents`, `taxCents`, `totalCents`, `currencyCode`, `notes` | `eventCode` `@unique` |
| `SpecialOffer` | Promotions shown on Guest Portal | `id`, `hotelId`, `code`, `titleEn`, `titleFa`, `descriptionEn`, `descriptionFa`, `discountBps`, `discountCents`, `validFrom`, `validUntil`, `imageUrl`, `isActive` | `@@unique([hotelId, code])` |
| `HotelDirectoryItem` | Bilingual A–Z hotel guide | `id`, `hotelId`, `category`, `titleEn`, `titleFa`, `contentEn`, `contentFa`, `phoneExt`, `operatingHours`, `sortOrder`, `isPublished` | Drives Guest Portal Directory module |

### 3.10 Inventory & Procurement (4 Entities)
| Entity | Purpose | Key Columns | Constraints & Notes |
|---|---|---|---|
| `Supplier` | Approved vendor registry | `id`, `hotelId`, `code`, `name`, `category`, `contactName`, `email`, `phone`, `leadTimeDays`, `isActive` | `@@unique([hotelId, code])` |
| `InventoryItem` | Consumables, linens, amenities, F&B stock | `id`, `hotelId`, `supplierId?`, `departmentId?`, `sku`, `name`, `category`, `unit`, `quantityOnHand`, `reorderPoint`, `unitCostCents`, `currencyCode`, `storageLocation`, `isActive` | `@@unique([hotelId, sku])` |
| `StockMovement` | Immutable stock ledger entry | `id`, `inventoryItemId`, `movementType` (`RECEIPT/ISSUE/ADJUSTMENT/WASTE`), `quantityDelta`, `balanceAfter`, `referenceType`, `referenceId`, `reason`, `performedByUserId`, `createdAt` | Full audit trail of stock changes |
| `PurchaseRequest` | Replenishment approval workflow | `id`, `hotelId`, `requestNumber`, `inventoryItemId`, `supplierId?`, `requestedByUserId`, `approvedByUserId?`, `requestedQty`, `estimatedTotalCents`, `currencyCode`, `status` (`DRAFT/SUBMITTED/APPROVED/ORDERED/RECEIVED/REJECTED`), `notes` | `requestNumber` `@unique` |

### 3.11 Communications, Shift Handover & Platform Infrastructure (7 Entities)
| Entity | Purpose | Key Columns | Constraints & Notes |
|---|---|---|---|
| `GuestMessage` | Two-way room↔front-desk messaging | `id`, `hotelId`, `stayId`, `roomNumber`, `senderType` (`GUEST/STAFF/SYSTEM`), `senderUserId?`, `subject`, `body`, `isRead`, `readAt`, `createdAt` | Triggers `message:created` socket event |
| `Feedback` | Guest satisfaction & NPS survey | `id`, `hotelId`, `stayId`, `roomNumber`, `departmentCode?`, `rating` (`1..5`), `npsScore` (`0..10`), `comment`, `status` (`NEW/REVIEWED/RESOLVED`), `responseNotes` | Aggregated into Management BI |
| `Notification` | In-app notification inbox per user | `id`, `hotelId`, `userId`, `title`, `body`, `severity` (`INFO/WARNING/CRITICAL`), `linkPath`, `isRead`, `readAt`, `createdAt` | Scoped strictly to `userId` |
| `ShiftHandover` | Operational shift log per department | `id`, `hotelId`, `departmentId`, `authorUserId`, `shiftLabel` (`MORNING/AFTERNOON/NIGHT`), `shiftDate`, `summary`, `openIssuesJson`, `acknowledgedByUserId?`, `acknowledgedAt` | Supports operational continuity |
| `AuditLog` | **Append-only** security & financial trail | `id`, `hotelId`, `actorUserId?`, `actorRole`, `action`, `entityType`, `entityId`, `beforeJson`, `afterJson`, `ipAddress`, `userAgent`, `correlationId`, `createdAt` | Immutable; sensitive fields redacted before insert |
| `IntegrationConfig` | External adapter settings (no raw secrets in UI) | `id`, `hotelId`, `integrationType` (`IntegrationType`), `providerName`, `mode` (`SIMULATED/LIVE`), `isEnabled`, `endpointUrl`, `configJson`, `secretRef`, `lastHealthCheckAt`, `lastHealthStatus` | `@@unique([hotelId, integrationType])`; `IOT` disabled by policy |
| `OutboxEvent` | Durable transactional async event queue | `id`, `hotelId`, `aggregateType`, `aggregateId`, `eventType` (`SocketEventName` / integration topic), `targetRoomsJson`, `payloadJson`, `dedupeKey`, `correlationId`, `status` (`PENDING/PROCESSING/PROCESSED/FAILED`), `attempts`, `maxAttempts`, `nextAttemptAt`, `lockedAt`, `processedAt`, `lastError` | `dedupeKey` `@unique` (nullable or generated UUID) |

---

## 4. Index Strategy & Performance Optimization

Designed for sub-50ms P95 queries on a 300-room hotel operating at 90%+ occupancy with active KDS, laundry, housekeeping, and BI dashboards:

| Table | Index Columns | Purpose |
|---|---|---|
| `Room` | `(hotelId, floorId, roomNumber)` | Fast 300-room reception floor matrix |
| `Room` | `(hotelId, occupancyStatus, housekeepingStatus, maintenanceStatus)` | Instant availability & housekeeping filter counts |
| `Reservation` | `(hotelId, status, checkInDate, checkOutDate)` | Arrivals/departures list & overlap detection |
| `Stay` | `(hotelId, status, roomId)` | Active stay lookup per room (hot path for `RoomScopeGuard`) |
| `Stay` | `(hotelId, plannedCheckOutAt)` | Due-out & late checkout monitoring |
| `FolioEntry` | `(folioId, status, postedAt)` | Fast folio statement rendering & balance reconciliation |
| `FolioEntry` | `(hotelId, type, postedAt)` | BI revenue breakdown by department/date range |
| `RestaurantOrder` | `(hotelId, restaurantId, status, createdAt)` | KDS active queue & SLA aging |
| `RestaurantOrder` | `(stayId, createdAt)` | Guest Portal order history |
| `LaundryOrder` | `(hotelId, status, estimatedReadyAt)` | Laundry operations board & overdue alerts |
| `HousekeepingTask` | `(hotelId, status, priority, roomNumber)` | Floor supervisor assignment & priority queue |
| `MaintenanceTicket` | `(hotelId, status, priority, roomId)` | Engineering triage & out-of-order tracking |
| `OutboxEvent` | `(status, nextAttemptAt, createdAt)` | High-efficiency `OutboxWorker` claim query |
| `AuditLog` | `(hotelId, entityType, entityId, createdAt)` | Entity timeline forensics |
| `AuditLog` | `(hotelId, actorUserId, createdAt)` | User activity audit queries |
| `GuestMessage` | `(stayId, isRead, createdAt)` | Unread badge count & room thread ordering |
| `Notification` | `(userId, isRead, createdAt)` | Fast bell-icon unread count |

---

## 5. Critical Unique Constraints & Idempotency Enforcement

| Table | Unique Constraint | Guarantee |
|---|---|---|
| `FolioEntry` | `idempotencyKey` (`UNIQUE`) | **Prevents duplicate folio charges/credits** across client retries, network timeouts, or outbox replays |
| `Payment` | `idempotencyKey` (`UNIQUE`) | Prevents double-charging guests |
| `Refund` | `idempotencyKey` (`UNIQUE`) | Prevents duplicate refunds |
| `RestaurantOrder` | `idempotencyKey` (`UNIQUE`) | Prevents duplicate kitchen tickets on double-tap |
| `LaundryOrder` | `idempotencyKey` (`UNIQUE`) | Prevents duplicate laundry pickups |
| `ConciergeRequest` | `idempotencyKey` (`UNIQUE`) | Prevents duplicate vendor bookings |
| `SpaAppointment` | `idempotencyKey` (`UNIQUE`) | Prevents duplicate spa slot holds |
| `StayExtensionRequest` | `idempotencyKey` (`UNIQUE`) | Prevents duplicate extension submissions |
| `Room` | `(hotelId, roomNumber)` | Unique room number per property |
| `User` | `email` | Single login identity per email |
| `RolePermission` | `(roleId, permissionId)` | No duplicate RBAC grants |
| `RestaurantWorkingHours` | `(restaurantId, dayOfWeek)` | Exactly one schedule row per weekday |
| `LaundryWorkingHours` | `(laundryServiceConfigId, dayOfWeek)` | Exactly one schedule row per weekday |
| `IntegrationConfig` | `(hotelId, integrationType)` | One active adapter binding per integration type per property |
| `OutboxEvent` | `dedupeKey` | Prevents duplicate async dispatch enqueueing |

---

## 6. Integer Minor-Unit Monetary Rules (`*Cents` + `decimal.js`)

```ts
// Example: Exact calculation pipeline inside DecimalMoneyService (zero JS float math)
import Decimal from 'decimal.js';

Decimal.set({ rounding: Decimal.ROUND_HALF_UP });

export function computeBreakdownCents(params: {
  subtotalCents: number;
  serviceChargeBps: number; // e.g., 1200 = 12.00%
  taxRateBps: number;       // e.g., 1000 = 10.00%
  discountCents?: number;
  currencyCode?: string;
}) {
  const subtotal = new Decimal(params.subtotalCents);
  const discount = Decimal.min(subtotal, new Decimal(params.discountCents ?? 0));
  const net = subtotal.minus(discount);
  const serviceCharge = net.mul(params.serviceChargeBps).div(10000).toDecimalPlaces(0, Decimal.ROUND_HALF_UP);
  const taxableBase = net.plus(serviceCharge);
  const tax = taxableBase.mul(params.taxRateBps).div(10000).toDecimalPlaces(0, Decimal.ROUND_HALF_UP);
  const total = taxableBase.plus(tax);

  return {
    subtotalCents: subtotal.toNumber(),
    discountCents: discount.toNumber(),
    serviceChargeCents: serviceCharge.toNumber(),
    taxCents: tax.toNumber(),
    totalCents: total.toNumber(),
    currencyCode: params.currencyCode ?? 'USD',
  };
}
```

### Reconciliation Invariant
For every `Folio`:
- `Folio.totalChargesCents == SUM(amountCents)` for `POSTED` debit entries (`amountCents > 0`).
- `Folio.totalPaymentsCents == ABS(SUM(amountCents))` for `POSTED` payment/refund-offset credit entries (`amountCents < 0`).
- `Folio.balanceCents == SUM(amountCents)` across all `POSTED` `FolioEntry` rows.
- Every night-audit or admin health check can verify `balanceCents` matches the ledger sum with **zero rounding drift**.

---

## 7. Multi-Property Readiness

Although Aurelia Hotel OS boots with a single flagship 300-room property (`code: 'AURELIA-FLAGSHIP'`), the schema is natively multi-property ready:
- Every business table carries `hotelId` referencing `Hotel.id` (directly or via its parent aggregate).
- All unique human-facing codes (`roomNumber`, `sku`, `code`, `orderNumber`) are composite-scoped to `hotelId` where appropriate.
- In PostgreSQL 16 production, Row-Level Security (RLS) policies can be enabled directly on `hotelId`:
  ```sql
  ALTER TABLE "Room" ENABLE ROW LEVEL SECURITY;
  CREATE POLICY tenant_isolation ON "Room"
    USING ("hotelId" = current_setting('app.current_hotel_id', true));
  ```
- Prisma middleware / extension in `PrismaService` injects `hotelId` filtering from the authenticated request context.

---

## 8. Deterministic 300-Room Seed Baseline

The seed script (`apps/api/prisma/seed.ts`) deterministically populates:
- **1 Flagship Hotel:** Aurelia Grand Hotel (`300` rooms across `12` floors, 25 rooms/floor, e.g., rooms `0101`–`1225`, including featured demo suite **`1208`**).
- **Room Types:** Standard King, Deluxe Twin, Executive Corner, Junior Suite, Panoramic Suite, Presidential Penthouse.
- **11 Roles & 33 Permissions** mapped verbatim from `@hotel-os/shared`.
- **13 Departments** + deterministic staff accounts for every role.
- **Active Stays & Folios** across occupied rooms (~72–82% realistic occupancy), including active `Stay` for **Room `1208`** with sample restaurant order, laundry order, housekeeping task, folio entries, and concierge request.
- **F&B Outlets** (Main Fine Dining, All-Day Brasserie, Lobby Lounge, Pool Bar) with 7-day working hours, menu categories, bilingual items, and tables.
- **Laundry Config**, **Spa Services**, **Assets & Preventive Schedules**, **Suppliers & Inventory**, **Special Offers**, **Bilingual Directory**, and **Simulated `IntegrationConfig`** entries (`IOT` explicitly `isEnabled: false`).
