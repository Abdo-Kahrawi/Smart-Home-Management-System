import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { createSeedData, STORAGE_KEY } from '../data/seedData';
import { createId, nowTimestamp } from '../lib/format';
import {
  AuditLog,
  Device,
  DeviceState,
  ModuleId,
  ShemsDatabase,
  UserRole,
} from '../types/shems';

export interface ToastItem {
  id: string;
  message: string;
  tone: 'success' | 'info' | 'warning' | 'error';
}

interface ShemsContextValue {
  db: ShemsDatabase;
  activeModule: ModuleId;
  setActiveModule: (mod: ModuleId) => void;
  selectedHome: ShemsDatabase['homes'][number];
  activeUser: ShemsDatabase['users'][number];
  activeRole: UserRole;
  roleOverride: UserRole | null;
  setRoleOverride: (role: UserRole | null) => void;
  selectHome: (homeId: string) => void;
  selectDemoUser: (userId: string) => void;
  updateDb: (updater: (prev: ShemsDatabase) => ShemsDatabase) => void;
  addAuditLog: (entry: Omit<AuditLog, 'id' | 'timestamp' | 'homeId' | 'actor' | 'actorRole'> & { homeId?: string }) => void;
  applyDeviceControl: (deviceId: string, patch: Partial<DeviceState>, commandName: string, valueLabel: string) => void;
  activateSceneById: (sceneId: string) => void;
  resetDemoData: () => void;
  toasts: ToastItem[];
  notify: (message: string, tone?: ToastItem['tone']) => void;
  dismissToast: (id: string) => void;
}

const ShemsContext = createContext<ShemsContextValue | null>(null);

function loadInitialDb(): ShemsDatabase {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createSeedData();
    const parsed = JSON.parse(raw) as ShemsDatabase;
    if (!parsed || !Array.isArray(parsed.homes) || parsed.homes.length === 0) {
      return createSeedData();
    }
    return parsed;
  } catch {
    return createSeedData();
  }
}

export function ShemsProvider({ children }: { children: React.ReactNode }) {
  const [db, setDb] = useState<ShemsDatabase>(loadInitialDb);
  const [activeModule, setActiveModule] = useState<ModuleId>('overview');
  const [roleOverride, setRoleOverride] = useState<UserRole | null>(null);
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
    } catch {
      // Ignore storage quota errors in restricted browsing modes
    }
  }, [db]);

  const notify = (message: string, tone: ToastItem['tone'] = 'success') => {
    const id = createId('toast');
    setToasts((prev) => [...prev.slice(-3), { id, message, tone }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3800);
  };

  const dismissToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  const selectedHome = useMemo(
    () => db.homes.find((h) => h.id === db.selectedHomeId) ?? db.homes[0],
    [db.homes, db.selectedHomeId]
  );

  const activeUser = useMemo(
    () => db.users.find((u) => u.id === db.activeUserId) ?? db.users[0],
    [db.users, db.activeUserId]
  );

  const membershipRole = useMemo<UserRole>(() => {
    const mem = db.memberships.find((m) => m.homeId === selectedHome.id && m.userId === activeUser.id);
    return mem ? mem.role : 'Guest';
  }, [db.memberships, selectedHome.id, activeUser.id]);

  const activeRole: UserRole = roleOverride ?? membershipRole;

  const updateDb = (updater: (prev: ShemsDatabase) => ShemsDatabase) => {
    setDb((prev) => updater(prev));
  };

  const addAuditLog: ShemsContextValue['addAuditLog'] = (entry) => {
    const ts = nowTimestamp();
    const record: AuditLog = {
      id: createId('aud'),
      homeId: entry.homeId ?? selectedHome.id,
      timestamp: ts,
      actor: activeUser.fullName,
      actorRole: activeRole,
      actionType: entry.actionType,
      entity: entry.entity,
      details: entry.details,
      status: entry.status,
    };
    setDb((prev) => ({
      ...prev,
      auditLogs: [record, ...prev.auditLogs].slice(0, 200),
    }));
  };

  const selectHome = (homeId: string) => {
    setRoleOverride(null);
    setDb((prev) => ({ ...prev, selectedHomeId: homeId }));
    const home = db.homes.find((h) => h.id === homeId);
    if (home) notify(`Switched home to ${home.name} (demo data).`, 'info');
  };

  const selectDemoUser = (userId: string) => {
    setRoleOverride(null);
    setDb((prev) => ({ ...prev, activeUserId: userId }));
    const user = db.users.find((u) => u.id === userId);
    if (user) notify(`Viewing as ${user.fullName} (UI simulation only).`, 'info');
  };

  const computeEstimatedWatts = (device: Device, nextState: DeviceState): number => {
    if (nextState.locked !== undefined && device.type === 'Smart Lock') {
      return 1;
    }
    if (!nextState.powerOn) {
      return device.type === 'EV Charger' || device.type === 'Smart Plug' ? 2 : 0;
    }
    if (device.type === 'Smart Light' && nextState.brightness !== undefined) {
      return Math.round((device.ratedPowerWatts * nextState.brightness) / 100);
    }
    if ((device.type === 'Dimmer Switch' || device.type === 'Smart Blind') && nextState.dimmerLevel !== undefined) {
      return Math.round((device.ratedPowerWatts * nextState.dimmerLevel) / 100);
    }
    if ((device.type === 'Thermostat' || device.type === 'Heat Pump') && nextState.targetTempC !== undefined) {
      const base = nextState.currentTempC ?? 20;
      const delta = Math.max(0, nextState.targetTempC - base);
      return Math.round(Math.min(device.ratedPowerWatts, 320 + delta * 340));
    }
    if (device.type === 'EV Charger' && nextState.evCurrentAmps !== undefined) {
      return Math.round(Math.min(device.ratedPowerWatts, nextState.evCurrentAmps * 230));
    }
    return Math.round(device.ratedPowerWatts * 0.65);
  };

  const applyDeviceControl = (
    deviceId: string,
    patch: Partial<DeviceState>,
    commandName: string,
    valueLabel: string
  ) => {
    const ts = nowTimestamp();
    const target = db.devices.find((d) => d.id === deviceId);
    if (!target) return;

    setDb((prev) => {
      const devices = prev.devices.map((d) => {
        if (d.id !== deviceId) return d;
        const merged: DeviceState = { ...d.state, ...patch };
        const powerWatts = patch.powerWatts !== undefined ? patch.powerWatts : computeEstimatedWatts(d, merged);
        return {
          ...d,
          state: { ...merged, powerWatts },
          lastUpdated: ts,
        };
      });
      const updated = devices.find((d) => d.id === deviceId)!;
      return {
        ...prev,
        devices,
        deviceCommands: [
          {
            id: createId('cmd'),
            homeId: target.homeId,
            deviceId,
            actor: `${activeUser.fullName} (${activeRole})`,
            command: commandName,
            value: valueLabel,
            status: 'Applied (Demo)' as const,
            timestamp: ts,
          },
          ...prev.deviceCommands,
        ].slice(0, 120),
        deviceStateHistory: [
          {
            id: createId('dsh'),
            deviceId,
            timestamp: ts,
            summary: `${commandName.replace(/_/g, ' ').toLowerCase()}: ${valueLabel}`,
            powerWatts: updated.state.powerWatts,
          },
          ...prev.deviceStateHistory,
        ].slice(0, 150),
        auditLogs: [
          {
            id: createId('aud'),
            homeId: target.homeId,
            timestamp: ts,
            actor: activeUser.fullName,
            actorRole: activeRole,
            actionType: 'Device Control',
            entity: target.name,
            details: `Simulated command ${commandName} → ${valueLabel}`,
            status: 'Success' as const,
          },
          ...prev.auditLogs,
        ].slice(0, 200),
      };
    });
    notify(`${target.name}: ${valueLabel} (demo state updated).`, 'success');
  };

  const activateSceneById = (sceneId: string) => {
    const scene = db.scenes.find((s) => s.id === sceneId);
    if (!scene) return;
    const ts = nowTimestamp();

    setDb((prev) => {
      const devices = prev.devices.map((d) => {
        const action = scene.actions.find((a) => a.deviceId === d.id);
        if (!action) return d;
        const merged = { ...d.state, ...action.patch };
        return {
          ...d,
          state: merged,
          lastUpdated: ts,
        };
      });
      const scenes = prev.scenes.map((s) => (s.id === sceneId ? { ...s, lastActivatedAt: ts } : s));
      return {
        ...prev,
        devices,
        scenes,
        deviceCommands: [
          ...scene.actions.map((a) => ({
            id: createId('cmd'),
            homeId: scene.homeId,
            deviceId: a.deviceId,
            actor: `${activeUser.fullName} (Scene: ${scene.name})`,
            command: 'SCENE_APPLY',
            value: a.summary,
            status: 'Applied (Demo)' as const,
            timestamp: ts,
          })),
          ...prev.deviceCommands,
        ].slice(0, 120),
        auditLogs: [
          {
            id: createId('aud'),
            homeId: scene.homeId,
            timestamp: ts,
            actor: activeUser.fullName,
            actorRole: activeRole,
            actionType: 'Scene Activation',
            entity: scene.name,
            details: `Applied ${scene.actions.length} demo device updates`,
            status: 'Success' as const,
          },
          ...prev.auditLogs,
        ].slice(0, 200),
      };
    });
    notify(`Scene "${scene.name}" activated in demo mode (${scene.actions.length} devices updated).`, 'success');
  };

  const resetDemoData = () => {
    const fresh = createSeedData();
    setDb(fresh);
    setRoleOverride(null);
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(fresh));
    } catch {
      // Ignore storage error
    }
    notify('Local demo dataset restored to initial sample values.', 'info');
  };

  return (
    <ShemsContext.Provider
      value={{
        db,
        activeModule,
        setActiveModule,
        selectedHome,
        activeUser,
        activeRole,
        roleOverride,
        setRoleOverride,
        selectHome,
        selectDemoUser,
        updateDb,
        addAuditLog,
        applyDeviceControl,
        activateSceneById,
        resetDemoData,
        toasts,
        notify,
        dismissToast,
      }}
    >
      {children}
    </ShemsContext.Provider>
  );
}

export function useShems() {
  const ctx = useContext(ShemsContext);
  if (!ctx) throw new Error('useShems must be used inside ShemsProvider');
  return ctx;
}
