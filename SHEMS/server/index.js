import pg from 'pg';
import { prepareAppDatabase } from './app-database.js';
import { createApp } from './app.js';
import { academicDatabase, appDatabase, authSecret, databaseConfig } from './config.js';

try {
  await prepareAppDatabase();
} catch (error) {
  const reason = error.code === 'ECONNREFUSED' ? 'PostgreSQL is not running (for Docker: docker start shems-db).'
    : error.code === '3D000' ? `Database ${academicDatabase} does not exist. See database/README.md.` : error.message;
  console.error('SHEMS could not start: ' + reason);
  process.exit(1);
}

const open = (database, max) => {
  const pool = new pg.Pool({ ...databaseConfig, database, max, idleTimeoutMillis: 10000 });
  pool.on('error', error => console.error('PostgreSQL pool error:', error.code || 'unknown'));
  return pool;
};
const academicPool = open(academicDatabase, 3);
const pool = open(appDatabase, 8);

async function executeQuery(sql) {
  const client = await academicPool.connect();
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

const app = createApp({ pool, authSecret: authSecret(), executeQuery });
const port = Number(process.env.PORT || 4000);
const host = '127.0.0.1'; // Local academic demo, not a public service.
const server = app.listen(port, host, () => console.log('SHEMS: http://' + host + ':' + port));
server.on('error', error => {
  console.error(error.code === 'EADDRINUSE' ? `Port ${port} is already in use. SHEMS may already be running.` : error.message);
  process.exit(1);
});

async function shutdown() {
  server.close(async () => {
    await Promise.all([pool.end(), academicPool.end()]).catch(() => {});
    process.exit(0);
  });
  server.closeIdleConnections();
}
process.once('SIGINT', shutdown);
process.once('SIGTERM', shutdown);
