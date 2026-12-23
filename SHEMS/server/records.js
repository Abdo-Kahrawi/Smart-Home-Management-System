import { Router } from 'express';
import { asUser, audit, HttpError, parseId } from './access.js';
import { wrap } from './auth.js';

const PAGE = 50;
const quote = name => '"' + name.replaceAll('"', '""') + '"';

/** Turns constraint and privilege errors from PostgreSQL into messages people can act on. */
export function describeDatabaseError(error) {
  const table = error.table ? error.table.replaceAll('_', ' ') : 'record';
  switch (error.code) {
    case '42501': return { status: 403, message: 'The database refused this change: your role does not allow it.' };
    case '23503': return { status: 409, message: /still referenced/.test(error.detail ?? '') || /update or delete/.test(error.message)
      ? `This record is still used by ${table} records. Remove those first.` : 'The record you linked to does not exist.' };
    case '23505': return { status: 409, message: `A ${table} with the same ${(/\((.+?)\)=/.exec(error.detail ?? '')?.[1] ?? 'key').replaceAll('_', ' ')} already exists.` };
    case '23514': return { status: 400, message: `A value is not allowed by the ${table} rules (${error.constraint}).` };
    case '23502': return { status: 400, message: `${error.column?.replaceAll('_', ' ') ?? 'A value'} is required.` };
    case '22P02': case '22007': case '22008': case '22003': case '22001': return { status: 400, message: 'A value has the wrong format or is too long.' };
    default: return null;
  }
}

/** Reads tables, columns, keys, allowed values, descriptions and the restricted role's privileges from the catalog. */
export async function loadCatalog(db) {
  const { rows } = await db.query(`
    SELECT c.relname AS table_name, obj_description(c.oid) AS table_note, a.attname AS name, format_type(a.atttypid, a.atttypmod) AS type,
      a.attnotnull AS required, a.attidentity <> '' AS identity, pg_get_expr(d.adbin, d.adrelid) AS default_value, col_description(c.oid, a.attnum) AS note,
      has_column_privilege('shems_client', c.oid, a.attnum, 'SELECT') AS can_select,
      has_column_privilege('shems_client', c.oid, a.attnum, 'INSERT') AS can_insert,
      has_column_privilege('shems_client', c.oid, a.attnum, 'UPDATE') AS can_update,
      has_table_privilege('shems_client', c.oid, 'DELETE') AS can_delete
    FROM pg_class c JOIN pg_attribute a ON a.attrelid = c.oid LEFT JOIN pg_attrdef d ON d.adrelid = c.oid AND d.adnum = a.attnum
    WHERE c.relnamespace = 'public'::regnamespace AND c.relkind = 'r' AND a.attnum > 0 AND NOT a.attisdropped ORDER BY c.relname, a.attnum`);
  const constraints = (await db.query(`
    SELECT c.relname AS table_name, k.contype AS type, k.conname AS name, pg_get_constraintdef(k.oid) AS definition, f.relname AS target,
      ARRAY(SELECT attname FROM unnest(k.conkey) WITH ORDINALITY u(n, i) JOIN pg_attribute ON attrelid = k.conrelid AND attnum = u.n ORDER BY u.i)::text[] AS columns,
      ARRAY(SELECT attname FROM unnest(k.confkey) WITH ORDINALITY u(n, i) JOIN pg_attribute ON attrelid = k.confrelid AND attnum = u.n ORDER BY u.i)::text[] AS target_columns
    FROM pg_constraint k JOIN pg_class c ON c.oid = k.conrelid LEFT JOIN pg_class f ON f.oid = k.confrelid
    WHERE c.relnamespace = 'public'::regnamespace AND k.contype IN ('p', 'f', 'u', 'c') ORDER BY k.conname`)).rows;

  const catalog = new Map();
  for (const r of rows) {
    if (!catalog.has(r.table_name)) {
      const own = constraints.filter(k => k.table_name === r.table_name);
      catalog.set(r.table_name, {
        name: r.table_name, description: r.table_note ?? '', key: own.find(k => k.type === 'p')?.columns ?? [],
        checks: own.filter(k => k.type === 'c').map(k => k.definition), columns: [], canDelete: r.can_delete,
      });
    }
    const own = constraints.filter(k => k.table_name === r.table_name && k.columns.includes(r.name));
    const check = own.find(k => k.type === 'c' && k.columns.length === 1 && /ARRAY\[/.test(k.definition));
    const link = own.find(k => k.type === 'f');
    catalog.get(r.table_name).columns.push({
      name: r.name, type: r.type, required: r.required, identity: r.identity, defaultValue: r.default_value, description: r.note ?? '',
      primaryKey: own.some(k => k.type === 'p'), unique: own.some(k => k.type === 'u'),
      reference: link ? { table: link.target, column: link.target_columns[link.columns.indexOf(r.name)], composite: link.columns.length > 1 } : null,
      options: check ? [...check.definition.matchAll(/'((?:[^']|'')*)'::/g)].map(m => m[1].replaceAll("''", "'")) : null,
      canSelect: r.can_select, canInsert: r.can_insert, canUpdate: r.can_update,
    });
  }
  return catalog;
}

const OPERATIONS = { insert: 'canInsert', update: 'canUpdate' };

/** Builds one parameterized DML statement. Names come from the catalog; values are always bound. */
export function buildStatement(catalog, op, earlier = []) {
  const table = catalog.get(op?.table);
  if (!table) throw new HttpError(400, 'Unknown table.');
  const params = [];
  const bind = value => {
    if (value && typeof value === 'object') {
      const row = Number.isInteger(value.ref) ? earlier[value.ref] : undefined;
      if (!row || !Object.hasOwn(row, value.column)) throw new HttpError(400, 'Invalid reference to an earlier statement.');
      value = row[value.column];
    }
    if (value !== null && !['string', 'number', 'boolean'].includes(typeof value)) throw new HttpError(400, 'Invalid value.');
    params.push(value === '' ? null : value);
    return '$' + params.length;
  };
  const entries = (source, allowed) => {
    const list = Object.entries(source && typeof source === 'object' ? source : {});
    if (!list.length) throw new HttpError(400, 'Nothing to save.');
    for (const [name] of list) {
      const column = table.columns.find(c => c.name === name);
      if (!column) throw new HttpError(400, `Unknown column ${name}.`);
      if (!allowed(column)) throw new HttpError(403, `${name} in ${table.name} cannot be changed here.`);
    }
    return list;
  };
  const where = () => entries(op.key, c => c.primaryKey).map(([name, value]) => `${quote(name)} = ${bind(value)}`).join(' AND ');
  const readable = table.columns.filter(c => c.canSelect).map(c => quote(c.name)).join(', ');

  if (op.type === 'insert') {
    const values = entries(op.values, c => c[OPERATIONS.insert]);
    return { sql: `INSERT INTO ${quote(table.name)} (${values.map(([n]) => quote(n)).join(', ')}) VALUES (${values.map(([, v]) => bind(v)).join(', ')}) RETURNING ${readable}`, params };
  }
  if (op.type === 'update') {
    const values = entries(op.values, c => c[OPERATIONS.update] && !c.primaryKey);
    const set = values.map(([n, v]) => `${quote(n)} = ${bind(v)}`).join(', ');
    return { sql: `UPDATE ${quote(table.name)} SET ${set} WHERE ${where()} RETURNING ${readable}`, params };
  }
  if (op.type === 'delete') {
    if (!table.canDelete) throw new HttpError(403, `${table.name} records are kept for history and cannot be deleted.`);
    return { sql: `DELETE FROM ${quote(table.name)} WHERE ${where()} RETURNING ${readable}`, params };
  }
  throw new HttpError(400, 'Unknown operation.');
}

// Tables without home_id reach their home through this key (functions from script 07).
const HOME_LOOKUP = { floor_id: 'floor_home', zone_id: 'zone_home', rule_id: 'rule_home', scene_id: 'scene_home', schedule_id: 'schedule_home', threshold_id: 'threshold_home',
  utility_account_id: 'account_home', meter_id: 'meter_home', source_id: 'source_home', inverter_id: 'inverter_home', device_id: 'device_home' };

/** Keeps the audit trail truthful: a change is logged in the home it belongs to. */
async function requireSameHome(db, table, row, home) {
  if (!row || ['app_user', 'device_model', 'postal_area', 'notification'].includes(table)) return;
  let actual = row.home_id;
  if (actual === undefined) {
    // inverter and storage_unit carry their own inverter_id, but belong to the device's home.
    const column = ['inverter', 'storage_unit'].includes(table) ? 'device_id' : Object.keys(HOME_LOOKUP).find(name => row[name] !== undefined);
    actual = (await db.query(`SELECT security.${HOME_LOOKUP[column]}($1) AS id`, [row[column]])).rows[0].id;
  }
  if (actual !== home) throw new HttpError(409, 'This record belongs to another home. Select that home first.');
}

export function createRecords({ pool }) {
  const router = Router();
  let loading;
  const catalogOnce = () => (loading ??= loadCatalog(pool).catch(error => { loading = undefined; throw error; }));

  router.get('/dictionary', wrap(async (_req, res) => {
    res.json([...(await catalogOnce()).values()]);
  }));

  router.get('/records/:table', wrap(async (req, res) => {
    const table = (await catalogOnce()).get(req.params.table);
    if (!table) throw new HttpError(404, 'Unknown table.');
    const offset = Math.min(Math.max(Number.parseInt(req.query.offset, 10) || 0, 0), 1_000_000);
    const columns = table.columns.filter(c => c.canSelect);
    // Dates and timestamps are read as text so the form can send back exactly what it received.
    const list = columns.map(c => (/^(timestamp|date|time|numeric|inet)/.test(c.type) ? `${quote(c.name)}::text` : quote(c.name))).join(', ');
    const sql = `SELECT ${list} FROM ${quote(table.name)} ORDER BY ${table.key.map(quote).join(', ')} LIMIT ${PAGE} OFFSET ${offset}`;
    res.json(await asUser(pool, req.user.user_id, async db => {
      await db.query("SET LOCAL TIME ZONE 'Africa/Cairo'");
      const total = (await db.query(`SELECT count(*)::int AS n FROM ${quote(table.name)}`)).rows[0].n;
      return { rows: (await db.query(sql)).rows, total, pageSize: PAGE, sql };
    }));
  }));

  // One request is one transaction: either every statement is saved or none is.
  router.post('/records', wrap(async (req, res) => {
    const { homeId, action, ops } = req.body ?? {};
    if (!Array.isArray(ops) || !ops.length || ops.length > 60) throw new HttpError(400, 'Nothing to save.');
    const home = parseId(homeId);
    const catalog = await catalogOnce();
    const userId = req.user.user_id;
    res.json(await asUser(pool, userId, async db => {
      await db.query("SET LOCAL TIME ZONE 'Africa/Cairo'");
      const saved = [];
      for (const op of ops) {
        const { sql, params } = buildStatement(catalog, op, saved);
        const result = await db.query(sql, params);
        // Replacing child rows may legitimately match none; anything else must hit its row.
        if (!result.rowCount && !(op.type === 'delete' && op.optional === true)) throw new HttpError(404, 'The record was not found, or your role cannot change it.');
        for (const row of result.rows) await requireSameHome(db, op.table, row, home);
        saved.push(result.rows[0]);
      }
      const summary = [...new Set(ops.map(op => `${op.type.toUpperCase()} ${op.table}`))].join(', ');
      await audit(db, { homeId: home, userId, action: String(action || 'Record change').slice(0, 80), newValue: summary });
      return { ok: true, saved, statements: db.statements };
    }));
  }));

  router.post('/homes', wrap(async (req, res) => {
    const value = (key, max) => {
      const text = String(req.body?.[key] ?? '').trim();
      if (!text || text.length > max) throw new HttpError(400, 'Fill in every field of the home.');
      return text;
    };
    const userId = req.user.user_id;
    const params = [userId, value('name', 100), value('address', 200), value('country', 100), value('postalCode', 20), value('city', 100), value('homeType', 20)];
    res.status(201).json(await asUser(pool, userId, async db => {
      const homeId = (await db.query('SELECT security.create_home($1, $2, $3, $4, $5, $6, $7) AS id', params)).rows[0].id;
      await audit(db, { homeId, userId, action: 'Home created', newValue: params[1] });
      return { homeId: String(homeId), statements: [{ sql: 'SELECT security.create_home(...)  -- INSERT INTO postal_area, home, user_role', params: params.slice(1).map(String), rows: 1 }, ...db.statements] };
    }));
  }));

  return router;
}
