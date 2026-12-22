#!/usr/bin/env python3
"""Exercise cross-origin Save import, confirmation, and rollback in Chromium."""
from __future__ import annotations

import copy
import json
import os
import shutil
import threading
from datetime import datetime, timezone
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

from playwright.sync_api import TimeoutError as PlaywrightTimeoutError, sync_playwright


ROOT = Path(__file__).resolve().parents[1]
SAVE_KEY = "muu_dinh_tam_quoc_v1"


def main() -> int:
    class Handler(SimpleHTTPRequestHandler):
        def __init__(self, *args, **kwargs):
            super().__init__(*args, directory=str(ROOT), **kwargs)

        def log_message(self, fmt, *args):
            pass

    server = ThreadingHTTPServer(("127.0.0.1", 0), Handler)
    threading.Thread(target=server.serve_forever, daemon=True).start()
    origin = f"http://127.0.0.1:{server.server_port}"
    url = origin + "/index.html"
    # Save integrity is not an elapsed-time production test. Freeze only
    # wall time before startup; native timers, RAF, dialogs and storage run.
    fixed_time = datetime(2026, 12, 6, 12, tzinfo=timezone.utc)
    work = ROOT / "qa" / ".nl-save-transfer-tmp"
    work.mkdir(exist_ok=True)
    errors: list[str] = []
    checks: list[tuple[str, bool]] = []

    def check(name: str, condition: bool) -> None:
        checks.append((name, bool(condition)))
        print(("PASS" if condition else "FAIL") + " " + name, flush=True)

    try:
        with sync_playwright() as playwright:
            executable = os.environ.get("PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH") or shutil.which("chromium")
            browser = playwright.chromium.launch(
                headless=True,
                executable_path=executable,
                args=["--no-sandbox", "--disable-dev-shm-usage"],
            )
            try:
                page = browser.new_page(viewport={"width": 1280, "height": 720})
                page.on("pageerror", lambda error: errors.append(str(error)))
                page.clock.set_fixed_time(fixed_time)
                page.goto(url, wait_until="domcontentloaded", timeout=180000)
                journal = page.locator('.nav[data-tab="journal"]')
                if not journal.is_visible():
                    page.locator('#rc-open-menu').click()
                journal.click()
                page.locator("#import-save").wait_for(state="attached")

                live = page.evaluate(
                    """key=>JSON.parse(localStorage.getItem(key))""", SAVE_KEY
                )
                check(
                    "Journal explains how to transfer a Save from the old website",
                    "Heoofgaia" in page.locator("#view").inner_text()
                    and "tệp JSON" in page.locator("#view").inner_text(),
                )

                legacy = copy.deepcopy(live)
                legacy["version"] = 5
                legacy["silver"] = 24680
                legacy["cleared"] = [1, 2]
                legacy["lastTick"] = 1000
                if isinstance(legacy.get("cltq"), dict):
                    economy = legacy["cltq"].get("economy")
                    if isinstance(economy, dict):
                        economy["lastAt"] = 1000
                source_file = work / "ngoalong-save-from-previous-origin.json"
                source_file.write_text(json.dumps(legacy), encoding="utf-8")

                previous_raw = page.evaluate(
                    "key=>localStorage.getItem(key)", SAVE_KEY
                )
                page.once("dialog", lambda dialog: dialog.accept())
                page.locator("#import-save").set_input_files(str(source_file))
                page.wait_for_function(
                    """([key,value])=>{
                        const raw=localStorage.getItem(key);
                        if(!raw)return false;
                        const game=JSON.parse(raw);
                        return game.silver===value&&game.cleared.length===2;
                    }""",
                    arg=[SAVE_KEY, legacy["silver"]],
                )
                imported = page.evaluate(
                    """key=>JSON.parse(localStorage.getItem(key))""", SAVE_KEY
                )
                check(
                    "Confirmed import restores progress and keeps Save v5",
                    imported["version"] == 5
                    and imported["silver"] == legacy["silver"]
                    and imported["cleared"] == legacy["cleared"]
                    and imported["roster"] == legacy["roster"],
                )
                check(
                    "Import resets offline production clocks",
                    imported["lastTick"] >= legacy["lastTick"]
                    and imported.get("cltq", {}).get("economy", {}).get("lastAt", 0)
                    >= legacy["lastTick"],
                )
                check(
                    "Import opens the city screen after restoring",
                    page.locator('.nav.active[data-tab="city"]').count() == 1
                    and page.locator("#view .city-visual").count() == 1,
                )

                journal = page.locator('.nav[data-tab="journal"]')
                if not journal.is_visible():
                    page.locator('#rc-open-menu').click()
                journal.click()
                before_bad_import = page.evaluate(
                    "key=>localStorage.getItem(key)", SAVE_KEY
                )
                bad_file = work / "invalid-save.json"
                bad_file.write_text(
                    json.dumps(
                        {
                            "version": 5,
                            "buildings": {},
                            "hero": {},
                            "slots": [],
                            "roster": [],
                        }
                    ),
                    encoding="utf-8",
                )
                page.locator("#import-save").set_input_files(str(bad_file))
                page.get_by_text("Tệp không đúng cấu trúc Save", exact=False).wait_for()
                after_bad_import = page.evaluate(
                    "key=>localStorage.getItem(key)", SAVE_KEY
                )
                check(
                    "Malformed import leaves the existing Save byte-for-byte intact",
                    before_bad_import == after_bad_import,
                )

                for key in ("__proto__", "constructor", "prototype"):
                    # The 15s autosave can run between independent toast cycles.
                    before_unsafe = page.evaluate("key=>localStorage.getItem(key)", SAVE_KEY)
                    unsafe = {**legacy, "nested": [{key: {"silver": 99999}}]}
                    bad_file.write_text(json.dumps(unsafe), encoding="utf-8")
                    page.locator("#import-save").set_input_files(str(bad_file))
                    warning = page.get_by_text("Khóa không hợp lệ trong Save.", exact=False)
                    warning.first.wait_for()
                    check(f"Rejected {key} before hydration", page.evaluate(
                        "key=>localStorage.getItem(key)", SAVE_KEY) == before_unsafe)
                    warning.first.wait_for(state="hidden")

                cancelled = copy.deepcopy(legacy)
                cancelled["silver"] = 99999
                cancelled_file = work / "cancelled-save.json"
                cancelled_file.write_text(
                    json.dumps(cancelled), encoding="utf-8"
                )
                before_cancel = page.evaluate("key=>localStorage.getItem(key)", SAVE_KEY)
                with page.expect_event("dialog") as prompt:
                    page.locator("#import-save").set_input_files(str(cancelled_file))
                assert prompt.value.type == "confirm"
                prompt.value.dismiss()
                after_cancel = page.evaluate(
                    "key=>localStorage.getItem(key)", SAVE_KEY
                )
                check(
                    "Cancelling overwrite keeps the current Save byte-for-byte intact",
                    before_cancel == after_cancel,
                )

                preserved = json.loads(after_cancel)
                damaged_replay = copy.deepcopy(preserved)
                damaged_replay["battleReportsEncoding"] = "keys-v1"
                damaged_replay["battleReportKeyTable"] = []
                damaged_replay["battleReports"] = [{"~0": "invalid key reference"}]
                # A running game's beforeunload save can overwrite an injected
                # corrupt fixture. Start with genuine persisted origin storage
                # instead, and prove those exact bytes reached native startup.
                damaged_raw = json.dumps(damaged_replay, ensure_ascii=False)
                recovery_context = browser.new_context(
                    viewport={"width": 1280, "height": 720},
                    storage_state={
                        "cookies": [],
                        "origins": [{"origin": origin, "localStorage": [
                            {"name": SAVE_KEY, "value": damaged_raw}
                        ]}],
                    },
                )
                try:
                    recovery_page = recovery_context.new_page()
                    recovery_page.on("pageerror", lambda error: errors.append(str(error)))
                    recovery_page.clock.set_fixed_time(fixed_time)
                    recovery_page.add_init_script(
                        "window.__P2_ENABLE_QA__=true;window.__NL_SAVE_TRANSFER_STARTUP_RAW__=localStorage.getItem("
                        + json.dumps(SAVE_KEY) + ");"
                    )
                    recovery_page.goto(url, wait_until="domcontentloaded", timeout=180000)
                    check(
                        "Corrupt replay fixture reaches native startup loader",
                        recovery_page.evaluate("()=>window.__NL_SAVE_TRANSFER_STARTUP_RAW__")
                        == damaged_raw,
                    )
                    recovered = recovery_page.evaluate("()=>window.__P2_QA__.getGame()") if recovery_page.evaluate("!!window.__P2_QA__") else None
                    # Existing invalid legacy archive must not be silently discarded.
                    # Core is recoverable in memory; raw storage remains protected.
                    check(
                        "Damaged legacy replay archive is retained byte-for-byte",
                        recovery_page.evaluate("key=>localStorage.getItem(key)", SAVE_KEY) == damaged_raw
                        and recovery_page.locator("#nl-save-storage-warning").is_visible(),
                    )
                    check(
                        "Damaged legacy archive preserves core and blocks overwrite",
                        recovered is not None and recovered["version"]==5
                        and recovered["silver"]==legacy["silver"]
                        and recovered["grain"]==preserved["grain"]
                        and recovered["cleared"]==legacy["cleared"]
                        and recovered["roster"]==preserved["roster"]
                        and recovered["slots"]==preserved["slots"]
                        and recovered["battleReports"]==[]
                        and recovery_page.evaluate("()=>window.__P2_QA__.persist()") is False
                        and recovery_page.evaluate("key=>localStorage.getItem(key)", SAVE_KEY)==damaged_raw,
                    )
                    recovery_page.reload(wait_until="domcontentloaded")
                    check("Damaged legacy original survives real browser reload",
                          recovery_page.evaluate("key=>localStorage.getItem(key)", SAVE_KEY)==damaged_raw
                          and recovery_page.locator("#nl-save-storage-warning").is_visible())
                finally:
                    recovery_context.close()
                check("No uncaught browser errors", not errors)
            finally:
                browser.close()
    finally:
        server.shutdown()
        server.server_close()
        for file in work.glob("*"):
            file.unlink()
        work.rmdir()

    failed = [name for name, passed in checks if not passed]
    return 1 if failed or errors else 0


if __name__ == "__main__":
    raise SystemExit(main())
