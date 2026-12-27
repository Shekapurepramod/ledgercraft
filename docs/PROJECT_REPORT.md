# LedgerCraft — Privacy-First Financial Ledger, Multi-Stage ETL & Audit Platform

**Project Report**  
Submitted in partial fulfillment of the requirements for the award of the degree of  
**Master of Computer Applications (MCA) — Semester IV (Pattern 2024)**  
**Course Code:** `IPW681FP` — Internship/Project Work (FP/OJT) · **Credits:** 12 · **Marks:** 450  
**University:** Savitribai Phule Pune University (SPPU)  
**Specialization:** Development (Web/Mobile Applications, ETL)

---

## Table of Contents (SPPU Development Specialization Index)

- **Chapter 1:** Introduction (1.1 Problem Statement, 1.2 Objectives, 1.3 Scope)
- **Chapter 2:** Design (2.1 System Architecture, 2.2 Database Design)
- **Chapter 3:** Implementation (3.1 Frontend Development, 3.2 Backend Development & ETL Engine, 3.3 Integration & Security)
- **Chapter 4:** Testing (4.1 Test Cases, 4.2 Results)
- **Chapter 5:** Conclusion (5.1 Summary, 5.2 Future Enhancements)
- **Chapter 6:** References
- **Chapter 7:** Appendices (Setup, Rubric Mapping, Ethics & Originality Declaration)
- **Chapter 8:** Annexure — Progress Sheet (15-Week SPPU Milestone Plan)

---

## Chapter 1: Introduction

### 1.1 Problem Statement
Indian micro, small, and medium enterprises (MSMEs), freelancers, and professionals frequently receive bank, UPI, NEFT, IMPS, and corporate card statements in inconsistent CSV and JSON formats across multiple institutions. Existing cloud bookkeeping tools often require uploading sensitive financial statements to third-party servers, creating privacy and compliance concerns, while raw spreadsheets lack automated schema mapping, duplicate prevention, GST estimation, anomaly detection, and tamper-evident audit logging.

### 1.2 Objectives
1. Design and build a **privacy-first, responsive React + TypeScript web application** capable of running 100% client-side on static hosting (GitHub Pages) with zero mandatory server uploads.
2. Implement a **multi-stage ETL (Extract, Transform, Validate, Load) pipeline** handling RFC-4180 CSV and JSON files, dual Debit/Credit columns, date/currency normalization, automatic merchant categorization, error quarantine, and **SHA-256 fingerprint deduplication**.
3. Persist data reliably using **browser-native IndexedDB (NoSQL)** with secondary indexes and transactional batch writes, complemented by a **normalized relational SQL DDL schema and optional Node.js REST API**.
4. Integrate practical analytics including **KPI tracking, GST Output vs. Input Tax Credit (ITC) estimation, Z-score statistical anomaly detection, recurring commitment detection, and 90-day weighted runway forecasting**.
5. Enforce security and performance controls: **RBAC role gating, SHA-256 hash-chained tamper-evident audit trail, AES-256-GCM encrypted backup vault, CWE-1236 CSV formula-injection neutralization, CSP headers, and runtime performance profiling**.
6. Validate correctness via automated **Unit, Integration, and User Acceptance Tests (UAT)** executed inside CI/CD before deployment.

### 1.3 Scope
- **In Scope:** Personal/MSME ledger CRUD, multi-stage CSV/JSON ETL workbench, synthetic 6-month Indian INR baseline dataset, GST summary estimates, category budgets, recurring expense detection, statistical outlier alerts, RBAC workspace demo roles (`admin`, `accountant`, `auditor`), encrypted local backup/restore, SHA-256 audit verification, reference SQL DDL (`server/schema.sql`), reference REST API (`server/server.mjs`), and GitHub Pages deployment.
- **Out of Scope (Phase 1):** Direct live bank scraping / Account Aggregator OAuth integrations, real-money payment initiation, or multi-tenant cloud identity federation.

---

## Chapter 2: Design

### 2.1 System Architecture

```mermaid
flowchart TD
    A["Raw CSV / JSON Statements"] --> B["ETL Pipeline Engine\n(Extract -> Map -> Transform -> Validate)"]
    B --> C["Deterministic Classifier\n(Category + Confidence + GST Hint)"]
    C --> D["SHA-256 Deduplicator\n(Canonical Row Fingerprint)"]
    D --> E[("IndexedDB NoSQL Engine\ntransactions | budgets | etl_jobs | audit_logs")]
    E --> F["Analytics & Forecasting Engine\nKPIs, GST, Z-Score Anomalies, Runway"]
    E --> G["Security & Audit Engine\nRBAC, SHA-256 Chain, AES-256-GCM Vault"]
    F --> H["React 18 + TypeScript UI\n(Responsive Views + Recharts)"]
    G --> H
    E -. Optional Sync Blueprint .-> I["Node.js Reference REST API\n(server/server.mjs + schema.sql)"]
```

The system separates **presentation** (`src/components/*`), **domain state orchestration** (`src/hooks/useLedgerStore.ts`), **pure computational engines** (`src/engine/*`), and **persistence adapters** (`src/db/indexedDb.ts`). Keeping engines pure and side-effect free enables fast deterministic unit testing in Vitest without browser dependencies.

### 2.2 Database Design

#### Entity-Relationship Diagram (Relational Blueprint — `server/schema.sql`)

```mermaid
erDiagram
    WORKSPACES ||--o{ USERS : contains
    WORKSPACES ||--o{ TRANSACTIONS : owns
    WORKSPACES ||--o{ BUDGETS : enforces
    WORKSPACES ||--o{ ETL_JOBS : executes
    WORKSPACES ||--o{ AUDIT_LOGS : records
    ETL_JOBS ||--o{ TRANSACTIONS : imports

    TRANSACTIONS {
        varchar id PK
        date txn_date
        varchar merchant
        numeric amount
        varchar txn_type
        varchar category
        varchar channel
        boolean gst_eligible
        int gst_rate
        char fingerprint UK
    }
    BUDGETS {
        varchar id PK
        varchar category UK
        numeric monthly_limit
        int alert_threshold_pct
    }
    ETL_JOBS {
        varchar id PK
        varchar filename
        varchar format
        int loaded_rows
        int duplicate_rows
        int error_rows
        numeric duration_ms
    }
    AUDIT_LOGS {
        varchar id PK
        int sequence_no UK
        varchar actor_role
        varchar action
        char prev_hash
        char entry_hash
    }
```

#### Browser-Native IndexedDB Object Stores (NoSQL Implementation)

| Object Store | Key Path | Secondary Indexes | Purpose |
| :--- | :--- | :--- | :--- |
| `transactions` | `id` | `by_date`, `by_category`, `by_fingerprint` | Stores normalized income/expense ledger entries |
| `budgets` | `id` | `by_category` (unique) | Monthly spending caps and alert thresholds |
| `etl_jobs` | `id` | — | Execution telemetry and audit metrics per batch import |
| `audit_logs` | `id` | `by_sequence` (unique) | Ordered SHA-256 hash-chained tamper-evident event log |

---

## Chapter 3: Implementation

### 3.1 Frontend Development
- **Framework:** React 18.3 with strict TypeScript (`strict: true`, `noUnusedLocals: true`, `noUnusedParameters: true`).
- **Styling:** Custom Vanilla CSS design token system (`src/styles/tokens.css`, `global.css`, `components.css`) implementing an editorial-light precision fintech aesthetic with **Plus Jakarta Sans**, **JetBrains Mono** tabular figures, accessible focus rings, and responsive breakpoints (`960px` slide-out navigation drawer, `720px` stacked forms/grids).
- **Routing:** Hash-based routing (`#/overview`, `#/transactions`, `#/etl`, `#/budgets`, `#/security`, `#/docs`) guaranteeing zero HTTP 404 errors on GitHub Pages refreshes or deep links.
- **Visualization:** Interactive responsive **Recharts** bar and area charts for monthly cashflow trends and 90-day runway projections.

### 3.2 Backend Development & ETL Engine
- **4-Stage Client ETL (`src/engine/etlPipeline.ts`):**
  1. **Extract:** RFC-4180 aware CSV parser (handles quoted commas, escaped quotes, UTF-8 BOM, CRLF/LF) and JSON dataset parser.
  2. **Map & Transform:** Auto-detects dual Debit/Credit columns or single signed amount columns; normalizes `DD/MM/YYYY` and `YYYY-MM-DD` dates, rejects impossible calendar dates (`31/02/2026`), strips currency symbols, and cleans UPI/POS prefixes.
  3. **Classify & Validate:** Assigns categories with confidence scores and GST hints via deterministic weighted keyword rules (`src/engine/categorizer.ts`); quarantines invalid rows with field-level diagnostics; detects duplicates within both the current batch and IndexedDB using SHA-256 row fingerprints.
  4. **Load:** Commits valid rows in a single transactional IndexedDB write, logging latency (`performance.now()`) and throughput (`rows/sec`).
- **Optional SQL & REST Reference Server (`server/`):** Zero-dependency Node.js 22 HTTP API exposing `/api/health`, `/api/transactions` (`GET`, `POST`, `DELETE`), and `/api/audit` (`GET`) with RBAC header checks, duplicate conflict responses (`409`), and hash-chained audit logs.

### 3.3 Integration & Security
- **RBAC Enforcement:** Three workspace demo roles (`admin`, `accountant`, `auditor`) enforced consistently across UI actions and store mutations.
- **Tamper-Evident Audit Chain (`src/engine/security.ts`):** Each audit record hashes `sequence || timestamp || actorRole || action || entityType || entityId || summary || prevHash` using Web Crypto `SHA-256`. A live verifier detects both mutated payloads and deleted sequence gaps, accompanied by a non-destructive tamper simulation control.
- **Encrypted Backup Vault:** Uses `PBKDF2-SHA256` (120,000 iterations, random 16-byte salt) to derive an `AES-256-GCM` key (random 12-byte IV) for portable encrypted JSON snapshots.
- **Defense-in-Depth:** Content Security Policy (CSP) meta tag in `index.html`, zero `dangerouslySetInnerHTML` usage, strict numeric/date validation, and **CWE-1236 CSV formula-injection neutralization** on exports (prefixing leading `=`, `+`, `-`, `@`, `\t`, `\r` with `'`).
- **Performance Optimization:** Manual Rollup chunk splitting (`react-core`, `charts`, `icons`), memoized selectors, paginated tables (`12` rows/page), and live diagnostic telemetry inside the Security & Audit view.

---

## Chapter 4: Testing

### 4.1 Test Cases
Detailed test cases across **Unit**, **Integration**, and **User Acceptance Testing (UAT)** layers are maintained in [`docs/TEST_MATRIX.md`](./TEST_MATRIX.md). Test suites reside in `src/__tests__/`:
- `etlPipeline.test.ts` (6 tests — CSV/JSON parsing, date/currency/merchant normalization, auto-mapping, dedupe & quarantine)
- `security.test.ts` (4 tests — SHA-256 hash chain tamper & gap detection, CSV formula injection guard, AES-256-GCM round-trip, RBAC matrix)
- `analytics.test.ts` (4 tests — KPI/GST math, Z-score anomaly detection, recurring interval detection & forecasting, budget thresholds)
- `App.test.tsx` (1 end-to-end UAT suite — seed boot, navigation across views, Auditor RBAC lockout, audit chain verification, SPPU hub)

### 4.2 Results
Executed via `npm run typecheck && npm test && npm run build`:
- **TypeScript Strict Check:** `0` errors
- **Vitest + RTL Suite:** All 4 test files passed (**15 / 15 tests passing**)
- **Production Bundle (`vite build`):** Clean relative-path static output in `dist/` ready for GitHub Pages.

---

## Chapter 5: Conclusion

### 5.1 Summary
LedgerCraft demonstrates a complete, cohesive, privacy-first web application and ETL workbench aligned with the Savitribai Phule Pune University MCA Semester IV (`IPW681FP`) curriculum. By combining structured SDLC execution, dual NoSQL/SQL database engineering, real statistical analytics, browser-native cryptography, automated testing, and CI/CD deployment to GitHub Pages, the project delivers an original, immediately usable portfolio artifact.

### 5.2 Future Enhancements
1. **Web Worker Offloading:** Process >50,000-row bank statements on a background thread with streaming progress bars.
2. **Optional Cloud Sync Mode:** Connect the frontend to a hosted PostgreSQL instance via `server/schema.sql` with OAuth 2.0 / Passkey authentication.
3. **PDF Bank Statement Extraction:** Integrate client-side PDF text table parsing for direct PDF statement ingestion.
4. **GSTR-1 / GSTR-3B Export Templates:** Export structured tax-ready summary sheets for Indian MSME filings.
5. **PWA Offline Installation:** Add a Service Worker and Web App Manifest for installable desktop/mobile usage.

---

## Chapter 6: References
1. Savitribai Phule Pune University (SPPU), *Curriculum for MCA, Semester I to IV (Pattern 2024)*, IPW681FP Guidelines.
2. MDN Web Docs — *IndexedDB API* and *Web Crypto API (SubtleCrypto: SHA-256, PBKDF2, AES-GCM)*.
3. React Official Documentation — *React 18 Hooks, Concurrent Rendering & Accessibility*.
4. RFC 4180 — *Common Format and MIME Type for Comma-Separated Values (CSV) Files*.
5. OWASP Foundation — *CSV Injection (Formula Injection) Prevention* and *CWE-1236*.
6. Recharts Documentation — *Composable Charting Library Built on React Components*.
7. Vitest & Testing Library Documentation — *Unit, Integration, and User-Centric Testing*.

---

## Chapter 7: Appendices

### 7.1 Local Setup Guide
```bash
npm install
npm run dev        # Development server
npm run typecheck  # Strict TypeScript check
npm test           # Run Vitest unit, integration & UAT suites
npm run build      # Production static bundle in dist/
node server/server.mjs  # Optional reference REST API on :4000
```

### 7.2 SPPU Evaluation Criteria Alignment

| Criterion | Weight | Project Evidence |
| :--- | :--- | :--- |
| Innovation & Problem Definition | 15% | Privacy-first Indian UPI/MSME CSV ETL workbench requiring zero server uploads |
| Implementation & Technical Complexity | 30% | React 18 + TS + 4-stage ETL + classifier + Z-score anomaly detector + forecast + IndexedDB + SQL DDL |
| Resource Utilization & Security | 15% | RBAC, SHA-256 hash chain, AES-256-GCM vault, CSP, CWE-1236 export guard, zero mandatory server cost |
| Performance & Optimization | 15% | Chunk splitting, memoized analytics, paginated tables, `performance.now()` profiling |
| Documentation & Presentation | 25% | 8-chapter report, ERD/architecture Mermaid diagrams, test matrix, progress sheet, live GitHub Pages |

### 7.3 Ethical Considerations & Originality Declaration
- **Originality / Plagiarism Policy Compliance:** All source code, design tokens, ETL engines, synthetic datasets, test suites, and documentation were authored originally for this project (< 10% similarity requirement respected).
- **Data Privacy & Ethics:** Zero real customer PII, bank credentials, or live account statements are included. Sample datasets (`seedData.ts`, `public/sample-data/*`) contain purely synthetic demonstration records.

---

## Chapter 8: Annexure — Progress Sheet
See [`docs/PROGRESS_SHEET.md`](./PROGRESS_SHEET.md) for the complete 15-week SPPU milestone tracking table and faculty sign-off sheet.
