"""Capture real native city and hero on identical disposable saves for each direction."""
import functools,http.server,json,sys,threading,time,traceback,hashlib,os,subprocess,atexit,urllib.request
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[2]; WEB=Path(sys.argv[1]).resolve(); OUT=Path(sys.argv[2]).resolve();OUT.mkdir(parents=True,exist_ok=True)
sys.path.insert(0,str(ROOT/"qa"))
from nl_native_pve_a1_browser import STUB
server=http.server.ThreadingHTTPServer(("127.0.0.1",0),functools.partial(http.server.SimpleHTTPRequestHandler,directory=str(WEB)))
threading.Thread(target=server.serve_forever,daemon=True).start()
# Capture source-to-view evidence during the existing image journey, not an
# additional QA pass. Attribute values are observations, not action receipts.
presentation_views={}
def shot(page,path):
 page.evaluate("async()=>{await document.fonts.ready;await Promise.all([...document.images].filter(i=>i.getBoundingClientRect().width>0).map(i=>i.decode().catch(()=>null)));await new Promise(requestAnimationFrame);await new Promise(requestAnimationFrame)}")
 page.screenshot(path=str(path),timeout=30000)
 presentation_views[path.name]=page.evaluate("""()=>{
  const app=document.getElementById('app'),view=document.getElementById('view');
  const visible=e=>!!e.getClientRects().length&&getComputedStyle(e).visibility!=='hidden';
  const attributes={},components={},quality={};
  const roots=[view,document.querySelector('dialog[open]'),document.querySelector('#battle-mount'),document.querySelector('#d08-item-tooltip')].filter(Boolean);
  for(const e of new Set(roots.flatMap(r=>[r,...r.querySelectorAll('*')]).filter(visible))){
   for(const a of e.attributes){
    if(/^data-.*(?:action|route|tab|screen|component)/.test(a.name)){
     const key=a.name;attributes[key]??={};
     const value=a.value||'(empty)';attributes[key][value]=(attributes[key][value]||0)+1;
    }
   }
   const role=e.dataset.nlV3Role||e.dataset.rcComponent;
   if(role)components[role]=(components[role]||0)+1;
   if(e.matches('.nl-r4-gear-stage')){
    const key=e.dataset.qualitySystem+':'+e.dataset.quality;
    quality[key]??={count:0,tiers:[],colors:[],frameTokens:[]};quality[key].count++;
    for(const [k,v] of [['tiers',e.dataset.tier],['colors',e.style.getPropertyValue('--r4-q')],['frameTokens',e.dataset.frameToken]])if(!quality[key][k].includes(v))quality[key][k].push(v);
   }
  }
  return {route:app?.dataset.nlScreen||null,dialog:document.querySelector('dialog[open]')?.getAttribute('aria-label')||null,attributes,components,quality,visibleControls:roots.reduce((n,r)=>n+[...r.querySelectorAll('button,input,select,summary')].filter(visible).length,0)};
 }""")
def state(page):
 return page.evaluate("()=>{const g=__P2_QA__.getGame();return {version:g.version,silver:g.silver,grain:g.grain,iron:g.iron,roster:g.roster.slice(),heroLevels:Object.fromEntries(g.roster.map(id=>[id,g.hero[id]?.level]))}}")
def inspect(page,sel):
 return page.locator(sel).evaluate("e=>({box:e.getBoundingClientRect().toJSON(),overflow:getComputedStyle(e).overflow,scrollWidth:e.scrollWidth,clientWidth:e.clientWidth})")

def full_fixture(page):
 # Reuse canonical FULL_OPTIONS_V1 builder and audit, never reference module-local
 # catalogue globals from Playwright. Same disposable Save v5 API as qa/nl_full_options.py.
 page.wait_for_function("()=>typeof window.__NL_ITEM_QA__?.fullOptionsFixture==='function'&&!!window.__NL_CONTENT_C_QA__",timeout=60000)
 source=page.evaluate("""()=>{
   const q=__P2_QA__,f=__NL_ITEM_QA__.fullOptionsFixture();
   q.setGame(f.game);const troop=__NL_ITEM_QA__.fullOptionsTroops();q.setGame(troop.game);
   q.setGame(__NL_ITEM_QA__.fullOptionsArmyCaps());
   return {contract:f.contract,troopProfiles:Object.keys(troop.selected).length,eliteAssignments:troop.eliteAssignments};
 }""")
 audit=page.evaluate("(c)=>__NL_ITEM_QA__.fullOptionsAudit(c)",source["contract"])
 return {"contract":source["contract"],"audit":audit,"troopProfiles":source["troopProfiles"],"expectedEliteAssignments":source["eliteAssignments"],
         "wallet":page.evaluate("()=>{const g=__P2_QA__.getGame();return Object.fromEntries(['silver','grain','iron','gold','reserve','gems'].filter(k=>Object.hasOwn(g,k)).map(k=>[k,g[k]]))}")}
def leaf_readout(page, selector):
 # Text ranges detect truncated descendants missed by parent box measurements.
 return page.evaluate("""selector=>{
   const roots=[...document.querySelectorAll(selector)].filter(n=>n.getBoundingClientRect().width>0&&n.getBoundingClientRect().height>0);
   return roots.flatMap(root=>{
     const walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT),rows=[];
     for(let t=walker.nextNode();t;t=walker.nextNode()){
       if(!t.textContent.trim())continue;
       const e=t.parentElement,c=getComputedStyle(e);
       const closed=e.closest('details:not([open])');
       if(closed&&!e.closest('summary')?.isSameNode(closed.querySelector(':scope>summary')) )continue;
       if(c.display==='none'||c.visibility==='hidden')continue;
       const range=document.createRange();range.selectNodeContents(t);
       const rects=[...range.getClientRects()].filter(r=>r.width>0&&r.height>0);
       if(!rects.length)continue;
       let clip={left:0,top:0,right:innerWidth,bottom:innerHeight};
       for(let a=e;a;a=a.parentElement){const s=getComputedStyle(a),b=a.getBoundingClientRect();
         if(/hidden|clip|auto|scroll/.test(s.overflowX)){clip.left=Math.max(clip.left,b.left);clip.right=Math.min(clip.right,b.right)}
         if(/hidden|clip|auto|scroll/.test(s.overflowY)){clip.top=Math.max(clip.top,b.top);clip.bottom=Math.min(clip.bottom,b.bottom)}
       }
       const clipped=rects.some(r=>r.left<clip.left-1||r.right>clip.right+1||r.top<clip.top-1||r.bottom>clip.bottom+1);
       const covered=rects.some(r=>{const x=(r.left+r.right)/2,y=(r.top+r.bottom)/2;if(x<clip.left||x>clip.right||y<clip.top||y>clip.bottom)return false;const h=document.elementFromPoint(x,y);return h&&!e.contains(h)&&!h.contains(e)&&getComputedStyle(e).pointerEvents!=='none'});
       rows.push({text:t.textContent.trim(),clipped,covered,lines:rects.length});
     }
     return rows;
   })
 }""",selector)

def native_tip(page,row,key,target,tip_selector,required=(),keyboard=False):
 # Exercise actual native elements, not a synthetic controller page.
 record={};row.setdefault("nativeTooltip",{})[key]=record
 try:
  page.mouse.move(1275,715)
  target.hover(timeout=8000)
  tip=page.locator(tip_selector)
  tip.wait_for(state="visible",timeout=5000)
  if key=="resource":
   # Exercise the native HUD update while the pointer remains stationary.
   page.wait_for_timeout(1100)
   assert tip.is_visible(),"resource tooltip lost across native HUD update"
  text=tip.inner_text();rect=tip.bounding_box()
  record.update(text=text,rect=rect,target=target.get_attribute("aria-describedby"))
  assert rect and rect["x"]>=0 and rect["y"]>=0 and rect["x"]+rect["width"]<=1281 and rect["y"]+rect["height"]<=721,rect
  assert rect["width"]<=341,(key,"tooltip too wide",rect)
  record["leafText"]=leaf_readout(page,tip_selector)
  assert not any(x["clipped"] for x in record["leafText"]),(key,"tooltip text clipped")
  assert all(s in text for s in required),(key,required,text)
  assert record["target"] and tip.get_attribute("id") in record["target"],record
  shot(page,OUT/("professional-tooltip-"+key+".png"))
  page.keyboard.press("Escape")
  tip.wait_for(state="hidden",timeout=2000)
  page.wait_for_timeout(250)
  assert not tip.is_visible(),"tooltip returned under stationary pointer"
  page.mouse.move(1275,715);target.hover(timeout=8000)
  tip.wait_for(state="visible",timeout=5000)
  page.mouse.move(1275,715)
  tip.wait_for(state="hidden",timeout=2000)
  if keyboard:
   target.focus(timeout=3000)
   tip.wait_for(state="visible",timeout=5000)
   page.keyboard.press("Escape")
   tip.wait_for(state="hidden",timeout=2000)
   target.evaluate("e=>e.blur()")
  record.update(status="PASS",escape=True,rearm=True,keyboard=keyboard)
 except Exception as e:
  record.update(status="FAIL",error=str(e),trace=traceback.format_exc())
  try:shot(page,OUT/("professional-tooltip-"+key+"-diagnostic.png"))
  except Exception:pass
 finally:
  page.keyboard.press("Escape");page.mouse.move(1275,715)

def full_readout(page):
 return page.evaluate("""()=>{
  const nodes=[...document.querySelectorAll('.nlh-root[data-premium-system="hero"] .nlh-hero-stat,.nlh-root[data-premium-system="hero"] .nlh-hero-gear-slot')].filter(n=>n.getBoundingClientRect().width>0&&n.getBoundingClientRect().height>0);
  return nodes.map(n=>{
    const r=n.getBoundingClientRect();let clip={left:0,top:0,right:innerWidth,bottom:innerHeight};
    for(let a=n.parentElement;a;a=a.parentElement){const c=getComputedStyle(a),b=a.getBoundingClientRect();if(/hidden|clip|auto|scroll/.test(c.overflowX)){clip.left=Math.max(clip.left,b.left);clip.right=Math.min(clip.right,b.right)}if(/hidden|clip|auto|scroll/.test(c.overflowY)){clip.top=Math.max(clip.top,b.top);clip.bottom=Math.min(clip.bottom,b.bottom)}}
    return {kind:n.classList.contains('nlh-hero-stat')?'stat':'gear',key:n.dataset.heroStat||n.dataset.gearSlot||null,text:n.innerText,title:n.title,art:!!n.querySelector('img'),fullyInInitialViewport:r.width>0&&r.height>0&&r.left>=clip.left-1&&r.right<=clip.right+1&&r.top>=clip.top-1&&r.bottom<=clip.bottom+1,ownOverflow:n.scrollWidth>n.clientWidth+1||n.scrollHeight>n.clientHeight+1};
  });
 }""")

results={}
with sync_playwright() as p:
 for label in ["professional"]:
  browser=p.chromium.launch(headless=True,args=["--no-sandbox","--disable-dev-shm-usage"])
  row={};errs=[];bad=[]
  try:
   smoke=browser.new_page(viewport={"width":640,"height":420})
   try:
    smoke.set_content('<main id="professional-lab"><div id="view"><div id="stage"><button id="target" data-ui-tip="Native item">Item</button></div></div></main>')
    smoke.add_style_tag(path=str(ROOT/"tools/ui-studio/hybrid-native/ui-system.css"))
    smoke.add_script_tag(path=str(ROOT/"tools/ui-studio/hybrid-native/ui-system.js"))
    smoke.evaluate("""()=>{const h=document.querySelector('#professional-lab'),s=document.querySelector('#stage'),v=document.querySelector('#view');window.controller=NLUI.mount(h,s,v);const b=document.querySelector('#target');b.style.position='fixed';b.style.left='30px';b.style.top='20px';b.onclick=()=>controller.exclusive(async()=>{const x=b.cloneNode(true);b.replaceWith(x);},e=>{throw e})}""")
    smoke.locator("#target").hover()
    assert smoke.locator("#nl-ui-shared-tip").is_visible()
    smoke.locator("#target").click()
    smoke.wait_for_function("document.querySelector('#professional-lab').getAttribute('aria-busy')==='false'")
    smoke.wait_for_timeout(100)
    assert not smoke.locator("#nl-ui-shared-tip").is_visible(),"tooltip reappeared under stationary pointer"
    smoke.mouse.move(600,300);smoke.locator("#target").hover()
    assert smoke.locator("#nl-ui-shared-tip").is_visible(),"hover did not rearm"
    row["tooltipEscapeFocus"]=smoke.evaluate("document.activeElement.tagName")
    smoke.keyboard.press("Escape")
    assert not smoke.locator("#nl-ui-shared-tip").is_visible(),"Escape failed after native projection replaced focus"
    row["sharedTooltipRegression"]="PASS"
   except Exception as err:
    row['sharedTooltipRegression']='FAIL';row['sharedTooltipError']=str(err);row['sharedTooltipTrace']=traceback.format_exc()
    smoke.screenshot(path=str(OUT/'tooltip-diagnostic.png'))
   finally:
    smoke.close()
   ctx=browser.new_context(viewport={"width":1280,"height":720},record_video_dir=str(OUT),record_video_size={"width":1280,"height":720})
   page=ctx.new_page()
   page.on("pageerror",lambda e:errs.append(str(e)))
   page.on("response",lambda r:bad.append({"url":r.url,"status":r.status}) if r.status>=400 else None)
   page.on("requestfailed",lambda r:bad.append({"url":r.url,"failure":r.failure}) if "/nl-assets/" in r.url else None)
   page.add_init_script(STUB.replace("__NL_STORE__","{}").removeprefix("<script>").removesuffix("</script>"))
   # Same native journey, now through the actual streaming launcher. Block
   # all non-loopback requests without disabling required local asset reads.
   launcher=os.getenv("NL_WEB_LAUNCHER")
   external=[]
   if launcher:
    origin="http://127.0.0.1:18765"
    proc=subprocess.Popen([launcher,"--serve-only","--root",str(WEB),"--entry","professional.html"])
    atexit.register(lambda:proc.terminate() if proc.poll() is None else None)
    source=json.loads((WEB/"direction-receipt.json").read_text())
    for _ in range(150):
     if proc.poll() is not None:raise RuntimeError("launcher exited before readiness")
     try:
      with urllib.request.urlopen(origin+"/__ngoalong/health",timeout=1) as response:
       assert response.read().decode().strip()==source["candidateSha256"]
      break
     except (OSError,ValueError):time.sleep(.1)
    else:raise RuntimeError("launcher did not become ready")
    def local_only(route):
     u=route.request.url
     if u.startswith((origin+"/","blob:","data:")):route.continue_()
     else:external.append(u);route.abort()
    ctx.route("**/*",local_only)
    page.goto(origin+"/index.html",wait_until="domcontentloaded",timeout=180000)
    page.wait_for_function("()=>!!window.__P2_QA__?.getGame && !!window.__NL_BOOT_TIMING__?.readyMs",timeout=180000)
    row["offlineDelivery"]={"file":"index.html","mode":"STREAMING_LOCAL_LAUNCHER","sourceReceipt":source,"origin":origin,"offline":True,"offlineDefinition":"external network blocked; loopback allowed","externalAssetFiles":len(list((WEB/"nl-assets").glob("*")))}
    assert row["offlineDelivery"]["externalAssetFiles"]==4445,row["offlineDelivery"]
   else:
    offline_path=(WEB/"NGOALONG-ONE.html").resolve()
    offline_uri=offline_path.as_uri()
    def offline_request(req):
     u=req.url
     if not u.startswith(("blob:","data:")) and u!=offline_uri:external.append(u)
    page.on("request",offline_request)
    ctx.set_offline(True)
    page.goto(offline_uri,wait_until="domcontentloaded",timeout=180000)
    page.wait_for_function("()=>!!window.__P2_QA__?.getGame && !!window.__NL_BOOT_TIMING__?.readyMs",timeout=180000)
    row["offlineDelivery"]={"file":offline_path.name,"embedded":page.evaluate("()=>__NL_OFFLINE_COUNT__()"),"sourceReceipt":json.loads((WEB/"one-html-receipt.json").read_text()),"offline":True}
    assert row["offlineDelivery"]["embedded"]==4445,row["offlineDelivery"]
   # R9 source-gated tavern: use the real native quote and transaction, not a mock.
   row["r9Tavern"]=page.evaluate("""()=>{
     const q=__P2_QA__,api=__NL_MOBILE_RECRUIT__,base=structuredClone(q.getGame());
     const rows=api.routeRegistry().filter(r=>/chiêu mộ trong Tửu Quán/i.test(r.access||'')&&
       (r.source?.npcGate||r.source?.mapGate));
     const classified=rows.every(r=>r.source.method==='tavern');
     const pick=rows.find(r=>r.source.npcGate&&!base.roster.includes(r.id)&&!window.__NL_HERO_V2_ROUTE__?.tutorial(r.id));
     if(!pick)return {pass:false,classified,count:rows.length,reason:'NO_NON_TUTORIAL_NPC_TAVERN'};
     try{
       const g=structuredClone(base),id=pick.id,npc=pick.source.npcGate.npcId;
       g.silver=100000000;g.buildings.tavern=Math.max(1,g.buildings.tavern||0);
       g.nlClassicA.talkUsed=0;g.nlContentC.cleared={...g.nlContentC.cleared};delete g.nlContentC.cleared[npc];q.setGame(g);
       const beforeNpc=api.sourceQuote(id)?.ready===false;
       const done=structuredClone(q.getGame());done.nlContentC.cleared[npc]=true;done.nlClassicA.talkUsed=3;q.setGame(done);
       const quotaBlocked=api.sourceQuote(id)?.ready===false&&!api.sourceRecruit(id);
       const ready=structuredClone(q.getGame());ready.nlClassicA.talkUsed=0;q.setGame(ready);
       const quote=api.sourceQuote(id),before=structuredClone(q.getGame());
       const bought=quote?.ready===true&&api.sourceRecruit(id)===true,after=structuredClone(q.getGame());
       const duplicateBlocked=!api.sourceRecruit(id);
       const receipts=after.nlClassicA.recruitReceipts.filter(x=>x.id===id);
       const exact=bought&&after.roster.includes(id)&&after.silver===before.silver-quote.silver&&
         after.nlClassicA.talkUsed===before.nlClassicA.talkUsed+1&&receipts.length===1&&receipts[0].method==='tavern';
       return {pass:classified&&beforeNpc&&quotaBlocked&&exact&&duplicateBlocked,count:rows.length,classified,id,npc,beforeNpc,quotaBlocked,exact,duplicateBlocked};
     }finally{q.setGame(base);}
   }""")
   print("R9_TAVERN_GATE "+json.dumps(row["r9Tavern"],ensure_ascii=False),flush=True)
   assert row["r9Tavern"]["pass"],row["r9Tavern"]
   # R10: use actual quotes, common grant, and native skill consumer. Disposable QA Save only.
   row["r10Legendary"]=page.evaluate("""()=>{
     const q=__P2_QA__,api=__NL_MOBILE_RECRUIT__,c=__NL_CONTENT_C_QA__,base=structuredClone(q.getGame()),results=[];
     const ids=api.routeRegistry().map(r=>r.id).filter(id=>api.legendaryGate(base,id));
     try{
       for(const id of ids){
         q.setGame(structuredClone(base));const gate=api.legendaryGate(q.getGame(),id);
         const blocked=api.sourceQuote(id)?.ready===false&&!api.sourceRecruit(id);
         const next=structuredClone(base);next.cleared=Array.from({length:28},(_,i)=>i+1);
         next.silver=100000000;next.buildings.tavern=Math.max(1,next.buildings.tavern||0);next.nlClassicA.talkUsed=0;
         next.nlContentC.mobileCommanderLevel=gate.commander;next.towerFloor=20;next.nlContentC.extraFloor=gate.tower-20;
         for(const mid of gate.maps)for(const n of c.map(mid).npcs)next.nlContentC.cleared[n.id]=true;
         if(gate.voucherKey){next.nlContentC.mobileAvatarUnlocks={...(next.nlContentC.mobileAvatarUnlocks||{}),[gate.voucherKey]:true};
           const early=structuredClone(next);early.nlContentC.mobileCommanderLevel=10;
           if(api.settleVouchers(early).some(x=>x.heroId===id)||early.roster.includes(id))throw Error('Early voucher grant '+id);
         }
         q.setGame(next);const before=structuredClone(q.getGame()),quote=api.sourceQuote(id);
         const bought=quote?.ready===true&&api.sourceRecruit(id)===true,after=structuredClone(q.getGame());
         const receipts=after.nlClassicA.recruitReceipts.filter(x=>x.id===id);
         const unit=bought?c.p2Unit(id,'p',0,1):null,sourceSkill=bought?c.mobileHeroSkill(id):null,skill=unit?c.nativeSkill(unit):null;
         const descriptorValid=!!skill&&typeof skill.pattern==='string'&&typeof skill.kind==='string'&&Number.isFinite(skill.mult)&&skill.mult>=0;
         const duplicate=!api.sourceRecruit(id),exact=bought&&after.roster.includes(id)&&after.silver===before.silver-quote.silver&&receipts.length===1&&after.nlContentC.mobileHeroGrantFloors[id]>=6;
         const entitlement=!gate.voucherKey||after.nlContentC.mobileHeroVoucherClaims?.[gate.voucherKey]?.heroId===id;
         results.push({id,blocked,bought,duplicate,exact,entitlement,skill:skill?.tag||skill?.name||unit?.skill||null,pattern:skill?.pattern||null,coefficient:skill?.mult??null,nativeSkill:unit?.skill||null,sourceId:unit?.nlMobileHero?.sourceId||null,descriptorValid,sourceAdapter:!!sourceSkill});
         if(['wiki-mobile-hero-133','mobile-vng-hero-3973'].includes(id)&&bought){
           const fixture=structuredClone(after),lineup=[id,...fixture.roster.filter(x=>x!==id).slice(0,2)];
           fixture.slots=[...lineup,...Array(9-lineup.length).fill(null)];
           q.setGame(fixture);q.beginBattle(28,'campaign');const live=q.debugBattle();
           if(!live||live.replay||live.finished)throw Error('R13 actual battle not started '+id);
           live.next=Date.now()+999999;
           const actor=live.p.find(u=>u.id===id);if(!actor)throw Error('R13 actor missing '+id);
           actor.morale=100;
           const allies=live.p.filter(u=>u.hp>0),enemies=live.e.filter(u=>u.hp>0);
           allies.forEach((u,i)=>{u.hp=Math.max(1,Math.floor(u.maxHp*(.25+.15*i)));});
           const weak=enemies.slice().sort((a,b)=>a.hp-b.hp||a.slot-b.slot).at(-1);
           weak.hp=1;
           const minSlot=enemies.slice().sort((a,b)=>a.hp-b.hp||a.slot-b.slot)[0].slot;
           const before=live.events.length; c.perform(actor);const ev=live.events.at(-1);
           const heals=(ev?.hits||[]).filter(h=>h.heal&&h.team==='p'&&h.amount>0);
           const damage=(ev?.hits||[]).filter(h=>!h.heal&&h.team==='e'&&!h.mobileSourceReflected);
           const actual=id==='wiki-mobile-hero-133'?heals.length>=2:damage[0]?.slot===minSlot;
           results.at(-1).r13Battle={pass:!!actual&&live.events.length>before,mode:ev?.mode,heals:heals.map(h=>({slot:h.slot,amount:h.amount})),damage:damage.map(h=>({slot:h.slot,amount:h.amount})),morale:ev?.mobileSourceMoraleChanges||[],expectedEnemySlot:minSlot};
           q.closeBattle('city');
         }

       }
       return {pass:ids.length===8&&results.every(r=>r.blocked&&r.bought&&r.duplicate&&r.exact&&r.entitlement&&r.descriptorValid&&r.skill&&r.nativeSkill&&r.sourceId&&(!['wiki-mobile-hero-133','mobile-vng-hero-3973'].includes(r.id)||r.r13Battle?.pass)),rows:results};
     }finally{q.setGame(base);}
   }""")
   print("R10_LEGENDARY_NATIVE "+json.dumps(row["r10Legendary"],ensure_ascii=False),flush=True)
   assert row["r10Legendary"]["pass"],row["r10Legendary"]
   # R13: census every retained source quality, not just max-hero fixtures.
   census=page.evaluate("()=>__NL_CONTENT_C_QA__.r13SkillCensus()")
   (OUT/"R13-hero-skill-census.json").write_text(json.dumps(census,ensure_ascii=False))
   target=[x for x in census if x.get("sourceId") in ("3775","3973")]
   row["r13SkillCensus"]={"heroes":len({x["id"] for x in census}),"qualities":len(census),"fallback":sum(x["classification"]=="NATIVE_COMPATIBILITY" for x in census),"target":target}
   print("R13_HERO_CENSUS "+json.dumps(row["r13SkillCensus"],ensure_ascii=False),flush=True)
   assert len(target)>=5 and all(x["adapter"] for x in target),target
   hero_vfx=page.evaluate("rows=>__NL_ART_D2_QA__.heroSkillVfxCensus(rows)",census)
   (OUT/"hero-skill-vfx-census.json").write_text(json.dumps(hero_vfx,ensure_ascii=False))
   row["heroSkillVfxCensus"]=hero_vfx["summary"]
   print("HERO_SKILL_VFX_CENSUS "+json.dumps(hero_vfx["summary"],ensure_ascii=False),flush=True)
   assert hero_vfx["summary"]["heroes"]==374 and hero_vfx["summary"]["missingAssetRows"]==0,hero_vfx["summary"]

   elite=page.evaluate("()=>__NL_CONTENT_C_QA__.r14EliteCensus()")
   traits=page.evaluate("()=>__NL_CONTENT_C_QA__.r14TraitCensus()")
   (OUT/"R14-elite-skill-census.json").write_text(json.dumps(elite,ensure_ascii=False))
   (OUT/"R14-troop-trait-census.json").write_text(json.dumps(traits,ensure_ascii=False))
   focus=next(x for x in elite if x["id"]=="20" and x["pos"]==2)
   assert len(elite)==60 and all(r["plan"] for x in elite for r in x["ranks"]),len(elite)
   assert len(traits)==21,len(traits)
   assert [r["plan"]["shieldChance"] for r in focus["ranks"]]==[.25,.5,.75,1],focus
   assert focus["ranks"][-1]["plan"]["defenseStack"]==.04 and focus["ranks"][-1]["plan"]["defenseStackTurns"]==3,focus
   row["r14EliteCensus"]={"tracks":len(elite),"ranks":sum(len(x["ranks"]) for x in elite),"traits":len(traits),"coTran":focus}
   print("R14_ELITE_CENSUS "+json.dumps(row["r14EliteCensus"],ensure_ascii=False),flush=True)
   row["r14EliteNative"]=page.evaluate("""()=>{
     const q=__P2_QA__,c=__NL_CONTENT_C_QA__,base=structuredClone(q.getGame());
     try{
       const fixture=structuredClone(base);fixture.cleared=Array.from({length:28},(_,i)=>i+1);
       const id=fixture.roster[0];fixture.slots=[id,...Array(8).fill(null)];
       q.setGame(fixture);q.beginBattle(28,'campaign');const b=q.debugBattle();
       if(!b||b.finished||b.replay)throw Error('R14 native battle unavailable');
       b.next=Date.now()+999999;const a=b.p.find(u=>u.id===id);
       const track=c.r14EliteCensus().find(x=>x.id==='20'&&x.pos===2);
       a.nlMobileElite={id:'20',level:20,plans:[track.ranks.at(-1).plan]};
       a.morale=0;
       const before=b.events.length;c.perform(a);
       const events=b.events.slice(before);
       const start=events.find(e=>e.mobileSourceEliteOwnerTurnStart);
       const shield=a.effects.find(e=>e.kind==='mobile-source-one-hit-shield');
       const layers=a.effects.filter(e=>String(e.kind).includes('-def-stack-'));
       return {pass:!!start&&!!shield&&layers.length===1&&layers[0].mobileSourceValues?.['wiki-def']===.04&&layers[0].mobileSourceValues?.['wiki-tdef']===.04&&layers[0].mobileSourceValues?.['wiki-mdef']===.04,events:events.map(e=>({mode:e.mode,description:e.description})),shield:shield||null,layers};
     }finally{q.closeBattle('city');q.setGame(base);}
   }""")
   print("R14_ELITE_NATIVE "+json.dumps(row["r14EliteNative"],ensure_ascii=False),flush=True)
   assert row["r14EliteNative"]["pass"],row["r14EliteNative"]
   page.locator('.nav[data-tab="city"]:visible').first.click(timeout=15000)
   page.wait_for_function("()=>document.getElementById('app')?.dataset.nlScreen==='city' && document.querySelectorAll('.city-visual [data-e04-hotspot]').length===11",timeout=30000)
   page.locator('[data-nl-v3-role="city"]:visible').wait_for(timeout=15000)
   row["freshState"]=state(page)
   city_plate_geometry="""()=>{const e=document.querySelector('.city-visual');return {mode:e.dataset.nlResetCity,image:getComputedStyle(e).backgroundImage,size:getComputedStyle(e).backgroundSize,box:e.getBoundingClientRect().toJSON(),separateWings:e.querySelectorAll(':scope>.nl-city-outskirts').length}}"""
   page.wait_for_function("()=>document.querySelector('.city-visual')?.dataset.nlResetCity==='camera-cover'",timeout=12000)
   row["freshCityPanorama"]=page.evaluate(city_plate_geometry)
   assert row["freshCityPanorama"]["mode"]=="camera-cover" and "5ae8fd7960b71c14cd9920250248df328348da9140c2e55dc22789aa3de448dc" in row["freshCityPanorama"]["image"] and row["freshCityPanorama"]["size"]=="cover" and row["freshCityPanorama"]["separateWings"]==0,row["freshCityPanorama"]
   shot(page,OUT/"professional-fresh-city.png")
   row["freshCity"]= {"route":page.locator("#app").get_attribute("data-nl-screen"),"map":inspect(page,".city-visual"),"hotspots":page.locator(".city-visual [data-e04-hotspot]").count(),"hitTargets":page.evaluate("""()=>[...document.querySelectorAll('.city-visual [data-e04-hotspot]')].map(n=>{const r=n.getBoundingClientRect(),hit=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return {id:n.dataset.focusBuilding,clickable:hit?.closest('[data-focus-building]')===n}})""")}
   assert row["freshCity"]["route"]=="city" and row["freshCity"]["hotspots"]==11 and all(x["clickable"] for x in row["freshCity"]["hitTargets"]),row["freshCity"]
   page.locator('.nav[data-tab="heroes"]:visible').first.click(timeout=15000)
   page.locator('.nlh-root[data-premium-system="hero"]:visible').first.wait_for(timeout=15000)
   shot(page,OUT/"professional-fresh-hero.png")
   row["freshGear"] = page.evaluate("""()=>[...document.querySelectorAll('.nlh-hero-gear-slot')].filter(e=>e.getClientRects().length).map(e=>({slot:e.dataset.gearSlot,empty:!!e.querySelector('.nlh-hero-gear-mark'),disabled:e.disabled,name:e.getAttribute('aria-label')}))""")
   # Reuse the native route capture; check actual visible action geometry, not just node presence.
   quest_geometry = """()=>[...document.querySelectorAll('.rc-v3-quest-task')].map(t=>{
    const card=t.getBoundingClientRect(),lane=t.closest('.rc-v3-quest-lane-tasks').getBoundingClientRect();
    const buttons=[...t.querySelectorAll('.feature-footer button')].map(b=>{
     const r=b.getBoundingClientRect();return {label:b.textContent.trim(),disabled:b.disabled,box:r.toJSON(),inside:r.width>0&&r.height>=28&&r.top>=Math.max(card.top,lane.top)-1&&r.bottom<=Math.min(card.bottom,lane.bottom)+1&&r.left>=card.left-1&&r.right<=card.right+1};
    });return {id:t.dataset.rcQuestTask,buttons};
   })"""
   page.locator('#rc-bottom-dock .nav[data-tab="quests"]:visible').first.click(timeout=15000)
   page.wait_for_function("()=>document.querySelectorAll('.rc-v3-quest-task [data-claim]').length===6 && !!document.querySelector('.nl-commercial-quest-go')",timeout=12000)
   shot(page,OUT/"professional-fresh-quests.png")
   row["freshQuestGeometry"]=page.evaluate(quest_geometry)
   assert len(row["freshQuestGeometry"])==6 and all(t["buttons"] and all(b["inside"] for b in t["buttons"]) for t in row["freshQuestGeometry"]),row["freshQuestGeometry"]
   def world_map_geometry():
    return page.evaluate("""()=>{const root=document.querySelector('.rc-v3-world-atlas'),map=root.querySelector('.cl-map'),deck=root.querySelector('.rc-v3-world-command-deck'),box=e=>e.getBoundingClientRect().toJSON();return {map:box(map),root:box(root),deck:box(deck),popup:root.dataset.nlWorldPopup,markers:[...map.querySelectorAll('[data-cl-node]')].map(n=>{const r=box(n),hit=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return {id:n.dataset.clNode,asset:n.dataset.f03Asset,box:r,hit:n.contains(hit),label:n.querySelector('strong')?.textContent||''}})}}""")
   def world_map_acceptance(prefix):
    page.locator('[data-nl-v3-role="world-atlas"]:visible').wait_for(timeout=15000)
    page.wait_for_function("()=>document.querySelector('.cl-map')?.dataset.f03ExactAssets==='1'",timeout=12000)
    base=world_map_geometry()
    base["landscape"]=page.locator(".cl-map").evaluate("""e=>{const c=getComputedStyle(e),native=c.getPropertyValue('--rc-v3-world-art').trim(),image=c.backgroundImage;return {nativeSource:!!native&&native!=='none',usesNativeMap:image!=='none'&&!image.includes('reset-region.webp'),sourceToken:native.slice(0,160),computed:image.slice(0,160)}}""")
    assert base["landscape"]["nativeSource"] and base["landscape"]["usesNativeMap"],base["landscape"]
    shot(page,OUT/("professional-"+prefix+"-world.png"))
    assert base["popup"]=="0" and base["map"]["width"]>=1100 and base["map"]["height"]>=450 and len(base["markers"])==10 and all(x["hit"] and x["asset"] and x["label"] for x in base["markers"]),base
    result={"closed":base,"panes":{}}
    page.locator('.cl-map [data-cl-node="outpost"]').click(timeout=10000)
    page.locator('[data-rc-world-panel="march"]:visible').wait_for(timeout=12000)
    opened=world_map_geometry()
    assert opened["popup"]=="1" and opened["map"]==base["map"] and page.locator('.cl-map [data-cl-node="outpost"].selected').count()==1,opened
    result["location"]={"id":"outpost","mapUnchanged":True,"nativePanel":True,"actions":page.locator('[data-rc-world-panel="march"] button').count()}
    shot(page,OUT/("professional-"+prefix+"-world-location.png"))
    page.locator('[data-nl-world-close]:visible').click(timeout=8000)
    page.wait_for_function("()=>document.querySelector('.rc-v3-world-atlas')?.dataset.nlWorldPopup==='0'",timeout=8000)
    for key in ("march","commanders","field"):
     page.locator('[data-rc-world-pane="'+key+'"]').click(timeout=8000)
     pane=page.locator('[data-rc-world-panel="'+key+'"]:visible')
     pane.wait_for(timeout=10000)
     g=world_map_geometry()
     assert g["map"]==base["map"] and g["popup"]=="1",g
     result["panes"][key]={"mapUnchanged":True,"controls":pane.locator('button,select').count()}
     shot(page,OUT/("professional-"+prefix+"-world-"+key+".png"))
     page.keyboard.press("Escape")
     page.wait_for_function("()=>document.querySelector('.rc-v3-world-atlas')?.dataset.nlWorldPopup==='0'",timeout=8000)
     assert world_map_geometry()["map"]==base["map"]
    return result
   row["freshQuestNavigation"]=[]
   for task_id,dest in (("upgrade","city"),("research","tech"),("train","heroes"),("enlist","barracks"),("battle","campaign"),("patrol","world")):
    task=page.locator('.rc-v3-quest-task[data-rc-quest-task="'+task_id+'"]')
    assert task.locator('[data-claim]').is_disabled(),task_id
    task.locator('.nl-commercial-quest-go').click(timeout=10000)
    page.wait_for_function("r=>document.getElementById('app')?.dataset.nlScreen===r",arg=dest,timeout=12000)
    row["freshQuestNavigation"].append({"task":task_id,"route":dest,"claimDisabled":True})
    if dest=="world":row["freshWorldMapFirst"]=world_map_acceptance("fresh")
    page.locator('#rc-bottom-dock .nav[data-tab="quests"]:visible').first.click(timeout=10000)
    page.wait_for_function("()=>document.getElementById('app')?.dataset.nlScreen==='quests' && document.querySelectorAll('.nl-commercial-quest-go').length===6",timeout=12000)
   page.locator('.nav[data-tab="city"]:visible').first.click(timeout=15000)
   row["fullFixture"]=full_fixture(page)
   assert row["fullFixture"]["audit"]["valid"],row["fullFixture"]["audit"]
   print("FULL_OPTIONS_FIXTURE "+json.dumps(row["fullFixture"]["audit"],ensure_ascii=False),flush=True)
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
   native_tip(page,row,"city-building",page.locator('.city-visual [data-e04-hotspot]:visible').first,"#nl-war-ui-tooltip",())
   native_tip(page,row,"resource",page.locator('#app>.topbar .res:visible').first,"#nl-war-ui-tooltip",("Hiện có",),True)
   map_box=page.locator(".city-visual").bounding_box()
   assert map_box["width"]>=1100,map_box
   row["cityMapFirst"]={"map":map_box,"popups":{}}
   row["cityPanorama"]=page.evaluate(city_plate_geometry)
   assert row["cityPanorama"]["mode"]=="camera-cover" and "5ae8fd7960b71c14cd9920250248df328348da9140c2e55dc22789aa3de448dc" in row["cityPanorama"]["image"] and row["cityPanorama"]["size"]=="cover" and row["cityPanorama"]["separateWings"]==0,row["cityPanorama"]
   for key,role in (("command","city-command"),("treasury","treasury")):
    panel=page.locator('[data-nl-v3-role="'+role+'"]')
    toggle=page.locator('[data-nl-city-popup-toggle="'+key+'"]')
    assert not panel.is_visible(),key
    toggle.click(timeout=8000);panel.wait_for(state="visible",timeout=8000)
    assert toggle.get_attribute("aria-expanded")=="true" and page.locator(".city-visual").bounding_box()==map_box,key
    row["cityMapFirst"]["popups"][key]={"box":panel.bounding_box(),"mapUnchanged":True,"leafText":leaf_readout(page,'[data-nl-v3-role="'+role+'"]')}
    shot(page,OUT/("professional-city-popup-"+key+".png"))
    assert panel.is_visible() and toggle.get_attribute("aria-expanded")=="true",("popup lost after capture",key)
    if key=="command":
     toggle.click(timeout=8000);panel.wait_for(state="hidden",timeout=8000)
   row["cityLeafText"]=leaf_readout(page,'[data-nl-v3-role=treasury]')
   more=page.locator('.nlux-city-income-more>summary:visible').first
   more.wait_for(state="visible",timeout=8000)
   more.click(timeout=8000)
   page.locator('.nlux-city-income-more[open]').wait_for(state="visible",timeout=8000)
   page.locator('[data-nl-v3-role=treasury]').evaluate("e=>e.scrollTop=e.scrollHeight")
   shot(page,OUT/"professional-city-income-detail.png")
   assert page.locator('.nlux-city-income-more[open]').is_visible()
   row["cityExpandedLeafText"]=leaf_readout(page,'[data-nl-v3-role=treasury]')
   more.click(timeout=8000)
   page.locator('.nlux-city-income-more[open]').wait_for(state="hidden",timeout=8000)
   page.locator('[data-nl-v3-role=treasury]').evaluate("e=>e.scrollTop=0")
   page.locator('[data-nl-city-popup-toggle="treasury"]').click(timeout=8000)
   page.locator('[data-nl-v3-role=treasury]').wait_for(state="hidden",timeout=8000)
   assert page.locator('[data-nl-city-popup-toggle="treasury"]').get_attribute("aria-expanded")=="false"
   assert page.locator(".city-visual").bounding_box()==map_box
   row["cityMapFirst"]["treasuryClosure"]={"detailsOpened":True,"detailsClosed":True,"popupClosed":True,"mapUnchanged":True}
   page.locator('.city-visual [data-focus-building="palace"]').click(timeout=8000)
   detail=page.locator('[data-nl-v3-role="city-building-popup"]')
   detail.wait_for(state="visible",timeout=12000)
   context_map=page.locator(".city-visual").bounding_box()
   assert context_map["width"]>=map_box["width"]-2,context_map
   row["cityMapFirst"]["building"]={"map":context_map,"popup":detail.bounding_box(),"nativeAction":True}
   shot(page,OUT/"professional-city-popup-building.png")
   detail.locator('.rc-v3-building-back:visible').first.click(timeout=8000)
   page.wait_for_function("()=>document.getElementById('app')?.dataset.nluxCityMode==='map'",timeout=12000)
   assert page.locator(".city-visual").bounding_box()["width"]>=map_box["width"]-2
   page.locator('.nav[data-tab="heroes"]:visible').first.click(timeout=15000)
   hero=page.locator('.nlh-root[data-premium-system="hero"]:visible');hero.wait_for(timeout=30000)
   hero.locator('.rc-v3-hero-artwell .nlh-hero-art img.nlh-character:visible').first.wait_for(timeout=30000)
   page.wait_for_function("()=>[...document.querySelectorAll('.rc-v3-hero-artwell .nlh-hero-art img.nlh-character')].some(i=>i.complete&&i.naturalWidth>0)",timeout=30000)
   page.locator('[data-nl-v3-role="hero"]:visible').wait_for(timeout=15000)
   row["hero"]={"id":hero.get_attribute("data-hero-id"),"picker":inspect(page,".nlux-b03-picker summary"),"stage":inspect(page,".rc-v3-hero-artwell"),"detail":inspect(page,".rc-v3-hero-infowell"),"toolbar":inspect(page,".rc-v3-system-dock"),"controls":hero.locator("button").count(),
    "visibleActions":page.evaluate("""()=>[...document.querySelectorAll('.nlh-hero-actions button')].map(n=>{const r=n.getBoundingClientRect(),h=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return {text:n.textContent.trim(),enabled:!n.disabled,visible:r.width>0&&r.height>0,hit:n.contains(h)}})"""),
    "computed":page.evaluate("""()=>{let e=document.querySelector('.nlh-root[data-nlux-rebuild=heroes-r2]');let m=e.querySelector('.rc-v3-hero-main');return {background:getComputedStyle(e).backgroundColor,columns:getComputedStyle(m).gridTemplateColumns,dock:getComputedStyle(e.querySelector('.rc-v3-system-dock')).gridArea}}""")}
   shot(page,OUT/(label+"-hero.png"))
   row["fullHeroReadout"]=full_readout(page)
   row["enhancementLabels"]=page.evaluate("""()=>{
    const root=document.querySelector('.nlh-root[data-premium-system="hero"]:not(.nl-pane-hidden)'),id=root?.querySelector('[data-nlh-hero-summary]')?.dataset.nlhHeroSummary||root?.dataset.heroId,g=__P2_QA__.getGame(),gear=g.gear[id]||{};
    return [...root.querySelectorAll('.nlh-hero-gear-slot[data-gear-slot]')].map(e=>{
      const k=e.dataset.gearSlot,uid=k==='banner'?(gear.artifact??gear.banner):gear[k],item=g.items.find(x=>String(x.uid)===String(uid)),expected=item?Math.max(0,item.lv-1):null,text=e.querySelector('em')?.textContent||'';
      return {key:k,expected,text,match:expected!==null&&text.startsWith('+'+expected+' ·'),quality:e.dataset.e04Quality||null,band:e.dataset.e04EnhanceBand||null,art:!!e.querySelector('img'),accessibleName:e.getAttribute('aria-label')};
    })
   }""")
   row["topbarLeafText"]=leaf_readout(page,'.topbar .res')
   row["imperialComposition"]=page.evaluate("""()=>{
    const o=document.querySelector('[data-nl-imperial-layout="1"]'),a=document.querySelector('[data-nl-v3-role=portrait-stage]'),roles=['summary','readout-grid','gear','skill','actions'];
    const sections=roles.map(role=>{const e=role==='actions'?o?.closest('.nlh-detail')?.querySelector('[data-nl-v3-role=actions]'):o?.querySelector(':scope > [data-nl-v3-role="'+role+'"]'),b=e?.getBoundingClientRect();return {role,rect:b?{top:b.top,bottom:b.bottom,height:b.height}:null}});
    const gear=[...o?.querySelectorAll('[data-nl-v3-role=gear-slot]')||[]].map(e=>({slot:e.dataset.gearSlot,height:e.clientHeight,scrollHeight:e.scrollHeight}));
    return {flow:o?getComputedStyle(o).display:null,sections,gear,adjacent:sections.slice(1).map((s,i)=>({a:sections[i].role,b:s.role,gap:s.rect&&sections[i].rect?s.rect.top-sections[i].rect.bottom:null})),portraitBackdrop:a?getComputedStyle(a,'::before').backgroundImage:null,skillArt:o?.querySelector('[data-nl-imperial-skill-art]')?.dataset.nlImperialSkillArt||null}
   }""")
   row["heroLeafText"]=leaf_readout(page,'[data-nl-v3-role=summary],[data-nl-v3-role=stats],[data-nl-v3-role=gear],[data-nl-v3-role=skill]')
   # Preserve screenshots even if a long-value row needs scrolling.
   hero.locator('.nlh-hero-gear-grid').scroll_into_view_if_needed()
   shot(page,OUT/(label+"-hero-loadout.png"))
   row["scrolledHeroReadout"]=full_readout(page)
   row["equipmentNames"]=hero.locator('.nlh-hero-gear-slot[data-e04-owned="1"]>b').evaluate_all("""nodes=>nodes.map(e=>{const r=e.getBoundingClientRect(),range=document.createRange();range.selectNodeContents(e);const rects=[...range.getClientRects()];return {name:e.textContent,visible:r.width>1&&r.height>1&&getComputedStyle(e).clipPath==='none',fits:rects.length>0&&rects.every(t=>t.left>=r.left-1&&t.right<=r.right+1&&t.top>=r.top-1&&t.bottom<=r.bottom+1)}})""")
   assert len(row["equipmentNames"])==7 and all(x["visible"] and x["fits"] for x in row["equipmentNames"]),row["equipmentNames"]
   row["scrolledHeroLeafText"]=leaf_readout(page,'[data-nl-v3-role=summary],[data-nl-v3-role=stats],[data-nl-v3-role=gear],[data-nl-v3-role=skill]')
   slot=hero.locator('.nlh-hero-gear-slot:visible').first
   native_tip(page,row,"hero-gear",slot,"#d08-item-tooltip",(slot.locator('b').text_content(),"+424"),True)
   stat=hero.locator('.nlh-hero-stat:visible').first
   native_tip(page,row,"hero-stat",stat,"#nl-war-ui-tooltip",(stat.locator('b').inner_text(),"Giá trị hiện tại"),True)
   entry=hero.locator('.rc-b05-entry:visible').first
   entry.scroll_into_view_if_needed()
   row["skillHierarchy"]=entry.evaluate("""e=>{const o=e.closest('.nlh-hero-overview'),s=e.closest('.nlh-overview-skill'),g=o.querySelector('.nlh-hero-gear-preview'),r=o.querySelector('.nlux-hero-readout'),m=e.querySelector('.rc-skill-effect');return {name:e.querySelector('b')?.textContent,icon:!!e.querySelector('[data-nl-imperial-skill-art]'),facts:[...e.querySelectorAll('.nl-skill-fact')].map(x=>x.textContent),mechanics:m?.textContent||'',mechanicsDisclosed:m?getComputedStyle(m).clipPath!=='none':true,skillBeforeStats:!!(s.compareDocumentPosition(r)&Node.DOCUMENT_POSITION_FOLLOWING),skillBeforeGear:!!(s.compareDocumentPosition(g)&Node.DOCUMENT_POSITION_FOLLOWING),trainingCollapsed:!o.querySelector('.nl-skill-training-disclosure')?.open}}""")
   assert row["skillHierarchy"]["facts"] and row["skillHierarchy"]["mechanicsDisclosed"] and row["skillHierarchy"]["skillBeforeStats"] and row["skillHierarchy"]["skillBeforeGear"] and row["skillHierarchy"]["trainingCollapsed"],row["skillHierarchy"]
   shot(page,OUT/"professional-hero-skill-hierarchy.png")
   native_tip(page,row,"hero-skill",entry,"#nl-war-ui-tooltip",(entry.locator('b').first.inner_text(),))
   page.locator('.nlh-main-body[data-nlh-system-body="hero"]').evaluate("e=>e.scrollTop=0")
   # Existing B05 dialog: actual native action, exact descriptor, Escape/focus return.
   opener=hero.locator('[data-nlh-action="skillDetail"]:visible').first
   skill_name=entry.locator('b').first.inner_text()
   opener.click()
   dlg=page.locator('#rc-b05-dialog[open]')
   dlg.wait_for(timeout=8000)
   row["nativeWindow"]={"name":dlg.locator('h2').inner_text(),"description":dlg.locator('.rc-b05-description').inner_text(),"focusInside":dlg.evaluate("e=>e.contains(document.activeElement)"),"box":dlg.bounding_box(),"animation":dlg.evaluate("e=>getComputedStyle(e).animationName")}
   assert row["nativeWindow"]["name"]==skill_name and row["nativeWindow"]["description"] and row["nativeWindow"]["focusInside"]
   shot(page,OUT/"professional-native-skill-window.png")
   dlg.locator('.rc-b05-main summary').click()
   shot(page,OUT/"professional-native-skill-window-expanded.png")
   page.keyboard.press("Escape");dlg.wait_for(state="detached",timeout=5000)
   row["nativeWindow"]["focusReturned"]=opener.evaluate("e=>document.activeElement===e")
   assert row["nativeWindow"]["focusReturned"],row["nativeWindow"]
   row["nativeWindow"]["status"]="PASS"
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
   page.wait_for_timeout(750)
   page.locator('.nav[data-tab="equipment"]:visible').first.click()
   gear=page.locator('#view .nli-panel[data-d09-armory]:visible').first
   gear.wait_for(timeout=30000)
   gear.locator('[data-nli-shop="0"]').click()
   owned=gear.locator('.d09-tile[data-d09-select^="uid:"]:visible').first
   owned.wait_for(timeout=15000)
   owned_key=owned.get_attribute("data-d09-select")
   owned.click()
   page.wait_for_function("""key=>!!document.querySelector('.d09-tile[data-d09-selected="1"][data-d09-select="'+key+'"]')""",arg=owned_key)
   page.mouse.move(1270,690)
   row["ownedInventory"]={"tiles":gear.locator(".d09-tile").count(),"selected":owned_key,"detail":gear.locator(".d09-inspector").inner_text()}
   shot(page,OUT/"professional-equipment-owned.png")
   row["r15Hierarchy"]=page.evaluate("""()=>{
     const p=[...document.querySelectorAll('.nli-panel[data-d09-armory]')].find(e=>e.getClientRects().length);
     const tiles=[...p.querySelectorAll('.d09-tile[data-e04-quality]')];
     const labels=tiles.map(t=>t.querySelector('.d09-tile-name')).filter(Boolean);
     const selected=p.querySelector('.d09-tile[data-d09-selected="1"]');
     return {tiles:tiles.length,qualityMarked:tiles.filter(t=>t.dataset.nlSemanticQuality==='1').length,visibleNames:labels.filter(n=>n.getBoundingClientRect().width>2&&getComputedStyle(n).clipPath==='none').length,labels:labels.length,selected:selected?.dataset.d09Select,qualityColor:selected&&getComputedStyle(selected).getPropertyValue('--e04-quality-color'),actions:[...p.querySelectorAll('button[data-nl-semantic-action]')].map(b=>({text:b.textContent.trim(),role:b.dataset.nlSemanticAction,disabled:b.disabled})).slice(0,20)};
   }""")
   print("R15_UI_HIERARCHY "+json.dumps(row["r15Hierarchy"],ensure_ascii=False),flush=True)
   row["r16CommercialEquipment"]=page.evaluate("""()=>{
     const p=[...document.querySelectorAll('.nli-panel[data-d09-armory]')].find(e=>e.getClientRects().length);
     const tiles=[...p.querySelectorAll('.d09-tile[data-e04-quality]')];
     const card=p.querySelector('.d09-inspector .nli-gear[data-d09-selected="1"]');
     const open=card?.querySelector(':scope>.e04-item-open');
     return {tiles:tiles.length,qualityLabels:tiles.filter(t=>t.querySelector('.nl-commercial-quality')?.textContent).length,ownerMarkers:tiles.filter(t=>t.dataset.nlCommercialOwner).length,meta:card?.querySelector('.nl-commercial-item-meta')?.innerText,actionPosition:open?getComputedStyle(open).position:null,statHeading:card?.querySelector('.d09-stat-sheet h4')?.innerText};
   }""")
   print("R16_COMMERCIAL_EQUIPMENT "+json.dumps(row["r16CommercialEquipment"],ensure_ascii=False),flush=True)
   row["visualEquipment"]=page.evaluate("""()=>{
    const p=[...document.querySelectorAll('.nli-panel[data-d09-armory]')].find(e=>e.getClientRects().length);
    const tiles=[...p.querySelectorAll('.d09-tile')],stats=[...p.querySelectorAll('.d09-inspector [data-nl-stat-key]')];
    return {tiles:tiles.length,iconTiles:tiles.filter(t=>t.querySelector('.nl-gear-sem svg')).length,stats:stats.length,statIcons:stats.filter(t=>t.querySelector('svg')).length,actions:p.querySelectorAll('button>.nl-sem-icon').length};
   }""")
   print("VISUAL_EQUIPMENT "+json.dumps(row["visualEquipment"],ensure_ascii=False),flush=True)
   assert row["visualEquipment"]["tiles"]==row["visualEquipment"]["iconTiles"] and row["visualEquipment"]["stats"]==row["visualEquipment"]["statIcons"],row["visualEquipment"]

   assert row["r16CommercialEquipment"]["actionPosition"]=="static",row["r16CommercialEquipment"]
   assert row["r16CommercialEquipment"]["tiles"]==row["r16CommercialEquipment"]["qualityLabels"]==row["r16CommercialEquipment"]["ownerMarkers"] and row["r16CommercialEquipment"]["meta"],row["r16CommercialEquipment"]


   row["r4Restoration"]=page.evaluate("""()=>{
     const p=[...document.querySelectorAll('.nli-panel[data-d09-armory]')].find(e=>e.getClientRects().length);
     const tiles=[...p.querySelectorAll('.d09-tile')],selected=p.querySelector('.d09-tile[data-d09-selected="1"]'),stage=selected?.querySelector('.nl-r4-gear-stage');
     const family=getComputedStyle(document.documentElement).getPropertyValue('--ui-display');
     return {tiles:tiles.length,frames:tiles.filter(e=>e.querySelector('.nl-r4-frame')).length,selectedTier:stage?.dataset.tier,selectedBand:stage?.dataset.band,selectedCanvas:stage?.querySelector('canvas')?.width||0,visibleRoster:!!p.querySelector('.d09-roster')?.getClientRects().length,displayFamily:family,loadedFonts:[...document.fonts].filter(f=>f.status==='loaded').map(f=>f.family)};
   }""")
   assert row["r4Restoration"]["frames"]==row["r4Restoration"]["tiles"] and row["r4Restoration"]["selectedCanvas"]>1,row["r4Restoration"]
   row["inventoryLeafText"]=leaf_readout(page,'.d09-inspector .nli-gear[data-d09-selected="1"]')
   # Select a DIFFERENT real item; verify native selection and the existing
   # audio engine's cue counter, then check mute without granting/spending.
   audio_before=page.evaluate("()=>({settings:__NL_AUDIO_QA__.settings(),count:__NL_AUDIO_QA__.uiSelectionCues()})")
   page.evaluate("()=>__NL_AUDIO_QA__.update({muted:false,effects:.18,music:false})")
   different=gear.locator('.d09-tile[data-d09-select^="uid:"]:not([data-d09-selected="1"]):visible').first
   different_key=different.get_attribute("data-d09-select")
   different.click()
   picked=gear.locator('.d09-tile[data-d09-selected="1"]:visible').first
   page.wait_for_function("""key=>[...document.querySelectorAll('.d09-tile[data-d09-selected="1"]')].some(e=>e.dataset.d09Select===key&&e.getClientRects().length)""",arg=different_key)
   row["nativeSelectionFeedback"]={"key":picked.get_attribute("data-d09-select"),"marker":picked.get_attribute("data-nl-selection-feedback"),"audio":page.evaluate("()=>({count:__NL_AUDIO_QA__.uiSelectionCues(),context:__NL_AUDIO_QA__.contextState()})")}
   shot(page,OUT/"professional-native-selection.png")
   assert row["nativeSelectionFeedback"]["key"]==different_key and row["nativeSelectionFeedback"]["marker"]=="committed-selection"
   assert row["nativeSelectionFeedback"]["audio"]["count"]==audio_before["count"]+1,row["nativeSelectionFeedback"]
   page.evaluate("()=>__NL_AUDIO_QA__.update({muted:true})")
   gear.locator('.d09-tile[data-d09-select="'+owned_key+'"]:visible').first.click()
   row["nativeSelectionFeedback"]["mutedCount"]=page.evaluate("()=>__NL_AUDIO_QA__.uiSelectionCues()")
   assert row["nativeSelectionFeedback"]["mutedCount"]==row["nativeSelectionFeedback"]["audio"]["count"]
   page.evaluate("s=>__NL_AUDIO_QA__.update(s)",audio_before["settings"])
   row["nativeSelectionFeedback"]["status"]="PASS"
   native_tip(page,row,"inventory-item",gear.locator('.d09-tile[data-d09-selected="1"]:visible').first,"#d08-item-tooltip",("Cường hóa",),True)
   inspector=gear.locator('.d09-inspector')
   inspector.evaluate("e=>e.scrollTop=e.scrollHeight")
   shot(page,OUT/"professional-equipment-owned-actions.png")
   row["inventoryScrolledLeafText"]=leaf_readout(page,'.d09-inspector .nli-gear[data-d09-selected="1"]')
   inspector.evaluate("e=>e.scrollTop=0")
   # One actual native forge opening in the existing journey; a max-item
   # fixture must expose the real disabled action, not a fabricated success.
   forge=gear.locator('.d09-inspector .nli-gear[data-d09-selected="1"]>.e04-item-open')
   forge.click(timeout=10000)
   dialog=page.locator('dialog[data-d09-forge]:visible')
   dialog.wait_for(timeout=10000)
   page.wait_for_function("()=>!!document.querySelector('dialog[data-d09-forge] .e04-item-visual .nl-r4-gear-stage[data-frame-token]')",timeout=10000)
   row["nativeForgeWindow"]=dialog.evaluate("""e=>{const stage=e.querySelector('.e04-item-visual .nl-r4-gear-stage'),button=e.querySelector('[data-nli-action="reinforce"]');return {quality:e.dataset.e04Quality,qualitySystem:e.dataset.e04QualitySystem,level:e.dataset.e04Level,cap:e.dataset.e04Cap,frame:stage?.dataset.frameToken,reinforceDisabled:button?.disabled??null,settled:!!e.dataset.e04ItemSettled}}""")
   assert row["nativeForgeWindow"]["frame"]=="--nl-r4-frame-"+row["nativeForgeWindow"]["qualitySystem"]+"-"+row["nativeForgeWindow"]["quality"],row["nativeForgeWindow"]
   shot(page,OUT/"professional-forge-max-locked.png")
   dialog.locator('.e04-item-close').click()
   dialog.wait_for(state="hidden",timeout=5000)
   # Exercise an actual paid native reinforcement on a disposable clone,
   # not on the player's save. Lower only the selected item's fixture level
   # by one, then restore the original full-options save after the receipt.
   snapshot=page.evaluate("()=>JSON.stringify(__P2_QA__.getGame())")
   probe={"status":"OPEN","classification":"QA_ONLY_DISPOSABLE_NATIVE_TRANSACTION"}
   row["nativeForgeReceipt"]=probe
   try:
    uid=owned_key.removeprefix("uid:")
    level=int(row["nativeForgeWindow"]["cap"])
    if level<=1:raise ValueError("No eligible enhancement level")
    page.evaluate("""({uid,level})=>{const q=__P2_QA__,g=JSON.parse(JSON.stringify(q.getGame())),item=g.items.find(i=>String(i.uid)===uid);if(!item)throw Error('missing selected item');item.lv=level-1;q.setGame(g)}""",{"uid":uid,"level":level})
    gear.locator('[data-nli-shop="0"]').click()
    gear.locator('.d09-tile[data-d09-select="'+owned_key+'"]:visible').first.click()
    gear.locator('.d09-inspector .nli-gear[data-d09-selected="1"]>.e04-item-open').click(timeout=10000)
    dialog.wait_for(timeout=10000)
    control=dialog.locator('[data-nli-action="reinforce"]').first
    shot(page,OUT/"professional-forge-before.png")
    if not control.count() or not control.is_enabled():raise ValueError("Native reinforce disabled in disposable fixture")
    probe["before"]=page.evaluate("""uid=>{const g=__P2_QA__.getGame(),i=g.items.find(x=>String(x.uid)===uid);return {lv:i.lv,silver:g.silver,iron:g.iron,gold:g.gold}}""",uid)
    try:
     control.click(timeout=10000,no_wait_after=True)
    except Exception as click_error:
     probe["clickWarning"]=str(click_error)
     # The click may already have committed; no retry or duplicate debit.
    page.wait_for_function("""({uid,level})=>__P2_QA__.getGame().items.find(x=>String(x.uid)===uid)?.lv===level""",arg={"uid":uid,"level":level},timeout=10000)
    page.locator('dialog[data-d09-forge][data-e04-item-settled="1"]:visible').wait_for(timeout=6000)
    shot(page,OUT/"professional-forge-native-settled.png")
    probe["after"]=page.evaluate("""uid=>{const g=__P2_QA__.getGame(),i=g.items.find(x=>String(x.uid)===uid),d=document.querySelector('dialog[data-d09-forge][data-e04-item-settled="1"]');return {lv:i.lv,silver:g.silver,iron:g.iron,gold:g.gold,receipt:d?.querySelector('.e04-item-settled')?.innerText,frame:d?.querySelector('.nl-r4-gear-stage')?.dataset.frameToken}}""",uid)
    assert probe["after"]["lv"]==probe["before"]["lv"]+1 and probe["after"]["receipt"],probe
    probe["status"]="NATIVE_RECEIPT_OBSERVED_VISUAL_OPEN"
   except Exception as e:
    probe.update(status="OPEN",error=str(e))
   finally:
    if dialog.is_visible():dialog.locator('.e04-item-close').click(timeout=5000)
    page.evaluate("s=>__P2_QA__.setGame(JSON.parse(s))",snapshot)
   gear.locator('[data-nli-shop="1"]').click()
   page.wait_for_function("""()=>{const p=[...document.querySelectorAll('#view .nli-panel[data-d09-armory]')].find(e=>e.getBoundingClientRect().width>0&&e.getBoundingClientRect().height>0);return p?.querySelector('[data-nli-shop="1"]')?.getAttribute('aria-pressed')==='true'&&p.querySelector('.d09-tile[data-d09-select^="id:"]')}""",timeout=15000)
   tile=gear.locator('.d09-tile[data-d09-select^="id:"]').first
   key=tile.get_attribute("data-d09-select");tile.click()
   page.wait_for_function("""key=>[...document.querySelectorAll('#view .nli-panel[data-d09-armory]')].find(e=>e.getBoundingClientRect().width>0&&e.getBoundingClientRect().height>0)?.querySelector('.d09-tile[data-d09-selected="1"]')?.dataset.d09Select===key""",arg=key)
   page.mouse.move(1270,690)
   row["equipment"]={"slots":gear.locator(".d09-native-loadout .nli-slot").count(),"selected":key,"tiles":gear.locator(".d09-tile").count(),"owned":gear.get_attribute("data-nl-v3-role")}
   assert row["equipment"]["slots"]==7 and row["equipment"]["owned"]=="inventory",row["equipment"]
   shot(page,OUT/"professional-equipment.png")
   page.wait_for_timeout(750)
   # Actual native warehouse and three gem categories. No spending, no
   # fake socket state. If the route is unavailable, report the blocker.
   row["visualGemPreview"]={"status":"OPEN"}
   try:
    page.locator('[data-nlux-item-route="warehouse"]:visible').first.click(timeout=10000)
    warehouse=page.locator('.nli-items-panel:visible').first
    warehouse.wait_for(timeout=15000)
    warehouse.locator('[data-nli-item-mode="shop"]').first.click(timeout=10000)
    warehouse.locator('[data-nli-item-search]').first.fill("stone_1")
    page.wait_for_function("()=>[...document.querySelectorAll('.nl-gem-visual')].some(e=>e.getClientRects().length)",timeout=15000)
    row["visualGemPreview"]=page.evaluate("""()=>{
     const panels=[...document.querySelectorAll('.nl-gem-visual')].filter(e=>e.getClientRects().length);
     return {status:'CAPTURED',cards:panels.map(p=>({family:p.dataset.nlGem,text:p.innerText,icons:p.querySelectorAll('svg.nl-sem-icon').length,pips:p.querySelectorAll('.nl-gem-pips i').length,slots:p.querySelectorAll('.nl-gem-slot').length}))};
    }""")
    shot(page,OUT/"professional-gem-preview.png")
   except Exception as e:
    row["visualGemPreview"]={"status":"OPEN","error":str(e)}
   print("VISUAL_GEM_PREVIEW "+json.dumps(row["visualGemPreview"],ensure_ascii=False),flush=True)
   page.locator('.nav[data-tab="equipment"]:visible').first.click(timeout=10000)

   # Additional actual native routes, in the same full-options journey.
   # These are representative surfaces, not a claim of 43 contract closure.
   row["commercialRoutes"]={}
   routes=page.evaluate("""()=>[...new Set([...document.querySelectorAll('#rc-bottom-dock .nav[data-tab],#rc-global-menu .nav[data-tab]')].map(e=>e.dataset.tab))]""")
   row["nativeRouteCatalogue"]=routes
   for route in [r for r in routes if r not in ("city","heroes","equipment","campaign")]:
    try:
     nav=page.locator('#rc-bottom-dock .nav[data-tab="'+route+'"]').first
     if not nav.count() or not nav.is_visible():
      if page.locator('#rc-global-menu').get_attribute("aria-hidden")!="false":
       page.locator('#rc-open-menu').click(timeout=10000)
      nav=page.locator('#rc-global-menu .nav[data-tab="'+route+'"]').first
     nav.click(timeout=10000)
     page.wait_for_function("r=>document.getElementById('app')?.dataset.nlScreen===r",arg=route,timeout=12000)
     if route=="world":
      row["fullWorldMapFirst"]=world_map_acceptance("full")
     if route=="tech":
      techLayout=page.evaluate("""()=>{
       const r=document.querySelector('[data-rc-tech-root]'),nodes=[...r.querySelectorAll('.rc-tech-node:not([hidden])')],hidden=[...r.querySelectorAll('.rc-tech-node[hidden]')];
       return {visible:nodes.length,hidden:hidden.length,hiddenCorrect:hidden.every(n=>getComputedStyle(n).display==='none'),nodes:nodes.map(n=>({id:n.dataset.rcTechNode,box:n.getBoundingClientRect().toJSON(),icon:n.querySelector('svg').getBoundingClientRect().toJSON(),name:n.querySelector('.rc-tech-node-copy strong').innerText}))};
      }""")
      print("FINAL_TECH_LAYOUT "+json.dumps(techLayout,ensure_ascii=False),flush=True)
      row["finalTechLayout"]=techLayout
      assert techLayout["visible"]==3 and techLayout["hiddenCorrect"] and all(n["box"]["height"]<=90 and n["box"]["height"]>0 and n["icon"]["width"]<=32 and n["icon"]["height"]<=32 and n["name"] for n in techLayout["nodes"]),techLayout
     if route=="quests":
      row["finalQuestGuides"]=page.evaluate("""()=>[...document.querySelectorAll('.rc-v3-quest-task')].map(t=>({id:t.dataset.rcQuestTask,guide:t.querySelector('.nl-commercial-quest-go')?.textContent||null,route:t.querySelector('.nl-commercial-quest-go')?.dataset.route||null,claim:!!t.querySelector('[data-claim]')}))""")
      print("FINAL_QUEST_GUIDANCE "+json.dumps(row["finalQuestGuides"],ensure_ascii=False),flush=True)
      shot(page,OUT/"professional-route-quests.png")
      row["fullQuestGeometry"]=page.evaluate(quest_geometry)
      assert len(row["fullQuestGeometry"])==6 and all(t["buttons"] and all(b["inside"] for b in t["buttons"]) for t in row["fullQuestGeometry"]),row["fullQuestGeometry"]
     shot(page,OUT/("professional-route-"+route+".png"))
     row["commercialRoutes"][route]=page.evaluate("""()=>{
      const a=document.getElementById('app'),v=document.getElementById('view');
      const visible=e=>e.getClientRects().length>0;
      const controls=[...v.querySelectorAll('button,select,input,summary')].filter(visible);
      return {status:'CAPTURED_REVIEW_OPEN',screen:a.dataset.nlScreen,shell:a.dataset.nlV3Role,ownedChrome:a.querySelectorAll('[data-nl-v3-role=chrome]').length,managementSurfaces:v.querySelectorAll('[data-nl-v3-role=management-surface]').length,controls:controls.length,disabled:controls.filter(e=>e.disabled||e.getAttribute('aria-disabled')==='true').length};
     }""")
    except Exception as e:
     row["commercialRoutes"][route]={"status":"OPEN","error":str(e)}
   assert row.get("fullWorldMapFirst") and row.get("freshWorldMapFirst"),row.get("commercialRoutes",{}).get("world")
   campaign=page.locator('#rc-bottom-dock .nav[data-tab="campaign"]').first
   if not campaign.count() or not campaign.is_visible():
    if page.locator('#rc-global-menu').get_attribute("aria-hidden")!="false":
     page.locator('#rc-open-menu').click(timeout=10000)
    campaign=page.locator('#rc-global-menu .nav[data-tab="campaign"]').first
   campaign.click(timeout=10000)
   # Native boss with the SAME populated full-options build; no replacement roster,
   # no troop-count override and no invented event. Do not claim a cleared battle.
   opening=page.evaluate("""()=>{
     const q=__P2_QA__,g=q.getGame();q.beginBattle(28,'campaign');
     const b=q.debugBattle();return b?{stage:28,players:b.p.length,enemies:b.e.length,playerIds:b.p.map(u=>u.id),enemyIds:b.e.map(u=>u.id),team:g.slots.filter(Boolean),classification:'FULL_OPTIONS_NATIVE_BOSS_OPENING_QA_ONLY'}:null;
   }""")
   assert opening and opening["players"]==5 and opening["enemies"]>0,opening
   page.locator("#battle-canvas:visible").wait_for(timeout=30000)
   page.locator('[data-nl-v3-role="hud-commander"]:visible').first.wait_for(timeout=15000)
   page.wait_for_function("()=>document.querySelector('#battle-canvas')?.dataset.nlTerrainMaster==='ancient-pve-r1'",timeout=10000)
   row["battleTerrainR2"]=page.locator("#battle-canvas").evaluate("""e=>({master:e.dataset.nlTerrainMaster,source:e.dataset.nlTerrainSource,crop:e.dataset.nlTerrainCrop})""")
   assert row["battleTerrainR2"]["source"]=="1056x480" and row["battleTerrainR2"]["crop"]=="880x400",row["battleTerrainR2"]
   shot(page,OUT/"professional-battle.png")
   pause=page.locator('[data-nl-r3-pace="pause"]:visible')
   pause.wait_for(timeout=10000);pause.click()
   assert pause.get_attribute("aria-pressed")=="true"
   n=page.evaluate("()=>__P2_QA__.debugBattle().events.length")
   page.wait_for_timeout(1250)
   assert page.evaluate("()=>__P2_QA__.debugBattle().events.length")==n,"paused native scheduler advanced"
   step=page.locator('[data-nl-r3-pace="step"]:visible')
   step.click()
   page.wait_for_function("n=>__P2_QA__.debugBattle().events.length>n",arg=n,timeout=15000)
   n2=page.evaluate("()=>__P2_QA__.debugBattle().events.length")
   page.wait_for_timeout(1200)
   assert n2==n+1 and page.evaluate("()=>__P2_QA__.debugBattle().events.length")==n2,"single step did not retain pause"
   row["tacticalR3Pacing"]={"before":n,"after":n2,"pausedStable":True,"nativeEvent":page.evaluate("()=>{const e=__P2_QA__.debugBattle().events.at(-1);return {actor:e.actor,mode:e.mode,skill:e.skill,description:e.description}}")}
   shot(page,OUT/"professional-battle-tactical-pause.png")
   pause.click()
   row["troopScaleOpening"]=page.evaluate("()=>__NL_ART_D2_QA__.troopScaleLockReceipt()")
   row["anatomicalOpening"]=page.evaluate("""()=>{const b=__P2_QA__.debugBattle();return [...b.p,...b.e].map(u=>({id:u.id,team:u.team,slot:u.slot,troop:u.nlMobileTroop?.id??u.nlMobileSource?.troopId??null,tier:u.nlMobileTroop?.tier??null,elite:u.nlMobileElite?.id??null}));}""")
   print("TROOP_ANATOMICAL_OPENING "+json.dumps(row["anatomicalOpening"],ensure_ascii=False),flush=True)
   assert row["troopScaleOpening"]["summary"]["humanoidIdleMax"]-row["troopScaleOpening"]["summary"]["humanoidIdleMin"]<=.069,row["troopScaleOpening"]["summary"]

   assert row["troopScaleOpening"]["summary"]["selectable"]==225 and row["troopScaleOpening"]["summary"]["eliteAppearances"]==20,row["troopScaleOpening"]["summary"]

   row["nativeVfxSource"]=page.evaluate("()=>__NL_ART_D2_QA__.nativeSourceVfx()")
   print("R18_VFX_RUNTIME_INDEX "+json.dumps(row["nativeVfxSource"],ensure_ascii=False),flush=True)
   assert row["nativeVfxSource"]["counts"]["skills"]==678 and row["nativeVfxSource"]["available"]>0,row["nativeVfxSource"]

   page.locator(".nl-battle-hero-side.ally .nl-battle-hero-tile[data-bt-key]").first.click()
   page.locator(".bt-unit-inspector:visible").wait_for(timeout=15000)
   row["battle"]={"fixture":opening,"inspector":page.locator(".bt-unit-inspector").inner_text(),"receipt":page.locator(".bt-action-receipt").inner_text(),"nativeCards":page.locator(".nl-battle-hero-tile").count(),"canvas":inspect(page,"#battle-canvas"),"ownedCanvas":page.locator("#battle-canvas").get_attribute("data-nl-v3-own")}
   assert row["battle"]["nativeCards"]==opening["players"]+opening["enemies"] and row["battle"]["ownedCanvas"] is None
   assert "Binh chủng" in row["battle"]["inspector"] and "Chiến pháp" in row["battle"]["inspector"]
   shot(page,OUT/"professional-battle-inspector.png")
   # Native battlefield pointer selection, not a synthetic action or card-only click.
   page.locator(".bt-unit-inspector .bt-close").click()
   point=page.evaluate("""()=>{const c=document.getElementById('battle-canvas'),r=c.getBoundingClientRect(),s=Math.min(r.width/1056,r.height/480);for(const p of window.__NL_BT_PICK_POINTS__?.()||[]){if(!p.key.startsWith('e:')||window.__NL_BT_PICK__(p.x,p.y)!==p.key)continue;const x=r.left+(r.width-1056*s)/2+p.x*s,y=r.top+(r.height-480*s)/2+p.y*s;if(document.elementFromPoint(x,y)===c)return {key:p.key,x,y};}return null;}""")
   assert point,"no clickable enemy squad on actual rendered battlefield"
   page.mouse.click(point["x"],point["y"])
   page.wait_for_function("k=>document.querySelector('.bt-unit-inspector[data-bt-pinned=true]')?.dataset.btKey===k",arg=point["key"],timeout=3000)
   row["battleCanvasSelection"]={"key":point["key"],"nativeInspector":page.locator(".bt-unit-inspector").inner_text()}
   shot(page,OUT/"professional-battle-enemy-selection.png")
   page.locator(".bt-unit-inspector .bt-close").click()
   page.locator(".nl-battle-hero-side.ally .nl-battle-hero-tile[data-bt-key]").first.click()
   row["battleLeafText"]=leaf_readout(page,'.nl-battle-hero-tile .nl-battle-card-value,.bt-unit-inspector[data-bt-pinned="true"]')
   page.wait_for_timeout(1200)
   row["nativeVfxDrawReceipt"]=page.evaluate("()=>__NL_ART_D2_QA__.nativeSourceVfx()")
   print("R18_VFX_DRAW_RECEIPT "+json.dumps(row["nativeVfxDrawReceipt"],ensure_ascii=False),flush=True)
   # R19: use the already established native NPC Vô Song probe from
   # qa/nl_vfx_native_r1.py. No fabricated event, target or skill override.
   page.wait_for_function("__NL_ART_D2_QA__?.sourceReady()",timeout=30000)
   page.wait_for_function("()=>__NL_ART_D2_QA__.nativeHdReady(['TX_sf_0152','TX_hit_0152'])",timeout=30000)
   row["r20HdBefore"]=page.evaluate("()=>__NL_ART_D2_QA__.nativeHdReceipt()")
   page.evaluate("""()=>{const q=__P2_QA__;q.closeBattle('city');}""")
   row["r19NativeAction"]=page.evaluate("""()=>{
     const q=__P2_QA__,c=__NL_CONTENT_C_QA__,a=__NL_ART_D2_QA__,probe=c.skillProbe('Vô Song');
     if(!probe)return {error:'NO_SOURCE_PROBE'};
     const g=structuredClone(q.getGame()),cleared={};
     for(let i=1;i<=400;i++)for(const npc of c.map('wiki-map-'+i)?.npcs||[])if(npc.id!==probe.npcId)cleared[npc.id]=true;
     g.nlContentC={...(g.nlContentC||{}),mobileCommanderLevel:1000,cleared};
     g.cleared=[...new Set([...(g.cleared||[]),1])];g.nlClassicA={...(g.nlClassicA||{}),orders:10};
     const lineup=(g.roster||[]).filter(id=>g.hero?.[id]).slice(0,3);
     for(const id of lineup)g.hero[id].troops=Math.max(30,g.hero[id].troops||0);
     g.slots=[...lineup,...Array(9-lineup.length).fill(null)];q.setGame(g);
     if(!c.startNpc(probe.npcId))return {error:'NPC_START',npcId:probe.npcId};
     const b=q.debugBattle(),actor=b?.e.find(u=>u.hp>0&&(u.skill==='Vô Song'||u.nlCDescriptor?.tag==='Vô Song'));
     if(!actor)return {error:'MISSING_ACTOR',npcId:probe.npcId};
     b.next=Date.now()+999999;b.speed=1;actor.morale=130;
     const before=a.nativeSourceVfx().draws,n=b.events.length;c.perform(actor);b.next=Date.now()+999999;
     const event=b.events.at(-1);
     return {npcId:probe.npcId,actor:actor.id,skill:event?.skill||b.current?.skill,eventsBefore:n,eventsAfter:b.events.length,drawsBefore:before,targets:(event?.hits||[]).map(h=>({team:h.team,slot:h.slot,kind:h.kind,amount:h.amount})),save:q.getGame().version};
   }""")
   print("R19_NATIVE_ACTION "+json.dumps(row["r19NativeAction"],ensure_ascii=False),flush=True)
   if not row["r19NativeAction"].get("error"):
    page.locator("#battle-canvas:visible").wait_for(timeout=15000)
    page.wait_for_timeout(650)
    page.screenshot(path=str(OUT/"r19-native-vo-song.png"),timeout=30000)
    row["r19NativeDraw"]=page.evaluate("()=>__NL_ART_D2_QA__.nativeSourceVfx()")
    print("R19_NATIVE_DRAW "+json.dumps(row["r19NativeDraw"],ensure_ascii=False),flush=True)
    row["r20HdAfter"]=page.evaluate("()=>__NL_ART_D2_QA__.nativeHdReceipt()")
    print("R20_HD_NATIVE_DRAW "+json.dumps(row["r20HdAfter"],ensure_ascii=False),flush=True)
    before=row["r20HdBefore"]["byId"].get("TX_hit_0152",0)
    after=row["r20HdAfter"]["byId"].get("TX_hit_0152",0)
    assert after>before,(before,after,row["r20HdAfter"])
   assert not row["r19NativeAction"].get("error"),row["r19NativeAction"]
   # Sample additional real native source NPC actions, using the existing probe
   # and same capture/video journey. No event injection or damage override.
   row["combatOnlySamples"]=[]
   for skill in ("Lạc Lôi","Hoành Tảo","Thư Kích","Hỏa Thiêu Liên Doanh"):
    sample=page.evaluate("""skill=>{
      const q=__P2_QA__,c=__NL_CONTENT_C_QA__,a=__NL_ART_D2_QA__,probe=c.skillProbe(skill);
      if(!probe)return {skill,error:'NO_SOURCE_PROBE'};
      q.closeBattle('city');const g=structuredClone(q.getGame()),cleared={};
      for(let i=1;i<=400;i++)for(const npc of c.map('wiki-map-'+i)?.npcs||[])if(npc.id!==probe.npcId)cleared[npc.id]=true;
      g.nlContentC={...(g.nlContentC||{}),mobileCommanderLevel:1000,cleared};
      g.cleared=[...new Set([...(g.cleared||[]),1])];g.nlClassicA={...(g.nlClassicA||{}),orders:10};
      const lineup=(g.roster||[]).filter(id=>g.hero?.[id]).slice(0,3);
      for(const id of lineup)g.hero[id].troops=Math.max(30,g.hero[id].troops||0);
      g.slots=[...lineup,...Array(9-lineup.length).fill(null)];q.setGame(g);
      if(!c.startNpc(probe.npcId))return {skill,error:'NPC_START'};
      const b=q.debugBattle(),actor=b?.e.find(u=>u.hp>0&&(u.skill===skill||u.nlCDescriptor?.tag===skill));
      if(!actor)return {skill,error:'ACTOR_ABSENT'};
      b.next=Date.now()+999999;b.speed=1;actor.morale=130;
      const before=a.nativeSourceVfx(),n=b.events.length;c.perform(actor);b.next=Date.now()+999999;
      const event=b.events.at(-1);
      return {skill,actual:event?.skill||b.current?.skill,events:b.events.length-n,targets:(event?.hits||[]).map(h=>({team:h.team,slot:h.slot,kind:h.kind,amount:h.amount})),before};
    }""",skill)
    if not sample.get("error"):
     page.wait_for_timeout(620)
     sample["after"]=page.evaluate("()=>__NL_ART_D2_QA__.nativeSourceVfx()")
     page.screenshot(path=str(OUT/("combat-only-"+str(len(row["combatOnlySamples"]))+".png")),timeout=30000)
     page.wait_for_timeout(440)
    row["combatOnlySamples"].append(sample)
   print("COMBAT_ONLY_NATIVE_SAMPLES "+json.dumps(row["combatOnlySamples"],ensure_ascii=False),flush=True)
   row["combatOnlyFinal"]=page.evaluate("()=>__NL_ART_D2_QA__.nativeHdReceipt()")
   print("COMBAT_ONLY_HD_RECEIPT "+json.dumps(row["combatOnlyFinal"],ensure_ascii=False),flush=True)
   print("HERO_SKILL_VFX_NATIVE "+json.dumps([{"skill":x.get("skill"),"error":x.get("error"),"last":(x.get("after") or {}).get("last"),"events":x.get("events")} for x in row["combatOnlySamples"]],ensure_ascii=False),flush=True)

   assert row["combatOnlyFinal"]["cacheEntries"]<=8,row["combatOnlyFinal"]
   assert not page.evaluate("()=>!!window.__NL_SPINE_HERO__"),"Spine must be excluded"
   row["troopScaleRuntime"]=page.evaluate("()=>__NL_ART_D2_QA__.troopScaleLockReceipt()")
   (OUT/"troop-scale-runtime.json").write_text(json.dumps(row["troopScaleRuntime"],ensure_ascii=False,indent=2))
   print("TROOP_SCALE_LOCK_RUNTIME "+json.dumps({"summary":row["troopScaleRuntime"]["summary"],"draws":row["troopScaleRuntime"]["draws"],"poses":row["troopScaleRuntime"]["poses"]},ensure_ascii=False),flush=True)
   assert row["troopScaleRuntime"]["draws"]["original"]+row["troopScaleRuntime"]["draws"]["premium"]+row["troopScaleRuntime"]["draws"]["source"]>0,row["troopScaleRuntime"]


   # R3: exercise the actual CLTQ mode and its existing paid command.
   # The full-options test roster is a QA fixture, not earned progression.
   page.evaluate("""()=>{const q=__P2_QA__;q.closeBattle('city');window.__r3Restore=structuredClone(q.getGame());}""")
   full_fixture(page)
   page.evaluate("""()=>{const q=__P2_QA__,g=structuredClone(q.getGame());const ids=g.slots.filter(Boolean).slice(0,3);g.cltq.commanders=[...ids,null,null];g.cltq.selectedArmy=ids;g.cltq.marches=[];g.cltq.activeMarchId=null;q.setGame(g);q.selectTab('world');}""")
   page.locator('[data-rc-world-pane="field"]:visible').click(timeout=10000)
   page.locator('[data-cl-field="hard"]:visible').click(timeout=10000)
   page.locator('[data-nl-r3-pace="pause"]:visible').wait_for(timeout=15000)
   page.locator('[data-nl-r3-pace="pause"]:visible').click()
   auto=page.locator('[data-cl-auto]:visible')
   auto.click()
   assert auto.get_attribute("aria-pressed")=="true"
   assert page.evaluate("()=>__P2_QA__.debugBattle().autoSkills===false")
   page.wait_for_function("()=>window.__NL_R4_BATTLE_PAINT__?.()?.sharedDraws>0",timeout=15000)
   row["tacticalR4Renderer"]=page.evaluate("""()=>{const c=document.getElementById('battle-canvas'),r=c.getBoundingClientRect(),b=__P2_QA__.debugBattle();return {paint:window.__NL_R4_BATTLE_PAINT__(),kind:b.cltq?.kind,canvas:r.toJSON(),terrain:c.dataset.nlTerrainMaster,crop:c.dataset.nlTerrainCrop,liveUnits:[...b.p,...b.e].filter(u=>u.hp>0).map(u=>({id:u.id,team:u.team,slot:u.slot,troop:u.troop}))}}""")
   assert row["tacticalR4Renderer"]["paint"]["mode"]=="cltq" and row["tacticalR4Renderer"]["paint"]["sharedDraws"]>0,row["tacticalR4Renderer"]
   # Report fallback identities explicitly; a transient decode is not counted as a successful shared draw.
   shot(page,OUT/"professional-battle-cltq-unified.png")
   before=page.evaluate("()=>{const q=__P2_QA__,g=q.getGame(),b=q.debugBattle();return {grain:g.grain,iron:g.iron,events:b.events.length,mode:b.mode}}")
   assert before["mode"]=="cltq"
   page.locator('[data-p6-super]:visible').click()
   after=page.evaluate("""()=>{const q=__P2_QA__,g=q.getGame(),b=q.debugBattle(),e=b.events.at(-1);return {grain:g.grain,iron:g.iron,events:b.events.length,used:b.p6SuperUsed,skill:e?.skill,mode:e?.mode}}""")
   assert after["used"] and after["mode"]=="command" and before["grain"]-after["grain"]==600 and before["iron"]-after["iron"]==220 and after["events"]==before["events"]+1,(before,after)
   assert page.locator('[data-p6-super]:visible').is_disabled()
   row["tacticalR4ControlGeometry"]=page.evaluate("""()=>{const tools=document.querySelector('#battle-mount .battle-tools'),visible=e=>!!e.getClientRects().length&&getComputedStyle(e).visibility!=='hidden',toasts=[...document.querySelectorAll('#toast-mount .toast')].filter(visible).map(e=>e.getBoundingClientRect()),buttons=[...tools.querySelectorAll('button')].filter(visible),overlap=(a,b)=>Math.min(a.right,b.right)>Math.max(a.left,b.left)&&Math.min(a.bottom,b.bottom)>Math.max(a.top,b.top);return {toastCount:toasts.length,controls:buttons.map(e=>{const r=e.getBoundingClientRect();return {name:e.innerText,inside:r.left>=-1&&r.right<=innerWidth+1&&r.top>=-1&&r.bottom<=innerHeight+1,covered:toasts.some(t=>overlap(r,t))}})}}""")
   assert all(x["inside"] and not x["covered"] for x in row["tacticalR4ControlGeometry"]["controls"]),row["tacticalR4ControlGeometry"]
   ready=page.locator('[data-cl-skill][data-nl-r3-ready="true"]:visible')
   fixtureMorale=False
   if not ready.count():
    # Controlled readiness fixture only, explicitly disclosed. No fake events,
    # no direct damage, no changes to the resolver or the released Save.
    fixtureMorale=True
    page.evaluate("()=>{const b=__P2_QA__.debugBattle();const u=b.p.find(x=>x.hp>0);if(u)u.morale=100;}")
    ready.first.wait_for(timeout=5000)
   chosen=ready.first.get_attribute("data-cl-skill")
   ready.first.click()
   page.wait_for_function("id=>__P2_QA__.debugBattle().skillQueue.includes(id)",arg=chosen,timeout=5000)
   page.wait_for_function("id=>document.querySelector('[data-cl-skill=\"'+id+'\"]')?.disabled",arg=chosen,timeout=5000)
   row["tacticalR3CLTQ"]={"mode":"cltq","autoOff":True,"command":after,"commandCost":{"grain":600,"iron":220},"queuedHero":chosen,"controlledReadinessFixture":fixtureMorale,"nativeQueue":True}
   shot(page,OUT/"professional-battle-manual-command.png")
   # Resume the exact existing scheduler. If the selected actor survives
   # until its native action, capture the actual skill receipt, never inject one.
   page.locator('[data-nl-r3-pace="pause"]:visible').click()
   try:
    page.wait_for_function("""id=>{const b=__P2_QA__.debugBattle(),u=b?.p.find(x=>x.id===id);return !!b&&(b.finished||b.events.some(e=>e.actorTeam==='p'&&e.actorSlot===u?.slot&&e.skill))}""",arg=chosen,timeout=18000)
   except Exception:pass
   row["tacticalR3CLTQ"]["resolved"]=page.evaluate("""id=>{const b=__P2_QA__.debugBattle(),u=b?.p.find(x=>x.id===id),e=b?.events.find(e=>e.actorTeam==='p'&&e.actorSlot===u?.slot&&e.skill);return e?{skill:e.skill,mode:e.mode,actor:e.actor,round:e.round}:null}""",chosen)
   shot(page,OUT/"professional-battle-manual-resolved.png")
   row["tacticalR4RendererFinal"]=page.evaluate("()=>window.__NL_R4_BATTLE_PAINT__?.()")
   print("TACTICAL_R4_NATIVE "+json.dumps({"renderer":row["tacticalR4Renderer"],"final":row["tacticalR4RendererFinal"],"controls":row["tacticalR4ControlGeometry"],"command":row["tacticalR3CLTQ"]},ensure_ascii=False),flush=True)
   page.evaluate("()=>{const q=__P2_QA__;q.closeBattle('city');q.setGame(window.__r3Restore);delete window.__r3Restore;}")
   # Receipt remains truthful if the optional source probe is unavailable;
   # the release gate continues to be the existing offline native journey.

   row["pageErrors"]=errs;row["assetErrors"]=bad
   row["offlineDelivery"]["externalRequests"]=external
   row["offlineDelivery"]["brokenVisibleImages"]=page.evaluate("""()=>[...document.images].filter(i=>i.getClientRects().length&&i.complete&&!i.naturalWidth&&i.getAttribute('src')).map(i=>i.src.slice(0,120))""")
   assert not errs and not bad and not external and not row["offlineDelivery"]["brokenVisibleImages"],(errs,bad,external,row["offlineDelivery"]["brokenVisibleImages"])
   row["offlineDelivery"]["runtimeStatus"]="PASS_CAPTURED_OFFLINE_JOURNEY"
   stats=[x for x in row["fullHeroReadout"] if x["kind"]=="stat"]
   slots=[x for x in row["fullHeroReadout"] if x["kind"]=="gear"]
   row["fullVisualGeometry"]={"stats":len(stats),"slots":len(slots),"initialClipped":[x for x in stats+slots if not x["fullyInInitialViewport"] or x["ownOverflow"]],"afterScrollClipped":[x for x in row["scrolledHeroReadout"] if not x["fullyInInitialViewport"] or x["ownOverflow"]]}
   assert len(row["enhancementLabels"])==7 and all(x["match"] and x["quality"] and x["art"] and x["accessibleName"] for x in row["enhancementLabels"]),row["enhancementLabels"]
   census=json.loads((WEB/"presentation-source-census.json").read_text())
   observed={}
   for name,view in presentation_views.items():
    for attr,values in view["attributes"].items():
     if "action" not in attr:continue
     for value,count in values.items():observed.setdefault(attr.removeprefix("data-"),{}).setdefault(value,[]).append(name)
   row["presentationCoverage"]={"status":"OPEN_ACTION_AND_BEAUTY","views":presentation_views,"sourceCensus":"presentation-source-census.json","actionTrace":{attr:{"owner":data["owner"],"declared":data["literalValues"],"seen":observed.get(attr,{}),"notSeen":sorted(set(data["literalValues"])-set(observed.get(attr,{})))} for attr,data in census["actionClassification"].items()},"unclassifiedObservedAttributes":sorted(set(observed)-set(census["actionClassification"])),"componentClassification":census["componentClassification"]}
   (OUT/"presentation-views.json").write_text(json.dumps(row["presentationCoverage"],ensure_ascii=False,indent=2))
   row["fullVisualStatus"]="OPEN_OWNER_REVIEW"
   row["status"]="CAPTURED"
  except Exception as e:
   row.update(status="FAIL",error=str(e),trace=traceback.format_exc(),pageErrors=errs,assetErrors=bad)
   print(row["trace"],flush=True)
   try:page.screenshot(path=str(OUT/(label+"-diagnostic.png")))
   except Exception:pass
  finally:
   if 'ctx' in locals():ctx.close()
   browser.close();results[label]=row;(OUT/"runtime-receipt.json").write_text(json.dumps(results,ensure_ascii=False,indent=2));print("AD_CAPTURE",label,row["status"],flush=True)
server.shutdown()
assert all(x["status"]=="CAPTURED" for x in results.values()),"Native capture gate failed"
assert all(x.get("sharedTooltipRegression")=="PASS" for x in results.values()),"Shared tooltip gate failed; native evidence retained"
assert all(len(x.get("nativeTooltip",{}))==6 and all(t.get("status")=="PASS" for t in x["nativeTooltip"].values()) for x in results.values()),"Native SYS10 tooltip gate failed; actual evidence retained"
