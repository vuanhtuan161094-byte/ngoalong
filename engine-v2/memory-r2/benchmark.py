"""One paired V2-B/R2 native journey, no catalogue-wide image preload."""
import ast,functools,http.server,json,sys,threading,time,traceback,hashlib
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[2]; OUT=Path(sys.argv[1]).resolve()
sys.path.insert(0,str(ROOT/"qa"))
from nl_native_pve_a1_browser import open_page,errors
from nl_runtime_perf import RuntimeProfile,_memory,_processes
fn=next(n for n in ast.parse((ROOT/"qa/nl_player_guide_browser.py").read_text()).body if isinstance(n,ast.FunctionDef) and n.name=="open_combat_5v5")
FIXTURE=next(n.args[0].value for n in ast.walk(fn) if isinstance(n,ast.Call) and isinstance(n.func,ast.Attribute) and n.func.attr=="evaluate" and n.args and isinstance(n.args[0],ast.Constant))
def state(page):
 return page.evaluate("()=>({cache:window.__NL_R2_CACHE_STATS__?.()||null,master:window.__NL_ART_D2_QA__?.directMasterCacheStats?.(),metrics:window.__NL_ART_D2_QA__?.metrics?.(),save:__P2_QA__.getGame().version,screen:document.querySelector('#app')?.dataset.nlScreen,boot:window.__NL_BOOT_TIMING__})")
def run(p,label,folder):
 errors.clear();bad=[];srv=http.server.ThreadingHTTPServer(("127.0.0.1",0),functools.partial(http.server.SimpleHTTPRequestHandler,directory=str(folder)))
 threading.Thread(target=srv.serve_forever,daemon=True).start()
 browser=p.chromium.launch(headless=True,args=["--no-sandbox","--disable-dev-shm-usage"])
 profile=None
 try:
  profile=RuntimeProfile(ROOT,OUT/f"{label}-profile.json",browser)
  profile.report.update(classification="FULL_NATIVE_5V5_COLD_CACHE_AB",variantIndexSha256=hashlib.file_digest((folder/"index.html").open("rb"),"sha256").hexdigest())
  start=time.perf_counter();page=open_page(browser,width=1280,base_url=f"http://127.0.0.1:{srv.server_port}")
  page.on("response",lambda r:bad.append({"url":r.url,"status":r.status}) if r.status>=400 else None)
  page.on("requestfailed",lambda r:bad.append({"url":r.url,"failure":r.failure}) if "/nl-assets/" in r.url else None)
  page.wait_for_function("()=>!!window.__P2_QA__?.getGame && !!window.__NL_BOOT_TIMING__?.readyMs && !!document.querySelector('#app')",timeout=180000)
  profile.report["startup"]={"wallMs":(time.perf_counter()-start)*1000,"native":state(page)["boot"]}
  profile.sample(page,"city",duration_ms=1800);profile.report["cityState"]=state(page)
  page.screenshot(path=str(OUT/f"{label}-city.png"))
  def open_battle():
   opening=page.evaluate(FIXTURE);assert opening and opening["players"]==opening["enemies"]==5,opening
   page.wait_for_selector("#battle-canvas:visible",timeout=120000)
   page.wait_for_function("()=>__NL_BT_PICK_POINTS__().length>=10 && !!__P2_QA__.debugBattle() && __NL_ART_D2_QA__.premium48Ready() && (__NL_ART_D2_QA__.metrics().soldiers||0)>0",timeout=120000)
   return opening
  profile.report["opening"]=open_battle()
  page.screenshot(path=str(OUT/f"{label}-battle.png"))
  profile.sample(page,"native-full-5v5",duration_ms=12000)
  end=page.evaluate("()=>{const b=__P2_QA__.debugBattle();return {events:b.events.length,aliveP:b.p.filter(x=>x.hp>0).length,aliveE:b.e.filter(x=>x.hp>0).length,save:__P2_QA__.getGame().version,finished:b.finished,canvas:!!document.querySelector('#battle-canvas')}}")
  profile.report["end"]=end;profile.report["combatState"]=state(page);page.screenshot(path=str(OUT/f"{label}-battle-end.png"))
  assert end["events"]>0 and end["save"]==5 and end["canvas"] and not errors,(end,errors)
  page.evaluate("()=>__P2_QA__.closeBattle('city')")
  page.wait_for_timeout(25000)
  profile.sample(page,"city-after-battle-25s",duration_ms=1800);profile.report["releasedState"]=state(page)
  profile.report["reopen"]=open_battle()
  profile.sample(page,"reopened-native-5v5",duration_ms=3500);profile.report["reopenState"]=state(page)
  page.screenshot(path=str(OUT/f"{label}-reopen.png"))
  profile.report.update(status="PASS",pageErrors=errors[:],assetErrors=bad)
  assert not errors and not bad and state(page)["save"]==5,(errors,bad)
  profile.write();return profile.report
 except Exception as e:
  if profile:profile.report.update(status="FAIL",error=str(e),trace=traceback.format_exc(),pageErrors=errors[:],assetErrors=bad);profile.write()
  return {"status":"FAIL","error":str(e),"trace":traceback.format_exc(),"pageErrors":errors[:],"assetErrors":bad}
 finally:browser.close();srv.shutdown()
results={}
with sync_playwright() as p:
 for label,folder in [("r1",OUT/"baseline"),("r2",OUT/"web")]:
  results[label]=run(p,label,folder)
  (OUT/"r2-results.json").write_text(json.dumps(results,indent=2,ensure_ascii=False))
assert all(v["status"]=="PASS" for v in results.values()),"runtime acceptance failed"
a,b=[next(s for s in results[k]["samples"] if s["label"]=="native-full-5v5") for k in ("r1","r2")]
assert a["memory"]["pssBytes"] and b["memory"]["pssBytes"]
assert a["battleAtStart"] and b["battleAtStart"]
report={"baselinePss":a["memory"]["pssBytes"],"candidatePss":b["memory"]["pssBytes"],"reductionPercent":100*(1-b["memory"]["pssBytes"]/a["memory"]["pssBytes"]),"baselineFPS":a["rafFps"],"candidateFPS":b["rafFps"],"baselineP95":a["frameP95Ms"],"candidateP95":b["frameP95Ms"],"memoryImproved":b["memory"]["pssBytes"]<a["memory"]["pssBytes"],"visualAcceptance":"REVIEW_RUNTIME_IMAGES_NOT_PIXEL_PARITY","physicalVRAM":None}
(OUT/"r2-comparison.json").write_text(json.dumps(report,indent=2));print("R2_COMPARISON",json.dumps(report),flush=True)
