// Runs against a real PostgreSQL server, in a temporary copy of the academic database
// that is dropped afterwards. Skipped when the database in .env is not reachable.
import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import pg from 'pg';

process.env.APP_DB_NAME = `shems_test_${process.pid}`;
process.env.AUTH_SECRET = 'integration-test-secret';
const { databaseConfig, demoPassword, appDatabase, academicDatabase } = await import('../server/config.js');
const { prepareAppDatabase } = await import('../server/app-database.js');
const { createApp } = await import('../server/app.js');
const { totpCode, totpSecret } = await import('../server/security.js');

const reachable = await (async () => {
  const c = new pg.Client({ ...databaseConfig, database: academicDatabase });
  try { await c.connect(); await c.end(); return true; } catch { return false; }
})();
const options = { skip: reachable ? false : 'PostgreSQL is not reachable' };

let pool, server, base;
class Browser {
  cookie = '';
  async call(path, body, method = body === undefined ? 'GET' : 'POST', headers = {}) {
    const r = await fetch(base + path, { method, headers: { cookie: this.cookie, ...(body === undefined ? {} : { 'content-type': 'application/json' }), ...headers }, body: body === undefined ? undefined : JSON.stringify(body) });
    const set = r.headers.get('set-cookie');
    if (set) { this.cookie = set.split(';')[0]; this.flags = set; }
    return { status: r.status, body: await r.json() };
  }
  async signIn(id) {
    let r = await this.call('/api/auth/login', { email: `user${id}@example.test`, password: demoPassword });
    if (r.body.mfaRequired) {
      await pool.query('DELETE FROM security.mfa_last_step WHERE user_id = $1', [id]);
      r = await this.call('/api/auth/mfa', { code: totpCode(totpSecret('integration-test-secret', id)) });
    }
    assert.equal(r.status, 200);
    return this;
  }
}
const as = id => new Browser().signIn(id);
const record = (browser, ops, homeId = 1) => browser.call('/api/records', { homeId, ops });

before(async () => {
  if (!reachable) return;
  await prepareAppDatabase();
  pool = new pg.Pool({ ...databaseConfig, database: appDatabase });
  server = createApp({ pool, authSecret: 'integration-test-secret', executeQuery: async () => [] }).listen(0, '127.0.0.1');
  await once(server, 'listening');
  base = 'http://127.0.0.1:' + server.address().port;
  // The fixture's grants end on 2026-12-31; keep the tests independent of today's date.
  await pool.query(`UPDATE access_grant SET valid_until = '2099-12-31' WHERE status = 'Active'; UPDATE user_role SET valid_until = '2099-12-31' WHERE status = 'Active' AND valid_until IS NOT NULL;`);
});
after(async () => {
  if (!reachable) return;
  server.closeAllConnections();
  server.close();
  await pool.end();
  const admin = new pg.Client({ ...databaseConfig, database: 'postgres' });
  await admin.connect();
  await admin.query(`DROP DATABASE ${appDatabase}`);
  await admin.end();
});

test('signed-out requests are refused', options, async () => {
  const b = new Browser();
  for (const path of ['/api/dashboard', '/api/queries', '/api/queries/0', '/api/dictionary', '/api/records/home']) assert.equal((await b.call(path)).status, 401, path);
  assert.equal((await b.call('/api/devices/1/command', { powerOn: true })).status, 401);
});

test('sign-in: errors do not reveal accounts, cookies are protected, suspended users are refused', options, async () => {
  const b = new Browser();
  const wrong = await b.call('/api/auth/login', { email: 'user5@example.test', password: 'nope' });
  const unknown = await b.call('/api/auth/login', { email: 'nobody@example.test', password: 'nope' });
  assert.deepEqual([wrong.status, wrong.body], [unknown.status, unknown.body]);
  await b.signIn(5);
  assert.match(b.flags, /HttpOnly/);
  assert.match(b.flags, /SameSite=Strict/);
  const raw = b.cookie.split('=')[1];
  assert.equal((await pool.query('SELECT 1 FROM security.session WHERE token_hash = $1::bytea', [Buffer.from(raw)])).rowCount, 0, 'only a hash is stored');
  assert.equal((await new Browser().call('/api/auth/login', { email: 'user7@example.test', password: demoPassword })).status, 403);
  assert.equal((await b.call('/api/auth/logout', {})).status, 200);
  assert.equal((await b.call('/api/dashboard')).status, 401);
});

test('two-step sign-in needs the code, and each code works once', options, async () => {
  const b = new Browser();
  assert.deepEqual((await b.call('/api/auth/login', { email: 'user8@example.test', password: demoPassword })).body, { mfaRequired: true });
  assert.equal((await b.call('/api/dashboard')).status, 401, 'password alone opens nothing');
  assert.equal((await b.call('/api/auth/mfa', { code: 'abcdef' })).status, 401);
  const code = totpCode(totpSecret('integration-test-secret', 8));
  assert.equal((await b.call('/api/auth/mfa', { code })).status, 200);
  const second = new Browser();
  await second.call('/api/auth/login', { email: 'user8@example.test', password: demoPassword });
  assert.equal((await second.call('/api/auth/mfa', { code })).status, 401, 'replayed code');
});

test('repeated failures lock the account, even for the right password and parallel guesses', options, async () => {
  const guesses = await Promise.all(Array.from({ length: 9 }, () => new Browser().call('/api/auth/login', { email: 'user2@example.test', password: 'wrong' })));
  assert.equal(guesses.filter(g => g.status === 401).length, 5);
  assert.equal((await new Browser().call('/api/auth/login', { email: 'user2@example.test', password: demoPassword })).status, 429);
  assert.equal((await pool.query(`SELECT 1 FROM system_event WHERE event_type = 'Security' AND description LIKE '%user 2%'`)).rowCount, 1);
  await pool.query('DELETE FROM security.login_attempt');
});

test('each role sees only what the database allows', options, async () => {
  const owner = (await (await as(1)).call('/api/dashboard')).body.db;
  assert.deepEqual(owner.homes.map(h => h.id), ['1', '3']);
  assert.ok(owner.devices.filter(d => d.homeId === '3').every(d => ['8', '9'].includes(d.roomId)), 'guest sees granted rooms only');
  assert.ok(owner.energyBills.length && owner.energyBills.every(b => b.homeId === '1'), 'no bills from a home where she is a guest');
  const resident = (await (await as(5)).call('/api/dashboard')).body.db;
  assert.deepEqual([resident.auditLogs.length, resident.memberships.length], [0, 1]);
  assert.ok(resident.energyBills.length);
  const child = (await (await as(6)).call('/api/dashboard')).body.db;
  assert.deepEqual(child.devices.map(d => d.id), ['4']);
  assert.equal(child.energyBills.length + child.energyMeters.length + child.scenes.length, 0);
});

test('device commands follow permissions and are written to the database', options, async () => {
  const resident = await as(3), child = await as(6);
  const done = await resident.call('/api/devices/1/command', { brightness: 40 });
  assert.equal(done.status, 200);
  assert.deepEqual(done.body.statements.map(s => s.sql.split(' (')[0]), ['INSERT INTO device_command', 'INSERT INTO device_state', 'INSERT INTO audit_log']);
  assert.equal(Number((await pool.query('SELECT brightness FROM device_state WHERE device_id = 1 ORDER BY state_id DESC LIMIT 1')).rows[0].brightness), 40);
  assert.equal((await child.call('/api/devices/4/command', { powerOn: true })).status, 403);
  assert.equal((await child.call('/api/devices/1/command', { powerOn: true })).status, 404);
  assert.equal((await resident.call('/api/devices/13/command', { powerOn: true })).status, 404);
  const [a, b] = await Promise.all([resident.call('/api/devices/5/command', { powerOn: true }), resident.call('/api/devices/5/command', { powerOn: false })]);
  assert.deepEqual([a.status, b.status], [200, 200], 'concurrent commands get separate numbers');
  assert.equal((await resident.call('/api/devices/4/command', { powerOn: true })).status, 409, 'offline device');
  assert.equal((await resident.call('/api/scenes/1/activate', {})).body.applied, 2);
});

test('INSERT, UPDATE and DELETE persist for owners and are refused for others', options, async () => {
  const owner = await as(1), resident = await as(3);
  const insert = { type: 'insert', table: 'room', values: { room_name: 'Laundry', room_type: 'Utility', status: 'Active', floor_id: 1 } };
  assert.equal((await record(resident, [insert])).status, 403);
  const created = await record(owner, [insert]);
  const key = { room_id: created.body.saved[0].room_id };
  assert.equal((await record(owner, [{ type: 'update', table: 'room', key, values: { room_name: 'Wash room' } }])).body.saved[0].room_name, 'Wash room');
  assert.equal((await record(resident, [{ type: 'update', table: 'room', key, values: { room_name: 'Hacked' } }])).status, 404);
  assert.equal((await record(resident, [{ type: 'delete', table: 'room', key }])).status, 404);
  assert.equal((await record(owner, [{ type: 'delete', table: 'room', key }])).status, 200);
  assert.equal((await pool.query('SELECT 1 FROM room WHERE room_id = $1', [key.room_id])).rowCount, 0);
  assert.equal((await record(owner, [{ type: 'delete', table: 'room', key: { room_id: 1 } }])).status, 409, 'room still used by devices');
});

test('changes cannot cross homes, and a failed batch saves nothing', options, async () => {
  const owner = await as(1);
  const room = floor => ({ type: 'insert', table: 'room', values: { room_name: 'Atomic', room_type: 'Office', status: 'Active', floor_id: floor } });
  assert.equal((await record(owner, [room(3)])).status, 403);
  assert.equal((await record(owner, [room(1), room(3)])).status, 403);
  assert.equal((await pool.query(`SELECT 1 FROM room WHERE room_name = 'Atomic'`)).rowCount, 0);
  assert.equal((await record(owner, [{ type: 'update', table: 'device', key: { device_id: 1 }, values: { room_id: 5 } }])).status, 403, 'room of another home');
  assert.equal((await record(owner, [{ type: 'update', table: 'scene_action', key: { scene_id: 1, scene_action_id: 1 }, values: { device_id: 13 } }])).status, 403);
  assert.equal((await record(owner, [room(1)], 3)).status, 409, 'cannot log a change under another home');
});

test('users cannot raise their own rights or read password hashes', options, async () => {
  const owner = await as(1), resident = await as(3);
  const own = role => [{ type: 'update', table: 'user_role', key: { user_id: 3, home_id: 1 }, values: { role_id: role } }];
  assert.equal((await record(resident, own(1))).status, 404);
  assert.equal((await record(owner, [{ type: 'update', table: 'role', key: { role_id: 3 }, values: { role_name: 'x' } }])).status, 403);
  assert.equal((await record(owner, [{ type: 'insert', table: 'role_permission', values: { role_id: 3, permission_id: 2 } }])).status, 403);
  assert.equal((await record(owner, [{ type: 'update', table: 'app_user', key: { user_id: 1 }, values: { password_hash: 'x' } }])).status, 403);
  assert.equal((await record(owner, [{ type: 'delete', table: 'audit_log', key: { log_id: 1 } }])).status, 403);
  assert.ok(!JSON.stringify((await owner.call('/api/records/app_user')).body).includes('scrypt'));
  assert.equal((await owner.call('/api/homes/1/members/1', { role: 'Guest' }, 'PATCH')).status, 409);
  assert.equal((await owner.call('/api/homes/3/members', { email: 'user5@example.test', role: 'Guest' })).status, 403);
});

test('PostgreSQL itself refuses direct access by the restricted role', options, async () => {
  const c = await pool.connect();
  const attempt = async (user, sql) => {
    await c.query('BEGIN');
    try {
      await c.query("SELECT set_config('app.user_id', $1, true)", [user]);
      await c.query('SET LOCAL ROLE shems_client');
      return (await c.query(sql)).rowCount;
    } catch (e) { return e.code; } finally { await c.query('ROLLBACK'); }
  };
  try {
    assert.equal(await attempt('', 'SELECT * FROM device'), 0, 'no user, no rows');
    assert.equal(await attempt('6', 'SELECT * FROM device'), 1);
    assert.equal(await attempt('3', "UPDATE device SET device_name = 'x'"), 0);
    assert.equal(await attempt('1', 'SELECT password_hash FROM app_user'), '42501');
    assert.equal(await attempt('1', 'SELECT * FROM security.session'), '42501');
    assert.equal(await attempt('1', 'DELETE FROM audit_log'), '42501');
    assert.equal(await attempt('3', "INSERT INTO user_role VALUES (3, 4, 1, 'Active', '2026-01-01', NULL)"), '42501');
  } finally { c.release(); }
});

test('sign-up creates a home with its owner; owners control members and grants', options, async () => {
  const newcomer = new Browser();
  const form = { firstName: 'Test', lastName: 'Person', email: 'Test.Person@example.test', password: 'Password1', homeName: 'New Home', homeType: 'Residential', address: 'Street 9', city: 'Tanta', postalCode: '31511', country: 'Egypt' };
  assert.equal((await newcomer.call('/api/auth/register', { ...form, password: 'short' })).status, 400);
  assert.equal((await newcomer.call('/api/auth/register', form)).status, 201);
  assert.equal((await new Browser().call('/api/auth/register', form)).status, 409);
  const mine = (await newcomer.call('/api/dashboard')).body.db;
  assert.deepEqual([mine.homes.length, mine.memberships[0].role], [1, 'Owner']);

  const owner = await as(1);
  assert.equal((await owner.call('/api/homes/1/members', { email: form.email, role: 'Guest' })).status, 200);
  const id = mine.activeUserId;
  const devices = async () => (await newcomer.call('/api/dashboard')).body.db.devices.filter(d => d.homeId === '1').length;
  assert.equal(await devices(), 0, 'a guest without a grant sees no devices');
  assert.equal((await owner.call('/api/homes/1/grants', { userId: id, scopeType: 'Room', scopeId: 5, validFrom: '2020-01-01', validUntil: '2099-01-01' })).status, 404, 'room of another home');
  assert.equal((await owner.call('/api/homes/1/grants', { userId: id, scopeType: 'Room', scopeId: 2, validFrom: '2020-01-01', validUntil: '2099-01-01' })).status, 200);
  assert.equal(await devices(), 1);
  assert.equal((await owner.call(`/api/homes/1/members/${id}`, { role: 'Resident' }, 'PATCH')).status, 200);
  assert.ok(await devices() > 1);
  assert.equal((await owner.call(`/api/homes/1/members/${id}`, {}, 'DELETE')).status, 200);
  assert.equal((await newcomer.call('/api/dashboard')).body.db.homes.length, 1, 'removal applies at once');
});

test('password change ends other sessions; suspension applies immediately', options, async () => {
  const [a, b] = [await as(5), await as(5)];
  assert.equal((await a.call('/api/auth/password', { currentPassword: 'wrong', newPassword: 'Another123' })).status, 403);
  assert.equal((await a.call('/api/auth/password', { currentPassword: demoPassword, newPassword: 'Another123' })).status, 200);
  assert.equal((await a.call('/api/dashboard')).status, 200);
  assert.equal((await b.call('/api/dashboard')).status, 401);
  await pool.query(`UPDATE app_user SET status = 'Suspended' WHERE user_id = 5`);
  assert.equal((await a.call('/api/dashboard')).status, 401);
});

test('requests from other sites are blocked', options, async () => {
  assert.equal((await new Browser().call('/api/auth/login', { email: 'user5@example.test', password: 'x' }, 'POST', { origin: 'http://localhost:9999' })).status, 403);
});
