import 'dotenv/config';
import pg from 'pg';
import { createApp } from './app.js';

const pool = new pg.Pool({
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT || 5432),
  user: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'shems',
  max: 5,
  connectionTimeoutMillis: 5000,
  idleTimeoutMillis: 10000,
});

pool.on('error', error => console.error('PostgreSQL pool error:', error.code || 'unknown'));

async function executeQuery(sql) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN READ ONLY');
    await client.query("SET LOCAL TIME ZONE 'Africa/Cairo'");
    await client.query('SET LOCAL search_path = public');
    await client.query("SET LOCAL statement_timeout = '10s'");
    const result = await client.query(sql);
    await client.query('COMMIT');
    return result.rows;
  } catch (error) {
    await client.query('ROLLBACK').catch(() => {});
    throw error;
  } finally {
    client.release();
  }
}

const app = createApp({ executeQuery });
const port = Number(process.env.PORT || 4000);
const host = '127.0.0.1'; // Local academic demo, not a public authenticated service.
const server = app.listen(port, host, () => console.log('SHEMS: http://' + host + ':' + port));

async function shutdown() {
  server.close(async () => {
    await pool.end().catch(() => {});
    process.exit(0);
  });
}
process.once('SIGINT', shutdown);
process.once('SIGTERM', shutdown);
