import { createHash, randomBytes } from 'node:crypto';
import { Router } from 'express';
import { audit, HttpError, loadAccess, transaction } from './access.js';
import { base32, hashPassword, matchTotp, totpSecret, verifyPassword } from './security.js';

const COOKIE = 'shems_session';
const SESSION_MS = 8 * 60 * 60 * 1000;
const MFA_MS = 5 * 60 * 1000;
const MAX_FAILURES = 5;

export const wrap = handler => (req, res, next) => Promise.resolve(handler(req, res, next)).catch(next);

function text(body, key, { label = key, max = 100, required = true, pattern, hint } = {}) {
  const value = typeof body?.[key] === 'string' ? body[key].trim() : '';
  if (!value) {
    if (required) throw new HttpError(400, `${label} is required.`, { field: key });
    return null;
  }
  if (value.length > max) throw new HttpError(400, `${label} is too long.`, { field: key });
  if (pattern && !pattern.test(value)) throw new HttpError(400, hint ?? `${label} is not valid.`, { field: key });
  return value;
}

function newPassword(body, key = 'password') {
  const value = typeof body?.[key] === 'string' ? body[key] : '';
  if (value.length < 8 || value.length > 128 || !/\p{L}/u.test(value) || !/\d/.test(value)) {
    throw new HttpError(400, 'Use 8 to 128 characters with at least one letter and one number.', { field: key });
  }
  return value;
}

function readCookie(req) {
  for (const part of (req.headers.cookie ?? '').split(';')) {
    const [name, value] = part.trim().split('=');
    if (name === COOKIE) return value;
  }
  return undefined;
}

export function createAuth({ pool, authSecret }) {
  const decoyHash = hashPassword(randomBytes(16).toString('hex'));
  const digest = token => createHash('sha256').update(token ?? '').digest();

  async function startSession(req, res, userId, stage) {
    const token = randomBytes(32).toString('base64url');
    const life = stage === 'full' ? SESSION_MS : MFA_MS;
    // Drop expired sessions and the one this browser held before (prevents session fixation).
    await pool.query('DELETE FROM security.session WHERE expires_at < now() OR token_hash = $1', [digest(readCookie(req))]);
    await pool.query(`INSERT INTO security.session (token_hash, user_id, stage, expires_at) VALUES ($1, $2, $3, now() + $4 * interval '1 millisecond')`,
      [digest(token), userId, stage, life]);
    res.cookie(COOKIE, token, { httpOnly: true, sameSite: 'strict', path: '/', maxAge: life });
  }

  async function currentSession(req, stage) {
    const token = readCookie(req);
    if (!token) return null;
    const row = (await pool.query('SELECT user_id FROM security.session WHERE token_hash = $1 AND stage = $2 AND expires_at > now()', [digest(token), stage])).rows[0];
    return row ? { userId: row.user_id } : null;
  }

  const findUser = async (column, value) => (await pool.query(
    `SELECT user_id, first_name, last_name, email, phone_number, password_hash, mfa_method, status, created_at::text, last_login
     FROM app_user WHERE ${column === 'email' ? 'lower(email) = lower($1)' : 'user_id = $1'}`, [value])).rows[0];

  const publicUser = u => ({
    id: String(u.user_id), firstName: u.first_name, lastName: u.last_name, fullName: `${u.first_name} ${u.last_name}`,
    email: u.email, phone: u.phone_number, mfaEnabled: u.mfa_method === 'TOTP', createdAt: u.created_at, lastLogin: u.last_login,
  });

  // Sign-in events are written by the server itself, because no user is signed in yet.
  async function auditHomes(userId, entry) {
    for (const homeId of (await loadAccess(pool, userId)).keys()) await audit(pool, { homeId, userId, ...entry });
  }

  async function finishLogin(req, res, user) {
    await pool.query('UPDATE app_user SET last_login = now() WHERE user_id = $1', [user.user_id]);
    await auditHomes(user.user_id, { action: 'Login', newValue: 'Authenticated' });
    await startSession(req, res, user.user_id, 'full');
    // last_login intentionally holds the previous visit, which is what the UI shows.
    res.json({ user: publicUser(user) });
  }

  // Attempts are counted before the slow hash so parallel guesses cannot slip past the limit.
  async function reserveAttempt(key) {
    const row = (await pool.query('SELECT * FROM security.reserve_attempt($1)', [key])).rows[0];
    if (row.attempts > MAX_FAILURES) throw new HttpError(429, `Too many failed attempts. Try again in ${row.minutes_left} minute(s).`);
    return row.attempts;
  }
  const clearAttempts = key => pool.query('DELETE FROM security.login_attempt WHERE attempt_key = $1', [key]);

  async function recordFailure(user, count, reason) {
    if (!user) return;
    await auditHomes(user.user_id, { action: 'Login', newValue: reason, ok: false });
    if (count === MAX_FAILURES) {
      for (const homeId of (await loadAccess(pool, user.user_id)).keys()) {
        await pool.query(`INSERT INTO system_event (event_type, event_time, description, severity, status, home_id)
          VALUES ('Security', now(), $1, 'High', 'Open', $2)`, [`Sign-in locked after repeated failures (user ${user.user_id})`, homeId]);
      }
    }
  }

  const requireUser = wrap(async (req, _res, next) => {
    const session = await currentSession(req, 'full');
    const user = session && await findUser('id', session.userId);
    // Status is re-read on each request, so suspending an account ends its access at once.
    if (!user || user.status !== 'Active') throw new HttpError(401, 'Please sign in.');
    req.user = user;
    next();
  });

  const router = Router();

  router.get('/me', wrap(async (req, res) => {
    const session = await currentSession(req, 'full');
    const user = session && await findUser('id', session.userId);
    res.json({ user: user?.status === 'Active' ? publicUser(user) : null });
  }));

  router.post('/login', wrap(async (req, res) => {
    const email = text(req.body, 'email', { label: 'Email', max: 254 });
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    if (!password || password.length > 128) throw new HttpError(400, 'Password is required.', { field: 'password' });
    const key = email.toLowerCase();
    const count = await reserveAttempt(key);
    const user = await findUser('email', email);
    const valid = await verifyPassword(password, user?.password_hash.startsWith('scrypt$') ? user.password_hash : await decoyHash);
    if (!user || !valid) {
      await recordFailure(user, count, 'Wrong password');
      throw new HttpError(401, 'Email or password is incorrect.');
    }
    await clearAttempts(key);
    if (user.status !== 'Active') throw new HttpError(403, 'This account is suspended. Contact the home owner.');
    if (user.mfa_method === 'TOTP') {
      await startSession(req, res, user.user_id, 'mfa');
      return res.json({ mfaRequired: true });
    }
    await finishLogin(req, res, user);
  }));

  async function acceptCode(userId, code) {
    const step = matchTotp(totpSecret(authSecret, userId), code);
    if (step === null) return false;
    // The conditional upsert makes each code work once, even for two requests at the same moment.
    return (await pool.query(`INSERT INTO security.mfa_last_step AS m (user_id, last_step) VALUES ($1, $2)
      ON CONFLICT (user_id) DO UPDATE SET last_step = excluded.last_step WHERE m.last_step < excluded.last_step`, [userId, step])).rowCount === 1;
  }

  router.post('/mfa', wrap(async (req, res) => {
    const pending = await currentSession(req, 'mfa');
    if (!pending) throw new HttpError(401, 'Your sign-in expired. Enter your password again.', { restart: true });
    const key = 'mfa:' + pending.userId;
    const count = await reserveAttempt(key);
    const user = await findUser('id', pending.userId);
    if (!user || user.status !== 'Active') throw new HttpError(401, 'Please sign in again.', { restart: true });
    if (!await acceptCode(user.user_id, req.body?.code)) {
      await recordFailure(user, count, 'Wrong verification code');
      throw new HttpError(401, 'That code is not valid. Wait for a new one and try again.');
    }
    await clearAttempts(key);
    await finishLogin(req, res, user);
  }));

  // USER and HOME both participate totally in is_assigned, so an account is created
  // together with a home in which the new user is the Home Owner.
  router.post('/register', wrap(async (req, res) => {
    const b = req.body;
    const first = text(b, 'firstName', { label: 'First name' });
    const last = text(b, 'lastName', { label: 'Last name' });
    const email = text(b, 'email', { label: 'Email', max: 254, pattern: /^[^\s@]+@[^\s@]+\.[^\s@]+$/, hint: 'Enter a valid email address.' }).toLowerCase();
    const phone = text(b, 'phone', { label: 'Phone number', max: 32, required: false, pattern: /^[+\d][\d\s()-]{5,}$/ });
    const password = newPassword(b);
    const homeName = text(b, 'homeName', { label: 'Home name' });
    const address = text(b, 'address', { label: 'Address', max: 200 });
    const country = text(b, 'country', { label: 'Country' });
    const city = text(b, 'city', { label: 'City' });
    const postal = text(b, 'postalCode', { label: 'Postal code', max: 20 });
    const homeType = text(b, 'homeType', { label: 'Home type', pattern: /^(Residential|Commercial)$/ });
    if (await findUser('email', email)) throw new HttpError(409, 'An account with this email already exists.', { field: 'email' });
    const hash = await hashPassword(password);

    const userId = await transaction(pool, async db => {
      const user = (await db.query(`INSERT INTO app_user (first_name, last_name, email, phone_number, password_hash)
        VALUES ($1, $2, $3, $4, $5) RETURNING user_id`, [first, last, email, phone, hash])).rows[0];
      await db.query("SELECT set_config('app.user_id', $1, true)", [String(user.user_id)]);
      const home = (await db.query('SELECT security.create_home($1, $2, $3, $4, $5, $6, $7) AS home_id', [user.user_id, homeName, address, country, postal, city, homeType])).rows[0];
      await audit(db, { homeId: home.home_id, userId: user.user_id, action: 'Account created', newValue: 'Home Owner' });
      return user.user_id;
    }).catch(error => {
      if (error.code === '23505') throw new HttpError(409, 'An account with this email already exists.', { field: 'email' });
      throw error;
    });
    await finishLogin(req, res.status(201), await findUser('id', userId));
  }));

  router.post('/logout', wrap(async (req, res) => {
    const session = await currentSession(req, 'full');
    await pool.query('DELETE FROM security.session WHERE token_hash = $1', [digest(readCookie(req))]);
    res.clearCookie(COOKIE, { path: '/' });
    if (session) await auditHomes(session.userId, { action: 'Logout' });
    res.json({ ok: true });
  }));

  async function confirmPassword(req, key = 'currentPassword') {
    const limitKey = 'confirm:' + req.user.user_id;
    await reserveAttempt(limitKey);
    if (!await verifyPassword(String(req.body?.[key] ?? '').slice(0, 128), req.user.password_hash)) {
      throw new HttpError(403, 'Your current password is incorrect.', { field: key });
    }
    await clearAttempts(limitKey);
  }

  const dropOtherSessions = req => pool.query('DELETE FROM security.session WHERE user_id = $1 AND token_hash <> $2', [req.user.user_id, digest(readCookie(req))]);

  router.post('/password', requireUser, wrap(async (req, res) => {
    await confirmPassword(req);
    const hash = await hashPassword(newPassword(req.body, 'newPassword'));
    await pool.query('UPDATE app_user SET password_hash = $1 WHERE user_id = $2', [hash, req.user.user_id]);
    await dropOtherSessions(req);
    await auditHomes(req.user.user_id, { action: 'Password changed' });
    res.json({ ok: true });
  }));

  router.post('/mfa/setup', requireUser, wrap(async (req, res) => {
    if (req.user.mfa_method === 'TOTP') throw new HttpError(409, 'Two-step verification is already on.');
    await confirmPassword(req);
    const secret = base32(totpSecret(authSecret, req.user.user_id));
    res.json({ secret, uri: `otpauth://totp/SHEMS:${encodeURIComponent(req.user.email)}?secret=${secret}&issuer=SHEMS` });
  }));

  router.post('/mfa/enable', requireUser, wrap(async (req, res) => {
    const key = 'enable:' + req.user.user_id;
    await reserveAttempt(key);
    if (!await acceptCode(req.user.user_id, req.body?.code)) throw new HttpError(400, 'That code is not valid. Check the key and try again.');
    await clearAttempts(key);
    await pool.query(`UPDATE app_user SET mfa_method = 'TOTP' WHERE user_id = $1`, [req.user.user_id]);
    await dropOtherSessions(req);
    await auditHomes(req.user.user_id, { action: 'Two-step verification', oldValue: 'None', newValue: 'TOTP' });
    res.json({ user: publicUser(await findUser('id', req.user.user_id)) });
  }));

  router.post('/mfa/disable', requireUser, wrap(async (req, res) => {
    await confirmPassword(req);
    await pool.query(`UPDATE app_user SET mfa_method = 'None' WHERE user_id = $1`, [req.user.user_id]);
    await auditHomes(req.user.user_id, { action: 'Two-step verification', oldValue: 'TOTP', newValue: 'None' });
    res.json({ user: publicUser(await findUser('id', req.user.user_id)) });
  }));

  return { router, requireUser, publicUser };
}
