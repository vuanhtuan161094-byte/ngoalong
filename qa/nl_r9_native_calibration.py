#!/usr/bin/env python3
"""R9 evidence-only lab: canonical P2, earned-only trajectory, independent seed forks.

No production source mutation, no grant, no fake clear, no changed combat stats.
Only test browser seed and virtual daily clock; native progression driver reused.
"""
from pathlib import Path
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from threading import Thread
from functools import partial
from playwright.sync_api import sync_playwright
import argparse, ast, hashlib, json, shutil, subprocess, tempfile

ROOT=Path(__file__).resolve().parents[1]
parser=argparse.ArgumentParser()
parser.add_argument("--track", choices=("campaign","tower"),required=True)
parser.add_argument("--days",type=int,required=True)
args=parser.parse_args()
assert 1<=args.days<=650
OUT=ROOT/"qa"/("nl-r9-"+args.track)
OUT.mkdir(exist_ok=True)
sha=subprocess.check_output(["git","rev-parse","HEAD"],cwd=ROOT,text=True).strip()
source=(ROOT/"qa/nl_progression_90d.py").read_text(encoding="utf-8")
tree=ast.parse(source)
constants={}
for node in tree.body:
    if isinstance(node,ast.Assign):
        for target in node.targets:
            if isinstance(target,ast.Name) and target.id in ("DRIVER","ANCHOR","CLOCK"):
                constants[target.id]=ast.literal_eval(node.value)
assert set(constants)=={"DRIVER","ANCHOR","CLOCK"}
driver=constants["DRIVER"]
def replace_once(old,new):
    global driver
    assert driver.count(old)==1,("driver anchor drift",old)
    driver=driver.replace(old,new,1)

# Preserve every transaction and receipt check from the earned-only driver.
replace_once("launch();const b=q.debugBattle();if(!b||b.finished||b.replay)return false;",
    "const candidate=window.__NL_R9_before(kind,kind==='npc'?lastNpc:kind==='tower'?c.floor()+1:null);"
    "launch();const b=q.debugBattle();if(!b||b.finished||b.replay)return false;"
    "const opening=window.__NL_R9_open(b);window.__NL_R9_keep(candidate,b);")
replace_once("battles.push({kind,id:b.nlContentC?.id||String(b.stage),",
    "battles.push({measurement:window.__NL_R9_measure(b,opening,false),kind,id:b.nlContentC?.id||String(b.stage),")
# Same existing legal 10-attempt policy ceiling, deliberately choose full use.
replace_once("const eligibleAttempts=Math.min(10,Math.max(5,targetWins));","const eligibleAttempts=10;")
if args.track=="tower":
    replace_once("const next=c.nextNpc();let ok=false;",
      "const next=c.nextNpc();let ok=false;const f=c.floor();"
      "if(f<500&&game.activity?.towerTries>0)ok=fight('tower',()=>f<20?q.beginBattle(f+1,'tower'):c.startTower(),attempt);")
    replace_once("if(next?.n?.id&&next.n.id!==lastNpc){","if(!ok&&next?.n?.id&&next.n.id!==lastNpc){")

LAB=r"""
(()=>{
 const q=window.__P2_QA__,c=window.__NL_CONTENT_C_QA__,targets=new Set(
 ['wiki-m3-ai116','wiki-m33-ai690','wiki-m61-ai1331','wiki-m163-ai2569',
 'wiki-m214-ai3746','wiki-m269-ai4893','wiki-m317-ai5933']);
 const floors=new Set([20,21,99,100,101,199,200,349,350,499,500]);
 const captured=new Set(),pending=[];
 const n=v=>Number.isFinite(v)?v:null;
 const unit=u=>({id:u.id,slot:u.slot,team:u.team,troop:u.troop,type:u.type,
   hp:n(u.hp),maxHp:n(u.maxHp),atk:n(u.atk),catk:n(u.catk),matk:n(u.matk),
   def:n(u.def),tdef:n(u.tdef),mdef:n(u.mdef),morale:n(u.morale),
   crit:n(u.crit),dodge:n(u.dodge),actions:n(u.actions),skill:u.skill,
   sourceTroop:u.nlMobileSource?.troopId||u.nlMobileTroop?.id||null,
   adapter:u.nlMobileSource?.adapter||null,
   skillClass:u.nlCDescriptor?.sourceSkillClassification||null});
 const compact=x=>({p:(x?.p||[]).map(unit),e:(x?.e||[]).map(unit)});
 const fingerprint=g=>({version:g.version,roster:g.roster,hero:g.hero,gear:g.gear,
   items:g.items,slots:g.slots,formation:g.formation,preset:g.p3PresetId,
   cleared:g.cleared,towerFloor:g.towerFloor,activity:g.activity,
   silver:g.silver,grain:g.grain,gold:g.gold,prestige:g.prestige,iron:g.iron,wood:g.wood,
   reserve:g.reserve,orders:g.nlClassicA?.orders,merit:g.nlClassicA?.merit,
   tech:g.technology,troopTier:g.p3TroopTier,development:g.heroDevelopment,
   itemsState:g.nlItemsV1,content:g.nlContentC});
 const stable=x=>Array.isArray(x)?x.map(stable):x&&typeof x==='object'?
   Object.fromEntries(Object.keys(x).sort().map(k=>[k,stable(x[k])])):x;
 const digest=g=>JSON.stringify(stable(fingerprint(g)));
 const sameOwned=(g,h)=>{
   const a=fingerprint(g),b=fingerprint(h);
   for(const x of [a,b]){delete x.slots;delete x.formation;delete x.preset;}
   return JSON.stringify(stable(a))===JSON.stringify(stable(b));
 };
 const legal=g=>g.version===5&&g.slots.length===9&&g.slots.filter(Boolean).length<=5&&
   new Set(g.slots.filter(Boolean)).size===g.slots.filter(Boolean).length&&
   g.slots.filter(Boolean).every(id=>g.roster.includes(id)&&g.hero[id]&&
     Number.isFinite(g.hero[id].troops)&&g.hero[id].troops>=0&&
     Object.values(g.gear[id]||{}).every(uid=>uid==null||g.items.some(x=>String(x.uid)===String(uid))))&&
   [g.silver,g.grain,g.reserve,g.nlClassicA?.orders].every(v=>Number.isFinite(v)&&v>=0);
 window.__NL_R9_before=(kind,id)=>{
   if((kind!=='npc'||!targets.has(id))&&(kind!=='tower'||!floors.has(id)))return null;
   const key=kind+':'+id;if(captured.has(key))return null;
   return {key,kind,id,time:window.__NL_VIRTUAL_NOW__,save:structuredClone(q.getGame())};
 };
 window.__NL_R9_keep=(f,b)=>{
   if(!f||!legal(f.save))return;
   const exact=f.kind==='npc'?b.nlContentC?.id===f.id:
     (b.nlContentC?.floor??b.stage)===f.id;
   if(exact){captured.add(f.key);pending.push(f);}
 };
 window.__NL_R9_take=()=>pending.splice(0,pending.length);
 window.__NL_R9_open=b=>compact(b);
 window.__NL_R9_measure=(b,opening,detail)=>{
   const report=game.battleReports[0],events=b.events||[],totals={p:{hit:0,rawDamage:0,heal:0,rawHeal:0,netHpLoss:0,netHpGain:0},
      e:{hit:0,rawDamage:0,heal:0,rawHeal:0,netHpLoss:0,netHpGain:0}};
   const hp=x=>Object.fromEntries(['p','e'].map(t=>[t,Object.fromEntries((x?.[t]||[]).map(u=>[u.slot,u.hp]))]));
   let prev=hp(opening),modes={},trace=[];
   for(const event of events){
     modes[event.mode||'unknown']=(modes[event.mode||'unknown']||0)+1;
     for(const hit of event.hits||[]){
       const t=hit.team||hit.target?.team;if(!totals[t]||!Number.isFinite(hit.amount))continue;
       if(hit.heal||hit.kind==='heal'){totals[t].heal++;totals[t].rawHeal+=Math.abs(hit.amount);}
       else {totals[t].hit++;totals[t].rawDamage+=Math.abs(hit.amount);}
     }
     const now=hp(event.state);
     for(const t of ['p','e'])for(const [slot,v] of Object.entries(now[t])){
       const d=Number(prev[t][slot])-Number(v);if(Number.isFinite(d)){
         if(d>0)totals[t].netHpLoss+=d;else totals[t].netHpGain-=d;
       }
     }
     if(event.state?.p&&event.state?.e)prev=now;
     if(detail)trace.push({mode:event.mode,kind:event.kind,skill:event.skill,
       actor:typeof event.actor==='object'?event.actor?.id:event.actor,
       attacker:event.attacker?{id:event.attacker.id,team:event.attacker.team,slot:event.attacker.slot}:null,
       hits:(event.hits||[]).map(h=>({team:h.team||h.target?.team,slot:h.slot??h.target?.slot,
         amount:n(h.amount),kind:h.kind,heal:!!h.heal,morale:h.nlProjectMoraleDamage?.moraleAtCast??null})),
       state:Object.fromEntries(['p','e'].map(t=>[t,(event.state?.[t]||[]).map(u=>({slot:u.slot,hp:n(u.hp),morale:n(u.morale),effects:u.effects||[]}))]))});
   }
   const final=compact(b);
   const sum=(units,k)=>units.reduce((a,u)=>a+(Number(u[k])||0),0);
   const survival=Object.fromEntries(['p','e'].map(t=>[t,sum(final[t],'hp')/Math.max(1,sum(opening[t],'maxHp'))]));
   return {id:b.nlContentC?.id||String(b.stage),floor:b.nlContentC?.floor??(b.mode==='tower'?b.stage:null),
     stage:b.stage,mode:b.mode,won:!!b.won,finished:!!b.finished,
     rounds:n(b.round??report?.rounds),turns:n(b.turns??report?.turns),events:events.length,
     opening,final,survival,totals,modes,trace:detail?trace:undefined,
     reportOK:!!report&&report.won===b.won&&Array.isArray(report.events)&&
       report.troopLosses?.every(x=>x.initial-x.casualties===x.remaining)===true};
 };
 window.__NL_R9_probe=({fixture,preset,seed})=>{
   const q=window.__P2_QA__,c=window.__NL_CONTENT_C_QA__;
   q.closeBattle('city');window.__NL_VIRTUAL_NOW__=fixture.time;
   if(!legal(fixture.save))return {error:'FIXTURE_NOT_LEGAL'};
   q.setGame(structuredClone(fixture.save));
   const before=q.getGame();
   if(!legal(before)||digest(before)!==digest(fixture.save))return {error:'RESTORE_DRIFT'};
   if(!window.__P3_QA__.presets.some(p=>p.id===preset))return {error:'PRESET_UNKNOWN'};
   window.__P3_QA__.assign(preset);
   const assigned=q.getGame();
   if(!legal(assigned)||!sameOwned(before,assigned)||assigned.p3PresetId!==preset)
     return {error:'PRESET_OR_OWNERSHIP_DRIFT'};
   if(fixture.kind==='npc'){
     if(!c.readyNpc(fixture.id))return {error:'NPC_GATE_CLOSED'};
     c.startNpc(fixture.id);
   }else{
     if(c.floor()+1!==fixture.id)return {error:'TOWER_PREDECESSOR_DRIFT'};
     if(fixture.id<=20)q.beginBattle(fixture.id,'tower');else c.startTower();
   }
   const b=q.debugBattle();if(!b||b.finished||b.replay)return {error:'NOT_LAUNCHED'};
   if(fixture.kind==='npc'?b.nlContentC?.id!==fixture.id:(b.nlContentC?.floor??b.stage)!==fixture.id)
     return {error:'ENCOUNTER_DRIFT'};
   b.seed=seed;const opening=window.__NL_R9_open(b);
   q.skipBattle();const result=window.__NL_R9_measure(b,opening,true);
   q.closeBattle('city');return {seed,preset,...result};
 };
})()
"""
# QA hooks must be mounted AFTER native QA globals are initialized in the same closure.
anchor=constants["ANCHOR"]
markup=(ROOT/"index.html").read_text(encoding="utf-8")
html_sha=hashlib.sha256(markup.encode("utf-8")).hexdigest()
# Raw byte hash is authoritative (newline normalization is possible).
html_sha=hashlib.sha256((ROOT/"index.html").read_bytes()).hexdigest()
assert markup.count(anchor)==1,"canonical outer closure anchor drift"
fixture=markup.replace(anchor,
    "if(window.__P2_ENABLE_QA__){"+LAB+";window.__NL_PROGRESSION_DAY__=("+driver+");}\n"+anchor,1)
del markup
class Quiet(SimpleHTTPRequestHandler):
    def log_message(self,*args): pass
server=ThreadingHTTPServer(("127.0.0.1",0),partial(Quiet,directory=str(ROOT)))
Thread(target=server.serve_forever,daemon=True).start()
path=None
progress=[];probes=[];errors=[];fixture_keys=set()
status={"sha":sha,"html_sha256":html_sha,"track":args.track,
        "daysLimit":args.days,"completedDays":0,"stop":"OPEN","errors":errors,
        "probes":probes,"classification":"MEASUREMENT_ONLY_NO_COEFFICIENT_APPROVAL"}
def write_status():
    (OUT/"summary.json").write_text(json.dumps(status,ensure_ascii=False,indent=2),encoding="utf-8")
def emit(x):
    print("R9 "+json.dumps(x,ensure_ascii=False,separators=(",",":")),flush=True)
write_status()
try:
    with tempfile.NamedTemporaryFile(mode="w",encoding="utf-8",suffix=".html",prefix=".nl-r9-",dir=ROOT,delete=False) as fp:
        fp.write(fixture);path=Path(fp.name)
    del fixture
    url=f"http://127.0.0.1:{server.server_port}/{path.name}"
    with sync_playwright() as p:
        launch={"headless":True,"args":["--no-sandbox","--disable-dev-shm-usage"]}
        if shutil.which("chromium"):launch["executable_path"]=shutil.which("chromium")
        browser=p.chromium.launch(**launch)
        def new_page(label):
            ctx=browser.new_context(viewport={"width":1280,"height":720})
            ctx.add_init_script(constants["CLOCK"])
            page=ctx.new_page()
            page.on("pageerror",lambda e:errors.append({"lane":label,"error":str(e)}))
            page.goto(url,wait_until="domcontentloaded",timeout=180000)
            assert page.evaluate("typeof window.__NL_PROGRESSION_DAY__==='function' && typeof window.__NL_R9_probe==='function'")
            return ctx,page
        ctx,page=new_page("earned")
        # One extra isolated browser context for probes; its Save is never returned to progression.
        probe_ctx,probe_page=None,None
        last=-1;stall=0
        try:
            with (OUT/"trajectory.jsonl").open("w",encoding="utf-8") as log:
                for day in range(1,args.days+1):
                    row=page.evaluate("day=>window.__NL_PROGRESSION_DAY__(day)",day)
                    assert row["version"]==5 and row["valid"],("native settlement",day)
                    assert all(v==0 for v in row["residual"].values()),("ledger residual",day,row["residual"])
                    assert min(row["silver"],row["grain"],row["reserve"],*row["troops"])>=0
                    battles=row["battles"]
                    summary={k:row[k] for k in ("day","commander","mobile","tower","team","levels","troops","silver","grain","trainingWins")}
                    summary["battles"]=len(battles);summary["wins"]=sum(b["won"] for b in battles)
                    log.write(json.dumps({**summary,"records":battles},ensure_ascii=False)+"\n");log.flush()
                    progress.append(summary)
                    status["completedDays"]=day;status["last"]=summary
                    status["actualBattles"]=sum(x["battles"] for x in progress)
                    status["actualWins"]=sum(x["wins"] for x in progress)
                    if day in (1,7,30,60,90) or day%25==0:emit({"checkpoint":summary,"actualBattles":status["actualBattles"],"actualWins":status["actualWins"]})
                    for f in page.evaluate("()=>window.__NL_R9_take()"):
                        # Only probe NPC anchors on campaign lane and tower anchors on tower lane.
                        if f["kind"]!=args.track.replace("campaign","npc") or f["key"] in fixture_keys:continue
                        fixture_keys.add(f["key"])
                        fbytes=json.dumps(f,ensure_ascii=False,sort_keys=True,separators=(",",":")).encode()
                        fh=hashlib.sha256(fbytes).hexdigest()
                        (OUT/(f["key"].replace(":","-")+".fixture.json")).write_bytes(fbytes)
                        if probe_page is None:probe_ctx,probe_page=new_page("seed-fork")
                        for preset in ("spear-van","shield-thu","goose-dieu"):
                            results=[]
                            for i in range(24):
                                seed=(8675309+i*104729)&0xffffffff
                                x=probe_page.evaluate("x=>window.__NL_R9_probe(x)",{"fixture":f,"preset":preset,"seed":seed})
                                results.append(x)
                                # Fail closed; do not repeatedly attempt a fixture whose restore or legal gate fails.
                                if x.get("error"):break
                            valid=[x for x in results if not x.get("error") and x.get("finished") and x.get("reportOK")]
                            m={"key":f["key"],"fixtureSha256":fh,"preset":preset,
                               "n":len(valid),"wins":sum(x["won"] for x in valid),
                               "errors":[x.get("error","INVALID_NATIVE_REPORT") for x in results if x not in valid],
                               "meanRounds":sum(x["rounds"] for x in valid if x["rounds"] is not None)/len(valid) if valid else None,
                               "meanTurns":sum(x["turns"] for x in valid if x["turns"] is not None)/len(valid) if valid else None,
                               "meanSurvivingHP":sum(x["survival"]["p"] for x in valid)/len(valid) if valid else None,
                               "opening":valid[0]["opening"] if valid else None}
                            probes.append(m)
                            with (OUT/"seed-probes.jsonl").open("a",encoding="utf-8") as pl:
                                pl.write(json.dumps({"summary":m,"records":results},ensure_ascii=False)+"\n")
                            # Compact log sufficient to verify actual native HP/three attacks/three defenses.
                            emit({"probe":m})
                            write_status()
                    metric=row["mobile"] if args.track=="campaign" else row["tower"]
                    stall=stall+1 if metric==last else 0;last=metric
                    if day in (30,60,90) or day%30==0:
                        saved=page.evaluate("""()=>{const q=window.__P2_QA__,g=q.getGame();q.persist();sessionStorage.setItem('nl-qa-virtual-clock',String(window.__NL_VIRTUAL_NOW__));return {version:g.version,slots:g.slots,hero:g.hero,gear:g.gear,cleared:g.cleared,mobile:g.nlContentC.cleared,tower:g.towerFloor,extra:g.nlContentC.extraFloor,silver:g.silver,grain:g.grain};}""")
                        page.reload(wait_until="domcontentloaded",timeout=180000)
                        after=page.evaluate("""()=>{const g=window.__P2_QA__.getGame();return {version:g.version,slots:g.slots,hero:g.hero,gear:g.gear,cleared:g.cleared,mobile:g.nlContentC.cleared,tower:g.towerFloor,extra:g.nlContentC.extraFloor,silver:g.silver,grain:g.grain};}""")
                        assert saved==after,("Save reload drift",day)
                    write_status()
                    if metric>=(5063 if args.track=="campaign" else 500):
                        status["stop"]="TARGET_REACHED";break
                    if stall>=30:
                        status["stop"]="NO_NEW_CLEAR_30_DAYS";break
                else:status["stop"]="DAY_LIMIT"
        finally:
            if probe_ctx:probe_ctx.close()
            ctx.close();browser.close()
    status["missingAnchors"]=sorted(set(
      ["npc:"+x for x in ("wiki-m3-ai116","wiki-m33-ai690","wiki-m61-ai1331","wiki-m163-ai2569","wiki-m214-ai3746","wiki-m269-ai4893","wiki-m317-ai5933")] if args.track=="campaign" else
      ["tower:"+str(f) for f in (20,21,99,100,101,199,200,349,350,499,500)])-fixture_keys)
    status["measurementComplete"]=not status["missingAnchors"] and all(x["n"]==24 for x in probes) and not errors
    emit({"final":{k:v for k,v in status.items() if k!="probes"},"probeCount":len(probes)})
    assert not errors,errors
finally:
    write_status()
    server.shutdown();server.server_close()
    if path is not None:path.unlink(missing_ok=True)
