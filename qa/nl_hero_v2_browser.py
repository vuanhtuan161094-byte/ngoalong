"""Hero V2 targeted runtime: actual UI and labelled deterministic transaction fixture."""
from pathlib import Path
import json
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]
OUT=ROOT/'qa/player-guide-runtime'
OUT.mkdir(parents=True,exist_ok=True)
report={"checks":[],"pageErrors":[],"fixture":"isolated transaction test, not earned progression"}
def check(name,condition,data=None):
    report["checks"].append({"name":name,"pass":bool(condition),"data":data})
    print("HERO V2 ACTUAL",json.dumps(report["checks"][-1],ensure_ascii=False),flush=True)
    assert condition,(name,data)
with sync_playwright() as p:
    browser=p.chromium.launch(headless=True,args=['--no-sandbox','--disable-dev-shm-usage'])
    context=browser.new_context(offline=True,viewport={"width":1280,"height":720})
    page=context.new_page()
    page.add_init_script("window.__P2_ENABLE_QA__=true")
    page.on('pageerror',lambda e:report["pageErrors"].append(str(e)))
    try:
        page.goto((ROOT/'index.html').as_uri(),wait_until='domcontentloaded',timeout=180000)
        page.wait_for_function("()=>document.getElementById('nl-boot-screen')?.hidden && window.__NL_HERO_SYSTEMS_QA__",timeout=180000)
        page.locator('#nl-player-guide [data-nl-guide="nation"]:visible').click()
        page.locator('#view [data-nation="thuc"]:visible').click()
        page.locator('.nav[data-tab="heroes"]:visible').first.click()
        page.locator('[data-nlh-screen]:visible').wait_for()
        page.screenshot(path=str(OUT/'hero-v2-overview.png'))
        actual=page.evaluate("""()=>{const h=__NL_HERO_SYSTEMS_QA__,g=__P2_QA__.getGame(),r=h.v2RecruitRows();return {save:g.version,roster:g.roster,groups:h.v2Groups(),ids:r.map(x=>x.id),source:r.filter(x=>x.adapter==='source').length,zhao:r.find(x=>x.id==='zhao'),art:h.artCoverage().total}}""")
        check('Save v5 and Thuc starting team unchanged',actual['save']==5 and set(actual['roster'])=={'liu','guan','zhang'},actual['roster'])
        check('374 canonical recruitment identities',len(actual['ids'])==len(set(actual['ids']))==374,{"count":len(actual['ids']),"source":actual["source"]})
        check('six groups',len(actual['groups'])==6,actual['groups'])
        check('tutorial route preserved',actual['zhao']['adapter']=='classic',actual['zhao'])
        for name in ('training','development','troops','equipment','inheritance','recruit'):
            page.locator('[data-hero-ux-group-button="'+name+'"]:visible').first.click(timeout=15000)
            page.screenshot(path=str(OUT/('hero-v2-'+name+'.png')))
        base=page.evaluate("()=>__P2_QA__.getGame()")
        page.evaluate("""()=>{const h=__NL_HERO_SYSTEMS_QA__,p=__P2_QA__,c=__NL_CONTENT_C_QA__,g=p.getGame(),q=c.mobileHeroNext('liu');if(!q?.valid)throw Error('LIU_AWAKEN_QUOTE');g.nlContentC.mobileCommanderLevel=Math.max(g.nlContentC.mobileCommanderLevel,q.gate);g.nlContentC.mobileHeroMaterials={...q.material};p.setGame(g);p.selectTab('heroes');h.selectHero('liu');h.selectSystem('awakening');}""")
        page.locator('.nlh-aw-card:visible').wait_for()
        page.screenshot(path=str(OUT/'hero-v3-awakening-ready.png'))
        before=page.evaluate("()=>__NL_CONTENT_C_QA__.mobileHeroQuality('liu').growth.q")
        page.locator('[data-nlh-action="mobileAwaken"]:visible').click()
        page.locator('.nlh-aw-fx').wait_for(timeout=3000)
        page.wait_for_function("()=>{const f=document.querySelector('.nlh-aw-atlas');return f?.dataset.phase==='gather'&&Number(f.dataset.draws)>0}",timeout=3000)
        page.screenshot(path=str(OUT/'hero-v3-awakening-gather.png'),animations='allow')
        page.wait_for_function("()=>{const f=document.querySelector('.nlh-aw-atlas');return f?.dataset.phase==='ascend'&&Number(f.dataset.elapsed)>800&&Number(f.dataset.draws)>=2}",timeout=3000)
        page.screenshot(path=str(OUT/'hero-v3-awakening-ascend.png'),animations='allow')
        page.wait_for_function("()=>{const f=document.querySelector('.nlh-aw-atlas');return f?.dataset.phase==='burst'&&Number(f.dataset.draws)>=2}",timeout=3000)
        receipt=page.locator('.nlh-aw-atlas').evaluate("(f)=>({ids:f.dataset.atlasIds.split(','),phase:f.dataset.phase,draws:Number(f.dataset.draws)})")
        page.screenshot(path=str(OUT/'hero-v3-awakening-fx.png'),animations='allow')
        check('awakening reuses four native atlas clips',len(receipt['ids'])==4 and receipt['draws']>=2,receipt)
        after=page.evaluate("()=>__NL_CONTENT_C_QA__.mobileHeroQuality('liu').growth.q")
        check('Liu awakening native transaction and success VFX',after>before,{'from':before,'to':after})
        page.locator('.nlh-aw-fx').wait_for(state='detached',timeout=5000)
        page.evaluate("(g)=>__P2_QA__.setGame(g)",base)
        result=page.evaluate("""()=>{const g=__P2_QA__.getGame(),id='liu',h=__NL_HERO_SYSTEMS_QA__,w=__NL_WORLD_A4_QA__,a=__NL_ADVANCED_QA__;
          g.hero[id].level=60;g.hero[id].xp=17;g.silver=100000;g.nlClassicA.merit=10000;
          g.nlClassicAdvanced.growth[id]={advanced:true};g.nlCity.levels.nl_city_hall=12;
          g.buildings.palace=12;g.cleared=Array.from({length:28},(_,i)=>i+1);
          g.nlItemsV1.stacks['nl-v3-rebirth-pill']=1;
          __P2_QA__.setGame(g);
          const loaded=__P2_QA__.getGame();
          if(loaded.hero[id].level!==60||loaded.hero[id].xp!==17||!loaded.nlClassicAdvanced.growth[id].advanced)throw Error('FIXTURE_NOT_LOADED');
          const q=w.rebirthQuote(id),s=loaded.silver,m=loaded.nlClassicA.merit,ok=w.rebirth(id),after=__P2_QA__.getGame();
          const duplicate=w.rebirth(id),oldAwake=a.awaken(id),oldAncient=h.ancientUpgrade(id);
          return {q,ok,duplicate,oldAwake,oldAncient,level:after.hero[id].level,xp:after.hero[id].xp,rank:after.nlClassicWorldA4.rebirth[id],silver:s-after.silver,merit:m-after.nlClassicA.merit,danAfter:after.nlItemsV1.stacks['nl-v3-rebirth-pill']||0,next:w.rebirthQuote(id),saved:JSON.parse(localStorage.getItem('muu_dinh_tam_quoc_v1')).version};}""")
        check('rebirth keeps level and XP, exact debit',result['ok'] and result['level']==60 and result['xp']==17 and result['rank']==1 and result['silver']==2000 and result['merit']==500 and result['danAfter']==0,result)
        check('next rebirth price and gate',result['next']['silver']==3000 and result['next']['merit']==550 and result['next']['gate']==65 and not result['duplicate'],result['next'])
        check('parallel legacy awakening and ancient purchases blocked',not result['oldAwake'] and not result['oldAncient'] and result['saved']==5,result)
        # Transaction acceptance: real P2 settlement on isolated strong-party fixture.
        # Hero power is seeded; stage clears, commander XP and pills are not.
        page.evaluate("""(base)=>{const q=__P2_QA__,g=structuredClone(base);q.closeBattle();
          g.roster=['liu','guan','zhang','zhao','huang'];
          for(const id of g.roster){g.hero[id]={...(g.hero[id]||{}),level:100,xp:0,troops:2000};g.nlClassicAdvanced.growth[id]={advanced:true};g.nlClassicWorldA4.rebirth[id]=8;}
          g.buildings.palace=12;g.nlCity.levels.nl_city_hall=12;g.silver=1000000;g.grain=1000000;g.reserve=50000;g.nlClassicA.orders=60;
          g.cleared=[];g.nlContentC.cleared={};g.nlContentC.mapsCleared={};g.nlContentC.mobileCommanderLevel=10;g.nlContentC.mobileCommanderXp=0;g.nlContentC.progressionV3Commander=true;
          g.nlProgressionV3={version:1,legacyMobileFloor:0,legacyCommanderFloor:10,danMilestones:{},danDaily:{day:null,count:0}};
          delete g.nlItemsV1.stacks['nl-v3-rebirth-pill'];q.setGame(g);__P3_QA__.assign('spear-van');}""",base)
        # E03 (one-screen final visual scope): inspect the actual 1280x720 Native P2 battlefield before the
        # progression fixture. Read-only composition probe; never advances combat.
        progression_fixture=page.evaluate("()=>structuredClone(__P2_QA__.getGame())")
        battle_start=page.evaluate("""()=>{const p=__P2_QA__;p.closeBattle();p.beginBattle(1,'campaign');const b=p.debugBattle();if(!b||b.finished)throw Error('E03_BATTLE_NOT_STARTED');b.next=Date.now()+999999;return {players:b.p.length,enemies:b.e.length,save:p.getGame().version};}""")
        page.wait_for_selector('#battle-canvas',timeout=15000)
        page.wait_for_function("""()=>{const d=window.__NL_ART_D2_QA__,m=d?.metrics?.();return !!d?.ready?.()&&!!m&&(m.premiumTroops+m.originalTroops)>0;}""",timeout=120000)
        page.wait_for_function("()=>window.__NL_WEB55_QA__?.terrain?.().ready===true",timeout=120000)
        page.wait_for_timeout(180)
        composition=page.evaluate("""()=>{const q=__P2_QA__,d=__NL_ART_D2_QA__,b=q.debugBattle(),c=document.querySelector('#battle-canvas'),terrain=window.__NL_WEB55_QA__?.terrain?.(),before=q.getGame(),roster=JSON.stringify(before.roster),slots=JSON.stringify(before.slots),unitSig=xs=>xs.map(u=>[u.id,u.team,u.slot,u.hp,u.maxHp,u.troops]).sort((a,b)=>String(a[2]).localeCompare(String(b[2]))),units=JSON.stringify([unitSig(b.p),unitSig(b.e)]),events=b.events.length;
          const rows=[...b.p,...b.e].map(u=>{const p=d.battlePosition(u);return {team:u.team,slot:u.slot,x:p.x,y:p.y,size:d.battleUnitSize(u),id:u.id};});
          const p=rows.filter(x=>x.team==='p'),e=rows.filter(x=>x.team==='e'),sizes=rows.map(x=>x.size).filter(Number.isFinite);
          const gap=p.length&&e.length?Math.min(...e.map(a=>Math.min(...p.map(x=>a.x-x.x)))):null,m=d.metrics(),seen=new Set(),scaleProbes=[];
          for(const u of [...b.p,...b.e]){const id=d.premium48Resolve(u);if(id&&!seen.has(id)){seen.add(id);const probe=d.premium48DesktopScaleProbe(u,false);if(probe)scaleProbes.push(probe);}}
          return {saveVersion:q.getGame().version,rosterInvariant:roster===JSON.stringify(q.getGame().roster),slotsInvariant:slots===JSON.stringify(q.getGame().slots),unitInvariant:units===JSON.stringify([unitSig(b.p),unitSig(b.e)]),eventInvariant:events===b.events.length,
            viewport:{width:innerWidth,height:innerHeight},canvas:{width:c?.width,height:c?.height},terrain:{width:terrain?.width,height:terrain?.height},
            scaleX:c?.width/terrain?.width,scaleY:c?.height/terrain?.height,player:p,enemy:e,gap,minSize:Math.min(...sizes),maxSize:Math.max(...sizes),scaleProbes,draws:m.premiumTroops+m.originalTroops,groups:m.premiumGroups+m.originalGroups};}""")
        report['battleComposition']=composition
        check('E03 closer formations and larger native troop silhouettes',
              battle_start['save']==5 and battle_start['players']>0 and battle_start['enemies']>0 and
              composition['saveVersion']==5 and composition['rosterInvariant'] and composition['slotsInvariant'] and
              composition['unitInvariant'] and composition['eventInvariant'] and
              composition['viewport']=={'width':1280,'height':720} and
              composition['terrain']=={'width':1056,'height':480} and
              abs(composition['scaleX']-composition['scaleY'])<.001 and 1.15<=composition['scaleX']<=1.18 and
              composition['gap'] is not None and 100<=composition['gap']<=210 and
              48.5<=composition['minSize']<=56 and composition['maxSize']<=56.1 and
              len(composition['scaleProbes'])>=1 and all(x['overlap']<=.10 and x['minAlpha']>30 for x in composition['scaleProbes']) and
              composition['draws']>0 and composition['groups']>0,composition)
        page.screenshot(path=str(OUT/'hero-v2-battle-composition.png'),full_page=False)
        page.evaluate("(g)=>{const p=__P2_QA__;p.closeBattle();p.setGame(g)}",progression_fixture)
        # Preserve the seeded five-hero fixture instead of the fresh three-hero Save.
        restored_fixture=page.evaluate("()=>{const g=__P2_QA__.getGame();return {version:g.version,roster:g.roster,slots:g.slots,levels:g.roster.map(id=>g.hero[id].level)}}")
        check('E03 visual probe preserves progression fixture',restored_fixture=={"version":5,"roster":progression_fixture["roster"],"slots":progression_fixture["slots"],"levels":[progression_fixture["hero"][id]["level"] for id in progression_fixture["roster"]]},restored_fixture)
        # All rewards below come from actual victories, not calls to the grant helper.
        result=page.evaluate("""()=>{const p=__P2_QA__,c=__NL_CONTENT_C_QA__,item='nl-v3-rebirth-pill',rows=[];
          const snap=()=>{const g=p.getGame(),s=c.state();let xp=s.mobileCommanderXp;for(let i=10;i<s.mobileCommanderLevel;i++)xp+=100+5*i;return {level:s.mobileCommanderLevel,xp,pills:g.nlItemsV1.stacks[item]||0,clears:g.cleared.length,repeat:g.nlProgressionV3?.repeatXp?.count||0,danDaily:g.nlProgressionV3?.danDaily?.count||0};};
          const fight=(kind,target)=>{p.closeBattle();const g=p.getGame();for(const id of g.roster)g.hero[id].troops=2000;g.grain=Math.max(g.grain,100000);p.setGame(g);
            const before=snap();if(kind==='web')p.beginBattle(target);else c.startNpc(target);
            const b=p.debugBattle();if(!b||b.finished)throw Error('LAUNCH_BLOCKED:'+kind+':'+target);
            b.seed=7777;p.skipBattle();const done=p.getBattle();if(!done?.finished||!done.won)throw Error('VICTORY_REQUIRED:'+kind+':'+target);
            const after=snap();p.finishBattle();const second=snap();if(JSON.stringify(after)!==JSON.stringify(second))throw Error('DUPLICATE_SETTLEMENT');
            rows.push({kind,target,before,after});p.closeBattle();return after;};
          const map1=c.map('wiki-map-1'),map2=c.map('wiki-map-2');if(!map1?.npcs?.length||!map2?.npcs?.length)throw Error('MAP_IDS');
          const initial=snap(),locked=!c.readyNpc(map2.npcs[0].id);
          for(let s=1;s<=12;s++)fight('web',s);
          const web=snap();
          for(const n of map1.npcs)fight('mobile',n.id);
          const map=snap(),open=c.readyNpc(map2.npcs[0].id);
          for(let i=0;i<11;i++)fight('web',12);
          const end=snap();p.persist();return {initial,locked,web,map,open,end,rows,map2Gate:map2.sourceUnlockLevel};}""")
        report['progressionTransactions']=result
        print('PROGRESSION V3 TRANSACTIONS',json.dumps(result,ensure_ascii=False),flush=True)
        check('fresh commander and genuine sequential Web unlock',result['initial']['level']==10 and result['locked'] and result['web']['clears']==12,result['web'])
        check('Web first-clear commander XP and five milestone pills',result['web']['xp']-result['initial']['xp']==1374 and result['web']['pills']==5,result['web'])
        check('combined Web and Mobile route opens map 2',result['open'] and result['map']['level']>=result['map2Gate'],result['map'])
        check('daily repeat limits, no duplicate settlement',result['end']['pills']-result['map']['pills']==5 and result['end']['repeat']==10 and result['end']['danDaily']==5,result['end'])
        saved=page.evaluate("""()=>{const g=__P2_QA__.getGame();return {version:g.version,commander:g.nlContentC.mobileCommanderLevel,xp:g.nlContentC.mobileCommanderXp,pills:g.nlItemsV1.stacks['nl-v3-rebirth-pill'],progress:g.nlProgressionV3};}""")
        page.reload(wait_until='domcontentloaded',timeout=180000)
        page.wait_for_function("()=>document.getElementById('nl-boot-screen')?.hidden && window.__NL_HERO_SYSTEMS_QA__",timeout=180000)
        loaded=page.evaluate("""()=>{const g=__P2_QA__.getGame();return {version:g.version,commander:g.nlContentC.mobileCommanderLevel,xp:g.nlContentC.mobileCommanderXp,pills:g.nlItemsV1.stacks['nl-v3-rebirth-pill'],progress:g.nlProgressionV3};}""")
        check('actual reload Save v5 preserves earned progression',saved==loaded and loaded['version']==5,loaded)
        # Legacy migration: preserve permission and stored commander floor, not new rewards.
        legacy=page.evaluate("""()=>{const p=__P2_QA__,g=p.getGame(),c=__NL_CONTENT_C_QA__;delete g.nlProgressionV3;delete g.nlContentC.progressionV3Commander;
          const oldLevel=g.nlContentC.mobileCommanderLevel,oldPills=g.nlItemsV1.stacks['nl-v3-rebirth-pill'],oldRoster=JSON.stringify(g.roster);
          p.setGame(g);const s=c.state(),a=p.getGame();return {version:a.version,oldLevel,level:s.mobileCommanderLevel,oldPills,pills:a.nlItemsV1.stacks['nl-v3-rebirth-pill'],roster:JSON.stringify(a.roster)===oldRoster,floor:a.nlProgressionV3?.legacyMobileFloor};}""")
        check('old Save v5 migration preserves commander, roster and items',legacy['version']==5 and legacy['level']>=legacy['oldLevel'] and legacy['pills']==legacy['oldPills'] and legacy['roster'],legacy)
        check('no JavaScript errors',not report['pageErrors'],report['pageErrors'])
    finally:
        (OUT/'hero-v2-report.json').write_text(json.dumps(report,ensure_ascii=False,indent=2),encoding='utf-8')
        context.close()
        browser.close()
