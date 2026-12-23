import { isOwner, loadAccess } from './access.js';

const ts = column => `to_char(${column} AT TIME ZONE 'Africa/Cairo', 'YYYY-MM-DD HH24:MI')`;
const s = value => (value === null || value === undefined ? null : String(value));
const ROLE_LABEL = { 'Home Owner': 'Owner' };
const role = name => ROLE_LABEL[name] ?? name;
const SEVERITY = { Critical: 'Critical', High: 'Warning', Medium: 'Warning', Low: 'Info' };
const DAY_ORDER = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

export function capabilities(typeName, controllable) {
  if (!controllable) return [];
  if (typeName === 'Light') return ['on_off', 'brightness'];
  if (typeName === 'AC') return ['on_off', 'thermostat'];
  return ['on_off'];
}

/** Applies a rate's time window, including windows that cross midnight. */
export function rateAt(rates, time) {
  const inWindow = r => r.start === null || (r.start < r.end ? time >= r.start && time < r.end : time >= r.start || time < r.end);
  return (rates.find(r => r.start !== null && inWindow(r)) ?? rates.find(r => r.start === null) ?? { price: 0 }).price;
}

const daysBetween = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 86400000);

/** Everything the signed-in user may see, already filtered by role, permission and access grant. */
export async function loadDashboard(db, user) {
  const access = await loadAccess(db, user.user_id);
  const homeIds = [...access.keys()];
  const q = async (sql, params = [homeIds]) => (await db.query(sql, params)).rows;

  const codes = await q(`SELECT r.role_name, array_agg(p.permission_code) AS codes FROM role r
    JOIN role_permission USING (role_id) JOIN permission p USING (permission_id) GROUP BY r.role_name`, []);
  const rolePermissions = Object.fromEntries(codes.map(r => [role(r.role_name), r.codes]));

  const homesWhere = test => homeIds.filter(id => test(access.get(id)));
  const whole = homesWhere(a => a.rooms === null);
  const owned = homesWhere(isOwner);
  const billing = homesWhere(a => a.codes.has('billing:view'));
  const routines = homesWhere(a => a.codes.has('automation:manage') || a.codes.has('device:control'));
  const seesRoom = (homeId, roomId) => access.get(homeId).rooms === null || (roomId !== null && access.get(homeId).rooms.has(roomId));

  const homes = await q(`SELECT h.*, h.created_at::text AS created, pa.city,
      (SELECT ua.utility_account_id FROM utility_account ua WHERE ua.home_id = h.home_id ORDER BY ua.status, ua.utility_account_id LIMIT 1) AS account
    FROM home h JOIN postal_area pa USING (country, postal_code) WHERE h.home_id = ANY($1) ORDER BY h.home_id`);
  const rooms = (await q(`SELECT r.*, f.home_id FROM room r JOIN floor f USING (floor_id) WHERE f.home_id = ANY($1) ORDER BY r.room_id`))
    .filter(r => seesRoom(r.home_id, r.room_id));
  const roomIds = new Set(rooms.map(r => r.room_id));
  const floorIds = new Set(rooms.map(r => r.floor_id));
  const floors = (await q(`SELECT * FROM floor WHERE home_id = ANY($1) ORDER BY floor_number`))
    .filter(f => access.get(f.home_id).rooms === null || floorIds.has(f.floor_id));
  const zones = (await q(`SELECT z.*, COALESCE(array_agg(zr.room_id) FILTER (WHERE zr.room_id IS NOT NULL), '{}') AS rooms
    FROM zone z LEFT JOIN zone_room zr USING (zone_id) WHERE z.home_id = ANY($1) GROUP BY z.zone_id ORDER BY z.zone_id`))
    .map(z => ({ ...z, rooms: z.rooms.filter(id => roomIds.has(id)) }))
    .filter(z => access.get(z.home_id).rooms === null || z.rooms.length);

  const devices = (await q(`
    SELECT d.*, dt.type_name, dt.controllable, dm.power_rating::float8 AS rating, st.power_state, st.watts, st.temperature, st.brightness,
           COALESCE(st.at, to_char(d.installation_date, 'YYYY-MM-DD')) AS updated,
           c.connection_type, c.network_name, host(c.ip_address) AS ip, c.status AS link,
           (SELECT f.version_number FROM firmware f JOIN firmware_compatibility fc USING (firmware_id)
             WHERE fc.device_type_id = dt.device_type_id ORDER BY f.is_latest DESC, f.release_date DESC LIMIT 1) AS latest
    FROM device d JOIN device_model dm USING (manufacturer, model) JOIN device_type dt USING (device_type_id)
    LEFT JOIN LATERAL (SELECT power_state, current_value::float8 AS watts, temperature::float8, brightness::float8, ${ts('state_time')} AS at
      FROM device_state WHERE device_id = d.device_id ORDER BY state_time DESC, state_id DESC LIMIT 1) st ON TRUE
    LEFT JOIN LATERAL (SELECT * FROM device_connection WHERE device_id = d.device_id ORDER BY connection_num DESC LIMIT 1) c ON TRUE
    WHERE d.home_id = ANY($1) ORDER BY d.device_id`)).filter(d => seesRoom(d.home_id, d.room_id));
  const deviceIds = devices.map(d => d.device_id);
  const deviceHome = new Map(devices.map(d => [d.device_id, d.home_id]));
  const deviceName = new Map(devices.map(d => [d.device_id, d.device_name]));

  const activity = await loadActivity(db, access, deviceIds, owned);

  // Members: owners see everyone in the home, other roles only see themselves.
  const members = await q(`SELECT ur.*, ur.valid_from::text AS since, ur.valid_until::text AS until, r.role_name, u.first_name, u.last_name, u.email, u.status AS account
    FROM user_role ur JOIN role r USING (role_id) JOIN app_user u USING (user_id)
    WHERE ur.home_id = ANY($1) AND (ur.home_id = ANY($2) OR ur.user_id = $3) ORDER BY ur.home_id, ur.role_id, ur.user_id`, [homeIds, owned, user.user_id]);
  const grants = await q(`SELECT ag.*, ag.valid_from::text AS since, ag.valid_until::text AS until, rm.room_name, z.zone_name, h.home_name,
      ag.valid_until < (now() AT TIME ZONE 'Africa/Cairo')::date AS ended, ag.valid_from > (now() AT TIME ZONE 'Africa/Cairo')::date AS upcoming
    FROM access_grant ag JOIN home h USING (home_id) LEFT JOIN room rm USING (room_id) LEFT JOIN zone z ON z.zone_id = ag.zone_id
    WHERE ag.home_id = ANY($1) AND (ag.home_id = ANY($2) OR ag.user_id = $3) ORDER BY ag.access_grant_id DESC`, [homeIds, owned, user.user_id]);
  const people = new Map([[user.user_id, { id: s(user.user_id), fullName: `${user.first_name} ${user.last_name}`, email: user.email }]]);
  for (const m of members) people.set(m.user_id, { id: s(m.user_id), fullName: `${m.first_name} ${m.last_name}`, email: m.email });

  // Tariffs price each reading; the plan is the one on the home's most recent bill.
  const rates = await q(`SELECT latest.home_id, br.rate_type, br.price_per_kwh::float8 AS price, br.minimum_usage::float8 AS min, br.maximum_usage::float8 AS max,
      to_char(br.start_time, 'HH24:MI') AS start, to_char(br.end_time, 'HH24:MI') AS end, br.rate_id,
      bp.bill_plan_id, bp.bill_plan_name, bp.effective_from::text AS since, latest.fixed_charge::float8 AS fixed, latest.tax_pct
    FROM (SELECT DISTINCT ON (ua.home_id) ua.home_id, eb.bill_plan_id, eb.fixed_charge,
            (eb.tax_amount / NULLIF(eb.energy_cost, 0) * 100)::float8 AS tax_pct
          FROM energy_bill eb JOIN utility_account ua USING (utility_account_id) JOIN billing_period p USING (utility_account_id, period_id)
          WHERE ua.home_id = ANY($1) ORDER BY ua.home_id, p.end_date DESC) latest
    JOIN bill_plan bp USING (bill_plan_id) JOIN bill_rate br USING (bill_plan_id) ORDER BY br.rate_id`);
  const ratesOf = homeId => rates.filter(r => r.home_id === homeId);

  const rawReadings = await q(`SELECT device_id, ${ts('reading_timestamp')} AS at, energy_consumed_kwh::float8 AS kwh, power_watts::float8 AS watts
    FROM energy_reading WHERE device_id = ANY($1) ORDER BY reading_timestamp, device_id`, [deviceIds]);
  const lastDay = new Map();
  for (const r of rawReadings) lastDay.set(deviceHome.get(r.device_id), r.at.slice(0, 10));
  const roomOf = new Map(devices.map(d => [d.device_id, d.room_id]));
  const energyReadings = rawReadings.flatMap(r => {
    const homeId = deviceHome.get(r.device_id);
    const age = daysBetween(r.at.slice(0, 10), lastDay.get(homeId));
    const buckets = ['today', 'week', 'month'].filter((_, i) => age < [1, 7, 30][i]);
    return buckets.map(bucket => ({
      id: `${bucket}-${r.device_id}-${r.at}`, homeId: s(homeId), deviceId: s(r.device_id), roomId: s(roomOf.get(r.device_id)), timestamp: r.at,
      energyKwh: r.kwh, avgPowerWatts: r.watts, costUsd: r.kwh * rateAt(ratesOf(homeId), r.at.slice(11)), bucket,
    }));
  });

  const rules = await q(`SELECT ar.*, tr.trigger_type, tr.operator, tr.threshold_value::float8 AS threshold, to_char(tr.trigger_time, 'HH24:MI') AS trigger_time
    FROM automation_rule ar LEFT JOIN LATERAL (SELECT * FROM automation_trigger t WHERE t.rule_id = ar.rule_id ORDER BY trigger_id LIMIT 1) tr ON TRUE
    WHERE ar.home_id = ANY($1) ORDER BY ar.rule_id`, [routines]);
  const ruleActions = await q(`SELECT * FROM automation_action WHERE rule_id = ANY($1) ORDER BY rule_id, execution_order`, [rules.map(r => r.rule_id)]);
  const scenes = await q(`SELECT * FROM scene WHERE home_id = ANY($1) ORDER BY scene_id`, [routines]);
  const sceneActions = await q(`SELECT * FROM scene_action WHERE scene_id = ANY($1) ORDER BY scene_id, execution_order`, [scenes.map(x => x.scene_id)]);
  const schedules = await q(`SELECT sc.*, to_char(sc.start_time, 'HH24:MI') AS at, to_char(sc.end_time, 'HH24:MI') AS until,
      (SELECT scene_id FROM schedule_scene ss WHERE ss.schedule_id = sc.schedule_id ORDER BY scene_id LIMIT 1) AS scene_id,
      ARRAY(SELECT day_of_week FROM schedule_day sd WHERE sd.schedule_id = sc.schedule_id)::text[] AS days
    FROM schedule sc WHERE sc.home_id = ANY($1) ORDER BY sc.schedule_id`, [routines]);

  const alerts = (await q(`SELECT a.*, ${ts('a.generated_at')} AS at, t.home_id FROM alert a JOIN alert_threshold t USING (threshold_id)
    WHERE t.home_id = ANY($1) ORDER BY a.generated_at DESC`))
    .filter(a => access.get(a.home_id).rooms === null || deviceName.has(a.device_id));
  const events = await q(`SELECT *, ${ts('event_time')} AS at FROM system_event WHERE home_id = ANY($1) ORDER BY event_time DESC LIMIT 200`, [owned]);

  const accounts = await q(`SELECT ua.*, ua.contract_start::text AS since, up.provider_name, up.website, h.address FROM utility_account ua
    JOIN utility_provider up USING (provider_id) JOIN home h USING (home_id) WHERE ua.home_id = ANY($1)`, [billing]);
  const bills = await q(`SELECT eb.*, ua.home_id, p.start_date::text AS starts, p.end_date::text AS ends, eb.due_date::text AS due, to_char(p.start_date, 'FMMonth YYYY') AS label,
      p.total_consumption::float8 AS used, eb.energy_cost::float8 AS cost, eb.tax_amount::float8 AS tax, eb.fixed_charge::float8 AS fixed,
      eb.due_date < (now() AT TIME ZONE 'Africa/Cairo')::date AS late,
      COALESCE((SELECT sum(amount) FROM payment pm WHERE pm.utility_account_id = eb.utility_account_id AND pm.period_id = eb.period_id AND pm.status = 'Successful'), 0)::float8 AS paid
    FROM energy_bill eb JOIN billing_period p USING (utility_account_id, period_id) JOIN utility_account ua USING (utility_account_id)
    WHERE ua.home_id = ANY($1) ORDER BY p.start_date DESC`, [billing]);
  const payments = await q(`SELECT pm.*, pm.amount::float8 AS value, pm.payment_date::text AS at, ua.home_id FROM payment pm
    JOIN utility_account ua USING (utility_account_id) WHERE ua.home_id = ANY($1) ORDER BY pm.payment_date DESC`, [billing]);

  const meters = await q(`SELECT m.*, r.total::float8 AS total, r.at FROM energy_meter m LEFT JOIN LATERAL
      (SELECT total_energy_kwh AS total, ${ts('reading_timestamp')} AS at FROM meter_reading WHERE meter_id = m.meter_id ORDER BY reading_timestamp DESC LIMIT 1) r ON TRUE
    WHERE m.home_id = ANY($1) ORDER BY m.meter_id`, [whole]);
  const telemetry = await q(`SELECT t.inverter_id, t.source_id, ${ts('t.timestamp')} AS at, d.home_id, t.energy_generated_kwh::float8 AS generated, t.energy_stored_kwh::float8 AS stored,
      t.energy_discharged_kwh::float8 AS discharged, t.grid_feed_in_kwh::float8 AS feed_in
    FROM der_telemetry t JOIN inverter i USING (inverter_id) JOIN device d USING (device_id) WHERE d.home_id = ANY($1) ORDER BY t.timestamp`, [whole]);
  const sources = await q(`SELECT *, capacity_kwp::float8 AS kwp, installation_date::text AS installed FROM energy_source WHERE home_id = ANY($1) ORDER BY source_id`, [whole]);
  const inverters = await q(`SELECT i.*, i.rated_ac_output_kw::float8 AS kw, i.efficiency_rating::float8 AS eff, d.device_name, d.home_id, d.status FROM inverter i JOIN device d USING (device_id) WHERE d.home_id = ANY($1)`, [whole]);
  const storage = await q(`SELECT su.*, su.usable_capacity_kwh::float8 AS kwh, su.current_soc_percentage::float8 AS soc, su.max_charge_rate_kw::float8 AS charge,
      su.max_discharge_rate_kw::float8 AS discharge, d.device_name, d.home_id, d.status, i.current_mode FROM storage_unit su JOIN device d USING (device_id) JOIN inverter i USING (inverter_id) WHERE d.home_id = ANY($1)`, [whole]);

  const maintenance = await q(`SELECT *, scheduled_date::text AS due, completed_date::text AS done, cost::float8 AS price FROM device_maintenance WHERE device_id = ANY($1) ORDER BY scheduled_date DESC`, [deviceIds]);
  const updates = await q(`SELECT DISTINCT ON (fu.device_id) fu.*, f.version_number, ${ts('fu.started_at')} AS at FROM firmware_update fu JOIN firmware f USING (firmware_id)
    WHERE fu.device_id = ANY($1) ORDER BY fu.device_id, fu.started_at DESC`, [deviceIds]);

  const describe = action => (action.action_type === 'SET' ? `Set to ${action.action_value}` : `Turn ${action.action_type}`);
  const solarDay = new Map();
  for (const t of telemetry) solarDay.set(t.home_id, t.at.slice(0, 10));

  return {
    rolePermissions,
    db: {
      selectedHomeId: s(homeIds[0]) ?? '',
      activeUserId: s(user.user_id),
      homes: homes.map(h => ({
        id: s(h.home_id), name: h.home_name, address: [h.address, h.city, h.country].join(', '), street: h.address, homeType: h.home_type, status: h.status,
        currency: 'EGP', utilityAccountId: s(h.account) ?? '', createdAt: h.created, limitedAccess: access.get(h.home_id).rooms !== null,
      })),
      floors: floors.map(f => ({ id: s(f.floor_id), homeId: s(f.home_id), name: f.floor_name, level: f.floor_number })),
      rooms: rooms.map(r => ({ id: s(r.room_id), homeId: s(r.home_id), floorId: s(r.floor_id), name: r.room_name, roomType: r.room_type })),
      zones: zones.map(z => ({ id: s(z.zone_id), homeId: s(z.home_id), name: z.zone_name, description: z.description ?? '', roomIds: z.rooms.map(String) })),
      users: [...people.values()],
      memberships: members.map(m => ({
        id: `${m.home_id}-${m.user_id}`, homeId: s(m.home_id), userId: s(m.user_id), role: role(m.role_name), joinedAt: m.since, validUntil: m.until,
        status: m.account === 'Suspended' ? 'Suspended' : m.status,
      })),
      accessGrants: grants.map(g => ({
        id: s(g.access_grant_id), homeId: s(g.home_id), userId: s(g.user_id), scopeType: g.room_id ? 'Room' : g.zone_id ? 'Zone' : 'Home',
        scopeId: s(g.room_id ?? g.zone_id ?? g.home_id), scopeLabel: g.room_name ?? g.zone_name ?? g.home_name, startsAt: g.since, endsAt: g.until,
        status: g.status === 'Active' && g.ended ? 'Expired' : g.status === 'Active' && g.upcoming ? 'Scheduled' : g.status,
      })),
      hubs: devices.filter(d => d.type_name === 'Hub').map(d => ({
        id: s(d.device_id), homeId: s(d.home_id), name: d.device_name, protocol: d.connection_type ?? 'Wi-Fi', status: d.status, ipAddress: d.ip ?? '', firmwareVersion: d.firmware_version ?? '',
      })),
      devices: devices.map(d => mapDevice(d)),
      ...activity,
      energyMeters: meters.map(m => ({ id: s(m.meter_id), homeId: s(m.home_id), serialNumber: m.meter_number, meterType: m.meter_type, status: m.status, latestReadingKwh: m.total ?? 0, lastReadAt: m.at ?? '' })),
      energyReadings,
      automationRules: rules.map(r => ({
        id: s(r.rule_id), homeId: s(r.home_id), name: r.automation_name, description: r.description ?? '', enabled: r.status === 'Active',
        triggerType: r.trigger_type ?? 'Time', triggerCondition: r.condition, operator: r.operator ?? '=', thresholdValue: r.threshold ?? null, triggerTime: r.trigger_time ?? '',
        actions: ruleActions.filter(a => a.rule_id === r.rule_id).map(a => ({ id: `${a.rule_id}-${a.action_num}`, order: a.execution_order, type: a.action_type, value: a.action_value ?? '', targetId: s(a.device_id), targetLabel: deviceName.get(a.device_id) ?? 'Device', parameter: describe(a) })),
      })),
      scenes: scenes.map(x => ({
        id: s(x.scene_id), homeId: s(x.home_id), name: x.scene_name, description: x.description ?? '', enabled: x.status === 'Active',
        actions: sceneActions.filter(a => a.scene_id === x.scene_id).map(a => ({ deviceId: s(a.device_id), deviceLabel: deviceName.get(a.device_id) ?? 'Device', summary: describe(a), type: a.action_type, value: a.action_value ?? '' })),
      })),
      schedules: schedules.map(x => ({
        id: s(x.schedule_id), homeId: s(x.home_id), name: x.schedule_name, sceneId: s(x.scene_id) ?? '', time: x.at, endTime: x.until, recurrence: x.recurrence_type, enabled: x.status === 'Active',
        days: DAY_ORDER.filter(d => x.days.includes(d)).map(d => d.slice(0, 3)),
      })),
      alerts: alerts.map(a => ({
        id: s(a.alert_id), homeId: s(a.home_id), severity: SEVERITY[a.severity], category: a.alert_type === 'High Consumption' ? 'Energy' : 'Device', title: a.alert_type, message: a.message,
        source: deviceName.get(a.device_id) ?? 'Whole home', timestamp: a.at, read: a.status !== 'New', resolved: a.status === 'Resolved',
      })),
      utilityAccounts: accounts.map(a => ({ id: s(a.utility_account_id), providerName: a.provider_name, accountNumber: a.account_number, serviceAddress: a.address, website: a.website ?? '', contractStart: a.since, status: a.status })),
      billPlans: billing.filter(id => ratesOf(id).length).map(id => {
        const own = ratesOf(id), p = own[0];
        return {
          id: s(p.bill_plan_id), homeId: s(id), planName: p.bill_plan_name, rateType: own.some(r => r.start) ? 'Time-of-Use' : 'Flat', fixedMonthlyChargeUsd: p.fixed, taxRatePercent: Math.round(p.tax_pct ?? 0), effectiveFrom: p.since,
          tiers: own.map(r => ({ label: r.rate_type, windowOrRange: r.start ? `${r.start} to ${r.end}` : r.max === null ? `From ${r.min} kWh` : `${r.min} to ${r.max} kWh`, ratePerKwhUsd: r.price })),
        };
      }),
      energyBills: bills.map(b => ({
        id: `${b.utility_account_id}-${b.period_id}`, homeId: s(b.home_id), utilityAccountId: s(b.utility_account_id), planId: s(b.bill_plan_id), periodLabel: b.label, periodStart: b.starts, periodEnd: b.ends, dueDate: b.due,
        consumedKwh: b.used ?? 0, energyCostUsd: b.cost, fixedChargesUsd: b.fixed, taxUsd: b.tax, totalUsd: b.cost + b.tax + b.fixed, paidUsd: b.paid, status: b.status === 'Paid' ? 'Paid' : b.late ? 'Overdue' : 'Pending',
      })),
      payments: payments.map(p => ({ id: `${p.utility_account_id}-${p.period_id}-${p.payment_id}`, billId: `${p.utility_account_id}-${p.period_id}`, homeId: s(p.home_id), amountUsd: p.value, method: p.payment_method, reference: p.transaction_reference, paidAt: p.at, status: p.status })),
      energySources: sources.map(x => ({
        id: s(x.source_id), homeId: s(x.home_id), name: `${x.source_type} array ${x.source_id}`, sourceType: x.source_type, capacityKw: x.kwp, status: x.status, installedAt: x.installed,
        todayGenerationKwh: telemetry.filter(t => t.source_id === x.source_id && t.at.startsWith(solarDay.get(x.home_id))).reduce((sum, t) => sum + t.generated, 0),
      })),
      inverters: inverters.map(i => ({ id: s(i.inverter_id), homeId: s(i.home_id), model: i.device_name, ratedKw: i.kw, efficiencyPct: i.eff, mode: i.current_mode, gridStatus: i.grid_tied_status, status: i.status })),
      storageUnits: storage.map(b => ({ id: s(b.storage_id), homeId: s(b.home_id), name: b.device_name, capacityKwh: b.kwh, stateOfChargePct: b.soc, health: b.health_status, mode: b.current_mode, maxChargeKw: b.charge, maxDischargeKw: b.discharge, status: b.status })),
      derTelemetry: telemetry.map(t => ({ id: `${t.inverter_id}-${t.at}`, homeId: s(t.home_id), timestamp: t.at, generatedKwh: t.generated, storedKwh: t.stored, dischargedKwh: t.discharged, feedInKwh: t.feed_in })),
      maintenanceJobs: maintenance.map(m => ({ id: s(m.maintenance_id), homeId: s(deviceHome.get(m.device_id)), deviceId: s(m.device_id), maintenanceType: m.maintenance_type, description: m.description ?? '', scheduledDate: m.due, completedDate: m.done, costUsd: m.price, status: m.status })),
      firmwareUpdates: updates.map(f => {
        const current = devices.find(d => d.device_id === f.device_id).firmware_version ?? '';
        return { id: `${f.firmware_id}-${f.device_id}-${f.update_num}`, homeId: s(deviceHome.get(f.device_id)), deviceId: s(f.device_id), currentVersion: current, targetVersion: f.version_number, lastAttemptAt: f.at,
          status: f.status === 'Successful' ? 'Up to Date' : f.status === 'Pending' ? 'Updating' : 'Failed', resultNote: `Last update: ${f.status.toLowerCase()}` };
      }),
      systemEvents: events.map(e => ({ id: s(e.event_id), homeId: s(e.home_id), timestamp: e.at, eventType: e.event_type, severity: SEVERITY[e.severity], source: deviceName.get(e.device_id) ?? 'System', description: e.description ?? '', status: e.status === 'Open' ? 'Action Required' : 'Nominal' })),
    },
  };
}

function mapDevice(d) {
  const caps = capabilities(d.type_name, d.controllable);
  return {
    id: s(d.device_id), homeId: s(d.home_id), roomId: s(d.room_id), name: d.device_name, manufacturer: d.manufacturer, model: d.model, serialNumber: d.serial_number, type: d.type_name, capabilities: caps,
    status: d.status, connection: d.connection_type ? `${d.connection_type}, ${d.network_name}` : 'Not connected', ratedPowerWatts: d.rating,
    firmwareVersion: d.firmware_version ?? '', latestFirmwareVersion: d.latest ?? d.firmware_version ?? '', lastUpdated: d.updated,
    state: {
      powerOn: d.power_state === 'ON', powerWatts: d.power_state === 'ON' ? d.watts ?? 0 : 0,
      ...(caps.includes('brightness') ? { brightness: d.brightness ?? 0 } : {}),
      ...(caps.includes('thermostat') ? { targetTempC: d.temperature ?? 24 } : {}),
    },
  };
}

async function loadActivity(db, access, deviceIds, owned) {
  const commands = (await db.query(`SELECT c.*, ${ts('c.issued_at')} AS at, d.home_id, u.first_name || ' ' || u.last_name AS actor FROM device_command c
    JOIN device d USING (device_id) LEFT JOIN app_user u ON u.user_id = c.issued_by WHERE c.device_id = ANY($1) ORDER BY c.issued_at DESC, c.command_num DESC LIMIT 120`, [deviceIds])).rows;
  const states = (await db.query(`SELECT *, ${ts('state_time')} AS at FROM device_state WHERE device_id = ANY($1) ORDER BY state_time DESC, state_id DESC LIMIT 300`, [deviceIds])).rows;
  const logs = (await db.query(`SELECT a.*, ${ts('a.timestamp')} AS at, u.first_name || ' ' || u.last_name AS actor, r.role_name, d.device_name, h.home_name FROM audit_log a
    JOIN home h USING (home_id) LEFT JOIN app_user u ON u.user_id = a.actor_id LEFT JOIN device d USING (device_id)
    LEFT JOIN user_role ur ON ur.user_id = a.actor_id AND ur.home_id = a.home_id LEFT JOIN role r USING (role_id)
    WHERE a.home_id = ANY($1) ORDER BY a.timestamp DESC, a.log_id DESC LIMIT 300`, [owned])).rows;
  return {
    deviceCommands: commands.map(c => ({ id: `${c.device_id}-${c.command_num}`, homeId: s(c.home_id), deviceId: s(c.device_id), command: c.command_type, value: c.command_value ?? '', status: c.status, timestamp: c.at,
      actor: access.get(c.home_id).rooms === null ? c.actor ?? 'Automation' : 'Home' })),
    deviceStateHistory: states.map(x => ({ id: `${x.device_id}-${x.state_id}`, deviceId: s(x.device_id), timestamp: x.at, powerWatts: Number(x.current_value ?? 0),
      summary: [x.power_state === 'ON' ? 'On' : 'Off', x.brightness !== null && `${Number(x.brightness)}%`, x.temperature !== null && `${Number(x.temperature)}°C`].filter(Boolean).join(', ') })),
    auditLogs: logs.map(l => ({ id: s(l.log_id), homeId: s(l.home_id), timestamp: l.at, actor: l.actor ?? l.actor_type, actorRole: l.role_name ? role(l.role_name) : l.actor_type, actionType: l.action_type, entity: l.device_name ?? l.home_name,
      details: [l.old_value, l.new_value].filter(Boolean).join(' → ') || '-', status: l.status })),
  };
}
