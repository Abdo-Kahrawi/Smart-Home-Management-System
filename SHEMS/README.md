# SHEMS — Smart Home Energy Management System

Academic smart-home dashboard, normalized PostgreSQL database, relational algebra, and query optimization.

## Project structure

- `src/` — original React dashboard (simulated local demo data and controls).
- `server/` — Express server and read-only PostgreSQL query API.
- `database/` — validated SQL scripts: 54 tables, 532 synthetic records, 36 SQL queries, five optimizations, and 17 final checks.
- `relational_algebra/` — the corresponding dataset, algebra expressions, query-tree images, and optimization evidence.
- `public/database.html` — live SQL query page.

**Scope:** the Database Queries page runs all 36 saved SELECT queries against the actual PostgreSQL database. The rest of the dashboard retains its original browser-local demo state. Dashboard control actions do not update PostgreSQL. This is a local academic demo, not a production authentication or authorization solution.

## Run on Windows

Prerequisites: Node.js 22.12+ or 24.x, PostgreSQL 18, and pgAdmin.

### 1. Database

If you already created and seeded the `shems` database using the five PostgreSQL files, keep it and skip database creation and seeding. Exception: if its `energy_usage_session` table still has a `session_id` column, it was created before that table's key became `(device_id, start_time)`. Create a fresh `shems` database and run the scripts again. To initialize a fresh database, follow [database/README.md](database/README.md) and run the scripts in order inside `shems`.

### 2. Configure connection

In the extracted project folder, open a terminal in PowerShell:

```powershell
Copy-Item .env.example.db .env
```

Open `.env` and enter the password of your local PostgreSQL user. Check host, port, user and database name. The example uses localhost, port 5432, PostgreSQL user postgres, and shems. If your settings differ, adjust them. Do not commit or upload `.env`.

### 3. Install and start

```powershell
npm ci
npm start
```

Open http://127.0.0.1:4000. Click **Database queries** in the dashboard navigation (or open http://127.0.0.1:4000/database.html). Pick a query to see SQL, its expected row count for the demo dataset, and the actual PostgreSQL result.

Use `npm start` for the connected demo. `npm run dev` is the original frontend-only Vite development mode and does not start the SQL API.

### 4. Test

```powershell
npm test
npm run build
```

The API unit tests verify catalog parsing and request routing with a test executor. To verify actual PostgreSQL results, run all 36 queries in the web page or execute `database/06_final_validation.sql` in pgAdmin. Attach your real outputs under `database/evidence/`. Do not invent execution timings.

## Database implementation notes

The old MySQL scripts and destructive generator are intentionally removed from this merged copy. The new SQL scripts are preserved without changes. The server only runs predefined SELECT/CTE statements in read-only transactions and listens on the loopback interface. Real user authentication, server-side authorization, dashboard-to-database CRUD, IoT and payment integrations remain outside this migration.

The fixture is synthetic. Do not upload actual passwords, private DB configuration, or generated node_modules/dist directories.
