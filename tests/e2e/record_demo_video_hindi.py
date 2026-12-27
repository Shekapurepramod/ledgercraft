"""
Records a frame-synced 1920x1080 Full HD live demo video of LedgerCraft
with natural Indian Hindi voiceover narration (hi-IN-MadhurNeural).
Each scene holds for the exact duration of its Hindi MP3 clip, and exact wall-clock
cue timestamps are used with ffmpeg adelay/amix for sub-100ms audio-visual sync.
"""
import json
import os
import subprocess
import sys
import time
from playwright.sync_api import sync_playwright, expect

sys.path.insert(0, os.path.dirname(__file__))
import record_demo_video as base

AUDIO_DIR = "/home/antigravity/ledgercraft/dist-docs/hindi_audio"
SEGMENTS_JSON = os.path.join(AUDIO_DIR, "segments.json")
RAW_VIDEO_DIR = "/home/antigravity/ledgercraft/dist-docs/raw_video_hi"
OUT_MP4 = "/home/antigravity/ledgercraft/dist-docs/LedgerCraft_Live_Demo_Hindi.mp4"
os.makedirs(RAW_VIDEO_DIR, exist_ok=True)


def main():
    with open(SEGMENTS_JSON, encoding="utf-8") as f:
        meta = json.load(f)

    cues = []
    t_rec_start = 0.0

    def hold_until(start_ts: float, target_dur: float):
        rem = (start_ts + target_dur) - time.perf_counter()
        if rem > 0.05:
            time.sleep(rem)

    def mark(key: str):
        offset_ms = max(0, int(round((time.perf_counter() - t_rec_start) * 1000)))
        cues.append((key, meta[key]["path"], offset_ms))
        print(f"  [CUE] {key:7s} @ {offset_ms/1000:6.2f}s (dur={meta[key]['duration']:.2f}s)")
        return time.perf_counter()

    with sync_playwright() as p:
        browser = p.chromium.launch(
            executable_path=base.CHROME_PATH,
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

        page.goto(base.BASE_URL, wait_until="domcontentloaded", timeout=30000)
        expect(page.get_by_role("heading", name="Financial Overview")).to_be_visible()
        base.inject_overlay(page)

        # Immediately present splash & start video clock right after splash paints
        base.show_splash(
            page,
            "SPPU · MCA Semester IV · IPW681FP · हिंदी लाइव डेमो",
            "LedgerCraft",
            "Privacy-First Financial Ledger, 4-Stage CSV/JSON ETL Workbench, Statistical Anomaly Detector & SHA-256 Audit Platform",
            [
                "<strong>React 18</strong> + TypeScript + Vite",
                "<strong>IndexedDB</strong> NoSQL + SQL DDL",
                "<strong>Web Crypto</strong> AES-256 &amp; SHA-256",
                "<strong>Hindi Audio</strong> · Live Walkthrough",
            ],
        )
        t_rec_start = time.perf_counter()

        # INTRO
        s = mark("intro")
        hold_until(s, meta["intro"]["duration"] + 0.35)
        base.hide_splash(page)
        time.sleep(0.35)

        # STEP 01: Overview
        s = mark("step01")
        base.update_panel(
            page, 1,
            "Financial Overview & Anomalies",
            "Loads 87 seeded INR records from IndexedDB, computes inclusive GST Output vs. ITC, renders 6-month Recharts bars, and runs Z-score anomaly detection.",
            "src/engine/analytics.ts",
            "computeKpis() · buildMonthlyCashflow()\nbuildCategoryBreakdown() · detectAnomalies()",
        )
        time.sleep(3.5)
        page.evaluate("window.scrollTo({top: 420, behavior: 'smooth'})")
        time.sleep(5.5)
        page.evaluate("window.scrollTo({top: 0, behavior: 'smooth'})")
        hold_until(s, meta["step01"]["duration"] + 0.35)

        # STEP 02: Transactions Search & Filter
        s = mark("step02")
        base.glide_click(page, page.locator("#nav-transactions"), 0.6)
        base.update_panel(
            page, 2,
            "Transactions Search & Filters",
            "Live multi-facet filtering across merchant, channel, category, type & GST eligibility with paginated tables and CWE-1236 formula-safe CSV/JSON exports.",
            "src/components/TransactionsView.tsx",
            "useMemo(filter) · exportTransactionsToCsv()\nsanitizeCsvCell() [CWE-1236 guard]",
        )
        time.sleep(1.2)
        base.glide_click(page, page.locator("#txn-search"), 0.3)
        page.locator("#txn-search").type("AWS", delay=130)
        time.sleep(2.4)
        page.locator("#txn-search").fill("")
        time.sleep(0.5)
        page.get_by_label("Filter by type").select_option("income")
        hold_until(s, meta["step02"]["duration"] + 0.35)
        page.get_by_label("Filter by type").select_option("all")

        # STEP 03: Add Entry + Auto-Categorize
        s = mark("step03")
        base.glide_click(page, page.locator("#btn-add-transaction"), 0.6)
        base.update_panel(
            page, 3,
            "Create Entry & Auto-Categorizer",
            "Deterministic weighted keyword classifier suggests category & GST slab offline, computes SHA-256 fingerprint, saves to IndexedDB, and appends an audit block.",
            "src/engine/categorizer.ts",
            "classifyTransaction() · addTransaction()\ncomputeTransactionFingerprint()",
        )
        page.locator("#txn-merchant").type("Google Cloud Platform", delay=65)
        time.sleep(0.4)
        page.locator("#txn-desc").type("Staging Kubernetes cluster bill", delay=50)
        page.locator("#txn-amount").type("6850", delay=110)
        time.sleep(0.7)
        base.glide_click(page, page.get_by_role("button", name="Auto"), 1.2)
        base.glide_click(page, page.locator("#txn-submit-btn"), 1.0)
        base.update_panel(
            page, 3,
            "Saved to IndexedDB (88 Rows)",
            "Transaction persisted locally with SHA-256 fingerprint and logged as TXN_CREATE in the tamper-evident audit chain.",
            "src/hooks/useLedgerStore.ts",
            "putRecord('transactions') · appendAudit('TXN_CREATE')",
        )
        hold_until(s, meta["step03"]["duration"] + 0.35)
        base.dismiss_toast(page)

        # STEP 04: ETL Step 1 — Upload Custom CSV
        s = mark("step04")
        base.glide_click(page, page.locator("#nav-etl"), 0.6)
        base.update_panel(
            page, 4,
            "ETL Step 1: Upload Custom CSV",
            "Uploading real file pune_studio_dec_2026_upload.csv (15 messy rows: dual Debit/Credit, 1 duplicate Zomato, missing amount & invalid 31/02/2026 date).",
            "src/engine/etlPipeline.ts",
            "detectDataset() · parseCsv() [RFC-4180]",
        )
        hold_until(s, max(4.0, meta["step04"]["duration"] - 1.2))
        page.locator('input[type="file"]').set_input_files(base.CSV_PATH)
        expect(page.get_by_text("Schema Mapping — pune_studio_dec_2026_upload.csv")).to_be_visible()
        hold_until(s, meta["step04"]["duration"] + 0.35)

        # STEP 05: ETL Step 2 — Schema Mapping
        s = mark("step05")
        base.update_panel(
            page, 5,
            "ETL Step 2: Schema Auto-Mapping",
            "Regex heuristics auto-detected Date, Narration, Debit, Credit, Mode & CategoryHint columns from the uploaded CSV and previewed the first 5 raw rows.",
            "src/engine/etlPipeline.ts",
            "autoMapColumns(headers)\nSupports Dual Debit/Credit & Signed Amount",
        )
        base.dismiss_toast(page)
        hold_until(s, meta["step05"]["duration"] + 0.25)

        # STEP 06: ETL Step 3 — Validate, Dedupe & Quarantine
        s = mark("step06")
        base.glide_click(page, page.locator("#btn-run-validation"), 0.8)
        base.update_panel(
            page, 6,
            "ETL Step 3: Validate & Dedupe",
            "Normalized dates, INR amounts & merchants; auto-categorized every valid row; skipped 1 SHA-256 duplicate; quarantined 2 corrupt rows (missing amount & 31/02/2026).",
            "src/engine/etlPipeline.ts",
            "runEtlPreview() · normalizeDate()\nvalidateCalendarDate() · sha256Hex()",
        )
        time.sleep(2.4)
        base.glide_click(page, page.get_by_role("button", name="Duplicate", exact=True), 2.8)
        base.glide_click(page, page.get_by_role("button", name="Error", exact=True), 3.6)
        base.glide_click(page, page.get_by_role("button", name="All", exact=True), 1.0)
        hold_until(s, meta["step06"]["duration"] + 0.35)

        # STEP 07: ETL Step 4 — Transactional Load
        s = mark("step07")
        base.glide_click(page, page.locator("#btn-commit-etl"), 1.0)
        base.update_panel(
            page, 7,
            "ETL Step 4: Transactional Load",
            "All 12 valid unique rows committed atomically via IndexedDB putBatch() (88 → 100 rows!). Job telemetry recorded permanently in ETL Job Execution History.",
            "src/db/indexedDb.ts",
            "putBatch('transactions', validRecords)\nputRecord('etl_jobs', job)",
        )
        base.dismiss_toast(page)
        hold_until(s, meta["step07"]["duration"] + 0.35)

        # STEP 08: Budgets & Forecast
        s = mark("step08")
        base.glide_click(page, page.locator("#nav-budgets"), 0.8)
        base.update_panel(
            page, 8,
            "Budgets, Forecast & Recurring",
            "90-day runway forecast using linearly weighted moving average, inline budget editing, and automatic 18–40 day recurring vendor cycle detection.",
            "src/engine/analytics.ts",
            "buildCashflowForecast() · evaluateBudgets()\ndetectRecurringExpenses()",
        )
        time.sleep(2.2)
        base.glide_click(page, page.get_by_role("button", name="Edit").first, 0.5)
        page.get_by_label("Monthly budget limit").fill("50000")
        base.glide_click(page, page.get_by_role("button", name="Save"), 1.0)
        page.evaluate("window.scrollTo({top: 620, behavior: 'smooth'})")
        hold_until(s, meta["step08"]["duration"] + 0.35)
        page.evaluate("window.scrollTo({top: 0, behavior: 'smooth'})")
        base.dismiss_toast(page)

        # STEP 09: Security Audit Chain & Tamper Simulation
        s = mark("step09")
        base.glide_click(page, page.locator("#nav-security"), 0.8)
        base.update_panel(
            page, 9,
            "SHA-256 Chain & Tamper Test",
            "Recomputes every SHA-256 block digest & prevHash pointer. First verifies chain intact, then simulates an unauthorized payload edit and catches it instantly.",
            "src/engine/security.ts",
            "verifyAuditChain() · computeAuditHash()\nsha256Hex() [Web Crypto API]",
        )
        time.sleep(1.2)
        base.glide_click(page, page.locator("#btn-verify-chain"), 3.2)
        base.dismiss_toast(page)
        base.glide_click(page, page.locator("#btn-simulate-tamper"), 2.0)
        hold_until(s, meta["step09"]["duration"] + 0.35)
        base.dismiss_toast(page)

        # STEP 10: RBAC Role Switch & AES-256-GCM Vault
        s = mark("step10")
        base.update_panel(
            page, 10,
            "RBAC Lock & AES-256-GCM Vault",
            "Demonstrates least-privilege RBAC switching to read-only External Auditor (vault/reset disabled), then back to Admin with PBKDF2 + AES-256-GCM passphrase ready.",
            "src/engine/security.ts",
            "ROLE_PERMISSIONS · deriveAesKey()\nencryptVault() · decryptVault()",
        )
        page.locator("#role-switcher").select_option("auditor")
        time.sleep(3.2)
        base.dismiss_toast(page)
        page.locator("#role-switcher").select_option("admin")
        time.sleep(1.0)
        base.dismiss_toast(page)
        page.locator("#vault-passphrase").type("DemoVault#2026", delay=80)
        hold_until(s, meta["step10"]["duration"] + 0.35)

        # STEP 11: SPPU Documentation Hub
        s = mark("step11")
        base.glide_click(page, page.locator("#nav-docs"), 0.8)
        base.update_panel(
            page, 11,
            "SPPU IPW681FP Report Hub",
            "Built-in documentation mapping Evaluation Criteria (15/30/15/15/25%), Architecture & DB, Vitest/Playwright/Selenium Test Matrix, and 15-Week Progress Sheet.",
            "src/components/DocsReportView.tsx",
            "Evaluation Mapping · Architecture & DB\nTesting Matrix · 15-Week Progress Sheet",
        )
        for tab_name in ["Architecture & DB", "Testing Matrix", "15-Week Progress Sheet"]:
            base.glide_click(page, page.get_by_role("tab", name=tab_name), 2.1)
        base.mark_all_done(page)
        hold_until(s, meta["step11"]["duration"] + 0.35)

        # OUTRO
        s = mark("outro")
        base.show_splash(
            page,
            "डेमो पूर्ण · सभी 11 मॉड्यूल लाइव सत्यापित",
            "LedgerCraft",
            "https://shekapurepramod.github.io/ledgercraft/",
            [
                "<strong>100% लोकल</strong> · 0 सर्वर अपलोड",
                "<strong>Custom CSV</strong> · 12 लोड / 1 डुप्लीकेट / 2 एरर",
                "<strong>Audit Chain</strong> · टैम्पर लाइव पकड़ा गया",
                "<strong>GitHub</strong> · Shekapurepramod/ledgercraft",
            ],
        )
        hold_until(s, meta["outro"]["duration"] + 1.0)

        raw_video_path = page.video.path()
        ctx.close()
        browser.close()

    print(f"Raw video captured: {raw_video_path}")
    # Build sample-accurate delayed Hindi audio track and mux into crisp 1080p MP4
    ffmpeg_cmd = ["ffmpeg", "-y", "-i", raw_video_path]
    filter_parts = []
    mix_inputs = []
    for idx, (key, path, offset_ms) in enumerate(cues):
        ffmpeg_cmd.extend(["-i", path])
        in_idx = idx + 1
        filter_parts.append(f"[{in_idx}:a]adelay={offset_ms}|{offset_ms}[a{idx}]")
        mix_inputs.append(f"[a{idx}]")

    n = len(cues)
    filter_complex = (
        ";".join(filter_parts)
        + f";{''.join(mix_inputs)}amix=inputs={n}:duration=longest:dropout_transition=0:normalize=0,"
        + "loudnorm=I=-16:TP=-1.5:LRA=11[aout]"
    )

    ffmpeg_cmd.extend([
        "-filter_complex", filter_complex,
        "-map", "0:v:0",
        "-map", "[aout]",
        "-c:v", "libx264", "-preset", "medium", "-crf", "22", "-pix_fmt", "yuv420p",
        "-c:a", "aac", "-b:a", "192k", "-ar", "44100",
        "-movflags", "+faststart",
        "-shortest",
        OUT_MP4,
    ])
    print("Muxing H.264 1080p video + frame-synced Hindi AAC audio...")
    subprocess.check_call(ffmpeg_cmd)
    print(f"DONE: {OUT_MP4} ({os.path.getsize(OUT_MP4)/1024/1024:.2f} MB)")


if __name__ == "__main__":
    main()
