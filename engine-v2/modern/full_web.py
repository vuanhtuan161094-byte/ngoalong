"""Real native battle (not layer replay), exact baseline vs reversible bundle."""
import ast,functools,http.server,json,sys,threading,time,traceback,hashlib
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[2]; OUT=Path(sys.argv[1]).resolve()
sys.path.insert(0,str(ROOT/"qa"))
from nl_native_pve_a1_browser import open_page,errors
from nl_runtime_perf import RuntimeProfile
fn=next(n for n in ast.parse((ROOT/"qa/nl_player_guide_browser.py").read_text()).body if isinstance(n,ast.FunctionDef) and n.name=="open_combat_5v5")
FIXTURE=next(n.args[0].value for n in ast.walk(fn) if isinstance(n,ast.Call) and isinstance(n.func,ast.Attribute) and n.func.attr=="evaluate" and n.args and isinstance(n.args[0],ast.Constant))
(OUT/"fixture.js").write_text(FIXTURE)
def sample(p,label,folder):
    errors.clear();srv=http.server.ThreadingHTTPServer(("127.0.0.1",0),functools.partial(http.server.SimpleHTTPRequestHandler,directory=str(folder)))
    threading.Thread(target=srv.serve_forever,daemon=True).start()
    browser=p.chromium.launch(headless=True,args=["--no-sandbox","--disable-dev-shm-usage"])
    try:
        profile=RuntimeProfile(ROOT,OUT/f"{label}-profile.json",browser)
        profile.report["classification"]="FULL_NATIVE_5V5_DELIVERY_AB_NOT_ENGINE_REWRITE"
        profile.report["variantIndexSha256"]=hashlib.file_digest((folder/"index.html").open("rb"),"sha256").hexdigest()
        start=time.perf_counter()
        page=open_page(browser,width=1280,base_url=f"http://127.0.0.1:{srv.server_port}")
        page.wait_for_function("()=>!!window.__P2_QA__?.getGame && !!window.__NL_BOOT_TIMING__ && document.querySelector('#app')",timeout=180000)
        startup={"wallMs":(time.perf_counter()-start)*1000,"native":page.evaluate("()=>({...window.__NL_BOOT_TIMING__})")}
        opening=page.evaluate(FIXTURE);assert opening and opening["players"]==opening["enemies"]==5,opening
        page.wait_for_selector("#battle-canvas:visible",timeout=120000)
        page.wait_for_function("()=>__NL_BT_PICK_POINTS__().length>=10 && !!__P2_QA__.debugBattle()",timeout=120000)
        page.screenshot(path=str(OUT/f"{label}-battle.png"))
        profile.sample(page,"native-full-5v5",duration_ms=12000)
        end=page.evaluate("()=>{const b=__P2_QA__.debugBattle();return {events:b.events.length,aliveP:b.p.filter(x=>x.hp>0).length,aliveE:b.e.filter(x=>x.hp>0).length,save:__P2_QA__.getGame().version,finished:b.finished,canvas:!!document.querySelector('#battle-canvas')}}")
        page.screenshot(path=str(OUT/f"{label}-battle-end.png"))
        assert end["events"]>0 and end["save"]==5 and end["canvas"] and not errors,(end,errors)
        profile.report.update(status="FULL_BATTLE_SAMPLE_COMPLETED",startup=startup,opening=opening,end=end,pageErrors=errors[:]);profile.write()
        return {"status":"PASS","startup":startup,"sample":profile.report["samples"][-1],"opening":opening,"end":end}
    finally:browser.close();srv.shutdown()
results={}
with sync_playwright() as p:
    for label,folder in [("baseline",OUT/"baseline"),("bundle",OUT/"web")]:
        try:results[label]=sample(p,label,folder)
        except Exception as e:results[label]={"status":"FAIL","error":str(e),"trace":traceback.format_exc(),"pageErrors":errors[:]}
(OUT/"full-web-results.json").write_text(json.dumps(results,indent=2,ensure_ascii=False));print(json.dumps(results,ensure_ascii=False))
assert results["baseline"]["status"]=="PASS","baseline runtime failure"
assert results["bundle"]["status"]=="PASS","bundle runtime failure — baseline retained"
