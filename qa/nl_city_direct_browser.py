"""Screen 03: real offline city map, catalog, economy and construction."""
from datetime import datetime, timezone
import json
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "qa/player-guide-runtime"
OUT.mkdir(parents=True, exist_ok=True)
catalog = json.loads((ROOT / "data/ngoalong/modules/city/catalog_v1.json").read_text(encoding="utf-8"))
expected = {b["id"] for b in catalog["buildings"] + catalog["legacy"]}
legacy = {b["id"] for b in catalog["legacy"]}
rows, errors, failures = [], [], []
def check(name, ok, data=None):
    rows.append({"name":name,"pass":bool(ok),"data":data})
    print("CITY ACTUAL", json.dumps(rows[-1],ensure_ascii=False),flush=True)
    if not ok: failures.append(name)
with sync_playwright() as p:
    browser = p.chromium.launch(headless=True,args=["--no-sandbox","--disable-dev-shm-usage"])
    context = browser.new_context(offline=True,viewport={"width":1280,"height":720})
    page = context.new_page()
    page.on("pageerror",lambda e:errors.append(str(e)))
    page.add_init_script("window.__P2_ENABLE_QA__=true")
    page.clock.set_fixed_time(datetime(2026,12,16,12,tzinfo=timezone.utc))
    def state(): return page.evaluate("()=>__P2_QA__.getGame()")
    def click(s): page.locator(s+":visible").first.click(timeout=12000)
    def guide(s): page.wait_for_function("(s)=>document.querySelector('#nl-player-guide')?.dataset.step===s",arg=s,timeout=15000)
    def city():
        back=page.locator('[data-city-ux-back]:visible')
        if back.count(): back.first.click()
        else: click('.nav[data-tab="city"]')
        page.wait_for_selector('#view .city-visual:visible')
    def atlas():
        city()
        click('[data-city-ux-route="buildings"]')
        page.wait_for_selector('[data-nlux-atlas-query]:visible')
    def select_building(id):
        q=page.locator('[data-nlux-atlas-query]:visible')
        q.fill(id)
        tile=page.locator('[data-nl-city-kind="select"][data-nl-city-id="'+id+'"]:visible')
        tile.wait_for(state="visible",timeout=10000)
        name=tile.locator('b').inner_text()
        tile.click()
        detail=page.locator('[data-nl-city-detail="'+id+'"]:visible')
        detail.wait_for(state="visible",timeout=10000)
        return detail,name
    try:
        page.goto((ROOT/"index.html").as_uri(),wait_until="domcontentloaded",timeout=180000)
        guide("nation")
        page.wait_for_function("()=>document.getElementById('nl-boot-screen')?.hidden===true")
        click('#nl-player-guide [data-nl-guide="nation"]')
        click('#view [data-nation="thuc"]')
        guide("palace")
        city()
        check("no retired mill primary shortcut",page.locator('[data-city-ux-resources] [data-city-ux-route="mill"]').count()==0)
        page.screenshot(path=str(OUT/"city-map.png"))
        rates=page.evaluate("()=>__NL_CLASSIC_PRODUCTION_QUOTE__()")
        check("fresh native production",rates=={"market":9,"grain":3,"mine":20},rates)
        # All four native upgrades via the actual guide and detail controls.
        for id,next_step in [("palace","market"),("market","farm"),("farm","mine"),("mine","recruit")]:
            guide(id)
            before=state()
            quote=page.evaluate("(id)=>__NL_CLASSIC_A2_QA__.legacyCost(id)",id)
            click('#nl-player-guide [data-nl-guide="'+id+'"]')
            page.screenshot(path=str(OUT/f"city-legacy-{id}.png"))
            click('#detail-building [data-upgrade="'+id+'"]')
            guide(next_step)
            after=state()
            check("native upgrade "+id,after["buildings"][id]==before["buildings"][id]+1 and after["silver"]==before["silver"]-quote["silver"] and after["grain"]==before["grain"]-quote["grain"] and after["iron"]==before["iron"],quote)
        city()
        before=state()
        quote=page.evaluate("()=>__NL_CITY_TAX_QUOTE__()")
        click('[data-city-ux-tax]')
        after=state()
        next_quote=page.evaluate("()=>__NL_CITY_TAX_QUOTE__()")
        check("tax collection",after["silver"]==before["silver"]+quote["silver"] and next_quote["remaining"]==quote["remaining"]-1,{"before":quote,"after":next_quote})
        atlas()
        ids=set(page.locator('[data-nl-city-kind="select"]').evaluate_all("els=>els.map(e=>e.dataset.nlCityId)"))
        policy=json.loads((ROOT/"data/ngoalong/modules/city/consolidation_v2.json").read_text(encoding="utf-8"))
        check("17 primary buildings",ids==set(policy["primary"]),{"found":len(ids),"missing":sorted(set(policy["primary"])-ids),"extra":sorted(ids-set(policy["primary"]))})
        page.screenshot(path=str(OUT/"city-atlas.png"))
        click('[data-nl-city-kind="toggleCompatibility"]')
        page.wait_for_function("()=>document.querySelectorAll('[data-nl-city-kind=select]').length===38")
        ids=set(page.locator('[data-nl-city-kind="select"]').evaluate_all("els=>els.map(e=>e.dataset.nlCityId)"))
        check("all 38 compatibility identities preserved",ids==expected,{"found":len(ids)})
        for id in sorted(expected):
            try:
                detail,name=select_building(id)
                actions=detail.locator('[data-nl-city-kind]').evaluate_all("els=>els.map(e=>({kind:e.dataset.nlCityKind,disabled:e.disabled,label:e.textContent.trim().slice(0,140)}))")
                locked="Chưa đủ điều kiện mở khóa" in detail.inner_text()
                build=[a for a in actions if a["kind"]=="build"]
                retired=id in policy["aliases"] and id not in policy["compatBuild"] and id not in legacy
                valid=(any(a["kind"]=="navigateLegacy" for a in actions) if id in legacy or id=="nl_city_hall" else (not build if retired else (not locked or bool(build) and all(a["disabled"] for a in build))))
                if retired:
                    tile=page.locator('[data-nl-city-kind="select"][data-nl-city-id="'+id+'"]:visible')
                    flags=(tile.get_attribute("data-nlux-city-flags") or "").split()
                    valid=valid and "upgrade" not in flags and "Cấp kế tiếp:" not in detail.inner_text()
                if id=="nl_city_residence":
                    valid=valid and "Tăng 3% tiền trưng thu mỗi cấp" in detail.inner_text()
                check("open "+id,valid,{"name":name,"locked":locked,"actions":actions})
                page.screenshot(path=str(OUT/f"city-building-{id}.png"))
            except Exception as exc:
                check("open "+id,False,str(exc))
                atlas()
        detail,_=select_building("nl_city_residence")
        before=state()
        detail.locator('[data-nl-city-kind="build"]:visible').click()
        after=state()
        job=after["nlCity"].get("construction")
        check("residence construction queued",bool(job) and job["id"]=="nl_city_residence" and after["silver"]<before["silver"] and after["grain"]<before["grain"] and after["iron"]==before["iron"],job)
        if job and job["id"]=="nl_city_residence":
            page.wait_for_selector('[data-e04-build-dock]:visible')
            page.screenshot(path=str(OUT/"city-construction.png"))
            detail,_=select_building("nl_city_warehouse")
            check("single construction queue blocks another job",detail.locator('[data-nl-city-kind="build"]').is_disabled())
            page.clock.set_fixed_time(datetime.fromtimestamp((job["finishAt"]+1000)/1000,tz=timezone.utc))
            page.wait_for_function("()=>__P2_QA__.getGame().nlCity?.levels?.nl_city_residence===1 && !__P2_QA__.getGame().nlCity?.construction",timeout=20000)
            check("native completion settles once",state()["nlCity"]["receiptIndex"]==after["nlCity"]["receiptIndex"])
            detail,_=select_building("nl_city_residence")
            page.clock.set_fixed_time(datetime.fromtimestamp((job["finishAt"]+121000)/1000,tz=timezone.utc))
            page.wait_for_function("()=>__P2_QA__.getGame().nlCity.stock.nl_city_residence>0",timeout=20000)
            before=state()
            stock=before["nlCity"]["stock"]["nl_city_residence"]
            detail.locator('[data-nl-city-kind="harvest"]:visible').click()
            after=state()
            check("residence harvest exact credit",after["silver"]==before["silver"]+stock and after["nlCity"]["stock"]["nl_city_residence"]==0,{"stock":stock})
            quote=page.evaluate("()=>__NL_CITY_TAX_QUOTE__()")
            expected_tax=round((100+after["buildings"]["palace"]*125+after["buildings"]["market"]*35)*1.03)
            check("residence 3 percent tax quote",quote["silver"]==expected_tax,quote)
            page.screenshot(path=str(OUT/"city-harvest.png"))
        city()
        before=state()
        quote=page.evaluate("()=>__NL_CLASSIC_A2_QA__.legacyCost('market')")
        click('#view .city-visual [data-focus-building="market"]')
        click('#detail-building [data-upgrade="market"]')
        after=state()
        native=after["nlCity"].get("construction")
        check("V2 native shared timed queue",bool(native) and native.get("native") is True and native["id"]=="market" and native["finishAt"]-native["startedAt"]==90000 and after["buildings"]["market"]==2 and before["silver"]-after["silver"]==quote["silver"],native)
        if native:
            page.clock.set_fixed_time(datetime.fromtimestamp((native["finishAt"]+1000)/1000,tz=timezone.utc))
            page.wait_for_function("()=>__P2_QA__.getGame().buildings.market===3 && !__P2_QA__.getGame().nlCity.construction",timeout=20000)
        saved=page.evaluate("()=>JSON.parse(localStorage.getItem('muu_dinh_tam_quoc_v1'))")
        check("native Save v5 persists city",saved["version"]==5 and saved["nlCity"]["levels"]==state()["nlCity"]["levels"] and saved["nlCity"]["receiptIndex"]==state()["nlCity"]["receiptIndex"])
    except Exception as exc:
        check("runtime interrupted",False,str(exc))
        page.screenshot(path=str(OUT/"city-interrupted.png"))
    finally:
        check("no JavaScript errors",not errors,errors)
        (OUT/"city-report.json").write_text(json.dumps({"checks":rows,"failures":failures},ensure_ascii=False,indent=2),encoding="utf-8")
        context.close()
        browser.close()
assert not failures, failures
