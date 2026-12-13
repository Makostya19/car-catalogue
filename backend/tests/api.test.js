// Integration tests. Requires a migrated + seeded database: npm run db:migrate && npm run db:seed
import assert from 'node:assert/strict';
import { after, before, describe, test } from 'node:test';
import app from '../src/app.js';
import { pool } from '../src/db.js';

let base;
let server;
const stamp = Date.now();
const tokens = {};

const call = async (method, path, { token, json, form } = {}) => {
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  if (json) headers['Content-Type'] = 'application/json';
  const res = await fetch(base + path, { method, headers, body: json ? JSON.stringify(json) : form });
  const body = await res.json().catch(() => ({}));
  return { status: res.status, body };
};
const carForm = (over = {}) => {
  const f = new FormData();
  const data = { brand: 'Test', model: `T${stamp}`, year: 2020, priceUsd: 9000, mileageKm: 1000, fuelType: 'petrol', transmission: 'automatic', ...over };
  for (const [k, v] of Object.entries(data)) if (v !== undefined) f.append(k, String(v));
  return f;
};

before(async () => {
  await new Promise((r) => { server = app.listen(0, r); });
  base = `http://localhost:${server.address().port}/api`;
  tokens.admin = (await call('POST', '/auth/login', { json: { email: 'admin@carexport.test', password: 'Admin12345' } })).body.data.token;
});
after(async () => {
  await pool.query(`DELETE FROM users WHERE email LIKE '%${stamp}@test.dev'`);
  await pool.query(`DELETE FROM cars WHERE model = 'T${stamp}'`);
  server.close();
  await pool.end();
});

describe('auth', () => {
  const email = `user${stamp}@test.dev`;
  test('registers, rejects duplicate email, short password and bad email', async () => {
    const ok = await call('POST', '/auth/register', { json: { name: 'Tester', email, password: 'password123' } });
    assert.equal(ok.status, 201);
    assert.equal(ok.body.data.role, 'user');
    assert.ok(!('passwordHash' in ok.body.data));
    tokens.user = ok.body.data.token;
    assert.equal((await call('POST', '/auth/register', { json: { name: 'Tester', email, password: 'password123' } })).status, 409);
    const bad = await call('POST', '/auth/register', { json: { name: 'T', email: 'nope', password: 'short' } });
    assert.equal(bad.status, 400);
    assert.deepEqual(bad.body.errors.map((e) => e.field).sort(), ['email', 'name', 'password']);
  });
  test('login works and wrong credentials give a generic 401', async () => {
    assert.equal((await call('POST', '/auth/login', { json: { email, password: 'password123' } })).status, 200);
    const bad = await call('POST', '/auth/login', { json: { email, password: 'wrong-password' } });
    assert.equal(bad.status, 401);
    assert.equal(bad.body.message, 'Invalid email or password');
  });
  test('/me needs a valid token', async () => {
    assert.equal((await call('GET', '/auth/me', { token: tokens.user })).status, 200);
    assert.equal((await call('GET', '/auth/me')).status, 401);
    assert.equal((await call('GET', '/auth/me', { token: 'garbage.token.here' })).status, 401);
  });
});

describe('public catalogue', () => {
  test('paginates and hides draft/archived/sold cars', async () => {
    const { body } = await call('GET', '/cars?limit=5&page=2');
    assert.equal(body.data.limit, 5);
    assert.equal(body.data.page, 2);
    assert.ok(body.data.total > 5 && body.data.totalPages >= 2);
    const all = (await call('GET', '/cars?limit=50')).body.data.items;
    assert.ok(all.every((c) => ['available', 'reserved'].includes(c.status)));
  });
  test('search, filters and sorting', async () => {
    assert.ok((await call('GET', '/cars?search=hyundai%20sonata')).body.data.items.every((c) => c.model === 'Sonata'));
    assert.ok((await call('GET', '/cars?priceMin=10000&priceMax=15000')).body.data.items.every((c) => c.priceUsd >= 10000 && c.priceUsd <= 15000));
    assert.ok((await call('GET', '/cars?fuelType=electric')).body.data.items.every((c) => c.fuelType === 'electric'));
    const asc = (await call('GET', '/cars?sort=price_asc&limit=50')).body.data.items.map((c) => c.priceUsd);
    assert.deepEqual(asc, [...asc].sort((a, b) => a - b));
    const desc = (await call('GET', '/cars?sort=price_desc&limit=50')).body.data.items.map((c) => c.priceUsd);
    assert.deepEqual(desc, [...desc].sort((a, b) => b - a));
    assert.equal((await call('GET', '/cars?search=zzzznothing')).body.data.total, 0);
  });
  test('invalid query parameters return validation errors', async () => {
    for (const q of ['page=0', 'limit=500', 'sort=random', 'priceMin=500&priceMax=100', 'status=draft', 'fuelType=steam']) {
      assert.equal((await call('GET', `/cars?${q}`)).status, 400, q);
    }
  });
  test('unavailable cars return 404 on details', async () => {
    const { rows } = await pool.query(`SELECT id FROM cars WHERE status = 'draft' LIMIT 1`);
    assert.equal((await call('GET', `/cars/${rows[0].id}`)).status, 404);
    assert.equal((await call('GET', '/cars/999999')).status, 404);
  });
});

describe('roles and admin CRUD', () => {
  let carId;
  test('visitor and user cannot use protected endpoints', async () => {
    assert.equal((await call('GET', '/favorites')).status, 401);
    assert.equal((await call('POST', '/admin/cars', { token: tokens.user, form: carForm() })).status, 403);
    assert.equal((await call('GET', '/admin/dashboard', { token: tokens.user })).status, 403);
  });
  test('admin validation rejects bad cars', async () => {
    const t = tokens.admin;
    assert.equal((await call('POST', '/admin/cars', { token: t, form: carForm({ brand: '' }) })).status, 400);
    assert.equal((await call('POST', '/admin/cars', { token: t, form: carForm({ priceUsd: -5 }) })).status, 400);
    assert.equal((await call('POST', '/admin/cars', { token: t, form: carForm({ year: 1950 }) })).status, 400);
    assert.equal((await call('POST', '/admin/cars', { token: t, form: carForm({ status: 'sold' }) })).status, 400);
  });
  test('admin rejects non-image uploads', async () => {
    const f = carForm();
    f.append('images', new Blob(['hello'], { type: 'text/plain' }), 'x.txt');
    assert.equal((await call('POST', '/admin/cars', { token: tokens.admin, form: f })).status, 400);
  });
  test('admin creates, updates and uploads an image', async () => {
    const f = carForm({ status: 'available', vin: `TST${stamp}`.slice(0, 17) });
    f.append('images', new Blob([new Uint8Array([137, 80, 78, 71])], { type: 'image/png' }), 'a.png');
    const created = await call('POST', '/admin/cars', { token: tokens.admin, form: f });
    assert.equal(created.status, 201);
    carId = created.body.data.id;
    assert.equal(created.body.data.images.length, 1);
    assert.ok(created.body.data.images[0].isMain);
    assert.equal((await call('GET', `/cars/${carId}`)).status, 200);
    assert.equal((await call('POST', '/admin/cars', { token: tokens.admin, form: carForm({ vin: `TST${stamp}`.slice(0, 17) }) })).status, 409);
    const upd = await call('PUT', `/admin/cars/${carId}`, { token: tokens.admin, form: carForm({ priceUsd: 9500 }) });
    assert.equal(upd.body.data.priceUsd, 9500);
  });
  test('status flow: valid and invalid transitions, history, archive', async () => {
    const t = tokens.admin;
    const patch = (status) => call('PATCH', `/admin/cars/${carId}/status`, { token: t, json: { status } });
    assert.equal((await call('PATCH', `/admin/cars/${carId}/status`, { token: tokens.user, json: { status: 'sold' } })).status, 403);
    assert.equal((await patch('unknown')).status, 400);
    assert.equal((await patch('reserved')).status, 200);
    assert.equal((await patch('sold')).status, 200);
    assert.equal((await patch('available')).status, 409);
    assert.equal((await call('GET', `/cars/${carId}`)).status, 404); // sold is not public
    const history = await call('GET', `/admin/cars/${carId}/history`, { token: t });
    assert.deepEqual(history.body.data.map((h) => h.newStatus), ['sold', 'reserved', 'available']);
    assert.equal((await call('DELETE', `/admin/cars/${carId}`, { token: t })).status, 200);
    assert.equal((await patch('available')).status, 409);
    assert.equal((await patch('draft')).status, 200);
  });
});

describe('favorites and dashboards', () => {
  test('add, duplicate, list, remove, persist', async () => {
    const t = tokens.user;
    const { rows } = await pool.query(`SELECT id FROM cars WHERE status = 'available' ORDER BY id LIMIT 1`);
    const id = rows[0].id;
    assert.equal((await call('POST', `/favorites/${id}`, { token: t })).status, 201);
    assert.equal((await call('POST', `/favorites/${id}`, { token: t })).status, 409);
    assert.equal((await call('POST', '/favorites/999999', { token: t })).status, 404);
    assert.deepEqual((await call('GET', '/favorites/ids', { token: t })).body.data, [id]);
    const dash = await call('GET', '/dashboard/me', { token: t });
    assert.equal(dash.body.data.favoritesCount, 1);
    assert.equal(dash.body.data.latestFavorites.length, 1);
    assert.equal((await call('GET', '/favorites', { token: t })).body.data.items[0].id, id);
    assert.equal((await call('DELETE', `/favorites/${id}`, { token: t })).status, 200);
    assert.equal((await call('DELETE', `/favorites/${id}`, { token: t })).status, 404);
  });
  test('archived favorite stays listed but flagged unavailable', async () => {
    const t = tokens.user;
    const f = carForm({ status: 'available' });
    const car = (await call('POST', '/admin/cars', { token: tokens.admin, form: f })).body.data;
    await call('POST', `/favorites/${car.id}`, { token: t });
    await call('DELETE', `/admin/cars/${car.id}`, { token: tokens.admin });
    const item = (await call('GET', '/favorites', { token: t })).body.data.items.find((i) => i.id === car.id);
    assert.equal(item.unavailable, true);
    assert.equal((await call('DELETE', `/favorites/${car.id}`, { token: t })).status, 200);
  });
  test('admin dashboard counts match the database', async () => {
    const { body } = await call('GET', '/admin/dashboard', { token: tokens.admin });
    const { rows: [{ n }] } = await pool.query('SELECT COUNT(*)::int AS n FROM cars');
    assert.equal(body.data.cars.total, n);
    assert.equal(Object.values(body.data.cars.byStatus).reduce((a, b) => a + b, 0), n);
  });
});

describe('user management', () => {
  test('admin lists users, cannot remove own admin role, can change others', async () => {
    const t = tokens.admin;
    const list = await call('GET', `/admin/users?search=${stamp}`, { token: t });
    assert.equal(list.body.data.total, 1);
    const target = list.body.data.items[0];
    const me = (await call('GET', '/auth/me', { token: t })).body.data;
    assert.equal((await call('PATCH', `/admin/users/${me.id}/role`, { token: t, json: { role: 'user' } })).status, 400);
    assert.equal((await call('PATCH', `/admin/users/${target.id}/role`, { token: t, json: { role: 'admin' } })).body.data.role, 'admin');
    await call('PATCH', `/admin/users/${target.id}/role`, { token: t, json: { role: 'user' } });
    assert.equal((await call('PATCH', `/admin/users/${target.id}/status`, { token: t, json: { isActive: false } })).status, 200);
    assert.equal((await call('GET', '/auth/me', { token: tokens.user })).status, 403); // blocked user
    assert.equal((await call('PATCH', `/admin/users/${target.id}/status`, { token: t, json: { isActive: true } })).status, 200);
  });
});
