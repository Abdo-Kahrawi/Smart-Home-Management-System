import { Device, UserRole } from '../types/shems';

export interface RolePermissions {
  label: UserRole;
  summary: string;
  canManageSpaces: boolean;
  canManageDevices: boolean;
  canControlAllDevices: boolean;
  canControlBasicDevices: boolean;
  canControlThermostat: boolean;
  canManageAutomations: boolean;
  canActivateAllScenes: boolean;
  canActivateSafeScenes: boolean;
  canManageSchedules: boolean;
  canAcknowledgeAlerts: boolean;
  canViewBilling: boolean;
  canRecordDemoPayment: boolean;
  canManageDer: boolean;
  canManageMaintenance: boolean;
  canManageFirmware: boolean;
  canManageMembers: boolean;
  canViewAuditLog: boolean;
}

const ROLE_PERMISSIONS: Record<UserRole, RolePermissions> = {
  Owner: {
    label: 'Owner',
    summary: 'Full access across spaces, devices, automations, billing, members, and logs.',
    canManageSpaces: true,
    canManageDevices: true,
    canControlAllDevices: true,
    canControlBasicDevices: true,
    canControlThermostat: true,
    canManageAutomations: true,
    canActivateAllScenes: true,
    canActivateSafeScenes: true,
    canManageSchedules: true,
    canAcknowledgeAlerts: true,
    canViewBilling: true,
    canRecordDemoPayment: true,
    canManageDer: true,
    canManageMaintenance: true,
    canManageFirmware: true,
    canManageMembers: true,
    canViewAuditLog: true,
  },
  Resident: {
    label: 'Resident',
    summary: 'Can control devices, run scenes, view billing and reports, and manage alerts.',
    canManageSpaces: false,
    canManageDevices: false,
    canControlAllDevices: true,
    canControlBasicDevices: true,
    canControlThermostat: true,
    canManageAutomations: true,
    canActivateAllScenes: true,
    canActivateSafeScenes: true,
    canManageSchedules: true,
    canAcknowledgeAlerts: true,
    canViewBilling: true,
    canRecordDemoPayment: false,
    canManageDer: false,
    canManageMaintenance: false,
    canManageFirmware: false,
    canManageMembers: false,
    canViewAuditLog: true,
  },
  Guest: {
    label: 'Guest',
    summary: 'Limited access to view rooms and adjust lights, dimmers, and room comfort.',
    canManageSpaces: false,
    canManageDevices: false,
    canControlAllDevices: false,
    canControlBasicDevices: true,
    canControlThermostat: true,
    canManageAutomations: false,
    canActivateAllScenes: false,
    canActivateSafeScenes: true,
    canManageSchedules: false,
    canAcknowledgeAlerts: false,
    canViewBilling: false,
    canRecordDemoPayment: false,
    canManageDer: false,
    canManageMaintenance: false,
    canManageFirmware: false,
    canManageMembers: false,
    canViewAuditLog: false,
  },
  Child: {
    label: 'Child',
    summary: 'Safe controls only (lights and safe scenes). Restricted from locks, EV, thermostat, and billing.',
    canManageSpaces: false,
    canManageDevices: false,
    canControlAllDevices: false,
    canControlBasicDevices: true,
    canControlThermostat: false,
    canManageAutomations: false,
    canActivateAllScenes: false,
    canActivateSafeScenes: true,
    canManageSchedules: false,
    canAcknowledgeAlerts: false,
    canViewBilling: false,
    canRecordDemoPayment: false,
    canManageDer: false,
    canManageMaintenance: false,
    canManageFirmware: false,
    canManageMembers: false,
    canViewAuditLog: false,
  },
  Installer: {
    label: 'Installer',
    summary: 'Technical access to register devices, manage maintenance, firmware, DER assets, and system logs.',
    canManageSpaces: false,
    canManageDevices: true,
    canControlAllDevices: true,
    canControlBasicDevices: true,
    canControlThermostat: true,
    canManageAutomations: false,
    canActivateAllScenes: false,
    canActivateSafeScenes: false,
    canManageSchedules: false,
    canAcknowledgeAlerts: true,
    canViewBilling: false,
    canRecordDemoPayment: false,
    canManageDer: true,
    canManageMaintenance: true,
    canManageFirmware: true,
    canManageMembers: false,
    canViewAuditLog: true,
  },
};

export function getPermissions(role: UserRole): RolePermissions {
  return ROLE_PERMISSIONS[role];
}

export function canControlDevice(role: UserRole, device: Device): boolean {
  const perms = getPermissions(role);
  if (perms.canControlAllDevices) return true;
  if (device.type === 'Smart Light' || device.type === 'Dimmer Switch' || device.type === 'Smart Blind') {
    return perms.canControlBasicDevices;
  }
  if (device.type === 'Thermostat') {
    return perms.canControlThermostat;
  }
  return false;
}

export function canActivateScene(role: UserRole, presetKey: string): boolean {
  const perms = getPermissions(role);
  if (perms.canActivateAllScenes) return true;
  if (perms.canActivateSafeScenes) {
    return presetKey === 'Sleep' || presetKey === 'Movie' || presetKey === 'Home';
  }
  return false;
}

export const ALL_ROLES: UserRole[] = ['Owner', 'Resident', 'Guest', 'Child', 'Installer'];
