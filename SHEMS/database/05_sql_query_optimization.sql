BEGIN ISOLATION LEVEL REPEATABLE READ;
SET LOCAL search_path = public;
DO $guard$
BEGIN
    IF current_database() <> 'shems' THEN
        RAISE EXCEPTION 'Wrong database: %. Connect to shems first.', current_database();
    END IF;
END;
$guard$;

-- SECTION A: Before and after text execution plans.
-- The additional JSON measurements in Section B are separate executions.

-- ============================================================
-- OPT01 / Q02: Selection pushdown
-- Full join before filter: 10 rows; early filtered join: 9 rows.
-- Expected equivalent result: 9 rows.
-- BEFORE
EXPLAIN (ANALYZE, BUFFERS)
SELECT DISTINCT u.user_id, u.first_name, u.last_name, h.home_name, r.role_name
FROM app_user AS u
JOIN user_role AS m ON u.user_id = m.user_id
JOIN home AS h ON m.home_id = h.home_id
JOIN role AS r ON m.role_id = r.role_id
WHERE u.status = 'Active' AND m.status = 'Active';

-- AFTER
EXPLAIN (ANALYZE, BUFFERS)
SELECT DISTINCT u.user_id, u.first_name, u.last_name, h.home_name, r.role_name
FROM (SELECT * FROM app_user WHERE status = 'Active') AS u
JOIN (SELECT * FROM user_role WHERE status = 'Active') AS m
    ON u.user_id = m.user_id
JOIN home AS h ON m.home_id = h.home_id
JOIN role AS r ON m.role_id = r.role_id;

-- ============================================================
-- OPT02 / Q06: Cartesian product to composite theta join
-- Conceptual Cartesian product: 12 rows; matching join: 4 rows.
-- Expected equivalent result: 4 rows.
-- BEFORE
EXPLAIN (ANALYZE, BUFFERS)
SELECT DISTINCT h.home_id, h.home_name, p.city, h.country, h.postal_code
FROM home AS h
CROSS JOIN postal_area AS p
WHERE h.country = p.country AND h.postal_code = p.postal_code;

-- AFTER
EXPLAIN (ANALYZE, BUFFERS)
SELECT DISTINCT h.home_id, h.home_name, p.city, h.country, h.postal_code
FROM home AS h
JOIN postal_area AS p
    ON h.country = p.country AND h.postal_code = p.postal_code;

-- ============================================================
-- OPT03 / Q09: Selection and projection pushdown
-- DEVICE input: 20 rows x 10 columns -> 16 rows x 4 columns; DEVICE_TYPE width: 5 -> 2 columns.
-- Expected equivalent result: 12 rows.
-- BEFORE
EXPLAIN (ANALYZE, BUFFERS)
SELECT DISTINCT d.device_id, d.device_name, t.type_name, m.power_rating
FROM device AS d
JOIN device_model AS m
    ON d.manufacturer = m.manufacturer AND d.model = m.model
JOIN device_type AS t ON m.device_type_id = t.device_type_id
WHERE d.status = 'Online' AND t.controllable = TRUE;

-- AFTER
EXPLAIN (ANALYZE, BUFFERS)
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
) AS t ON m.device_type_id = t.device_type_id;

-- ============================================================
-- OPT04 / Q14: Pre-aggregation and early reduction
-- ENERGY_READING input to join: 128 readings -> 16 device totals.
-- Expected equivalent result: 3 rows.
-- BEFORE
EXPLAIN (ANALYZE, BUFFERS)
SELECT d.home_id, h.home_name, SUM(e.energy_consumed_kwh) AS total_kwh
FROM home AS h
JOIN device AS d ON h.home_id = d.home_id
JOIN energy_reading AS e ON d.device_id = e.device_id
GROUP BY d.home_id, h.home_name;

-- AFTER
EXPLAIN (ANALYZE, BUFFERS)
WITH device_totals AS (
    SELECT device_id, SUM(energy_consumed_kwh) AS device_kwh
    FROM energy_reading
    GROUP BY device_id
)
SELECT d.home_id, h.home_name, SUM(t.device_kwh) AS total_kwh
FROM home AS h
JOIN device AS d ON h.home_id = d.home_id
JOIN device_totals AS t ON d.device_id = t.device_id
GROUP BY d.home_id, h.home_name;

-- ============================================================
-- OPT05 / Q19: Join reordering and early selection
-- Trigger-action links before filtering: 5 rows; active-rule links: 4 rows.
-- Expected equivalent result: 4 rows.
-- BEFORE
EXPLAIN (ANALYZE, BUFFERS)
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

-- AFTER
EXPLAIN (ANALYZE, BUFFERS)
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
JOIN device AS d ON a.device_id = d.device_id;

-- SECTION B: Automatic equivalence checks and JSON plan measurements.
CREATE TEMP TABLE IF NOT EXISTS shems_opt_measurements (
    run_at timestamptz NOT NULL,
    optimization text NOT NULL,
    query_id text NOT NULL,
    technique text NOT NULL,
    expected_rows integer NOT NULL,
    before_rows bigint NOT NULL,
    after_rows bigint NOT NULL,
    before_only bigint NOT NULL,
    after_only bigint NOT NULL,
    before_plan jsonb NOT NULL,
    after_plan jsonb NOT NULL
) ON COMMIT PRESERVE ROWS;

DO $compare$
DECLARE
    item record;
    run_stamp timestamptz := clock_timestamp();
    n_before bigint;
    n_after bigint;
    n_before_only bigint;
    n_after_only bigint;
    plan_before jsonb;
    plan_after jsonb;
BEGIN
    FOR item IN
        SELECT * FROM (VALUES
            ('OPT01', 'Q02', 'Selection pushdown', 9, $query$
SELECT DISTINCT u.user_id, u.first_name, u.last_name, h.home_name, r.role_name
FROM app_user AS u
JOIN user_role AS m ON u.user_id = m.user_id
JOIN home AS h ON m.home_id = h.home_id
JOIN role AS r ON m.role_id = r.role_id
WHERE u.status = 'Active' AND m.status = 'Active'
$query$, $query$
SELECT DISTINCT u.user_id, u.first_name, u.last_name, h.home_name, r.role_name
FROM (SELECT * FROM app_user WHERE status = 'Active') AS u
JOIN (SELECT * FROM user_role WHERE status = 'Active') AS m
    ON u.user_id = m.user_id
JOIN home AS h ON m.home_id = h.home_id
JOIN role AS r ON m.role_id = r.role_id
$query$),
            ('OPT02', 'Q06', 'Cartesian product to composite theta join', 4, $query$
SELECT DISTINCT h.home_id, h.home_name, p.city, h.country, h.postal_code
FROM home AS h
CROSS JOIN postal_area AS p
WHERE h.country = p.country AND h.postal_code = p.postal_code
$query$, $query$
SELECT DISTINCT h.home_id, h.home_name, p.city, h.country, h.postal_code
FROM home AS h
JOIN postal_area AS p
    ON h.country = p.country AND h.postal_code = p.postal_code
$query$),
            ('OPT03', 'Q09', 'Selection and projection pushdown', 12, $query$
SELECT DISTINCT d.device_id, d.device_name, t.type_name, m.power_rating
FROM device AS d
JOIN device_model AS m
    ON d.manufacturer = m.manufacturer AND d.model = m.model
JOIN device_type AS t ON m.device_type_id = t.device_type_id
WHERE d.status = 'Online' AND t.controllable = TRUE
$query$, $query$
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
$query$),
            ('OPT04', 'Q14', 'Pre-aggregation and early reduction', 3, $query$
SELECT d.home_id, h.home_name, SUM(e.energy_consumed_kwh) AS total_kwh
FROM home AS h
JOIN device AS d ON h.home_id = d.home_id
JOIN energy_reading AS e ON d.device_id = e.device_id
GROUP BY d.home_id, h.home_name
$query$, $query$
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
$query$),
            ('OPT05', 'Q19', 'Join reordering and early selection', 4, $query$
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
$query$, $query$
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
$query$)
        ) AS cases(optimization, query_id, technique, expected_rows, sql_before, sql_after)
        ORDER BY optimization
    LOOP
        -- Compare full multisets in both directions (including NULL values).
        EXECUTE format(
            'WITH original_result AS (%s), rewritten_result AS (%s)
             SELECT
                 (SELECT count(*) FROM original_result),
                 (SELECT count(*) FROM rewritten_result),
                 (SELECT count(*) FROM (
                     SELECT * FROM original_result
                     EXCEPT ALL SELECT * FROM rewritten_result
                 ) AS d1),
                 (SELECT count(*) FROM (
                     SELECT * FROM rewritten_result
                     EXCEPT ALL SELECT * FROM original_result
                 ) AS d2)',
            item.sql_before, item.sql_after
        ) INTO n_before, n_after, n_before_only, n_after_only;

        -- Warmed, one observation per version; cache/order effects remain.
        EXECUTE 'EXPLAIN (ANALYZE, BUFFERS, FORMAT JSON) ' || item.sql_before
            INTO plan_before;
        EXECUTE 'EXPLAIN (ANALYZE, BUFFERS, FORMAT JSON) ' || item.sql_after
            INTO plan_after;

        INSERT INTO pg_temp.shems_opt_measurements (
            run_at, optimization, query_id, technique, expected_rows,
            before_rows, after_rows, before_only, after_only,
            before_plan, after_plan
        ) VALUES (
            run_stamp, item.optimization, item.query_id, item.technique,
            item.expected_rows, n_before, n_after,
            n_before_only, n_after_only, plan_before, plan_after
        );
    END LOOP;
END;
$compare$;

COMMIT;

-- SECTION C: Latest comparison report.
-- PASS means exact multiset equality AND both row counts match the fixture.
-- Costs are planner units, not milliseconds. Timing is from EXPLAIN ANALYZE.
-- Full JSON execution plans (with node statistics and buffers) are retained
-- in the two final columns. Export this result grid for project evidence.
SELECT optimization, query_id, technique, expected_rows,
       before_rows, after_rows,
       CASE
           WHEN before_only = 0 AND after_only = 0
            AND before_rows = expected_rows AND after_rows = expected_rows
           THEN 'PASS'
           ELSE 'FAIL'
       END AS equivalence,
       (before_plan->0->'Plan'->>'Total Cost')::numeric AS before_cost,
       (after_plan->0->'Plan'->>'Total Cost')::numeric AS after_cost,
       (before_plan->0->>'Execution Time')::numeric AS before_ms,
       (after_plan->0->>'Execution Time')::numeric AS after_ms,
       before_only, after_only,
       before_plan, after_plan
FROM pg_temp.shems_opt_measurements
WHERE run_at = (SELECT MAX(run_at) FROM pg_temp.shems_opt_measurements)
ORDER BY optimization;
