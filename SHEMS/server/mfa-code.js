// Prints the current two-step code of a sample account: npm run mfa-code -- user1@example.test
import pg from 'pg';
import { appDatabase, authSecret, databaseConfig } from './config.js';
import { totpCode, totpSecret } from './security.js';

const email = process.argv[2];
const client = new pg.Client({ ...databaseConfig, database: appDatabase });
try {
  await client.connect();
  const user = (await client.query('SELECT user_id FROM app_user WHERE lower(email) = lower($1)', [email ?? ''])).rows[0];
  if (!user) throw new Error('Usage: npm run mfa-code -- user1@example.test');
  const left = 30 - Math.floor(Date.now() / 1000) % 30;
  console.log(`${totpCode(totpSecret(authSecret(), user.user_id))}  (valid for ${left} more seconds)`);
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
} finally {
  await client.end();
}
