#!/usr/bin/env python3
"""E04 A02A 1280x720 browser QA: native payment and Save v5."""
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from functools import partial
from threading import Thread
from pathlib import Path
from playwright.sync_api import sync_playwright
import shutil
root=Path(__file__).resolve().parents[1];out=root/"qa"/"e04-a02a"
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
def check(name,val):
 if not val:raise AssertionError(name)
 print("PASS A02A",name,flush=True)

def wallet_no_debit(before, after):
 # Native city production can credit Bạc/Lương between real Chromium actions.
 # A zero-cost militia claim must not DECREASE either resource.
 return all(after[key] >= before[key] for key in ("silver", "grain"))

def logistics_inside(page):
 return page.evaluate("""() => {
  const panel=document.querySelector('.nl-a02-logistics');
  const controls=[panel?.querySelector('[data-nlc-a02-modal="traits"]'),panel?.querySelector('[data-nlc-action="claim-militia"]'),panel?.querySelector('[data-nlc-action="prepare-garrison"]')];
  if(!panel||controls.some(c=>!c))return false;
  const r=panel.getBoundingClientRect();
  return controls.every(control=>{const b=control.getBoundingClientRect();return b.top>=r.top+4&&b.bottom<=r.bottom-4&&b.left>=r.left+4&&b.right<=r.right-4;});
 }""")
def main():
 out.mkdir(parents=True,exist_ok=True)
 srv=ThreadingHTTPServer(("127.0.0.1",0),partial(Quiet,directory=str(root)))
 Thread(target=srv.serve_forever,daemon=True).start()
 with sync_playwright() as pw:
  args={"headless":True,"args":["--no-sandbox","--disable-dev-shm-usage"]}
  if shutil.which("chromium"):args["executable_path"]=shutil.which("chromium")
  browser=pw.chromium.launch(**args);page=browser.new_page(viewport={"width":1280,"height":720})
  page.add_init_script("window.__P2_ENABLE_QA__=true")
  page.goto(f"http://127.0.0.1:{srv.server_port}/index.html",wait_until="domcontentloaded")
  page.wait_for_function("()=>!!window.__P2_QA__")
  page.evaluate("window.__P2_QA__.selectTab('barracks')")
  page.locator(".nl-a02-stage:visible").wait_for()
  s=page.evaluate("window.__P2_QA__.getGame()");hero=s["roster"][0]
  cap=500+s["buildings"]["barracks"]*400+s["technology"]["recruit"]*50
  s["silver"],s["grain"],s["reserve"]=6000,6000,0
  page.evaluate("s=>window.__P2_QA__.setGame(s)",s)
  check("300 quote","+300" in page.locator(".nl-a02-enlist-preview").inner_text())
  check("normal logistics controls remain inside frame",logistics_inside(page))
  page.wait_for_selector("#nl-player-guide:visible")
  check("fresh player guide outside barracks canvas",page.evaluate("""()=>{
    const g=document.querySelector('#nl-player-guide'),v=document.querySelector('#view');
    const a=g.getBoundingClientRect(),b=v.getBoundingClientRect();
    if(['fixed','absolute'].includes(getComputedStyle(g).position)||a.bottom>b.top+1||document.querySelectorAll('#nl-player-guide').length!==1)return false;
    const buttons=[...g.querySelectorAll('button')].filter(n=>n.getClientRects().length);
    return buttons.length>=2&&buttons.every(n=>{const r=n.getBoundingClientRect(),hit=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return !!hit&&n.contains(hit)&&r.left>=a.left-1&&r.right<=a.right+1;});
  }"""))
  page.locator(".nl-a02-enlist-open:visible").click()
  check("dialog present",page.locator(".nl-a02-enlist-window:visible").count()==1)
  before=page.evaluate("window.__P2_QA__.getGame()")
  check("preview read-only",(before["silver"],before["grain"],before["reserve"])==(6000,6000,0))
  page.locator('.nl-a02-enlist-window [data-nlc-action="prepare-enlist"]').click()
  after=page.evaluate("window.__P2_QA__.getGame()")
  check("native enlist",(after["silver"],after["grain"],after["reserve"],after["version"])==(5400,5550,300,5))
  page.screenshot(path=str(out/"A02A-barracks.png"),full_page=False)
  after["silver"],after["grain"],after["reserve"]=6000,6000,cap-47
  page.evaluate("s=>window.__P2_QA__.setGame(s)",after)
  check("47 quote","+47" in page.locator(".nl-a02-enlist-preview").inner_text())
  check("near-full logistics controls remain inside frame",logistics_inside(page))
  page.screenshot(path=str(out/"A02A-near-full-stage.png"),full_page=False)
  page.locator(".nl-a02-enlist-open:visible").click()
  check("partial warning","vẫn trừ đủ 600 Bạc và 450 Lương" in page.locator(".nl-a02-enlist-alert").inner_text())
  page.screenshot(path=str(out/"A02A-partial-warning.png"),full_page=False)
  page.locator('.nl-a02-enlist-window [data-nlc-action="prepare-enlist"]').click()
  state=page.evaluate("window.__P2_QA__.getGame()")
  check("partial charges full fee",(state["silver"],state["grain"],state["reserve"])==(5400,5550,cap))
  check("full warehouse locks",page.locator(".nl-a02-enlist-open:visible").is_disabled())
  state["silver"],state["grain"],state["reserve"]=599,449,0
  page.evaluate("s=>window.__P2_QA__.setGame(s)",state)
  check("low funds lock",page.locator(".nl-a02-enlist-open:visible").is_disabled())
  state["silver"],state["grain"],state["reserve"]=6000,6000,500
  state["hero"][hero]["troops"]=0
  page.evaluate("s=>window.__P2_QA__.setGame(s)",state)
  page.locator(".nl-a02-catalog [data-nlc-hero]").select_option(hero)
  button=page.locator('.nl-a02-logistics [data-nlc-action="prepare-garrison"]')
  check("160 preview","160" in button.inner_text());button.click()
  state=page.evaluate("window.__P2_QA__.getGame()")
  check("native garrison",(state["reserve"],state["hero"][hero]["troops"],state["silver"])==(340,160,6000))
  page.reload(wait_until="domcontentloaded");page.wait_for_function("()=>!!window.__P2_QA__")
  saved=page.evaluate("window.__P2_QA__.getGame()")
  check("Save v5",(saved["version"],saved["reserve"],saved["hero"][hero]["troops"])==(5,340,160))
  # Hybrid C01: paid enlist remains intact, while free recovery is capped and additive.
  page.evaluate("window.__P2_QA__.selectTab('barracks')")
  saved["silver"],saved["grain"],saved["reserve"]=0,0,0
  saved.setdefault("nlContentC",{})["nlMilitiaA02"]={"day":"2000-01-01","claimed":0}
  page.evaluate("s=>window.__P2_QA__.setGame(s)",saved)
  paid=page.locator(".nl-a02-enlist-open:visible")
  militia=page.locator(".nl-a02-militia:visible")
  check("paid enlist disabled at zero resources",paid.is_disabled())
  check("free militia enabled without resources",militia.is_enabled() and "2/2" in militia.inner_text())
  check("free militia controls fit frame",logistics_inside(page))
  free_before1=page.evaluate("window.__P2_QA__.getGame()")
  militia.click()
  free1=page.evaluate("window.__P2_QA__.getGame()")
  check("free militia first claim no debit",free1["reserve"]==80 and wallet_no_debit(free_before1,free1) and free1["nlContentC"]["nlMilitiaA02"]["claimed"]==1)
  free_before2=page.evaluate("window.__P2_QA__.getGame()")
  militia.click()
  free2=page.evaluate("window.__P2_QA__.getGame()")
  print("NL_A02_C01_SECOND_LEDGER",{"before":(free_before2["reserve"],free_before2["silver"],free_before2["grain"]),"after":(free2["reserve"],free2["silver"],free2["grain"])},flush=True)
  check("free militia second claim no debit",free2["reserve"]==160 and wallet_no_debit(free_before2,free2) and free2["nlContentC"]["nlMilitiaA02"]["claimed"]==2)
  check("third same-day claim blocked",militia.is_disabled())
  page.reload(wait_until="domcontentloaded")
  page.wait_for_function("()=>!!window.__P2_QA__")
  page.evaluate("window.__P2_QA__.selectTab('barracks')")
  persisted=page.evaluate("window.__P2_QA__.getGame()")
  check("free militia Save v5 reload",(persisted["version"],persisted["reserve"],persisted["nlContentC"]["nlMilitiaA02"]["claimed"])==(5,160,2))
  check("free militia daily limit survives reload",page.locator(".nl-a02-militia:visible").is_disabled())
  # A free claim consumes only the available warehouse space, never charges currency.
  persisted["reserve"],persisted["nlContentC"]["nlMilitiaA02"]=cap-13,{"day":"2000-01-01","claimed":0}
  page.evaluate("s=>window.__P2_QA__.setGame(s)",persisted)
  check("free militia near-full preview","+13" in page.locator(".nl-a02-militia:visible").inner_text())
  near_full_before=page.evaluate("window.__P2_QA__.getGame()")
  page.locator(".nl-a02-militia:visible").click()
  near_full=page.evaluate("window.__P2_QA__.getGame()")
  print("NL_A02_C01_NEAR_FULL_LEDGER",{"before":(near_full_before["reserve"],near_full_before["silver"],near_full_before["grain"]),"after":(near_full["reserve"],near_full["silver"],near_full["grain"])},flush=True)
  check("free militia near-full no debit",near_full["reserve"]==cap and wallet_no_debit(near_full_before,near_full))
  check("militia blocked when warehouse is full",page.locator(".nl-a02-militia:visible").is_disabled())
  # Monotonic day prevents moving the clock backwards to refresh an exhausted quota.
  near_full["reserve"]=0
  near_full["nlContentC"]["nlMilitiaA02"]={"day":"9999-12-31","claimed":2}
  page.evaluate("s=>window.__P2_QA__.setGame(s)",near_full)
  check("militia rollback protection",page.locator(".nl-a02-militia:visible").is_disabled())
  browser.close()
 srv.shutdown()
if __name__=="__main__":main()
