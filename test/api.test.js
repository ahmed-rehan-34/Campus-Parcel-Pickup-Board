import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { once } from 'node:events';
import { after, before, test } from 'node:test';
import { MongoClient } from 'mongodb';
import { createApp } from '../app.js';
import { seedDemo } from '../server/demo.js';
import { day } from '../server/parcels.js';

const uri = process.env.TEST_MONGODB_URI || 'mongodb://127.0.0.1:27017';
const databaseName = `parcel_test_${randomUUID().replaceAll('-', '')}`;
const staffPassword = 'unit-staff-123';
const studentPassword = 'unit-student-123';
const client = new MongoClient(uri, { serverSelectionTimeoutMS: 3000 });
let db;
let server;
let baseUrl;
let staff;
let student;

function startServer() {
  server = createApp(async () => db).listen(0, '127.0.0.1');
  return once(server, 'listening').then(() => { baseUrl = `http://127.0.0.1:${server.address().port}/api`; });
}

function closeServer() {
  return new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
}

async function call(path, { method = 'GET', cookie, body, requestHeader = true } = {}) {
  const headers = {};
  if (cookie) headers.Cookie = cookie;
  if (method !== 'GET' && requestHeader) headers['X-Parcel-Request'] = '1';
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  const response = await fetch(`${baseUrl}${path}`, { method, headers, body: JSON.stringify(body) });
  return { status: response.status, headers: response.headers, data: response.status === 204 ? null : await response.json() };
}

async function login(username, password) {
  const result = await call('/auth/login', { method: 'POST', body: { username, password } });
  assert.equal(result.status, 200, result.data.message);
  const cookie = result.headers.get('set-cookie');
  assert.match(cookie, /HttpOnly/);
  assert.match(cookie, /SameSite=Strict/);
  return cookie.split(';')[0];
}

function newParcel(tracking) {
  return { recipient: 'Ayesha Khan', studentId: '2024-001', courier: 'TCS', tracking, note: 'Staff only' };
}

before(async () => {
  await client.connect();
  db = client.db(databaseName);
  await seedDemo(db, staffPassword, studentPassword);
  await startServer();
  staff = await login('staff', staffPassword);
  student = await login('student1', studentPassword);
});

after(async () => {
  try {
    if (server?.listening) await closeServer();
    if (db) await db.dropDatabase();
  } finally {
    await client.close();
  }
});

test('seed demo data, hash passwords, and enforce MongoDB schema validation', async () => {
  await seedDemo(db, staffPassword, studentPassword);
  assert.equal(await db.collection('users').countDocuments(), 9);
  assert.equal(await db.collection('parcels').countDocuments(), 8);
  const user = await db.collection('users').findOne({ username: 'staff' });
  assert.match(user.passwordHash, /^[a-f0-9]{32}:[a-f0-9]{128}$/);
  const wrong = await call('/auth/login', { method: 'POST', body: { username: 'staff', password: 'incorrect' } });
  assert.equal(wrong.status, 401);
  assert.equal(wrong.headers.get('set-cookie'), null);
  await assert.rejects(db.collection('parcels').updateOne({ tracking: 'TCS104826' }, { $set: { status: 'unknown' } }), { code: 121 });
});

test('require sign-in, staff authorization, and the application request header', async () => {
  assert.equal((await call('/parcels')).status, 401);
  for (const [path, method, body] of [
    ['/parcels', 'POST', newParcel('DENIED-1')],
    ['/parcels/P-001', 'PATCH', newParcel('DENIED-1')],
    ['/parcels/P-001', 'DELETE'],
    ['/parcels/P-001/notify', 'POST'],
    ['/parcels/P-002/collect', 'POST', { code: 'AAAAAA' }],
    ['/parcels/P-003/return', 'POST'],
  ]) {
    assert.equal((await call(path, { method, body })).status, 401);
    assert.equal((await call(path, { method, body, cookie: student })).status, 403);
  }
  assert.equal((await call('/staff/students', { cookie: student })).status, 403);
  assert.equal((await call('/staff/activity', { cookie: student })).status, 403);
  assert.equal((await call('/parcels', { method: 'POST', cookie: staff, requestHeader: false })).status, 403);
  assert.equal((await call('/parcels/P-002', { cookie: student })).status, 404);
  assert.equal((await call('/parcels/P-002/pickup-plan', { method: 'PUT', cookie: student, body: { planned: true } })).status, 404);
  const own = await call('/parcels', { cookie: student });
  assert.equal(own.data.parcels.length, 2);
  assert.ok(own.data.parcels.every((parcel) => parcel.studentId === '2024-001' && !('note' in parcel)));
  assert.ok(own.data.parcels.find((parcel) => parcel.status === 'notified').code);
  assert.equal(own.data.parcels.find((parcel) => parcel.status === 'arrived').code, undefined);
});

test('validate arrivals, reject duplicate tracking, search, edit, and retain deletion history', async () => {
  const bad = await call('/parcels', { method: 'POST', cookie: staff, body: { ...newParcel('!'), studentId: '2024-444' } });
  assert.equal(bad.status, 422);
  assert.ok(bad.data.fields.studentId && bad.data.fields.tracking);
  const create = await call('/parcels', { method: 'POST', cookie: staff, body: newParcel('TRACK-101') });
  assert.equal(create.status, 201);
  const path = `/parcels/${create.data.id}`;
  assert.equal(create.headers.get('location'), `/api${path}`);
  assert.equal((await call('/parcels', { method: 'POST', cookie: staff, body: newParcel('track-101') })).status, 409);
  assert.equal((await call(path, { method: 'PATCH', cookie: staff, body: { ...newParcel('TRACK-101'), courier: 'Pakistan Post' } })).status, 200);
  assert.equal((await call(path, { cookie: staff })).data.parcel.courier, 'Pakistan Post');
  assert.equal((await call(path, { cookie: staff })).data.parcel.code, undefined);
  assert.equal((await call('/parcels?q=track-101&status=arrived', { cookie: staff })).data.parcels.length, 1);
  assert.equal((await call('/parcels?q=.%2A', { cookie: staff })).data.parcels.length, 0);
  assert.equal((await call('/parcels?status=invalid', { cookie: staff })).status, 422);
  assert.equal((await call(path, { method: 'DELETE', cookie: staff })).status, 204);
  assert.equal((await call(path, { cookie: staff })).status, 404);
  const history = await call('/staff/activity', { cookie: staff });
  assert.ok(history.data.events.some((item) => item.parcelId === create.data.id && item.description.includes('deleted')));
  assert.equal((await call('/parcels', { method: 'POST', cookie: staff, body: newParcel('TRACK-101') })).status, 201);
});

test('notify, share pickup plans with staff, and collect with the correct code', async () => {
  const path = '/parcels/P-001';
  assert.equal((await call(`${path}/pickup-plan`, { method: 'PUT', cookie: student, body: { planned: true } })).status, 409);
  assert.equal((await call(`${path}/notify`, { method: 'POST', cookie: staff })).status, 200);
  assert.equal((await call(path, { method: 'DELETE', cookie: staff })).status, 409);
  const own = await call(path, { cookie: student });
  const { code } = own.data.parcel;
  assert.match(code, /^[A-Z0-9]{6}$/);
  const plan = (planned, cookie = student) => call(`${path}/pickup-plan`, { method: 'PUT', cookie, body: { planned } });
  assert.equal((await plan(true, staff)).status, 403);
  assert.equal((await plan('true')).status, 422);
  assert.equal((await plan(true)).status, 200);
  assert.equal((await plan(true)).status, 200);
  const list = () => call('/parcels?pickup=today', { cookie: staff });
  const today = await list();
  assert.equal(today.data.expectingPickup, 1);
  assert.equal(today.data.parcels[0].id, 'P-001');
  assert.equal((await plan(false)).status, 200);
  assert.equal((await list()).data.expectingPickup, 0);
  const stored = await db.collection('parcels').findOne({ _id: 'P-001' });
  assert.equal(stored.events.filter((item) => item.description === 'Student plans to collect today.').length, 1);
  await db.collection('parcels').updateOne({ _id: 'P-001' }, { $set: { pickupDay: '2000-01-01' } });
  assert.equal((await list()).data.expectingPickup, 0);
  assert.equal((await plan(true)).status, 200);
  const collect = (code) => call(`${path}/collect`, { method: 'POST', cookie: staff, body: { code } });
  assert.equal((await collect('bad')).status, 422);
  assert.equal((await collect('000000')).status, 422);
  assert.equal((await collect(code.toLowerCase())).status, 200);
  assert.equal((await collect(code)).status, 409);
  assert.equal((await list()).data.expectingPickup, 0);
  const final = await call(path, { cookie: student });
  assert.equal(final.data.parcel.status, 'collected');
  assert.equal(final.data.parcel.code, undefined);
});

test('flag overdue parcels once and return an unclaimed delivery', async () => {
  await db.collection('parcels').updateOne({ _id: 'P-006' }, { $set: { arrivedAt: new Date(Date.now() - 8 * day) } });
  const path = '/parcels/P-006';
  await Promise.all([call('/parcels', { cookie: staff }), call('/parcels', { cookie: staff })]);
  const row = await db.collection('parcels').findOne({ _id: 'P-006' });
  assert.equal(row.status, 'unclaimed');
  assert.equal(row.events.filter((item) => item.description === 'Parcel flagged as unclaimed.').length, 1);
  assert.equal((await call(`${path}/return`, { method: 'POST', cookie: staff })).status, 200);
  assert.equal((await call(path, { cookie: staff })).data.parcel.status, 'returned');
});

test('limit repeated incorrect pickup codes and simultaneous duplicate arrivals', async () => {
  for (let number = 1; number <= 5; number++) {
    const result = await call('/parcels/P-002/collect', { method: 'POST', cookie: staff, body: { code: '000000' } });
    assert.equal(result.status, number === 5 ? 429 : 422);
    if (number === 5) assert.equal(result.headers.get('retry-after'), '60');
  }
  const attempts = await Promise.all([1, 2].map(() => call('/parcels', {
    method: 'POST', cookie: staff, body: newParcel('RACE-500'),
  })));
  assert.deepEqual(attempts.map(({ status }) => status).sort(), [201, 409]);
});

test('persist sessions and records across an API restart, then invalidate the cookie on logout', async () => {
  await closeServer();
  await startServer();
  const identity = await call('/auth/me', { cookie: staff });
  assert.equal(identity.data.user.role, 'staff');
  assert.equal(identity.data.user.passwordHash, undefined);
  assert.equal((await call('/parcels/P-001', { cookie: staff })).data.parcel.status, 'collected');
  assert.equal((await call('/auth/logout', { method: 'POST', cookie: staff })).status, 204);
  assert.equal((await call('/auth/me', { cookie: staff })).status, 401);
});
