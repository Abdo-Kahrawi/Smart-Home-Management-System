# SHEMS data dictionary

54 tables and 323 columns. Generated from PostgreSQL with `npm run dictionary`; edit the descriptions in [08_data_dictionary.sql](08_data_dictionary.sql), not here.

PK = primary key, FK = foreign key, UQ = unique.

## Tables

| Table | Description | Columns |
| --- | --- | --- |
| [access_grant](#access_grant) | Time-limited access of a user to a home, zone or room. | 8 |
| [action_trigger](#action_trigger) | Which trigger starts which action (M:N relationship "triggers"). | 3 |
| [alert](#alert) | Warning raised when a threshold is crossed or a device fails. | 8 |
| [alert_threshold](#alert_threshold) | Consumption limit that raises alerts. | 6 |
| [app_user](#app_user) | People who can sign in (ERD entity USER; renamed because USER is an SQL keyword). | 12 |
| [audit_log](#audit_log) | Record of actions by users, devices, automations and the system. | 10 |
| [automation_action](#automation_action) | Device action performed by a rule (weak entity of AUTOMATION_RULE). | 6 |
| [automation_rule](#automation_rule) | Rule that controls devices when a condition is met. | 8 |
| [automation_trigger](#automation_trigger) | What starts a rule (weak entity of AUTOMATION_RULE). | 6 |
| [bill_plan](#bill_plan) | Tariff plan offered by a provider. | 7 |
| [bill_rate](#bill_rate) | Price per kWh in a plan, optionally limited to hours or usage. | 8 |
| [billing_period](#billing_period) | Period billed on an account (weak entity of UTILITY_ACCOUNT). | 5 |
| [der_telemetry](#der_telemetry) | Energy produced, stored and exported at one moment (weak entity of INVERTER). | 8 |
| [device](#device) | Smart device installed in a home. | 10 |
| [device_command](#device_command) | Commands sent to a device (weak entity of DEVICE). | 8 |
| [device_connection](#device_connection) | History of network connections (weak entity of DEVICE). | 8 |
| [device_maintenance](#device_maintenance) | Repairs, inspections and replacements of a device. | 8 |
| [device_model](#device_model) | Manufacturer model with its type and rated power (3NF decomposition of DEVICE). | 4 |
| [device_state](#device_state) | History of device states (weak entity of DEVICE). | 8 |
| [device_threshold](#device_threshold) | Thresholds applied to each device (M:N relationship "uses_threshold"). | 2 |
| [device_type](#device_type) | Category of device and what it supports. | 5 |
| [energy_bill](#energy_bill) | Bill of one billing period (weak entity of BILLING_PERIOD). | 8 |
| [energy_meter](#energy_meter) | Meter that measures the consumption of a home. | 6 |
| [energy_reading](#energy_reading) | Energy measurement of a device at one moment (weak entity of DEVICE). | 7 |
| [energy_source](#energy_source) | Local generation such as a solar array. | 8 |
| [energy_usage_session](#energy_usage_session) | Period of continuous device use (weak entity of DEVICE). | 5 |
| [firmware](#firmware) | Firmware release. | 5 |
| [firmware_compatibility](#firmware_compatibility) | Device types each firmware supports. | 2 |
| [firmware_update](#firmware_update) | Attempts to install a firmware on a device (weak entity). | 7 |
| [floor](#floor) | Floor of a home. | 5 |
| [home](#home) | Residence or commercial property managed by the system. | 8 |
| [inverter](#inverter) | Device that converts generated DC power to AC. | 6 |
| [inverter_source](#inverter_source) | Energy sources that feed each inverter. | 2 |
| [meter_reading](#meter_reading) | Counter value of a meter at one moment (weak entity of ENERGY_METER). | 4 |
| [notification](#notification) | Message sent to a user about an alert. | 7 |
| [payment](#payment) | Payment made for a bill (weak entity of ENERGY_BILL). | 8 |
| [permission](#permission) | Single action that can be allowed, identified by a code such as device:control. | 5 |
| [postal_area](#postal_area) | City of each country and postal code; removes a transitive dependency from HOME. | 3 |
| [role](#role) | Named set of permissions a member holds in a home. | 4 |
| [role_permission](#role_permission) | Which permissions each role gives (M:N relationship "gives"). | 2 |
| [room](#room) | Room on a floor. | 6 |
| [scene](#scene) | Named group of device actions run together. | 7 |
| [scene_action](#scene_action) | One device action in a scene (weak entity of SCENE). | 6 |
| [schedule](#schedule) | Time at which scenes run. | 8 |
| [schedule_day](#schedule_day) | Days a schedule runs on (multivalued attribute days_of_week). | 2 |
| [schedule_scene](#schedule_scene) | Scenes controlled by each schedule (M:N relationship "controls"). | 2 |
| [source_storage](#source_storage) | Storage units supplied by each energy source. | 2 |
| [storage_unit](#storage_unit) | Battery connected to an inverter. | 8 |
| [system_event](#system_event) | Login, device failure or security event of a home. | 8 |
| [user_role](#user_role) | Membership: the one role a user holds in a home (ternary relationship "is_assigned"). | 6 |
| [utility_account](#utility_account) | Contract between a home and a provider. | 7 |
| [utility_provider](#utility_provider) | Company that supplies electricity. | 5 |
| [zone](#zone) | Named group of rooms in one home. | 4 |
| [zone_room](#zone_room) | Rooms included in each zone (M:N relationship "includes"). | 2 |

## access_grant

Time-limited access of a user to a home, zone or room.

| Column | Type | Key | Required | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `access_grant_id` | integer | PK | Yes | Generated | Identifies the access grant. |
| `valid_from` | date |  | Yes |  | First day the access applies. |
| `valid_until` | date |  | Yes |  | Last day the access applies; empty means no end. |
| `status` | character varying(20) |  | Yes |  | Current status: Active, Expired or Revoked. Allowed: Active, Expired, Revoked. |
| `user_id` | integer | FK to app_user.user_id | Yes |  | Identifies the user. |
| `home_id` | integer | FK to home.home_id | Yes |  | Identifies the home. |
| `room_id` | integer | FK to room.room_id | No |  | Identifies the room. |
| `zone_id` | integer | FK to zone.zone_id | No |  | Identifies the zone. |

Rules:

- `CHECK ((valid_until >= valid_from))`
- `CHECK (((status)::text = ANY ((ARRAY['Active'::character varying, 'Expired'::character varying, 'Revoked'::character varying])::text[])))`

## action_trigger

Which trigger starts which action (M:N relationship "triggers").

| Column | Type | Key | Required | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `rule_id` | integer | PK, FK to automation_action.rule_id | Yes |  | Identifies the automation rule. |
| `trigger_id` | integer | PK, FK to automation_trigger.trigger_id | Yes |  | Trigger number within the rule (partial key). |
| `action_num` | integer | PK, FK to automation_action.action_num | Yes |  | Action number within the rule (partial key). |

## alert

Warning raised when a threshold is crossed or a device fails.

| Column | Type | Key | Required | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `alert_id` | integer | PK | Yes | Generated | Identifies the alert. |
| `alert_type` | text |  | Yes |  | High Consumption or Device Failure. |
| `message` | text |  | Yes |  | Text shown to the user. |
| `generated_at` | timestamp with time zone |  | Yes |  | Time the alert was raised. |
| `severity` | text |  | Yes |  | Low, Medium, High or Critical. Allowed: Low, Medium, High, Critical. |
| `status` | character varying(20) |  | Yes |  | Current status: New, Read or Resolved. Allowed: New, Read, Resolved. |
| `threshold_id` | integer | FK to alert_threshold.threshold_id | Yes |  | Identifies the alert threshold. |
| `device_id` | integer | FK to device.device_id | No |  | Identifies the device. |

Rules:

- `CHECK ((severity = ANY (ARRAY['Low'::text, 'Medium'::text, 'High'::text, 'Critical'::text])))`
- `CHECK (((status)::text = ANY ((ARRAY['New'::character varying, 'Read'::character varying, 'Resolved'::character varying])::text[])))`

## alert_threshold

Consumption limit that raises alerts.

| Column | Type | Key | Required | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `threshold_id` | integer | PK | Yes | Generated | Identifies the alert threshold. |
| `threshold_type` | text |  | Yes |  | Daily, Monthly or Instant. Allowed: Daily, Monthly, Instant. |
| `threshold_value` | numeric(20,6) |  | Yes |  | Limit that is compared. |
| `unit` | text |  | Yes |  | Unit of the threshold: kWh or W. |
| `status` | character varying(20) |  | Yes |  | Current status: Active or Disabled. Allowed: Active, Disabled. |
| `home_id` | integer | FK to home.home_id | Yes |  | Identifies the home. |

Rules:

- `CHECK (((status)::text = ANY ((ARRAY['Active'::character varying, 'Disabled'::character varying])::text[])))`
- `CHECK ((threshold_type = ANY (ARRAY['Daily'::text, 'Monthly'::text, 'Instant'::text])))`

## app_user

People who can sign in (ERD entity USER; renamed because USER is an SQL keyword).

| Column | Type | Key | Required | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `user_id` | integer | PK | Yes | Generated | Identifies the user. |
| `first_name` | character varying(100) |  | Yes |  | Given name. |
| `last_name` | character varying(100) |  | Yes |  | Family name. |
| `email` | character varying(254) | UQ | Yes |  | Email used to sign in; unique. |
| `birthdate` | date |  | No |  | Date of birth; age is derived from it. |
| `phone_number` | character varying(32) |  | No |  | Contact phone number. |
| `gender` | character varying(10) |  | No |  | Male or Female. Allowed: Male, Female. |
| `password_hash` | text |  | Yes |  | Salted scrypt hash of the password, never the password itself. |
| `mfa_method` | character varying(30) |  | Yes | `'None'::character varying` | Second sign-in step: None or TOTP (authenticator app). |
| `status` | character varying(20) |  | Yes | `'Active'::character varying` | Current status: Active or Suspended. Allowed: Active, Suspended. |
| `created_at` | date |  | Yes | `CURRENT_DATE` | Date the record was created. |
| `last_login` | timestamp with time zone |  | No |  | Time of the last successful sign-in. |

Rules:

- `CHECK (((gender)::text = ANY ((ARRAY['Male'::character varying, 'Female'::character varying])::text[])))`
- `CHECK (((status)::text = ANY ((ARRAY['Active'::character varying, 'Suspended'::character varying])::text[])))`

## audit_log

Record of actions by users, devices, automations and the system.

| Column | Type | Key | Required | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `log_id` | integer | PK | Yes | Generated | Identifies the audit entry. |
| `timestamp` | timestamp with time zone |  | Yes |  | Time of the action. |
| `actor_type` | text |  | Yes |  | User, Device, Automation or System. Allowed: User, Device, Automation, System. |
| `action_type` | text |  | Yes |  | Kind of action performed. |
| `old_value` | text |  | No |  | Value before the action. |
| `new_value` | text |  | No |  | Value after the action. |
| `status` | character varying(20) |  | Yes |  | Current status: Success or Failure. Allowed: Success, Failure. |
| `home_id` | integer | FK to home.home_id | Yes |  | Identifies the home. |
| `device_id` | integer | FK to device.device_id | No |  | Identifies the device. |
| `actor_id` | integer | FK to app_user.user_id | No |  | User who acted; empty for other actors. |

Rules:

- `CHECK ((actor_type = ANY (ARRAY['User'::text, 'Device'::text, 'Automation'::text, 'System'::text])))`
- `CHECK (((status)::text = ANY ((ARRAY['Success'::character varying, 'Failure'::character varying])::text[])))`

## automation_action

Device action performed by a rule (weak entity of AUTOMATION_RULE).

| Column | Type | Key | Required | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `rule_id` | integer | PK, FK to automation_rule.rule_id | Yes |  | Identifies the automation rule. |
| `action_num` | integer | PK | Yes |  | Action number within the rule (partial key). |
| `action_type` | text |  | Yes |  | Kind of action performed. Allowed: ON, OFF, SET. |
| `action_value` | text |  | No |  | Value to set, for example 25. |
| `execution_order` | integer |  | Yes |  | Position in the sequence, starting at 1. |
| `device_id` | integer | FK to device.device_id | Yes |  | Identifies the device. |

Rules:

- `CHECK ((action_type = ANY (ARRAY['ON'::text, 'OFF'::text, 'SET'::text])))`
- `CHECK ((execution_order > 0))`

## automation_rule

Rule that controls devices when a condition is met.

| Column | Type | Key | Required | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `rule_id` | integer | PK | Yes | Generated | Identifies the automation rule. |
| `automation_name` | text |  | Yes |  | Name of the rule. |
| `description` | text |  | No |  | Free-text description. |
| `condition` | text |  | Yes |  | Readable form of the condition. |
| `status` | character varying(20) |  | Yes |  | Current status: Active or Disabled. Allowed: Active, Disabled. |
| `created_at` | date |  | Yes | `CURRENT_DATE` | Date the record was created. |
| `home_id` | integer | FK to home.home_id | Yes |  | Identifies the home. |
| `created_by` | integer | FK to app_user.user_id | Yes |  | User who created the record. |

Rules:

- `CHECK (((status)::text = ANY ((ARRAY['Active'::character varying, 'Disabled'::character varying])::text[])))`

## automation_trigger

What starts a rule (weak entity of AUTOMATION_RULE).

| Column | Type | Key | Required | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `rule_id` | integer | PK, FK to automation_rule.rule_id | Yes |  | Identifies the automation rule. |
| `trigger_id` | integer | PK | Yes |  | Trigger number within the rule (partial key). |
| `trigger_type` | text |  | Yes |  | Time, Energy or Device State. Allowed: Time, Energy, Device State. |
| `threshold_value` | numeric(20,6) |  | No |  | Limit that is compared. |
| `operator` | text |  | Yes |  | Comparison: greater than, less than or equal. Allowed: >, <, =. |
| `trigger_time` | time without time zone |  | No |  | Time of day for time triggers. |

Rules:

- `CHECK ((operator = ANY (ARRAY['>'::text, '<'::text, '='::text])))`
- `CHECK ((trigger_type = ANY (ARRAY['Time'::text, 'Energy'::text, 'Device State'::text])))`

## bill_plan

Tariff plan offered by a provider.

| Column | Type | Key | Required | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `bill_plan_id` | integer | PK | Yes | Generated | Identifies the bill plan. |
| `bill_plan_name` | text |  | Yes |  | Name of the plan. |
| `description` | text |  | No |  | Free-text description. |
| `effective_from` | date |  | Yes |  | First day the plan applies. |
| `effective_until` | date |  | No |  | Last day the plan applies; empty if open. |
| `billing_cycle` | text |  | Yes |  | How often bills are issued. |
| `provider_id` | integer | FK to utility_provider.provider_id | Yes |  | Identifies the utility provider. |

Rules:

- `CHECK ((effective_until >= effective_from))`

## bill_rate

Price per kWh in a plan, optionally limited to hours or usage.

| Column | Type | Key | Required | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `rate_id` | integer | PK | Yes | Generated | Identifies the bill rate. |
| `rate_type` | text |  | Yes |  | Fixed, Peak or Off-Peak. Allowed: Fixed, Peak, Off-Peak. |
| `price_per_kwh` | numeric(20,6) |  | Yes |  | Price of one kWh in EGP. |
| `minimum_usage` | numeric(20,6) |  | Yes |  | Usage in kWh from which the rate applies. |
| `maximum_usage` | numeric(20,6) |  | No |  | Usage in kWh up to which the rate applies. |
| `start_time` | time without time zone |  | No |  | Hour the rate starts; empty for all-day rates. |
| `end_time` | time without time zone |  | No |  | Hour the rate ends; empty for all-day rates. |
| `bill_plan_id` | integer | FK to bill_plan.bill_plan_id | Yes |  | Identifies the bill plan. |

Rules:

- `CHECK ((maximum_usage >= minimum_usage))`
- `CHECK (((start_time IS NULL) = (end_time IS NULL)))`
- `CHECK ((maximum_usage >= (0)::numeric))`
- `CHECK ((minimum_usage >= (0)::numeric))`
- `CHECK ((price_per_kwh >= (0)::numeric))`
- `CHECK ((rate_type = ANY (ARRAY['Fixed'::text, 'Peak'::text, 'Off-Peak'::text])))`

## billing_period

Period billed on an account (weak entity of UTILITY_ACCOUNT).

| Column | Type | Key | Required | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `utility_account_id` | integer | PK, FK to utility_account.utility_account_id | Yes |  | Identifies the utility account. |
| `period_id` | integer | PK | Yes |  | Period number within the account (partial key). |
| `start_date` | date |  | Yes |  | First day of the period. |
| `end_date` | date |  | Yes |  | Last day of the period. |
| `total_consumption` | numeric(20,6) |  | No |  | Energy used in the period, in kWh. |

Rules:

- `CHECK ((end_date >= start_date))`
- `CHECK ((total_consumption >= (0)::numeric))`

## der_telemetry

Energy produced, stored and exported at one moment (weak entity of INVERTER).

| Column | Type | Key | Required | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `inverter_id` | integer | PK, FK to inverter.inverter_id | Yes |  | Identifies the inverter. |
| `timestamp` | timestamp with time zone | PK | Yes |  | Time of measurement (partial key). |
| `energy_generated_kwh` | numeric(20,6) |  | Yes |  | Energy generated, in kWh. |
| `energy_stored_kwh` | numeric(20,6) |  | Yes |  | Energy stored, in kWh. |
| `energy_discharged_kwh` | numeric(20,6) |  | Yes |  | Energy taken from storage, in kWh. |
| `grid_feed_in_kwh` | numeric(20,6) |  | Yes |  | Energy exported to the grid, in kWh. |
| `source_id` | integer | FK to energy_source.source_id | No |  | Identifies the energy source. |
| `storage_id` | integer | FK to storage_unit.storage_id | No |  | Identifies the storage unit. |

Rules:

- `CHECK ((energy_discharged_kwh >= (0)::numeric))`
- `CHECK ((energy_generated_kwh >= (0)::numeric))`
- `CHECK ((energy_stored_kwh >= (0)::numeric))`
- `CHECK ((grid_feed_in_kwh >= (0)::numeric))`

## device

Smart device installed in a home.

| Column | Type | Key | Required | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `device_id` | integer | PK | Yes | Generated | Identifies the device. |
| `device_name` | text |  | Yes |  | Name shown for the device. |
| `serial_number` | character varying(100) | UQ | Yes |  | Manufacturer serial number; unique. |
| `manufacturer` | character varying(100) | FK to device_model.manufacturer | Yes |  | Maker of the device; with model identifies the device model. |
| `model` | character varying(100) | FK to device_model.model | Yes |  | Model name given by the manufacturer. |
| `installation_date` | date |  | Yes |  | Date of installation. |
| `status` | character varying(20) |  | Yes |  | Current status: Online, Offline or Faulty. Allowed: Online, Offline, Faulty. |
| `firmware_version` | character varying(80) |  | No |  | Firmware currently installed. |
| `room_id` | integer | FK to room.room_id | No |  | Identifies the room. |
| `home_id` | integer | FK to home.home_id | Yes |  | Identifies the home. |

Rules:

- `CHECK (((status)::text = ANY ((ARRAY['Online'::character varying, 'Offline'::character varying, 'Faulty'::character varying])::text[])))`

## device_command

Commands sent to a device (weak entity of DEVICE).

| Column | Type | Key | Required | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `device_id` | integer | PK, FK to device.device_id | Yes |  | Identifies the device. |
| `command_num` | integer | PK | Yes |  | Command number, unique within the device (partial key). |
| `command_type` | text |  | Yes |  | Turn ON, Turn OFF, Set Temperature or Set Brightness. |
| `command_value` | text |  | No |  | Value sent with the command. |
| `issued_at` | timestamp with time zone |  | Yes |  | Time the command was sent. |
| `executed_at` | timestamp with time zone |  | No |  | Time the device carried it out; empty if it failed. |
| `status` | character varying(20) |  | Yes |  | Current status: Pending, Successful or Failed. Allowed: Pending, Successful, Failed. |
| `issued_by` | integer | FK to app_user.user_id | No |  | User who sent the command; empty for automations. |

Rules:

- `CHECK ((executed_at >= issued_at))`
- `CHECK (((status)::text = ANY ((ARRAY['Pending'::character varying, 'Successful'::character varying, 'Failed'::character varying])::text[])))`

## device_connection

History of network connections (weak entity of DEVICE).

| Column | Type | Key | Required | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `device_id` | integer | PK, FK to device.device_id | Yes |  | Identifies the device. |
| `connection_num` | integer | PK | Yes |  | Connection number, unique within the device (partial key). |
| `connection_type` | text |  | Yes |  | Wi-Fi, Zigbee, Bluetooth or Ethernet. Allowed: Wi-Fi, Zigbee, Bluetooth, Ethernet. |
| `network_name` | text |  | Yes |  | Network the device joined. |
| `ip_address` | inet |  | No |  | IP address on that network. |
| `connected_at` | timestamp with time zone |  | Yes |  | Time the connection started. |
| `disconnected_at` | timestamp with time zone |  | No |  | Time the connection ended; empty while connected. |
| `status` | character varying(20) |  | Yes |  | Current status: Connected or Disconnected. Allowed: Connected, Disconnected. |

Rules:

- `CHECK ((disconnected_at >= connected_at))`
- `CHECK ((connection_type = ANY (ARRAY['Wi-Fi'::text, 'Zigbee'::text, 'Bluetooth'::text, 'Ethernet'::text])))`
- `CHECK (((status)::text = ANY ((ARRAY['Connected'::character varying, 'Disconnected'::character varying])::text[])))`

## device_maintenance

Repairs, inspections and replacements of a device.

| Column | Type | Key | Required | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `maintenance_id` | integer | PK | Yes | Generated | Identifies the maintenance job. |
| `maintenance_type` | text |  | Yes |  | Repair, Inspection or Replacement. Allowed: Repair, Inspection, Replacement. |
| `description` | text |  | No |  | Free-text description. |
| `scheduled_date` | date |  | Yes |  | Planned date. |
| `completed_date` | date |  | No |  | Date the work was finished. |
| `cost` | numeric(20,6) |  | Yes |  | Cost of the work in EGP. |
| `status` | character varying(20) |  | Yes |  | Current status: Scheduled or Completed. Allowed: Scheduled, Completed. |
| `device_id` | integer | FK to device.device_id | Yes |  | Identifies the device. |

Rules:

- `CHECK ((completed_date >= scheduled_date))`
- `CHECK ((cost >= (0)::numeric))`
- `CHECK ((maintenance_type = ANY (ARRAY['Repair'::text, 'Inspection'::text, 'Replacement'::text])))`
- `CHECK (((status)::text = ANY ((ARRAY['Scheduled'::character varying, 'Completed'::character varying])::text[])))`

## device_model

Manufacturer model with its type and rated power (3NF decomposition of DEVICE).

| Column | Type | Key | Required | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `manufacturer` | character varying(100) | PK | Yes |  | Maker of the device; with model identifies the device model. |
| `model` | character varying(100) | PK | Yes |  | Model name given by the manufacturer. |
| `device_type_id` | integer | FK to device_type.device_type_id | Yes |  | Identifies the device type. |
| `power_rating` | numeric(20,6) |  | Yes |  | Rated power in watts. |

Rules:

- `CHECK ((power_rating >= (0)::numeric))`

## device_state

History of device states (weak entity of DEVICE).

| Column | Type | Key | Required | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `device_id` | integer | PK, FK to device.device_id | Yes |  | Identifies the device. |
| `state_id` | integer | PK | Yes |  | State number, unique within the device (partial key). |
| `state_time` | timestamp with time zone |  | Yes |  | Time the state was recorded. |
| `power_state` | text |  | Yes |  | ON or OFF. Allowed: ON, OFF. |
| `current_value` | numeric(20,6) |  | No |  | Load in watts when the state was recorded. |
| `temperature` | numeric(20,6) |  | No |  | Temperature in °C, if the device has one. |
| `brightness` | numeric(20,6) |  | No |  | Brightness from 0 to 100 percent, if the device has one. |
| `mode` | text |  | No |  | Operating mode of the device. |

Rules:

- `CHECK (((brightness >= (0)::numeric) AND (brightness <= (100)::numeric)))`
- `CHECK ((power_state = ANY (ARRAY['ON'::text, 'OFF'::text])))`

## device_threshold

Thresholds applied to each device (M:N relationship "uses_threshold").

| Column | Type | Key | Required | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `device_id` | integer | PK, FK to device.device_id | Yes |  | Identifies the device. |
| `threshold_id` | integer | PK, FK to alert_threshold.threshold_id | Yes |  | Identifies the alert threshold. |

## device_type

Category of device and what it supports.

| Column | Type | Key | Required | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `device_type_id` | integer | PK | Yes | Generated | Identifies the device type. |
| `type_name` | text | UQ | Yes |  | Name of the device category; unique. |
| `description` | text |  | No |  | Free-text description. |
| `energy_monitoring_supported` | boolean |  | Yes |  | Whether the type reports energy use. |
| `controllable` | boolean |  | Yes |  | Whether the type accepts commands. |

## energy_bill

Bill of one billing period (weak entity of BILLING_PERIOD).

| Column | Type | Key | Required | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `utility_account_id` | integer | PK, FK to billing_period.utility_account_id | Yes |  | Identifies the utility account. |
| `period_id` | integer | PK, FK to billing_period.period_id | Yes |  | Period number within the account (partial key). |
| `energy_cost` | numeric(20,6) |  | Yes |  | Cost of the energy in EGP. |
| `tax_amount` | numeric(20,6) |  | Yes |  | Tax in EGP. |
| `fixed_charge` | numeric(20,6) |  | Yes |  | Fixed charge in EGP. |
| `due_date` | date |  | Yes |  | Date payment is due. |
| `status` | character varying(20) |  | Yes |  | Current status: Paid or Unpaid. Allowed: Paid, Unpaid. |
| `bill_plan_id` | integer | FK to bill_plan.bill_plan_id | Yes |  | Identifies the bill plan. |

Rules:

- `CHECK ((energy_cost >= (0)::numeric))`
- `CHECK ((fixed_charge >= (0)::numeric))`
- `CHECK (((status)::text = ANY ((ARRAY['Paid'::character varying, 'Unpaid'::character varying])::text[])))`
- `CHECK ((tax_amount >= (0)::numeric))`

## energy_meter

Meter that measures the consumption of a home.

| Column | Type | Key | Required | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `meter_id` | integer | PK | Yes | Generated | Identifies the meter. |
| `meter_number` | character varying(100) | UQ | Yes |  | Number printed on the meter; unique. |
| `meter_type` | text |  | Yes |  | Smart or Traditional. Allowed: Smart, Traditional. |
| `installation_date` | date |  | Yes |  | Date of installation. |
| `status` | character varying(20) |  | Yes |  | Current status: Active or Inactive. Allowed: Active, Inactive. |
| `home_id` | integer | FK to home.home_id | Yes |  | Identifies the home. |

Rules:

- `CHECK ((meter_type = ANY (ARRAY['Smart'::text, 'Traditional'::text])))`
- `CHECK (((status)::text = ANY ((ARRAY['Active'::character varying, 'Inactive'::character varying])::text[])))`

## energy_reading

Energy measurement of a device at one moment (weak entity of DEVICE).

| Column | Type | Key | Required | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `device_id` | integer | PK, FK to device.device_id | Yes |  | Identifies the device. |
| `reading_timestamp` | timestamp with time zone | PK | Yes |  | Time of measurement (partial key). |
| `energy_consumed_kwh` | numeric(20,6) |  | Yes |  | Energy used since the previous reading, in kWh. |
| `power_watts` | numeric(20,6) |  | Yes |  | Power at the time of reading, in watts. |
| `voltage` | numeric(20,6) |  | Yes |  | Voltage in volts. |
| `current_ampere` | numeric(20,6) |  | Yes |  | Current in amperes. |
| `reading_source` | text |  | Yes |  | Sensor, Device or Meter. Allowed: Sensor, Device, Meter. |

Rules:

- `CHECK ((current_ampere >= (0)::numeric))`
- `CHECK ((energy_consumed_kwh >= (0)::numeric))`
- `CHECK ((power_watts >= (0)::numeric))`
- `CHECK ((reading_source = ANY (ARRAY['Sensor'::text, 'Device'::text, 'Meter'::text])))`
- `CHECK ((voltage >= (0)::numeric))`

## energy_source

Local generation such as a solar array.

| Column | Type | Key | Required | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `source_id` | integer | PK | Yes | Generated | Identifies the energy source. |
| `source_type` | text |  | Yes |  | Solar, Wind or Generator. Allowed: Solar, Wind, Generator. |
| `capacity_kwp` | numeric(20,6) |  | Yes |  | Peak generation capacity in kWp. |
| `azimuth_angle` | numeric(20,6) |  | No |  | Compass direction of the panel, in degrees. |
| `tilt_angle` | numeric(20,6) |  | No |  | Panel angle to the ground, in degrees. |
| `installation_date` | date |  | Yes |  | Date of installation. |
| `status` | character varying(20) |  | Yes |  | Current status: Active or Inactive. |
| `home_id` | integer | FK to home.home_id | Yes |  | Identifies the home. |

Rules:

- `CHECK (((azimuth_angle >= (0)::numeric) AND (azimuth_angle <= (360)::numeric)))`
- `CHECK ((capacity_kwp >= (0)::numeric))`
- `CHECK ((source_type = ANY (ARRAY['Solar'::text, 'Wind'::text, 'Generator'::text])))`
- `CHECK (((tilt_angle >= (0)::numeric) AND (tilt_angle <= (90)::numeric)))`

## energy_usage_session

Period of continuous device use (weak entity of DEVICE).

| Column | Type | Key | Required | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `device_id` | integer | PK, FK to device.device_id | Yes |  | Identifies the device. |
| `start_time` | timestamp with time zone | PK | Yes |  | Time the session started (partial key). |
| `end_time` | timestamp with time zone |  | No |  | Time the session ended; empty while running. |
| `energy_consumed` | numeric(20,6) |  | Yes |  | Energy used in the session, in kWh. |
| `estimated_cost` | numeric(20,6) |  | Yes |  | Estimated cost of the session in EGP. |

Rules:

- `CHECK ((end_time >= start_time))`
- `CHECK ((energy_consumed >= (0)::numeric))`
- `CHECK ((estimated_cost >= (0)::numeric))`

## firmware

Firmware release.

| Column | Type | Key | Required | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `firmware_id` | integer | PK | Yes | Generated | Identifies the firmware release. |
| `version_number` | character varying(80) |  | Yes |  | Version of the release. |
| `release_date` | date |  | Yes |  | Date of the release. |
| `download_location` | text |  | Yes |  | Address of the firmware file. |
| `is_latest` | boolean |  | Yes |  | Whether this is the newest release. |

## firmware_compatibility

Device types each firmware supports.

| Column | Type | Key | Required | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `firmware_id` | integer | PK, FK to firmware.firmware_id | Yes |  | Identifies the firmware release. |
| `device_type_id` | integer | PK, FK to device_type.device_type_id | Yes |  | Identifies the device type. |

## firmware_update

Attempts to install a firmware on a device (weak entity).

| Column | Type | Key | Required | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `firmware_id` | integer | PK, FK to firmware.firmware_id | Yes |  | Identifies the firmware release. |
| `device_id` | integer | PK, FK to device.device_id | Yes |  | Identifies the device. |
| `update_num` | integer | PK | Yes |  | Attempt number for this firmware and device (partial key). |
| `started_at` | timestamp with time zone |  | Yes |  | Time the update started. |
| `completed_at` | timestamp with time zone |  | No |  | Time the update finished. |
| `status` | character varying(20) |  | Yes |  | Current status: Pending, Successful or Failed. Allowed: Pending, Successful, Failed. |
| `initiated_by` | integer | FK to app_user.user_id | No |  | User who started the update. |

Rules:

- `CHECK ((completed_at >= started_at))`
- `CHECK (((status)::text = ANY ((ARRAY['Pending'::character varying, 'Successful'::character varying, 'Failed'::character varying])::text[])))`

## floor

Floor of a home.

| Column | Type | Key | Required | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `floor_id` | integer | PK | Yes | Generated | Identifies the floor. |
| `floor_name` | text |  | Yes |  | Name of the floor. |
| `floor_number` | integer |  | Yes |  | Level, where 0 is the ground floor. |
| `description` | text |  | No |  | Free-text description. |
| `home_id` | integer | FK to home.home_id | Yes |  | Identifies the home. |

## home

Residence or commercial property managed by the system.

| Column | Type | Key | Required | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `home_id` | integer | PK | Yes | Generated | Identifies the home. |
| `home_name` | text |  | Yes |  | Name shown for the home. |
| `address` | text |  | Yes |  | Street address. |
| `country` | character varying(100) | FK to postal_area.country | Yes |  | Country name; with postal_code identifies the postal area. |
| `postal_code` | character varying(20) | FK to postal_area.postal_code | Yes |  | Postal code within the country. |
| `home_type` | text |  | Yes |  | Residential or Commercial. Allowed: Residential, Commercial. |
| `created_at` | date |  | Yes | `CURRENT_DATE` | Date the record was created. |
| `status` | character varying(20) |  | Yes |  | Current status: Active or Inactive. Allowed: Active, Inactive. |

Rules:

- `CHECK ((home_type = ANY (ARRAY['Residential'::text, 'Commercial'::text])))`
- `CHECK (((status)::text = ANY ((ARRAY['Active'::character varying, 'Inactive'::character varying])::text[])))`

## inverter

Device that converts generated DC power to AC.

| Column | Type | Key | Required | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `inverter_id` | integer | PK | Yes | Generated | Identifies the inverter. |
| `rated_ac_output_kw` | numeric(20,6) |  | Yes |  | Maximum AC output in kW. |
| `efficiency_rating` | numeric(20,6) |  | Yes |  | DC to AC efficiency in percent. |
| `grid_tied_status` | text |  | Yes |  | Grid-Tied, Off-Grid or Hybrid. Allowed: Grid-Tied, Off-Grid, Hybrid. |
| `current_mode` | text |  | Yes |  | Exporting, Self-Consumption or Charging Battery. Allowed: Exporting, Self-Consumption, Charging Battery. |
| `device_id` | integer | UQ, FK to device.device_id | Yes |  | Identifies the device. |

Rules:

- `CHECK ((current_mode = ANY (ARRAY['Exporting'::text, 'Self-Consumption'::text, 'Charging Battery'::text])))`
- `CHECK (((efficiency_rating >= (0)::numeric) AND (efficiency_rating <= (100)::numeric)))`
- `CHECK ((grid_tied_status = ANY (ARRAY['Grid-Tied'::text, 'Off-Grid'::text, 'Hybrid'::text])))`
- `CHECK ((rated_ac_output_kw >= (0)::numeric))`

## inverter_source

Energy sources that feed each inverter.

| Column | Type | Key | Required | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `source_id` | integer | PK, FK to energy_source.source_id | Yes |  | Identifies the energy source. |
| `inverter_id` | integer | PK, FK to inverter.inverter_id | Yes |  | Identifies the inverter. |

## meter_reading

Counter value of a meter at one moment (weak entity of ENERGY_METER).

| Column | Type | Key | Required | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `meter_id` | integer | PK, FK to energy_meter.meter_id | Yes |  | Identifies the meter. |
| `reading_timestamp` | timestamp with time zone | PK | Yes |  | Time of measurement (partial key). |
| `total_energy_kwh` | numeric(20,6) |  | Yes |  | Counter value in kWh. |
| `peak_demand_kw` | numeric(20,6) |  | Yes |  | Highest demand in kW. |

Rules:

- `CHECK ((peak_demand_kw >= (0)::numeric))`
- `CHECK ((total_energy_kwh >= (0)::numeric))`

## notification

Message sent to a user about an alert.

| Column | Type | Key | Required | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `notification_id` | integer | PK | Yes | Generated | Identifies the notification. |
| `notification_type` | text |  | Yes |  | Email, App or SMS. Allowed: Email, App, SMS. |
| `sent_at` | timestamp with time zone |  | Yes |  | Time it was sent. |
| `read_at` | timestamp with time zone |  | No |  | Time it was read. |
| `status` | character varying(20) |  | Yes |  | Current status: Sent, Failed or Read. Allowed: Sent, Failed, Read. |
| `alert_id` | integer | FK to alert.alert_id | Yes |  | Identifies the alert. |
| `user_id` | integer | FK to app_user.user_id | Yes |  | Identifies the user. |

Rules:

- `CHECK ((read_at >= sent_at))`
- `CHECK ((notification_type = ANY (ARRAY['Email'::text, 'App'::text, 'SMS'::text])))`
- `CHECK (((status)::text = ANY ((ARRAY['Sent'::character varying, 'Failed'::character varying, 'Read'::character varying])::text[])))`

## payment

Payment made for a bill (weak entity of ENERGY_BILL).

| Column | Type | Key | Required | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `utility_account_id` | integer | PK, FK to energy_bill.utility_account_id | Yes |  | Identifies the utility account. |
| `period_id` | integer | PK, FK to energy_bill.period_id | Yes |  | Period number within the account (partial key). |
| `payment_id` | integer | PK | Yes |  | Payment number within the bill (partial key). |
| `payment_date` | date |  | Yes |  | Date of the payment. |
| `amount` | numeric(20,6) |  | Yes |  | Amount paid in EGP. |
| `payment_method` | text |  | Yes |  | Cash, Card or Bank. |
| `transaction_reference` | character varying(150) | UQ | Yes |  | Reference of the transaction; unique. |
| `status` | character varying(20) |  | Yes |  | Current status: Successful or Failed. Allowed: Successful, Failed. |

Rules:

- `CHECK ((amount >= (0)::numeric))`
- `CHECK (((status)::text = ANY ((ARRAY['Successful'::character varying, 'Failed'::character varying])::text[])))`

## permission

Single action that can be allowed, identified by a code such as device:control.

| Column | Type | Key | Required | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `permission_id` | integer | PK | Yes | Generated | Identifies the permission. |
| `permission_code` | character varying(100) | UQ | Yes |  | Code checked by the system, for example device:control. |
| `resource_type` | character varying(30) |  | Yes |  | What the permission applies to. Allowed: Device, Room, Automation, Billing. |
| `risk_level` | character varying(20) |  | Yes |  | How sensitive the permission is. Allowed: Low, Medium, High, Critical. |
| `description` | text |  | No |  | Free-text description. |

Rules:

- `CHECK (((resource_type)::text = ANY ((ARRAY['Device'::character varying, 'Room'::character varying, 'Automation'::character varying, 'Billing'::character varying])::text[])))`
- `CHECK (((risk_level)::text = ANY ((ARRAY['Low'::character varying, 'Medium'::character varying, 'High'::character varying, 'Critical'::character varying])::text[])))`

## postal_area

City of each country and postal code; removes a transitive dependency from HOME.

| Column | Type | Key | Required | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `country` | character varying(100) | PK | Yes |  | Country name; with postal_code identifies the postal area. |
| `postal_code` | character varying(20) | PK | Yes |  | Postal code within the country. |
| `city` | text |  | Yes |  | City of the postal area. |

## role

Named set of permissions a member holds in a home.

| Column | Type | Key | Required | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `role_id` | integer | PK | Yes | Generated | Identifies the role. |
| `role_name` | character varying(100) | UQ | Yes |  | Home Owner, Resident, Guest or Child. |
| `description` | text |  | No |  | Free-text description. |
| `is_system_role` | boolean |  | Yes | `false` | True for roles defined by the system. |

## role_permission

Which permissions each role gives (M:N relationship "gives").

| Column | Type | Key | Required | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `role_id` | integer | PK, FK to role.role_id | Yes |  | Identifies the role. |
| `permission_id` | integer | PK, FK to permission.permission_id | Yes |  | Identifies the permission. |

## room

Room on a floor.

| Column | Type | Key | Required | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `room_id` | integer | PK | Yes | Generated | Identifies the room. |
| `room_name` | text |  | Yes |  | Name of the room. |
| `room_type` | text |  | Yes |  | Use of the room, for example Kitchen. |
| `description` | text |  | No |  | Free-text description. |
| `status` | character varying(20) |  | Yes |  | Current status: Active or Inactive. Allowed: Active, Inactive. |
| `floor_id` | integer | FK to floor.floor_id | Yes |  | Identifies the floor. |

Rules:

- `CHECK (((status)::text = ANY ((ARRAY['Active'::character varying, 'Inactive'::character varying])::text[])))`

## scene

Named group of device actions run together.

| Column | Type | Key | Required | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `scene_id` | integer | PK | Yes | Generated | Identifies the scene. |
| `scene_name` | text |  | Yes |  | Name of the scene. |
| `description` | text |  | No |  | Free-text description. |
| `status` | character varying(20) |  | Yes |  | Current status: Active or Disabled. Allowed: Active, Disabled. |
| `created_at` | date |  | Yes | `CURRENT_DATE` | Date the record was created. |
| `home_id` | integer | FK to home.home_id | Yes |  | Identifies the home. |
| `created_by` | integer | FK to app_user.user_id | Yes |  | User who created the record. |

Rules:

- `CHECK (((status)::text = ANY ((ARRAY['Active'::character varying, 'Disabled'::character varying])::text[])))`

## scene_action

One device action in a scene (weak entity of SCENE).

| Column | Type | Key | Required | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `scene_id` | integer | PK, FK to scene.scene_id | Yes |  | Identifies the scene. |
| `scene_action_id` | integer | PK | Yes |  | Action number within the scene (partial key). |
| `action_type` | text |  | Yes |  | Kind of action performed. Allowed: ON, OFF, SET. |
| `action_value` | text |  | No |  | Value to set, for example 25. |
| `execution_order` | integer |  | Yes |  | Position in the sequence, starting at 1. |
| `device_id` | integer | FK to device.device_id | Yes |  | Identifies the device. |

Rules:

- `CHECK ((action_type = ANY (ARRAY['ON'::text, 'OFF'::text, 'SET'::text])))`
- `CHECK ((execution_order > 0))`

## schedule

Time at which scenes run.

| Column | Type | Key | Required | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `schedule_id` | integer | PK | Yes | Generated | Identifies the schedule. |
| `schedule_name` | text |  | Yes |  | Name of the schedule. |
| `start_time` | time without time zone |  | Yes |  | Time of day it starts. |
| `end_time` | time without time zone |  | Yes |  | Time of day it ends. |
| `recurrence_type` | text |  | Yes |  | Daily, Weekly or Monthly. Allowed: Daily, Weekly, Monthly. |
| `status` | character varying(20) |  | Yes |  | Current status: Active or Disabled. Allowed: Active, Disabled. |
| `home_id` | integer | FK to home.home_id | Yes |  | Identifies the home. |
| `created_by` | integer | FK to app_user.user_id | Yes |  | User who created the record. |

Rules:

- `CHECK ((recurrence_type = ANY (ARRAY['Daily'::text, 'Weekly'::text, 'Monthly'::text])))`
- `CHECK (((status)::text = ANY ((ARRAY['Active'::character varying, 'Disabled'::character varying])::text[])))`

## schedule_day

Days a schedule runs on (multivalued attribute days_of_week).

| Column | Type | Key | Required | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `schedule_id` | integer | PK, FK to schedule.schedule_id | Yes |  | Identifies the schedule. |
| `day_of_week` | character varying(10) | PK | Yes |  | Day the schedule runs. Allowed: Monday, Tuesday, Wednesday, Thursday, Friday, Saturday, Sunday. |

Rules:

- `CHECK (((day_of_week)::text = ANY ((ARRAY['Monday'::character varying, 'Tuesday'::character varying, 'Wednesday'::character varying, 'Thursday'::character varying, 'Friday'::character varying, 'Saturday'::character varying, 'Sunday'::character varying])::text[])))`

## schedule_scene

Scenes controlled by each schedule (M:N relationship "controls").

| Column | Type | Key | Required | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `schedule_id` | integer | PK, FK to schedule.schedule_id | Yes |  | Identifies the schedule. |
| `scene_id` | integer | PK, FK to scene.scene_id | Yes |  | Identifies the scene. |

## source_storage

Storage units supplied by each energy source.

| Column | Type | Key | Required | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `source_id` | integer | PK, FK to energy_source.source_id | Yes |  | Identifies the energy source. |
| `storage_id` | integer | PK, FK to storage_unit.storage_id | Yes |  | Identifies the storage unit. |

## storage_unit

Battery connected to an inverter.

| Column | Type | Key | Required | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `storage_id` | integer | PK | Yes | Generated | Identifies the storage unit. |
| `usable_capacity_kwh` | numeric(20,6) |  | Yes |  | Usable capacity in kWh. |
| `max_charge_rate_kw` | numeric(20,6) |  | Yes |  | Maximum charging power in kW. |
| `max_discharge_rate_kw` | numeric(20,6) |  | Yes |  | Maximum discharging power in kW. |
| `current_soc_percentage` | numeric(20,6) |  | Yes |  | State of charge in percent. |
| `health_status` | text |  | Yes |  | Condition of the battery. |
| `device_id` | integer | UQ, FK to device.device_id | Yes |  | Identifies the device. |
| `inverter_id` | integer | FK to inverter.inverter_id | Yes |  | Identifies the inverter. |

Rules:

- `CHECK (((current_soc_percentage >= (0)::numeric) AND (current_soc_percentage <= (100)::numeric)))`
- `CHECK ((max_charge_rate_kw >= (0)::numeric))`
- `CHECK ((max_discharge_rate_kw >= (0)::numeric))`
- `CHECK ((usable_capacity_kwh >= (0)::numeric))`

## system_event

Login, device failure or security event of a home.

| Column | Type | Key | Required | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `event_id` | integer | PK | Yes | Generated | Identifies the system event. |
| `event_type` | text |  | Yes |  | Login, Device Failure or Security. |
| `event_time` | timestamp with time zone |  | Yes |  | Time of the event. |
| `description` | text |  | No |  | Free-text description. |
| `severity` | text |  | Yes |  | Low, Medium, High or Critical. Allowed: Low, Medium, High, Critical. |
| `status` | character varying(20) |  | Yes |  | Current status: Open or Resolved. Allowed: Open, Resolved. |
| `home_id` | integer | FK to home.home_id | Yes |  | Identifies the home. |
| `device_id` | integer | FK to device.device_id | No |  | Identifies the device. |

Rules:

- `CHECK ((severity = ANY (ARRAY['Low'::text, 'Medium'::text, 'High'::text, 'Critical'::text])))`
- `CHECK (((status)::text = ANY ((ARRAY['Open'::character varying, 'Resolved'::character varying])::text[])))`

## user_role

Membership: the one role a user holds in a home (ternary relationship "is_assigned").

| Column | Type | Key | Required | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `user_id` | integer | PK, FK to app_user.user_id | Yes |  | Identifies the user. |
| `home_id` | integer | PK, FK to home.home_id | Yes |  | Identifies the home. |
| `role_id` | integer | FK to role.role_id | Yes |  | Identifies the role. |
| `status` | character varying(20) |  | Yes |  | Current status: Active or Revoked. Allowed: Active, Revoked. |
| `valid_from` | date |  | Yes |  | First day the access applies. |
| `valid_until` | date |  | No |  | Last day the access applies; empty means no end. |

Rules:

- `CHECK ((valid_until >= valid_from))`
- `CHECK (((status)::text = ANY ((ARRAY['Active'::character varying, 'Revoked'::character varying])::text[])))`

## utility_account

Contract between a home and a provider.

| Column | Type | Key | Required | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `utility_account_id` | integer | PK | Yes | Generated | Identifies the utility account. |
| `account_number` | character varying(100) |  | Yes |  | Account number given by the provider. |
| `contract_start` | date |  | Yes |  | First day of the contract. |
| `contract_end` | date |  | No |  | Last day of the contract; empty if open. |
| `status` | character varying(20) |  | Yes |  | Current status: Active or Inactive. Allowed: Active, Inactive. |
| `provider_id` | integer | FK to utility_provider.provider_id | Yes |  | Identifies the utility provider. |
| `home_id` | integer | FK to home.home_id | Yes |  | Identifies the home. |

Rules:

- `CHECK ((contract_end >= contract_start))`
- `CHECK (((status)::text = ANY ((ARRAY['Active'::character varying, 'Inactive'::character varying])::text[])))`

## utility_provider

Company that supplies electricity.

| Column | Type | Key | Required | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `provider_id` | integer | PK | Yes | Generated | Identifies the utility provider. |
| `provider_name` | text |  | Yes |  | Name of the company. |
| `phone` | character varying(32) |  | No |  | Contact phone number. |
| `website` | text |  | No |  | Website address. |
| `address` | text |  | No |  | Office address. |

## zone

Named group of rooms in one home.

| Column | Type | Key | Required | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `zone_id` | integer | PK | Yes | Generated | Identifies the zone. |
| `zone_name` | text |  | Yes |  | Name of the zone. |
| `description` | text |  | No |  | Free-text description. |
| `home_id` | integer | FK to home.home_id | Yes |  | Identifies the home. |

## zone_room

Rooms included in each zone (M:N relationship "includes").

| Column | Type | Key | Required | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `zone_id` | integer | PK, FK to zone.zone_id | Yes |  | Identifies the zone. |
| `room_id` | integer | PK, FK to room.room_id | Yes |  | Identifies the room. |

## Security schema

Sign-in tables added by [07_authentication_access_control.sql](07_authentication_access_control.sql). They exist only in the application database and are not part of the ERD.

### security.login_attempt

Failed attempt counters used for the 5-minute lockout.

| Column | Type | Required | Description |
| --- | --- | --- | --- |
| `attempt_key` | text | Yes | Account the attempts are counted for. |
| `attempts` | integer | Yes | Attempts in the current period. |
| `reset_at` | timestamp with time zone | Yes | Time the count starts again. |

### security.mfa_last_step

Last accepted two-step code interval per user, so a code works only once.

| Column | Type | Required | Description |
| --- | --- | --- | --- |
| `user_id` | integer | Yes | User with two-step verification. |
| `last_step` | bigint | Yes | Last accepted 30-second code interval. |

### security.session

Signed-in browsers. Only a SHA-256 hash of each cookie token is stored.

| Column | Type | Required | Description |
| --- | --- | --- | --- |
| `token_hash` | bytea | Yes | SHA-256 hash of the session cookie. |
| `user_id` | integer | Yes | Signed-in user. |
| `stage` | character varying(4) | Yes | full after sign-in; mfa while waiting for the two-step code. |
| `created_at` | timestamp with time zone | Yes | Time of sign-in. |
| `expires_at` | timestamp with time zone | Yes | Time the session stops working. |
