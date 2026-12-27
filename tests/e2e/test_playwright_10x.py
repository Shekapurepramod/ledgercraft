"""
LedgerCraft 10x End-to-End Automated Test Suite — Playwright (Chromium)
Tests live GitHub Pages deployment across 12 comprehensive test cases x 10 fresh browser contexts.
Outputs detailed JSON report to tests/e2e/playwright_results.json.
"""
import json
import os
import time
from datetime import datetime, timezone
from playwright.sync_api import sync_playwright, expect

BASE_URL = os.environ.get("TARGET_URL", "https://shekapurepramod.github.io/ledgercraft/")
ITERATIONS = int(os.environ.get("E2E_ITERATIONS", "10"))
CHROME_PATH = "/usr/bin/google-chrome"
OUT_PATH = os.path.join(os.path.dirname(__file__), "playwright_results.json")


def run_case(name: str, fn):
    start = time.perf_counter()
    try:
        detail = fn() or "OK"
        ms = round((time.perf_counter() - start) * 1000, 1)
        return {"id": name.split(":")[0], "name": name, "status": "PASS", "duration_ms": ms, "detail": str(detail)}
    except Exception as exc:
        ms = round((time.perf_counter() - start) * 1000, 1)
        return {"id": name.split(":")[0], "name": name, "status": "FAIL", "duration_ms": ms, "detail": f"{type(exc).__name__}: {str(exc)[:260]}"}


def execute_iteration(browser, iteration: int):
    iter_start = time.perf_counter()
    console_errors = []
    page_errors = []
    ctx = browser.new_context(viewport={"width": 1440, "height": 900})
    page = ctx.new_page()
    page.set_default_timeout(12000)

    def on_console(msg):
        if msg.type == "error":
            text = msg.text
            loc_url = (msg.location or {}).get("url", "") if isinstance(msg.location, dict) else ""
            # Ignore sandbox-blocked external Google Fonts fetch noise
            if (
                "fonts.googleapis.com" in text
                or "fonts.gstatic.com" in text
                or "fonts.googleapis.com" in loc_url
                or "fonts.gstatic.com" in loc_url
                or ("Access to CSS stylesheet" in text and "fonts.googleapis.com" in text)
                or ("blocked by CORS policy" in text and "local" in text and "shekapurepramod.github.io" in text)
            ):
                return
            console_errors.append(f"{text} [{loc_url}]")

    page.on("console", on_console)
    page.on("pageerror", lambda err: page_errors.append(str(err)))

    cases = []

    def tc01_boot_seo_seed():
        page.goto(BASE_URL, wait_until="domcontentloaded", timeout=25000)
        expect(page.get_by_role("heading", name="Financial Overview")).to_be_visible()
        title = page.title()
        assert "LedgerCraft" in title, f"Unexpected title: {title}"
        desc = page.locator('meta[name="description"]').get_attribute("content") or ""
        assert len(desc) > 40, "Meta description missing or too short"
        csp = page.locator('meta[http-equiv="Content-Security-Policy"]').get_attribute("content") or ""
        assert "default-src 'self'" in csp, "CSP meta missing"
        storage_text = page.locator(".storage-pill").inner_text()
        assert "IndexedDB" in storage_text and "87 rows local" in storage_text, f"Unexpected seed pill: {storage_text}"
        return f"Seeded 87 rows in IndexedDB; CSP & meta verified"

    def tc02_overview_kpis_charts_anomalies():
        kpis = page.locator(".kpi-card")
        assert kpis.count() == 4, f"Expected 4 KPI cards, got {kpis.count()}"
        assert "₹" in kpis.nth(0).inner_text(), "INR symbol missing on KPI"
        assert "6-month net" in kpis.nth(2).inner_text(), "Net Cashflow meta missing"
        bar_rects = page.locator(".recharts-bar-rectangle").count()
        assert bar_rects >= 6, f"Expected >=6 bar chart rectangles, got {bar_rects}"
        anomalies = page.locator(".alert-item").count()
        assert anomalies >= 1, "Expected anomaly alerts to render"
        return f"4 KPIs, {bar_rects} chart bars, {anomalies} anomaly alerts"

    def tc03_transactions_search_filter():
        page.locator("#nav-transactions").click()
        expect(page.get_by_role("heading", name="Transactions Ledger")).to_be_visible()
        rows_initial = page.locator("tbody tr").count()
        assert rows_initial == 12, f"Expected 12 paginated rows, got {rows_initial}"
        page.locator("#txn-search").fill("AWS")
        page.wait_for_timeout(150)
        aws_rows = page.locator("tbody tr").count()
        assert 1 <= aws_rows <= 12, f"Expected AWS rows, got {aws_rows}"
        assert "AWS" in page.locator("tbody").inner_text()
        page.locator("#txn-search").fill("")
        page.get_by_label("Filter by type").select_option("income")
        page.wait_for_timeout(100)
        assert "12 matching records" in page.locator(".page-subtitle").inner_text()
        page.get_by_label("Filter by type").select_option("all")
        return f"Search AWS ({aws_rows} rows) & income filter (12 records) OK"

    def tc04_transactions_crud_lifecycle():
        page.locator("#btn-add-transaction").click()
        expect(page.get_by_role("heading", name="Record New Transaction")).to_be_visible()
        page.locator("#txn-merchant").fill("PW Smoke Vendor")
        page.locator("#txn-desc").fill("Automated Playwright CRUD check")
        page.locator("#txn-amount").fill("1234.50")
        page.locator("#txn-submit-btn").click()
        expect(page.get_by_text("88 rows local")).to_be_visible()

        page.locator("#txn-search").fill("PW Smoke Vendor")
        page.wait_for_timeout(150)
        page.get_by_role("button", name="Edit PW Smoke Vendor").click()
        expect(page.get_by_role("heading", name="Edit Transaction")).to_be_visible()
        page.locator("#txn-amount").fill("2345.00")
        page.locator("#txn-submit-btn").click()
        expect(page.locator("tbody")).to_contain_text("2,345.00")

        page.get_by_role("button", name="Delete PW Smoke Vendor").click()
        expect(page.get_by_text("87 rows local")).to_be_visible()
        page.locator("#txn-search").fill("")
        return "Create (87→88), Edit (2,345.00), Delete (88→87) OK"

    def tc05_etl_csv_pipeline():
        page.locator("#nav-etl").click()
        expect(page.get_by_role("heading", name="ETL Pipeline Studio")).to_be_visible()
        page.locator("#btn-load-sample-csv").click()
        expect(page.get_by_text("Schema Mapping — messy_upi_statement.csv")).to_be_visible()
        page.locator("#btn-run-validation").click()
        expect(page.locator("#btn-commit-etl")).to_be_visible()
        kpis = page.locator(".kpi-card .kpi-value")
        valid_c = kpis.nth(0).inner_text().strip()
        dup_c = kpis.nth(1).inner_text().strip()
        err_c = kpis.nth(2).inner_text().strip()
        speed = kpis.nth(3).inner_text().strip()
        assert valid_c == "16" and dup_c == "1" and err_c == "2", f"Unexpected ETL counts: {valid_c}/{dup_c}/{err_c}"
        page.locator("#btn-commit-etl").click()
        expect(page.get_by_text("ETL Batch Committed Successfully")).to_be_visible()
        expect(page.get_by_text("103 rows local")).to_be_visible()
        return f"CSV ETL: 16 loaded, 1 dup, 2 errors ({speed})"

    def tc06_etl_json_pipeline():
        page.get_by_role("button", name="Run Another Import").click()
        page.locator("#btn-load-sample-json").click()
        expect(page.get_by_text("Schema Mapping — sme_card_batch.json")).to_be_visible()
        page.locator("#btn-run-validation").click()
        expect(page.locator("#btn-commit-etl")).to_be_visible()
        kpis = page.locator(".kpi-card .kpi-value")
        valid_c = kpis.nth(0).inner_text().strip()
        err_c = kpis.nth(2).inner_text().strip()
        assert valid_c == "5" and err_c == "1", f"Unexpected JSON ETL counts: valid={valid_c}, err={err_c}"
        page.locator("#btn-commit-etl").click()
        expect(page.get_by_text("ETL Batch Committed Successfully")).to_be_visible()
        expect(page.get_by_text("108 rows local")).to_be_visible()
        return "JSON ETL: 5 loaded, 1 NaN error quarantined (108 total)"

    def tc07_budgets_forecast_recurring():
        page.locator("#nav-budgets").click()
        expect(page.get_by_role("heading", name="Budgets & Cashflow Forecast")).to_be_visible()
        area = page.locator(".recharts-area-curve").count()
        assert area >= 1, "Forecast area chart curve missing"
        edit_btn = page.get_by_role("button", name="Edit").first
        edit_btn.click()
        limit_input = page.get_by_label("Monthly budget limit")
        limit_input.fill("35000")
        page.get_by_role("button", name="Save").click()
        expect(page.get_by_text("₹35,000").first).to_be_visible()
        rec_rows = page.locator("tbody tr").count()
        assert rec_rows >= 5, f"Expected >=5 recurring rows, got {rec_rows}"
        return f"Forecast curve OK; inline budget edit saved; {rec_rows} recurring rows"

    def tc08_rbac_role_enforcement():
        page.locator("#role-switcher").select_option("accountant")
        page.locator("#nav-transactions").click()
        expect(page.locator("#btn-add-transaction")).to_be_enabled()
        first_del = page.locator("button.icon-btn.danger").first
        assert first_del.is_disabled(), "Accountant should NOT be able to delete transactions"

        page.locator("#role-switcher").select_option("auditor")
        expect(page.locator("#btn-add-transaction")).to_be_disabled()
        page.locator("#nav-etl").click()
        expect(page.get_by_text("is read-only")).to_be_visible()
        page.locator("#role-switcher").select_option("admin")
        return "RBAC enforced across Admin, Accountant & Auditor"

    def tc09_security_audit_chain_and_tamper():
        page.locator("#nav-security").click()
        expect(page.get_by_role("heading", name="Security, RBAC & Audit Trail")).to_be_visible()
        page.locator("#btn-verify-chain").click()
        expect(page.get_by_text("Audit Chain Verified")).to_be_visible()
        verify_kpi = page.locator(".kpi-card .kpi-value").nth(3).inner_text().strip()
        assert verify_kpi.endswith("ms"), f"Verify latency KPI not updated: {verify_kpi}"
        page.locator("#btn-simulate-tamper").click()
        expect(page.get_by_text("Integrity Failure at Sequence")).to_be_visible()
        return f"Chain verified ({verify_kpi}) & tamper simulation caught"

    def tc10_sppu_docs_hub_tabs():
        page.locator("#nav-docs").click()
        expect(page.get_by_role("heading", name="SPPU Project Documentation Hub")).to_be_visible()
        for tab_name, expected_text in [
            ("Evaluation Mapping", "Innovation & Problem Definition"),
            ("Architecture & DB", "Layered Client-Side"),
            ("Testing Matrix", "etlPipeline.test.ts"),
            ("15-Week Progress Sheet", "Week 13–15"),
        ]:
            page.get_by_role("tab", name=tab_name).click()
            expect(page.get_by_text(expected_text).first).to_be_visible()
        return "All 4 SPPU IPW681FP documentation tabs verified"

    def tc11_responsive_mobile_viewport():
        page.set_viewport_size({"width": 390, "height": 844})
        page.wait_for_timeout(150)
        expect(page.locator(".mobile-topbar")).to_be_visible()
        page.get_by_label("Open navigation menu").click()
        expect(page.locator("aside.sidebar.open")).to_be_visible()
        page.locator("#nav-overview").click()
        page.wait_for_timeout(150)
        overflow = page.evaluate("document.documentElement.scrollWidth > window.innerWidth + 2")
        assert not overflow, "Horizontal page overflow detected on 390x844 mobile viewport"
        page.set_viewport_size({"width": 1440, "height": 900})
        return "Mobile drawer OK & zero horizontal overflow at 390x844"

    def tc12_hash_reload_and_reset_integrity():
        page.locator("#nav-budgets").click()
        expect(page.get_by_role("heading", name="Budgets & Cashflow Forecast")).to_be_visible()
        page.reload(wait_until="domcontentloaded")
        expect(page.get_by_role("heading", name="Budgets & Cashflow Forecast")).to_be_visible()
        page.locator("#nav-security").click()
        page.get_by_role("button", name="Reset Demo Data").click()
        expect(page.get_by_text("87 rows local")).to_be_visible()
        assert len(page_errors) == 0, f"Uncaught page errors: {page_errors}"
        assert len(console_errors) == 0, f"Console errors: {console_errors}"
        return "Hash route survived reload; reset back to 87 rows; 0 console/page errors"

    for label, fn in [
        ("TC-01: Boot, SEO Metadata & IndexedDB Seed", tc01_boot_seo_seed),
        ("TC-02: Overview KPIs, Chart & Anomalies", tc02_overview_kpis_charts_anomalies),
        ("TC-03: Transactions Search & Filtering", tc03_transactions_search_filter),
        ("TC-04: Transactions CRUD (Create/Edit/Delete)", tc04_transactions_crud_lifecycle),
        ("TC-05: ETL CSV 4-Stage Pipeline & Dedupe", tc05_etl_csv_pipeline),
        ("TC-06: ETL JSON Pipeline & NaN Quarantine", tc06_etl_json_pipeline),
        ("TC-07: Budgets Edit, Forecast & Recurring", tc07_budgets_forecast_recurring),
        ("TC-08: RBAC Role Enforcement (3 Roles)", tc08_rbac_role_enforcement),
        ("TC-09: SHA-256 Chain Verify & Tamper Alert", tc09_security_audit_chain_and_tamper),
        ("TC-10: SPPU Documentation Hub (4 Tabs)", tc10_sppu_docs_hub_tabs),
        ("TC-11: Mobile 390px Drawer & Overflow", tc11_responsive_mobile_viewport),
        ("TC-12: Hash Reload, Reset & Zero Errors", tc12_hash_reload_and_reset_integrity),
    ]:
        cases.append(run_case(label, fn))

    ctx.close()
    passed = sum(1 for c in cases if c["status"] == "PASS")
    failed = len(cases) - passed
    return {
        "iteration": iteration,
        "duration_ms": round((time.perf_counter() - iter_start) * 1000, 1),
        "passed": passed,
        "failed": failed,
        "console_errors": console_errors,
        "page_errors": page_errors,
        "cases": cases,
    }


def main():
    print(f"[Playwright] Running {ITERATIONS} iterations against {BASE_URL}")
    t0 = time.perf_counter()
    iterations_out = []

    with sync_playwright() as p:
        browser = p.chromium.launch(
            executable_path=CHROME_PATH,
            headless=True,
            args=["--no-sandbox", "--disable-dev-shm-usage"],
        )
        for i in range(1, ITERATIONS + 1):
            res = execute_iteration(browser, i)
            iterations_out.append(res)
            status = "PASS" if res["failed"] == 0 else "FAIL"
            print(f"  Run {i:02d}/{ITERATIONS}: {status} ({res['passed']}/{len(res['cases'])}) in {res['duration_ms']}ms")
            if res["failed"]:
                for c in res["cases"]:
                    if c["status"] == "FAIL":
                        print(f"     FAILED {c['id']}: {c['detail']}")
        browser.close()

    total_cases = sum(len(r["cases"]) for r in iterations_out)
    total_passed = sum(r["passed"] for r in iterations_out)
    total_failed = sum(r["failed"] for r in iterations_out)
    summary = {
        "tool": "Playwright",
        "target_url": BASE_URL,
        "executed_at": datetime.now(timezone.utc).isoformat(),
        "iterations": ITERATIONS,
        "total_duration_sec": round(time.perf_counter() - t0, 2),
        "total_cases": total_cases,
        "total_passed": total_passed,
        "total_failed": total_failed,
        "pass_rate_pct": round((total_passed / total_cases) * 100, 2) if total_cases else 0,
        "runs": iterations_out,
    }
    with open(OUT_PATH, "w", encoding="utf-8") as f:
        json.dump(summary, f, indent=2)
    print(f"[Playwright] DONE: {total_passed}/{total_cases} passed ({summary['pass_rate_pct']}%) in {summary['total_duration_sec']}s -> {OUT_PATH}")


if __name__ == "__main__":
    main()
