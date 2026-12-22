"""Screen 02: actual visible nation selection, native offline Save, and city return."""
from datetime import datetime, timezone
import json
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "qa/player-guide-runtime"
OUT.mkdir(parents=True, exist_ok=True)
SAVE_KEY = "muu_dinh_tam_quoc_v1"
rows = []
with sync_playwright() as p:
    browser = p.chromium.launch(headless=True, args=["--no-sandbox", "--disable-dev-shm-usage"])
    for nation in ("nguy", "thuc", "ngo"):
        context = browser.new_context(offline=True, viewport={"width": 1280, "height": 720})
        page = context.new_page()
        errors = []
        page.on("pageerror", lambda e: errors.append(str(e)))
        # Read-only state observation; real localStorage, no forced game state.
        page.add_init_script("window.__P2_ENABLE_QA__=true")
        page.clock.set_fixed_time(datetime(2026, 12, 16, 12, tzinfo=timezone.utc))
        try:
            page.goto((ROOT / "index.html").as_uri(), wait_until="domcontentloaded", timeout=180000)
            page.wait_for_function("()=>document.querySelector('#nl-player-guide')?.dataset.step==='nation' && document.getElementById('nl-boot-screen')?.hidden")
            def snapshot():
                return page.evaluate("""()=>{const g=__P2_QA__.getGame();return {version:g.version,nation:g.nation,nationLocked:g.nationLocked,roster:g.roster,silver:g.silver,grain:g.grain,iron:g.iron,wood:g.wood}}""")
            before = snapshot()
            assert before["version"] == 5 and not before["nationLocked"], before
            page.locator('#nl-player-guide [data-nl-guide="nation"]:visible').click()
            buttons = page.locator('#view [data-nation]:visible')
            assert set(buttons.evaluate_all("els=>els.map(el=>el.dataset.nation)")) == {"nguy", "thuc", "ngo"}
            selected = page.locator(f'#view [data-nation="{nation}"]:visible')
            assert selected.count() == 1
            page.wait_for_function("()=>document.querySelector('#nl-screen-select')?.selectedOptions[0]?.textContent.includes('Thế lực')")
            if nation == "nguy":
                page.screenshot(path=str(OUT / "nation-choices.png"))
            selected.click()
            after = snapshot()
            assert after["nation"] == nation and after["nationLocked"] and after["version"] == 5, after
            assert len(set(after["roster"])) == 3, after
            for key in ("silver", "grain", "iron", "wood"):
                assert before.get(key) == after.get(key), (nation, key, before, after)
            if nation == "nguy":
                assert set(after["roster"]) == {"cao", "dian", "xun"}, after
            if nation == "thuc":
                assert after["roster"] == before["roster"], after
            page.wait_for_function("()=>document.querySelector('#nl-player-guide')?.dataset.step==='palace'")
            page.wait_for_function("()=>document.querySelector('#nl-screen-select')?.selectedOptions[0]?.textContent.includes('Thế lực')")
            page.screenshot(path=str(OUT / f"nation-{nation}-selected.png"))
            page.locator('.nav[data-tab="city"]:visible').first.click()
            page.wait_for_function("()=>document.querySelector('#app')?.dataset.nlScreen==='city' && document.querySelector('#nl-player-guide')?.dataset.step==='palace'")
            city = snapshot()
            assert city == after, (nation, city, after)
            page.screenshot(path=str(OUT / f"nation-{nation}-city.png"))
            page.wait_for_function("""([key,nation])=>{const raw=localStorage.getItem(key);if(!raw)return false;const g=JSON.parse(raw);return g.version===5&&g.nation===nation&&g.nationLocked===true}""", arg=[SAVE_KEY,nation], timeout=25000)
            saved = page.evaluate("key=>JSON.parse(localStorage.getItem(key))", SAVE_KEY)
            assert saved["roster"] == after["roster"], (nation, saved["roster"], after["roster"])
            assert not errors, errors
            row = {"nation":nation,"roster":after["roster"],"silver":after["silver"],"grain":after["grain"],"save":5,"city":True,"persisted":True,"pageErrors":errors}
            rows.append(row)
            print("NATION ACTUAL", json.dumps(row, ensure_ascii=False), flush=True)
        finally:
            context.close()
    browser.close()
assert len({tuple(sorted(r["roster"])) for r in rows}) == 3, rows
(OUT / "nation-report.json").write_text(json.dumps({"status":"PASS","rows":rows},ensure_ascii=False,indent=2),encoding="utf-8")
