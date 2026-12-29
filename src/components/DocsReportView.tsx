import { motion } from 'framer-motion';
import { useState } from 'react';
import { CheckCircle2, FileCode2, Layers, Shield, TestTube2 } from 'lucide-react';

type DocTab = 'guidelines' | 'architecture' | 'testing' | 'timeline';

export function DocsReportView() {
  const [tab, setTab] = useState<DocTab>('guidelines');

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">SPPU Project Documentation Hub</h1>
          <p className="page-subtitle">
            Structured alignment with MCA Semester IV — IPW681FP (Pattern 2024), Development (Web/Mobile Applications, ETL).
          </p>
        </div>
        <span className="badge badge-brand">Credits: 12 · 450 Marks</span>
      </div>

      <div className="tabs" role="tablist">
        {[
          { id: 'guidelines', label: 'Evaluation Mapping' },
          { id: 'architecture', label: 'Architecture & DB' },
          { id: 'testing', label: 'Testing Matrix' },
          { id: 'timeline', label: '15-Week Progress Sheet' }
        ].map((item) => (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={tab === item.id}
            className={`tab-btn ${tab === item.id ? 'active' : ''}`}
            onClick={() => setTab(item.id as DocTab)}
          >
            {item.label}
            {tab === item.id && (
              <motion.span
                layoutId="docs-tab-underline"
                className="tab-underline"
                transition={{ type: 'spring', stiffness: 420, damping: 34 }}
              />
            )}
          </button>
        ))}
      </div>

      {tab === 'guidelines' && (
        <div className="stack-md">
          <div className="grid-3" style={{ marginBottom: 0 }}>
            <section className="card">
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
                <Layers size={18} color="#0f766e" />
                <h2 className="card-title">Specialization Match</h2>
              </div>
              <p style={{ fontSize: 13, color: 'var(--ink-secondary)' }}>
                <strong>Development (Web/Mobile Applications, ETL)</strong> — Built with React 18, TypeScript, Vite, browser-native IndexedDB (NoSQL) + SQL reference DDL backend, and a real 4-stage CSV/JSON ETL pipeline.
              </p>
            </section>
            <section className="card">
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
                <Shield size={18} color="#0f766e" />
                <h2 className="card-title">Originality &amp; Ethics</h2>
              </div>
              <p style={{ fontSize: 13, color: 'var(--ink-secondary)' }}>
                100% original architecture and implementation. Uses only synthetic demo financial data (zero real PII/bank credentials) with full local privacy so user records never leave the browser.
              </p>
            </section>
            <section className="card">
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
                <TestTube2 size={18} color="#0f766e" />
                <h2 className="card-title">Testing &amp; CI/CD</h2>
              </div>
              <p style={{ fontSize: 13, color: 'var(--ink-secondary)' }}>
                Automated Vitest + React Testing Library unit, integration, and acceptance checks run in GitHub Actions prior to every GitHub Pages deployment.
              </p>
            </section>
          </div>

          <section className="card">
            <div className="card-header">
              <div>
                <h2 className="card-title">SPPU IPW681FP Evaluation Rubric Coverage</h2>
                <p className="card-caption">Mapped directly to Page 2 of Guidelines_of_IV_SEM_Project.pdf</p>
              </div>
            </div>
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>Evaluation Criterion</th>
                    <th>Weight</th>
                    <th>Concrete Evidence in LedgerCraft</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td><strong>Innovation &amp; Problem Definition</strong></td>
                    <td className="mono">15%</td>
                    <td>Privacy-first browser ETL solving messy Indian UPI/NEFT/card CSV consolidation for MSMEs &amp; individuals without uploading sensitive bank data.</td>
                  </tr>
                  <tr>
                    <td><strong>Implementation &amp; Technical Complexity</strong></td>
                    <td className="mono">30%</td>
                    <td>React 18 + strict TypeScript + RFC-4180 CSV/JSON ETL engine + deterministic auto-categorizer + Z-score anomaly detection + recurring cycle detector + Weighted moving-average forecast + IndexedDB + SQL reference backend.</td>
                  </tr>
                  <tr>
                    <td><strong>Resource Utilization &amp; Security</strong></td>
                    <td className="mono">15%</td>
                    <td>RBAC role matrix, Web Crypto SHA-256 hash-chained audit trail, AES-256-GCM encrypted backup vault (PBKDF2 120k), CSP header, CWE-1236 CSV formula-injection guard, zero backend dependency for live app.</td>
                  </tr>
                  <tr>
                    <td><strong>Performance &amp; Optimization</strong></td>
                    <td className="mono">15%</td>
                    <td>Manual Vite chunk splitting (<code>react-core</code>, <code>charts</code>, <code>icons</code>), memoized analytics selectors, paginated tables, live <code>performance.now()</code> latency &amp; ETL throughput profiling.</td>
                  </tr>
                  <tr>
                    <td><strong>Documentation &amp; Presentation</strong></td>
                    <td className="mono">25%</td>
                    <td>Complete 8-chapter report (<code>docs/PROJECT_REPORT.md</code>), API spec (<code>docs/API_SPEC.md</code>), test matrix (<code>docs/TEST_MATRIX.md</code>), progress sheet (<code>docs/PROGRESS_SHEET.md</code>), Mermaid diagrams, and live GitHub Pages deployment.</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}

      {tab === 'architecture' && (
        <div className="stack-md">
          <section className="card">
            <div className="card-header">
              <div>
                <h2 className="card-title" style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                  <FileCode2 size={16} color="#0f766e" />
                  Layered Client-Side + Reference SQL Architecture
                </h2>
              </div>
            </div>
            <pre className="code-block">{`[CSV / JSON Bank Exports]
          │
          ▼
┌────────────────────────────────────────────────────────┐
│  ETL Engine (src/engine/etlPipeline.ts)                │
│  1. Extract (RFC-4180 CSV / JSON)                      │
│  2. Transform (Date / INR Amount / Merchant normalize) │
│  3. Classify (categorizer.ts — GST + confidence score) │
│  4. Validate & Deduplicate (SHA-256 row fingerprint)   │
└───────────────────────────┬────────────────────────────┘
                            ▼
┌────────────────────────────────────────────────────────┐
│  Persistence Layer (src/db/indexedDb.ts)               │
│  IndexedDB Object Stores:                              │
│   • transactions (idx: by_date, by_category, by_fp)    │
│   • budgets      (idx: by_category UNIQUE)             │
│   • etl_jobs     (pk: id)                              │
│   • audit_logs   (idx: by_sequence UNIQUE, SHA-256)    │
│                                                        │
│  Optional Reference Backend (server/)                  │
│   • schema.sql (PostgreSQL/SQLite normalized DDL)      │
│   • server.mjs (REST API reference implementation)     │
└───────────────────────────┬────────────────────────────┘
                            ▼
┌────────────────────────────────────────────────────────┐
│  Analytics & Security Engines                          │
│  • KPIs, GST Output/ITC, Monthly Cashflow              │
│  • Z-Score Anomaly Detector & Recurring Detector       │
│  • Weighted Moving Average 90-Day Forecast             │
│  • RBAC Guard + AES-256-GCM Encrypted Backup Vault     │
└────────────────────────────────────────────────────────┘`}</pre>
          </section>

          <section className="card">
            <h2 className="card-title" style={{ marginBottom: 12 }}>8-Chapter Report Files (Repository <code>/docs</code>)</h2>
            <ul style={{ margin: 0, paddingLeft: 20, color: 'var(--ink-secondary)', lineHeight: 1.9 }}>
              <li><code>docs/PROJECT_REPORT.md</code> — Complete SPPU MCA Sem IV report (Ch. 1 Introduction → Ch. 8 Annexure Progress Sheet).</li>
              <li><code>docs/API_SPEC.md</code> — REST contract for the optional SQL backend in <code>server/server.mjs</code>.</li>
              <li><code>docs/TEST_MATRIX.md</code> — Unit, Integration &amp; User Acceptance Testing (UAT) cases.</li>
              <li><code>docs/PROGRESS_SHEET.md</code> — Formatted 15-week SPPU milestone tracking table.</li>
              <li><code>server/schema.sql</code> — Normalized relational SQL DDL with foreign keys and indexes.</li>
            </ul>
          </section>
        </div>
      )}

      {tab === 'testing' && (
        <section className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">Verification Coverage (Unit, Integration &amp; UAT)</h2>
              <p className="card-caption">Executed automatically via Vitest &amp; React Testing Library on every CI build.</p>
            </div>
            <span className="badge badge-success">
              <CheckCircle2 size={12} /> CI Verified
            </span>
          </div>

          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Suite File</th>
                  <th>Test Layer</th>
                  <th>Key Assertions Verified</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td className="mono">etlPipeline.test.ts</td>
                  <td>Unit &amp; Integration</td>
                  <td>RFC-4180 quoted CSV parsing, JSON extraction, DD/MM/YYYY normalization, dual Debit/Credit parsing, invalid date quarantine, SHA-256 deduplication across batch &amp; DB.</td>
                </tr>
                <tr>
                  <td className="mono">security.test.ts</td>
                  <td>Unit &amp; Crypto</td>
                  <td>SHA-256 audit hash chaining, broken link / tampered payload detection, sequence gap detection, CWE-1236 CSV formula neutralization, AES-256-GCM encrypt/decrypt round-trip, wrong passphrase rejection.</td>
                </tr>
                <tr>
                  <td className="mono">analytics.test.ts</td>
                  <td>Unit</td>
                  <td>KPI &amp; GST payable/ITC computation, Z-score anomaly detection on spikes, recurring bill interval detection, weighted 3-month runway forecast accuracy.</td>
                </tr>
                <tr>
                  <td className="mono">App.test.tsx</td>
                  <td>UAT / Component</td>
                  <td>Initial seed rendering, navigation across workspace views, RBAC role switching disables destructive actions for Auditor, ETL sample workflow end-to-end.</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>
      )}

      {tab === 'timeline' && (
        <section className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">Annexure — 15-Week SPPU Milestone Progress Sheet</h2>
              <p className="card-caption">Follows exact Week 1–15 schedule from Page 2 of the PDF guidelines.</p>
            </div>
          </div>

          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Timeline</th>
                  <th>SPPU Milestone Phase</th>
                  <th>Deliverables Completed</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {[
                  ['Week 1–2', 'Topic Selection & Approval', 'Selected LedgerCraft (Development: Web/ETL) aligned with MSME privacy-first finance trends.', 'Completed'],
                  ['Week 3–4', 'Literature Review & Requirements', 'Evaluated existing tools, defined SRS, threat model (CWE-1236, tampering), and database ERD.', 'Completed'],
                  ['Week 5–8', 'Environment Setup & Core Build', 'Configured Vite + React + TS + IndexedDB schema + design system tokens + seed datasets.', 'Completed'],
                  ['Week 9–12', 'Implementation & Testing', 'Built 4-stage ETL engine, analytics, anomaly detector, AES-256 vault, SQL reference API, Vitest suites.', 'Completed'],
                  ['Week 13–15', 'Final Documentation & Deployment', 'Completed 8-chapter SPPU report, test matrix, GitHub repo, CI/CD workflow & GitHub Pages launch.', 'Completed']
                ].map(([wk, phase, deliv, st]) => (
                  <tr key={wk}>
                    <td className="mono" style={{ whiteSpace: 'nowrap', fontWeight: 600 }}>{wk}</td>
                    <td style={{ fontWeight: 600, color: 'var(--ink-primary)' }}>{phase}</td>
                    <td style={{ fontSize: 12.5 }}>{deliv}</td>
                    <td><span className="badge badge-success">{st}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
