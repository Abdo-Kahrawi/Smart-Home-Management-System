export type ModuleId =
  | 'overview'
  | 'homes'
  | 'devices'
  | 'energy'
  | 'automations'
  | 'schedules'
  | 'alerts'
  | 'billing'
  | 'solar'
  | 'maintenance'
  | 'members'
  | 'audit'
  | 'records'
  | 'dictionary';

export type UserRole = 'Owner' | 'Resident' | 'Guest' | 'Child';

export type ConnectionStatus = 'Online' | 'Offline' | 'Faulty';

/** DEVICE_TYPE.type_name */
export type DeviceType = 'Light' | 'AC' | 'Refrigerator' | 'TV' | 'Plug' | 'Inverter' | 'Battery' | 'EV Charger' | 'Hub';

export type DeviceCapability = 'on_off' | 'brightness' | 'thermostat';

export type AlertSeverity = 'Critical' | 'Warning' | 'Info';

export type TriggerType = 'Time' | 'Energy' | 'Device State';

export type ActionType = 'ON' | 'OFF' | 'SET';

export type RateType = 'Flat' | 'Time-of-Use' | 'Tiered' | 'Export / Feed-in';

export type BillStatus = 'Paid' | 'Pending' | 'Overdue';

export type MaintenanceStatus = 'Scheduled' | 'Completed';

export type FirmwareStatus = 'Up to Date' | 'Update Available' | 'Updating' | 'Failed';

export type AccessGrantStatus = 'Active' | 'Scheduled' | 'Expired' | 'Revoked';

export type GrantScopeType = 'Home' | 'Room' | 'Zone';

export interface Home {
  id: string;
  name: string;
  address: string;
  street: string;
  homeType: string;
  status: string;
  currency: 'EGP';
  utilityAccountId: string;
  createdAt: string;
  limitedAccess: boolean;
}

export interface Floor {
  id: string;
  homeId: string;
  name: string;
  level: number;
}

export interface Room {
  id: string;
  homeId: string;
  floorId: string;
  name: string;
  roomType: string;
}

export interface Zone {
  id: string;
  homeId: string;
  name: string;
  description: string;
  roomIds: string[];
}

export interface UserProfile {
  id: string;
  fullName: string;
  email: string;
}

export interface HomeMembership {
  id: string;
  homeId: string;
  userId: string;
  role: UserRole;
  joinedAt: string;
  validUntil: string | null;
  status: string;
}

export interface AccessGrant {
  id: string;
  homeId: string;
  userId: string;
  scopeType: GrantScopeType;
  scopeId: string;
  scopeLabel: string;
  startsAt: string;
  endsAt: string;
  status: AccessGrantStatus;
}

export interface Hub {
  id: string;
  homeId: string;
  name: string;
  protocol: string;
  status: ConnectionStatus;
  ipAddress: string;
  firmwareVersion: string;
}

export interface DeviceState {
  powerOn: boolean;
  brightness?: number;
  targetTempC?: number;
  powerWatts: number;
}

export interface Device {
  id: string;
  homeId: string;
  roomId: string | null;
  name: string;
  manufacturer: string;
  model: string;
  serialNumber: string;
  type: DeviceType;
  capabilities: DeviceCapability[];
  status: ConnectionStatus;
  connection: string;
  ratedPowerWatts: number;
  firmwareVersion: string;
  latestFirmwareVersion: string;
  state: DeviceState;
  lastUpdated: string;
}

export interface DeviceStateHistory {
  id: string;
  deviceId: string;
  timestamp: string;
  summary: string;
  powerWatts: number;
}

export interface DeviceCommand {
  id: string;
  homeId: string;
  deviceId: string;
  actor: string;
  command: string;
  value: string;
  status: 'Pending' | 'Successful' | 'Failed';
  timestamp: string;
}

export interface EnergyMeter {
  id: string;
  homeId: string;
  serialNumber: string;
  meterType: string;
  status: string;
  latestReadingKwh: number;
  lastReadAt: string;
}

export interface EnergyReading {
  id: string;
  homeId: string;
  deviceId: string;
  roomId: string | null;
  timestamp: string;
  energyKwh: number;
  avgPowerWatts: number;
  costUsd: number;
  bucket: 'today' | 'week' | 'month';
}

export interface AutomationAction {
  id: string;
  order: number;
  type: ActionType;
  value: string;
  targetId: string;
  targetLabel: string;
  parameter: string;
}

export interface AutomationRule {
  id: string;
  homeId: string;
  name: string;
  description: string;
  enabled: boolean;
  triggerType: TriggerType;
  triggerCondition: string;
  operator: string;
  thresholdValue: number | null;
  triggerTime: string;
  actions: AutomationAction[];
}

export interface SceneAction {
  deviceId: string;
  deviceLabel: string;
  summary: string;
  type: ActionType;
  value: string;
}

export interface Scene {
  id: string;
  homeId: string;
  name: string;
  description: string;
  enabled: boolean;
  actions: SceneAction[];
}

export interface Schedule {
  id: string;
  homeId: string;
  name: string;
  sceneId: string;
  time: string;
  endTime: string;
  recurrence: string;
  days: string[];
  enabled: boolean;
}

export interface AlertNotification {
  id: string;
  homeId: string;
  severity: AlertSeverity;
  category: 'Energy' | 'Device' | 'System' | 'Tariff' | 'Solar';
  title: string;
  message: string;
  source: string;
  timestamp: string;
  read: boolean;
  resolved: boolean;
}

export interface UtilityAccount {
  id: string;
  providerName: string;
  accountNumber: string;
  serviceAddress: string;
  website: string;
  contractStart: string;
  status: string;
}

export interface TariffTier {
  label: string;
  windowOrRange: string;
  ratePerKwhUsd: number;
}

export interface BillPlanRate {
  id: string;
  homeId: string;
  planName: string;
  rateType: RateType;
  fixedMonthlyChargeUsd: number;
  taxRatePercent: number;
  effectiveFrom: string;
  tiers: TariffTier[];
}

export interface EnergyBill {
  id: string;
  homeId: string;
  utilityAccountId: string;
  planId: string;
  periodLabel: string;
  periodStart: string;
  periodEnd: string;
  dueDate: string;
  consumedKwh: number;
  energyCostUsd: number;
  fixedChargesUsd: number;
  taxUsd: number;
  totalUsd: number;
  paidUsd: number;
  status: BillStatus;
}

export interface Payment {
  id: string;
  billId: string;
  homeId: string;
  amountUsd: number;
  method: string;
  reference: string;
  paidAt: string;
  status: string;
}

export interface EnergySource {
  id: string;
  homeId: string;
  name: string;
  sourceType: string;
  capacityKw: number;
  todayGenerationKwh: number;
  status: string;
  installedAt: string;
}

export interface Inverter {
  id: string;
  homeId: string;
  model: string;
  ratedKw: number;
  efficiencyPct: number;
  mode: string;
  gridStatus: string;
  status: ConnectionStatus;
}

export interface StorageUnit {
  id: string;
  homeId: string;
  name: string;
  capacityKwh: number;
  stateOfChargePct: number;
  health: string;
  mode: string;
  maxChargeKw: number;
  maxDischargeKw: number;
  status: ConnectionStatus;
}

export interface DerTelemetry {
  id: string;
  homeId: string;
  timestamp: string;
  generatedKwh: number;
  storedKwh: number;
  dischargedKwh: number;
  feedInKwh: number;
}

export interface DeviceMaintenance {
  id: string;
  homeId: string;
  deviceId: string;
  maintenanceType: 'Repair' | 'Inspection' | 'Replacement';
  description: string;
  scheduledDate: string;
  completedDate: string | null;
  costUsd: number;
  status: MaintenanceStatus;
}

export interface FirmwareUpdate {
  id: string;
  homeId: string;
  deviceId: string;
  currentVersion: string;
  targetVersion: string;
  status: FirmwareStatus;
  lastAttemptAt: string | null;
  resultNote: string;
}

export interface SystemEvent {
  id: string;
  homeId: string;
  timestamp: string;
  eventType: string;
  severity: AlertSeverity;
  source: string;
  description: string;
  status: 'Nominal' | 'Notice' | 'Action Required';
}

export interface AuditLog {
  id: string;
  homeId: string;
  timestamp: string;
  actor: string;
  actorRole: string;
  actionType: string;
  entity: string;
  details: string;
  status: 'Success' | 'Failure';
}

export interface ShemsDatabase {
  selectedHomeId: string;
  activeUserId: string;
  homes: Home[];
  floors: Floor[];
  rooms: Room[];
  zones: Zone[];
  users: UserProfile[];
  memberships: HomeMembership[];
  accessGrants: AccessGrant[];
  hubs: Hub[];
  devices: Device[];
  deviceStateHistory: DeviceStateHistory[];
  deviceCommands: DeviceCommand[];
  energyMeters: EnergyMeter[];
  energyReadings: EnergyReading[];
  automationRules: AutomationRule[];
  scenes: Scene[];
  schedules: Schedule[];
  alerts: AlertNotification[];
  utilityAccounts: UtilityAccount[];
  billPlans: BillPlanRate[];
  energyBills: EnergyBill[];
  payments: Payment[];
  energySources: EnergySource[];
  inverters: Inverter[];
  storageUnits: StorageUnit[];
  derTelemetry: DerTelemetry[];
  maintenanceJobs: DeviceMaintenance[];
  firmwareUpdates: FirmwareUpdate[];
  systemEvents: SystemEvent[];
  auditLogs: AuditLog[];
}
