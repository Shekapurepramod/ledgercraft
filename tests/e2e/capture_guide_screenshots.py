"""Captures 12 live high-resolution screenshots of LedgerCraft from GitHub Pages."""
import os
import shutil
import time
from playwright.sync_api import sync_playwright, expect

BASE_URL = "https://shekapurepramod.github.io/ledgercraft/"
CHROME_PATH = "/usr/bin/google-chrome"
ARTIFACT_SHOTS = "/home/antigravity/.gemini/jetski/brain/v1/default/jetski_remote_agents_3p_devbox/690775a3-7a0a-49f5-8c1d-a5682d07c23e/screenshots"
REPO_SHOTS = "/home/antigravity/ledgercraft/docs/screenshots"

os.makedirs(ARTIFACT_SHOTS, exist_ok=True)
os.makedirs(REPO_SHOTS, exist_ok=True)

def save_shot(page, name: str, full_page: bool = False):
    out_art = os.path.join(ARTIFACT_SHOTS, name)
    page.screenshot(path=out_art, full_page=full_page)
    shutil.copy2(out_art, os.path.join(REPO_SHOTS, name))
    size_kb = os.path.getsize(out_art) / 1024
    print(f"Captured {name} ({size_kb:.1f} KB, full_page={full_page})")

def main():
    with sync_playwright() as p:
        browser = p.chromium.launch(
            executable_path=CHROME_PATH,
            headless=True,
            args=["--no-sandbox", "--disable-dev-shm-usage"],
        )
        ctx = browser.new_context(viewport={"width": 1440, "height": 900}, device_scale_factor=1.5)
        page = ctx.new_page()
        page.set_default_timeout(15000)

        # 1. Overview (full page)
        page.goto(BASE_URL, wait_until="domcontentloaded", timeout=30000)
        expect(page.get_by_role("heading", name="Financial Overview")).to_be_visible()
        page.wait_for_timeout(600)
        save_shot(page, "01_overview_desktop.png", full_page=True)

        # 2. Transactions Ledger
        page.locator("#nav-transactions").click()
        expect(page.get_by_role("heading", name="Transactions Ledger")).to_be_visible()
        page.wait_for_timeout(350)
        save_shot(page, "02_transactions_ledger.png", full_page=False)

        # 3. Record New Transaction Modal (pre-filled with realistic example + Auto category)
        page.locator("#btn-add-transaction").click()
        expect(page.get_by_role("heading", name="Record New Transaction")).to_be_visible()
        page.locator("#txn-merchant").fill("AWS India Cloud Services")
        page.locator("#txn-desc").fill("December staging server usage")
        page.locator("#txn-amount").fill("4250.00")
        page.get_by_role("button", name="Auto").click()
        page.wait_for_timeout(200)
        save_shot(page, "03_add_transaction_modal.png", full_page=False)
        page.get_by_role("button", name="Cancel").click()

        # 4. ETL Step 1: Extract
        page.locator("#nav-etl").click()
        expect(page.get_by_role("heading", name="ETL Pipeline Studio")).to_be_visible()
        page.wait_for_timeout(300)
        save_shot(page, "04_etl_step1_extract.png", full_page=False)

        # 5. ETL Step 2: Schema Mapping (Sample CSV)
        page.locator("#btn-load-sample-csv").click()
        expect(page.get_by_text("Schema Mapping — messy_upi_statement.csv")).to_be_visible()
        page.wait_for_timeout(300)
        save_shot(page, "05_etl_step2_mapping.png", full_page=True)

        # 6. ETL Step 3: Validate & Dedupe
        page.locator("#btn-run-validation").click()
        expect(page.locator("#btn-commit-etl")).to_be_visible()
        page.wait_for_timeout(300)
        save_shot(page, "06_etl_step3_validation.png", full_page=True)

        # 7. ETL Step 4: Load Complete + History
        page.locator("#btn-commit-etl").click()
        expect(page.get_by_text("ETL Batch Committed Successfully")).to_be_visible()
        page.wait_for_timeout(300)
        save_shot(page, "07_etl_step4_committed.png", full_page=False)

        # 8. Budgets & Cashflow Forecast (full page)
        page.locator("#nav-budgets").click()
        expect(page.get_by_role("heading", name="Budgets & Cashflow Forecast")).to_be_visible()
        page.wait_for_timeout(500)
        save_shot(page, "08_budgets_forecast.png", full_page=True)

        # 9. Security & Audit — Verified Chain (full page)
        page.locator("#nav-security").click()
        expect(page.get_by_role("heading", name="Security, RBAC & Audit Trail")).to_be_visible()
        page.locator("#btn-verify-chain").click()
        expect(page.get_by_text("Audit Chain Verified")).to_be_visible()
        page.wait_for_timeout(350)
        save_shot(page, "09_security_audit_verified.png", full_page=True)

        # 10. Security & Audit — Tamper Simulation Caught (top banner + diagnostics)
        page.locator("#btn-simulate-tamper").click()
        expect(page.get_by_text("Integrity Failure at Sequence")).to_be_visible()
        page.evaluate("window.scrollTo(0, 0)")
        page.wait_for_timeout(250)
        save_shot(page, "10_security_tamper_caught.png", full_page=False)

        # 11. SPPU Project Documentation Hub (full page)
        page.locator("#nav-docs").click()
        expect(page.get_by_role("heading", name="SPPU Project Documentation Hub")).to_be_visible()
        page.wait_for_timeout(300)
        save_shot(page, "11_sppu_report_hub.png", full_page=True)

        # 12. Mobile 390x844 responsive view with slide-out navigation
        page.locator("#nav-overview").click()
        page.set_viewport_size({"width": 390, "height": 844})
        page.wait_for_timeout(400)
        save_shot(page, "12_mobile_overview.png", full_page=False)

        page.get_by_label("Open navigation menu").click()
        page.wait_for_timeout(300)
        save_shot(page, "13_mobile_drawer.png", full_page=False)

        browser.close()
        print("All 13 screenshots captured successfully!")

if __name__ == "__main__":
    main()
