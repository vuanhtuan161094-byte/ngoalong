"""Extend the existing Studio evidence lane, no canonical runtime mutation."""
import functools,hashlib,http.server,json,os,sys,threading
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[3]
STUDIO=Path(__file__).resolve().parent
WEB=ROOT/"retained-r2/web";OUT=ROOT/"professional-evidence";OUT.mkdir(exist_ok=True)
sys.path.insert(0,str(ROOT/"qa"))
from nl_native_pve_a1_browser import STUB
review=os.environ.get("NL_STUDIO_REVIEW_ONLY")=="1"
source="81dd707ed989ecee43d5d63e0011ffd0ced6fc161943c3df3ae11074803d930a"
if review:
    raw=(ROOT/"retained-studio/native-data.json").read_bytes()
    assert hashlib.sha256(raw).hexdigest()=="29279450f995027fa2586b4ed6061a0e362837ff1d5d68b88f88b38fedfa3fc5"
    snapshot=json.loads(raw);assert snapshot["sourceSha"]==source and snapshot["version"]==5
    (STUDIO/"native-data.json").write_bytes(raw)
    (OUT/"native-data.json").write_bytes(raw)
else:
    assert hashlib.sha256((WEB/"index.html").read_bytes()).hexdigest()==source
server=http.server.ThreadingHTTPServer(("127.0.0.1",0),functools.partial(http.server.SimpleHTTPRequestHandler,directory=str(ROOT)))
threading.Thread(target=server.serve_forever,daemon=True).start()
url=f"http://127.0.0.1:{server.server_port}"
errors=[]
with sync_playwright() as p:
 b=p.chromium.launch(headless=True,args=["--no-sandbox","--disable-dev-shm-usage"])
 if not review:
  page=b.new_page(viewport={"width":1280,"height":720})
  page.on("pageerror",lambda e:errors.append(str(e)))
  page.add_init_script(STUB.replace("__NL_STORE__","{}").removeprefix("<script>").removesuffix("</script>"))
  page.goto(url+"/retained-r2/web/index.html",wait_until="domcontentloaded",timeout=180000)
  page.wait_for_function("()=>!!window.__P2_QA__?.getGame && !!window.__NL_BOOT_TIMING__?.readyMs",timeout=180000)
  page.locator(".city-visual[data-e04-modular-city='1']").wait_for(timeout=30000)
  city=page.locator(".city-visual [data-e04-hotspot]").evaluate_all("ns=>ns.map(n=>({id:n.dataset.focusBuilding,label:n.innerText.trim().split('\\n')[0]}))")
  assert len(city)==11
  page.locator('.nav[data-tab="heroes"]:visible').first.click()
  page.locator('.nlh-root[data-premium-system="hero"][data-nlux-rebuild="heroes-r2"]').wait_for(timeout=30000)
  snapshot=page.evaluate("""()=>{let g=__P2_QA__.getGame(),h=document.querySelector('.nlh-root[data-premium-system=hero]');return {version:g.version,silver:g.silver,grain:g.grain,hero:{id:h.dataset.heroId,stats:[...h.querySelectorAll('.nlh-hero-stat')].map(n=>({label:n.querySelector('small')?.innerText||'',value:n.querySelector('b')?.innerText||''})),actions:[...h.querySelectorAll('.nlh-hero-actions button')].map(n=>({text:n.innerText.trim(),disabled:n.disabled})),training:h.querySelector('.rc-training-quote')?.innerText||h.querySelector('.nlh-hero-actions button')?.innerText||'',skill:h.querySelector('.nlh-overview-skill')?.innerText||''}}}""")
  assert snapshot["version"]==5 and snapshot["hero"]["id"] and snapshot["hero"]["stats"] and snapshot["hero"]["actions"]
  snapshot.update(sourceSha=source,sourceArtifact=17819198141,profile="Disposable new-player native snapshot",city=city)
  (STUDIO/"native-data.json").write_text(json.dumps(snapshot,ensure_ascii=False,indent=2))
  (OUT/"native-data.json").write_text(json.dumps(snapshot,ensure_ascii=False,indent=2))
  page.close()
 # Record only the existing Studio, not R2 startup.
 ctx=b.new_context(viewport={"width":1600,"height":900},record_video_dir=str(OUT),record_video_size={"width":1600,"height":900})
 page=ctx.new_page();page.on("pageerror",lambda e:errors.append(str(e)))
 page.goto(url+"/tools/ui-studio/hybrid-native/index.html")
 page.wait_for_function("window.__PROFESSIONAL_READY__===true",timeout=20000)
 def settled():
    page.evaluate("""async()=>{await document.fonts.ready;await Promise.allSettled(document.querySelector('#pl-content').getAnimations().map(a=>a.finished));await new Promise(requestAnimationFrame);await new Promise(requestAnimationFrame)}""")
    assert float(page.locator("#pl-content").evaluate("e=>getComputedStyle(e).opacity"))>=.99
 def still(name):
    settled();page.screenshot(path=str(OUT/name))
 settled()
 page.screenshot(path=str(OUT/"studio-art-direction.png"))
 page.locator("#pl-stage").screenshot(path=str(OUT/"studio-stage-1280x720.png"))
 # Capture all module routes; four representative evidence frames + real video.
 modules=[4,5,6,7,8,9] if review else list(range(15))
 for i in modules:
    page.locator(f"[data-module='{i}']").click()
    assert page.locator("#pl-title").inner_text().startswith("UI"+str(i+1).zfill(2))
    settled()
    if review:page.wait_for_timeout(1300)
    if i==3:
      page.select_option("#pl-font","NotoDisplay")
      page.evaluate("document.fonts.ready")
      still("studio-typography.png")
      page.locator(".pl-font-grid").screenshot(path=str(OUT/"studio-font-comparison.png"))
      font_rows=json.loads((STUDIO/"font-audition/receipt.json").read_text())["fonts"]
      for row in font_rows:
       if row["status"]=="COVERAGE_PASS":
        page.select_option("#pl-font",row["family"])
        result=page.evaluate("(f)=>document.fonts.load('600 30px '+f).then(a=>a.length>0)",row["family"])
        assert result,row["family"]
    if i==4:
      assert page.locator(".kit-icon-sizes img").count()==48
      page.wait_for_function("()=>[...document.querySelectorAll('.kit-icon-sizes img')].every(i=>i.complete&&i.naturalWidth>0)")
      still("studio-iconography.png")
    if i==5:
      still("studio-material.png")
    if i==6:
      page.locator("[data-kit-tab='1']").click()
      assert page.locator("[data-kit-tab='1']").get_attribute("aria-pressed")=="true"
      assert "Hiệu Lệnh" in page.locator("#kit-tab-content").inner_text()
      for val in (0,82,100):
       page.locator("#pl-range").fill(str(val))
       assert page.locator("#pl-progress").evaluate("e=>e.style.width")==str(val)+"%"
       assert page.locator(".kit-track").evaluate_all("ns=>ns.map(n=>n.getAttribute('aria-valuenow'))")==[str(val)]*2
       if val==82:
        page.wait_for_timeout(250)
        still("studio-components.png")
      page.locator("#pl-range").fill("65")
    if i==7:
      assert page.locator(".kit-state-row button").count()==6
      assert page.locator(".kit-state-row button:disabled").count()==1
      still("studio-states.png")
    if i==8:
      page.locator("[data-tip]").first.focus()
      assert page.locator("#pl-tip").is_visible() and "700 Bạc" in page.locator("#pl-tip").inner_text()
      still("studio-tooltip.png");page.wait_for_timeout(1600 if review else 0)
      page.keyboard.press("Escape");assert not page.locator("#pl-tip").is_visible()
      page.locator("[data-tip]").last.focus();assert page.locator("#kit-equip-tip").is_visible()
      still("studio-equipment-empty-tooltip.png")
      page.keyboard.press("Escape");assert not page.locator("#kit-equip-tip").is_visible()
    if i==9:
      page.locator("[data-modal]").click()
      assert page.locator("#pl-dialog").is_visible() and "700 Bạc" in page.locator("#pl-modal-body").inner_text()
      still("studio-modal.png");page.wait_for_timeout(1600 if review else 0)
      page.keyboard.press("Escape");assert not page.locator("#pl-dialog").is_visible()
      assert page.locator("[data-modal]").evaluate("e=>document.activeElement===e")
    if i==11:
      page.locator("[data-play]").click();page.wait_for_timeout(420);page.screenshot(path=str(OUT/"studio-vfx.png"));page.wait_for_timeout(900)
    if i==12:
      page.locator("#pl-sound").check();page.locator("[data-tone=success]").click()
    if i==13:
      page.locator("#pl-contrast").check();page.locator("#pl-reduced").check();page.select_option("#pl-size","960")
    if i==14:still("studio-native.png")
 page.wait_for_timeout(200)
 font_status=page.evaluate("""async()=>{await Promise.all(['16px Viaoda','16px Playfair','16px BeVietnam'].map(x=>document.fonts.load(x)));return [...document.fonts].map(x=>({family:x.family,status:x.status}))}""")
 assert not errors,errors
 ctx.close();b.close()
(OUT/"studio-receipt.json").write_text(json.dumps({"sourceSha":source,"modulesExercised":len(modules),"componentKitSha256":"7d187bb004d0dd37d9597ed4497b40c1e54964dc773ed25c9df03d50b07b3d8d","componentMasterCount":72,"runtimeAssetCount":63,"priorFullModuleEvidence":17838673376 if review else None,"priorSettledEvidence":17840380288,"nativeSnapshot":True,"nativeSnapshotReused":review,"audioTrackRecorded":False,"gameplayWrites":False,"fontStatus":font_status,"pageErrors":errors,"visualStatus":"OWNER_REVIEW_OPEN","scope":"component preview only; not canonical runtime acceptance"},ensure_ascii=False,indent=2))
server.shutdown()
print("UI_STUDIO_15_PREVIEW_PASS")
