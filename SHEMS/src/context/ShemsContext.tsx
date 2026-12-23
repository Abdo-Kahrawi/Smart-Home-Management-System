import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { Account, api, ApiError, DashboardData, messageOf, RecordOp, Statement } from '../lib/api';
import { createId, nowTimestamp } from '../lib/format';
import { configurePermissions } from '../lib/permissions';
import { DeviceState, ModuleId, ShemsDatabase, UserRole } from '../types/shems';

export interface ToastItem {
  id: string;
  message: string;
  tone: 'success' | 'info' | 'warning' | 'error';
}

export interface SqlEntry {
  id: string;
  time: string;
  action: string;
  statements: Statement[];
}

interface ShemsContextValue {
  db: ShemsDatabase;
  account: Account;
  setAccount: (account: Account) => void;
  activeModule: ModuleId;
  setActiveModule: (mod: ModuleId) => void;
  selectedHome: ShemsDatabase['homes'][number];
  activeRole: UserRole;
  selectHome: (homeId: string) => void;
  /** Runs DML statements in one transaction, reloads the page data and returns whether it was saved. */
  saveRecords: (action: string, ops: RecordOp[], success: string, homeId?: string) => Promise<boolean>;
  reload: () => Promise<void>;
  /** The statements this browser session has run, newest first. */
  sqlLog: SqlEntry[];
  logSql: (action: string, statements?: Statement[]) => void;
  applyDeviceControl: (deviceId: string, patch: Partial<DeviceState>) => void;
  activateSceneById: (sceneId: string) => Promise<void>;
  /** Runs a saving request, reloads what it changed, and reports the outcome. */
  save: (path: string, body: unknown, method: string, success: string) => Promise<void>;
  toasts: ToastItem[];
  notify: (message: string, tone?: ToastItem['tone']) => void;
  dismissToast: (id: string) => void;
}

const ShemsContext = createContext<ShemsContextValue | null>(null);

export function ShemsProvider({ initial, children }: { initial: DashboardData; children: React.ReactNode }) {
  const [db, setDb] = useState<ShemsDatabase>(initial.db);
  const [account, setAccount] = useState(initial.user);
  const [activeModule, setActiveModule] = useState<ModuleId>('overview');
  const [sqlLog, setSqlLog] = useState<SqlEntry[]>([]);
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const pending = useRef(new Map<string, number>());
  const reloadNumber = useRef(0);

  useEffect(() => () => pending.current.forEach((timer) => window.clearTimeout(timer)), []);

  const dismissToast = useCallback((id: string) => setToasts((prev) => prev.filter((t) => t.id !== id)), []);
  const notify = useCallback((message: string, tone: ToastItem['tone'] = 'success') => {
    const id = createId('toast');
    setToasts((prev) => [...prev.slice(-3), { id, message, tone }]);
    window.setTimeout(() => dismissToast(id), tone === 'error' ? 7000 : 4000);
  }, [dismissToast]);

  const reload = useCallback(async () => {
    const number = ++reloadNumber.current;
    const next = await api<DashboardData>('/dashboard');
    if (number !== reloadNumber.current) return; // a newer reload is on its way
    configurePermissions(next.rolePermissions);
    setDb((prev) => {
      const fresh = next.db;
      const selectedHomeId = fresh.homes.some((h) => h.id === prev.selectedHomeId) ? prev.selectedHomeId : fresh.homes[0]?.id ?? '';
      return { ...fresh, selectedHomeId };
    });
  }, []);

  const selectedHome = useMemo(() => db.homes.find((h) => h.id === db.selectedHomeId) ?? db.homes[0], [db.homes, db.selectedHomeId]);
  const activeRole = useMemo<UserRole>(
    () => db.memberships.find((m) => m.homeId === selectedHome?.id && m.userId === account.id)?.role ?? 'Guest',
    [db.memberships, selectedHome?.id, account.id]
  );

  const logSql = useCallback((action: string, statements?: Statement[]) => {
    if (statements?.length) setSqlLog((prev) => [{ id: createId('sql'), time: nowTimestamp().slice(11), action, statements }, ...prev].slice(0, 40));
  }, []);
  const refresh = () => reload().catch((error) => notify(`Saved, but the page could not refresh. ${messageOf(error)}`, 'warning'));

  const saveRecords: ShemsContextValue['saveRecords'] = async (action, ops, success, homeId = selectedHome.id) => {
    try {
      const { statements } = await api<{ statements: Statement[] }>('/records', { homeId, action, ops });
      logSql(action, statements);
      notify(success);
    } catch (error) {
      notify(messageOf(error), 'error');
      return false;
    }
    await refresh();
    return true;
  };

  const selectHome = (homeId: string) => setDb((prev) => ({ ...prev, selectedHomeId: homeId }));

  const save: ShemsContextValue['save'] = async (path, body, method, success) => {
    const { statements } = await api<{ statements?: Statement[] }>(path, body, method);
    logSql(success, statements);
    notify(success);
    await refresh();
  };

  // The switch or slider moves at once; the command is sent when the value settles.
  const applyDeviceControl = (deviceId: string, patch: Partial<DeviceState>) => {
    const target = db.devices.find((d) => d.id === deviceId);
    if (!target) return;
    setDb((prev) => ({ ...prev, devices: prev.devices.map((d) => (d.id === deviceId ? { ...d, state: { ...d.state, ...patch } } : d)) }));
    window.clearTimeout(pending.current.get(deviceId));
    pending.current.set(deviceId, window.setTimeout(async () => {
      pending.current.delete(deviceId);
      const { targetTempC, brightness, powerOn } = patch;
      const body = targetTempC !== undefined ? { targetTempC } : brightness !== undefined ? { brightness } : { powerOn };
      try {
        logSql(`Command: ${target.name}`, (await api<{ statements: Statement[] }>(`/devices/${deviceId}/command`, body)).statements);
        notify(`${target.name} updated.`);
      } catch (error) {
        if (error instanceof ApiError) logSql(`Command: ${target.name}`, error.statements);
        notify(messageOf(error), 'error');
      }
      if (!pending.current.size) await reload().catch((error) => notify(messageOf(error), 'error'));
    }, 350));
  };

  const activateSceneById = async (sceneId: string) => {
    try {
      const result = await api<{ name: string; applied: number; skipped: string[]; statements: Statement[] }>(`/scenes/${sceneId}/activate`, {});
      logSql(`Scene: ${result.name}`, result.statements);
      notify(`${result.name}: ${result.applied} device(s) updated.${result.skipped.length ? ` Not online: ${result.skipped.join(', ')}.` : ''}`, result.skipped.length ? 'warning' : 'success');
      await reload();
    } catch (error) {
      notify(messageOf(error), 'error');
    }
  };

  return (
    <ShemsContext.Provider value={{
      db, account, setAccount, activeModule, setActiveModule, selectedHome, activeRole, selectHome, saveRecords, reload, sqlLog, logSql,
      applyDeviceControl, activateSceneById, save, toasts, notify, dismissToast,
    }}>
      {children}
    </ShemsContext.Provider>
  );
}

export function useShems() {
  const ctx = useContext(ShemsContext);
  if (!ctx) throw new Error('useShems must be used inside ShemsProvider');
  return ctx;
}
