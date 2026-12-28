import { test } from 'node:test';
import assert from 'node:assert/strict';
import { base32, hashPassword, matchTotp, totpCode, verifyPassword } from '../server/security.js';
import { capabilities, rateAt } from '../server/dashboard.js';
import { parseCommand } from '../server/actions.js';
import { buildStatement } from '../server/records.js';

test('passwords are salted and fixture placeholders never match', async () => {
  const [a, b] = await Promise.all([hashPassword('Shems2026'), hashPassword('Shems2026')]);
  assert.notEqual(a, b);
  assert.equal(await verifyPassword('Shems2026', a), true);
  assert.equal(await verifyPassword('shems2026', a), false);
  assert.equal(await verifyPassword('DEMO_ONLY_01', 'DEMO_ONLY_01'), false);
});

test('TOTP matches the RFC 6238 reference values', () => {
  const secret = Buffer.from('12345678901234567890');
  assert.equal(totpCode(secret, 1), '287082'); // 59 s, last six digits of 94287082
  assert.equal(totpCode(secret, Math.floor(1111111109 / 30)), '081804');
  assert.equal(matchTotp(secret, '287082', 59_000), 1);
  assert.equal(matchTotp(secret, '287082', 200_000), null);
  assert.equal(base32(secret), 'GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ');
});

test('tariff windows may cross midnight', () => {
  const rates = [{ start: '17:00', end: '23:00', price: 2.5 }, { start: '23:00', end: '17:00', price: 1.25 }];
  assert.equal(rateAt(rates, '18:00'), 2.5);
  assert.equal(rateAt(rates, '23:00'), 1.25);
  assert.equal(rateAt(rates, '03:00'), 1.25);
});

test('device commands are validated against the device type', () => {
  assert.equal(parseCommand({ brightness: 0 }, capabilities('Light', true)).power, 'OFF');
  assert.throws(() => parseCommand({ brightness: 101 }, capabilities('Light', true)));
  assert.throws(() => parseCommand({ targetTempC: 22 }, capabilities('Light', true)));
  assert.throws(() => parseCommand({ powerOn: 'yes' }, capabilities('TV', true)));
});

test('DML is parameterized and limited to catalog names and privileges', () => {
  const column = (name, extra = {}) => ({ name, primaryKey: false, canSelect: true, canInsert: true, canUpdate: true, ...extra });
  const catalog = new Map([['room', { name: 'room', canDelete: true, columns: [column('room_id', { primaryKey: true }), column('room_name')] }],
    ['audit_log', { name: 'audit_log', canDelete: false, columns: [column('log_id', { primaryKey: true })] }]]);
  const attack = "x'; DROP TABLE room; --";
  assert.deepEqual(buildStatement(catalog, { type: 'update', table: 'room', key: { room_id: 1 }, values: { room_name: attack } }),
    { sql: 'UPDATE "room" SET "room_name" = $1 WHERE "room_id" = $2 RETURNING "room_id", "room_name"', params: [attack, 1] });
  assert.throws(() => buildStatement(catalog, { type: 'update', table: 'room', key: {}, values: { room_name: 'x' } }), /Nothing to save/);
  assert.throws(() => buildStatement(catalog, { type: 'insert', table: 'room', values: { 'a") --': 1 } }), /Unknown column/);
  assert.throws(() => buildStatement(catalog, { type: 'insert', table: 'pg_authid', values: { a: 1 } }), /Unknown table/);
  assert.throws(() => buildStatement(catalog, { type: 'delete', table: 'room', key: { room_name: 'x' } }), /cannot be changed/);
  assert.throws(() => buildStatement(catalog, { type: 'delete', table: 'audit_log', key: { log_id: 1 } }), /kept for history/);
});
