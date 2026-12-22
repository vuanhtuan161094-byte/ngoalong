"""Pre-merge cross-module Chromium gate: newly recruited hero equips Group04 gear and survives Save v5."""
from __future__ import annotations
import json
import shutil
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright
from nl_hero_ui_routes import open_tavern

ROOT=Path(__file__).resolve().parents[1]
HTML=(ROOT/"index.html").read_text(encoding="utf-8")
PACK=json.loads((ROOT/"data/ngoalong/alpha_content.json").read_text(encoding="utf-8"))
SAVE_KEY="muu_dinh_tam_quoc_v1"
STUB="""<script>window.__P2_ENABLE_QA__=true;const __store=__NL_STORE__;Object.defineProperty(window,'localStorage',{configurable:true,value:{getItem:k=>Object.prototype.hasOwnProperty.call(__store,k)?__store[k]:null,setItem:(k,v)=>__store[k]=String(v),removeItem:k=>delete __store[k],clear:()=>Object.keys(__store).forEach(k=>delete __store[k])}});</script>"""
checks=[]
errors=[]
def check(label,condition):
 ok=bool(condition);checks.append((label,ok));print(("PASS " if ok else "FAIL ")+label,flush=True)
def open_page(browser,stored=None,width=1280):
 page=browser.new_page(viewport={"width":width,"height":720 if width>600 else 844},device_scale_factor=1)
 page.on("pageerror",lambda error:errors.append(str(error)))
 payload={SAVE_KEY:stored} if stored else {}
 page.add_init_script(STUB.replace("__NL_STORE__",json.dumps(payload,ensure_ascii=False)).removeprefix("<script>").removesuffix("</script>"))
 page.goto((ROOT/"index.html").as_uri(),wait_until="domcontentloaded",timeout=180000)
 return page
def state(page): return page.evaluate("window.__P2_QA__.getGame()")
def visible_window(page,selector):
 locator=page.locator(selector).first
 if locator.is_visible():return locator
 chooser=page.locator("#nl-screen-select:visible")
 if chooser.count():
  for index in range(chooser.locator("option").count()):
   chooser.select_option(str(index));page.wait_for_timeout(60)
   if locator.is_visible():return locator
 return locator
def run():
 with sync_playwright() as pw:
  browser=pw.chromium.launch(headless=True,executable_path=shutil.which("chromium"),args=["--no-sandbox","--disable-dev-shm-usage"])
  page=open_page(browser)
  checks_runtime=page.evaluate("()=>({hero:window.__NL_HERO207_QA__?.count,gear:window.__NL_ITEM_QA__?.getCounts(),v:window.__P2_QA__.getGame()?.version})")
  check("both Heroes207 and Items modules coexist in same canonical HTML",checks_runtime.get("hero")==207 and checks_runtime.get("gear",{}).get("playable")==810 and checks_runtime.get("gear",{}).get("mobilePlayable")==399 and checks_runtime.get("gear",{}).get("references")==392 and checks_runtime.get("v")==5)
  first=next((h for h in PACK["heroes"]["hero207Roster"] if PACK["heroes"]["hero207Unlocks"][h["id"]]["stage"]==1),None)
  check("first-stage recruit candidate is present",first is not None)
  if first is None:return 1
  key=first["id"]
  game=state(page);game["silver"]=100000;game["iron"]=20000;game["cleared"]=[1]
  page.evaluate("g=>window.__P2_QA__.setGame(g)",game)
  page.locator('.nav[data-tab="heroes"]').click()
  open_tavern(page)
  # Historical stage 1 alone cannot unlock a canonical NPC-source recruit.
  # Reuse the isolated eligibility fixture from the accepted Hero207 gate.
  quote=page.evaluate("(id)=>window.__NL_MOBILE_RECRUIT__.sourceQuote(id)",key)
  assert quote and quote["npcGate"] and quote["method"]=="story",quote
  check("legacy stage 1 cannot bypass the canonical source NPC gate",not quote["ready"] and not page.evaluate("(id)=>window.__NL_HERO207_QA__.recruit(id)",key))
  quote=page.evaluate("""id=>{const q=__NL_MOBILE_RECRUIT__.sourceQuote(id),g=__P2_QA__.getGame();g.nlContentC.cleared[q.npcGate.npcId]=true;g.lastTick=Date.now()+86400000;__P2_QA__.setGame(g);return __NL_MOBILE_RECRUIT__.sourceQuote(id);}""",key)
  assert quote["ready"],quote
  open_tavern(page)
  page.locator('[data-nl-recruit-method]').select_option('source')
  search=page.locator('[data-nl-recruit-query]')
  search.fill(key);page.locator('[data-nl-recruit-search]').click()
  candidate=page.locator('[data-nl-unified-recruit-id="'+key+'"]')
  candidate.wait_for(state="visible",timeout=15000)
  check("candidate appears in real Heroes UI",candidate.count()==1 and candidate.is_enabled())
  assert candidate.is_enabled(),quote
  before=state(page)
  candidate.click()
  confirmation=page.locator('[data-rc-recruit-success-close]:visible')
  if confirmation.count():confirmation.first.click()
  hired=state(page)
  check("real Heroes UI recruits exactly one new hero and charges once",key in hired["roster"] and key not in before["roster"] and before["silver"]-hired["silver"]==quote["silver"])
  page.locator('.nav[data-tab="equipment"]').click()
  owner=visible_window(page,"[data-nli-hero]")
  check("new Hero207 is available in Group04 equipment owner selector",owner.count()==1 and key in owner.locator("option").evaluate_all("(opts)=>opts.map(o=>o.value)"))
  owner.select_option(key)
  visible_window(page,'[data-nli-shop="1"]').click()
  # Native search reaches the exact ID on a small presentation page.
  field=visible_window(page,'[data-nli-search]')
  field.fill("Thiết Kiếm")
  page.wait_for_timeout(200)
  # D09 uses the selected-item inspector. Click the exact source ID's tile
  # first, as a real player does; the native buy button is still authoritative.
  tile=page.locator('[data-d09-select="id:mdt-equip02-1"]:visible')
  if tile.count():tile.click()
  buy=visible_window(page,'[data-nli-action="buy"][data-item="mdt-equip02-1"]')
  check("new gear is listed and buyable for Hero207",buy.count()==1 and buy.is_visible() and buy.is_enabled())
  buy.click()
  postbuy=state(page)
  bought=next((x for x in postbuy["items"] if x["base"]=="mdt-equip02-1"),None)
  check("new item purchased into the actual shared Save",bought is not None)
  visible_window(page,'[data-nli-shop="0"]').click()
  if bought:
   tile=page.locator('[data-d09-select="uid:'+str(bought["uid"])+'"]:visible')
   if tile.count():tile.click()
   eq=visible_window(page,'[data-nli-action="equip"][data-uid="'+bought["uid"]+'"]')
   check("new gear is selectable from shared warehouse",eq.count()==1 and eq.is_visible())
   if eq.count()==1:eq.click()
  equipped=state(page)
  check("newly recruited Hero207 owns real equipment UID",bought is not None and equipped["gear"].get(key,{}).get("weapon")==bought["uid"])
  bonus=page.evaluate("id=>window.__NL_ITEM_QA__.bonus(id)",key)
  unit=page.evaluate("id=>window.__NL_R03_QA__.unit(id,'p',2,1)",key)
  check("new hero equipment contributes positive live combat stats",bonus.get("weaponAtk",0)>0 and isinstance(unit,dict) and unit.get("id")==key)
  ledger=equipped["nlItemsV1"]
  check("item receipt ledger and recruited hero share Save-v5 state",ledger.get("actionNonce",0)>=2 and key in equipped["hero"] and equipped["version"]==5)
  # The game passively produces resources while the browser gate is open.
  # Freeze the clock in the persisted state so reload compares the same
  # resource snapshot rather than racing the next production tick.
  page.evaluate("""() => {const q=window.__P2_QA__,g=q.getGame();g.lastTick=Date.now()+86400000;q.setGame(g)}""")
  saved=page.evaluate("localStorage.getItem('muu_dinh_tam_quoc_v1')")
  reload=open_page(browser,saved)
  restored=state(reload)
  check("reload preserves new hero, gear, receipt ledger, and silver",key in restored["roster"] and restored["gear"].get(key,{}).get("weapon")==bought["uid"] and restored["nlItemsV1"]["receipts"]==ledger["receipts"] and restored["silver"]==equipped["silver"])
  check("after reload, both modules can create combat unit and read bonuses",reload.evaluate("(id)=>window.__NL_HERO207_QA__.owned()===1 && window.__NL_ITEM_QA__.bonus(id).weaponAtk>0 && !!window.__NL_R03_QA__.unit(id,'p',2,1)",key))
  mobile=open_page(browser,saved,width=390)
  mobile.locator('.nav[data-tab="heroes"]').click()
  open_tavern(mobile)
  hero_ui=visible_window(mobile,"[data-nl-unified-recruit]").count()==1
  mobile.locator('.nav[data-tab="equipment"]').click()
  item_ui=visible_window(mobile,"[data-nl-item-bridge]").count()==1
  check("390px mobile can navigate both Heroes207 and Item shop",hero_ui and item_ui)
  check("390px shared UI has no horizontal overflow",mobile.evaluate("document.documentElement.scrollWidth <= innerWidth+2"))
  check("no Chromium JS exception while combining modules",not errors)
  for p in [page,reload,mobile]:p.close()
  browser.close()
 report={"name":"NL_PREMERGE_HERO207_ITEMS","total":len(checks),"passed":sum(ok for _,ok in checks),"failed":[name for name,ok in checks if not ok],"errors":errors}
 (ROOT/"qa/NL_PREMERGE_HERO207_ITEMS.json").write_text(json.dumps(report,ensure_ascii=False,indent=2),encoding="utf-8")
 print(json.dumps(report,ensure_ascii=False),flush=True)
 return 0 if not report["failed"] else 1
if __name__=="__main__":sys.exit(run())
