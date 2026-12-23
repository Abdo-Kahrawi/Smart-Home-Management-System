import { Device, UserRole } from '../types/shems';

/** Permission codes per role, as stored in ROLE_PERMISSION. */
export type RolePermissionCodes = Partial<Record<UserRole, string[]>>;

const SUMMARY: Record<UserRole, string> = {
  Owner: 'Manages the home, its members, devices, automations and billing.',
  Resident: 'Controls devices, activates scenes and views energy and bills.',
  Guest: 'Views the rooms shared through an access grant.',
  Child: 'Views the rooms shared through an access grant.',
};

let roleCodes: RolePermissionCodes = {};

/** Called with the server's data before the dashboard renders. */
export function configurePermissions(codes: RolePermissionCodes) {
  roleCodes = codes;
}

/**
 * Decides which controls to show. The server checks the same permissions again on
 * every request, so changing these values in the browser grants nothing.
 */
export function getPermissions(role: UserRole) {
  const has = (code: string) => roleCodes[role]?.includes(code) ?? false;
  const owner = role === 'Owner';
  return {
    label: role,
    summary: SUMMARY[role],
    canManageSpaces: owner,
    canManageDevices: has('device:manage'),
    canControlDevices: has('device:control'),
    canManageAutomations: has('automation:manage'),
    canViewRoutines: has('automation:manage') || has('device:control'),
    canManageSchedules: has('automation:manage'),
    canAcknowledgeAlerts: has('device:control'),
    canViewBilling: has('billing:view'),
    canRecordPayment: owner && has('billing:view'),
    canManageMaintenance: has('device:manage'),
    canManageFirmware: has('device:manage'),
    canManageMembers: owner,
    canViewAuditLog: owner,
  };
}

export function canControlDevice(role: UserRole, device: Device): boolean {
  return device.capabilities.length > 0 && getPermissions(role).canControlDevices;
}

export function canActivateScene(role: UserRole): boolean {
  return getPermissions(role).canControlDevices;
}

export const ALL_ROLES: UserRole[] = ['Owner', 'Resident', 'Guest', 'Child'];
