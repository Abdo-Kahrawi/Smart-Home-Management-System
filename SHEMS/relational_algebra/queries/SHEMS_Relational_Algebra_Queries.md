# SHEMS — Relational Algebra and Query Optimization

30 core queries + 6 optional operational-screen queries (for complete relation coverage) + 5 optimization examples. Optional queries are useful additions, not a requirement assumed from the instructor.

## How to execute

Load the 54-relation SHEMS dataset in RelaX. Copy one entire code block, including all variable assignments, into the Relational Algebra editor and execute. Replace the previous query each time. Results below were calculated independently against the 532-row JSON fixture. User-provided RelaX trees confirm successful execution and expected row counts for 35 queries and all 5 optimized variants. Q11 is awaiting its correct execution screenshot. Row order may vary unless ordered explicitly.

Academic references: Lecture 10 (Relational Algebra), Lecture 11 (Exercises), Query Optimization Chapters, and normalized SHEMS schema. The notation uses RelaX-compatible extended algebra for aggregation and calculated columns.


## Users & Security

### Q01 — Retrieve all active users

**Operations:** Selection, Projection.
**Use:** Active account list; never display password_hash.

```text
π user_id, first_name, last_name, email
(σ status = 'Active' (USER))
```

**Expected result:** 7 rows. Example rows (first five from independent baseline; order may vary).

| user_id | first_name | last_name | email |
| --- | --- | --- | --- |
| 1.0 | Mariam | Hassan | user1@example.test |
| 2.0 | Omar | Ali | user2@example.test |
| 3.0 | Nour | Samir | user3@example.test |
| 4.0 | Youssef | Adel | user4@example.test |
| 5.0 | Salma | Ibrahim | user5@example.test |

### Q02 — Retrieve active users and their roles in each home

**Operations:** Selection, Equi Join, Projection.
**Use:** Memberships marked Active; not full authorization enforcement.

```text
π USER.user_id, first_name, last_name, home_name, role_name
(
  σ USER.status = 'Active' ∧ USER_ROLE.status = 'Active'
  (
    ((USER ⨝ USER.user_id = USER_ROLE.user_id USER_ROLE)
    ⨝ USER_ROLE.home_id = HOME.home_id HOME)
    ⨝ USER_ROLE.role_id = ROLE.role_id ROLE
  )
)
```

**Expected result:** 9 rows. Example rows (first five from independent baseline; order may vary).

| user_id | first_name | last_name | home_name | role_name |
| --- | --- | --- | --- | --- |
| 1.0 | Mariam | Hassan | Nile House | Home Owner |
| 1.0 | Mariam | Hassan | Green Villa | Guest |
| 2.0 | Omar | Ali | Sea View Home | Home Owner |
| 3.0 | Nour | Samir | Nile House | Resident |
| 3.0 | Nour | Samir | Sea View Home | Guest |

### Q03 — Retrieve permissions assigned to each role

**Operations:** Equi Join, Projection.
**Use:** Role-permission matrix.

```text
π role_name, permission_code, resource_type, risk_level
(
  (ROLE ⨝ ROLE.role_id = ROLE_PERMISSION.role_id ROLE_PERMISSION)
  ⨝ ROLE_PERMISSION.permission_id = PERMISSION.permission_id PERMISSION
)
```

**Expected result:** 15 rows. Example rows (first five from independent baseline; order may vary).

| role_name | permission_code | resource_type | risk_level |
| --- | --- | --- | --- |
| Home Owner | device:view | Device | Low |
| Home Owner | device:control | Device | Medium |
| Home Owner | device:manage | Device | High |
| Home Owner | room:view | Room | Low |
| Home Owner | automation:manage | Automation | High |

### Q04 — Find roles that have both device viewing and control permissions

**Operations:** Division, Selection, Projection, Join.
**Use:** Division finds roles holding all two selected permissions, not just one.

```text
Eligible = (π role_id, permission_id (ROLE_PERMISSION))
÷
(π permission_id
  (σ permission_code = 'device:view'
   ∨ permission_code = 'device:control' (PERMISSION)))

π ROLE.role_id, role_name
(ROLE ⨝ ROLE.role_id = Eligible.role_id Eligible)
```

**Expected result:** 2 rows. 

| role_id | role_name |
| --- | --- |
| 1.0 | Home Owner |
| 2.0 | Resident |

### Q05 — Retrieve active access grants and their users

**Operations:** Selection, Join, Projection.
**Use:** Shows grants marked Active; validity dates, account and membership must be checked separately for authorization.

```text
π ACCESS_GRANT.access_grant_id, USER.user_id,
first_name, last_name, HOME.home_name,
ACCESS_GRANT.room_id, ACCESS_GRANT.zone_id, valid_until
(
  ((σ ACCESS_GRANT.status = 'Active'
    (ACCESS_GRANT))
    ⨝ ACCESS_GRANT.user_id = USER.user_id USER)
    ⨝ ACCESS_GRANT.home_id = HOME.home_id HOME
)
```

**Expected result:** 4 rows. 

| access_grant_id | user_id | first_name | last_name | home_name | room_id | zone_id | valid_until |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 1.0 | 3.0 | Nour | Samir | Sea View Home | 5.0 | NULL | 2026-12-31 |
| 2.0 | 3.0 | Nour | Samir | Sea View Home | NULL | 3.0 | 2026-12-31 |
| 3.0 | 6.0 | Adam | Omar | Nile House | 3.0 | NULL | 2026-12-31 |
| 5.0 | 1.0 | Mariam | Hassan | Green Villa | NULL | 5.0 | 2026-12-31 |

## Home & Spatial Management

### Q06 — Retrieve homes and their cities

**Operations:** Cartesian Product, Selection, Projection.
**Use:** Both key parts are necessary. Demonstrates product plus selection for optimization.

```text
π HOME.home_id, home_name, city, HOME.country, HOME.postal_code
(σ HOME.country = POSTAL_AREA.country ∧ HOME.postal_code = POSTAL_AREA.postal_code
  (HOME ⨯ POSTAL_AREA))
```

**Expected result:** 4 rows. 

| home_id | home_name | city | country | postal_code |
| --- | --- | --- | --- | --- |
| 1.0 | Nile House | Cairo | Egypt | 11511 |
| 2.0 | Sea View Home | Alexandria | Egypt | 21500 |
| 3.0 | Green Villa | Shebin El-Kom | Egypt | 32511 |
| 4.0 | Studio Flat | Cairo | Egypt | 11511 |

### Q07 — Retrieve the rooms and floor assigned to each zone

**Operations:** Equi Join, Projection.
**Use:** Spatial management, using the associative relation.

```text
π ZONE.zone_id, zone_name, ROOM.room_id, room_name, floor_name, floor_number
(
  ((ZONE ⨝ ZONE.zone_id = ZONE_ROOM.zone_id ZONE_ROOM)
  ⨝ ZONE_ROOM.room_id = ROOM.room_id ROOM)
  ⨝ ROOM.floor_id = FLOOR.floor_id FLOOR
)
```

**Expected result:** 11 rows. Example rows (first five from independent baseline; order may vary).

| zone_id | zone_name | room_id | room_name | floor_name | floor_number |
| --- | --- | --- | --- | --- | --- |
| 1.0 | Common Zone | 1.0 | Living Room | Ground Floor | 0.0 |
| 1.0 | Common Zone | 2.0 | Kitchen | Ground Floor | 0.0 |
| 2.0 | Private Zone | 3.0 | Bedroom | First Floor | 1.0 |
| 2.0 | Private Zone | 4.0 | Study | First Floor | 1.0 |
| 3.0 | Living Zone | 5.0 | Living Room | Ground Floor | 0.0 |

### Q08 — Find rooms with no registered devices

**Operations:** Set Difference, Join, Projection.
**Use:** Includes empty inactive rooms. NULL device room IDs do not remove an existing room.

```text
(π ROOM.room_id, room_name, room_type (ROOM))
-
(π ROOM.room_id, room_name, room_type
  (ROOM ⨝ ROOM.room_id = DEVICE.room_id DEVICE))
```

**Expected result:** 2 rows. 

| room_id | room_name | room_type |
| --- | --- | --- |
| 4.0 | Study | Study |
| 11.0 | Studio | Living Room |

## Device & Firmware Management

### Q09 — Find online controllable devices with their types and rated power

**Operations:** Selection, Composite Equi Join, Projection.
**Use:** Control dashboard; use normalized model/type fields.

```text
π DEVICE.device_id, device_name, type_name, power_rating
(
  σ DEVICE.status = 'Online' ∧ controllable = true
  (
    (DEVICE ⨝ DEVICE.manufacturer = DEVICE_MODEL.manufacturer
     ∧ DEVICE.model = DEVICE_MODEL.model DEVICE_MODEL)
    ⨝ DEVICE_MODEL.device_type_id = DEVICE_TYPE.device_type_id DEVICE_TYPE
  )
)
```

**Expected result:** 12 rows. Example rows (first five from independent baseline; order may vary).

| device_id | device_name | type_name | power_rating |
| --- | --- | --- | --- |
| 1.0 | Living Light | Light | 12.0 |
| 2.0 | Living AC | AC | 1500.0 |
| 5.0 | Living TV | TV | 110.0 |
| 7.0 | Home Hub | Hub | 10.0 |
| 8.0 | Sea Living AC | AC | 1500.0 |

### Q10 — List all devices with their rooms, including devices without rooms

**Operations:** Left Outer Join, Projection.
**Use:** Preserves home-level devices even when room_id is NULL.

```text
π DEVICE.device_id, device_name, DEVICE.home_id, ROOM.room_name, DEVICE.status
(DEVICE ⟕ DEVICE.room_id = ROOM.room_id ROOM)
```

**Expected result:** 20 rows. Example rows (first five from independent baseline; order may vary).

| device_id | device_name | home_id | room_name | status |
| --- | --- | --- | --- | --- |
| 1.0 | Living Light | 1.0 | Living Room | Online |
| 2.0 | Living AC | 1.0 | Living Room | Online |
| 3.0 | Kitchen Fridge | 1.0 | Kitchen | Online |
| 4.0 | Bedroom Light | 1.0 | Bedroom | Offline |
| 5.0 | Living TV | 1.0 | Living Room | Online |

### Q11 — Find devices needing attention: faulty or scheduled for maintenance

**Operations:** Union, Selection, Projection, Join.
**Use:** Either condition qualifies; union avoids duplicates.

```text
(π DEVICE.device_id, device_name, DEVICE.status
  (σ DEVICE.status = 'Faulty' (DEVICE)))
∪
(π DEVICE.device_id, device_name, DEVICE.status
  (DEVICE ⨝ DEVICE.device_id = DEVICE_MAINTENANCE.device_id
    (σ DEVICE_MAINTENANCE.status = 'Scheduled'
      (DEVICE_MAINTENANCE))))
```

**Expected result:** 2 rows. 

| device_id | device_name | status |
| --- | --- | --- |
| 6.0 | Study Plug | Faulty |
| 18.0 | Villa TV | Faulty |

### Q12 — Find devices with compatible latest firmware different from the installed version

**Operations:** Selection, Composite Equi Join, Projection.
**Use:** Candidate updates, based on latest flag, not semantic version ordering.

```text
π DEVICE.device_id, device_name, firmware_version, version_number, FIRMWARE.firmware_id
(
 σ FIRMWARE.is_latest = true ∧ firmware_version ≠ version_number
 (
  ((DEVICE ⨝ DEVICE.manufacturer = DEVICE_MODEL.manufacturer
     ∧ DEVICE.model = DEVICE_MODEL.model DEVICE_MODEL)
  ⨝ DEVICE_MODEL.device_type_id = FIRMWARE_COMPATIBILITY.device_type_id FIRMWARE_COMPATIBILITY)
  ⨝ FIRMWARE_COMPATIBILITY.firmware_id = FIRMWARE.firmware_id FIRMWARE
 )
)
```

**Expected result:** 11 rows. Example rows (first five from independent baseline; order may vary).

| device_id | device_name | firmware_version | version_number | firmware_id |
| --- | --- | --- | --- | --- |
| 4.0 | Bedroom Light | 1.0 | 2.0 | 2.0 |
| 11.0 | Balcony Light | 1.0 | 2.0 | 2.0 |
| 2.0 | Living AC | 1.0 | 2.0 | 2.0 |
| 14.0 | Villa Bedroom AC | 1.0 | 2.0 | 2.0 |
| 3.0 | Kitchen Fridge | 1.0 | 2.0 | 2.0 |

## Energy Monitoring & Analytics

### Q13 — Rank devices by recorded energy consumption

**Operations:** Join, Grouping, SUM, Ordering.
**Use:** Sum the hourly interval samples, not a whole billing period. Excludes devices without readings.

```text
τ total_kwh desc
(γ DEVICE.device_id, device_name; sum(energy_consumed_kwh) -> total_kwh
 (DEVICE ⨝ DEVICE.device_id = ENERGY_READING.device_id ENERGY_READING))
```

**Expected result:** 16 rows. Example rows (first five from independent baseline; order may vary).

| device_id | device_name | total_kwh |
| --- | --- | --- |
| 12.0 | EV Charger | 15.84 |
| 17.0 | Villa Plug | 8.8 |
| 2.0 | Living AC | 6.6 |
| 8.0 | Sea Living AC | 6.3 |
| 14.0 | Villa Bedroom AC | 6.0 |

### Q14 — Calculate total recorded device energy consumption per home

**Operations:** Join, Grouping, SUM.
**Use:** Recorded device intervals, not full metered household consumption.

```text
γ DEVICE.home_id, home_name; sum(energy_consumed_kwh) -> total_kwh
((HOME ⨝ HOME.home_id = DEVICE.home_id DEVICE)
 ⨝ DEVICE.device_id = ENERGY_READING.device_id ENERGY_READING)
```

**Expected result:** 3 rows. 

| home_id | home_name | total_kwh |
| --- | --- | --- |
| 1.0 | Nile House | 10.2024 |
| 2.0 | Sea View Home | 22.9464 |
| 3.0 | Green Villa | 15.0154 |

### Q15 — Calculate observed cumulative-meter consumption and peak demand per meter

**Operations:** Grouping, MIN, MAX, Extended Projection, Join.
**Use:** Demo meters are nondecreasing and have no reset. MAX−MIN measures observed change between sample boundaries, not general resetting meters.

```text
MeterTotals = γ meter_id;
 min(total_energy_kwh) -> first_kwh,
 max(total_energy_kwh) -> last_kwh,
 max(peak_demand_kw) -> peak_kw (METER_READING)

π ENERGY_METER.meter_id, meter_number, ENERGY_METER.home_id,
 last_kwh - first_kwh -> observed_kwh, peak_kw
(ENERGY_METER ⨝ ENERGY_METER.meter_id = MeterTotals.meter_id MeterTotals)
```

**Expected result:** 3 rows. 

| meter_id | meter_number | home_id | observed_kwh | peak_kw |
| --- | --- | --- | --- | --- |
| 1.0 | METER-001 | 1.0 | 30.0 | 2.3 |
| 2.0 | METER-002 | 2.0 | 33.0 | 2.8 |
| 3.0 | METER-003 | 3.0 | 36.0 | 3.3 |

### Q16 — Summarize usage-session energy and estimated costs by device

**Operations:** Join, Grouping, SUM, AVG, COUNT.
**Use:** Stored demo sessions, not invoices.

```text
γ DEVICE.device_id, device_name;
 count(start_time) -> session_count,
 sum(energy_consumed) -> usage_kwh,
 sum(estimated_cost) -> estimated_total_cost,
 avg(energy_consumed) -> avg_session_kwh
(DEVICE ⨝ DEVICE.device_id = ENERGY_USAGE_SESSION.device_id ENERGY_USAGE_SESSION)
```

**Expected result:** 14 rows. Example rows (first five from independent baseline; order may vary).

| device_id | device_name | session_count | usage_kwh | estimated_total_cost | avg_session_kwh |
| --- | --- | --- | --- | --- | --- |
| 1.0 | Living Light | 1 | 0.0078 | 0.0117 | 0.0078 |
| 2.0 | Living AC | 1 | 1.125 | 1.6875 | 1.125 |
| 3.0 | Kitchen Fridge | 1 | 0.063 | 0.0945 | 0.063 |
| 4.0 | Bedroom Light | 1 | 0.0054 | 0.0081 | 0.0054 |
| 5.0 | Living TV | 1 | 0.0605 | 0.0907 | 0.0605 |

### Q17 — Find devices ON and with an interval above 0.5 kWh on 20 December

**Operations:** Intersection, Selection, Projection, Join.
**Use:** Both conditions occurred on the same day, not necessarily the same instant.

```text
PoweredOn = π device_id (σ power_state = 'ON'
 ∧ state_time ≥ '2026-12-20 00:00:00'
 ∧ state_time < '2026-12-21 00:00:00' (DEVICE_STATE))

HighUsage = π device_id (σ energy_consumed_kwh > 0.5
 ∧ reading_timestamp ≥ '2026-12-20 00:00:00'
 ∧ reading_timestamp < '2026-12-21 00:00:00' (ENERGY_READING))

Both = PoweredOn ∩ HighUsage

π DEVICE.device_id, device_name
(DEVICE ⨝ DEVICE.device_id = Both.device_id Both)
```

**Expected result:** 5 rows. 

| device_id | device_name |
| --- | --- |
| 2.0 | Living AC |
| 8.0 | Sea Living AC |
| 12.0 | EV Charger |
| 14.0 | Villa Bedroom AC |
| 17.0 | Villa Plug |

## Automation

### Q18 — Retrieve active automation rules and their target device actions

**Operations:** Selection, Join, Projection.
**Use:** Configured actions, not proof of execution.

```text
π AUTOMATION_RULE.rule_id, automation_name, action_num, action_type, action_value, device_name
(
 ((σ AUTOMATION_RULE.status = 'Active' (AUTOMATION_RULE))
 ⨝ AUTOMATION_RULE.rule_id = AUTOMATION_ACTION.rule_id AUTOMATION_ACTION)
 ⨝ AUTOMATION_ACTION.device_id = DEVICE.device_id DEVICE
)
```

**Expected result:** 4 rows. 

| rule_id | automation_name | action_num | action_type | action_value | device_name |
| --- | --- | --- | --- | --- | --- |
| 1.0 | Evening lights | 1.0 | ON | ON | Living Light |
| 1.0 | Evening lights | 2.0 | ON | ON | Bedroom Light |
| 2.0 | Reduce peak demand | 1.0 | OFF | OFF | Living TV |
| 3.0 | Cool sea home | 1.0 | SET | 25 | Sea Living AC |

### Q19 — Retrieve triggers and linked actions for active rules

**Operations:** Selection, Composite Equi Join, Projection.
**Use:** Composite joins prevent matching local IDs belonging to a different rule.

```text
π AUTOMATION_RULE.rule_id, automation_name,
 AUTOMATION_TRIGGER.trigger_id, trigger_type, threshold_value,
 AUTOMATION_ACTION.action_num, action_type, device_name
(
 σ AUTOMATION_RULE.status = 'Active'
 (
  (((ACTION_TRIGGER
   ⨝ ACTION_TRIGGER.rule_id = AUTOMATION_TRIGGER.rule_id
     ∧ ACTION_TRIGGER.trigger_id = AUTOMATION_TRIGGER.trigger_id AUTOMATION_TRIGGER)
  ⨝ ACTION_TRIGGER.rule_id = AUTOMATION_ACTION.rule_id
    ∧ ACTION_TRIGGER.action_num = AUTOMATION_ACTION.action_num AUTOMATION_ACTION)
  ⨝ ACTION_TRIGGER.rule_id = AUTOMATION_RULE.rule_id AUTOMATION_RULE)
  ⨝ AUTOMATION_ACTION.device_id = DEVICE.device_id DEVICE
 )
)
```

**Expected result:** 4 rows. 

| rule_id | automation_name | trigger_id | trigger_type | threshold_value | action_num | action_type | device_name |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 1.0 | Evening lights | 1.0 | Time | NULL | 1.0 | ON | Living Light |
| 1.0 | Evening lights | 1.0 | Time | NULL | 2.0 | ON | Bedroom Light |
| 2.0 | Reduce peak demand | 1.0 | Energy | 2000.0 | 1.0 | OFF | Living TV |
| 3.0 | Cool sea home | 1.0 | Time | NULL | 1.0 | SET | Sea Living AC |

### Q20 — Count automation rules per home by status

**Operations:** Join, Grouping, COUNT.
**Use:** Counts existing rule-status groups; absent groups are not manufactured.

```text
γ HOME.home_id, home_name, AUTOMATION_RULE.status; count(rule_id) -> rule_count
(HOME ⨝ HOME.home_id = AUTOMATION_RULE.home_id AUTOMATION_RULE)
```

**Expected result:** 3 rows. 

| home_id | home_name | status | rule_count |
| --- | --- | --- | --- |
| 1.0 | Nile House | Active | 2 |
| 2.0 | Sea View Home | Active | 1 |
| 3.0 | Green Villa | Disabled | 1 |

## Scenes & Scheduling

### Q21 — Retrieve active schedules with their scenes and configured weekdays

**Operations:** Selection, Join, Projection.
**Use:** Configured days rather than upcoming computed run timestamps.

```text
π SCHEDULE.schedule_id, schedule_name, scene_name, day_of_week, start_time, end_time
(
 (((σ SCHEDULE.status = 'Active' (SCHEDULE))
 ⨝ SCHEDULE.schedule_id = SCHEDULE_SCENE.schedule_id SCHEDULE_SCENE)
 ⨝ SCHEDULE_SCENE.scene_id = SCENE.scene_id SCENE)
 ⨝ SCHEDULE.schedule_id = SCHEDULE_DAY.schedule_id SCHEDULE_DAY
)
```

**Expected result:** 14 rows. Example rows (first five from independent baseline; order may vary).

| schedule_id | schedule_name | scene_name | day_of_week | start_time | end_time |
| --- | --- | --- | --- | --- | --- |
| 1.0 | Daily evening | Home | Friday | 18:00 | 18:05 |
| 1.0 | Daily evening | Home | Monday | 18:00 | 18:05 |
| 1.0 | Daily evening | Home | Saturday | 18:00 | 18:05 |
| 1.0 | Daily evening | Home | Sunday | 18:00 | 18:05 |
| 1.0 | Daily evening | Home | Thursday | 18:00 | 18:05 |

### Q22 — Retrieve scene actions and target devices in execution order

**Operations:** Join, Projection, Ordering.
**Use:** Shows all scene configurations, including disabled scenes.

```text
τ SCENE.scene_id, execution_order
(
 π SCENE.scene_id, scene_name, SCENE_ACTION.scene_action_id, device_name, action_type, action_value, execution_order
 ((SCENE ⨝ SCENE.scene_id = SCENE_ACTION.scene_id SCENE_ACTION)
  ⨝ SCENE_ACTION.device_id = DEVICE.device_id DEVICE)
)
```

**Expected result:** 7 rows. Example rows (first five from independent baseline; order may vary).

| scene_id | scene_name | scene_action_id | device_name | action_type | action_value | execution_order |
| --- | --- | --- | --- | --- | --- | --- |
| 1.0 | Home | 1.0 | Living Light | ON | ON | 1.0 |
| 1.0 | Home | 2.0 | Living TV | ON | ON | 2.0 |
| 2.0 | Sleep | 1.0 | Bedroom Light | OFF | OFF | 1.0 |
| 3.0 | Away | 1.0 | Sea Living AC | OFF | OFF | 1.0 |
| 3.0 | Away | 2.0 | Sea Living Light | OFF | OFF | 2.0 |

## Alerts & Events

### Q23 — Retrieve unresolved high and critical alerts with their home

**Operations:** Selection, Join, Projection.
**Use:** Recover home ID via ALERT_THRESHOLD.

```text
π ALERT.alert_id, home_name, alert_type, message, severity, ALERT.status, ALERT.device_id
(
 ((σ (severity = 'High' ∨ severity = 'Critical') ∧ status ≠ 'Resolved' (ALERT))
  ⨝ ALERT.threshold_id = ALERT_THRESHOLD.threshold_id ALERT_THRESHOLD)
 ⨝ ALERT_THRESHOLD.home_id = HOME.home_id HOME
)
```

**Expected result:** 3 rows. 

| alert_id | home_name | alert_type | message | severity | status | device_id |
| --- | --- | --- | --- | --- | --- | --- |
| 1.0 | Nile House | High Consumption | AC above instant threshold | High | Read | 2.0 |
| 3.0 | Sea View Home | High Consumption | Charger above threshold | High | New | 12.0 |
| 4.0 | Green Villa | Device Failure | TV device reporting failure | Critical | New | 18.0 |

### Q24 — Retrieve sent notifications awaiting a read status

**Operations:** Selection, Join, Projection.
**Use:** Sent lifecycle state, excluding failed or read items.

```text
π NOTIFICATION.notification_id, USER.user_id, first_name, last_name,
 alert_type, severity, notification_type, sent_at
(
 ((σ NOTIFICATION.status = 'Sent' (NOTIFICATION))
  ⨝ NOTIFICATION.user_id = USER.user_id USER)
 ⨝ NOTIFICATION.alert_id = ALERT.alert_id ALERT
)
```

**Expected result:** 3 rows. 

| notification_id | user_id | first_name | last_name | alert_type | severity | notification_type | sent_at |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 2.0 | 1.0 | Mariam | Hassan | High Consumption | Medium | Email | 2026-12-20 23:01:00 |
| 3.0 | 2.0 | Omar | Ali | High Consumption | High | App | 2026-12-20 18:01:00 |
| 5.0 | 4.0 | Youssef | Adel | Device Failure | Critical | App | 2026-12-19 10:02:00 |

## Billing & Payments

### Q25 — Retrieve bill details, provider, plan and calculated invoice total

**Operations:** Composite Join, Extended Projection.
**Use:** Compute removed total_amount. Match full billing-period key.

```text
π ENERGY_BILL.utility_account_id, ENERGY_BILL.period_id, home_name,
 provider_name, bill_plan_name, total_consumption, due_date,
 ENERGY_BILL.status, energy_cost + tax_amount + fixed_charge -> bill_total
(
 ((((ENERGY_BILL ⨝ ENERGY_BILL.utility_account_id = BILLING_PERIOD.utility_account_id
     ∧ ENERGY_BILL.period_id = BILLING_PERIOD.period_id BILLING_PERIOD)
 ⨝ ENERGY_BILL.utility_account_id = UTILITY_ACCOUNT.utility_account_id UTILITY_ACCOUNT)
 ⨝ UTILITY_ACCOUNT.home_id = HOME.home_id HOME)
 ⨝ UTILITY_ACCOUNT.provider_id = UTILITY_PROVIDER.provider_id UTILITY_PROVIDER)
 ⨝ ENERGY_BILL.bill_plan_id = BILL_PLAN.bill_plan_id BILL_PLAN
)
```

**Expected result:** 6 rows. Example rows (first five from independent baseline; order may vary).

| utility_account_id | period_id | home_name | provider_name | bill_plan_name | total_consumption | due_date | status | bill_total |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1.0 | 1.0 | Nile House | Demo Cairo Power | Cairo Basic | 120.0 | 2026-11-15 | Paid | 208.0 |
| 1.0 | 2.0 | Nile House | Demo Cairo Power | Cairo Basic | 180.0 | 2026-12-15 | Unpaid | 307.0 |
| 2.0 | 1.0 | Sea View Home | Demo Delta Energy | Delta Basic | 160.0 | 2026-11-15 | Paid | 320.0 |
| 2.0 | 2.0 | Sea View Home | Demo Delta Energy | Delta Basic | 200.0 | 2026-12-15 | Unpaid | 397.0 |
| 3.0 | 1.0 | Green Villa | Demo Delta Energy | Delta Basic | 100.0 | 2026-12-15 | Paid | 204.5 |

### Q26 — Calculate successful payments and outstanding balance for every bill

**Operations:** Selection, Grouping, SUM, Left Outer Join, Extended Projection.
**Use:** Failed payment attempts contribute zero. Left join preserves bills without successful payments.

```text
PaidTotals = γ utility_account_id, period_id; sum(amount) -> paid_amount
(σ status = 'Successful' (PAYMENT))

π ENERGY_BILL.utility_account_id, ENERGY_BILL.period_id,
 energy_cost + tax_amount + fixed_charge -> bill_total,
 coalesce(paid_amount, 0) -> amount_paid,
 energy_cost + tax_amount + fixed_charge - coalesce(paid_amount, 0) -> outstanding_balance
(
 ENERGY_BILL ⟕ ENERGY_BILL.utility_account_id = PaidTotals.utility_account_id
  ∧ ENERGY_BILL.period_id = PaidTotals.period_id PaidTotals
)
```

**Expected result:** 6 rows. Example rows (first five from independent baseline; order may vary).

| utility_account_id | period_id | bill_total | amount_paid | outstanding_balance |
| --- | --- | --- | --- | --- |
| 1.0 | 1.0 | 208.0 | 208.0 | 0.0 |
| 1.0 | 2.0 | 307.0 | 100.0 | 207.0 |
| 2.0 | 1.0 | 320.0 | 320.0 | 0.0 |
| 2.0 | 2.0 | 397.0 | 0 | 397.0 |
| 3.0 | 1.0 | 204.5 | 204.5 | 0.0 |

### Q27 — List providers and their tariff plans and rates

**Operations:** Join, Projection.
**Use:** Tariff catalog using fictional sample rates.

```text
π provider_name, bill_plan_name, rate_type, price_per_kwh,
 minimum_usage, maximum_usage, start_time, end_time
(
 (UTILITY_PROVIDER ⨝ UTILITY_PROVIDER.provider_id = BILL_PLAN.provider_id BILL_PLAN)
 ⨝ BILL_PLAN.bill_plan_id = BILL_RATE.bill_plan_id BILL_RATE
)
```

**Expected result:** 4 rows. 

| provider_name | bill_plan_name | rate_type | price_per_kwh | minimum_usage | maximum_usage | start_time | end_time |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Demo Cairo Power | Cairo Basic | Fixed | 1.5 | 0.0 | NULL | NULL | NULL |
| Demo Delta Energy | Delta Basic | Fixed | 1.75 | 0.0 | NULL | NULL | NULL |
| Demo Delta Energy | Delta Time of Use | Off-Peak | 1.25 | 0.0 | NULL | 23:00 | 17:00 |
| Demo Delta Energy | Delta Time of Use | Peak | 2.5 | 0.0 | NULL | 17:00 | 23:00 |

### Q28 — Find billing periods that have no issued energy bill

**Operations:** Set Difference, Composite Equi Join, Projection.
**Use:** Compare and join both key components.

```text
(
 π BILLING_PERIOD.utility_account_id,
 BILLING_PERIOD.period_id, start_date, end_date
 (BILLING_PERIOD)
)
-
(
 π BILLING_PERIOD.utility_account_id,
 BILLING_PERIOD.period_id, start_date, end_date
 (
  BILLING_PERIOD
  ⨝ BILLING_PERIOD.utility_account_id = ENERGY_BILL.utility_account_id
  ∧ BILLING_PERIOD.period_id = ENERGY_BILL.period_id
  ENERGY_BILL
 )
)
```

**Expected result:** 1 row. 

| utility_account_id | period_id | start_date | end_date |
| --- | --- | --- | --- |
| 3.0 | 2.0 | 2026-12-01 | 2026-12-31 |

## Distributed Energy Resources

### Q29 — Show energy sources, linked inverters and storage units on the same inverter

**Operations:** Join, Projection.
**Use:** Fully linked source/inverter/storage paths only.

```text
π ENERGY_SOURCE.source_id, source_type, ENERGY_SOURCE.home_id,
 INVERTER.inverter_id, rated_ac_output_kw, STORAGE_UNIT.storage_id, usable_capacity_kwh
(
 (((ENERGY_SOURCE ⨝ ENERGY_SOURCE.source_id = INVERTER_SOURCE.source_id INVERTER_SOURCE)
 ⨝ INVERTER_SOURCE.inverter_id = INVERTER.inverter_id INVERTER)
 ⨝ ENERGY_SOURCE.source_id = SOURCE_STORAGE.source_id SOURCE_STORAGE)
 ⨝ SOURCE_STORAGE.storage_id = STORAGE_UNIT.storage_id
   ∧ STORAGE_UNIT.inverter_id = INVERTER.inverter_id STORAGE_UNIT
)
```

**Expected result:** 3 rows. 

| source_id | source_type | home_id | inverter_id | rated_ac_output_kw | storage_id | usable_capacity_kwh |
| --- | --- | --- | --- | --- | --- | --- |
| 1.0 | Solar | 3.0 | 1.0 | 5.0 | 1.0 | 5.0 |
| 2.0 | Solar | 2.0 | 2.0 | 5.0 | 2.0 | 5.0 |
| 3.0 | Solar | 3.0 | 1.0 | 5.0 | 1.0 | 5.0 |

### Q30 — Calculate recorded generation, storage, discharge and grid feed per inverter

**Operations:** Join, Grouping, SUM.
**Use:** Observed DER intervals, not live balance.

```text
γ INVERTER.inverter_id, DEVICE.home_id, device_name;
 sum(energy_generated_kwh) -> generated_kwh,
 sum(energy_stored_kwh) -> stored_kwh,
 sum(energy_discharged_kwh) -> discharged_kwh,
 sum(grid_feed_in_kwh) -> exported_kwh
(
 (DER_TELEMETRY ⨝ DER_TELEMETRY.inverter_id = INVERTER.inverter_id INVERTER)
 ⨝ INVERTER.device_id = DEVICE.device_id DEVICE
)
```

**Expected result:** 2 rows. 

| inverter_id | home_id | device_name | generated_kwh | stored_kwh | discharged_kwh | exported_kwh |
| --- | --- | --- | --- | --- | --- | --- |
| 1.0 | 3.0 | Villa Inverter | 5.1 | 1.8 | 1.2 | 0.9 |
| 2.0 | 2.0 | Sea Inverter | 3.4 | 1.9 | 0.0 | 0.3 |

## Optional Operational Screens

### Q31 — Retrieve failed or pending device commands

**Operations:** Selection, Join, Projection.
**Use:** Command troubleshooting.

```text
π DEVICE.device_id, device_name, command_num, command_type, issued_at, DEVICE_COMMAND.status
(DEVICE ⨝ DEVICE.device_id = DEVICE_COMMAND.device_id
 (σ status = 'Pending' ∨ status = 'Failed' (DEVICE_COMMAND)))
```

**Expected result:** 3 rows. 

| device_id | device_name | command_num | command_type | issued_at | status |
| --- | --- | --- | --- | --- | --- |
| 4.0 | Bedroom Light | 1.0 | Turn ON | 2026-12-20 16:00:00 | Failed |
| 6.0 | Study Plug | 1.0 | Turn ON | 2026-12-20 19:00:00 | Failed |
| 17.0 | Villa Plug | 1.0 | Turn OFF | 2026-12-22 20:00:00 | Pending |

### Q32 — Retrieve disconnected connection records

**Operations:** Selection, Join, Projection.
**Use:** Historical disconnected records, not necessarily current status.

```text
π DEVICE.device_id, device_name, connection_num, connection_type, network_name, disconnected_at
(DEVICE ⨝ DEVICE.device_id = DEVICE_CONNECTION.device_id (σ status = 'Disconnected' (DEVICE_CONNECTION)))
```

**Expected result:** 5 rows. 

| device_id | device_name | connection_num | connection_type | network_name | disconnected_at |
| --- | --- | --- | --- | --- | --- |
| 4.0 | Bedroom Light | 1.0 | Wi-Fi | DemoHome1 | 2026-12-20 08:00:00 |
| 6.0 | Study Plug | 1.0 | Wi-Fi | DemoHome1 | 2026-12-20 08:00:00 |
| 11.0 | Balcony Light | 1.0 | Wi-Fi | DemoHome2 | 2026-12-20 08:00:00 |
| 18.0 | Villa TV | 1.0 | Wi-Fi | DemoHome3 | 2026-12-20 08:00:00 |
| 4.0 | Bedroom Light | 2.0 | Wi-Fi | DemoHome1 | 2026-12-21 09:00:00 |

### Q33 — Retrieve failed and pending firmware update attempts

**Operations:** Selection, Join, Projection.
**Use:** Firmware update troubleshooting.

```text
π FIRMWARE_UPDATE.firmware_id, DEVICE.device_id, device_name, version_number, update_num, started_at, FIRMWARE_UPDATE.status
(
 ((σ FIRMWARE_UPDATE.status = 'Failed' ∨ FIRMWARE_UPDATE.status = 'Pending' (FIRMWARE_UPDATE))
 ⨝ FIRMWARE_UPDATE.device_id = DEVICE.device_id DEVICE)
 ⨝ FIRMWARE_UPDATE.firmware_id = FIRMWARE.firmware_id FIRMWARE
)
```

**Expected result:** 2 rows. 

| firmware_id | device_id | device_name | version_number | update_num | started_at | status |
| --- | --- | --- | --- | --- | --- | --- |
| 2.0 | 2.0 | Living AC | 2.0 | 1.0 | 2026-12-06 10:00:00 | Failed |
| 2.0 | 4.0 | Bedroom Light | 2.0 | 1.0 | 2026-12-22 09:00:00 | Pending |

### Q34 — Show failed audit actions or actions performed by automation

**Operations:** Selection, Inner and Left Outer Join, Projection.
**Use:** Preserves automated entries with no user actor.

```text
π log_id, timestamp, actor_type, action_type, AUDIT_LOG.status, home_name, USER.first_name, USER.last_name
(
 ((σ AUDIT_LOG.status = 'Failure' ∨ actor_type = 'Automation' (AUDIT_LOG))
 ⨝ AUDIT_LOG.home_id = HOME.home_id HOME)
 ⟕ AUDIT_LOG.actor_id = USER.user_id USER
)
```

**Expected result:** 2 rows. 

| log_id | timestamp | actor_type | action_type | status | home_name | first_name | last_name |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 2.0 | 2026-12-20 22:00:00 | Automation | Turn OFF | Success | Nile House | NULL | NULL |
| 3.0 | 2026-12-20 16:00:00 | User | Turn ON | Failure | Nile House | Mariam | Hassan |

### Q35 — List open system events with optional devices

**Operations:** Selection, Inner and Left Outer Join, Projection.
**Use:** System event monitoring is independent of threshold-generated alerts.

```text
π event_id, event_type, event_time, severity, home_name, device_name
(
 ((σ SYSTEM_EVENT.status = 'Open' (SYSTEM_EVENT))
 ⨝ SYSTEM_EVENT.home_id = HOME.home_id HOME)
 ⟕ SYSTEM_EVENT.device_id = DEVICE.device_id DEVICE
)
```

**Expected result:** 2 rows. 

| event_id | event_type | event_time | severity | home_name | device_name |
| --- | --- | --- | --- | --- | --- |
| 2.0 | Device Failure | 2026-12-19 10:00:00 | High | Green Villa | Villa TV |
| 4.0 | Device Failure | 2026-12-20 08:00:00 | Medium | Nile House | Bedroom Light |

### Q36 — List device-specific active monitoring thresholds

**Operations:** Selection, Join, Projection.
**Use:** Maps active thresholds to devices; excludes home-only thresholds.

```text
π DEVICE.device_id, device_name, ALERT_THRESHOLD.threshold_id, threshold_type, threshold_value, unit
(
 (DEVICE ⨝ DEVICE.device_id = DEVICE_THRESHOLD.device_id DEVICE_THRESHOLD)
 ⨝ DEVICE_THRESHOLD.threshold_id = ALERT_THRESHOLD.threshold_id (σ status = 'Active' (ALERT_THRESHOLD))
)
```

**Expected result:** 4 rows. 

| device_id | device_name | threshold_id | threshold_type | threshold_value | unit |
| --- | --- | --- | --- | --- | --- |
| 2.0 | Living AC | 1.0 | Instant | 600.0 | W |
| 8.0 | Sea Living AC | 3.0 | Instant | 700.0 | W |
| 12.0 | EV Charger | 3.0 | Instant | 700.0 | W |
| 18.0 | Villa TV | 4.0 | Instant | 50.0 | W |

## Five query optimizations

Intermediate row/column counts are logical illustrative sizes on this fixture, not measured execution speed. Trees below are text descriptions with the root first; evaluate from leaves up.

### OPT01 — Q02: Selection pushdown

**Before:**
```text
π USER.user_id, first_name, last_name, home_name, role_name
(
  σ USER.status = 'Active' ∧ USER_ROLE.status = 'Active'
  (
    ((USER ⨝ USER.user_id = USER_ROLE.user_id USER_ROLE)
    ⨝ USER_ROLE.home_id = HOME.home_id HOME)
    ⨝ USER_ROLE.role_id = ROLE.role_id ROLE
  )
)
```

**After:**
```text
π USER.user_id, first_name, last_name, home_name, role_name
(
 (((σ status = 'Active' (USER))
 ⨝ USER.user_id = USER_ROLE.user_id (σ status = 'Active' (USER_ROLE)))
 ⨝ USER_ROLE.home_id = HOME.home_id HOME)
 ⨝ USER_ROLE.role_id = ROLE.role_id ROLE
)
```

**Original tree:** π → σ → Join(Join(Join(USER, USER_ROLE), HOME), ROLE)
**Optimized tree:** π → Join(Join(Join(σ(USER), σ(USER_ROLE)), HOME), ROLE)
**Why equivalent:** Each predicate belongs to one input, so it can move below inner joins.
**Intermediate size:** Membership tuples after the full join but before filtering: 10; matching tuples after pushdown: 9.
**Expected final result:** 9 equivalent tuples (independently compared).

### OPT02 — Q06: Replace Cartesian product and selection with composite theta join

**Before:**
```text
π HOME.home_id, home_name, city, HOME.country, HOME.postal_code
(σ HOME.country = POSTAL_AREA.country ∧ HOME.postal_code = POSTAL_AREA.postal_code
  (HOME ⨯ POSTAL_AREA))
```

**After:**
```text
π HOME.home_id, home_name, city, HOME.country, HOME.postal_code
(HOME ⨝ HOME.country = POSTAL_AREA.country
   ∧ HOME.postal_code = POSTAL_AREA.postal_code POSTAL_AREA)
```

**Original tree:** π → σ → ×(HOME, POSTAL_AREA)
**Optimized tree:** π → θ-join(HOME, POSTAL_AREA)
**Why equivalent:** A theta join is a selection over a Cartesian product; both key conditions remain.
**Intermediate size:** Unfiltered product: 12 tuples; matching join: 4.
**Expected final result:** 4 equivalent tuples (independently compared).

### OPT03 — Q09: Selection and projection pushdown

**Before:**
```text
π DEVICE.device_id, device_name, type_name, power_rating
(
  σ DEVICE.status = 'Online' ∧ controllable = true
  (
    (DEVICE ⨝ DEVICE.manufacturer = DEVICE_MODEL.manufacturer
     ∧ DEVICE.model = DEVICE_MODEL.model DEVICE_MODEL)
    ⨝ DEVICE_MODEL.device_type_id = DEVICE_TYPE.device_type_id DEVICE_TYPE
  )
)
```

**After:**
```text
π DEVICE.device_id, device_name, type_name, power_rating
(
 (
  (π device_id, device_name, manufacturer, model
   (σ status = 'Online' (DEVICE)))
  ⨝ DEVICE.manufacturer = DEVICE_MODEL.manufacturer
  ∧ DEVICE.model = DEVICE_MODEL.model
  (π manufacturer, model, device_type_id, power_rating (DEVICE_MODEL))
 )
 ⨝ DEVICE_MODEL.device_type_id = DEVICE_TYPE.device_type_id
 (π device_type_id, type_name
  (σ controllable = true (DEVICE_TYPE)))
)
```

**Original tree:** π → σ → Join(Join(DEVICE, DEVICE_MODEL), DEVICE_TYPE)
**Optimized tree:** π → Join(Join(π σ(DEVICE), π(DEVICE_MODEL)), π σ(DEVICE_TYPE))
**Why equivalent:** Keep required join keys and output columns; filter before projecting.
**Intermediate size:** DEVICE input before: 20 rows × 10 columns; after: 16 rows × 4 columns. DEVICE_TYPE input width: 5 → 2 columns.
**Expected final result:** 12 equivalent tuples (independently compared).

### OPT04 — Q14: Pre-aggregation and early reduction

**Before:**
```text
γ DEVICE.home_id, home_name; sum(energy_consumed_kwh) -> total_kwh
((HOME ⨝ HOME.home_id = DEVICE.home_id DEVICE)
 ⨝ DEVICE.device_id = ENERGY_READING.device_id ENERGY_READING)
```

**After:**
```text
DeviceTotals = γ device_id; sum(energy_consumed_kwh) -> device_kwh (ENERGY_READING)

γ DEVICE.home_id, home_name; sum(device_kwh) -> total_kwh
((HOME ⨝ HOME.home_id = DEVICE.home_id DEVICE)
 ⨝ DEVICE.device_id = DeviceTotals.device_id DeviceTotals)
```

**Original tree:** γ(home) → Join(Join(HOME, DEVICE), ENERGY_READING)
**Optimized tree:** γ(home) → Join(Join(HOME, DEVICE), γ(device)(ENERGY_READING))
**Why equivalent:** SUM is decomposable; each device belongs to one home. Numeric results may display tiny floating-point differences.
**Intermediate size:** Reading input before: 128 tuples; after pre-aggregation: 16 device totals.
**Expected final result:** 3 equivalent tuples (independently compared).

### OPT05 — Q19: Join reordering and early selection

**Before:**
```text
π AUTOMATION_RULE.rule_id, automation_name,
 AUTOMATION_TRIGGER.trigger_id, trigger_type, threshold_value,
 AUTOMATION_ACTION.action_num, action_type, device_name
(
 σ AUTOMATION_RULE.status = 'Active'
 (
  (((ACTION_TRIGGER
   ⨝ ACTION_TRIGGER.rule_id = AUTOMATION_TRIGGER.rule_id
     ∧ ACTION_TRIGGER.trigger_id = AUTOMATION_TRIGGER.trigger_id AUTOMATION_TRIGGER)
  ⨝ ACTION_TRIGGER.rule_id = AUTOMATION_ACTION.rule_id
    ∧ ACTION_TRIGGER.action_num = AUTOMATION_ACTION.action_num AUTOMATION_ACTION)
  ⨝ ACTION_TRIGGER.rule_id = AUTOMATION_RULE.rule_id AUTOMATION_RULE)
  ⨝ AUTOMATION_ACTION.device_id = DEVICE.device_id DEVICE
 )
)
```

**After:**
```text
π AUTOMATION_RULE.rule_id, automation_name,
 AUTOMATION_TRIGGER.trigger_id, trigger_type, threshold_value,
 AUTOMATION_ACTION.action_num, action_type, device_name
(
 ((((σ AUTOMATION_RULE.status = 'Active' (AUTOMATION_RULE))
  ⨝ AUTOMATION_RULE.rule_id = ACTION_TRIGGER.rule_id ACTION_TRIGGER)
  ⨝ ACTION_TRIGGER.rule_id = AUTOMATION_TRIGGER.rule_id
    ∧ ACTION_TRIGGER.trigger_id = AUTOMATION_TRIGGER.trigger_id AUTOMATION_TRIGGER)
  ⨝ ACTION_TRIGGER.rule_id = AUTOMATION_ACTION.rule_id
    ∧ ACTION_TRIGGER.action_num = AUTOMATION_ACTION.action_num AUTOMATION_ACTION)
  ⨝ AUTOMATION_ACTION.device_id = DEVICE.device_id DEVICE
)
```

**Original tree:** π → σ → Join(Join(Join(Join(ACTION_TRIGGER, AUTOMATION_TRIGGER), AUTOMATION_ACTION), AUTOMATION_RULE), DEVICE)
**Optimized tree:** π → Join(Join(Join(Join(σ(AUTOMATION_RULE), ACTION_TRIGGER), AUTOMATION_TRIGGER), AUTOMATION_ACTION), DEVICE)
**Why equivalent:** Inner joins may be reordered with all original predicates preserved. Disabled-rule links do not enter later joins.
**Intermediate size:** Trigger-action tuples before active filter: 5; after start with active rules: 4.
**Expected final result:** 4 equivalent tuples (independently compared).

## Coverage and validation

- Core queries: 48 of 54 relations.
- Core and optional queries: 54 of 54 relations.
- Expected outputs for all 36 queries calculated from the same fixture. All five optimization equivalence checks passed.
- Actual RelaX query trees: 35/36 original queries and 5/5 optimized queries. Q11 remains pending screenshot verification; its expected row count is 2.
- Query trees establish the executed operators and result cardinalities, not full output values or measured speedups. The five rewrites were also independently compared for equivalent results using the fixture.
- No SQL scripts or website have been created; those are subsequent stages.
- Syntax reference: https://dbis-uibk.github.io/relax/ and RelaX Help, especially grouping, binary operations and value expressions.
