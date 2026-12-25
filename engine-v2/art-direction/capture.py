"""Capture real native city and hero on identical disposable saves for each direction."""
import functools,http.server,json,sys,threading,time,traceback,hashlib
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[2]; WEB=Path(sys.argv[1]).resolve(); OUT=Path(sys.argv[2]).resolve();OUT.mkdir(parents=True,exist_ok=True)
sys.path.insert(0,str(ROOT/"qa"))
from nl_native_pve_a1_browser import STUB
from nl_runtime_perf import RuntimeProfile
server=http.server.ThreadingHTTPServer(("127.0.0.1",0),functools.partial(http.server.SimpleHTTPRequestHandler,directory=str(WEB)))
threading.Thread(target=server.serve_forever,daemon=True).start()
def shot(page,path):
 page.evaluate("async()=>{await document.fonts.ready;await Promise.all([...document.images].filter(i=>i.getBoundingClientRect().width>0).map(i=>i.decode().catch(()=>null)));await new Promise(requestAnimationFrame);await new Promise(requestAnimationFrame)}")
 page.screenshot(path=str(path),timeout=30000)
def state(page):
 return page.evaluate("()=>{const g=__P2_QA__.getGame();return {version:g.version,silver:g.silver,grain:g.grain,iron:g.iron,roster:g.roster.slice(),heroLevels:Object.fromEntries(g.roster.map(id=>[id,g.hero[id]?.level]))}}")
def inspect(page,sel):
 return page.locator(sel).evaluate("e=>({box:e.getBoundingClientRect().toJSON(),overflow:getComputedStyle(e).overflow,scrollWidth:e.scrollWidth,clientWidth:e.clientWidth})")
results={}
with sync_playwright() as p:
 for label in ["baseline","ink","jade","iron"]:
  browser=p.chromium.launch(headless=True,args=["--no-sandbox","--disable-dev-shm-usage"])
  row={};errs=[];bad=[]
  try:
   page=browser.new_page(viewport={"width":1280,"height":720})
   page.on("pageerror",lambda e:errs.append(str(e)))
   page.on("response",lambda r:bad.append({"url":r.url,"status":r.status}) if r.status>=400 else None)
   page.on("requestfailed",lambda r:bad.append({"url":r.url,"failure":r.failure}) if "/nl-assets/" in r.url else None)
   page.add_init_script(STUB.replace("__NL_STORE__","{}").removeprefix("<script>").removesuffix("</script>"))
   page.goto(f"http://127.0.0.1:{server.server_port}/"+("index.html" if label=="baseline" else label+".html"),wait_until="domcontentloaded",timeout=180000)
   page.wait_for_function("()=>!!window.__P2_QA__?.getGame && !!window.__NL_BOOT_TIMING__?.readyMs",timeout=180000)
   if label!="baseline":assert page.evaluate("document.documentElement.dataset.nlAd")==label
   page.locator(".city-visual[data-e04-modular-city='1']").wait_for(state="visible",timeout=30000)
   page.wait_for_function("()=>document.querySelectorAll('.city-visual [data-e04-hotspot]').length===11",timeout=30000)
   row["city"]={"map":inspect(page,".city-visual"),"hotspots":page.locator(".city-visual [data-e04-hotspot]").count(),"hitTargets":page.evaluate("""()=>[...document.querySelectorAll('.city-visual [data-e04-hotspot]')].map(n=>{const r=n.getBoundingClientRect(),hit=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return {id:n.dataset.focusBuilding,clickable:hit?.closest('[data-focus-building]')===n}})""")}
   row["before"]=state(page)
   shot(page,OUT/(label+"-city.png"))
   page.locator('.nav[data-tab="heroes"]:visible').first.click(timeout=15000)
   hero=page.locator('.nlh-root[data-premium-system="hero"]:visible');hero.wait_for(timeout=30000)
   page.locator('.nlh-stage-character:visible').first.wait_for(timeout=30000)
   page.wait_for_function("()=>[...document.querySelectorAll('.nlh-stage-character')].some(i=>i.complete&&i.naturalWidth>0)",timeout=30000)
   row["hero"]={"id":hero.get_attribute("data-hero-id"),"roster":inspect(page,".nlh-roster"),"stage":inspect(page,".nlh-showcase"),"detail":inspect(page,".nlh-detail"),"toolbar":inspect(page,".nlh-toolbar"),"controls":hero.locator("button").count()}
   shot(page,OUT/(label+"-hero.png"))
   row["after"]=state(page);row["pageErrors"]=errs;row["assetErrors"]=bad
   assert row["before"]==row["after"],"presentation-only navigation mutated balances or progression"
   assert row["after"]["version"]==5 and not errs and not bad
   assert all(x["clickable"] for x in row["city"]["hitTargets"]),row["city"]
   for k in ("roster","stage","detail","toolbar"):
    b=row["hero"][k]["box"];assert b["width"]>0 and b["height"]>0 and b["left"]>=-1 and b["right"]<=1281 and b["top"]>=-1 and b["bottom"]<=721,(k,b)
   row["status"]="CAPTURED"
  except Exception as e:
   row.update(status="FAIL",error=str(e),trace=traceback.format_exc(),pageErrors=errs,assetErrors=bad)
   try:page.screenshot(path=str(OUT/(label+"-diagnostic.png")))
   except Exception:pass
  finally:
   browser.close();results[label]=row;(OUT/"runtime-receipt.json").write_text(json.dumps(results,ensure_ascii=False,indent=2));print("AD_CAPTURE",label,row["status"],flush=True)
server.shutdown()
assert all(x["status"]=="CAPTURED" for x in results.values()),"Native capture gate failed"
