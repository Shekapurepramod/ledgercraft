"""
LedgerCraft 10x End-to-End Automated Test Suite — Selenium WebDriver (Chrome)
Tests live GitHub Pages deployment across 12 comprehensive test cases x 10 fresh browser sessions.
Outputs detailed JSON report to tests/e2e/selenium_results.json.
"""
import json
import os
import time
from datetime import datetime, timezone
from selenium import webdriver
from selenium.webdriver.chrome.options import Options
from selenium.webdriver.common.by import By
from selenium.webdriver.common.keys import Keys
from selenium.webdriver.support.ui import WebDriverWait, Select
from selenium.webdriver.support import expected_conditions as EC

BASE_URL = os.environ.get("TARGET_URL", "https://shekapurepramod.github.io/ledgercraft/")
ITERATIONS = int(os.environ.get("E2E_ITERATIONS", "10"))
CHROME_PATH = "/usr/bin/google-chrome"
OUT_PATH = os.path.join(os.path.dirname(__file__), "selenium_results.json")


def run_case(name: str, fn):
    start = time.perf_counter()
    try:
        detail = fn() or "OK"
        ms = round((time.perf_counter() - start) * 1000, 1)
        return {"id": name.split(":")[0], "name": name, "status": "PASS", "duration_ms": ms, "detail": str(detail)}
    except Exception as exc:
        ms = round((time.perf_counter() - start) * 1000, 1)
        return {"id": name.split(":")[0], "name": name, "status": "FAIL", "duration_ms": ms, "detail": f"{type(exc).__name__}: {str(exc)[:260]}"}


def build_driver():
    opts = Options()
    opts.binary_location = CHROME_PATH
    opts.add_argument("--headless=new")
    opts.add_argument("--no-sandbox")
    opts.add_argument("--disable-dev-shm-usage")
    opts.add_argument("--window-size=1440,900")
    opts.set_capability("goog:loggingPrefs", {"browser": "SEVERE"})
    driver = webdriver.Chrome(options=opts)
    driver.set_page_load_timeout(25)
    return driver


def execute_iteration(iteration: int):
    iter_start = time.perf_counter()
    driver = build_driver()
    wait = WebDriverWait(driver, 12)
    cases = []
    console_errors = []

    def wait_text(text: str, timeout: int = 12):
        WebDriverWait(driver, timeout).until(
            lambda d: text in d.find_element(By.TAG_NAME, "body").text
        )

    def react_clear(el):
        el.click()
        el.send_keys(Keys.CONTROL, "a")
        el.send_keys(Keys.BACKSPACE)

    def tc01_boot_seo_seed():
        driver.get(BASE_URL)
        wait.until(EC.text_to_be_present_in_element((By.TAG_NAME, "h1"), "Financial Overview"))
        assert "LedgerCraft" in driver.title, f"Unexpected title: {driver.title}"
        desc = driver.find_element(By.CSS_SELECTOR, 'meta[name="description"]').get_attribute("content") or ""
        assert len(desc) > 40, "Meta description missing"
        csp = driver.find_element(By.CSS_SELECTOR, 'meta[http-equiv="Content-Security-Policy"]').get_attribute("content") or ""
        assert "default-src 'self'" in csp, "CSP header missing"
        pill = driver.find_element(By.CSS_SELECTOR, ".storage-pill").text
        assert "IndexedDB" in pill and "87 rows local" in pill, f"Unexpected storage pill: {pill}"
        return "Seeded 87 rows in IndexedDB; CSP & meta verified"

    def tc02_overview_kpis_charts_anomalies():
        kpis = driver.find_elements(By.CSS_SELECTOR, ".kpi-card")
        assert len(kpis) == 4, f"Expected 4 KPI cards, got {len(kpis)}"
        assert "₹" in kpis[0].text, "INR symbol missing"
        assert "6-month net" in kpis[2].text, "Net Cashflow meta missing"
        wait.until(lambda d: len(d.find_elements(By.CSS_SELECTOR, ".recharts-bar-rectangle")) >= 6)
        bars = len(driver.find_elements(By.CSS_SELECTOR, ".recharts-bar-rectangle"))
        anomalies = len(driver.find_elements(By.CSS_SELECTOR, ".alert-item"))
        assert anomalies >= 1, "Expected anomaly alerts"
        return f"4 KPIs, {bars} chart bars, {anomalies} anomaly alerts"

    def tc03_transactions_search_filter():
        driver.find_element(By.ID, "nav-transactions").click()
        wait.until(EC.text_to_be_present_in_element((By.TAG_NAME, "h1"), "Transactions Ledger"))
        rows_initial = len(driver.find_elements(By.CSS_SELECTOR, "tbody tr"))
        assert rows_initial == 12, f"Expected 12 paginated rows, got {rows_initial}"
        search = driver.find_element(By.ID, "txn-search")
        search.send_keys("AWS")
        time.sleep(0.15)
        aws_rows = len(driver.find_elements(By.CSS_SELECTOR, "tbody tr"))
        assert 1 <= aws_rows <= 12 and "AWS" in driver.find_element(By.CSS_SELECTOR, "tbody").text
        react_clear(search)
        wait_text("87 matching records")
        Select(driver.find_element(By.CSS_SELECTOR, 'select[aria-label="Filter by type"]')).select_by_value("income")
        wait_text("12 matching records")
        Select(driver.find_element(By.CSS_SELECTOR, 'select[aria-label="Filter by type"]')).select_by_value("all")
        wait_text("87 matching records")
        return f"Search AWS ({aws_rows} rows) & income filter (12 records) OK"

    def tc04_transactions_crud_lifecycle():
        driver.find_element(By.ID, "btn-add-transaction").click()
        wait.until(EC.visibility_of_element_located((By.ID, "txn-merchant")))
        driver.find_element(By.ID, "txn-merchant").send_keys("SE Smoke Vendor")
        driver.find_element(By.ID, "txn-desc").send_keys("Automated Selenium CRUD check")
        driver.find_element(By.ID, "txn-amount").send_keys("1234.50")
        driver.find_element(By.ID, "txn-submit-btn").click()
        wait_text("88 rows local")

        search = driver.find_element(By.ID, "txn-search")
        react_clear(search)
        search.send_keys("SE Smoke Vendor")
        wait.until(EC.element_to_be_clickable((By.CSS_SELECTOR, 'button[aria-label="Edit SE Smoke Vendor"]'))).click()
        amt = wait.until(EC.visibility_of_element_located((By.ID, "txn-amount")))
        react_clear(amt)
        amt.send_keys("2345.00")
        driver.find_element(By.ID, "txn-submit-btn").click()
        wait.until(lambda d: "2,345.00" in d.find_element(By.CSS_SELECTOR, "tbody").text)

        driver.find_element(By.CSS_SELECTOR, 'button[aria-label="Delete SE Smoke Vendor"]').click()
        wait_text("87 rows local")
        react_clear(driver.find_element(By.ID, "txn-search"))
        return "Create (87→88), Edit (2,345.00), Delete (88→87) OK"

    def tc05_etl_csv_pipeline():
        driver.find_element(By.ID, "nav-etl").click()
        wait.until(EC.text_to_be_present_in_element((By.TAG_NAME, "h1"), "ETL Pipeline Studio"))
        driver.find_element(By.ID, "btn-load-sample-csv").click()
        wait_text("Schema Mapping — messy_upi_statement.csv")
        driver.find_element(By.ID, "btn-run-validation").click()
        wait.until(EC.visibility_of_element_located((By.ID, "btn-commit-etl")))
        vals = [el.text.strip() for el in driver.find_elements(By.CSS_SELECTOR, ".kpi-card .kpi-value")]
        assert vals[0] == "16" and vals[1] == "1" and vals[2] == "2", f"Unexpected ETL counts: {vals}"
        driver.find_element(By.ID, "btn-commit-etl").click()
        wait_text("ETL Batch Committed Successfully")
        wait_text("103 rows local")
        return f"CSV ETL: 16 loaded, 1 dup, 2 errors ({vals[3]})"

    def tc06_etl_json_pipeline():
        driver.find_element(By.XPATH, "//button[contains(., 'Run Another Import')]").click()
        wait.until(EC.element_to_be_clickable((By.ID, "btn-load-sample-json"))).click()
        wait_text("Schema Mapping — sme_card_batch.json")
        driver.find_element(By.ID, "btn-run-validation").click()
        wait.until(EC.visibility_of_element_located((By.ID, "btn-commit-etl")))
        vals = [el.text.strip() for el in driver.find_elements(By.CSS_SELECTOR, ".kpi-card .kpi-value")]
        assert vals[0] == "5" and vals[2] == "1", f"Unexpected JSON ETL counts: {vals}"
        driver.find_element(By.ID, "btn-commit-etl").click()
        wait_text("ETL Batch Committed Successfully")
        wait_text("108 rows local")
        return "JSON ETL: 5 loaded, 1 NaN error quarantined (108 total)"

    def tc07_budgets_forecast_recurring():
        driver.find_element(By.ID, "nav-budgets").click()
        wait.until(EC.text_to_be_present_in_element((By.TAG_NAME, "h1"), "Budgets & Cashflow Forecast"))
        wait.until(lambda d: len(d.find_elements(By.CSS_SELECTOR, ".recharts-area-curve")) >= 1)
        driver.find_element(By.XPATH, "//button[normalize-space()='Edit']").click()
        lim = wait.until(EC.visibility_of_element_located((By.CSS_SELECTOR, 'input[aria-label="Monthly budget limit"]')))
        react_clear(lim)
        lim.send_keys("35000")
        driver.find_element(By.XPATH, "//button[contains(., 'Save')]").click()
        wait_text("₹35,000")
        rec_rows = len(driver.find_elements(By.CSS_SELECTOR, "tbody tr"))
        assert rec_rows >= 5, f"Expected >=5 recurring rows, got {rec_rows}"
        return f"Forecast curve OK; inline budget edit saved; {rec_rows} recurring rows"

    def tc08_rbac_role_enforcement():
        Select(driver.find_element(By.ID, "role-switcher")).select_by_value("accountant")
        driver.find_element(By.ID, "nav-transactions").click()
        wait.until(EC.text_to_be_present_in_element((By.TAG_NAME, "h1"), "Transactions Ledger"))
        add_btn = driver.find_element(By.ID, "btn-add-transaction")
        assert add_btn.is_enabled(), "Accountant should be able to add"
        del_btn = driver.find_element(By.CSS_SELECTOR, "button.icon-btn.danger")
        assert not del_btn.is_enabled(), "Accountant should NOT be able to delete"

        Select(driver.find_element(By.ID, "role-switcher")).select_by_value("auditor")
        wait.until(lambda d: not d.find_element(By.ID, "btn-add-transaction").is_enabled())
        driver.find_element(By.ID, "nav-etl").click()
        wait_text("is read-only")
        Select(driver.find_element(By.ID, "role-switcher")).select_by_value("admin")
        return "RBAC enforced across Admin, Accountant & Auditor"

    def tc09_security_audit_chain_and_tamper():
        driver.find_element(By.ID, "nav-security").click()
        wait.until(EC.text_to_be_present_in_element((By.TAG_NAME, "h1"), "Security, RBAC & Audit Trail"))
        driver.find_element(By.ID, "btn-verify-chain").click()
        wait_text("Audit Chain Verified")
        kpi_val = driver.find_elements(By.CSS_SELECTOR, ".kpi-card .kpi-value")[3].text.strip()
        assert kpi_val.endswith("ms"), f"SHA-256 verify latency KPI not updated: {kpi_val}"
        driver.find_element(By.ID, "btn-simulate-tamper").click()
        wait_text("Integrity Failure at Sequence")
        return f"Chain verified ({kpi_val}) & tamper simulation caught"

    def tc10_sppu_docs_hub_tabs():
        driver.find_element(By.ID, "nav-docs").click()
        wait.until(EC.text_to_be_present_in_element((By.TAG_NAME, "h1"), "SPPU Project Documentation Hub"))
        for tab_name, expected_text in [
            ("Evaluation Mapping", "Innovation & Problem Definition"),
            ("Architecture & DB", "Layered Client-Side"),
            ("Testing Matrix", "etlPipeline.test.ts"),
            ("15-Week Progress Sheet", "Week 13–15"),
        ]:
            driver.find_element(By.XPATH, f"//button[@role='tab' and normalize-space()='{tab_name}']").click()
            wait_text(expected_text)
        return "All 4 SPPU IPW681FP documentation tabs verified"

    def tc11_responsive_mobile_viewport():
        try:
            driver.set_window_size(390, 844)
            time.sleep(0.3)
            assert driver.find_element(By.CSS_SELECTOR, ".mobile-topbar").is_displayed()
            driver.find_element(By.CSS_SELECTOR, 'button[aria-label="Open navigation menu"]').click()
            wait.until(lambda d: "open" in d.find_element(By.CSS_SELECTOR, "aside.sidebar").get_attribute("class"))
            time.sleep(0.3)
            wait.until(EC.element_to_be_clickable((By.ID, "nav-overview"))).click()
            time.sleep(0.25)
            overflow = driver.execute_script("return document.documentElement.scrollWidth > window.innerWidth + 2;")
            assert not overflow, "Horizontal overflow detected at 390px"
            return "Mobile drawer OK & zero horizontal overflow at 390px"
        finally:
            driver.set_window_size(1440, 900)
            time.sleep(0.2)

    def tc12_hash_reload_and_reset_integrity():
        driver.find_element(By.ID, "nav-budgets").click()
        wait.until(EC.text_to_be_present_in_element((By.TAG_NAME, "h1"), "Budgets & Cashflow Forecast"))
        driver.refresh()
        wait.until(EC.text_to_be_present_in_element((By.TAG_NAME, "h1"), "Budgets & Cashflow Forecast"))
        driver.find_element(By.ID, "nav-security").click()
        wait.until(EC.text_to_be_present_in_element((By.TAG_NAME, "h1"), "Security, RBAC & Audit Trail"))
        driver.find_element(By.XPATH, "//button[contains(., 'Reset Demo Data')]").click()
        wait_text("87 rows local")
        try:
            logs = driver.get_log("browser")
            for entry in logs:
                msg = entry.get("message", "")
                if "fonts.googleapis.com" in msg or "fonts.gstatic.com" in msg:
                    continue
                console_errors.append(msg)
        except Exception:
            pass
        assert len(console_errors) == 0, f"Browser SEVERE logs: {console_errors}"
        return "Hash route survived reload; reset back to 87 rows; 0 SEVERE logs"

    try:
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
    finally:
        driver.quit()

    passed = sum(1 for c in cases if c["status"] == "PASS")
    failed = len(cases) - passed
    return {
        "iteration": iteration,
        "duration_ms": round((time.perf_counter() - iter_start) * 1000, 1),
        "passed": passed,
        "failed": failed,
        "console_errors": console_errors,
        "cases": cases,
    }


def main():
    print(f"[Selenium] Running {ITERATIONS} iterations against {BASE_URL}")
    t0 = time.perf_counter()
    iterations_out = []

    for i in range(1, ITERATIONS + 1):
        res = execute_iteration(i)
        iterations_out.append(res)
        status = "PASS" if res["failed"] == 0 else "FAIL"
        print(f"  Run {i:02d}/{ITERATIONS}: {status} ({res['passed']}/{len(res['cases'])}) in {res['duration_ms']}ms")
        if res["failed"]:
            for c in res["cases"]:
                if c["status"] == "FAIL":
                    print(f"     FAILED {c['id']}: {c['detail']}")

    total_cases = sum(len(r["cases"]) for r in iterations_out)
    total_passed = sum(r["passed"] for r in iterations_out)
    total_failed = sum(r["failed"] for r in iterations_out)
    summary = {
        "tool": "Selenium",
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
    print(f"[Selenium] DONE: {total_passed}/{total_cases} passed ({summary['pass_rate_pct']}%) in {summary['total_duration_sec']}s -> {OUT_PATH}")


if __name__ == "__main__":
    main()
