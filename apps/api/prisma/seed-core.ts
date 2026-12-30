import { PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcryptjs';
import {
  DEMO_ROOM_NUMBER,
  PermissionCode,
  RoleCode,
} from '@hotel-os/shared';

function pseudoRand(seed: number) {
  let x = Math.sin(seed * 9301 + 49297) * 233280;
  return x - Math.floor(x);
}

const ROLE_PERMISSION_MAP: Record<RoleCode, PermissionCode[]> = {
  [RoleCode.GUEST]: [],
  [RoleCode.RECEPTIONIST]: [
    PermissionCode.ROOMS_READ,
    PermissionCode.ROOMS_WRITE,
    PermissionCode.ROOMS_CHECKIN,
    PermissionCode.ROOMS_CHECKOUT,
    PermissionCode.RESERVATIONS_READ,
    PermissionCode.RESERVATIONS_WRITE,
    PermissionCode.EXTENSIONS_APPROVE,
    PermissionCode.FOLIO_READ,
    PermissionCode.FOLIO_POST,
    PermissionCode.FOLIO_PAY,
    PermissionCode.CONCIERGE_MANAGE,
    PermissionCode.HOUSEKEEPING_READ,
  ],
  [RoleCode.RESTAURANT_MANAGER]: [
    PermissionCode.RESTAURANT_READ,
    PermissionCode.RESTAURANT_ORDERS,
    PermissionCode.RESTAURANT_MENU,
    PermissionCode.RESTAURANT_HOURS,
    PermissionCode.INVENTORY_MANAGE,
    PermissionCode.ANALYTICS_READ,
  ],
  [RoleCode.KITCHEN_STAFF]: [
    PermissionCode.RESTAURANT_READ,
    PermissionCode.RESTAURANT_ORDERS,
  ],
  [RoleCode.LAUNDRY_MANAGER]: [
    PermissionCode.LAUNDRY_READ,
    PermissionCode.LAUNDRY_ORDERS,
    PermissionCode.LAUNDRY_CONFIG,
    PermissionCode.INVENTORY_MANAGE,
  ],
  [RoleCode.LAUNDRY_STAFF]: [
    PermissionCode.LAUNDRY_READ,
    PermissionCode.LAUNDRY_ORDERS,
  ],
  [RoleCode.HOUSEKEEPING_MANAGER]: [
    PermissionCode.HOUSEKEEPING_READ,
    PermissionCode.HOUSEKEEPING_ASSIGN,
    PermissionCode.HOUSEKEEPING_UPDATE,
    PermissionCode.ROOMS_READ,
    PermissionCode.INVENTORY_MANAGE,
  ],
  [RoleCode.HOUSEKEEPING_STAFF]: [
    PermissionCode.HOUSEKEEPING_READ,
    PermissionCode.HOUSEKEEPING_UPDATE,
    PermissionCode.ROOMS_READ,
  ],
  [RoleCode.MAINTENANCE_STAFF]: [
    PermissionCode.MAINTENANCE_READ,
    PermissionCode.MAINTENANCE_WRITE,
    PermissionCode.MAINTENANCE_ESCALATE,
    PermissionCode.ROOMS_READ,
    PermissionCode.INVENTORY_MANAGE,
  ],
  [RoleCode.HOTEL_MANAGER]: [
    PermissionCode.ROOMS_READ,
    PermissionCode.RESERVATIONS_READ,
    PermissionCode.EXTENSIONS_APPROVE,
    PermissionCode.FOLIO_READ,
    PermissionCode.FOLIO_ADJUST,
    PermissionCode.RESTAURANT_READ,
    PermissionCode.LAUNDRY_READ,
    PermissionCode.HOUSEKEEPING_READ,
    PermissionCode.MAINTENANCE_READ,
    PermissionCode.MAINTENANCE_ESCALATE,
    PermissionCode.CONCIERGE_MANAGE,
    PermissionCode.SPA_MANAGE,
    PermissionCode.EVENTS_MANAGE,
    PermissionCode.INVENTORY_MANAGE,
    PermissionCode.ANALYTICS_READ,
    PermissionCode.ADMIN_AUDIT,
  ],
  [RoleCode.SYSTEM_ADMIN]: Object.values(PermissionCode),
};

const FIRST_NAMES = [
  'Darius', 'Sora', 'Elena', 'Arash', 'Nadia', 'Marcus', 'Layla', 'Henrik',
  'Kiana', 'Julian', 'Parisa', 'Claire', 'Reza', 'Sophia', 'Arman', 'Amélie',
  'Navid', 'Isabella', 'Sina', 'Lina', 'Kaveh', 'Victoria', 'Farhad', 'Maya',
];
const LAST_NAMES = [
  'Rostami', 'Voss', 'Farhadi', 'Albrecht', 'Shirazi', 'Moreau', 'Rahimi',
  'Lindqvist', 'Tehrani', 'Bennett', 'Nouri', 'Keller', 'Kazemi', 'Laurent',
  'Amini', 'Mercer', 'Sadeghi', 'Rossi', 'Ghasemi', 'Chen',
];

export async function clearDatabase(prisma: PrismaClient) {
  // Ordered deletion respecting foreign keys (works on both SQLite & PostgreSQL)
  await prisma.outboxEvent.deleteMany();
  await prisma.auditLog.deleteMany();
  await prisma.shiftHandover.deleteMany();
  await prisma.notification.deleteMany();
  await prisma.feedback.deleteMany();
  await prisma.guestMessage.deleteMany();
  await prisma.purchaseRequest.deleteMany();
  await prisma.stockMovement.deleteMany();
  await prisma.inventoryItem.deleteMany();
  await prisma.supplier.deleteMany();
  await prisma.hotelDirectoryItem.deleteMany();
  await prisma.specialOffer.deleteMany();
  await prisma.eventBooking.deleteMany();
  await prisma.spaAppointment.deleteMany();
  await prisma.spaService.deleteMany();
  await prisma.conciergeRequest.deleteMany();
  await prisma.preventiveSchedule.deleteMany();
  await prisma.maintenanceTicket.deleteMany();
  await prisma.asset.deleteMany();
  await prisma.lostAndFoundItem.deleteMany();
  await prisma.housekeepingTask.deleteMany();
  await prisma.laundryOrderItem.deleteMany();
  await prisma.laundryOrder.deleteMany();
  await prisma.laundryWorkingHours.deleteMany();
  await prisma.laundryServiceConfig.deleteMany();
  await prisma.restaurantOrderItem.deleteMany();
  await prisma.restaurantOrder.deleteMany();
  await prisma.restaurantReservation.deleteMany();
  await prisma.restaurantTable.deleteMany();
  await prisma.menuItem.deleteMany();
  await prisma.menuCategory.deleteMany();
  await prisma.restaurantWorkingHours.deleteMany();
  await prisma.restaurant.deleteMany();
  await prisma.refund.deleteMany();
  await prisma.payment.deleteMany();
  await prisma.folioEntry.deleteMany();
  await prisma.folio.deleteMany();
  await prisma.stayExtensionRequest.deleteMany();
  await prisma.roomAssignment.deleteMany();
  await prisma.stay.deleteMany();
  await prisma.reservation.deleteMany();
  await prisma.guestPreference.deleteMany();
  await prisma.guest.deleteMany();
  await prisma.employee.deleteMany();
  await prisma.user.deleteMany();
  await prisma.rolePermission.deleteMany();
  await prisma.role.deleteMany();
  await prisma.permission.deleteMany();
  await prisma.department.deleteMany();
  await prisma.room.deleteMany();
  await prisma.roomType.deleteMany();
  await prisma.floor.deleteMany();
  await prisma.hotelConfig.deleteMany();
  await prisma.hotel.deleteMany();
  await prisma.integrationConfig.deleteMany();
}

export async function seedDatabase(
  prisma: PrismaClient,
  options: { reset?: boolean } = {},
) {
  if (options.reset) {
    await clearDatabase(prisma);
  } else {
    const existing = await prisma.room.count();
    if (existing >= 300) {
      return { skipped: true, roomsCount: existing };
    }
    await clearDatabase(prisma);
  }

  // 1. Hotel & Config
  const hotel = await prisma.hotel.create({
    data: {
      code: 'AURELIA-THR',
      nameEn: 'Aurelia Grand Hotel & Residences',
      nameFa: 'هتل بزرگ و اقامتگاه‌های آورلیا',
      city: 'Tehran',
      country: 'Iran',
      address: '108 Fereshteh Boulevard, Elahieh District',
      phone: '+98 21 2260 8000',
      email: 'concierge@aurelia-hotel.example',
      starRating: 5,
      totalRooms: 300,
    },
  });

  await prisma.hotelConfig.create({
    data: {
      hotelId: hotel.id,
      currencyCode: 'USD',
      taxRateBps: 1000,
      serviceChargeBps: 500,
      timezone: 'Asia/Tehran',
      defaultLang: 'en',
      checkInTime: '14:00',
      checkOutTime: '12:00',
      wifiSsid: 'Aurelia-Guest-5G',
      wifiPassword: 'AureliaWelcome',
    },
  });

  // 2. Permissions & Roles
  const permRecords = await Promise.all(
    Object.values(PermissionCode).map((code) =>
      prisma.permission.create({
        data: {
          code,
          category: code.split(':')[0].toUpperCase(),
          description: `Allows ${code.replace(':', ' ')}`,
        },
      }),
    ),
  );
  const permByCode = new Map(permRecords.map((p) => [p.code, p.id]));

  const roleDefs: Array<{ code: RoleCode; nameEn: string; nameFa: string; desc: string }> = [
    { code: RoleCode.GUEST, nameEn: 'Hotel Guest', nameFa: 'مهمان هتل', desc: 'Room-scoped active stay guest' },
    { code: RoleCode.RECEPTIONIST, nameEn: 'Receptionist', nameFa: 'پذیرش', desc: 'Front desk & cashier operations' },
    { code: RoleCode.RESTAURANT_MANAGER, nameEn: 'Restaurant Manager', nameFa: 'مدیر رستوران', desc: 'Menus, hours, and dining ops' },
    { code: RoleCode.KITCHEN_STAFF, nameEn: 'Kitchen Staff', nameFa: 'آشپزخانه', desc: 'KDS order preparation' },
    { code: RoleCode.LAUNDRY_MANAGER, nameEn: 'Laundry Manager', nameFa: 'مدیر لاندری', desc: 'Laundry pricing and queues' },
    { code: RoleCode.LAUNDRY_STAFF, nameEn: 'Laundry Staff', nameFa: 'کارمند لاندری', desc: 'Garment processing' },
    { code: RoleCode.HOUSEKEEPING_MANAGER, nameEn: 'Housekeeping Manager', nameFa: 'مدیر خانه‌داری', desc: 'Room readiness and inspection' },
    { code: RoleCode.HOUSEKEEPING_STAFF, nameEn: 'Housekeeping Staff', nameFa: 'کارمند خانه‌داری', desc: 'Cleaning tasks and amenities' },
    { code: RoleCode.MAINTENANCE_STAFF, nameEn: 'Maintenance Engineer', nameFa: 'مهندس تأسیسات', desc: 'Work orders and assets' },
    { code: RoleCode.HOTEL_MANAGER, nameEn: 'Hotel General Manager', nameFa: 'مدیر کل هتل', desc: 'Executive BI & oversight' },
    { code: RoleCode.SYSTEM_ADMIN, nameEn: 'System Administrator', nameFa: 'مدیر سیستم', desc: 'Platform configuration & audit' },
  ];

  const roleByCode = new Map<RoleCode, string>();
  for (const r of roleDefs) {
    const role = await prisma.role.create({
      data: { code: r.code, nameEn: r.nameEn, nameFa: r.nameFa, description: r.desc },
    });
    roleByCode.set(r.code, role.id);
    for (const pCode of ROLE_PERMISSION_MAP[r.code]) {
      const pid = permByCode.get(pCode);
      if (pid) {
        await prisma.rolePermission.create({ data: { roleId: role.id, permissionId: pid } });
      }
    }
  }

  // 3. Departments & Staff Users
  const deptDefs = [
    { code: 'RECEPTION', nameEn: 'Front Office & Reception', nameFa: 'پذیرش و فرانت دسک' },
    { code: 'RESTAURANT', nameEn: 'Restaurant & F&B', nameFa: 'رستوران و غذا' },
    { code: 'KITCHEN', nameEn: 'Culinary & Kitchen', nameFa: 'آشپزخانه' },
    { code: 'LAUNDRY', nameEn: 'Laundry & Valet', nameFa: 'لاندری و خشکشویی' },
    { code: 'HOUSEKEEPING', nameEn: 'Housekeeping', nameFa: 'خانه‌داری' },
    { code: 'MAINTENANCE', nameEn: 'Engineering & Maintenance', nameFa: 'تأسیسات و مهندسی' },
    { code: 'CONCIERGE', nameEn: 'Concierge & Transport', nameFa: 'کانسیرژ و حمل‌ونقل' },
    { code: 'SPA', nameEn: 'Spa & Wellness', nameFa: 'اسپا و سلامت' },
    { code: 'EVENTS', nameEn: 'Events & Banquets', nameFa: 'رویدادها و ضیافت' },
    { code: 'FINANCE', nameEn: 'Finance & Accounting', nameFa: 'مالی و حسابداری' },
    { code: 'INVENTORY', nameEn: 'Inventory & Procurement', nameFa: 'انبار و تدارکات' },
    { code: 'MANAGEMENT', nameEn: 'Executive Management', nameFa: 'مدیریت اجرایی' },
    { code: 'ADMIN', nameEn: 'System Administration', nameFa: 'مدیریت سیستم' },
  ];
  const deptByCode = new Map<string, string>();
  for (const d of deptDefs) {
    const rec = await prisma.department.create({ data: { hotelId: hotel.id, ...d } });
    deptByCode.set(d.code, rec.id);
  }

  const demoPasswordHash = await bcrypt.hash('Aurelia@2026!', 10);
  const staffSeeds: Array<{
    email: string;
    fullName: string;
    role: RoleCode;
    dept: string;
    code: string;
    title: string;
  }> = [
    { email: 'reception@aurelia.demo', fullName: 'Mina Karimi', role: RoleCode.RECEPTIONIST, dept: 'RECEPTION', code: 'EMP-101', title: 'Senior Front Desk Agent' },
    { email: 'restaurant@aurelia.demo', fullName: 'Chef Koroush Bayat', role: RoleCode.RESTAURANT_MANAGER, dept: 'RESTAURANT', code: 'EMP-201', title: 'F&B Director' },
    { email: 'kitchen@aurelia.demo', fullName: 'Chef Sara Mehrabi', role: RoleCode.KITCHEN_STAFF, dept: 'KITCHEN', code: 'EMP-202', title: 'Executive Sous Chef' },
    { email: 'laundry.mgr@aurelia.demo', fullName: 'Behnam Razavi', role: RoleCode.LAUNDRY_MANAGER, dept: 'LAUNDRY', code: 'EMP-301', title: 'Valet & Laundry Manager' },
    { email: 'laundry@aurelia.demo', fullName: 'Fatemeh Ahmadi', role: RoleCode.LAUNDRY_STAFF, dept: 'LAUNDRY', code: 'EMP-302', title: 'Garment Specialist' },
    { email: 'hk.mgr@aurelia.demo', fullName: 'Nasrin Tavakoli', role: RoleCode.HOUSEKEEPING_MANAGER, dept: 'HOUSEKEEPING', code: 'EMP-401', title: 'Executive Housekeeper' },
    { email: 'hk@aurelia.demo', fullName: 'Zahra Moradi', role: RoleCode.HOUSEKEEPING_STAFF, dept: 'HOUSEKEEPING', code: 'EMP-402', title: 'Senior Room Attendant' },
    { email: 'maintenance@aurelia.demo', fullName: 'Omid Niknam', role: RoleCode.MAINTENANCE_STAFF, dept: 'MAINTENANCE', code: 'EMP-501', title: 'Chief Building Engineer' },
    { email: 'manager@aurelia.demo', fullName: 'Arjang Soleimani', role: RoleCode.HOTEL_MANAGER, dept: 'MANAGEMENT', code: 'EMP-900', title: 'General Manager' },
    { email: 'admin@aurelia.demo', fullName: 'Parsa Javadi', role: RoleCode.SYSTEM_ADMIN, dept: 'ADMIN', code: 'EMP-999', title: 'Platform Administrator' },
  ];

  const employees: any[] = [];
  for (const s of staffSeeds) {
    const user = await prisma.user.create({
      data: {
        email: s.email,
        passwordHash: demoPasswordHash,
        fullName: s.fullName,
        roleId: roleByCode.get(s.role)!,
        departmentId: deptByCode.get(s.dept)!,
      },
    });
    const emp = await prisma.employee.create({
      data: {
        userId: user.id,
        departmentId: deptByCode.get(s.dept)!,
        employeeCode: s.code,
        fullName: s.fullName,
        title: s.title,
        shift: 'DAY',
      },
    });
    employees.push(emp);
  }

  // Extra operational staff for rich assignments
  const extraStaff = [
    { dept: 'HOUSEKEEPING', code: 'EMP-403', fullName: 'Maryam Ebrahimi', title: 'Floor Supervisor' },
    { dept: 'HOUSEKEEPING', code: 'EMP-404', fullName: 'Hamed Jalali', title: 'Room Attendant' },
    { dept: 'LAUNDRY', code: 'EMP-303', fullName: 'Reza Abbasi', title: 'Pressing Specialist' },
    { dept: 'MAINTENANCE', code: 'EMP-502', fullName: 'Ali Mohammadi', title: 'HVAC Technician' },
  ];
  for (const es of extraStaff) {
    const emp = await prisma.employee.create({
      data: {
        departmentId: deptByCode.get(es.dept)!,
        employeeCode: es.code,
        fullName: es.fullName,
        title: es.title,
      },
    });
    employees.push(emp);
  }

  const hkEmps = employees.filter((e) => e.departmentId === deptByCode.get('HOUSEKEEPING'));
  const laundryEmps = employees.filter((e) => e.departmentId === deptByCode.get('LAUNDRY'));
  const mntEmps = employees.filter((e) => e.departmentId === deptByCode.get('MAINTENANCE'));

  // 4. Room Types (5 categories) & 12 Floors × 25 Rooms = EXACTLY 300 ROOMS
  const roomTypeDefs = [
    { code: 'DELUXE_KING', nameEn: 'Deluxe King Room', nameFa: 'اتاق دلوکس کینگ', descriptionEn: 'Refined city-view retreat with Italian linens and rainfall marble shower.', descriptionFa: 'اتاق شیک با چشم‌انداز شهر و سرویس مرمرین.', baseRateCents: 21000, maxGuests: 2, areaSqm: 38, imageUrl: '/images/housekeeping-suite.jpg' },
    { code: 'SUPERIOR_TWIN', nameEn: 'Superior Twin Room', nameFa: 'اتاق سوپریور دوقلو', descriptionEn: 'Spacious twin accommodation designed for business travelers and companions.', descriptionFa: 'اتاق دوقلو دلباز مناسب سفرهای کاری.', baseRateCents: 19500, maxGuests: 2, areaSqm: 40, imageUrl: '/images/housekeeping-suite.jpg' },
    { code: 'CLUB_EXECUTIVE', nameEn: 'Executive Club Room', nameFa: 'اتاق اجرایی کلاب', descriptionEn: 'Includes private lounge access, evening canapés, and pressing service.', descriptionFa: 'دسترسی به لانژ اختصاصی و خدمات اتوشویی.', baseRateCents: 29500, maxGuests: 2, areaSqm: 48, imageUrl: '/images/suite-interior.jpg' },
    { code: 'JUNIOR_SUITE', nameEn: 'Junior Terrace Suite', nameFa: 'سوئیت جونیور تراس‌دار', descriptionEn: 'Separate lounge salon opening onto a landscaped private balcony.', descriptionFa: 'سالن پذیرایی مجزا با تراس اختصاصی.', baseRateCents: 41000, maxGuests: 3, areaSqm: 64, imageUrl: '/images/suite-interior.jpg' },
    { code: 'SKYLINE_SUITE', nameEn: 'Skyline Panorama Suite', nameFa: 'سوئیت پانوراما اسکای‌لاین', descriptionEn: 'Signature corner suite on upper floors with floor-to-ceiling skyline vistas.', descriptionFa: 'سوئیت امضادار با چشم‌انداز پانوراما شهر.', baseRateCents: 58000, maxGuests: 4, areaSqm: 96, imageUrl: '/images/suite-interior.jpg' },
  ];
  const roomTypes = await Promise.all(
    roomTypeDefs.map((rt) =>
      prisma.roomType.create({
        data: { hotelId: hotel.id, ...rt, amenitiesJson: JSON.stringify(['King Bed', 'High-Speed Wi-Fi', 'Nespresso Bar', 'Soaking Tub', 'Smart Tablet']) },
      }),
    ),
  );

  const floorNamesEn = ['', 'Garden', 'Courtyard', 'Atrium', 'Gallery', 'Heritage', 'Executive', 'Ambassador', 'Horizon', 'Summit', 'Cloud', 'Club', 'Skyline Penthouse'];
  const floorNamesFa = ['', 'باغ', 'حیاط', 'آتریوم', 'گالری', 'میراث', 'اجرایی', 'سفیر', 'افق', 'قله', 'ابر', 'کلاب', 'پنت‌هاوس اسکای‌لاین'];

  const allRooms: any[] = [];
  for (let f = 1; f <= 12; f++) {
    const floor = await prisma.floor.create({
      data: {
        hotelId: hotel.id,
        number: f,
        nameEn: `Floor ${f} — ${floorNamesEn[f]}`,
        nameFa: `طبقه ${f} — ${floorNamesFa[f]}`,
      },
    });
    for (let idx = 1; idx <= 25; idx++) {
      const roomNumber = `${f}${String(idx).padStart(2, '0')}`;
      const isDemoRoom = roomNumber === DEMO_ROOM_NUMBER;
      const rt = isDemoRoom
        ? roomTypes[4]
        : f >= 11
          ? roomTypes[idx % 2 === 0 ? 4 : 3]
          : f >= 8
            ? roomTypes[idx % 3 === 0 ? 3 : 2]
            : roomTypes[idx % 2 === 0 ? 0 : 1];

      const r = pseudoRand(f * 100 + idx);
      let occupancyStatus = 'VACANT';
      let housekeepingStatus = 'CLEAN';
      let maintenanceStatus = 'OPERATIONAL';

      if (isDemoRoom) {
        occupancyStatus = 'OCCUPIED';
        housekeepingStatus = 'CLEAN';
      } else if (roomNumber === '1014' || roomNumber === '708' || roomNumber === '319' || roomNumber === '522' || roomNumber === '911') {
        occupancyStatus = 'VACANT';
        housekeepingStatus = 'OUT_OF_SERVICE';
        maintenanceStatus = 'OUT_OF_ORDER';
      } else if (r < 0.72) {
        occupancyStatus = 'OCCUPIED';
        housekeepingStatus = r < 0.45 ? 'CLEAN' : r < 0.60 ? 'DIRTY' : r < 0.66 ? 'INSPECTED' : r < 0.70 ? 'CLEANING' : 'DO_NOT_DISTURB';
      } else if (r < 0.78) {
        occupancyStatus = 'DUE_OUT';
        housekeepingStatus = 'DIRTY';
      } else if (r < 0.84) {
        occupancyStatus = 'RESERVED_ARRIVAL';
        housekeepingStatus = 'INSPECTED';
      } else {
        occupancyStatus = 'VACANT';
        housekeepingStatus = r < 0.92 ? 'INSPECTED' : r < 0.97 ? 'CLEAN' : 'DIRTY';
      }

      allRooms.push({
        hotelId: hotel.id,
        floorId: floor.id,
        roomTypeId: rt.id,
        roomNumber,
        wing: idx <= 12 ? 'North' : 'South',
        occupancyStatus,
        housekeepingStatus,
        maintenanceStatus,
        guestSessionVersion: 1,
        greenOption: !isDemoRoom && occupancyStatus === 'OCCUPIED' && idx % 11 === 0,
      });
    }
  }
  await prisma.room.createMany({ data: allRooms });
  const persistedRooms = await prisma.room.findMany({ include: { roomType: true } });
  const roomByNum = new Map(persistedRooms.map((r) => [r.roomNumber, r]));

  // 5. VIP Guest in Room 1208 (Darius Rostami) + Realistic Sample Stays
  const now = new Date();
  const daysAgo = (n: number) => new Date(now.getTime() - n * 24 * 3600 * 1000);
  const daysAhead = (n: number) => new Date(now.getTime() + n * 24 * 3600 * 1000);

  const demoRoom = roomByNum.get(DEMO_ROOM_NUMBER)!;
  const darius = await prisma.guest.create({
    data: {
      fullName: 'Darius Rostami',
      email: 'darius.rostami@example.com',
      phone: '+98 912 555 1208',
      nationality: 'Iran',
      passportLast4: '8421',
      vipLevel: 'PLATINUM',
      loyaltyPoints: 48200,
      language: 'en',
      dietaryNotes: 'No shellfish allergy; prefers organic teas',
      notes: 'Executive Suite repeat guest — late evening turndown appreciated.',
      preferences: {
        create: [
          { category: 'PILLOW', value: 'Down feather firm' },
          { category: 'FLOOR', value: 'High floor skyline view' },
          { category: 'AMENITY', value: 'Extra sparkling mineral water' },
        ],
      },
    },
  });

  const demoRes = await prisma.reservation.create({
    data: {
      confirmationCode: 'AUR-120899',
      guestId: darius.id,
      roomTypeId: demoRoom.roomTypeId,
      checkInDate: daysAgo(2),
      checkOutDate: daysAhead(3),
      adults: 2,
      children: 0,
      ratePerNightCents: demoRoom.roomType.baseRateCents,
      status: 'CHECKED_IN',
      source: 'DIRECT',
      specialRequests: 'Quiet corner suite, chilled welcome tea',
    },
  });

  const demoStay = await prisma.stay.create({
    data: {
      reservationId: demoRes.id,
      guestId: darius.id,
      roomId: demoRoom.id,
      actualCheckInAt: daysAgo(2),
      expectedCheckOutAt: daysAhead(3),
      status: 'ACTIVE',
    },
  });

  const demoFolio = await prisma.folio.create({
    data: { folioNumber: 'FOL-1208-001', stayId: demoStay.id, currencyCode: 'USD', status: 'OPEN' },
  });

  await prisma.folioEntry.createMany({
    data: [
      {
        folioId: demoFolio.id,
        idempotencyKey: 'seed:1208:room:n1',
        type: 'ROOM_CHARGE',
        status: 'POSTED',
        departmentCode: 'RECEPTION',
        description: 'Skyline Panorama Suite — Night 1',
        amountCents: 58000,
        taxCents: 5800,
        serviceChargeCents: 0,
        totalCents: 63800,
        postedAt: daysAgo(2),
      },
      {
        folioId: demoFolio.id,
        idempotencyKey: 'seed:1208:room:n2',
        type: 'ROOM_CHARGE',
        status: 'POSTED',
        departmentCode: 'RECEPTION',
        description: 'Skyline Panorama Suite — Night 2',
        amountCents: 58000,
        taxCents: 5800,
        serviceChargeCents: 0,
        totalCents: 63800,
        postedAt: daysAgo(1),
      },
      {
        folioId: demoFolio.id,
        idempotencyKey: 'seed:1208:spa:1',
        type: 'SPA',
        status: 'POSTED',
        departmentCode: 'SPA',
        description: 'Aurelia Signature Thermal Ritual (60 min)',
        amountCents: 16500,
        taxCents: 1650,
        serviceChargeCents: 0,
        totalCents: 18150,
        postedAt: daysAgo(1),
      },
    ],
  });

  await prisma.payment.create({
    data: {
      folioId: demoFolio.id,
      amountCents: 50000,
      currencyCode: 'USD',
      method: 'CARD_TOKEN',
      providerRef: 'SIM-PAY-SEED-1208-DEP',
      maskedCard: '•••• 4242',
      status: 'CAPTURED',
      isSimulated: true,
      note: 'Check-in deposit hold captured (simulated)',
      createdAt: daysAgo(2),
    },
  });

  // Seed 45 active stays across other occupied rooms + 30 days of historical BI entries
  const occupiedOthers = persistedRooms
    .filter((r) => r.occupancyStatus === 'OCCUPIED' && r.roomNumber !== DEMO_ROOM_NUMBER)
    .slice(0, 45);

  const sampleStays: any[] = [demoStay];
  for (let i = 0; i < occupiedOthers.length; i++) {
    const r = occupiedOthers[i];
    const fn = FIRST_NAMES[(i + 1) % FIRST_NAMES.length];
    const ln = LAST_NAMES[(i * 3) % LAST_NAMES.length];
    const g = await prisma.guest.create({
      data: {
        fullName: `${fn} ${ln}`,
        email: `${fn.toLowerCase()}.${ln.toLowerCase()}.${i}@example.com`,
        phone: `+98 912 400 ${String(1000 + i)}`,
        vipLevel: i % 5 === 0 ? 'GOLD' : i % 9 === 0 ? 'PLATINUM' : 'STANDARD',
        loyaltyPoints: 4500 + i * 1200,
      },
    });
    const res = await prisma.reservation.create({
      data: {
        confirmationCode: `AUR-${100200 + i}`,
        guestId: g.id,
        roomTypeId: r.roomTypeId,
        checkInDate: daysAgo((i % 4) + 1),
        checkOutDate: daysAhead((i % 3) + 1),
        ratePerNightCents: r.roomType.baseRateCents,
        status: 'CHECKED_IN',
        source: i % 3 === 0 ? 'PMS_SIM' : 'DIRECT',
      },
    });
    const s = await prisma.stay.create({
      data: {
        reservationId: res.id,
        guestId: g.id,
        roomId: r.id,
        actualCheckInAt: daysAgo((i % 4) + 1),
        expectedCheckOutAt: daysAhead((i % 3) + 1),
        status: 'ACTIVE',
      },
    });
    sampleStays.push(s);
    const f = await prisma.folio.create({
      data: { folioNumber: `FOL-${r.roomNumber}-01`, stayId: s.id, status: 'OPEN' },
    });
    await prisma.folioEntry.create({
      data: {
        folioId: f.id,
        idempotencyKey: `seed:room:${r.roomNumber}`,
        type: 'ROOM_CHARGE',
        status: 'POSTED',
        departmentCode: 'RECEPTION',
        description: `${r.roomType.nameEn} — Stay Charge`,
        amountCents: r.roomType.baseRateCents * 2,
        taxCents: Math.round(r.roomType.baseRateCents * 0.2),
        totalCents: Math.round(r.roomType.baseRateCents * 2.2),
        postedAt: daysAgo(i % 20),
      },
    });
  }

  // Generate 30 days of historical revenue entries on NON-demo sample folios so Room 1208's bill stays realistic
  const histEntries: any[] = [];
  const allFolios = await prisma.folio.findMany({
    where: { id: { not: demoFolio.id } },
    take: 25,
  });
  for (let day = 0; day < 30; day++) {
    const dt = daysAgo(day);
    const fTarget = allFolios[day % allFolios.length];
    histEntries.push(
      {
        folioId: fTarget.id,
        idempotencyKey: `seed:hist:room:${day}`,
        type: 'ROOM_CHARGE',
        status: 'POSTED',
        departmentCode: 'RECEPTION',
        description: `Daily Room Revenue Batch (Day -${day})`,
        amountCents: 3600000 + Math.round(pseudoRand(day + 7) * 950000),
        taxCents: 360000,
        totalCents: 3960000 + Math.round(pseudoRand(day + 7) * 950000),
        postedAt: dt,
      },
      {
        folioId: fTarget.id,
        idempotencyKey: `seed:hist:fnb:${day}`,
        type: 'RESTAURANT',
        status: 'POSTED',
        departmentCode: 'RESTAURANT',
        description: `Restaurant & In-Room Dining Settlement (Day -${day})`,
        amountCents: 420000 + Math.round(pseudoRand(day + 17) * 280000),
        taxCents: 42000,
        serviceChargeCents: 21000,
        totalCents: 483000 + Math.round(pseudoRand(day + 17) * 280000),
        postedAt: dt,
      },
      {
        folioId: fTarget.id,
        idempotencyKey: `seed:hist:lnd:${day}`,
        type: 'LAUNDRY',
        status: 'POSTED',
        departmentCode: 'LAUNDRY',
        description: `Valet Laundry Daily Posting (Day -${day})`,
        amountCents: 82000 + Math.round(pseudoRand(day + 31) * 55000),
        taxCents: 8200,
        totalCents: 90200 + Math.round(pseudoRand(day + 31) * 55000),
        postedAt: dt,
      },
      {
        folioId: fTarget.id,
        idempotencyKey: `seed:hist:spa:${day}`,
        type: 'SPA',
        status: 'POSTED',
        departmentCode: 'SPA',
        description: `Thermal Spa & Wellness Daily Posting (Day -${day})`,
        amountCents: 115000 + Math.round(pseudoRand(day + 43) * 90000),
        taxCents: 11500,
        totalCents: 126500 + Math.round(pseudoRand(day + 43) * 90000),
        postedAt: dt,
      },
    );
  }
  await prisma.folioEntry.createMany({ data: histEntries });

  // 6. Restaurant, Working Hours, Menu (linked to generated photography!), Tables & Sample Orders
  const restaurant = await prisma.restaurant.create({
    data: {
      hotelId: hotel.id,
      code: 'SAFFRON-TABLE',
      nameEn: 'Maison Aurelia Dining',
      nameFa: 'رستوران مزون آورلیا',
      description: 'Contemporary Persian-Mediterranean fine dining and 24-hour in-room culinary service.',
      cuisineType: 'Persian & Mediterranean Fine Dining',
      isOpen: true,
    },
  });

  for (let dow = 0; dow < 7; dow++) {
    await prisma.restaurantWorkingHours.create({
      data: { restaurantId: restaurant.id, dayOfWeek: dow, openTime: '06:30', closeTime: '23:30' },
    });
  }

  const catBreakfast = await prisma.menuCategory.create({ data: { restaurantId: restaurant.id, code: 'BREAKFAST', nameEn: 'Breakfast & Morning', nameFa: 'صبحانه و آغاز روز', sortOrder: 1, mealPeriod: 'BREAKFAST' } });
  const catMains = await prisma.menuCategory.create({ data: { restaurantId: restaurant.id, code: 'MAINS', nameEn: 'Signature Mains', nameFa: 'غذاهای اصلی ویژه', sortOrder: 2, mealPeriod: 'ALL_DAY' } });
  const catPersian = await prisma.menuCategory.create({ data: { restaurantId: restaurant.id, code: 'PERSIAN', nameEn: 'Royal Persian Grill', nameFa: 'کباب و اصیل ایرانی', sortOrder: 3, mealPeriod: 'DINNER' } });
  const catDessert = await prisma.menuCategory.create({ data: { restaurantId: restaurant.id, code: 'DESSERT', nameEn: 'Patisserie & Drinks', nameFa: 'شیرینی و نوشیدنی', sortOrder: 4, mealPeriod: 'DESSERT' } });

  const menuSeeds = [
    { categoryId: catMains.id, sku: 'M-01', nameEn: 'Saffron Seafood Risotto', nameFa: 'ریزوتو زعفرانی دریایی', descriptionEn: 'Carnaroli rice finished with Khorasan saffron, pan-seared scallops, and herb oil.', descriptionFa: 'برنج کارنارولی با زعفران خراسان و اسکالوپ گریل‌شده.', ingredientsEn: 'Carnaroli rice, saffron, scallops, aged parmesan, fish fumet', priceCents: 3800, imageUrl: '/images/dining-saffron-risotto.jpg', prepTimeMins: 22, allergens: ['Shellfish', 'Dairy'], tags: ['Chef Signature', 'Gluten-Free'], mods: ['Extra saffron', 'No parmesan'], featured: true },
    { categoryId: catMains.id, sku: 'M-02', nameEn: 'Mediterranean Grilled Sea Bass', nameFa: 'ماهی سی‌باس مدیترانه‌ای', descriptionEn: 'Crispy-skin sea bass with lemon herb emulsion, charred asparagus, and shaved fennel.', descriptionFa: 'فیله سی‌باس با امولسیون لیمو، مارچوبه کبابی و رازیانه.', ingredientsEn: 'Sea bass fillet, lemon, asparagus, fennel, olive oil', priceCents: 4200, imageUrl: '/images/dining-grilled-sea-bass.jpg', prepTimeMins: 20, allergens: ['Fish'], tags: ['Healthy', 'Gluten-Free'], mods: ['Lemon on side', 'Well done'], featured: true },
    { categoryId: catMains.id, sku: 'M-03', nameEn: 'Artisanal Wagyu Burger', nameFa: 'برگر واگیو دست‌ساز', descriptionEn: 'Seared Wagyu beef on toasted brioche, aged Gruyère, truffle aioli, and golden fries.', descriptionFa: 'گوشت واگیو روی نان بریوش با پنیر گرویر و سیب‌زمینی ترافل.', ingredientsEn: 'Wagyu beef, brioche, Gruyère, shallots, black truffle aioli', priceCents: 3400, imageUrl: '/images/dining-wagyu-burger.jpg', prepTimeMins: 18, allergens: ['Gluten', 'Dairy', 'Egg'], tags: ['Popular'], mods: ['Medium', 'Medium Well', 'No shallots'], featured: true },
    { categoryId: catPersian.id, sku: 'M-04', nameEn: 'Royal Persian Saffron Kebab', nameFa: 'کباب بره زعفرانی سلطنتی', descriptionEn: 'Charcoal-grilled lamb tenderloin over jeweled barberry saffron basmati rice.', descriptionFa: 'فیله بره کبابی با زرشک‌پلو و برنج زعفرانی معطر.', ingredientsEn: 'Lamb tenderloin, saffron, basmati rice, barberries, pistachios', priceCents: 4600, imageUrl: '/images/dining-persian-kebab.jpg', prepTimeMins: 25, allergens: ['Tree Nuts'], tags: ['Halal', 'Signature', 'Gluten-Free'], mods: ['Extra grilled tomato', 'Double saffron rice'], featured: true },
    { categoryId: catBreakfast.id, sku: 'M-05', nameEn: 'Aurelia Grand Breakfast Tray', nameFa: 'سینی صبحانه بزرگ آورلیا', descriptionEn: 'Poached eggs royale, French croissants, seasonal figs, fresh orange juice, and estate coffee.', descriptionFa: 'تخم‌مرغ رویال، کروسان فرانسوی، انجیر تازه، آب‌پرتقال و قهوه.', ingredientsEn: 'Organic eggs, butter croissants, smoked salmon, figs, berries', priceCents: 2800, imageUrl: '/images/dining-breakfast-tray.jpg', prepTimeMins: 15, allergens: ['Gluten', 'Dairy', 'Egg', 'Fish'], tags: ['Room Service Favorite'], mods: ['Decaf coffee', 'Gluten-free bread'], featured: false },
    { categoryId: catDessert.id, sku: 'M-06', nameEn: 'Rose & Pistachio Mille-Feuille', nameFa: 'میل‌فوی گلاب و پسته', descriptionEn: 'Delicate caramelized puff pastry layered with rosewater diplomat cream and Iranian pistachios.', descriptionFa: 'خمیر هزارلای کاراملی با کرم گلاب و پسته ایرانی.', ingredientsEn: 'Puff pastry, rosewater cream, green pistachios, raspberry coulis', priceCents: 1800, imageUrl: '/images/dining-dessert-pistachio.jpg', prepTimeMins: 10, allergens: ['Gluten', 'Dairy', 'Tree Nuts'], tags: ['Vegetarian'], mods: ['No rosewater'], featured: false },
    { categoryId: catBreakfast.id, sku: 'M-07', nameEn: 'Avocado & Poached Egg Tartine', nameFa: 'تارتین آووکادو و تخم‌مرغ', descriptionEn: 'Sourdough toast with smashed avocado, chili threads, and two poached eggs.', descriptionFa: 'نان خمیرترش با آووکادو و تخم‌مرغ ارگانیک.', ingredientsEn: 'Sourdough, avocado, eggs, lemon zest', priceCents: 2100, imageUrl: '/images/dining-breakfast-tray.jpg', prepTimeMins: 12, allergens: ['Gluten', 'Egg'], tags: ['Vegetarian'], mods: ['No chili'], featured: false },
    { categoryId: catPersian.id, sku: 'M-08', nameEn: 'Joojeh Saffron Chicken Skewers', nameFa: 'جوجه‌کباب زعفرانی', descriptionEn: 'Free-range chicken marinated in yogurt, saffron, and lime grilled over charcoal.', descriptionFa: 'سینه مرغ مرینیت‌شده با ماست و زعفران روی زغال.', ingredientsEn: 'Chicken, saffron, Greek yogurt, lime', priceCents: 3100, imageUrl: '/images/dining-persian-kebab.jpg', prepTimeMins: 20, allergens: ['Dairy'], tags: ['Halal', 'Gluten-Free'], mods: ['Spicy sumac'], featured: false },
    { categoryId: catMains.id, sku: 'M-09', nameEn: 'Herb-Crusted Rack of Lamb', nameFa: 'دنده بره با سبزیجات معطر', descriptionEn: 'Roasted lamb rack with rosemary jus and truffle potato mousseline.', descriptionFa: 'دنده بره برشته با سس رزماری و پوره ترافل.', ingredientsEn: 'Lamb rack, rosemary, butter, truffle oil', priceCents: 5200, imageUrl: '/images/dining-persian-kebab.jpg', prepTimeMins: 28, allergens: ['Dairy'], tags: ['Chef Signature'], mods: ['Medium Rare', 'Medium'], featured: false },
    { categoryId: catDessert.id, sku: 'M-10', nameEn: 'Persian Cardamom Tea Pot', nameFa: 'قوری چای هل ایرانی', descriptionEn: 'Single-estate Lahijan black tea infused with crushed green cardamom & saffron rock candy.', descriptionFa: 'چای سیاه لاهیجان با هل سبز و نبات زعفرانی.', ingredientsEn: 'Black tea, green cardamom, saffron', priceCents: 1200, imageUrl: '/images/dining-dessert-pistachio.jpg', prepTimeMins: 6, allergens: [], tags: ['Vegan', 'Caffeine'], mods: ['Mint leaves'], featured: false },
    { categoryId: catDessert.id, sku: 'M-11', nameEn: 'Fresh Pomegranate Elixir', nameFa: 'شربت انار تازه', descriptionEn: 'Cold-pressed highland pomegranate juice with rose petals and sparkling mineral water.', descriptionFa: 'آب انار تازه با گلبرگ رز و آب معدنی گازدار.', ingredientsEn: 'Pomegranate, sparkling water, mint', priceCents: 1100, imageUrl: '/images/dining-breakfast-tray.jpg', prepTimeMins: 5, allergens: [], tags: ['Vegan', 'Zero Proof'], mods: ['No ice'], featured: false },
    { categoryId: catMains.id, sku: 'M-12', nameEn: 'Wild Mushroom Truffle Pasta', nameFa: 'پاستا قارچ وحشی و ترافل', descriptionEn: 'Handmade tagliatelle tossed with porcini mushrooms, black truffle paste, and thyme.', descriptionFa: 'تالیاتله دست‌ساز با قارچ پورچینی و ترافل سیاه.', ingredientsEn: 'Pasta, porcini, truffle paste, cream, thyme', priceCents: 3200, imageUrl: '/images/dining-saffron-risotto.jpg', prepTimeMins: 16, allergens: ['Gluten', 'Dairy'], tags: ['Vegetarian'], mods: ['Extra truffle'], featured: false },
  ];

  const createdMenu: any[] = [];
  for (const m of menuSeeds) {
    const item = await prisma.menuItem.create({
      data: {
        restaurantId: restaurant.id,
        categoryId: m.categoryId,
        sku: m.sku,
        nameEn: m.nameEn,
        nameFa: m.nameFa,
        descriptionEn: m.descriptionEn,
        descriptionFa: m.descriptionFa,
        ingredientsEn: m.ingredientsEn,
        priceCents: m.priceCents,
        imageUrl: m.imageUrl,
        prepTimeMins: m.prepTimeMins,
        allergensJson: JSON.stringify(m.allergens),
        dietaryTagsJson: JSON.stringify(m.tags),
        modifiersJson: JSON.stringify(m.mods),
        isAvailable: true,
        isRoomService: true,
        isFeatured: m.featured,
      },
    });
    createdMenu.push(item);
  }

  for (let t = 1; t <= 12; t++) {
    await prisma.restaurantTable.create({
      data: {
        restaurantId: restaurant.id,
        tableNumber: `T${String(t).padStart(2, '0')}`,
        capacity: t % 3 === 0 ? 6 : t % 2 === 0 ? 4 : 2,
        zone: t <= 4 ? 'Terrace' : t <= 8 ? 'Main Dining' : 'Private Salon',
        status: t <= 3 ? 'OCCUPIED' : t <= 5 ? 'RESERVED' : 'AVAILABLE',
      },
    });
  }

  // Active Restaurant Orders for immediate KDS demonstration
  const ordStatuses = ['NEW', 'ACCEPTED', 'PREPARING', 'READY'];
  for (let i = 0; i < 4; i++) {
    const s = sampleStays[i + 1];
    const m = createdMenu[i % createdMenu.length];
    await prisma.restaurantOrder.create({
      data: {
        orderNumber: `ORD-DEMO-${101 + i}`,
        restaurantId: restaurant.id,
        roomId: s.roomId,
        stayId: s.id,
        orderType: i % 2 === 0 ? 'ROOM_SERVICE' : 'DINE_IN',
        tableNumber: i % 2 === 1 ? `T0${i + 1}` : null,
        guestName: `Guest #${i + 1}`,
        status: ordStatuses[i],
        priority: i === 0 ? 'VIP' : 'NORMAL',
        subtotalCents: m.priceCents * 2,
        serviceChargeCents: Math.round(m.priceCents * 0.1),
        taxCents: Math.round(m.priceCents * 0.21),
        totalCents: Math.round(m.priceCents * 2.31),
        folioStatus: i >= 1 ? 'PENDING' : 'NOT_POSTED',
        acceptedAt: i >= 1 ? new Date(Date.now() - 8 * 60000) : null,
        items: {
          create: {
            menuItemId: m.id,
            nameEn: m.nameEn,
            nameFa: m.nameFa,
            quantity: 2,
            unitPriceCents: m.priceCents,
            lineTotalCents: m.priceCents * 2,
          },
        },
      },
    });
  }

  // 7. Laundry Config, Hours & Active Orders
  const laundrySeeds = [
    { code: 'L-SHIRT-WF', garmentType: 'SHIRT', serviceType: 'WASH_FOLD', nameEn: 'Dress Shirt — Wash & Fold', nameFa: 'پیراهن — شستشو و تا', priceCents: 900, turnaroundHours: 24 },
    { code: 'L-SHIRT-PI', garmentType: 'SHIRT', serviceType: 'PRESS_IRON', nameEn: 'Dress Shirt — Press & Iron', nameFa: 'پیراهن — اتوکشی بخار', priceCents: 600, turnaroundHours: 6 },
    { code: 'L-SUIT-DC', garmentType: 'SUIT', serviceType: 'DRY_CLEAN', nameEn: 'Two-Piece Suit — Dry Clean', nameFa: 'کت و شلوار — خشکشویی', priceCents: 2800, turnaroundHours: 24 },
    { code: 'L-DRESS-DC', garmentType: 'DRESS', serviceType: 'DRY_CLEAN', nameEn: 'Evening Dress — Dry Clean', nameFa: 'لباس مجلسی — خشکشویی', priceCents: 3200, turnaroundHours: 36 },
    { code: 'L-TROU-PI', garmentType: 'TROUSERS', serviceType: 'PRESS_IRON', nameEn: 'Trousers — Steam Press', nameFa: 'شلوار — اتوی بخار', priceCents: 800, turnaroundHours: 8 },
    { code: 'L-COAT-DC', garmentType: 'COAT', serviceType: 'DRY_CLEAN', nameEn: 'Wool Overcoat — Dry Clean', nameFa: 'پالتو پشمی — خشکشویی', priceCents: 3500, turnaroundHours: 48 },
    { code: 'L-SILK-DL', garmentType: 'DELICATE', serviceType: 'DELICATE_CARE', nameEn: 'Silk Scarf / Blouse — Delicate', nameFa: 'ابریشم و ظریف — مراقبت ویژه', priceCents: 1800, turnaroundHours: 24 },
    { code: 'L-CAS-WF', garmentType: 'LINEN', serviceType: 'WASH_FOLD', nameEn: 'Casual Bundle (5 pcs)', nameFa: 'بسته لباس روزمره (۵ تکه)', priceCents: 2400, turnaroundHours: 18 },
  ];
  const laundryConfigs = await Promise.all(
    laundrySeeds.map((l) => prisma.laundryServiceConfig.create({ data: { ...l, expressFeeCents: 700, isAvailable: true } })),
  );
  for (let dow = 0; dow < 7; dow++) {
    await prisma.laundryWorkingHours.create({ data: { dayOfWeek: dow } });
  }
  const lndStatuses = ['NEW', 'COLLECTED', 'WASHING', 'IRONING', 'READY'];
  for (let i = 0; i < 5; i++) {
    const s = sampleStays[i + 2];
    const lc = laundryConfigs[i % laundryConfigs.length];
    await prisma.laundryOrder.create({
      data: {
        trackingNumber: `LND-DEMO-${201 + i}`,
        roomId: s.roomId,
        stayId: s.id,
        assignedEmployeeId: i >= 1 ? laundryEmps[i % laundryEmps.length]?.id : null,
        status: lndStatuses[i],
        isExpress: i === 0 || i === 3,
        pickupWindow: 'Within 30 minutes',
        estimatedReadyAt: daysAhead(1),
        subtotalCents: lc.priceCents * 2,
        expressFeeCents: i === 0 || i === 3 ? 1400 : 0,
        taxCents: Math.round(lc.priceCents * 0.2),
        totalCents: Math.round(lc.priceCents * 2.2) + (i === 0 || i === 3 ? 1400 : 0),
        folioStatus: i >= 1 ? 'PENDING' : 'NOT_POSTED',
        items: {
          create: {
            serviceConfigId: lc.id,
            garmentLabelEn: lc.nameEn,
            garmentLabelFa: lc.nameFa,
            serviceType: lc.serviceType,
            quantity: 2,
            unitPriceCents: lc.priceCents,
            lineTotalCents: lc.priceCents * 2,
          },
        },
      },
    });
  }

  // 8. Housekeeping Tasks & Lost & Found
  const dirtyRooms = persistedRooms.filter((r) => r.housekeepingStatus === 'DIRTY').slice(0, 12);
  for (let i = 0; i < dirtyRooms.length; i++) {
    await prisma.housekeepingTask.create({
      data: {
        roomId: dirtyRooms[i].id,
        taskType: i % 4 === 0 ? 'TURNDOWN' : i % 3 === 0 ? 'EXTRA_TOWELS' : 'FULL_CLEAN',
        status: i < 4 ? 'PENDING' : i < 8 ? 'ASSIGNED' : 'IN_PROGRESS',
        priority: i % 3 === 0 ? 'HIGH' : 'MEDIUM',
        assignedEmployeeId: i >= 4 ? hkEmps[i % hkEmps.length]?.id : null,
        checklistJson: JSON.stringify([
          { label: 'Refresh Italian bed linens', done: i >= 8 },
          { label: 'Sanitize marble bath & mirror', done: i >= 9 },
          { label: 'Restock water & toiletries', done: false },
          { label: 'Vacuum & terrace check', done: false },
        ]),
      },
    });
  }
  await prisma.lostAndFoundItem.createMany({
    data: [
      { code: 'LF-1001', roomId: roomByNum.get('405')?.id, location: 'Room 405 Safe', itemName: 'Silver Cufflinks', description: 'Pair of engraved cufflinks in velvet pouch', category: 'JEWELRY', foundBy: 'Zahra Moradi', status: 'STORED' },
      { code: 'LF-1002', location: 'Grand Lobby Lounge', itemName: 'Leather Passport Holder', description: 'Black Montblanc holder (empty)', category: 'PERSONAL', foundBy: 'Mina Karimi', status: 'STORED' },
      { code: 'LF-1003', roomId: roomByNum.get('812')?.id, location: 'Room 812 Desk', itemName: 'USB-C Power Adapter', description: 'White 65W charger', category: 'ELECTRONICS', foundBy: 'Hamed Jalali', status: 'RETURNED', claimedByGuest: 'Elena Voss', resolvedAt: daysAgo(1) },
    ],
  });

  // 9. Maintenance Assets, Tickets & Preventive Schedules
  const assetHvac = await prisma.asset.create({ data: { assetCode: 'AST-HVAC-01', name: 'Central Chiller Unit A', category: 'HVAC', location: 'Roof Mechanical Floor', status: 'OPERATIONAL' } });
  const assetElv = await prisma.asset.create({ data: { assetCode: 'AST-ELV-02', name: 'Tower Express Elevator 2', category: 'ELEVATOR', location: 'Core Shaft B', status: 'OPERATIONAL' } });
  await prisma.asset.create({ data: { assetCode: 'AST-LND-01', name: 'Commercial Steam Press #1', category: 'LAUNDRY', location: 'B1 Laundry Plant', status: 'OPERATIONAL' } });

  await prisma.maintenanceTicket.createMany({
    data: [
      { ticketNumber: 'MNT-3001', roomId: roomByNum.get('1014')?.id, assetId: assetHvac.id, title: 'HVAC Thermostat Unresponsive', description: 'Room fails to drop below 24°C — compressor valve replacement pending.', category: 'HVAC', priority: 'URGENT', status: 'WAITING_PARTS', blocksRoom: true, escalatedToManagement: true, assignedEmployeeId: mntEmps[0]?.id },
      { ticketNumber: 'MNT-3002', roomId: roomByNum.get('708')?.id, title: 'Rainfall Shower Seal Leak', description: 'Minor drip beneath glass enclosure requiring silicone reseal.', category: 'PLUMBING', priority: 'HIGH', status: 'IN_PROGRESS', blocksRoom: true, assignedEmployeeId: mntEmps[1]?.id },
      { ticketNumber: 'MNT-3003', roomId: roomByNum.get('319')?.id, title: 'Bedside Reading Lamp Flicker', description: 'Left sconce dimmer needs LED driver swap.', category: 'ELECTRICAL', priority: 'LOW', status: 'NEW', blocksRoom: false },
      { ticketNumber: 'MNT-3004', assetId: assetElv.id, title: 'Elevator Door Calibration', description: 'Smoothness audit requested by lobby staff.', category: 'ELEVATOR', priority: 'MEDIUM', status: 'ASSIGNED', assignedEmployeeId: mntEmps[0]?.id },
    ],
  });

  await prisma.preventiveSchedule.createMany({
    data: [
      { title: 'Chiller Filter & Coil Inspection', category: 'HVAC', location: 'Roof Mechanical Floor', frequencyDays: 30, nextDueAt: daysAhead(3), assignedTeam: 'HVAC Team', status: 'DUE' },
      { title: 'Thermal Pool Water Quality Audit', category: 'PLUMBING', location: 'B1 Spa Sanctuary', frequencyDays: 7, nextDueAt: daysAhead(1), assignedTeam: 'Engineering', status: 'SCHEDULED' },
      { title: 'Emergency Generator Load Test', category: 'ELECTRICAL', location: 'Basement Vault', frequencyDays: 30, nextDueAt: daysAhead(12), assignedTeam: 'Electrical Team', status: 'SCHEDULED' },
    ],
  });

  // 10. Spa, Concierge, Events, Offers, Directory
  const spaServices = await Promise.all([
    prisma.spaService.create({ data: { code: 'SPA-THERMAL', nameEn: 'Aurelia Signature Thermal Ritual', nameFa: 'آیین درمانی حرارتی آورلیا', descriptionEn: 'Full-body stone pool immersion followed by warm basalt massage.', descriptionFa: 'غوطه‌وری در استخر سنگ بازالت همراه با ماساژ سنگ داغ.', durationMins: 90, priceCents: 19500, category: 'THERMAL', imageUrl: '/images/spa-wellness.jpg' } }),
    prisma.spaService.create({ data: { code: 'SPA-AROMA', nameEn: 'Saffron & Rose Aromatherapy Massage', nameFa: 'ماساژ آروماتراپی زعفران و رز', descriptionEn: 'Restorative deep massage with organic Persian damask rose oil.', descriptionFa: 'ماساژ عمیق آرامش‌بخش با روغن گل محمدی ارگانیک.', durationMins: 60, priceCents: 14500, category: 'MASSAGE', imageUrl: '/images/spa-wellness.jpg' } }),
    prisma.spaService.create({ data: { code: 'SPA-FACIAL', nameEn: 'Luminance Botanical Facial', nameFa: 'فیشیال گیاهی درخشان‌کننده', descriptionEn: 'Hydrating Swiss cellular facial for radiant travel recovery.', descriptionFa: 'آبرسانی عمیق پوست با فرمولاسیون گیاهی.', durationMins: 60, priceCents: 16000, category: 'FACIAL', imageUrl: '/images/spa-wellness.jpg' } }),
  ]);

  await prisma.spaAppointment.create({
    data: { bookingCode: 'SPA-DEMO-01', spaServiceId: spaServices[1].id, roomId: sampleStays[1].roomId, stayId: sampleStays[1].id, scheduledFor: daysAhead(0.25), therapist: 'Leila Farzin', priceCents: 14500, status: 'CONFIRMED' },
  });

  await prisma.conciergeRequest.createMany({
    data: [
      { requestNumber: 'CNC-DEMO-01', roomId: demoRoom.id, stayId: demoStay.id, type: 'AIRPORT_TRANSFER', title: 'Executive Chauffeur to IKA Airport', details: 'Mercedes S-Class sedan pickup at 18:00', scheduledFor: daysAhead(2), priceCents: 8500, status: 'CONFIRMED' },
      { requestNumber: 'CNC-DEMO-02', roomId: sampleStays[2].roomId, stayId: sampleStays[2].id, type: 'LOCAL_TOUR', title: 'Private Golestan Palace & Bazaar Tour', details: 'English-speaking curator guide', scheduledFor: daysAhead(1), priceCents: 12000, status: 'NEW' },
    ],
  });

  await prisma.eventBooking.createMany({
    data: [
      { eventCode: 'EVT-101', title: 'Caspian Energy Executive Summit', organizer: 'Nordic Forum Group', hallName: 'Grand Ballroom A', startTime: daysAhead(1), endTime: daysAhead(2), attendees: 180, cateringRequired: true, cateringNotes: 'Full buffet + espresso bar', revenueCents: 2450000, status: 'CONFIRMED' },
      { eventCode: 'EVT-102', title: 'Rostami Family Anniversary Gala', organizer: 'Private Client', hallName: 'Skyline Salon', startTime: daysAhead(4), endTime: daysAhead(4), attendees: 65, cateringRequired: true, cateringNotes: '5-course Persian pairing menu', revenueCents: 980000, status: 'CONFIRMED' },
    ],
  });

  await prisma.specialOffer.createMany({
    data: [
      { code: 'OFR-SPA', titleEn: 'Twilight Thermal Sanctuary', titleFa: 'پکیج اسپا غروب', descriptionEn: 'Enjoy 20% off any 90-minute evening ritual booked through your suite tablet.', descriptionFa: '۲۰٪ تخفیف برای رزرو آنلاین آیین‌های ۹۰ دقیقه‌ای اسپا.', category: 'SPA', discountLabel: '20% OFF', imageUrl: '/images/spa-wellness.jpg', validUntil: daysAhead(30), sortOrder: 1 },
      { code: 'OFR-DINING', titleEn: 'Chef’s Saffron Tasting Menu', titleFa: 'منوی تستینگ زعفرانی سرآشپز', descriptionEn: 'Four-course curated dining experience with complimentary welcome elixir.', descriptionFa: 'منوی چهارمرحله‌ای ویژه سرآشپز همراه با نوشیدنی خوش‌آمد.', category: 'DINING', discountLabel: 'COMPLIMENTARY PAIRING', imageUrl: '/images/dining-saffron-risotto.jpg', validUntil: daysAhead(45), sortOrder: 2 },
      { code: 'OFR-EXTEND', titleEn: 'Stay 4 Nights, Save 15%', titleFa: 'اقامت ۴ شب با ۱۵٪ تخفیف', descriptionEn: 'Extend your stay in our Skyline Collection directly through reception.', descriptionFa: 'تمدید اقامت در سوئیت‌های اسکای‌لاین با تخفیف ویژه.', category: 'EXTENDED_STAY', discountLabel: '15% OFF', imageUrl: '/images/suite-interior.jpg', validUntil: daysAhead(60), sortOrder: 3 },
      { code: 'OFR-CHAUFFEUR', titleEn: 'Airport Chauffeur Privilege', titleFa: 'ترانسفر ویژه فرودگاهی', descriptionEn: 'Complimentary outbound sedan transfer for Platinum stays of 4+ nights.', descriptionFa: 'ترانسفر رایگان فرودگاهی برای مهمانان پلاتینیوم.', category: 'EXPERIENCE', discountLabel: 'VIP PRIVILEGE', imageUrl: '/images/concierge-city.jpg', validUntil: daysAhead(30), sortOrder: 4 },
    ],
  });

  await prisma.hotelDirectoryItem.createMany({
    data: [
      { category: 'HOURS', titleEn: 'Maison Aurelia Dining', titleFa: 'رستوران مزون آورلیا', contentEn: 'Breakfast 06:30–10:30 · Lunch 12:00–15:30 · Dinner 18:30–23:30. 24h In-Room Dining.', contentFa: 'صبحانه ۰۶:۳۰–۱۰:۳۰ · ناهار ۱۲:۰۰–۱۵:۳۰ · شام ۱۸:۳۰–۲۳:۳۰.', hours: '06:30 - 23:30', phoneExt: '201', sortOrder: 1 },
      { category: 'FACILITIES', titleEn: 'Thermal Spa & Indoor Pool', titleFa: 'اسپا حرارتی و استخر سرپوشیده', contentEn: 'Level B1 sanctuary featuring heated basalt pool, hammam, steam sauna, and private treatment suites.', contentFa: 'طبقه زیرهمکف ۱: استخر بازالت، حمام سنتی و سونا بخار.', hours: '08:00 - 22:00', phoneExt: '410', sortOrder: 2 },
      { category: 'FACILITIES', titleEn: 'Fitness Atelier', titleFa: 'باشگاه ورزشی', contentEn: 'Technogym equipment, skyline terrace yoga, and personal coaching upon request.', contentFa: 'تجهیزات تکنوجیم و کلاس یوگا.', hours: '06:00 - 23:00', phoneExt: '415', sortOrder: 3 },
      { category: 'EMERGENCY', titleEn: '24/7 Emergency & Medical Desk', titleFa: 'اورژانس و پزشک ۲۴ ساعته', contentEn: 'Immediate duty manager and on-call physician response.', contentFa: 'مدیر کشیک و پزشک مقیم آماده پاسخگویی فوری.', hours: '24/7', phoneExt: '0', sortOrder: 1 },
      { category: 'POLICY', titleEn: 'Check-In / Check-Out & Quiet Hours', titleFa: 'قوانین ورود، خروج و آرامش', contentEn: 'Check-in 14:00, Check-out 12:00. Non-smoking property throughout. Late checkout subject to availability.', contentFa: 'ورود ۱۴:۰۰ و خروج ۱۲:۰۰. استعمال دخانیات در اتاق‌ها ممنوع است.', sortOrder: 1 },
      { category: 'FAQ', titleEn: 'Complimentary Press & Express Laundry', titleFa: 'خدمات لاندری اکسپرس', contentEn: 'Place orders before 11:00 AM for same-day 4-hour express return.', contentFa: 'سفارش‌های قبل از ساعت ۱۱ صبح ظرف ۴ ساعت تحویل می‌گردند.', sortOrder: 1 },
    ],
  });

  // 11. Inventory & Suppliers
  const supFood = await prisma.supplier.create({ data: { code: 'SUP-FOOD', name: 'Caspian Gourmet Purveyors', category: 'FOOD', contactName: 'Behrooz Darvish', email: 'orders@caspiangourmet.example', phone: '+98 21 8800 1122' } });
  const supLin = await prisma.supplier.create({ data: { code: 'SUP-LINEN', name: 'Atelier Cotton & Bath', category: 'HOUSEKEEPING', contactName: 'Laleh Razi', email: 'sales@ateliercotton.example', phone: '+98 21 8800 3344' } });

  await prisma.inventoryItem.createMany({
    data: [
      { sku: 'INV-SAF-01', departmentCode: 'RESTAURANT', nameEn: 'Khorasan Saffron Grade A', nameFa: 'زعفران ممتاز خراسان', unit: 'g', quantity: 140, minThreshold: 100, unitCostCents: 650, supplierId: supFood.id },
      { sku: 'INV-RICE-01', departmentCode: 'RESTAURANT', nameEn: 'Carnaroli Risotto Rice', nameFa: 'برنج کارنارولی', unit: 'kg', quantity: 18, minThreshold: 25, unitCostCents: 900, supplierId: supFood.id },
      { sku: 'INV-DET-01', departmentCode: 'LAUNDRY', nameEn: 'Hypoallergenic Textile Wash', nameFa: 'ماده شوینده ضدحساسیت', unit: 'L', quantity: 22, minThreshold: 30, unitCostCents: 1400, supplierId: supLin.id },
      { sku: 'INV-TWL-01', departmentCode: 'HOUSEKEEPING', nameEn: 'Egyptian Bath Towels (700gsm)', nameFa: 'حوله حمام مصری', unit: 'pcs', quantity: 420, minThreshold: 150, unitCostCents: 1900, supplierId: supLin.id },
      { sku: 'INV-FILT-01', departmentCode: 'MAINTENANCE', nameEn: 'HVAC HEPA Cartridge', nameFa: 'فیلتر هوای هپا', unit: 'pcs', quantity: 8, minThreshold: 12, unitCostCents: 4500 },
    ],
  });

  // 12. Sample Messages, Feedback, Shift Handovers & Simulated Integrations
  await prisma.guestMessage.create({
    data: {
      roomId: demoRoom.id,
      stayId: demoStay.id,
      senderType: 'STAFF',
      category: 'GENERAL',
      subject: 'Welcome to Aurelia',
      body: 'Welcome back, Mr. Rostami! Please let us know anytime we may elevate your stay in Suite 1208.',
      status: 'OPEN',
    },
  });

  await prisma.feedback.createMany({
    data: [
      { roomId: demoRoom.id, stayId: demoStay.id, guestId: darius.id, rating: 5, category: 'OVERALL', comment: 'Effortless suite ambiance and remarkably fast service.' },
      { roomId: sampleStays[1].roomId, stayId: sampleStays[1].id, rating: 5, category: 'DINING', comment: 'The saffron risotto rivals Milan.' },
      { roomId: sampleStays[2].roomId, stayId: sampleStays[2].id, rating: 4, category: 'LAUNDRY', comment: 'Express press returned crisply pressed.' },
      { roomId: sampleStays[3].roomId, stayId: sampleStays[3].id, rating: 5, category: 'SPA', comment: 'Tranquil stone thermal pool.' },
    ],
  });

  await prisma.shiftHandover.create({
    data: {
      employeeId: employees[0].id,
      shift: 'MORNING',
      summary: 'High occupancy (72%+). 12 VIP arrivals scheduled between 14:00 and 18:00.',
      vipNotes: 'Room 1208 (Darius Rostami, Platinum) prefers organic tea & evening turndown.',
      openIssues: 'Room 1014 awaiting HVAC valve replacement (blocked OOO).',
    },
  });

  await prisma.integrationConfig.createMany({
    data: [
      { type: 'PMS', providerName: 'Oracle OPERA / Mews Ready Adapter', status: 'SIMULATED_ACTIVE', isSimulated: true, description: 'Bi-directional reservation, room status, and availability sync (simulated locally).', lastSyncAt: new Date() },
      { type: 'POS', providerName: 'Restaurant POS Bridge', status: 'SIMULATED_ACTIVE', isSimulated: true, description: 'Internal F&B kitchen & dining folio bridge (simulated).', lastSyncAt: new Date() },
      { type: 'PAYMENT', providerName: 'Tokenized Payment Gateway', status: 'SIMULATED_ACTIVE', isSimulated: true, description: 'Zero PAN/CVV storage. Simulated hosted tokenization for demo.', lastSyncAt: new Date() },
      { type: 'MESSAGING', providerName: 'WhatsApp / SMS Concierge Adapter', status: 'SIMULATED_ACTIVE', isSimulated: true, description: 'External guest messaging queue (simulated).', lastSyncAt: new Date() },
      { type: 'OTA', providerName: 'Channel Manager Adapter', status: 'CONFIG_REQUIRED', isSimulated: true, description: 'Booking.com / Expedia inventory sync interface prepared for production.', lastSyncAt: null },
      { type: 'IOT', providerName: 'Room Hardware / IoT (Out of Scope)', status: 'DISCONNECTED', isSimulated: true, description: 'Smart locks, HVAC, and TV hardware are explicitly out of scope for Phase 1.', lastSyncAt: null },
    ],
  });

  await prisma.auditLog.create({
    data: {
      actorRole: 'SYSTEM_ADMIN',
      action: options.reset ? 'DEMO_DATABASE_RESET' : 'DATABASE_INITIAL_SEED',
      entityType: 'Hotel',
      entityId: hotel.code,
      afterJson: JSON.stringify({ rooms: 300, demoRoom: DEMO_ROOM_NUMBER }),
    },
  });

  console.log(`✅ Seeded ${persistedRooms.length} rooms across 12 floors, Room ${DEMO_ROOM_NUMBER} active stay (Darius Rostami), 11 roles, 12 menu items, 8 laundry services.`);
  return {
    roomsCount: persistedRooms.length,
    demoRoomNumber: DEMO_ROOM_NUMBER,
    demoGuest: darius.fullName,
    rolesSeeded: roleDefs.length,
  };
}
