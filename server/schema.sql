-- LedgerCraft Normalized Relational Database Schema (PostgreSQL / SQLite Compatible)
-- Specialization: SPPU MCA Semester IV (IPW681FP) - Development (Web/Mobile Applications, ETL)
-- Note: The GitHub Pages web app operates offline-first via IndexedDB mirroring these exact entities.

CREATE TABLE workspaces (
    id              VARCHAR(64) PRIMARY KEY,
    name            VARCHAR(120) NOT NULL,
    currency_code   CHAR(3) NOT NULL DEFAULT 'INR',
    created_at      TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE users (
    id              VARCHAR(64) PRIMARY KEY,
    workspace_id    VARCHAR(64) NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
    email           VARCHAR(160) NOT NULL UNIQUE,
    display_name    VARCHAR(100) NOT NULL,
    role            VARCHAR(20) NOT NULL CHECK (role IN ('admin', 'accountant', 'auditor')),
    password_hash   VARCHAR(255) NOT NULL,
    created_at      TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE etl_jobs (
    id                      VARCHAR(64) PRIMARY KEY,
    workspace_id            VARCHAR(64) NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
    filename                VARCHAR(255) NOT NULL,
    format                  VARCHAR(10) NOT NULL CHECK (format IN ('csv', 'json')),
    total_rows              INTEGER NOT NULL CHECK (total_rows >= 0),
    loaded_rows             INTEGER NOT NULL CHECK (loaded_rows >= 0),
    duplicate_rows          INTEGER NOT NULL CHECK (duplicate_rows >= 0),
    error_rows              INTEGER NOT NULL CHECK (error_rows >= 0),
    duration_ms             NUMERIC(10, 2) NOT NULL,
    throughput_rows_per_sec INTEGER NOT NULL,
    status                  VARCHAR(20) NOT NULL CHECK (status IN ('completed', 'partial', 'failed')),
    executed_by             VARCHAR(20) NOT NULL,
    created_at              TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE transactions (
    id              VARCHAR(64) PRIMARY KEY,
    workspace_id    VARCHAR(64) NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
    etl_job_id      VARCHAR(64) NULL REFERENCES etl_jobs(id) ON DELETE SET NULL,
    txn_date        DATE NOT NULL,
    merchant        VARCHAR(160) NOT NULL,
    description     TEXT NOT NULL,
    amount          NUMERIC(14, 2) NOT NULL CHECK (amount > 0),
    txn_type        VARCHAR(10) NOT NULL CHECK (txn_type IN ('income', 'expense')),
    category        VARCHAR(60) NOT NULL,
    channel         VARCHAR(16) NOT NULL CHECK (channel IN ('UPI', 'NEFT', 'IMPS', 'CARD', 'CASH', 'BANK')),
    gst_eligible    BOOLEAN NOT NULL DEFAULT FALSE,
    gst_rate        INTEGER NOT NULL DEFAULT 0 CHECK (gst_rate IN (0, 5, 12, 18, 28)),
    source          VARCHAR(255) NOT NULL DEFAULT 'manual',
    fingerprint     CHAR(24) NOT NULL,
    confidence      NUMERIC(4, 2) NULL,
    created_at      TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at      TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_workspace_fingerprint UNIQUE (workspace_id, fingerprint)
);

CREATE INDEX idx_transactions_date ON transactions (workspace_id, txn_date DESC);
CREATE INDEX idx_transactions_category ON transactions (workspace_id, category);

CREATE TABLE budgets (
    id                  VARCHAR(64) PRIMARY KEY,
    workspace_id        VARCHAR(64) NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
    category            VARCHAR(60) NOT NULL,
    monthly_limit       NUMERIC(14, 2) NOT NULL CHECK (monthly_limit >= 0),
    alert_threshold_pct INTEGER NOT NULL DEFAULT 80 CHECK (alert_threshold_pct BETWEEN 50 AND 100),
    updated_at          TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_workspace_budget_category UNIQUE (workspace_id, category)
);

CREATE TABLE audit_logs (
    id              VARCHAR(64) PRIMARY KEY,
    workspace_id    VARCHAR(64) NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
    sequence_no     INTEGER NOT NULL,
    actor_role      VARCHAR(20) NOT NULL,
    action          VARCHAR(40) NOT NULL,
    entity_type     VARCHAR(40) NOT NULL,
    entity_id       VARCHAR(64) NOT NULL,
    summary         TEXT NOT NULL,
    prev_hash       CHAR(64) NOT NULL,
    entry_hash      CHAR(64) NOT NULL,
    created_at      TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_workspace_sequence UNIQUE (workspace_id, sequence_no)
);
