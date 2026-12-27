# Test Matrix — Unit, Integration & User Acceptance Testing (UAT)

Aligned with **SPPU MCA Semester IV (`IPW681FP`)** Development specialization testing requirements: *"Perform unit testing, integration testing, and user acceptance testing."*

## Automated Test Suite (Vitest + React Testing Library)

| Test ID | Layer | Suite | Scenario & Input | Expected Outcome |
| :--- | :--- | :--- | :--- | :--- |
| `TC-ETL-01` | Unit | `etlPipeline.test.ts` | Parse RFC-4180 CSV containing quoted commas and escaped double quotes | Exact header & cell extraction without splitting inside quotes |
| `TC-ETL-02` | Unit | `etlPipeline.test.ts` | Parse JSON array of corporate card records | Returns `format: 'json'` and normalized headers |
| `TC-ETL-03` | Unit | `etlPipeline.test.ts` | Normalize `DD/MM/YYYY`, `YYYY-MM-DD`, `31/02/2026`, `99/99/2026`, empty string | Valid dates map to ISO `YYYY-MM-DD`; impossible calendar dates return `null` |
| `TC-ETL-04` | Unit | `etlPipeline.test.ts` | Normalize INR formatted numbers (`₹1,25,400.50`, `NaN`) & messy UPI/POS narrations | Returns numeric `125400.5`, `null`, and clean merchant names (`Zomato`, `AWS India Cloud`) |
| `TC-ETL-05` | Unit | `etlPipeline.test.ts` | Auto-map dual Debit/Credit CSV headers | Identifies `date`, `merchant`, `amount` (Debit), `creditColumn` (Credit), and `channel` |
| `TC-ETL-06` | Integration | `etlPipeline.test.ts` | Run full ETL preview on mixed valid, DB-duplicate, intra-batch duplicate, invalid-date, and missing-amount rows | `validCount=2`, `duplicateCount=2`, `errorCount=2`, auto-categorizes `Food & Dining`, maps Credit to `income` |
| `TC-SEC-01` | Unit / Crypto | `security.test.ts` | Build 3-block SHA-256 audit chain, mutate middle entry, and omit middle entry | Original chain verifies intact; mutation and sequence gap are flagged accurately |
| `TC-SEC-02` | Unit / Security | `security.test.ts` | Export CSV containing `=CMD`, `+SUM`, `@HYPERLINK`, and comma-containing values | Formula prefixes neutralized with leading `'` and RFC-4180 quoted (CWE-1236) |
| `TC-SEC-03` | Integration / Crypto | `security.test.ts` | Encrypt vault with AES-256-GCM (PBKDF2 120k), decrypt with valid & invalid passphrase, test short passphrase | Round-trip succeeds; wrong passphrase and `< 6` char passphrase rejected |
| `TC-SEC-04` | Unit | `security.test.ts` | Validate RBAC permission matrix for `admin`, `accountant`, and `auditor` | Enforces least privilege across delete, ETL, budget, and export capabilities |
| `TC-ANL-01` | Unit | `analytics.test.ts` | Compute KPIs and inclusive GST Output / Input Tax Credit (18%) | Exact inflow, outflow, net cashflow, and net GST payable (`₹16,200`) |
| `TC-ANL-02` | Unit | `analytics.test.ts` | Run Z-score anomaly detector on category with 5 baseline + 1 spike row | Flags spike with `zScore > 1.75` and excludes normal baseline entries |
| `TC-ANL-03` | Unit | `analytics.test.ts` | Detect monthly recurring expense series & compute 3-month runway forecast | Detects 30-day cycle and emits 6 timeline points (3 actual + 3 forecast) |
| `TC-ANL-04` | Unit | `analytics.test.ts` | Evaluate category spending against budget thresholds (`85%` vs `80%`, `150%` vs `100%`) | Marks `Marketing` as `warning` and `Food & Dining` as `exceeded` |
| `TC-UAT-01` | UAT / Component | `App.test.tsx` | Boot app, verify seeded Overview KPIs, navigate Transactions, switch role to `auditor`, verify hash chain, open SPPU Report tab | All views render; `Add Entry` disables for `auditor`; audit chain verification displays success banner |

## Manual Browser Verification Checklist

- [x] Verify desktop layout (`1440×900`) — sidebar, charts, KPI row, tables aligned with zero clipping.
- [x] Verify responsive mobile layout (`390×844`) — slide-out navigation drawer works, tables scroll horizontally cleanly.
- [x] Verify interactive ETL flow using bundled `public/sample-data/messy_upi_statement.csv` — extracts 19 rows, quarantines invalid date/missing amount, flags duplicate Zomato entries, commits valid rows to IndexedDB.
- [x] Verify `local`/`#/` hash navigation works after page reload on GitHub Pages without 404.
- [x] Verify zero console errors and zero broken asset requests.
