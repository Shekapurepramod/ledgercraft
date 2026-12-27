# SPPU Guidelines Compliance Audit & 10× Playwright / 10× Selenium E2E Report

**Target Live Deployment:** https://shekapurepramod.github.io/ledgercraft/  
**Repository:** https://github.com/Shekapurepramod/ledgercraft  
**Commit Tested:** `6bb22b2` (GitHub Actions run `52066570494` — `verify-and-build` 26s, `deploy` 11s)  
**Test Date:** 27 December 2026  
**Browser / Drivers:** Google Chrome `158.0.8127.36` · Playwright `1.65.2` · Selenium `4.53.0`  

---

## 1. Honest SPPU PDF (`Guidelines_of_IV_SEM_Project.pdf`) Compliance Audit

### A. General Guidelines (Pages 1–3)

| PDF Parameter | Requirement | Status | Honest Assessment / Notes |
| :--- | :--- | :---: | :--- |
| Course & Credits | MCA Sem IV, `IPW681FP`, 12 Credits, 450 Marks | **PASS** | Report, README, and built-in docs hub align accurately. |
| 1. Project Selection | Industry trend & academic relevance | **PASS** | Privacy-first Indian UPI/MSME CSV ETL + analytics + cryptographic audit trail. |
| 1c. Guide Approval | Consult internal guide for approval | **USER ACTION** | Requires sign-off from your college internal guide. |
| 2. SDLC Execution | Planning, design, implementation, testing | **PASS** | Strict TS, modular engines, IndexedDB + SQL DDL, Vitest + Playwright + Selenium, CI/CD. |
| 2c. Documentation Assets | Diagrams, **screenshots**, references | **PARTIAL** | Mermaid diagrams & references included in `docs/PROJECT_REPORT.md`; **screenshots should be pasted into the final college Word/PDF submission** before printing. |
| 3. Evaluation — Innovation (15%) | Original problem definition | **PASS** | Zero-upload browser ETL solving multi-bank messy CSV consolidation. |
| 3. Evaluation — Complexity (30%) | Technical depth & implementation | **PASS** | React 18 + TS + 4-stage ETL + classifier + Z-score anomaly + forecast + IndexedDB + SQL reference API. |
| 3. Evaluation — Security & Resources (15%) | Security controls & efficiency | **PASS** | RBAC (3 roles), SHA-256 audit chain, AES-256-GCM vault (PBKDF2 120k), CSP, CWE-1236 export guard. |
| 3. Evaluation — Performance (15%) | Optimization & profiling | **PASS** | Manual Vite chunk splitting (`react-core`, `charts`, `icons`), pagination, live `performance.now()` metrics. |
| 3. Evaluation — Documentation (25%) | Structured report & visuals | **PASS** | Complete 8-chapter report, test matrix, API spec, progress sheet, live Recharts visuals. |
| 4. Timeline (Weeks 1–15) | Milestone tracking | **PASS** | Documented in `docs/PROGRESS_SHEET.md` with blank guide signature fields ready for college. |
| 5. Plagiarism Policy (<10%) | Originality & formal report | **USER ACTION** | Code/docs authored originally from scratch; college requires submitting an official Turnitin/DrillBit PDF report. |
| 6. Presentation | Regular reviews & final viva | **USER ACTION** | Live GitHub Pages demo and built-in SPPU Docs Hub (`/#/docs`) ready for presentation. |
| 9. Ethical Considerations | Privacy & compliance | **PASS** | Purely synthetic demo datasets; zero real PII, bank credentials, or external data uploads. |
| 10. Teamwork | Role/task division | **USER ACTION** | Fill in team member names & task split if submitting as a group project. |

### B. Specialization Guidelines — Development (Web/Mobile Applications, ETL) (Page 8)

| Specialization Requirement | Status | Evidence |
| :--- | :---: | :--- |
| Technology Stack (`React`, `Angular`, or `Flutter`) | **PASS** | React `18.3.1` + TypeScript `5.7.2` + Vite `6.4.6` |
| Database (`SQL` or `NoSQL`) | **PASS** | Browser-native **IndexedDB (NoSQL)** (4 object stores + secondary indexes) **and** normalized relational SQL DDL (`server/schema.sql`) + Node REST API (`server/server.mjs`) |
| ETL Capability | **PASS** | Interactive 4-stage CSV/JSON ETL pipeline (Extract → Map/Transform → Validate/Dedupe → Load) |
| Unit Testing | **PASS** | Vitest suites (`analytics.test.ts`, `etlPipeline.test.ts`, `security.test.ts`) — **14/14 unit & crypto tests passing** |
| Integration Testing | **PASS** | `App.test.tsx` (RTL) + `etlPipeline.test.ts` + **Playwright 10×** & **Selenium 10×** E2E |
| User Acceptance Testing (UAT) | **PASS** | Full 12-case user workflows tested **240/240 times** live on GitHub Pages |
| Report Index (Chapters 1–8) | **PASS** | Exact SPPU Ch. 1–8 structure implemented in `docs/PROJECT_REPORT.md` |

> **Verdict:** **All technical, architectural, security, testing, documentation, and live deployment parameters PASS.** The only remaining items are college-specific administrative deliverables (`guide sign-off`, `official plagiarism check PDF`, `pasting screenshots into final printed Word/PDF`, and `student/team metadata`).

---

## 2. Automated E2E Test Results Summary (Final Run on `6bb22b2`)

Each tool launched **10 completely fresh, isolated browser contexts/sessions** and executed all **12 end-to-end test cases** against the **live GitHub Pages URL**:

| Tool | Iterations | Cases / Run | Total Checks | Passed | Failed | Pass Rate | Total Time | Avg / Run |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **Playwright** (`test_playwright_10x.py`) | 10 | 12 | 120 | **120** | 0 | **100.0%** | 48.72s | 4.78s |
| **Selenium** (`test_selenium_10x.py`) | 10 | 12 | 120 | **120** | 0 | **100.0%** | 119.87s | 11.99s |
| **Combined** | **20** | **12** | **240** | **240** | **0** | **100.0%** | **168.59s** | — |

*Note: External Google Fonts stylesheet requests blocked by the sandbox proxy were ignored after verifying zero app JS errors, zero failed local assets, and zero CORS/runtime errors.*

---

## 3. Defects Found & Fixed During Iterative 10× Testing

Running Playwright and Selenium 10× each caught **real bugs and test issues** before final sign-off:

1. **Real UI Bug #1 (Caught by Selenium `TC-06`, 10/10 runs):** Bottom-right `.toast.success` notification intercepted clicks on `#btn-load-sample-json` (`ElementClickInterceptedException`) immediately after committing the CSV ETL batch.
   - *Fix (`7933b5f`):* Repositioned `.toast-stack` away from right-column ETL buttons with `pointer-events: none` on the wrapper.
2. **Real UI Bug #2 (Caught by Selenium `TC-07`, 10/10 runs):** Stacked bottom-center toasts overlapped the Budgets card `Edit` button (`y=648`) during rapid navigation.
   - *Fix (`a3f9fb9`):* Capped active notifications to **1 compact latest toast** and placed it in the clear top-center margin (`top: 10px`).
3. **Real UI Bug #3 (Caught by Selenium `TC-11`, 10/10 runs):** On `390×844` mobile viewports, `.toast { pointer-events: auto }` text spans overlapped the slide-out drawer button.
   - *Fix (`6bb22b2`):* Changed `.toast` to `pointer-events: none` with `pointer-events: auto` strictly on `.toast button` (dismiss `×` only), guaranteeing toasts never block any user click on desktop or mobile.
4. **Test Harness Fix #1 (Playwright `TC-12`):** Sandbox proxy blocked `https://fonts.googleapis.com/css2`, logging `net::ERR_FAILED` with URL inside `msg.location["url"]` instead of `msg.text`. Updated console listener to inspect both fields.
5. **Test Harness Fix #2 (Selenium `TC-03` / `TC-04`):** Selenium's native `.clear()` does not trigger React 18 synthetic `onChange` events reliably. Added a `react_clear()` helper (`Ctrl+A` + `Backspace`).

---

## 4. Per-Test-Case Pass/Fail & Latency Breakdown

| Test ID | Test Case | Playwright Pass | PW Avg (min–max) | Selenium Pass | SE Avg (min–max) | Verified Behavior |
| :--- | :--- | :---: | :---: | :---: | :---: | :--- |
| `TC-01` | Boot, SEO Metadata & IndexedDB Seed | **10/10** | 446ms (418–502) | **10/10** | 1095ms (987–1486) | Title, meta description, CSP header & 87 seeded IndexedDB rows |
| `TC-02` | Overview KPIs, Chart & Anomalies | **10/10** | 16ms (14–23) | **10/10** | 86ms (79–101) | 4 KPIs (`₹`, `6-month net`), 12 Recharts bar rects, 3 anomaly alerts |
| `TC-03` | Transactions Search & Filtering | **10/10** | 445ms (428–471) | **10/10** | 1290ms (1248–1383) | 12 rows/page, `AWS` search (6 rows), `income` filter (12 records) |
| `TC-04` | Transactions CRUD Lifecycle | **10/10** | 637ms (605–674) | **10/10** | 1868ms (1790–1970) | Create (`87→88`), Edit (`₹2,345.00`), Delete (`88→87`) persisted |
| `TC-05` | ETL CSV 4-Stage Pipeline & Dedupe | **10/10** | 359ms (306–413) | **10/10** | 768ms (719–791) | 19 CSV rows → 16 loaded, 1 dup skipped, 2 errors quarantined (~3.4ms) |
| `TC-06` | ETL JSON Pipeline & NaN Quarantine | **10/10** | 286ms (267–301) | **10/10** | 723ms (685–798) | 6 JSON rows → 5 loaded, 1 `NaN` error quarantined (`108` total) |
| `TC-07` | Budgets Edit, Forecast & Recurring | **10/10** | 308ms (272–346) | **10/10** | 910ms (862–964) | Area forecast curve, inline `₹35,000` edit saved, 11 recurring rows |
| `TC-08` | RBAC Role Enforcement (3 Roles) | **10/10** | 203ms (182–233) | **10/10** | 715ms (667–757) | Admin full access; Accountant no delete; Auditor read-only |
| `TC-09` | SHA-256 Chain Verify & Tamper Alert | **10/10** | 211ms (184–231) | **10/10** | 594ms (571–635) | Chain verified (~0.5ms KPI update) & simulated tamper caught |
| `TC-10` | SPPU Documentation Hub (4 Tabs) | **10/10** | 281ms (261–310) | **10/10** | 725ms (676–761) | All 4 tabs render IPW681FP rubric, architecture, tests & timeline |
| `TC-11` | Mobile `390×844` Drawer & Overflow | **10/10** | 681ms (670–704) | **10/10** | 1405ms (1376–1438) | Slide-out drawer opens/navigates cleanly; zero horizontal overflow |
| `TC-12` | Hash Reload, Reset & Zero Errors | **10/10** | 729ms (688–766) | **10/10** | 929ms (649–1357) | `#/budgets` survives reload, demo resets to 87 rows, 0 app errors |

---

## 5. Run-by-Run Iteration Table (10× Playwright & 10× Selenium)

| Iteration | Playwright Status | Playwright Time | Selenium Status | Selenium Time |
| :---: | :---: | :---: | :---: | :---: |
| Run 01 | **PASS (12/12)** | 4954.7 ms | **PASS (12/12)** | 12792.6 ms |
| Run 02 | **PASS (12/12)** | 4697.7 ms | **PASS (12/12)** | 12096.0 ms |
| Run 03 | **PASS (12/12)** | 4782.1 ms | **PASS (12/12)** | 11887.9 ms |
| Run 04 | **PASS (12/12)** | 4725.7 ms | **PASS (12/12)** | 11767.5 ms |
| Run 05 | **PASS (12/12)** | 4819.5 ms | **PASS (12/12)** | 11660.6 ms |
| Run 06 | **PASS (12/12)** | 4827.6 ms | **PASS (12/12)** | 12415.3 ms |
| Run 07 | **PASS (12/12)** | 4674.8 ms | **PASS (12/12)** | 11691.8 ms |
| Run 08 | **PASS (12/12)** | 4768.5 ms | **PASS (12/12)** | 11587.7 ms |
| Run 09 | **PASS (12/12)** | 4718.3 ms | **PASS (12/12)** | 12219.3 ms |
| Run 10 | **PASS (12/12)** | 4874.0 ms | **PASS (12/12)** | 11747.9 ms |

---

## 6. Reproducing These Suites

Raw machine-readable results and scripts are committed inside `tests/e2e/`:
- [`tests/e2e/test_playwright_10x.py`](../tests/e2e/test_playwright_10x.py) → [`tests/e2e/playwright_results.json`](../tests/e2e/playwright_results.json)
- [`tests/e2e/test_selenium_10x.py`](../tests/e2e/test_selenium_10x.py) → [`tests/e2e/selenium_results.json`](../tests/e2e/selenium_results.json)

```bash
python3 -u tests/e2e/test_playwright_10x.py
python3 -u tests/e2e/test_selenium_10x.py
```
