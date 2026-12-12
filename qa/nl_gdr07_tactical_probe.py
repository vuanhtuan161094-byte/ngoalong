#!/usr/bin/env python3
"""GDR07: narrowly scoped action-level measurement on canonical native P2.

GDR09: compare native live two-hit implementation with a one-hit control.
Only the disposable QA HTML disables the new source-specific branch for the
explicit control marker. Candidate actions use the production path unchanged.
Synthetic action fixtures are not earned-account or win-rate evidence.
"""
import hashlib
import json
import subprocess
import tempfile
from pathlib import Path
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from threading import Thread
from functools import partial
from playwright.sync_api import sync_playwright
from nl_native_pve_a1_browser import open_page, errors as native_errors

ROOT=Path(__file__).resolve().parents[1]
OUT=ROOT/"qa/nl-gdr07"
ANCHOR="const gdr09TroopMulti=!!(attacker?.nlWikiTroopNormal&&!d&&!opts.mobileHeroCounter&&!opts.mobileSourceNoStatusTriggers&&!battle?.replay&&battle?.mode!=='cltq'&&count===1&&attacker.team!==target.team&&!attacker.nlMobileElite?.plans?.some(p=>p.pos===0)&&['67','182'].includes(attacker.nlMobileTroop?.id));"
PATCH="const gdr09TroopMulti=!!((!window.__P2_ENABLE_QA__||attacker?.nlGdr07Pilot!==false)&&attacker?.nlWikiTroopNormal&&!d&&!opts.mobileHeroCounter&&!opts.mobileSourceNoStatusTriggers&&!battle?.replay&&battle?.mode!=='cltq'&&count===1&&attacker.team!==target.team&&!attacker.nlMobileElite?.plans?.some(p=>p.pos===0)&&['67','182'].includes(attacker.nlMobileTroop?.id));"
PROBE=r"""() => {
 const q=window.__P2_QA__,c=window.__NL_CONTENT_C_QA__;
 if(!q||!c)throw Error('native QA authorities unavailable');
 const initial=q.getGame(),rows=[],checks=[];
 const check=(name,pass,detail=null)=>checks.push({name,pass:!!pass,detail});
 const wallet=()=>{const g=q.getGame();return {version:g.version,silver:g.silver,grain:g.grain,iron:g.iron,wood:g.wood,gold:g.gold,prestige:g.prestige,reserve:g.reserve,orders:g.nlClassicA?.orders,merit:g.nlClassicA?.merit,ct:g.nlContentC?.chienTich,hp:g.nlContentC?.hoPhu,reports:g.battleReports?.length};};
 const state=u=>({id:u.id,team:u.team,slot:u.slot,hp:u.hp,maxHp:u.maxHp,morale:u.morale,atk:u.atk,catk:u.catk,matk:u.matk,def:u.def,tdef:u.tdef,mdef:u.mdef,crit:u.crit,source:u.nlMobileTroop?.id||null,effects:(u.effects||[]).map(e=>({kind:e.kind,turns:e.turns,sourceId:e.mobileSource?.sourceEffectId||null,values:e.mobileSourceValues||{}}))});
 const hrow=h=>({team:h.team,slot:h.slot,amount:h.amount,kind:h.kind,crit:h.crit??h.critical??null,shield:!!h.mobileSourceShieldBlocked,counter:!!h.mobileCounter,periodic:!!h.mobilePeriodic,heal:!!h.heal,redirect:!!h.mobileSourceRedirect,followup:!!h.mobileTroopFollowup,pilot:!!h.gdr09TroopMultiHit,receipt:h.gdr09TroopMultiHit||null,requested:h.mobileSourceRequestedHits??null,count:h.mobileSourceHitCount??null,sub:(h.mobileSourceHits||[]).map(x=>({team:x.team,slot:x.slot,amount:x.amount,crit:x.crit??x.critical??null,shield:!!x.mobileSourceShieldBlocked,baseMoraleReceipt:!!x.gdr09BaseMoraleReceipt}))});
 const action=(b,a)=>{
   const before=b.events.length,turns=b.turns,prior=wallet();
   q.perform(a);
   const events=b.events.slice(before),ev=events.find(e=>e.actor===a.name&&e.actorTeam===a.team&&e.actorSlot===a.slot)||events.find(e=>e.actor===a.name);
   if(!ev)throw Error('NO_NATIVE_ACTION_EVENT '+a.team+':'+a.slot);
   return {mode:ev.mode,skill:ev.skill??null,actorTeam:ev.actorTeam??a.team,actorSlot:ev.actorSlot??a.slot,turns:(b.turns||0)-(turns||0),eventCount:events.length,hits:(ev.hits||[]).map(hrow),walletUnchanged:JSON.stringify(prior)===JSON.stringify(wallet()),finished:!!b.finished};
 };
 let b;
 try{
   // One real native Save-owner transaction, no synthetic wallet or troop grant.
   const starter=q.getGame(),slot=starter.slots.findIndex(Boolean),hero=starter.slots[slot];
   if(slot<0)throw Error('NO_STARTER_HERO');
   const axes=u=>Object.fromEntries(['atk','catk','matk','def','tdef','mdef','hp','maxHp','nlSealHealingMultiplier'].map(k=>[k,u[k]]));
   const legacyUnit=axes(c.p2Unit(hero,'p',slot,1)),legacyIds=c.gdr08ActiveSealIds(),baseWallet=wallet(),owned0=c.state();
   const candidate=c.gdr08SealComparators().candidates.find(x=>x.name==='Phòng thủ và hồi phục');
   const ids=candidate?.projection.entries.map(x=>x.id)||[];
   if(!c.gdr08CommitDeck(true,ids))throw Error('GDR08_APPLY_FAILED');
   const deckUnit=axes(c.p2Unit(hero,'p',slot,1)),deckState=q.getGame(),deckIds=c.gdr08ActiveSealIds(),deckWallet=wallet();
   check('GDR08 finite deck changes actual P2 unit, no wallet or investment change',ids.length===4&&deckIds.length===4&&ids.every(id=>deckIds.includes(id))&&JSON.stringify(deckWallet)===JSON.stringify(baseWallet)&&JSON.stringify(c.state().mobileSealLevels)===JSON.stringify(owned0.mobileSealLevels)&&JSON.stringify(c.state().mobileSealActivations)===JSON.stringify(owned0.mobileSealActivations)&&Math.abs(deckUnit.nlSealHealingMultiplier-candidate.projection.healingMultiplier)<1e-9&&JSON.stringify(legacyUnit)!==JSON.stringify(deckUnit),{legacyUnit,deckUnit,legacyIds,deckIds});
   q.setGame(structuredClone(deckState));
   check('GDR08 Save-v5 normalization preserves explicit deck',q.getGame().version===5&&c.gdr08DeckConfig()?.enabled===true&&JSON.stringify(c.gdr08ActiveSealIds())===JSON.stringify(deckIds));
   if(!c.gdr08CommitDeck(false,[]))throw Error('GDR08_RESTORE_FAILED');
   check('GDR08 restore legacy exact native stats',JSON.stringify(c.gdr08ActiveSealIds())===JSON.stringify(legacyIds)&&JSON.stringify(axes(c.p2Unit(hero,'p',slot,1)))===JSON.stringify(legacyUnit)&&JSON.stringify(wallet())===JSON.stringify(baseWallet));
   q.setGame(structuredClone(initial));
   const first=c.nextNpc()?.n,id=first?.id;
   if(!id||!c.readyNpc(id))throw Error('NO_LEGAL_STARTER_NPC');
   const preScout=JSON.stringify(q.getGame()),scout=window.__NL_GDR_NPC_INTEL__(id),postScout=JSON.stringify(q.getGame());
   check('scout is read-only',preScout===postScout);
   if(!c.startNpc(id))throw Error('NATIVE_NPC_LAUNCH_FAILED');
   b=q.debugBattle();if(!b||b.replay||b.finished||b.nlContentC?.id!==id||!b.p.length||!b.e.length)throw Error('BAD_NATIVE_LAUNCH');
   b.next=Date.now()+99999999;
   const actual=b.e.map(u=>({slot:u.slot,name:u.name,skill:u.nlCDescriptor?.tag||u.skill,kind:u.nlCDescriptor?.kind||null,pattern:u.nlCDescriptor?.pattern||null,cost:Math.max(100,Math.min(200,Number(u.nlCDescriptor?.sourceMoraleCost)||100)),donor:!!u.nlCDescriptor?.npcSkillAdapter,normal:u.nlMobileTroop?.plan||null}));
   const scoutMatch=Array.isArray(scout)&&scout.length===actual.length&&actual.every(u=>{
     const s=scout.find(x=>x.slot===u.slot);
     return s&&['name','skill','kind','pattern','cost','donor'].every(k=>s[k]===u[k])&&
       (u.normal?!!s.normal&&['pattern','selfMorale','teamMorale','drain','noMorale','oneMorale','moraleGuard','defDown'].every(k=>s.normal[k]===u.normal[k]):!s.normal);
   });
   check('scout matches actual launched descriptor',scoutMatch,{id,scout,actual});
   const originals={p:structuredClone(b.p),e:structuredClone(b.e)},openingTurns=b.turns||0;
   const role={67:'infantry',182:'infantry',84:'archer',185:'spear',281:'cavalry',298:'infantry'};
   function make(team,slot,source=null,hp=10000,idx=0){
     const pool=originals[team],tpl=pool[idx%pool.length],u=structuredClone(tpl);
     for(const k of Object.keys(u))if(k.startsWith('nl')||k==='r03Branch'||k==='skillId'||k==='skillKey'||k==='npcUnitId'||k==='npcProfileId')delete u[k];
     Object.assign(u,{team,slot,name:'GDR-'+team+'-'+slot,hp,maxHp:10000,alive:hp>0,morale:40,atk:240,catk:240,matk:240,def:100,tdef:100,mdef:100,crit:0,dodge:0,effects:[],actions:0,troop:role[source]||'infantry',type:source===84?'archer':source===281?'cavalry':'infantry'});
     if(team==='e'){u.id='gdr07-e-'+slot;u.nlCDescriptor=structuredClone(tpl.nlCDescriptor||{});}
     if(source!=null){u.crit=u.type==='archer'?.10:.04;c.mobileTroopCoefficients(u,String(source));if(u.nlMobileTroop?.id!==String(source))throw Error('SOURCE_TROOP_NOT_BOUND '+source);}
     return u;
   }
   function reset(seed,p,e){
     b.p=p;b.e=e;b.events=[];b.round=1;b.turns=openingTurns;b.finished=false;b.won=false;b.current=null;b.seed=seed>>>0;b.next=Date.now()+99999999;
     for(const k of ['nlHeroReactiveQueue','nlContentCPendingHuyetCucHits','nlContentCPendingThiHuyetTriggers'])delete b[k];
   }
   function direct(ev,team){return ev.hits.filter(h=>h.team!==team&&!h.counter&&!h.periodic&&!h.heal&&!h.redirect);}
   function trial(id,seed,shield,pilot,counter=false,variant='standard'){
     const team=variant==='enemy'?'e':'p',other=team==='p'?'e':'p';
     const a=make(team,2,id),ally=make(team,5,null,10000,1),t=make(other,2,counter?185:null,variant==='lethal'?1:10000),backup=make(other,variant==='lethal'?0:5);
     if(pilot!==undefined)a.nlGdr07Pilot=pilot;
     if(variant==='strategist')t.type='strategist';
     reset(seed,team==='p'?[a,ally]:[t,backup],team==='e'?[a,ally]:[t,backup]);
     // Isolate the target: do not let an ordinary AI choose a different unit.
     if(variant!=='lethal'){backup.hp=0;backup.alive=false;}
     // For the lethal fixture leave another opponent alive; no reward settlement.
     if(shield){const rule=c.mobileBuffSourceInfo('37')?.rule;
       if(!rule?.kind||!c.applyMobileSourceStatus(t,{sourceId:'37',sourceName:'Hộ Thuẫn',kind:rule.kind,turns:1,values:{},formulaClassification:'SOURCE_EXACT_QA_FIXTURE'}))throw Error('SHIELD_FIXTURE_FAILED');}
     const before={actor:state(a),target:state(t)},ev=action(b,a),after={actor:state(a),target:state(t)},hits=direct(ev,a.team);
     return {id,seed,shield,pilot,counter,before,after,event:ev,metrics:{damage:hits.reduce((n,h)=>n+Math.max(0,h.amount||0),0),targetMoraleDelta:t.morale-before.target.morale,actorMoraleDelta:a.morale-before.actor.morale,counters:ev.hits.filter(h=>h.counter).length,attempts:hits.reduce((n,h)=>n+(h.count??1),0),pilotApplied:hits.some(h=>h.pilot),blocked:hits.flatMap(h=>h.sub.length?h.sub:[h]).filter(h=>h.shield).length}};
   }
   for(const id of [67,182])for(const shield of [false,true])for(let i=0;i<12;i++){
     const seed=(8675309+i*104729)>>>0;
     const baseline=trial(id,seed,shield,false),pilot=trial(id,seed,shield,true);
     rows.push({kind:'paired-multihit',baseline,pilot});
   }
   const pairs=rows.slice();
   check('48 paired seeds reached actual native normal action',pairs.length===48&&pairs.every(x=>[x.baseline,x.pilot].every(y=>y.event.mode==='normal'&&y.event.walletUnchanged&&!y.event.finished&&Number.isFinite(y.metrics.damage))&&x.baseline.metrics.pilotApplied===false&&x.pilot.metrics.pilotApplied===true));
   check('pilot emits one aggregate with two actual native sub-hits',pairs.every(x=>x.pilot.event.hits.some(h=>h.pilot&&h.requested===2&&h.count===2&&h.sub.length===2&&h.amount===h.sub.reduce((n,v)=>n+v.amount,0))));
   check('one base morale receipt per landed two-hit action',pairs.every(x=>x.pilot.metrics.targetMoraleDelta===25&&x.pilot.metrics.actorMoraleDelta===x.baseline.metrics.actorMoraleDelta&&x.pilot.event.hits.some(h=>h.pilot&&h.receipt?.baseMoraleReceipts===1&&h.sub.filter(s=>s.baseMoraleReceipt).length===1&&h.sub.find(s=>s.baseMoraleReceipt)?.amount>0)));
   check('shield consumes only first hit; later hit retains one base morale receipt',pairs.filter(x=>x.pilot.shield).every(x=>x.baseline.metrics.damage===0&&x.pilot.metrics.damage>0&&x.pilot.metrics.blocked===1&&x.pilot.event.hits.some(h=>h.pilot&&h.sub[0].shield&&!h.sub[0].baseMoraleReceipt&&h.sub[1].baseMoraleReceipt)));
   check('182 applies one physical defense status, not tactic or magic',pairs.filter(x=>x.pilot.id===182).every(x=>{
     const defs=x.pilot.after.target.effects.filter(e=>e.kind.startsWith('mobile-wiki-troop-def-'));
     return defs.length===1&&defs[0].turns===2&&defs[0].values['wiki-def']===-.15&&!Object.hasOwn(defs[0].values,'wiki-tdef')&&!Object.hasOwn(defs[0].values,'wiki-mdef');
   }));
   for(const id of [67,182]){
     const natural=trial(id,8675309,false,undefined,false,'strategist'),enemy=trial(id,8675309,false,undefined,false,'enemy'),lethal=trial(id,8675309,false,undefined,false,'lethal');
     rows.push({kind:'native-multihit-boundaries',id,natural,enemy,lethal});
     check('default native split and strategist budget '+id,natural.event.mode==='normal'&&natural.metrics.pilotApplied&&natural.metrics.attempts===2&&natural.metrics.targetMoraleDelta===34&&natural.event.walletUnchanged);
     check('enemy native split '+id,enemy.event.mode==='normal'&&enemy.metrics.pilotApplied&&enemy.metrics.attempts===2&&enemy.metrics.targetMoraleDelta===25&&enemy.event.walletUnchanged);
     check('lethal first subhit stops without additional target or settlement '+id,lethal.event.mode==='normal'&&lethal.metrics.pilotApplied&&lethal.metrics.attempts===1&&lethal.after.target.hp===0&&lethal.event.walletUnchanged&&!lethal.event.finished&&lethal.event.turns===1);
   }
   // Counter fixture is a separate pair, not a claim about all reactive effects.
   const counterBase=trial(67,8675309,false,false,true),counterPilot=trial(67,8675309,false,true,true);
   rows.push({kind:'counter-185',baseline:counterBase,pilot:counterPilot});
   check('standard 100% counter remains at most once per action target',counterBase.metrics.counters===1&&counterPilot.metrics.counters===1);
   // GDR03 rear-depth: both orientations; dead original primary; empty rear fallback.
   for(const team of ['p','e'])for(const scenario of ['rear','dead-primary','empty-rear']){
     const other=team==='p'?'e':'p',a=make(team,2,84),ally=make(team,5,null,10000,1);
     const t0=make(other,0,null,scenario==='empty-rear'?0:scenario==='dead-primary'?1:6000,0);
     const t3=make(other,3,null,scenario==='empty-rear'?0:10000,1);
     const t1=make(other,1,null,10000,2);
     const own=[a,ally],opp=[t0,t3,t1];
     reset(8675309,team==='p'?own:opp,team==='e'?own:opp);
     const ev=action(b,a),slots=direct(ev,team).map(h=>h.slot);
     rows.push({kind:'rear-depth',team,scenario,event:ev,slots,after:opp.map(state)});
     const expected=scenario==='empty-rear'?[1]:[0,3];
     check('rear '+team+' '+scenario,ev.mode==='normal'&&ev.walletUnchanged&&slots[0]===expected[0]&&[...new Set(slots)].sort().join(',')===expected.sort().join(',')&&(scenario!=='dead-primary'||t0.hp===0),slots);
   }
   function combo(enabled){
     const a=make('p',2,281,10000,0),battery=make('p',5,298,10000,1),t=make('e',2),backup=make('e',5);
     if(!enabled)battery.nlMobileTroop.plan.teamMorale=0; // test-only single-variable control
     reset(8675309,[a,battery],[t,backup]);backup.hp=0;backup.alive=false;
     const opening=[a,battery,t].map(state),first=action(b,a),afterFirst=[a,battery,t].map(state);
     const beforeDrain=a.morale;c.p2Morale(a,-20);const afterDrain=a.morale;
     const second=action(b,battery),afterSecond=[a,battery,t].map(state);
     // Use the actual hero descriptor and normal native action, not an invented spell.
     const skill=c.mobileHeroSkill(a.id),cost=Math.max(100,Math.min(200,Number(skill?.sourceMoraleCost)||100));
     const next=action(b,a);
     return {enabled,opening,first,afterFirst,beforeDrain,afterDrain,second,afterSecond,cost,next,final:[a,battery,t].map(state)};
   }
   const control=combo(false),enabled=combo(true);
   rows.push({kind:'morale-combo-281-298',control,enabled});
   check('281 floor +50, two-turn guard and target no morale',enabled.afterFirst[0].morale===90&&enabled.beforeDrain===enabled.afterDrain&&enabled.afterFirst[2].morale===40&&enabled.afterFirst[0].effects.some(e=>e.turns===2&&e.kind.includes('morale')));
   check('298 only other ally +15, target no morale',enabled.afterSecond[0].morale===105&&control.afterSecond[0].morale===90&&enabled.afterSecond[1].morale===control.afterSecond[1].morale&&enabled.afterSecond[2].morale===40);
   check('combo no extra settlement or immediate action', [control,enabled].every(x=>[x.first,x.second,x.next].every(y=>y.walletUnchanged&&!y.finished&&y.eventCount>=1&&y.turns===1)));
   check('actual next scheduled action measured',control.next.mode==='normal'&&(enabled.cost>105?enabled.next.mode==='normal':enabled.next.mode!=='normal'&&enabled.next.mode!=='stunned'),{cost:enabled.cost,control:control.next.mode,enabled:enabled.next.mode});
   return {classification:'DISPOSABLE_SYNTHETIC_ACTION_FIXTURES_NATIVE_P2_NOT_EARNED_BUILD_OR_BALANCE_APPROVAL',saveVersion:q.getGame().version,rows,checks};
 }finally{
   q.closeBattle('city');q.setGame(initial);
 }
}"""

class Quiet(SimpleHTTPRequestHandler):
    def log_message(self,*args):
        pass

def dump(path,value):
    path.write_text(json.dumps(value,ensure_ascii=False,indent=2),encoding="utf-8")

def main():
    OUT.mkdir(parents=True,exist_ok=True)
    canonical=(ROOT/"index.html").read_bytes()
    sha=hashlib.sha256(canonical).hexdigest()
    commit=subprocess.check_output(["git","rev-parse","HEAD"],cwd=ROOT,text=True).strip()
    receipt={"commit":commit,"canonicalHtmlSha256":sha,"canonicalBytes":len(canonical),
             "classification":"NATIVE_GDR09_IMPLEMENTATION_WITH_DISPOSABLE_BASELINE_CONTROL"}
    if canonical.count(ANCHOR.encode())!=1:
        dump(OUT/"receipt.json",{**receipt,"error":"NATIVE_HIT_ANCHOR_DRIFT"})
        raise RuntimeError("native hit anchor drift")
    candidate=canonical.replace(ANCHOR.encode(),PATCH.encode(),1)
    receipt["disposablePilotHtmlSha256"]=hashlib.sha256(candidate).hexdigest()
    dump(OUT/"receipt.json",receipt)
    del canonical
    errors=[]
    with tempfile.TemporaryDirectory(prefix="nl-gdr07-") as tmp:
        (Path(tmp)/"index.html").write_bytes(candidate)
        del candidate
        server=ThreadingHTTPServer(("127.0.0.1",0),partial(Quiet,directory=tmp))
        Thread(target=server.serve_forever,daemon=True).start()
        try:
            with sync_playwright() as p:
                browser=p.chromium.launch(headless=True,args=["--no-sandbox","--disable-dev-shm-usage"])
                native_errors.clear()
                page=open_page(browser,base_url=Path(tmp).as_uri())
                page.on("pageerror",lambda exc:errors.append(str(exc)))
                boot=page.evaluate("()=>({ready:document.readyState,qa:window.__P2_ENABLE_QA__===true,p2:!!window.__P2_QA__,content:!!window.__NL_CONTENT_C_QA__,intel:typeof window.__NL_GDR_NPC_INTEL__,title:document.title})")
                dump(OUT/"boot.json",{**boot,"pageErrors":list(native_errors)})
                # The prior expression returned the intel function itself; Playwright
                # invokes callable results with undefined, yielding null forever.
                page.wait_for_function("()=>!!window.__P2_QA__ && !!window.__NL_CONTENT_C_QA__ && typeof window.__NL_GDR_NPC_INTEL__ === 'function'",timeout=30000)
                errors.extend(native_errors)
                result=page.evaluate(PROBE)
                dump(OUT/"measurements.json",result)
                dump(OUT/"receipt.json",{**receipt,"pageErrors":errors,"checks":result["checks"],"saveVersion":result["saveVersion"],"rows":len(result["rows"])})
                browser.close()
        except Exception as exc:
            dump(OUT/"failure.json",{"error":str(exc),"pageErrors":errors})
            raise
        finally:
            server.shutdown()
    pairs=[r for r in result["rows"] if r["kind"]=="paired-multihit"]
    summary=[]
    for troop in (67,182):
        for shield in (False,True):
            cases=[r for r in pairs if r["baseline"]["id"]==troop and r["baseline"]["shield"]==shield]
            if not cases:
                continue
            row={"troop":troop,"shield":shield,"pairs":len(cases)}
            for key in ("damage","targetMoraleDelta","actorMoraleDelta","attempts","blocked","counters"):
                row[key]={"baselineMean":sum(x["baseline"]["metrics"][key] for x in cases)/len(cases),
                          "pilotMean":sum(x["pilot"]["metrics"][key] for x in cases)/len(cases)}
            summary.append(row)
    dump(OUT/"summary.json",summary)
    print("GDR07 SUMMARY "+json.dumps(summary,ensure_ascii=False),flush=True)
    for check in result["checks"]:
        print(("PASS " if check["pass"] else "FAIL ")+check["name"],flush=True)
    assert result["saveVersion"]==5 and not errors and all(x["pass"] for x in result["checks"]), "GDR07 native action contracts failed; inspect retained evidence"

if __name__=="__main__":
    main()
