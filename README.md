# LedgerCraft

**Privacy-First Personal & MSME Financial Ledger, Multi-Stage ETL Workbench, Anomaly Detector & Audit Trail Platform**

Built for **Savitribai Phule Pune University (SPPU) — MCA Semester IV (Pattern 2024)**  
Course: **`IPW681FP`: Internship/Project Work (FP/OJT)** · Credits: 12 · Marks: 450  
Specialization: **Development (Web/Mobile Applications, ETL)**

- **Live Demo (GitHub Pages):** https://shekapurepramod.github.io/ledgercraft/
- **Repository:** https://github.com/Shekapurepramod/ledgercraft
- **Full 8-Chapter Project Report:** [`docs/PROJECT_REPORT.md`](./docs/PROJECT_REPORT.md)

---

## Why LedgerCraft?

Small businesses, freelancers, and individuals across India receive messy bank, UPI, NEFT, IMPS, and corporate card statements in inconsistent CSV and JSON formats. Uploading sensitive financial records to third-party SaaS apps creates privacy risks, while spreadsheets lack automated cleaning, deduplication, GST estimation, anomaly alerts, and tamper-evident audit trails.

**LedgerCraft runs 100% locally in your browser** using **IndexedDB (NoSQL)** and the **Web Crypto API** — zero financial records ever leave your device.

## Key Features

- **4-Stage Client-Side ETL Pipeline (`/#/etl`)**
  - Drag-and-drop CSV/JSON uploads, raw paste mode, or 1-click synthetic dirty samples (`messy_upi_statement.csv`, `sme_card_batch.json`).
  - RFC-4180 aware CSV parser (quoted commas, escaped quotes, BOM, CRLF/LF).
  - Auto column mapper supporting dual **Debit / Credit** columns or single signed **Amount** columns.
  - Date normalization (`DD/MM/YYYY`, `YYYY-MM-DD`), strict calendar validation (rejects `31/02/2026`, `99/99/2026`), INR currency parsing, and UPI/POS merchant cleanup.
  - Deterministic weighted keyword categorizer with confidence score and GST suggestion.
  - **SHA-256 fingerprint deduplication** (both intra-batch and against IndexedDB) + error quarantine table with `rows/sec` throughput metrics.
- **Financial Overview & Analytics (`/#/overview`)**
  - Total Inflow, Total Outflow, Net Cashflow & Margin, and Estimated Net GST Payable (Output GST vs. Input Tax Credit).
  - Interactive 6-month cashflow trend chart (`Recharts`) and expense category distribution.
  - **Z-Score Statistical Anomaly Detection** flagging unusual category spending spikes.
- **Transactions Ledger (`/#/transactions`)**
  - Full CRUD (Add / Edit / Delete modal with auto-categorize helper), search, type/category/channel/GST filters, pagination, and **CWE-1236 formula-injection safe CSV / JSON export**.
- **Budgets & 90-Day Forecast (`/#/budgets`)**
  - Editable monthly category guardrails with warning/exceeded thresholds.
  - Automatic **Recurring Commitments Detector** (18–40 day billing cycles).
  - **Linearly Weighted Moving Average** 3-month cashflow runway projection.
- **Security, RBAC & Audit Trail (`/#/security`)**
  - Workspace **RBAC Role Switcher** (`Owner / Admin`, `Accountant`, `External Auditor`) enforcing least-privilege permissions across UI and data store.
  - **Tamper-Evident SHA-256 Hash-Chained Audit Log** with live integrity verifier and non-destructive tamper simulation.
  - **AES-256-GCM Encrypted Backup Vault** (`PBKDF2-SHA256`, 120,000 iterations, random salt & IV).
  - Live performance & IndexedDB storage diagnostics.
- **Built-In SPPU Documentation Hub (`/#/docs`)**
  - Evaluation rubric mapping, architecture overview, test matrix summary, and 15-week milestone tracker.
- **Optional Reference SQL & REST Backend (`server/`)**
  - Normalized PostgreSQL/SQLite DDL (`server/schema.sql`) and zero-dependency Node.js 22 HTTP API (`server/server.mjs`).

## Architecture Overview

```mermaid
flowchart LR
    A[CSV / JSON Exports] --> B[4-Stage ETL Engine]
    B --> C[Auto-Categorizer + GST Rules]
    C --> D[SHA-256 Deduplicator]
    D --> E[(IndexedDB NoSQL)]
    E --> F[Analytics & Z-Score Anomaly Engine]
    E --> G[RBAC + SHA-256 Chain + AES-256-GCM Vault]
    F --> H[React 18 + TypeScript UI]
    G --> H
    E -. Reference Blueprint .-> I[Node REST API + schema.sql]
```

## Documentation Index

| Document | Description |
| :--- | :--- |
| [`docs/PROJECT_REPORT.md`](./docs/PROJECT_REPORT.md) | Complete 8-chapter SPPU MCA Sem IV (`IPW681FP`) report |
| [`docs/TEST_MATRIX.md`](./docs/TEST_MATRIX.md) | Unit, Integration & User Acceptance Testing (UAT) cases |
| [`docs/API_SPEC.md`](./docs/API_SPEC.md) | REST API contract for the optional SQL backend |
| [`docs/PROGRESS_SHEET.md`](./docs/PROGRESS_SHEET.md) | 15-week SPPU milestone progress sheet & sign-off annexure |
| [`server/schema.sql`](./server/schema.sql) | Normalized PostgreSQL / SQLite relational schema |

## Quick Start

```bash
# Install dependencies
npm install

# Run development server
npm run dev

# Type-check, run automated tests (Vitest + RTL), and build production bundle
npm run typecheck
npm test
npm run build

# Optional: start reference REST backend on http://localhost:4000
node server/server.mjs
```

## SPPU Evaluation Criteria Alignment

| Criterion | Weight | Coverage |
| :--- | :---: | :--- |
| Innovation & Problem Definition | 15% | Privacy-first Indian UPI/MSME CSV ETL workbench |
| Implementation & Technical Complexity | 30% | React 18, TS, 4-stage ETL, classifier, anomaly detector, forecast, IndexedDB + SQL DDL |
| Resource Utilization & Security | 15% | RBAC, SHA-256 audit chain, AES-256-GCM vault, CSP, CWE-1236 guard |
| Performance & Optimization | 15% | Vite manual chunking, memoized analytics, pagination, live profiling |
| Documentation & Presentation | 25% | 8-chapter report, ERD/architecture diagrams, tests, CI/CD, GitHub Pages |

## License & Originality

All code, styles, synthetic datasets, tests, and documentation were originally created for academic submission under SPPU MCA Semester IV (`IPW681FP`). No real customer or banking PII is included.
