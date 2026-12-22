"""Focused real-Chromium Hero207 UI, campaign recruitment, combat registry, Save-v5 reload."""
from __future__ import annotations
import json
import shutil
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright
from nl_hero_ui_routes import open_tavern, leave_tavern

if hasattr(sys.stdout,"reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8",errors="replace")
ROOT=Path(__file__).resolve().parents[1]
HTML=(ROOT/"index.html").read_text(encoding="utf-8")
PACK=json.loads((ROOT/"data/ngoalong/alpha_content.json").read_text(encoding="utf-8"))
SAVE_KEY="muu_dinh_tam_quoc_v1"
STUB="""<script>window.__P2_ENABLE_QA__=true;const __store=__NL_STORE__;Object.defineProperty(window,'localStorage',{configurable:true,value:{getItem:k=>Object.prototype.hasOwnProperty.call(__store,k)?__store[k]:null,setItem:(k,v)=>__store[k]=String(v),removeItem:k=>delete __store[k],clear:()=>Object.keys(__store).forEach(k=>delete __store[k])}});</script>"""
checks=[]
errors=[]
def check(label,value):
 ok=bool(value)
 checks.append({"name":label,"pass":ok})
 print(("PASS " if ok else "FAIL ")+label,flush=True)
def open_page(browser,width=1280,stored=None):
 page=browser.new_page(viewport={"width":width,"height":720 if width>600 else 844},device_scale_factor=1)
 page.on("pageerror",lambda err:errors.append(str(err)))
 store={} if stored is None else {SAVE_KEY:stored}
 page.add_init_script(STUB.replace("__NL_STORE__",json.dumps(store,ensure_ascii=False)).removeprefix("<script>").removesuffix("</script>"))
 page.goto((ROOT/"index.html").as_uri(),wait_until="domcontentloaded",timeout=180000)
 try:
  page.wait_for_function("()=>!!window.__P2_QA__ && !!document.querySelector('#rc-bottom-dock') && !document.querySelector('#nl-boot-screen:not([hidden])')?.getClientRects().length",timeout=45000)
 except Exception:
  page.screenshot(path=str(ROOT/"qa/F00-boot-diagnostic.png"),full_page=False)
  print("BOOT_DIAGNOSTIC",json.dumps({"errors":errors,"state":page.evaluate("()=>({ready:document.readyState,boot:document.getElementById('nl-boot-screen')?.innerText,qa:!!window.__P2_QA__})")},ensure_ascii=False),flush=True)
  raise
 return page
def navigate_group(page,tab):
 dock=page.locator('#rc-bottom-dock .nav[data-tab="'+tab+'"]:visible')
 if dock.count():
  dock.first.click()
 else:
  menu=page.locator('#rc-global-menu')
  if menu.get_attribute("aria-hidden")!="false":
   page.locator('#rc-open-menu').click()
  menu.locator('.nav[data-tab="'+tab+'"]:visible').first.click()
 page.wait_for_function("(tab)=>document.getElementById('app')?.dataset.nlScreen===tab",arg=tab,timeout=15000)
def main():
 with sync_playwright() as p:
  browser=p.chromium.launch(headless=True,executable_path=shutil.which("chromium"),args=["--no-sandbox","--disable-dev-shm-usage"])
  page=open_page(browser)
  if "--group-g-final" in sys.argv:
   # Native read-only navigation. No destructive reset, import or claim in this fixture.
   routes=[("G01","tech","[data-rc-tech-root]"),("G02","nation","#view"),("G03","quests","#view"),("G04","replays",".rc-v3-replay-archive"),("G05","journal","#view"),("G06","settings","[data-nl-audio-settings]")]
   for code,tab,selector in routes:
    navigate_group(page,tab)
    root=page.locator(selector).first
    root.wait_for(state="visible",timeout=15000)
    check(code+" native route and Save v5",page.evaluate("(tab)=>document.getElementById('app').dataset.nlScreen===tab&&__P2_QA__.getGame().version===5",tab))
    if code=="G01":
     check("G01 native technology tracks",root.locator('[data-rc-tech-node]').count()>0)
    if code=="G04":
     check("G04 native archive or genuine empty state",root.locator('.rc-v3-replay-list').count()==1 and root.locator('.rc-v3-replay-showcase').count()==1)
    if code=="G05":
     check("G05 native backup controls",root.get_by_text("Xuất dữ liệu",exact=True).count()>0 and root.get_by_text("Nhập dữ liệu",exact=True).count()>0)
    if code=="G06":
     check("G06 native sound controls",root.locator('input[data-nlaudio-mute]').count()==1 and root.locator('input[data-nlaudio-music]').count()==1)
    page.screenshot(path=str(ROOT/("qa/"+code+"-"+tab+".png")),full_page=False,animations="disabled")
   page.locator('#rc-open-menu').click()
   menu=page.locator('#rc-global-menu[aria-hidden="false"]')
   menu.wait_for(state="visible",timeout=15000)
   check("G07 existing native menu destinations and dock",menu.locator('.nav[data-tab]').count()>0 and page.locator('#rc-bottom-dock').count()==1)
   page.screenshot(path=str(ROOT/"qa/G07-menu.png"),full_page=False,animations="disabled")
   menu.locator('[data-rc-menu-close]').click()
   check("G07 closes without changing native route",page.evaluate("()=>document.getElementById('app').dataset.nlScreen==='settings'") and not errors)
   (ROOT/"qa/G-group-receipt.json").write_text(json.dumps({"scope":"group-G","fixture":"isolated Save v5; read-only navigation, archive may be empty; no destructive action or fabricated rewards","checks":checks,"pageErrors":errors},ensure_ascii=False,indent=2),encoding="utf-8")
   browser.close()
   return 0 if all(x["pass"] for x in checks) else 1
  if "--group-f-final" in sys.argv:
   navigate_group(page,"campaign")
   atlas=page.locator('[data-nlc-panel="campaign"]:visible').first
   if not atlas.count():
    page.wait_for_selector('#view .stage[data-stage]',timeout=15000)
   check("F01 native campaign route and Save v5",page.evaluate("()=>__P2_QA__.getGame().version===5") and page.locator('#view :is([data-stage],[data-nlc-map])').count()>0)
   page.screenshot(path=str(ROOT/"qa/F01-campaign.png"),full_page=False,animations="disabled")
   stage=page.locator('#view .stage[data-stage="1"]:visible')
   if stage.count():
    stage.first.click()
    launch=page.locator('#view button[data-battle]:visible').first
    check("F02 native selected stage ID",launch.count()>0 and launch.get_attribute('data-battle')=="1")
   else:
    preview=page.locator('#view [data-rc-raid-preview]:visible').first
    preview.wait_for(state="visible",timeout=15000)
    npc=preview.get_attribute('data-rc-raid-preview')
    preview.click()
    check("F02 exact source NPC preview",page.locator('#view [data-raid-preview-npc="'+npc+'"]').count()>0)
   page.screenshot(path=str(ROOT/"qa/F02-stage.png"),full_page=False,animations="disabled")
   navigate_group(page,"world")
   page.wait_for_function("""()=>{const m=document.querySelector('.cl-map[data-f03-exact-assets="1"]');return !!m&&[...m.querySelectorAll('img.f03-native-sprite')].every(i=>i.complete&&i.naturalWidth>0);}""",timeout=30000)
   graph=page.evaluate("""()=>{const m=document.querySelector('.cl-map'),src=window.__NL_F03_ARCHITECTURE__;return {nodes:[...m.querySelectorAll('[data-cl-node]')].map(n=>[n.dataset.clNode,n.dataset.f03Asset,n.style.left,n.style.top,n.querySelector('img')?.getAttribute('src')===src[n.dataset.f03Asset]]),roads:m.querySelectorAll('svg .cl-road').length};}""")
   check("F03 exact architecture and unchanged 10 nodes/18 routes",len(graph["nodes"])==10 and graph["roads"]==18 and all(x[4] for x in graph["nodes"]))
   page.screenshot(path=str(ROOT/"qa/F03-world.png"),full_page=False,animations="disabled")
   navigate_group(page,"tower")
   page.locator('[data-nlux-rebuild="tower-r2"]:visible').wait_for(state="visible",timeout=15000)
   check("F04 native 20 floors and actual trial state",page.locator('[data-tower-floor]').count()==20 and page.evaluate("()=>__NL_TRIAL_HUB_VIEW__().nativeFloors===20"))
   page.screenshot(path=str(ROOT/"qa/F04-tower.png"),full_page=False,animations="disabled")
   navigate_group(page,"arena")
   page.locator('[data-nlux-rebuild="arena-r2"]:visible').wait_for(state="visible",timeout=15000)
   check("F05 offline arena actual five slot display and native state",page.locator('.nlux-arena-hero').count()==5 and page.evaluate("()=>!!__NL_TRIAL_HUB_VIEW__()&&__P2_QA__.getGame().version===5") and not errors)
   page.screenshot(path=str(ROOT/"qa/F05-arena.png"),full_page=False,animations="disabled")
   (ROOT/"qa/F-group-receipt.json").write_text(json.dumps({"scope":"group-F","fixture":"fresh isolated Save v5, navigation and read-only native state","checks":checks,"world":graph,"pageErrors":errors},ensure_ascii=False,indent=2),encoding="utf-8")
   browser.close()
   return 0 if all(x["pass"] for x in checks) else 1
  if "--group-e-final" in sys.argv:
   # Existing exact native deployment, plan, combat and recorded replay routes.
   navigate_group(page,"formation")
   deploy=page.locator('.nl-command-deployment[data-e01-premium]:visible').first
   deploy.wait_for(state="visible",timeout=15000)
   page.wait_for_function("""()=>{const root=document.querySelector('[data-e01-premium]');return !!root&&window.__NL_ART_D2_QA__?.premium48Ready()&&[...root.querySelectorAll('canvas[data-e01-appearance]')].every(c=>{const id=__NL_ART_D2_QA__.premium48Resolve(JSON.parse(c.dataset.e01Appearance));return !id||(c.dataset.e01Model===id&&Number(c.dataset.e01Painted)===(c.dataset.warTroopShowcase==='1'?1:9));});}""",timeout=120000)
   before=page.evaluate("()=>__P2_QA__.getGame()")
   slots=deploy.locator('.nl-deploy-grid [data-slot]')
   check("E01 exact nine slots, maximum five deployed and Save v5",slots.count()==9 and sorted(int(x.get_attribute('data-slot')) for x in slots.all())==list(range(9)) and sum(bool(x) for x in before["slots"])<=5 and before["version"]==5)
   page.screenshot(path=str(ROOT/"qa/E01-deployment.png"),full_page=False,animations="disabled")
   deploy.locator('[data-war-plans]').click()
   dialog=page.locator('.war-plan-dialog[open]')
   dialog.wait_for(state="visible",timeout=15000)
   cards=dialog.locator('[data-war-plan-id]')
   assert cards.count()==29
   plan=cards.first.get_attribute('data-war-plan-id')
   cards.first.click()
   check("E02 native plan preview, exact catalogue and no silent slot move",dialog.locator('.war-plan-preview').get_attribute('data-war-preview-id')==plan and page.evaluate("()=>__P2_QA__.getGame().slots")==before["slots"] and page.evaluate("()=>__P2_QA__.getGame().formation")==before["formation"])
   page.screenshot(path=str(ROOT/"qa/E02-formation-plan.png"),full_page=False,animations="disabled")
   dialog.locator('[data-war-apply-plan]').click()
   check("E02 actual apply retains native slot identities",page.evaluate("()=>__P2_QA__.getGame().p3PresetId")==plan and page.evaluate("()=>__P2_QA__.getGame().slots")==before["slots"])
   # Fresh isolated profile, not production Save; actual launch from native campaign.
   navigate_group(page,"campaign")
   launch=page.locator('#view button[data-nlc-action="npc"]:visible:not([disabled])').first
   launch.wait_for(state="visible",timeout=15000)
   expected=page.evaluate("()=>__P2_QA__.getGame().slots.map((id,slot)=>id&&__P2_QA__.getGame().hero[id]?.troops>=30?[id,slot]:null).filter(Boolean)")
   launch.click()
   battle=page.locator('.nl-premium-battle:visible').first
   page.locator('#battle-canvas').wait_for(state="visible",timeout=15000)
   page.wait_for_function("()=>{const d=window.__NL_ART_D2_QA__,m=d?.metrics?.();return !!d?.ready?.()&&!!m&&(m.premiumTroops+m.originalTroops)>0}",timeout=120000)
   actual=page.evaluate("()=>{const b=__P2_QA__.debugBattle();return {p:b.p.map(u=>[u.id,u.slot]),e:b.e.length,finished:b.finished}}")
   check("E03 native P2 lineup and visible battle controls",sorted(actual["p"])==sorted(expected) and actual["e"]>0 and battle.locator('.battle-tools [data-speed]').count()==3)
   page.screenshot(path=str(ROOT/"qa/E03-live.png"),full_page=False,animations="disabled")
   # Native P2 skip resolves the actual fight and settles once; no grant helper.
   page.evaluate("()=>{if(!__P2_QA__.debugBattle().finished)__P2_QA__.skipBattle()}")
   result=page.locator('#battle-result[data-e04-settled="true"]')
   result.wait_for(state="visible",timeout=30000)
   rewards=result.evaluate("""root=>{const summary=root.querySelector('.e04-reward-summary'),tiles=[...(summary?.querySelectorAll('.e04-reward-tile')||[])],b=__P2_QA__.debugBattle();return {won:!!b.won,exact:!summary||tiles.map(t=>t.dataset.e04RewardText).join(' · ')===summary.dataset.e04RewardSource,displayed:tiles.every(t=>t.textContent===t.dataset.e04RewardText),count:tiles.length,nativeButtons:root.querySelectorAll('[data-end-battle],[data-replay-last]').length};}""")
   check("E04 settled outcome and actual reward source",rewards["exact"] and rewards["displayed"] and rewards["nativeButtons"]==3 and (not rewards["won"] or rewards["count"]>0))
   page.screenshot(path=str(ROOT/"qa/E04-result.png"),full_page=False,animations="disabled")
   state_expr="()=>{const g=__P2_QA__.getGame();return {silver:g.silver,grain:g.grain,merit:g.merit,reportCount:(g.battleReports||[]).length}}"
   settled=page.evaluate(state_expr)
   result.locator('[data-replay-last]').click()
   page.wait_for_function("()=>__P2_QA__.debugBattle()?.replay===true",timeout=15000)
   replay=page.locator('.nl-premium-battle[data-e05-replay="1"]')
   replay.wait_for(state="visible",timeout=15000)
   check("E05 real recorded replay, native controls and no reward duplication",replay.locator('.battle-tools [data-replay-toggle],.battle-tools [data-replay-step],.battle-tools [data-replay-reset],.battle-tools [data-end-battle]').count()==4 and replay.locator('#replay-slider').is_visible() and settled==page.evaluate(state_expr))
   page.screenshot(path=str(ROOT/"qa/E05-replay.png"),full_page=False,animations="disabled")
   check("Group E no JavaScript errors",not errors)
   (ROOT/"qa/E-group-receipt.json").write_text(json.dumps({"scope":"group-E","fixture":"fresh isolated Save v5; native campaign launch and native P2 skip settlement; actual recorded replay","checks":checks,"reward":rewards,"pageErrors":errors},ensure_ascii=False,indent=2),encoding="utf-8")
   browser.close()
   return 0 if all(x["pass"] for x in checks) else 1
  if "--group-d-final" in sys.argv:
   navigate_group(page,"heroes")
   leave_tavern(page)
   page.evaluate("()=>{const h=__NL_HERO_SYSTEMS_QA__;h.selectHero('liu');h.selectSystem('commander')}")
   commander=page.locator('[data-nlh-system-body="commander"]:visible').first
   commander.wait_for(state="visible",timeout=15000)
   canvas=commander.locator('canvas.rc-c04-squad[data-c04-appearance-id]')
   check("C04 one exact stage canvas and six source attributes",canvas.count()==1 and commander.locator('.rc-c04-stat[data-c04-stat]').count()==6)
   try:
    page.wait_for_function("()=>document.querySelector('canvas.rc-c04-squad')?.dataset.c04Painted==='9'",timeout=20000)
    check("C04 nine exact preview soldiers painted",True)
   except Exception:
    check("C04 nine exact preview soldiers painted",False)
   page.screenshot(path=str(ROOT/"qa/C04-commander-final.png"),full_page=False,animations="disabled")
   # Reuse existing isolated D08 fixture and native grant/equip engine; not earned progression.
   fixture=page.evaluate("()=>{const f=__NL_ITEM_QA__.d08VisualFixture();f.game.lastTick=Date.now()+86400000;__P2_QA__.setGame(f.game);return {heroId:f.heroId,compareUid:f.compareUid,gear:f.gear,bag:f.bag,occupied:f.occupied}}")
   key=fixture["heroId"]
   snapshot=page.evaluate("()=>{const g=__P2_QA__.getGame();return {items:g.items,gear:g.gear,stacks:g.nlItemsV1.stacks,roster:g.roster,version:g.version}}")
   navigate_group(page,"equipment")
   panel=page.locator('#view .nli-panel:visible').first
   panel.wait_for(state="visible",timeout=15000)
   check("D01 native catalogue, filter, paging and true seven slots",panel.locator('.nli-slots .nli-slot').count()==7 and panel.locator('[data-nli-tab]').count()>=8 and panel.locator('[data-nli-page]').count()==2)
   page.screenshot(path=str(ROOT/"qa/D01-equipment.png"),full_page=False,animations="disabled")
   page.locator('[data-nlux-item-route="warehouse"]:visible').first.click()
   warehouse=page.locator('[data-d02-layout]:visible').first
   warehouse.wait_for(state="visible",timeout=15000)
   check("D02 native warehouse and actual stack quantities",warehouse.locator('[data-d02-select]').count()>0 and warehouse.locator('.d02-qty').count()>0 and warehouse.locator('[data-nli-item-mode]').count()==3)
   page.screenshot(path=str(ROOT/"qa/D02-warehouse.png"),full_page=False,animations="disabled")
   navigate_group(page,"heroes")
   page.evaluate("(id)=>{const h=__NL_HERO_SYSTEMS_QA__;h.selectHero(id);h.selectSystem('equipment')}",key)
   loadout=page.locator('[data-nl-hero-equipment] [data-nli-hero-loadout]:visible').first
   loadout.wait_for(state="visible",timeout=15000)
   check("D03 seven compatible owned slots and native actions",loadout.locator('.nli-slots .nli-slot').count()==7 and loadout.locator('[data-nli-preview]').count()>0)
   loadout.locator('[data-nli-preview]:visible').first.click()
   check("D03 actual comparison",page.locator('.nli-comparison:visible').count()>0)
   page.screenshot(path=str(ROOT/"qa/D03-loadout.png"),full_page=False,animations="disabled")
   card=loadout.locator('.nli-loadout-card:visible').first
   check("D04 actual item-specific cap, target and quote",int(card.get_attribute('data-d01-reinforce-cap'))>=int(card.get_attribute('data-d01-reinforce-level')) and int(card.get_attribute('data-d01-reinforce-target'))<=int(card.get_attribute('data-d01-reinforce-cap')) and card.locator('.d01-reinforce-quote').count()==1)
   page.screenshot(path=str(ROOT/"qa/D04-reinforce-quote.png"),full_page=False,animations="disabled")
   for code,system,selector in [('D05','specialWeapon','.rc-c05-shell,.nlh-feature-panel'),('D06','inheritance','.rc-c06-shell'),('D07','destiny','.rc-c07-shell')]:
    page.evaluate("(s)=>__NL_HERO_SYSTEMS_QA__.selectSystem(s)",system)
    body=page.locator('[data-nlh-system-body="'+system+'"]:visible').first
    body.wait_for(state="visible",timeout=15000)
    check(code+" native progression and source/fallback contract",body.locator(selector).count()>0 and body.locator('.rc-d-source[open]').count()==0)
    page.screenshot(path=str(ROOT/("qa/"+code+"-"+system+".png")),full_page=False,animations="disabled")
   after=page.evaluate("()=>{const g=__P2_QA__.getGame();return {items:g.items,gear:g.gear,stacks:g.nlItemsV1.stacks,roster:g.roster,version:g.version}}")
   check("Group D read-only inspection retains equipment, stacks, roster and Save v5",snapshot==after and not errors)
   (ROOT/"qa/D-group-receipt.json").write_text(json.dumps({"scope":"group-D","fixture":"existing D08 QA-only populated native inventory; no earned progression","fixtureSummary":fixture,"checks":checks,"pageErrors":errors},ensure_ascii=False,indent=2),encoding="utf-8")
   browser.close()
   return 0 if all(x["pass"] for x in checks) else 1
  if "--group-b-final" in sys.argv or "--group-c-final" in sys.argv:
   page.locator('.nav[data-tab="heroes"]').click()
   leave_tavern(page)
   overview=page.locator('[data-rc-hero-focus="overview"]')
   overview.wait_for(state="visible",timeout=15000)
   if "--group-c-final" not in sys.argv:
    picker=overview.locator('.nlux-b03-picker > summary')
    picker.click()
    roster=overview.locator('.nlh-roster')
    roster.wait_for(state="visible")
    actual_roster=page.evaluate("()=>__P2_QA__.getGame().roster")
    check("B02 native owned count and unique visible identities",int(roster.locator('[data-nl-roster-total]').get_attribute('data-nl-roster-total'))==len(actual_roster) and roster.locator('.nlh-portrait-card').count()==min(8,len(actual_roster)) and len(set(actual_roster))==len(actual_roster))
    page.screenshot(path=str(ROOT/"qa/B02-roster.png"),full_page=False,animations="disabled")
    picker.click()
    open_tavern(page)
    rows=page.evaluate("()=>__NL_UNIFIED_RECRUIT_QA__.rows()")
    check("B01 single native catalogue with 374 unique identities",page.locator('[data-nl-unified-recruit]').count()==1 and len(rows)==374 and len({r["id"] for r in rows})==374)
    page.locator('[data-nl-recruit-availability]').select_option('owned')
    check("B01 owned filter uses actual roster",page.evaluate("""()=>[...document.querySelectorAll('[data-nl-recruit-candidate]')].every(c=>__P2_QA__.getGame().roster.includes(c.dataset.nlRecruitCandidate))"""))
   else:
    open_tavern(page)
    rows=page.evaluate("()=>__NL_UNIFIED_RECRUIT_QA__.rows()")
   row=next((r for r in rows if not r["owned"] and r.get("npcGate") and r.get("adapter")=="source"),None)
   assert row,row
   key=row["id"]
   page.locator('[data-nl-recruit-query]').fill(key)
   page.locator('[data-nl-recruit-query]').press("Enter")
   cta=page.locator('[data-nl-unified-recruit-id="'+key+'"]:visible')
   check("B01 exact ID search and clean CTA",cta.count()==1 and cta.inner_text().strip()=="Chiêu mộ" and bool(cta.get_attribute("title")))
   page.screenshot(path=str(ROOT/"qa/B01-recruit.png"),full_page=False,animations="disabled")
   # Disposable eligibility fixture; the subsequent click is the actual native transaction.
   gate=page.evaluate("""(id)=>{const q=__NL_MOBILE_RECRUIT__.sourceQuote(id),g=__P2_QA__.getGame();g.nlContentC.cleared[q.npcGate.npcId]=true;g.silver=Math.max(g.silver,q.silver)+1000;g.lastTick=Date.now()+86400000;__P2_QA__.setGame(g);return __NL_MOBILE_RECRUIT__.sourceQuote(id);}""",key)
   assert gate["ready"],gate
   page.locator('.nav[data-tab="heroes"]').click()
   open_tavern(page)
   page.locator('[data-nl-recruit-query]').fill(key)
   page.locator('[data-nl-recruit-query]').press("Enter")
   cta=page.locator('[data-nl-unified-recruit-id="'+key+'"]:visible')
   assert cta.is_enabled()
   before=page.evaluate("()=>__P2_QA__.getGame()")
   cta.click()
   modal=page.locator('.rc-b06[data-rc-b06-id="'+key+'"]')
   modal.wait_for(state="visible",timeout=15000)
   after=page.evaluate("()=>__P2_QA__.getGame()")
   check("B06 actual native grant, one debit and no duplicate ID",key not in before["roster"] and after["roster"].count(key)==1 and len(after["roster"])==len(before["roster"])+1 and before["silver"]-after["silver"]==gate["silver"])
   check("B06 duplicate recruit rejected",not page.evaluate("(id)=>__NL_UNIFIED_RECRUIT_QA__.recruit(id)",key) and page.evaluate("()=>__P2_QA__.getGame().silver")==after["silver"])
   page.wait_for_function("()=>{const i=document.querySelector('.rc-b06-art img');return i?.complete&&i.naturalWidth>0}",timeout=15000)
   check("B06 actual identity, full art and visible footer",modal.evaluate("""m=>{const r=m.getBoundingClientRect(),f=m.querySelector('footer').getBoundingClientRect();return r.left>=0&&r.top>=0&&r.right<=innerWidth&&r.bottom<=innerHeight&&f.bottom<=r.bottom&&f.top>=r.top&&m.querySelectorAll('.rc-b06-frame i').length===4&&!m.querySelector('details').open&&getComputedStyle(m.querySelector('.rc-b06-art img')).objectFit==='contain'}"""))
   page.screenshot(path=str(ROOT/"qa/B06-success.png"),full_page=False,animations="disabled")
   modal.locator('.rc-b06-info > details > summary').click()
   check("B06 optional skill disclosure",modal.locator('.rc-b06-info > details[open]').count()==1)
   modal.locator('[data-rc-recruit-success-profile]').click()
   overview=page.locator('[data-rc-hero-focus="overview"]')
   overview.wait_for(state="visible",timeout=15000)
   check("B06 profile navigation and Save v5",overview.get_attribute('data-hero-id')==key and page.evaluate("()=>JSON.parse(localStorage.getItem('muu_dinh_tam_quoc_v1')).roster").count(key)==1 and page.evaluate("()=>__P2_QA__.getGame().version")==5 and not errors)
   report={"scope":"group-B-final","fixture":"NPC eligibility fixture; real native recruit click","heroId":key,"catalogueCount":len(rows),"rosterBefore":len(before["roster"]),"rosterAfter":len(after["roster"]),"silverDebit":before["silver"]-after["silver"],"checks":checks,"pageErrors":errors}
   (ROOT/"qa/B-group-receipt.json").write_text(json.dumps(report,ensure_ascii=False,indent=2),encoding="utf-8")
   print(json.dumps(report,ensure_ascii=False),flush=True)
   if "--group-c-final" in sys.argv:
    page.evaluate("()=>__NL_HERO_SYSTEMS_QA__.selectHero('liu')")
    snapshot=page.evaluate("()=>{const g=__P2_QA__.getGame();return {roster:g.roster,hero:g.hero,silver:g.silver,version:g.version}}")
    for code,system in [('C01','training'),('C02','awakening'),('C03','troops'),('C04','commander'),('C05','rewards')]:
     page.evaluate("(s)=>__NL_HERO_SYSTEMS_QA__.selectSystem(s)",system)
     body=page.locator('[data-nlh-system-body="'+system+'"]:visible').first
     body.wait_for(state="visible",timeout=15000)
     if code=='C01':
      check("C01 native batch sizes and actual price projection",body.locator('.rc-c01-choice').count()==3 and body.locator('[data-nlh-count]').evaluate_all("xs=>xs.map(x=>Number(x.dataset.nlhCount))")==[1,5,10] and body.locator('.rc-c01-price').count()==3)
     elif code=='C02':
      check("C02 actual awakening card and native material gate",body.locator('.nlh-aw-card').count()==1 and body.locator('.nlh-aw-card .nlh-aw-material').count()>0 and body.locator('[data-nlh-action="mobileAwaken"]').count()==1)
     elif code=='C03':
      check("C03 existing native troop owner and exact source ID retained",body.locator('.rc-c03-panel[data-c03-unit-id]').count()==1 and body.locator('[data-vt-troop-card]').count()>0)
     elif code=='C04':
      check("C04 existing elite owner and six source attributes",body.locator('[data-c04-appearance-id]').count()==1 and body.locator('[data-c04-stat]').count()==6)
     else:
      check("C05 28 campaign milestones and optional material shop",body.locator('[data-c05-milestone]').count()==28 and body.locator('.rc-c-info[open]').count()==0 and body.locator('[data-nlh-action="materialBuy"]').count()>0)
     page.screenshot(path=str(ROOT/("qa/"+code+"-"+system+".png")),full_page=False,animations="disabled")
    final=page.evaluate("()=>{const g=__P2_QA__.getGame();return {roster:g.roster,hero:g.hero,silver:g.silver,version:g.version}}")
    check("Group C read-only navigation retains native hero, roster, silver and Save v5",snapshot==final and not errors)
    (ROOT/"qa/C-group-receipt.json").write_text(json.dumps({"scope":"group-C","checks":checks,"pageErrors":errors},ensure_ascii=False,indent=2),encoding="utf-8")
   browser.close()
   return 0 if all(x["pass"] for x in checks) else 1
  if "--b04-only" in sys.argv:
   page.locator('.nav[data-tab="heroes"]').click()
   open_tavern(page)
   # Choose a real locked source identity, preferring the mockup subject if present.
   row=page.evaluate("""()=>{const rows=__NL_UNIFIED_RECRUIT_QA__.rows().filter(r=>!r.owned&&!r.enabled&&r.npcGate);return rows.find(r=>r.name==='Đại Kiều')||rows[0];}""")
   assert row and row["npcGate"],row
   key=row["id"]
   def open_candidate():
    page.locator('[data-nl-recruit-query]').fill(key)
    page.locator('[data-nl-recruit-query]').press("Enter")
    page.locator('[data-nl-recruit-focus="'+key+'"]:visible').click()
    modal=page.locator('.rc-b04-unowned[data-rc-b04-id="'+key+'"]')
    modal.wait_for(state="visible",timeout=15000)
    modal.locator('img[data-rc-b04-art]').wait_for(state="visible")
    page.wait_for_function("()=>{const i=document.querySelector('.rc-b04-unowned img[data-rc-b04-art]');return i?.complete&&i.naturalWidth>0}",timeout=15000)
    return modal
   before=page.evaluate("()=>{const g=__P2_QA__.getGame();return {roster:g.roster,silver:g.silver,version:g.version}}")
   modal=open_candidate()
   cta=modal.locator('[data-nl-unified-recruit-id="'+key+'"]')
   gate=modal.locator('[data-rc-b04-gate]').inner_text()
   price=modal.locator('[data-rc-b04-price]').inner_text()
   geometry=modal.evaluate("""m=>{const r=m.getBoundingClientRect(),a=m.querySelector('.rc-b04-actions').getBoundingClientRect(),s=m.querySelector('.rc-b04-scroll');return {inside:r.left>=0&&r.top>=0&&r.right<=innerWidth&&r.bottom<=innerHeight,footer:a.bottom<=r.bottom&&a.top>=r.top,collapsed:[...m.querySelectorAll('details')].every(d=>!d.open),corners:m.querySelectorAll('.rc-b04-frame i').length,artFit:getComputedStyle(m.querySelector('[data-rc-b04-art]')).objectFit,scrollHeight:s.scrollHeight,clientHeight:s.clientHeight}}""")
   check("B04 locked exact identity, source and price visible",cta.is_disabled() and cta.inner_text().strip()=="Chiêu mộ" and row["npcGate"]["npcName"] in gate and bool(price.strip()) and modal.locator('[data-rc-b04-status="locked"]').is_visible())
   check("B04 native 1280x720 composition and collapsed optional details",geometry["inside"] and geometry["footer"] and geometry["collapsed"] and geometry["corners"]==4 and geometry["artFit"]=="contain")
   page.screenshot(path=str(ROOT/"qa/B04-locked.png"),full_page=False,animations="disabled")
   modal.locator('.rc-b04-skill > summary').click()
   check("B04 skill disclosure opens on demand",modal.locator('details.rc-b04-skill').get_attribute('open') is not None)
   modal.locator('.rc-b04-disclosures > details').last.locator('summary').click()
   check("B04 only one optional disclosure open",modal.locator('.rc-b04-disclosures > details[open]').count()==1)
   modal.locator('.rc-b04-x').click()
   after_preview=page.evaluate("()=>{const g=__P2_QA__.getGame();return {roster:g.roster,silver:g.silver,version:g.version}}")
   check("B04 close restores candidate focus and does not recruit",page.locator('.rc-b04-unowned').count()==0 and page.evaluate("(id)=>document.activeElement?.dataset.nlRecruitFocus===id",key) and before["roster"]==after_preview["roster"] and before["version"]==after_preview["version"] and after_preview["silver"]>=before["silver"])
   # Disposable native eligibility fixture; no recruitment or gameplay mutation in production.
   ready=page.evaluate("""(id)=>{const q=__NL_MOBILE_RECRUIT__.sourceQuote(id),g=__P2_QA__.getGame();g.nlContentC.cleared[q.npcGate.npcId]=true;g.silver=Math.max(g.silver,q.silver);__P2_QA__.setGame(g);return __NL_UNIFIED_RECRUIT_QA__.rows().find(r=>r.id===id);}""",key)
   modal=open_candidate()
   check("B04 ready CTA uses same native identity and eligibility",ready["enabled"] and modal.locator('[data-nl-unified-recruit-id="'+key+'"]').is_enabled() and modal.locator('[data-rc-b04-status="ready"]').is_visible())
   page.screenshot(path=str(ROOT/"qa/B04-ready-fixture.png"),full_page=False,animations="disabled")
   check("B04 no JavaScript exceptions",not errors)
   report={"scope":"B04","heroId":key,"heroName":row["name"],"geometry":geometry,"gate":gate,"price":price,"readyFixture":True,"checks":checks,"pageErrors":errors}
   (ROOT/"qa/B04-receipt.json").write_text(json.dumps(report,ensure_ascii=False,indent=2),encoding="utf-8")
   print(json.dumps(report,ensure_ascii=False),flush=True)
   # B05 uses a fresh disposable save and the actual owned overview.
   page.close()
   page=open_page(browser)
   page.locator('.nav[data-tab="heroes"]').click()
   leave_tavern(page)
   entry=page.locator('[data-nlh-action="skillDetail"]:visible')
   entry.wait_for(state="visible",timeout=15000)
   before=page.evaluate("()=>{const g=__P2_QA__.getGame();return {roster:g.roster,silver:g.silver,version:g.version,hero:g.hero}}")
   entry.click()
   skill=page.locator('#rc-b05-dialog[open]')
   skill.wait_for(state="visible",timeout=10000)
   page.wait_for_function("()=>{const i=document.querySelector('#rc-b05-dialog .rc-b05-art img');return !i||(i.complete&&i.naturalWidth>0)}",timeout=15000)
   check("B05 native owned identity, visible skill and no invented change control",skill.locator('h2').inner_text().strip()!="" and skill.locator('footer button').count()==2 and skill.locator('details[open]').count()==0 and skill.get_attribute('data-hero-id') in before["roster"])
   check("B05 footer visible and modal within viewport",skill.evaluate("""d=>{const r=d.getBoundingClientRect(),f=d.querySelector('footer').getBoundingClientRect();return r.left>=0&&r.top>=0&&r.right<=innerWidth&&r.bottom<=innerHeight&&f.bottom<=r.bottom&&f.top>=r.top}"""))
   page.screenshot(path=str(ROOT/"qa/B04-B05-skill.png"),full_page=False,animations="disabled")
   skill.locator('summary').click()
   check("B05 optional details open on demand",skill.locator('details[open]').count()==1)
   skill.locator('[data-b05-action="close"]').click()
   after=page.evaluate("()=>{const g=__P2_QA__.getGame();return {roster:g.roster,silver:g.silver,version:g.version,hero:g.hero}}")
   check("B05 read-only preview retains native hero state",before["hero"]==after["hero"] and before["roster"]==after["roster"] and before["version"]==after["version"] and after["silver"]>=before["silver"] and not errors)
   (ROOT/"qa/B04-B05-receipt.json").write_text(json.dumps({"checks":checks,"pageErrors":errors},ensure_ascii=False,indent=2),encoding="utf-8")
   browser.close()
   return 0 if all(x["pass"] for x in checks) else 1
  if "--b03-label-only" in sys.argv:
   page.locator('.nav[data-tab="heroes"]').click()
   leave_tavern(page)
   overview=page.locator('[data-rc-hero-focus="overview"]')
   overview.wait_for(state="visible",timeout=15000)
   button=overview.locator('.nlh-hero-actions [data-nlh-action="trainBatch"]')
   button.wait_for(state="visible")
   label=button.inner_text().strip()
   cost=button.get_attribute("title") or ""
   check("B03 clean training CTA retains authoritative cost tooltip",label=="Huấn luyện" and cost.startswith("Chi phí: ") and len(cost)>10 and button.locator("small").count()==0 and button.get_attribute("data-nlh-count")=="1" and not errors)
   page.screenshot(path=str(ROOT/"qa/B03-hero-overview.png"),full_page=False)
   (ROOT/"qa/NL_HERO207.json").write_text(json.dumps({"scope":"B03-label-only","label":label,"tooltip":cost,"checks":checks,"pageErrors":errors},ensure_ascii=False,indent=2),encoding="utf-8")
   browser.close()
   return 0 if all(x["pass"] for x in checks) else 1
  check("Hero207 module loaded from the generated single-file index",page.evaluate("Boolean(window.__NL_HERO207_QA__) && window.__NL_HERO207_QA__.count===207"))
  check("preserved 14 old roster identities",page.evaluate("window.__NL_HERO207_QA__.originalHeroesRemainUntouched && window.__NL_R03_QA__.catalog.heroes.length===14"))
  page.locator('.nav[data-tab="heroes"]').click()
  open_tavern(page)
  check("one unified tavern includes the 207 Hero207 candidates",page.locator('[data-nl-unified-recruit]').count()==1 and page.evaluate("window.__NL_UNIFIED_RECRUIT_QA__.rows().filter(x=>x.originalAdapter==='hero207').length===207"))
  # Existing native tavern: filter by the actual live acquisition state without
  # a new transaction or Save field; accent-free search should resolve the same ID.
  page.locator('[data-nl-recruit-availability]').select_option('ready')
  check("ready filter exposes only native eligible candidates",page.evaluate("""()=>{const rows=__NL_UNIFIED_RECRUIT_QA__.rows(),cards=[...document.querySelectorAll('[data-nl-recruit-candidate]')];return cards.length>0&&cards.every(c=>rows.some(r=>r.id===c.dataset.nlRecruitCandidate&&r.enabled));}"""))
  page.locator('[data-nl-recruit-availability]').select_option('owned')
  check("owned filter exposes only current roster IDs",page.evaluate("""()=>{const rows=__NL_UNIFIED_RECRUIT_QA__.rows(),cards=[...document.querySelectorAll('[data-nl-recruit-candidate]')];return cards.length>0&&cards.every(c=>rows.some(r=>r.id===c.dataset.nlRecruitCandidate&&r.owned));}"""))
  page.locator('[data-nl-recruit-availability]').select_option('all')
  page.locator('[data-nl-recruit-query]').fill("trieu van")
  page.locator('[data-nl-recruit-query]').press("Enter")
  check("Vietnamese accent-free search resolves the same native Zhao ID",page.locator('[data-nl-recruit-candidate="zhao"]').is_visible())
  page.locator('[data-nl-recruit-query]').fill("")
  page.locator('[data-nl-recruit-query]').press("Enter")
  original=page.evaluate("window.__P2_QA__.getGame()")
  check("new heroes not auto-recruited on new save",page.evaluate("window.__NL_HERO207_QA__.owned()") == 0)
  first=next((x for x in PACK["heroes"]["hero207Roster"] if PACK["heroes"]["hero207Unlocks"][x["id"]]["stage"]==1),None)
  check("historical Hero207 first-stage candidate remains in catalogue",first is not None)
  if first is None:
   browser.close()
   return 1
  key=first["id"]
  check("stage lock prevents early recruitment",page.evaluate("(id)=>!window.__NL_HERO207_QA__.canRecruit(id)",key))
  original["cleared"]=[1]
  original["silver"]=50000
  page.evaluate("(g)=>window.__P2_QA__.setGame(g)",original)
  # Historical stage 1 is no longer sufficient for a canonical NPC-source hero.
  # This is a disposable fixture, not earned progression or a player grant.
  source=page.evaluate("(id)=>window.__NL_MOBILE_RECRUIT__.sourceQuote(id)",key)
  assert source and source["npcGate"] and source["method"]=="story",source
  check("canonical NPC gate cannot be bypassed with Web stage 1",not source["ready"] and not page.evaluate("(id)=>__NL_HERO207_QA__.recruit(id)",key))
  eligible=page.evaluate("""(id)=>{const q=__NL_MOBILE_RECRUIT__.sourceQuote(id),g=__P2_QA__.getGame();g.nlContentC.cleared[q.npcGate.npcId]=true;__P2_QA__.setGame(g);return __NL_MOBILE_RECRUIT__.sourceQuote(id);}""",key)
  assert eligible["ready"],eligible
  print("B03_SOURCE_ROUTE_FIXTURE",json.dumps({"id":key,"npc":eligible["npcGate"],"silver":eligible["silver"]},ensure_ascii=False),flush=True)
  page.locator('.nav[data-tab="heroes"]').click()
  open_tavern(page)
  page.locator('[data-nl-recruit-method]').select_option('source')
  search=page.locator('[data-nl-recruit-query]')
  search.fill(key);page.locator('[data-nl-recruit-search]').click()
  candidate=page.locator('[data-nl-unified-recruit-id="'+key+'"]')
  check("after canonical NPC fixture, live UI lists eligible candidate",candidate.count()==1 and candidate.is_visible() and candidate.is_enabled())
  # Regression: a focused dirty search must not re-enter native render when
  # a navigation action removes it. Verify no new page error and actual route.
  page.locator('[data-nl-recruit-query]').fill(key+" draft")
  error_count=len(errors)
  check("tavern exposes a visible return to hero development",page.locator('.rc-return-hero:visible').is_visible())
  page.locator('.rc-return-hero:visible').click()
  # Owner-approved permanent overview replaces the old modal; preserve
  # dirty-search exit, actual native stat access and no reentrant DOM error.
  overview=page.locator('[data-rc-hero-focus="overview"]')
  overview.wait_for(state="visible")
  check("dirty focused tavern search can leave without reentrant DOM error",
        overview.locator('.nlux-b03-picker > summary').is_visible()
        and overview.locator('.rc-v3-hero-artwell').is_visible()
        and len(errors)==error_count)
  check("native hero attributes remain visible after dirty tavern exit",
        overview.locator('[data-nlh-system-body="hero"]').is_visible()
        and overview.locator('[data-hero-stat]').count()==9
        and overview.locator('[data-gear-slot]').count()==7
        and overview.locator('.nlh-overview-skill').is_visible()
        and len(errors)==error_count)
  art_parity=page.evaluate("""()=>{const root=document.querySelector('[data-rc-hero-focus="overview"]'),frame=root?.querySelector('.rc-b03-ornament-frame'),button=root?.querySelector('.nlh-hero-actions button'),hud=document.querySelector('#resources'),rect=root?.getBoundingClientRect();return {viewport:[innerWidth,innerHeight],corners:frame?.children.length||0,decorative:frame?.getAttribute('aria-hidden')==='true',cornerAsset:frame&&getComputedStyle(frame.firstElementChild).backgroundImage.startsWith('url('),actionAsset:button&&getComputedStyle(button).backgroundImage.startsWith('url('),plateAssets:['normal','hover','pressed','disabled'].every(s=>getComputedStyle(document.getElementById('app')).getPropertyValue('--rc-b03-plate-'+s).includes('url(')),slots:root?.querySelectorAll('[data-gear-slot]').length,stats:root?.querySelectorAll('[data-hero-stat]').length,actions:root?.querySelectorAll('.nlh-hero-actions button').length,resources:hud?.querySelectorAll('.res').length,frameInside:rect&&rect.left>=0&&rect.right<=innerWidth&&rect.top>=0&&rect.bottom<=innerHeight};}""")
  check("B03 original art frame, plates and unchanged native controls",art_parity["viewport"]==[1280,720] and art_parity["corners"]==4 and art_parity["decorative"] and art_parity["cornerAsset"] and art_parity["actionAsset"] and art_parity["plateAssets"] and art_parity["slots"]==7 and art_parity["stats"]==9 and art_parity["actions"]==4 and art_parity["resources"]==8 and art_parity["frameInside"])
  print("B03_ART_PARITY",json.dumps(art_parity,ensure_ascii=False),flush=True)
  page.screenshot(path=str(ROOT/'qa/B03-hero-overview.png'),full_page=False)
  overview.locator('.nlux-b03-picker > summary').click()
  card=overview.locator('.nlh-portrait-card.selected')
  check("selected owned hero remains directly actionable",card.is_visible()
        and card.bounding_box()["height"]>=44
        and card.get_attribute("aria-pressed")=="true")
  overview.locator('.nlux-b03-picker > summary').click()
  open_tavern(page)
  page.locator('[data-nl-recruit-availability]').select_option('owned')
  page.locator('[data-nl-recruit-query]').fill(key)
  page.locator('[data-nl-recruit-query]').press("Enter")
  exact_candidate=page.locator('[data-nl-unified-recruit-id="'+key+'"]:visible')
  exact_candidate.wait_for(state='visible',timeout=15000)
  check("Enter commits exact ID search across stale filters",exact_candidate.is_enabled())
  page.screenshot(path=str(ROOT/'qa/B03-tavern-exact-search.png'),full_page=False)
  gate=page.evaluate("(id)=>__NL_MOBILE_RECRUIT__.sourceQuote(id)",key)
  before=page.evaluate("window.__P2_QA__.getGame()")
  exact_candidate.click()
  after=page.evaluate("window.__P2_QA__.getGame()")
  recruited=key in after["roster"]
  assert recruited,{"id":key,"gate":gate}
  check("real recruit succeeds and persists unique roster ID",recruited and key in after["roster"] and key not in before["roster"] and after["hero"].get(key) is not None)
  check("real recruit charges silver exactly once",before["silver"]-after["silver"]==gate["silver"])
  check("recruit cannot double-settle",page.evaluate("(id)=>!window.__NL_UNIFIED_RECRUIT_QA__.recruit(id)",key) and page.evaluate("window.__P2_QA__.getGame().silver")==after["silver"])
  binding=page.evaluate("""(id)=>({hero:!!window.__NL_R03_QA__.catalog.runtimeHeroes[id],skill:!!window.__NL_R03_QA__.catalog.runtimeHeroSkills[id],unit:window.__NL_R03_QA__.unit(id,'p',2,1)})""",key)
  # NL_R03_QA.catalog is a snapshot at module initialization, before additional registration.
  # The authoritative combat check is live unit creation.
  check("recruited general builds into actual PvE combat unit",isinstance(binding.get("unit"),dict) and binding["unit"].get("id")==key)
  stored=page.evaluate("localStorage.getItem('muu_dinh_tam_quoc_v1')")
  check("Save v5 writes a persisted post-recruit state",isinstance(stored,str) and len(stored)>100 and '"version":5' in stored)
  # Freeze passive production so this assertion checks Save persistence, not
  # silver accrued while the large offline bundle is reloaded in Chromium.
  frozen=page.evaluate("window.__P2_QA__.getGame()")
  frozen["lastTick"]=page.evaluate("Date.now()+86400000")
  page.evaluate("(g)=>{window.__P2_QA__.setGame(g);localStorage.setItem('muu_dinh_tam_quoc_v1',JSON.stringify(window.__P2_QA__.getGame()));}",frozen)
  stored=page.evaluate("localStorage.getItem('muu_dinh_tam_quoc_v1')")
  reloaded=open_page(browser,1280,stored)
  fresh=reloaded.evaluate("window.__P2_QA__.getGame()")
  check("browser reload preserves recruited hero + silver",key in fresh["roster"] and fresh["silver"]==after["silver"])
  check("browser reload rehydrates the original skill descriptor",reloaded.evaluate("(id)=>window.__NL_HERO207_QA__.owned()===1 && !!window.__NL_HERO207_QA__.getUnlock(id)",key))
  page.screenshot(path=str(ROOT/"qa/nl-heroes207-desktop.png"),full_page=False)
  mobile=open_page(browser,390,stored)
  mobile.locator('.nav[data-tab="heroes"]').click()
  open_tavern(mobile)
  check("mobile 390px Heroes panel renders without horizontal overflow",mobile.locator('[data-nl-unified-recruit]').count()==1 and mobile.evaluate("document.documentElement.scrollWidth <= innerWidth + 4"))
  mobile.screenshot(path=str(ROOT/"qa/nl-heroes207-mobile.png"),full_page=False)
  check("no browser JavaScript exceptions on desktop/mobile/Save reload",not errors)
  page.close()
  reloaded.close()
  mobile.close()
  browser.close()
 report={"milestone":"NL-HERO207-V1","total":len(checks),"passed":sum(x["pass"] for x in checks),"failed":[x["name"] for x in checks if not x["pass"]],"pageErrors":errors}
 (ROOT/"qa/NL_HERO207.json").write_text(json.dumps(report,ensure_ascii=False,indent=2),encoding="utf-8")
 print(json.dumps(report,ensure_ascii=False),flush=True)
 return 0 if not report["failed"] else 1
if __name__=="__main__":
 sys.exit(main())
