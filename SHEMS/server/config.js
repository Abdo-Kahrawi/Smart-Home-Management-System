import 'dotenv/config';
import { randomBytes } from 'node:crypto';
import { appendFileSync, existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const envFile = fileURLToPath(new URL('../.env', import.meta.url));

export const databaseConfig = {
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT || 5432),
  user: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD || '',
  connectionTimeoutMillis: 5000,
};
export const academicDatabase = process.env.DB_NAME || 'shems';
export const appDatabase = process.env.APP_DB_NAME || 'shems_app';
export const demoPassword = process.env.DEMO_PASSWORD || 'Shems2026';

/** Key behind the two-step codes. Created once and kept in the git-ignored .env file. */
export function authSecret() {
  if (!process.env.AUTH_SECRET) {
    process.env.AUTH_SECRET = randomBytes(32).toString('base64url');
    const needsBreak = existsSync(envFile) && !readFileSync(envFile, 'utf8').endsWith('\n');
    appendFileSync(envFile, `${needsBreak ? '\n' : ''}AUTH_SECRET=${process.env.AUTH_SECRET}\n`);
  }
  return process.env.AUTH_SECRET;
}
