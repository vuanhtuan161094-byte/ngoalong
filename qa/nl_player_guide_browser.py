"""Fresh-Save player guide; all transactions through real visible native controls."""
from datetime import datetime,timezone
from pathlib import Path
import json
from playwright.sync_api import sync_playwright
from nl_native_pve_a1_browser import open_page,errors

ROOT=Path(__file__).resolve().parents[1]
OUT=ROOT/"qa/player-guide-runtime"
OUT.mkdir(parents=True,exist_ok=True)
with sync_playwright() as p:
    browser=p.chromium.launch(headless=True,args=["--no-sandbox","--disable-dev-shm-usage"])
    page=open_page(browser,width=1280,fixed_time=datetime(2026,12,6,12,tzinfo=timezone.utc))
    def state():return page.evaluate("()=>__P2_QA__.getGame()")
    def click(selector):page.locator(selector+":visible").first.click(timeout=15000)
    def step(s):
        page.wait_for_function("(s)=>document.querySelector('#nl-player-guide')?.dataset.step===s",arg=s,timeout=15000)
    step("nation")
    g=state()
    assert g["version"]==5 and g["silver"]==14000 and len(g["roster"])==3
    assert page.locator("#nl-player-guide").is_visible()
    assert page.locator("#view .rc-v3-city-command > #nl-player-guide:visible").count()==1
    # Guide and selector coexist in the city rail without overlap.
    assert page.evaluate("""()=>{const g=document.querySelector('#nl-player-guide'),c=document.querySelector('.rc-v3-city-command'),s=document.querySelector('#nl-screen-select');const a=g.getBoundingClientRect(),b=c.getBoundingClientRect(),d=s.getBoundingClientRect();return a.top>=b.top-1&&a.bottom<=b.bottom+1&&a.left>=b.left-1&&a.right<=b.right+1&&a.top>=d.bottom-1}""")
    # Verify only the redundant text-only page is removed; all state stays native.
    assert page.locator('[data-nl-hero207-link]').count()==0
    assert not any('207 tướng mở rộng' in x for x in page.locator('#nl-screen-select option').all_text_contents())
    click('#nl-player-guide [data-nl-guide="nation"]')
    page.wait_for_selector('#view .feature-grid>p.tiny:visible')
    assert page.locator('#nl-screen-select option').count()==1 and page.locator('#view [data-nation]:visible').count()==3
    page.wait_for_selector('#nl-player-guide:visible')
    assert page.evaluate("""()=>{const g=document.querySelector('#nl-player-guide'),v=document.querySelector('#view'),a=g.getBoundingClientRect(),b=v.getBoundingClientRect();return !['fixed','absolute'].includes(getComputedStyle(g).position)&&a.bottom<=b.top+1&&document.querySelectorAll('#nl-player-guide').length===1}"""),"Guide must not cover faction controls"
    page.screenshot(path=str(OUT/"01a-nation-compact-guide.png"))
    assert state()["roster"]==g["roster"] and state()["silver"]==g["silver"] and state()["version"]==5
    assert not state()["nationLocked"]
    click('#view [data-nation="thuc"]')
    assert state()["nationLocked"] and state()["nation"]=="thuc"
    assert state()["roster"]==g["roster"] and state()["silver"]==g["silver"] and state()["grain"]==g["grain"]
    step("palace")
    page.locator('.nav[data-tab="city"]:visible').first.click()
    page.wait_for_selector('#nl-player-guide:visible')
    rates=page.evaluate("()=>({rates:__NL_CLASSIC_PRODUCTION_QUOTE__(),mine:[...document.querySelectorAll('#view .rc-v3-city .line')].find(x=>x.textContent.includes('Bạc từ Mỏ / 10 giây'))?.textContent})")
    assert rates["rates"]=={"market":28,"grain":29,"mine":56} and "+56" in rates["mine"],rates
    page.screenshot(path=str(OUT/"01-fresh.png"))
    click('#nl-player-guide [data-nl-guide="dismiss"]')
    page.wait_for_selector('#nl-player-guide [data-nl-guide="reopen"]:visible')
    click('#nl-player-guide [data-nl-guide="reopen"]')
    for building,next_step in [("palace","market"),("market","farm"),("farm","mine"),("mine","recruit")]:
        step(building)
        before=state()
        quote=page.evaluate("(id)=>buildingCost(id)",building)
        click('#nl-player-guide [data-nl-guide="'+building+'"]')
        action='#detail-building [data-upgrade="'+building+'"]'
        page.wait_for_selector(action+':visible',timeout=15000)
        page.screenshot(path=str(OUT/("01b-"+building+".png")))
        click(action)
        step(next_step)
        after=state()
        assert after["buildings"][building]==2 and before["buildings"][building]==1
        assert after["silver"]==before["silver"]-quote["silver"] and after["grain"]==before["grain"]-quote["grain"]
        assert after["version"]==5 and after["iron"]==before["iron"]
    g=state()
    click('#nl-player-guide [data-nl-guide="recruit"]')
    page.wait_for_selector('.rc-b04-shade [data-nl-unified-recruit-id="zhao"]:visible')
    assert state()["roster"]==g["roster"] and state()["silver"]==g["silver"]
    page.screenshot(path=str(OUT/"02-recruit.png"))
    click('.rc-b04-shade [data-nl-unified-recruit-id="zhao"]')
    page.wait_for_function("()=>__P2_QA__.getGame().roster.includes('zhao')")
    assert state()["silver"]==g["silver"] and len(state()["roster"])==4
    if page.locator('[data-rc-recruit-success-close]:visible').count():
        click('[data-rc-recruit-success-close]')
    step("formation");click('#nl-player-guide [data-nl-guide="formation"]')
    page.wait_for_function("()=>document.getElementById('app').dataset.nlScreen==='formation'")
    empty=state()["slots"].index(None)
    page.screenshot(path=str(OUT/"03-formation.png"))
    click('#view [data-slot="'+str(empty)+'"]')
    assert state()["slots"][empty]=="zhao"
    step("campaign");click('#nl-player-guide [data-nl-guide="campaign"]')
    page.wait_for_selector('#view [data-nlc-panel="campaign"] [data-nlc-action="npc"]:not([disabled]):visible')
    page.screenshot(path=str(OUT/"04-campaign.png"))
    click('#view [data-nlc-panel="campaign"] [data-nlc-action="npc"]:not([disabled])')
    page.wait_for_function("()=>!!__P2_QA__.debugBattle()")
    page.wait_for_function("()=>document.querySelector('#nl-player-guide').hidden")
    assert not page.locator("#nl-player-guide").is_visible()
    page.screenshot(path=str(OUT/"05-combat.png"))
    if page.locator('[data-skip-battle="1"]:visible').count():click('[data-skip-battle="1"]')
    page.wait_for_function("()=>__P2_QA__.debugBattle()?.finished")
    result=page.evaluate("()=>({won:__P2_QA__.debugBattle().won,progress:__NL_PROGRESS_QA__.snapshot()})")
    assert result["won"] and result["progress"]["mobileClears"]==1 and result["progress"]["legacyClears"]==0,result
    page.screenshot(path=str(OUT/"06-reward.png"))
    click('[data-end-battle="1"]')
    step("training")
    click('#nl-player-guide [data-nl-guide="training"]')
    page.wait_for_selector('.nlh-root[data-premium-system="training"]:visible')
    before=state()["silver"]
    page.screenshot(path=str(OUT/"07-training.png"))
    click('#view .nlh-root[data-premium-system="training"] [data-nlh-action="trainBatch"][data-nlh-count="1"]')
    assert state()["silver"]==before-700
    step("")
    final=state()
    assert final["version"]==5 and not page.locator("#nl-player-guide").is_visible() and not errors,errors
    stored=page.evaluate("()=>localStorage.getItem('muu_dinh_tam_quoc_v1')")
    reopened=open_page(browser,stored=stored,width=1280,fixed_time=datetime(2026,12,6,12,tzinfo=timezone.utc))
    reopened.wait_for_function("()=>document.querySelector('#nl-player-guide')?.dataset.step===''")
    reloaded=reopened.evaluate("()=>__P2_QA__.getGame()")
    assert reloaded["version"]==5 and reloaded["slots"]==final["slots"] and reloaded["silver"]==final["silver"]
    assert reopened.locator("#nl-player-guide").is_visible() and not errors,errors
    reopened.locator('#nl-player-guide [data-nl-guide="roadmap"]:visible').click()
    reopened.wait_for_selector('[data-nl-guide-roadmap]:visible',timeout=15000)
    assert reopened.locator('[data-nl-guide-mission][data-status="done"]').count()==9
    reopened.screenshot(path=str(OUT/"08-roadmap.png"))
    assert reopened.evaluate("()=>__P2_QA__.getGame().silver")==final["silver"]
    alternate=open_page(browser,width=1280,fixed_time=datetime(2026,12,6,12,tzinfo=timezone.utc))
    alternate.locator('#nl-player-guide [data-nl-guide="nation"]:visible').click()
    alternate.locator('#view [data-nation="nguy"]:visible').click()
    alt=alternate.evaluate("()=>__P2_QA__.getGame()")
    assert alt["nation"]=="nguy" and alt["nationLocked"] and set(alt["roster"])=={"cao","dian","xun"}
    assert alt["silver"]==14000 and alt["grain"]==6500 and alt["version"]==5
    alternate.wait_for_function("()=>document.querySelector('#nl-player-guide')?.dataset.step==='palace'")
    assert not errors,errors
    (OUT/"report.json").write_text(json.dumps({"status":"PASS","source":"fresh Save visible native controls","save":5,"progress":result["progress"],"trainingDebit":700,"errors":errors},indent=2))
    print("PASS player guide native free recruit, deployment, first Mobile win, paid training, reload")
    browser.close()
