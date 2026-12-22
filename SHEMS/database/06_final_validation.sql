SET TIME ZONE 'Africa/Cairo';
SET search_path TO public;

WITH
expected_columns(table_name, column_name, ordinal, data_type, not_null, is_identity) AS (
    VALUES
    ('app_user', 'user_id', 1, 'integer', TRUE, TRUE),
    ('app_user', 'first_name', 2, 'character varying(100)', TRUE, FALSE),
    ('app_user', 'last_name', 3, 'character varying(100)', TRUE, FALSE),
    ('app_user', 'email', 4, 'character varying(254)', TRUE, FALSE),
    ('app_user', 'birthdate', 5, 'date', FALSE, FALSE),
    ('app_user', 'phone_number', 6, 'character varying(32)', FALSE, FALSE),
    ('app_user', 'gender', 7, 'character varying(10)', FALSE, FALSE),
    ('app_user', 'password_hash', 8, 'text', TRUE, FALSE),
    ('app_user', 'mfa_method', 9, 'character varying(30)', TRUE, FALSE),
    ('app_user', 'status', 10, 'character varying(20)', TRUE, FALSE),
    ('app_user', 'created_at', 11, 'date', TRUE, FALSE),
    ('app_user', 'last_login', 12, 'timestamp with time zone', FALSE, FALSE),
    ('role', 'role_id', 1, 'integer', TRUE, TRUE),
    ('role', 'role_name', 2, 'character varying(100)', TRUE, FALSE),
    ('role', 'description', 3, 'text', FALSE, FALSE),
    ('role', 'is_system_role', 4, 'boolean', TRUE, FALSE),
    ('permission', 'permission_id', 1, 'integer', TRUE, TRUE),
    ('permission', 'permission_code', 2, 'character varying(100)', TRUE, FALSE),
    ('permission', 'resource_type', 3, 'character varying(30)', TRUE, FALSE),
    ('permission', 'risk_level', 4, 'character varying(20)', TRUE, FALSE),
    ('permission', 'description', 5, 'text', FALSE, FALSE),
    ('role_permission', 'role_id', 1, 'integer', TRUE, FALSE),
    ('role_permission', 'permission_id', 2, 'integer', TRUE, FALSE),
    ('postal_area', 'country', 1, 'character varying(100)', TRUE, FALSE),
    ('postal_area', 'postal_code', 2, 'character varying(20)', TRUE, FALSE),
    ('postal_area', 'city', 3, 'text', TRUE, FALSE),
    ('home', 'home_id', 1, 'integer', TRUE, TRUE),
    ('home', 'home_name', 2, 'text', TRUE, FALSE),
    ('home', 'address', 3, 'text', TRUE, FALSE),
    ('home', 'country', 4, 'character varying(100)', TRUE, FALSE),
    ('home', 'postal_code', 5, 'character varying(20)', TRUE, FALSE),
    ('home', 'home_type', 6, 'text', TRUE, FALSE),
    ('home', 'created_at', 7, 'date', TRUE, FALSE),
    ('home', 'status', 8, 'character varying(20)', TRUE, FALSE),
    ('floor', 'floor_id', 1, 'integer', TRUE, TRUE),
    ('floor', 'floor_name', 2, 'text', TRUE, FALSE),
    ('floor', 'floor_number', 3, 'integer', TRUE, FALSE),
    ('floor', 'description', 4, 'text', FALSE, FALSE),
    ('floor', 'home_id', 5, 'integer', TRUE, FALSE),
    ('room', 'room_id', 1, 'integer', TRUE, TRUE),
    ('room', 'room_name', 2, 'text', TRUE, FALSE),
    ('room', 'room_type', 3, 'text', TRUE, FALSE),
    ('room', 'description', 4, 'text', FALSE, FALSE),
    ('room', 'status', 5, 'character varying(20)', TRUE, FALSE),
    ('room', 'floor_id', 6, 'integer', TRUE, FALSE),
    ('zone', 'zone_id', 1, 'integer', TRUE, TRUE),
    ('zone', 'zone_name', 2, 'text', TRUE, FALSE),
    ('zone', 'description', 3, 'text', FALSE, FALSE),
    ('zone', 'home_id', 4, 'integer', TRUE, FALSE),
    ('zone_room', 'zone_id', 1, 'integer', TRUE, FALSE),
    ('zone_room', 'room_id', 2, 'integer', TRUE, FALSE),
    ('user_role', 'user_id', 1, 'integer', TRUE, FALSE),
    ('user_role', 'home_id', 2, 'integer', TRUE, FALSE),
    ('user_role', 'role_id', 3, 'integer', TRUE, FALSE),
    ('user_role', 'status', 4, 'character varying(20)', TRUE, FALSE),
    ('user_role', 'valid_from', 5, 'date', TRUE, FALSE),
    ('user_role', 'valid_until', 6, 'date', FALSE, FALSE),
    ('access_grant', 'access_grant_id', 1, 'integer', TRUE, TRUE),
    ('access_grant', 'valid_from', 2, 'date', TRUE, FALSE),
    ('access_grant', 'valid_until', 3, 'date', TRUE, FALSE),
    ('access_grant', 'status', 4, 'character varying(20)', TRUE, FALSE),
    ('access_grant', 'user_id', 5, 'integer', TRUE, FALSE),
    ('access_grant', 'home_id', 6, 'integer', TRUE, FALSE),
    ('access_grant', 'room_id', 7, 'integer', FALSE, FALSE),
    ('access_grant', 'zone_id', 8, 'integer', FALSE, FALSE),
    ('device_type', 'device_type_id', 1, 'integer', TRUE, TRUE),
    ('device_type', 'type_name', 2, 'text', TRUE, FALSE),
    ('device_type', 'description', 3, 'text', FALSE, FALSE),
    ('device_type', 'energy_monitoring_supported', 4, 'boolean', TRUE, FALSE),
    ('device_type', 'controllable', 5, 'boolean', TRUE, FALSE),
    ('device_model', 'manufacturer', 1, 'character varying(100)', TRUE, FALSE),
    ('device_model', 'model', 2, 'character varying(100)', TRUE, FALSE),
    ('device_model', 'device_type_id', 3, 'integer', TRUE, FALSE),
    ('device_model', 'power_rating', 4, 'numeric(20,6)', TRUE, FALSE),
    ('device', 'device_id', 1, 'integer', TRUE, TRUE),
    ('device', 'device_name', 2, 'text', TRUE, FALSE),
    ('device', 'serial_number', 3, 'character varying(100)', TRUE, FALSE),
    ('device', 'manufacturer', 4, 'character varying(100)', TRUE, FALSE),
    ('device', 'model', 5, 'character varying(100)', TRUE, FALSE),
    ('device', 'installation_date', 6, 'date', TRUE, FALSE),
    ('device', 'status', 7, 'character varying(20)', TRUE, FALSE),
    ('device', 'firmware_version', 8, 'character varying(80)', FALSE, FALSE),
    ('device', 'room_id', 9, 'integer', FALSE, FALSE),
    ('device', 'home_id', 10, 'integer', TRUE, FALSE),
    ('device_state', 'device_id', 1, 'integer', TRUE, FALSE),
    ('device_state', 'state_id', 2, 'integer', TRUE, FALSE),
    ('device_state', 'state_time', 3, 'timestamp with time zone', TRUE, FALSE),
    ('device_state', 'power_state', 4, 'text', TRUE, FALSE),
    ('device_state', 'current_value', 5, 'numeric(20,6)', FALSE, FALSE),
    ('device_state', 'temperature', 6, 'numeric(20,6)', FALSE, FALSE),
    ('device_state', 'brightness', 7, 'numeric(20,6)', FALSE, FALSE),
    ('device_state', 'mode', 8, 'text', FALSE, FALSE),
    ('device_connection', 'device_id', 1, 'integer', TRUE, FALSE),
    ('device_connection', 'connection_num', 2, 'integer', TRUE, FALSE),
    ('device_connection', 'connection_type', 3, 'text', TRUE, FALSE),
    ('device_connection', 'network_name', 4, 'text', TRUE, FALSE),
    ('device_connection', 'ip_address', 5, 'inet', FALSE, FALSE),
    ('device_connection', 'connected_at', 6, 'timestamp with time zone', TRUE, FALSE),
    ('device_connection', 'disconnected_at', 7, 'timestamp with time zone', FALSE, FALSE),
    ('device_connection', 'status', 8, 'character varying(20)', TRUE, FALSE),
    ('device_command', 'device_id', 1, 'integer', TRUE, FALSE),
    ('device_command', 'command_num', 2, 'integer', TRUE, FALSE),
    ('device_command', 'command_type', 3, 'text', TRUE, FALSE),
    ('device_command', 'command_value', 4, 'text', FALSE, FALSE),
    ('device_command', 'issued_at', 5, 'timestamp with time zone', TRUE, FALSE),
    ('device_command', 'executed_at', 6, 'timestamp with time zone', FALSE, FALSE),
    ('device_command', 'status', 7, 'character varying(20)', TRUE, FALSE),
    ('device_command', 'issued_by', 8, 'integer', FALSE, FALSE),
    ('device_maintenance', 'maintenance_id', 1, 'integer', TRUE, TRUE),
    ('device_maintenance', 'maintenance_type', 2, 'text', TRUE, FALSE),
    ('device_maintenance', 'description', 3, 'text', FALSE, FALSE),
    ('device_maintenance', 'scheduled_date', 4, 'date', TRUE, FALSE),
    ('device_maintenance', 'completed_date', 5, 'date', FALSE, FALSE),
    ('device_maintenance', 'cost', 6, 'numeric(20,6)', TRUE, FALSE),
    ('device_maintenance', 'status', 7, 'character varying(20)', TRUE, FALSE),
    ('device_maintenance', 'device_id', 8, 'integer', TRUE, FALSE),
    ('firmware', 'firmware_id', 1, 'integer', TRUE, TRUE),
    ('firmware', 'version_number', 2, 'character varying(80)', TRUE, FALSE),
    ('firmware', 'release_date', 3, 'date', TRUE, FALSE),
    ('firmware', 'download_location', 4, 'text', TRUE, FALSE),
    ('firmware', 'is_latest', 5, 'boolean', TRUE, FALSE),
    ('firmware_compatibility', 'firmware_id', 1, 'integer', TRUE, FALSE),
    ('firmware_compatibility', 'device_type_id', 2, 'integer', TRUE, FALSE),
    ('firmware_update', 'firmware_id', 1, 'integer', TRUE, FALSE),
    ('firmware_update', 'device_id', 2, 'integer', TRUE, FALSE),
    ('firmware_update', 'update_num', 3, 'integer', TRUE, FALSE),
    ('firmware_update', 'started_at', 4, 'timestamp with time zone', TRUE, FALSE),
    ('firmware_update', 'completed_at', 5, 'timestamp with time zone', FALSE, FALSE),
    ('firmware_update', 'status', 6, 'character varying(20)', TRUE, FALSE),
    ('firmware_update', 'initiated_by', 7, 'integer', FALSE, FALSE),
    ('audit_log', 'log_id', 1, 'integer', TRUE, TRUE),
    ('audit_log', 'timestamp', 2, 'timestamp with time zone', TRUE, FALSE),
    ('audit_log', 'actor_type', 3, 'text', TRUE, FALSE),
    ('audit_log', 'action_type', 4, 'text', TRUE, FALSE),
    ('audit_log', 'old_value', 5, 'text', FALSE, FALSE),
    ('audit_log', 'new_value', 6, 'text', FALSE, FALSE),
    ('audit_log', 'status', 7, 'character varying(20)', TRUE, FALSE),
    ('audit_log', 'home_id', 8, 'integer', TRUE, FALSE),
    ('audit_log', 'device_id', 9, 'integer', FALSE, FALSE),
    ('audit_log', 'actor_id', 10, 'integer', FALSE, FALSE),
    ('energy_reading', 'device_id', 1, 'integer', TRUE, FALSE),
    ('energy_reading', 'reading_timestamp', 2, 'timestamp with time zone', TRUE, FALSE),
    ('energy_reading', 'energy_consumed_kwh', 3, 'numeric(20,6)', TRUE, FALSE),
    ('energy_reading', 'power_watts', 4, 'numeric(20,6)', TRUE, FALSE),
    ('energy_reading', 'voltage', 5, 'numeric(20,6)', TRUE, FALSE),
    ('energy_reading', 'current_ampere', 6, 'numeric(20,6)', TRUE, FALSE),
    ('energy_reading', 'reading_source', 7, 'text', TRUE, FALSE),
    ('energy_usage_session', 'session_id', 1, 'integer', TRUE, TRUE),
    ('energy_usage_session', 'start_time', 2, 'timestamp with time zone', TRUE, FALSE),
    ('energy_usage_session', 'end_time', 3, 'timestamp with time zone', FALSE, FALSE),
    ('energy_usage_session', 'energy_consumed', 4, 'numeric(20,6)', TRUE, FALSE),
    ('energy_usage_session', 'estimated_cost', 5, 'numeric(20,6)', TRUE, FALSE),
    ('energy_usage_session', 'device_id', 6, 'integer', TRUE, FALSE),
    ('energy_meter', 'meter_id', 1, 'integer', TRUE, TRUE),
    ('energy_meter', 'meter_number', 2, 'character varying(100)', TRUE, FALSE),
    ('energy_meter', 'meter_type', 3, 'text', TRUE, FALSE),
    ('energy_meter', 'installation_date', 4, 'date', TRUE, FALSE),
    ('energy_meter', 'status', 5, 'character varying(20)', TRUE, FALSE),
    ('energy_meter', 'home_id', 6, 'integer', TRUE, FALSE),
    ('meter_reading', 'meter_id', 1, 'integer', TRUE, FALSE),
    ('meter_reading', 'reading_timestamp', 2, 'timestamp with time zone', TRUE, FALSE),
    ('meter_reading', 'total_energy_kwh', 3, 'numeric(20,6)', TRUE, FALSE),
    ('meter_reading', 'peak_demand_kw', 4, 'numeric(20,6)', TRUE, FALSE),
    ('automation_rule', 'rule_id', 1, 'integer', TRUE, TRUE),
    ('automation_rule', 'automation_name', 2, 'text', TRUE, FALSE),
    ('automation_rule', 'description', 3, 'text', FALSE, FALSE),
    ('automation_rule', 'condition', 4, 'text', TRUE, FALSE),
    ('automation_rule', 'status', 5, 'character varying(20)', TRUE, FALSE),
    ('automation_rule', 'created_at', 6, 'date', TRUE, FALSE),
    ('automation_rule', 'home_id', 7, 'integer', TRUE, FALSE),
    ('automation_rule', 'created_by', 8, 'integer', TRUE, FALSE),
    ('automation_trigger', 'rule_id', 1, 'integer', TRUE, FALSE),
    ('automation_trigger', 'trigger_id', 2, 'integer', TRUE, FALSE),
    ('automation_trigger', 'trigger_type', 3, 'text', TRUE, FALSE),
    ('automation_trigger', 'threshold_value', 4, 'numeric(20,6)', FALSE, FALSE),
    ('automation_trigger', 'operator', 5, 'text', TRUE, FALSE),
    ('automation_trigger', 'trigger_time', 6, 'time without time zone', FALSE, FALSE),
    ('automation_action', 'rule_id', 1, 'integer', TRUE, FALSE),
    ('automation_action', 'action_num', 2, 'integer', TRUE, FALSE),
    ('automation_action', 'action_type', 3, 'text', TRUE, FALSE),
    ('automation_action', 'action_value', 4, 'text', FALSE, FALSE),
    ('automation_action', 'execution_order', 5, 'integer', TRUE, FALSE),
    ('automation_action', 'device_id', 6, 'integer', TRUE, FALSE),
    ('action_trigger', 'rule_id', 1, 'integer', TRUE, FALSE),
    ('action_trigger', 'trigger_id', 2, 'integer', TRUE, FALSE),
    ('action_trigger', 'action_num', 3, 'integer', TRUE, FALSE),
    ('scene', 'scene_id', 1, 'integer', TRUE, TRUE),
    ('scene', 'scene_name', 2, 'text', TRUE, FALSE),
    ('scene', 'description', 3, 'text', FALSE, FALSE),
    ('scene', 'status', 4, 'character varying(20)', TRUE, FALSE),
    ('scene', 'created_at', 5, 'date', TRUE, FALSE),
    ('scene', 'home_id', 6, 'integer', TRUE, FALSE),
    ('scene', 'created_by', 7, 'integer', TRUE, FALSE),
    ('scene_action', 'scene_id', 1, 'integer', TRUE, FALSE),
    ('scene_action', 'scene_action_id', 2, 'integer', TRUE, FALSE),
    ('scene_action', 'action_type', 3, 'text', TRUE, FALSE),
    ('scene_action', 'action_value', 4, 'text', FALSE, FALSE),
    ('scene_action', 'execution_order', 5, 'integer', TRUE, FALSE),
    ('scene_action', 'device_id', 6, 'integer', TRUE, FALSE),
    ('schedule', 'schedule_id', 1, 'integer', TRUE, TRUE),
    ('schedule', 'schedule_name', 2, 'text', TRUE, FALSE),
    ('schedule', 'start_time', 3, 'time without time zone', TRUE, FALSE),
    ('schedule', 'end_time', 4, 'time without time zone', TRUE, FALSE),
    ('schedule', 'recurrence_type', 5, 'text', TRUE, FALSE),
    ('schedule', 'status', 6, 'character varying(20)', TRUE, FALSE),
    ('schedule', 'home_id', 7, 'integer', TRUE, FALSE),
    ('schedule', 'created_by', 8, 'integer', TRUE, FALSE),
    ('schedule_scene', 'schedule_id', 1, 'integer', TRUE, FALSE),
    ('schedule_scene', 'scene_id', 2, 'integer', TRUE, FALSE),
    ('schedule_day', 'schedule_id', 1, 'integer', TRUE, FALSE),
    ('schedule_day', 'day_of_week', 2, 'character varying(10)', TRUE, FALSE),
    ('alert_threshold', 'threshold_id', 1, 'integer', TRUE, TRUE),
    ('alert_threshold', 'threshold_type', 2, 'text', TRUE, FALSE),
    ('alert_threshold', 'threshold_value', 3, 'numeric(20,6)', TRUE, FALSE),
    ('alert_threshold', 'unit', 4, 'text', TRUE, FALSE),
    ('alert_threshold', 'status', 5, 'character varying(20)', TRUE, FALSE),
    ('alert_threshold', 'home_id', 6, 'integer', TRUE, FALSE),
    ('device_threshold', 'device_id', 1, 'integer', TRUE, FALSE),
    ('device_threshold', 'threshold_id', 2, 'integer', TRUE, FALSE),
    ('alert', 'alert_id', 1, 'integer', TRUE, TRUE),
    ('alert', 'alert_type', 2, 'text', TRUE, FALSE),
    ('alert', 'message', 3, 'text', TRUE, FALSE),
    ('alert', 'generated_at', 4, 'timestamp with time zone', TRUE, FALSE),
    ('alert', 'severity', 5, 'text', TRUE, FALSE),
    ('alert', 'status', 6, 'character varying(20)', TRUE, FALSE),
    ('alert', 'threshold_id', 7, 'integer', TRUE, FALSE),
    ('alert', 'device_id', 8, 'integer', FALSE, FALSE),
    ('notification', 'notification_id', 1, 'integer', TRUE, TRUE),
    ('notification', 'notification_type', 2, 'text', TRUE, FALSE),
    ('notification', 'sent_at', 3, 'timestamp with time zone', TRUE, FALSE),
    ('notification', 'read_at', 4, 'timestamp with time zone', FALSE, FALSE),
    ('notification', 'status', 5, 'character varying(20)', TRUE, FALSE),
    ('notification', 'alert_id', 6, 'integer', TRUE, FALSE),
    ('notification', 'user_id', 7, 'integer', TRUE, FALSE),
    ('system_event', 'event_id', 1, 'integer', TRUE, TRUE),
    ('system_event', 'event_type', 2, 'text', TRUE, FALSE),
    ('system_event', 'event_time', 3, 'timestamp with time zone', TRUE, FALSE),
    ('system_event', 'description', 4, 'text', FALSE, FALSE),
    ('system_event', 'severity', 5, 'text', TRUE, FALSE),
    ('system_event', 'status', 6, 'character varying(20)', TRUE, FALSE),
    ('system_event', 'home_id', 7, 'integer', TRUE, FALSE),
    ('system_event', 'device_id', 8, 'integer', FALSE, FALSE),
    ('utility_provider', 'provider_id', 1, 'integer', TRUE, TRUE),
    ('utility_provider', 'provider_name', 2, 'text', TRUE, FALSE),
    ('utility_provider', 'phone', 3, 'character varying(32)', FALSE, FALSE),
    ('utility_provider', 'website', 4, 'text', FALSE, FALSE),
    ('utility_provider', 'address', 5, 'text', FALSE, FALSE),
    ('utility_account', 'utility_account_id', 1, 'integer', TRUE, TRUE),
    ('utility_account', 'account_number', 2, 'character varying(100)', TRUE, FALSE),
    ('utility_account', 'contract_start', 3, 'date', TRUE, FALSE),
    ('utility_account', 'contract_end', 4, 'date', FALSE, FALSE),
    ('utility_account', 'status', 5, 'character varying(20)', TRUE, FALSE),
    ('utility_account', 'provider_id', 6, 'integer', TRUE, FALSE),
    ('utility_account', 'home_id', 7, 'integer', TRUE, FALSE),
    ('bill_plan', 'bill_plan_id', 1, 'integer', TRUE, TRUE),
    ('bill_plan', 'bill_plan_name', 2, 'text', TRUE, FALSE),
    ('bill_plan', 'description', 3, 'text', FALSE, FALSE),
    ('bill_plan', 'effective_from', 4, 'date', TRUE, FALSE),
    ('bill_plan', 'effective_until', 5, 'date', FALSE, FALSE),
    ('bill_plan', 'billing_cycle', 6, 'text', TRUE, FALSE),
    ('bill_plan', 'provider_id', 7, 'integer', TRUE, FALSE),
    ('bill_rate', 'rate_id', 1, 'integer', TRUE, TRUE),
    ('bill_rate', 'rate_type', 2, 'text', TRUE, FALSE),
    ('bill_rate', 'price_per_kwh', 3, 'numeric(20,6)', TRUE, FALSE),
    ('bill_rate', 'minimum_usage', 4, 'numeric(20,6)', TRUE, FALSE),
    ('bill_rate', 'maximum_usage', 5, 'numeric(20,6)', FALSE, FALSE),
    ('bill_rate', 'start_time', 6, 'time without time zone', FALSE, FALSE),
    ('bill_rate', 'end_time', 7, 'time without time zone', FALSE, FALSE),
    ('bill_rate', 'bill_plan_id', 8, 'integer', TRUE, FALSE),
    ('billing_period', 'utility_account_id', 1, 'integer', TRUE, FALSE),
    ('billing_period', 'period_id', 2, 'integer', TRUE, FALSE),
    ('billing_period', 'start_date', 3, 'date', TRUE, FALSE),
    ('billing_period', 'end_date', 4, 'date', TRUE, FALSE),
    ('billing_period', 'total_consumption', 5, 'numeric(20,6)', FALSE, FALSE),
    ('energy_bill', 'utility_account_id', 1, 'integer', TRUE, FALSE),
    ('energy_bill', 'period_id', 2, 'integer', TRUE, FALSE),
    ('energy_bill', 'energy_cost', 3, 'numeric(20,6)', TRUE, FALSE),
    ('energy_bill', 'tax_amount', 4, 'numeric(20,6)', TRUE, FALSE),
    ('energy_bill', 'fixed_charge', 5, 'numeric(20,6)', TRUE, FALSE),
    ('energy_bill', 'due_date', 6, 'date', TRUE, FALSE),
    ('energy_bill', 'status', 7, 'character varying(20)', TRUE, FALSE),
    ('energy_bill', 'bill_plan_id', 8, 'integer', TRUE, FALSE),
    ('payment', 'utility_account_id', 1, 'integer', TRUE, FALSE),
    ('payment', 'period_id', 2, 'integer', TRUE, FALSE),
    ('payment', 'payment_id', 3, 'integer', TRUE, FALSE),
    ('payment', 'payment_date', 4, 'date', TRUE, FALSE),
    ('payment', 'amount', 5, 'numeric(20,6)', TRUE, FALSE),
    ('payment', 'payment_method', 6, 'text', TRUE, FALSE),
    ('payment', 'transaction_reference', 7, 'character varying(150)', TRUE, FALSE),
    ('payment', 'status', 8, 'character varying(20)', TRUE, FALSE),
    ('energy_source', 'source_id', 1, 'integer', TRUE, TRUE),
    ('energy_source', 'source_type', 2, 'text', TRUE, FALSE),
    ('energy_source', 'capacity_kwp', 3, 'numeric(20,6)', TRUE, FALSE),
    ('energy_source', 'azimuth_angle', 4, 'numeric(20,6)', FALSE, FALSE),
    ('energy_source', 'tilt_angle', 5, 'numeric(20,6)', FALSE, FALSE),
    ('energy_source', 'installation_date', 6, 'date', TRUE, FALSE),
    ('energy_source', 'status', 7, 'character varying(20)', TRUE, FALSE),
    ('energy_source', 'home_id', 8, 'integer', TRUE, FALSE),
    ('inverter', 'inverter_id', 1, 'integer', TRUE, TRUE),
    ('inverter', 'rated_ac_output_kw', 2, 'numeric(20,6)', TRUE, FALSE),
    ('inverter', 'efficiency_rating', 3, 'numeric(20,6)', TRUE, FALSE),
    ('inverter', 'grid_tied_status', 4, 'text', TRUE, FALSE),
    ('inverter', 'current_mode', 5, 'text', TRUE, FALSE),
    ('inverter', 'device_id', 6, 'integer', TRUE, FALSE),
    ('storage_unit', 'storage_id', 1, 'integer', TRUE, TRUE),
    ('storage_unit', 'usable_capacity_kwh', 2, 'numeric(20,6)', TRUE, FALSE),
    ('storage_unit', 'max_charge_rate_kw', 3, 'numeric(20,6)', TRUE, FALSE),
    ('storage_unit', 'max_discharge_rate_kw', 4, 'numeric(20,6)', TRUE, FALSE),
    ('storage_unit', 'current_soc_percentage', 5, 'numeric(20,6)', TRUE, FALSE),
    ('storage_unit', 'health_status', 6, 'text', TRUE, FALSE),
    ('storage_unit', 'device_id', 7, 'integer', TRUE, FALSE),
    ('storage_unit', 'inverter_id', 8, 'integer', TRUE, FALSE),
    ('der_telemetry', 'inverter_id', 1, 'integer', TRUE, FALSE),
    ('der_telemetry', 'timestamp', 2, 'timestamp with time zone', TRUE, FALSE),
    ('der_telemetry', 'energy_generated_kwh', 3, 'numeric(20,6)', TRUE, FALSE),
    ('der_telemetry', 'energy_stored_kwh', 4, 'numeric(20,6)', TRUE, FALSE),
    ('der_telemetry', 'energy_discharged_kwh', 5, 'numeric(20,6)', TRUE, FALSE),
    ('der_telemetry', 'grid_feed_in_kwh', 6, 'numeric(20,6)', TRUE, FALSE),
    ('der_telemetry', 'source_id', 7, 'integer', FALSE, FALSE),
    ('der_telemetry', 'storage_id', 8, 'integer', FALSE, FALSE),
    ('source_storage', 'source_id', 1, 'integer', TRUE, FALSE),
    ('source_storage', 'storage_id', 2, 'integer', TRUE, FALSE),
    ('inverter_source', 'source_id', 1, 'integer', TRUE, FALSE),
    ('inverter_source', 'inverter_id', 2, 'integer', TRUE, FALSE)
),

expected_keys(table_name, key_kind, key_columns, reference_table, reference_columns) AS (
    VALUES
    ('app_user', 'p', ARRAY['user_id']::text[], NULL::text, ARRAY[]::text[]),
    ('app_user', 'u', ARRAY['email']::text[], NULL::text, ARRAY[]::text[]),
    ('role', 'p', ARRAY['role_id']::text[], NULL::text, ARRAY[]::text[]),
    ('role', 'u', ARRAY['role_name']::text[], NULL::text, ARRAY[]::text[]),
    ('permission', 'p', ARRAY['permission_id']::text[], NULL::text, ARRAY[]::text[]),
    ('permission', 'u', ARRAY['permission_code']::text[], NULL::text, ARRAY[]::text[]),
    ('role_permission', 'p', ARRAY['role_id', 'permission_id']::text[], NULL::text, ARRAY[]::text[]),
    ('role_permission', 'f', ARRAY['role_id']::text[], 'role', ARRAY['role_id']::text[]),
    ('role_permission', 'f', ARRAY['permission_id']::text[], 'permission', ARRAY['permission_id']::text[]),
    ('postal_area', 'p', ARRAY['country', 'postal_code']::text[], NULL::text, ARRAY[]::text[]),
    ('home', 'p', ARRAY['home_id']::text[], NULL::text, ARRAY[]::text[]),
    ('home', 'f', ARRAY['country', 'postal_code']::text[], 'postal_area', ARRAY['country', 'postal_code']::text[]),
    ('floor', 'p', ARRAY['floor_id']::text[], NULL::text, ARRAY[]::text[]),
    ('floor', 'f', ARRAY['home_id']::text[], 'home', ARRAY['home_id']::text[]),
    ('room', 'p', ARRAY['room_id']::text[], NULL::text, ARRAY[]::text[]),
    ('room', 'f', ARRAY['floor_id']::text[], 'floor', ARRAY['floor_id']::text[]),
    ('zone', 'p', ARRAY['zone_id']::text[], NULL::text, ARRAY[]::text[]),
    ('zone', 'f', ARRAY['home_id']::text[], 'home', ARRAY['home_id']::text[]),
    ('zone_room', 'p', ARRAY['zone_id', 'room_id']::text[], NULL::text, ARRAY[]::text[]),
    ('zone_room', 'f', ARRAY['zone_id']::text[], 'zone', ARRAY['zone_id']::text[]),
    ('zone_room', 'f', ARRAY['room_id']::text[], 'room', ARRAY['room_id']::text[]),
    ('user_role', 'p', ARRAY['user_id', 'home_id']::text[], NULL::text, ARRAY[]::text[]),
    ('user_role', 'f', ARRAY['user_id']::text[], 'app_user', ARRAY['user_id']::text[]),
    ('user_role', 'f', ARRAY['home_id']::text[], 'home', ARRAY['home_id']::text[]),
    ('user_role', 'f', ARRAY['role_id']::text[], 'role', ARRAY['role_id']::text[]),
    ('access_grant', 'p', ARRAY['access_grant_id']::text[], NULL::text, ARRAY[]::text[]),
    ('access_grant', 'f', ARRAY['user_id']::text[], 'app_user', ARRAY['user_id']::text[]),
    ('access_grant', 'f', ARRAY['home_id']::text[], 'home', ARRAY['home_id']::text[]),
    ('access_grant', 'f', ARRAY['room_id']::text[], 'room', ARRAY['room_id']::text[]),
    ('access_grant', 'f', ARRAY['zone_id']::text[], 'zone', ARRAY['zone_id']::text[]),
    ('device_type', 'p', ARRAY['device_type_id']::text[], NULL::text, ARRAY[]::text[]),
    ('device_type', 'u', ARRAY['type_name']::text[], NULL::text, ARRAY[]::text[]),
    ('device_model', 'p', ARRAY['manufacturer', 'model']::text[], NULL::text, ARRAY[]::text[]),
    ('device_model', 'f', ARRAY['device_type_id']::text[], 'device_type', ARRAY['device_type_id']::text[]),
    ('device', 'p', ARRAY['device_id']::text[], NULL::text, ARRAY[]::text[]),
    ('device', 'u', ARRAY['serial_number']::text[], NULL::text, ARRAY[]::text[]),
    ('device', 'f', ARRAY['manufacturer', 'model']::text[], 'device_model', ARRAY['manufacturer', 'model']::text[]),
    ('device', 'f', ARRAY['room_id']::text[], 'room', ARRAY['room_id']::text[]),
    ('device', 'f', ARRAY['home_id']::text[], 'home', ARRAY['home_id']::text[]),
    ('device_state', 'p', ARRAY['device_id', 'state_id']::text[], NULL::text, ARRAY[]::text[]),
    ('device_state', 'f', ARRAY['device_id']::text[], 'device', ARRAY['device_id']::text[]),
    ('device_connection', 'p', ARRAY['device_id', 'connection_num']::text[], NULL::text, ARRAY[]::text[]),
    ('device_connection', 'f', ARRAY['device_id']::text[], 'device', ARRAY['device_id']::text[]),
    ('device_command', 'p', ARRAY['device_id', 'command_num']::text[], NULL::text, ARRAY[]::text[]),
    ('device_command', 'f', ARRAY['device_id']::text[], 'device', ARRAY['device_id']::text[]),
    ('device_command', 'f', ARRAY['issued_by']::text[], 'app_user', ARRAY['user_id']::text[]),
    ('device_maintenance', 'p', ARRAY['maintenance_id']::text[], NULL::text, ARRAY[]::text[]),
    ('device_maintenance', 'f', ARRAY['device_id']::text[], 'device', ARRAY['device_id']::text[]),
    ('firmware', 'p', ARRAY['firmware_id']::text[], NULL::text, ARRAY[]::text[]),
    ('firmware_compatibility', 'p', ARRAY['firmware_id', 'device_type_id']::text[], NULL::text, ARRAY[]::text[]),
    ('firmware_compatibility', 'f', ARRAY['firmware_id']::text[], 'firmware', ARRAY['firmware_id']::text[]),
    ('firmware_compatibility', 'f', ARRAY['device_type_id']::text[], 'device_type', ARRAY['device_type_id']::text[]),
    ('firmware_update', 'p', ARRAY['firmware_id', 'device_id', 'update_num']::text[], NULL::text, ARRAY[]::text[]),
    ('firmware_update', 'f', ARRAY['firmware_id']::text[], 'firmware', ARRAY['firmware_id']::text[]),
    ('firmware_update', 'f', ARRAY['device_id']::text[], 'device', ARRAY['device_id']::text[]),
    ('firmware_update', 'f', ARRAY['initiated_by']::text[], 'app_user', ARRAY['user_id']::text[]),
    ('audit_log', 'p', ARRAY['log_id']::text[], NULL::text, ARRAY[]::text[]),
    ('audit_log', 'f', ARRAY['home_id']::text[], 'home', ARRAY['home_id']::text[]),
    ('audit_log', 'f', ARRAY['device_id']::text[], 'device', ARRAY['device_id']::text[]),
    ('audit_log', 'f', ARRAY['actor_id']::text[], 'app_user', ARRAY['user_id']::text[]),
    ('energy_reading', 'p', ARRAY['device_id', 'reading_timestamp']::text[], NULL::text, ARRAY[]::text[]),
    ('energy_reading', 'f', ARRAY['device_id']::text[], 'device', ARRAY['device_id']::text[]),
    ('energy_usage_session', 'p', ARRAY['session_id']::text[], NULL::text, ARRAY[]::text[]),
    ('energy_usage_session', 'f', ARRAY['device_id']::text[], 'device', ARRAY['device_id']::text[]),
    ('energy_meter', 'p', ARRAY['meter_id']::text[], NULL::text, ARRAY[]::text[]),
    ('energy_meter', 'u', ARRAY['meter_number']::text[], NULL::text, ARRAY[]::text[]),
    ('energy_meter', 'f', ARRAY['home_id']::text[], 'home', ARRAY['home_id']::text[]),
    ('meter_reading', 'p', ARRAY['meter_id', 'reading_timestamp']::text[], NULL::text, ARRAY[]::text[]),
    ('meter_reading', 'f', ARRAY['meter_id']::text[], 'energy_meter', ARRAY['meter_id']::text[]),
    ('automation_rule', 'p', ARRAY['rule_id']::text[], NULL::text, ARRAY[]::text[]),
    ('automation_rule', 'f', ARRAY['home_id']::text[], 'home', ARRAY['home_id']::text[]),
    ('automation_rule', 'f', ARRAY['created_by']::text[], 'app_user', ARRAY['user_id']::text[]),
    ('automation_trigger', 'p', ARRAY['rule_id', 'trigger_id']::text[], NULL::text, ARRAY[]::text[]),
    ('automation_trigger', 'f', ARRAY['rule_id']::text[], 'automation_rule', ARRAY['rule_id']::text[]),
    ('automation_action', 'p', ARRAY['rule_id', 'action_num']::text[], NULL::text, ARRAY[]::text[]),
    ('automation_action', 'f', ARRAY['rule_id']::text[], 'automation_rule', ARRAY['rule_id']::text[]),
    ('automation_action', 'f', ARRAY['device_id']::text[], 'device', ARRAY['device_id']::text[]),
    ('action_trigger', 'p', ARRAY['rule_id', 'trigger_id', 'action_num']::text[], NULL::text, ARRAY[]::text[]),
    ('action_trigger', 'f', ARRAY['rule_id', 'trigger_id']::text[], 'automation_trigger', ARRAY['rule_id', 'trigger_id']::text[]),
    ('action_trigger', 'f', ARRAY['rule_id', 'action_num']::text[], 'automation_action', ARRAY['rule_id', 'action_num']::text[]),
    ('scene', 'p', ARRAY['scene_id']::text[], NULL::text, ARRAY[]::text[]),
    ('scene', 'f', ARRAY['home_id']::text[], 'home', ARRAY['home_id']::text[]),
    ('scene', 'f', ARRAY['created_by']::text[], 'app_user', ARRAY['user_id']::text[]),
    ('scene_action', 'p', ARRAY['scene_id', 'scene_action_id']::text[], NULL::text, ARRAY[]::text[]),
    ('scene_action', 'f', ARRAY['scene_id']::text[], 'scene', ARRAY['scene_id']::text[]),
    ('scene_action', 'f', ARRAY['device_id']::text[], 'device', ARRAY['device_id']::text[]),
    ('schedule', 'p', ARRAY['schedule_id']::text[], NULL::text, ARRAY[]::text[]),
    ('schedule', 'f', ARRAY['home_id']::text[], 'home', ARRAY['home_id']::text[]),
    ('schedule', 'f', ARRAY['created_by']::text[], 'app_user', ARRAY['user_id']::text[]),
    ('schedule_scene', 'p', ARRAY['schedule_id', 'scene_id']::text[], NULL::text, ARRAY[]::text[]),
    ('schedule_scene', 'f', ARRAY['schedule_id']::text[], 'schedule', ARRAY['schedule_id']::text[]),
    ('schedule_scene', 'f', ARRAY['scene_id']::text[], 'scene', ARRAY['scene_id']::text[]),
    ('schedule_day', 'p', ARRAY['schedule_id', 'day_of_week']::text[], NULL::text, ARRAY[]::text[]),
    ('schedule_day', 'f', ARRAY['schedule_id']::text[], 'schedule', ARRAY['schedule_id']::text[]),
    ('alert_threshold', 'p', ARRAY['threshold_id']::text[], NULL::text, ARRAY[]::text[]),
    ('alert_threshold', 'f', ARRAY['home_id']::text[], 'home', ARRAY['home_id']::text[]),
    ('device_threshold', 'p', ARRAY['device_id', 'threshold_id']::text[], NULL::text, ARRAY[]::text[]),
    ('device_threshold', 'f', ARRAY['device_id']::text[], 'device', ARRAY['device_id']::text[]),
    ('device_threshold', 'f', ARRAY['threshold_id']::text[], 'alert_threshold', ARRAY['threshold_id']::text[]),
    ('alert', 'p', ARRAY['alert_id']::text[], NULL::text, ARRAY[]::text[]),
    ('alert', 'f', ARRAY['threshold_id']::text[], 'alert_threshold', ARRAY['threshold_id']::text[]),
    ('alert', 'f', ARRAY['device_id']::text[], 'device', ARRAY['device_id']::text[]),
    ('notification', 'p', ARRAY['notification_id']::text[], NULL::text, ARRAY[]::text[]),
    ('notification', 'f', ARRAY['alert_id']::text[], 'alert', ARRAY['alert_id']::text[]),
    ('notification', 'f', ARRAY['user_id']::text[], 'app_user', ARRAY['user_id']::text[]),
    ('system_event', 'p', ARRAY['event_id']::text[], NULL::text, ARRAY[]::text[]),
    ('system_event', 'f', ARRAY['home_id']::text[], 'home', ARRAY['home_id']::text[]),
    ('system_event', 'f', ARRAY['device_id']::text[], 'device', ARRAY['device_id']::text[]),
    ('utility_provider', 'p', ARRAY['provider_id']::text[], NULL::text, ARRAY[]::text[]),
    ('utility_account', 'p', ARRAY['utility_account_id']::text[], NULL::text, ARRAY[]::text[]),
    ('utility_account', 'f', ARRAY['provider_id']::text[], 'utility_provider', ARRAY['provider_id']::text[]),
    ('utility_account', 'f', ARRAY['home_id']::text[], 'home', ARRAY['home_id']::text[]),
    ('bill_plan', 'p', ARRAY['bill_plan_id']::text[], NULL::text, ARRAY[]::text[]),
    ('bill_plan', 'f', ARRAY['provider_id']::text[], 'utility_provider', ARRAY['provider_id']::text[]),
    ('bill_rate', 'p', ARRAY['rate_id']::text[], NULL::text, ARRAY[]::text[]),
    ('bill_rate', 'f', ARRAY['bill_plan_id']::text[], 'bill_plan', ARRAY['bill_plan_id']::text[]),
    ('billing_period', 'p', ARRAY['utility_account_id', 'period_id']::text[], NULL::text, ARRAY[]::text[]),
    ('billing_period', 'f', ARRAY['utility_account_id']::text[], 'utility_account', ARRAY['utility_account_id']::text[]),
    ('energy_bill', 'p', ARRAY['utility_account_id', 'period_id']::text[], NULL::text, ARRAY[]::text[]),
    ('energy_bill', 'f', ARRAY['utility_account_id', 'period_id']::text[], 'billing_period', ARRAY['utility_account_id', 'period_id']::text[]),
    ('energy_bill', 'f', ARRAY['bill_plan_id']::text[], 'bill_plan', ARRAY['bill_plan_id']::text[]),
    ('payment', 'p', ARRAY['utility_account_id', 'period_id', 'payment_id']::text[], NULL::text, ARRAY[]::text[]),
    ('payment', 'u', ARRAY['transaction_reference']::text[], NULL::text, ARRAY[]::text[]),
    ('payment', 'f', ARRAY['utility_account_id', 'period_id']::text[], 'energy_bill', ARRAY['utility_account_id', 'period_id']::text[]),
    ('energy_source', 'p', ARRAY['source_id']::text[], NULL::text, ARRAY[]::text[]),
    ('energy_source', 'f', ARRAY['home_id']::text[], 'home', ARRAY['home_id']::text[]),
    ('inverter', 'p', ARRAY['inverter_id']::text[], NULL::text, ARRAY[]::text[]),
    ('inverter', 'u', ARRAY['device_id']::text[], NULL::text, ARRAY[]::text[]),
    ('inverter', 'f', ARRAY['device_id']::text[], 'device', ARRAY['device_id']::text[]),
    ('storage_unit', 'p', ARRAY['storage_id']::text[], NULL::text, ARRAY[]::text[]),
    ('storage_unit', 'u', ARRAY['device_id']::text[], NULL::text, ARRAY[]::text[]),
    ('storage_unit', 'f', ARRAY['device_id']::text[], 'device', ARRAY['device_id']::text[]),
    ('storage_unit', 'f', ARRAY['inverter_id']::text[], 'inverter', ARRAY['inverter_id']::text[]),
    ('der_telemetry', 'p', ARRAY['inverter_id', 'timestamp']::text[], NULL::text, ARRAY[]::text[]),
    ('der_telemetry', 'f', ARRAY['inverter_id']::text[], 'inverter', ARRAY['inverter_id']::text[]),
    ('der_telemetry', 'f', ARRAY['source_id']::text[], 'energy_source', ARRAY['source_id']::text[]),
    ('der_telemetry', 'f', ARRAY['storage_id']::text[], 'storage_unit', ARRAY['storage_id']::text[]),
    ('source_storage', 'p', ARRAY['source_id', 'storage_id']::text[], NULL::text, ARRAY[]::text[]),
    ('source_storage', 'f', ARRAY['source_id']::text[], 'energy_source', ARRAY['source_id']::text[]),
    ('source_storage', 'f', ARRAY['storage_id']::text[], 'storage_unit', ARRAY['storage_id']::text[]),
    ('inverter_source', 'p', ARRAY['source_id', 'inverter_id']::text[], NULL::text, ARRAY[]::text[]),
    ('inverter_source', 'f', ARRAY['source_id']::text[], 'energy_source', ARRAY['source_id']::text[]),
    ('inverter_source', 'f', ARRAY['inverter_id']::text[], 'inverter', ARRAY['inverter_id']::text[])
),

expected_checks(table_name, check_count) AS (
    VALUES
    ('app_user', 2),
    ('role', 0),
    ('permission', 2),
    ('role_permission', 0),
    ('postal_area', 0),
    ('home', 2),
    ('floor', 0),
    ('room', 1),
    ('zone', 0),
    ('zone_room', 0),
    ('user_role', 2),
    ('access_grant', 2),
    ('device_type', 0),
    ('device_model', 1),
    ('device', 1),
    ('device_state', 2),
    ('device_connection', 3),
    ('device_command', 2),
    ('device_maintenance', 4),
    ('firmware', 0),
    ('firmware_compatibility', 0),
    ('firmware_update', 2),
    ('audit_log', 2),
    ('energy_reading', 5),
    ('energy_usage_session', 3),
    ('energy_meter', 2),
    ('meter_reading', 2),
    ('automation_rule', 1),
    ('automation_trigger', 2),
    ('automation_action', 2),
    ('action_trigger', 0),
    ('scene', 1),
    ('scene_action', 2),
    ('schedule', 2),
    ('schedule_scene', 0),
    ('schedule_day', 1),
    ('alert_threshold', 2),
    ('device_threshold', 0),
    ('alert', 2),
    ('notification', 3),
    ('system_event', 2),
    ('utility_provider', 0),
    ('utility_account', 2),
    ('bill_plan', 1),
    ('bill_rate', 6),
    ('billing_period', 2),
    ('energy_bill', 4),
    ('payment', 2),
    ('energy_source', 4),
    ('inverter', 4),
    ('storage_unit', 4),
    ('der_telemetry', 4),
    ('source_storage', 0),
    ('inverter_source', 0)
),

column_matches AS (
    SELECT e.table_name, e.column_name, EXISTS (
        SELECT 1
        FROM pg_catalog.pg_class cl
        JOIN pg_catalog.pg_namespace ns ON ns.oid = cl.relnamespace
        JOIN pg_catalog.pg_attribute a ON a.attrelid = cl.oid
        WHERE ns.nspname = 'public' AND cl.relname = e.table_name
          AND cl.relkind = 'r' AND a.attname = e.column_name
          AND a.attnum = e.ordinal AND NOT a.attisdropped
          AND pg_catalog.format_type(a.atttypid, a.atttypmod) = e.data_type
          AND a.attnotnull = e.not_null AND (a.attidentity = 'd') = e.is_identity
    ) AS matches
    FROM expected_columns e
),

key_matches AS (
    SELECT e.table_name, e.key_kind, e.key_columns, EXISTS (
        SELECT 1
        FROM pg_catalog.pg_constraint c
        JOIN pg_catalog.pg_class cl ON cl.oid = c.conrelid
        JOIN pg_catalog.pg_namespace ns ON ns.oid = cl.relnamespace
        WHERE ns.nspname = 'public' AND cl.relname = e.table_name
          AND c.contype::text = e.key_kind AND c.convalidated
          AND ARRAY(
              SELECT a.attname::text
              FROM unnest(c.conkey) WITH ORDINALITY AS k(attnum, ord)
              JOIN pg_catalog.pg_attribute a ON a.attrelid = c.conrelid AND a.attnum = k.attnum
              ORDER BY k.ord
          ) = e.key_columns
          AND (e.key_kind <> 'f' OR (
              EXISTS (
                  SELECT 1 FROM pg_catalog.pg_class ref
                  JOIN pg_catalog.pg_namespace nr ON nr.oid = ref.relnamespace
                  WHERE ref.oid = c.confrelid AND nr.nspname = 'public'
                    AND ref.relname = e.reference_table
              )
              AND ARRAY(
                  SELECT a.attname::text
                  FROM unnest(c.confkey) WITH ORDINALITY AS k(attnum, ord)
                  JOIN pg_catalog.pg_attribute a ON a.attrelid = c.confrelid AND a.attnum = k.attnum
                  ORDER BY k.ord
              ) = e.reference_columns
          ))
    ) AS matches
    FROM expected_keys e
),

public_constraints AS (
    SELECT c.*, cl.relname AS table_name
    FROM pg_catalog.pg_constraint c
    JOIN pg_catalog.pg_class cl ON cl.oid = c.conrelid
    JOIN pg_catalog.pg_namespace ns ON ns.oid = cl.relnamespace
    WHERE ns.nspname = 'public' AND cl.relkind = 'r'
),

check_matches AS (
    SELECT e.table_name, e.check_count = (
        SELECT count(*) FROM public_constraints c
        WHERE c.table_name = e.table_name AND c.contype = 'c' AND c.convalidated
    ) AS matches
    FROM expected_checks e
),

fixture_app_user AS (
    SELECT * FROM jsonb_populate_recordset(NULL::public.app_user,
        $fixture$[{"user_id":1,"first_name":"Mariam","last_name":"Hassan","email":"user1@example.test","birthdate":"1992-04-12","phone_number":"+200000000001","gender":"Female","password_hash":"DEMO_ONLY_01","mfa_method":"TOTP","status":"Active","created_at":"2026-10-01","last_login":"2026-12-20 09:00:00"},{"user_id":2,"first_name":"Omar","last_name":"Ali","email":"user2@example.test","birthdate":"1993-04-12","phone_number":"+200000000002","gender":"Male","password_hash":"DEMO_ONLY_02","mfa_method":"TOTP","status":"Active","created_at":"2026-10-01","last_login":"2026-12-20 09:00:00"},{"user_id":3,"first_name":"Nour","last_name":"Samir","email":"user3@example.test","birthdate":"1994-04-12","phone_number":"+200000000003","gender":"Female","password_hash":"DEMO_ONLY_03","mfa_method":"None","status":"Active","created_at":"2026-10-01","last_login":"2026-12-20 09:00:00"},{"user_id":4,"first_name":"Youssef","last_name":"Adel","email":"user4@example.test","birthdate":"1995-04-12","phone_number":"+200000000004","gender":"Male","password_hash":"DEMO_ONLY_04","mfa_method":"TOTP","status":"Active","created_at":"2026-10-01","last_login":"2026-12-20 09:00:00"},{"user_id":5,"first_name":"Salma","last_name":"Ibrahim","email":"user5@example.test","birthdate":"1996-04-12","phone_number":"+200000000005","gender":"Female","password_hash":"DEMO_ONLY_05","mfa_method":"None","status":"Active","created_at":"2026-10-01","last_login":"2026-12-20 09:00:00"},{"user_id":6,"first_name":"Adam","last_name":"Omar","email":"user6@example.test","birthdate":"2014-05-10","phone_number":"+200000000006","gender":"Male","password_hash":"DEMO_ONLY_06","mfa_method":"None","status":"Active","created_at":"2026-10-01","last_login":"2026-12-20 09:00:00"},{"user_id":7,"first_name":"Laila","last_name":"Mahmoud","email":"user7@example.test","birthdate":"1998-04-12","phone_number":"+200000000007","gender":"Female","password_hash":"DEMO_ONLY_07","mfa_method":"None","status":"Suspended","created_at":"2026-10-01","last_login":"2026-12-05 14:00:00"},{"user_id":8,"first_name":"Hana","last_name":"Kamal","email":"user8@example.test","birthdate":"1999-04-12","phone_number":"+200000000008","gender":"Female","password_hash":"DEMO_ONLY_08","mfa_method":"TOTP","status":"Active","created_at":"2026-10-01","last_login":"2026-12-20 09:00:00"}]$fixture$::jsonb)
),

fixture_role AS (
    SELECT * FROM jsonb_populate_recordset(NULL::public.role,
        $fixture$[{"role_id":1,"role_name":"Home Owner","description":"Manage home and devices","is_system_role":true},{"role_id":2,"role_name":"Resident","description":"Use authorized devices","is_system_role":true},{"role_id":3,"role_name":"Guest","description":"Temporary access","is_system_role":true},{"role_id":4,"role_name":"Child","description":"Restricted device control","is_system_role":true}]$fixture$::jsonb)
),

fixture_permission AS (
    SELECT * FROM jsonb_populate_recordset(NULL::public.permission,
        $fixture$[{"permission_id":1,"permission_code":"device:view","resource_type":"Device","risk_level":"Low","description":"View devices"},{"permission_id":2,"permission_code":"device:control","resource_type":"Device","risk_level":"Medium","description":"Control devices"},{"permission_id":3,"permission_code":"device:manage","resource_type":"Device","risk_level":"High","description":"Register or edit devices"},{"permission_id":4,"permission_code":"room:view","resource_type":"Room","risk_level":"Low","description":"View assigned rooms"},{"permission_id":5,"permission_code":"automation:manage","resource_type":"Automation","risk_level":"High","description":"Manage automation"},{"permission_id":6,"permission_code":"billing:view","resource_type":"Billing","risk_level":"Medium","description":"View energy bills"},{"permission_id":7,"permission_code":"device:unlock","resource_type":"Device","risk_level":"Critical","description":"Unlock permitted devices"}]$fixture$::jsonb)
),

fixture_role_permission AS (
    SELECT * FROM jsonb_populate_recordset(NULL::public.role_permission,
        $fixture$[{"role_id":1,"permission_id":1},{"role_id":1,"permission_id":2},{"role_id":1,"permission_id":3},{"role_id":1,"permission_id":4},{"role_id":1,"permission_id":5},{"role_id":1,"permission_id":6},{"role_id":1,"permission_id":7},{"role_id":2,"permission_id":1},{"role_id":2,"permission_id":2},{"role_id":2,"permission_id":4},{"role_id":2,"permission_id":6},{"role_id":3,"permission_id":1},{"role_id":3,"permission_id":4},{"role_id":4,"permission_id":1},{"role_id":4,"permission_id":4}]$fixture$::jsonb)
),

fixture_postal_area AS (
    SELECT * FROM jsonb_populate_recordset(NULL::public.postal_area,
        $fixture$[{"country":"Egypt","postal_code":"11511","city":"Cairo"},{"country":"Egypt","postal_code":"21500","city":"Alexandria"},{"country":"Egypt","postal_code":"32511","city":"Shebin El-Kom"}]$fixture$::jsonb)
),

fixture_home AS (
    SELECT * FROM jsonb_populate_recordset(NULL::public.home,
        $fixture$[{"home_id":1,"home_name":"Nile House","address":"Demo Street 1","country":"Egypt","postal_code":"11511","home_type":"Residential","created_at":"2026-10-01","status":"Active"},{"home_id":2,"home_name":"Sea View Home","address":"Demo Street 2","country":"Egypt","postal_code":"21500","home_type":"Residential","created_at":"2026-10-01","status":"Active"},{"home_id":3,"home_name":"Green Villa","address":"Demo Street 3","country":"Egypt","postal_code":"32511","home_type":"Residential","created_at":"2026-11-01","status":"Active"},{"home_id":4,"home_name":"Studio Flat","address":"Demo Street 4","country":"Egypt","postal_code":"11511","home_type":"Residential","created_at":"2026-11-01","status":"Inactive"}]$fixture$::jsonb)
),

fixture_floor AS (
    SELECT * FROM jsonb_populate_recordset(NULL::public.floor,
        $fixture$[{"floor_id":1,"floor_name":"Ground Floor","floor_number":0,"description":"Common living area","home_id":1},{"floor_id":2,"floor_name":"First Floor","floor_number":1,"description":"Bedrooms","home_id":1},{"floor_id":3,"floor_name":"Ground Floor","floor_number":0,"description":"Main floor","home_id":2},{"floor_id":4,"floor_name":"Ground Floor","floor_number":0,"description":"Main floor","home_id":3},{"floor_id":5,"floor_name":"First Floor","floor_number":1,"description":"Private floor","home_id":3},{"floor_id":6,"floor_name":"Ground Floor","floor_number":0,"description":"Studio level","home_id":4}]$fixture$::jsonb)
),

fixture_room AS (
    SELECT * FROM jsonb_populate_recordset(NULL::public.room,
        $fixture$[{"room_id":1,"room_name":"Living Room","room_type":"Living Room","description":"Living Room area","status":"Active","floor_id":1},{"room_id":2,"room_name":"Kitchen","room_type":"Kitchen","description":"Kitchen area","status":"Active","floor_id":1},{"room_id":3,"room_name":"Bedroom","room_type":"Bedroom","description":"Bedroom area","status":"Active","floor_id":2},{"room_id":4,"room_name":"Study","room_type":"Study","description":"Study area","status":"Active","floor_id":2},{"room_id":5,"room_name":"Living Room","room_type":"Living Room","description":"Living Room area","status":"Active","floor_id":3},{"room_id":6,"room_name":"Kitchen","room_type":"Kitchen","description":"Kitchen area","status":"Active","floor_id":3},{"room_id":7,"room_name":"Balcony","room_type":"Outdoor","description":"Balcony area","status":"Active","floor_id":3},{"room_id":8,"room_name":"Living Room","room_type":"Living Room","description":"Living Room area","status":"Active","floor_id":4},{"room_id":9,"room_name":"Bedroom","room_type":"Bedroom","description":"Bedroom area","status":"Active","floor_id":5},{"room_id":10,"room_name":"Garage","room_type":"Garage","description":"Garage area","status":"Active","floor_id":4},{"room_id":11,"room_name":"Studio","room_type":"Living Room","description":"Studio area","status":"Inactive","floor_id":6}]$fixture$::jsonb)
),

fixture_zone AS (
    SELECT * FROM jsonb_populate_recordset(NULL::public.zone,
        $fixture$[{"zone_id":1,"zone_name":"Common Zone","description":"Common Zone rooms","home_id":1},{"zone_id":2,"zone_name":"Private Zone","description":"Private Zone rooms","home_id":1},{"zone_id":3,"zone_name":"Living Zone","description":"Living Zone rooms","home_id":2},{"zone_id":4,"zone_name":"Outdoor Zone","description":"Outdoor Zone rooms","home_id":2},{"zone_id":5,"zone_name":"Living Zone","description":"Living Zone rooms","home_id":3},{"zone_id":6,"zone_name":"Renewable Zone","description":"Renewable Zone rooms","home_id":3},{"zone_id":7,"zone_name":"Studio Zone","description":"Studio Zone rooms","home_id":4}]$fixture$::jsonb)
),

fixture_zone_room AS (
    SELECT * FROM jsonb_populate_recordset(NULL::public.zone_room,
        $fixture$[{"zone_id":1,"room_id":1},{"zone_id":1,"room_id":2},{"zone_id":2,"room_id":3},{"zone_id":2,"room_id":4},{"zone_id":3,"room_id":5},{"zone_id":3,"room_id":6},{"zone_id":4,"room_id":7},{"zone_id":5,"room_id":8},{"zone_id":5,"room_id":9},{"zone_id":6,"room_id":10},{"zone_id":7,"room_id":11}]$fixture$::jsonb)
),

fixture_user_role AS (
    SELECT * FROM jsonb_populate_recordset(NULL::public.user_role,
        $fixture$[{"user_id":1,"home_id":1,"role_id":1,"status":"Active","valid_from":"2026-11-01","valid_until":null},{"user_id":2,"home_id":2,"role_id":1,"status":"Active","valid_from":"2026-11-01","valid_until":null},{"user_id":3,"home_id":1,"role_id":2,"status":"Active","valid_from":"2026-11-01","valid_until":null},{"user_id":3,"home_id":2,"role_id":3,"status":"Active","valid_from":"2026-11-01","valid_until":"2026-12-31"},{"user_id":4,"home_id":3,"role_id":1,"status":"Active","valid_from":"2026-11-01","valid_until":null},{"user_id":5,"home_id":2,"role_id":2,"status":"Active","valid_from":"2026-11-01","valid_until":null},{"user_id":6,"home_id":1,"role_id":4,"status":"Active","valid_from":"2026-11-01","valid_until":null},{"user_id":7,"home_id":3,"role_id":3,"status":"Revoked","valid_from":"2026-11-01","valid_until":"2026-12-10"},{"user_id":8,"home_id":4,"role_id":1,"status":"Active","valid_from":"2026-11-01","valid_until":null},{"user_id":1,"home_id":3,"role_id":3,"status":"Active","valid_from":"2026-11-01","valid_until":"2026-12-31"}]$fixture$::jsonb)
),

fixture_access_grant AS (
    SELECT * FROM jsonb_populate_recordset(NULL::public.access_grant,
        $fixture$[{"access_grant_id":1,"valid_from":"2026-12-01","valid_until":"2026-12-31","status":"Active","user_id":3,"home_id":2,"room_id":5,"zone_id":null},{"access_grant_id":2,"valid_from":"2026-12-01","valid_until":"2026-12-31","status":"Active","user_id":3,"home_id":2,"room_id":null,"zone_id":3},{"access_grant_id":3,"valid_from":"2026-12-01","valid_until":"2026-12-31","status":"Active","user_id":6,"home_id":1,"room_id":3,"zone_id":null},{"access_grant_id":4,"valid_from":"2026-11-01","valid_until":"2026-12-10","status":"Revoked","user_id":7,"home_id":3,"room_id":null,"zone_id":5},{"access_grant_id":5,"valid_from":"2026-12-01","valid_until":"2026-12-31","status":"Active","user_id":1,"home_id":3,"room_id":null,"zone_id":5}]$fixture$::jsonb)
),

fixture_device_type AS (
    SELECT * FROM jsonb_populate_recordset(NULL::public.device_type,
        $fixture$[{"device_type_id":1,"type_name":"Light","description":"Smart lighting","energy_monitoring_supported":true,"controllable":true},{"device_type_id":2,"type_name":"AC","description":"Air conditioner","energy_monitoring_supported":true,"controllable":true},{"device_type_id":3,"type_name":"Refrigerator","description":"Cooling appliance","energy_monitoring_supported":true,"controllable":false},{"device_type_id":4,"type_name":"TV","description":"Smart television","energy_monitoring_supported":true,"controllable":true},{"device_type_id":5,"type_name":"Plug","description":"Smart power plug","energy_monitoring_supported":true,"controllable":true},{"device_type_id":6,"type_name":"Inverter","description":"DC to AC inverter","energy_monitoring_supported":true,"controllable":true},{"device_type_id":7,"type_name":"Battery","description":"Energy storage","energy_monitoring_supported":true,"controllable":false},{"device_type_id":8,"type_name":"EV Charger","description":"Electric vehicle charger","energy_monitoring_supported":true,"controllable":true},{"device_type_id":9,"type_name":"Hub","description":"Home controller","energy_monitoring_supported":true,"controllable":true}]$fixture$::jsonb)
),

fixture_device_model AS (
    SELECT * FROM jsonb_populate_recordset(NULL::public.device_model,
        $fixture$[{"manufacturer":"DemoTech","model":"LED-12","device_type_id":1,"power_rating":12},{"manufacturer":"DemoTech","model":"AC-1500","device_type_id":2,"power_rating":1500},{"manufacturer":"FrostLab","model":"FR-180","device_type_id":3,"power_rating":180},{"manufacturer":"VisionLab","model":"TV-110","device_type_id":4,"power_rating":110},{"manufacturer":"DemoTech","model":"PLUG-2000","device_type_id":5,"power_rating":2000},{"manufacturer":"SolarLab","model":"INV-5000","device_type_id":6,"power_rating":5000},{"manufacturer":"SolarLab","model":"BAT-5000","device_type_id":7,"power_rating":2500},{"manufacturer":"ChargeLab","model":"EV-3600","device_type_id":8,"power_rating":3600},{"manufacturer":"DemoTech","model":"HUB-10","device_type_id":9,"power_rating":10}]$fixture$::jsonb)
),

fixture_device AS (
    SELECT * FROM jsonb_populate_recordset(NULL::public.device,
        $fixture$[{"device_id":1,"device_name":"Living Light","serial_number":"SHEMS-SN-0001","manufacturer":"DemoTech","model":"LED-12","installation_date":"2026-11-01","status":"Online","firmware_version":"2.0","room_id":1,"home_id":1},{"device_id":2,"device_name":"Living AC","serial_number":"SHEMS-SN-0002","manufacturer":"DemoTech","model":"AC-1500","installation_date":"2026-11-01","status":"Online","firmware_version":"1.0","room_id":1,"home_id":1},{"device_id":3,"device_name":"Kitchen Fridge","serial_number":"SHEMS-SN-0003","manufacturer":"FrostLab","model":"FR-180","installation_date":"2026-11-01","status":"Online","firmware_version":"1.0","room_id":2,"home_id":1},{"device_id":4,"device_name":"Bedroom Light","serial_number":"SHEMS-SN-0004","manufacturer":"DemoTech","model":"LED-12","installation_date":"2026-11-01","status":"Offline","firmware_version":"1.0","room_id":3,"home_id":1},{"device_id":5,"device_name":"Living TV","serial_number":"SHEMS-SN-0005","manufacturer":"VisionLab","model":"TV-110","installation_date":"2026-11-01","status":"Online","firmware_version":"1.0","room_id":1,"home_id":1},{"device_id":6,"device_name":"Study Plug","serial_number":"SHEMS-SN-0006","manufacturer":"DemoTech","model":"PLUG-2000","installation_date":"2026-11-01","status":"Faulty","firmware_version":"1.0","room_id":null,"home_id":1},{"device_id":7,"device_name":"Home Hub","serial_number":"SHEMS-SN-0007","manufacturer":"DemoTech","model":"HUB-10","installation_date":"2026-11-01","status":"Online","firmware_version":"2.0","room_id":null,"home_id":1},{"device_id":8,"device_name":"Sea Living AC","serial_number":"SHEMS-SN-0008","manufacturer":"DemoTech","model":"AC-1500","installation_date":"2026-11-01","status":"Online","firmware_version":"2.0","room_id":5,"home_id":2},{"device_id":9,"device_name":"Sea Kitchen Fridge","serial_number":"SHEMS-SN-0009","manufacturer":"FrostLab","model":"FR-180","installation_date":"2026-11-01","status":"Online","firmware_version":"1.0","room_id":6,"home_id":2},{"device_id":10,"device_name":"Sea Living Light","serial_number":"SHEMS-SN-0010","manufacturer":"DemoTech","model":"LED-12","installation_date":"2026-11-01","status":"Online","firmware_version":"2.0","room_id":5,"home_id":2},{"device_id":11,"device_name":"Balcony Light","serial_number":"SHEMS-SN-0011","manufacturer":"DemoTech","model":"LED-12","installation_date":"2026-11-01","status":"Offline","firmware_version":"1.0","room_id":7,"home_id":2},{"device_id":12,"device_name":"EV Charger","serial_number":"SHEMS-SN-0012","manufacturer":"ChargeLab","model":"EV-3600","installation_date":"2026-11-01","status":"Online","firmware_version":"2.0","room_id":null,"home_id":2},{"device_id":13,"device_name":"Villa Living Light","serial_number":"SHEMS-SN-0013","manufacturer":"DemoTech","model":"LED-12","installation_date":"2026-11-01","status":"Online","firmware_version":"2.0","room_id":8,"home_id":3},{"device_id":14,"device_name":"Villa Bedroom AC","serial_number":"SHEMS-SN-0014","manufacturer":"DemoTech","model":"AC-1500","installation_date":"2026-11-01","status":"Online","firmware_version":"1.0","room_id":9,"home_id":3},{"device_id":15,"device_name":"Villa Inverter","serial_number":"SHEMS-SN-0015","manufacturer":"SolarLab","model":"INV-5000","installation_date":"2026-11-01","status":"Online","firmware_version":"2.0","room_id":10,"home_id":3},{"device_id":16,"device_name":"Villa Battery","serial_number":"SHEMS-SN-0016","manufacturer":"SolarLab","model":"BAT-5000","installation_date":"2026-11-01","status":"Online","firmware_version":"1.0","room_id":10,"home_id":3},{"device_id":17,"device_name":"Villa Plug","serial_number":"SHEMS-SN-0017","manufacturer":"DemoTech","model":"PLUG-2000","installation_date":"2026-11-01","status":"Online","firmware_version":"2.0","room_id":8,"home_id":3},{"device_id":18,"device_name":"Villa TV","serial_number":"SHEMS-SN-0018","manufacturer":"VisionLab","model":"TV-110","installation_date":"2026-11-01","status":"Faulty","firmware_version":"1.0","room_id":8,"home_id":3},{"device_id":19,"device_name":"Sea Inverter","serial_number":"SHEMS-SN-0019","manufacturer":"SolarLab","model":"INV-5000","installation_date":"2026-11-01","status":"Online","firmware_version":"2.0","room_id":null,"home_id":2},{"device_id":20,"device_name":"Sea Battery","serial_number":"SHEMS-SN-0020","manufacturer":"SolarLab","model":"BAT-5000","installation_date":"2026-11-01","status":"Online","firmware_version":"1.0","room_id":null,"home_id":2}]$fixture$::jsonb)
),

fixture_device_state AS (
    SELECT * FROM jsonb_populate_recordset(NULL::public.device_state,
        $fixture$[{"device_id":1,"state_id":1,"state_time":"2026-12-18 18:00:00","power_state":"ON","current_value":6.0,"temperature":null,"brightness":75,"mode":"Normal"},{"device_id":1,"state_id":2,"state_time":"2026-12-19 18:00:00","power_state":"ON","current_value":6.0,"temperature":null,"brightness":75,"mode":"Normal"},{"device_id":1,"state_id":3,"state_time":"2026-12-20 18:00:00","power_state":"ON","current_value":6.0,"temperature":null,"brightness":75,"mode":"Normal"},{"device_id":2,"state_id":1,"state_time":"2026-12-18 18:00:00","power_state":"ON","current_value":750.0,"temperature":24,"brightness":null,"mode":"Normal"},{"device_id":2,"state_id":2,"state_time":"2026-12-19 18:00:00","power_state":"ON","current_value":750.0,"temperature":24,"brightness":null,"mode":"Normal"},{"device_id":2,"state_id":3,"state_time":"2026-12-20 18:00:00","power_state":"ON","current_value":750.0,"temperature":24,"brightness":null,"mode":"Normal"},{"device_id":3,"state_id":1,"state_time":"2026-12-18 18:00:00","power_state":"ON","current_value":90.0,"temperature":null,"brightness":null,"mode":"Normal"},{"device_id":3,"state_id":2,"state_time":"2026-12-19 18:00:00","power_state":"ON","current_value":90.0,"temperature":null,"brightness":null,"mode":"Normal"},{"device_id":3,"state_id":3,"state_time":"2026-12-20 18:00:00","power_state":"ON","current_value":90.0,"temperature":null,"brightness":null,"mode":"Normal"},{"device_id":4,"state_id":1,"state_time":"2026-12-18 18:00:00","power_state":"ON","current_value":6.0,"temperature":null,"brightness":75,"mode":"Normal"},{"device_id":4,"state_id":2,"state_time":"2026-12-19 18:00:00","power_state":"ON","current_value":6.0,"temperature":null,"brightness":75,"mode":"Normal"},{"device_id":4,"state_id":3,"state_time":"2026-12-20 18:00:00","power_state":"OFF","current_value":0,"temperature":null,"brightness":0,"mode":"Standby"},{"device_id":5,"state_id":1,"state_time":"2026-12-18 18:00:00","power_state":"ON","current_value":55.0,"temperature":null,"brightness":null,"mode":"Normal"},{"device_id":5,"state_id":2,"state_time":"2026-12-19 18:00:00","power_state":"ON","current_value":55.0,"temperature":null,"brightness":null,"mode":"Normal"},{"device_id":5,"state_id":3,"state_time":"2026-12-20 18:00:00","power_state":"ON","current_value":55.0,"temperature":null,"brightness":null,"mode":"Normal"},{"device_id":6,"state_id":1,"state_time":"2026-12-18 18:00:00","power_state":"OFF","current_value":0,"temperature":null,"brightness":null,"mode":"Standby"},{"device_id":6,"state_id":2,"state_time":"2026-12-19 18:00:00","power_state":"OFF","current_value":0,"temperature":null,"brightness":null,"mode":"Standby"},{"device_id":6,"state_id":3,"state_time":"2026-12-20 18:00:00","power_state":"OFF","current_value":0,"temperature":null,"brightness":null,"mode":"Standby"},{"device_id":7,"state_id":1,"state_time":"2026-12-18 18:00:00","power_state":"ON","current_value":5.0,"temperature":null,"brightness":null,"mode":"Normal"},{"device_id":7,"state_id":2,"state_time":"2026-12-19 18:00:00","power_state":"ON","current_value":5.0,"temperature":null,"brightness":null,"mode":"Normal"},{"device_id":7,"state_id":3,"state_time":"2026-12-20 18:00:00","power_state":"ON","current_value":5.0,"temperature":null,"brightness":null,"mode":"Normal"},{"device_id":8,"state_id":1,"state_time":"2026-12-18 18:00:00","power_state":"ON","current_value":750.0,"temperature":24,"brightness":null,"mode":"Normal"},{"device_id":8,"state_id":2,"state_time":"2026-12-19 18:00:00","power_state":"ON","current_value":750.0,"temperature":24,"brightness":null,"mode":"Normal"},{"device_id":8,"state_id":3,"state_time":"2026-12-20 18:00:00","power_state":"ON","current_value":750.0,"temperature":24,"brightness":null,"mode":"Normal"},{"device_id":9,"state_id":1,"state_time":"2026-12-18 18:00:00","power_state":"ON","current_value":90.0,"temperature":null,"brightness":null,"mode":"Normal"},{"device_id":9,"state_id":2,"state_time":"2026-12-19 18:00:00","power_state":"ON","current_value":90.0,"temperature":null,"brightness":null,"mode":"Normal"},{"device_id":9,"state_id":3,"state_time":"2026-12-20 18:00:00","power_state":"ON","current_value":90.0,"temperature":null,"brightness":null,"mode":"Normal"},{"device_id":10,"state_id":1,"state_time":"2026-12-18 18:00:00","power_state":"ON","current_value":6.0,"temperature":null,"brightness":75,"mode":"Normal"},{"device_id":10,"state_id":2,"state_time":"2026-12-19 18:00:00","power_state":"ON","current_value":6.0,"temperature":null,"brightness":75,"mode":"Normal"},{"device_id":10,"state_id":3,"state_time":"2026-12-20 18:00:00","power_state":"ON","current_value":6.0,"temperature":null,"brightness":75,"mode":"Normal"},{"device_id":11,"state_id":1,"state_time":"2026-12-18 18:00:00","power_state":"ON","current_value":6.0,"temperature":null,"brightness":75,"mode":"Normal"},{"device_id":11,"state_id":2,"state_time":"2026-12-19 18:00:00","power_state":"ON","current_value":6.0,"temperature":null,"brightness":75,"mode":"Normal"},{"device_id":11,"state_id":3,"state_time":"2026-12-20 18:00:00","power_state":"OFF","current_value":0,"temperature":null,"brightness":0,"mode":"Standby"},{"device_id":12,"state_id":1,"state_time":"2026-12-18 18:00:00","power_state":"ON","current_value":1800.0,"temperature":null,"brightness":null,"mode":"Normal"},{"device_id":12,"state_id":2,"state_time":"2026-12-19 18:00:00","power_state":"ON","current_value":1800.0,"temperature":null,"brightness":null,"mode":"Normal"},{"device_id":12,"state_id":3,"state_time":"2026-12-20 18:00:00","power_state":"ON","current_value":1800.0,"temperature":null,"brightness":null,"mode":"Normal"},{"device_id":13,"state_id":1,"state_time":"2026-12-18 18:00:00","power_state":"ON","current_value":6.0,"temperature":null,"brightness":75,"mode":"Normal"},{"device_id":13,"state_id":2,"state_time":"2026-12-19 18:00:00","power_state":"ON","current_value":6.0,"temperature":null,"brightness":75,"mode":"Normal"},{"device_id":13,"state_id":3,"state_time":"2026-12-20 18:00:00","power_state":"ON","current_value":6.0,"temperature":null,"brightness":75,"mode":"Normal"},{"device_id":14,"state_id":1,"state_time":"2026-12-18 18:00:00","power_state":"ON","current_value":750.0,"temperature":24,"brightness":null,"mode":"Normal"},{"device_id":14,"state_id":2,"state_time":"2026-12-19 18:00:00","power_state":"ON","current_value":750.0,"temperature":24,"brightness":null,"mode":"Normal"},{"device_id":14,"state_id":3,"state_time":"2026-12-20 18:00:00","power_state":"ON","current_value":750.0,"temperature":24,"brightness":null,"mode":"Normal"},{"device_id":17,"state_id":1,"state_time":"2026-12-18 18:00:00","power_state":"ON","current_value":1000.0,"temperature":null,"brightness":null,"mode":"Normal"},{"device_id":17,"state_id":2,"state_time":"2026-12-19 18:00:00","power_state":"ON","current_value":1000.0,"temperature":null,"brightness":null,"mode":"Normal"},{"device_id":17,"state_id":3,"state_time":"2026-12-20 18:00:00","power_state":"ON","current_value":1000.0,"temperature":null,"brightness":null,"mode":"Normal"},{"device_id":18,"state_id":1,"state_time":"2026-12-18 18:00:00","power_state":"OFF","current_value":0,"temperature":null,"brightness":null,"mode":"Standby"},{"device_id":18,"state_id":2,"state_time":"2026-12-19 18:00:00","power_state":"OFF","current_value":0,"temperature":null,"brightness":null,"mode":"Standby"},{"device_id":18,"state_id":3,"state_time":"2026-12-20 18:00:00","power_state":"OFF","current_value":0,"temperature":null,"brightness":null,"mode":"Standby"},{"device_id":15,"state_id":1,"state_time":"2026-12-20 18:00:00","power_state":"ON","current_value":null,"temperature":null,"brightness":null,"mode":"Normal"},{"device_id":16,"state_id":1,"state_time":"2026-12-20 18:00:00","power_state":"ON","current_value":null,"temperature":null,"brightness":null,"mode":"Normal"},{"device_id":19,"state_id":1,"state_time":"2026-12-20 18:00:00","power_state":"ON","current_value":null,"temperature":null,"brightness":null,"mode":"Normal"},{"device_id":20,"state_id":1,"state_time":"2026-12-20 18:00:00","power_state":"ON","current_value":null,"temperature":null,"brightness":null,"mode":"Normal"}]$fixture$::jsonb)
),

fixture_device_connection AS (
    SELECT * FROM jsonb_populate_recordset(NULL::public.device_connection,
        $fixture$[{"device_id":1,"connection_num":1,"connection_type":"Wi-Fi","network_name":"DemoHome1","ip_address":"192.0.2.1","connected_at":"2026-12-17 08:00:00","disconnected_at":null,"status":"Connected"},{"device_id":2,"connection_num":1,"connection_type":"Wi-Fi","network_name":"DemoHome1","ip_address":"192.0.2.2","connected_at":"2026-12-17 08:00:00","disconnected_at":null,"status":"Connected"},{"device_id":3,"connection_num":1,"connection_type":"Wi-Fi","network_name":"DemoHome1","ip_address":"192.0.2.3","connected_at":"2026-12-17 08:00:00","disconnected_at":null,"status":"Connected"},{"device_id":4,"connection_num":1,"connection_type":"Wi-Fi","network_name":"DemoHome1","ip_address":"192.0.2.4","connected_at":"2026-12-17 08:00:00","disconnected_at":"2026-12-20 08:00:00","status":"Disconnected"},{"device_id":5,"connection_num":1,"connection_type":"Wi-Fi","network_name":"DemoHome1","ip_address":"192.0.2.5","connected_at":"2026-12-17 08:00:00","disconnected_at":null,"status":"Connected"},{"device_id":6,"connection_num":1,"connection_type":"Wi-Fi","network_name":"DemoHome1","ip_address":"192.0.2.6","connected_at":"2026-12-17 08:00:00","disconnected_at":"2026-12-20 08:00:00","status":"Disconnected"},{"device_id":7,"connection_num":1,"connection_type":"Wi-Fi","network_name":"DemoHome1","ip_address":"192.0.2.7","connected_at":"2026-12-17 08:00:00","disconnected_at":null,"status":"Connected"},{"device_id":8,"connection_num":1,"connection_type":"Wi-Fi","network_name":"DemoHome2","ip_address":"192.0.2.8","connected_at":"2026-12-17 08:00:00","disconnected_at":null,"status":"Connected"},{"device_id":9,"connection_num":1,"connection_type":"Wi-Fi","network_name":"DemoHome2","ip_address":"192.0.2.9","connected_at":"2026-12-17 08:00:00","disconnected_at":null,"status":"Connected"},{"device_id":10,"connection_num":1,"connection_type":"Wi-Fi","network_name":"DemoHome2","ip_address":"192.0.2.10","connected_at":"2026-12-17 08:00:00","disconnected_at":null,"status":"Connected"},{"device_id":11,"connection_num":1,"connection_type":"Wi-Fi","network_name":"DemoHome2","ip_address":"192.0.2.11","connected_at":"2026-12-17 08:00:00","disconnected_at":"2026-12-20 08:00:00","status":"Disconnected"},{"device_id":12,"connection_num":1,"connection_type":"Wi-Fi","network_name":"DemoHome2","ip_address":"192.0.2.12","connected_at":"2026-12-17 08:00:00","disconnected_at":null,"status":"Connected"},{"device_id":13,"connection_num":1,"connection_type":"Wi-Fi","network_name":"DemoHome3","ip_address":"192.0.2.13","connected_at":"2026-12-17 08:00:00","disconnected_at":null,"status":"Connected"},{"device_id":14,"connection_num":1,"connection_type":"Wi-Fi","network_name":"DemoHome3","ip_address":"192.0.2.14","connected_at":"2026-12-17 08:00:00","disconnected_at":null,"status":"Connected"},{"device_id":17,"connection_num":1,"connection_type":"Wi-Fi","network_name":"DemoHome3","ip_address":"192.0.2.17","connected_at":"2026-12-17 08:00:00","disconnected_at":null,"status":"Connected"},{"device_id":18,"connection_num":1,"connection_type":"Wi-Fi","network_name":"DemoHome3","ip_address":"192.0.2.18","connected_at":"2026-12-17 08:00:00","disconnected_at":"2026-12-20 08:00:00","status":"Disconnected"},{"device_id":15,"connection_num":1,"connection_type":"Ethernet","network_name":"DemoDER","ip_address":"192.0.2.15","connected_at":"2026-12-17 08:00:00","disconnected_at":null,"status":"Connected"},{"device_id":16,"connection_num":1,"connection_type":"Ethernet","network_name":"DemoDER","ip_address":"192.0.2.16","connected_at":"2026-12-17 08:00:00","disconnected_at":null,"status":"Connected"},{"device_id":19,"connection_num":1,"connection_type":"Ethernet","network_name":"DemoDER","ip_address":"192.0.2.19","connected_at":"2026-12-17 08:00:00","disconnected_at":null,"status":"Connected"},{"device_id":20,"connection_num":1,"connection_type":"Ethernet","network_name":"DemoDER","ip_address":"192.0.2.20","connected_at":"2026-12-17 08:00:00","disconnected_at":null,"status":"Connected"},{"device_id":4,"connection_num":2,"connection_type":"Wi-Fi","network_name":"DemoHome1","ip_address":"192.0.2.104","connected_at":"2026-12-21 08:00:00","disconnected_at":"2026-12-21 09:00:00","status":"Disconnected"}]$fixture$::jsonb)
),

fixture_device_command AS (
    SELECT * FROM jsonb_populate_recordset(NULL::public.device_command,
        $fixture$[{"device_id":1,"command_num":1,"command_type":"Turn ON","command_value":"ON","issued_at":"2026-12-19 18:00:00","executed_at":"2026-12-19 18:01:00","status":"Successful","issued_by":1},{"device_id":1,"command_num":2,"command_type":"Turn OFF","command_value":"OFF","issued_at":"2026-12-20 22:00:00","executed_at":"2026-12-20 22:01:00","status":"Successful","issued_by":null},{"device_id":2,"command_num":1,"command_type":"Set Temperature","command_value":"24","issued_at":"2026-12-20 12:00:00","executed_at":"2026-12-20 12:01:00","status":"Successful","issued_by":3},{"device_id":4,"command_num":1,"command_type":"Turn ON","command_value":"ON","issued_at":"2026-12-20 16:00:00","executed_at":null,"status":"Failed","issued_by":1},{"device_id":6,"command_num":1,"command_type":"Turn ON","command_value":"ON","issued_at":"2026-12-20 19:00:00","executed_at":null,"status":"Failed","issued_by":1},{"device_id":8,"command_num":1,"command_type":"Set Temperature","command_value":"25","issued_at":"2026-12-20 14:00:00","executed_at":"2026-12-20 14:01:00","status":"Successful","issued_by":2},{"device_id":13,"command_num":1,"command_type":"Turn ON","command_value":"ON","issued_at":"2026-12-20 18:00:00","executed_at":"2026-12-20 18:01:00","status":"Successful","issued_by":4},{"device_id":17,"command_num":1,"command_type":"Turn OFF","command_value":"OFF","issued_at":"2026-12-22 20:00:00","executed_at":null,"status":"Pending","issued_by":4}]$fixture$::jsonb)
),

fixture_device_maintenance AS (
    SELECT * FROM jsonb_populate_recordset(NULL::public.device_maintenance,
        $fixture$[{"maintenance_id":1,"maintenance_type":"Repair","description":"Inspect faulty plug","scheduled_date":"2026-12-23","completed_date":null,"cost":150,"status":"Scheduled","device_id":6},{"maintenance_id":2,"maintenance_type":"Inspection","description":"AC service","scheduled_date":"2026-12-15","completed_date":"2026-12-15","cost":300,"status":"Completed","device_id":2},{"maintenance_id":3,"maintenance_type":"Repair","description":"TV diagnostics","scheduled_date":"2026-12-24","completed_date":null,"cost":200,"status":"Scheduled","device_id":18},{"maintenance_id":4,"maintenance_type":"Inspection","description":"Inverter safety inspection","scheduled_date":"2026-12-17","completed_date":"2026-12-17","cost":400,"status":"Completed","device_id":15}]$fixture$::jsonb)
),

fixture_firmware AS (
    SELECT * FROM jsonb_populate_recordset(NULL::public.firmware,
        $fixture$[{"firmware_id":1,"version_number":"1.0","release_date":"2026-09-01","download_location":"https://example.test/firmware/v1","is_latest":false},{"firmware_id":2,"version_number":"2.0","release_date":"2026-12-01","download_location":"https://example.test/firmware/v2","is_latest":true}]$fixture$::jsonb)
),

fixture_firmware_compatibility AS (
    SELECT * FROM jsonb_populate_recordset(NULL::public.firmware_compatibility,
        $fixture$[{"firmware_id":1,"device_type_id":1},{"firmware_id":1,"device_type_id":2},{"firmware_id":1,"device_type_id":3},{"firmware_id":1,"device_type_id":4},{"firmware_id":1,"device_type_id":5},{"firmware_id":1,"device_type_id":6},{"firmware_id":1,"device_type_id":7},{"firmware_id":1,"device_type_id":8},{"firmware_id":1,"device_type_id":9},{"firmware_id":2,"device_type_id":1},{"firmware_id":2,"device_type_id":2},{"firmware_id":2,"device_type_id":3},{"firmware_id":2,"device_type_id":4},{"firmware_id":2,"device_type_id":5},{"firmware_id":2,"device_type_id":6},{"firmware_id":2,"device_type_id":7},{"firmware_id":2,"device_type_id":8},{"firmware_id":2,"device_type_id":9}]$fixture$::jsonb)
),

fixture_firmware_update AS (
    SELECT * FROM jsonb_populate_recordset(NULL::public.firmware_update,
        $fixture$[{"firmware_id":2,"device_id":1,"update_num":1,"started_at":"2026-12-05 10:00:00","completed_at":"2026-12-05 10:05:00","status":"Successful","initiated_by":1},{"firmware_id":2,"device_id":2,"update_num":1,"started_at":"2026-12-06 10:00:00","completed_at":"2026-12-06 10:03:00","status":"Failed","initiated_by":1},{"firmware_id":2,"device_id":4,"update_num":1,"started_at":"2026-12-22 09:00:00","completed_at":null,"status":"Pending","initiated_by":1},{"firmware_id":2,"device_id":8,"update_num":1,"started_at":"2026-12-06 10:00:00","completed_at":"2026-12-06 10:04:00","status":"Successful","initiated_by":2},{"firmware_id":2,"device_id":15,"update_num":1,"started_at":"2026-12-07 09:00:00","completed_at":"2026-12-07 09:05:00","status":"Successful","initiated_by":4}]$fixture$::jsonb)
),

fixture_audit_log AS (
    SELECT * FROM jsonb_populate_recordset(NULL::public.audit_log,
        $fixture$[{"log_id":1,"timestamp":"2026-12-19 18:00:00","actor_type":"User","action_type":"Turn ON","old_value":"OFF","new_value":"ON","status":"Success","home_id":1,"device_id":1,"actor_id":1},{"log_id":2,"timestamp":"2026-12-20 22:00:00","actor_type":"Automation","action_type":"Turn OFF","old_value":"ON","new_value":"OFF","status":"Success","home_id":1,"device_id":1,"actor_id":null},{"log_id":3,"timestamp":"2026-12-20 16:00:00","actor_type":"User","action_type":"Turn ON","old_value":"OFF","new_value":"OFF","status":"Failure","home_id":1,"device_id":4,"actor_id":1},{"log_id":4,"timestamp":"2026-12-20 14:00:00","actor_type":"User","action_type":"Set Temperature","old_value":"27","new_value":"25","status":"Success","home_id":2,"device_id":8,"actor_id":2},{"log_id":5,"timestamp":"2026-12-19 10:00:00","actor_type":"Device","action_type":"Status change","old_value":"Online","new_value":"Faulty","status":"Success","home_id":3,"device_id":18,"actor_id":null},{"log_id":6,"timestamp":"2026-12-20 09:00:00","actor_type":"System","action_type":"Login audit","old_value":null,"new_value":"Authenticated","status":"Success","home_id":1,"device_id":null,"actor_id":null}]$fixture$::jsonb)
),

fixture_energy_reading AS (
    SELECT * FROM jsonb_populate_recordset(NULL::public.energy_reading,
        $fixture$[{"device_id":1,"reading_timestamp":"2026-12-18 08:00:00","energy_consumed_kwh":0.0066,"power_watts":6.6,"voltage":230,"current_ampere":0.0287,"reading_source":"Device"},{"device_id":1,"reading_timestamp":"2026-12-18 18:00:00","energy_consumed_kwh":0.0066,"power_watts":6.6,"voltage":230,"current_ampere":0.0287,"reading_source":"Device"},{"device_id":1,"reading_timestamp":"2026-12-19 08:00:00","energy_consumed_kwh":0.0078,"power_watts":7.8,"voltage":230,"current_ampere":0.0339,"reading_source":"Device"},{"device_id":1,"reading_timestamp":"2026-12-19 18:00:00","energy_consumed_kwh":0.0078,"power_watts":7.8,"voltage":230,"current_ampere":0.0339,"reading_source":"Device"},{"device_id":1,"reading_timestamp":"2026-12-20 08:00:00","energy_consumed_kwh":0.009,"power_watts":9.0,"voltage":230,"current_ampere":0.0391,"reading_source":"Device"},{"device_id":1,"reading_timestamp":"2026-12-20 18:00:00","energy_consumed_kwh":0.009,"power_watts":9.0,"voltage":230,"current_ampere":0.0391,"reading_source":"Device"},{"device_id":1,"reading_timestamp":"2026-12-21 08:00:00","energy_consumed_kwh":0.0042,"power_watts":4.2,"voltage":230,"current_ampere":0.0183,"reading_source":"Device"},{"device_id":1,"reading_timestamp":"2026-12-21 18:00:00","energy_consumed_kwh":0.0042,"power_watts":4.2,"voltage":230,"current_ampere":0.0183,"reading_source":"Device"},{"device_id":2,"reading_timestamp":"2026-12-18 08:00:00","energy_consumed_kwh":0.975,"power_watts":975.0,"voltage":230,"current_ampere":4.2391,"reading_source":"Sensor"},{"device_id":2,"reading_timestamp":"2026-12-18 18:00:00","energy_consumed_kwh":0.975,"power_watts":975.0,"voltage":230,"current_ampere":4.2391,"reading_source":"Sensor"},{"device_id":2,"reading_timestamp":"2026-12-19 08:00:00","energy_consumed_kwh":1.125,"power_watts":1125.0,"voltage":230,"current_ampere":4.8913,"reading_source":"Sensor"},{"device_id":2,"reading_timestamp":"2026-12-19 18:00:00","energy_consumed_kwh":1.125,"power_watts":1125.0,"voltage":230,"current_ampere":4.8913,"reading_source":"Sensor"},{"device_id":2,"reading_timestamp":"2026-12-20 08:00:00","energy_consumed_kwh":0.525,"power_watts":525.0,"voltage":230,"current_ampere":2.2826,"reading_source":"Sensor"},{"device_id":2,"reading_timestamp":"2026-12-20 18:00:00","energy_consumed_kwh":0.525,"power_watts":525.0,"voltage":230,"current_ampere":2.2826,"reading_source":"Sensor"},{"device_id":2,"reading_timestamp":"2026-12-21 08:00:00","energy_consumed_kwh":0.675,"power_watts":675.0,"voltage":230,"current_ampere":2.9348,"reading_source":"Sensor"},{"device_id":2,"reading_timestamp":"2026-12-21 18:00:00","energy_consumed_kwh":0.675,"power_watts":675.0,"voltage":230,"current_ampere":2.9348,"reading_source":"Sensor"},{"device_id":3,"reading_timestamp":"2026-12-18 08:00:00","energy_consumed_kwh":0.135,"power_watts":135.0,"voltage":230,"current_ampere":0.587,"reading_source":"Device"},{"device_id":3,"reading_timestamp":"2026-12-18 18:00:00","energy_consumed_kwh":0.135,"power_watts":135.0,"voltage":230,"current_ampere":0.587,"reading_source":"Device"},{"device_id":3,"reading_timestamp":"2026-12-19 08:00:00","energy_consumed_kwh":0.063,"power_watts":63.0,"voltage":230,"current_ampere":0.2739,"reading_source":"Device"},{"device_id":3,"reading_timestamp":"2026-12-19 18:00:00","energy_consumed_kwh":0.063,"power_watts":63.0,"voltage":230,"current_ampere":0.2739,"reading_source":"Device"},{"device_id":3,"reading_timestamp":"2026-12-20 08:00:00","energy_consumed_kwh":0.081,"power_watts":81.0,"voltage":230,"current_ampere":0.3522,"reading_source":"Device"},{"device_id":3,"reading_timestamp":"2026-12-20 18:00:00","energy_consumed_kwh":0.081,"power_watts":81.0,"voltage":230,"current_ampere":0.3522,"reading_source":"Device"},{"device_id":3,"reading_timestamp":"2026-12-21 08:00:00","energy_consumed_kwh":0.099,"power_watts":99.0,"voltage":230,"current_ampere":0.4304,"reading_source":"Device"},{"device_id":3,"reading_timestamp":"2026-12-21 18:00:00","energy_consumed_kwh":0.099,"power_watts":99.0,"voltage":230,"current_ampere":0.4304,"reading_source":"Device"},{"device_id":4,"reading_timestamp":"2026-12-18 08:00:00","energy_consumed_kwh":0.0042,"power_watts":4.2,"voltage":230,"current_ampere":0.0183,"reading_source":"Sensor"},{"device_id":4,"reading_timestamp":"2026-12-18 18:00:00","energy_consumed_kwh":0.0042,"power_watts":4.2,"voltage":230,"current_ampere":0.0183,"reading_source":"Sensor"},{"device_id":4,"reading_timestamp":"2026-12-19 08:00:00","energy_consumed_kwh":0.0054,"power_watts":5.4,"voltage":230,"current_ampere":0.0235,"reading_source":"Sensor"},{"device_id":4,"reading_timestamp":"2026-12-19 18:00:00","energy_consumed_kwh":0.0054,"power_watts":5.4,"voltage":230,"current_ampere":0.0235,"reading_source":"Sensor"},{"device_id":4,"reading_timestamp":"2026-12-20 08:00:00","energy_consumed_kwh":0.0,"power_watts":0,"voltage":230,"current_ampere":0.0,"reading_source":"Sensor"},{"device_id":4,"reading_timestamp":"2026-12-20 18:00:00","energy_consumed_kwh":0.0,"power_watts":0,"voltage":230,"current_ampere":0.0,"reading_source":"Sensor"},{"device_id":4,"reading_timestamp":"2026-12-21 08:00:00","energy_consumed_kwh":0.0,"power_watts":0,"voltage":230,"current_ampere":0.0,"reading_source":"Sensor"},{"device_id":4,"reading_timestamp":"2026-12-21 18:00:00","energy_consumed_kwh":0.0,"power_watts":0,"voltage":230,"current_ampere":0.0,"reading_source":"Sensor"},{"device_id":5,"reading_timestamp":"2026-12-18 08:00:00","energy_consumed_kwh":0.0495,"power_watts":49.5,"voltage":230,"current_ampere":0.2152,"reading_source":"Device"},{"device_id":5,"reading_timestamp":"2026-12-18 18:00:00","energy_consumed_kwh":0.0495,"power_watts":49.5,"voltage":230,"current_ampere":0.2152,"reading_source":"Device"},{"device_id":5,"reading_timestamp":"2026-12-19 08:00:00","energy_consumed_kwh":0.0605,"power_watts":60.5,"voltage":230,"current_ampere":0.263,"reading_source":"Device"},{"device_id":5,"reading_timestamp":"2026-12-19 18:00:00","energy_consumed_kwh":0.0605,"power_watts":60.5,"voltage":230,"current_ampere":0.263,"reading_source":"Device"},{"device_id":5,"reading_timestamp":"2026-12-20 08:00:00","energy_consumed_kwh":0.0715,"power_watts":71.5,"voltage":230,"current_ampere":0.3109,"reading_source":"Device"},{"device_id":5,"reading_timestamp":"2026-12-20 18:00:00","energy_consumed_kwh":0.0715,"power_watts":71.5,"voltage":230,"current_ampere":0.3109,"reading_source":"Device"},{"device_id":5,"reading_timestamp":"2026-12-21 08:00:00","energy_consumed_kwh":0.0825,"power_watts":82.5,"voltage":230,"current_ampere":0.3587,"reading_source":"Device"},{"device_id":5,"reading_timestamp":"2026-12-21 18:00:00","energy_consumed_kwh":0.0825,"power_watts":82.5,"voltage":230,"current_ampere":0.3587,"reading_source":"Device"},{"device_id":6,"reading_timestamp":"2026-12-18 08:00:00","energy_consumed_kwh":1.1,"power_watts":1100.0,"voltage":230,"current_ampere":4.7826,"reading_source":"Sensor"},{"device_id":6,"reading_timestamp":"2026-12-18 18:00:00","energy_consumed_kwh":1.1,"power_watts":1100.0,"voltage":230,"current_ampere":4.7826,"reading_source":"Sensor"},{"device_id":6,"reading_timestamp":"2026-12-19 08:00:00","energy_consumed_kwh":0.0,"power_watts":0,"voltage":230,"current_ampere":0.0,"reading_source":"Sensor"},{"device_id":6,"reading_timestamp":"2026-12-19 18:00:00","energy_consumed_kwh":0.0,"power_watts":0,"voltage":230,"current_ampere":0.0,"reading_source":"Sensor"},{"device_id":6,"reading_timestamp":"2026-12-20 08:00:00","energy_consumed_kwh":0.0,"power_watts":0,"voltage":230,"current_ampere":0.0,"reading_source":"Sensor"},{"device_id":6,"reading_timestamp":"2026-12-20 18:00:00","energy_consumed_kwh":0.0,"power_watts":0,"voltage":230,"current_ampere":0.0,"reading_source":"Sensor"},{"device_id":6,"reading_timestamp":"2026-12-21 08:00:00","energy_consumed_kwh":0.0,"power_watts":0,"voltage":230,"current_ampere":0.0,"reading_source":"Sensor"},{"device_id":6,"reading_timestamp":"2026-12-21 18:00:00","energy_consumed_kwh":0.0,"power_watts":0,"voltage":230,"current_ampere":0.0,"reading_source":"Sensor"},{"device_id":7,"reading_timestamp":"2026-12-18 08:00:00","energy_consumed_kwh":0.0065,"power_watts":6.5,"voltage":230,"current_ampere":0.0283,"reading_source":"Device"},{"device_id":7,"reading_timestamp":"2026-12-18 18:00:00","energy_consumed_kwh":0.0065,"power_watts":6.5,"voltage":230,"current_ampere":0.0283,"reading_source":"Device"},{"device_id":7,"reading_timestamp":"2026-12-19 08:00:00","energy_consumed_kwh":0.0075,"power_watts":7.5,"voltage":230,"current_ampere":0.0326,"reading_source":"Device"},{"device_id":7,"reading_timestamp":"2026-12-19 18:00:00","energy_consumed_kwh":0.0075,"power_watts":7.5,"voltage":230,"current_ampere":0.0326,"reading_source":"Device"},{"device_id":7,"reading_timestamp":"2026-12-20 08:00:00","energy_consumed_kwh":0.0035,"power_watts":3.5,"voltage":230,"current_ampere":0.0152,"reading_source":"Device"},{"device_id":7,"reading_timestamp":"2026-12-20 18:00:00","energy_consumed_kwh":0.0035,"power_watts":3.5,"voltage":230,"current_ampere":0.0152,"reading_source":"Device"},{"device_id":7,"reading_timestamp":"2026-12-21 08:00:00","energy_consumed_kwh":0.0045,"power_watts":4.5,"voltage":230,"current_ampere":0.0196,"reading_source":"Device"},{"device_id":7,"reading_timestamp":"2026-12-21 18:00:00","energy_consumed_kwh":0.0045,"power_watts":4.5,"voltage":230,"current_ampere":0.0196,"reading_source":"Device"},{"device_id":8,"reading_timestamp":"2026-12-18 08:00:00","energy_consumed_kwh":1.125,"power_watts":1125.0,"voltage":230,"current_ampere":4.8913,"reading_source":"Sensor"},{"device_id":8,"reading_timestamp":"2026-12-18 18:00:00","energy_consumed_kwh":1.125,"power_watts":1125.0,"voltage":230,"current_ampere":4.8913,"reading_source":"Sensor"},{"device_id":8,"reading_timestamp":"2026-12-19 08:00:00","energy_consumed_kwh":0.525,"power_watts":525.0,"voltage":230,"current_ampere":2.2826,"reading_source":"Sensor"},{"device_id":8,"reading_timestamp":"2026-12-19 18:00:00","energy_consumed_kwh":0.525,"power_watts":525.0,"voltage":230,"current_ampere":2.2826,"reading_source":"Sensor"},{"device_id":8,"reading_timestamp":"2026-12-20 08:00:00","energy_consumed_kwh":0.675,"power_watts":675.0,"voltage":230,"current_ampere":2.9348,"reading_source":"Sensor"},{"device_id":8,"reading_timestamp":"2026-12-20 18:00:00","energy_consumed_kwh":0.675,"power_watts":675.0,"voltage":230,"current_ampere":2.9348,"reading_source":"Sensor"},{"device_id":8,"reading_timestamp":"2026-12-21 08:00:00","energy_consumed_kwh":0.825,"power_watts":825.0,"voltage":230,"current_ampere":3.587,"reading_source":"Sensor"},{"device_id":8,"reading_timestamp":"2026-12-21 18:00:00","energy_consumed_kwh":0.825,"power_watts":825.0,"voltage":230,"current_ampere":3.587,"reading_source":"Sensor"},{"device_id":9,"reading_timestamp":"2026-12-18 08:00:00","energy_consumed_kwh":0.063,"power_watts":63.0,"voltage":230,"current_ampere":0.2739,"reading_source":"Device"},{"device_id":9,"reading_timestamp":"2026-12-18 18:00:00","energy_consumed_kwh":0.063,"power_watts":63.0,"voltage":230,"current_ampere":0.2739,"reading_source":"Device"},{"device_id":9,"reading_timestamp":"2026-12-19 08:00:00","energy_consumed_kwh":0.081,"power_watts":81.0,"voltage":230,"current_ampere":0.3522,"reading_source":"Device"},{"device_id":9,"reading_timestamp":"2026-12-19 18:00:00","energy_consumed_kwh":0.081,"power_watts":81.0,"voltage":230,"current_ampere":0.3522,"reading_source":"Device"},{"device_id":9,"reading_timestamp":"2026-12-20 08:00:00","energy_consumed_kwh":0.099,"power_watts":99.0,"voltage":230,"current_ampere":0.4304,"reading_source":"Device"},{"device_id":9,"reading_timestamp":"2026-12-20 18:00:00","energy_consumed_kwh":0.099,"power_watts":99.0,"voltage":230,"current_ampere":0.4304,"reading_source":"Device"},{"device_id":9,"reading_timestamp":"2026-12-21 08:00:00","energy_consumed_kwh":0.117,"power_watts":117.0,"voltage":230,"current_ampere":0.5087,"reading_source":"Device"},{"device_id":9,"reading_timestamp":"2026-12-21 18:00:00","energy_consumed_kwh":0.117,"power_watts":117.0,"voltage":230,"current_ampere":0.5087,"reading_source":"Device"},{"device_id":10,"reading_timestamp":"2026-12-18 08:00:00","energy_consumed_kwh":0.0054,"power_watts":5.4,"voltage":230,"current_ampere":0.0235,"reading_source":"Sensor"},{"device_id":10,"reading_timestamp":"2026-12-18 18:00:00","energy_consumed_kwh":0.0054,"power_watts":5.4,"voltage":230,"current_ampere":0.0235,"reading_source":"Sensor"},{"device_id":10,"reading_timestamp":"2026-12-19 08:00:00","energy_consumed_kwh":0.0066,"power_watts":6.6,"voltage":230,"current_ampere":0.0287,"reading_source":"Sensor"},{"device_id":10,"reading_timestamp":"2026-12-19 18:00:00","energy_consumed_kwh":0.0066,"power_watts":6.6,"voltage":230,"current_ampere":0.0287,"reading_source":"Sensor"},{"device_id":10,"reading_timestamp":"2026-12-20 08:00:00","energy_consumed_kwh":0.0078,"power_watts":7.8,"voltage":230,"current_ampere":0.0339,"reading_source":"Sensor"},{"device_id":10,"reading_timestamp":"2026-12-20 18:00:00","energy_consumed_kwh":0.0078,"power_watts":7.8,"voltage":230,"current_ampere":0.0339,"reading_source":"Sensor"},{"device_id":10,"reading_timestamp":"2026-12-21 08:00:00","energy_consumed_kwh":0.009,"power_watts":9.0,"voltage":230,"current_ampere":0.0391,"reading_source":"Sensor"},{"device_id":10,"reading_timestamp":"2026-12-21 18:00:00","energy_consumed_kwh":0.009,"power_watts":9.0,"voltage":230,"current_ampere":0.0391,"reading_source":"Sensor"},{"device_id":11,"reading_timestamp":"2026-12-18 08:00:00","energy_consumed_kwh":0.0066,"power_watts":6.6,"voltage":230,"current_ampere":0.0287,"reading_source":"Device"},{"device_id":11,"reading_timestamp":"2026-12-18 18:00:00","energy_consumed_kwh":0.0066,"power_watts":6.6,"voltage":230,"current_ampere":0.0287,"reading_source":"Device"},{"device_id":11,"reading_timestamp":"2026-12-19 08:00:00","energy_consumed_kwh":0.0078,"power_watts":7.8,"voltage":230,"current_ampere":0.0339,"reading_source":"Device"},{"device_id":11,"reading_timestamp":"2026-12-19 18:00:00","energy_consumed_kwh":0.0078,"power_watts":7.8,"voltage":230,"current_ampere":0.0339,"reading_source":"Device"},{"device_id":11,"reading_timestamp":"2026-12-20 08:00:00","energy_consumed_kwh":0.0,"power_watts":0,"voltage":230,"current_ampere":0.0,"reading_source":"Device"},{"device_id":11,"reading_timestamp":"2026-12-20 18:00:00","energy_consumed_kwh":0.0,"power_watts":0,"voltage":230,"current_ampere":0.0,"reading_source":"Device"},{"device_id":11,"reading_timestamp":"2026-12-21 08:00:00","energy_consumed_kwh":0.0,"power_watts":0,"voltage":230,"current_ampere":0.0,"reading_source":"Device"},{"device_id":11,"reading_timestamp":"2026-12-21 18:00:00","energy_consumed_kwh":0.0,"power_watts":0,"voltage":230,"current_ampere":0.0,"reading_source":"Device"},{"device_id":12,"reading_timestamp":"2026-12-18 08:00:00","energy_consumed_kwh":2.34,"power_watts":2340.0,"voltage":230,"current_ampere":10.1739,"reading_source":"Sensor"},{"device_id":12,"reading_timestamp":"2026-12-18 18:00:00","energy_consumed_kwh":2.34,"power_watts":2340.0,"voltage":230,"current_ampere":10.1739,"reading_source":"Sensor"},{"device_id":12,"reading_timestamp":"2026-12-19 08:00:00","energy_consumed_kwh":2.7,"power_watts":2700.0,"voltage":230,"current_ampere":11.7391,"reading_source":"Sensor"},{"device_id":12,"reading_timestamp":"2026-12-19 18:00:00","energy_consumed_kwh":2.7,"power_watts":2700.0,"voltage":230,"current_ampere":11.7391,"reading_source":"Sensor"},{"device_id":12,"reading_timestamp":"2026-12-20 08:00:00","energy_consumed_kwh":1.26,"power_watts":1260.0,"voltage":230,"current_ampere":5.4783,"reading_source":"Sensor"},{"device_id":12,"reading_timestamp":"2026-12-20 18:00:00","energy_consumed_kwh":1.26,"power_watts":1260.0,"voltage":230,"current_ampere":5.4783,"reading_source":"Sensor"},{"device_id":12,"reading_timestamp":"2026-12-21 08:00:00","energy_consumed_kwh":1.62,"power_watts":1620.0,"voltage":230,"current_ampere":7.0435,"reading_source":"Sensor"},{"device_id":12,"reading_timestamp":"2026-12-21 18:00:00","energy_consumed_kwh":1.62,"power_watts":1620.0,"voltage":230,"current_ampere":7.0435,"reading_source":"Sensor"},{"device_id":13,"reading_timestamp":"2026-12-18 08:00:00","energy_consumed_kwh":0.009,"power_watts":9.0,"voltage":230,"current_ampere":0.0391,"reading_source":"Device"},{"device_id":13,"reading_timestamp":"2026-12-18 18:00:00","energy_consumed_kwh":0.009,"power_watts":9.0,"voltage":230,"current_ampere":0.0391,"reading_source":"Device"},{"device_id":13,"reading_timestamp":"2026-12-19 08:00:00","energy_consumed_kwh":0.0042,"power_watts":4.2,"voltage":230,"current_ampere":0.0183,"reading_source":"Device"},{"device_id":13,"reading_timestamp":"2026-12-19 18:00:00","energy_consumed_kwh":0.0042,"power_watts":4.2,"voltage":230,"current_ampere":0.0183,"reading_source":"Device"},{"device_id":13,"reading_timestamp":"2026-12-20 08:00:00","energy_consumed_kwh":0.0054,"power_watts":5.4,"voltage":230,"current_ampere":0.0235,"reading_source":"Device"},{"device_id":13,"reading_timestamp":"2026-12-20 18:00:00","energy_consumed_kwh":0.0054,"power_watts":5.4,"voltage":230,"current_ampere":0.0235,"reading_source":"Device"},{"device_id":13,"reading_timestamp":"2026-12-21 08:00:00","energy_consumed_kwh":0.0066,"power_watts":6.6,"voltage":230,"current_ampere":0.0287,"reading_source":"Device"},{"device_id":13,"reading_timestamp":"2026-12-21 18:00:00","energy_consumed_kwh":0.0066,"power_watts":6.6,"voltage":230,"current_ampere":0.0287,"reading_source":"Device"},{"device_id":14,"reading_timestamp":"2026-12-18 08:00:00","energy_consumed_kwh":0.525,"power_watts":525.0,"voltage":230,"current_ampere":2.2826,"reading_source":"Sensor"},{"device_id":14,"reading_timestamp":"2026-12-18 18:00:00","energy_consumed_kwh":0.525,"power_watts":525.0,"voltage":230,"current_ampere":2.2826,"reading_source":"Sensor"},{"device_id":14,"reading_timestamp":"2026-12-19 08:00:00","energy_consumed_kwh":0.675,"power_watts":675.0,"voltage":230,"current_ampere":2.9348,"reading_source":"Sensor"},{"device_id":14,"reading_timestamp":"2026-12-19 18:00:00","energy_consumed_kwh":0.675,"power_watts":675.0,"voltage":230,"current_ampere":2.9348,"reading_source":"Sensor"},{"device_id":14,"reading_timestamp":"2026-12-20 08:00:00","energy_consumed_kwh":0.825,"power_watts":825.0,"voltage":230,"current_ampere":3.587,"reading_source":"Sensor"},{"device_id":14,"reading_timestamp":"2026-12-20 18:00:00","energy_consumed_kwh":0.825,"power_watts":825.0,"voltage":230,"current_ampere":3.587,"reading_source":"Sensor"},{"device_id":14,"reading_timestamp":"2026-12-21 08:00:00","energy_consumed_kwh":0.975,"power_watts":975.0,"voltage":230,"current_ampere":4.2391,"reading_source":"Sensor"},{"device_id":14,"reading_timestamp":"2026-12-21 18:00:00","energy_consumed_kwh":0.975,"power_watts":975.0,"voltage":230,"current_ampere":4.2391,"reading_source":"Sensor"},{"device_id":17,"reading_timestamp":"2026-12-18 08:00:00","energy_consumed_kwh":1.3,"power_watts":1300.0,"voltage":230,"current_ampere":5.6522,"reading_source":"Device"},{"device_id":17,"reading_timestamp":"2026-12-18 18:00:00","energy_consumed_kwh":1.3,"power_watts":1300.0,"voltage":230,"current_ampere":5.6522,"reading_source":"Device"},{"device_id":17,"reading_timestamp":"2026-12-19 08:00:00","energy_consumed_kwh":1.5,"power_watts":1500.0,"voltage":230,"current_ampere":6.5217,"reading_source":"Device"},{"device_id":17,"reading_timestamp":"2026-12-19 18:00:00","energy_consumed_kwh":1.5,"power_watts":1500.0,"voltage":230,"current_ampere":6.5217,"reading_source":"Device"},{"device_id":17,"reading_timestamp":"2026-12-20 08:00:00","energy_consumed_kwh":0.7,"power_watts":700.0,"voltage":230,"current_ampere":3.0435,"reading_source":"Device"},{"device_id":17,"reading_timestamp":"2026-12-20 18:00:00","energy_consumed_kwh":0.7,"power_watts":700.0,"voltage":230,"current_ampere":3.0435,"reading_source":"Device"},{"device_id":17,"reading_timestamp":"2026-12-21 08:00:00","energy_consumed_kwh":0.9,"power_watts":900.0,"voltage":230,"current_ampere":3.913,"reading_source":"Device"},{"device_id":17,"reading_timestamp":"2026-12-21 18:00:00","energy_consumed_kwh":0.9,"power_watts":900.0,"voltage":230,"current_ampere":3.913,"reading_source":"Device"},{"device_id":18,"reading_timestamp":"2026-12-18 08:00:00","energy_consumed_kwh":0.0825,"power_watts":82.5,"voltage":230,"current_ampere":0.3587,"reading_source":"Sensor"},{"device_id":18,"reading_timestamp":"2026-12-18 18:00:00","energy_consumed_kwh":0.0825,"power_watts":82.5,"voltage":230,"current_ampere":0.3587,"reading_source":"Sensor"},{"device_id":18,"reading_timestamp":"2026-12-19 08:00:00","energy_consumed_kwh":0.0,"power_watts":0,"voltage":230,"current_ampere":0.0,"reading_source":"Sensor"},{"device_id":18,"reading_timestamp":"2026-12-19 18:00:00","energy_consumed_kwh":0.0,"power_watts":0,"voltage":230,"current_ampere":0.0,"reading_source":"Sensor"},{"device_id":18,"reading_timestamp":"2026-12-20 08:00:00","energy_consumed_kwh":0.0,"power_watts":0,"voltage":230,"current_ampere":0.0,"reading_source":"Sensor"},{"device_id":18,"reading_timestamp":"2026-12-20 18:00:00","energy_consumed_kwh":0.0,"power_watts":0,"voltage":230,"current_ampere":0.0,"reading_source":"Sensor"},{"device_id":18,"reading_timestamp":"2026-12-21 08:00:00","energy_consumed_kwh":0.0,"power_watts":0,"voltage":230,"current_ampere":0.0,"reading_source":"Sensor"},{"device_id":18,"reading_timestamp":"2026-12-21 18:00:00","energy_consumed_kwh":0.0,"power_watts":0,"voltage":230,"current_ampere":0.0,"reading_source":"Sensor"}]$fixture$::jsonb)
),

fixture_energy_usage_session AS (
    SELECT * FROM jsonb_populate_recordset(NULL::public.energy_usage_session,
        $fixture$[{"session_id":1,"start_time":"2026-12-19 17:00:00","end_time":"2026-12-19 18:00:00","energy_consumed":0.0078,"estimated_cost":0.0117,"device_id":1},{"session_id":2,"start_time":"2026-12-19 17:00:00","end_time":"2026-12-19 18:00:00","energy_consumed":1.125,"estimated_cost":1.6875,"device_id":2},{"session_id":3,"start_time":"2026-12-19 17:00:00","end_time":"2026-12-19 18:00:00","energy_consumed":0.063,"estimated_cost":0.0945,"device_id":3},{"session_id":4,"start_time":"2026-12-19 17:00:00","end_time":"2026-12-19 18:00:00","energy_consumed":0.0054,"estimated_cost":0.0081,"device_id":4},{"session_id":5,"start_time":"2026-12-19 17:00:00","end_time":"2026-12-19 18:00:00","energy_consumed":0.0605,"estimated_cost":0.0907,"device_id":5},{"session_id":7,"start_time":"2026-12-19 17:00:00","end_time":"2026-12-19 18:00:00","energy_consumed":0.0075,"estimated_cost":0.0112,"device_id":7},{"session_id":8,"start_time":"2026-12-19 17:00:00","end_time":"2026-12-19 18:00:00","energy_consumed":0.525,"estimated_cost":0.9188,"device_id":8},{"session_id":9,"start_time":"2026-12-19 17:00:00","end_time":"2026-12-19 18:00:00","energy_consumed":0.081,"estimated_cost":0.1418,"device_id":9},{"session_id":10,"start_time":"2026-12-19 17:00:00","end_time":"2026-12-19 18:00:00","energy_consumed":0.0066,"estimated_cost":0.0115,"device_id":10},{"session_id":11,"start_time":"2026-12-19 17:00:00","end_time":"2026-12-19 18:00:00","energy_consumed":0.0078,"estimated_cost":0.0136,"device_id":11},{"session_id":12,"start_time":"2026-12-19 17:00:00","end_time":"2026-12-19 18:00:00","energy_consumed":2.7,"estimated_cost":4.725,"device_id":12},{"session_id":13,"start_time":"2026-12-19 17:00:00","end_time":"2026-12-19 18:00:00","energy_consumed":0.0042,"estimated_cost":0.0073,"device_id":13},{"session_id":14,"start_time":"2026-12-19 17:00:00","end_time":"2026-12-19 18:00:00","energy_consumed":0.675,"estimated_cost":1.1813,"device_id":14},{"session_id":17,"start_time":"2026-12-19 17:00:00","end_time":"2026-12-19 18:00:00","energy_consumed":1.5,"estimated_cost":2.625,"device_id":17}]$fixture$::jsonb)
),

fixture_energy_meter AS (
    SELECT * FROM jsonb_populate_recordset(NULL::public.energy_meter,
        $fixture$[{"meter_id":1,"meter_number":"METER-001","meter_type":"Smart","installation_date":"2026-10-01","status":"Active","home_id":1},{"meter_id":2,"meter_number":"METER-002","meter_type":"Smart","installation_date":"2026-10-01","status":"Active","home_id":2},{"meter_id":3,"meter_number":"METER-003","meter_type":"Smart","installation_date":"2026-10-01","status":"Active","home_id":3},{"meter_id":4,"meter_number":"METER-004","meter_type":"Traditional","installation_date":"2026-10-01","status":"Inactive","home_id":4}]$fixture$::jsonb)
),

fixture_meter_reading AS (
    SELECT * FROM jsonb_populate_recordset(NULL::public.meter_reading,
        $fixture$[{"meter_id":1,"reading_timestamp":"2026-12-18 23:00:00","total_energy_kwh":409,"peak_demand_kw":2.3},{"meter_id":1,"reading_timestamp":"2026-12-19 23:00:00","total_energy_kwh":419,"peak_demand_kw":2.3},{"meter_id":1,"reading_timestamp":"2026-12-20 23:00:00","total_energy_kwh":430,"peak_demand_kw":2.3},{"meter_id":1,"reading_timestamp":"2026-12-21 23:00:00","total_energy_kwh":439,"peak_demand_kw":2.3},{"meter_id":2,"reading_timestamp":"2026-12-18 23:00:00","total_energy_kwh":510,"peak_demand_kw":2.8},{"meter_id":2,"reading_timestamp":"2026-12-19 23:00:00","total_energy_kwh":521,"peak_demand_kw":2.8},{"meter_id":2,"reading_timestamp":"2026-12-20 23:00:00","total_energy_kwh":533,"peak_demand_kw":2.8},{"meter_id":2,"reading_timestamp":"2026-12-21 23:00:00","total_energy_kwh":543,"peak_demand_kw":2.8},{"meter_id":3,"reading_timestamp":"2026-12-18 23:00:00","total_energy_kwh":611,"peak_demand_kw":3.3},{"meter_id":3,"reading_timestamp":"2026-12-19 23:00:00","total_energy_kwh":623,"peak_demand_kw":3.3},{"meter_id":3,"reading_timestamp":"2026-12-20 23:00:00","total_energy_kwh":636,"peak_demand_kw":3.3},{"meter_id":3,"reading_timestamp":"2026-12-21 23:00:00","total_energy_kwh":647,"peak_demand_kw":3.3}]$fixture$::jsonb)
),

fixture_automation_rule AS (
    SELECT * FROM jsonb_populate_recordset(NULL::public.automation_rule,
        $fixture$[{"rule_id":1,"automation_name":"Evening lights","description":"Turn on lights at sunset","condition":"Time = 18:00","status":"Active","created_at":"2026-11-01","home_id":1,"created_by":1},{"rule_id":2,"automation_name":"Reduce peak demand","description":"Switch off TV at high consumption","condition":"Home power > 2000 W","status":"Active","created_at":"2026-11-01","home_id":1,"created_by":1},{"rule_id":3,"automation_name":"Cool sea home","description":"Set AC on in evening","condition":"Time = 18:00","status":"Active","created_at":"2026-11-01","home_id":2,"created_by":2},{"rule_id":4,"automation_name":"Villa night saver","description":"Switch plug off late","condition":"Time = 23:00","status":"Disabled","created_at":"2026-11-01","home_id":3,"created_by":4}]$fixture$::jsonb)
),

fixture_automation_trigger AS (
    SELECT * FROM jsonb_populate_recordset(NULL::public.automation_trigger,
        $fixture$[{"rule_id":1,"trigger_id":1,"trigger_type":"Time","threshold_value":null,"operator":"=","trigger_time":"18:00"},{"rule_id":2,"trigger_id":1,"trigger_type":"Energy","threshold_value":2000,"operator":">","trigger_time":null},{"rule_id":3,"trigger_id":1,"trigger_type":"Time","threshold_value":null,"operator":"=","trigger_time":"18:00"},{"rule_id":4,"trigger_id":1,"trigger_type":"Time","threshold_value":null,"operator":"=","trigger_time":"23:00"}]$fixture$::jsonb)
),

fixture_automation_action AS (
    SELECT * FROM jsonb_populate_recordset(NULL::public.automation_action,
        $fixture$[{"rule_id":1,"action_num":1,"action_type":"ON","action_value":"ON","execution_order":1,"device_id":1},{"rule_id":1,"action_num":2,"action_type":"ON","action_value":"ON","execution_order":2,"device_id":4},{"rule_id":2,"action_num":1,"action_type":"OFF","action_value":"OFF","execution_order":1,"device_id":5},{"rule_id":3,"action_num":1,"action_type":"SET","action_value":"25","execution_order":1,"device_id":8},{"rule_id":4,"action_num":1,"action_type":"OFF","action_value":"OFF","execution_order":1,"device_id":17}]$fixture$::jsonb)
),

fixture_action_trigger AS (
    SELECT * FROM jsonb_populate_recordset(NULL::public.action_trigger,
        $fixture$[{"rule_id":1,"trigger_id":1,"action_num":1},{"rule_id":1,"trigger_id":1,"action_num":2},{"rule_id":2,"trigger_id":1,"action_num":1},{"rule_id":3,"trigger_id":1,"action_num":1},{"rule_id":4,"trigger_id":1,"action_num":1}]$fixture$::jsonb)
),

fixture_scene AS (
    SELECT * FROM jsonb_populate_recordset(NULL::public.scene,
        $fixture$[{"scene_id":1,"scene_name":"Home","description":"Common evening devices","status":"Active","created_at":"2026-11-01","home_id":1,"created_by":1},{"scene_id":2,"scene_name":"Sleep","description":"Bedroom night mode","status":"Active","created_at":"2026-11-01","home_id":1,"created_by":3},{"scene_id":3,"scene_name":"Away","description":"Switch off sea home devices","status":"Active","created_at":"2026-11-01","home_id":2,"created_by":2},{"scene_id":4,"scene_name":"Study","description":"Light and plug","status":"Disabled","created_at":"2026-11-01","home_id":3,"created_by":4}]$fixture$::jsonb)
),

fixture_scene_action AS (
    SELECT * FROM jsonb_populate_recordset(NULL::public.scene_action,
        $fixture$[{"scene_id":1,"scene_action_id":1,"action_type":"ON","action_value":"ON","execution_order":1,"device_id":1},{"scene_id":1,"scene_action_id":2,"action_type":"ON","action_value":"ON","execution_order":2,"device_id":5},{"scene_id":2,"scene_action_id":1,"action_type":"OFF","action_value":"OFF","execution_order":1,"device_id":4},{"scene_id":3,"scene_action_id":1,"action_type":"OFF","action_value":"OFF","execution_order":1,"device_id":8},{"scene_id":3,"scene_action_id":2,"action_type":"OFF","action_value":"OFF","execution_order":2,"device_id":10},{"scene_id":4,"scene_action_id":1,"action_type":"ON","action_value":"ON","execution_order":1,"device_id":13},{"scene_id":4,"scene_action_id":2,"action_type":"ON","action_value":"ON","execution_order":2,"device_id":17}]$fixture$::jsonb)
),

fixture_schedule AS (
    SELECT * FROM jsonb_populate_recordset(NULL::public.schedule,
        $fixture$[{"schedule_id":1,"schedule_name":"Daily evening","start_time":"18:00","end_time":"18:05","recurrence_type":"Daily","status":"Active","home_id":1,"created_by":1},{"schedule_id":2,"schedule_name":"Weekend sleep","start_time":"22:00","end_time":"22:05","recurrence_type":"Weekly","status":"Active","home_id":1,"created_by":3},{"schedule_id":3,"schedule_name":"Weekday away","start_time":"08:00","end_time":"08:05","recurrence_type":"Weekly","status":"Active","home_id":2,"created_by":2},{"schedule_id":4,"schedule_name":"Study evenings","start_time":"19:00","end_time":"19:05","recurrence_type":"Weekly","status":"Disabled","home_id":3,"created_by":4}]$fixture$::jsonb)
),

fixture_schedule_scene AS (
    SELECT * FROM jsonb_populate_recordset(NULL::public.schedule_scene,
        $fixture$[{"schedule_id":1,"scene_id":1},{"schedule_id":2,"scene_id":2},{"schedule_id":3,"scene_id":3},{"schedule_id":4,"scene_id":4}]$fixture$::jsonb)
),

fixture_schedule_day AS (
    SELECT * FROM jsonb_populate_recordset(NULL::public.schedule_day,
        $fixture$[{"schedule_id":1,"day_of_week":"Monday"},{"schedule_id":1,"day_of_week":"Tuesday"},{"schedule_id":1,"day_of_week":"Wednesday"},{"schedule_id":1,"day_of_week":"Thursday"},{"schedule_id":1,"day_of_week":"Friday"},{"schedule_id":1,"day_of_week":"Saturday"},{"schedule_id":1,"day_of_week":"Sunday"},{"schedule_id":2,"day_of_week":"Friday"},{"schedule_id":2,"day_of_week":"Saturday"},{"schedule_id":3,"day_of_week":"Sunday"},{"schedule_id":3,"day_of_week":"Monday"},{"schedule_id":3,"day_of_week":"Tuesday"},{"schedule_id":3,"day_of_week":"Wednesday"},{"schedule_id":3,"day_of_week":"Thursday"},{"schedule_id":4,"day_of_week":"Monday"},{"schedule_id":4,"day_of_week":"Wednesday"}]$fixture$::jsonb)
),

fixture_alert_threshold AS (
    SELECT * FROM jsonb_populate_recordset(NULL::public.alert_threshold,
        $fixture$[{"threshold_id":1,"threshold_type":"Instant","threshold_value":600,"unit":"W","status":"Active","home_id":1},{"threshold_id":2,"threshold_type":"Daily","threshold_value":9,"unit":"kWh","status":"Active","home_id":1},{"threshold_id":3,"threshold_type":"Instant","threshold_value":700,"unit":"W","status":"Active","home_id":2},{"threshold_id":4,"threshold_type":"Instant","threshold_value":50,"unit":"W","status":"Active","home_id":3},{"threshold_id":5,"threshold_type":"Monthly","threshold_value":500,"unit":"kWh","status":"Disabled","home_id":3}]$fixture$::jsonb)
),

fixture_device_threshold AS (
    SELECT * FROM jsonb_populate_recordset(NULL::public.device_threshold,
        $fixture$[{"device_id":2,"threshold_id":1},{"device_id":8,"threshold_id":3},{"device_id":12,"threshold_id":3},{"device_id":18,"threshold_id":4},{"device_id":14,"threshold_id":5}]$fixture$::jsonb)
),

fixture_alert AS (
    SELECT * FROM jsonb_populate_recordset(NULL::public.alert,
        $fixture$[{"alert_id":1,"alert_type":"High Consumption","message":"AC above instant threshold","generated_at":"2026-12-19 18:00:00","severity":"High","status":"Read","threshold_id":1,"device_id":2},{"alert_id":2,"alert_type":"High Consumption","message":"Daily home consumption above threshold","generated_at":"2026-12-20 23:00:00","severity":"Medium","status":"New","threshold_id":2,"device_id":null},{"alert_id":3,"alert_type":"High Consumption","message":"Charger above threshold","generated_at":"2026-12-20 18:00:00","severity":"High","status":"New","threshold_id":3,"device_id":12},{"alert_id":4,"alert_type":"Device Failure","message":"TV device reporting failure","generated_at":"2026-12-19 10:00:00","severity":"Critical","status":"New","threshold_id":4,"device_id":18},{"alert_id":5,"alert_type":"High Consumption","message":"AC above instant threshold","generated_at":"2026-12-18 18:00:00","severity":"Medium","status":"Resolved","threshold_id":1,"device_id":2}]$fixture$::jsonb)
),

fixture_notification AS (
    SELECT * FROM jsonb_populate_recordset(NULL::public.notification,
        $fixture$[{"notification_id":1,"notification_type":"App","sent_at":"2026-12-19 18:01:00","read_at":"2026-12-19 18:05:00","status":"Read","alert_id":1,"user_id":1},{"notification_id":2,"notification_type":"Email","sent_at":"2026-12-20 23:01:00","read_at":null,"status":"Sent","alert_id":2,"user_id":1},{"notification_id":3,"notification_type":"App","sent_at":"2026-12-20 18:01:00","read_at":null,"status":"Sent","alert_id":3,"user_id":2},{"notification_id":4,"notification_type":"SMS","sent_at":"2026-12-19 10:01:00","read_at":null,"status":"Failed","alert_id":4,"user_id":4},{"notification_id":5,"notification_type":"App","sent_at":"2026-12-19 10:02:00","read_at":null,"status":"Sent","alert_id":4,"user_id":4},{"notification_id":6,"notification_type":"App","sent_at":"2026-12-18 18:01:00","read_at":"2026-12-18 18:10:00","status":"Read","alert_id":5,"user_id":3}]$fixture$::jsonb)
),

fixture_system_event AS (
    SELECT * FROM jsonb_populate_recordset(NULL::public.system_event,
        $fixture$[{"event_id":1,"event_type":"Login","event_time":"2026-12-20 09:00:00","description":"Successful owner login","severity":"Low","status":"Resolved","home_id":1,"device_id":null},{"event_id":2,"event_type":"Device Failure","event_time":"2026-12-19 10:00:00","description":"TV stopped responding","severity":"High","status":"Open","home_id":3,"device_id":18},{"event_id":3,"event_type":"Security","event_time":"2026-12-21 09:00:00","description":"Rejected expired session","severity":"Medium","status":"Resolved","home_id":3,"device_id":null},{"event_id":4,"event_type":"Device Failure","event_time":"2026-12-20 08:00:00","description":"Bedroom light disconnected","severity":"Medium","status":"Open","home_id":1,"device_id":4}]$fixture$::jsonb)
),

fixture_utility_provider AS (
    SELECT * FROM jsonb_populate_recordset(NULL::public.utility_provider,
        $fixture$[{"provider_id":1,"provider_name":"Demo Cairo Power","phone":"0000000001","website":"https://example.test/cairo","address":"Cairo demo office"},{"provider_id":2,"provider_name":"Demo Delta Energy","phone":"0000000002","website":"https://example.test/delta","address":"Delta demo office"}]$fixture$::jsonb)
),

fixture_utility_account AS (
    SELECT * FROM jsonb_populate_recordset(NULL::public.utility_account,
        $fixture$[{"utility_account_id":1,"account_number":"ACC-1001","contract_start":"2026-10-01","contract_end":null,"status":"Active","provider_id":1,"home_id":1},{"utility_account_id":2,"account_number":"ACC-1002","contract_start":"2026-10-01","contract_end":null,"status":"Active","provider_id":2,"home_id":2},{"utility_account_id":3,"account_number":"ACC-1003","contract_start":"2026-11-01","contract_end":null,"status":"Active","provider_id":2,"home_id":3},{"utility_account_id":4,"account_number":"ACC-1004","contract_start":"2026-11-01","contract_end":"2026-12-10","status":"Inactive","provider_id":1,"home_id":4}]$fixture$::jsonb)
),

fixture_bill_plan AS (
    SELECT * FROM jsonb_populate_recordset(NULL::public.bill_plan,
        $fixture$[{"bill_plan_id":1,"bill_plan_name":"Cairo Basic","description":"Demo flat tariff","effective_from":"2026-10-01","effective_until":null,"billing_cycle":"Monthly","provider_id":1},{"bill_plan_id":2,"bill_plan_name":"Delta Basic","description":"Demo flat tariff","effective_from":"2026-10-01","effective_until":null,"billing_cycle":"Monthly","provider_id":2},{"bill_plan_id":3,"bill_plan_name":"Delta Time of Use","description":"Demo peak and off peak tariff","effective_from":"2026-10-01","effective_until":null,"billing_cycle":"Monthly","provider_id":2}]$fixture$::jsonb)
),

fixture_bill_rate AS (
    SELECT * FROM jsonb_populate_recordset(NULL::public.bill_rate,
        $fixture$[{"rate_id":1,"rate_type":"Fixed","price_per_kwh":1.5,"minimum_usage":0,"maximum_usage":null,"start_time":null,"end_time":null,"bill_plan_id":1},{"rate_id":2,"rate_type":"Fixed","price_per_kwh":1.75,"minimum_usage":0,"maximum_usage":null,"start_time":null,"end_time":null,"bill_plan_id":2},{"rate_id":3,"rate_type":"Peak","price_per_kwh":2.5,"minimum_usage":0,"maximum_usage":null,"start_time":"17:00","end_time":"23:00","bill_plan_id":3},{"rate_id":4,"rate_type":"Off-Peak","price_per_kwh":1.25,"minimum_usage":0,"maximum_usage":null,"start_time":"23:00","end_time":"17:00","bill_plan_id":3}]$fixture$::jsonb)
),

fixture_billing_period AS (
    SELECT * FROM jsonb_populate_recordset(NULL::public.billing_period,
        $fixture$[{"utility_account_id":1,"period_id":1,"start_date":"2026-10-01","end_date":"2026-10-31","total_consumption":120},{"utility_account_id":1,"period_id":2,"start_date":"2026-11-01","end_date":"2026-11-30","total_consumption":180},{"utility_account_id":2,"period_id":1,"start_date":"2026-10-01","end_date":"2026-10-31","total_consumption":160},{"utility_account_id":2,"period_id":2,"start_date":"2026-11-01","end_date":"2026-11-30","total_consumption":200},{"utility_account_id":3,"period_id":1,"start_date":"2026-11-01","end_date":"2026-11-30","total_consumption":100},{"utility_account_id":3,"period_id":2,"start_date":"2026-12-01","end_date":"2026-12-31","total_consumption":null},{"utility_account_id":4,"period_id":1,"start_date":"2026-11-01","end_date":"2026-11-30","total_consumption":50}]$fixture$::jsonb)
),

fixture_energy_bill AS (
    SELECT * FROM jsonb_populate_recordset(NULL::public.energy_bill,
        $fixture$[{"utility_account_id":1,"period_id":1,"energy_cost":180,"tax_amount":18,"fixed_charge":10,"due_date":"2026-11-15","status":"Paid","bill_plan_id":1},{"utility_account_id":1,"period_id":2,"energy_cost":270,"tax_amount":27,"fixed_charge":10,"due_date":"2026-12-15","status":"Unpaid","bill_plan_id":1},{"utility_account_id":2,"period_id":1,"energy_cost":280,"tax_amount":28,"fixed_charge":12,"due_date":"2026-11-15","status":"Paid","bill_plan_id":2},{"utility_account_id":2,"period_id":2,"energy_cost":350,"tax_amount":35,"fixed_charge":12,"due_date":"2026-12-15","status":"Unpaid","bill_plan_id":2},{"utility_account_id":3,"period_id":1,"energy_cost":175,"tax_amount":17.5,"fixed_charge":12,"due_date":"2026-12-15","status":"Paid","bill_plan_id":2},{"utility_account_id":4,"period_id":1,"energy_cost":75,"tax_amount":7.5,"fixed_charge":10,"due_date":"2026-12-15","status":"Unpaid","bill_plan_id":1}]$fixture$::jsonb)
),

fixture_payment AS (
    SELECT * FROM jsonb_populate_recordset(NULL::public.payment,
        $fixture$[{"utility_account_id":1,"period_id":1,"payment_id":1,"payment_date":"2026-11-10","amount":208,"payment_method":"Card","transaction_reference":"TX-001","status":"Successful"},{"utility_account_id":1,"period_id":2,"payment_id":1,"payment_date":"2026-12-10","amount":100,"payment_method":"Cash","transaction_reference":"TX-002","status":"Successful"},{"utility_account_id":1,"period_id":2,"payment_id":2,"payment_date":"2026-12-11","amount":50,"payment_method":"Card","transaction_reference":"TX-003","status":"Failed"},{"utility_account_id":2,"period_id":1,"payment_id":1,"payment_date":"2026-11-10","amount":200,"payment_method":"Bank","transaction_reference":"TX-004","status":"Successful"},{"utility_account_id":2,"period_id":1,"payment_id":2,"payment_date":"2026-11-12","amount":120,"payment_method":"Card","transaction_reference":"TX-005","status":"Successful"},{"utility_account_id":3,"period_id":1,"payment_id":1,"payment_date":"2026-12-12","amount":204.5,"payment_method":"Card","transaction_reference":"TX-006","status":"Successful"}]$fixture$::jsonb)
),

fixture_energy_source AS (
    SELECT * FROM jsonb_populate_recordset(NULL::public.energy_source,
        $fixture$[{"source_id":1,"source_type":"Solar","capacity_kwp":5,"azimuth_angle":180,"tilt_angle":25,"installation_date":"2026-11-01","status":"Active","home_id":3},{"source_id":2,"source_type":"Solar","capacity_kwp":3,"azimuth_angle":180,"tilt_angle":25,"installation_date":"2026-11-01","status":"Active","home_id":2},{"source_id":3,"source_type":"Solar","capacity_kwp":2,"azimuth_angle":160,"tilt_angle":20,"installation_date":"2026-11-01","status":"Inactive","home_id":3}]$fixture$::jsonb)
),

fixture_inverter AS (
    SELECT * FROM jsonb_populate_recordset(NULL::public.inverter,
        $fixture$[{"inverter_id":1,"rated_ac_output_kw":5,"efficiency_rating":96,"grid_tied_status":"Hybrid","current_mode":"Self-Consumption","device_id":15},{"inverter_id":2,"rated_ac_output_kw":5,"efficiency_rating":95,"grid_tied_status":"Hybrid","current_mode":"Charging Battery","device_id":19}]$fixture$::jsonb)
),

fixture_storage_unit AS (
    SELECT * FROM jsonb_populate_recordset(NULL::public.storage_unit,
        $fixture$[{"storage_id":1,"usable_capacity_kwh":5,"max_charge_rate_kw":2.5,"max_discharge_rate_kw":2.5,"current_soc_percentage":72,"health_status":"Good","device_id":16,"inverter_id":1},{"storage_id":2,"usable_capacity_kwh":5,"max_charge_rate_kw":2.5,"max_discharge_rate_kw":2.5,"current_soc_percentage":55,"health_status":"Good","device_id":20,"inverter_id":2}]$fixture$::jsonb)
),

fixture_der_telemetry AS (
    SELECT * FROM jsonb_populate_recordset(NULL::public.der_telemetry,
        $fixture$[{"inverter_id":1,"timestamp":"2026-12-19 12:00:00","energy_generated_kwh":2.4,"energy_stored_kwh":0.8,"energy_discharged_kwh":0,"grid_feed_in_kwh":0.4,"source_id":1,"storage_id":1},{"inverter_id":1,"timestamp":"2026-12-19 18:00:00","energy_generated_kwh":0.1,"energy_stored_kwh":0,"energy_discharged_kwh":0.5,"grid_feed_in_kwh":0,"source_id":1,"storage_id":1},{"inverter_id":1,"timestamp":"2026-12-20 12:00:00","energy_generated_kwh":2.6,"energy_stored_kwh":1,"energy_discharged_kwh":0,"grid_feed_in_kwh":0.5,"source_id":1,"storage_id":1},{"inverter_id":1,"timestamp":"2026-12-20 18:00:00","energy_generated_kwh":0,"energy_stored_kwh":0,"energy_discharged_kwh":0.7,"grid_feed_in_kwh":0,"source_id":null,"storage_id":1},{"inverter_id":2,"timestamp":"2026-12-19 12:00:00","energy_generated_kwh":1.6,"energy_stored_kwh":0.8,"energy_discharged_kwh":0,"grid_feed_in_kwh":0.2,"source_id":2,"storage_id":2},{"inverter_id":2,"timestamp":"2026-12-20 12:00:00","energy_generated_kwh":1.8,"energy_stored_kwh":1.1,"energy_discharged_kwh":0,"grid_feed_in_kwh":0.1,"source_id":2,"storage_id":2}]$fixture$::jsonb)
),

fixture_source_storage AS (
    SELECT * FROM jsonb_populate_recordset(NULL::public.source_storage,
        $fixture$[{"source_id":1,"storage_id":1},{"source_id":2,"storage_id":2},{"source_id":3,"storage_id":1}]$fixture$::jsonb)
),

fixture_inverter_source AS (
    SELECT * FROM jsonb_populate_recordset(NULL::public.inverter_source,
        $fixture$[{"source_id":1,"inverter_id":1},{"source_id":2,"inverter_id":2},{"source_id":3,"inverter_id":1}]$fixture$::jsonb)
),

fixture_checks AS (
    SELECT 'app_user' AS table_name, 8 AS expected_rows,
           (SELECT count(*) FROM public.app_user) AS actual_rows,
           (SELECT count(*) FROM (
               SELECT * FROM public.app_user
               EXCEPT ALL SELECT * FROM fixture_app_user
           ) AS extra) AS extra_rows,
           (SELECT count(*) FROM (
               SELECT * FROM fixture_app_user
               EXCEPT ALL SELECT * FROM public.app_user
           ) AS missing) AS missing_rows
    UNION ALL
    SELECT 'role' AS table_name, 4 AS expected_rows,
           (SELECT count(*) FROM public.role) AS actual_rows,
           (SELECT count(*) FROM (
               SELECT * FROM public.role
               EXCEPT ALL SELECT * FROM fixture_role
           ) AS extra) AS extra_rows,
           (SELECT count(*) FROM (
               SELECT * FROM fixture_role
               EXCEPT ALL SELECT * FROM public.role
           ) AS missing) AS missing_rows
    UNION ALL
    SELECT 'permission' AS table_name, 7 AS expected_rows,
           (SELECT count(*) FROM public.permission) AS actual_rows,
           (SELECT count(*) FROM (
               SELECT * FROM public.permission
               EXCEPT ALL SELECT * FROM fixture_permission
           ) AS extra) AS extra_rows,
           (SELECT count(*) FROM (
               SELECT * FROM fixture_permission
               EXCEPT ALL SELECT * FROM public.permission
           ) AS missing) AS missing_rows
    UNION ALL
    SELECT 'role_permission' AS table_name, 15 AS expected_rows,
           (SELECT count(*) FROM public.role_permission) AS actual_rows,
           (SELECT count(*) FROM (
               SELECT * FROM public.role_permission
               EXCEPT ALL SELECT * FROM fixture_role_permission
           ) AS extra) AS extra_rows,
           (SELECT count(*) FROM (
               SELECT * FROM fixture_role_permission
               EXCEPT ALL SELECT * FROM public.role_permission
           ) AS missing) AS missing_rows
    UNION ALL
    SELECT 'postal_area' AS table_name, 3 AS expected_rows,
           (SELECT count(*) FROM public.postal_area) AS actual_rows,
           (SELECT count(*) FROM (
               SELECT * FROM public.postal_area
               EXCEPT ALL SELECT * FROM fixture_postal_area
           ) AS extra) AS extra_rows,
           (SELECT count(*) FROM (
               SELECT * FROM fixture_postal_area
               EXCEPT ALL SELECT * FROM public.postal_area
           ) AS missing) AS missing_rows
    UNION ALL
    SELECT 'home' AS table_name, 4 AS expected_rows,
           (SELECT count(*) FROM public.home) AS actual_rows,
           (SELECT count(*) FROM (
               SELECT * FROM public.home
               EXCEPT ALL SELECT * FROM fixture_home
           ) AS extra) AS extra_rows,
           (SELECT count(*) FROM (
               SELECT * FROM fixture_home
               EXCEPT ALL SELECT * FROM public.home
           ) AS missing) AS missing_rows
    UNION ALL
    SELECT 'floor' AS table_name, 6 AS expected_rows,
           (SELECT count(*) FROM public.floor) AS actual_rows,
           (SELECT count(*) FROM (
               SELECT * FROM public.floor
               EXCEPT ALL SELECT * FROM fixture_floor
           ) AS extra) AS extra_rows,
           (SELECT count(*) FROM (
               SELECT * FROM fixture_floor
               EXCEPT ALL SELECT * FROM public.floor
           ) AS missing) AS missing_rows
    UNION ALL
    SELECT 'room' AS table_name, 11 AS expected_rows,
           (SELECT count(*) FROM public.room) AS actual_rows,
           (SELECT count(*) FROM (
               SELECT * FROM public.room
               EXCEPT ALL SELECT * FROM fixture_room
           ) AS extra) AS extra_rows,
           (SELECT count(*) FROM (
               SELECT * FROM fixture_room
               EXCEPT ALL SELECT * FROM public.room
           ) AS missing) AS missing_rows
    UNION ALL
    SELECT 'zone' AS table_name, 7 AS expected_rows,
           (SELECT count(*) FROM public.zone) AS actual_rows,
           (SELECT count(*) FROM (
               SELECT * FROM public.zone
               EXCEPT ALL SELECT * FROM fixture_zone
           ) AS extra) AS extra_rows,
           (SELECT count(*) FROM (
               SELECT * FROM fixture_zone
               EXCEPT ALL SELECT * FROM public.zone
           ) AS missing) AS missing_rows
    UNION ALL
    SELECT 'zone_room' AS table_name, 11 AS expected_rows,
           (SELECT count(*) FROM public.zone_room) AS actual_rows,
           (SELECT count(*) FROM (
               SELECT * FROM public.zone_room
               EXCEPT ALL SELECT * FROM fixture_zone_room
           ) AS extra) AS extra_rows,
           (SELECT count(*) FROM (
               SELECT * FROM fixture_zone_room
               EXCEPT ALL SELECT * FROM public.zone_room
           ) AS missing) AS missing_rows
    UNION ALL
    SELECT 'user_role' AS table_name, 10 AS expected_rows,
           (SELECT count(*) FROM public.user_role) AS actual_rows,
           (SELECT count(*) FROM (
               SELECT * FROM public.user_role
               EXCEPT ALL SELECT * FROM fixture_user_role
           ) AS extra) AS extra_rows,
           (SELECT count(*) FROM (
               SELECT * FROM fixture_user_role
               EXCEPT ALL SELECT * FROM public.user_role
           ) AS missing) AS missing_rows
    UNION ALL
    SELECT 'access_grant' AS table_name, 5 AS expected_rows,
           (SELECT count(*) FROM public.access_grant) AS actual_rows,
           (SELECT count(*) FROM (
               SELECT * FROM public.access_grant
               EXCEPT ALL SELECT * FROM fixture_access_grant
           ) AS extra) AS extra_rows,
           (SELECT count(*) FROM (
               SELECT * FROM fixture_access_grant
               EXCEPT ALL SELECT * FROM public.access_grant
           ) AS missing) AS missing_rows
    UNION ALL
    SELECT 'device_type' AS table_name, 9 AS expected_rows,
           (SELECT count(*) FROM public.device_type) AS actual_rows,
           (SELECT count(*) FROM (
               SELECT * FROM public.device_type
               EXCEPT ALL SELECT * FROM fixture_device_type
           ) AS extra) AS extra_rows,
           (SELECT count(*) FROM (
               SELECT * FROM fixture_device_type
               EXCEPT ALL SELECT * FROM public.device_type
           ) AS missing) AS missing_rows
    UNION ALL
    SELECT 'device_model' AS table_name, 9 AS expected_rows,
           (SELECT count(*) FROM public.device_model) AS actual_rows,
           (SELECT count(*) FROM (
               SELECT * FROM public.device_model
               EXCEPT ALL SELECT * FROM fixture_device_model
           ) AS extra) AS extra_rows,
           (SELECT count(*) FROM (
               SELECT * FROM fixture_device_model
               EXCEPT ALL SELECT * FROM public.device_model
           ) AS missing) AS missing_rows
    UNION ALL
    SELECT 'device' AS table_name, 20 AS expected_rows,
           (SELECT count(*) FROM public.device) AS actual_rows,
           (SELECT count(*) FROM (
               SELECT * FROM public.device
               EXCEPT ALL SELECT * FROM fixture_device
           ) AS extra) AS extra_rows,
           (SELECT count(*) FROM (
               SELECT * FROM fixture_device
               EXCEPT ALL SELECT * FROM public.device
           ) AS missing) AS missing_rows
    UNION ALL
    SELECT 'device_state' AS table_name, 52 AS expected_rows,
           (SELECT count(*) FROM public.device_state) AS actual_rows,
           (SELECT count(*) FROM (
               SELECT * FROM public.device_state
               EXCEPT ALL SELECT * FROM fixture_device_state
           ) AS extra) AS extra_rows,
           (SELECT count(*) FROM (
               SELECT * FROM fixture_device_state
               EXCEPT ALL SELECT * FROM public.device_state
           ) AS missing) AS missing_rows
    UNION ALL
    SELECT 'device_connection' AS table_name, 21 AS expected_rows,
           (SELECT count(*) FROM public.device_connection) AS actual_rows,
           (SELECT count(*) FROM (
               SELECT * FROM public.device_connection
               EXCEPT ALL SELECT * FROM fixture_device_connection
           ) AS extra) AS extra_rows,
           (SELECT count(*) FROM (
               SELECT * FROM fixture_device_connection
               EXCEPT ALL SELECT * FROM public.device_connection
           ) AS missing) AS missing_rows
    UNION ALL
    SELECT 'device_command' AS table_name, 8 AS expected_rows,
           (SELECT count(*) FROM public.device_command) AS actual_rows,
           (SELECT count(*) FROM (
               SELECT * FROM public.device_command
               EXCEPT ALL SELECT * FROM fixture_device_command
           ) AS extra) AS extra_rows,
           (SELECT count(*) FROM (
               SELECT * FROM fixture_device_command
               EXCEPT ALL SELECT * FROM public.device_command
           ) AS missing) AS missing_rows
    UNION ALL
    SELECT 'device_maintenance' AS table_name, 4 AS expected_rows,
           (SELECT count(*) FROM public.device_maintenance) AS actual_rows,
           (SELECT count(*) FROM (
               SELECT * FROM public.device_maintenance
               EXCEPT ALL SELECT * FROM fixture_device_maintenance
           ) AS extra) AS extra_rows,
           (SELECT count(*) FROM (
               SELECT * FROM fixture_device_maintenance
               EXCEPT ALL SELECT * FROM public.device_maintenance
           ) AS missing) AS missing_rows
    UNION ALL
    SELECT 'firmware' AS table_name, 2 AS expected_rows,
           (SELECT count(*) FROM public.firmware) AS actual_rows,
           (SELECT count(*) FROM (
               SELECT * FROM public.firmware
               EXCEPT ALL SELECT * FROM fixture_firmware
           ) AS extra) AS extra_rows,
           (SELECT count(*) FROM (
               SELECT * FROM fixture_firmware
               EXCEPT ALL SELECT * FROM public.firmware
           ) AS missing) AS missing_rows
    UNION ALL
    SELECT 'firmware_compatibility' AS table_name, 18 AS expected_rows,
           (SELECT count(*) FROM public.firmware_compatibility) AS actual_rows,
           (SELECT count(*) FROM (
               SELECT * FROM public.firmware_compatibility
               EXCEPT ALL SELECT * FROM fixture_firmware_compatibility
           ) AS extra) AS extra_rows,
           (SELECT count(*) FROM (
               SELECT * FROM fixture_firmware_compatibility
               EXCEPT ALL SELECT * FROM public.firmware_compatibility
           ) AS missing) AS missing_rows
    UNION ALL
    SELECT 'firmware_update' AS table_name, 5 AS expected_rows,
           (SELECT count(*) FROM public.firmware_update) AS actual_rows,
           (SELECT count(*) FROM (
               SELECT * FROM public.firmware_update
               EXCEPT ALL SELECT * FROM fixture_firmware_update
           ) AS extra) AS extra_rows,
           (SELECT count(*) FROM (
               SELECT * FROM fixture_firmware_update
               EXCEPT ALL SELECT * FROM public.firmware_update
           ) AS missing) AS missing_rows
    UNION ALL
    SELECT 'audit_log' AS table_name, 6 AS expected_rows,
           (SELECT count(*) FROM public.audit_log) AS actual_rows,
           (SELECT count(*) FROM (
               SELECT * FROM public.audit_log
               EXCEPT ALL SELECT * FROM fixture_audit_log
           ) AS extra) AS extra_rows,
           (SELECT count(*) FROM (
               SELECT * FROM fixture_audit_log
               EXCEPT ALL SELECT * FROM public.audit_log
           ) AS missing) AS missing_rows
    UNION ALL
    SELECT 'energy_reading' AS table_name, 128 AS expected_rows,
           (SELECT count(*) FROM public.energy_reading) AS actual_rows,
           (SELECT count(*) FROM (
               SELECT * FROM public.energy_reading
               EXCEPT ALL SELECT * FROM fixture_energy_reading
           ) AS extra) AS extra_rows,
           (SELECT count(*) FROM (
               SELECT * FROM fixture_energy_reading
               EXCEPT ALL SELECT * FROM public.energy_reading
           ) AS missing) AS missing_rows
    UNION ALL
    SELECT 'energy_usage_session' AS table_name, 14 AS expected_rows,
           (SELECT count(*) FROM public.energy_usage_session) AS actual_rows,
           (SELECT count(*) FROM (
               SELECT * FROM public.energy_usage_session
               EXCEPT ALL SELECT * FROM fixture_energy_usage_session
           ) AS extra) AS extra_rows,
           (SELECT count(*) FROM (
               SELECT * FROM fixture_energy_usage_session
               EXCEPT ALL SELECT * FROM public.energy_usage_session
           ) AS missing) AS missing_rows
    UNION ALL
    SELECT 'energy_meter' AS table_name, 4 AS expected_rows,
           (SELECT count(*) FROM public.energy_meter) AS actual_rows,
           (SELECT count(*) FROM (
               SELECT * FROM public.energy_meter
               EXCEPT ALL SELECT * FROM fixture_energy_meter
           ) AS extra) AS extra_rows,
           (SELECT count(*) FROM (
               SELECT * FROM fixture_energy_meter
               EXCEPT ALL SELECT * FROM public.energy_meter
           ) AS missing) AS missing_rows
    UNION ALL
    SELECT 'meter_reading' AS table_name, 12 AS expected_rows,
           (SELECT count(*) FROM public.meter_reading) AS actual_rows,
           (SELECT count(*) FROM (
               SELECT * FROM public.meter_reading
               EXCEPT ALL SELECT * FROM fixture_meter_reading
           ) AS extra) AS extra_rows,
           (SELECT count(*) FROM (
               SELECT * FROM fixture_meter_reading
               EXCEPT ALL SELECT * FROM public.meter_reading
           ) AS missing) AS missing_rows
    UNION ALL
    SELECT 'automation_rule' AS table_name, 4 AS expected_rows,
           (SELECT count(*) FROM public.automation_rule) AS actual_rows,
           (SELECT count(*) FROM (
               SELECT * FROM public.automation_rule
               EXCEPT ALL SELECT * FROM fixture_automation_rule
           ) AS extra) AS extra_rows,
           (SELECT count(*) FROM (
               SELECT * FROM fixture_automation_rule
               EXCEPT ALL SELECT * FROM public.automation_rule
           ) AS missing) AS missing_rows
    UNION ALL
    SELECT 'automation_trigger' AS table_name, 4 AS expected_rows,
           (SELECT count(*) FROM public.automation_trigger) AS actual_rows,
           (SELECT count(*) FROM (
               SELECT * FROM public.automation_trigger
               EXCEPT ALL SELECT * FROM fixture_automation_trigger
           ) AS extra) AS extra_rows,
           (SELECT count(*) FROM (
               SELECT * FROM fixture_automation_trigger
               EXCEPT ALL SELECT * FROM public.automation_trigger
           ) AS missing) AS missing_rows
    UNION ALL
    SELECT 'automation_action' AS table_name, 5 AS expected_rows,
           (SELECT count(*) FROM public.automation_action) AS actual_rows,
           (SELECT count(*) FROM (
               SELECT * FROM public.automation_action
               EXCEPT ALL SELECT * FROM fixture_automation_action
           ) AS extra) AS extra_rows,
           (SELECT count(*) FROM (
               SELECT * FROM fixture_automation_action
               EXCEPT ALL SELECT * FROM public.automation_action
           ) AS missing) AS missing_rows
    UNION ALL
    SELECT 'action_trigger' AS table_name, 5 AS expected_rows,
           (SELECT count(*) FROM public.action_trigger) AS actual_rows,
           (SELECT count(*) FROM (
               SELECT * FROM public.action_trigger
               EXCEPT ALL SELECT * FROM fixture_action_trigger
           ) AS extra) AS extra_rows,
           (SELECT count(*) FROM (
               SELECT * FROM fixture_action_trigger
               EXCEPT ALL SELECT * FROM public.action_trigger
           ) AS missing) AS missing_rows
    UNION ALL
    SELECT 'scene' AS table_name, 4 AS expected_rows,
           (SELECT count(*) FROM public.scene) AS actual_rows,
           (SELECT count(*) FROM (
               SELECT * FROM public.scene
               EXCEPT ALL SELECT * FROM fixture_scene
           ) AS extra) AS extra_rows,
           (SELECT count(*) FROM (
               SELECT * FROM fixture_scene
               EXCEPT ALL SELECT * FROM public.scene
           ) AS missing) AS missing_rows
    UNION ALL
    SELECT 'scene_action' AS table_name, 7 AS expected_rows,
           (SELECT count(*) FROM public.scene_action) AS actual_rows,
           (SELECT count(*) FROM (
               SELECT * FROM public.scene_action
               EXCEPT ALL SELECT * FROM fixture_scene_action
           ) AS extra) AS extra_rows,
           (SELECT count(*) FROM (
               SELECT * FROM fixture_scene_action
               EXCEPT ALL SELECT * FROM public.scene_action
           ) AS missing) AS missing_rows
    UNION ALL
    SELECT 'schedule' AS table_name, 4 AS expected_rows,
           (SELECT count(*) FROM public.schedule) AS actual_rows,
           (SELECT count(*) FROM (
               SELECT * FROM public.schedule
               EXCEPT ALL SELECT * FROM fixture_schedule
           ) AS extra) AS extra_rows,
           (SELECT count(*) FROM (
               SELECT * FROM fixture_schedule
               EXCEPT ALL SELECT * FROM public.schedule
           ) AS missing) AS missing_rows
    UNION ALL
    SELECT 'schedule_scene' AS table_name, 4 AS expected_rows,
           (SELECT count(*) FROM public.schedule_scene) AS actual_rows,
           (SELECT count(*) FROM (
               SELECT * FROM public.schedule_scene
               EXCEPT ALL SELECT * FROM fixture_schedule_scene
           ) AS extra) AS extra_rows,
           (SELECT count(*) FROM (
               SELECT * FROM fixture_schedule_scene
               EXCEPT ALL SELECT * FROM public.schedule_scene
           ) AS missing) AS missing_rows
    UNION ALL
    SELECT 'schedule_day' AS table_name, 16 AS expected_rows,
           (SELECT count(*) FROM public.schedule_day) AS actual_rows,
           (SELECT count(*) FROM (
               SELECT * FROM public.schedule_day
               EXCEPT ALL SELECT * FROM fixture_schedule_day
           ) AS extra) AS extra_rows,
           (SELECT count(*) FROM (
               SELECT * FROM fixture_schedule_day
               EXCEPT ALL SELECT * FROM public.schedule_day
           ) AS missing) AS missing_rows
    UNION ALL
    SELECT 'alert_threshold' AS table_name, 5 AS expected_rows,
           (SELECT count(*) FROM public.alert_threshold) AS actual_rows,
           (SELECT count(*) FROM (
               SELECT * FROM public.alert_threshold
               EXCEPT ALL SELECT * FROM fixture_alert_threshold
           ) AS extra) AS extra_rows,
           (SELECT count(*) FROM (
               SELECT * FROM fixture_alert_threshold
               EXCEPT ALL SELECT * FROM public.alert_threshold
           ) AS missing) AS missing_rows
    UNION ALL
    SELECT 'device_threshold' AS table_name, 5 AS expected_rows,
           (SELECT count(*) FROM public.device_threshold) AS actual_rows,
           (SELECT count(*) FROM (
               SELECT * FROM public.device_threshold
               EXCEPT ALL SELECT * FROM fixture_device_threshold
           ) AS extra) AS extra_rows,
           (SELECT count(*) FROM (
               SELECT * FROM fixture_device_threshold
               EXCEPT ALL SELECT * FROM public.device_threshold
           ) AS missing) AS missing_rows
    UNION ALL
    SELECT 'alert' AS table_name, 5 AS expected_rows,
           (SELECT count(*) FROM public.alert) AS actual_rows,
           (SELECT count(*) FROM (
               SELECT * FROM public.alert
               EXCEPT ALL SELECT * FROM fixture_alert
           ) AS extra) AS extra_rows,
           (SELECT count(*) FROM (
               SELECT * FROM fixture_alert
               EXCEPT ALL SELECT * FROM public.alert
           ) AS missing) AS missing_rows
    UNION ALL
    SELECT 'notification' AS table_name, 6 AS expected_rows,
           (SELECT count(*) FROM public.notification) AS actual_rows,
           (SELECT count(*) FROM (
               SELECT * FROM public.notification
               EXCEPT ALL SELECT * FROM fixture_notification
           ) AS extra) AS extra_rows,
           (SELECT count(*) FROM (
               SELECT * FROM fixture_notification
               EXCEPT ALL SELECT * FROM public.notification
           ) AS missing) AS missing_rows
    UNION ALL
    SELECT 'system_event' AS table_name, 4 AS expected_rows,
           (SELECT count(*) FROM public.system_event) AS actual_rows,
           (SELECT count(*) FROM (
               SELECT * FROM public.system_event
               EXCEPT ALL SELECT * FROM fixture_system_event
           ) AS extra) AS extra_rows,
           (SELECT count(*) FROM (
               SELECT * FROM fixture_system_event
               EXCEPT ALL SELECT * FROM public.system_event
           ) AS missing) AS missing_rows
    UNION ALL
    SELECT 'utility_provider' AS table_name, 2 AS expected_rows,
           (SELECT count(*) FROM public.utility_provider) AS actual_rows,
           (SELECT count(*) FROM (
               SELECT * FROM public.utility_provider
               EXCEPT ALL SELECT * FROM fixture_utility_provider
           ) AS extra) AS extra_rows,
           (SELECT count(*) FROM (
               SELECT * FROM fixture_utility_provider
               EXCEPT ALL SELECT * FROM public.utility_provider
           ) AS missing) AS missing_rows
    UNION ALL
    SELECT 'utility_account' AS table_name, 4 AS expected_rows,
           (SELECT count(*) FROM public.utility_account) AS actual_rows,
           (SELECT count(*) FROM (
               SELECT * FROM public.utility_account
               EXCEPT ALL SELECT * FROM fixture_utility_account
           ) AS extra) AS extra_rows,
           (SELECT count(*) FROM (
               SELECT * FROM fixture_utility_account
               EXCEPT ALL SELECT * FROM public.utility_account
           ) AS missing) AS missing_rows
    UNION ALL
    SELECT 'bill_plan' AS table_name, 3 AS expected_rows,
           (SELECT count(*) FROM public.bill_plan) AS actual_rows,
           (SELECT count(*) FROM (
               SELECT * FROM public.bill_plan
               EXCEPT ALL SELECT * FROM fixture_bill_plan
           ) AS extra) AS extra_rows,
           (SELECT count(*) FROM (
               SELECT * FROM fixture_bill_plan
               EXCEPT ALL SELECT * FROM public.bill_plan
           ) AS missing) AS missing_rows
    UNION ALL
    SELECT 'bill_rate' AS table_name, 4 AS expected_rows,
           (SELECT count(*) FROM public.bill_rate) AS actual_rows,
           (SELECT count(*) FROM (
               SELECT * FROM public.bill_rate
               EXCEPT ALL SELECT * FROM fixture_bill_rate
           ) AS extra) AS extra_rows,
           (SELECT count(*) FROM (
               SELECT * FROM fixture_bill_rate
               EXCEPT ALL SELECT * FROM public.bill_rate
           ) AS missing) AS missing_rows
    UNION ALL
    SELECT 'billing_period' AS table_name, 7 AS expected_rows,
           (SELECT count(*) FROM public.billing_period) AS actual_rows,
           (SELECT count(*) FROM (
               SELECT * FROM public.billing_period
               EXCEPT ALL SELECT * FROM fixture_billing_period
           ) AS extra) AS extra_rows,
           (SELECT count(*) FROM (
               SELECT * FROM fixture_billing_period
               EXCEPT ALL SELECT * FROM public.billing_period
           ) AS missing) AS missing_rows
    UNION ALL
    SELECT 'energy_bill' AS table_name, 6 AS expected_rows,
           (SELECT count(*) FROM public.energy_bill) AS actual_rows,
           (SELECT count(*) FROM (
               SELECT * FROM public.energy_bill
               EXCEPT ALL SELECT * FROM fixture_energy_bill
           ) AS extra) AS extra_rows,
           (SELECT count(*) FROM (
               SELECT * FROM fixture_energy_bill
               EXCEPT ALL SELECT * FROM public.energy_bill
           ) AS missing) AS missing_rows
    UNION ALL
    SELECT 'payment' AS table_name, 6 AS expected_rows,
           (SELECT count(*) FROM public.payment) AS actual_rows,
           (SELECT count(*) FROM (
               SELECT * FROM public.payment
               EXCEPT ALL SELECT * FROM fixture_payment
           ) AS extra) AS extra_rows,
           (SELECT count(*) FROM (
               SELECT * FROM fixture_payment
               EXCEPT ALL SELECT * FROM public.payment
           ) AS missing) AS missing_rows
    UNION ALL
    SELECT 'energy_source' AS table_name, 3 AS expected_rows,
           (SELECT count(*) FROM public.energy_source) AS actual_rows,
           (SELECT count(*) FROM (
               SELECT * FROM public.energy_source
               EXCEPT ALL SELECT * FROM fixture_energy_source
           ) AS extra) AS extra_rows,
           (SELECT count(*) FROM (
               SELECT * FROM fixture_energy_source
               EXCEPT ALL SELECT * FROM public.energy_source
           ) AS missing) AS missing_rows
    UNION ALL
    SELECT 'inverter' AS table_name, 2 AS expected_rows,
           (SELECT count(*) FROM public.inverter) AS actual_rows,
           (SELECT count(*) FROM (
               SELECT * FROM public.inverter
               EXCEPT ALL SELECT * FROM fixture_inverter
           ) AS extra) AS extra_rows,
           (SELECT count(*) FROM (
               SELECT * FROM fixture_inverter
               EXCEPT ALL SELECT * FROM public.inverter
           ) AS missing) AS missing_rows
    UNION ALL
    SELECT 'storage_unit' AS table_name, 2 AS expected_rows,
           (SELECT count(*) FROM public.storage_unit) AS actual_rows,
           (SELECT count(*) FROM (
               SELECT * FROM public.storage_unit
               EXCEPT ALL SELECT * FROM fixture_storage_unit
           ) AS extra) AS extra_rows,
           (SELECT count(*) FROM (
               SELECT * FROM fixture_storage_unit
               EXCEPT ALL SELECT * FROM public.storage_unit
           ) AS missing) AS missing_rows
    UNION ALL
    SELECT 'der_telemetry' AS table_name, 6 AS expected_rows,
           (SELECT count(*) FROM public.der_telemetry) AS actual_rows,
           (SELECT count(*) FROM (
               SELECT * FROM public.der_telemetry
               EXCEPT ALL SELECT * FROM fixture_der_telemetry
           ) AS extra) AS extra_rows,
           (SELECT count(*) FROM (
               SELECT * FROM fixture_der_telemetry
               EXCEPT ALL SELECT * FROM public.der_telemetry
           ) AS missing) AS missing_rows
    UNION ALL
    SELECT 'source_storage' AS table_name, 3 AS expected_rows,
           (SELECT count(*) FROM public.source_storage) AS actual_rows,
           (SELECT count(*) FROM (
               SELECT * FROM public.source_storage
               EXCEPT ALL SELECT * FROM fixture_source_storage
           ) AS extra) AS extra_rows,
           (SELECT count(*) FROM (
               SELECT * FROM fixture_source_storage
               EXCEPT ALL SELECT * FROM public.source_storage
           ) AS missing) AS missing_rows
    UNION ALL
    SELECT 'inverter_source' AS table_name, 3 AS expected_rows,
           (SELECT count(*) FROM public.inverter_source) AS actual_rows,
           (SELECT count(*) FROM (
               SELECT * FROM public.inverter_source
               EXCEPT ALL SELECT * FROM fixture_inverter_source
           ) AS extra) AS extra_rows,
           (SELECT count(*) FROM (
               SELECT * FROM fixture_inverter_source
               EXCEPT ALL SELECT * FROM public.inverter_source
           ) AS missing) AS missing_rows
),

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

query_checks AS (
    SELECT 'Q01' AS query_id, 7 AS expected_rows, count(*) AS actual_rows FROM q01
    UNION ALL
    SELECT 'Q02' AS query_id, 9 AS expected_rows, count(*) AS actual_rows FROM q02
    UNION ALL
    SELECT 'Q03' AS query_id, 15 AS expected_rows, count(*) AS actual_rows FROM q03
    UNION ALL
    SELECT 'Q04' AS query_id, 2 AS expected_rows, count(*) AS actual_rows FROM q04
    UNION ALL
    SELECT 'Q05' AS query_id, 4 AS expected_rows, count(*) AS actual_rows FROM q05
    UNION ALL
    SELECT 'Q06' AS query_id, 4 AS expected_rows, count(*) AS actual_rows FROM q06
    UNION ALL
    SELECT 'Q07' AS query_id, 11 AS expected_rows, count(*) AS actual_rows FROM q07
    UNION ALL
    SELECT 'Q08' AS query_id, 2 AS expected_rows, count(*) AS actual_rows FROM q08
    UNION ALL
    SELECT 'Q09' AS query_id, 12 AS expected_rows, count(*) AS actual_rows FROM q09
    UNION ALL
    SELECT 'Q10' AS query_id, 20 AS expected_rows, count(*) AS actual_rows FROM q10
    UNION ALL
    SELECT 'Q11' AS query_id, 2 AS expected_rows, count(*) AS actual_rows FROM q11
    UNION ALL
    SELECT 'Q12' AS query_id, 11 AS expected_rows, count(*) AS actual_rows FROM q12
    UNION ALL
    SELECT 'Q13' AS query_id, 16 AS expected_rows, count(*) AS actual_rows FROM q13
    UNION ALL
    SELECT 'Q14' AS query_id, 3 AS expected_rows, count(*) AS actual_rows FROM q14
    UNION ALL
    SELECT 'Q15' AS query_id, 3 AS expected_rows, count(*) AS actual_rows FROM q15
    UNION ALL
    SELECT 'Q16' AS query_id, 14 AS expected_rows, count(*) AS actual_rows FROM q16
    UNION ALL
    SELECT 'Q17' AS query_id, 5 AS expected_rows, count(*) AS actual_rows FROM q17
    UNION ALL
    SELECT 'Q18' AS query_id, 4 AS expected_rows, count(*) AS actual_rows FROM q18
    UNION ALL
    SELECT 'Q19' AS query_id, 4 AS expected_rows, count(*) AS actual_rows FROM q19
    UNION ALL
    SELECT 'Q20' AS query_id, 3 AS expected_rows, count(*) AS actual_rows FROM q20
    UNION ALL
    SELECT 'Q21' AS query_id, 14 AS expected_rows, count(*) AS actual_rows FROM q21
    UNION ALL
    SELECT 'Q22' AS query_id, 7 AS expected_rows, count(*) AS actual_rows FROM q22
    UNION ALL
    SELECT 'Q23' AS query_id, 3 AS expected_rows, count(*) AS actual_rows FROM q23
    UNION ALL
    SELECT 'Q24' AS query_id, 3 AS expected_rows, count(*) AS actual_rows FROM q24
    UNION ALL
    SELECT 'Q25' AS query_id, 6 AS expected_rows, count(*) AS actual_rows FROM q25
    UNION ALL
    SELECT 'Q26' AS query_id, 6 AS expected_rows, count(*) AS actual_rows FROM q26
    UNION ALL
    SELECT 'Q27' AS query_id, 4 AS expected_rows, count(*) AS actual_rows FROM q27
    UNION ALL
    SELECT 'Q28' AS query_id, 1 AS expected_rows, count(*) AS actual_rows FROM q28
    UNION ALL
    SELECT 'Q29' AS query_id, 3 AS expected_rows, count(*) AS actual_rows FROM q29
    UNION ALL
    SELECT 'Q30' AS query_id, 2 AS expected_rows, count(*) AS actual_rows FROM q30
    UNION ALL
    SELECT 'Q31' AS query_id, 3 AS expected_rows, count(*) AS actual_rows FROM q31
    UNION ALL
    SELECT 'Q32' AS query_id, 5 AS expected_rows, count(*) AS actual_rows FROM q32
    UNION ALL
    SELECT 'Q33' AS query_id, 2 AS expected_rows, count(*) AS actual_rows FROM q33
    UNION ALL
    SELECT 'Q34' AS query_id, 2 AS expected_rows, count(*) AS actual_rows FROM q34
    UNION ALL
    SELECT 'Q35' AS query_id, 2 AS expected_rows, count(*) AS actual_rows FROM q35
    UNION ALL
    SELECT 'Q36' AS query_id, 4 AS expected_rows, count(*) AS actual_rows FROM q36
),

opt01_after AS (
    SELECT DISTINCT u.user_id, u.first_name, u.last_name, h.home_name, r.role_name
    FROM (SELECT * FROM app_user WHERE status = 'Active') AS u
    JOIN (SELECT * FROM user_role WHERE status = 'Active') AS m
        ON u.user_id = m.user_id
    JOIN home AS h ON m.home_id = h.home_id
    JOIN role AS r ON m.role_id = r.role_id
),

opt02_after AS (
    SELECT DISTINCT h.home_id, h.home_name, p.city, h.country, h.postal_code
    FROM home AS h
    JOIN postal_area AS p
        ON h.country = p.country AND h.postal_code = p.postal_code
),

opt03_after AS (
    SELECT DISTINCT d.device_id, d.device_name, t.type_name, m.power_rating
    FROM (
        SELECT device_id, device_name, manufacturer, model
        FROM device
        WHERE status = 'Online'
    ) AS d
    JOIN (
        SELECT manufacturer, model, device_type_id, power_rating
        FROM device_model
    ) AS m ON d.manufacturer = m.manufacturer AND d.model = m.model
    JOIN (
        SELECT device_type_id, type_name
        FROM device_type
        WHERE controllable = TRUE
    ) AS t ON m.device_type_id = t.device_type_id
),

opt04_after AS (
    WITH device_totals AS (
        SELECT device_id, SUM(energy_consumed_kwh) AS device_kwh
        FROM energy_reading
        GROUP BY device_id
    )
    SELECT d.home_id, h.home_name, SUM(t.device_kwh) AS total_kwh
    FROM home AS h
    JOIN device AS d ON h.home_id = d.home_id
    JOIN device_totals AS t ON d.device_id = t.device_id
    GROUP BY d.home_id, h.home_name
),

opt05_after AS (
    SELECT DISTINCT r.rule_id, r.automation_name, t.trigger_id, t.trigger_type,
           t.threshold_value, a.action_num, a.action_type, d.device_name
    FROM (
        SELECT rule_id, automation_name
        FROM automation_rule
        WHERE status = 'Active'
    ) AS r
    JOIN action_trigger AS x ON r.rule_id = x.rule_id
    JOIN automation_trigger AS t
        ON x.rule_id = t.rule_id AND x.trigger_id = t.trigger_id
    JOIN automation_action AS a
        ON x.rule_id = a.rule_id AND x.action_num = a.action_num
    JOIN device AS d ON a.device_id = d.device_id
),

optimization_checks AS (
    SELECT 'OPT01' AS optimization,
           (SELECT count(*) FROM q02) AS before_rows,
           (SELECT count(*) FROM opt01_after) AS after_rows,
           9 AS expected_rows,
           NOT EXISTS (
              SELECT * FROM q02
              EXCEPT ALL SELECT * FROM opt01_after
           ) AND NOT EXISTS (
              SELECT * FROM opt01_after
              EXCEPT ALL SELECT * FROM q02
           ) AS equivalent
    UNION ALL
    SELECT 'OPT02' AS optimization,
           (SELECT count(*) FROM q06) AS before_rows,
           (SELECT count(*) FROM opt02_after) AS after_rows,
           4 AS expected_rows,
           NOT EXISTS (
              SELECT * FROM q06
              EXCEPT ALL SELECT * FROM opt02_after
           ) AND NOT EXISTS (
              SELECT * FROM opt02_after
              EXCEPT ALL SELECT * FROM q06
           ) AS equivalent
    UNION ALL
    SELECT 'OPT03' AS optimization,
           (SELECT count(*) FROM q09) AS before_rows,
           (SELECT count(*) FROM opt03_after) AS after_rows,
           12 AS expected_rows,
           NOT EXISTS (
              SELECT * FROM q09
              EXCEPT ALL SELECT * FROM opt03_after
           ) AND NOT EXISTS (
              SELECT * FROM opt03_after
              EXCEPT ALL SELECT * FROM q09
           ) AS equivalent
    UNION ALL
    SELECT 'OPT04' AS optimization,
           (SELECT count(*) FROM q14) AS before_rows,
           (SELECT count(*) FROM opt04_after) AS after_rows,
           3 AS expected_rows,
           NOT EXISTS (
              SELECT * FROM q14
              EXCEPT ALL SELECT * FROM opt04_after
           ) AND NOT EXISTS (
              SELECT * FROM opt04_after
              EXCEPT ALL SELECT * FROM q14
           ) AS equivalent
    UNION ALL
    SELECT 'OPT05' AS optimization,
           (SELECT count(*) FROM q19) AS before_rows,
           (SELECT count(*) FROM opt05_after) AS after_rows,
           4 AS expected_rows,
           NOT EXISTS (
              SELECT * FROM q19
              EXCEPT ALL SELECT * FROM opt05_after
           ) AND NOT EXISTS (
              SELECT * FROM opt05_after
              EXCEPT ALL SELECT * FROM q19
           ) AS equivalent
),

tests AS (
    SELECT 1 AS test_no, 'Correct database' AS test_name, 1::bigint AS expected, (CASE WHEN current_database() = 'shems' THEN 1 ELSE 0 END)::bigint AS actual, (current_database())::text AS details
    UNION ALL
    SELECT 2 AS test_no, 'Base tables' AS test_name, 54::bigint AS expected, ((SELECT count(*) FROM information_schema.tables WHERE table_schema='public' AND table_type='BASE TABLE'))::bigint AS actual, (NULL::text)::text AS details
    UNION ALL
    SELECT 3 AS test_no, 'Columns' AS test_name, 324::bigint AS expected, ((SELECT count(*) FROM information_schema.columns WHERE table_schema='public'))::bigint AS actual, (NULL::text)::text AS details
    UNION ALL
    SELECT 4 AS test_no, 'Matching column definitions' AS test_name, 324::bigint AS expected, ((SELECT count(*) FROM column_matches WHERE matches))::bigint AS actual, ((SELECT string_agg(table_name || '.' || column_name, ', ' ORDER BY table_name,column_name) FROM column_matches WHERE NOT matches))::text AS details
    UNION ALL
    SELECT 5 AS test_no, 'Primary keys' AS test_name, 54::bigint AS expected, ((SELECT count(*) FROM public_constraints WHERE contype='p'))::bigint AS actual, (NULL::text)::text AS details
    UNION ALL
    SELECT 6 AS test_no, 'Composite primary keys' AS test_name, 25::bigint AS expected, ((SELECT count(*) FROM public_constraints WHERE contype='p' AND cardinality(conkey)>1))::bigint AS actual, (NULL::text)::text AS details
    UNION ALL
    SELECT 7 AS test_no, 'Foreign keys (validated)' AS test_name, 80::bigint AS expected, ((SELECT count(*) FROM public_constraints WHERE contype='f' AND convalidated))::bigint AS actual, (NULL::text)::text AS details
    UNION ALL
    SELECT 8 AS test_no, 'Unique constraints' AS test_name, 9::bigint AS expected, ((SELECT count(*) FROM public_constraints WHERE contype='u'))::bigint AS actual, (NULL::text)::text AS details
    UNION ALL
    SELECT 9 AS test_no, 'CHECK constraints (validated)' AS test_name, 93::bigint AS expected, ((SELECT count(*) FROM public_constraints WHERE contype='c' AND convalidated))::bigint AS actual, (NULL::text)::text AS details
    UNION ALL
    SELECT 10 AS test_no, 'Matching PK, FK, unique definitions' AS test_name, 143::bigint AS expected, ((SELECT count(*) FROM key_matches WHERE matches))::bigint AS actual, ((SELECT string_agg(table_name || ' [' || key_kind || '] ' || array_to_string(key_columns, ','), '; ' ORDER BY table_name,key_kind) FROM key_matches WHERE NOT matches))::text AS details
    UNION ALL
    SELECT 11 AS test_no, 'Matching CHECK counts per table' AS test_name, 54::bigint AS expected, ((SELECT count(*) FROM check_matches WHERE matches))::bigint AS actual, ((SELECT string_agg(table_name, ', ' ORDER BY table_name) FROM check_matches WHERE NOT matches))::text AS details
    UNION ALL
    SELECT 12 AS test_no, 'Identity columns' AS test_name, 29::bigint AS expected, ((SELECT count(*) FROM information_schema.columns WHERE table_schema='public' AND is_identity='YES'))::bigint AS actual, (NULL::text)::text AS details
    UNION ALL
    SELECT 13 AS test_no, 'Total sample records' AS test_name, 532::bigint AS expected, ((SELECT sum(actual_rows) FROM fixture_checks))::bigint AS actual, (NULL::text)::text AS details
    UNION ALL
    SELECT 14 AS test_no, 'Tables with expected row count' AS test_name, 54::bigint AS expected, ((SELECT count(*) FROM fixture_checks WHERE expected_rows=actual_rows))::bigint AS actual, ((SELECT string_agg(table_name || ': ' || actual_rows || '/' || expected_rows, '; ' ORDER BY table_name) FROM fixture_checks WHERE expected_rows<>actual_rows))::text AS details
    UNION ALL
    SELECT 15 AS test_no, 'Tables matching all sample values' AS test_name, 54::bigint AS expected, ((SELECT count(*) FROM fixture_checks WHERE extra_rows=0 AND missing_rows=0))::bigint AS actual, ((SELECT string_agg(table_name || ' (+ ' || extra_rows || ', - ' || missing_rows || ')', '; ' ORDER BY table_name) FROM fixture_checks WHERE extra_rows<>0 OR missing_rows<>0))::text AS details
    UNION ALL
    SELECT 16 AS test_no, 'Queries matching expected row counts' AS test_name, 36::bigint AS expected, ((SELECT count(*) FROM query_checks WHERE expected_rows=actual_rows))::bigint AS actual, ((SELECT string_agg(query_id || ': ' || actual_rows || '/' || expected_rows, '; ' ORDER BY query_id) FROM query_checks WHERE expected_rows<>actual_rows))::text AS details
    UNION ALL
    SELECT 17 AS test_no, 'Equivalent optimization results' AS test_name, 5::bigint AS expected, ((SELECT count(*) FROM optimization_checks WHERE equivalent AND before_rows=expected_rows AND after_rows=expected_rows))::bigint AS actual, ((SELECT string_agg(optimization, ', ' ORDER BY optimization) FROM optimization_checks WHERE NOT equivalent OR before_rows<>expected_rows OR after_rows<>expected_rows))::text AS details
)
SELECT test_no, test_name, expected, actual,
       CASE WHEN actual=expected THEN 'PASS' ELSE 'FAIL' END AS result,
       COALESCE(details, '') AS details
FROM tests
ORDER BY test_no;
