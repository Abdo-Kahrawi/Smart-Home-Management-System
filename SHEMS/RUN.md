# Run SHEMS with PostgreSQL

See [README.md](README.md) for the full setup.

1. Keep the existing validated `shems` database; only initialize it if missing.
2. Copy `.env.example.db` to `.env` and enter your local PostgreSQL password.
3. Run `npm ci`, then `npm start`.
4. Open http://127.0.0.1:4000 and use **Database queries**.

The dashboard remains a local demo; the Database Queries page is connected to PostgreSQL. Only predefined read queries are exposed.
