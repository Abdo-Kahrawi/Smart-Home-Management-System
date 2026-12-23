import { Router } from 'express';
import { asUser, audit, HttpError, loadAccess, parseId, requireOwner } from './access.js';
import { wrap } from './auth.js';
import { capabilities, loadDashboard } from './dashboard.js';

const DATE = /^\d{4}-\d{2}-\d{2}$/;
const ROLE_NAME = { Owner: 'Home Owner', Resident: 'Resident', Guest: 'Guest', Child: 'Child' };

function roleName(value) {
  if (!Object.hasOwn(ROLE_NAME, String(value))) throw new HttpError(400, 'Choose a valid role.', { field: 'role' });
  return ROLE_NAME[value];
}

function dateValue(value, label, required = true) {
  if (!value && !required) return null;
  if (typeof value !== 'string' || !DATE.test(value) || new Date(value + 'T00:00:00Z').toJSON()?.slice(0, 10) !== value) throw new HttpError(400, `${label} must be a valid date.`);
  return value;
}

/** Validates a requested change against what the device type supports. */
export function parseCommand(body, caps) {
  const { powerOn, brightness, targetTempC } = body ?? {};
  if (targetTempC !== undefined) {
    if (!caps.includes('thermostat') || typeof targetTempC !== 'number' || !(targetTempC >= 16 && targetTempC <= 30)) throw new HttpError(400, 'Temperature must be between 16 and 30°C.');
    return { type: 'Set Temperature', value: String(targetTempC), power: 'ON', temperature: targetTempC };
  }
  if (brightness !== undefined) {
    if (!caps.includes('brightness') || !Number.isInteger(brightness) || brightness < 0 || brightness > 100) throw new HttpError(400, 'Brightness must be between 0 and 100.');
    return { type: 'Set Brightness', value: String(brightness), power: brightness > 0 ? 'ON' : 'OFF', brightness };
  }
  if (typeof powerOn !== 'boolean' || !caps.includes('on_off')) throw new HttpError(400, 'This device does not support that command.');
  return { type: powerOn ? 'Turn ON' : 'Turn OFF', value: powerOn ? 'ON' : 'OFF', power: powerOn ? 'ON' : 'OFF' };
}

/** Records DEVICE_COMMAND, DEVICE_STATE and AUDIT_LOG together. The advisory lock keeps partial key numbers unique. */
async function runCommand(db, access, userId, deviceId, makeCommand) {
  await db.query('SELECT pg_advisory_xact_lock(54, $1)', [deviceId]);
  const device = (await db.query(`SELECT d.device_id, d.device_name, d.home_id, d.room_id, d.status, dt.type_name, dt.controllable, dm.power_rating::float8 AS rating
    FROM device d JOIN device_model dm USING (manufacturer, model) JOIN device_type dt USING (device_type_id) WHERE d.device_id = $1`, [deviceId])).rows[0];
  const entry = device && access.get(device.home_id);
  if (!entry || (entry.rooms !== null && !entry.rooms.has(device.room_id))) throw new HttpError(404, 'Device not found.');
  if (!entry.codes.has('device:control')) throw new HttpError(403, 'Your role cannot control devices in this home.');
  if (/lock/i.test(device.type_name) && !entry.codes.has('device:unlock')) throw new HttpError(403, 'Your role cannot unlock this device.');
  if (!device.controllable) throw new HttpError(400, `${device.device_name} cannot be controlled.`);
  const command = makeCommand(capabilities(device.type_name, true));
  const online = device.status === 'Online';

  const last = (await db.query(`SELECT * FROM device_state WHERE device_id = $1 ORDER BY state_time DESC, state_id DESC LIMIT 1`, [deviceId])).rows[0];
  await db.query(`INSERT INTO device_command (device_id, command_num, command_type, command_value, issued_at, executed_at, status, issued_by)
    SELECT $1, COALESCE(max(command_num), 0) + 1, $2, $3, now(), CASE WHEN $4::boolean THEN now() END, CASE WHEN $4::boolean THEN 'Successful' ELSE 'Failed' END, $5
    FROM device_command WHERE device_id = $1`, [deviceId, command.type, command.value, online, userId]);
  if (online) {
    const brightness = command.brightness ?? last?.brightness ?? null;
    // No hardware is attached, so the load is estimated from the model's power rating.
    const watts = command.power === 'OFF' ? 0 : device.rating * (command.brightness === undefined ? 0.5 : command.brightness / 100);
    await db.query(`INSERT INTO device_state (device_id, state_id, state_time, power_state, current_value, temperature, brightness, mode)
      SELECT $1, COALESCE(max(state_id), 0) + 1, now(), $2, $3, $4, $5, 'Normal' FROM device_state WHERE device_id = $1`,
      [deviceId, command.power, watts, command.temperature ?? last?.temperature ?? null, brightness]);
  }
  await audit(db, { homeId: device.home_id, userId, deviceId, action: command.type, oldValue: last?.power_state ?? null, newValue: command.value, ok: online });
  return { name: device.device_name, online, value: command.value };
}

export function createActions({ pool, publicUser }) {
  const router = Router();

  router.get('/dashboard', wrap(async (req, res) => {
    res.json({ user: publicUser(req.user), ...await asUser(pool, req.user.user_id, db => loadDashboard(db, req.user)) });
  }));

  router.post('/devices/:id/command', wrap(async (req, res) => {
    const id = parseId(req.params.id);
    const userId = req.user.user_id;
    const { result, statements } = await asUser(pool, userId, async db => ({
      result: await runCommand(db, await loadAccess(db, userId), userId, id, caps => parseCommand(req.body, caps)), statements: db.statements,
    }));
    if (!result.online) throw new HttpError(409, `${result.name} is not online. The failed attempt was logged.`, { statements });
    res.json({ ...result, statements });
  }));

  router.post('/scenes/:id/activate', wrap(async (req, res) => {
    const id = parseId(req.params.id);
    const userId = req.user.user_id;
    res.json(await asUser(pool, userId, async db => {
      const access = await loadAccess(db, userId);
      const scene = (await db.query('SELECT * FROM scene WHERE scene_id = $1', [id])).rows[0];
      if (!scene) throw new HttpError(404, 'Scene not found.');
      if (scene.status !== 'Active') throw new HttpError(409, 'This scene is disabled.');
      const actions = (await db.query('SELECT * FROM scene_action WHERE scene_id = $1 ORDER BY execution_order', [id])).rows;
      // Lock devices in one fixed order so two scenes cannot deadlock each other.
      for (const deviceId of [...new Set(actions.map(a => a.device_id))].sort((a, b) => a - b)) await db.query('SELECT pg_advisory_xact_lock(54, $1)', [deviceId]);
      const results = [];
      for (const a of actions) {
        results.push(await runCommand(db, access, userId, a.device_id, caps => parseCommand(
          a.action_type !== 'SET' ? { powerOn: a.action_type === 'ON' } : caps.includes('thermostat') ? { targetTempC: Number(a.action_value) } : { brightness: Number(a.action_value) }, caps)));
      }
      await audit(db, { homeId: scene.home_id, userId, action: 'Scene activated', newValue: scene.scene_name });
      return { name: scene.scene_name, applied: results.filter(r => r.online).length, skipped: results.filter(r => !r.online).map(r => r.name), statements: db.statements };
    }));
  }));

  const ownerRoute = work => wrap(async (req, res) => {
    const homeId = parseId(req.params.homeId);
    const statements = await asUser(pool, req.user.user_id, async db => {
      // Membership changes in one home run one at a time, so a just-demoted owner cannot finish a stale request.
      await db.query('SELECT pg_advisory_xact_lock(55, $1)', [homeId]);
      requireOwner(await loadAccess(db, req.user.user_id), homeId);
      await work(db, req, homeId);
      return db.statements;
    });
    res.json({ ok: true, statements });
  });

  const memberOf = async (db, homeId, userId) => (await db.query(`SELECT ur.*, r.role_name, u.first_name || ' ' || u.last_name AS name FROM user_role ur
    JOIN role r USING (role_id) JOIN app_user u USING (user_id) WHERE ur.home_id = $1 AND ur.user_id = $2`, [homeId, userId])).rows[0];

  router.post('/homes/:homeId/members', ownerRoute(async (db, req, homeId) => {
    const role = roleName(req.body?.role);
    const until = dateValue(req.body?.validUntil, 'End date', false);
    const person = (await db.query('SELECT * FROM security.find_account($1, $2)', [homeId, String(req.body?.email ?? '').trim()])).rows[0];
    if (!person) throw new HttpError(404, 'No active SHEMS account uses this email. Ask them to sign up first.', { field: 'email' });
    if ((await memberOf(db, homeId, person.user_id))?.status === 'Active') throw new HttpError(409, `${person.name} is already a member of this home.`, { field: 'email' });
    if (until && (await db.query(`SELECT $1::date < (now() AT TIME ZONE 'Africa/Cairo')::date AS past`, [until])).rows[0].past) throw new HttpError(400, 'End date cannot be in the past.');
    await db.query(`INSERT INTO user_role (user_id, home_id, role_id, status, valid_from, valid_until)
      SELECT $1, $2, role_id, 'Active', (now() AT TIME ZONE 'Africa/Cairo')::date, $4 FROM role WHERE role_name = $3
      ON CONFLICT (user_id, home_id) DO UPDATE SET role_id = excluded.role_id, status = 'Active', valid_from = excluded.valid_from, valid_until = excluded.valid_until`, [person.user_id, homeId, role, until]);
    await audit(db, { homeId, userId: req.user.user_id, action: 'Member added', newValue: `${person.name}: ${role}` });
  }));

  router.patch('/homes/:homeId/members/:userId', ownerRoute(async (db, req, homeId) => {
    const userId = parseId(req.params.userId);
    if (userId === req.user.user_id) throw new HttpError(409, 'You cannot change your own role.');
    const member = await memberOf(db, homeId, userId);
    if (!member || member.status !== 'Active') throw new HttpError(404, 'Member not found.');
    const role = roleName(req.body?.role);
    await db.query('UPDATE user_role SET role_id = (SELECT role_id FROM role WHERE role_name = $3) WHERE home_id = $1 AND user_id = $2', [homeId, userId, role]);
    await audit(db, { homeId, userId: req.user.user_id, action: 'Role changed', oldValue: `${member.name}: ${member.role_name}`, newValue: role });
  }));

  router.delete('/homes/:homeId/members/:userId', ownerRoute(async (db, req, homeId) => {
    const userId = parseId(req.params.userId);
    if (userId === req.user.user_id) throw new HttpError(409, 'You cannot remove yourself.');
    const member = await memberOf(db, homeId, userId);
    if (!member || member.status !== 'Active') throw new HttpError(404, 'Member not found.');
    await db.query(`UPDATE user_role SET status = 'Revoked' WHERE home_id = $1 AND user_id = $2`, [homeId, userId]);
    await db.query(`UPDATE access_grant SET status = 'Revoked' WHERE home_id = $1 AND user_id = $2 AND status = 'Active'`, [homeId, userId]);
    await audit(db, { homeId, userId: req.user.user_id, action: 'Member removed', oldValue: `${member.name}: ${member.role_name}`, newValue: 'Revoked' });
  }));

  router.post('/homes/:homeId/grants', ownerRoute(async (db, req, homeId) => {
    const userId = parseId(req.body?.userId);
    const from = dateValue(req.body?.validFrom, 'Start date');
    const until = dateValue(req.body?.validUntil, 'End date');
    if (until < from) throw new HttpError(400, 'End date must be on or after the start date.');
    const member = await memberOf(db, homeId, userId);
    if (!member || member.status !== 'Active') throw new HttpError(404, 'Member not found.');
    const scope = req.body?.scopeType;
    let roomId = null, zoneId = null, label = 'Whole home';
    if (scope === 'Room' || scope === 'Zone') {
      const scopeId = parseId(req.body?.scopeId);
      const found = (await db.query(scope === 'Room'
        ? 'SELECT room_name AS name FROM room JOIN floor USING (floor_id) WHERE room_id = $1 AND home_id = $2'
        : 'SELECT zone_name AS name FROM zone WHERE zone_id = $1 AND home_id = $2', [scopeId, homeId])).rows[0];
      if (!found) throw new HttpError(404, `${scope} not found in this home.`);
      label = found.name;
      if (scope === 'Room') roomId = scopeId; else zoneId = scopeId;
    } else if (scope !== 'Home') throw new HttpError(400, 'Choose a home, zone or room.');
    await db.query(`INSERT INTO access_grant (valid_from, valid_until, status, user_id, home_id, room_id, zone_id) VALUES ($1, $2, 'Active', $3, $4, $5, $6)`, [from, until, userId, homeId, roomId, zoneId]);
    await audit(db, { homeId, userId: req.user.user_id, action: 'Access granted', newValue: `${member.name}: ${label}` });
  }));

  router.delete('/homes/:homeId/grants/:grantId', ownerRoute(async (db, req, homeId) => {
    const result = await db.query(`UPDATE access_grant SET status = 'Revoked' WHERE access_grant_id = $1 AND home_id = $2 AND status = 'Active' RETURNING user_id`, [parseId(req.params.grantId), homeId]);
    if (!result.rowCount) throw new HttpError(404, 'Active grant not found.');
    await audit(db, { homeId, userId: req.user.user_id, action: 'Access revoked', oldValue: (await memberOf(db, homeId, result.rows[0].user_id))?.name });
  }));

  return router;
}
