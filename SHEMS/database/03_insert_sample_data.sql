BEGIN;
SET LOCAL search_path = public;
SET LOCAL TIME ZONE 'Africa/Cairo';
SET LOCAL standard_conforming_strings = on;

DO $guard$
BEGIN
    IF current_database() <> 'shems' THEN
        RAISE EXCEPTION 'Wrong database: %. Connect to shems first.', current_database();
    END IF;
END;
$guard$;

-- Lock the target tables so concurrent writes cannot interfere with the seed.
LOCK TABLE
    public.app_user,
    public.role,
    public.permission,
    public.role_permission,
    public.postal_area,
    public.home,
    public.floor,
    public.room,
    public.zone,
    public.zone_room,
    public.user_role,
    public.access_grant,
    public.device_type,
    public.device_model,
    public.device,
    public.device_state,
    public.device_connection,
    public.device_command,
    public.device_maintenance,
    public.firmware,
    public.firmware_compatibility,
    public.firmware_update,
    public.audit_log,
    public.energy_reading,
    public.energy_usage_session,
    public.energy_meter,
    public.meter_reading,
    public.automation_rule,
    public.automation_trigger,
    public.automation_action,
    public.action_trigger,
    public.scene,
    public.scene_action,
    public.schedule,
    public.schedule_scene,
    public.schedule_day,
    public.alert_threshold,
    public.device_threshold,
    public.alert,
    public.notification,
    public.system_event,
    public.utility_provider,
    public.utility_account,
    public.bill_plan,
    public.bill_rate,
    public.billing_period,
    public.energy_bill,
    public.payment,
    public.energy_source,
    public.inverter,
    public.storage_unit,
    public.der_telemetry,
    public.source_storage,
    public.inverter_source
IN SHARE ROW EXCLUSIVE MODE;

-- Refuse to overwrite or duplicate existing data.
DO $empty$
DECLARE
    t text;
    has_rows boolean;
BEGIN
    FOREACH t IN ARRAY ARRAY[
        'app_user', 'role', 'permission', 'role_permission', 'postal_area', 'home',
        'floor', 'room', 'zone', 'zone_room', 'user_role', 'access_grant',
        'device_type', 'device_model', 'device', 'device_state', 'device_connection', 'device_command',
        'device_maintenance', 'firmware', 'firmware_compatibility', 'firmware_update', 'audit_log', 'energy_reading',
        'energy_usage_session', 'energy_meter', 'meter_reading', 'automation_rule', 'automation_trigger', 'automation_action',
        'action_trigger', 'scene', 'scene_action', 'schedule', 'schedule_scene', 'schedule_day',
        'alert_threshold', 'device_threshold', 'alert', 'notification', 'system_event', 'utility_provider',
        'utility_account', 'bill_plan', 'bill_rate', 'billing_period', 'energy_bill', 'payment',
        'energy_source', 'inverter', 'storage_unit', 'der_telemetry', 'source_storage', 'inverter_source'
    ]
    LOOP
        EXECUTE format('SELECT EXISTS (SELECT 1 FROM public.%I)', t) INTO has_rows;
        IF has_rows THEN
            RAISE EXCEPTION 'Table % already contains data. Seed cancelled; nothing changed.', t;
        END IF;
    END LOOP;
END;
$empty$;


-- 01. USER: 8 rows
INSERT INTO public.app_user (user_id, first_name, last_name, email, birthdate, phone_number, gender, password_hash, mfa_method, status, created_at, last_login) VALUES
    (1, 'Mariam', 'Hassan', 'user1@example.test', '1992-04-12', '+200000000001', 'Female', 'DEMO_ONLY_01', 'TOTP', 'Active', '2026-10-01', '2026-12-20 09:00:00'),
    (2, 'Omar', 'Ali', 'user2@example.test', '1993-04-12', '+200000000002', 'Male', 'DEMO_ONLY_02', 'TOTP', 'Active', '2026-10-01', '2026-12-20 09:00:00'),
    (3, 'Nour', 'Samir', 'user3@example.test', '1994-04-12', '+200000000003', 'Female', 'DEMO_ONLY_03', 'None', 'Active', '2026-10-01', '2026-12-20 09:00:00'),
    (4, 'Youssef', 'Adel', 'user4@example.test', '1995-04-12', '+200000000004', 'Male', 'DEMO_ONLY_04', 'TOTP', 'Active', '2026-10-01', '2026-12-20 09:00:00'),
    (5, 'Salma', 'Ibrahim', 'user5@example.test', '1996-04-12', '+200000000005', 'Female', 'DEMO_ONLY_05', 'None', 'Active', '2026-10-01', '2026-12-20 09:00:00'),
    (6, 'Adam', 'Omar', 'user6@example.test', '2014-05-10', '+200000000006', 'Male', 'DEMO_ONLY_06', 'None', 'Active', '2026-10-01', '2026-12-20 09:00:00'),
    (7, 'Laila', 'Mahmoud', 'user7@example.test', '1998-04-12', '+200000000007', 'Female', 'DEMO_ONLY_07', 'None', 'Suspended', '2026-10-01', '2026-12-05 14:00:00'),
    (8, 'Hana', 'Kamal', 'user8@example.test', '1999-04-12', '+200000000008', 'Female', 'DEMO_ONLY_08', 'TOTP', 'Active', '2026-10-01', '2026-12-20 09:00:00');

-- 02. ROLE: 4 rows
INSERT INTO public.role (role_id, role_name, description, is_system_role) VALUES
    (1, 'Home Owner', 'Manage home and devices', TRUE),
    (2, 'Resident', 'Use authorized devices', TRUE),
    (3, 'Guest', 'Temporary access', TRUE),
    (4, 'Child', 'Restricted device control', TRUE);

-- 03. PERMISSION: 7 rows
INSERT INTO public.permission (permission_id, permission_code, resource_type, risk_level, description) VALUES
    (1, 'device:view', 'Device', 'Low', 'View devices'),
    (2, 'device:control', 'Device', 'Medium', 'Control devices'),
    (3, 'device:manage', 'Device', 'High', 'Register or edit devices'),
    (4, 'room:view', 'Room', 'Low', 'View assigned rooms'),
    (5, 'automation:manage', 'Automation', 'High', 'Manage automation'),
    (6, 'billing:view', 'Billing', 'Medium', 'View energy bills'),
    (7, 'device:unlock', 'Device', 'Critical', 'Unlock permitted devices');

-- 04. ROLE_PERMISSION: 15 rows
INSERT INTO public.role_permission (role_id, permission_id) VALUES
    (1, 1),
    (1, 2),
    (1, 3),
    (1, 4),
    (1, 5),
    (1, 6),
    (1, 7),
    (2, 1),
    (2, 2),
    (2, 4),
    (2, 6),
    (3, 1),
    (3, 4),
    (4, 1),
    (4, 4);

-- 05. POSTAL_AREA: 3 rows
INSERT INTO public.postal_area (country, postal_code, city) VALUES
    ('Egypt', '11511', 'Cairo'),
    ('Egypt', '21500', 'Alexandria'),
    ('Egypt', '32511', 'Shebin El-Kom');

-- 06. HOME: 4 rows
INSERT INTO public.home (home_id, home_name, address, country, postal_code, home_type, created_at, status) VALUES
    (1, 'Nile House', 'Demo Street 1', 'Egypt', '11511', 'Residential', '2026-10-01', 'Active'),
    (2, 'Sea View Home', 'Demo Street 2', 'Egypt', '21500', 'Residential', '2026-10-01', 'Active'),
    (3, 'Green Villa', 'Demo Street 3', 'Egypt', '32511', 'Residential', '2026-11-01', 'Active'),
    (4, 'Studio Flat', 'Demo Street 4', 'Egypt', '11511', 'Residential', '2026-11-01', 'Inactive');

-- 07. FLOOR: 6 rows
INSERT INTO public.floor (floor_id, floor_name, floor_number, description, home_id) VALUES
    (1, 'Ground Floor', 0, 'Common living area', 1),
    (2, 'First Floor', 1, 'Bedrooms', 1),
    (3, 'Ground Floor', 0, 'Main floor', 2),
    (4, 'Ground Floor', 0, 'Main floor', 3),
    (5, 'First Floor', 1, 'Private floor', 3),
    (6, 'Ground Floor', 0, 'Studio level', 4);

-- 08. ROOM: 11 rows
INSERT INTO public.room (room_id, room_name, room_type, description, status, floor_id) VALUES
    (1, 'Living Room', 'Living Room', 'Living Room area', 'Active', 1),
    (2, 'Kitchen', 'Kitchen', 'Kitchen area', 'Active', 1),
    (3, 'Bedroom', 'Bedroom', 'Bedroom area', 'Active', 2),
    (4, 'Study', 'Study', 'Study area', 'Active', 2),
    (5, 'Living Room', 'Living Room', 'Living Room area', 'Active', 3),
    (6, 'Kitchen', 'Kitchen', 'Kitchen area', 'Active', 3),
    (7, 'Balcony', 'Outdoor', 'Balcony area', 'Active', 3),
    (8, 'Living Room', 'Living Room', 'Living Room area', 'Active', 4),
    (9, 'Bedroom', 'Bedroom', 'Bedroom area', 'Active', 5),
    (10, 'Garage', 'Garage', 'Garage area', 'Active', 4),
    (11, 'Studio', 'Living Room', 'Studio area', 'Inactive', 6);

-- 09. ZONE: 7 rows
INSERT INTO public.zone (zone_id, zone_name, description, home_id) VALUES
    (1, 'Common Zone', 'Common Zone rooms', 1),
    (2, 'Private Zone', 'Private Zone rooms', 1),
    (3, 'Living Zone', 'Living Zone rooms', 2),
    (4, 'Outdoor Zone', 'Outdoor Zone rooms', 2),
    (5, 'Living Zone', 'Living Zone rooms', 3),
    (6, 'Renewable Zone', 'Renewable Zone rooms', 3),
    (7, 'Studio Zone', 'Studio Zone rooms', 4);

-- 10. ZONE_ROOM: 11 rows
INSERT INTO public.zone_room (zone_id, room_id) VALUES
    (1, 1),
    (1, 2),
    (2, 3),
    (2, 4),
    (3, 5),
    (3, 6),
    (4, 7),
    (5, 8),
    (5, 9),
    (6, 10),
    (7, 11);

-- 11. USER_ROLE: 10 rows
INSERT INTO public.user_role (user_id, home_id, role_id, status, valid_from, valid_until) VALUES
    (1, 1, 1, 'Active', '2026-11-01', NULL),
    (2, 2, 1, 'Active', '2026-11-01', NULL),
    (3, 1, 2, 'Active', '2026-11-01', NULL),
    (3, 2, 3, 'Active', '2026-11-01', '2026-12-31'),
    (4, 3, 1, 'Active', '2026-11-01', NULL),
    (5, 2, 2, 'Active', '2026-11-01', NULL),
    (6, 1, 4, 'Active', '2026-11-01', NULL),
    (7, 3, 3, 'Revoked', '2026-11-01', '2026-12-10'),
    (8, 4, 1, 'Active', '2026-11-01', NULL),
    (1, 3, 3, 'Active', '2026-11-01', '2026-12-31');

-- 12. ACCESS_GRANT: 5 rows
INSERT INTO public.access_grant (access_grant_id, valid_from, valid_until, status, user_id, home_id, room_id, zone_id) VALUES
    (1, '2026-12-01', '2026-12-31', 'Active', 3, 2, 5, NULL),
    (2, '2026-12-01', '2026-12-31', 'Active', 3, 2, NULL, 3),
    (3, '2026-12-01', '2026-12-31', 'Active', 6, 1, 3, NULL),
    (4, '2026-11-01', '2026-12-10', 'Revoked', 7, 3, NULL, 5),
    (5, '2026-12-01', '2026-12-31', 'Active', 1, 3, NULL, 5);

-- 13. DEVICE_TYPE: 9 rows
INSERT INTO public.device_type (device_type_id, type_name, description, energy_monitoring_supported, controllable) VALUES
    (1, 'Light', 'Smart lighting', TRUE, TRUE),
    (2, 'AC', 'Air conditioner', TRUE, TRUE),
    (3, 'Refrigerator', 'Cooling appliance', TRUE, FALSE),
    (4, 'TV', 'Smart television', TRUE, TRUE),
    (5, 'Plug', 'Smart power plug', TRUE, TRUE),
    (6, 'Inverter', 'DC to AC inverter', TRUE, TRUE),
    (7, 'Battery', 'Energy storage', TRUE, FALSE),
    (8, 'EV Charger', 'Electric vehicle charger', TRUE, TRUE),
    (9, 'Hub', 'Home controller', TRUE, TRUE);

-- 14. DEVICE_MODEL: 9 rows
INSERT INTO public.device_model (manufacturer, model, device_type_id, power_rating) VALUES
    ('DemoTech', 'LED-12', 1, 12),
    ('DemoTech', 'AC-1500', 2, 1500),
    ('FrostLab', 'FR-180', 3, 180),
    ('VisionLab', 'TV-110', 4, 110),
    ('DemoTech', 'PLUG-2000', 5, 2000),
    ('SolarLab', 'INV-5000', 6, 5000),
    ('SolarLab', 'BAT-5000', 7, 2500),
    ('ChargeLab', 'EV-3600', 8, 3600),
    ('DemoTech', 'HUB-10', 9, 10);

-- 15. DEVICE: 20 rows
INSERT INTO public.device (device_id, device_name, serial_number, manufacturer, model, installation_date, status, firmware_version, room_id, home_id) VALUES
    (1, 'Living Light', 'SHEMS-SN-0001', 'DemoTech', 'LED-12', '2026-11-01', 'Online', '2.0', 1, 1),
    (2, 'Living AC', 'SHEMS-SN-0002', 'DemoTech', 'AC-1500', '2026-11-01', 'Online', '1.0', 1, 1),
    (3, 'Kitchen Fridge', 'SHEMS-SN-0003', 'FrostLab', 'FR-180', '2026-11-01', 'Online', '1.0', 2, 1),
    (4, 'Bedroom Light', 'SHEMS-SN-0004', 'DemoTech', 'LED-12', '2026-11-01', 'Offline', '1.0', 3, 1),
    (5, 'Living TV', 'SHEMS-SN-0005', 'VisionLab', 'TV-110', '2026-11-01', 'Online', '1.0', 1, 1),
    (6, 'Study Plug', 'SHEMS-SN-0006', 'DemoTech', 'PLUG-2000', '2026-11-01', 'Faulty', '1.0', NULL, 1),
    (7, 'Home Hub', 'SHEMS-SN-0007', 'DemoTech', 'HUB-10', '2026-11-01', 'Online', '2.0', NULL, 1),
    (8, 'Sea Living AC', 'SHEMS-SN-0008', 'DemoTech', 'AC-1500', '2026-11-01', 'Online', '2.0', 5, 2),
    (9, 'Sea Kitchen Fridge', 'SHEMS-SN-0009', 'FrostLab', 'FR-180', '2026-11-01', 'Online', '1.0', 6, 2),
    (10, 'Sea Living Light', 'SHEMS-SN-0010', 'DemoTech', 'LED-12', '2026-11-01', 'Online', '2.0', 5, 2),
    (11, 'Balcony Light', 'SHEMS-SN-0011', 'DemoTech', 'LED-12', '2026-11-01', 'Offline', '1.0', 7, 2),
    (12, 'EV Charger', 'SHEMS-SN-0012', 'ChargeLab', 'EV-3600', '2026-11-01', 'Online', '2.0', NULL, 2),
    (13, 'Villa Living Light', 'SHEMS-SN-0013', 'DemoTech', 'LED-12', '2026-11-01', 'Online', '2.0', 8, 3),
    (14, 'Villa Bedroom AC', 'SHEMS-SN-0014', 'DemoTech', 'AC-1500', '2026-11-01', 'Online', '1.0', 9, 3),
    (15, 'Villa Inverter', 'SHEMS-SN-0015', 'SolarLab', 'INV-5000', '2026-11-01', 'Online', '2.0', 10, 3),
    (16, 'Villa Battery', 'SHEMS-SN-0016', 'SolarLab', 'BAT-5000', '2026-11-01', 'Online', '1.0', 10, 3),
    (17, 'Villa Plug', 'SHEMS-SN-0017', 'DemoTech', 'PLUG-2000', '2026-11-01', 'Online', '2.0', 8, 3),
    (18, 'Villa TV', 'SHEMS-SN-0018', 'VisionLab', 'TV-110', '2026-11-01', 'Faulty', '1.0', 8, 3),
    (19, 'Sea Inverter', 'SHEMS-SN-0019', 'SolarLab', 'INV-5000', '2026-11-01', 'Online', '2.0', NULL, 2),
    (20, 'Sea Battery', 'SHEMS-SN-0020', 'SolarLab', 'BAT-5000', '2026-11-01', 'Online', '1.0', NULL, 2);

-- 16. DEVICE_STATE: 52 rows
INSERT INTO public.device_state (device_id, state_id, state_time, power_state, current_value, temperature, brightness, mode) VALUES
    (1, 1, '2026-12-18 18:00:00', 'ON', 6.0, NULL, 75, 'Normal'),
    (1, 2, '2026-12-19 18:00:00', 'ON', 6.0, NULL, 75, 'Normal'),
    (1, 3, '2026-12-20 18:00:00', 'ON', 6.0, NULL, 75, 'Normal'),
    (2, 1, '2026-12-18 18:00:00', 'ON', 750.0, 24, NULL, 'Normal'),
    (2, 2, '2026-12-19 18:00:00', 'ON', 750.0, 24, NULL, 'Normal'),
    (2, 3, '2026-12-20 18:00:00', 'ON', 750.0, 24, NULL, 'Normal'),
    (3, 1, '2026-12-18 18:00:00', 'ON', 90.0, NULL, NULL, 'Normal'),
    (3, 2, '2026-12-19 18:00:00', 'ON', 90.0, NULL, NULL, 'Normal'),
    (3, 3, '2026-12-20 18:00:00', 'ON', 90.0, NULL, NULL, 'Normal'),
    (4, 1, '2026-12-18 18:00:00', 'ON', 6.0, NULL, 75, 'Normal'),
    (4, 2, '2026-12-19 18:00:00', 'ON', 6.0, NULL, 75, 'Normal'),
    (4, 3, '2026-12-20 18:00:00', 'OFF', 0, NULL, 0, 'Standby'),
    (5, 1, '2026-12-18 18:00:00', 'ON', 55.0, NULL, NULL, 'Normal'),
    (5, 2, '2026-12-19 18:00:00', 'ON', 55.0, NULL, NULL, 'Normal'),
    (5, 3, '2026-12-20 18:00:00', 'ON', 55.0, NULL, NULL, 'Normal'),
    (6, 1, '2026-12-18 18:00:00', 'OFF', 0, NULL, NULL, 'Standby'),
    (6, 2, '2026-12-19 18:00:00', 'OFF', 0, NULL, NULL, 'Standby'),
    (6, 3, '2026-12-20 18:00:00', 'OFF', 0, NULL, NULL, 'Standby'),
    (7, 1, '2026-12-18 18:00:00', 'ON', 5.0, NULL, NULL, 'Normal'),
    (7, 2, '2026-12-19 18:00:00', 'ON', 5.0, NULL, NULL, 'Normal'),
    (7, 3, '2026-12-20 18:00:00', 'ON', 5.0, NULL, NULL, 'Normal'),
    (8, 1, '2026-12-18 18:00:00', 'ON', 750.0, 24, NULL, 'Normal'),
    (8, 2, '2026-12-19 18:00:00', 'ON', 750.0, 24, NULL, 'Normal'),
    (8, 3, '2026-12-20 18:00:00', 'ON', 750.0, 24, NULL, 'Normal'),
    (9, 1, '2026-12-18 18:00:00', 'ON', 90.0, NULL, NULL, 'Normal'),
    (9, 2, '2026-12-19 18:00:00', 'ON', 90.0, NULL, NULL, 'Normal'),
    (9, 3, '2026-12-20 18:00:00', 'ON', 90.0, NULL, NULL, 'Normal'),
    (10, 1, '2026-12-18 18:00:00', 'ON', 6.0, NULL, 75, 'Normal'),
    (10, 2, '2026-12-19 18:00:00', 'ON', 6.0, NULL, 75, 'Normal'),
    (10, 3, '2026-12-20 18:00:00', 'ON', 6.0, NULL, 75, 'Normal'),
    (11, 1, '2026-12-18 18:00:00', 'ON', 6.0, NULL, 75, 'Normal'),
    (11, 2, '2026-12-19 18:00:00', 'ON', 6.0, NULL, 75, 'Normal'),
    (11, 3, '2026-12-20 18:00:00', 'OFF', 0, NULL, 0, 'Standby'),
    (12, 1, '2026-12-18 18:00:00', 'ON', 1800.0, NULL, NULL, 'Normal'),
    (12, 2, '2026-12-19 18:00:00', 'ON', 1800.0, NULL, NULL, 'Normal'),
    (12, 3, '2026-12-20 18:00:00', 'ON', 1800.0, NULL, NULL, 'Normal'),
    (13, 1, '2026-12-18 18:00:00', 'ON', 6.0, NULL, 75, 'Normal'),
    (13, 2, '2026-12-19 18:00:00', 'ON', 6.0, NULL, 75, 'Normal'),
    (13, 3, '2026-12-20 18:00:00', 'ON', 6.0, NULL, 75, 'Normal'),
    (14, 1, '2026-12-18 18:00:00', 'ON', 750.0, 24, NULL, 'Normal'),
    (14, 2, '2026-12-19 18:00:00', 'ON', 750.0, 24, NULL, 'Normal'),
    (14, 3, '2026-12-20 18:00:00', 'ON', 750.0, 24, NULL, 'Normal'),
    (17, 1, '2026-12-18 18:00:00', 'ON', 1000.0, NULL, NULL, 'Normal'),
    (17, 2, '2026-12-19 18:00:00', 'ON', 1000.0, NULL, NULL, 'Normal'),
    (17, 3, '2026-12-20 18:00:00', 'ON', 1000.0, NULL, NULL, 'Normal'),
    (18, 1, '2026-12-18 18:00:00', 'OFF', 0, NULL, NULL, 'Standby'),
    (18, 2, '2026-12-19 18:00:00', 'OFF', 0, NULL, NULL, 'Standby'),
    (18, 3, '2026-12-20 18:00:00', 'OFF', 0, NULL, NULL, 'Standby'),
    (15, 1, '2026-12-20 18:00:00', 'ON', NULL, NULL, NULL, 'Normal'),
    (16, 1, '2026-12-20 18:00:00', 'ON', NULL, NULL, NULL, 'Normal'),
    (19, 1, '2026-12-20 18:00:00', 'ON', NULL, NULL, NULL, 'Normal'),
    (20, 1, '2026-12-20 18:00:00', 'ON', NULL, NULL, NULL, 'Normal');

-- 17. DEVICE_CONNECTION: 21 rows
INSERT INTO public.device_connection (device_id, connection_num, connection_type, network_name, ip_address, connected_at, disconnected_at, status) VALUES
    (1, 1, 'Wi-Fi', 'DemoHome1', '192.0.2.1', '2026-12-17 08:00:00', NULL, 'Connected'),
    (2, 1, 'Wi-Fi', 'DemoHome1', '192.0.2.2', '2026-12-17 08:00:00', NULL, 'Connected'),
    (3, 1, 'Wi-Fi', 'DemoHome1', '192.0.2.3', '2026-12-17 08:00:00', NULL, 'Connected'),
    (4, 1, 'Wi-Fi', 'DemoHome1', '192.0.2.4', '2026-12-17 08:00:00', '2026-12-20 08:00:00', 'Disconnected'),
    (5, 1, 'Wi-Fi', 'DemoHome1', '192.0.2.5', '2026-12-17 08:00:00', NULL, 'Connected'),
    (6, 1, 'Wi-Fi', 'DemoHome1', '192.0.2.6', '2026-12-17 08:00:00', '2026-12-20 08:00:00', 'Disconnected'),
    (7, 1, 'Wi-Fi', 'DemoHome1', '192.0.2.7', '2026-12-17 08:00:00', NULL, 'Connected'),
    (8, 1, 'Wi-Fi', 'DemoHome2', '192.0.2.8', '2026-12-17 08:00:00', NULL, 'Connected'),
    (9, 1, 'Wi-Fi', 'DemoHome2', '192.0.2.9', '2026-12-17 08:00:00', NULL, 'Connected'),
    (10, 1, 'Wi-Fi', 'DemoHome2', '192.0.2.10', '2026-12-17 08:00:00', NULL, 'Connected'),
    (11, 1, 'Wi-Fi', 'DemoHome2', '192.0.2.11', '2026-12-17 08:00:00', '2026-12-20 08:00:00', 'Disconnected'),
    (12, 1, 'Wi-Fi', 'DemoHome2', '192.0.2.12', '2026-12-17 08:00:00', NULL, 'Connected'),
    (13, 1, 'Wi-Fi', 'DemoHome3', '192.0.2.13', '2026-12-17 08:00:00', NULL, 'Connected'),
    (14, 1, 'Wi-Fi', 'DemoHome3', '192.0.2.14', '2026-12-17 08:00:00', NULL, 'Connected'),
    (17, 1, 'Wi-Fi', 'DemoHome3', '192.0.2.17', '2026-12-17 08:00:00', NULL, 'Connected'),
    (18, 1, 'Wi-Fi', 'DemoHome3', '192.0.2.18', '2026-12-17 08:00:00', '2026-12-20 08:00:00', 'Disconnected'),
    (15, 1, 'Ethernet', 'DemoDER', '192.0.2.15', '2026-12-17 08:00:00', NULL, 'Connected'),
    (16, 1, 'Ethernet', 'DemoDER', '192.0.2.16', '2026-12-17 08:00:00', NULL, 'Connected'),
    (19, 1, 'Ethernet', 'DemoDER', '192.0.2.19', '2026-12-17 08:00:00', NULL, 'Connected'),
    (20, 1, 'Ethernet', 'DemoDER', '192.0.2.20', '2026-12-17 08:00:00', NULL, 'Connected'),
    (4, 2, 'Wi-Fi', 'DemoHome1', '192.0.2.104', '2026-12-21 08:00:00', '2026-12-21 09:00:00', 'Disconnected');

-- 18. DEVICE_COMMAND: 8 rows
INSERT INTO public.device_command (device_id, command_num, command_type, command_value, issued_at, executed_at, status, issued_by) VALUES
    (1, 1, 'Turn ON', 'ON', '2026-12-19 18:00:00', '2026-12-19 18:01:00', 'Successful', 1),
    (1, 2, 'Turn OFF', 'OFF', '2026-12-20 22:00:00', '2026-12-20 22:01:00', 'Successful', NULL),
    (2, 1, 'Set Temperature', '24', '2026-12-20 12:00:00', '2026-12-20 12:01:00', 'Successful', 3),
    (4, 1, 'Turn ON', 'ON', '2026-12-20 16:00:00', NULL, 'Failed', 1),
    (6, 1, 'Turn ON', 'ON', '2026-12-20 19:00:00', NULL, 'Failed', 1),
    (8, 1, 'Set Temperature', '25', '2026-12-20 14:00:00', '2026-12-20 14:01:00', 'Successful', 2),
    (13, 1, 'Turn ON', 'ON', '2026-12-20 18:00:00', '2026-12-20 18:01:00', 'Successful', 4),
    (17, 1, 'Turn OFF', 'OFF', '2026-12-22 20:00:00', NULL, 'Pending', 4);

-- 19. DEVICE_MAINTENANCE: 4 rows
INSERT INTO public.device_maintenance (maintenance_id, maintenance_type, description, scheduled_date, completed_date, cost, status, device_id) VALUES
    (1, 'Repair', 'Inspect faulty plug', '2026-12-23', NULL, 150, 'Scheduled', 6),
    (2, 'Inspection', 'AC service', '2026-12-15', '2026-12-15', 300, 'Completed', 2),
    (3, 'Repair', 'TV diagnostics', '2026-12-24', NULL, 200, 'Scheduled', 18),
    (4, 'Inspection', 'Inverter safety inspection', '2026-12-17', '2026-12-17', 400, 'Completed', 15);

-- 20. FIRMWARE: 2 rows
INSERT INTO public.firmware (firmware_id, version_number, release_date, download_location, is_latest) VALUES
    (1, '1.0', '2026-09-01', 'https://example.test/firmware/v1', FALSE),
    (2, '2.0', '2026-12-01', 'https://example.test/firmware/v2', TRUE);

-- 21. FIRMWARE_COMPATIBILITY: 18 rows
INSERT INTO public.firmware_compatibility (firmware_id, device_type_id) VALUES
    (1, 1),
    (1, 2),
    (1, 3),
    (1, 4),
    (1, 5),
    (1, 6),
    (1, 7),
    (1, 8),
    (1, 9),
    (2, 1),
    (2, 2),
    (2, 3),
    (2, 4),
    (2, 5),
    (2, 6),
    (2, 7),
    (2, 8),
    (2, 9);

-- 22. FIRMWARE_UPDATE: 5 rows
INSERT INTO public.firmware_update (firmware_id, device_id, update_num, started_at, completed_at, status, initiated_by) VALUES
    (2, 1, 1, '2026-12-05 10:00:00', '2026-12-05 10:05:00', 'Successful', 1),
    (2, 2, 1, '2026-12-06 10:00:00', '2026-12-06 10:03:00', 'Failed', 1),
    (2, 4, 1, '2026-12-22 09:00:00', NULL, 'Pending', 1),
    (2, 8, 1, '2026-12-06 10:00:00', '2026-12-06 10:04:00', 'Successful', 2),
    (2, 15, 1, '2026-12-07 09:00:00', '2026-12-07 09:05:00', 'Successful', 4);

-- 23. AUDIT_LOG: 6 rows
INSERT INTO public.audit_log (log_id, timestamp, actor_type, action_type, old_value, new_value, status, home_id, device_id, actor_id) VALUES
    (1, '2026-12-19 18:00:00', 'User', 'Turn ON', 'OFF', 'ON', 'Success', 1, 1, 1),
    (2, '2026-12-20 22:00:00', 'Automation', 'Turn OFF', 'ON', 'OFF', 'Success', 1, 1, NULL),
    (3, '2026-12-20 16:00:00', 'User', 'Turn ON', 'OFF', 'OFF', 'Failure', 1, 4, 1),
    (4, '2026-12-20 14:00:00', 'User', 'Set Temperature', '27', '25', 'Success', 2, 8, 2),
    (5, '2026-12-19 10:00:00', 'Device', 'Status change', 'Online', 'Faulty', 'Success', 3, 18, NULL),
    (6, '2026-12-20 09:00:00', 'System', 'Login audit', NULL, 'Authenticated', 'Success', 1, NULL, NULL);

-- 24. ENERGY_READING: 128 rows
INSERT INTO public.energy_reading (device_id, reading_timestamp, energy_consumed_kwh, power_watts, voltage, current_ampere, reading_source) VALUES
    (1, '2026-12-18 08:00:00', 0.0066, 6.6, 230, 0.0287, 'Device'),
    (1, '2026-12-18 18:00:00', 0.0066, 6.6, 230, 0.0287, 'Device'),
    (1, '2026-12-19 08:00:00', 0.0078, 7.8, 230, 0.0339, 'Device'),
    (1, '2026-12-19 18:00:00', 0.0078, 7.8, 230, 0.0339, 'Device'),
    (1, '2026-12-20 08:00:00', 0.009, 9.0, 230, 0.0391, 'Device'),
    (1, '2026-12-20 18:00:00', 0.009, 9.0, 230, 0.0391, 'Device'),
    (1, '2026-12-21 08:00:00', 0.0042, 4.2, 230, 0.0183, 'Device'),
    (1, '2026-12-21 18:00:00', 0.0042, 4.2, 230, 0.0183, 'Device'),
    (2, '2026-12-18 08:00:00', 0.975, 975.0, 230, 4.2391, 'Sensor'),
    (2, '2026-12-18 18:00:00', 0.975, 975.0, 230, 4.2391, 'Sensor'),
    (2, '2026-12-19 08:00:00', 1.125, 1125.0, 230, 4.8913, 'Sensor'),
    (2, '2026-12-19 18:00:00', 1.125, 1125.0, 230, 4.8913, 'Sensor'),
    (2, '2026-12-20 08:00:00', 0.525, 525.0, 230, 2.2826, 'Sensor'),
    (2, '2026-12-20 18:00:00', 0.525, 525.0, 230, 2.2826, 'Sensor'),
    (2, '2026-12-21 08:00:00', 0.675, 675.0, 230, 2.9348, 'Sensor'),
    (2, '2026-12-21 18:00:00', 0.675, 675.0, 230, 2.9348, 'Sensor'),
    (3, '2026-12-18 08:00:00', 0.135, 135.0, 230, 0.587, 'Device'),
    (3, '2026-12-18 18:00:00', 0.135, 135.0, 230, 0.587, 'Device'),
    (3, '2026-12-19 08:00:00', 0.063, 63.0, 230, 0.2739, 'Device'),
    (3, '2026-12-19 18:00:00', 0.063, 63.0, 230, 0.2739, 'Device'),
    (3, '2026-12-20 08:00:00', 0.081, 81.0, 230, 0.3522, 'Device'),
    (3, '2026-12-20 18:00:00', 0.081, 81.0, 230, 0.3522, 'Device'),
    (3, '2026-12-21 08:00:00', 0.099, 99.0, 230, 0.4304, 'Device'),
    (3, '2026-12-21 18:00:00', 0.099, 99.0, 230, 0.4304, 'Device'),
    (4, '2026-12-18 08:00:00', 0.0042, 4.2, 230, 0.0183, 'Sensor'),
    (4, '2026-12-18 18:00:00', 0.0042, 4.2, 230, 0.0183, 'Sensor'),
    (4, '2026-12-19 08:00:00', 0.0054, 5.4, 230, 0.0235, 'Sensor'),
    (4, '2026-12-19 18:00:00', 0.0054, 5.4, 230, 0.0235, 'Sensor'),
    (4, '2026-12-20 08:00:00', 0.0, 0, 230, 0.0, 'Sensor'),
    (4, '2026-12-20 18:00:00', 0.0, 0, 230, 0.0, 'Sensor'),
    (4, '2026-12-21 08:00:00', 0.0, 0, 230, 0.0, 'Sensor'),
    (4, '2026-12-21 18:00:00', 0.0, 0, 230, 0.0, 'Sensor'),
    (5, '2026-12-18 08:00:00', 0.0495, 49.5, 230, 0.2152, 'Device'),
    (5, '2026-12-18 18:00:00', 0.0495, 49.5, 230, 0.2152, 'Device'),
    (5, '2026-12-19 08:00:00', 0.0605, 60.5, 230, 0.263, 'Device'),
    (5, '2026-12-19 18:00:00', 0.0605, 60.5, 230, 0.263, 'Device'),
    (5, '2026-12-20 08:00:00', 0.0715, 71.5, 230, 0.3109, 'Device'),
    (5, '2026-12-20 18:00:00', 0.0715, 71.5, 230, 0.3109, 'Device'),
    (5, '2026-12-21 08:00:00', 0.0825, 82.5, 230, 0.3587, 'Device'),
    (5, '2026-12-21 18:00:00', 0.0825, 82.5, 230, 0.3587, 'Device'),
    (6, '2026-12-18 08:00:00', 1.1, 1100.0, 230, 4.7826, 'Sensor'),
    (6, '2026-12-18 18:00:00', 1.1, 1100.0, 230, 4.7826, 'Sensor'),
    (6, '2026-12-19 08:00:00', 0.0, 0, 230, 0.0, 'Sensor'),
    (6, '2026-12-19 18:00:00', 0.0, 0, 230, 0.0, 'Sensor'),
    (6, '2026-12-20 08:00:00', 0.0, 0, 230, 0.0, 'Sensor'),
    (6, '2026-12-20 18:00:00', 0.0, 0, 230, 0.0, 'Sensor'),
    (6, '2026-12-21 08:00:00', 0.0, 0, 230, 0.0, 'Sensor'),
    (6, '2026-12-21 18:00:00', 0.0, 0, 230, 0.0, 'Sensor'),
    (7, '2026-12-18 08:00:00', 0.0065, 6.5, 230, 0.0283, 'Device'),
    (7, '2026-12-18 18:00:00', 0.0065, 6.5, 230, 0.0283, 'Device'),
    (7, '2026-12-19 08:00:00', 0.0075, 7.5, 230, 0.0326, 'Device'),
    (7, '2026-12-19 18:00:00', 0.0075, 7.5, 230, 0.0326, 'Device'),
    (7, '2026-12-20 08:00:00', 0.0035, 3.5, 230, 0.0152, 'Device'),
    (7, '2026-12-20 18:00:00', 0.0035, 3.5, 230, 0.0152, 'Device'),
    (7, '2026-12-21 08:00:00', 0.0045, 4.5, 230, 0.0196, 'Device'),
    (7, '2026-12-21 18:00:00', 0.0045, 4.5, 230, 0.0196, 'Device'),
    (8, '2026-12-18 08:00:00', 1.125, 1125.0, 230, 4.8913, 'Sensor'),
    (8, '2026-12-18 18:00:00', 1.125, 1125.0, 230, 4.8913, 'Sensor'),
    (8, '2026-12-19 08:00:00', 0.525, 525.0, 230, 2.2826, 'Sensor'),
    (8, '2026-12-19 18:00:00', 0.525, 525.0, 230, 2.2826, 'Sensor'),
    (8, '2026-12-20 08:00:00', 0.675, 675.0, 230, 2.9348, 'Sensor'),
    (8, '2026-12-20 18:00:00', 0.675, 675.0, 230, 2.9348, 'Sensor'),
    (8, '2026-12-21 08:00:00', 0.825, 825.0, 230, 3.587, 'Sensor'),
    (8, '2026-12-21 18:00:00', 0.825, 825.0, 230, 3.587, 'Sensor'),
    (9, '2026-12-18 08:00:00', 0.063, 63.0, 230, 0.2739, 'Device'),
    (9, '2026-12-18 18:00:00', 0.063, 63.0, 230, 0.2739, 'Device'),
    (9, '2026-12-19 08:00:00', 0.081, 81.0, 230, 0.3522, 'Device'),
    (9, '2026-12-19 18:00:00', 0.081, 81.0, 230, 0.3522, 'Device'),
    (9, '2026-12-20 08:00:00', 0.099, 99.0, 230, 0.4304, 'Device'),
    (9, '2026-12-20 18:00:00', 0.099, 99.0, 230, 0.4304, 'Device'),
    (9, '2026-12-21 08:00:00', 0.117, 117.0, 230, 0.5087, 'Device'),
    (9, '2026-12-21 18:00:00', 0.117, 117.0, 230, 0.5087, 'Device'),
    (10, '2026-12-18 08:00:00', 0.0054, 5.4, 230, 0.0235, 'Sensor'),
    (10, '2026-12-18 18:00:00', 0.0054, 5.4, 230, 0.0235, 'Sensor'),
    (10, '2026-12-19 08:00:00', 0.0066, 6.6, 230, 0.0287, 'Sensor'),
    (10, '2026-12-19 18:00:00', 0.0066, 6.6, 230, 0.0287, 'Sensor'),
    (10, '2026-12-20 08:00:00', 0.0078, 7.8, 230, 0.0339, 'Sensor'),
    (10, '2026-12-20 18:00:00', 0.0078, 7.8, 230, 0.0339, 'Sensor'),
    (10, '2026-12-21 08:00:00', 0.009, 9.0, 230, 0.0391, 'Sensor'),
    (10, '2026-12-21 18:00:00', 0.009, 9.0, 230, 0.0391, 'Sensor'),
    (11, '2026-12-18 08:00:00', 0.0066, 6.6, 230, 0.0287, 'Device'),
    (11, '2026-12-18 18:00:00', 0.0066, 6.6, 230, 0.0287, 'Device'),
    (11, '2026-12-19 08:00:00', 0.0078, 7.8, 230, 0.0339, 'Device'),
    (11, '2026-12-19 18:00:00', 0.0078, 7.8, 230, 0.0339, 'Device'),
    (11, '2026-12-20 08:00:00', 0.0, 0, 230, 0.0, 'Device'),
    (11, '2026-12-20 18:00:00', 0.0, 0, 230, 0.0, 'Device'),
    (11, '2026-12-21 08:00:00', 0.0, 0, 230, 0.0, 'Device'),
    (11, '2026-12-21 18:00:00', 0.0, 0, 230, 0.0, 'Device'),
    (12, '2026-12-18 08:00:00', 2.34, 2340.0, 230, 10.1739, 'Sensor'),
    (12, '2026-12-18 18:00:00', 2.34, 2340.0, 230, 10.1739, 'Sensor'),
    (12, '2026-12-19 08:00:00', 2.7, 2700.0, 230, 11.7391, 'Sensor'),
    (12, '2026-12-19 18:00:00', 2.7, 2700.0, 230, 11.7391, 'Sensor'),
    (12, '2026-12-20 08:00:00', 1.26, 1260.0, 230, 5.4783, 'Sensor'),
    (12, '2026-12-20 18:00:00', 1.26, 1260.0, 230, 5.4783, 'Sensor'),
    (12, '2026-12-21 08:00:00', 1.62, 1620.0, 230, 7.0435, 'Sensor'),
    (12, '2026-12-21 18:00:00', 1.62, 1620.0, 230, 7.0435, 'Sensor'),
    (13, '2026-12-18 08:00:00', 0.009, 9.0, 230, 0.0391, 'Device'),
    (13, '2026-12-18 18:00:00', 0.009, 9.0, 230, 0.0391, 'Device'),
    (13, '2026-12-19 08:00:00', 0.0042, 4.2, 230, 0.0183, 'Device'),
    (13, '2026-12-19 18:00:00', 0.0042, 4.2, 230, 0.0183, 'Device'),
    (13, '2026-12-20 08:00:00', 0.0054, 5.4, 230, 0.0235, 'Device'),
    (13, '2026-12-20 18:00:00', 0.0054, 5.4, 230, 0.0235, 'Device'),
    (13, '2026-12-21 08:00:00', 0.0066, 6.6, 230, 0.0287, 'Device'),
    (13, '2026-12-21 18:00:00', 0.0066, 6.6, 230, 0.0287, 'Device'),
    (14, '2026-12-18 08:00:00', 0.525, 525.0, 230, 2.2826, 'Sensor'),
    (14, '2026-12-18 18:00:00', 0.525, 525.0, 230, 2.2826, 'Sensor'),
    (14, '2026-12-19 08:00:00', 0.675, 675.0, 230, 2.9348, 'Sensor'),
    (14, '2026-12-19 18:00:00', 0.675, 675.0, 230, 2.9348, 'Sensor'),
    (14, '2026-12-20 08:00:00', 0.825, 825.0, 230, 3.587, 'Sensor'),
    (14, '2026-12-20 18:00:00', 0.825, 825.0, 230, 3.587, 'Sensor'),
    (14, '2026-12-21 08:00:00', 0.975, 975.0, 230, 4.2391, 'Sensor'),
    (14, '2026-12-21 18:00:00', 0.975, 975.0, 230, 4.2391, 'Sensor'),
    (17, '2026-12-18 08:00:00', 1.3, 1300.0, 230, 5.6522, 'Device'),
    (17, '2026-12-18 18:00:00', 1.3, 1300.0, 230, 5.6522, 'Device'),
    (17, '2026-12-19 08:00:00', 1.5, 1500.0, 230, 6.5217, 'Device'),
    (17, '2026-12-19 18:00:00', 1.5, 1500.0, 230, 6.5217, 'Device'),
    (17, '2026-12-20 08:00:00', 0.7, 700.0, 230, 3.0435, 'Device'),
    (17, '2026-12-20 18:00:00', 0.7, 700.0, 230, 3.0435, 'Device'),
    (17, '2026-12-21 08:00:00', 0.9, 900.0, 230, 3.913, 'Device'),
    (17, '2026-12-21 18:00:00', 0.9, 900.0, 230, 3.913, 'Device'),
    (18, '2026-12-18 08:00:00', 0.0825, 82.5, 230, 0.3587, 'Sensor'),
    (18, '2026-12-18 18:00:00', 0.0825, 82.5, 230, 0.3587, 'Sensor'),
    (18, '2026-12-19 08:00:00', 0.0, 0, 230, 0.0, 'Sensor'),
    (18, '2026-12-19 18:00:00', 0.0, 0, 230, 0.0, 'Sensor'),
    (18, '2026-12-20 08:00:00', 0.0, 0, 230, 0.0, 'Sensor'),
    (18, '2026-12-20 18:00:00', 0.0, 0, 230, 0.0, 'Sensor'),
    (18, '2026-12-21 08:00:00', 0.0, 0, 230, 0.0, 'Sensor'),
    (18, '2026-12-21 18:00:00', 0.0, 0, 230, 0.0, 'Sensor');

-- 25. ENERGY_USAGE_SESSION: 14 rows
INSERT INTO public.energy_usage_session (session_id, start_time, end_time, energy_consumed, estimated_cost, device_id) VALUES
    (1, '2026-12-19 17:00:00', '2026-12-19 18:00:00', 0.0078, 0.0117, 1),
    (2, '2026-12-19 17:00:00', '2026-12-19 18:00:00', 1.125, 1.6875, 2),
    (3, '2026-12-19 17:00:00', '2026-12-19 18:00:00', 0.063, 0.0945, 3),
    (4, '2026-12-19 17:00:00', '2026-12-19 18:00:00', 0.0054, 0.0081, 4),
    (5, '2026-12-19 17:00:00', '2026-12-19 18:00:00', 0.0605, 0.0907, 5),
    (7, '2026-12-19 17:00:00', '2026-12-19 18:00:00', 0.0075, 0.0112, 7),
    (8, '2026-12-19 17:00:00', '2026-12-19 18:00:00', 0.525, 0.9188, 8),
    (9, '2026-12-19 17:00:00', '2026-12-19 18:00:00', 0.081, 0.1418, 9),
    (10, '2026-12-19 17:00:00', '2026-12-19 18:00:00', 0.0066, 0.0115, 10),
    (11, '2026-12-19 17:00:00', '2026-12-19 18:00:00', 0.0078, 0.0136, 11),
    (12, '2026-12-19 17:00:00', '2026-12-19 18:00:00', 2.7, 4.725, 12),
    (13, '2026-12-19 17:00:00', '2026-12-19 18:00:00', 0.0042, 0.0073, 13),
    (14, '2026-12-19 17:00:00', '2026-12-19 18:00:00', 0.675, 1.1813, 14),
    (17, '2026-12-19 17:00:00', '2026-12-19 18:00:00', 1.5, 2.625, 17);

-- 26. ENERGY_METER: 4 rows
INSERT INTO public.energy_meter (meter_id, meter_number, meter_type, installation_date, status, home_id) VALUES
    (1, 'METER-001', 'Smart', '2026-10-01', 'Active', 1),
    (2, 'METER-002', 'Smart', '2026-10-01', 'Active', 2),
    (3, 'METER-003', 'Smart', '2026-10-01', 'Active', 3),
    (4, 'METER-004', 'Traditional', '2026-10-01', 'Inactive', 4);

-- 27. METER_READING: 12 rows
INSERT INTO public.meter_reading (meter_id, reading_timestamp, total_energy_kwh, peak_demand_kw) VALUES
    (1, '2026-12-18 23:00:00', 409, 2.3),
    (1, '2026-12-19 23:00:00', 419, 2.3),
    (1, '2026-12-20 23:00:00', 430, 2.3),
    (1, '2026-12-21 23:00:00', 439, 2.3),
    (2, '2026-12-18 23:00:00', 510, 2.8),
    (2, '2026-12-19 23:00:00', 521, 2.8),
    (2, '2026-12-20 23:00:00', 533, 2.8),
    (2, '2026-12-21 23:00:00', 543, 2.8),
    (3, '2026-12-18 23:00:00', 611, 3.3),
    (3, '2026-12-19 23:00:00', 623, 3.3),
    (3, '2026-12-20 23:00:00', 636, 3.3),
    (3, '2026-12-21 23:00:00', 647, 3.3);

-- 28. AUTOMATION_RULE: 4 rows
INSERT INTO public.automation_rule (rule_id, automation_name, description, condition, status, created_at, home_id, created_by) VALUES
    (1, 'Evening lights', 'Turn on lights at sunset', 'Time = 18:00', 'Active', '2026-11-01', 1, 1),
    (2, 'Reduce peak demand', 'Switch off TV at high consumption', 'Home power > 2000 W', 'Active', '2026-11-01', 1, 1),
    (3, 'Cool sea home', 'Set AC on in evening', 'Time = 18:00', 'Active', '2026-11-01', 2, 2),
    (4, 'Villa night saver', 'Switch plug off late', 'Time = 23:00', 'Disabled', '2026-11-01', 3, 4);

-- 29. AUTOMATION_TRIGGER: 4 rows
INSERT INTO public.automation_trigger (rule_id, trigger_id, trigger_type, threshold_value, operator, trigger_time) VALUES
    (1, 1, 'Time', NULL, '=', '18:00'),
    (2, 1, 'Energy', 2000, '>', NULL),
    (3, 1, 'Time', NULL, '=', '18:00'),
    (4, 1, 'Time', NULL, '=', '23:00');

-- 30. AUTOMATION_ACTION: 5 rows
INSERT INTO public.automation_action (rule_id, action_num, action_type, action_value, execution_order, device_id) VALUES
    (1, 1, 'ON', 'ON', 1, 1),
    (1, 2, 'ON', 'ON', 2, 4),
    (2, 1, 'OFF', 'OFF', 1, 5),
    (3, 1, 'SET', '25', 1, 8),
    (4, 1, 'OFF', 'OFF', 1, 17);

-- 31. ACTION_TRIGGER: 5 rows
INSERT INTO public.action_trigger (rule_id, trigger_id, action_num) VALUES
    (1, 1, 1),
    (1, 1, 2),
    (2, 1, 1),
    (3, 1, 1),
    (4, 1, 1);

-- 32. SCENE: 4 rows
INSERT INTO public.scene (scene_id, scene_name, description, status, created_at, home_id, created_by) VALUES
    (1, 'Home', 'Common evening devices', 'Active', '2026-11-01', 1, 1),
    (2, 'Sleep', 'Bedroom night mode', 'Active', '2026-11-01', 1, 3),
    (3, 'Away', 'Switch off sea home devices', 'Active', '2026-11-01', 2, 2),
    (4, 'Study', 'Light and plug', 'Disabled', '2026-11-01', 3, 4);

-- 33. SCENE_ACTION: 7 rows
INSERT INTO public.scene_action (scene_id, scene_action_id, action_type, action_value, execution_order, device_id) VALUES
    (1, 1, 'ON', 'ON', 1, 1),
    (1, 2, 'ON', 'ON', 2, 5),
    (2, 1, 'OFF', 'OFF', 1, 4),
    (3, 1, 'OFF', 'OFF', 1, 8),
    (3, 2, 'OFF', 'OFF', 2, 10),
    (4, 1, 'ON', 'ON', 1, 13),
    (4, 2, 'ON', 'ON', 2, 17);

-- 34. SCHEDULE: 4 rows
INSERT INTO public.schedule (schedule_id, schedule_name, start_time, end_time, recurrence_type, status, home_id, created_by) VALUES
    (1, 'Daily evening', '18:00', '18:05', 'Daily', 'Active', 1, 1),
    (2, 'Weekend sleep', '22:00', '22:05', 'Weekly', 'Active', 1, 3),
    (3, 'Weekday away', '08:00', '08:05', 'Weekly', 'Active', 2, 2),
    (4, 'Study evenings', '19:00', '19:05', 'Weekly', 'Disabled', 3, 4);

-- 35. SCHEDULE_SCENE: 4 rows
INSERT INTO public.schedule_scene (schedule_id, scene_id) VALUES
    (1, 1),
    (2, 2),
    (3, 3),
    (4, 4);

-- 36. SCHEDULE_DAY: 16 rows
INSERT INTO public.schedule_day (schedule_id, day_of_week) VALUES
    (1, 'Monday'),
    (1, 'Tuesday'),
    (1, 'Wednesday'),
    (1, 'Thursday'),
    (1, 'Friday'),
    (1, 'Saturday'),
    (1, 'Sunday'),
    (2, 'Friday'),
    (2, 'Saturday'),
    (3, 'Sunday'),
    (3, 'Monday'),
    (3, 'Tuesday'),
    (3, 'Wednesday'),
    (3, 'Thursday'),
    (4, 'Monday'),
    (4, 'Wednesday');

-- 37. ALERT_THRESHOLD: 5 rows
INSERT INTO public.alert_threshold (threshold_id, threshold_type, threshold_value, unit, status, home_id) VALUES
    (1, 'Instant', 600, 'W', 'Active', 1),
    (2, 'Daily', 9, 'kWh', 'Active', 1),
    (3, 'Instant', 700, 'W', 'Active', 2),
    (4, 'Instant', 50, 'W', 'Active', 3),
    (5, 'Monthly', 500, 'kWh', 'Disabled', 3);

-- 38. DEVICE_THRESHOLD: 5 rows
INSERT INTO public.device_threshold (device_id, threshold_id) VALUES
    (2, 1),
    (8, 3),
    (12, 3),
    (18, 4),
    (14, 5);

-- 39. ALERT: 5 rows
INSERT INTO public.alert (alert_id, alert_type, message, generated_at, severity, status, threshold_id, device_id) VALUES
    (1, 'High Consumption', 'AC above instant threshold', '2026-12-19 18:00:00', 'High', 'Read', 1, 2),
    (2, 'High Consumption', 'Daily home consumption above threshold', '2026-12-20 23:00:00', 'Medium', 'New', 2, NULL),
    (3, 'High Consumption', 'Charger above threshold', '2026-12-20 18:00:00', 'High', 'New', 3, 12),
    (4, 'Device Failure', 'TV device reporting failure', '2026-12-19 10:00:00', 'Critical', 'New', 4, 18),
    (5, 'High Consumption', 'AC above instant threshold', '2026-12-18 18:00:00', 'Medium', 'Resolved', 1, 2);

-- 40. NOTIFICATION: 6 rows
INSERT INTO public.notification (notification_id, notification_type, sent_at, read_at, status, alert_id, user_id) VALUES
    (1, 'App', '2026-12-19 18:01:00', '2026-12-19 18:05:00', 'Read', 1, 1),
    (2, 'Email', '2026-12-20 23:01:00', NULL, 'Sent', 2, 1),
    (3, 'App', '2026-12-20 18:01:00', NULL, 'Sent', 3, 2),
    (4, 'SMS', '2026-12-19 10:01:00', NULL, 'Failed', 4, 4),
    (5, 'App', '2026-12-19 10:02:00', NULL, 'Sent', 4, 4),
    (6, 'App', '2026-12-18 18:01:00', '2026-12-18 18:10:00', 'Read', 5, 3);

-- 41. SYSTEM_EVENT: 4 rows
INSERT INTO public.system_event (event_id, event_type, event_time, description, severity, status, home_id, device_id) VALUES
    (1, 'Login', '2026-12-20 09:00:00', 'Successful owner login', 'Low', 'Resolved', 1, NULL),
    (2, 'Device Failure', '2026-12-19 10:00:00', 'TV stopped responding', 'High', 'Open', 3, 18),
    (3, 'Security', '2026-12-21 09:00:00', 'Rejected expired session', 'Medium', 'Resolved', 3, NULL),
    (4, 'Device Failure', '2026-12-20 08:00:00', 'Bedroom light disconnected', 'Medium', 'Open', 1, 4);

-- 42. UTILITY_PROVIDER: 2 rows
INSERT INTO public.utility_provider (provider_id, provider_name, phone, website, address) VALUES
    (1, 'Demo Cairo Power', '0000000001', 'https://example.test/cairo', 'Cairo demo office'),
    (2, 'Demo Delta Energy', '0000000002', 'https://example.test/delta', 'Delta demo office');

-- 43. UTILITY_ACCOUNT: 4 rows
INSERT INTO public.utility_account (utility_account_id, account_number, contract_start, contract_end, status, provider_id, home_id) VALUES
    (1, 'ACC-1001', '2026-10-01', NULL, 'Active', 1, 1),
    (2, 'ACC-1002', '2026-10-01', NULL, 'Active', 2, 2),
    (3, 'ACC-1003', '2026-11-01', NULL, 'Active', 2, 3),
    (4, 'ACC-1004', '2026-11-01', '2026-12-10', 'Inactive', 1, 4);

-- 44. BILL_PLAN: 3 rows
INSERT INTO public.bill_plan (bill_plan_id, bill_plan_name, description, effective_from, effective_until, billing_cycle, provider_id) VALUES
    (1, 'Cairo Basic', 'Demo flat tariff', '2026-10-01', NULL, 'Monthly', 1),
    (2, 'Delta Basic', 'Demo flat tariff', '2026-10-01', NULL, 'Monthly', 2),
    (3, 'Delta Time of Use', 'Demo peak and off peak tariff', '2026-10-01', NULL, 'Monthly', 2);

-- 45. BILL_RATE: 4 rows
INSERT INTO public.bill_rate (rate_id, rate_type, price_per_kwh, minimum_usage, maximum_usage, start_time, end_time, bill_plan_id) VALUES
    (1, 'Fixed', 1.5, 0, NULL, NULL, NULL, 1),
    (2, 'Fixed', 1.75, 0, NULL, NULL, NULL, 2),
    (3, 'Peak', 2.5, 0, NULL, '17:00', '23:00', 3),
    (4, 'Off-Peak', 1.25, 0, NULL, '23:00', '17:00', 3);

-- 46. BILLING_PERIOD: 7 rows
INSERT INTO public.billing_period (utility_account_id, period_id, start_date, end_date, total_consumption) VALUES
    (1, 1, '2026-10-01', '2026-10-31', 120),
    (1, 2, '2026-11-01', '2026-11-30', 180),
    (2, 1, '2026-10-01', '2026-10-31', 160),
    (2, 2, '2026-11-01', '2026-11-30', 200),
    (3, 1, '2026-11-01', '2026-11-30', 100),
    (3, 2, '2026-12-01', '2026-12-31', NULL),
    (4, 1, '2026-11-01', '2026-11-30', 50);

-- 47. ENERGY_BILL: 6 rows
INSERT INTO public.energy_bill (utility_account_id, period_id, energy_cost, tax_amount, fixed_charge, due_date, status, bill_plan_id) VALUES
    (1, 1, 180, 18, 10, '2026-11-15', 'Paid', 1),
    (1, 2, 270, 27, 10, '2026-12-15', 'Unpaid', 1),
    (2, 1, 280, 28, 12, '2026-11-15', 'Paid', 2),
    (2, 2, 350, 35, 12, '2026-12-15', 'Unpaid', 2),
    (3, 1, 175, 17.5, 12, '2026-12-15', 'Paid', 2),
    (4, 1, 75, 7.5, 10, '2026-12-15', 'Unpaid', 1);

-- 48. PAYMENT: 6 rows
INSERT INTO public.payment (utility_account_id, period_id, payment_id, payment_date, amount, payment_method, transaction_reference, status) VALUES
    (1, 1, 1, '2026-11-10', 208, 'Card', 'TX-001', 'Successful'),
    (1, 2, 1, '2026-12-10', 100, 'Cash', 'TX-002', 'Successful'),
    (1, 2, 2, '2026-12-11', 50, 'Card', 'TX-003', 'Failed'),
    (2, 1, 1, '2026-11-10', 200, 'Bank', 'TX-004', 'Successful'),
    (2, 1, 2, '2026-11-12', 120, 'Card', 'TX-005', 'Successful'),
    (3, 1, 1, '2026-12-12', 204.5, 'Card', 'TX-006', 'Successful');

-- 49. ENERGY_SOURCE: 3 rows
INSERT INTO public.energy_source (source_id, source_type, capacity_kwp, azimuth_angle, tilt_angle, installation_date, status, home_id) VALUES
    (1, 'Solar', 5, 180, 25, '2026-11-01', 'Active', 3),
    (2, 'Solar', 3, 180, 25, '2026-11-01', 'Active', 2),
    (3, 'Solar', 2, 160, 20, '2026-11-01', 'Inactive', 3);

-- 50. INVERTER: 2 rows
INSERT INTO public.inverter (inverter_id, rated_ac_output_kw, efficiency_rating, grid_tied_status, current_mode, device_id) VALUES
    (1, 5, 96, 'Hybrid', 'Self-Consumption', 15),
    (2, 5, 95, 'Hybrid', 'Charging Battery', 19);

-- 51. STORAGE_UNIT: 2 rows
INSERT INTO public.storage_unit (storage_id, usable_capacity_kwh, max_charge_rate_kw, max_discharge_rate_kw, current_soc_percentage, health_status, device_id, inverter_id) VALUES
    (1, 5, 2.5, 2.5, 72, 'Good', 16, 1),
    (2, 5, 2.5, 2.5, 55, 'Good', 20, 2);

-- 52. DER_TELEMETRY: 6 rows
INSERT INTO public.der_telemetry (inverter_id, timestamp, energy_generated_kwh, energy_stored_kwh, energy_discharged_kwh, grid_feed_in_kwh, source_id, storage_id) VALUES
    (1, '2026-12-19 12:00:00', 2.4, 0.8, 0, 0.4, 1, 1),
    (1, '2026-12-19 18:00:00', 0.1, 0, 0.5, 0, 1, 1),
    (1, '2026-12-20 12:00:00', 2.6, 1, 0, 0.5, 1, 1),
    (1, '2026-12-20 18:00:00', 0, 0, 0.7, 0, NULL, 1),
    (2, '2026-12-19 12:00:00', 1.6, 0.8, 0, 0.2, 2, 2),
    (2, '2026-12-20 12:00:00', 1.8, 1.1, 0, 0.1, 2, 2);

-- 53. SOURCE_STORAGE: 3 rows
INSERT INTO public.source_storage (source_id, storage_id) VALUES
    (1, 1),
    (2, 2),
    (3, 1);

-- 54. INVERTER_SOURCE: 3 rows
INSERT INTO public.inverter_source (source_id, inverter_id) VALUES
    (1, 1),
    (2, 2),
    (3, 1);

-- Synchronize all 29 identity sequences after explicit sample IDs.
ALTER TABLE public.app_user ALTER COLUMN user_id RESTART WITH 9;
ALTER TABLE public.role ALTER COLUMN role_id RESTART WITH 5;
ALTER TABLE public.permission ALTER COLUMN permission_id RESTART WITH 8;
ALTER TABLE public.home ALTER COLUMN home_id RESTART WITH 5;
ALTER TABLE public.floor ALTER COLUMN floor_id RESTART WITH 7;
ALTER TABLE public.room ALTER COLUMN room_id RESTART WITH 12;
ALTER TABLE public.zone ALTER COLUMN zone_id RESTART WITH 8;
ALTER TABLE public.access_grant ALTER COLUMN access_grant_id RESTART WITH 6;
ALTER TABLE public.device_type ALTER COLUMN device_type_id RESTART WITH 10;
ALTER TABLE public.device ALTER COLUMN device_id RESTART WITH 21;
ALTER TABLE public.device_maintenance ALTER COLUMN maintenance_id RESTART WITH 5;
ALTER TABLE public.firmware ALTER COLUMN firmware_id RESTART WITH 3;
ALTER TABLE public.audit_log ALTER COLUMN log_id RESTART WITH 7;
ALTER TABLE public.energy_usage_session ALTER COLUMN session_id RESTART WITH 18;
ALTER TABLE public.energy_meter ALTER COLUMN meter_id RESTART WITH 5;
ALTER TABLE public.automation_rule ALTER COLUMN rule_id RESTART WITH 5;
ALTER TABLE public.scene ALTER COLUMN scene_id RESTART WITH 5;
ALTER TABLE public.schedule ALTER COLUMN schedule_id RESTART WITH 5;
ALTER TABLE public.alert_threshold ALTER COLUMN threshold_id RESTART WITH 6;
ALTER TABLE public.alert ALTER COLUMN alert_id RESTART WITH 6;
ALTER TABLE public.notification ALTER COLUMN notification_id RESTART WITH 7;
ALTER TABLE public.system_event ALTER COLUMN event_id RESTART WITH 5;
ALTER TABLE public.utility_provider ALTER COLUMN provider_id RESTART WITH 3;
ALTER TABLE public.utility_account ALTER COLUMN utility_account_id RESTART WITH 5;
ALTER TABLE public.bill_plan ALTER COLUMN bill_plan_id RESTART WITH 4;
ALTER TABLE public.bill_rate ALTER COLUMN rate_id RESTART WITH 5;
ALTER TABLE public.energy_source ALTER COLUMN source_id RESTART WITH 4;
ALTER TABLE public.inverter ALTER COLUMN inverter_id RESTART WITH 3;
ALTER TABLE public.storage_unit ALTER COLUMN storage_id RESTART WITH 3;

-- Verify every table's row count inside the transaction.
DO $verify$
DECLARE
    r record;
    actual bigint;
BEGIN
    FOR r IN SELECT * FROM (VALUES
        ('app_user', 8),
        ('role', 4),
        ('permission', 7),
        ('role_permission', 15),
        ('postal_area', 3),
        ('home', 4),
        ('floor', 6),
        ('room', 11),
        ('zone', 7),
        ('zone_room', 11),
        ('user_role', 10),
        ('access_grant', 5),
        ('device_type', 9),
        ('device_model', 9),
        ('device', 20),
        ('device_state', 52),
        ('device_connection', 21),
        ('device_command', 8),
        ('device_maintenance', 4),
        ('firmware', 2),
        ('firmware_compatibility', 18),
        ('firmware_update', 5),
        ('audit_log', 6),
        ('energy_reading', 128),
        ('energy_usage_session', 14),
        ('energy_meter', 4),
        ('meter_reading', 12),
        ('automation_rule', 4),
        ('automation_trigger', 4),
        ('automation_action', 5),
        ('action_trigger', 5),
        ('scene', 4),
        ('scene_action', 7),
        ('schedule', 4),
        ('schedule_scene', 4),
        ('schedule_day', 16),
        ('alert_threshold', 5),
        ('device_threshold', 5),
        ('alert', 5),
        ('notification', 6),
        ('system_event', 4),
        ('utility_provider', 2),
        ('utility_account', 4),
        ('bill_plan', 3),
        ('bill_rate', 4),
        ('billing_period', 7),
        ('energy_bill', 6),
        ('payment', 6),
        ('energy_source', 3),
        ('inverter', 2),
        ('storage_unit', 2),
        ('der_telemetry', 6),
        ('source_storage', 3),
        ('inverter_source', 3)
    ) AS counts(table_name, expected_rows)
    LOOP
        EXECUTE format('SELECT count(*) FROM public.%I', r.table_name) INTO actual;
        IF actual <> r.expected_rows THEN
            RAISE EXCEPTION 'Row count mismatch for %: expected %, got %',
                r.table_name, r.expected_rows, actual;
        END IF;
    END LOOP;
END;
$verify$;

COMMIT;

-- Expected: tables_loaded = 54, total_rows = 532.
SELECT count(*) FILTER (WHERE row_count > 0) AS tables_loaded,
       sum(row_count) AS total_rows
FROM (
    SELECT count(*) AS row_count FROM public.app_user
    UNION ALL
    SELECT count(*) AS row_count FROM public.role
    UNION ALL
    SELECT count(*) AS row_count FROM public.permission
    UNION ALL
    SELECT count(*) AS row_count FROM public.role_permission
    UNION ALL
    SELECT count(*) AS row_count FROM public.postal_area
    UNION ALL
    SELECT count(*) AS row_count FROM public.home
    UNION ALL
    SELECT count(*) AS row_count FROM public.floor
    UNION ALL
    SELECT count(*) AS row_count FROM public.room
    UNION ALL
    SELECT count(*) AS row_count FROM public.zone
    UNION ALL
    SELECT count(*) AS row_count FROM public.zone_room
    UNION ALL
    SELECT count(*) AS row_count FROM public.user_role
    UNION ALL
    SELECT count(*) AS row_count FROM public.access_grant
    UNION ALL
    SELECT count(*) AS row_count FROM public.device_type
    UNION ALL
    SELECT count(*) AS row_count FROM public.device_model
    UNION ALL
    SELECT count(*) AS row_count FROM public.device
    UNION ALL
    SELECT count(*) AS row_count FROM public.device_state
    UNION ALL
    SELECT count(*) AS row_count FROM public.device_connection
    UNION ALL
    SELECT count(*) AS row_count FROM public.device_command
    UNION ALL
    SELECT count(*) AS row_count FROM public.device_maintenance
    UNION ALL
    SELECT count(*) AS row_count FROM public.firmware
    UNION ALL
    SELECT count(*) AS row_count FROM public.firmware_compatibility
    UNION ALL
    SELECT count(*) AS row_count FROM public.firmware_update
    UNION ALL
    SELECT count(*) AS row_count FROM public.audit_log
    UNION ALL
    SELECT count(*) AS row_count FROM public.energy_reading
    UNION ALL
    SELECT count(*) AS row_count FROM public.energy_usage_session
    UNION ALL
    SELECT count(*) AS row_count FROM public.energy_meter
    UNION ALL
    SELECT count(*) AS row_count FROM public.meter_reading
    UNION ALL
    SELECT count(*) AS row_count FROM public.automation_rule
    UNION ALL
    SELECT count(*) AS row_count FROM public.automation_trigger
    UNION ALL
    SELECT count(*) AS row_count FROM public.automation_action
    UNION ALL
    SELECT count(*) AS row_count FROM public.action_trigger
    UNION ALL
    SELECT count(*) AS row_count FROM public.scene
    UNION ALL
    SELECT count(*) AS row_count FROM public.scene_action
    UNION ALL
    SELECT count(*) AS row_count FROM public.schedule
    UNION ALL
    SELECT count(*) AS row_count FROM public.schedule_scene
    UNION ALL
    SELECT count(*) AS row_count FROM public.schedule_day
    UNION ALL
    SELECT count(*) AS row_count FROM public.alert_threshold
    UNION ALL
    SELECT count(*) AS row_count FROM public.device_threshold
    UNION ALL
    SELECT count(*) AS row_count FROM public.alert
    UNION ALL
    SELECT count(*) AS row_count FROM public.notification
    UNION ALL
    SELECT count(*) AS row_count FROM public.system_event
    UNION ALL
    SELECT count(*) AS row_count FROM public.utility_provider
    UNION ALL
    SELECT count(*) AS row_count FROM public.utility_account
    UNION ALL
    SELECT count(*) AS row_count FROM public.bill_plan
    UNION ALL
    SELECT count(*) AS row_count FROM public.bill_rate
    UNION ALL
    SELECT count(*) AS row_count FROM public.billing_period
    UNION ALL
    SELECT count(*) AS row_count FROM public.energy_bill
    UNION ALL
    SELECT count(*) AS row_count FROM public.payment
    UNION ALL
    SELECT count(*) AS row_count FROM public.energy_source
    UNION ALL
    SELECT count(*) AS row_count FROM public.inverter
    UNION ALL
    SELECT count(*) AS row_count FROM public.storage_unit
    UNION ALL
    SELECT count(*) AS row_count FROM public.der_telemetry
    UNION ALL
    SELECT count(*) AS row_count FROM public.source_storage
    UNION ALL
    SELECT count(*) AS row_count FROM public.inverter_source
) AS loaded;
