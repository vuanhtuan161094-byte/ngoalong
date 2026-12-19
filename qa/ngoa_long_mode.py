"""NL-REBUILD-01: real Chromium QA for new Ngọa Long-first game entrance.

This test runs against CI-assembled canonical index.html; no mock screenshots.
"""
from pathlib import Path
import json
import os
import sys
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
HTML = (ROOT / "index.html").read_text(encoding="utf-8")
STUB = """<script>window.__P2_ENABLE_QA__=true;const __store={};Object.defineProperty(window,'localStorage',{configurable:true,value:{getItem:k=>__store[k]??null,setItem:(k,v)=>__store[k]=String(v),removeItem:k=>delete __store[k]}});</script>"""

def main():
    checks = []
    errors = []
    def check(name, condition):
        passed = bool(condition)
        checks.append({"name": name, "pass": passed})
        print(("PASS " if passed else "FAIL ") + name)
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(headless=True, executable_path=os.environ.get("CHROMIUM_BIN") or None, args=["--no-sandbox"])
        for width, height, label in [(1280, 720, "desktop"), (390, 844, "mobile")]:
            page = browser.new_page(viewport={"width": width, "height": height})
            page.on("pageerror", lambda e: errors.append(str(e)))
            page.add_init_script(STUB.removeprefix("<script>").removesuffix("</script>"))
            page.goto((ROOT/"index.html").as_uri(),wait_until="domcontentloaded",timeout=180000)
            page.wait_for_selector("#app[data-city-context=map] #view .city-visual:visible", timeout=30000)
            page.wait_for_selector("#view [data-city-ux-resources]:visible", timeout=30000)
            chooser = page.locator("#nl-screen-select")
            check(f"{label}: city dropdown retired", chooser.count() == 1 and not chooser.is_visible())
            check(f"{label}: city map and resource rail visible", page.locator("#view .city-visual").is_visible() and page.locator("[data-city-ux-resources]").is_visible())
            check(f"{label}: old city counters hidden", not page.locator('[data-rc-component="city-stat-strip"]').is_visible())
            check(f"{label}: native production quote displayed", page.evaluate("""()=>{const r=__NL_CLASSIC_PRODUCTION_QUOTE__();return document.querySelector('[data-city-ux-value="silverHour"]').textContent===((r.market+r.mine)*360).toLocaleString('vi-VN')}"""))
            page.locator('[data-city-ux-route="residence"]:visible').first.click()
            page.wait_for_selector('[data-nl-city-detail="nl_city_residence"]:visible', timeout=15000)
            check(f"{label}: residence native management route", page.locator('[data-nl-city-detail="nl_city_residence"]').is_visible())
            page.locator('[data-city-ux-back]:visible').click()
            page.wait_for_selector('#app[data-city-context=map] #view .city-visual:visible')
            page.wait_for_selector('#view [data-city-ux-resources]:visible')
            check(f"{label}: explicit city return", not chooser.is_visible() and page.locator('#view .city-visual').is_visible() and page.locator('#view [data-city-ux-resources]').is_visible())
            page.locator('.nav[data-tab="formation"]:visible').first.click()
            page.wait_for_function("document.querySelector('.nav.active[data-tab=formation]') !== null")
            check(f"{label}: native nine-slot formation", page.evaluate("()=>__P2_QA__.getGame().slots.length===9"))
            check(f"{label}: Save v5 and active generals retained", page.evaluate("()=>__P2_QA__.getGame().version===5&&__P2_QA__.getGame().slots.some(Boolean)"))
            page.locator('.nav[data-tab="campaign"]:visible').first.click()
            page.wait_for_function("document.querySelector('.nav.active[data-tab=campaign]') !== null")
            page.wait_for_selector('[data-nlc-panel="campaign"]:visible')
            check(f"{label}: native campaign screen", page.locator('[data-nlc-panel="campaign"]').is_visible())
            page.locator('.nav[data-tab="city"]:visible').first.click()
            page.wait_for_selector('#app[data-city-context=map] #view .city-visual:visible')
            page.wait_for_selector('#view [data-city-ux-resources]:visible')
            check(f"{label}: city tab returns to map", not chooser.is_visible() and page.locator('#view .city-visual').is_visible())
            page.screenshot(path=str(ROOT / "qa" / f"nl-rebuild-{label}.png"), full_page=False)
            if label == "mobile":
                check("mobile: hub does not overflow horizontal document", page.evaluate("document.documentElement.scrollWidth <= innerWidth + 2"))
            page.close()
        check("no Chromium runtime errors", not errors)
        browser.close()
    report = {"total": len(checks), "passed": sum(c["pass"] for c in checks), "failed": [c["name"] for c in checks if not c["pass"]], "pageErrors": errors, "checks": checks}
    (ROOT / "qa" / "NL_REBUILD_01.json").write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding="utf-8")
    print(json.dumps({"total": report["total"], "passed": report["passed"], "failed": report["failed"]}, ensure_ascii=False))
    return 0 if report["passed"] == report["total"] else 1

if __name__ == "__main__":
    sys.exit(main())
