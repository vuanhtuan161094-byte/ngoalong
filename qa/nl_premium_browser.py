"""Actual premium hero system and combat shell smoke."""
import json
import os
from pathlib import Path
from playwright.sync_api import sync_playwright
from nl_native_pve_a1_browser import open_page,errors
from nl_hero_ui_routes import open_tavern,open_hero_group,leave_tavern
OUT=Path(__file__).resolve().parent/"nl-premium-evidence"
OUT.mkdir(exist_ok=True)
screens=[]
with sync_playwright() as p:
    browser=p.chromium.launch(headless=True,args=["--no-sandbox","--disable-dev-shm-usage"])
    for width,height in ([(1280,720),(390,844)] if os.environ.get("NL_LEGACY_MOBILE_QA")=="1" else [(1280,720)]):
        page=open_page(browser,width=width)
        page.set_viewport_size({"width":width,"height":height})
        page.locator('.nav[data-tab="heroes"]').click()
        page.wait_for_function("""()=>{const ids=[...document.querySelectorAll('[data-hero-ux-group-button]')].map(b=>b.dataset.heroUxGroupButton);return ids.length===6&&['recruit','training','development','troops','equipment','inheritance'].every(id=>ids.includes(id));}""",timeout=15000)
        assert page.evaluate("""() => {const ids=['cao','liu','guan','zhang','zhao','huang'];const art=__NL_HERO_ART_TEST__();return ids.every(id=>art[id]?.portrait&&art[id]?.character&&window.__NL_HERO_PORTRAIT__(id)===art[id].portrait&&window.__NL_HERO_SHOWCASE_ART__(id).character===art[id].character)}""")
        for tab in ("hero","training","troops","commander","specialWeapon","inheritance","destiny","equipment","formation","rewards","recruit","awakening"):
            if tab=='recruit':
                open_tavern(page)
            elif tab=='formation':
                # Historical hero summary remains an explicit compatibility
                # view; live deployment uses the native dock (E01 gate).
                leave_tavern(page)
                page.evaluate("()=>__NL_HERO_SYSTEMS_QA__.selectSystem('formation')")
            else:
                open_hero_group(page,tab)
            page.wait_for_function("(t)=>document.querySelector('.nlh-root')?.dataset.premiumSystem===t",arg=tab)
            page.wait_for_timeout(300)
            assert page.locator(".nlh-main-body").count()==1
            assert page.evaluate("document.documentElement.scrollWidth<=innerWidth+2")
            if width>650:
                assert page.evaluate("""() => {const sidebar=document.querySelector("#sidebar"), box=sidebar.getBoundingClientRect();return [...sidebar.querySelectorAll(".nav[data-tab],.rc-direct-tavern")].every(n=>{const r=n.getBoundingClientRect();return r.width>0&&r.height>0&&r.left>=box.left-2&&r.right<=box.right+2&&r.top>=box.top-2&&r.bottom<=box.bottom+2})}""")
                # E04 intentionally uses a full-width bottom dock on hero screens,
                # while the tavern can hide its development menu. Check geometry,
                # reachability and clipping rather than the retired right-rail width.
                assert page.evaluate("""() => {
                  const root=document.querySelector('.nlh-root'),bar=root?.querySelector('.nlh-toolbar');
                  if(!root||!bar)return false;
                  if(root.dataset.premiumSystem==='recruit'&&getComputedStyle(bar).display==='none')
                    return !!root.querySelector('.rc-return-hero');
                  const r=root.getBoundingClientRect(),b=bar.getBoundingClientRect();
                  return b.width>0&&b.height>0&&b.left>=r.left-2&&b.right<=r.right+2&&b.top>=r.top-2&&b.bottom<=r.bottom+2&&
                    [...bar.querySelectorAll('.nlh-system-button')].every(n=>n.getBoundingClientRect().width>0&&n.getBoundingClientRect().height>0);
                }""")
            if tab=="troops":
                # Exercise the actual selected-hero control instead of merely checking a screenshot.
                owner=page.locator("[data-hero-troop-owner]").get_attribute("data-hero-troop-owner")
                assert owner==page.evaluate("__NL_HERO_SYSTEMS_QA__.state().selectedHero")
                assert page.locator("[data-hero-troop-preview] option").count()>0
                assert page.locator(".nl-hero-troop-stats div").count()==6
                candidate=page.evaluate("""(owner)=>Array.from(document.querySelectorAll('[data-hero-troop-preview] option')).map(o=>o.value).find(t=>__NL_CONTENT_C_QA__.mobileTroopCanSelect(owner,t))||null""",owner)
                if candidate:
                    before=page.evaluate("__P2_QA__.getGame().silver")
                    if not page.locator("[data-hero-troop-preview]").is_visible():
                        page.locator(".nlh-ux-troop-names summary").click()
                    page.locator("[data-hero-troop-preview]").select_option(candidate)
                    page.locator("[data-hero-troop-confirm]").click()
                    assert page.evaluate("(owner)=>__NL_CONTENT_C_QA__.mobileTroopAssigned(owner)?.id",owner)==candidate
                    assert page.evaluate("(owner)=>__NL_HERO_SYSTEMS_QA__.unit(owner).nlMobileTroop?.id",owner)==candidate
                    assert page.evaluate("__P2_QA__.getGame().silver")<=before
                else:
                    assert page.locator("[data-hero-troop-confirm]").is_disabled()
            if tab=="commander":assert page.locator('[data-nlc-panel="mobile-elite"]').count()==1
            page.screenshot(path=str(OUT/f"{width}-{tab}.png"))
            screens.append(f"{width}-{tab}")
        page.evaluate("()=>{const q=__P2_QA__;q.beginBattle(1,'campaign');q.debugBattle().next=Date.now()+999999;q.stepBattle()}")
        page.wait_for_function("document.querySelector('.nl-premium-battle .nl-premium-versus')&&document.querySelector('#battle-canvas')")
        page.evaluate("()=>{__P41_QA__.setVisualElapsed(520);__P41_QA__.drawScene(performance.now())}")
        page.wait_for_timeout(300)
        page.screenshot(path=str(OUT/f"{width}-battle.png"))
        screens.append(f"{width}-battle")
        assert page.evaluate("__P2_QA__.getGame().version===5")
        page.close()
    browser.close()
assert not errors,errors
(OUT/"report.json").write_text(json.dumps({"screens":screens,"errors":errors,"status":"PASS"},indent=2))
print("Premium screens",len(screens),"PASS")
