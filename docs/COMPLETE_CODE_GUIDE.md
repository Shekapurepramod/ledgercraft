# LedgerCraft — Complete Coding Structure, Concept Logic & Micro-Annotated Source Guide

**Purpose:** A single, exhaustive study & reference document explaining **how the entire LedgerCraft codebase is organized**, **the exact logic behind every concept**, and **micro-level inline comments explaining WHY each code block and key line exists**.  
**Live App:** https://shekapurepramod.github.io/ledgercraft/  
**Repository:** https://github.com/Shekapurepramod/ledgercraft  
**Stack:** React `18.3.1` · TypeScript `5.7.2` · Vite `6.4.6` · IndexedDB (NoSQL) · Web Crypto API · Recharts · Vanilla CSS · Node.js 22 · SQL DDL · Vitest · Playwright · Selenium

---

## Part 1: Whole Coding Structure (Directory & File Map)

LedgerCraft follows a **strict layered separation of concerns**: *UI Components* never talk directly to IndexedDB or run crypto math; *Pure Engines* contain zero React code so they are fast and 100% unit-testable; *Types* enforce compile-time contracts across every layer.

```text
ledgercraft/
├── .github/workflows/
│   └── deploy.yml                  (56 L)   CI/CD: npm ci -> typecheck -> test -> build -> GitHub Pages deploy
├── index.html                      (32 L)   HTML entry, CSP security header, SEO meta, SVG data-URI favicon, fonts
├── package.json                    (33 L)   Scripts (dev/build/typecheck/test) & dependencies
├── tsconfig.json                   (21 L)   Strict TypeScript compiler rules (no unused vars, strict nulls)
├── vite.config.ts                  (34 L)   Vite relative base ('./'), manual chunk splitting, Vitest jsdom config
├── public/
│   ├── 404.html                    (13 L)   GitHub Pages SPA fallback redirecting unknown paths to #/
│   └── sample-data/                         Downloadable raw demo CSV & JSON fixtures
├── src/
│   ├── main.tsx                    (12 L)   Bootstrap: imports ordered CSS tokens/global/components & mounts <App />
│   ├── App.tsx                     (195 L)  Root shell: hash router, layout shell, modal state & single toast host
│   ├── testSetup.ts                (1 L)    Loads @testing-library/jest-dom matchers for Vitest
│   ├── types/
│   │   └── domain.ts               (207 L)  Single source of truth for all TypeScript types & interfaces
│   ├── styles/
│   │   ├── tokens.css              (60 L)   Design tokens (CSS custom properties: colors, fonts, radii, shadows)
│   │   ├── global.css              (403 L)  CSS reset, app shell, sidebar, mobile drawer, top-center toast styles
│   │   └── components.css          (714 L)  Reusable cards, KPIs, buttons, tables, forms, ETL stepper, modals, tabs
│   ├── db/
│   │   ├── indexedDb.ts            (150 L)  Browser-native NoSQL engine (4 stores, indexes, ACID batches, test fallback)
│   │   ├── seedData.ts             (332 L)  Generates 87 synthetic Indian/Pune 6-mo transactions + anomaly spikes
│   │   └── sampleFixtures.ts       (75 L)   Inlined offline-safe CSV & JSON sample strings (zero fetch failures)
│   ├── engine/                              PURE business-logic engines (zero React imports!)
│   │   ├── etlPipeline.ts          (420 L)  RFC-4180 CSV & JSON parsers, auto-mapper, normalizers, validator, dedupe
│   │   ├── categorizer.ts          (281 L)  Deterministic weighted keyword merchant classifier + GST slab hints
│   │   ├── analytics.ts            (305 L)  INR formatter, KPIs, GST math, Z-score anomalies, recurring, forecast
│   │   └── security.ts             (340 L)  RBAC matrix, SHA-256 chain, CWE-1236 CSV guard, PBKDF2 + AES-256-GCM
│   ├── hooks/
│   │   └── useLedgerStore.ts       (489 L)  Centralized React state store connecting UI <-> IndexedDB <-> Audit
│   ├── components/
│   │   ├── Sidebar.tsx             (138 L)  Nav rail, anomaly badge, RBAC demo role switcher, IndexedDB pill
│   │   ├── OverviewView.tsx        (315 L)  KPIs, monthly Recharts bar chart, category share, recent rows, anomalies
│   │   ├── TransactionsView.tsx    (330 L)  Search, multi-facet filters, GST filter, pagination, safe exports
│   │   ├── TransactionModal.tsx    (272 L)  Create/Edit dialog with Auto-categorize button & inline validation
│   │   ├── EtlStudioView.tsx       (646 L)  Interactive 4-stage ETL workbench + Job Execution History table
│   │   ├── BudgetsView.tsx         (304 L)  90-day area forecast, inline budget editor, recurring detector table
│   │   ├── SecurityAuditView.tsx   (409 L)  Diagnostics, hash-chain verifier, tamper test, AES vault, RBAC matrix
│   │   └── DocsReportView.tsx      (268 L)  Built-in SPPU IPW681FP report hub (4 tabs)
│   └── __tests__/
│       ├── etlPipeline.test.ts     (107 L)  Unit + integration tests for CSV/JSON parsing, cleaning & dedupe
│       ├── security.test.ts        (110 L)  Unit + crypto tests for SHA-256 chain, CWE-1236, AES-GCM & RBAC
│       ├── analytics.test.ts       (94 L)   Unit tests for GST, Z-score anomalies, recurring & forecasting
│       └── App.test.tsx            (48 L)   UAT component test: boot, navigation, Auditor lockout, audit check
├── server/                                  Optional companion SQL + REST API blueprint
│   ├── schema.sql                  (85 L)   Normalized PostgreSQL/SQLite DDL (6 tables, FKs, CHECKs, UNIQUEs)
│   └── server.mjs                  (132 L)  Zero-dependency Node 22 HTTP API with RBAC, 409 dedupe, audit chain
├── tests/e2e/
│   ├── test_playwright_10x.py      (305 L)  10 iterations x 12 cases = 120 Playwright live checks
│   ├── test_selenium_10x.py        (315 L)  10 iterations x 12 cases = 120 Selenium live checks
│   ├── capture_guide_screenshots.py(121 L)  Captures 13 1.5x retina live screenshots from GitHub Pages
│   └── build_pdfs.py               (431 L)  Generates styled A4 PDFs with cover page & embedded screenshots
└── docs/                                    Academic reports, matrices, QA reports & screenshots
```

### Runtime Data Flow Architecture
1. **User Action** (e.g., clicking `Load 16 Valid Rows` in `EtlStudioView.tsx` or submitting `TransactionModal.tsx`)
2. **Store Guard** (`useLedgerStore.ts` checks `permissions[capability]`; rejects unauthorized roles immediately)
3. **Pure Engine Computation** (`etlPipeline.ts` / `categorizer.ts` / `security.ts` transform, fingerprint, and validate)
4. **Atomic Persistence** (`indexedDb.ts` writes inside a `readwrite` transaction via `putBatch()` or `putRecord()`)
5. **Cryptographic Audit Append** (`appendAudit()` hashes the event + previous block's SHA-256 digest and stores it)
6. **Reactive UI Re-render** (React state updates -> memoized `analytics.ts` selectors recompute KPIs, charts, anomalies, budgets, and storage pill instantaneously)

---

## Part 2: Logic of Every Core Concept Used

| # | Concept | Why Chosen Over Alternatives | How It Works Logically |
| :-: | :--- | :--- | :--- |
| 1 | **Hash-Based SPA Routing (`#/route`)** | Static hosts like GitHub Pages return HTTP 404 on `/etl` reloads; hash fragments (`#/etl`) are never sent to the server. | `App.tsx` reads `window.location.hash` on boot and listens to `hashchange`, validating against `VALID_ROUTES`. |
| 2 | **Browser-Native IndexedDB (NoSQL)** | `localStorage` is synchronous, string-only, and ~5 MB max. IndexedDB is async, stores objects, supports indexes & ACID transactions. | Four object stores mirror the SQL schema; `putBatch()` writes an entire ETL import in **one atomic transaction**. |
| 3 | **In-Memory DB Fallback** | Node/jsdom unit test environments lack `window.indexedDB`. | `isIndexedDbAvailable()` switches transparently to a typed `Map` store so tests run identically with zero mocks. |
| 4 | **RFC-4180 CSV State Machine** | Naive `line.split(',')` breaks on `"AWS India, Mumbai"` and escaped quotes `""`. | Walks character-by-character tracking boolean `inQuotes`; only splits on `,` or `\n` when outside quotes. |
| 5 | **Strict UTC Calendar Validation** | `new Date('2026-02-31')` silently rolls over to March 3 in JavaScript! | Constructs `Date.UTC(y, m-1, d)` and checks that `getUTCFullYear/Month/Date` still equal the input integers. |
| 6 | **Deterministic Weighted Classifier** | External LLM APIs require keys, cost money, leak financial data, and fail offline. | Sums keyword weights per category rule (e.g., `aws=3`, `cloud=1.5`), returns confidence `[0.35–0.99]` + GST slab hint. |
| 7 | **SHA-256 Deduplication Fingerprint** | Re-uploading the same statement would double-count income/expenses. | Canonicalizes `date\|merchant\|amount\|type\|channel` -> SHA-256 -> 24 hex chars (96 bits). Checked in-batch AND vs. DB. |
| 8 | **Inclusive GST Calculation** | Bank/UPI debits already include GST inside the final paid amount (e.g., `₹11,800` = `₹10,000 + ₹1,800 GST`). | Uses `GST = (Amount × r) / (100 + r)` instead of wrong `Amount × r / 100`. Net payable = `Output − Input Credit`. |
| 9 | **Z-Score Anomaly Detection** | Fixed rupee thresholds fail (₹10,000 is normal for Rent, huge for Coffee). | Computes per-category mean `μ` and std dev `σ`, then `z = (x - μ) / σ`. Flags spikes where `z >= 1.75` and `x > 1.65μ`. |
| 10 | **Recurring Cycle Detection** | Fixed subscriptions are often hidden across messy statements. | Groups expenses by normalized merchant, averages inter-bill gaps in days, selects `18–40d` monthly cycles, predicts next date. |
| 11 | **Linearly Weighted Forecast** | Simple average treats stale 6-month-old months equally with last month. | Applies weights `[1, 2, 3, 4]` to the latest 4 months so recent growth drives the 90-day runway projection. |
| 12 | **SHA-256 Hash-Chained Audit Log** | Plain log rows can be silently edited or deleted. | Every entry hashes its payload + `prevHash`. Editing any row breaks its hash; deleting any row breaks sequence + next link. |
| 13 | **PBKDF2 + AES-256-GCM Vault** | Plain JSON backups expose sensitive financials if stolen. | `PBKDF2-SHA256` (120k iterations + random 16B salt) resists brute-force; `AES-256-GCM` provides confidentiality + tamper check. |
| 14 | **CWE-1236 CSV Injection Guard** | Merchants like `=CMD\|calc` execute malicious formulas when opened in Excel/Sheets. | `sanitizeCsvCell()` prefixes leading `= + - @ \t \r` with a single quote `'` so spreadsheets render them as harmless text. |
| 15 | **Least-Privilege RBAC Matrix** | Hardcoding `if (role === 'admin')` across 20 files invites security bugs. | Single declarative `ROLE_PERMISSIONS` table maps `admin`, `accountant`, and `auditor` to 9 explicit booleans. |
| 16 | **Manual Vite Chunk Splitting** | One giant JS bundle slows initial paint even before charts render. | Splits `charts` (Recharts/d3), `icons` (Lucide), `react-core`, and app code (`index`) for parallel caching. |

---

## Part 3: Micro-Commented Source Code Walkthrough ("Why Each Line Is Used")

Every snippet below is taken directly from the repository and annotated with **why** each micro-block exists.

---

### 3.1 Configuration, Security Headers & CI/CD

#### `index.html` — Security Policy, SEO & Zero-Request Favicon
```html
<!-- Defines UTF-8 so currency symbols like ₹ (U+20B9) render properly on every OS -->
<meta charset="UTF-8" />

<!-- Tells mobile browsers to match CSS pixels to device width instead of zooming out -->
<meta name="viewport" content="width=device-width, initial-scale=1.0" />

<!-- Content Security Policy (CSP): defense-in-depth against XSS and unauthorized data exfiltration.
     connect-src 'self' proves to browsers that NO financial data can ever be sent to external APIs. -->
<meta
  http-equiv="Content-Security-Policy"
  content="default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com data:; img-src 'self' data: blob:; connect-src 'self';"
/>

<!-- Inline SVG data-URI favicon: avoids extra HTTP request and never 404s on GitHub Pages subpaths -->
<link rel="icon" type="image/svg+xml" href="data:image/svg+xml,..." />

<!-- ES module entry point; Vite rewrites this into hashed production asset scripts during build -->
<script type="module" src="/src/main.tsx"></script>
```

#### `vite.config.ts` — Subpath Portability & Bundle Optimization
```ts
export default defineConfig({
  // Relative base './' makes asset URLs work on BOTH localhost AND /ledgercraft/ GitHub Pages subpath
  base: './',
  build: {
    // Disables public .map files so original TypeScript sources aren't exposed unnecessarily in prod
    sourcemap: false,
    // Manual Rollup chunking separates heavy third-party libraries so app updates don't bust library cache
    rollupOptions: {
      output: {
        manualChunks(id) {
          // Recharts + D3 (~379 KB) isolated because only Overview & Budgets need charting math
          if (id.includes('node_modules/recharts') || id.includes('node_modules/d3-')) return 'charts';
          // Lucide icons (~15 KB) isolated cleanly
          if (id.includes('node_modules/lucide-react')) return 'icons';
          // React runtime (~171 KB) changes rarely, maximizing browser cache hits
          if (id.includes('node_modules/react') || id.includes('node_modules/react-dom')) return 'react-core';
          return undefined; // Everything else stays inside the small app chunk (~106 KB)
        }
      }
    }
  },
  test: {
    globals: true,                // Allows describe/it/expect without repetitive imports
    environment: 'jsdom',         // Simulates browser DOM inside Node.js for React Testing Library
    setupFiles: './src/testSetup.ts',
    css: false                    // Skips CSS parsing during unit tests for faster CI execution
  }
});
```

#### `tsconfig.json` — Compiler Guardrails
```json
{
  "compilerOptions": {
    "target": "ES2022",                 // Enables modern private fields, Object.hasOwn, top-level syntax
    "lib": ["ES2022", "DOM", "DOM.Iterable"], // Includes IndexedDB, Web Crypto & iterable NodeList types
    "noEmit": true,                     // TypeScript only type-checks; Vite/esbuild handles fast transpilation
    "strict": true,                     // Enables strictNullChecks, noImplicitAny, etc. to catch bugs early
    "noUnusedLocals": true,             // Fails CI if dead variables are left behind
    "noUnusedParameters": true,         // Fails CI if function parameters are ignored accidentally
    "noFallthroughCasesInSwitch": true  // Prevents unintended switch fall-through bugs
  }
}
```

#### `.github/workflows/deploy.yml` — Automated Gate Before Deployment
```yaml
permissions:
  contents: read    # Least privilege: CI only reads source code
  pages: write      # Required solely to upload & publish GitHub Pages
  id-token: write   # Enables OIDC authentication for deploy-pages@v4 (no long-lived secrets needed)

concurrency:
  group: pages
  cancel-in-progress: false  # Prevents corrupting an active Pages deploy when two commits land close together

jobs:
  verify-and-build:
    steps:
      - run: npm ci             # Clean deterministic install matching package-lock.json exactly
      - run: npm run typecheck  # Gate 1: block deployment if any TS strict error exists
      - run: npm test           # Gate 2: block deployment if any Vitest/RTL test fails
      - run: npm run build      # Gate 3: build dist/ only after checks pass
  deploy:
    needs: verify-and-build     # Strictly sequential: broken code can never overwrite the live site
```

---

### 3.2 Entry Point & Root Shell

#### `src/main.tsx` — Ordered CSS Cascade
```ts
// Import order MATTERS in Vanilla CSS:
// 1. tokens.css defines :root CSS variables used by everything below
// 2. global.css applies resets, typography, shell layout, sidebar & toasts
// 3. components.css styles reusable UI primitives using those variables
import './styles/tokens.css';
import './styles/global.css';
import './styles/components.css';

// React StrictMode double-invokes effects in dev ONLY to expose missing cleanup bugs (like event listeners)
createRoot(document.getElementById('root')!).render(
  <StrictMode><App /></StrictMode>
);
```

#### `src/App.tsx` — Hash Router, Derived Anomalies & Top-Level Coordination
```ts
// Allowlist prevents arbitrary/malformed URL hashes from rendering blank screens
const VALID_ROUTES: AppRoute[] = ['overview', 'transactions', 'etl', 'budgets', 'security', 'docs'];

// Strips leading "#/" and falls back safely to 'overview' if hash is empty or unrecognized
function readRouteFromHash(): AppRoute {
  const cleaned = window.location.hash.replace(/^#\/?/, '').trim() as AppRoute;
  return VALID_ROUTES.includes(cleaned) ? cleaned : 'overview';
}

// Lazy initializer () => readRouteFromHash() runs only once on mount instead of every render
const [route, setRoute] = useState<AppRoute>(() => readRouteFromHash());

// Keeps React state synced when the user clicks browser Back/Forward buttons
useEffect(() => {
  const onHash = () => setRoute(readRouteFromHash());
  window.addEventListener('hashchange', onHash);
  return () => window.removeEventListener('hashchange', onHash); // Prevents memory leaks on unmount
}, []);

// Central navigation helper: updates state, URL hash, and resets scroll to top (fixes sticky scroll QA bug)
const navigate = (next: AppRoute) => {
  setRoute(next);
  window.location.hash = `#/${next}`;
  window.scrollTo({ top: 0, behavior: 'auto' });
};

// useMemo avoids recomputing Z-score statistics on unrelated UI clicks (like opening the mobile drawer)
const anomalies = useMemo(() => detectAnomalies(store.transactions), [store.transactions]);

// aria-live="polite" announces toast alerts to screen readers without interrupting their current reading
<div className="toast-stack" aria-live="polite" aria-atomic="true">
```

---

### 3.3 Domain Type Contracts (`src/types/domain.ts`)
- **Union Literal Types** (`TransactionType`, `PaymentChannel`, `Category`, `UserRole`, `AuditAction`, `AppRoute`): Restrict values to exact compile-time strings so typos like `'expens'` or `'ADMIM'` fail compilation immediately instead of causing silent runtime mismatches.
- **`RolePermissions` Interface**: Lists all 9 boolean capabilities explicitly so adding a new role forces TypeScript to verify every single permission is defined.
- **`TransactionRecord`**: Stores `amount` always as a **positive number** while `type` (`'income' | 'expense'`) carries sign — eliminates double-negation bugs across charts, GST, budgets, and exports. `fingerprint` stores the 24-char SHA-256 deduplication key.
- **`AuditLogEntry`**: Contains `sequence` (strictly monotonic), `prevHash`, and `hash` to form a tamper-evident linked chain.

---

### 3.4 Persistence Layer (`src/db/indexedDb.ts`)

```ts
// Versioned DB name + integer schema version triggers onupgradeneeded automatically when changed
const DB_NAME = 'ledgercraft_nosql_v1';
const DB_VERSION = 1;

// Mapped type guarantees a store name key always matches its exact TypeScript record type
interface StoreMap {
  transactions: TransactionRecord;
  budgets: BudgetLimit;
  etl_jobs: EtlJobRecord;
  audit_logs: AuditLogEntry;
}

// Singleton connection promise prevents opening duplicate IndexedDB connections on concurrent boot calls
let dbPromise: Promise<IDBDatabase> | null = null;

// Feature-detection helper enables seamless headless Node/jsdom unit testing via memoryFallback Maps
export function isIndexedDbAvailable(): boolean {
  return typeof globalThis.indexedDB !== 'undefined';
}

// Schema upgrade hook runs ONLY on first DB creation or version bump
req.onupgradeneeded = () => {
  const db = req.result;
  // Secondary indexes enable fast lookups/constraints mirroring SQL CREATE INDEX / UNIQUE
  const txnStore = db.createObjectStore('transactions', { keyPath: 'id' });
  txnStore.createIndex('by_date', 'date', { unique: false });
  txnStore.createIndex('by_category', 'category', { unique: false });
  txnStore.createIndex('by_fingerprint', 'fingerprint', { unique: false });

  // unique: true enforces one budget cap per category at the database engine level
  const bStore = db.createObjectStore('budgets', { keyPath: 'id' });
  bStore.createIndex('by_category', 'category', { unique: true });

  // unique: true on sequence prevents duplicate sequence numbers in the audit hash chain
  const aStore = db.createObjectStore('audit_logs', { keyPath: 'id' });
  aStore.createIndex('by_sequence', 'sequence', { unique: true });
};

// putBatch() commits ALL validated ETL rows inside a SINGLE readwrite transaction:
// either every row persists atomically, or none do if an error occurs (ACID atomicity).
export async function putBatch<K extends StoreName>(store: K, records: StoreMap[K][]): Promise<void> {
  if (records.length === 0) return; // Avoids starting an unnecessary empty transaction
  if (!isIndexedDbAvailable()) {
    records.forEach((r) => memoryFallback[store].set(r.id, r));
    return;
  }
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(store, 'readwrite');
    const os = tx.objectStore(store);
    records.forEach((r) => os.put(r)); // put() acts as upsert (insert or replace by keyPath)
    tx.oncomplete = () => resolve();    // Resolves only after disk flush completes
    tx.onerror = () => reject(tx.error ?? new Error(`Batch write failed on ${store}.`));
  });
}
```

---

### 3.5 Multi-Stage ETL Engine (`src/engine/etlPipeline.ts`)

#### A. RFC-4180 CSV State Machine (`parseCsv`, lines 24–91)
```ts
// Strips invisible UTF-8 Byte Order Mark (\uFEFF) that Excel adds to exported CSVs;
// otherwise the first header becomes "\uFEFFDate" and breaks auto-mapping!
const clean = content.replace(/^\uFEFF/, '').trim();

let inQuotes = false; // Tracks whether scanner is currently inside "..."
for (let i = 0; i < clean.length; i += 1) {
  const ch = clean[i];
  const next = clean[i + 1];

  if (inQuotes) {
    // RFC-4180 escaped quote inside a quoted field: "" represents one literal "
    if (ch === '"' && next === '"') {
      cell += '"';
      i += 1;             // Skip the second quote so we don't toggle inQuotes off
    } else if (ch === '"') {
      inQuotes = false;   // Closing quote exits quoted mode
    } else {
      cell += ch;         // Commas/newlines inside quotes are literal text, NOT separators
    }
  } else if (ch === '"') {
    inQuotes = true;      // Opening quote enters quoted mode
  } else if (ch === ',') {
    row.push(cell.trim()); // End of column cell
    cell = '';
  } else if (ch === '\r' && next === '\n') {
    row.push(cell.trim()); // Windows CRLF line ending closes row
    records.push(row);
    row = []; cell = '';
    i += 1;               // Skip the '\n' paired with '\r'
  } else if (ch === '\n' || ch === '\r') {
    row.push(cell.trim()); // Unix LF or legacy CR line ending
    records.push(row);
    row = []; cell = '';
  } else {
    cell += ch;
  }
}

// rowIndex starts at idx + 2 so error diagnostics match the 1-based line number users see in Excel
// (row 1 is the header row; first data row is row 2).
return { rowIndex: idx + 2, values };
```

#### B. Regex Column Auto-Mapper (`autoMapColumns`, lines 127–150)
```ts
// Helper tests candidate regexes in priority order against lowercase headers
const find = (patterns: RegExp[]): string => {
  for (const pattern of patterns) {
    const hit = headers.find((h) => pattern.test(h.toLowerCase()));
    if (hit) return hit;
  }
  return '';
};
// Detects dual-column Indian bank statements (Debit/Withdrawal vs. Credit/Deposit) separately
const debitCol = find([/^debit/, /withdrawal/, /dr_amt/]);
const creditCol = find([/^credit/, /deposit/, /cr_amt/]);
// Falls back to single signed amount column if no Debit column exists
amount: debitCol || find([/^amt/, /amount/, /value/, /total/]),
```

#### C. Strict Date, Amount & Merchant Normalizers (lines 152–232)
```ts
// Priority 1: ISO YYYY-MM-DD (unambiguous worldwide)
let m = value.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})$/);
// Priority 2: Indian DD/MM/YYYY standard (so 05/12/2026 means 5 Dec, NOT 12 May!)
m = value.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{4})$/);

// validateCalendarDate prevents JS Date rollover (e.g. 31/02/2026 -> 03 Mar 2026)
const dt = new Date(Date.UTC(year, month - 1, day));
if (dt.getUTCFullYear() !== year || dt.getUTCMonth() + 1 !== month || dt.getUTCDate() !== day) {
  return null; // Reject impossible calendar date cleanly
}

// Strips INR symbol ₹, $, commas (including Indian 1,25,400.50), and whitespace
const cleaned = raw.replace(/[₹$,\s]/g, '').trim();
const num = Number(cleaned);
if (!Number.isFinite(num)) return null; // Rejects NaN, Infinity, -Infinity

// Strips bank rail prefixes (UPI/, NEFT/, POS/) & trailing order IDs (/ORDER-89412)
// so "UPI/ZOMATO/ORDER-89412" and "UPI/ZOMATO/ORDER-999" group cleanly under "Zomato"!
const cleaned = raw
  .replace(/^(UPI|NEFT|IMPS|POS|CARD|ACH)\s*[/\-:]\s*/i, '')
  .replace(/[/\-_]+(ORDER|TXN|INV)?[-_]?\d+$/i, '')
  .replace(/\s+/g, ' ')
  .trim();
```

#### D. Transformation, Quarantine & Deduplication Loop (`runEtlPreview`, lines 242–420)
```ts
const start = performance.now();          // Sub-millisecond timer for real throughput telemetry
const seenInBatch = new Set<string>();    // Catches duplicates INSIDE the same uploaded CSV file

// Dual-column Debit/Credit logic: Credit sets type='income'; Debit sets type='expense'
if (options.creditColumn && (rawCredit !== '' || rawDebitOrAmt !== '')) { ... }
// Single-column logic: honors explicit Dr/Cr type column if mapped, else infers from numeric sign (+/-)
else if (rawDebitOrAmt !== '') { ... }

// Quarantine pattern: any row with severity === 'error' is skipped safely with field-level feedback
// rather than aborting the whole import or inserting corrupt NaN/invalid records into IndexedDB.
if (issues.some((i) => i.severity === 'error') || !isoDate || amount === null) {
  errorCount += 1;
  staged.push({ rowIndex: row.rowIndex, raw: row.values, status: 'error', issues });
  continue;
}

// Checks BOTH existing IndexedDB fingerprints AND fingerprints already seen in this batch
if (options.existingFingerprints.has(fingerprint) || seenInBatch.has(fingerprint)) {
  duplicateCount += 1;
  // Staged as 'duplicate' for preview transparency, NOT loaded on commit
} else {
  seenInBatch.add(fingerprint); // Remember so subsequent identical rows in the same file are flagged
  validCount += 1;
}

// Floor at 0.2ms prevents divide-by-zero Infinity rows/sec on tiny 1-row batches
const durationMs = Math.max(0.2, Number((performance.now() - start).toFixed(2)));
const throughputRowsPerSec = Math.round((options.rows.length / durationMs) * 1000);
```

---

### 3.6 Deterministic Categorizer (`src/engine/categorizer.ts`)
```ts
// 1. Trust explicit user/CSV category hint first -> highest confidence (0.99)
if (hint) { ... return { category: matched, confidence: 0.99, ... }; }

// 2. For income rows, split Salary/Payroll (0% GST) vs. Business Revenue (18% GST eligible)
if (type === 'income') { ... }

// 3. Weighted keyword scoring across 12 expense rule sets (skips 'Revenue' for expenses)
for (const rule of RULES) {
  if (rule.category === 'Revenue') continue;
  let score = 0;
  for (const kw of rule.keywords) {
    if (lower.includes(kw.term)) score += kw.weight; // Stronger brand tokens carry higher weight (e.g. 3 vs 1.5)
  }
  if (score > bestScore) { bestScore = score; bestRule = rule; }
}

// Linear confidence ramp capped at 0.97 so heuristic guesses never falsely claim 100% certainty
const confidence = Math.min(0.97, 0.52 + bestScore * 0.14);
```

---

### 3.7 Analytics, GST, Anomaly & Forecast Engine (`src/engine/analytics.ts`)

```ts
// Indian numbering formatter outputs ₹13,21,500 instead of US ₹1,321,500
return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', ... }).format(amount);

// Inclusive GST extraction: if paid amount already includes 18% GST, base = amt / 1.18,
// so GST component = (amt * rate) / (100 + rate) — NOT (amt * rate) / 100.
if (t.gstEligible && t.gstRate > 0) {
  gstOutput += (t.amount * t.gstRate) / (100 + t.gstRate); // Income credits
  gstInputCredit += (t.amount * t.gstRate) / (100 + t.gstRate); // Expense debits
}
// Savings margin floored at -100% to prevent unreadable -4000% UI badges on tiny income months
const savingsRatePct = totalIncome > 0 ? Math.max(-100, (netCashflow / totalIncome) * 100) : 0;

// Z-score Anomaly Detector guards:
if (items.length < 3) return; // Need >=3 samples for a meaningful statistical baseline
if (stdDev < 50) return;      // Prevents false alarms when variation is only a few rupees (e.g. ₹640 vs ₹650)
const z = (item.amount - mean) / stdDev;
// Dual condition (z >= 1.75 AND > 65% above mean) avoids flagging mild fluctuations in tight categories
if (z >= zThreshold && item.amount > mean * 1.65) {
  severity: z >= 2.2 ? 'high' : 'medium'
}

// Recurring Detector uses UTC timestamps to avoid Daylight Saving Time off-by-one-day bugs
const d1 = new Date(`${sorted[i - 1].date}T00:00:00Z`).getTime();
const days = Math.round((d2 - d1) / (1000 * 60 * 60 * 24));
if (avgInterval < 18 || avgInterval > 40) return; // Filters noise; keeps monthly-ish billing cycles

// Linearly Weighted Moving Average Forecast over latest 4 months:
const weights = historical.map((_, i) => i + 1); // [1, 2, 3, 4] -> most recent month counts 4x oldest
const weightSum = weights.reduce((s, w) => s + w, 0); // 10 for 4 months
const projIncome = Math.round(avgIncome * (1 + step * 0.015));  // Mild +1.5%/mo conservative growth
const projExpense = Math.round(avgExpense * (1 + step * 0.008)); // Mild +0.8%/mo inflation adjustment
```

---

### 3.8 Cryptography, Audit Chain, Vault & Export Safety (`src/engine/security.ts`)

```ts
// 64 zeros represent the cryptographic anchor ("genesis parent") for audit entry #1
export const GENESIS_HASH = '0'.repeat(64);

// Web Crypto operates on binary ArrayBuffer/Uint8Array, so toHex converts digest bytes to readable hex
function toHex(buffer: ArrayBuffer): string {
  return Array.from(new Uint8Array(buffer)).map((b) => b.toString(16).padStart(2, '0')).join('');
}

// Canonical string ensures whitespace/case variations produce the EXACT same dedupe hash
const canonical = [
  params.date.trim(),
  params.merchant.trim().toLowerCase().replace(/\s+/g, ' '),
  params.amount.toFixed(2),   // Normalizes 500 and 500.00 to identical "500.00"
  params.type.trim().toLowerCase(),
  params.channel.trim().toUpperCase()
].join('|');                  // Delimiter prevents concatenation collisions ("ab"+"c" vs "a"+"bc")
return (await sha256Hex(canonical)).slice(0, 24); // 24 hex chars = 96 bits of entropy

// verifyAuditChain checks THREE independent tamper vectors:
// 1. Sequence gap check catches deleted middle rows (#1, #3 -> expected #2!)
if (entry.sequence !== i + 1) return { valid: false, brokenAtSequence: entry.sequence, ... };
// 2. prevHash link check catches replaced/reordered blocks
if (entry.prevHash !== expectedPrev) return { valid: false, brokenAtSequence: entry.sequence, ... };
// 3. Recomputed payload digest catches ANY 1-character silent edit to summary, amount, or role
const { hash, ...rest } = entry;
if ((await computeAuditHash(rest)) !== hash) return { valid: false, ... };

// CWE-1236 CSV Formula-Injection Sanitizer:
export function sanitizeCsvCell(value: unknown): string {
  const trimmed = String(value ?? '').replace(/\r?\n/g, ' '); // Keeps 1 record per line
  const dangerous = /^[=+\-@\t\r]/.test(trimmed);             // Characters Excel evaluates as formulas
  const safe = dangerous ? `'${trimmed}` : trimmed;           // Leading ' forces literal text rendering
  return /[",]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe; // RFC-4180 quoting
}

// PBKDF2-SHA256 + AES-256-GCM Backup Vault:
const iterations = 120_000;                                        // Slows offline brute-force attacks
const salt = globalThis.crypto.getRandomValues(new Uint8Array(16));// Unique salt defeats rainbow tables
const iv = globalThis.crypto.getRandomValues(new Uint8Array(12));  // NIST-recommended 96-bit GCM nonce
// GCM mode provides authenticated encryption: even 1 flipped bit OR wrong passphrase throws on decrypt!
```

---

### 3.9 Centralized Store Hook (`src/hooks/useLedgerStore.ts`)
- **`useRef` for raw timings (`perfRef`)**: Stores `lastQueryMs` / `lastEtlMs` without causing extra renders on every timing update, while `chainResult` (React state) triggers immediate reactive display of `SHA-256 Verify Time`.
- **`let active = true` cancellation guard** in boot `useEffect` (line 103): Prevents React state updates if the component unmounts before the async IndexedDB read finishes (especially under `StrictMode`).
- **Toast cap (`setToasts([{ id, message, tone }])`, line 64)**: Replaces the previous toast with the newest message (instead of stacking 4 tall bars) — directly added after our **10× Selenium** test suite caught stacked toasts overlapping action buttons!
- **`existingFingerprints` via `useMemo` (line 444)**: Builds a `Set<string>` once per transaction-list change so ETL duplicate checks run in **$O(1)$ constant time** per row instead of scanning an array ($O(n)$).
- **Every mutating action** (`addTransaction`, `updateTransaction`, `deleteTransaction`, `commitEtlBatch`, `upsertBudget`, `restoreFromVault`, `resetDemoData`) follows the exact same safe pattern: **(1) RBAC check → (2) IndexedDB write → (3) React state update → (4) Chained SHA-256 audit log → (5) User toast**.

---

### 3.10 Styling System & Key UX Fix (`src/styles/global.css` & `tokens.css`)
- **`tokens.css`**: Defines CSS custom properties (`--brand: #0f766e`, `--bg-canvas: #f5f6f8`, `--ink-primary: #101828`, `--font-mono`, radii, shadows) in one file so retheming never requires hunting hex codes across CSS files.
- **Toast click-through rule (`global.css`, lines 318–348)** — *added from Selenium 10× QA feedback*:
  ```css
  .toast-stack {
    position: fixed; left: 50%; top: 10px; transform: translateX(-50%);
    pointer-events: none; /* Empty wrapper area never steals mouse clicks */
  }
  .toast {
    pointer-events: none; /* Even toast body text lets clicks pass through to buttons below */
  }
  .toast button {
    pointer-events: auto; /* ONLY the × dismiss button captures clicks */
  }
  ```

---

### 3.11 Optional Companion SQL Schema & REST Backend (`server/`)

#### `server/schema.sql` — Database Integrity Constraints
- **`ON DELETE CASCADE`** on `workspace_id`: Deleting a workspace cleanly removes its child users, transactions, budgets, ETL jobs, and logs with zero orphan rows.
- **`ON DELETE SET NULL`** on `etl_job_id`: Removing an old ETL job history record preserves its imported financial transactions intact.
- **`CHECK (amount > 0)`**, **`CHECK (gst_rate IN (0, 5, 12, 18, 28))`**, **`CHECK (alert_threshold_pct BETWEEN 50 AND 100)`**: Enforces valid Indian GST slabs and business invariants directly inside the SQL engine.
- **`CONSTRAINT uq_workspace_fingerprint UNIQUE (workspace_id, fingerprint)`**: Guarantees duplicate prevention even under concurrent multi-user API writes (same SHA-256 logic as IndexedDB).
- **`idx_transactions_date (workspace_id, txn_date DESC)`**: Composite index optimizes the primary Ledger & Overview descending-date queries.

#### `server/server.mjs` — Zero-Dependency Node.js 22 HTTP API
- Uses built-in `node:http` and `node:crypto` (zero `npm` dependencies needed for the backend blueprint).
- **`if (raw.length > 1_000_000)`** inside `readJsonBody`: Protects server RAM from oversized payload DoS attacks.
- **`X-Content-Type-Options: nosniff`**: Security header blocking browser MIME-type sniffing.
- **HTTP Status Semantics**: Returns `201 Created` on insert, `400 Bad Request` on validation failure, `403 Forbidden` on RBAC violation, `404 Not Found` on missing route/ID, and **`409 Conflict`** on duplicate SHA-256 fingerprint.

---

### 3.12 Automated Test Architecture (`src/__tests__/` & `tests/e2e/`)
- **Unit & Integration Tests (`Vitest` + `React Testing Library`)**: Test pure engines deterministically in Node/jsdom (`etlPipeline.test.ts`, `security.test.ts`, `analytics.test.ts`, `App.test.tsx`). In `App.test.tsx`, `ResizeObserver` and `window.scrollTo` are stubbed because jsdom doesn't implement layout observation or scrolling.
- **Playwright 10× (`test_playwright_10x.py`)**: Launches 10 fresh isolated Chromium contexts (`1440×900`), executes 12 E2E cases, checks `msg.location["url"]` to catch real JS/network errors while ignoring sandbox-blocked external Google Fonts, and writes `playwright_results.json` (`120/120 PASS`).
- **Selenium 10× (`test_selenium_10x.py`)**: Launches 10 fresh Chrome WebDriver sessions using `react_clear()` (`Ctrl+A` + `Backspace`) because Selenium's native `.clear()` bypasses React 18 synthetic `onChange` events, and restores desktop viewport inside `TC-11`'s `finally` block (`120/120 PASS`).
