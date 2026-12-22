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
  | 'audit';

export type UserRole = 'Owner' | 'Resident' | 'Guest' | 'Child' | 'Installer';

export type ConnectionStatus = 'Online' | 'Offline' | 'Degraded';

export type DeviceType =
  | 'Smart Light'
  | 'Dimmer Switch'
  | 'Thermostat'
  | 'Smart Plug'
  | 'EV Charger'
  | 'Heat Pump'
  | 'Smart Lock'
  | 'Appliance'
  | 'Solar Sensor'
  | 'Smart Blind';

export type DeviceCapability =
  | 'on_off'
  | 'brightness'
  | 'dimmer'
  | 'thermostat'
  | 'lock'
  | 'ev_current';

export type AlertSeverity = 'Critical' | 'Warning' | 'Info';

export type TriggerType =
  | 'Time'
  | 'Device State'
  | 'Energy Threshold'
  | 'Tariff Period'
  | 'Demand-Response Event';

export type ActionType = 'Device Command' | 'Scene Activation' | 'Notification';

export type RateType = 'Flat' | 'Time-of-Use' | 'Tiered' | 'Export / Feed-in';

export type BillStatus = 'Paid' | 'Pending' | 'Overdue';

export type MaintenanceStatus = 'Scheduled' | 'In Progress' | 'Completed' | 'Cancelled';

export type FirmwareStatus = 'Up to Date' | 'Update Available' | 'Updating' | 'Failed';

export type AccessGrantStatus = 'Active' | 'Scheduled' | 'Expired' | 'Revoked';

export type GrantScopeType = 'Home' | 'Floor' | 'Room' | 'Zone';

export interface Home {
  id: string;
  name: string;
  address: string;
  timezone: string;
  areaSqm: number;
  occupants: number;
  currency: 'USD';
  utilityAccountId: string;
  createdAt: string;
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
  areaSqm: number;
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
  title: string;
}

export interface HomeMembership {
  id: string;
  homeId: string;
  userId: string;
  role: UserRole;
  scopeNote: string;
  joinedAt: string;
}

export interface AccessGrant {
  id: string;
  homeId: string;
  userId: string;
  role: UserRole;
  scopeType: GrantScopeType;
  scopeId: string;
  scopeLabel: string;
  startsAt: string;
  endsAt: string;
  status: AccessGrantStatus;
  reason: string;
}

export interface Hub {
  id: string;
  homeId: string;
  name: string;
  protocol: 'Zigbee' | 'Matter' | 'Z-Wave' | 'Wi-Fi' | 'Ethernet';
  status: ConnectionStatus;
  ipAddress: string;
  firmwareVersion: string;
}

export interface DeviceState {
  powerOn: boolean;
  brightness?: number;
  dimmerLevel?: number;
  targetTempC?: number;
  currentTempC?: number;
  locked?: boolean;
  evCurrentAmps?: number;
  powerWatts: number;
}

export interface Device {
  id: string;
  homeId: string;
  roomId: string | null;
  hubId: string;
  name: string;
  manufacturer: string;
  model: string;
  type: DeviceType;
  capabilities: DeviceCapability[];
  status: ConnectionStatus;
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
  status: 'Applied (Demo)' | 'Rejected' | 'Queued';
  timestamp: string;
}

export interface EnergyMeter {
  id: string;
  homeId: string;
  serialNumber: string;
  meterType: 'Grid Import' | 'Grid Export' | 'Solar Production' | 'Sub-Panel';
  installLocation: string;
  status: ConnectionStatus;
  latestReadingKwh: number;
  lastReadAt: string;
}

export interface MeterReading {
  id: string;
  meterId: string;
  homeId: string;
  timestamp: string;
  cumulativeKwh: number;
  deltaKwh: number;
  voltageV: number;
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
  thresholdValue: string;
  actions: AutomationAction[];
  lastTriggeredAt: string | null;
}

export interface AutomationExecution {
  id: string;
  ruleId: string;
  homeId: string;
  ruleName: string;
  timestamp: string;
  triggerDetail: string;
  result: 'Success (Demo)' | 'Skipped' | 'Blocked by Role';
  actionsSummary: string;
}

export interface SceneAction {
  deviceId: string;
  deviceLabel: string;
  summary: string;
  patch: Partial<DeviceState>;
}

export interface Scene {
  id: string;
  homeId: string;
  name: string;
  description: string;
  presetKey: 'Home' | 'Away' | 'Sleep' | 'Movie' | 'Eco' | 'Custom';
  lastActivatedAt: string | null;
  actions: SceneAction[];
}

export interface Schedule {
  id: string;
  homeId: string;
  name: string;
  sceneId: string;
  time: string;
  days: string[];
  enabled: boolean;
  lastRunAt: string | null;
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
  contactEmail: string;
  autopayEnabled: boolean;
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
  exportCreditRateUsd: number;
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
  exportedKwh: number;
  energyCostUsd: number;
  fixedChargesUsd: number;
  exportCreditUsd: number;
  taxUsd: number;
  totalUsd: number;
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
  actor: string;
}

export interface EnergySource {
  id: string;
  homeId: string;
  name: string;
  sourceType: 'Rooftop Solar PV' | 'Small Wind' | 'Community Solar';
  capacityKw: number;
  currentOutputKw: number;
  todayGenerationKwh: number;
  status: ConnectionStatus;
  installedAt: string;
}

export interface Inverter {
  id: string;
  homeId: string;
  sourceId: string;
  model: string;
  ratedKw: number;
  efficiencyPct: number;
  mode: 'Grid-Tie' | 'Self-Consumption' | 'Backup Reserve' | 'Offline';
  status: ConnectionStatus;
  temperatureC: number;
}

export interface StorageUnit {
  id: string;
  homeId: string;
  name: string;
  capacityKwh: number;
  stateOfChargePct: number;
  powerKw: number;
  mode: 'Charging' | 'Discharging' | 'Idle';
  healthPct: number;
  cycles: number;
  status: ConnectionStatus;
}

export interface DerTelemetry {
  id: string;
  homeId: string;
  timestamp: string;
  hourLabel: string;
  solarKw: number;
  loadKw: number;
  batterySocPct: number;
  gridImportKw: number;
  gridExportKw: number;
}

export interface DeviceMaintenance {
  id: string;
  homeId: string;
  deviceId: string;
  maintenanceType: 'Inspection' | 'Calibration' | 'Filter Replacement' | 'Repair' | 'Cleaning';
  description: string;
  scheduledDate: string;
  completedDate: string | null;
  costUsd: number;
  technician: string;
  status: MaintenanceStatus;
}

export interface FirmwareUpdate {
  id: string;
  homeId: string;
  deviceId: string;
  currentVersion: string;
  targetVersion: string;
  releaseNotes: string;
  status: FirmwareStatus;
  lastAttemptAt: string | null;
  resultNote: string;
}

export interface SystemEvent {
  id: string;
  homeId: string;
  timestamp: string;
  eventType: 'Hub Connectivity' | 'Demand Response' | 'Telemetry Sync' | 'Tariff Update' | 'Firmware Service';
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
  actorRole: UserRole;
  actionType: string;
  entity: string;
  details: string;
  status: 'Success' | 'Denied' | 'Demo Note';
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
  meterReadings: MeterReading[];
  energyReadings: EnergyReading[];
  automationRules: AutomationRule[];
  automationExecutions: AutomationExecution[];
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
