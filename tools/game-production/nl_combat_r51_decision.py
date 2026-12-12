#!/usr/bin/env python3
"""R5.1 decision-only native lab: no runtime/economy/Save edits, no second resolver.
Close the invalid stage5 oracle and distinguish source scale candidates on earned anchors.
"""
from pathlib import Path
from datetime import datetime, timezone
import argparse, hashlib, json, shutil, subprocess, tempfile
from playwright.sync_api import sync_playwright
from nl_combat_r4_targeted import ROOT, SOURCE_SHA, instrument, MEASURE

OUT=ROOT/"qa/nl-combat-r51"
OUT.mkdir(parents=True,exist_ok=True)
BASE_HTML="d835c6770009fa9760c6aaf561d3203fd9db7f0a105ea4b58e5be6b6cb056ec0"
R9_SOURCE="7a7e44ea44e357b8c74113e0c17d3cf7cc085ec2"
R9_HTML="ec0a4b0fbc4c108944c1a8d99385f330a36cfcf4f383b7dee5116a9193306303"
ANCHORS={
    "npc-wiki-m163-ai2569.fixture.json":"e2b9fb25346b4ae310d587b004b06a7e333975e8028044e322f28dc2cabcda1d",
    "tower-500.fixture.json":"9b74cc05ce51fdd27001f83463401d47c3e725d7c4e94d8418f72413428f5d71",
}
SEEDS=(8675309,8780038,8884767)
POWERS=(1.,1.2,1.4,1.6,1.8,2.)
PRESETS=("spear-van","shield-van")
PROFILES=(None,"conservative","expressive")
def sha(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()
def unique(root,name):
    rows=list(root.rglob(name))
    assert len(rows)==1,(name,rows)
    return rows[0]
def fixture(root,name,digest):
    f=unique(root,name)
    assert sha(f)==digest,(name,"hash drift")
    summary=json.loads((f.parent/"summary.json").read_text(encoding="utf-8"))
    data=json.loads(f.read_text(encoding="utf-8"))
    assert summary["sha"]==R9_SOURCE and summary["html_sha256"]==R9_HTML
    assert {x["fixtureSha256"] for x in summary["probes"] if x["key"]==data["key"]}=={digest}
    assert data["save"]["version"]==5
    return data
EARLY_SETUP=r"""({power,preset,seed})=>{
 const q=__P2_QA__,g=structuredClone(window.__NL_R51_FRESH__);
 q.closeBattle('city');g.formation=preset.split('-')[0];g.p3PresetId=preset;
 q.setGame(g);
 const ready=q.getGame();
 if(ready.slots.join('|')!==g.slots.join('|')||ready.formation!==g.formation||ready.p3PresetId!==preset)throw Error('early restore drift');
 q.setEncounterPower(5,power);window.__NL_R5_SCALE_PROFILE__=null;
 window.__NL_R5_UNCAP_PROBE__=false;window.__NL_R4_TRACE__={base:[],mobile:[]};
 q.beginBattle(5,'campaign');const b=q.debugBattle();
 if(!b||b.stage!==5||b.finished||b.replay)throw Error('legacy stage5 launch drift');
 b.seed=seed;b.next=Date.now()+999999;q.skipBattle();
 return {slots:ready.slots,owned:ready.roster.map(id=>({id,level:ready.hero[id].level,troops:ready.hero[id].troops,gear:ready.gear?.[id]||null}))};
}"""
EARNED_SETUP=r"""({fixture,profile,seed})=>{
 const q=__P2_QA__,c=__NL_CONTENT_C_QA__,g=structuredClone(fixture.save);
 q.closeBattle('city');
 // Exclude only obsolete historical replay snapshots from the disposable
 // analysis copy; use exactly the earned progression, troops, resources,
 // hero development and equipment. No recruitment, replenishment or grants.
 g.battleReports=[];q.setGame(g);
 const ready=q.getGame(),team=ready.slots.filter(Boolean);
 if(ready.version!==5||ready.p3PresetId!==g.p3PresetId||
 ready.slots.join('|')!==g.slots.join('|')||
 ['silver','grain','reserve'].some(k=>ready[k]!==g[k])||
 team.some(id=>!g.hero[id]||ready.hero[id].troops!==g.hero[id].troops||ready.hero[id].level!==g.hero[id].level||
 JSON.stringify(ready.gear[id]||{})!==JSON.stringify(g.gear[id]||{})))throw Error('earned core restore drift');
 window.__NL_R5_SCALE_PROFILE__=profile;window.__NL_R5_UNCAP_PROBE__=false;
 window.__NL_R4_TRACE__={base:[],mobile:[]};
 if(fixture.kind==='npc'){
   if(!c.readyNpc(fixture.id))return {launched:false,reason:'NPC_GATE_CLOSED'};
   c.startNpc(fixture.id);
 }else{
   if(c.floor()+1!==fixture.id)return {launched:false,reason:'TOWER_PREDECESSOR_DRIFT'};
   c.startTower();
 }
 const b=q.debugBattle();
 if(!b||b.finished||b.replay)return {launched:false,reason:'NATIVE_GATE_NOT_LAUNCHED'};
 if(fixture.kind==='npc'?b.nlContentC?.id!==fixture.id:(b.nlContentC?.floor??b.stage)!==fixture.id)throw Error('earned target drift');
 b.seed=seed;b.next=Date.now()+999999;q.skipBattle();
 return {launched:true,slots:ready.slots,preset:ready.p3PresetId,owned:team.map(id=>({id,level:ready.hero[id].level,troops:ready.hero[id].troops,gear:ready.gear?.[id]||null}))};
}"""
def main(evidence,r9):
    source=ROOT/"index.html"
    assert sha(source)==BASE_HTML,"R5.1 decision requires exact unchanged R5 canonical build"
    save420=unique(evidence,"save-420-before.json")
    assert sha(save420)==SOURCE_SHA
    fixed=json.loads(save420.read_text(encoding="utf-8"))["lastTick"]
    fixtures={name:fixture(r9,name,digest) for name,digest in ANCHORS.items()}
    result={"head":subprocess.check_output(["git","rev-parse","HEAD"],cwd=ROOT,text=True).strip(),"canonicalSha256":BASE_HTML,"fixtureHashes":ANCHORS,"stage5":[],"earned":[],"stage5Candidates":[],"classification":"TARGETED_DECISION_ONLY_NO_RUNTIME_CHANGE"}
    errors=[]
    def measure(page,meta):
        row={**meta,**page.evaluate(MEASURE)}
        assert row["finished"] and row["reportOK"] and row["version"]==5 and row["integerHp"],meta
        # Compact durable receipt; keep actual native events and raw hits for
        # the disputed scale/target interactions, no duplicated full Saves.
        print("R51",json.dumps({k:row[k] for k in ("stage","seed","won","rounds","casualties","survival","traceSummary")}|{k:meta[k] for k in ("power","preset","profile","anchor") if k in meta},ensure_ascii=False),flush=True)
        return row
    def paired(rows):
        base=rows[0]
        for row in rows[1:]:
            assert row["opening"]["e"]==base["opening"]["e"] and row["owned"]==base["owned"] and row["slots"]==base["slots"],"paired opponent/roster drift"
    try:
        with tempfile.TemporaryDirectory(prefix="nl-r51-") as tmp:
            target=Path(tmp)/"index.html"
            target.write_text(instrument(source.read_text(encoding="utf-8")),encoding="utf-8")
            result["instrumentedSha256"]=sha(target)
            with sync_playwright() as p:
                options={"headless":True,"args":["--no-sandbox","--disable-dev-shm-usage"]}
                if shutil.which("chromium"):options["executable_path"]=shutil.which("chromium")
                browser=p.chromium.launch(**options)
                def open_page(ms):
                    page=browser.new_page(viewport={"width":1280,"height":720})
                    page.add_init_script("window.__P2_ENABLE_QA__=true;")
                    page.clock.set_fixed_time(datetime.fromtimestamp(ms/1000,timezone.utc))
                    page.on("pageerror",lambda e:errors.append(str(e)))
                    page.goto(target.as_uri(),wait_until="domcontentloaded",timeout=180000)
                    page.wait_for_function("!!window.__P2_QA__ && !!window.__P3_QA__ && !!window.__NL_CONTENT_C_QA__",timeout=60000)
                    return page
                page=open_page(fixed)
                page.evaluate("""()=>{
                 const q=__P2_QA__,g=q.getGame();
                 g.roster=['guan','zhang','liu','zhuge','huang'];
                 for(const id of g.roster){g.hero[id]=g.hero[id]||{level:5,xp:0,troops:220};Object.assign(g.hero[id],{level:5,xp:0,troops:220});}
                 g.slots=[...g.roster,null,null,null,null];g.troopModes={};
                 g.grain=1000000;g.silver=1000000;g.iron=1000000;g.cleared=[1,2,3,4];
                 q.setGame(g);__P3_QA__.assign('spear-van');window.__NL_R51_FRESH__=structuredClone(q.getGame());
                }""")
                def run_power(power,seeds):
                    allrows=[]
                    for seed in seeds:
                        pair=[]
                        for preset in PRESETS:
                            meta={"power":power,"preset":preset,"seed":seed}
                            row=measure(page,meta|page.evaluate(EARLY_SETUP,meta));pair.append(row);result["stage5"].append(row)
                        paired(pair);allrows.extend(pair)
                    wins={preset:sum(r["won"] for r in allrows if r["preset"]==preset) for preset in PRESETS}
                    return wins
                # Pre-register: do not force a specific winning family, do not
                # search random seeds for a desired result. Highest candidate
                # power where >=2/3 wins versus <=1/3, then three held-out seeds.
                for power in POWERS:
                    wins=run_power(power,SEEDS)
                    result["stage5Candidates"].append({"power":power,"wins":wins,"n":3})
                candidates=[x for x in result["stage5Candidates"] if max(x["wins"].values())>=2 and min(x["wins"].values())<=1]
                if candidates:
                    selected=max(candidates,key=lambda x:x["power"])
                    holdout=run_power(selected["power"],tuple(8675309+i*104729 for i in (3,4,5)))
                    winner=max(selected["wins"],key=selected["wins"].get);loser=next(p for p in PRESETS if p!=winner)
                    result["stage5Decision"]={"candidate":selected,"holdoutWins":holdout,"winner":winner,"loser":loser,"confirmed":holdout[winner]>=2 and holdout[loser]<=1}
                else:
                    result["stage5Decision"]={"confirmed":False,"reason":"NO_SPLIT_IN_PREDECLARED_POWER_BANDS"}
                page.close()
                for name,f in fixtures.items():
                    page=open_page(f["time"])
                    for seed in SEEDS:
                        pair=[]
                        for profile in PROFILES:
                            meta={"anchor":f["key"],"seed":seed,"profile":profile or "current"}
                            setup=page.evaluate(EARNED_SETUP,{"fixture":f,"profile":profile,"seed":seed})
                            if not setup["launched"]:
                                result["earned"].append(meta|setup);continue
                            row=measure(page,meta|setup);result["earned"].append(row);pair.append(row)
                        if len(pair)==3:
                            paired(pair)
                            assert all(r["opening"]["p"]==pair[0]["opening"]["p"] for r in pair),"scale altered starting stats"
                    page.close()
                browser.close()
        assert not errors,errors
        result["completed"]=True
    finally:
        result["errors"]=errors
        (OUT/"receipt.json").write_text(json.dumps(result,ensure_ascii=False,indent=2),encoding="utf-8")
if __name__=="__main__":
    a=argparse.ArgumentParser();a.add_argument("--evidence",type=Path,required=True);a.add_argument("--r9",type=Path,required=True)
    args=a.parse_args();main(args.evidence,args.r9)
