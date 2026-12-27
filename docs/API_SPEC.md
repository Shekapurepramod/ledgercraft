# REST API Specification — LedgerCraft Optional Reference Backend

> Note: The GitHub Pages deployment runs 100% client-side using **IndexedDB**. This specification documents the companion zero-dependency REST server in [`server/server.mjs`](../server/server.mjs) and normalized relational DDL in [`server/schema.sql`](../server/schema.sql).

Base URL (local): `http://localhost:4000`

## Authentication / Role Header
Requests specify workspace role via `X-Workspace-Role` (`admin` | `accountant` | `auditor`). In production deployments, replace this header with verified JWT / OAuth 2.0 session claims issued by an identity provider.

## Endpoints

### `GET /api/health`
Returns server liveness and current transaction count.
- **200 OK**: `{ "status": "ok", "service": "ledgercraft-api", "records": 0 }`

### `GET /api/transactions`
Lists all stored transactions.
- **Allowed roles**: `admin`, `accountant`, `auditor`
- **200 OK**: `{ "items": [ ...TransactionRecord ] }`

### `POST /api/transactions`
Creates a transaction with SHA-256 fingerprint deduplication and appends a chained audit block.
- **Allowed roles**: `admin`, `accountant`
- **Request Body**:
```json
{
  "date": "2026-12-26",
  "merchant": "AWS India Cloud Services",
  "description": "December production hosting",
  "amount": 11420.50,
  "type": "expense",
  "category": "Cloud & SaaS",
  "channel": "CARD",
  "gstEligible": true,
  "gstRate": 18
}
```
- **201 Created**: Transaction object with computed `id` and 24-hex `fingerprint`.
- **400 Bad Request**: Missing/invalid `date`, `merchant`, or non-positive `amount`.
- **403 Forbidden**: Caller role is `auditor`.
- **409 Conflict**: Duplicate SHA-256 transaction fingerprint already exists.

### `DELETE /api/transactions/:id`
Removes a transaction record and appends a `TXN_DELETE` audit log entry.
- **Allowed roles**: `admin` only
- **200 OK**: `{ "deleted": "<id>" }`
- **403 Forbidden**: Caller role is not `admin`.
- **404 Not Found**: Record does not exist.

### `GET /api/audit`
Returns the ordered sequence of SHA-256 hash-chained audit entries.
- **Allowed roles**: `admin`, `accountant`, `auditor`
- **200 OK**: `{ "items": [ ...AuditLogEntry ] }`
