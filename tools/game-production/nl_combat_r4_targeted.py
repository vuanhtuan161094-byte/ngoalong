#!/usr/bin/env python3
"""R4 targeted native tactical design measurements, no production changes."""
from pathlib import Path
from datetime import datetime, timezone
import argparse, hashlib, json, shutil, subprocess, tempfile
from playwright.sync_api import sync_playwright

ROOT=Path(__file__).resolve().parents[2]
OUT=ROOT/"qa"/"nl-combat-r4"
OUT.mkdir(parents=True,exist_ok=True)
SOURCE_SHA="939bc188ace1be07cfd8ae75efc31814ee6413ab3bc3314f9ec663ea2da55e90"

def once(s,old,new):
    if s.count(old)!=1:
        raise ValueError("R4 measurement anchor drift: "+old[:150])
    return s.replace(old,new,1)

def instrument(s):
    # Add external measurements only. Do not change hit object, combat state,
    # random sequence, ordering, native formula, or Save/receipt authority.
    a="return {team:t.team,slot:t.slot,number:'-'+actual,amount:actual,crit:critical,kind};"
    s=once(s,a,"""if(opts.nlR5RawProbe)opts.nlR5RawProbe.raw=damage;
    if(window.__NL_R4_TRACE__)window.__NL_R4_TRACE__.base.push({
      actor:a.id,actorTeam:a.team,actorSlot:a.slot,target:t.id,targetTeam:t.team,targetSlot:t.slot,
      round:battle?.round,kind,mult,attackerPower,defenderPower,advantage,variance,critical,
      beforeHp:t.hp+actual,raw:damage,applied:actual
    });
    """+a)
    # Optional D39 candidate uses the SAME raw hit calculation, no extra RNG.
    # Only the temporary instrumented HTML can select it.
    s=once(s," let hit;\n if(skillAccuracy", " let hit;\n if(window.__NL_R5_UNCAP_PROBE__===true)opts={...opts,nlR5RawProbe:{}};\n if(skillAccuracy")
    b="const rawDamage=baseRawDamage*(100+moraleBonus)/100;"
    s=once(s,b,"""const rawDamage=(window.__NL_R5_UNCAP_PROBE__===true&&baseRawDamage>0&&Number.isFinite(opts.nlR5RawProbe?.raw)?opts.nlR5RawProbe.raw:baseRawDamage)*(100+moraleBonus)/100;
    """+"""
    if(window.__NL_R4_TRACE__)window.__NL_R4_TRACE__.mobile.push({
      actor:attacker.id,actorTeam:attacker.team,actorSlot:attacker.slot,
      target:target.id,targetTeam:target.team,targetSlot:target.slot,
      round:battle?.round,kind,skill:attacker.skill,
      beforeHp,baseApplied:baseRawDamage,afterMorale:rawDamage,
      morale:castMorale,moraleBonus,mult,vectorMultiplier,purificationMultiplier,
      baiRenMultiplier,nghiaTuyetMultiplier,dragonAttackMultiplier,
      bountyDamageMultiplier,progressiveDamageMultiplier,fortuneMultiplier,
      fireGodDamageMultiplier,tauntFactor,guardFactor,
      hit
    });
    """)
    return s

MEASURE=r"""()=>{
 const q=__P2_QA__,b=q.debugBattle(),report=q.getGame().battleReports[0],trace=window.__NL_R4_TRACE__;
 const n=x=>Number.isFinite(x)?x:0;
 const compact=u=>({id:u.id,slot:u.slot,team:u.team,troop:u.troop,type:u.type,hp:u.hp,maxHp:u.maxHp,
  atk:u.atk,catk:u.catk,matk:u.matk,def:u.def,tdef:u.tdef,mdef:u.mdef,morale:u.morale,skill:u.skill});
 const stats={},events=[];
 let prev=b.opening;
 const prevMap=(st,t)=>Object.fromEntries((st?.[t]||[]).map(u=>[u.slot,u]));
 for(const [i,e] of b.events.entries()){
  const k=e.actorTeam+':'+e.actorSlot;
  const actor=(e.state?.[e.actorTeam]||[]).find(u=>u.slot===e.actorSlot);
  const st=stats[k]||(stats[k]={id:actor?.id||e.actor,team:e.actorTeam,slot:e.actorSlot,
   actions:0,casts:0,firstCast:null,damage:0,healing:0,alliedMoraleNet:0,hostileMoraleLoss:0,control:0,targets:{}});
  st.actions++;
  if(e.skill&&['skill','drum','dancer'].includes(e.mode)){
   st.casts++;if(st.firstCast===null)st.firstCast=e.round;
  }
  const change=[];
  for(const team of ['p','e']){
   const old=prevMap(prev,team);
   for(const u of e.state?.[team]||[]){
    const a=old[u.slot];if(!a)continue;
    const delta=n(u.morale)-n(a.morale);
    const gained=(u.effects||[]).filter(z=>!(a.effects||[]).some(y=>y.kind===z.kind&&n(y.turns)>=n(z.turns)&&n(y.stacks)>=n(z.stacks)));
    if(delta>0&&team===e.actorTeam&&u.slot!==e.actorSlot)st.alliedMoraleNet+=delta;
    if(delta<0&&team!==e.actorTeam&&u.hp>0&&e.actorTeam)st.hostileMoraleLoss-=delta;
    if(team!==e.actorTeam&&gained.some(z=>['daze','sleep','fear','morale-seal'].includes(z.kind)))st.control++;
    if(delta||gained.length||a.hp!==u.hp)change.push({team,slot:u.slot,id:u.id,hpBefore:a.hp,hpAfter:u.hp,moraleBefore:a.morale,moraleAfter:u.morale,gained:gained.map(z=>z.kind)});
   }
  }
  const hits=(e.hits||[]).map(h=>{
   const team=h.team??h.target?.team,slot=h.slot??h.target?.slot,heal=!!h.heal||h.kind==='heal';
   const amount=Math.max(0,n(h.amount));
   if(heal&&team===e.actorTeam)st.healing+=amount;
   if(!heal&&team!==e.actorTeam&&e.actorTeam){st.damage+=amount;const key=team+':'+slot;st.targets[key]=(st.targets[key]||0)+amount;}
   return {team,slot,kind:h.kind,amount,heal,crit:!!h.crit,block:!!(h.nlEffectBlock||h.mobileSourceShieldBlocked),repeat:h.mobileSourceHitCount||1};
  });
  events.push({index:i,round:e.round,actorId:actor?.id||null,actor:e.actor,team:e.actorTeam,slot:e.actorSlot,mode:e.mode,skill:e.skill,
   ai:e.aiDecision?{target:e.aiDecision.target,targetSlot:e.aiDecision.targetSlot,reason:e.aiDecision.reason,nativeV2:e.aiDecision.nativeV2}:null,
   native:e.nativeV2||null,hits,change});
  if(e.state?.p&&e.state?.e)prev=e.state;
 }
 const sum=(a,k)=>a.reduce((v,u)=>v+n(u[k]),0);
 const losses=report?.troopLosses||[];
 const base=trace.base,mobile=trace.mobile.map(({hit,...x})=>({...x,settled:n(hit.amount),blocked:!!(hit.nlEffectBlock||hit.mobileSourceShieldBlocked)}));
 return {stage:b.stage,mode:b.mode,encounter:b.nlContentC?.id||null,boss:b.nlA1?.identity||null,
  won:!!b.won,finished:!!b.finished,rounds:b.round,turns:b.turns,
  opening:{p:b.opening.p.map(compact),e:b.opening.e.map(compact)},final:{p:b.p.map(compact),e:b.e.map(compact)},
  survival:sum(b.p,'hp')/Math.max(1,sum(b.p,'maxHp')),casualties:sum(losses,'casualties'),losses,
  reportOK:!!report&&report.won===b.won&&losses.every(r=>r.initial-r.casualties===r.remaining),
  version:q.getGame().version,stats:Object.values(stats),events,rawTrace:{base,mobile},
  integerHp:[b.opening,...b.events.map(e=>e.state),{p:b.p,e:b.e}].filter(Boolean).every(st=>['p','e'].every(t=>(st[t]||[]).every(u=>Number.isSafeInteger(u.hp)&&Number.isSafeInteger(u.maxHp)&&u.hp>=0&&u.hp<=u.maxHp))),
  traceSummary:{baseHits:base.length,mobileHits:mobile.length,baseOverkillRows:base.filter(h=>h.raw>h.applied).length,
   baseRaw:sum(base,'raw'),baseApplied:sum(base,'applied'),afterMorale:sum(mobile,'afterMorale'),mobileSettled:sum(mobile,'settled')}};
}"""

def main(evidence):
    raw=(ROOT/"index.html").read_bytes()
    production_sha=hashlib.sha256(raw).hexdigest()
    source=list(evidence.rglob("save-420-before.json"))
    assert len(source)==1 and hashlib.sha256(source[0].read_bytes()).hexdigest()==SOURCE_SHA
    fixture=json.loads(source[0].read_text(encoding="utf-8"))
    # Only a disposable analysis copy loses old history; all earned core fields
    # and original evidence bytes remain unchanged. R10 acceptance is closed.
    fixture["battleReports"]=[]
    fixed=datetime.fromtimestamp(fixture["lastTick"]/1000,timezone.utc)
    result={"head":subprocess.check_output(["git","rev-parse","HEAD"],cwd=ROOT,text=True).strip(),
        "canonicalSha256":production_sha,"earnedFixtureSha256":SOURCE_SHA,
        "classification":"R5_HP_ROOT_FIX_WITH_ISOLATED_SCALE_AND_ORDER_CANDIDATES","trials":[],"earned":None,"earnedCandidates":[]}
    errors=[]
    try:
        with tempfile.TemporaryDirectory(prefix="nl-r4-") as tmp:
            target=Path(tmp)/"index.html"
            measured=instrument(raw.decode("utf-8"))
            target.write_text(measured,encoding="utf-8")
            result["instrumentedSha256"]=hashlib.sha256(target.read_bytes()).hexdigest()
            del raw,measured
            with sync_playwright() as p:
                options={"headless":True,"args":["--no-sandbox","--disable-dev-shm-usage"]}
                if shutil.which("chromium"):options["executable_path"]=shutil.which("chromium")
                browser=p.chromium.launch(**options)
                def open_page():
                    page=browser.new_page(viewport={"width":1280,"height":720})
                    page.add_init_script("window.__P2_ENABLE_QA__=true;")
                    page.clock.set_fixed_time(fixed)
                    page.on("pageerror",lambda e:errors.append(str(e)))
                    page.goto(target.as_uri(),wait_until="domcontentloaded",timeout=180000)
                    page.wait_for_function("!!window.__P2_QA__ && !!window.__P3_QA__",timeout=60000)
                    return page
                page=open_page()
                page.evaluate("""()=>{
                  const q=__P2_QA__,g=q.getGame();
                  g.roster=['guan','zhang','liu','zhuge','huang'];
                  for(const id of g.roster){
                    g.hero[id]=g.hero[id]||{level:5,xp:0,troops:220};
                    Object.assign(g.hero[id],{level:5,xp:0,troops:220});
                  }
                  g.slots=[...g.roster,null,null,null,null];g.troopModes={};
                  g.grain=1000000;g.silver=1000000;g.iron=1000000;
                  g.cleared=[1,2,3,4];
                  q.setGame(g);__P3_QA__.assign('spear-van');
                  window.__NL_R4_FIXTURE__=structuredClone(q.getGame());
                }""")
                for stage in [2,5,8]:
                    for seed in [8675309,8780038,8884767]:
                        for variant in (["baseline"] if stage==2 else ["baseline","family-only","position-only","drum-only"]):
                            setup=page.evaluate("""({stage,seed,variant})=>{
                              const q=__P2_QA__,g=structuredClone(window.__NL_R4_FIXTURE__);
                              q.closeBattle('city');
                              g.cleared=Array.from({length:stage-1},(_,i)=>i+1);
                              if(variant==='family-only'){g.formation='shield';g.p3PresetId='shield-van';}
                              if(variant==='position-only'){
                                const a=g.slots.indexOf('zhang'),b=g.slots.indexOf('liu');
                                [g.slots[a],g.slots[b]]=[g.slots[b],g.slots[a]];
                              }
                              if(variant==='drum-only')g.troopModes={...g.troopModes,liu:'drum'};
                              q.setGame(g);
                              const live=q.getGame();
                              if(live.slots.filter(Boolean).length!==5||live.slots.join('|')!==g.slots.join('|')||
                                live.formation!==g.formation||live.p3PresetId!==g.p3PresetId)
                                throw Error('R4 formation restore drift '+stage+' '+variant);
                              const power=stage===5?2.25:1;
                              q.setEncounterPower(stage,power);
                              window.__NL_R4_TRACE__={base:[],mobile:[]};
                              q.beginBattle(stage,'campaign');const b=q.debugBattle();
                              if(!b||b.replay||b.finished)throw Error('Native encounter unavailable');
                              b.seed=seed;b.next=Date.now()+999999;
                              q.skipBattle();
                              return {stage,seed,variant,power,slots:live.slots,formation:live.formation,preset:live.p3PresetId,
                                troopModes:live.troopModes,owned:live.roster.map(id=>({id,level:live.hero[id].level,troops:live.hero[id].troops,gear:live.gear?.[id]||null}))};
                            }""",{"stage":stage,"seed":seed,"variant":variant})
                            row={**setup,**page.evaluate(MEASURE)}
                            result["trials"].append(row)
                            assert row["finished"] and row["reportOK"] and row["version"]==5 and row["integerHp"],(row["stage"],row["variant"],"HP contract")
                            print("R4",json.dumps({k:row[k] for k in ("stage","seed","variant","won","rounds","casualties","survival","traceSummary")},ensure_ascii=False),flush=True)
                    # Check all paired native opponent stats, owned gear and levels.
                    for seed in [8675309,8780038,8884767]:
                        pair=[r for r in result["trials"] if r["stage"]==stage and r["seed"]==seed]
                        assert len(pair)==(1 if stage==2 else 4)
                        base=pair[0]
                        for other in pair[1:]:
                            assert other["opening"]["e"]==base["opening"]["e"],("enemy drift",stage,seed,other["variant"])
                            assert other["owned"]==base["owned"],("owned drift",stage,seed,other["variant"])
                # Direct boundary probes on the real native hit path: former
                # fractional ghost, ordinary lethal hit, actual P2 ironwall.
                root=page.evaluate("""()=>{
                  const q=__P2_QA__;q.closeBattle('city');q.setGame(structuredClone(window.__NL_R4_FIXTURE__));
                  q.beginBattle(2,'campaign');const b=q.debugBattle();b.next=Date.now()+999999;
                  const a=b.e[0],t=b.p[0],rows=[];
                  for(const hp of [.37760000000002947,1,12]){
                    t.effects=[];t.hp=hp;t.alive=true;b.seed=8675309;
                    const h=q.p2Hit(a,t,'physical',10);
                    rows.push({hp,amount:h.amount,after:t.hp,alive:t.alive});
                  }
                  return rows;
                }""")
                result["rootProbes"]=root
                assert all(x["after"]==0 and not x["alive"] for x in root),root
                page.close()
                # Exact earned day420: independent disposable contexts.
                # Same native paid refill, target, seed; no fake progression.
                for profile,uncap in [(None,False),("conservative",False),("expressive",False),(None,True)]:
                    page=open_page()
                    page.evaluate("x=>{window.__NL_R5_SCALE_PROFILE__=x.profile;window.__NL_R5_UNCAP_PROBE__=x.uncap;}",{"profile":profile,"uncap":uncap})
                    earned=page.evaluate("""g=>{
                  const q=__P2_QA__,c=__NL_CONTENT_C_QA__;
                  q.setGame(g);
                  const start=q.getGame(),team=start.slots.filter(Boolean),calls=[];
                  for(const id of team)for(let i=0;i<5;i++){
                    const a=q.getGame();
                    if(a.reserve<160){q.enlist();const z=q.getGame();
                      calls.push({kind:'enlist',silver:a.silver-z.silver,grain:a.grain-z.grain,reserve:z.reserve-a.reserve});}
                    const before=q.getGame();q.giveTroops(id);const after=q.getGame();
                    const gain=after.hero[id].troops-before.hero[id].troops;
                    calls.push({kind:'fill',id,gain,reserveSpent:before.reserve-after.reserve});
                    if(gain<=0)break;
                  }
                  const ready=q.getGame(),target=c.nextNpc()?.n?.id;
                  const wallet=x=>({silver:x.silver,grain:x.grain,reserve:x.reserve,orders:x.nlClassicA?.orders,
                    troops:team.map(id=>({id,troops:x.hero[id].troops}))});
                  const receipt={target:target||null,start:wallet(start),ready:wallet(ready),calls};
                  if(!target||!c.readyNpc(target))return {...receipt,launched:false,reason:'NO_LEGAL_NEXT_NPC'};
                  window.__NL_R4_TRACE__={base:[],mobile:[]};
                  c.startNpc(target);const b=q.debugBattle();
                  if(!b||b.finished||b.replay||b.nlContentC?.id!==target)return {...receipt,launched:false,reason:'NATIVE_GATE_NOT_LAUNCHED'};
                  b.seed=8675309;b.next=Date.now()+999999;
                  q.skipBattle();
                  return {...receipt,launched:true};
                }""",fixture)
                    if earned["launched"]:
                        earned["battle"]=page.evaluate(MEASURE)
                        assert earned["battle"]["finished"] and earned["battle"]["reportOK"] and earned["battle"]["version"]==5 and earned["battle"]["integerHp"],"earned HP contract"
                    earned["profile"]=profile or ("raw-order" if uncap else "current")
                    if profile is None and not uncap:result["earned"]=earned
                    else:result["earnedCandidates"].append(earned)
                    print("R5 EARNED",json.dumps({**{k:v for k,v in earned.items() if k not in ("battle","calls")},"measurement":{k:earned["battle"][k] for k in ("won","rounds","casualties","survival","traceSummary")} if earned["launched"] else None},ensure_ascii=False),flush=True)
                    page.close()
                browser.close()
        assert not errors,errors
        result["completed"]=True
    finally:
        result["errors"]=errors
        (OUT/"receipt.json").write_text(json.dumps(result,ensure_ascii=False,indent=2),encoding="utf-8")

if __name__=="__main__":
    a=argparse.ArgumentParser();a.add_argument("--evidence",type=Path,required=True);main(a.parse_args().evidence)
