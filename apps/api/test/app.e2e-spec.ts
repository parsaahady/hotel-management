import 'dotenv/config';
import 'reflect-metadata';
import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { RoleCode } from '@hotel-os/shared';

describe('Aurelia Hotel OS — E2E, 17-Step Demo & Security Verification', () => {
  let app: INestApplication;
  let guestToken = '';
  let restaurantToken = '';
  let laundryToken = '';
  let hkToken = '';
  let receptionToken = '';
  let managerToken = '';
  let adminToken = '';

  let createdOrderId = '';
  let createdLaundryId = '';
  let createdExtensionId = '';
  let room1208Id = '';

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = moduleFixture.createNestApplication();
    await app.init();

    // Reset to clean 300-room baseline before test run
    await request(app.getHttpServer()).post('/api/demo/reset').expect(201);

    const switchRole = async (role: RoleCode) => {
      const res = await request(app.getHttpServer())
        .post('/api/demo/switch-role')
        .send({ role })
        .expect(201);
      return res.body.accessToken as string;
    };

    guestToken = await switchRole(RoleCode.GUEST);
    restaurantToken = await switchRole(RoleCode.RESTAURANT_MANAGER);
    laundryToken = await switchRole(RoleCode.LAUNDRY_MANAGER);
    hkToken = await switchRole(RoleCode.HOUSEKEEPING_MANAGER);
    receptionToken = await switchRole(RoleCode.RECEPTIONIST);
    managerToken = await switchRole(RoleCode.HOTEL_MANAGER);
    adminToken = await switchRole(RoleCode.SYSTEM_ADMIN);
  }, 60000);

  afterAll(async () => {
    await app.close();
  });

  it('GET /api/health returns 300 rooms and demoMode=true', async () => {
    const res = await request(app.getHttpServer()).get('/api/health').expect(200);
    expect(res.body.status).toBe('ok');
    expect(res.body.roomsCount).toBe(300);
    expect(res.body.demoMode).toBe(true);
  });

  it('SECURITY (Anti-IDOR): Room 1208 guest CANNOT access Room 1209 folio (403)', async () => {
    await request(app.getHttpServer())
      .get('/api/guest/room/1209/folio')
      .set('Authorization', `Bearer ${guestToken}`)
      .expect(403);
  });

  it('SECURITY (RBAC): Laundry staff/manager CANNOT read admin audit logs (403)', async () => {
    await request(app.getHttpServer())
      .get('/api/admin/audit-logs')
      .set('Authorization', `Bearer ${laundryToken}`)
      .expect(403);
  });

  it('SECURITY (Unauthenticated): Protected endpoint rejects missing token (401)', async () => {
    await request(app.getHttpServer()).get('/api/rooms').expect(401);
  });

  it('DEMO STEPS 1-6: Room 1208 orders meal → Restaurant accepts → delivers → folio charge posted once', async () => {
    const menuRes = await request(app.getHttpServer())
      .get('/api/guest/room/1208/menu')
      .set('Authorization', `Bearer ${guestToken}`)
      .expect(200);
    const firstItem = menuRes.body.categories[0].items[0];
    expect(firstItem).toBeDefined();

    // Place order
    const orderRes = await request(app.getHttpServer())
      .post('/api/guest/room/1208/orders')
      .set('Authorization', `Bearer ${guestToken}`)
      .send({ items: [{ menuItemId: firstItem.id, quantity: 1 }], orderType: 'ROOM_SERVICE' })
      .expect(201);
    createdOrderId = orderRes.body.id;

    // Accept → Preparing → Ready → Delivered (repeat Delivered twice to confirm idempotency!)
    await request(app.getHttpServer())
      .patch(`/api/restaurant/orders/${createdOrderId}/status`)
      .set('Authorization', `Bearer ${restaurantToken}`)
      .send({ status: 'ACCEPTED' })
      .expect(200);

    await request(app.getHttpServer())
      .patch(`/api/restaurant/orders/${createdOrderId}/status`)
      .set('Authorization', `Bearer ${restaurantToken}`)
      .send({ status: 'PREPARING' })
      .expect(200);

    await request(app.getHttpServer())
      .patch(`/api/restaurant/orders/${createdOrderId}/status`)
      .set('Authorization', `Bearer ${restaurantToken}`)
      .send({ status: 'DELIVERED' })
      .expect(200);

    // Repeat DELIVERED should NOT duplicate folio entry
    await request(app.getHttpServer())
      .patch(`/api/restaurant/orders/${createdOrderId}/status`)
      .set('Authorization', `Bearer ${restaurantToken}`)
      .send({ status: 'DELIVERED' })
      .expect(200);

    const folioRes = await request(app.getHttpServer())
      .get('/api/guest/room/1208/folio')
      .set('Authorization', `Bearer ${guestToken}`)
      .expect(200);

    const matching = folioRes.body.postedEntries.filter(
      (e: any) => e.referenceId === createdOrderId,
    );
    expect(matching.length).toBe(1);
    expect(matching[0].status).toBe('POSTED');
  });

  it('DEMO STEPS 7-11: Room 1208 submits laundry → Laundry assigns & advances → guest sees status', async () => {
    const cat = await request(app.getHttpServer())
      .get('/api/guest/room/1208/laundry/catalog')
      .set('Authorization', `Bearer ${guestToken}`)
      .expect(200);
    const service = cat.body.services[0];

    const lnd = await request(app.getHttpServer())
      .post('/api/guest/room/1208/laundry/orders')
      .set('Authorization', `Bearer ${guestToken}`)
      .send({ items: [{ serviceConfigId: service.id, quantity: 2 }], isExpress: true })
      .expect(201);
    createdLaundryId = lnd.body.id;

    const dash = await request(app.getHttpServer())
      .get('/api/laundry/dashboard')
      .set('Authorization', `Bearer ${laundryToken}`)
      .expect(200);
    const empId = dash.body.employees[0].id;

    await request(app.getHttpServer())
      .patch(`/api/laundry/orders/${createdLaundryId}/assign`)
      .set('Authorization', `Bearer ${laundryToken}`)
      .send({ employeeId: empId })
      .expect(200);

    await request(app.getHttpServer())
      .patch(`/api/laundry/orders/${createdLaundryId}/status`)
      .set('Authorization', `Bearer ${laundryToken}`)
      .send({ status: 'WASHING' })
      .expect(200);

    const guestLaundry = await request(app.getHttpServer())
      .get('/api/guest/room/1208/laundry/orders')
      .set('Authorization', `Bearer ${guestToken}`)
      .expect(200);
    const found = guestLaundry.body.find((o: any) => o.id === createdLaundryId);
    expect(found.status).toBe('WASHING');
  });

  it('DEMO STEPS 12-13: Room 1208 requests cleaning → Housekeeping sees task immediately', async () => {
    const hkReq = await request(app.getHttpServer())
      .post('/api/guest/room/1208/housekeeping/requests')
      .set('Authorization', `Bearer ${guestToken}`)
      .send({ taskType: 'FULL_CLEAN', notes: 'Please refresh towels' })
      .expect(201);

    const tasks = await request(app.getHttpServer())
      .get('/api/housekeeping/tasks')
      .set('Authorization', `Bearer ${hkToken}`)
      .expect(200);
    expect(tasks.body.some((t: any) => t.id === hkReq.body.id)).toBe(true);
  });

  it('DEMO STEPS 14-16: Room 1208 requests stay extension → Reception checks availability & approves', async () => {
    const overview = await request(app.getHttpServer())
      .get('/api/guest/room/1208/overview')
      .set('Authorization', `Bearer ${guestToken}`)
      .expect(200);
    room1208Id = overview.body.room.id;
    const currentOut = new Date(overview.body.stay.expectedCheckOutAt);
    const nextOut = new Date(currentOut.getTime() + 2 * 24 * 3600 * 1000);

    const quote = await request(app.getHttpServer())
      .post('/api/guest/room/1208/stay-extension/quote')
      .set('Authorization', `Bearer ${guestToken}`)
      .send({ requestedCheckOutDate: nextOut.toISOString() })
      .expect(201);
    expect(quote.body.additionalNights).toBe(2);
    expect(quote.body.availability.isSimulated).toBe(true);

    const ext = await request(app.getHttpServer())
      .post('/api/guest/room/1208/stay-extension')
      .set('Authorization', `Bearer ${guestToken}`)
      .send({ requestedCheckOutDate: nextOut.toISOString(), guestNote: 'Business extended' })
      .expect(201);
    createdExtensionId = ext.body.id;
    expect(ext.body.status).toBe('PENDING');

    const approved = await request(app.getHttpServer())
      .post(`/api/reservations/extensions/${createdExtensionId}/approve`)
      .set('Authorization', `Bearer ${receptionToken}`)
      .send({ receptionNote: 'Confirmed' })
      .expect(201);
    expect(approved.body.status).toBe('APPROVED');
  });

  it('DEMO STEP 17: Management BI & Admin audit logs return real persisted data', async () => {
    const bi = await request(app.getHttpServer())
      .get('/api/analytics/overview?period=monthly')
      .set('Authorization', `Bearer ${managerToken}`)
      .expect(200);
    expect(bi.body.kpis.totalRooms).toBe(300);
    expect(bi.body.kpis.totalRevenueCents).toBeGreaterThan(0);

    const audits = await request(app.getHttpServer())
      .get('/api/admin/audit-logs')
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);
    expect(audits.body.length).toBeGreaterThan(0);
  });

  it('SECURITY (Checkout Revocation): Old guest JWT returns 401 after Reception checks out Room 1208', async () => {
    await request(app.getHttpServer())
      .post(`/api/rooms/${room1208Id}/checkout`)
      .set('Authorization', `Bearer ${receptionToken}`)
      .expect(201);

    await request(app.getHttpServer())
      .get('/api/guest/room/1208/overview')
      .set('Authorization', `Bearer ${guestToken}`)
      .expect(401);

    // Restore clean demo state after destructive checkout test
    await request(app.getHttpServer()).post('/api/demo/reset').expect(201);
  });
});
