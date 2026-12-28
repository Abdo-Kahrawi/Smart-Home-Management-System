-- SHEMS data dictionary: a description for every table and column.
-- PostgreSQL stores these with COMMENT ON. The app's Data dictionary page and
-- DATA_DICTIONARY.md are both generated from them. Safe to run more than once.

BEGIN;

COMMENT ON TABLE public.access_grant IS 'Time-limited access of a user to a home, zone or room.';
COMMENT ON COLUMN public.access_grant.access_grant_id IS 'Identifies the access grant.';
COMMENT ON COLUMN public.access_grant.valid_from IS 'First day the access applies.';
COMMENT ON COLUMN public.access_grant.valid_until IS 'Last day the access applies; empty means no end.';
COMMENT ON COLUMN public.access_grant.status IS 'Current status: Active, Expired or Revoked.';
COMMENT ON COLUMN public.access_grant.user_id IS 'Identifies the user.';
COMMENT ON COLUMN public.access_grant.home_id IS 'Identifies the home.';
COMMENT ON COLUMN public.access_grant.room_id IS 'Identifies the room.';
COMMENT ON COLUMN public.access_grant.zone_id IS 'Identifies the zone.';

COMMENT ON TABLE public.action_trigger IS 'Which trigger starts which action (M:N relationship "triggers").';
COMMENT ON COLUMN public.action_trigger.rule_id IS 'Identifies the automation rule.';
COMMENT ON COLUMN public.action_trigger.trigger_id IS 'Trigger number within the rule (partial key).';
COMMENT ON COLUMN public.action_trigger.action_num IS 'Action number within the rule (partial key).';

COMMENT ON TABLE public.alert IS 'Warning raised when a threshold is crossed or a device fails.';
COMMENT ON COLUMN public.alert.alert_id IS 'Identifies the alert.';
COMMENT ON COLUMN public.alert.alert_type IS 'High Consumption or Device Failure.';
COMMENT ON COLUMN public.alert.message IS 'Text shown to the user.';
COMMENT ON COLUMN public.alert.generated_at IS 'Time the alert was raised.';
COMMENT ON COLUMN public.alert.severity IS 'Low, Medium, High or Critical.';
COMMENT ON COLUMN public.alert.status IS 'Current status: New, Read or Resolved.';
COMMENT ON COLUMN public.alert.threshold_id IS 'Identifies the alert threshold.';
COMMENT ON COLUMN public.alert.device_id IS 'Identifies the device.';

COMMENT ON TABLE public.alert_threshold IS 'Consumption limit that raises alerts.';
COMMENT ON COLUMN public.alert_threshold.threshold_id IS 'Identifies the alert threshold.';
COMMENT ON COLUMN public.alert_threshold.threshold_type IS 'Daily, Monthly or Instant.';
COMMENT ON COLUMN public.alert_threshold.threshold_value IS 'Limit that is compared.';
COMMENT ON COLUMN public.alert_threshold.unit IS 'Unit of the threshold: kWh or W.';
COMMENT ON COLUMN public.alert_threshold.status IS 'Current status: Active or Disabled.';
COMMENT ON COLUMN public.alert_threshold.home_id IS 'Identifies the home.';

COMMENT ON TABLE public.app_user IS 'People who can sign in (ERD entity USER; renamed because USER is an SQL keyword).';
COMMENT ON COLUMN public.app_user.user_id IS 'Identifies the user.';
COMMENT ON COLUMN public.app_user.first_name IS 'Given name.';
COMMENT ON COLUMN public.app_user.last_name IS 'Family name.';
COMMENT ON COLUMN public.app_user.email IS 'Email used to sign in; unique.';
COMMENT ON COLUMN public.app_user.birthdate IS 'Date of birth; age is derived from it.';
COMMENT ON COLUMN public.app_user.phone_number IS 'Contact phone number.';
COMMENT ON COLUMN public.app_user.gender IS 'Male or Female.';
COMMENT ON COLUMN public.app_user.password_hash IS 'Salted scrypt hash of the password, never the password itself.';
COMMENT ON COLUMN public.app_user.mfa_method IS 'Second sign-in step: None or TOTP (authenticator app).';
COMMENT ON COLUMN public.app_user.status IS 'Current status: Active or Suspended.';
COMMENT ON COLUMN public.app_user.created_at IS 'Date the record was created.';
COMMENT ON COLUMN public.app_user.last_login IS 'Time of the last successful sign-in.';

COMMENT ON TABLE public.audit_log IS 'Record of actions by users, devices, automations and the system.';
COMMENT ON COLUMN public.audit_log.log_id IS 'Identifies the audit entry.';
COMMENT ON COLUMN public.audit_log.timestamp IS 'Time of the action.';
COMMENT ON COLUMN public.audit_log.actor_type IS 'User, Device, Automation or System.';
COMMENT ON COLUMN public.audit_log.action_type IS 'Kind of action performed.';
COMMENT ON COLUMN public.audit_log.old_value IS 'Value before the action.';
COMMENT ON COLUMN public.audit_log.new_value IS 'Value after the action.';
COMMENT ON COLUMN public.audit_log.status IS 'Current status: Success or Failure.';
COMMENT ON COLUMN public.audit_log.home_id IS 'Identifies the home.';
COMMENT ON COLUMN public.audit_log.device_id IS 'Identifies the device.';
COMMENT ON COLUMN public.audit_log.actor_id IS 'User who acted; empty for other actors.';

COMMENT ON TABLE public.automation_action IS 'Device action performed by a rule (weak entity of AUTOMATION_RULE).';
COMMENT ON COLUMN public.automation_action.rule_id IS 'Identifies the automation rule.';
COMMENT ON COLUMN public.automation_action.action_num IS 'Action number within the rule (partial key).';
COMMENT ON COLUMN public.automation_action.action_type IS 'Kind of action performed.';
COMMENT ON COLUMN public.automation_action.action_value IS 'Value to set, for example 25.';
COMMENT ON COLUMN public.automation_action.execution_order IS 'Position in the sequence, starting at 1.';
COMMENT ON COLUMN public.automation_action.device_id IS 'Identifies the device.';

COMMENT ON TABLE public.automation_rule IS 'Rule that controls devices when a condition is met.';
COMMENT ON COLUMN public.automation_rule.rule_id IS 'Identifies the automation rule.';
COMMENT ON COLUMN public.automation_rule.automation_name IS 'Name of the rule.';
COMMENT ON COLUMN public.automation_rule.description IS 'Free-text description.';
COMMENT ON COLUMN public.automation_rule.condition IS 'Readable form of the condition.';
COMMENT ON COLUMN public.automation_rule.status IS 'Current status: Active or Disabled.';
COMMENT ON COLUMN public.automation_rule.created_at IS 'Date the record was created.';
COMMENT ON COLUMN public.automation_rule.home_id IS 'Identifies the home.';
COMMENT ON COLUMN public.automation_rule.created_by IS 'User who created the record.';

COMMENT ON TABLE public.automation_trigger IS 'What starts a rule (weak entity of AUTOMATION_RULE).';
COMMENT ON COLUMN public.automation_trigger.rule_id IS 'Identifies the automation rule.';
COMMENT ON COLUMN public.automation_trigger.trigger_id IS 'Trigger number within the rule (partial key).';
COMMENT ON COLUMN public.automation_trigger.trigger_type IS 'Time, Energy or Device State.';
COMMENT ON COLUMN public.automation_trigger.threshold_value IS 'Limit that is compared.';
COMMENT ON COLUMN public.automation_trigger.operator IS 'Comparison: greater than, less than or equal.';
COMMENT ON COLUMN public.automation_trigger.trigger_time IS 'Time of day for time triggers.';

COMMENT ON TABLE public.bill_plan IS 'Tariff plan offered by a provider.';
COMMENT ON COLUMN public.bill_plan.bill_plan_id IS 'Identifies the bill plan.';
COMMENT ON COLUMN public.bill_plan.bill_plan_name IS 'Name of the plan.';
COMMENT ON COLUMN public.bill_plan.description IS 'Free-text description.';
COMMENT ON COLUMN public.bill_plan.effective_from IS 'First day the plan applies.';
COMMENT ON COLUMN public.bill_plan.effective_until IS 'Last day the plan applies; empty if open.';
COMMENT ON COLUMN public.bill_plan.billing_cycle IS 'How often bills are issued.';
COMMENT ON COLUMN public.bill_plan.provider_id IS 'Identifies the utility provider.';

COMMENT ON TABLE public.bill_rate IS 'Price per kWh in a plan, optionally limited to hours or usage.';
COMMENT ON COLUMN public.bill_rate.rate_id IS 'Identifies the bill rate.';
COMMENT ON COLUMN public.bill_rate.rate_type IS 'Fixed, Peak or Off-Peak.';
COMMENT ON COLUMN public.bill_rate.price_per_kwh IS 'Price of one kWh in EGP.';
COMMENT ON COLUMN public.bill_rate.minimum_usage IS 'Usage in kWh from which the rate applies.';
COMMENT ON COLUMN public.bill_rate.maximum_usage IS 'Usage in kWh up to which the rate applies.';
COMMENT ON COLUMN public.bill_rate.start_time IS 'Hour the rate starts; empty for all-day rates.';
COMMENT ON COLUMN public.bill_rate.end_time IS 'Hour the rate ends; empty for all-day rates.';
COMMENT ON COLUMN public.bill_rate.bill_plan_id IS 'Identifies the bill plan.';

COMMENT ON TABLE public.billing_period IS 'Period billed on an account (weak entity of UTILITY_ACCOUNT).';
COMMENT ON COLUMN public.billing_period.utility_account_id IS 'Identifies the utility account.';
COMMENT ON COLUMN public.billing_period.period_id IS 'Period number within the account (partial key).';
COMMENT ON COLUMN public.billing_period.start_date IS 'First day of the period.';
COMMENT ON COLUMN public.billing_period.end_date IS 'Last day of the period.';
COMMENT ON COLUMN public.billing_period.total_consumption IS 'Energy used in the period, in kWh.';

COMMENT ON TABLE public.der_telemetry IS 'Energy produced, stored and exported at one moment (weak entity of INVERTER).';
COMMENT ON COLUMN public.der_telemetry.inverter_id IS 'Identifies the inverter.';
COMMENT ON COLUMN public.der_telemetry.timestamp IS 'Time of measurement (partial key).';
COMMENT ON COLUMN public.der_telemetry.energy_generated_kwh IS 'Energy generated, in kWh.';
COMMENT ON COLUMN public.der_telemetry.energy_stored_kwh IS 'Energy stored, in kWh.';
COMMENT ON COLUMN public.der_telemetry.energy_discharged_kwh IS 'Energy taken from storage, in kWh.';
COMMENT ON COLUMN public.der_telemetry.grid_feed_in_kwh IS 'Energy exported to the grid, in kWh.';
COMMENT ON COLUMN public.der_telemetry.source_id IS 'Identifies the energy source.';
COMMENT ON COLUMN public.der_telemetry.storage_id IS 'Identifies the storage unit.';

COMMENT ON TABLE public.device IS 'Smart device installed in a home.';
COMMENT ON COLUMN public.device.device_id IS 'Identifies the device.';
COMMENT ON COLUMN public.device.device_name IS 'Name shown for the device.';
COMMENT ON COLUMN public.device.serial_number IS 'Manufacturer serial number; unique.';
COMMENT ON COLUMN public.device.manufacturer IS 'Maker of the device; with model identifies the device model.';
COMMENT ON COLUMN public.device.model IS 'Model name given by the manufacturer.';
COMMENT ON COLUMN public.device.installation_date IS 'Date of installation.';
COMMENT ON COLUMN public.device.status IS 'Current status: Online, Offline or Faulty.';
COMMENT ON COLUMN public.device.firmware_version IS 'Firmware currently installed.';
COMMENT ON COLUMN public.device.room_id IS 'Identifies the room.';
COMMENT ON COLUMN public.device.home_id IS 'Identifies the home.';

COMMENT ON TABLE public.device_command IS 'Commands sent to a device (weak entity of DEVICE).';
COMMENT ON COLUMN public.device_command.device_id IS 'Identifies the device.';
COMMENT ON COLUMN public.device_command.command_num IS 'Command number, unique within the device (partial key).';
COMMENT ON COLUMN public.device_command.command_type IS 'Turn ON, Turn OFF, Set Temperature or Set Brightness.';
COMMENT ON COLUMN public.device_command.command_value IS 'Value sent with the command.';
COMMENT ON COLUMN public.device_command.issued_at IS 'Time the command was sent.';
COMMENT ON COLUMN public.device_command.executed_at IS 'Time the device carried it out; empty if it failed.';
COMMENT ON COLUMN public.device_command.status IS 'Current status: Pending, Successful or Failed.';
COMMENT ON COLUMN public.device_command.issued_by IS 'User who sent the command; empty for automations.';

COMMENT ON TABLE public.device_connection IS 'History of network connections (weak entity of DEVICE).';
COMMENT ON COLUMN public.device_connection.device_id IS 'Identifies the device.';
COMMENT ON COLUMN public.device_connection.connection_num IS 'Connection number, unique within the device (partial key).';
COMMENT ON COLUMN public.device_connection.connection_type IS 'Wi-Fi, Zigbee, Bluetooth or Ethernet.';
COMMENT ON COLUMN public.device_connection.network_name IS 'Network the device joined.';
COMMENT ON COLUMN public.device_connection.ip_address IS 'IP address on that network.';
COMMENT ON COLUMN public.device_connection.connected_at IS 'Time the connection started.';
COMMENT ON COLUMN public.device_connection.disconnected_at IS 'Time the connection ended; empty while connected.';
COMMENT ON COLUMN public.device_connection.status IS 'Current status: Connected or Disconnected.';

COMMENT ON TABLE public.device_maintenance IS 'Repairs, inspections and replacements of a device.';
COMMENT ON COLUMN public.device_maintenance.maintenance_id IS 'Identifies the maintenance job.';
COMMENT ON COLUMN public.device_maintenance.maintenance_type IS 'Repair, Inspection or Replacement.';
COMMENT ON COLUMN public.device_maintenance.description IS 'Free-text description.';
COMMENT ON COLUMN public.device_maintenance.scheduled_date IS 'Planned date.';
COMMENT ON COLUMN public.device_maintenance.completed_date IS 'Date the work was finished.';
COMMENT ON COLUMN public.device_maintenance.cost IS 'Cost of the work in EGP.';
COMMENT ON COLUMN public.device_maintenance.status IS 'Current status: Scheduled or Completed.';
COMMENT ON COLUMN public.device_maintenance.device_id IS 'Identifies the device.';

COMMENT ON TABLE public.device_model IS 'Manufacturer model with its type and rated power (3NF decomposition of DEVICE).';
COMMENT ON COLUMN public.device_model.manufacturer IS 'Maker of the device; with model identifies the device model.';
COMMENT ON COLUMN public.device_model.model IS 'Model name given by the manufacturer.';
COMMENT ON COLUMN public.device_model.device_type_id IS 'Identifies the device type.';
COMMENT ON COLUMN public.device_model.power_rating IS 'Rated power in watts.';

COMMENT ON TABLE public.device_state IS 'History of device states (weak entity of DEVICE).';
COMMENT ON COLUMN public.device_state.device_id IS 'Identifies the device.';
COMMENT ON COLUMN public.device_state.state_id IS 'State number, unique within the device (partial key).';
COMMENT ON COLUMN public.device_state.state_time IS 'Time the state was recorded.';
COMMENT ON COLUMN public.device_state.power_state IS 'ON or OFF.';
COMMENT ON COLUMN public.device_state.current_value IS 'Load in watts when the state was recorded.';
COMMENT ON COLUMN public.device_state.temperature IS 'Temperature in °C, if the device has one.';
COMMENT ON COLUMN public.device_state.brightness IS 'Brightness from 0 to 100 percent, if the device has one.';
COMMENT ON COLUMN public.device_state.mode IS 'Operating mode of the device.';

COMMENT ON TABLE public.device_threshold IS 'Thresholds applied to each device (M:N relationship "uses_threshold").';
COMMENT ON COLUMN public.device_threshold.device_id IS 'Identifies the device.';
COMMENT ON COLUMN public.device_threshold.threshold_id IS 'Identifies the alert threshold.';

COMMENT ON TABLE public.device_type IS 'Category of device and what it supports.';
COMMENT ON COLUMN public.device_type.device_type_id IS 'Identifies the device type.';
COMMENT ON COLUMN public.device_type.type_name IS 'Name of the device category; unique.';
COMMENT ON COLUMN public.device_type.description IS 'Free-text description.';
COMMENT ON COLUMN public.device_type.energy_monitoring_supported IS 'Whether the type reports energy use.';
COMMENT ON COLUMN public.device_type.controllable IS 'Whether the type accepts commands.';

COMMENT ON TABLE public.energy_bill IS 'Bill of one billing period (weak entity of BILLING_PERIOD).';
COMMENT ON COLUMN public.energy_bill.utility_account_id IS 'Identifies the utility account.';
COMMENT ON COLUMN public.energy_bill.period_id IS 'Period number within the account (partial key).';
COMMENT ON COLUMN public.energy_bill.energy_cost IS 'Cost of the energy in EGP.';
COMMENT ON COLUMN public.energy_bill.tax_amount IS 'Tax in EGP.';
COMMENT ON COLUMN public.energy_bill.fixed_charge IS 'Fixed charge in EGP.';
COMMENT ON COLUMN public.energy_bill.due_date IS 'Date payment is due.';
COMMENT ON COLUMN public.energy_bill.status IS 'Current status: Paid or Unpaid.';
COMMENT ON COLUMN public.energy_bill.bill_plan_id IS 'Identifies the bill plan.';

COMMENT ON TABLE public.energy_meter IS 'Meter that measures the consumption of a home.';
COMMENT ON COLUMN public.energy_meter.meter_id IS 'Identifies the meter.';
COMMENT ON COLUMN public.energy_meter.meter_number IS 'Number printed on the meter; unique.';
COMMENT ON COLUMN public.energy_meter.meter_type IS 'Smart or Traditional.';
COMMENT ON COLUMN public.energy_meter.installation_date IS 'Date of installation.';
COMMENT ON COLUMN public.energy_meter.status IS 'Current status: Active or Inactive.';
COMMENT ON COLUMN public.energy_meter.home_id IS 'Identifies the home.';

COMMENT ON TABLE public.energy_reading IS 'Energy measurement of a device at one moment (weak entity of DEVICE).';
COMMENT ON COLUMN public.energy_reading.device_id IS 'Identifies the device.';
COMMENT ON COLUMN public.energy_reading.reading_timestamp IS 'Time of measurement (partial key).';
COMMENT ON COLUMN public.energy_reading.energy_consumed_kwh IS 'Energy used since the previous reading, in kWh.';
COMMENT ON COLUMN public.energy_reading.power_watts IS 'Power at the time of reading, in watts.';
COMMENT ON COLUMN public.energy_reading.voltage IS 'Voltage in volts.';
COMMENT ON COLUMN public.energy_reading.current_ampere IS 'Current in amperes.';
COMMENT ON COLUMN public.energy_reading.reading_source IS 'Sensor, Device or Meter.';

COMMENT ON TABLE public.energy_source IS 'Local generation such as a solar array.';
COMMENT ON COLUMN public.energy_source.source_id IS 'Identifies the energy source.';
COMMENT ON COLUMN public.energy_source.source_type IS 'Solar, Wind or Generator.';
COMMENT ON COLUMN public.energy_source.capacity_kwp IS 'Peak generation capacity in kWp.';
COMMENT ON COLUMN public.energy_source.azimuth_angle IS 'Compass direction of the panel, in degrees.';
COMMENT ON COLUMN public.energy_source.tilt_angle IS 'Panel angle to the ground, in degrees.';
COMMENT ON COLUMN public.energy_source.installation_date IS 'Date of installation.';
COMMENT ON COLUMN public.energy_source.status IS 'Current status: Active or Inactive.';
COMMENT ON COLUMN public.energy_source.home_id IS 'Identifies the home.';

COMMENT ON TABLE public.energy_usage_session IS 'Period of continuous device use (weak entity of DEVICE).';
COMMENT ON COLUMN public.energy_usage_session.device_id IS 'Identifies the device.';
COMMENT ON COLUMN public.energy_usage_session.start_time IS 'Time the session started (partial key).';
COMMENT ON COLUMN public.energy_usage_session.end_time IS 'Time the session ended; empty while running.';
COMMENT ON COLUMN public.energy_usage_session.energy_consumed IS 'Energy used in the session, in kWh.';
COMMENT ON COLUMN public.energy_usage_session.estimated_cost IS 'Estimated cost of the session in EGP.';

COMMENT ON TABLE public.firmware IS 'Firmware release.';
COMMENT ON COLUMN public.firmware.firmware_id IS 'Identifies the firmware release.';
COMMENT ON COLUMN public.firmware.version_number IS 'Version of the release.';
COMMENT ON COLUMN public.firmware.release_date IS 'Date of the release.';
COMMENT ON COLUMN public.firmware.download_location IS 'Address of the firmware file.';
COMMENT ON COLUMN public.firmware.is_latest IS 'Whether this is the newest release.';

COMMENT ON TABLE public.firmware_compatibility IS 'Device types each firmware supports.';
COMMENT ON COLUMN public.firmware_compatibility.firmware_id IS 'Identifies the firmware release.';
COMMENT ON COLUMN public.firmware_compatibility.device_type_id IS 'Identifies the device type.';

COMMENT ON TABLE public.firmware_update IS 'Attempts to install a firmware on a device (weak entity).';
COMMENT ON COLUMN public.firmware_update.firmware_id IS 'Identifies the firmware release.';
COMMENT ON COLUMN public.firmware_update.device_id IS 'Identifies the device.';
COMMENT ON COLUMN public.firmware_update.update_num IS 'Attempt number for this firmware and device (partial key).';
COMMENT ON COLUMN public.firmware_update.started_at IS 'Time the update started.';
COMMENT ON COLUMN public.firmware_update.completed_at IS 'Time the update finished.';
COMMENT ON COLUMN public.firmware_update.status IS 'Current status: Pending, Successful or Failed.';
COMMENT ON COLUMN public.firmware_update.initiated_by IS 'User who started the update.';

COMMENT ON TABLE public.floor IS 'Floor of a home.';
COMMENT ON COLUMN public.floor.floor_id IS 'Identifies the floor.';
COMMENT ON COLUMN public.floor.floor_name IS 'Name of the floor.';
COMMENT ON COLUMN public.floor.floor_number IS 'Level, where 0 is the ground floor.';
COMMENT ON COLUMN public.floor.description IS 'Free-text description.';
COMMENT ON COLUMN public.floor.home_id IS 'Identifies the home.';

COMMENT ON TABLE public.home IS 'Residence or commercial property managed by the system.';
COMMENT ON COLUMN public.home.home_id IS 'Identifies the home.';
COMMENT ON COLUMN public.home.home_name IS 'Name shown for the home.';
COMMENT ON COLUMN public.home.address IS 'Street address.';
COMMENT ON COLUMN public.home.country IS 'Country name; with postal_code identifies the postal area.';
COMMENT ON COLUMN public.home.postal_code IS 'Postal code within the country.';
COMMENT ON COLUMN public.home.home_type IS 'Residential or Commercial.';
COMMENT ON COLUMN public.home.created_at IS 'Date the record was created.';
COMMENT ON COLUMN public.home.status IS 'Current status: Active or Inactive.';

COMMENT ON TABLE public.inverter IS 'Device that converts generated DC power to AC.';
COMMENT ON COLUMN public.inverter.inverter_id IS 'Identifies the inverter.';
COMMENT ON COLUMN public.inverter.rated_ac_output_kw IS 'Maximum AC output in kW.';
COMMENT ON COLUMN public.inverter.efficiency_rating IS 'DC to AC efficiency in percent.';
COMMENT ON COLUMN public.inverter.grid_tied_status IS 'Grid-Tied, Off-Grid or Hybrid.';
COMMENT ON COLUMN public.inverter.current_mode IS 'Exporting, Self-Consumption or Charging Battery.';
COMMENT ON COLUMN public.inverter.device_id IS 'Identifies the device.';

COMMENT ON TABLE public.inverter_source IS 'Energy sources that feed each inverter.';
COMMENT ON COLUMN public.inverter_source.source_id IS 'Identifies the energy source.';
COMMENT ON COLUMN public.inverter_source.inverter_id IS 'Identifies the inverter.';

COMMENT ON TABLE public.meter_reading IS 'Counter value of a meter at one moment (weak entity of ENERGY_METER).';
COMMENT ON COLUMN public.meter_reading.meter_id IS 'Identifies the meter.';
COMMENT ON COLUMN public.meter_reading.reading_timestamp IS 'Time of measurement (partial key).';
COMMENT ON COLUMN public.meter_reading.total_energy_kwh IS 'Counter value in kWh.';
COMMENT ON COLUMN public.meter_reading.peak_demand_kw IS 'Highest demand in kW.';

COMMENT ON TABLE public.notification IS 'Message sent to a user about an alert.';
COMMENT ON COLUMN public.notification.notification_id IS 'Identifies the notification.';
COMMENT ON COLUMN public.notification.notification_type IS 'Email, App or SMS.';
COMMENT ON COLUMN public.notification.sent_at IS 'Time it was sent.';
COMMENT ON COLUMN public.notification.read_at IS 'Time it was read.';
COMMENT ON COLUMN public.notification.status IS 'Current status: Sent, Failed or Read.';
COMMENT ON COLUMN public.notification.alert_id IS 'Identifies the alert.';
COMMENT ON COLUMN public.notification.user_id IS 'Identifies the user.';

COMMENT ON TABLE public.payment IS 'Payment made for a bill (weak entity of ENERGY_BILL).';
COMMENT ON COLUMN public.payment.utility_account_id IS 'Identifies the utility account.';
COMMENT ON COLUMN public.payment.period_id IS 'Period number within the account (partial key).';
COMMENT ON COLUMN public.payment.payment_id IS 'Payment number within the bill (partial key).';
COMMENT ON COLUMN public.payment.payment_date IS 'Date of the payment.';
COMMENT ON COLUMN public.payment.amount IS 'Amount paid in EGP.';
COMMENT ON COLUMN public.payment.payment_method IS 'Cash, Card or Bank.';
COMMENT ON COLUMN public.payment.transaction_reference IS 'Reference of the transaction; unique.';
COMMENT ON COLUMN public.payment.status IS 'Current status: Successful or Failed.';

COMMENT ON TABLE public.permission IS 'Single action that can be allowed, identified by a code such as device:control.';
COMMENT ON COLUMN public.permission.permission_id IS 'Identifies the permission.';
COMMENT ON COLUMN public.permission.permission_code IS 'Code checked by the system, for example device:control.';
COMMENT ON COLUMN public.permission.resource_type IS 'What the permission applies to.';
COMMENT ON COLUMN public.permission.risk_level IS 'How sensitive the permission is.';
COMMENT ON COLUMN public.permission.description IS 'Free-text description.';

COMMENT ON TABLE public.postal_area IS 'City of each country and postal code; removes a transitive dependency from HOME.';
COMMENT ON COLUMN public.postal_area.country IS 'Country name; with postal_code identifies the postal area.';
COMMENT ON COLUMN public.postal_area.postal_code IS 'Postal code within the country.';
COMMENT ON COLUMN public.postal_area.city IS 'City of the postal area.';

COMMENT ON TABLE public.role IS 'Named set of permissions a member holds in a home.';
COMMENT ON COLUMN public.role.role_id IS 'Identifies the role.';
COMMENT ON COLUMN public.role.role_name IS 'Home Owner, Resident, Guest or Child.';
COMMENT ON COLUMN public.role.description IS 'Free-text description.';
COMMENT ON COLUMN public.role.is_system_role IS 'True for roles defined by the system.';

COMMENT ON TABLE public.role_permission IS 'Which permissions each role gives (M:N relationship "gives").';
COMMENT ON COLUMN public.role_permission.role_id IS 'Identifies the role.';
COMMENT ON COLUMN public.role_permission.permission_id IS 'Identifies the permission.';

COMMENT ON TABLE public.room IS 'Room on a floor.';
COMMENT ON COLUMN public.room.room_id IS 'Identifies the room.';
COMMENT ON COLUMN public.room.room_name IS 'Name of the room.';
COMMENT ON COLUMN public.room.room_type IS 'Use of the room, for example Kitchen.';
COMMENT ON COLUMN public.room.description IS 'Free-text description.';
COMMENT ON COLUMN public.room.status IS 'Current status: Active or Inactive.';
COMMENT ON COLUMN public.room.floor_id IS 'Identifies the floor.';

COMMENT ON TABLE public.scene IS 'Named group of device actions run together.';
COMMENT ON COLUMN public.scene.scene_id IS 'Identifies the scene.';
COMMENT ON COLUMN public.scene.scene_name IS 'Name of the scene.';
COMMENT ON COLUMN public.scene.description IS 'Free-text description.';
COMMENT ON COLUMN public.scene.status IS 'Current status: Active or Disabled.';
COMMENT ON COLUMN public.scene.created_at IS 'Date the record was created.';
COMMENT ON COLUMN public.scene.home_id IS 'Identifies the home.';
COMMENT ON COLUMN public.scene.created_by IS 'User who created the record.';

COMMENT ON TABLE public.scene_action IS 'One device action in a scene (weak entity of SCENE).';
COMMENT ON COLUMN public.scene_action.scene_id IS 'Identifies the scene.';
COMMENT ON COLUMN public.scene_action.scene_action_id IS 'Action number within the scene (partial key).';
COMMENT ON COLUMN public.scene_action.action_type IS 'Kind of action performed.';
COMMENT ON COLUMN public.scene_action.action_value IS 'Value to set, for example 25.';
COMMENT ON COLUMN public.scene_action.execution_order IS 'Position in the sequence, starting at 1.';
COMMENT ON COLUMN public.scene_action.device_id IS 'Identifies the device.';

COMMENT ON TABLE public.schedule IS 'Time at which scenes run.';
COMMENT ON COLUMN public.schedule.schedule_id IS 'Identifies the schedule.';
COMMENT ON COLUMN public.schedule.schedule_name IS 'Name of the schedule.';
COMMENT ON COLUMN public.schedule.start_time IS 'Time of day it starts.';
COMMENT ON COLUMN public.schedule.end_time IS 'Time of day it ends.';
COMMENT ON COLUMN public.schedule.recurrence_type IS 'Daily, Weekly or Monthly.';
COMMENT ON COLUMN public.schedule.status IS 'Current status: Active or Disabled.';
COMMENT ON COLUMN public.schedule.home_id IS 'Identifies the home.';
COMMENT ON COLUMN public.schedule.created_by IS 'User who created the record.';

COMMENT ON TABLE public.schedule_day IS 'Days a schedule runs on (multivalued attribute days_of_week).';
COMMENT ON COLUMN public.schedule_day.schedule_id IS 'Identifies the schedule.';
COMMENT ON COLUMN public.schedule_day.day_of_week IS 'Day the schedule runs.';

COMMENT ON TABLE public.schedule_scene IS 'Scenes controlled by each schedule (M:N relationship "controls").';
COMMENT ON COLUMN public.schedule_scene.schedule_id IS 'Identifies the schedule.';
COMMENT ON COLUMN public.schedule_scene.scene_id IS 'Identifies the scene.';

COMMENT ON TABLE public.source_storage IS 'Storage units supplied by each energy source.';
COMMENT ON COLUMN public.source_storage.source_id IS 'Identifies the energy source.';
COMMENT ON COLUMN public.source_storage.storage_id IS 'Identifies the storage unit.';

COMMENT ON TABLE public.storage_unit IS 'Battery connected to an inverter.';
COMMENT ON COLUMN public.storage_unit.storage_id IS 'Identifies the storage unit.';
COMMENT ON COLUMN public.storage_unit.usable_capacity_kwh IS 'Usable capacity in kWh.';
COMMENT ON COLUMN public.storage_unit.max_charge_rate_kw IS 'Maximum charging power in kW.';
COMMENT ON COLUMN public.storage_unit.max_discharge_rate_kw IS 'Maximum discharging power in kW.';
COMMENT ON COLUMN public.storage_unit.current_soc_percentage IS 'State of charge in percent.';
COMMENT ON COLUMN public.storage_unit.health_status IS 'Condition of the battery.';
COMMENT ON COLUMN public.storage_unit.device_id IS 'Identifies the device.';
COMMENT ON COLUMN public.storage_unit.inverter_id IS 'Identifies the inverter.';

COMMENT ON TABLE public.system_event IS 'Login, device failure or security event of a home.';
COMMENT ON COLUMN public.system_event.event_id IS 'Identifies the system event.';
COMMENT ON COLUMN public.system_event.event_type IS 'Login, Device Failure or Security.';
COMMENT ON COLUMN public.system_event.event_time IS 'Time of the event.';
COMMENT ON COLUMN public.system_event.description IS 'Free-text description.';
COMMENT ON COLUMN public.system_event.severity IS 'Low, Medium, High or Critical.';
COMMENT ON COLUMN public.system_event.status IS 'Current status: Open or Resolved.';
COMMENT ON COLUMN public.system_event.home_id IS 'Identifies the home.';
COMMENT ON COLUMN public.system_event.device_id IS 'Identifies the device.';

COMMENT ON TABLE public.user_role IS 'Membership: the one role a user holds in a home (ternary relationship "is_assigned").';
COMMENT ON COLUMN public.user_role.user_id IS 'Identifies the user.';
COMMENT ON COLUMN public.user_role.home_id IS 'Identifies the home.';
COMMENT ON COLUMN public.user_role.role_id IS 'Identifies the role.';
COMMENT ON COLUMN public.user_role.status IS 'Current status: Active or Revoked.';
COMMENT ON COLUMN public.user_role.valid_from IS 'First day the access applies.';
COMMENT ON COLUMN public.user_role.valid_until IS 'Last day the access applies; empty means no end.';

COMMENT ON TABLE public.utility_account IS 'Contract between a home and a provider.';
COMMENT ON COLUMN public.utility_account.utility_account_id IS 'Identifies the utility account.';
COMMENT ON COLUMN public.utility_account.account_number IS 'Account number given by the provider.';
COMMENT ON COLUMN public.utility_account.contract_start IS 'First day of the contract.';
COMMENT ON COLUMN public.utility_account.contract_end IS 'Last day of the contract; empty if open.';
COMMENT ON COLUMN public.utility_account.status IS 'Current status: Active or Inactive.';
COMMENT ON COLUMN public.utility_account.provider_id IS 'Identifies the utility provider.';
COMMENT ON COLUMN public.utility_account.home_id IS 'Identifies the home.';

COMMENT ON TABLE public.utility_provider IS 'Company that supplies electricity.';
COMMENT ON COLUMN public.utility_provider.provider_id IS 'Identifies the utility provider.';
COMMENT ON COLUMN public.utility_provider.provider_name IS 'Name of the company.';
COMMENT ON COLUMN public.utility_provider.phone IS 'Contact phone number.';
COMMENT ON COLUMN public.utility_provider.website IS 'Website address.';
COMMENT ON COLUMN public.utility_provider.address IS 'Office address.';

COMMENT ON TABLE public.zone IS 'Named group of rooms in one home.';
COMMENT ON COLUMN public.zone.zone_id IS 'Identifies the zone.';
COMMENT ON COLUMN public.zone.zone_name IS 'Name of the zone.';
COMMENT ON COLUMN public.zone.description IS 'Free-text description.';
COMMENT ON COLUMN public.zone.home_id IS 'Identifies the home.';

COMMENT ON TABLE public.zone_room IS 'Rooms included in each zone (M:N relationship "includes").';
COMMENT ON COLUMN public.zone_room.zone_id IS 'Identifies the zone.';
COMMENT ON COLUMN public.zone_room.room_id IS 'Identifies the room.';

COMMIT;
