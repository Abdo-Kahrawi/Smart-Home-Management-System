import { readFileSync } from 'node:fs';
import pg from 'pg';
import { academicDatabase, appDatabase, databaseConfig, demoPassword } from './config.js';
import { hashPassword } from './security.js';

/**
 * Sign-ups, logins and device commands write to a copy of the academic database.
 * The original keeps its exact fixture, so 06_final_validation.sql still passes.
 */
export async function prepareAppDatabase() {
  if (!/^[a-z_][a-z0-9_]*$/.test(appDatabase) || !/^[a-z_][a-z0-9_]*$/.test(academicDatabase) || appDatabase === academicDatabase) {
    throw new Error('APP_DB_NAME and DB_NAME must be two different, simple database names.');
  }
  const admin = new pg.Client({ ...databaseConfig, database: 'postgres' });
  await admin.connect();
  try {
    const exists = (await admin.query('SELECT 1 FROM pg_database WHERE datname = $1', [appDatabase])).rowCount;
    if (!exists) {
      await admin.query(`CREATE DATABASE ${appDatabase} TEMPLATE ${academicDatabase}`);
      console.log(`Created ${appDatabase} from ${academicDatabase}.`);
    }
  } catch (error) {
    if (error.code === '55006') throw new Error(`Cannot copy ${academicDatabase} while it is in use. Close pgAdmin's connection to it, then start again.`);
    throw error;
  } finally {
    await admin.end();
  }

  const client = new pg.Client({ ...databaseConfig, database: appDatabase });
  await client.connect();
  try {
    // Both scripts are idempotent, so edits to them take effect on the next start.
    await client.query('SET client_min_messages = warning');
    for (const file of ['07_authentication_access_control.sql', '08_data_dictionary.sql']) {
      await client.query(readFileSync(new URL('../database/' + file, import.meta.url), 'utf8'));
    }
    // Only the fixture's unusable placeholders are replaced; real passwords are never touched.
    const people = await client.query(`SELECT user_id FROM app_user WHERE password_hash LIKE 'DEMO\\_ONLY\\_%'`);
    for (const { user_id } of people.rows) {
      await client.query('UPDATE app_user SET password_hash = $1 WHERE user_id = $2', [await hashPassword(demoPassword), user_id]);
    }
    if (people.rowCount) console.log(`Demo password set for ${people.rowCount} sample accounts.`);
  } finally {
    await client.end();
  }
}
