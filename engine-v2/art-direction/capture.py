"""Capture real native city and hero on identical disposable saves for each direction."""
import functools,http.server,json,sys,threading,time,traceback,hashlib
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[2]; WEB=Path(sys.argv[1]).resolve(); OUT=Path(sys.argv[2]).resolve();OUT.mkdir(parents=True,exist_ok=True)
sys.path.insert(0,str(ROOT/"qa"))
from nl_native_pve_a1_browser import STUB
server=http.server.ThreadingHTTPServer(("127.0.0.1",0),functools.partial(http.server.SimpleHTTPRequestHandler,directory=str(WEB)))
threading.Thread(target=server.serve_forever,daemon=True).start()
def shot(page,path):
 page.evaluate("async()=>{await document.fonts.ready;await Promise.all([...document.images].filter(i=>i.getBoundingClientRect().width>0).map(i=>i.decode().catch(()=>null)));await new Promise(requestAnimationFrame);await new Promise(requestAnimationFrame)}")
 page.screenshot(path=str(path),timeout=30000)
def state(page):
 return page.evaluate("()=>{const g=__P2_QA__.getGame();return {version:g.version,silver:g.silver,grain:g.grain,iron:g.iron,roster:g.roster.slice(),heroLevels:Object.fromEntries(g.roster.map(id=>[id,g.hero[id]?.level]))}}")
def inspect(page,sel):
 return page.locator(sel).evaluate("e=>({box:e.getBoundingClientRect().toJSON(),overflow:getComputedStyle(e).overflow,scrollWidth:e.scrollWidth,clientWidth:e.clientWidth})")

def full_fixture(page):
 # Disposable Save v5, catalog-valid gear and actual native stat calculation.
 # Wallet values are deliberate long-number UI stress inputs, not earned progression.
 return page.evaluate("""()=>{
   const q=__P2_QA__,g=q.getGame(),ids=['liu','guan','zhang','zhao','huang'];
   g.roster=ids;g.slots=['guan','zhang','liu','zhao','huang',null,null,null,null];
   g.cleared=Array.from({length:28},(_,i)=>i+1);
   g.silver=1234567890;g.grain=987654321;g.iron=123456789;g.reserve=1234567;g.gems=12345678;g.prestige=1234567;
   g.nlClassicA.merit=123456789;g.nlClassicA.orders=60;
   g.buildings.palace=12;g.nlCity.levels.nl_city_hall=12;
   g.nlClassicAdvanced.growth=g.nlClassicAdvanced.growth||{};
   g.nlClassicWorldA4.rebirth=g.nlClassicWorldA4.rebirth||{};
   g.heroDevelopment=g.heroDevelopment||{schemaVersion:1,heroes:{},materials:{}};
   g.heroDevelopment.heroes=g.heroDevelopment.heroes||{};
   g.heroDevelopment.selectedHero='liu';g.heroDevelopment.selectedSystem='hero';
   g.items=[];g.gear={};g.itemSeq=1;
   const equipment=NL_ITEM_CATALOGUE.equipment;
   const score=r=>Object.values(r.stats||{}).reduce((a,b)=>a+(Number.isFinite(b)?Math.abs(b):0),0);
   const maxLv=r=>Math.max(1,Number(r.mobileEnhancement?.maxLevel||NL_ITEM_CATALOGUE.rules?.reinforcement?.maxLevel||1));
   const slots=['weapon','armor','book','horse','cloak','shield','artifact'];
   for(const id of ids){
     g.hero[id]={...(g.hero[id]||{}),level:110,xp:0,troops:1600};
     g.nlClassicAdvanced.growth[id]={advanced:true};g.nlClassicWorldA4.rebirth[id]=10;
     g.heroDevelopment.heroes[id]={...(g.heroDevelopment.heroes[id]||{}),skillLevel:10,ancientLevel:5,awakening:{orange:true,gold:true}};
     g.gear[id]={};
     for(const slot of slots){
       const rows=equipment.filter(r=>(r.slot===slot||(slot==='artifact'&&r.slot==='banner'))&&Number(r.requiredLevel||1)<=110).sort((a,b)=>score(b)-score(a));
       if(!rows.length)throw Error('No catalogue entry for '+slot);
       const row=rows[0],uid=g.itemSeq++;
       g.items.push({uid,base:row.id,lv:maxLv(row)});g.gear[id][row.slot]=uid;
     }
   }
   // Stock a real paginated bag using catalogue IDs; no invented item names or effects.
   for(const row of equipment.filter(r=>Number(r.requiredLevel||1)<=110).slice(0,72)){
     g.items.push({uid:g.itemSeq++,base:row.id,lv:maxLv(row)});
   }
   q.setGame(g);
   const s=q.getGame();
   return {classification:'DISPOSABLE_CATALOGUE_FULL_LOADOUT_AND_LONG_WALLET_UI_FIXTURE_NOT_EARNED',version:s.version,roster:s.roster,heroLevels:Object.fromEntries(ids.map(id=>[id,s.hero[id].level])),loadouts:Object.fromEntries(ids.map(id=>[id,Object.entries(s.gear[id]||{}).map(([slot,uid])=>({slot,...s.items.find(x=>x.uid===uid)}))])),itemCount:s.items.length,wallet:{silver:s.silver,grain:s.grain,iron:s.iron,gems:s.gems,reserve:s.reserve}};
 }""")
def full_readout(page):
 return page.evaluate("""()=>{
  const nodes=[...document.querySelectorAll('.nlh-hero-stat[data-hero-stat],.nlh-hero-gear-slot[data-gear-slot]')];
  return nodes.map(n=>{
    const r=n.getBoundingClientRect();let clip={left:0,top:0,right:innerWidth,bottom:innerHeight};
    for(let a=n.parentElement;a;a=a.parentElement){const c=getComputedStyle(a),b=a.getBoundingClientRect();if(/hidden|clip|auto|scroll/.test(c.overflowX)){clip.left=Math.max(clip.left,b.left);clip.right=Math.min(clip.right,b.right)}if(/hidden|clip|auto|scroll/.test(c.overflowY)){clip.top=Math.max(clip.top,b.top);clip.bottom=Math.min(clip.bottom,b.bottom)}}
    return {key:n.dataset.heroStat||n.dataset.gearSlot,text:n.innerText,title:n.title,art:!!n.querySelector('img[data-art-item-id]'),fullyInInitialViewport:r.width>0&&r.height>0&&r.left>=clip.left-1&&r.right<=clip.right+1&&r.top>=clip.top-1&&r.bottom<=clip.bottom+1,ownOverflow:n.scrollWidth>n.clientWidth+1||n.scrollHeight>n.clientHeight+1};
  });
 }""")

results={}
with sync_playwright() as p:
 for label in ["professional"]:
  browser=p.chromium.launch(headless=True,args=["--no-sandbox","--disable-dev-shm-usage"])
  row={};errs=[];bad=[]
  try:
   smoke=browser.new_page(viewport={"width":640,"height":420})
   try:
    smoke.set_content('<main id="professional-lab"><div id="view"><div id="stage"><button id="target" data-ui-tip="Native item">Item</button></div></div></main>')
    smoke.add_style_tag(path=str(ROOT/"tools/ui-studio/hybrid-native/ui-system.css"))
    smoke.add_script_tag(path=str(ROOT/"tools/ui-studio/hybrid-native/ui-system.js"))
    smoke.evaluate("""()=>{const h=document.querySelector('#professional-lab'),s=document.querySelector('#stage'),v=document.querySelector('#view');window.controller=NLUI.mount(h,s,v);const b=document.querySelector('#target');b.style.position='fixed';b.style.left='30px';b.style.top='20px';b.onclick=()=>controller.exclusive(async()=>{const x=b.cloneNode(true);b.replaceWith(x);},e=>{throw e})}""")
    smoke.locator("#target").hover()
    assert smoke.locator("#nl-ui-shared-tip").is_visible()
    smoke.locator("#target").click()
    smoke.wait_for_function("document.querySelector('#professional-lab').getAttribute('aria-busy')==='false'")
    smoke.wait_for_timeout(100)
    assert not smoke.locator("#nl-ui-shared-tip").is_visible(),"tooltip reappeared under stationary pointer"
    smoke.mouse.move(600,300);smoke.locator("#target").hover()
    assert smoke.locator("#nl-ui-shared-tip").is_visible(),"hover did not rearm"
    row["tooltipEscapeFocus"]=smoke.evaluate("document.activeElement.tagName")
    smoke.keyboard.press("Escape")
    assert not smoke.locator("#nl-ui-shared-tip").is_visible(),"Escape failed after native projection replaced focus"
    row["sharedTooltipRegression"]="PASS"
   except Exception as err:
    row['sharedTooltipRegression']='FAIL';row['sharedTooltipError']=str(err);row['sharedTooltipTrace']=traceback.format_exc()
    smoke.screenshot(path=str(OUT/'tooltip-diagnostic.png'))
   finally:
    smoke.close()
   ctx=browser.new_context(viewport={"width":1280,"height":720},record_video_dir=str(OUT),record_video_size={"width":1280,"height":720})
   page=ctx.new_page()
   page.on("pageerror",lambda e:errs.append(str(e)))
   page.on("response",lambda r:bad.append({"url":r.url,"status":r.status}) if r.status>=400 else None)
   page.on("requestfailed",lambda r:bad.append({"url":r.url,"failure":r.failure}) if "/nl-assets/" in r.url else None)
   page.add_init_script(STUB.replace("__NL_STORE__","{}").removeprefix("<script>").removesuffix("</script>"))
   page.goto(f"http://127.0.0.1:{server.server_port}/"+("index.html" if label=="baseline" else label+".html"),wait_until="domcontentloaded",timeout=180000)
   page.wait_for_function("()=>!!window.__P2_QA__?.getGame && !!window.__NL_BOOT_TIMING__?.readyMs",timeout=180000)
   row["fullFixture"]=full_fixture(page)
   assert row["fullFixture"]["version"]==5 and all(len(v)==7 for v in row["fullFixture"]["loadouts"].values()),row["fullFixture"]
   # Collect computed evidence before asserting visibility. A layout regression
   # must not prevent the independent hero route from being captured.
   page.locator('[data-nl-v3-role="city"]').wait_for(state="attached",timeout=15000)
   row["cityLayout"]=page.evaluate("""()=>Object.fromEntries(['city','panorama','treasury','city-command','guide-host'].map(k=>{let e=document.querySelector('[data-nl-v3-role='+k+']');if(!e)return [k,null];let c=getComputedStyle(e);return [k,{display:c.display,columns:c.gridTemplateColumns,rows:c.gridTemplateRows,area:c.gridArea,box:e.getBoundingClientRect().toJSON()}]}))""")
   city_ok=True
   try:
    page.locator(".city-visual[data-e04-modular-city='1']").wait_for(state="visible",timeout=8000)
   except Exception as e:
    city_ok=False;row["cityVisibilityError"]=str(e)
    shot(page,OUT/(label+"-city-diagnostic.png"))
   page.wait_for_function("()=>document.querySelectorAll('.city-visual [data-e04-hotspot]').length===11",timeout=30000)
   page.locator('[data-nl-v3-role="city"]:visible').wait_for(timeout=15000)
   row["city"]={"map":inspect(page,".city-visual"),"hotspots":page.locator(".city-visual [data-e04-hotspot]").count(),"hitTargets":page.evaluate("""()=>[...document.querySelectorAll('.city-visual [data-e04-hotspot]')].map(n=>{const r=n.getBoundingClientRect(),hit=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return {id:n.dataset.focusBuilding,clickable:hit?.closest('[data-focus-building]')===n}})""")}
   row["before"]=state(page)
   if city_ok:shot(page,OUT/(label+"-city.png"))
   page.locator('.nav[data-tab="heroes"]:visible').first.click(timeout=15000)
   hero=page.locator('.nlh-root[data-premium-system="hero"]:visible');hero.wait_for(timeout=30000)
   hero.locator('.rc-v3-hero-artwell .nlh-hero-art img.nlh-character:visible').first.wait_for(timeout=30000)
   page.wait_for_function("()=>[...document.querySelectorAll('.rc-v3-hero-artwell .nlh-hero-art img.nlh-character')].some(i=>i.complete&&i.naturalWidth>0)",timeout=30000)
   page.locator('[data-nl-v3-role="hero"]:visible').wait_for(timeout=15000)
   row["hero"]={"id":hero.get_attribute("data-hero-id"),"picker":inspect(page,".nlux-b03-picker summary"),"stage":inspect(page,".rc-v3-hero-artwell"),"detail":inspect(page,".rc-v3-hero-infowell"),"toolbar":inspect(page,".rc-v3-system-dock"),"controls":hero.locator("button").count(),
    "visibleActions":page.evaluate("""()=>[...document.querySelectorAll('.nlh-hero-actions button')].map(n=>{const r=n.getBoundingClientRect(),h=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return {text:n.textContent.trim(),enabled:!n.disabled,visible:r.width>0&&r.height>0,hit:n.contains(h)}})"""),
    "computed":page.evaluate("""()=>{let e=document.querySelector('.nlh-root[data-nlux-rebuild=heroes-r2]');let m=e.querySelector('.rc-v3-hero-main');return {background:getComputedStyle(e).backgroundColor,columns:getComputedStyle(m).gridTemplateColumns,dock:getComputedStyle(e.querySelector('.rc-v3-system-dock')).gridArea}}""")}
   shot(page,OUT/(label+"-hero.png"))
   row["fullHeroReadout"]=full_readout(page)
   # Preserve screenshots even if a long-value row needs scrolling.
   hero.locator('.nlh-hero-gear-grid').scroll_into_view_if_needed()
   shot(page,OUT/(label+"-hero-loadout.png"))
   row["scrolledHeroReadout"]=full_readout(page)
   row["after"]=state(page);row["pageErrors"]=errs;row["assetErrors"]=bad
   # Native passive city production advances while opening the hero page.
   # Compare invariant progression and record actual resource deltas, rather than
   # disabling production or pretending wall-time resources cannot change.
   stable=("version","roster","heroLevels")
   assert all(row["before"][k]==row["after"][k] for k in stable),"navigation changed progression"
   row["passiveResourceDelta"]={k:row["after"][k]-row["before"][k] for k in ("silver","grain","iron")}
   assert all(v>=0 for v in row["passiveResourceDelta"].values()),"unexpected spend during navigation"
   assert row["hero"]["visibleActions"] and all(x["visible"] and (x["hit"] or not x["enabled"]) for x in row["hero"]["visibleActions"]),row["hero"]["visibleActions"]
   assert row["after"]["version"]==5 and not errs and not bad
   assert city_ok and all(x["clickable"] for x in row["city"]["hitTargets"]),row["city"]
   for k in ("picker","stage","detail","toolbar"):
    b=row["hero"][k]["box"];assert b["width"]>0 and b["height"]>0 and b["left"]>=-1 and b["right"]<=1281 and b["top"]>=-1 and b["bottom"]<=721,(k,b)
   # Confirm the native picker still opens and is usable, without changing selected hero.
   picker=hero.locator(".nlux-b03-picker summary")
   picker.click(timeout=8000)
   hero.locator(".nlux-b03-picker[open] .nlh-portrait-card:visible").first.wait_for(timeout=8000)
   picker.click(timeout=8000)
   row["pickerOpened"]=True
   row["ownership"] = page.evaluate("""()=>({owned:document.querySelectorAll('[data-nl-v3-own]').length,oldOrnamentHidden:getComputedStyle(document.querySelector('.rc-b03-ornament-frame')).display==='none',grid:getComputedStyle(document.querySelector('[data-nl-v3-role=hero-main]')).gridTemplateColumns})""")
   assert row["ownership"]["owned"]>20 and row["ownership"]["oldOrnamentHidden"],row["ownership"]
   page.wait_for_timeout(750)
   page.locator('.nav[data-tab="equipment"]:visible').first.click()
   gear=page.locator('#view .nli-panel[data-d09-armory]:visible').first
   gear.wait_for(timeout=30000)
   gear.locator('[data-nli-shop="0"]').click()
   owned=gear.locator('.d09-tile[data-d09-select^="uid:"]').first
   owned.wait_for(timeout=15000)
   owned.click()
   page.mouse.move(1270,690)
   row["ownedInventory"]={"tiles":gear.locator(".d09-tile").count(),"selected":owned.get_attribute("data-d09-select"),"detail":gear.locator(".d09-inspector").inner_text()}
   shot(page,OUT/"professional-equipment-owned.png")
   gear.locator('[data-nli-shop="1"]').click()
   page.wait_for_function("""()=>{const p=[...document.querySelectorAll('#view .nli-panel[data-d09-armory]')].find(e=>e.getBoundingClientRect().width>0&&e.getBoundingClientRect().height>0);return p?.querySelector('[data-nli-shop="1"]')?.getAttribute('aria-pressed')==='true'&&p.querySelector('.d09-tile[data-d09-select^="id:"]')}""",timeout=15000)
   tile=gear.locator('.d09-tile[data-d09-select^="id:"]').first
   key=tile.get_attribute("data-d09-select");tile.click()
   page.wait_for_function("""key=>[...document.querySelectorAll('#view .nli-panel[data-d09-armory]')].find(e=>e.getBoundingClientRect().width>0&&e.getBoundingClientRect().height>0)?.querySelector('.d09-tile[data-d09-selected="1"]')?.dataset.d09Select===key""",arg=key)
   page.mouse.move(1270,690)
   row["equipment"]={"slots":gear.locator(".d09-native-loadout .nli-slot").count(),"selected":key,"tiles":gear.locator(".d09-tile").count(),"owned":gear.get_attribute("data-nl-v3-role")}
   assert row["equipment"]["slots"]==7 and row["equipment"]["owned"]=="inventory",row["equipment"]
   shot(page,OUT/"professional-equipment.png")
   page.wait_for_timeout(750)
   page.locator('.nav[data-tab="campaign"]:visible').first.click()
   fixture=(ROOT/"qa/nl_player_guide_browser.py").read_text().split('opening=combat.evaluate("""',1)[1].split('""")',1)[0]
   # Reuse native boss opening without discarding the populated hero build.
   fixture=fixture.replace("level:60,xp:0,troops:1600","level:g.hero[id].level,xp:g.hero[id].xp,troops:g.hero[id].troops").replace("g.nlClassicWorldA4.rebirth[id]=0","g.nlClassicWorldA4.rebirth[id]=base.nlClassicWorldA4.rebirth[id]").replace("g.silver=1000000;g.grain=1000000;","")
   opening=page.evaluate(fixture)
   assert opening and opening["players"]==opening["enemies"]==5,opening
   page.locator("#battle-canvas:visible").wait_for(timeout=30000)
   page.locator('[data-nl-v3-role="hud-commander"]:visible').first.wait_for(timeout=15000)
   shot(page,OUT/"professional-battle.png")
   page.locator(".nl-battle-hero-side.ally .nl-battle-hero-tile[data-bt-key]").first.click()
   page.locator(".bt-unit-inspector:visible").wait_for(timeout=15000)
   row["battle"]={"fixture":opening,"inspector":page.locator(".bt-unit-inspector").inner_text(),"receipt":page.locator(".bt-action-receipt").inner_text(),"nativeCards":page.locator(".nl-battle-hero-tile").count(),"canvas":inspect(page,"#battle-canvas"),"ownedCanvas":page.locator("#battle-canvas").get_attribute("data-nl-v3-own")}
   assert row["battle"]["nativeCards"]==10 and row["battle"]["ownedCanvas"] is None
   assert "Binh chủng" in row["battle"]["inspector"] and "Chiến pháp" in row["battle"]["inspector"]
   shot(page,OUT/"professional-battle-inspector.png")
   page.wait_for_timeout(1200)
   row["pageErrors"]=errs;row["assetErrors"]=bad;assert not errs and not bad,(errs,bad)
   row["fullVisualStatus"]="OPEN_OWNER_REVIEW"
   row["status"]="CAPTURED"
  except Exception as e:
   row.update(status="FAIL",error=str(e),trace=traceback.format_exc(),pageErrors=errs,assetErrors=bad)
   print(row["trace"],flush=True)
   try:page.screenshot(path=str(OUT/(label+"-diagnostic.png")))
   except Exception:pass
  finally:
   if 'ctx' in locals():ctx.close()
   browser.close();results[label]=row;(OUT/"runtime-receipt.json").write_text(json.dumps(results,ensure_ascii=False,indent=2));print("AD_CAPTURE",label,row["status"],flush=True)
server.shutdown()
assert all(x["status"]=="CAPTURED" for x in results.values()),"Native capture gate failed"
assert all(x.get("sharedTooltipRegression")=="PASS" for x in results.values()),"Shared tooltip gate failed; native evidence retained"
