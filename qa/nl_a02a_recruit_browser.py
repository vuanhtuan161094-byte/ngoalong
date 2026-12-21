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
  # B03 scoped prepared fixture: real identity/role from pinned source 4124
  # (Triệu Vân, spear/cavalry), not an earned recruitment claim. No pair injection.
  s=page.evaluate("window.__P2_QA__.getGame()")
  if "zhao" not in s["roster"]:
   s["roster"].append("zhao");s["hero"]["zhao"]={"level":1,"xp":0,"troops":160};s["troopModes"]["zhao"]="cavalry"
  s["gold"]=100;s["buildings"]["barracks"]=2;s["nlCity"]["levels"]["nl_city_hall"]=max(1,s["nlCity"]["levels"].get("nl_city_hall",0));s["nlContentC"]["mobileCommanderLevel"]=20
  page.evaluate("s=>window.__P2_QA__.setGame(s)",s)
  page.evaluate("window.__P2_QA__.selectTab('barracks')")
  page.locator('[data-nlc-hero]:visible').select_option('zhao')
  info=page.evaluate("window.__NL_TROOP_ROLL_QA__.slots('zhao')")
  check("B03 verified real hero pair",info and sorted(info["types"])==[2,3] and info["classification"]=="SOURCE_EXACT")
  import json
  # One read-only catalogue sweep: all playable IDs have a native Combat binding.
  catalogue=json.loads((root/"data/ngoalong/modules/troops/mobile_units_v1.json").read_text(encoding="utf-8"))
  roles={1:"infantry",2:"spear",3:"cavalry",4:"archer",5:"strategist"}
  bases=set(catalogue["baseRuntimeRoleMap"].values())
  units=[{"id":sid,"role":roles[row["type"]]} for sid,row in catalogue["units"].items() if row["type"] in roles and not row.get("npc") and not row.get("pbOnly") and (sid in bases or row["tier"]>0)]
  mapping=page.evaluate("""rows=>rows.map(u=>({id:u.id,art:window.__NL_TROOP_ART_IDENTITY__({troop:u.role,nlMobileTroop:{id:u.id}},{preferOriginal:true})}))""",units)
  ledger_art=json.loads((root/"docs/art/troop_sprite_recovery_20261214.json").read_text(encoding="utf-8"))
  expected_art={r["id"]:r for r in ledger_art["ordinary"]}
  (out/"B03-combat-art-map.json").write_text(json.dumps(mapping,indent=2),encoding="utf-8")
  check("B03 Combat catalogue 225 / 225 exact IDs",len(mapping)==len(expected_art)==225 and len({x["id"] for x in mapping})==225 and sum(bool(x["art"] and x["art"]["binding"]=="original-source-id") for x in mapping)==225 and sum(bool(x["art"] and x["art"]["binding"]=="premium-source-family-tier") for x in mapping)==0 and all(x["art"] and x["art"]["sourceId"]==x["id"] and x["art"]["binding"]==expected_art[x["id"]]["binding"] and x["art"]["modelId"]==expected_art[x["id"]]["modelId"] for x in mapping))
  check("B03 ID18 native exact Combat",next(x["art"]["modelId"] for x in mapping if x["id"]=="18")=="master_a01_a02_18")
  before=page.evaluate("window.__P2_QA__.getGame().gold")
  page.locator('[data-nlc-a02-modal="detail"]:visible').click()
  page.locator('[data-nl-roll-open="zhao"]:visible').click()
  dialog=page.locator('#nl-troop-roll-dialog:visible')
  dialog.locator('[data-nl-roll-type]').select_option(str(info["activeType"]))
  dialog.locator('[data-nl-roll-tier]').select_option('1')
  check("B03 quote change retains keyboard focus",page.evaluate("()=>document.activeElement?.hasAttribute('data-nl-roll-tier')"))
  quote=page.evaluate("(t)=>__NL_TROOP_ROLL_QA__.quote('zhao',t,1)",info["activeType"])
  check("B03 first real roll quote",quote["allowed"] and quote["fee"]==5 and bool(quote["pool"]))
  page.screenshot(path=str(out/"B03-barracks-roll-quote.png"))
  # Observe real CSS animation on the existing paid roll, not a forced result or replay.
  page.emulate_media(reduced_motion="no-preference")
  page.evaluate("""()=>{
    window.__B03_ROLL_MOTION_EVIDENCE__={events:[],samples:[]};
    const trace=window.__B03_ROLL_MOTION_EVIDENCE__;
    for(const kind of ['animationstart','animationend'])document.addEventListener(kind,e=>{
      if(!e.target.matches('#nl-troop-roll-dialog[data-roll-reveal="1"] [data-c03-state="new"] .rc-b03-roll-figure')||!['nlRollReveal','nlRollAura'].includes(e.animationName))return;
      trace.events.push({event:kind,name:e.animationName,elapsed:e.elapsedTime});
      if(kind==='animationstart'&&e.animationName==='nlRollReveal'){
        const started=performance.now();
        const frame=now=>{const s=getComputedStyle(e.target);trace.samples.push({ms:Math.round(now-started),transform:s.transform,filter:s.filter});if(now-started<680&&e.target.isConnected)requestAnimationFrame(frame);};
        requestAnimationFrame(frame);
      }
    });
  }""")
  dialog.locator('[data-nl-roll-start]').click()
  pending=page.evaluate("__NL_TROOP_ROLL_QA__.ledger().pending")
  page.wait_for_function("""()=>{const t=window.__B03_ROLL_MOTION_EVIDENCE__;return t?.events.some(e=>e.event==='animationend'&&e.name==='nlRollReveal')&&t.events.some(e=>e.event==='animationend'&&e.name==='nlRollAura')&&t.samples.some(s=>s.ms>=580)}""",timeout=10000)
  motion=page.evaluate("window.__B03_ROLL_MOTION_EVIDENCE__")
  check("B03 fresh roll actual reveal motion",any(s["transform"]!="none" and s["transform"]!="matrix(1, 0, 0, 1, 0, 0)" for s in motion["samples"]) and any(e["event"]=="animationstart" and e["name"]=="nlRollReveal" for e in motion["events"]))
  import json
  (out/"B03-roll-motion-receipt.json").write_text(json.dumps(motion,indent=2),encoding="utf-8")
  page.wait_for_function("""()=>{const a=[...document.querySelectorAll('#nl-troop-roll-dialog .rc-b03-roll-figure :is(canvas[data-combat-preview-id],img[data-display-troop-id])')];return a.length===2&&a.every(c=>c.tagName==='IMG'?c.complete&&c.naturalWidth>0:c.dataset.raidFrameReady==='1')}""",timeout=15000)
  page.screenshot(path=str(out/"B03-roll-fresh-settled.png"))
  check("B03 debit once and valid result",pending["result"] in quote["pool"] and page.evaluate("__P2_QA__.getGame().gold")==before-5)
  check("B03 stale quote cannot debit twice",not page.evaluate("q=>__NL_TROOP_ROLL_QA__.start(q.id,q.type,q.tier,q.serial,q.day,q.fee)",quote) and page.evaluate("__P2_QA__.getGame().gold")==before-5)
  page.reload(wait_until="domcontentloaded")
  page.wait_for_function("()=>!!window.__NL_TROOP_ROLL_QA__")
  check("B03 pending Save v5 reload",page.evaluate("__NL_TROOP_ROLL_QA__.ledger().pending")==pending and page.evaluate("__P2_QA__.getGame().version")==5)
  page.evaluate("()=>{__P2_QA__.selectTab('heroes');__NL_HERO_SYSTEMS_QA__.selectHero('zhao');__NL_HERO_SYSTEMS_QA__.selectSystem('troops')}")
  page.locator('[data-nlh-system-body="troops"]:visible').wait_for()
  page.locator('[data-nl-roll-open="zhao"]:visible').click()
  # Compare actual rendered combat model/pack, including shared PREMIUM48 fallback.
  page.wait_for_function("""()=>{const a=[...document.querySelectorAll('#nl-troop-roll-dialog .rc-b03-roll-figure :is(canvas[data-combat-preview-id],img[data-display-troop-id])')];return a.length===2&&a.every(c=>c.tagName==='IMG'?c.complete&&c.naturalWidth>0:c.dataset.raidFrameReady==='1')}""",timeout=15000)
  art_check=page.evaluate("""p=>['old','result'].every((key,i)=>{
    const id=String(p[key]),box=document.querySelector('#nl-troop-roll-dialog [data-c03-state="'+(i?'new':'old')+'"]');
    const display=window.__NL_TROOP_DISPLAY_IMAGE__?.(id),im=box?.querySelector('img[data-display-troop-id]');
    if(display)return !!im&&im.dataset.displayTroopId===id&&im.dataset.troopArtBinding===display.binding&&im.dataset.troopArtModel===display.modelId&&(display.binding==='master-display-id'?(im.dataset.displayMasterSha256===display.masterSha256&&Math.max(im.naturalWidth,im.naturalHeight)>128):(display.binding==='hd-derivative-display-id'&&!im.hasAttribute('data-display-master-sha256')&&im.dataset.displayDerivativeSha256===display.sourceDerivativeSha256&&Math.max(im.naturalWidth,im.naturalHeight)<=192))&&im.dataset.displaySha256===display.sha256&&im.getAttribute('src')===display.src&&im.naturalWidth===display.dimensions[0]&&im.naturalHeight===display.dimensions[1];
    if(im)return false;
    const c=box?.querySelector('canvas[data-combat-preview-id]'),role=c?.dataset.combatPreviewRole;
    const expected=window.__NL_TROOP_ART_IDENTITY__({troop:role,nlMobileTroop:{id}},{preferOriginal:true});
    if(!c||!expected||c.dataset.troopArtSourceId!==id||c.dataset.troopArtBinding!==expected.binding||c.dataset.troopArtModel!==expected.modelId||c.dataset.troopArtPack!==expected.pack)return false;
    const alpha=c.getContext('2d').getImageData(0,0,c.width,c.height).data;
    return alpha.some((v,i)=>i%4===3&&v>24);
  })""",pending)
  check("B03 pending modal exact display or combat art parity",art_check)
  check("B03 saved roll does not replay reveal",dialog.get_attribute("data-roll-reveal") is None)
  page.screenshot(path=str(out/"B03-hero-roll-pending.png"))
  dialog.locator('[data-nl-roll-resolve="keep"]').click()
  check("B03 keep old no refund",page.evaluate("__NL_TROOP_ROLL_QA__.slots('zhao').activeId")==info["activeId"] and page.evaluate("__P2_QA__.getGame().gold")==before-5)
  other=next(t for t in info["types"] if t!=info["activeType"])
  dialog.locator('[data-nl-roll-type]').select_option(str(other))
  dialog.locator('[data-nl-roll-tier]').select_option('1')
  quote2=page.evaluate("(t)=>__NL_TROOP_ROLL_QA__.quote('zhao',t,1)",other)
  check("B03 second roll price and inactive slot",quote2["allowed"] and quote2["fee"]==10)
  dialog.locator('[data-nl-roll-start]').click()
  pending2=page.evaluate("__NL_TROOP_ROLL_QA__.ledger().pending")
  dialog.locator('[data-nl-roll-resolve="accept"]').click()
  slots=page.evaluate("__NL_TROOP_ROLL_QA__.slots('zhao')")
  check("B03 accept changes only inactive slot",slots["slots"][str(other)]==pending2["result"] and slots["activeId"]==info["activeId"] and page.evaluate("__P2_QA__.getGame().gold")==before-15)
  check("B03 repeat settlement rejected",not page.evaluate("p=>__NL_TROOP_ROLL_QA__.resolve(p.heroId,p.serial,true)",pending2))
  dialog.locator('[data-nl-roll-close]').click()
  page.wait_for_function("()=>document.activeElement?.hasAttribute('data-nl-roll-open')")
  page.locator('[data-hero-troop-confirm="zhao"][data-hero-troop-id="'+pending2["result"]+'"]:visible').first.click()
  check("B03 free switch preserves rolled ID",page.evaluate("__NL_TROOP_ROLL_QA__.slots('zhao').activeId")==pending2["result"] and page.evaluate("__P2_QA__.getGame().gold")==before-15)
  page.screenshot(path=str(out/"B03-hero-two-slots.png"))
  page.reload(wait_until="domcontentloaded")
  page.wait_for_function("()=>!!window.__NL_TROOP_ROLL_QA__")
  check("B03 accepted slot survives reload",page.evaluate("__NL_TROOP_ROLL_QA__.slots('zhao').activeId")==pending2["result"] and page.evaluate("__P2_QA__.getGame().version")==5)
  # CI841 exact blank-stage variant: read-only catalogue preview, not a forced roll.
  page.evaluate("()=>{__P2_QA__.selectTab('heroes');__NL_HERO_SYSTEMS_QA__.selectHero('zhao');__NL_HERO_SYSTEMS_QA__.selectSystem('troops')}")
  page.locator('[data-nlh-system-body="troops"]:visible').wait_for()
  page.locator('[data-vt-troop-tier="1"]:visible').click()
  exact=page.locator('[data-vt-troop-card="16"]:visible')
  check("B03 exact variant identity", "Trùng Thương" in exact.inner_text())
  exact.click()
  canvas=page.locator('.e04-stage-troops canvas[data-c03-preview-id="16"]:visible')
  try:
   canvas.wait_for(timeout=10000)
   page.wait_for_function("""()=>{const c=document.querySelector('.e04-stage-troops canvas[data-c03-preview-id="16"]');return c?.dataset.c03Painted==='9'&&c.dataset.troopArtBinding==='original-source-id'&&c.dataset.troopArtModel==='dta02_16'&&c.dataset.troopArtSourceId==='16'}""",timeout=10000)
  finally:
   print("B03_EXACT_VARIANT",page.evaluate("""()=>{const c=document.querySelector('.e04-stage-troops canvas');return c?{dataset:{...c.dataset},width:c.width,height:c.height}:null}"""),flush=True)
   page.screenshot(path=str(out/"B03-exact-variant-16.png"))
  check("B03 exact preview retains accepted slot",page.evaluate("__NL_TROOP_ROLL_QA__.slots('zhao').activeId")==pending2["result"])
  # Read-only exact native ID18 preview, no forced roll; legacy screenshot filename retained.
  page.locator('[data-vt-troop-card="18"]:visible').click()
  try:
   page.wait_for_function("""()=>{const c=document.querySelector('.e04-stage-troops canvas[data-c03-preview-id="18"]'),s=document.querySelector('.rc-c03-summary :is(canvas[data-combat-preview-id="18"],img[data-display-troop-id="18"])'),l=document.querySelector('[data-vt-troop-card="18"] :is(canvas[data-combat-preview-id="18"],img[data-display-troop-id="18"])'),d=__NL_TROOP_DISPLAY_IMAGE__('18');const same=n=>n&&(n.tagName==='IMG'?d&&n.complete&&n.naturalWidth===d.dimensions[0]&&n.naturalHeight===d.dimensions[1]&&n.dataset.troopArtModel===d.modelId&&n.dataset.displayTroopId==='18'&&n.dataset.displaySha256===d.sha256&&n.getAttribute('src')===d.src:n.dataset.troopArtModel==='master_a01_a02_18'&&n.dataset.troopArtSourceId==='18'&&n.dataset.troopArtBinding==='original-source-id');return c?.dataset.c03Painted==='9'&&same(c)&&same(s)&&same(l)&&[s,l].every(n=>n.tagName==='IMG'||n.dataset.raidFrameReady==='1')}""",timeout=15000)
  finally:
   print("B03_ID18_BINDING",page.evaluate("""()=>{const info=n=>n?{tag:n.tagName,dataset:{...n.dataset},width:n.naturalWidth||n.width,height:n.naturalHeight||n.height,complete:n.complete}:null;return {stage:info(document.querySelector('.e04-stage-troops canvas')),summary:info(document.querySelector('.rc-c03-summary :is(canvas,img)')),card:info(document.querySelector('[data-vt-troop-card=\"18\"] :is(canvas,img)'))}}"""),flush=True)
   page.screenshot(path=str(out/"B03-combat-fallback-18.png"))
  check("B03 exact ID18 preview retains accepted slot",page.evaluate("__NL_TROOP_ROLL_QA__.slots('zhao').activeId")==pending2["result"])
  browser.close()
 srv.shutdown()
if __name__=="__main__":main()
