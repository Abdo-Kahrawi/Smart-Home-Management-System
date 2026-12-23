import express from 'express';
import { fileURLToPath } from 'node:url';
import { HttpError, isOwner, loadAccess } from './access.js';
import { createActions } from './actions.js';
import { createAuth, wrap } from './auth.js';
import { createRecords, describeDatabaseError } from './records.js';
import { loadQueryCatalog } from './query-catalog.js';

const LOCAL_HOSTS = new Set(['127.0.0.1', 'localhost']);

/** Rejects requests that other web pages make the browser send to this local server. */
function sameOriginOnly(req, _res, next) {
  if (!LOCAL_HOSTS.has(req.hostname)) return next(new HttpError(403, 'Open SHEMS from this computer.'));
  const { origin } = req.headers;
  if (!['GET', 'HEAD'].includes(req.method) && origin && origin !== `http://${req.headers.host}`) {
    return next(new HttpError(403, 'Request blocked.'));
  }
  next();
}

/**
 * pool: application database (accounts, sessions, dashboard). Unit tests pass access guards instead.
 * executeQuery: runs a catalog query on the unmodified academic database.
 */
export function createApp({ pool, authSecret, executeQuery, queries = loadQueryCatalog(), requireUser, requireQueryAccess }) {
  const app = express();
  app.disable('x-powered-by');
  app.use((_req, res, next) => {
    res.set({ 'X-Content-Type-Options': 'nosniff', 'X-Frame-Options': 'DENY', 'Referrer-Policy': 'same-origin' });
    next();
  });
  app.use('/api', sameOriginOnly, express.json({ limit: '20kb' }), (_req, res, next) => {
    res.set('Cache-Control', 'no-store');
    next();
  });

  if (pool) {
    const auth = createAuth({ pool, authSecret });
    requireUser = auth.requireUser;
    // Catalog queries read every home, so they are limited to people who own one.
    requireQueryAccess = wrap(async (req, _res, next) => {
      if (![...(await loadAccess(pool, req.user.user_id)).values()].some(isOwner)) {
        throw new HttpError(403, 'Database queries are available to Home Owners only.');
      }
      next();
    });
    app.use('/api/auth', auth.router);
    app.use('/api', auth.requireUser, createActions({ pool, publicUser: auth.publicUser }), createRecords({ pool }));
  }
  if (!requireUser || !requireQueryAccess) throw new Error('createApp needs a database pool or explicit access guards');

  app.get('/api/queries', requireUser, requireQueryAccess, (_req, res) => res.json(queries));
  app.get('/api/queries/:n', requireUser, requireQueryAccess, async (req, res) => {
    const raw = req.params.n;
    const query = /^\d+$/.test(raw) ? queries[Number(raw)] : undefined;
    if (!query) return res.status(404).json({ error: 'No such query' });
    try {
      const rows = await executeQuery(query.sql);
      res.json(rows);
    } catch (error) {
      // Do not expose server configuration, credentials, or raw SQL diagnostics
      // through the local demo API. PostgreSQL error code is enough for logs.
      console.error('Query failed:', query.id, error.code || 'unknown');
      res.status(500).json({ error: 'Query failed. Check PostgreSQL, the shems database, and server configuration.' });
    }
  });
  app.use('/api', (_req, _res, next) => next(new HttpError(404, 'Not found.')));
  app.use(express.static(fileURLToPath(new URL('../dist/', import.meta.url))));

  app.use((error, _req, res, _next) => {
    if (error instanceof HttpError) return res.status(error.status).json({ error: error.message, ...error.extra });
    if (error.type === 'entity.parse.failed' || error.type === 'entity.too.large') return res.status(400).json({ error: 'Invalid request.' });
    const known = describeDatabaseError(error);
    if (known) return res.status(known.status).json({ error: known.message });
    console.error('Request failed:', error.code || error.message);
    res.status(500).json({ error: 'Something went wrong. Check that PostgreSQL is running.' });
  });
  return app;
}
