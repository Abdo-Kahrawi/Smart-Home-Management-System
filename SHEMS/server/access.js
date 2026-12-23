/** Error whose message is safe to show to the browser. */
export class HttpError extends Error {
  constructor(status, message, extra = {}) {
    super(message);
    this.status = status;
    this.extra = extra;
  }
}

const TODAY = "(now() AT TIME ZONE 'Africa/Cairo')::date";

/**
 * Current rights of a user, read from USER_ROLE -> ROLE_PERMISSION -> PERMISSION.
 * Guests and children only see rooms assigned through an active ACCESS_GRANT
 * (BRS section 2). `rooms === null` means the whole home.
 */
export async function loadAccess(db, userId) {
  const roles = await db.query(`
    SELECT ur.home_id, r.role_name,
           COALESCE(array_agg(p.permission_code) FILTER (WHERE p.permission_code IS NOT NULL), '{}') AS codes
    FROM user_role ur
    JOIN app_user u ON u.user_id = ur.user_id AND u.status = 'Active'
    JOIN role r ON r.role_id = ur.role_id
    LEFT JOIN role_permission rp ON rp.role_id = r.role_id
    LEFT JOIN permission p ON p.permission_id = rp.permission_id
    WHERE ur.user_id = $1 AND ur.status = 'Active'
      AND ur.valid_from <= ${TODAY} AND (ur.valid_until IS NULL OR ur.valid_until >= ${TODAY})
    GROUP BY ur.home_id, r.role_name ORDER BY ur.home_id`, [userId]);
  const grants = await db.query(`
    SELECT ag.home_id, ag.room_id, ag.zone_id, array_agg(zr.room_id) FILTER (WHERE zr.room_id IS NOT NULL) AS zone_rooms
    FROM access_grant ag LEFT JOIN zone_room zr ON zr.zone_id = ag.zone_id
    WHERE ag.user_id = $1 AND ag.status = 'Active' AND ${TODAY} BETWEEN ag.valid_from AND ag.valid_until
    GROUP BY ag.access_grant_id`, [userId]);

  const access = new Map();
  for (const row of roles.rows) {
    let rooms = null;
    if (row.role_name === 'Guest' || row.role_name === 'Child') {
      rooms = new Set();
      for (const g of grants.rows.filter(g => g.home_id === row.home_id)) {
        if (g.room_id === null && g.zone_id === null) { rooms = null; break; }
        if (g.room_id !== null) rooms.add(g.room_id);
        for (const id of g.zone_rooms ?? []) rooms.add(id);
      }
    }
    access.set(row.home_id, { homeId: row.home_id, role: row.role_name, codes: new Set(row.codes), rooms });
  }
  return access;
}

export const isOwner = entry => entry?.role === 'Home Owner';

export function requireHome(access, homeId) {
  const entry = access.get(homeId);
  if (!entry) throw new HttpError(404, 'Home not found.');
  return entry;
}

export function requireOwner(access, homeId) {
  const entry = requireHome(access, homeId);
  if (!isOwner(entry)) throw new HttpError(403, 'Only a Home Owner can do this.');
  return entry;
}

export function parseId(value) {
  const id = Number(value);
  if (!Number.isInteger(id) || id < 1 || id > 2147483647) throw new HttpError(400, 'Invalid identifier.');
  return id;
}

const SHOWN = /^\s*(INSERT|UPDATE|DELETE)\b/i;

export async function transaction(pool, work) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const result = await work(client);
    await client.query('COMMIT');
    return result;
  } catch (error) {
    await client.query('ROLLBACK').catch(() => {});
    throw error;
  } finally {
    client.release();
  }
}

/**
 * Runs work as the restricted database role with the user's id set, so PostgreSQL's
 * GRANTs and row-level security decide what it may do. Both settings end with the
 * transaction. `statements` collects the DML that ran, for display in the interface.
 */
export function asUser(pool, userId, work) {
  return transaction(pool, async client => {
    await client.query("SELECT set_config('app.user_id', $1, true)", [String(userId)]);
    await client.query('SET LOCAL ROLE shems_client');
    const statements = [];
    const db = {
      statements,
      query: async (sql, params = []) => {
        const result = await client.query(sql, params);
        if (SHOWN.test(sql)) statements.push({ sql: sql.replace(/\s+/g, ' ').trim(), params: params.map(v => (v === null ? null : String(v))), rows: result.rowCount });
        return result;
      },
    };
    return work(db);
  });
}

export function audit(db, { homeId, userId, deviceId = null, action, oldValue = null, newValue = null, ok = true }) {
  return db.query(`
    INSERT INTO audit_log (timestamp, actor_type, action_type, old_value, new_value, status, home_id, device_id, actor_id)
    VALUES (now(), 'User', $1, $2, $3, $4, $5, $6, $7)`,
    [action, oldValue, newValue, ok ? 'Success' : 'Failure', homeId, deviceId, userId]);
}
