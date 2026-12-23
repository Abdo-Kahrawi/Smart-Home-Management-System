# Integration verification

The merged source was verified in an isolated local test environment, not against the author's personal PostgreSQL server.

| Check | Observed result |
|---|---|
| Dependency installation using the updated lockfile | PASS |
| npm test (query catalog and route tests) | 2/2 PASS |
| npm run build | PASS |
| npm run lint (TypeScript) | PASS |
| PostgreSQL-WASM fixture schema (54 tables / 324 columns) | PASS |
| PostgreSQL-WASM seed (532 records) | PASS |
| PostgreSQL-WASM query count verification | 36/36 PASS |
| PostgreSQL-WASM rewrite equivalence | 5/5 PASS |
| PostgreSQL-WASM final validation | 17/17 PASS |
| Express + node-postgres (pg), TCP socket to test database | 36/36 endpoints returned expected row counts |
| HTTP requests for dashboard and database query page | PASS |

The table above records the original run, before `energy_usage_session` changed its key from `session_id` to `(device_id, start_time)`. That change leaves 323 columns. The updated scripts 02 to 06 were rerun in order on an empty PostgreSQL 18.6 database: 17/17 final checks PASS, and the output of all 36 queries was identical to the output before the change.

The isolated integration run used PGlite 0.6.3 (PostgreSQL 19.0 WASM) through its TCP socket adapter, with the default test database name substituted only in the test's in-memory copy of SQL guard expressions. The PostgreSQL 18 scripts target `shems`.

There was a non-blocking Vite future-config-loader warning from the original Vite configuration. No browser interaction or dashboard CRUD was tested in that run, which predates the connected dashboard. Running with the author's actual PostgreSQL 18 server requires the correct local .env configuration.

The test used separate temporary PGlite dependencies, which are not required or bundled by this project. Real PostgreSQL 18 execution evidence should be captured locally in database/evidence/.

## Connected dashboard

`access.integration.test.js` runs against a temporary copy of `shems` in PostgreSQL. It covers sign-in, lockout, two-step codes, what each role can read and change, INSERT, UPDATE and DELETE, transactions, and direct SQL as the restricted role. Run it with `npm test`.
