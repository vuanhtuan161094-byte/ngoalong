#!/usr/bin/env python3
"""CHAT03 canonical offline city integration: Chromium UI, receipts, Save-v5 and reload."""
from __future__ import annotations

import json
import shutil
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright
from nl_browser_navigation import navigate_markup

ROOT = Path(__file__).resolve().parents[1]
HTML = (ROOT / "index.html").read_text(encoding="utf-8")
SAVE_KEY = "muu_dinh_tam_quoc_v1"
STUB = """<script>window.__P2_ENABLE_QA__=true;const __store=__NL_STORE__;
Object.defineProperty(window,'localStorage',{configurable:true,value:{
getItem:k=>Object.prototype.hasOwnProperty.call(__store,k)?__store[k]:null,
setItem:(k,v)=>__store[k]=String(v),removeItem:k=>delete __store[k],
clear:()=>Object.keys(__store).forEach(k=>delete __store[k])}});</script>"""

checks = []
errors = []

def check(name, value):
    ok = bool(value)
    checks.append({"name": name, "pass": ok})
    print(("PASS " if ok else "FAIL ") + name, flush=True)

def page_for(browser, saved=None, width=1280):
    page = browser.new_page(viewport={"width": width, "height": 720 if width > 600 else 844})
    page.on("pageerror", lambda exc: errors.append(str(exc)))
    payload = {} if saved is None else {SAVE_KEY: saved}
    markup = HTML.replace("<script>", STUB.replace("__NL_STORE__",
        json.dumps(payload, ensure_ascii=False)) + "<script>", 1)
    navigate_markup(page, markup, wait_until="domcontentloaded")
    return page

def visible_window(page, selector):
    element = page.locator(selector).first
    chooser = page.locator("#nl-screen-select")
    if chooser.count():
        for index in range(chooser.locator("option").count()):
            # City UI has explicit building routes; retain internal coverage of
            # the same native panels, not a forced click on the retired widget.
            if page.locator('#app[data-nl-screen="city"]').count():
                page.evaluate("(i)=>{const c=document.getElementById('nl-screen-select');c.value=String(i);c.dispatchEvent(new Event('change',{bubbles:true}));}", index)
            else:
                chooser.select_option(str(index))
            page.wait_for_timeout(60)
            if element.is_visible():
                return element
            # R2 presentation paging is independent of the outer screen selector.
            # Traverse actual player-facing controls, not hidden DOM or forced clicks.
            if element.count() and element.evaluate("(el)=>!!el.closest('[data-nl-city-panel]')"):
                pager = page.locator('.e04-city-pager').first
                if pager.count() and pager.is_visible():
                    previous = pager.locator('[data-e04-city-page="-1"]')
                    following = pager.locator('[data-e04-city-page="1"]')
                    for _ in range(5):
                        if not previous.is_enabled(): break
                        previous.click()
                        page.wait_for_timeout(70)
                    for _ in range(5):
                        if element.is_visible(): return element
                        if not following.is_enabled(): break
                        following.click()
                        page.wait_for_timeout(70)
    return element

def main():
    with sync_playwright() as playwright:
        launch_options = {"headless": True,
            "args": ["--no-sandbox", "--disable-dev-shm-usage"]}
        system_chromium = shutil.which("chromium")
        if system_chromium:
            launch_options["executable_path"] = system_chromium
        browser = playwright.chromium.launch(**launch_options)
        page = page_for(browser)
        ready = page.evaluate("""()=>({
          loaded:!!window.__NL_CITY_QA__,
          coverage:window.__NL_CITY_QA__?.coverage || null,
          saveVersion:window.__P2_QA__?.getGame()?.version,
          city:!!window.__P2_QA__?.getGame()?.nlCity
        })""")
        check("single-game CHAT03 runtime registers with Save v5",
              ready["loaded"] and ready["saveVersion"] == 5 and ready["city"])
        check("CHAT03 catalog exposes 31 city + 7 legacy + 8 research",
              ready["coverage"] == {"cityBuildings":31,"legacyBuildings":7,"techs":8})
        tactics = page.evaluate("window.__NL_TACTICS_QA__?.summary() || null")
        check("CHAT02/05 registers 25 troop contracts, 28 PvE plans and 8 Boss plans",
              tactics is not None and tactics.get("projectTroops") == 25 and
              tactics.get("stagePlans") == 28 and tactics.get("bossPlans") == 8)
        check("Wiki IDs remain unverified and native P2 keeps rewards",
              tactics is not None and tactics.get("officialWikiTroopBindings") == 0 and
              tactics.get("liveV2CombatEnabled") is True and
              tactics.get("rewardAuthority") == "native-p2")
        page.locator('.nav[data-tab="campaign"]').click()
        # R17 keeps the native V2 dossier in the player-facing Tactics tab.
        # Follow the real control; do not accept hidden DOM as visual evidence.
        tactics_tab = page.locator('#view [data-rc-cinematic-page="tactics"]')
        tactics_open = True
        if tactics_tab.count():
            tactics_tab = visible_window(page, '#view [data-rc-cinematic-page="tactics"]')
            tactics_open = tactics_tab.is_visible() and tactics_tab.is_enabled()
            if tactics_open:
                tactics_tab.click()
                tactics_open = tactics_tab.get_attribute("aria-pressed") == "true"
            stage_one = page.locator('#view [data-nl-v2-intel="1"]')
        else:
            stage_one = visible_window(page, '[data-nl-v2-intel="1"]')
        check("stage-one V2 tactical data appears inside the real campaign UI",
              tactics_open and stage_one.count() == 1 and stage_one.is_visible()
              and bool(stage_one.inner_text().strip()))
        check("Boss 28 authored tactical dossier comes from the same source pack",
              "final-war-drum" in page.evaluate("window.__NL_TACTICS_QA__.renderStage(28)"))
        page.locator('.nav[data-tab="city"]').click()
        command_panel = visible_window(page, '[data-nl-command]')
        check("city navigation retains a reachable native command hub window",
              command_panel.count() == 1 and command_panel.is_visible())
        city_panel = visible_window(page, '[data-nl-city-panel]')
        check("live building panel opens as its own city window",
              city_panel.count() == 1 and city_panel.is_visible() and
              page.locator('[data-nl-city-kind="select"]').count() == 38)
        city_resources = city_panel.inner_text()
        check("project city shows Bạc, Lương and Uy danh while retaining legacy Sắt only in Save",
              all(x in city_resources for x in ["Bạc","Lương","Uy danh"]) and
              "Sắt" not in city_resources and
              page.evaluate("window.__P2_QA__.getGame().iron") == 3200)
        # Supply test resources through the existing QA state authority, not the city engine.
        original = page.evaluate("window.__P2_QA__.getGame()")
        original.update({"silver":100000,"grain":50000,"iron":20000})
        # Freeze passive production so the reload assertion measures Save
        # persistence instead of resources earned while Chromium reloads.
        original["lastTick"] = page.evaluate("Date.now()+86400000")
        page.evaluate("g=>window.__P2_QA__.setGame(g)", original)
        page.locator('.nav[data-tab="city"]').click()
        ironworks = visible_window(page, '[data-nl-city-kind="select"][data-nl-city-id="nl_city_ironworks"]')
        check("target building appears in an accessible city subwindow", ironworks.count() == 1 and ironworks.is_visible())
        ironworks.click()
        upgrade = visible_window(page, '[data-nl-city-kind="build"][data-nl-city-id="nl_city_ironworks"]')
        check("new building exposes executable paid construction button",
              upgrade.count() == 1 and upgrade.is_enabled())
        upgrade.click()
        after = page.evaluate("window.__P2_QA__.getGame()")
        receipt = after["nlCity"]["receipts"]
        check("construction reserves one job and debits actual game resources",
              len(receipt) == 1 and
              (after["nlCity"].get("construction") or {}).get("id") == "nl_city_ironworks" and
              after["silver"] < original["silver"] and
              after["grain"] < original["grain"] and
              after["iron"] == original["iron"] and
              "iron" not in receipt[0].get("debit",{}))
        check("single persisted city receipt and schema-v5 authority",
              after["version"] == 5 and
              len(after["nlCity"]["receiptIndex"]) == 1 and
              receipt[0]["kind"] == "build")
        saved = page.evaluate("localStorage.getItem('muu_dinh_tam_quoc_v1')")
        check("construction immediately saved in original save key",
              isinstance(saved,str) and '"nlCity"' in saved and '"version":5' in saved)
        page.locator('.nav[data-tab="heroes"]').click()
        page.locator('.nav[data-tab="city"]').click()
        check("city panel unmounts and rebinds after native renderer replacement",
              page.locator('[data-nl-city-panel]').count() == 1)
        reopened = page_for(browser, saved)
        reloaded = reopened.evaluate("window.__P2_QA__.getGame()")
        # On a slow runner the 30s building timer can legally complete during reload.
        job = after["nlCity"].get("construction") or {}
        pending = reloaded["nlCity"].get("construction")
        completed = (pending is None and
                     reloaded["nlCity"]["levels"]["nl_city_ironworks"] == job.get("targetLevel",1) and
                     reloaded["nlCity"]["lastAt"] >= job.get("finishAt",0))
        check("reload preserves construction or its completed level, costs and one-time receipt",
              reloaded["silver"] == after["silver"] and
              reloaded["grain"] == after["grain"] and
              reloaded["nlCity"]["receiptIndex"] == after["nlCity"]["receiptIndex"] and
              ((pending is not None and pending == job) or completed))
        mobile = page_for(browser, saved, 390)
        mobile.locator('.nav[data-tab="city"]').click()
        mobile_tile = visible_window(mobile, '[data-nl-city-kind="select"][data-nl-city-id="nl_city_ironworks"]')
        mobile_diagnostics = mobile.evaluate("""() => ({
          viewport:innerWidth, scrollWidth:document.documentElement.scrollWidth,
          count:document.querySelectorAll('[data-nl-city-kind="select"]').length,
          route:document.getElementById('app')?.dataset.nlScreen,
          page:document.getElementById('nl-screen-select')?.value,
          target:(()=>{const e=document.querySelector('[data-nl-city-kind="select"][data-nl-city-id="nl_city_ironworks"]');if(!e)return null;const r=e.getBoundingClientRect();return {width:r.width,height:r.height,hiddenAncestor:!!e.closest('.nl-pane-hidden'),paged:e.dataset.e04PageHidden||null}})(),
          overflowing:[...document.querySelectorAll('#app *')].filter(e=>{const r=e.getBoundingClientRect();return r.width>0&&r.height>0&&r.right>innerWidth+4}).slice(0,20).map(e=>({tag:e.tagName,cls:typeof e.className==='string'?e.className:'svg',right:Math.round(e.getBoundingClientRect().right)}))
        })""")
        mobile_diagnostics["targetVisible"] = mobile_tile.is_visible()
        print("CITY_390_DIAGNOSTICS "+json.dumps(mobile_diagnostics,ensure_ascii=False),flush=True)
        check("mobile 390px shows city tiles and no horizontal overflow",
              mobile_diagnostics["count"] == 38 and mobile_diagnostics["targetVisible"] and
              mobile_diagnostics["scrollWidth"] <= mobile_diagnostics["viewport"] + 4)
        check("no new Chromium exceptions", not errors)
        for tab in (page, reopened, mobile):
            tab.close()
        browser.close()
    report = {"name":"NL_CITY_CHAT03_CANONICAL","total":len(checks),
              "passed":sum(x["pass"] for x in checks),
              "failed":[x["name"] for x in checks if not x["pass"]],
              "pageErrors":errors}
    (ROOT / "qa/NL_CITY_INTEGRATION.json").write_text(
        json.dumps(report,ensure_ascii=False,indent=2),encoding="utf-8")
    print(json.dumps(report,ensure_ascii=False), flush=True)
    return 0 if not report["failed"] else 1

if __name__ == "__main__":
    sys.exit(main())
