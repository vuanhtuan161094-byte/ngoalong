"""Exact original Mobile troop art, separate from the PREMIUM48 fallback."""
import json
from pathlib import Path
from playwright.sync_api import sync_playwright
from nl_native_pve_a1_browser import open_page,errors
from nl_hero_ui_routes import open_hero_group
OUT=Path(__file__).resolve().parents[1]/"qa/original-chibi-runtime"
OUT.mkdir(parents=True,exist_ok=True)
IDS=["1","2","3","4","5","10","11","12","13","14","15","24","25","26","34","64","65","67"]
with sync_playwright() as p:
    browser=p.chromium.launch(headless=True,args=["--no-sandbox","--disable-dev-shm-usage"])
    page=open_page(browser,width=1280)
    page.wait_for_function("()=>__NL_ART_D2_QA__?.premium48Ready() && __NL_ART_D2_QA__?.originalChibiReady()",timeout=120000)
    audit=page.evaluate("""ids=>{
      const d=__NL_ART_D2_QA__,q=__P2_QA__,before=JSON.stringify(q.getGame());
      const rows=ids.map(id=>{const u={nlMobileTroop:{id},team:'p'};return {id,idle:d.originalChibiProbe(u),attack:d.originalChibiProbe(u,true)}});
      const exclusions=[{nlMobileTroop:{id:'1'},nlMobileElite:{id:'20'}},{nlMobileTroop:{id:'1'},nlClassicWebUnit:'nlw-001'},{nlMobileTroop:{id:'999999'}},{troop:'infantry'}];
      return {rows,excluded:exclusions.every(u=>d.originalChibiResolve(u)===null),save:before===JSON.stringify(q.getGame())};
    }""",IDS)
    assert audit["excluded"] and audit["save"] and len(audit["rows"])==18
    assert all(r["idle"]["sourceId"]==r["attack"]["sourceId"]==r["id"] and r["idle"]["alpha"]>30 and r["attack"]["alpha"]>30 and r["idle"]["hash"]!=r["attack"]["hash"] for r in audit["rows"]),audit
    candidate=page.evaluate("""()=>{
      const d=__NL_ART_D2_QA__,q=__P2_QA__,before=JSON.stringify(q.getGame());
      const rows=['16','17','20'].map(id=>{const u={nlMobileTroop:{id},team:'p'};return {id,idle:d.originalChibiProbe(u),attack:d.originalChibiProbe(u,true),binding:__NL_TROOP_ART_IDENTITY__(u)};});
      return {rows,save:before===JSON.stringify(q.getGame()),superseded:['60','61','62','63','66'].every(id=>d.originalChibiResolve({nlMobileTroop:{id}})===id)};
    }""")
    assert candidate["save"] and candidate["superseded"] and len(candidate["rows"])==3,candidate
    assert all(r["idle"]["sourceId"]==r["attack"]["sourceId"]==r["id"] and r["idle"]["alpha"]>30 and r["attack"]["alpha"]>30 and r["idle"]["pose"]=="idle_00" and r["attack"]["pose"]=="attack_contact" and r["idle"]["hash"]!=r["attack"]["hash"] and r["binding"]["pack"]=="DTA02" and r["binding"]["modelId"]=="dta02_"+r["id"] for r in candidate["rows"]),candidate
    print("DTA02 three isolated idle candidates, native contact and HOLD",json.dumps(candidate),flush=True)
    receipt=json.loads((Path(__file__).resolve().parents[1]/"assets/ngoalong/troops_factory_r6/manifest.json").read_text(encoding="utf-8"))
    direct=json.loads((Path(__file__).resolve().parents[1]/"assets/ngoalong/troops_direct_master/manifest.json").read_text(encoding="utf-8"))
    direct_ids={row["id"] for row in direct["frames"]}
    assert len(direct_ids)==157 and set(page.evaluate("()=>__NL_ART_D2_QA__.directMasterIds()"))==direct_ids and not direct_ids.intersection(direct["holdIds"])
    print("DIRECT_MASTER_BINDINGS 157 exact IDs / 314 poses; HOLD excluded",flush=True)
    new_ids=["18","60","61","62","63","66"]
    new_master=page.evaluate("""ids=>ids.map(id=>{
      const d=__NL_ART_D2_QA__,u={troop:id==='18'?'cavalry':'infantry',nlMobileTroop:{id},team:'p'};
      const idle=d.originalChibiProbe(u),attack=d.originalChibiProbe(u,true);
      const display=__NL_TROOP_DISPLAY_IMAGE__(id),original=__NL_TROOP_ORIGINAL_IMAGE__(id);
      return {id,idle,attack,exact:__NL_TROOP_ART_IDENTITY__(u)?.modelId==='master_a01_a02_'+id,
        display:!!display&&!!original&&display.sourceId===id&&display.src===original.src&&display.masterSha256===display.sha256};
    })""",new_ids)
    assert len(new_master)==6 and all(r["exact"] and r["display"] and r["idle"]["sourceId"]==r["attack"]["sourceId"]==r["id"] and r["idle"]["alpha"]>30 and r["attack"]["alpha"]>30 and r["idle"]["hash"]!=r["attack"]["hash"] for r in new_master),new_master
    print("A01_A02 six exact native source/Idle/Attack/display probes",json.dumps(new_master),flush=True)
    # All newly admitted native PNG pairs: exact identity, distinct poses and display parity.
    b05_b08_ids=["98","99","204","238","239","280","302","303","450"]
    b05_b08=page.evaluate("""ids=>{
      const d=__NL_ART_D2_QA__,q=__P2_QA__,before=JSON.stringify(q.getGame());
      const rows=ids.map(id=>{
        const u={nlMobileTroop:{id},team:'p'},idle=d.originalChibiProbe(u),attack=d.originalChibiProbe(u,true);
        const display=__NL_TROOP_DISPLAY_IMAGE__(id),original=__NL_TROOP_ORIGINAL_IMAGE__(id);
        return {id,idle,attack,exact:__NL_TROOP_ART_IDENTITY__(u,{preferOriginal:true})?.modelId==='master_b05_b08_'+id,
          display:!!display&&!!original&&display.sourceId===id&&display.src===original.src&&display.masterSha256===display.sha256};
      });
      return {rows,save:before===JSON.stringify(q.getGame())};
    }""",b05_b08_ids)
    assert b05_b08["save"] and len(b05_b08["rows"])==9 and all(r["exact"] and r["display"] and r["idle"]["sourceId"]==r["attack"]["sourceId"]==r["id"] and r["idle"]["pose"]=="idle_00" and r["attack"]["pose"]=="attack_contact" and r["idle"]["alpha"]>30 and r["attack"]["alpha"]>30 and r["idle"]["hash"]!=r["attack"]["hash"] for r in b05_b08["rows"]),b05_b08
    print("B05_B08 nine native source/Idle/Attack/display probes",json.dumps(b05_b08),flush=True)
    b02_b04_ids=["76","77","81","82","85","87","89","90","91","92","93","94","95","96","97"]
    b02_b04=page.evaluate("""ids=>{
      const d=__NL_ART_D2_QA__,q=__P2_QA__,before=JSON.stringify(q.getGame());
      const rows=ids.map(id=>{
        const u={nlMobileTroop:{id},team:'p'},idle=d.originalChibiProbe(u),attack=d.originalChibiProbe(u,true);
        const display=__NL_TROOP_DISPLAY_IMAGE__(id),original=__NL_TROOP_ORIGINAL_IMAGE__(id);
        return {id,idle,attack,exact:__NL_TROOP_ART_IDENTITY__(u,{preferOriginal:true})?.modelId==='master_b02_b04_'+id,
          display:!!display&&!!original&&display.sourceId===id&&display.src===original.src&&display.masterSha256===display.sha256};
      });
      return {rows,save:before===JSON.stringify(q.getGame())};
    }""",b02_b04_ids)
    assert b02_b04["save"] and len(b02_b04["rows"])==15 and all(r["exact"] and r["display"] and r["idle"]["sourceId"]==r["attack"]["sourceId"]==r["id"] and r["idle"]["pose"]=="idle_00" and r["attack"]["pose"]=="attack_contact" and r["idle"]["alpha"]>30 and r["attack"]["alpha"]>30 and r["idle"]["hash"]!=r["attack"]["hash"] for r in b02_b04["rows"]),b02_b04
    print("B02_B04 fifteen native source/Idle/Attack/display probes",json.dumps(b02_b04),flush=True)
    b01_b02_ids=["71","72","74","75","83"]
    b01_b02=page.evaluate("""ids=>{
      const d=__NL_ART_D2_QA__,q=__P2_QA__,before=JSON.stringify(q.getGame());
      const rows=ids.map(id=>{
        const u={nlMobileTroop:{id},team:'p'},idle=d.originalChibiProbe(u),attack=d.originalChibiProbe(u,true);
        const display=__NL_TROOP_DISPLAY_IMAGE__(id),original=__NL_TROOP_ORIGINAL_IMAGE__(id);
        return {id,idle,attack,exact:__NL_TROOP_ART_IDENTITY__(u,{preferOriginal:true})?.modelId==='master_b01_b02_'+id,
          display:!!display&&!!original&&display.sourceId===id&&display.src===original.src&&display.masterSha256===display.sha256};
      });
      return {rows,save:before===JSON.stringify(q.getGame())};
    }""",b01_b02_ids)
    assert b01_b02["save"] and len(b01_b02["rows"])==5 and all(r["exact"] and r["display"] and r["idle"]["sourceId"]==r["attack"]["sourceId"]==r["id"] and r["idle"]["pose"]=="idle_00" and r["attack"]["pose"]=="attack_contact" and r["idle"]["alpha"]>30 and r["attack"]["alpha"]>30 and r["idle"]["hash"]!=r["attack"]["hash"] for r in b01_b02["rows"]),b01_b02
    print("B01_B02 five native source/Idle/Attack/display probes",json.dumps(b01_b02),flush=True)
    factory=page.evaluate("""manifest=>{
      const d=__NL_ART_D2_QA__,q=__P2_QA__,before=JSON.stringify(q.getGame());
      const rows=manifest.eligible.map(r=>{const u={troop:r.role,nlMobileTroop:{id:r.id},team:'p'};return {id:r.id,idle:d.originalChibiProbe(u),attack:d.originalChibiProbe(u,true),binding:__NL_TROOP_ART_IDENTITY__(u)};});
      const recovered=manifest.excluded_pairs.filter(r=>!["18","98","99","204","238","239","280","302","303","450","76","77","81","82","85","87","89","90","91","92","93","94","95","96","97","71","72","74","75","83"].includes(String(r.id))); 
      const excluded=recovered.length===6&&recovered.every(r=>{
        const u={nlMobileTroop:{id:String(r.id)},team:'p'},a=d.originalChibiProbe(u),b=d.originalChibiProbe(u,true);
        return d.originalChibiResolve(u)===String(r.id)&&a?.pack==='C6'&&a.pose==='idle_00'&&b?.pose==='attack_contact'&&a.hash!==b.hash&&a.alpha>30&&b.alpha>30;
      });
      return {rows,excluded,save:before===JSON.stringify(q.getGame())};
    }""",receipt)
    assert factory["excluded"] and factory["save"] and len(factory["rows"])==163,factory
    assert all(r["idle"] and r["attack"] and r["idle"]["sourceId"]==r["attack"]["sourceId"]==r["id"] and r["idle"]["pose"]=="idle_00" and r["attack"]["pose"]=="attack_contact" and r["idle"]["alpha"]>30 and r["attack"]["alpha"]>30 and r["idle"]["hash"]!=r["attack"]["hash"] and r["binding"]["pack"]=="FACTORY_R6" and r["binding"]["modelId"]=="factory_r6_"+r["id"] for r in factory["rows"]),factory
    hd_ids={u["id"] for u in receipt["eligible"] if u["tier"] in (5,6,7)}-{"447","448"}
    assert len(hd_ids)==76
    assert all(r["idle"]["cell"]==r["attack"]["cell"]==([192,192] if r["id"] in hd_ids else [128,128]) for r in factory["rows"]),factory
    tier6_ids={u["id"] for u in receipt["eligible"] if u["tier"]==6}
    scales=[r for r in factory["rows"] if r["id"] in tier6_ids]
    assert len(scales)==34 and any(r["idle"]["displayScale"]["battle"]>1 for r in scales)
    for r in scales:
        d=r["idle"]["displayScale"]; b=r["idle"]["scaleReceipt"]
        assert d==r["attack"]["displayScale"] and 1<=d["battle"]<=1.20 and d["battle"]<=d["preview"]<=1.35
        if d["battle"]>1:
            assert d["battle"]*b["pairWidth"]<=104.02 and d["battle"]*b["pairHeight"]<=96.02
        if d["preview"]>1:
            assert d["preview"]*b["pairWidth"]<=118.02 and d["preview"]*b["pairHeight"]<=114.02
    print("R8 Tier6 same-pose scale bounds",json.dumps(scales),flush=True)
    print("FACTORY_R6 exact Idle/Attack probes 163/163, 76 master HD pairs and fallback exclusion",flush=True)
    page.evaluate("""()=>{const c=__NL_CONTENT_C_QA__,n=c.nextNpc();if(!n||!c.startNpc(n.n.id))throw Error('first native Mobile battle unavailable');const q=__P2_QA__;q.debugBattle().next=Date.now()+999999;q.stepBattle()}""")
    page.wait_for_function("()=>__P2_QA__.debugBattle()?.current?.attacker")
    # First real Mobile NPC has a pinned identity and original V6 portrait.
    # Require the native enemy HUD to load the matching image, not a generic
    # fallback or a portrait borrowed from another general.
    page.wait_for_function("""()=>{const t=document.querySelector('.nl-battle-hero-side.enemy [data-portrait-hero-id="wiki-mobile-hero-163"]');const im=t?.querySelector('img');return !!im&&im.complete&&im.naturalWidth>0}""",timeout=15000)
    portrait=page.evaluate("""()=>{
      const b=__P2_QA__.debugBattle(),u=b.e.find(x=>x.name==='Bùi Nguyên Thiệu'),id='wiki-mobile-hero-163';
      const tile=document.querySelector('.nl-battle-hero-side.enemy [data-portrait-hero-id="'+id+'"]'),im=tile?.querySelector('img');
      const resolve=window.__NL_BATTLE_HERO_ART_ID__;
      return {npc:b.nlContentC.id,unit:u?.id,name:u?.name,exact:!!u&&tile?.dataset.heroId===u.id&&im?.src===__NL_HERO_PORTRAIT__(id)&&resolve(u)===id,
        cinematic:!!u&&__NL_R51_QA__.artIdentity({id:u.id,team:u.team,slot:u.slot})===id,
        simulatedRejected:!!u&&resolve({...u,nlMobileSource:{...u.nlMobileSource,adapter:'SIMULATED_DONOR_FORMATION'}})===u.id,
        unknownRejected:!!u&&resolve({...u,name:'UNKNOWN SOURCE ID'})===u.id};
    }""")
    assert portrait["npc"]=="wiki-m1-ai75" and portrait["name"]=="Bùi Nguyên Thiệu" and all(portrait[k] for k in ("exact","cinematic","simulatedRejected","unknownRejected")),portrait
    page.screenshot(path=str(OUT/"native-mobile-enemy-portrait.png"))
    actual=page.evaluate("""()=>{
      const q=__P2_QA__,d=__NL_ART_D2_QA__,b=q.debugBattle(),before=JSON.stringify(q.getGame()),units=JSON.stringify([b.p,b.e]),events=b.events.length,m0=d.metrics();
      for(const ms of [70,290,520,790]){__P41_QA__.setVisualElapsed(ms);__P41_QA__.drawScene(performance.now());}
      const m=d.metrics();
      return {draws:m.originalTroops-m0.originalTroops,groups:m.originalGroups-m0.originalGroups,expected:m.originalExpectedTroops-m0.originalExpectedTroops,byId:m.originalById,byPose:m.originalByPose,save:before===JSON.stringify(q.getGame()),units:units===JSON.stringify([b.p,b.e]),events:events===b.events.length,version:q.getGame().version};
    }""")
    assert actual["draws"]>0 and actual["draws"]==actual["expected"] and actual["groups"]<=actual["expected"]<=9*actual["groups"] and actual["save"] and actual["units"] and actual["events"] and actual["version"]==5,actual
    for ms in (70,290,520,790):
        page.evaluate("(ms)=>{__P41_QA__.setVisualElapsed(ms);__P41_QA__.drawScene(performance.now())}",ms)
        page.screenshot(path=str(OUT/f"native-mobile-{ms}.png"))
    # Real native high-tier deployment. Only fixture prerequisites are seeded;
    # use the same paid roll, result settlement, formation and NPC resolver as players.
    # Triệu Vân source 4124 has exact spear/cavalry; never inject a family mapping.
    # Separate battles keep every tier and its exact art directly observable.
    high=[]
    for tier in (5,6,7):
        hp=open_page(browser,width=1280)
        hp.wait_for_function("()=>__NL_ART_D2_QA__?.premium48Ready() && __NL_ART_D2_QA__?.originalChibiReady()",timeout=120000)
        candidates=[u for u in receipt["eligible"] if u["id"] in hd_ids and u["tier"]==tier]
        chosen=hp.evaluate("""({candidates,tier})=>{
          const q=__P2_QA__,c=__NL_CONTENT_C_QA__,r=__NL_TROOP_ROLL_QA__,g=q.getGame(),owner='zhao';
          // Prepared visual fixture, not earned progression. Seed only existing
          // owned hero, currency and gate prerequisites; no troop result.
          if(!g.roster.includes(owner)){
            g.roster.push(owner);g.hero[owner]={level:1,xp:0,troops:160};g.troopModes[owner]='cavalry';
          }
          g.gold=500;g.silver=1000000;g.grain=1000000;g.nlClassicA.merit=100000;
          g.nlContentC.mobileCommanderLevel=440;g.buildings.barracks=4;
          g.nlCity.levels.nl_city_hall=Math.max(1,g.nlCity.levels.nl_city_hall||0);
          g.slots=[owner,null,null,null,null,null,null,null,null];
          q.setGame(g);
          const info=r.slots(owner);
          if(!info||info.classification!=='SOURCE_EXACT'||JSON.stringify([...info.types].sort())!=='[2,3]')throw Error('Source-exact Zhao pair unavailable');
          const type=2,starter=info.slots[type],initial=structuredClone(q.getGame()),accepted=new Set(candidates.map(x=>x.id));
          if(info.activeType!==type&&!c.mobileTroopChoose(owner,starter))throw Error('Free switch to spear failed');
          if(q.getGame().gold!==initial.gold)throw Error('Switch debited gold');
          const attempts=[];
          // Keep non-HD results through the real settlement path. Do not
          // narrow the production pool, force RNG or substitute an art ID.
          for(let i=0;i<16;i++){
            const quote=r.quote(owner,type,tier),wallet=q.getGame().gold;
            if(!quote.allowed||!quote.pool.some(id=>accepted.has(id)))throw Error('No eligible art roll: '+JSON.stringify(quote));
            if(!r.start(owner,type,tier,quote.serial,quote.day,quote.fee))throw Error('Native roll failed');
            const pending=structuredClone(r.ledger().pending);
            if(!pending||!quote.pool.includes(pending.result)||wallet-q.getGame().gold!==quote.fee)throw Error('Roll receipt mismatch');
            if(r.start(owner,type,tier,quote.serial,quote.day,quote.fee)||q.getGame().gold!==wallet-quote.fee)throw Error('Duplicate debit');
            const keep=accepted.has(pending.result);
            if(!r.resolve(owner,pending.serial,keep)||r.resolve(owner,pending.serial,keep))throw Error('Settlement/replay mismatch');
            if(q.getGame().gold!==wallet-quote.fee)throw Error('Unexpected settlement refund/debit');
            attempts.push({quote,receipt:pending,accepted:keep});
            if(!keep)continue;
            const after=q.getGame();
            return {id:pending.result,tier,hero:owner,profile:c.mobileTroopAssigned(owner),quote,attempts,
              goldDebit:initial.gold-after.gold,silverDebit:initial.silver-after.silver,meritDebit:initial.nlClassicA.merit-after.nlClassicA.merit,version:after.version};
          }
          throw Error('No HD result in 16 genuine rolls; visual fixture not accepted');
        }""",{"candidates":candidates,"tier":tier})
        assert chosen["version"]==5 and chosen["profile"]["id"]==chosen["id"] and chosen["profile"]["tier"]==tier,chosen
        assert chosen["goldDebit"]==sum(a["quote"]["fee"] for a in chosen["attempts"]) and chosen["silverDebit"]==chosen["meritDebit"]==0,chosen
        assert chosen["attempts"][-1]["accepted"] and chosen["id"] in hd_ids,chosen
        # R8: real C03 inspector and parade must share the selected original.
        nav=hp.locator('.nav[data-tab="heroes"]:visible')
        if nav.count(): nav.first.click()
        else:
            hp.locator('#rc-open-menu').click()
            hp.locator('#rc-global-menu .nav[data-tab="heroes"]').click()
        hp.evaluate("id=>__NL_HERO_SYSTEMS_QA__.selectHero(id)",chosen["hero"])
        open_hero_group(hp,'troops')
        picker=hp.locator('select[data-hero-troop-preview="'+chosen["hero"]+'"]')
        if picker.input_value()!=chosen["id"]:
            hp.locator('.nlh-ux-troop-names summary:visible').click()
            picker.select_option(chosen["id"])
        hp.wait_for_function("""id=>{
          const c=document.querySelector('canvas.nlh-stage-troop[data-c03-preview-id="'+id+'"]'),
           im=document.querySelector('.rc-c03-summary img[data-display-troop-id="'+id+'"]'),
           display=window.__NL_TROOP_DISPLAY_IMAGE__?.(id),original=window.__NL_TROOP_ORIGINAL_IMAGE__?.(id);
          return !!c&&c.offsetWidth&&c.dataset.troopArtSourceId===id&&c.dataset.troopArtBinding==='original-source-id'&&c.dataset.c03Painted==='9'&&
            !!original&&original.sourceId===id&&!!display&&display.sourceId===id&&display.binding==='hd-derivative-display-id'&&!display.masterSha256&&
            !!im&&im.complete&&im.dataset.displayTroopId===id&&im.dataset.troopArtBinding===display.binding&&im.dataset.troopArtModel==='factory_r6_'+id&&
            !im.hasAttribute('data-display-master-sha256')&&im.dataset.displayDerivativeSha256===display.sourceDerivativeSha256&&im.dataset.displaySha256===display.sha256&&
            im.getAttribute('src')===display.src&&im.naturalWidth===display.dimensions[0]&&im.naturalHeight===display.dimensions[1]&&Math.max(...display.dimensions)<=192&&getComputedStyle(im).objectFit==='scale-down';
        }""",arg=chosen["id"],timeout=30000)
        hp.screenshot(path=str(OUT/f"native-tier{tier}-hero-troop.png"))
        nav=hp.locator('.nav[data-tab="formation"]:visible')
        if nav.count(): nav.first.click()
        else:
            hp.locator('#rc-open-menu').click()
            hp.locator('#rc-global-menu .nav[data-tab="formation"]').click()
        hp.wait_for_function("""id=>[...document.querySelectorAll('#view canvas')].some(c=>c.offsetWidth&&c.dataset.troopArtSourceId===id&&c.dataset.troopArtBinding==='original-source-id'&&Number(c.dataset.e01Painted)>0)""",arg=chosen["id"],timeout=30000)
        hp.screenshot(path=str(OUT/f"native-tier{tier}-formation.png"))
        # Disposable visual fixture: prevent an elite-tier first hit from ending
        # the encounter before the native renderer can be inspected. Only the
        # in-memory enemy HP pool is seeded; retraining, deployment, event resolver
        # and rendering are the production paths. No settlement is requested.
        live=hp.evaluate("""()=>{
          const c=__NL_CONTENT_C_QA__,n=c.nextNpc();
          if(!n||!c.startNpc(n.n.id))throw Error('native NPC deployment failed');
          const q=__P2_QA__,b=q.debugBattle(),u=b.p.find(x=>x.id==='zhao');
          if(!u||!b.e.some(x=>x.hp>0)||b.finished)throw Error('invalid live fixture');
          b.next=Date.now()+999999;
          for(const e of b.e.filter(x=>x.hp>0)){e.maxHp=1000000000;e.hp=e.maxHp;}
          const events=b.events.length;
          q.perform(u);b.next=Date.now()+999999;
          return {fixture:'QA-only enemy HP reserve',eventsBefore:events,eventsAfter:b.events.length,
            actor:b.current?.attacker?.id||b.current?.attacker,finished:!!b.finished,
            livingEnemies:b.e.filter(e=>e.hp>0).length};
        }""")
        assert not live["finished"] and live["livingEnemies"]>0 and live["eventsAfter"]>live["eventsBefore"],live
        print("R8 high-tier live fixture",tier,json.dumps(live),flush=True)
        hp.wait_for_function("()=>__P2_QA__.debugBattle()?.current?.attacker",timeout=30000)
        # Keep the native event on-screen during evidence capture. This is a QA
        # clock override only, not gameplay. Do not accept a victory overlay.
        hp.evaluate("()=>{const b=__P2_QA__.debugBattle();b.next=Date.now()+999999}")
        hp.wait_for_function("id=>__NL_ART_D2_QA__.directMasterReady(id)",arg=chosen["id"],timeout=30000)
        actual_tier=hp.evaluate("""id=>{
          const q=__P2_QA__,d=__NL_ART_D2_QA__,b=q.debugBattle(),u=b.p.find(u=>u.id==='zhao');
          if(!u||String(u.nlMobileTroop?.id)!==id)throw Error('Native deployed ID mismatch');
          const before=JSON.stringify(q.getGame()),units=JSON.stringify([b.p,b.e]),events=b.events.length;
          const m0=d.metrics().originalById[id]||0,masterBefore=d.directMasterDraws(id);
          for(const ms of [70,290,520,790]){__P41_QA__.setVisualElapsed(ms);__P41_QA__.drawScene(performance.now());}
          return {id:u.nlMobileTroop.id,tier:u.nlMobileTroop.tier,draws:(d.metrics().originalById[id]||0)-m0,
             masterBefore,masterAfter:d.directMasterDraws(id),
             exact:__NL_TROOP_ART_IDENTITY__(u)?.binding==='original-source-id',
             save:before===JSON.stringify(q.getGame()),units:units===JSON.stringify([b.p,b.e]),events:events===b.events.length};
        }""",chosen["id"])
        assert actual_tier["tier"]==tier and actual_tier["id"]==chosen["id"] and actual_tier["draws"]>0 and all(actual_tier[k] for k in ("exact","save","units","events")),actual_tier
        assert sum(actual_tier["masterAfter"].values())>sum(actual_tier["masterBefore"].values()),actual_tier
        for phase,ms in (("idle",70),("attack",520)):
            hp.evaluate("(ms)=>{__P41_QA__.setVisualElapsed(ms);__P41_QA__.drawScene(performance.now())}",ms)
            hp.screenshot(path=str(OUT/f"native-tier{tier}-combat-{phase}.png"))
        assert hp.evaluate("()=>!__P2_QA__.debugBattle()?.finished"),"Battle ended before live evidence"
        hp.screenshot(path=str(OUT/f"native-tier{tier}-combat.png"))
        high.append({"retraining":chosen,"combat":actual_tier,"liveFixture":live})
        hp.close()
    (OUT/"high-tier-native-report.json").write_text(json.dumps(high,ensure_ascii=False,indent=2))
    assert not errors,errors
    (OUT/"report.json").write_text(json.dumps({"audit":audit,"dta02Candidate":candidate,"newMaster":new_master,"b02B04":b02_b04,"b01B02":b01_b02,"factoryR6":factory,"actual":actual,"portrait":portrait,"errors":errors},indent=2))
    print("PASS 18 exact original source bindings, native Mobile draw and Save/event invariants")
    browser.close()

