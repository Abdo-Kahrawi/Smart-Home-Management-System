import { RolePermissionCodes } from './permissions';
import { ShemsDatabase } from '../types/shems';

export interface Account {
  id: string;
  firstName: string;
  lastName: string;
  fullName: string;
  email: string;
  phone: string | null;
  mfaEnabled: boolean;
  createdAt: string;
  lastLogin: string | null;
}

export interface DashboardData {
  user: Account;
  rolePermissions: RolePermissionCodes;
  db: ShemsDatabase;
}

export class ApiError extends Error {
  constructor(message: string, public status: number, public field?: string, public restart = false, public statements: Statement[] = []) {
    super(message);
  }
}

export const SESSION_ENDED = 'shems:session-ended';

export async function api<T = { ok: true }>(path: string, body?: unknown, method = body === undefined ? 'GET' : 'POST'): Promise<T> {
  let response: Response;
  try {
    response = await fetch('/api' + path, {
      method,
      headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ApiError('Cannot reach the SHEMS server. Check that npm start is still running.', 0);
  }
  const data = await response.json().catch(() => null);
  if (!response.ok || data === null) {
    if (response.status === 401 && !path.startsWith('/auth/')) window.dispatchEvent(new Event(SESSION_ENDED));
    throw new ApiError(data?.error ?? 'The server did not answer correctly. Start SHEMS with npm start.', response.status, data?.field, data?.restart, data?.statements);
  }
  return data as T;
}

export const messageOf = (error: unknown) => (error instanceof Error ? error.message : 'Something went wrong.');

export interface Statement {
  sql: string;
  params: (string | null)[];
  rows: number;
}

type Value = string | number | boolean | null | { ref: number; column: string };

/** One DML statement. `ref` takes a generated value from an earlier statement in the same batch. */
export type RecordOp =
  | { type: 'insert'; table: string; values: Record<string, Value> }
  | { type: 'update'; table: string; key: Record<string, Value>; values: Record<string, Value> }
  | { type: 'delete'; table: string; key: Record<string, Value>; optional?: boolean };
