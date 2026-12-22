SET TIME ZONE 'Africa/Cairo';
SET search_path TO public;


-- ============================================================
-- Users & Security
-- ============================================================

-- Q01 - Retrieve all active users
-- Relational operations: Selection, Projection
-- Expected rows: 7
-- Active account list; never display password_hash.
SELECT DISTINCT user_id, first_name, last_name, email
FROM app_user
WHERE status = 'Active';

-- Q02 - Retrieve active users and their roles in each home
-- Relational operations: Selection, Equi Join, Projection
-- Expected rows: 9
-- Memberships marked Active; not full authorization enforcement.
SELECT DISTINCT u.user_id, u.first_name, u.last_name, h.home_name, r.role_name
FROM app_user AS u
JOIN user_role AS m ON u.user_id = m.user_id
JOIN home AS h ON m.home_id = h.home_id
JOIN role AS r ON m.role_id = r.role_id
WHERE u.status = 'Active' AND m.status = 'Active';

-- Q03 - Retrieve permissions assigned to each role
-- Relational operations: Equi Join, Projection
-- Expected rows: 15
-- Role-permission matrix.
SELECT DISTINCT r.role_name, p.permission_code, p.resource_type, p.risk_level
FROM role AS r
JOIN role_permission AS m ON r.role_id = m.role_id
JOIN permission AS p ON m.permission_id = p.permission_id;

-- Q04 - Find roles that have both device viewing and control permissions
-- Relational operations: Division, Selection, Projection, Join
-- Expected rows: 2
-- Division finds roles holding all two selected permissions, not just one.
WITH required_permissions AS (
    SELECT permission_id
    FROM permission
    WHERE permission_code IN ('device:view', 'device:control')
),
candidate_roles AS (
    SELECT DISTINCT role_id
    FROM role_permission
)
SELECT DISTINCT r.role_id, r.role_name
FROM role AS r
JOIN candidate_roles AS c ON r.role_id = c.role_id
WHERE NOT EXISTS (
    SELECT 1
    FROM required_permissions AS p
    WHERE NOT EXISTS (
        SELECT 1
        FROM role_permission AS rp
        WHERE rp.role_id = c.role_id AND rp.permission_id = p.permission_id
    )
);

-- Q05 - Retrieve active access grants and their users
-- Relational operations: Selection, Join, Projection
-- Expected rows: 4
-- Shows grants marked Active; validity dates, account and membership must be checked separately for authorization.
SELECT DISTINCT a.access_grant_id, u.user_id, u.first_name, u.last_name,
       h.home_name, a.room_id, a.zone_id, a.valid_until
FROM access_grant AS a
JOIN app_user AS u ON a.user_id = u.user_id
JOIN home AS h ON a.home_id = h.home_id
WHERE a.status = 'Active';

-- ============================================================
-- Home & Spatial Management
-- ============================================================

-- Q06 - Retrieve homes and their cities
-- Relational operations: Cartesian Product, Selection, Projection
-- Expected rows: 4
-- Both key parts are necessary. Demonstrates product plus selection for optimization.
SELECT DISTINCT h.home_id, h.home_name, p.city, h.country, h.postal_code
FROM home AS h
CROSS JOIN postal_area AS p
WHERE h.country = p.country AND h.postal_code = p.postal_code;

-- Q07 - Retrieve the rooms and floor assigned to each zone
-- Relational operations: Equi Join, Projection
-- Expected rows: 11
-- Spatial management, using the associative relation.
SELECT DISTINCT z.zone_id, z.zone_name, r.room_id, r.room_name,
       f.floor_name, f.floor_number
FROM zone AS z
JOIN zone_room AS zr ON z.zone_id = zr.zone_id
JOIN room AS r ON zr.room_id = r.room_id
JOIN floor AS f ON r.floor_id = f.floor_id;

-- Q08 - Find rooms with no registered devices
-- Relational operations: Set Difference, Rename, Join, Projection
-- Expected rows: 2
-- Includes empty inactive rooms. NULL device room IDs do not remove an existing room.
WITH empty_rooms AS (
    SELECT room_id FROM room
    EXCEPT
    SELECT room_id FROM device
)
SELECT DISTINCT r.room_id, r.room_name, r.room_type
FROM room AS r
JOIN empty_rooms AS e ON r.room_id = e.room_id;

-- ============================================================
-- Devices & Firmware
-- ============================================================

-- Q09 - Find online controllable devices with their types and rated power
-- Relational operations: Selection, Composite Equi Join, Projection
-- Expected rows: 12
-- Control dashboard; use normalized model/type fields.
SELECT DISTINCT d.device_id, d.device_name, t.type_name, m.power_rating
FROM device AS d
JOIN device_model AS m
    ON d.manufacturer = m.manufacturer AND d.model = m.model
JOIN device_type AS t ON m.device_type_id = t.device_type_id
WHERE d.status = 'Online' AND t.controllable = TRUE;

-- Q10 - List all devices with their rooms, including devices without rooms
-- Relational operations: Left Outer Join, Projection
-- Expected rows: 20
-- Preserves home-level devices even when room_id is NULL.
SELECT DISTINCT d.device_id, d.device_name, d.home_id, r.room_name, d.status
FROM device AS d
LEFT JOIN room AS r ON d.room_id = r.room_id;

-- Q11 - Find devices needing attention: faulty or scheduled for maintenance
-- Relational operations: Union, Selection, Projection, Join
-- Expected rows: 2
-- Either condition qualifies; union avoids duplicates.
WITH needs_attention AS (
    SELECT device_id FROM device WHERE status = 'Faulty'
    UNION
    SELECT device_id FROM device_maintenance WHERE status = 'Scheduled'
)
SELECT DISTINCT d.device_id, d.device_name, d.status
FROM device AS d
JOIN needs_attention AS n ON d.device_id = n.device_id;

-- Q12 - Find devices with compatible latest firmware different from the installed version
-- Relational operations: Selection, Composite Equi Join, Projection
-- Expected rows: 11
-- Candidate updates, based on latest flag, not semantic version ordering.
SELECT DISTINCT d.device_id, d.device_name, d.firmware_version,
       f.version_number, f.firmware_id
FROM device AS d
JOIN device_model AS m
    ON d.manufacturer = m.manufacturer AND d.model = m.model
JOIN firmware_compatibility AS c ON m.device_type_id = c.device_type_id
JOIN firmware AS f ON c.firmware_id = f.firmware_id
WHERE f.is_latest = TRUE AND d.firmware_version <> f.version_number;

-- ============================================================
-- Energy Monitoring & Analytics
-- ============================================================

-- Q13 - Rank devices by recorded energy consumption
-- Relational operations: Join, Grouping, SUM, Ordering
-- Expected rows: 16
-- Sum the hourly interval samples, not a whole billing period. Excludes devices without readings.
SELECT d.device_id, d.device_name, SUM(e.energy_consumed_kwh) AS total_kwh
FROM device AS d
JOIN energy_reading AS e ON d.device_id = e.device_id
GROUP BY d.device_id, d.device_name
ORDER BY total_kwh DESC, d.device_id ASC;

-- Q14 - Calculate total recorded device energy consumption per home
-- Relational operations: Join, Grouping, SUM
-- Expected rows: 3
-- Recorded device intervals, not full metered household consumption.
SELECT d.home_id, h.home_name, SUM(e.energy_consumed_kwh) AS total_kwh
FROM home AS h
JOIN device AS d ON h.home_id = d.home_id
JOIN energy_reading AS e ON d.device_id = e.device_id
GROUP BY d.home_id, h.home_name;

-- Q15 - Calculate observed cumulative-meter consumption and peak demand per meter
-- Relational operations: Grouping, MIN, MAX, Extended Projection, Join
-- Expected rows: 3
-- Demo meters are nondecreasing and have no reset. MAX−MIN measures observed change between sample boundaries, not general resetting meters.
WITH meter_totals AS (
    SELECT meter_id,
           MIN(total_energy_kwh) AS first_kwh,
           MAX(total_energy_kwh) AS last_kwh,
           MAX(peak_demand_kw) AS peak_kw
    FROM meter_reading
    GROUP BY meter_id
)
SELECT DISTINCT m.meter_id, m.meter_number, m.home_id,
       t.last_kwh - t.first_kwh AS observed_kwh, t.peak_kw
FROM energy_meter AS m
JOIN meter_totals AS t ON m.meter_id = t.meter_id;

-- Q16 - Summarize usage-session energy and estimated costs by device
-- Relational operations: Join, Grouping, SUM, AVG, COUNT
-- Expected rows: 14
-- Stored demo sessions, not invoices.
SELECT d.device_id, d.device_name,
       COUNT(s.session_id) AS session_count,
       SUM(s.energy_consumed) AS usage_kwh,
       SUM(s.estimated_cost) AS estimated_total_cost,
       AVG(s.energy_consumed) AS avg_session_kwh
FROM device AS d
JOIN energy_usage_session AS s ON d.device_id = s.device_id
GROUP BY d.device_id, d.device_name;

-- Q17 - Find devices ON and with an interval above 0.5 kWh on 20 December
-- Relational operations: Intersection, Selection, Projection, Join
-- Expected rows: 5
-- Both conditions occurred on the same day, not necessarily the same instant.
-- Explicit +02:00 boundaries match Africa/Cairo on the fixture dates.
WITH powered_on AS (
    SELECT device_id
    FROM device_state
    WHERE power_state = 'ON'
      AND state_time >= TIMESTAMPTZ '2026-12-20 00:00:00+02:00'
      AND state_time <  TIMESTAMPTZ '2026-12-21 00:00:00+02:00'
),
high_usage AS (
    SELECT device_id
    FROM energy_reading
    WHERE energy_consumed_kwh > 0.5
      AND reading_timestamp >= TIMESTAMPTZ '2026-12-20 00:00:00+02:00'
      AND reading_timestamp <  TIMESTAMPTZ '2026-12-21 00:00:00+02:00'
),
matching_devices AS (
    SELECT device_id FROM powered_on
    INTERSECT
    SELECT device_id FROM high_usage
)
SELECT DISTINCT d.device_id, d.device_name
FROM device AS d
JOIN matching_devices AS b ON d.device_id = b.device_id;

-- ============================================================
-- Automation
-- ============================================================

-- Q18 - Retrieve active automation rules and their target device actions
-- Relational operations: Selection, Join, Projection
-- Expected rows: 4
-- Configured actions, not proof of execution.
SELECT DISTINCT r.rule_id, r.automation_name, a.action_num, a.action_type,
       a.action_value, d.device_name
FROM automation_rule AS r
JOIN automation_action AS a ON r.rule_id = a.rule_id
JOIN device AS d ON a.device_id = d.device_id
WHERE r.status = 'Active';

-- Q19 - Retrieve triggers and linked actions for active rules
-- Relational operations: Selection, Composite Equi Join, Projection
-- Expected rows: 4
-- Composite joins prevent matching local IDs belonging to a different rule.
SELECT DISTINCT r.rule_id, r.automation_name, t.trigger_id, t.trigger_type,
       t.threshold_value, a.action_num, a.action_type, d.device_name
FROM action_trigger AS x
JOIN automation_trigger AS t
    ON x.rule_id = t.rule_id AND x.trigger_id = t.trigger_id
JOIN automation_action AS a
    ON x.rule_id = a.rule_id AND x.action_num = a.action_num
JOIN automation_rule AS r ON x.rule_id = r.rule_id
JOIN device AS d ON a.device_id = d.device_id
WHERE r.status = 'Active';

-- Q20 - Count automation rules per home by status
-- Relational operations: Join, Grouping, COUNT
-- Expected rows: 3
-- Counts existing rule-status groups; absent groups are not manufactured.
SELECT h.home_id, h.home_name, r.status, COUNT(r.rule_id) AS rule_count
FROM home AS h
JOIN automation_rule AS r ON h.home_id = r.home_id
GROUP BY h.home_id, h.home_name, r.status;

-- ============================================================
-- Schedules & Scenes
-- ============================================================

-- Q21 - Retrieve active schedules with their scenes and configured weekdays
-- Relational operations: Selection, Join, Projection
-- Expected rows: 14
-- Configured days rather than upcoming computed run timestamps.
SELECT DISTINCT s.schedule_id, s.schedule_name, c.scene_name,
       d.day_of_week, s.start_time, s.end_time
FROM schedule AS s
JOIN schedule_scene AS x ON s.schedule_id = x.schedule_id
JOIN scene AS c ON x.scene_id = c.scene_id
JOIN schedule_day AS d ON s.schedule_id = d.schedule_id
WHERE s.status = 'Active';

-- Q22 - Retrieve scene actions and target devices in execution order
-- Relational operations: Join, Projection, Ordering
-- Expected rows: 7
-- Shows all scene configurations, including disabled scenes.
SELECT DISTINCT s.scene_id, s.scene_name, a.scene_action_id, d.device_name,
       a.action_type, a.action_value, a.execution_order
FROM scene AS s
JOIN scene_action AS a ON s.scene_id = a.scene_id
JOIN device AS d ON a.device_id = d.device_id
ORDER BY s.scene_id ASC, a.execution_order ASC, a.scene_action_id ASC;

-- ============================================================
-- Alerts & Notifications
-- ============================================================

-- Q23 - Retrieve unresolved high and critical alerts with their home
-- Relational operations: Selection, Join, Projection
-- Expected rows: 3
-- Recover home ID via ALERT_THRESHOLD.
SELECT DISTINCT a.alert_id, h.home_name, a.alert_type, a.message,
       a.severity, a.status, a.device_id
FROM alert AS a
JOIN alert_threshold AS t ON a.threshold_id = t.threshold_id
JOIN home AS h ON t.home_id = h.home_id
WHERE a.severity IN ('High', 'Critical') AND a.status <> 'Resolved';

-- Q24 - Retrieve sent notifications awaiting a read status
-- Relational operations: Selection, Join, Projection
-- Expected rows: 3
-- Sent lifecycle state, excluding failed or read items.
SELECT DISTINCT n.notification_id, u.user_id, u.first_name, u.last_name,
       a.alert_type, a.severity, n.notification_type, n.sent_at
FROM notification AS n
JOIN app_user AS u ON n.user_id = u.user_id
JOIN alert AS a ON n.alert_id = a.alert_id
WHERE n.status = 'Sent';

-- ============================================================
-- Billing & Payments
-- ============================================================

-- Q25 - Retrieve bill details, provider, plan and calculated invoice total
-- Relational operations: Composite Join, Extended Projection
-- Expected rows: 6
-- Compute removed total_amount. Match full billing-period key.
SELECT DISTINCT b.utility_account_id, b.period_id, h.home_name,
       p.provider_name, l.bill_plan_name, s.total_consumption,
       b.due_date, b.status,
       b.energy_cost + b.tax_amount + b.fixed_charge AS bill_total
FROM energy_bill AS b
JOIN billing_period AS s
    ON b.utility_account_id = s.utility_account_id AND b.period_id = s.period_id
JOIN utility_account AS a ON b.utility_account_id = a.utility_account_id
JOIN home AS h ON a.home_id = h.home_id
JOIN utility_provider AS p ON a.provider_id = p.provider_id
JOIN bill_plan AS l ON b.bill_plan_id = l.bill_plan_id;

-- Q26 - Calculate successful payments and outstanding balance for every bill
-- Relational operations: Selection, Grouping, SUM, Left Outer Join, Extended Projection
-- Expected rows: 6
-- Failed payment attempts contribute zero. Left join preserves bills without successful payments.
WITH paid_totals AS (
    SELECT utility_account_id, period_id, SUM(amount) AS paid_amount
    FROM payment
    WHERE status = 'Successful'
    GROUP BY utility_account_id, period_id
)
SELECT DISTINCT b.utility_account_id, b.period_id,
       b.energy_cost + b.tax_amount + b.fixed_charge AS bill_total,
       COALESCE(p.paid_amount, 0) AS amount_paid,
       b.energy_cost + b.tax_amount + b.fixed_charge
           - COALESCE(p.paid_amount, 0) AS outstanding_balance
FROM energy_bill AS b
LEFT JOIN paid_totals AS p
    ON b.utility_account_id = p.utility_account_id AND b.period_id = p.period_id;

-- Q27 - List providers and their tariff plans and rates
-- Relational operations: Join, Projection
-- Expected rows: 4
-- Tariff catalog using fictional sample rates.
SELECT DISTINCT p.provider_name, b.bill_plan_name, r.rate_type, r.price_per_kwh,
       r.minimum_usage, r.maximum_usage, r.start_time, r.end_time
FROM utility_provider AS p
JOIN bill_plan AS b ON p.provider_id = b.provider_id
JOIN bill_rate AS r ON b.bill_plan_id = r.bill_plan_id;

-- Q28 - Find billing periods that have no issued energy bill
-- Relational operations: Set Difference, Composite Equi Join, Projection
-- Expected rows: 1
-- Compare and join both key components.
WITH pending_periods AS (
    SELECT utility_account_id, period_id FROM billing_period
    EXCEPT
    SELECT utility_account_id, period_id FROM energy_bill
)
SELECT DISTINCT p.utility_account_id, p.period_id, p.start_date, p.end_date
FROM billing_period AS p
JOIN pending_periods AS x
    ON p.utility_account_id = x.utility_account_id AND p.period_id = x.period_id;

-- ============================================================
-- Distributed Energy Resources
-- ============================================================

-- Q29 - Show energy sources, linked inverters and storage units on the same inverter
-- Relational operations: Join, Projection
-- Expected rows: 3
-- Fully linked source/inverter/storage paths only.
SELECT DISTINCT e.source_id, e.source_type, e.home_id, i.inverter_id,
       i.rated_ac_output_kw, s.storage_id, s.usable_capacity_kwh
FROM energy_source AS e
JOIN inverter_source AS x ON e.source_id = x.source_id
JOIN inverter AS i ON x.inverter_id = i.inverter_id
JOIN source_storage AS y ON e.source_id = y.source_id
JOIN storage_unit AS s
    ON y.storage_id = s.storage_id AND s.inverter_id = i.inverter_id;

-- Q30 - Calculate recorded generation, storage, discharge and grid feed per inverter
-- Relational operations: Join, Grouping, SUM
-- Expected rows: 2
-- Observed DER intervals, not live balance.
SELECT i.inverter_id, d.home_id, d.device_name,
       SUM(t.energy_generated_kwh) AS generated_kwh,
       SUM(t.energy_stored_kwh) AS stored_kwh,
       SUM(t.energy_discharged_kwh) AS discharged_kwh,
       SUM(t.grid_feed_in_kwh) AS exported_kwh
FROM der_telemetry AS t
JOIN inverter AS i ON t.inverter_id = i.inverter_id
JOIN device AS d ON i.device_id = d.device_id
GROUP BY i.inverter_id, d.home_id, d.device_name;

-- ============================================================
-- Additional Operational Queries
-- ============================================================

-- Q31 - Retrieve failed or pending device commands
-- Relational operations: Selection, Join, Projection
-- Expected rows: 3
-- Command troubleshooting.
SELECT DISTINCT d.device_id, d.device_name, c.command_num,
       c.command_type, c.issued_at, c.status
FROM device AS d
JOIN device_command AS c ON d.device_id = c.device_id
WHERE c.status IN ('Pending', 'Failed');

-- Q32 - Retrieve disconnected connection records
-- Relational operations: Selection, Join, Projection
-- Expected rows: 5
-- Historical disconnected records, not necessarily current status.
SELECT DISTINCT d.device_id, d.device_name, c.connection_num,
       c.connection_type, c.network_name, c.disconnected_at
FROM device AS d
JOIN device_connection AS c ON d.device_id = c.device_id
WHERE c.status = 'Disconnected';

-- Q33 - Retrieve failed and pending firmware update attempts
-- Relational operations: Selection, Join, Projection
-- Expected rows: 2
-- Firmware update troubleshooting.
SELECT DISTINCT u.firmware_id, d.device_id, d.device_name,
       f.version_number, u.update_num, u.started_at, u.status
FROM firmware_update AS u
JOIN device AS d ON u.device_id = d.device_id
JOIN firmware AS f ON u.firmware_id = f.firmware_id
WHERE u.status IN ('Failed', 'Pending');

-- Q34 - Show failed audit actions or actions performed by automation
-- Relational operations: Selection, Inner and Left Outer Join, Projection
-- Expected rows: 2
-- Preserves automated entries with no user actor.
-- Preserves the academic query's actor_id join; not production identity attribution.
SELECT DISTINCT a.log_id, a.timestamp, a.actor_type, a.action_type,
       a.status, h.home_name, u.first_name, u.last_name
FROM audit_log AS a
JOIN home AS h ON a.home_id = h.home_id
LEFT JOIN app_user AS u ON a.actor_id = u.user_id
WHERE a.status = 'Failure' OR a.actor_type = 'Automation';

-- Q35 - List open system events with optional devices
-- Relational operations: Selection, Inner and Left Outer Join, Projection
-- Expected rows: 2
-- System event monitoring is independent of threshold-generated alerts.
SELECT DISTINCT e.event_id, e.event_type, e.event_time,
       e.severity, h.home_name, d.device_name
FROM system_event AS e
JOIN home AS h ON e.home_id = h.home_id
LEFT JOIN device AS d ON e.device_id = d.device_id
WHERE e.status = 'Open';

-- Q36 - List device-specific active monitoring thresholds
-- Relational operations: Selection, Join, Projection
-- Expected rows: 4
-- Maps active thresholds to devices; excludes home-only thresholds.
SELECT DISTINCT d.device_id, d.device_name, t.threshold_id,
       t.threshold_type, t.threshold_value, t.unit
FROM device AS d
JOIN device_threshold AS x ON d.device_id = x.device_id
JOIN alert_threshold AS t ON x.threshold_id = t.threshold_id
WHERE t.status = 'Active';

-- ============================================================
-- FINAL VERIFICATION (read-only): expected vs actual row counts.
-- A passing count alone is not a proof of value equivalence.
-- The complete result values were compared against the original
-- academic SQL reference in an independent SQLite smoke test.
-- ============================================================
WITH
q01 AS (
    SELECT DISTINCT user_id, first_name, last_name, email
    FROM app_user
    WHERE status = 'Active'
),
q02 AS (
    SELECT DISTINCT u.user_id, u.first_name, u.last_name, h.home_name, r.role_name
    FROM app_user AS u
    JOIN user_role AS m ON u.user_id = m.user_id
    JOIN home AS h ON m.home_id = h.home_id
    JOIN role AS r ON m.role_id = r.role_id
    WHERE u.status = 'Active' AND m.status = 'Active'
),
q03 AS (
    SELECT DISTINCT r.role_name, p.permission_code, p.resource_type, p.risk_level
    FROM role AS r
    JOIN role_permission AS m ON r.role_id = m.role_id
    JOIN permission AS p ON m.permission_id = p.permission_id
),
q04 AS (
    WITH required_permissions AS (
        SELECT permission_id
        FROM permission
        WHERE permission_code IN ('device:view', 'device:control')
    ),
    candidate_roles AS (
        SELECT DISTINCT role_id
        FROM role_permission
    )
    SELECT DISTINCT r.role_id, r.role_name
    FROM role AS r
    JOIN candidate_roles AS c ON r.role_id = c.role_id
    WHERE NOT EXISTS (
        SELECT 1
        FROM required_permissions AS p
        WHERE NOT EXISTS (
            SELECT 1
            FROM role_permission AS rp
            WHERE rp.role_id = c.role_id AND rp.permission_id = p.permission_id
        )
    )
),
q05 AS (
    SELECT DISTINCT a.access_grant_id, u.user_id, u.first_name, u.last_name,
           h.home_name, a.room_id, a.zone_id, a.valid_until
    FROM access_grant AS a
    JOIN app_user AS u ON a.user_id = u.user_id
    JOIN home AS h ON a.home_id = h.home_id
    WHERE a.status = 'Active'
),
q06 AS (
    SELECT DISTINCT h.home_id, h.home_name, p.city, h.country, h.postal_code
    FROM home AS h
    CROSS JOIN postal_area AS p
    WHERE h.country = p.country AND h.postal_code = p.postal_code
),
q07 AS (
    SELECT DISTINCT z.zone_id, z.zone_name, r.room_id, r.room_name,
           f.floor_name, f.floor_number
    FROM zone AS z
    JOIN zone_room AS zr ON z.zone_id = zr.zone_id
    JOIN room AS r ON zr.room_id = r.room_id
    JOIN floor AS f ON r.floor_id = f.floor_id
),
q08 AS (
    WITH empty_rooms AS (
        SELECT room_id FROM room
        EXCEPT
        SELECT room_id FROM device
    )
    SELECT DISTINCT r.room_id, r.room_name, r.room_type
    FROM room AS r
    JOIN empty_rooms AS e ON r.room_id = e.room_id
),
q09 AS (
    SELECT DISTINCT d.device_id, d.device_name, t.type_name, m.power_rating
    FROM device AS d
    JOIN device_model AS m
        ON d.manufacturer = m.manufacturer AND d.model = m.model
    JOIN device_type AS t ON m.device_type_id = t.device_type_id
    WHERE d.status = 'Online' AND t.controllable = TRUE
),
q10 AS (
    SELECT DISTINCT d.device_id, d.device_name, d.home_id, r.room_name, d.status
    FROM device AS d
    LEFT JOIN room AS r ON d.room_id = r.room_id
),
q11 AS (
    WITH needs_attention AS (
        SELECT device_id FROM device WHERE status = 'Faulty'
        UNION
        SELECT device_id FROM device_maintenance WHERE status = 'Scheduled'
    )
    SELECT DISTINCT d.device_id, d.device_name, d.status
    FROM device AS d
    JOIN needs_attention AS n ON d.device_id = n.device_id
),
q12 AS (
    SELECT DISTINCT d.device_id, d.device_name, d.firmware_version,
           f.version_number, f.firmware_id
    FROM device AS d
    JOIN device_model AS m
        ON d.manufacturer = m.manufacturer AND d.model = m.model
    JOIN firmware_compatibility AS c ON m.device_type_id = c.device_type_id
    JOIN firmware AS f ON c.firmware_id = f.firmware_id
    WHERE f.is_latest = TRUE AND d.firmware_version <> f.version_number
),
q13 AS (
    SELECT d.device_id, d.device_name, SUM(e.energy_consumed_kwh) AS total_kwh
    FROM device AS d
    JOIN energy_reading AS e ON d.device_id = e.device_id
    GROUP BY d.device_id, d.device_name
    ORDER BY total_kwh DESC, d.device_id ASC
),
q14 AS (
    SELECT d.home_id, h.home_name, SUM(e.energy_consumed_kwh) AS total_kwh
    FROM home AS h
    JOIN device AS d ON h.home_id = d.home_id
    JOIN energy_reading AS e ON d.device_id = e.device_id
    GROUP BY d.home_id, h.home_name
),
q15 AS (
    WITH meter_totals AS (
        SELECT meter_id,
               MIN(total_energy_kwh) AS first_kwh,
               MAX(total_energy_kwh) AS last_kwh,
               MAX(peak_demand_kw) AS peak_kw
        FROM meter_reading
        GROUP BY meter_id
    )
    SELECT DISTINCT m.meter_id, m.meter_number, m.home_id,
           t.last_kwh - t.first_kwh AS observed_kwh, t.peak_kw
    FROM energy_meter AS m
    JOIN meter_totals AS t ON m.meter_id = t.meter_id
),
q16 AS (
    SELECT d.device_id, d.device_name,
           COUNT(s.session_id) AS session_count,
           SUM(s.energy_consumed) AS usage_kwh,
           SUM(s.estimated_cost) AS estimated_total_cost,
           AVG(s.energy_consumed) AS avg_session_kwh
    FROM device AS d
    JOIN energy_usage_session AS s ON d.device_id = s.device_id
    GROUP BY d.device_id, d.device_name
),
q17 AS (
    WITH powered_on AS (
        SELECT device_id
        FROM device_state
        WHERE power_state = 'ON'
          AND state_time >= TIMESTAMPTZ '2026-12-20 00:00:00+02:00'
          AND state_time <  TIMESTAMPTZ '2026-12-21 00:00:00+02:00'
    ),
    high_usage AS (
        SELECT device_id
        FROM energy_reading
        WHERE energy_consumed_kwh > 0.5
          AND reading_timestamp >= TIMESTAMPTZ '2026-12-20 00:00:00+02:00'
          AND reading_timestamp <  TIMESTAMPTZ '2026-12-21 00:00:00+02:00'
    ),
    matching_devices AS (
        SELECT device_id FROM powered_on
        INTERSECT
        SELECT device_id FROM high_usage
    )
    SELECT DISTINCT d.device_id, d.device_name
    FROM device AS d
    JOIN matching_devices AS b ON d.device_id = b.device_id
),
q18 AS (
    SELECT DISTINCT r.rule_id, r.automation_name, a.action_num, a.action_type,
           a.action_value, d.device_name
    FROM automation_rule AS r
    JOIN automation_action AS a ON r.rule_id = a.rule_id
    JOIN device AS d ON a.device_id = d.device_id
    WHERE r.status = 'Active'
),
q19 AS (
    SELECT DISTINCT r.rule_id, r.automation_name, t.trigger_id, t.trigger_type,
           t.threshold_value, a.action_num, a.action_type, d.device_name
    FROM action_trigger AS x
    JOIN automation_trigger AS t
        ON x.rule_id = t.rule_id AND x.trigger_id = t.trigger_id
    JOIN automation_action AS a
        ON x.rule_id = a.rule_id AND x.action_num = a.action_num
    JOIN automation_rule AS r ON x.rule_id = r.rule_id
    JOIN device AS d ON a.device_id = d.device_id
    WHERE r.status = 'Active'
),
q20 AS (
    SELECT h.home_id, h.home_name, r.status, COUNT(r.rule_id) AS rule_count
    FROM home AS h
    JOIN automation_rule AS r ON h.home_id = r.home_id
    GROUP BY h.home_id, h.home_name, r.status
),
q21 AS (
    SELECT DISTINCT s.schedule_id, s.schedule_name, c.scene_name,
           d.day_of_week, s.start_time, s.end_time
    FROM schedule AS s
    JOIN schedule_scene AS x ON s.schedule_id = x.schedule_id
    JOIN scene AS c ON x.scene_id = c.scene_id
    JOIN schedule_day AS d ON s.schedule_id = d.schedule_id
    WHERE s.status = 'Active'
),
q22 AS (
    SELECT DISTINCT s.scene_id, s.scene_name, a.scene_action_id, d.device_name,
           a.action_type, a.action_value, a.execution_order
    FROM scene AS s
    JOIN scene_action AS a ON s.scene_id = a.scene_id
    JOIN device AS d ON a.device_id = d.device_id
    ORDER BY s.scene_id ASC, a.execution_order ASC, a.scene_action_id ASC
),
q23 AS (
    SELECT DISTINCT a.alert_id, h.home_name, a.alert_type, a.message,
           a.severity, a.status, a.device_id
    FROM alert AS a
    JOIN alert_threshold AS t ON a.threshold_id = t.threshold_id
    JOIN home AS h ON t.home_id = h.home_id
    WHERE a.severity IN ('High', 'Critical') AND a.status <> 'Resolved'
),
q24 AS (
    SELECT DISTINCT n.notification_id, u.user_id, u.first_name, u.last_name,
           a.alert_type, a.severity, n.notification_type, n.sent_at
    FROM notification AS n
    JOIN app_user AS u ON n.user_id = u.user_id
    JOIN alert AS a ON n.alert_id = a.alert_id
    WHERE n.status = 'Sent'
),
q25 AS (
    SELECT DISTINCT b.utility_account_id, b.period_id, h.home_name,
           p.provider_name, l.bill_plan_name, s.total_consumption,
           b.due_date, b.status,
           b.energy_cost + b.tax_amount + b.fixed_charge AS bill_total
    FROM energy_bill AS b
    JOIN billing_period AS s
        ON b.utility_account_id = s.utility_account_id AND b.period_id = s.period_id
    JOIN utility_account AS a ON b.utility_account_id = a.utility_account_id
    JOIN home AS h ON a.home_id = h.home_id
    JOIN utility_provider AS p ON a.provider_id = p.provider_id
    JOIN bill_plan AS l ON b.bill_plan_id = l.bill_plan_id
),
q26 AS (
    WITH paid_totals AS (
        SELECT utility_account_id, period_id, SUM(amount) AS paid_amount
        FROM payment
        WHERE status = 'Successful'
        GROUP BY utility_account_id, period_id
    )
    SELECT DISTINCT b.utility_account_id, b.period_id,
           b.energy_cost + b.tax_amount + b.fixed_charge AS bill_total,
           COALESCE(p.paid_amount, 0) AS amount_paid,
           b.energy_cost + b.tax_amount + b.fixed_charge
               - COALESCE(p.paid_amount, 0) AS outstanding_balance
    FROM energy_bill AS b
    LEFT JOIN paid_totals AS p
        ON b.utility_account_id = p.utility_account_id AND b.period_id = p.period_id
),
q27 AS (
    SELECT DISTINCT p.provider_name, b.bill_plan_name, r.rate_type, r.price_per_kwh,
           r.minimum_usage, r.maximum_usage, r.start_time, r.end_time
    FROM utility_provider AS p
    JOIN bill_plan AS b ON p.provider_id = b.provider_id
    JOIN bill_rate AS r ON b.bill_plan_id = r.bill_plan_id
),
q28 AS (
    WITH pending_periods AS (
        SELECT utility_account_id, period_id FROM billing_period
        EXCEPT
        SELECT utility_account_id, period_id FROM energy_bill
    )
    SELECT DISTINCT p.utility_account_id, p.period_id, p.start_date, p.end_date
    FROM billing_period AS p
    JOIN pending_periods AS x
        ON p.utility_account_id = x.utility_account_id AND p.period_id = x.period_id
),
q29 AS (
    SELECT DISTINCT e.source_id, e.source_type, e.home_id, i.inverter_id,
           i.rated_ac_output_kw, s.storage_id, s.usable_capacity_kwh
    FROM energy_source AS e
    JOIN inverter_source AS x ON e.source_id = x.source_id
    JOIN inverter AS i ON x.inverter_id = i.inverter_id
    JOIN source_storage AS y ON e.source_id = y.source_id
    JOIN storage_unit AS s
        ON y.storage_id = s.storage_id AND s.inverter_id = i.inverter_id
),
q30 AS (
    SELECT i.inverter_id, d.home_id, d.device_name,
           SUM(t.energy_generated_kwh) AS generated_kwh,
           SUM(t.energy_stored_kwh) AS stored_kwh,
           SUM(t.energy_discharged_kwh) AS discharged_kwh,
           SUM(t.grid_feed_in_kwh) AS exported_kwh
    FROM der_telemetry AS t
    JOIN inverter AS i ON t.inverter_id = i.inverter_id
    JOIN device AS d ON i.device_id = d.device_id
    GROUP BY i.inverter_id, d.home_id, d.device_name
),
q31 AS (
    SELECT DISTINCT d.device_id, d.device_name, c.command_num,
           c.command_type, c.issued_at, c.status
    FROM device AS d
    JOIN device_command AS c ON d.device_id = c.device_id
    WHERE c.status IN ('Pending', 'Failed')
),
q32 AS (
    SELECT DISTINCT d.device_id, d.device_name, c.connection_num,
           c.connection_type, c.network_name, c.disconnected_at
    FROM device AS d
    JOIN device_connection AS c ON d.device_id = c.device_id
    WHERE c.status = 'Disconnected'
),
q33 AS (
    SELECT DISTINCT u.firmware_id, d.device_id, d.device_name,
           f.version_number, u.update_num, u.started_at, u.status
    FROM firmware_update AS u
    JOIN device AS d ON u.device_id = d.device_id
    JOIN firmware AS f ON u.firmware_id = f.firmware_id
    WHERE u.status IN ('Failed', 'Pending')
),
q34 AS (
    SELECT DISTINCT a.log_id, a.timestamp, a.actor_type, a.action_type,
           a.status, h.home_name, u.first_name, u.last_name
    FROM audit_log AS a
    JOIN home AS h ON a.home_id = h.home_id
    LEFT JOIN app_user AS u ON a.actor_id = u.user_id
    WHERE a.status = 'Failure' OR a.actor_type = 'Automation'
),
q35 AS (
    SELECT DISTINCT e.event_id, e.event_type, e.event_time,
           e.severity, h.home_name, d.device_name
    FROM system_event AS e
    JOIN home AS h ON e.home_id = h.home_id
    LEFT JOIN device AS d ON e.device_id = d.device_id
    WHERE e.status = 'Open'
),
q36 AS (
    SELECT DISTINCT d.device_id, d.device_name, t.threshold_id,
           t.threshold_type, t.threshold_value, t.unit
    FROM device AS d
    JOIN device_threshold AS x ON d.device_id = x.device_id
    JOIN alert_threshold AS t ON x.threshold_id = t.threshold_id
    WHERE t.status = 'Active'
),
counts AS (
    SELECT 'Q01' AS query_id, 7 AS expected_rows, COUNT(*) AS actual_rows FROM q01
    UNION ALL
    SELECT 'Q02' AS query_id, 9 AS expected_rows, COUNT(*) AS actual_rows FROM q02
    UNION ALL
    SELECT 'Q03' AS query_id, 15 AS expected_rows, COUNT(*) AS actual_rows FROM q03
    UNION ALL
    SELECT 'Q04' AS query_id, 2 AS expected_rows, COUNT(*) AS actual_rows FROM q04
    UNION ALL
    SELECT 'Q05' AS query_id, 4 AS expected_rows, COUNT(*) AS actual_rows FROM q05
    UNION ALL
    SELECT 'Q06' AS query_id, 4 AS expected_rows, COUNT(*) AS actual_rows FROM q06
    UNION ALL
    SELECT 'Q07' AS query_id, 11 AS expected_rows, COUNT(*) AS actual_rows FROM q07
    UNION ALL
    SELECT 'Q08' AS query_id, 2 AS expected_rows, COUNT(*) AS actual_rows FROM q08
    UNION ALL
    SELECT 'Q09' AS query_id, 12 AS expected_rows, COUNT(*) AS actual_rows FROM q09
    UNION ALL
    SELECT 'Q10' AS query_id, 20 AS expected_rows, COUNT(*) AS actual_rows FROM q10
    UNION ALL
    SELECT 'Q11' AS query_id, 2 AS expected_rows, COUNT(*) AS actual_rows FROM q11
    UNION ALL
    SELECT 'Q12' AS query_id, 11 AS expected_rows, COUNT(*) AS actual_rows FROM q12
    UNION ALL
    SELECT 'Q13' AS query_id, 16 AS expected_rows, COUNT(*) AS actual_rows FROM q13
    UNION ALL
    SELECT 'Q14' AS query_id, 3 AS expected_rows, COUNT(*) AS actual_rows FROM q14
    UNION ALL
    SELECT 'Q15' AS query_id, 3 AS expected_rows, COUNT(*) AS actual_rows FROM q15
    UNION ALL
    SELECT 'Q16' AS query_id, 14 AS expected_rows, COUNT(*) AS actual_rows FROM q16
    UNION ALL
    SELECT 'Q17' AS query_id, 5 AS expected_rows, COUNT(*) AS actual_rows FROM q17
    UNION ALL
    SELECT 'Q18' AS query_id, 4 AS expected_rows, COUNT(*) AS actual_rows FROM q18
    UNION ALL
    SELECT 'Q19' AS query_id, 4 AS expected_rows, COUNT(*) AS actual_rows FROM q19
    UNION ALL
    SELECT 'Q20' AS query_id, 3 AS expected_rows, COUNT(*) AS actual_rows FROM q20
    UNION ALL
    SELECT 'Q21' AS query_id, 14 AS expected_rows, COUNT(*) AS actual_rows FROM q21
    UNION ALL
    SELECT 'Q22' AS query_id, 7 AS expected_rows, COUNT(*) AS actual_rows FROM q22
    UNION ALL
    SELECT 'Q23' AS query_id, 3 AS expected_rows, COUNT(*) AS actual_rows FROM q23
    UNION ALL
    SELECT 'Q24' AS query_id, 3 AS expected_rows, COUNT(*) AS actual_rows FROM q24
    UNION ALL
    SELECT 'Q25' AS query_id, 6 AS expected_rows, COUNT(*) AS actual_rows FROM q25
    UNION ALL
    SELECT 'Q26' AS query_id, 6 AS expected_rows, COUNT(*) AS actual_rows FROM q26
    UNION ALL
    SELECT 'Q27' AS query_id, 4 AS expected_rows, COUNT(*) AS actual_rows FROM q27
    UNION ALL
    SELECT 'Q28' AS query_id, 1 AS expected_rows, COUNT(*) AS actual_rows FROM q28
    UNION ALL
    SELECT 'Q29' AS query_id, 3 AS expected_rows, COUNT(*) AS actual_rows FROM q29
    UNION ALL
    SELECT 'Q30' AS query_id, 2 AS expected_rows, COUNT(*) AS actual_rows FROM q30
    UNION ALL
    SELECT 'Q31' AS query_id, 3 AS expected_rows, COUNT(*) AS actual_rows FROM q31
    UNION ALL
    SELECT 'Q32' AS query_id, 5 AS expected_rows, COUNT(*) AS actual_rows FROM q32
    UNION ALL
    SELECT 'Q33' AS query_id, 2 AS expected_rows, COUNT(*) AS actual_rows FROM q33
    UNION ALL
    SELECT 'Q34' AS query_id, 2 AS expected_rows, COUNT(*) AS actual_rows FROM q34
    UNION ALL
    SELECT 'Q35' AS query_id, 2 AS expected_rows, COUNT(*) AS actual_rows FROM q35
    UNION ALL
    SELECT 'Q36' AS query_id, 4 AS expected_rows, COUNT(*) AS actual_rows FROM q36
)
SELECT query_id, expected_rows, actual_rows,
       CASE WHEN actual_rows = expected_rows THEN 'PASS' ELSE 'FAIL' END AS result
FROM counts
ORDER BY query_id;
