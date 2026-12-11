#!/usr/bin/env python3
"""R9.1 owner-approved targeted QA, not a runtime implementation.

Reuse exact R9 earned Save artifacts; test only enemy HP in an isolated native
P2 battle. Separately reproduce the campaign reload with diagnostic evidence.
"""
import argparse, ast, hashlib, json, os, shutil, subprocess, sys, tempfile
from pathlib import Path
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from threading import Thread
from functools import partial
from playwright.sync_api import sync_playwright

ROOT=Path(__file__).resolve().parents[1]
ORIGINAL=ROOT/"qa/nl_r9_native_calibration.py"
BASE=ROOT/"qa/nl_progression_90d.py"
EXPECTED_HTML="ec0a4b0fbc4c108944c1a8d99385f330a36cfcf4f383b7dee5116a9193306303"
R9_SHA="7a7e44ea44e357b8c74113e0c17d3cf7cc085ec2"
SAVE_KEY="muu_dinh_tam_quoc_v1"
OUT=ROOT/"qa/nl-r91"
PRESETS=("spear-van","shield-thu","goose-dieu")
NPC={
 "npc:wiki-m3-ai116":(2.17,4.71),
 "npc:wiki-m33-ai690":(2.92,8.53),
 "npc:wiki-m61-ai1331":(2.49,6.18),
 "npc:wiki-m163-ai2569":(1.86,3.46),
}
TOWER={"tower:100":(1.12,.90,1.35),"tower:200":(1.53,1.23,1.84),
 "tower:350":(2.50,2.00,3.00),"tower:500":(3.00,2.40,3.60)}

def exact_replace(s,a,b):
    assert s.count(a)==1,("anchor drift",a[:180],s.count(a))
    return s.replace(a,b,1)

def constants(path,names):
    found={}
    for node in ast.parse(path.read_text(encoding="utf-8")).body:
        if isinstance(node,ast.Assign):
            for target in node.targets:
                if isinstance(target,ast.Name) and target.id in names:
                    found[target.id]=ast.literal_eval(node.value)
    assert set(found)==set(names)
    return found

def dump(path,data):
    path.parent.mkdir(parents=True,exist_ok=True)
    path.write_text(json.dumps(data,ensure_ascii=False,indent=2),encoding="utf-8")

def emit(data):
    print("R91 "+json.dumps(data,ensure_ascii=False,separators=(",",":")),flush=True)

def sha256(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()

def verify_html():
    actual=sha256(ROOT/"index.html")
    emit({"canonicalHtml":actual,"expected":EXPECTED_HTML})
    assert actual==EXPECTED_HTML,("canonical HTML differs from exact R9 evidence",actual)

# Preserve native P2 resolver, native reward authority and the original R9
# legal fixture restore/formation checks. Factor 1 is exact original baseline.
def candidate_lab():
    js=constants(ORIGINAL,["LAB"])["LAB"]
    js=exact_replace(js,"window.__NL_R9_probe=({fixture,preset,seed})=>{",
        "window.__NL_R9_probe=({fixture,preset,seed,hpFactor=1})=>{")
    js=exact_replace(js,"b.seed=seed;const opening=window.__NL_R9_open(b);",
        """b.seed=seed;
   const originalOpening=window.__NL_R9_open(b);
   if(!Number.isFinite(hpFactor)||hpFactor<.5||hpFactor>10)return {error:'HP_FACTOR_RANGE'};
   if(hpFactor!==1){
     for(const u of b.e){u.maxHp=Math.max(1,Math.round(u.maxHp*hpFactor));
       u.hp=Math.max(1,Math.round(u.hp*hpFactor));}
     b.opening=p2Snapshot();
   }
   const opening=window.__NL_R9_open(b);""")
    js=exact_replace(js,"q.closeBattle('city');return {seed,preset,...result};",
        """const troopLosses=structuredClone(game.battleReports[0]?.troopLosses||[]);
   q.closeBattle('city');return {seed,preset,hpFactor,originalOpening,troopLosses,...result};""")
    # The following branch uses the existing campaign pre-battle earned save
    # at gate 320, not the unavailable day420 save. Compare actual paid
    # recruitment/fill calls, stop on first loss, never fabricate clearance.
    js=exact_replace(js,"})()\n",
        """window.__NL_R91_replenish=({fixture,policy})=>{
   const q=window.__P2_QA__,c=window.__NL_CONTENT_C_QA__;
   q.closeBattle('city');window.__NL_VIRTUAL_NOW__=fixture.time;
   q.setGame(structuredClone(fixture.save));
   if(!legal(q.getGame())||digest(q.getGame())!==digest(fixture.save))
     return {error:'RESTORE_DRIFT'};
   const team=game.slots.filter(Boolean),wallet=()=>({silver:game.silver,grain:game.grain,
     reserve:game.reserve,orders:game.nlClassicA?.orders,troops:Object.fromEntries(team.map(id=>[id,game.hero[id].troops]))});
   const start=wallet(),rows=[];
   const maxFights=Math.min(5,Math.max(0,10-(game.activity?.counts?.battle||0)));
   for(let i=0;i<maxFights;i++){
     const before=wallet(),calls=[];
     if(policy==='paid-refill')for(const id of team){
       for(let j=0;j<5;j++){
         if(game.reserve<160){
           const a=wallet();q.enlist();const z=wallet();
           calls.push({kind:'enlist',reserve:z.reserve-a.reserve,silver:a.silver-z.silver,grain:a.grain-z.grain});
         }
         const old=game.hero[id].troops,r=game.reserve;
         q.giveTroops(id);const gain=game.hero[id].troops-old;
         calls.push({kind:'fill',id,gain,reserveSpent:r-game.reserve});
         if(gain<=0)break;
       }
     }
     const ready=wallet(),target=i===0?fixture.id:c.nextNpc()?.n?.id;
     if(!target||!c.readyNpc(target)){rows.push({i,error:'NO_LEGAL_TARGET',calls,before,ready});break;}
     c.startNpc(target);const b=q.debugBattle();
     if(!b||b.finished||b.replay||b.nlContentC?.id!==target){
       rows.push({i,error:'LAUNCH_FAILED',target,calls,before,ready});break;
     }
     b.seed=(8675309+i*104729)>>>0;
     const opening=window.__NL_R9_open(b);q.skipBattle();
     const result=window.__NL_R9_measure(b,opening,false);
     const losses=structuredClone(game.battleReports[0]?.troopLosses||[]);
     const after=wallet();rows.push({i,target,calls,before,ready,after,losses,result});
     q.closeBattle('city');
     if(!result.won||!result.reportOK)break;
   }
   return {policy,start,closing:wallet(),maxFights,rows};
 };
})()
""")
    return js

def sensitivity(evidence):
    verify_html()
    out=OUT/"sensitivity";out.mkdir(parents=True,exist_ok=True)
    refs={};prior={}
    for track in ("campaign","tower"):
        dirs=list(evidence.glob("nl-r9-"+track+"-*"))
        assert len(dirs)==1,(track,dirs)
        d=dirs[0];s=json.loads((d/"summary.json").read_text(encoding="utf-8"))
        assert s["sha"]==R9_SHA and s["html_sha256"]==EXPECTED_HTML
        for f in d.glob("*.fixture.json"):
            item=json.loads(f.read_text(encoding="utf-8"))
            expected={x["fixtureSha256"] for x in s["probes"] if x["key"]==item["key"]}
            assert expected=={sha256(f)},("fixture hash mismatch",f)
            refs[item["key"]]=(f,item)
        with (d/"seed-probes.jsonl").open(encoding="utf-8") as lines:
            for line in lines:
                x=json.loads(line);m=x["summary"]
                for r in x["records"]:
                    if not r.get("error") and r.get("reportOK"):
                        prior[(m["key"],m["preset"],r["seed"])]=r
    assert set(NPC)|set(TOWER)|{"npc:wiki-m214-ai3746","tower:20","tower:21"}<=set(refs)
    base=constants(BASE,["ANCHOR","CLOCK"])
    js=candidate_lab()
    html=(ROOT/"index.html").read_text(encoding="utf-8")
    fixture_html=exact_replace(html,base["ANCHOR"],
        "if(window.__P2_ENABLE_QA__){"+js+";}\n"+base["ANCHOR"])
    del html
    class Quiet(SimpleHTTPRequestHandler):
        def log_message(self,*args):pass
    server=ThreadingHTTPServer(("127.0.0.1",0),partial(Quiet,directory=str(ROOT)))
    Thread(target=server.serve_forever,daemon=True).start()
    errors=[];summaries=[];path=None
    status={"htmlSha256":EXPECTED_HTML,"r9Source":R9_SHA,"candidateResults":summaries,
      "errors":errors,"classification":"QA_ONLY_HP_SENSITIVITY_NOT_RUNTIME_APPROVAL"}
    try:
        with tempfile.NamedTemporaryFile(mode="w",encoding="utf-8",suffix=".html",prefix=".nl-r91-",dir=ROOT,delete=False) as fp:
            fp.write(fixture_html);path=Path(fp.name)
        del fixture_html
        with sync_playwright() as p:
            launch={"headless":True,"args":["--no-sandbox","--disable-dev-shm-usage"]}
            if shutil.which("chromium"):launch["executable_path"]=shutil.which("chromium")
            b=p.chromium.launch(**launch);ctx=b.new_context(viewport={"width":1280,"height":720})
            ctx.add_init_script(base["CLOCK"])
            page=ctx.new_page();page.on("pageerror",lambda e:errors.append(str(e)))
            page.goto(f"http://127.0.0.1:{server.server_port}/{path.name}",wait_until="domcontentloaded",timeout=180000)
            assert page.evaluate("typeof window.__NL_R9_probe==='function' && typeof window.__NL_R91_replenish==='function'")
            targets={**NPC,**TOWER}
            # Controls: two exact prior seeds per preset, then 24 central
            # candidate seeds, eight seeds per bracket. Reuse prior full
            # baseline; no rerun of the 5,063 NPC/500-floor trajectory.
            targets.update({"npc:wiki-m214-ai3746":(),"tower:20":(),"tower:21":()})
            with (out/"trials.jsonl").open("w",encoding="utf-8") as log:
                for key,levels in targets.items():
                    fpath,f=refs[key]
                    for preset in PRESETS:
                        for j,factor in enumerate((1.0,*levels)):
                            count=2 if j==0 else 24 if j==1 else 8
                            results=[]
                            for i in range(count):
                                seed=(8675309+i*104729)&0xffffffff
                                old=prior[(key,preset,seed)]
                                r=page.evaluate("x=>window.__NL_R9_probe(x)",
                                    {"fixture":f,"preset":preset,"seed":seed,"hpFactor":factor})
                                assert not r.get("error"),(key,preset,factor,r)
                                assert r["finished"] and r["reportOK"],(key,preset,factor,"native report invalid")
                                assert r["originalOpening"]==old["opening"],(key,preset,seed,"baseline opening drift")
                                assert r["opening"]["p"]==r["originalOpening"]["p"],"player stats changed"
                                for a,z in zip(r["originalOpening"]["e"],r["opening"]["e"]):
                                    assert {k:v for k,v in a.items() if k not in ("hp","maxHp")}=={k:v for k,v in z.items() if k not in ("hp","maxHp")}, "non-HP enemy field changed"
                                    assert abs(z["maxHp"]-a["maxHp"]*factor)<=1 and abs(z["hp"]-a["hp"]*factor)<=1
                                if factor==1:
                                    for k in ("won","rounds","turns","survival","totals","final"):
                                        assert r[k]==old[k],(key,preset,seed,k,"exact seed baseline drift")
                                if i!=0 and r["won"]:r.pop("trace",None)
                                results.append(r)
                                log.write(json.dumps({"key":key,"fixtureSha256":sha256(fpath),"trial":r},ensure_ascii=False)+"\n");log.flush()
                            mean=lambda k:sum(k(r) for r in results)/len(results)
                            losses=lambda r:sum(x["casualties"] for x in r["troopLosses"])
                            m={"key":key,"preset":preset,"factor":factor,"n":len(results),
                                "wins":sum(r["won"] for r in results),
                                "meanRounds":mean(lambda r:r["rounds"]),
                                "meanTurns":mean(lambda r:r["turns"]),
                                "meanSurvival":mean(lambda r:r["survival"]["p"]),
                                "meanCasualties":mean(losses),
                                "meanNetHpLoss":mean(lambda r:r["totals"]["p"]["netHpLoss"]),
                                "meanEnemyHp":mean(lambda r:sum(u["maxHp"] for u in r["opening"]["e"]))}
                            summaries.append(m);emit({"candidate":m});dump(out/"summary.json",status)
            late=refs["npc:wiki-m214-ai3746"][1]
            policies=[]
            for policy in ("no-between-fight-refill","paid-refill"):
                r=page.evaluate("x=>window.__NL_R91_replenish(x)",{"fixture":late,"policy":policy})
                assert not r.get("error"),r
                policies.append(r)
                emit({"refill":{k:v for k,v in r.items() if k!="rows"},
                      "trials":[{"id":x.get("target"),"won":x.get("result",{}).get("won"),
                                 "before":x.get("before"),"ready":x.get("ready"),"after":x.get("after"),
                                 "error":x.get("error")} for x in r["rows"]]})
            dump(out/"replenishment.json",policies)
            status["replenishmentMeasured"]=True
            assert not errors,errors
            ctx.close();b.close()
        status["completed"]=True
    finally:
        dump(out/"summary.json",status)
        server.shutdown();server.server_close()
        if path:path.unlink(missing_ok=True)

STORAGE_WATCH=r"""
(()=>{
 const original=Storage.prototype.setItem,key='muu_dinh_tam_quoc_v1';
 window.__NL_R91_storage={failures:0,attempts:0,last:[]};
 Storage.prototype.setItem=function(k,v){
   const track=this===window.localStorage&&String(k)===key;
   if(track)window.__NL_R91_storage.attempts++;
   try{
     const result=original.apply(this,arguments);
     if(track){window.__NL_R91_storage.last.push({ok:true,chars:String(v).length});}
     return result;
   }catch(e){
     if(track){window.__NL_R91_storage.failures++;
       window.__NL_R91_storage.last.push({ok:false,chars:String(v).length,name:e.name,message:e.message});}
     throw e;
   }finally{
     if(track&&window.__NL_R91_storage.last.length>12)window.__NL_R91_storage.last.shift();
   }
 };
})()
"""

SAVE_BLOCK=r'''                        info=page.evaluate("""()=>{const q=window.__P2_QA__,g=structuredClone(q.getGame());
                          const persisted=q.persist();sessionStorage.setItem('nl-qa-virtual-clock',String(window.__NL_VIRTUAL_NOW__));
                          const raw=localStorage.getItem('muu_dinh_tam_quoc_v1');
                          return {before:g,raw,persisted:persisted??null,time:window.__NL_VIRTUAL_NOW__,
                            writes:structuredClone(window.__NL_R91_storage),
                            serializedChars:JSON.stringify(g).length,storedChars:raw?.length??0,
                            reportChars:JSON.stringify(g.battleReports||[]).length};}""")
                        page.reload(wait_until="domcontentloaded",timeout=180000)
                        after_full=page.evaluate("()=>window.__P2_QA__.getGame()")
                        def project(g):
                            return {"version":g.get("version"),"slots":g.get("slots"),"hero":g.get("hero"),
                              "gear":g.get("gear"),"cleared":g.get("cleared"),"mobile":g["nlContentC"].get("cleared"),
                              "tower":g.get("towerFloor"),"extra":g["nlContentC"].get("extraFloor"),
                              "silver":g.get("silver"),"grain":g.get("grain")}
                        saved=project(info["before"]);after=project(after_full)
                        raw_game=json.loads(info["raw"]) if info["raw"] else None
                        def delta(a,b,path="",limit=80):
                            if limit<=0 or a==b:return []
                            if isinstance(a,dict) and isinstance(b,dict):
                                out=[]
                                for k in sorted(a.keys()|b.keys()):
                                    if k not in a or k not in b:out.append({"path":path+"/"+k,"missing":"before" if k not in a else "after"})
                                    else:out.extend(delta(a[k],b[k],path+"/"+k,limit-len(out)))
                                    if len(out)>=limit:break
                                return out[:limit]
                            if isinstance(a,list) and isinstance(b,list):
                                if len(a)!=len(b):return [{"path":path,"beforeLength":len(a),"afterLength":len(b)}]
                                out=[]
                                for i,(x,y) in enumerate(zip(a,b)):
                                    out.extend(delta(x,y,path+"/"+str(i),limit-len(out)))
                                    if len(out)>=limit:break
                                return out[:limit]
                            return [{"path":path,"before":str(a)[:180],"after":str(b)[:180]}]
                        checkpoint={k:v for k,v in info.items() if k not in ("before","raw")}
                        checkpoint.update({"day":day,"changedFields":[k for k in saved if saved[k]!=after[k]],
                          "beforeToReloadDiff":delta(saved,after),
                          "beforeToStoredDiff":delta(saved,project(raw_game)) if raw_game and isinstance(raw_game.get("nlContentC"),dict) else None,
                          "storedToReloadDiff":delta(project(raw_game),after) if raw_game and isinstance(raw_game.get("nlContentC"),dict) else None})
                        with (OUT/"save-diagnostics.jsonl").open("a",encoding="utf-8") as diagnostic:
                            diagnostic.write(json.dumps(checkpoint,ensure_ascii=False)+"\n")
                        emit({"saveDiagnostic":checkpoint})
                        if saved!=after or day==420 or info["writes"]["failures"]:
                            dump(OUT/("save-"+str(day)+"-before.json"),info["before"])
                            dump(OUT/("save-"+str(day)+"-reload.json"),after_full)
                            if info["raw"] is not None:(OUT/("save-"+str(day)+"-stored.json")).write_text(info["raw"],encoding="utf-8")
                        if saved==after and day>=390:
                            dump(OUT/"last-good-earned-checkpoint.json",{"day":day,"time":info["time"],"save":after_full})
                        assert saved==after,("Save reload drift",day,checkpoint["changedFields"])'''

def diagnose():
    verify_html()
    OUT.mkdir(parents=True,exist_ok=True)
    # Reuse the exact R9 trajectory; omit independent seed-fork calculations
    # which never change earned state. Stop at the original day420 failure.
    # Execute only a temporary QA-source transformation; no repository runtime
    # or canonical HTML edits, no weakened reload assertion.
    source=ORIGINAL.read_text(encoding="utf-8")
    source=exact_replace(source,'OUT=ROOT/"qa"/("nl-r9-"+args.track)','OUT=ROOT/"qa"/"nl-r91"/"save"')
    source=exact_replace(source,'driver=constants["DRIVER"]',
        'constants["CLOCK"]+="\\n"+'+repr(STORAGE_WATCH)+'\ndriver=constants["DRIVER"]')
    source=exact_replace(source,
        "battles.push({measurement:window.__NL_R9_measure(b,opening,false),kind,id:b.nlContentC?.id||String(b.stage),",
        "battles.push({measurement:window.__NL_R9_measure(b,opening,false),troopLosses:structuredClone(report?.troopLosses||[]),kind,id:b.nlContentC?.id||String(b.stage),")
    source=exact_replace(source,'summary["battles"]=len(battles);summary["wins"]=sum(b["won"] for b in battles)',
        '''summary["battles"]=len(battles);summary["wins"]=sum(b["won"] for b in battles)
                    summary["replenishment"]={k:row["ledger"].get(k) for k in ("enlist","troop-fill")}
                    summary["reserve"]=row["reserve"]
                    summary["casualties"]=sum(u["casualties"] for b in battles for u in b["troopLosses"])''')
    source=exact_replace(source,'for f in page.evaluate("()=>window.__NL_R9_take()"):',
        'for f in page.evaluate("()=>window.__NL_R9_take()"):\n                        continue  # no repeated seed forks in Save diagnostic')
    a=source.index("                        saved=page.evaluate(")
    end='                        assert saved==after,("Save reload drift",day)'
    assert source.count(end)==1
    b=source.index(end,a)+len(end)
    source=source[:a]+SAVE_BLOCK+source[b:]
    source=exact_replace(source,'status["measurementComplete"]=not status["missingAnchors"] and all(x["n"]==24 for x in probes) and not errors',
        'status["measurementComplete"]=False;status["diagnosticOnly"]=True')
    compile(source,str(ORIGINAL),"exec")
    sys.argv=[str(ORIGINAL),"--track","campaign","--days","420"]
    exec(compile(source,str(ORIGINAL),"exec"),{"__name__":"__main__","__file__":str(ORIGINAL),"dump":dump})

if __name__=="__main__":
    parser=argparse.ArgumentParser()
    parser.add_argument("--mode",choices=("sensitivity","save"),required=True)
    parser.add_argument("--evidence",type=Path)
    args=parser.parse_args()
    if args.mode=="sensitivity":
        assert args.evidence is not None
        sensitivity(args.evidence)
    else:diagnose()
