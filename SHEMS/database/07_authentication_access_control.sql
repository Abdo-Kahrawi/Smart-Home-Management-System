-- SHEMS: authentication and user control, enforced by PostgreSQL.
--
-- Run on shems_app (the application copy). "npm start" does this automatically.
-- The 54 normalized tables in schema public are not altered. Login data that is
-- not part of the ERD (sessions, lockouts) lives in a separate schema, security.
--
-- How a request is authorized:
--   1. The server checks the session and sets app.user_id for one transaction.
--   2. It switches to the restricted role shems_client (SET LOCAL ROLE).
--   3. GRANTs decide which statements that role may run on each table.
--   4. Row-level security decides which rows, from USER_ROLE, ROLE_PERMISSION
--      and ACCESS_GRANT.
-- The script is idempotent.

BEGIN;
DO $guard$
BEGIN
    IF current_database() = 'shems' THEN
        RAISE EXCEPTION 'Run this script on shems_app, not on the graded shems database.';
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'shems_client') THEN
        CREATE ROLE shems_client NOLOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOBYPASSRLS;
    END IF;
END;
$guard$;

CREATE SCHEMA IF NOT EXISTS security;
REVOKE ALL ON SCHEMA security FROM PUBLIC;

-- ============================================================
-- 1. Authentication data
-- ============================================================
CREATE TABLE IF NOT EXISTS security.session (
    token_hash  BYTEA PRIMARY KEY,
    user_id     INTEGER NOT NULL REFERENCES public.app_user (user_id) ON DELETE CASCADE,
    stage       VARCHAR(4) NOT NULL CHECK (stage IN ('full', 'mfa')),
    created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
    expires_at  TIMESTAMPTZ NOT NULL
);
CREATE INDEX IF NOT EXISTS session_user_idx ON security.session (user_id);

CREATE TABLE IF NOT EXISTS security.login_attempt (
    attempt_key TEXT PRIMARY KEY,
    attempts    INTEGER NOT NULL,
    reset_at    TIMESTAMPTZ NOT NULL
);

CREATE TABLE IF NOT EXISTS security.mfa_last_step (
    user_id     INTEGER PRIMARY KEY REFERENCES public.app_user (user_id) ON DELETE CASCADE,
    last_step   BIGINT NOT NULL
);

-- Counts an attempt before the password is checked. More than 5 in 5 minutes is a lockout.
CREATE OR REPLACE FUNCTION security.reserve_attempt(p_key TEXT)
RETURNS TABLE (attempts INTEGER, minutes_left INTEGER)
LANGUAGE sql SET search_path = pg_catalog AS $$
    INSERT INTO security.login_attempt AS la (attempt_key, attempts, reset_at)
    VALUES (p_key, 1, now() + interval '5 minutes')
    ON CONFLICT (attempt_key) DO UPDATE SET
        attempts = CASE WHEN la.reset_at < now() THEN 1 ELSE la.attempts + 1 END,
        reset_at = CASE WHEN la.reset_at < now() OR la.attempts < 5 THEN now() + interval '5 minutes' ELSE la.reset_at END
    RETURNING la.attempts, GREATEST(1, ceil(extract(epoch FROM la.reset_at - now()) / 60))::int;
$$;

-- ============================================================
-- 2. Who is asking, and what may they do?
-- ============================================================
CREATE OR REPLACE FUNCTION security.uid() RETURNS INTEGER
LANGUAGE sql STABLE SET search_path = pg_catalog AS $$
    SELECT nullif(current_setting('app.user_id', TRUE), '')::integer;
$$;

-- Active memberships of the current user, valid today in Cairo.
CREATE OR REPLACE FUNCTION security.my_role(p_home INTEGER) RETURNS TEXT
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public, pg_temp AS $$
    SELECT r.role_name::text
    FROM user_role ur JOIN role r USING (role_id) JOIN app_user u USING (user_id)
    WHERE ur.user_id = security.uid() AND ur.home_id = p_home
      AND ur.status = 'Active' AND u.status = 'Active'
      AND (now() AT TIME ZONE 'Africa/Cairo')::date BETWEEN ur.valid_from AND COALESCE(ur.valid_until, 'infinity'::date);
$$;

CREATE OR REPLACE FUNCTION security.is_member(p_home INTEGER) RETURNS BOOLEAN
LANGUAGE sql STABLE SET search_path = pg_catalog AS $$ SELECT security.my_role(p_home) IS NOT NULL; $$;

CREATE OR REPLACE FUNCTION security.is_owner(p_home INTEGER) RETURNS BOOLEAN
LANGUAGE sql STABLE SET search_path = pg_catalog AS $$ SELECT COALESCE(security.my_role(p_home) = 'Home Owner', FALSE); $$;

-- Does the user's role in this home carry the permission code?
CREATE OR REPLACE FUNCTION security.may(p_home INTEGER, p_code TEXT) RETURNS BOOLEAN
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public, pg_temp AS $$
    SELECT EXISTS (SELECT 1 FROM role r JOIN role_permission USING (role_id) JOIN permission p USING (permission_id)
                   WHERE r.role_name = security.my_role(p_home) AND p.permission_code = p_code);
$$;

-- Guests and children only reach rooms given by an active ACCESS_GRANT (BRS section 2).
CREATE OR REPLACE FUNCTION security.sees_room(p_home INTEGER, p_room INTEGER) RETURNS BOOLEAN
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public, pg_temp AS $$
    SELECT CASE
        WHEN security.my_role(p_home) IS NULL THEN FALSE
        WHEN security.my_role(p_home) NOT IN ('Guest', 'Child') THEN TRUE
        ELSE EXISTS (
            SELECT 1 FROM access_grant ag
            WHERE ag.user_id = security.uid() AND ag.home_id = p_home AND ag.status = 'Active'
              AND (now() AT TIME ZONE 'Africa/Cairo')::date BETWEEN ag.valid_from AND ag.valid_until
              AND ((ag.room_id IS NULL AND ag.zone_id IS NULL) OR ag.room_id = p_room
                   OR EXISTS (SELECT 1 FROM zone_room zr WHERE zr.zone_id = ag.zone_id AND zr.room_id = p_room)))
    END;
$$;

-- Whole-home access: owners, residents, and guests with a home-wide grant.
CREATE OR REPLACE FUNCTION security.whole_home(p_home INTEGER) RETURNS BOOLEAN
LANGUAGE sql STABLE SET search_path = pg_catalog AS $$ SELECT security.sees_room(p_home, NULL); $$;

-- Home of a record that reaches HOME through a parent table.
DO $lookup$
DECLARE item RECORD;
BEGIN
    FOR item IN SELECT * FROM (VALUES
        ('floor_home',    'SELECT home_id FROM floor WHERE floor_id = p_id'),
        ('room_home',     'SELECT f.home_id FROM room r JOIN floor f USING (floor_id) WHERE r.room_id = p_id'),
        ('zone_home',     'SELECT home_id FROM zone WHERE zone_id = p_id'),
        ('device_home',   'SELECT home_id FROM device WHERE device_id = p_id'),
        ('meter_home',    'SELECT home_id FROM energy_meter WHERE meter_id = p_id'),
        ('rule_home',     'SELECT home_id FROM automation_rule WHERE rule_id = p_id'),
        ('scene_home',    'SELECT home_id FROM scene WHERE scene_id = p_id'),
        ('schedule_home', 'SELECT home_id FROM schedule WHERE schedule_id = p_id'),
        ('threshold_home','SELECT home_id FROM alert_threshold WHERE threshold_id = p_id'),
        ('account_home',  'SELECT home_id FROM utility_account WHERE utility_account_id = p_id'),
        ('source_home',   'SELECT home_id FROM energy_source WHERE source_id = p_id'),
        ('inverter_home', 'SELECT d.home_id FROM inverter i JOIN device d USING (device_id) WHERE i.inverter_id = p_id'),
        ('storage_home',  'SELECT d.home_id FROM storage_unit s JOIN device d USING (device_id) WHERE s.storage_id = p_id')
    ) AS t(name, body)
    LOOP
        EXECUTE format('CREATE OR REPLACE FUNCTION security.%I(p_id INTEGER) RETURNS INTEGER LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public, pg_temp AS %L', item.name, item.body);
    END LOOP;
END;
$lookup$;

CREATE OR REPLACE FUNCTION security.sees_device(p_device INTEGER) RETURNS BOOLEAN
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public, pg_temp AS $$
    SELECT COALESCE((SELECT security.sees_room(home_id, room_id) FROM device WHERE device_id = p_device), FALSE);
$$;

-- People are visible to those who share a home with them and see all of it.
CREATE OR REPLACE FUNCTION security.sees_person(p_user INTEGER) RETURNS BOOLEAN
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public, pg_temp AS $$
    SELECT p_user = security.uid() OR EXISTS (SELECT 1 FROM user_role WHERE user_id = p_user AND security.whole_home(home_id));
$$;

-- Lets a Home Owner find a registered person by email without reading APP_USER.
CREATE OR REPLACE FUNCTION security.find_account(p_home INTEGER, p_email TEXT)
RETURNS TABLE (user_id INTEGER, name TEXT)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public, pg_temp AS $$
    SELECT u.user_id, u.first_name || ' ' || u.last_name FROM app_user u
    WHERE security.is_owner(p_home) AND lower(u.email) = lower(p_email) AND u.status = 'Active';
$$;

-- Creates HOME and its first Home Owner together, as is_assigned requires.
CREATE OR REPLACE FUNCTION security.create_home(p_user INTEGER, p_name TEXT, p_address TEXT, p_country TEXT, p_postal TEXT, p_city TEXT, p_type TEXT)
RETURNS INTEGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE new_home INTEGER;
BEGIN
    IF security.uid() IS DISTINCT FROM p_user THEN
        RAISE EXCEPTION 'A home can only be created for the current user' USING ERRCODE = '42501';
    END IF;
    INSERT INTO postal_area (country, postal_code, city) VALUES (p_country, p_postal, p_city) ON CONFLICT DO NOTHING;
    INSERT INTO home (home_name, address, country, postal_code, home_type, status)
    VALUES (p_name, p_address, p_country, p_postal, p_type, 'Active') RETURNING home_id INTO new_home;
    INSERT INTO user_role (user_id, home_id, role_id, status, valid_from)
    SELECT p_user, new_home, role_id, 'Active', (now() AT TIME ZONE 'Africa/Cairo')::date FROM role WHERE role_name = 'Home Owner';
    RETURN new_home;
END;
$$;

-- ============================================================
-- 3. Statement privileges (DCL): GRANT and REVOKE
-- ============================================================
REVOKE ALL ON ALL TABLES IN SCHEMA public FROM shems_client;
REVOKE ALL ON ALL FUNCTIONS IN SCHEMA security FROM PUBLIC;
REVOKE ALL ON ALL TABLES IN SCHEMA security FROM PUBLIC, shems_client;
GRANT USAGE ON SCHEMA public, security TO shems_client;
GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA security TO shems_client;
REVOKE EXECUTE ON FUNCTION security.reserve_attempt(TEXT) FROM shems_client;

-- password_hash is never readable; a person may only edit their own name.
REVOKE SELECT (user_id, first_name, last_name, email, birthdate, phone_number, gender, password_hash, mfa_method, status, created_at, last_login),
       UPDATE (user_id, first_name, last_name, email, birthdate, phone_number, gender, password_hash, mfa_method, status, created_at, last_login) ON app_user FROM shems_client;
GRANT SELECT (user_id, first_name, last_name, email, status, created_at) ON app_user TO shems_client;
GRANT UPDATE (first_name, last_name) ON app_user TO shems_client;

GRANT SELECT ON role, permission, role_permission, postal_area, device_type, device_model, firmware, firmware_compatibility,
                utility_provider, bill_plan, bill_rate TO shems_client;
GRANT INSERT ON device_model, postal_area TO shems_client;

GRANT SELECT, UPDATE ON home, notification TO shems_client;
-- Memberships and grants are revoked, never deleted, so their history survives.
GRANT SELECT, INSERT, UPDATE ON user_role, access_grant, system_event TO shems_client;
-- The audit trail and command history can be added to but not rewritten.
GRANT SELECT, INSERT ON audit_log, device_command, device_state TO shems_client;

GRANT SELECT, INSERT, UPDATE, DELETE ON floor, room, zone, zone_room, device, device_connection, device_maintenance, firmware_update,
    energy_reading, energy_usage_session, energy_meter, meter_reading, automation_rule, automation_trigger, automation_action, action_trigger,
    scene, scene_action, schedule, schedule_scene, schedule_day, alert_threshold, device_threshold, alert,
    utility_account, billing_period, energy_bill, payment, energy_source, inverter, storage_unit, der_telemetry, source_storage, inverter_source TO shems_client;

-- ============================================================
-- 4. Row-level security: which rows each user may read or change
-- ============================================================
DO $policies$
DECLARE
    p RECORD;
    cmd TEXT;
BEGIN
    FOR p IN SELECT tablename FROM pg_tables WHERE schemaname = 'public' LOOP
        EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', p.tablename);
    END LOOP;
    FOR p IN SELECT tablename, policyname FROM pg_policies WHERE schemaname = 'public' AND policyname LIKE 'shems\_%' LOOP
        EXECUTE format('DROP POLICY %I ON public.%I', p.policyname, p.tablename);
    END LOOP;

    -- table, rows that can be read, rows that can be written, statements covered by the write rule
    FOR p IN SELECT * FROM (VALUES
        -- Reference data
        ('role', 'TRUE', NULL, ''), ('permission', 'TRUE', NULL, ''), ('role_permission', 'TRUE', NULL, ''),
        ('device_type', 'TRUE', NULL, ''), ('firmware', 'TRUE', NULL, ''), ('firmware_compatibility', 'TRUE', NULL, ''),
        ('utility_provider', 'TRUE', NULL, ''), ('bill_plan', 'TRUE', NULL, ''), ('bill_rate', 'TRUE', NULL, ''),
        ('device_model', 'TRUE', 'EXISTS (SELECT 1 FROM user_role ur WHERE ur.user_id = security.uid() AND security.may(ur.home_id, ''device:manage''))', 'INSERT'),
        ('postal_area', 'TRUE', 'EXISTS (SELECT 1 FROM user_role ur WHERE ur.user_id = security.uid() AND security.is_owner(ur.home_id))', 'INSERT'),
        -- Users and access
        ('app_user', 'security.sees_person(user_id)', 'user_id = security.uid()', 'UPDATE'),
        ('user_role', 'user_id = security.uid() OR security.is_owner(home_id)', 'security.is_owner(home_id) AND user_id <> security.uid()', 'INSERT,UPDATE'),
        ('access_grant', 'user_id = security.uid() OR security.is_owner(home_id)',
            'security.is_owner(home_id) AND (room_id IS NULL OR security.room_home(room_id) = home_id) AND (zone_id IS NULL OR security.zone_home(zone_id) = home_id)', 'INSERT,UPDATE'),
        ('audit_log', 'security.is_owner(home_id)', 'security.is_member(home_id) AND actor_type = ''User'' AND actor_id = security.uid() AND (device_id IS NULL OR security.device_home(device_id) = home_id)', 'INSERT'),
        ('system_event', 'security.is_owner(home_id)', 'security.is_owner(home_id) AND (device_id IS NULL OR security.device_home(device_id) = home_id)', 'INSERT,UPDATE'),
        ('notification', 'user_id = security.uid()', 'user_id = security.uid()', 'UPDATE'),
        -- Homes and spaces
        ('home', 'security.is_member(home_id)', 'security.is_owner(home_id)', 'UPDATE'),
        ('floor', 'security.is_member(home_id)', 'security.is_owner(home_id)', 'ALL'),
        ('room', 'security.sees_room(security.floor_home(floor_id), room_id)', 'security.is_owner(security.floor_home(floor_id))', 'ALL'),
        ('zone', 'security.is_member(home_id)', 'security.is_owner(home_id)', 'ALL'),
        ('zone_room', 'security.sees_room(security.zone_home(zone_id), room_id)', 'security.is_owner(security.zone_home(zone_id)) AND security.room_home(room_id) = security.zone_home(zone_id)', 'ALL'),
        -- Devices
        ('device', 'security.sees_room(home_id, room_id)', 'security.may(home_id, ''device:manage'') AND (room_id IS NULL OR security.room_home(room_id) = home_id)', 'ALL'),
        ('device_state', 'security.sees_device(device_id)', 'security.sees_device(device_id) AND security.may(security.device_home(device_id), ''device:control'')', 'INSERT'),
        ('device_command', 'security.sees_device(device_id)', 'security.sees_device(device_id) AND security.may(security.device_home(device_id), ''device:control'') AND issued_by = security.uid()', 'INSERT'),
        ('device_connection', 'security.sees_device(device_id)', 'security.may(security.device_home(device_id), ''device:manage'')', 'ALL'),
        ('device_maintenance', 'security.sees_device(device_id)', 'security.may(security.device_home(device_id), ''device:manage'')', 'ALL'),
        ('firmware_update', 'security.sees_device(device_id)', 'security.may(security.device_home(device_id), ''device:manage'')', 'ALL'),
        ('energy_reading', 'security.sees_device(device_id)', 'security.may(security.device_home(device_id), ''device:manage'')', 'ALL'),
        ('energy_usage_session', 'security.sees_device(device_id)', 'security.may(security.device_home(device_id), ''device:manage'')', 'ALL'),
        ('energy_meter', 'security.whole_home(home_id)', 'security.is_owner(home_id)', 'ALL'),
        ('meter_reading', 'security.whole_home(security.meter_home(meter_id))', 'security.is_owner(security.meter_home(meter_id))', 'ALL'),
        -- Automations, scenes, schedules
        ('automation_rule', 'security.may(home_id, ''device:control'')', 'security.may(home_id, ''automation:manage'')', 'ALL'),
        ('automation_trigger', 'security.may(security.rule_home(rule_id), ''device:control'')', 'security.may(security.rule_home(rule_id), ''automation:manage'')', 'ALL'),
        ('automation_action', 'security.may(security.rule_home(rule_id), ''device:control'')', 'security.may(security.rule_home(rule_id), ''automation:manage'') AND security.device_home(device_id) = security.rule_home(rule_id)', 'ALL'),
        ('action_trigger', 'security.may(security.rule_home(rule_id), ''device:control'')', 'security.may(security.rule_home(rule_id), ''automation:manage'')', 'ALL'),
        ('scene', 'security.may(home_id, ''device:control'')', 'security.may(home_id, ''automation:manage'')', 'ALL'),
        ('scene_action', 'security.may(security.scene_home(scene_id), ''device:control'')', 'security.may(security.scene_home(scene_id), ''automation:manage'') AND security.device_home(device_id) = security.scene_home(scene_id)', 'ALL'),
        ('schedule', 'security.may(home_id, ''device:control'')', 'security.may(home_id, ''automation:manage'')', 'ALL'),
        ('schedule_scene', 'security.may(security.schedule_home(schedule_id), ''device:control'')', 'security.may(security.schedule_home(schedule_id), ''automation:manage'') AND security.scene_home(scene_id) = security.schedule_home(schedule_id)', 'ALL'),
        ('schedule_day', 'security.may(security.schedule_home(schedule_id), ''device:control'')', 'security.may(security.schedule_home(schedule_id), ''automation:manage'')', 'ALL'),
        -- Alerts
        ('alert_threshold', 'security.whole_home(home_id)', 'security.may(home_id, ''device:manage'')', 'ALL'),
        ('device_threshold', 'security.whole_home(security.threshold_home(threshold_id))', 'security.may(security.threshold_home(threshold_id), ''device:manage'') AND security.device_home(device_id) = security.threshold_home(threshold_id)', 'ALL'),
        ('alert', 'security.whole_home(security.threshold_home(threshold_id))', 'security.may(security.threshold_home(threshold_id), ''device:manage'') AND (device_id IS NULL OR security.device_home(device_id) = security.threshold_home(threshold_id))', 'INSERT,DELETE'),
        ('alert', NULL, 'security.may(security.threshold_home(threshold_id), ''device:control'') AND (device_id IS NULL OR security.device_home(device_id) = security.threshold_home(threshold_id))', 'UPDATE'),
        -- Billing
        ('utility_account', 'security.may(home_id, ''billing:view'')', 'security.is_owner(home_id)', 'ALL'),
        ('billing_period', 'security.may(security.account_home(utility_account_id), ''billing:view'')', 'security.is_owner(security.account_home(utility_account_id))', 'ALL'),
        ('energy_bill', 'security.may(security.account_home(utility_account_id), ''billing:view'')', 'security.is_owner(security.account_home(utility_account_id))', 'ALL'),
        ('payment', 'security.may(security.account_home(utility_account_id), ''billing:view'')', 'security.is_owner(security.account_home(utility_account_id))', 'ALL'),
        -- Solar and storage
        ('energy_source', 'security.whole_home(home_id)', 'security.may(home_id, ''device:manage'')', 'ALL'),
        ('inverter', 'security.whole_home(security.device_home(device_id))', 'security.may(security.device_home(device_id), ''device:manage'')', 'ALL'),
        ('storage_unit', 'security.whole_home(security.device_home(device_id))', 'security.may(security.device_home(device_id), ''device:manage'') AND security.inverter_home(inverter_id) = security.device_home(device_id)', 'ALL'),
        ('der_telemetry', 'security.whole_home(security.inverter_home(inverter_id))', 'security.may(security.inverter_home(inverter_id), ''device:manage'') AND (source_id IS NULL OR security.source_home(source_id) = security.inverter_home(inverter_id)) AND (storage_id IS NULL OR security.storage_home(storage_id) = security.inverter_home(inverter_id))', 'ALL'),
        ('source_storage', 'security.whole_home(security.source_home(source_id))', 'security.may(security.source_home(source_id), ''device:manage'') AND security.storage_home(storage_id) = security.source_home(source_id)', 'ALL'),
        ('inverter_source', 'security.whole_home(security.source_home(source_id))', 'security.may(security.source_home(source_id), ''device:manage'') AND security.inverter_home(inverter_id) = security.source_home(source_id)', 'ALL')
    ) AS t(tab, readable, writable, commands)
    LOOP
        IF p.readable IS NOT NULL THEN
            EXECUTE format('CREATE POLICY shems_select ON public.%I FOR SELECT TO shems_client USING (%s)', p.tab, p.readable);
        END IF;
        FOREACH cmd IN ARRAY CASE WHEN p.commands = '' THEN ARRAY[]::text[] WHEN p.commands = 'ALL' THEN ARRAY['INSERT','UPDATE','DELETE'] ELSE string_to_array(p.commands, ',') END
        LOOP
            EXECUTE format('CREATE POLICY %I ON public.%I FOR %s TO shems_client %s', 'shems_' || lower(cmd), p.tab, cmd,
                CASE cmd WHEN 'INSERT' THEN format('WITH CHECK (%s)', p.writable)
                         WHEN 'DELETE' THEN format('USING (%s)', p.writable)
                         ELSE format('USING (%s) WITH CHECK (%s)', p.writable, p.writable) END);
        END LOOP;
    END LOOP;
END;
$policies$;

COMMENT ON SCHEMA security IS 'Sessions, lockouts and the functions used by row-level security. Not part of the ERD.';
COMMENT ON TABLE security.session IS 'Signed-in browsers. Only a SHA-256 hash of each cookie token is stored.';
COMMENT ON TABLE security.login_attempt IS 'Failed attempt counters used for the 5-minute lockout.';
COMMENT ON TABLE security.mfa_last_step IS 'Last accepted two-step code interval per user, so a code works only once.';
COMMENT ON COLUMN security.session.token_hash IS 'SHA-256 hash of the session cookie.';
COMMENT ON COLUMN security.session.user_id IS 'Signed-in user.';
COMMENT ON COLUMN security.session.stage IS 'full after sign-in; mfa while waiting for the two-step code.';
COMMENT ON COLUMN security.session.created_at IS 'Time of sign-in.';
COMMENT ON COLUMN security.session.expires_at IS 'Time the session stops working.';
COMMENT ON COLUMN security.login_attempt.attempt_key IS 'Account the attempts are counted for.';
COMMENT ON COLUMN security.login_attempt.attempts IS 'Attempts in the current period.';
COMMENT ON COLUMN security.login_attempt.reset_at IS 'Time the count starts again.';
COMMENT ON COLUMN security.mfa_last_step.user_id IS 'User with two-step verification.';
COMMENT ON COLUMN security.mfa_last_step.last_step IS 'Last accepted 30-second code interval.';
COMMIT;
