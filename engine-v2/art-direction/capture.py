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
results={}
with sync_playwright() as p:
 for label in ["professional"]:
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
   row["status"]="CAPTURED"
  except Exception as e:
   row.update(status="FAIL",error=str(e),trace=traceback.format_exc(),pageErrors=errs,assetErrors=bad)
   try:page.screenshot(path=str(OUT/(label+"-diagnostic.png")))
   except Exception:pass
  finally:
   browser.close();results[label]=row;(OUT/"runtime-receipt.json").write_text(json.dumps(results,ensure_ascii=False,indent=2));print("AD_CAPTURE",label,row["status"],flush=True)
server.shutdown()
assert all(x["status"]=="CAPTURED" for x in results.values()),"Native capture gate failed"
