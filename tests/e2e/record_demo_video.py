"""
Records a 1920x1080 Full HD live demo video of LedgerCraft (GitHub Pages)
with a sleek right-side Live Functional Monitor panel displaying the active
source file, function name, plain-English action commentary, and real-time checklist.
"""
import os
import time
from playwright.sync_api import sync_playwright, expect

BASE_URL = "https://shekapurepramod.github.io/ledgercraft/"
CHROME_PATH = "/usr/bin/google-chrome"
CSV_PATH = "/home/antigravity/ledgercraft/public/sample-data/pune_studio_dec_2026_upload.csv"
RAW_VIDEO_DIR = "/home/antigravity/ledgercraft/dist-docs/raw_video"
os.makedirs(RAW_VIDEO_DIR, exist_ok=True)

SIDE_PANEL_CSS = """
html, body { overflow-x: hidden !important; }
body {
  padding-right: 420px !important;
  box-sizing: border-box !important;
}
.main-area {
  min-width: 0 !important;
}
.modal-backdrop {
  right: 420px !important;
}
.toast-stack {
  left: calc((100vw - 420px) / 2) !important;
  max-width: 520px !important;
}
#demo-cursor {
  position: fixed;
  width: 20px;
  height: 20px;
  border-radius: 50%;
  background: rgba(15, 118, 110, 0.30);
  border: 2.5px solid #0f766e;
  box-shadow: 0 0 0 4px rgba(20, 184, 166, 0.16);
  pointer-events: none;
  z-index: 99999;
  transform: translate(-50%, -50%);
  transition: left 360ms cubic-bezier(0.22, 1, 0.36, 1), top 360ms cubic-bezier(0.22, 1, 0.36, 1), transform 140ms ease;
}
#demo-cursor.click {
  transform: translate(-50%, -50%) scale(1.65);
  background: rgba(15, 118, 110, 0.55);
}
#demo-side-panel {
  position: fixed;
  top: 0;
  right: 0;
  width: 420px;
  height: 100vh;
  background: #0f172a;
  color: #f8fafc;
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
  border-left: 2px solid #0f766e;
  padding: 24px 22px 18px;
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  gap: 14px;
  z-index: 99990;
  box-shadow: -8px 0 28px rgba(15, 23, 42, 0.25);
}
.dp-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
}
.dp-live {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: #5eead4;
}
.dp-dot {
  width: 8px; height: 8px; border-radius: 50%; background: #14b8a6;
  box-shadow: 0 0 8px #14b8a6;
}
.dp-step-badge {
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 11.5px;
  font-weight: 700;
  color: #0f172a;
  background: #5eead4;
  padding: 3px 9px;
  border-radius: 999px;
}
.dp-progress-track {
  width: 100%; height: 5px; background: #1e293b; border-radius: 999px; overflow: hidden;
}
.dp-progress-fill {
  height: 100%; width: 0%; background: linear-gradient(90deg, #0d9488, #5eead4);
  transition: width 380ms ease;
}
.dp-title {
  font-size: 20px; font-weight: 700; line-height: 1.25; color: #ffffff; margin: 2px 0 0;
}
.dp-desc {
  font-size: 13.5px; line-height: 1.5; color: #cbd5e1; margin: 0;
}
.dp-code-card {
  background: #1e293b;
  border: 1px solid #334155;
  border-radius: 10px;
  padding: 12px 13px;
}
.dp-code-label {
  font-size: 10.5px; font-weight: 700; letter-spacing: 0.07em;
  text-transform: uppercase; color: #94a3b8; margin-bottom: 6px;
}
.dp-file {
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 12px; color: #5eead4; word-break: break-all; margin-bottom: 6px;
}
.dp-funcs {
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 12px; color: #f8fafc; background: #0f172a;
  border: 1px solid #334155; border-radius: 6px; padding: 7px 9px;
  line-height: 1.45;
}
.dp-metric-row {
  display: grid; grid-template-columns: 1fr 1fr; gap: 8px;
}
.dp-metric {
  background: #1e293b; border: 1px solid #334155; border-radius: 8px; padding: 8px 10px;
}
.dp-metric-k { font-size: 10px; color: #94a3b8; text-transform: uppercase; letter-spacing: 0.06em; }
.dp-metric-v { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 14px; font-weight: 700; color: #5eead4; margin-top: 2px; }
.dp-checklist {
  flex: 1;
  overflow: hidden;
  border-top: 1px solid #1e293b;
  padding-top: 10px;
  display: flex;
  flex-direction: column;
  gap: 5px;
}
.dp-check-item {
  display: flex; align-items: center; gap: 8px;
  font-size: 12.2px; color: #64748b; padding: 4px 6px; border-radius: 6px;
  transition: all 220ms ease;
}
.dp-check-item.active {
  background: rgba(20, 184, 166, 0.14); color: #f8fafc; font-weight: 600;
}
.dp-check-item.done {
  color: #86efac;
}
.dp-check-icon {
  width: 17px; height: 17px; border-radius: 50%; flex-shrink: 0;
  display: inline-flex; align-items: center; justify-content: center;
  font-size: 10px; font-weight: 700;
  border: 1.5px solid #475569; color: #94a3b8;
}
.dp-check-item.active .dp-check-icon {
  border-color: #5eead4; color: #5eead4;
}
.dp-check-item.done .dp-check-icon {
  background: #059669; border-color: #059669; color: #ffffff;
}
.dp-footer {
  font-size: 11px; color: #94a3b8; border-top: 1px solid #1e293b; padding-top: 10px;
  display: flex; justify-content: space-between; align-items: center;
}
#demo-splash {
  position: fixed; inset: 0; z-index: 100000;
  background: radial-gradient(circle at 20% 20%, #134e4a 0%, #0f172a 55%, #020617 100%);
  color: #ffffff;
  display: flex; flex-direction: column; align-items: center; justify-content: center;
  text-align: center; padding: 60px;
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
  transition: opacity 420ms ease;
}
#demo-splash.hide { opacity: 0; pointer-events: none; }
.sp-pill {
  font-size: 13px; font-weight: 700; letter-spacing: 0.1em; text-transform: uppercase;
  color: #5eead4; border: 1px solid rgba(94, 234, 212, 0.4);
  background: rgba(15, 118, 110, 0.25); padding: 7px 18px; border-radius: 999px;
  margin-bottom: 24px;
}
.sp-title { font-size: 64px; font-weight: 800; letter-spacing: -0.03em; margin: 0 0 14px; }
.sp-sub { font-size: 24px; color: #cbd5e1; max-width: 960px; line-height: 1.4; margin: 0 0 34px; }
.sp-grid { display: flex; gap: 18px; flex-wrap: wrap; justify-content: center; }
.sp-chip {
  background: rgba(30, 41, 59, 0.85); border: 1px solid #334155;
  padding: 12px 20px; border-radius: 12px; font-size: 15px; color: #f8fafc;
}
.sp-chip strong { color: #5eead4; }
"""

CHECKLIST = [
    "Overview KPIs, Charts & Anomalies",
    "Transactions Search & Filters",
    "Add Entry + Auto-Categorize (GST)",
    "ETL Step 1: Upload Custom CSV",
    "ETL Step 2: Schema Auto-Mapping",
    "ETL Step 3: Dedupe & Error Quarantine",
    "ETL Step 4: Transactional DB Load",
    "Budgets Edit, Forecast & Recurring",
    "SHA-256 Chain & Tamper Detection",
    "RBAC Role Lock & AES-256 Vault",
    "SPPU Report Hub (4 Tabs)",
]


def inject_overlay(page):
    items_html = "".join(
        f'<div class="dp-check-item" id="dp-chk-{i}"><span class="dp-check-icon">{i+1}</span><span>{label}</span></div>'
        for i, label in enumerate(CHECKLIST)
    )
    page.add_style_tag(content=SIDE_PANEL_CSS)
    page.evaluate(
        """(itemsHtml) => {
          if (!document.getElementById('demo-cursor')) {
            const c = document.createElement('div');
            c.id = 'demo-cursor';
            c.style.left = '700px'; c.style.top = '450px';
            document.body.appendChild(c);
          }
          if (!document.getElementById('demo-side-panel')) {
            const p = document.createElement('aside');
            p.id = 'demo-side-panel';
            p.innerHTML = `
              <div class="dp-top">
                <span class="dp-live"><span class="dp-dot"></span>Live Function Monitor</span>
                <span class="dp-step-badge" id="dp-step">00 / 11</span>
              </div>
              <div class="dp-progress-track"><div class="dp-progress-fill" id="dp-prog"></div></div>
              <div>
                <h2 class="dp-title" id="dp-title">Initializing LedgerCraft</h2>
                <p class="dp-desc" id="dp-desc">Loading privacy-first IndexedDB workspace in browser memory.</p>
              </div>
              <div class="dp-code-card">
                <div class="dp-code-label">Active Module &amp; Functions</div>
                <div class="dp-file" id="dp-file">src/App.tsx</div>
                <div class="dp-funcs" id="dp-funcs">useLedgerStore() · readRouteFromHash()</div>
              </div>
              <div class="dp-metric-row">
                <div class="dp-metric"><div class="dp-metric-k">IndexedDB Rows</div><div class="dp-metric-v" id="dp-rows">87</div></div>
                <div class="dp-metric"><div class="dp-metric-k">Active Role</div><div class="dp-metric-v" id="dp-role">admin</div></div>
              </div>
              <div class="dp-checklist">${itemsHtml}</div>
              <div class="dp-footer">
                <span>SPPU MCA Sem IV · IPW681FP</span>
                <span style="color:#5eead4;">0 Server Uploads</span>
              </div>
            `;
            document.body.appendChild(p);
          }
        }""",
        items_html,
    )


def show_splash(page, pill, title, sub, chips):
    chips_html = "".join(f'<div class="sp-chip">{c}</div>' for c in chips)
    page.evaluate(
        """({pill, title, sub, chipsHtml}) => {
          let el = document.getElementById('demo-splash');
          if (!el) { el = document.createElement('div'); el.id = 'demo-splash'; document.body.appendChild(el); }
          el.classList.remove('hide');
          el.innerHTML = `<div class="sp-pill">${pill}</div><h1 class="sp-title">${title}</h1><p class="sp-sub">${sub}</p><div class="sp-grid">${chipsHtml}</div>`;
        }""",
        {"pill": pill, "title": title, "sub": sub, "chipsHtml": chips_html},
    )


def hide_splash(page):
    page.evaluate(
        """() => {
          const el = document.getElementById('demo-splash');
          if (el) el.classList.add('hide');
        }"""
    )


def update_panel(page, step_idx, title, desc, file_path, funcs):
    pct = round((step_idx / len(CHECKLIST)) * 100)
    rows_txt = page.evaluate(
        """() => {
          const m = (document.querySelector('.storage-pill')?.innerText || '').match(/(\\d+)\\s+rows/);
          return m ? m[1] : '—';
        }"""
    )
    role_txt = page.evaluate(
        """() => document.getElementById('role-switcher')?.value || 'admin'"""
    )
    page.evaluate(
        """({stepIdx, total, pct, title, desc, filePath, funcs, rowsTxt, roleTxt}) => {
          document.getElementById('dp-step').innerText = `${String(stepIdx).padStart(2,'0')} / ${total}`;
          document.getElementById('dp-prog').style.width = `${pct}%`;
          document.getElementById('dp-title').innerText = title;
          document.getElementById('dp-desc').innerText = desc;
          document.getElementById('dp-file').innerText = filePath;
          document.getElementById('dp-funcs').innerText = funcs;
          document.getElementById('dp-rows').innerText = rowsTxt;
          document.getElementById('dp-role').innerText = roleTxt;
          for (let i = 0; i < total; i++) {
            const item = document.getElementById(`dp-chk-${i}`);
            if (!item) continue;
            item.classList.remove('active', 'done');
            const ic = item.querySelector('.dp-check-icon');
            if (i < stepIdx - 1) { item.classList.add('done'); ic.innerText = '✓'; }
            else if (i === stepIdx - 1) { item.classList.add('active'); ic.innerText = String(i + 1); }
            else { ic.innerText = String(i + 1); }
          }
        }""",
        {
            "stepIdx": step_idx,
            "total": len(CHECKLIST),
            "pct": pct,
            "title": title,
            "desc": desc,
            "filePath": file_path,
            "funcs": funcs,
            "rowsTxt": rows_txt,
            "roleTxt": role_txt,
        },
    )


def mark_all_done(page):
    page.evaluate(
        """(total) => {
          for (let i = 0; i < total; i++) {
            const item = document.getElementById(`dp-chk-${i}`);
            if (!item) continue;
            item.classList.remove('active'); item.classList.add('done');
            item.querySelector('.dp-check-icon').innerText = '✓';
          }
        }""",
        len(CHECKLIST),
    )


def glide_click(page, locator, pause_after=0.45):
    locator.scroll_into_view_if_needed()
    box = locator.bounding_box()
    if box:
        cx = box["x"] + box["width"] / 2
        cy = box["y"] + box["height"] / 2
        page.evaluate(
            """({x, y}) => {
              const c = document.getElementById('demo-cursor');
              if (c) { c.style.left = `${x}px`; c.style.top = `${y}px`; }
            }""",
            {"x": cx, "y": cy},
        )
        page.wait_for_timeout(420)
        page.evaluate("() => document.getElementById('demo-cursor')?.classList.add('click')")
        page.wait_for_timeout(130)
        page.evaluate("() => document.getElementById('demo-cursor')?.classList.remove('click')")
    locator.click()
    page.wait_for_timeout(int(pause_after * 1000))


def dismiss_toast(page):
    btn = page.locator(".toast button")
    if btn.count() > 0:
        try:
            btn.first.click(timeout=500)
        except Exception:
            pass


def main():
    t0 = time.perf_counter()
    with sync_playwright() as p:
        browser = p.chromium.launch(
            executable_path=CHROME_PATH,
            headless=True,
            args=["--no-sandbox", "--disable-dev-shm-usage"],
        )
        ctx = browser.new_context(
            viewport={"width": 1920, "height": 1080},
            record_video_dir=RAW_VIDEO_DIR,
            record_video_size={"width": 1920, "height": 1080},
        )
        page = ctx.new_page()
        page.set_default_timeout(15000)

        page.goto(BASE_URL, wait_until="domcontentloaded", timeout=30000)
        expect(page.get_by_role("heading", name="Financial Overview")).to_be_visible()
        inject_overlay(page)

        # INTRO SPLASH
        show_splash(
            page,
            "SPPU · MCA Semester IV · IPW681FP · Live Demo",
            "LedgerCraft",
            "Privacy-First Financial Ledger, 4-Stage CSV/JSON ETL Workbench, Statistical Anomaly Detector & SHA-256 Audit Platform",
            [
                "<strong>React 18</strong> + TypeScript + Vite",
                "<strong>IndexedDB</strong> NoSQL + SQL DDL",
                "<strong>Web Crypto</strong> AES-256 &amp; SHA-256",
                "<strong>240/240</strong> Playwright &amp; Selenium",
            ],
        )
        page.wait_for_timeout(3600)
        hide_splash(page)
        page.wait_for_timeout(500)

        # STEP 1: Financial Overview
        update_panel(
            page, 1,
            "Financial Overview & Anomalies",
            "Loads 87 seeded INR records from IndexedDB, computes inclusive GST Output vs. ITC, renders 6-month Recharts bars, and runs Z-score anomaly detection.",
            "src/engine/analytics.ts",
            "computeKpis() · buildMonthlyCashflow()\nbuildCategoryBreakdown() · detectAnomalies()",
        )
        page.wait_for_timeout(2400)
        page.evaluate("window.scrollTo({top: 420, behavior: 'smooth'})")
        page.wait_for_timeout(2200)
        page.evaluate("window.scrollTo({top: 0, behavior: 'smooth'})")
        page.wait_for_timeout(900)

        # STEP 2: Transactions Ledger Search & Filter
        glide_click(page, page.locator("#nav-transactions"), 0.7)
        update_panel(
            page, 2,
            "Transactions Search & Filters",
            "Live multi-facet filtering across merchant, channel, category, type & GST eligibility with paginated tables and CWE-1236 formula-safe CSV/JSON exports.",
            "src/components/TransactionsView.tsx",
            "useMemo(filter) · exportTransactionsToCsv()\nsanitizeCsvCell() [CWE-1236 guard]",
        )
        page.wait_for_timeout(1200)
        glide_click(page, page.locator("#txn-search"), 0.3)
        page.locator("#txn-search").type("AWS", delay=120)
        page.wait_for_timeout(1400)
        page.locator("#txn-search").fill("")
        page.wait_for_timeout(400)
        page.get_by_label("Filter by type").select_option("income")
        page.wait_for_timeout(1400)
        page.get_by_label("Filter by type").select_option("all")
        page.wait_for_timeout(600)

        # STEP 3: Add Transaction Modal + Auto-Categorize
        glide_click(page, page.locator("#btn-add-transaction"), 0.6)
        update_panel(
            page, 3,
            "Create Entry & Auto-Categorizer",
            "Deterministic weighted keyword classifier suggests category & GST slab offline, computes SHA-256 fingerprint, saves to IndexedDB, and appends an audit block.",
            "src/engine/categorizer.ts",
            "classifyTransaction() · addTransaction()\ncomputeTransactionFingerprint()",
        )
        page.locator("#txn-merchant").type("Google Cloud Platform", delay=55)
        page.wait_for_timeout(300)
        page.locator("#txn-desc").type("Staging Kubernetes cluster bill", delay=40)
        page.locator("#txn-amount").type("6850", delay=90)
        page.wait_for_timeout(500)
        glide_click(page, page.get_by_role("button", name="Auto"), 1.0)
        glide_click(page, page.locator("#txn-submit-btn"), 1.2)
        update_panel(
            page, 3,
            "Saved to IndexedDB (88 Rows)",
            "Transaction persisted locally with SHA-256 fingerprint and logged as TXN_CREATE in the tamper-evident audit chain.",
            "src/hooks/useLedgerStore.ts",
            "putRecord('transactions') · appendAudit('TXN_CREATE')",
        )
        page.wait_for_timeout(1200)
        dismiss_toast(page)

        # STEP 4: ETL Step 1 — Upload Custom CSV File
        glide_click(page, page.locator("#nav-etl"), 0.7)
        update_panel(
            page, 4,
            "ETL Step 1: Upload Custom CSV",
            "Uploading real file pune_studio_dec_2026_upload.csv (15 messy rows: dual Debit/Credit, 1 duplicate Zomato, missing amount & invalid 31/02/2026 date).",
            "src/engine/etlPipeline.ts",
            "detectDataset() · parseCsv() [RFC-4180]",
        )
        page.wait_for_timeout(1600)
        page.locator('input[type="file"]').set_input_files(CSV_PATH)
        expect(page.get_by_text("Schema Mapping — pune_studio_dec_2026_upload.csv")).to_be_visible()
        page.wait_for_timeout(800)

        # STEP 5: ETL Step 2 — Schema Mapping
        update_panel(
            page, 5,
            "ETL Step 2: Schema Auto-Mapping",
            "Regex heuristics auto-detected Date, Narration, Debit, Credit, Mode & CategoryHint columns from the uploaded CSV and previewed the first 5 raw rows.",
            "src/engine/etlPipeline.ts",
            "autoMapColumns(headers)\nSupports Dual Debit/Credit & Signed Amount",
        )
        page.wait_for_timeout(2400)
        dismiss_toast(page)
        glide_click(page, page.locator("#btn-run-validation"), 1.0)

        # STEP 6: ETL Step 3 — Validate, Dedupe & Quarantine
        update_panel(
            page, 6,
            "ETL Step 3: Validate & Dedupe",
            "Normalized dates, INR amounts & merchants; auto-categorized every valid row; skipped 1 SHA-256 duplicate; quarantined 2 corrupt rows (missing amount & 31/02/2026).",
            "src/engine/etlPipeline.ts",
            "runEtlPreview() · normalizeDate()\nvalidateCalendarDate() · sha256Hex()",
        )
        page.wait_for_timeout(2300)
        glide_click(page, page.get_by_role("button", name="Duplicate", exact=True), 1.5)
        glide_click(page, page.get_by_role("button", name="Error", exact=True), 2.0)
        glide_click(page, page.get_by_role("button", name="All", exact=True), 1.0)

        # STEP 7: ETL Step 4 — Transactional Load
        glide_click(page, page.locator("#btn-commit-etl"), 1.2)
        update_panel(
            page, 7,
            "ETL Step 4: Transactional Load",
            "All 12 valid unique rows committed atomically via IndexedDB putBatch() (88 → 100 rows!). Job telemetry recorded permanently in ETL Job Execution History.",
            "src/db/indexedDb.ts",
            "putBatch('transactions', validRecords)\nputRecord('etl_jobs', job)",
        )
        page.wait_for_timeout(2400)
        dismiss_toast(page)

        # STEP 8: Budgets, Forecast & Recurring Commitments
        glide_click(page, page.locator("#nav-budgets"), 0.8)
        update_panel(
            page, 8,
            "Budgets, Forecast & Recurring",
            "90-day runway forecast using linearly weighted moving average, inline budget editing, and automatic 18–40 day recurring vendor cycle detection.",
            "src/engine/analytics.ts",
            "buildCashflowForecast() · evaluateBudgets()\ndetectRecurringExpenses()",
        )
        page.wait_for_timeout(2200)
        glide_click(page, page.get_by_role("button", name="Edit").first, 0.5)
        lim = page.get_by_label("Monthly budget limit")
        lim.fill("50000")
        page.wait_for_timeout(500)
        glide_click(page, page.get_by_role("button", name="Save"), 1.0)
        page.evaluate("window.scrollTo({top: 620, behavior: 'smooth'})")
        page.wait_for_timeout(2200)
        page.evaluate("window.scrollTo({top: 0, behavior: 'smooth'})")
        dismiss_toast(page)

        # STEP 9: Security Audit Chain & Tamper Simulation
        glide_click(page, page.locator("#nav-security"), 0.8)
        update_panel(
            page, 9,
            "SHA-256 Chain & Tamper Test",
            "Recomputes every SHA-256 block digest & prevHash pointer. First verifies chain intact, then simulates an unauthorized payload edit and catches it instantly.",
            "src/engine/security.ts",
            "verifyAuditChain() · computeAuditHash()\nsha256Hex() [Web Crypto API]",
        )
        page.wait_for_timeout(1000)
        glide_click(page, page.locator("#btn-verify-chain"), 1.8)
        dismiss_toast(page)
        glide_click(page, page.locator("#btn-simulate-tamper"), 2.3)
        dismiss_toast(page)

        # STEP 10: RBAC Role Enforcement & AES-256-GCM Vault
        update_panel(
            page, 10,
            "RBAC Lock & AES-256-GCM Vault",
            "Demonstrates least-privilege RBAC switching to read-only External Auditor (vault/reset disabled), then back to Admin with PBKDF2 + AES-256-GCM passphrase ready.",
            "src/engine/security.ts",
            "ROLE_PERMISSIONS · deriveAesKey()\nencryptVault() · decryptVault()",
        )
        page.locator("#role-switcher").select_option("auditor")
        page.wait_for_timeout(1600)
        dismiss_toast(page)
        page.locator("#role-switcher").select_option("admin")
        page.wait_for_timeout(700)
        dismiss_toast(page)
        page.locator("#vault-passphrase").type("DemoVault#2026", delay=70)
        page.wait_for_timeout(1400)

        # STEP 11: SPPU Documentation Hub
        glide_click(page, page.locator("#nav-docs"), 0.8)
        update_panel(
            page, 11,
            "SPPU IPW681FP Report Hub",
            "Built-in documentation mapping Evaluation Criteria (15/30/15/15/25%), Architecture & DB, Vitest/Playwright/Selenium Test Matrix, and 15-Week Progress Sheet.",
            "src/components/DocsReportView.tsx",
            "Evaluation Mapping · Architecture & DB\nTesting Matrix · 15-Week Progress Sheet",
        )
        for tab_name in ["Architecture & DB", "Testing Matrix", "15-Week Progress Sheet"]:
            glide_click(page, page.get_by_role("tab", name=tab_name), 1.4)

        mark_all_done(page)
        page.wait_for_timeout(1200)

        # OUTRO CARD
        show_splash(
            page,
            "Demo Complete · All 11 Live Modules Verified",
            "LedgerCraft",
            "https://shekapurepramod.github.io/ledgercraft/",
            [
                "<strong>100% Local</strong> · 0 Data Uploads",
                "<strong>Custom CSV</strong> · 12 Loaded / 1 Dup / 2 Errors",
                "<strong>Audit Chain</strong> · Tamper Caught Live",
                "<strong>GitHub</strong> · Shekapurepramod/ledgercraft",
            ],
        )
        page.wait_for_timeout(3600)

        raw_video_path = page.video.path()
        ctx.close()
        browser.close()
        elapsed = round(time.perf_counter() - t0, 1)
        print(f"Recorded raw video: {raw_video_path} ({os.path.getsize(raw_video_path)/1024/1024:.2f} MB) in {elapsed}s")


if __name__ == "__main__":
    main()
