"""Screen-first mode in existing Studio; actual R2 engine in isolated iframe.
No new gameplay, asset generation or duplicate component regression suite."""
from pathlib import Path
import functools,hashlib,http.server,json,threading,sys,re
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[3]
STUDIO=Path(__file__).resolve().parent
WEB=ROOT/"retained-r2/web";OUT=ROOT/"professional-evidence";OUT.mkdir(exist_ok=True)
sys.path.insert(0,str(ROOT/"qa"))
from nl_native_pve_a1_browser import STUB
source=(WEB/"index.html").read_bytes()
SHA="81dd707ed989ecee43d5d63e0011ffd0ced6fc161943c3df3ae11074803d930a"
assert hashlib.sha256(source).hexdigest()==SHA
# Same engine, assets and relative URLs. In-memory storage stub before boot.
injection=STUB.replace("__NL_STORE__","{}").encode()
assert source.count(b"</head>")>=1
derived=source.replace(b"</head>",injection+b"</head>",1)
assert derived.replace(injection,b"",1)==source
(WEB/"journey.html").write_bytes(derived)
server=http.server.ThreadingHTTPServer(("127.0.0.1",0),functools.partial(http.server.SimpleHTTPRequestHandler,directory=str(ROOT)))
threading.Thread(target=server.serve_forever,daemon=True).start()
url=f"http://127.0.0.1:{server.server_port}"
errors=[]; receipt={"sourceSha":SHA,"isolatedStorage":True,"exactInverse":True,"screens":{},"visualStatus":"OWNER_REVIEW_OPEN"}
# Reuse exact five-v-five fixture from existing acceptance helper; only for CI.
fixture=(ROOT/"qa/nl_player_guide_browser.py").read_text().split('opening=combat.evaluate("""',1)[1].split('""")',1)[0]
try:
 with sync_playwright() as p:
  b=p.chromium.launch(headless=True,args=["--no-sandbox","--disable-dev-shm-usage"])
  ctx=b.new_context(viewport={"width":1600,"height":900},record_video_dir=str(OUT),record_video_size={"width":1600,"height":900})
  page=None
  try:
   page=ctx.new_page();page.on("pageerror",lambda e:errors.append(str(e)))
   page.goto(url+"/tools/ui-studio/hybrid-native/index.html?journey=1",wait_until="domcontentloaded",timeout=180000)
   def ready():page.wait_for_function("window.__JOURNEY_READY__===true",timeout=180000)
   def shot(name):
    page.evaluate("document.fonts.ready");page.wait_for_timeout(350)
    page.locator(".jy-stage").screenshot(path=str(OUT/(name+".png")))
    page.wait_for_timeout(900)
   ready();fr=page.frame_locator(".jy-native")
   # Legacy Studio also contains iframes. Resolve the actual journey element,
   # never rely on order in page.frames.
   native=page.locator(".jy-native").element_handle().content_frame()
   assert native is not None and native.url.endswith("/retained-r2/web/journey.html"),[(f.name,f.url) for f in page.frames]
   native.wait_for_function("()=>!!window.__P2_QA__?.getGame && __P2_QA__.getGame().version===5",timeout=30000)
   receipt["nativeFrame"]={"url":native.url,"save":native.evaluate("()=>__P2_QA__.getGame().version")}
   before=native.evaluate("()=>{let g=__P2_QA__.getGame();return {version:g.version,roster:g.roster,hero:g.hero,gear:g.gear,items:g.items}}")
   assert page.locator("[data-jy-building]").count()==11
   page.locator("[data-jy-building='palace']").click()
   assert page.locator("[data-jy-building-open]").is_visible()
   receipt["screens"]["city"]={"hotspots":11,"selected":"palace","actualArt":True}
   shot("golden-city")
   # Actual context handoff and return, without purchasing or upgrading.
   page.locator("[data-jy-building-open]").click()
   page.wait_for_function("document.querySelector('.jy-native').dataset.active==='true'")
   receipt["cityHandoff"]={"nativeVisible":True,"nativeContext":native.evaluate("()=>document.querySelector('#view')?.innerText?.slice(0,400)||''")}
   shot("golden-city-native")
   page.locator("#jy-return").click()
   page.wait_for_function("document.querySelector('.jy-native').dataset.active==='false'")
   receipt["cityHandoff"]["returnVisible"]=True
   page.locator(".jy-bottom [data-jy-route='heroes']").click()
   page.wait_for_function("window.__JY_HERO__?.stats>=9")
   receipt["screens"]["heroes"]=page.evaluate("window.__JY_HERO__")
   page.locator(".jy-profile details").first.locator("summary").click()
   assert page.locator(".jy-profile .jy-actions button").first.is_visible()
   page.locator(".jy-profile [data-jy-hero-action='0']").focus()
   assert page.locator("#nl-ui-shared-tip").is_visible()
   page.keyboard.press("Escape")
   assert not page.locator("#nl-ui-shared-tip").is_visible()
   if page.locator(".jy-profile [data-jy-hero-action='0']").is_enabled():
    page.locator(".jy-profile [data-jy-hero-action='0']").click()
    page.locator(".nl-ui-dialog[open]").wait_for(timeout=5000)
    shot("golden-hero-confirmation")
    page.locator("[data-ui-cancel]").click()
    page.wait_for_function("document.querySelector('#professional-lab').getAttribute('aria-busy')==='false'")
   assert page.locator(".jy-profile-identity h3").evaluate("""e=>{const r=e.getBoundingClientRect(),p=e.closest('.jy-profile').getBoundingClientRect();return r.top>=p.top && r.bottom<=p.bottom}""")
   assert not page.locator("#nl-ui-shared-tip").is_visible()
   shot("golden-hero")
   page.locator(".jy-bottom [data-jy-route='equipment']").click()
   page.wait_for_function("window.__JY_GEAR__!==undefined")
   page.locator("[data-jy-shop='1']").click()
   page.wait_for_function("window.__JY_GEAR__?.shop===true && window.__JY_GEAR__.cards>0 && document.querySelector('#professional-lab').getAttribute('aria-busy')==='false'",timeout=15000)
   assert page.evaluate("window.__JY_GEAR__.slots")==7
   item=page.locator("[data-jy-item]").first.get_attribute("data-jy-item")
   assert item.startswith("id:"),item
   page.locator("[data-jy-item]").first.click()
   page.wait_for_function("key=>window.__JY_GEAR__?.selected===key && document.querySelector('#professional-lab').getAttribute('aria-busy')==='false'",arg=item)
   receipt["screens"]["equipment"]=page.evaluate("window.__JY_GEAR__")
   assert page.locator(".jy-slot[data-ui-empty='true'] .jy-slot-empty").count()==page.locator(".jy-slot[data-ui-empty='true']").count()
   assert not page.locator("#nl-ui-shared-tip").is_visible()
   shot("golden-equipment")
   page.locator(".jy-itemdetail [data-jy-native-route='equipment']").click()
   page.wait_for_function("document.querySelector('.jy-native').dataset.active==='true'")
   fr.locator("[data-nl-item-bridge]:visible").wait_for(timeout=15000)
   receipt["equipmentHandoff"]={"nativeVisible":True,"selectedBefore":receipt["screens"]["equipment"]["selected"],"selectedNative":native.evaluate("""()=>[...document.querySelectorAll('#view .nli-panel[data-d09-armory]')].find(n=>n.getBoundingClientRect().width>0&&n.getBoundingClientRect().height>0)?.querySelector('.d09-tile[data-d09-selected="1"]')?.dataset.d09Select||null""")}
   assert receipt["equipmentHandoff"]["selectedNative"]==receipt["equipmentHandoff"]["selectedBefore"],receipt["equipmentHandoff"]
   shot("golden-equipment-native")
   page.locator("#jy-return").click()
   page.wait_for_function("document.querySelector('.jy-native').dataset.active==='false'")
   page.wait_for_function("key=>window.__JY_GEAR__?.selected===key && window.__JY_GEAR__?.shop===true",arg=item)
   receipt["equipmentHandoff"]["returnVisible"]=True
   receipt["equipmentHandoff"]["returnSelection"]=item
   after=native.evaluate("()=>{let g=__P2_QA__.getGame();return {version:g.version,roster:g.roster,hero:g.hero,gear:g.gear,items:g.items}}")
   assert before==after,"read-only journey changed inventory/roster/hero"
   receipt["readOnlyJourneyPreserved"]=True
   page.locator(".jy-bottom [data-jy-route='battle']").click()
   page.wait_for_function("document.querySelector('.jy-native').dataset.active==='true'")
   # Explicit isolated CI scenario; not a player-facing shortcut or fabricated combat.
   opening=native.evaluate(fixture);assert opening and opening["players"]==opening["enemies"]==5,opening
   fr.locator("#battle-canvas:visible").wait_for(timeout=30000)
   shot("golden-battle-native")
   fr.locator(".nl-battle-hero-side.ally .nl-battle-hero-tile[data-bt-key]").first.click()
   fr.locator(".bt-unit-inspector:visible").wait_for(timeout=15000)
   shot("golden-battle-inspector")
   receipt["screens"]["battle"]={"nativeHUDRetained":True,"fixture":opening,"inspector":True,"newBattleLayout":False}
   receipt["sharedUI"]=page.evaluate("window.__JY_UI_RECEIPT__()")
   receipt["contractCount"]=page.evaluate("Object.keys(NLUI.screenFamily).length")
   assert receipt["contractCount"]==43
   receipt["pageErrors"]=errors;assert not errors,errors
  except Exception as err:
   receipt["status"]="FAIL";receipt["error"]=str(err);receipt["pageErrors"]=errors
   if page is not None:
    try:
     receipt["frames"]=[{"name":f.name,"url":f.url} for f in page.frames]
     receipt["studioStatus"]=page.locator("#jy-status").inner_text(timeout=2000)
     page.screenshot(path=str(OUT/"journey-diagnostic.png"),timeout=5000)
    except Exception as diag:receipt["diagnosticError"]=str(diag)
   raise
  finally:
   ctx.close();b.close()
 receipt["status"]="PROTOTYPE_INTERACTION_PASS"
finally:
 (OUT/"journey-receipt.json").write_text(json.dumps(receipt,ensure_ascii=False,indent=2))
 server.shutdown()
print("GOLDEN_JOURNEY_CAPTURED")
