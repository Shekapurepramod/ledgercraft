# Running the Optional Reference SQL & REST Backend

The live LedgerCraft application on GitHub Pages runs offline-first in the browser using **IndexedDB**. To demonstrate server-side persistence and normalized relational modeling for SPPU MCA Semester IV Chapter 2.2 (*Database Design*) and Chapter 3.2 (*Backend Development*), this folder includes:

- **`schema.sql`**: Normalized PostgreSQL / SQLite DDL (`workspaces`, `users`, `etl_jobs`, `transactions`, `budgets`, `audit_logs`) with foreign keys, check constraints, unique deduplication indexes, and query indexes.
- **`server.mjs`**: Zero-dependency Node.js 22 HTTP API server implementing REST CRUD, RBAC enforcement, SHA-256 duplicate prevention, and hash-chained audit logging.

## Start Locally

```bash
node server/server.mjs
```

Verify health:

```bash
curl http://localhost:4000/api/health
```

Apply `schema.sql` to PostgreSQL or SQLite:

```bash
psql "$DATABASE_URL" -f server/schema.sql
# or
sqlite3 ledgercraft.db < server/schema.sql
```
