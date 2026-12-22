import express from 'express';
import { fileURLToPath } from 'node:url';
import { loadQueryCatalog } from './query-catalog.js';

export function createApp({ executeQuery, queries = loadQueryCatalog() }) {
  const app = express();
  app.disable('x-powered-by');
  app.get('/api/queries', (_req, res) => res.json(queries));
  app.get('/api/queries/:n', async (req, res) => {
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
  app.use(express.static(fileURLToPath(new URL('../dist/', import.meta.url))));
  return app;
}
