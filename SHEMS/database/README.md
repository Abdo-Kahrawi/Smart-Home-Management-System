# SHEMS — PostgreSQL Database

This folder contains the database implementation of the Smart Home Energy Management System (SHEMS) academic project. It uses PostgreSQL 18 and the same normalized schema and synthetic fixture as the relational algebra milestone.

## Run in pgAdmin

1. Create a new PostgreSQL database named `shems` using pgAdmin if it does not already exist.
2. Open Query Tool in `shems`.
3. Open and execute each file in the order below, once in a fresh empty database. Use F5 to execute the full file.
4. Do not rerun the sample-data file on a database that already has records. The seed script refuses to overwrite or duplicate existing records.
5. To inspect an individual query or execution plan, select the relevant statement and execute the selection.

| Order | Script | Purpose |
|---|---|---|
| 1 | [02_create_tables.sql](02_create_tables.sql) | Creates all 54 normalized tables with primary keys, foreign keys, unique and CHECK constraints. |
| 2 | [03_insert_sample_data.sql](03_insert_sample_data.sql) | Loads 532 synthetic records and resets identity sequences for future inserts. |
| 3 | [04_sql_queries.sql](04_sql_queries.sql) | Runs Q01–Q36 and checks expected result row counts. |
| 4 | [05_sql_query_optimization.sql](05_sql_query_optimization.sql) | Compares five original and rewritten queries using EXPLAIN ANALYZE, validates exact equivalence, and produces a measurement report. |
| 5 | [06_final_validation.sql](06_final_validation.sql) | Checks 17 schema, fixture, query and optimization expectations. |

The server also runs two scripts on its working copy, `shems_app`. Do not run them on `shems`:

| Script | Purpose |
|---|---|
| [07_authentication_access_control.sql](07_authentication_access_control.sql) | Restricted role, sessions, privileges and row-level security policies. |
| [08_data_dictionary.sql](08_data_dictionary.sql) | A description for every table and column. [DATA_DICTIONARY.md](DATA_DICTIONARY.md) is generated from them. |

The database itself is created manually in pgAdmin, which is why the SQL filenames start at 02. These five files replace the earlier incremental table-creation example; no additional script is required.

## Expected validation results

| Metric | Expected |
|---|---:|
| Tables | 54 |
| Columns | 323 |
| Primary keys | 54 |
| Composite primary keys | 26 |
| Foreign keys | 80 |
| Unique constraints | 9 |
| CHECK constraints | 93 |
| Identity columns | 28 |
| Sample records | 532 |
| Query count | 36 |
| Equivalent optimization pairs | 5 |
| Final validation checks | 17 PASS |

## SQL optimization

| Optimization | Original query | Technique | Expected equivalent result rows |
|---|---|---|---:|
| OPT01 | Q02 | Selection pushdown | 9 |
| OPT02 | Q06 | Cartesian product to composite theta join | 4 |
| OPT03 | Q09 | Selection and projection pushdown | 12 |
| OPT04 | Q14 | Pre-aggregation | 3 |
| OPT05 | Q19 | Join reordering and early selection | 4 |

Execution costs and timings are measured on the local PostgreSQL server. A rewrite may produce the same execution plan or may not improve timing, because the PostgreSQL planner performs its own optimization. Do not treat conceptual relational-algebra intermediate sizes as actual PostgreSQL execution statistics.

## Validation and evidence

- The exact fixture, all 36 queries, and all five rewritten result sets were checked independently using a SQLite-compatible relational smoke test.
- The project author reported successful execution of the final validation in pgAdmin. Attach the actual PostgreSQL screenshots or exports in [evidence](evidence/README.md) to document the run.
- The checks apply to the supplied academic fixture. They do not certify production authorization, every business constraint, or performance under production workloads.

## Notes

- The academic relation USER is implemented as `app_user` to avoid conflict with the SQL keyword.
- Timestamps use Africa/Cairo for the demo data.
- Sample passwords in `shems` are intentionally unusable placeholders. The server sets a demo password in its working copy only. The data and prices are synthetic. Never upload real credentials, connection strings or personal data.
- If the existing repository already contains `relational_algebra/`, keep it. This folder complements that milestone, not replaces it.
