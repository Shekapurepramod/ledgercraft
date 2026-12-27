# LedgerCraft — Complete Project Guide Report (with Live Screenshots)

**Course:** MCA Semester IV — `IPW681FP: Internship/Project Work (FP/OJT)` (Pattern 2024)  
**University:** Savitribai Phule Pune University (SPPU) · **Credits:** 12 · **Marks:** 450  
**Specialization:** Development (Web/Mobile Applications, ETL)  
**Live App (GitHub Pages):** https://shekapurepramod.github.io/ledgercraft/  
**GitHub Repository:** https://github.com/Shekapurepramod/ledgercraft  
**Commit:** `f37ffbc` (app code tested on `6bb22b2`) · **Verification:** Vitest `15/15` · Playwright 10× `120/120` · Selenium 10× `120/120`

---

## 1. What You Can Do With LedgerCraft

**LedgerCraft** is a **100% browser-based, privacy-first financial ledger, ETL data workbench, analytics platform, and cryptographic audit tool** designed for Indian individuals, freelancers, and MSMEs. Unlike cloud bookkeeping platforms, **no bank statement or transaction ever leaves your device** — everything runs locally using **IndexedDB** and the **Web Crypto API**.

### Practical Use Cases
| User Type | What They Can Do With LedgerCraft |
| :--- | :--- |
| **Freelancers & Consultants** | Import messy UPI / NEFT / IMPS CSV bank exports, clean narrations automatically, separate income vs. business expenses, estimate Output GST vs. Input Tax Credit (ITC), and track 90-day cashflow runway. |
| **MSME / Small Studio Owners** | Monitor monthly category spending guardrails, get instant Z-score outlier alerts on sudden AWS/ad-spend spikes, detect recurring vendor subscriptions (18–40 day cycles), and export formula-safe CSV reports for accountants. |
| **Accountants & External Auditors** | Switch into the **Accountant** role (record/edit/ETL, no delete) or read-only **External Auditor** role (inspect + verify SHA-256 audit hash chain + export safely) without risking accidental edits or deletions. |
| **MCA / College Viva Presentation** | Demonstrate a complete **Development (Web/ETL)** system live in the browser: dirty CSV cleaning, duplicate SHA-256 detection, invalid date/`NaN` quarantine, tamper-evident hash chain verification, AES-256-GCM encryption, responsive mobile UI, and built-in SPPU documentation. |

---

## 2. Live Visual Tour & Option-by-Option Manual ("Which Option for Which Work")

All 13 screenshots below were captured live at 1.5× DPI directly from https://shekapurepramod.github.io/ledgercraft/.

### 2.1 Global Sidebar & Workspace Controls (Always Visible)
| Control | Element ID | What It Does |
| :--- | :--- | :--- |
| **Overview** | `#nav-overview` | Opens main KPI, cashflow bar chart, category share, recent activity & anomaly alert view. Red badge (`3`) shows active anomaly alert count. |
| **Transactions** | `#nav-transactions` | Opens the searchable, filterable, paginated full CRUD ledger with safe CSV/JSON exports. |
| **ETL Pipeline** | `#nav-etl` | Opens the 4-stage CSV/JSON ingestion workbench (Extract → Map → Validate/Dedupe → Load). |
| **Budgets & Forecast** | `#nav-budgets` | Opens monthly budget guardrails, recurring commitment detector & 90-day cashflow runway chart. |
| **Security & Audit** | `#nav-security` | Opens performance diagnostics, RBAC matrix, SHA-256 hash chain verifier, AES-256-GCM vault & demo reset. |
| **Project Report** | `#nav-docs` | Opens the built-in SPPU `IPW681FP` report hub (rubric mapping, architecture, test matrix & 15-week progress sheet). |
| **Demo RBAC Role** | `#role-switcher` | Switches active workspace role between `Owner / Admin`, `Accountant`, and `External Auditor`, updating permissions immediately and logging a `ROLE_SWITCH` audit block. |
| **Storage Status Pill** | `.storage-pill` | Live indicator showing active DB backend (`IndexedDB`) and exact local record count (`87 rows local`, updating live to `103` after ETL import). |

---

### 2.2 Financial Overview (`/#/overview`)

![Financial Overview live screenshot](./screenshots/01_overview_desktop.png)

**Which option is for which work:**
- **`Import CSV / JSON` button** (top-right): Jumps straight to the ETL Pipeline Studio (disabled for read-only `Auditor` role).
- **`+ New Transaction` button** (top-right): Opens the Record New Transaction modal for manual single-entry recording.
- **4 KPI Cards**:
  1. **Total Inflow**: Sum of all `income` credits (`₹13,21,500`, 12 credits in seed dataset).
  2. **Total Outflow**: Sum of all `expense` debits (`₹7,65,423`, 75 debits).
  3. **Net Cashflow**: `Inflow − Outflow` (`₹5,56,077`) with savings/profit margin (`42.1% margin`).
  4. **Est. Net GST Payable**: Inclusive `Output GST − Input Tax Credit (ITC)` (`₹1,41,928`).
- **Monthly Cashflow Trend chart**: Grouped Recharts bar chart comparing monthly inflows (teal) vs. operating outflows (slate) across `Jul 2026`–`Dec 2026`, with hover tooltips formatted in INR.
- **Top Expense Categories**: Ranked horizontal progress bars showing spend total and percentage share of cumulative outflows.
- **Recent Ledger Activity**: Latest 6 transactions with `View all →` shortcut to the full Transactions table.
- **Anomaly Detection Panel**: Flags transactions whose spend spikes abnormally above their category mean using Z-score statistics (e.g., AWS `₹30,600`, `z = 2.97`, 276% above baseline; IndiGo `₹7,420`, `z = 2.45`; Meta Ads `₹25,000`, `z = 2.23`).

---

### 2.3 Transactions Ledger & Manual Entry Modal (`/#/transactions`)

![Transactions Ledger live screenshot](./screenshots/02_transactions_ledger.png)

![Record New Transaction Modal with Auto Categorize](./screenshots/03_add_transaction_modal.png)

**Which option is for which work:**
- **Search bar (`#txn-search`)**: Instant substring filtering across merchant, description, category, source filename, and ISO date.
- **Type dropdown**: Filter `All types`, `Income`, or `Expense`.
- **Category dropdown**: Filter any of the 13 categories (`Revenue`, `Salary`, `Cloud & SaaS`, `Utilities`, `Food & Dining`, etc.).
- **Channel dropdown**: Filter by payment rail (`UPI`, `NEFT`, `IMPS`, `CARD`, `BANK`, `CASH`).
- **GST eligible checkbox**: Show only GST-eligible transactions (for tax/ITC review).
- **`Safe CSV` button**: Exports the *currently filtered* rows with **CWE-1236 formula-injection protection** (prefixes cells starting with `=`, `+`, `-`, `@`, `\t`, `\r` with `'`).
- **`JSON` button**: Exports filtered rows as formatted JSON.
- **`+ Add Entry` button**: Opens the modal shown above.
- **Pencil (Edit) / Trash (Delete) row icons**: Gated by RBAC — `Accountant` can edit but cannot delete; `Auditor` can neither edit nor delete.
- **Inside the Transaction Modal**:
  - **`Auto` button**: Calls [`classifyTransaction()`](../src/engine/categorizer.ts#L218) on `merchant + description` and auto-fills **Category**, **GST eligible checkbox**, and **GST rate** (e.g., typing *AWS India Cloud Services* selects `Cloud & SaaS` + `18% GST`).
  - **Inline validation**: Blocks blank merchants, missing dates, or non-positive amounts before committing to IndexedDB.

---

### 2.4 Four-Stage ETL Pipeline Studio (`/#/etl`)

This is the centerpiece **ETL** feature directly implementing the **Development (Web/Mobile Applications, ETL)** specialization.

#### Stage 1 — Extract
![ETL Pipeline Step 1 Extract](./screenshots/04_etl_step1_extract.png)

- **Drag-and-drop / File picker**: Accepts `.csv` and `.json` files directly in browser memory (zero server upload).
- **Raw Paste Box (`#etl-raw-paste`) + `Parse Pasted Data`**: Paste bank statement snippets directly for quick testing.
- **`Load Sample CSV` (`messy_upi_statement.csv`)**: 1-click bundled fixture with 19 messy rows — `DD/MM/YYYY` dates, dual `Debit`/`Credit` columns, duplicate UPI row, invalid date (`99/99/2026`), and missing amount.
- **`Load Sample JSON` (`sme_card_batch.json`)**: 1-click bundled fixture with 6 corporate card JSON objects including 1 corrupted `NaN` row.

#### Stage 2 — Map & Transform
![ETL Pipeline Step 2 Schema Mapping](./screenshots/05_etl_step2_mapping.png)

- **8 Schema Dropdowns + Optional Credit Column**: Automatically pre-mapped by regex heuristics (`autoMapColumns()`). Users can override any mapping (supports both **dual Debit/Credit columns** *and* **single signed amount columns**).
- **Raw 5-Row Preview Table**: Sanity-check extracted columns before transformation.
- **`Transform & Validate` button**: Runs date normalization, INR cleaning, merchant cleanup, auto-categorization, schema validation, and SHA-256 deduplication.

#### Stage 3 — Validate & Deduplicate
![ETL Pipeline Step 3 Validate and Dedupe](./screenshots/06_etl_step3_validation.png)

- **4 Summary KPI Cards**:
  - `Ready to Load`: **16** unique, valid normalized rows.
  - `Duplicates Skipped`: **1** duplicate Zomato entry caught via SHA-256 fingerprint match.
  - `Quarantined Errors`: **2** malformed rows safely blocked (missing amount row `12` & invalid date `99/99/2026` row `13`).
  - `Pipeline Speed`: Real `performance.now()` timing (**3.4ms**, **5,588 rows/sec**).
- **Filter Chips (`All`, `Valid`, `Duplicate`, `Error`)**: Inspect only valid records, duplicates, or error explanations.
- **Category (Confidence %)**: Displays auto-assigned category and confidence score (e.g., `Cloud & SaaS (97%)`, `Revenue (99%)`, `Utilities (97%)`).
- **SHA-256 Fingerprint Chips**: Truncated canonical row hash preventing duplicate imports across batches.
- **`Back to Map` / `Load 16 Valid Rows`**: Adjust mappings or commit *only* valid non-duplicate rows atomically.

#### Stage 4 — Load Complete & Job Execution History
![ETL Pipeline Step 4 Committed](./screenshots/07_etl_step4_committed.png)

- Displays final commit confirmation with loaded/duplicate/error counts and updates local IndexedDB pill from **87 → 103 rows local**.
- Logs every run permanently inside **ETL Job Execution History** (filename, format, total, loaded, dupes, errors, latency, status).
- **`Run Another Import` / `New Pipeline Run`**: Resets the stepper cleanly for another CSV or JSON batch.

---

### 2.5 Budgets & Cashflow Forecast (`/#/budgets`)

![Budgets and Cashflow Forecast live screenshot](./screenshots/08_budgets_forecast.png)

**Which option is for which work:**
- **Month Selector (top-right)**: Switch evaluated month (e.g., `Dec 2026`, `Nov 2026`, etc.) to inspect historical vs. current budget utilization.
- **Cumulative Cashflow Runway Chart**: Actual balance (solid) + **3-month weighted forecast** extending to `Mar 2027` using a linearly weighted moving average over the most recent 4 months.
- **Category Budget Guardrail Cards**: Shows spent vs. limit, remaining/over amount, and color-coded state badge (`ok` teal, `warning` amber at threshold, `exceeded` crimson at ≥100%).
- **`Edit` button on any Budget Card**: Switches inline to limit (`₹`) and alert threshold (`50–100%`) inputs with `Save` / `Cancel`, writing updates to IndexedDB + appending a `BUDGET_UPDATE` audit block.
- **Detected Recurring Commitments Table**: Automatically detects vendors billing on regular **18–40 day cycles** (e.g., Payroll `31d`, Awfis Rent `31d`, AWS `28d`, Airtel Fiber `27d`, Notion `26d`), computes **Next Expected Date**, and totals monthly fixed commitment (`~₹1,16,509 / mo`).

---

### 2.6 Security, RBAC & Audit Trail (`/#/security`)

![Security, RBAC and Verified Audit Trail](./screenshots/09_security_audit_verified.png)

![Tamper Simulation Alert Banner](./screenshots/10_security_tamper_caught.png)

**Which option is for which work:**
- **Performance & Diagnostics Strip (4 KPI Cards)**: Live `Storage Backend` (`IndexedDB` + KB payload size), `Initial DB Query` latency, `Last ETL Latency`, and reactive `SHA-256 Verify Time` (`0.2ms` across 3 blocks).
- **`Verify Hash Chain` button**: Recomputes every SHA-256 digest and `prevHash` pointer from genesis block (`00000000...`). Shows green **`Audit Chain Verified`** banner when intact.
- **`Simulate Tamper Check` button**: Clones the latest audit log in memory, mutates its summary text *(without corrupting real IndexedDB data)*, and runs the verifier — proving instantly that unauthorized tampering triggers a red **`Integrity Failure at Sequence #N`** banner!
- **AES-256-GCM Encrypted Backup Vault**:
  - **Passphrase input**: Minimum 6 characters (never stored or sent anywhere).
  - **`Export Encrypted Vault`**: Downloads `.enc.json` archive encrypted with PBKDF2-SHA256 (120,000 iterations) + AES-256-GCM (random 16B salt + 12B IV).
  - **`Restore from Vault`**: Decrypts & restores a valid `.enc.json` snapshot (Admin only; wrong passphrase safely rejected).
- **RBAC Permission Matrix**: Visual truth table comparing all 9 capabilities across `admin`, `accountant`, and `auditor`, highlighting the active role.
- **`Reset Demo Data` button**: Clears all 4 IndexedDB stores and reseeds a fresh 6-month synthetic dataset (Admin only).

---

### 2.7 SPPU Project Documentation Hub (`/#/docs`)

![SPPU Project Documentation Hub](./screenshots/11_sppu_report_hub.png)

4 interactive tabs built right inside the live app for faculty/examiner review:
1. **`Evaluation Mapping`**: Maps LedgerCraft directly to SPPU's `15% / 30% / 15% / 15% / 25%` rubric.
2. **`Architecture & DB`**: Displays layered architecture diagram and repository `/docs` file guide.
3. **`Testing Matrix`**: Summarizes Vitest/RTL suites (`etlPipeline`, `security`, `analytics`, `App`).
4. **`15-Week Progress Sheet`**: Exact SPPU Week 1–15 milestone tracking table.

---

### 2.8 Responsive Mobile Layout (`390×844`)

| Overview on Mobile (`390×844`) | Slide-Out Navigation Drawer |
| :---: | :---: |
| ![Mobile Overview](./screenshots/12_mobile_overview.png) | ![Mobile Drawer](./screenshots/13_mobile_drawer.png) |

Below `960px`, the fixed sidebar converts cleanly into a sticky mobile topbar (`LedgerCraft`, hamburger toggle, active role pill) and smooth slide-out navigation drawer with zero horizontal overflow (`scrollWidth <= innerWidth`).

---

## 3. How Each Function Works Under the Hood

### 3.1 ETL Pipeline Engine — [`src/engine/etlPipeline.ts`](../src/engine/etlPipeline.ts)
| Function | Line | How It Works |
| :--- | :---: | :--- |
| [`parseCsv(content)`](../src/engine/etlPipeline.ts#L24) | L24 | Character-by-character **RFC-4180 state machine** tracking `inQuotes` so commas inside `"AWS India, Mumbai"`, escaped `""` quotes, UTF-8 BOM (`\uFEFF`), and both `CRLF`/`LF` line endings parse safely without regex corruption. |
| [`parseJsonDataset(content)`](../src/engine/etlPipeline.ts#L93) | L93 | Accepts either a top-level JSON array or `{ transactions: [...] }`, flattens keys into a union header list, and normalizes all field values into trimmed strings for uniform transformation. |
| [`detectDataset(filename, content)`](../src/engine/etlPipeline.ts#L119) | L119 | Routes to JSON or CSV parser based on `.json` extension or leading `[` / `{`. |
| [`autoMapColumns(headers)`](../src/engine/etlPipeline.ts#L127) | L127 | Runs ordered regex patterns to automatically match `date`, `merchant`, `description`, `amount` / `debit`, `creditColumn`, `type`, `channel`, `category`, and `gstEligible`. |
| [`normalizeDate(raw)`](../src/engine/etlPipeline.ts#L152) | L152 | Parses `YYYY-MM-DD`, `DD/MM/YYYY`, `DD-MM-YYYY`, and JS date strings into canonical ISO `YYYY-MM-DD`, delegating strict calendar verification to `validateCalendarDate()`. |
| [`validateCalendarDate(y, m, d)`](../src/engine/etlPipeline.ts#L181) | L181 | Constructs a UTC `Date` and confirms `year/month/day` did not silently overflow (catching invalid dates like `31/02/2026` and `99/99/2026`). |
| [`normalizeAmount(raw)`](../src/engine/etlPipeline.ts#L196) | L196 | Strips `₹`, `$`, commas, and whitespace; converts to finite `number` (rejects `NaN`, `Infinity`, empty strings). |
| [`normalizeMerchant(raw)`](../src/engine/etlPipeline.ts#L204) | L204 | Strips banking rail prefixes (`UPI/`, `NEFT/`, `IMPS/`, `POS/`, `CARD/`) and trailing order IDs (`/ORDER-89412`), then title-cases words while preserving acronyms (`AWS`, `HPCL`, `MSEDCL`, `GST`). |
| [`normalizeChannel(raw, ctx)`](../src/engine/etlPipeline.ts#L224) | L224 | Infers payment rail (`UPI`, `NEFT`, `IMPS`, `CARD`, `CASH`, fallback `BANK`) from both channel column and narration text. |
| [`runEtlPreview(options)`](../src/engine/etlPipeline.ts#L242) | L242 | Executes the full pipeline row-by-row: validates date & amount (supporting dual Debit/Credit *or* signed column), cleans merchant, classifies category + GST hint, computes SHA-256 fingerprint, flags **intra-batch** and **database** duplicates, quarantines errors, and calculates `durationMs` + `throughputRowsPerSec` via `performance.now()`. |

---

### 3.2 Merchant Auto-Categorizer — [`src/engine/categorizer.ts`](../src/engine/categorizer.ts)
| Symbol | Line | How It Works |
| :--- | :---: | :--- |
| [`ALL_CATEGORIES`](../src/engine/categorizer.ts#L3) | L3 | Canonical list of 13 supported ledger categories. |
| [`classifyTransaction(text, type, hint)`](../src/engine/categorizer.ts#L218) | L218 | (1) If the CSV/JSON supplies a valid `hint`, returns it at `0.99` confidence. (2) For `income`, distinguishes `Salary` vs. `Revenue` (`0.88`). (3) For `expense`, sums weighted keyword scores across 12 rule groups (e.g., `aws`/`vercel` = 3, `zomato`/`swiggy` = 3, `msedcl` = 3), capping confidence at `min(0.97, 0.52 + bestScore × 0.14)` and returning matching GST eligibility & default slab (`0%`, `5%`, `12%`, `18%`). |

---

### 3.3 Analytics, Anomaly Detection & Forecasting — [`src/engine/analytics.ts`](../src/engine/analytics.ts)
| Function | Line | Formula / Algorithm |
| :--- | :---: | :--- |
| [`formatINR(amount, decimals)`](../src/engine/analytics.ts#L14) | L14 | Uses `Intl.NumberFormat('en-IN')` for authentic Indian digit grouping (`₹13,21,500`). |
| [`computeKpis(txns)`](../src/engine/analytics.ts#L33) | L33 | Sums inflows, outflows, net cashflow, savings margin (`net / income × 100`), and **tax-inclusive GST**: $\text{GST} = \frac{\text{Amount} \times r}{100 + r}$, yielding $\text{Net GST Payable} = \text{Output GST} - \text{Input Tax Credit}$. |
| [`buildMonthlyCashflow(txns)`](../src/engine/analytics.ts#L67) | L67 | Buckets entries by `YYYY-MM`, sorts chronologically, returns `{ income, expense, net }`. |
| [`buildCategoryBreakdown(txns)`](../src/engine/analytics.ts#L89) | L89 | Aggregates expenses per category with `sharePct` sorted descending. |
| [`detectAnomalies(txns, zThreshold)`](../src/engine/analytics.ts#L120) | L120 | Groups expenses by category (requires `≥ 3` entries & `σ ≥ ₹50`). Computes mean $\mu$, population std dev $\sigma$, and $z = \frac{x - \mu}{\sigma}$. Flags spikes where $z \ge 1.75$ and $x > 1.65\mu$ (`medium` if `< 2.2`, `high` if `≥ 2.2`). |
| [`detectRecurringExpenses(txns)`](../src/engine/analytics.ts#L165) | L165 | Groups expenses by normalized merchant (`≥ 2` occurrences), computes average interval in days, selects regular cycles (`18–40` days), and predicts `nextExpectedDate`. |
| [`buildCashflowForecast(monthly, 3)`](../src/engine/analytics.ts#L215) | L215 | **Linearly Weighted Moving Average** over the latest 4 months (weights `1, 2, 3, 4` favoring recent months) with mild trend drift (`+1.5%`/mo inflow, `+0.8%`/mo outflow) to project cumulative net balance 90 days ahead. |
| [`evaluateBudgets(budgets, txns, month)`](../src/engine/analytics.ts#L281) | L281 | Computes spent, remaining, utilization `%`, and state (`ok`, `warning` at `alertThresholdPct`, `exceeded` at `≥ 100%`). |

---

### 3.4 Cryptography, RBAC & Export Security — [`src/engine/security.ts`](../src/engine/security.ts)
| Symbol / Function | Line | How It Works |
| :--- | :---: | :--- |
| [`ROLE_PERMISSIONS`](../src/engine/security.ts#L13) | L13 | Defines least-privilege boolean matrix for `admin`, `accountant`, and `auditor` across 9 capabilities. |
| [`sha256Hex(input)`](../src/engine/security.ts#L81) | L81 | Uses native Web Crypto `crypto.subtle.digest('SHA-256', ...)` returning lowercase hex string. |
| [`computeTransactionFingerprint()`](../src/engine/security.ts#L87) | L87 | Canonicalizes `date | merchant | amount.toFixed(2) | type | channel`, hashes with SHA-256, and slices 24 hex chars (96-bit collision-resistant dedupe key). |
| [`computeAuditHash()`](../src/engine/security.ts#L105) & [`createAuditEntry()`](../src/engine/security.ts#L119) | L105 | Links each block to `prevHash` (`GENESIS_HASH = 64 zeros` for `#1`): `SHA-256(sequence || timestamp || actorRole || action || entityType || entityId || summary || prevHash)`. |
| [`verifyAuditChain(entries)`](../src/engine/security.ts#L153) | L153 | Walks sorted blocks verifying (1) contiguous sequence numbers, (2) exact `prevHash` chain link, and (3) recomputed payload digest. Reports exact sequence number and reason on any mismatch. |
| [`sanitizeCsvCell(val)`](../src/engine/security.ts#L204) & [`exportTransactionsToCsv()`](../src/engine/security.ts#L215) | L204 | Mitigates **CWE-1236 (CSV Formula Injection)**: strips newlines, prefixes values beginning with `=`, `+`, `-`, `@`, `\t`, `\r` with `'`, and applies RFC-4180 double-quote escaping. |
| [`deriveAesKey()`](../src/engine/security.ts#L269), [`encryptVault()`](../src/engine/security.ts#L286), [`decryptVault()`](../src/engine/security.ts#L312) | L269 | Derives a 256-bit `AES-GCM` key from user passphrase via `PBKDF2-SHA256` (`120,000` iterations, random 16-byte salt), encrypts full JSON snapshot with random 12-byte IV, and verifies ciphertext authentication tag on decrypt. |

---

### 3.5 Persistence Layer, State Store & Reference Backend
- **[`src/db/indexedDb.ts`](../src/db/indexedDb.ts)**: Browser-native **IndexedDB** NoSQL database (`ledgercraft_nosql_v1`, v1) with 4 object stores (`transactions` indexed by `by_date`, `by_category`, `by_fingerprint`; `budgets` unique on `by_category`; `etl_jobs`; `audit_logs` unique on `by_sequence`), transactional `putBatch()` commits, and seamless in-memory fallback for headless jsdom tests.
- **[`src/db/seedData.ts`](../src/db/seedData.ts)**: Generates **87 realistic synthetic Indian/Pune transactions** spanning `Jul–Dec 2026` (clients, rent, payroll, cloud, utilities, ads, food, travel) including intentional Dec AWS & Oct Meta Ads spikes to demonstrate anomaly detection out of the box.
- **[`src/hooks/useLedgerStore.ts`](../src/hooks/useLedgerStore.ts)**: Centralized React hook orchestrating IndexedDB reads/writes, RBAC permission guards, chained audit appends, ETL batch commits, encrypted vault export/restore, demo reset, toast notifications (capped to 1 non-blocking top-center banner), and `performanceSnapshot` telemetry.
- **[`server/schema.sql`](../server/schema.sql)** & **[`server/server.mjs`](../server/server.mjs)**: Companion relational blueprint (PostgreSQL/SQLite DDL with `workspaces`, `users`, `etl_jobs`, `transactions`, `budgets`, `audit_logs` tables, FK constraints, unique dedupe constraint) and zero-dependency Node.js 22 REST API (`GET /api/health`, `GET/POST /api/transactions`, `DELETE /api/transactions/:id`, `GET /api/audit`) enforcing RBAC header checks (`403`), duplicate detection (`409`), and SHA-256 audit chaining.

---

## 4. Complete PDF Guideline & Resource Traceability Matrix

| PDF Page & Section | Requirement / Resource from PDF | How Applied in LedgerCraft | Status |
| :--- | :--- | :--- | :---: |
| **p.1 Course Metadata** | SPPU MCA Sem IV `IPW681FP` (3–4 Months, 12 Credits, 450 Marks) | Structured scope, report header, progress sheet & built-in Docs Hub (`/#/docs`) | **PASS** |
| **p.1 CO1 (Apply)** | Implement solutions using programming skills, methods & tools | React 18, strict TS, Vite 6, IndexedDB, Web Crypto, Recharts, Vitest, Playwright, Selenium | **PASS** |
| **p.1 CO2 (Analyze)** | Planning, requirements, design, implementation, testing & docs | Complete SRS, ERD, Mermaid architecture, 8-chapter report, test matrix & API spec | **PASS** |
| **p.1 CO3 (Evaluate)** | Assess & troubleshoot complex problems | Resolved 403 fixture fetch via bundled samples, caught & fixed 3 toast-overlap bugs via Selenium 10× | **PASS** |
| **p.1 CO4 (Create)** | Communicate project goals, methods & results visually | Live GitHub Pages app, Recharts graphs, Mermaid diagrams, 13 live screenshots | **PASS** |
| **p.1 CO5 (Design)** | Innovate original software solution meeting constraints | Zero-upload privacy-first browser ETL solving real Indian UPI/MSME statement consolidation | **PASS** |
| **p.2 Guideline 1** | Industry trend & academic relevance | FinTech ETL + local privacy + cryptographic auditability + statistical anomaly detection | **PASS** |
| **p.2 Guideline 2** | Follow SDLC; include diagrams, **screenshots**, references | All 4 stages + GitHub Actions CI/CD + Mermaid diagrams + **13 live screenshots** + references | **PASS** |
| **p.2 Guideline 3** | Rubric: Innovation 15%, Complexity 30%, Security 15%, Perf 15%, Docs 25% | Fully mapped with verifiable evidence across source code, tests & live deployment | **PASS** |
| **p.2 Guideline 4** | Timeline & Milestones (Weeks 1–15) | [`docs/PROGRESS_SHEET.md`](../docs/PROGRESS_SHEET.md) following exact Week 1–2 → 13–15 table | **PASS** |
| **p.2 Guideline 5** | Plagiarism Policy (<10%) | 100% original codebase & docs (college requires official Turnitin/DrillBit PDF) | **PASS / User Action** |
| **p.2–3 Guidelines 6–10** | Presentations, structured docs, visuals, ethics, teamwork | Live demo + built-in Docs Hub + synthetic PII-free data (add team names if group) | **PASS / User Action** |
| **p.8 Tech Stack** | Frameworks like **React**, Angular, or Flutter | React `18.3.1` + TypeScript `5.7.2` + Vite `6.4.6` | **PASS** |
| **p.8 Database** | Implement **SQL or NoSQL** databases | **Both**: IndexedDB (NoSQL) live + PostgreSQL/SQLite DDL (`server/schema.sql`) | **PASS** |
| **p.8 ETL** | Development (Web/Mobile Applications, **ETL**) | Full 4-stage interactive CSV/JSON ETL pipeline studio | **PASS** |
| **p.8 Testing** | Unit, Integration & User Acceptance Testing (UAT) | Vitest/RTL (`15/15`) + Playwright 10× (`120/120`) + Selenium 10× (`120/120`) | **PASS** |
| **p.8 Report Index** | Chapters 1–8 exact index | Implemented in [`docs/PROJECT_REPORT.md`](../docs/PROJECT_REPORT.md) | **PASS** |

---

## 5. Verification Summary & Viva Quick-Reference Q&A

### Verified Test Results
- **TypeScript (`tsc --noEmit`)**: `0` errors (`strict: true`).
- **Vitest + React Testing Library (`npm test`)**: **4/4 suites, 15/15 tests passing** (unit, crypto, integration & UAT).
- **Playwright 10× (live GitHub Pages)**: **10/10 runs — 120/120 checks passed (`100.0%`)** in `48.72s`.
- **Selenium 10× (live GitHub Pages)**: **10/10 runs — 120/120 checks passed (`100.0%`)** in `119.87s`.
- **GitHub Actions CI/CD**: Automated `typecheck → test → build → deploy-pages` on every push to `main`.

### Ready-to-Speak Viva Defense Q&A
1. **Why IndexedDB instead of only `localStorage`?**  
   *`localStorage` is synchronous, string-only, and capped at ~5 MB. IndexedDB is asynchronous, supports structured objects, secondary indexes (`by_date`, `by_category`, `by_fingerprint`), ACID transactions for batch ETL commits, and holds hundreds of MB.*
2. **How do you guarantee no duplicate transactions are imported if a user uploads the same bank statement twice?**  
   *Every row generates a canonical 24-hex SHA-256 fingerprint (`date|merchant|amount|type|channel`). The ETL engine checks both an in-batch `Set` and IndexedDB's existing fingerprints, skipping matches before commit.*
3. **How does the app prevent tampering in the audit trail?**  
   *Each audit entry hashes its payload together with the previous entry's SHA-256 hash (hash chaining, similar to a lightweight Merkle/blockchain log). Clicking **Verify Hash Chain** recomputes every digest; clicking **Simulate Tamper Check** mutates a cloned copy and proves any edit or sequence gap is caught immediately.*
4. **Why is there no login screen blocking the app?**  
   *Because the app is 100% local-first with synthetic demo data and zero backend authentication server, a demo RBAC role switcher (`admin`, `accountant`, `auditor`) lets examiners test least-privilege authorization immediately without fake hardcoded passwords. The optional Node/SQL blueprint (`server/`) shows where real JWT/OAuth claims plug in for multi-user cloud deployments.*
5. **What is CWE-1236 and how do you stop it?**  
   *CSV Formula Injection occurs when exported values start with `=`, `+`, `-`, or `@` and execute as formulas inside Excel/Sheets. `sanitizeCsvCell()` prefixes those characters with `'` and quotes cells safely per RFC-4180.*
6. **How does the anomaly detector work without calling an external AI API?**  
   *It uses deterministic **Z-score statistics** ($z = (x - \mu)/\sigma$) per expense category across historical entries, flagging outliers with $z \ge 1.75$ and spend $> 1.65\times$ baseline. It works offline, instantaneously, and explains the exact percentage above baseline.*
