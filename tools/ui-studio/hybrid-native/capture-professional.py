"""Extend the existing Studio evidence lane, no canonical runtime mutation."""
import functools,hashlib,http.server,json,sys,threading
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[3]
STUDIO=Path(__file__).resolve().parent
WEB=ROOT/"retained-r2/web";OUT=ROOT/"professional-evidence";OUT.mkdir(exist_ok=True)
sys.path.insert(0,str(ROOT/"qa"))
from nl_native_pve_a1_browser import STUB
source=hashlib.sha256((WEB/"index.html").read_bytes()).hexdigest()
assert source=="81dd707ed989ecee43d5d63e0011ffd0ced6fc161943c3df3ae11074803d930a"
server=http.server.ThreadingHTTPServer(("127.0.0.1",0),functools.partial(http.server.SimpleHTTPRequestHandler,directory=str(ROOT)))
threading.Thread(target=server.serve_forever,daemon=True).start()
url=f"http://127.0.0.1:{server.server_port}"
errors=[]
with sync_playwright() as p:
 b=p.chromium.launch(headless=True,args=["--no-sandbox","--disable-dev-shm-usage"])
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
 page.evaluate("document.fonts.ready")
 page.screenshot(path=str(OUT/"studio-art-direction.png"))
 page.locator("#pl-stage").screenshot(path=str(OUT/"studio-stage-1280x720.png"))
 # Capture all module routes; four representative evidence frames + real video.
 for i in range(15):
    page.locator(f"[data-module='{i}']").click()
    assert page.locator("#pl-title").inner_text().startswith("UI"+str(i+1).zfill(2))
    if i==3:
      page.select_option("#pl-font","Playfair")
      page.evaluate("document.fonts.ready")
      page.screenshot(path=str(OUT/"studio-typography.png"))
      page.locator(".pl-font-grid").screenshot(path=str(OUT/"studio-font-comparison.png"))
      font_rows=json.loads((STUDIO/"font-audition/receipt.json").read_text())["fonts"]
      for row in font_rows:
       if row["status"]=="COVERAGE_PASS":
        page.select_option("#pl-font",row["family"])
        result=page.evaluate("(f)=>document.fonts.load('600 30px '+f).then(a=>a.length>0)",row["family"])
        assert result,row["family"]
    if i==4:
      assert page.locator(".pl-icon-grid use").count()==12
      page.screenshot(path=str(OUT/"studio-iconography.png"))
    if i==6:
      page.locator("#pl-range").fill("82");assert page.locator("#pl-progress").evaluate("e=>e.style.width")=="82%"
    if i==8:
      page.locator("[data-tip]").focus();assert page.locator("#pl-tip").is_visible();page.screenshot(path=str(OUT/"studio-tooltip.png"));page.keyboard.press("Escape");assert not page.locator("#pl-tip").is_visible()
    if i==9:
      page.locator("[data-modal]").click();assert page.locator("#pl-dialog").is_visible();page.screenshot(path=str(OUT/"studio-modal.png"));page.keyboard.press("Escape");assert not page.locator("#pl-dialog").is_visible()
    if i==11:
      page.locator("[data-play]").click();page.wait_for_timeout(420);page.screenshot(path=str(OUT/"studio-vfx.png"));page.wait_for_timeout(900)
    if i==12:
      page.locator("#pl-sound").check();page.locator("[data-tone=success]").click()
    if i==13:
      page.locator("#pl-contrast").check();page.locator("#pl-reduced").check();page.select_option("#pl-size","960")
    if i==14:page.screenshot(path=str(OUT/"studio-native.png"))
 page.wait_for_timeout(200)
 font_status=page.evaluate("""async()=>{await Promise.all(['16px Viaoda','16px Playfair','16px BeVietnam'].map(x=>document.fonts.load(x)));return [...document.fonts].map(x=>({family:x.family,status:x.status}))}""")
 assert not errors,errors
 ctx.close();b.close()
(OUT/"studio-receipt.json").write_text(json.dumps({"sourceSha":source,"modulesExercised":15,"nativeSnapshot":True,"gameplayWrites":False,"fontStatus":font_status,"pageErrors":errors,"visualStatus":"OWNER_REVIEW_OPEN","scope":"component preview only; not canonical runtime acceptance"},ensure_ascii=False,indent=2))
server.shutdown()
print("UI_STUDIO_15_PREVIEW_PASS")
