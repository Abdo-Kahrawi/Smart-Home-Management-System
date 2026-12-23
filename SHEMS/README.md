# SHEMS — Smart Home Energy Management System

Academic smart-home dashboard, normalized PostgreSQL database, relational algebra, and query optimization.

## Project structure

- `src/` — React dashboard.
- `server/` — Express server: sign-in, dashboard data and all DML, plus the read-only query API.
- `database/` — SQL scripts: 54 tables, 532 synthetic records, 36 queries, five optimizations, 17 final checks, access control (07) and column descriptions (08). [DATA_DICTIONARY.md](database/DATA_DICTIONARY.md) documents every table and column.
- `relational_algebra/` — the corresponding dataset, algebra expressions, query-tree images, and optimization evidence.
- `public/database.html` — live SQL query page.

## How it works

1. The ERD is mapped to relations, normalized, and created as 54 PostgreSQL tables (02), then filled with sample rows (03).
2. `npm start` copies `shems` to `shems_app`. The dashboard writes only to the copy, so `shems` always passes `06_final_validation.sql`.
3. Script 07 adds a restricted role, `shems_client`, and row-level security policies to the copy. Script 08 adds a description to every table and column.
4. A person signs in. The server checks the scrypt password hash in `app_user` and, if turned on, a two-step code, then stores a hashed session.
5. For each request the server opens a transaction, sets the signed-in user, and switches to `shems_client`. PostgreSQL itself decides which rows can be read or changed.
6. The page reloads its data, and Data manager lists the SQL that ran.

| Role | Can do |
|---|---|
| Home Owner | Everything in the home, including members, billing and the audit log |
| Resident | See the whole home and bills, control devices, activate scenes |
| Guest, Child | See only the rooms given to them through `access_grant` |

### DML in the dashboard

| Statement | Examples |
|---|---|
| `SELECT` | Every page; Data manager table view; Query catalog (Q01 to Q36) |
| `INSERT` | Add a home, room, device, automation, scene, schedule, payment, member; send a device command |
| `UPDATE` | Edit any of these; switch a device; mark an alert read; change a role; revoke a grant |
| `DELETE` | Delete a room, zone, unused device, automation, scene, schedule or maintenance job |

**Data manager** offers all four on every table the role can change. History tables, such as `audit_log`, are read only.

**Scope:** a local academic project. It listens on this computer only, controls no physical devices, moves no money, and does not run schedules or automations by itself.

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

Open http://127.0.0.1:4000 and sign in with a sample account. The password is `Shems2026`.

| Email | Role | Two-step code |
|---|---|---|
| `user3@example.test` | Resident in home 1, Guest in home 2 | No |
| `user6@example.test` | Child in home 1 | No |
| `user1@example.test` | Home Owner | Yes: run `npm run mfa-code -- user1@example.test` |

`npm run dev` starts the frontend with live reload on port 3000. It needs `npm start` running as well.

### 4. Test

```powershell
npm test
npm run build
```

`npm test` needs PostgreSQL. It copies `shems` to a temporary database, tests sign-in, access rules and DML there, and deletes the copy. Execute `database/06_final_validation.sql` in pgAdmin to check the original. Attach your real outputs under `database/evidence/`. Do not invent execution timings.

After changing the schema or descriptions, run `npm run dictionary` to rebuild the data dictionary.

To start again with fresh sample data, stop the server, drop the `shems_app` database and run `npm start`.

The fixture is synthetic. Do not upload actual passwords, private DB configuration, or generated node_modules/dist directories.
