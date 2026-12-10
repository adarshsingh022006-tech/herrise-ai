import test from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from '../src/app.js';
import { demoStore } from '../src/services/demoStore.js';

let server;
let baseUrl;

function extractCookie(res) {
  const raw = res.headers.get('set-cookie');
  if (!raw) return '';
  return raw.split(';')[0];
}

test.before(async () => {
  await demoStore.ensureSeeded();
  const app = createApp();
  server = app.listen(0);
  const address = server.address();
  baseUrl = `http://127.0.0.1:${address.port}/api`;
});

test.after(() => {
  server?.close();
});

test('Protected routes reject unauthenticated requests', async () => {
  const res = await fetch(`${baseUrl}/transactions`);
  assert.equal(res.status, 401);
});

test('Registration, onboarding, transaction CRUD, and ownership isolation work end-to-end', async () => {
  // 1. Register user A
  const regA = await fetch(`${baseUrl}/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: 'Meena Test',
      email: 'meena.test@example.com',
      password: 'Password123!',
      preferredLanguage: 'en',
    }),
  });
  assert.equal(regA.status, 201);
  const cookieA = extractCookie(regA);
  assert.ok(cookieA.includes('herrise_token='));

  // 2. Reject negative transaction
  const badTx = await fetch(`${baseUrl}/transactions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Cookie: cookieA },
    body: JSON.stringify({
      date: '2026-11-10',
      type: 'income',
      amount: -500,
      category: 'sales',
      notes: 'Invalid negative',
    }),
  });
  assert.equal(badTx.status, 400);

  // 3. Create valid transaction for user A
  const goodTx = await fetch(`${baseUrl}/transactions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Cookie: cookieA },
    body: JSON.stringify({
      date: '2026-11-10',
      type: 'income',
      amount: 12500,
      category: 'sales',
      notes: 'Tailoring festive orders',
    }),
  });
  assert.equal(goodTx.status, 201);
  const { transaction } = await goodTx.json();
  assert.equal(transaction.amount, 12500);

  // 4. Register user B and ensure user B cannot delete user A's transaction
  const regB = await fetch(`${baseUrl}/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: 'Sunita Test',
      email: 'sunita.test@example.com',
      password: 'Password123!',
    }),
  });
  assert.equal(regB.status, 201);
  const cookieB = extractCookie(regB);

  const crossDelete = await fetch(`${baseUrl}/transactions/${transaction._id}`, {
    method: 'DELETE',
    headers: { Cookie: cookieB },
  });
  assert.equal(crossDelete.status, 404);

  // 5. Entrepreneur cannot access Admin overview
  const adminBlocked = await fetch(`${baseUrl}/admin/overview`, {
    headers: { Cookie: cookieA },
  });
  assert.equal(adminBlocked.status, 403);
});

test('Demo entrepreneur can book and cancel a mentor slot, and admin can access overview', async () => {
  const demoLogin = await fetch(`${baseUrl}/auth/demo-login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ role: 'entrepreneur' }),
  });
  assert.equal(demoLogin.status, 200);
  const cookie = extractCookie(demoLogin);

  const mentorsRes = await fetch(`${baseUrl}/mentors`);
  const { mentors } = await mentorsRes.json();
  assert.ok(mentors.length >= 3);

  const availRes = await fetch(`${baseUrl}/mentors/${mentors[0]._id}/availability`);
  const { slots } = await availRes.json();
  const freeSlot = slots.find((s) => !s.isBooked);
  assert.ok(freeSlot);

  const bookRes = await fetch(`${baseUrl}/consultations`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Cookie: cookie },
    body: JSON.stringify({
      mentorId: mentors[0]._id,
      availabilityId: freeSlot._id,
      topic: 'Bookkeeping checklist review',
      notes: 'Testing slot booking',
    }),
  });
  assert.equal(bookRes.status, 201);
  const { booking } = await bookRes.json();

  const cancelRes = await fetch(`${baseUrl}/consultations/${booking._id}/cancel`, {
    method: 'PATCH',
    headers: { Cookie: cookie },
  });
  assert.equal(cancelRes.status, 200);
  const cancelled = await cancelRes.json();
  assert.equal(cancelled.booking.status, 'cancelled');

  // Admin login and overview
  const adminLogin = await fetch(`${baseUrl}/auth/demo-login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ role: 'admin' }),
  });
  assert.equal(adminLogin.status, 200);
  const adminCookie = extractCookie(adminLogin);

  const overviewRes = await fetch(`${baseUrl}/admin/overview`, {
    headers: { Cookie: adminCookie },
  });
  assert.equal(overviewRes.status, 200);
  const overview = await overviewRes.json();
  assert.ok(overview.stats.totalUsers >= 3);
});

test('Signed session cookie rehydrates registered user & profile across cold serverless instances', async () => {
  const regRes = await fetch(`${baseUrl}/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: 'Kavita Serverless',
      email: 'kavita.serverless@example.com',
      password: 'Password123!',
      preferredLanguage: 'mr',
    }),
  });
  assert.equal(regRes.status, 201);
  let cookie = extractCookie(regRes);

  const onboardRes = await fetch(`${baseUrl}/business/profile`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', Cookie: cookie },
    body: JSON.stringify({
      displayName: 'Kavita Serverless',
      preferredLanguage: 'mr',
      businessName: 'Kavita Boutique',
      category: 'tailoring',
      city: 'Pune',
      state: 'Maharashtra',
      operatingPeriodMonths: 10,
      approxMonthlySales: 30000,
      approxMonthlyExpenses: 18000,
      financialGoals: ['Build emergency buffer'],
    }),
  });
  assert.equal(onboardRes.status, 200);
  const refreshedCookie = extractCookie(onboardRes);
  if (refreshedCookie) cookie = refreshedCookie;

  // Simulate hitting a brand-new cold serverless container where demoStore memory was wiped
  demoStore.initialized = false;
  demoStore.initPromise = null;
  demoStore.users = [];
  demoStore.profiles = [];

  const meRes = await fetch(`${baseUrl}/auth/me`, {
    headers: { Cookie: cookie },
  });
  assert.equal(meRes.status, 200);
  const meData = await meRes.json();
  assert.equal(meData.user.email, 'kavita.serverless@example.com');
  assert.equal(meData.user.onboardingCompleted, true);
  assert.equal(meData.user.preferredLanguage, 'mr');

  const profRes = await fetch(`${baseUrl}/business/profile`, {
    headers: { Cookie: cookie },
  });
  assert.equal(profRes.status, 200);
  const profData = await profRes.json();
  assert.equal(profData.profile.businessName, 'Kavita Boutique');
});
