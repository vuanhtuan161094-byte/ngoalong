"""Real Web hero journey: semantic menu, twelve tabs, art and layout evidence."""
import hashlib,json,os,shutil
from pathlib import Path
from playwright.sync_api import sync_playwright
from nl_hero_ui_routes import open_tavern, open_hero_group, leave_tavern
ROOT=Path(__file__).resolve().parents[1]
OUT=Path(os.environ.get('NL_HERO_EVIDENCE',str(ROOT/'qa'/'hero-production')))
GAME_URL=os.environ.get('NGOA_LONG_TEST_BASE_URL') or (ROOT/'index.html').as_uri()
TABS=['hero','training','troops','commander','specialWeapon','inheritance','destiny','equipment','formation','rewards','recruit','awakening']
def open_nav(page, tab):
    control=page.locator('.nav[data-tab="'+tab+'"]')
    if not control.is_visible():
        page.locator('#rc-open-menu').click()
    control.click()

def select_hero_system(page, tab):
    if tab=='recruit':
        open_tavern(page)
    elif tab=='formation':
        # Compatibility summary only; actual formation dock exercised below.
        leave_tavern(page)
        page.evaluate("()=>__NL_HERO_SYSTEMS_QA__.selectSystem('formation')")
        page.locator('.nlh-root[data-premium-system="formation"]:visible').wait_for(timeout=15000)
    else:
        open_hero_group(page,tab)
    if tab=='hero':
        page.locator('[data-rc-hero-focus="overview"] .nlh-hero-overview').wait_for(state='visible',timeout=10000)
        # B03 desktop design lock: native roster is available on demand.
        picker=page.locator('[data-rc-hero-focus="overview"] details.nlux-b03-picker')
        assert picker.count()==1 and picker.locator('summary').is_visible()
        assert picker.locator('.nlh-roster').count()==1
        assert page.locator('[data-hero-stat]').count()==9
        assert page.locator('[data-gear-slot]').count()==7
        assert page.locator('.nlh-overview-skill').is_visible()
    else:
        page.locator('[data-nlh-system-body="'+tab+'"]').wait_for(state='visible',timeout=10000)

def choose_overview_hero(page,hero_id):
    picker=page.locator('[data-rc-hero-focus="overview"] details.nlux-b03-picker')
    if picker.get_attribute('open') is None:
        picker.locator('summary').click()
    card=picker.locator('.nlh-portrait-card[data-nlh-hero="'+hero_id+'"]')
    assert picker.locator('.nlh-roster').is_visible() and card.is_visible()
    card.click()
    page.wait_for_function("(id)=>window.__P2_QA__.getGame().heroDevelopment.selectedHero===id",arg=hero_id)
    # A native render can rebuild the details closed; reopen to inspect the
    # actual pressed state, then restore the normal closed overview.
    if picker.get_attribute('open') is None:
        picker.locator('summary').click()
    assert card.get_attribute('aria-pressed')=='true'
    if picker.get_attribute('open') is not None:
        picker.locator('summary').click()
    assert picker.get_attribute('open') is None

def open_recruit(page,hero_id):
    page.locator('.nav[data-tab="heroes"]').click()
    select_hero_system(page,'recruit')
    query=page.locator('[data-nl-recruit-query]')
    query.fill(hero_id)
    page.locator('[data-nl-recruit-search]').click()
    target=page.locator('[data-nlh-system-body="recruit"] [data-nl-unified-recruit-id="'+hero_id+'"]')
    target.wait_for(state='attached',timeout=10000)
    # Actual user-facing semantic page selector; no forced click.
    chooser=page.locator('#nl-screen-select')
    if not target.is_visible() and chooser.count():
        for i in range(chooser.locator('option').count()):
            chooser.select_option(str(i))
            if target.is_visible():break
    target.scroll_into_view_if_needed()
    target.click(timeout=10000)
    confirmation=page.locator('[data-rc-recruit-success-close]:visible')
    if confirmation.count():
        confirmation.first.click()
        assert not page.locator('.rc-recruit-success-shade:visible').count()
def select_equipment_tile(bridge, key):
    # D09 desktop uses a single visible native inspector. Select the real
    # catalogue/owned tile before its original transaction button.
    bridge.locator('[data-d09-armory]').wait_for(state='visible',timeout=10000)
    tile=bridge.locator('[data-d09-select="'+key+'"]:visible')
    tile.wait_for(state='visible',timeout=10000)
    tile.click()

def verify_campaign_boundary(page):
    """An exhausted Mobile map offers an earned path without a silent transaction."""
    page.locator('.nav[data-tab="campaign"]').click()
    # The fixed-window router remembers the last page of each tab, including
    # Di sản. Explicitly enter the Mobile page through the real screen selector.
    chooser=page.locator('#nl-screen-select')
    chooser.wait_for(state='visible',timeout=15000)
    page.wait_for_function("""()=>[...document.querySelectorAll('#nl-screen-select option')].some(o=>o.textContent.includes('Thiên Hạ'))""",timeout=15000)
    mobile=chooser.locator('option').evaluate_all("(opts)=>opts.find(o=>o.textContent.includes('Thiên Hạ'))?.value")
    assert mobile is not None,'Missing native Mobile campaign route'
    chooser.select_option(mobile)
    action=page.locator('[data-nlc-action="legacy-campaign"]:visible')
    page.locator('.stage-grid').first.wait_for(state='hidden',timeout=15000)
    action.wait_for(state='visible',timeout=15000)
    snapshot="""()=>{
      const g=__P2_QA__.getGame(),s=g.nlContentC;
      return {level:s.mobileCommanderLevel,xp:s.mobileCommanderXp,orders:g.nlClassicA.orders,
        gold:g.gold,legacy:g.cleared,clears:s.cleared,reports:g.battleReports.length};
    }"""
    before=page.evaluate(snapshot)
    label=action.locator('xpath=ancestor::div[contains(@class,"nlc-row")]').inner_text()
    gap=sum(100+5*level for level in range(before['level'],20))-before['xp']
    assert gap>0 and 'Cấp 20' in label and str(gap)+' EXP' in label.replace('.','').replace(',',''),label
    page.screenshot(path=str(OUT/'campaign-boundary.png'))
    action.click()
    page.locator('.stage-grid:visible').first.wait_for(timeout=15000)
    assert page.evaluate(snapshot)==before
    page.screenshot(path=str(OUT/'campaign-legacy.png'))
    return label

def main():
    OUT.mkdir(parents=True,exist_ok=True)
    report={'viewport':[1280,720],'html_sha256':hashlib.sha256((ROOT/'index.html').read_bytes()).hexdigest(),'screens':[],'page_errors':[],'acceptance':'PENDING_OWNER_VISUAL_REVIEW'}
    with sync_playwright() as p:
        browser=p.chromium.launch(headless=True,args=['--no-sandbox','--disable-dev-shm-usage'],executable_path=os.environ.get('PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH') or shutil.which('chromium'))
        page=browser.new_page(viewport={'width':1280,'height':720})
        page.add_init_script('window.__P2_ENABLE_QA__=true;')
        page.on('pageerror',lambda e:report['page_errors'].append(str(e)))
        page.goto(GAME_URL,wait_until='domcontentloaded',timeout=180000)
        page.locator('.nav[data-tab="heroes"]').click()
        report['runtime'] = page.evaluate("""()=>{const q=window.__P2_QA__, c=window.__NL_CONTENT_C_QA__, g=q.getGame();return {saveVersion:g.version,roster:g.roster,sourceCounts:c.counts,troopCoverage:c.mobileTroopRuntimeCoverage(),skillAudit:c.skillAudit(),auditWarning:'Unresolved, partial and retained-source-text rows counted separately; not fully implemented skill counts'}}""")
        assert report['runtime']['saveVersion']==5
        waves=page.evaluate("""()=>{
          const c=window.__NL_CONTENT_C_QA__;
          const d=c.describeSkill({name:'QA heal waves',desc:'Trị liệu toàn phe ta 3 lần (mức trị liệu bằng 20% mưu công)'},'strategist',false,[]);
          return {waves:d.sourceHealWaves||[],classification:d.skillFieldProvenance.secondaryEffects};
        }""")
        assert len(waves['waves'])==3 and all(w['targetMode']=='ALL_ALLIES' and w['mult']==0.2 for w in waves['waves']),waves
        report['d_repeated_healing']=waves
        roster=report['runtime']['roster']
        assert len(roster)>=2, 'Expected two owned heroes in fresh game'
        chosen=roster[1]
        select_hero_system(page,'hero')
        choose_overview_hero(page,chosen)
        assert page.locator('[data-nlh-hero-summary="'+chosen+'"]').is_visible()
        assert page.evaluate("window.__P2_QA__.getGame().heroDevelopment.selectedHero")==chosen
        report['selectedHero']=chosen
        for tab in TABS:
            select_hero_system(page,tab)
            body=page.locator('[data-nlh-system-body="'+tab+'"]')
            if tab=='hero':
                # One screenshot contains the actual selected identity, stats, equipment and skill.
                page.screenshot(path=str(OUT/'hero-focused-default.png'))
                assert page.locator('[data-nlh-hero-summary="'+chosen+'"]').is_visible()
                assert page.locator('[data-hero-stat]').count()==9
                assert page.locator('[data-gear-slot]').count()==7
            body.wait_for(state='visible',timeout=10000)
            assert page.evaluate("window.__P2_QA__.getGame().heroDevelopment.selectedHero")==chosen,tab
            page.evaluate("()=>Promise.all([...document.querySelectorAll('.nlh-root img')].map(i=>i.decode().catch(()=>null)))")
            metrics=body.evaluate("""el=>({documentOverflow:document.documentElement.scrollWidth>innerWidth+2||document.documentElement.scrollHeight>innerHeight+2,bodyHeight:el.clientHeight,bodyScrollHeight:el.scrollHeight,images:[...document.querySelectorAll('.nlh-root img')].map(i=>({loaded:i.complete&&i.naturalWidth>0,visible:!!i.getClientRects().length}))})""")
            page.screenshot(path=str(OUT/(tab+'.png')))
            if tab=='hero':
                assert page.locator('[data-nlh-hero-summary="'+chosen+'"]').is_visible()
            metrics['visibleBrokenImages']=sum(1 for im in metrics['images'] if im['visible'] and not im['loaded'])
            report['screens'].append({'tab':tab,**metrics})
        # U1: real default navigation, shared hero selection, legacy reachability.
        open_nav(page,'barracks')
        troop=page.locator('[data-nlc-panel="mobile-troops"]')
        troop.wait_for(state='visible',timeout=10000)
        assert troop.locator('[data-nlc-hero]').input_value()==chosen
        second=roster[0]
        troop.locator('[data-nlc-hero]').select_option(second)
        page.wait_for_function("(id)=>window.__P2_QA__.getGame().heroDevelopment.selectedHero===id",arg=second)
        report['u1_barracks_selected']=second
        page.screenshot(path=str(OUT/'u1-barracks.png'))
        # Only one live elite mutation UI; the Barracks shortcut routes to it.
        assert page.locator('[data-nlc-panel="mobile-elite"]').count()==0
        shortcut=page.locator('[data-nl-army-commander]')
        chooser=page.locator('#nl-screen-select')
        for i in range(chooser.locator('option').count()):
            chooser.select_option(str(i))
            if shortcut.is_visible():break
        shortcut.click()
        page.locator('[data-nlh-system-body="commander"]').wait_for(state='visible',timeout=10000)
        assert page.locator('[data-nlc-panel="mobile-elite"]').count()==1
        report['u17_single_elite_route']=True
        elite=page.locator('[data-nlh-system-body="commander"] [data-nlc-elite-hero]')
        assert elite.input_value()==second
        # Use the shared native roster, not the retired duplicate selector.
        page.locator('.nlh-root[data-premium-system="commander"] [data-rc-hero-open="roster"]:visible').click()
        page.locator('.nlh-root[data-premium-system="commander"] .nlh-portrait-card[data-nlh-hero="'+chosen+'"]:visible').click()
        page.wait_for_function("(id)=>window.__P2_QA__.getGame().heroDevelopment.selectedHero===id",arg=chosen)
        assert elite.input_value()==chosen
        # U1.5: inventory owner selection follows the same saved general.
        page.locator('.nav[data-tab="equipment"]').click()
        equipment=page.locator('[data-nl-item-bridge]')
        equipment.wait_for(state='visible',timeout=10000)
        assert equipment.locator('[data-nli-hero]').input_value()==chosen
        equipment.locator('[data-nli-hero]').select_option(second)
        page.wait_for_function("(id)=>window.__P2_QA__.getGame().heroDevelopment.selectedHero===id",arg=second)
        page.screenshot(path=str(OUT/'u1-equipment.png'))
        page.locator('.nav[data-tab="heroes"]').click()
        assert page.evaluate("window.__P2_QA__.getGame().heroDevelopment.selectedHero")==second
        # Desktop overview has one on-demand native picker, not duplicated controls.
        select_hero_system(page,'hero')
        choose_overview_hero(page,chosen)
        assert page.evaluate("window.__P2_QA__.getGame().heroDevelopment.selectedHero")==chosen
        assert page.locator('[data-nlh-hero-summary="'+chosen+'"]').is_visible()
        report['u1_equipment_shared_owner']=True
        page.locator('.nav[data-tab="campaign"]').click()
        campaign=page.locator('[data-nlc-panel="campaign"]')
        campaign.wait_for(state='visible',timeout=10000)
        assert 'Thiên Hạ' in page.locator('#nl-screen-select option:checked').inner_text()
        report['u1_campaign_primary']=True
        page.screenshot(path=str(OUT/'u1-campaign.png'))
        chooser=page.locator('#nl-screen-select')
        legacy=chooser.locator('option').evaluate_all("(opts)=>opts.find(o=>o.textContent.includes('Di sản · 28 ải'))?.value")
        assert legacy is not None,'Legacy progression remains required for old gates'
        chooser.select_option(legacy)
        assert page.locator('.stage-grid').first.is_visible()
        report['u1_legacy_reachable']=True
        page.locator('.nav[data-tab="formation"]').click()
        board=page.locator('.formation-board').first
        board.wait_for(state='visible',timeout=10000)
        assert board.locator('[data-slot]').count()==9
        page.screenshot(path=str(OUT/'u1-formation.png'))
        page.reload(wait_until='domcontentloaded',timeout=180000)
        page.locator('.nav[data-tab="heroes"]').click()
        report['reloadSelectedHero']=page.evaluate("window.__P2_QA__.getGame().heroDevelopment.selectedHero")
        report['reloadSaveVersion']=page.evaluate("window.__P2_QA__.getGame().version")
        assert report['reloadSelectedHero']==chosen and report['reloadSaveVersion']==5
        # U1.2 isolated new-save fixture: exercise actual launch and native
        # settlement with controlled enemy HP. This is not a human battle win.
        fresh=browser.new_page(viewport={'width':1280,'height':720})
        fresh.add_init_script('window.__P2_ENABLE_QA__=true;')
        fresh.goto(GAME_URL,wait_until='domcontentloaded',timeout=180000)
        result=fresh.evaluate("""()=>{
          const q=window.__P2_QA__,c=window.__NL_CONTENT_C_QA__,g=q.getGame();
          const progress=window.__NL_PROGRESS_QA__,before=progress.snapshot(),legacy=JSON.stringify(g.cleared),next=c.nextNpc();
          const orders=g.nlClassicA.orders;
          if(!next||!c.startNpc(next.n.id))return {launched:false,before};
          const b=q.debugBattle(),isNpc=b?.nlContentC?.id===next.n.id;
          // Isolated fixture: source ID 296 is a damage relationship, not forced targeting.
          const taunter=b.p[0],other=b.p[1],enemy=b.e[0];
          const tauntApp={sourceId:'296',sourceName:'Khiêu Khích',kind:'mobile-source-taunt-296',turns:1,values:{nonTaunterDamageMultiplier:.7}};
          const tauntApplied=c.applyMobileSourceStatus(enemy,tauntApp,taunter);
          const bound=enemy.effects.find(e=>e.kind===tauntApp.kind)?.mobileSourceValues;
          const ownHit=c.p2Hit(structuredClone(enemy),structuredClone(taunter),'physical',1);
          const otherHit=c.p2Hit(structuredClone(enemy),structuredClone(other),'physical',1);
          const taunt={applied:tauntApplied,owner:bound?.taunterId,expected:taunter.id,own:ownHit.mobileSourceTaunt||null,other:otherHit.mobileSourceTaunt||null};
          enemy.effects=enemy.effects.filter(e=>e.kind!==tauntApp.kind);
          for(const e of b.e)e.hp=0;
          if(!b.finished)q.finishBattle();
          const after=q.getGame(),p=progress.snapshot(),silver=after.silver,merit=after.nlClassicA.merit;
          q.finishBattle();const repeated=q.getGame();
          return {launched:true,isNpc,taunt,before,after:p,legacyUnchanged:JSON.stringify(after.cleared)===legacy,
            orderOnce:after.nlClassicA.orders===orders-1,settled:c.state().cleared[next.n.id]===true,
            gate1:progress.gate(1),gate2:progress.gate(2),
            duplicateSafe:repeated.silver===silver&&repeated.nlClassicA.merit===merit,
            saveVersion:after.version,classification:'CONTROLLED_SETTLEMENT_FIXTURE'};
        }""")
        report['u1_progression_fixture']=result
        assert result['launched'] and result['isNpc'],result
        taunt=result['taunt']
        assert taunt['applied'] and taunt['owner']==taunt['expected'] and taunt['own'] is None and taunt['other']['multiplier']==0.7,taunt
        # Progression V3 counts complete Mobile maps, never individual NPCs.
        assert result['before']['milestone']==result['after']['milestone']==0,result
        assert result['after']['mobileClears']==1 and result['after']['mobileMaps']==0,result
        assert result['legacyUnchanged'] and result['orderOnce'] and result['settled'],result
        assert not result['gate1'] and not result['gate2'] and result['duplicateSafe'] and result['saveVersion']==5,result
        fresh.reload(wait_until='domcontentloaded',timeout=180000)
        assert fresh.evaluate("window.__NL_PROGRESS_QA__.snapshot()")==result["after"]
        # Isolated corrupt-save regression; never used by the earned journey.
        invalid_clear=fresh.evaluate("""()=>{
          const q=window.__P2_QA__,c=window.__NL_CONTENT_C_QA__,p=window.__NL_PROGRESS_QA__;
          const next=c.nextNpc()?.n.id,before=p.snapshot(),g=structuredClone(q.getGame());
          if(!next)return {next:null};
          const commander=c.state().mobileCommanderLevel;
          g.nlContentC.cleared[next]='false';
          g.nlContentC.cleared['invalid-source-npc-fixture']=true;
          q.setGame(g);
          const after=p.snapshot(),actual=c.nextNpc()?.n.id;
          return {next,actual,before:before.milestone,after:after.milestone,
            validCount:window.__NL_MOBILE_CLEAR_COUNT__(q.getGame()),
            commanderBefore:commander,commanderAfter:c.state().mobileCommanderLevel,
            saveVersion:q.getGame().version};
        }""")
        report['d_invalid_clear_fixture']=invalid_clear
        assert invalid_clear['next'] and invalid_clear['next']==invalid_clear['actual'],invalid_clear
        assert invalid_clear['before']==invalid_clear['after']==0 and invalid_clear['validCount']==1,invalid_clear
        assert invalid_clear['commanderBefore']==invalid_clear['commanderAfter'] and invalid_clear['saveVersion']==5,invalid_clear
        # Separate controlled boundary fixture. Complete exactly the current map,
        # check the positive gate and persistence independently of the paid journey.
        boundary=fresh.evaluate("""()=>{
          const q=__P2_QA__,c=__NL_CONTENT_C_QA__,p=__NL_PROGRESS_QA__;
          const map=c.nextNpc().map,g=structuredClone(q.getGame());
          for(const n of map.npcs)g.nlContentC.cleared[n.id]=true;
          q.setGame(g);
          return {snapshot:p.snapshot(),gate1:p.gate(1),gate2:p.gate(2)};
        }""")
        assert boundary['snapshot']['mobileMaps']==boundary['snapshot']['milestone']==1,boundary
        assert boundary['gate1'] and not boundary['gate2'] and not boundary['snapshot']['legacyClears'],boundary
        fresh.reload(wait_until='domcontentloaded',timeout=180000)
        assert fresh.evaluate("window.__NL_PROGRESS_QA__.snapshot()")==boundary['snapshot']
        boundary['route']=verify_campaign_boundary(fresh)
        report['controlled_first_map']=boundary
        # Explicit old-save migration: all five canonical clears AND the map's
        # original settlement receipt must exist. Only XP may change.
        migration=fresh.evaluate("""()=>{
          const q=__P2_QA__,c=__NL_CONTENT_C_QA__,base=structuredClone(q.getGame()),map=c.map('wiki-map-1');
          const wallet=g=>JSON.stringify({silver:g.silver,gold:g.gold,grain:g.grain,iron:g.iron,
            merit:g.nlClassicA.merit,orders:g.nlClassicA.orders,clears:g.nlContentC.cleared,maps:g.nlContentC.mapsCleared,legacy:g.cleared});
          const old=structuredClone(base),s=old.nlContentC;
          s.cleared=Object.fromEntries(map.npcs.map(n=>[n.id,true]));s.mapsCleared={[map.id]:true};
          s.mobileCommanderLevel=14;s.mobileCommanderXp=86;delete s.mobileChapterBridgeV1;delete s.mobileChapterBridgeMigration;
          const partial=structuredClone(old);delete partial.nlContentC.cleared[map.npcs.at(-1).id];
          q.setGame(partial);const partialState=c.state();
          const high=structuredClone(old);high.nlContentC.mobileCommanderLevel=23;high.nlContentC.mobileCommanderXp=47;
          q.setGame(high);const highState=c.state();
          const before=wallet(old);q.setGame(old);const first=c.state(),after=q.getGame();
          const next=c.nextNpc();q.persist();
          return {partial:[partialState.mobileCommanderLevel,partialState.mobileCommanderXp],
            high:[highState.mobileCommanderLevel,highState.mobileCommanderXp],
            level:first.mobileCommanderLevel,xp:first.mobileCommanderXp,receipt:first.mobileChapterBridgeMigration,
            walletUnchanged:before===wallet(after),next:next?.map.id,version:after.version};
        }""")
        assert migration['partial']==[14,86] and migration['high']==[23,47],migration
        assert migration['level']==20 and migration['xp']==0 and migration['receipt']['amount']==1009,migration
        assert migration['walletUnchanged'] and migration['next']=='wiki-map-2' and migration['version']==5,migration
        fresh.reload(wait_until='domcontentloaded',timeout=180000)
        reloaded=fresh.evaluate("""()=>{const s=__NL_CONTENT_C_QA__.state();return {level:s.mobileCommanderLevel,xp:s.mobileCommanderXp,receipt:s.mobileChapterBridgeMigration,next:__NL_CONTENT_C_QA__.nextNpc()?.map.id}}""")
        assert reloaded=={k:migration[k] for k in ('level','xp','receipt','next')},reloaded
        report['commercial_chapter_migration']=migration
        print('PASS old Save exact chapter XP migration and reload',json.dumps(migration),flush=True)
        # Check all three adapters against one real catalogue and one debit.
        fresh.close()
        recruits=browser.new_page(viewport={'width':1280,'height':720})
        recruits.add_init_script('window.__P2_ENABLE_QA__=true;')
        recruits.goto(GAME_URL,wait_until='domcontentloaded',timeout=180000)
        recruits.evaluate("""()=>{
          const q=window.__P2_QA__,base=q.getGame();
          const g=structuredClone(base);g.cleared=Array.from({length:28},(_,i)=>i+1);g.silver=1000000;g.freeRecruit=true;q.setGame(g);
        }""")
        open_nav(recruits,'heroes')
        select_hero_system(recruits,'recruit')
        # Hero207 is an identity cohort. Selecting the legacy filter must
        # never bypass its canonical NPC requirement (see nl_heroes207_browser).
        recruit_result=recruits.evaluate("""()=>{
          const q=window.__P2_QA__,a=window.__NL_UNIFIED_RECRUIT_QA__;
          const rows=a.rows(),unique=new Set(rows.map(x=>x.id)).size===rows.length;
          const results=[];
          const story=rows.find(x=>x.originalAdapter==='hero207'&&x.adapter==='source'&&x.npcGate?.npcId&&!x.owned);
          if(!story||story.enabled||a.recruit(story.id))throw Error('Expected a locked Hero207 NPC route');
          const fixture=structuredClone(q.getGame());
          fixture.nlContentC.cleared[story.npcGate.npcId]=true;
          q.setGame(fixture);
          for(const adapter of ['classic','source','mobile']){
            const filter=document.querySelector('[data-nl-recruit-method]');
            if(!filter)throw Error('Missing native recruitment method selector');
            filter.value=adapter==='source'?'source':'all';
            filter.dispatchEvent(new Event('change',{bubbles:true}));
            const h=a.rows().find(x=>x.adapter===adapter&&x.enabled&&(adapter!=='source'||x.id===story.id));
            if(!h){results.push({adapter,ok:false,reason:'no eligible row',available:a.rows().filter(x=>x.originalAdapter===adapter).slice(0,5).map(x=>({id:x.id,adapter:x.adapter,stage:x.stage,ready:x.ready,owned:x.owned}))});continue;}
            const before=q.getGame(),balance=before.silver,roster=before.roster.length;
            const ok=a.recruit(h.id),after=q.getGame(),duplicate=a.recruit(h.id);
            results.push({adapter,id:h.id,ok:ok&&after.silver===balance-h.silver&&after.roster.length===roster+1&&after.roster.includes(h.id)&&!duplicate&&q.getGame().silver===after.silver&&after.nlClassicA.recruitReceipts.filter(x=>x.id===h.id).length===1});
          }
          return {unique,total:rows.length,results,saveVersion:q.getGame().version};
        }""")
        report['u1_unified_recruit']=recruit_result
        assert recruit_result['unique'] and all(x['ok'] for x in recruit_result['results']) and recruit_result['saveVersion']==5,recruit_result
        # Imported conflicting save: explicit Mobile assignment wins, old
        # fields are archived; inspect the real P2 unit instead of UI labels.
        army=recruits.evaluate("""()=>{
          const q=window.__P2_QA__,a=window.__NL_ARMY_QA__,c=window.__NL_CONTENT_C_QA__,g=structuredClone(q.getGame()),id=g.roster[0];
          g.nlContentC=g.nlContentC||{};g.nlContentC.mobileTroopAssigned={...(g.nlContentC.mobileTroopAssigned||{}),[id]:'15'};
          g.nlClassicWebB4=g.nlClassicWebB4||{};g.nlClassicWebB4.assigned={...(g.nlClassicWebB4.assigned||{}),[id]:'U1-conflict-fixture'};
          g.nlr03=g.nlr03||{};g.nlr03.evolutions={...(g.nlr03.evolutions||{}),[id]:'U1-conflict-fixture'};
          q.setGame(g);const profile=a.profile(id),unit=c.p2Unit(id,'p',0,1),after=q.getGame();
          return {profile,unitProfile:unit.nlArmyProfile,legacyArchived:!after.nlClassicWebB4.assigned[id]&&!after.nlr03.evolutions[id]&&!!after.nlContentC.mobileTroopLegacy[id],noWebOverlay:!unit.nlClassicWebUnit,noR03Overlay:!unit.r03Branch,saveVersion:after.version};
        }""")
        report['u1_army_conflict_fixture']=army
        assert army['profile']['owner']=='mobile' and army['profile']['id']=='15' and army['unitProfile']['id']=='15',army
        assert army['legacyArchived'] and army['noWebOverlay'] and army['noR03Overlay'] and army['saveVersion']==5,army
        # Check imported hall-level reconciliation without free resource credit.
        hall=recruits.evaluate("""()=>{
          const q=window.__P2_QA__,city=window.__NL_CITY_QA__,g=structuredClone(q.getGame());
          g.buildings.palace=4;g.nlCity.levels.nl_city_hall=2;g.nlCity.construction=null;
          g.lastTick=Date.now()+86400000;const silver=g.silver,grain=g.grain;
          q.setGame(g);city.view();const after=q.getGame();
          return {palace:after.buildings.palace,hall:after.nlCity.levels.nl_city_hall,wallet:after.silver===silver&&after.grain===grain,version:after.version};
        }""")
        report['u1_hall_migration']=hall
        assert hall['palace']==hall['hall']==4 and hall['wallet'] and hall['version']==5,hall
        # U1.6 shared tax allowance: two entry points, one daily budget.
        tax=recruits.evaluate("""()=>{
          const q=window.__P2_QA__,a=window.__NL_CLASSIC_A_QA__,city=window.__NL_CITY_QA__,g=structuredClone(q.getGame());
          g.nlClassicA.taxUsed=10;g.nlCity.levels.nl_city_tax_office=1;g.nlCity.dailyUsage={};g.nlCity.cooldowns={};g.nlCity.operations={};
          g.grain=100000;g.lastTick=Date.now()+86400000;q.setGame(g);
          const before=a.taxRemaining(),intent={kind:'operate',id:'nl_city_tax_office',operationId:'tax',actionId:'qa:u1:shared-tax'};
          const first=city.act(intent),mid=a.taxRemaining(),wallet=q.getGame().silver,dup=city.act(intent);
          const noDouble=q.getGame().silver===wallet,classic=a.tax(),end=a.taxRemaining(),last=city.act({...intent,actionId:'qa:u1:tax-block'});
          return {before,mid,end,first:first.ok,duplicate:dup.duplicate===true,noDouble,classic,blocked:!last.ok,code:last.code};
        }""")
        report['u1_shared_tax']=tax
        assert tax['before']==2 and tax['mid']==1 and tax['end']==0 and tax['first'] and tax['duplicate'] and tax['noDouble'] and tax['classic'] and tax['blocked'],tax
        recruits.close()
        # One connected game journey on a prepared starter save. Only starting
        # resources/commander are supplied; native actions pay costs and resolve
        # battle. No enemy HP, reward, cleared flag or battle result is injected.
        journey=browser.new_page(viewport={'width':1280,'height':720})
        journey.add_init_script('window.__P2_ENABLE_QA__=true;')
        journey.on('pageerror',lambda e:report['page_errors'].append(str(e)))
        journey.goto(GAME_URL,wait_until='domcontentloaded',timeout=180000)
        journey.evaluate("""()=>{
          const q=window.__P2_QA__,g=structuredClone(q.getGame());
          g.silver=200000;g.grain=100000;g.iron=20000;g.gold=100;g.lastTick=Date.now()+86400000;
          g.nlCity.levels.nl_city_hall=Math.max(1,g.nlCity.levels.nl_city_hall||0);
          g.nlContentC.mobileCommanderLevel=20;q.setGame(g);
        }""")
        journey.locator('.nav[data-tab="city"]').click()
        city_result=journey.evaluate("""()=>{
          const q=window.__P2_QA__,a=window.__NL_CLASSIC_A_QA__,city=window.__NL_CITY_QA__,before=q.getGame().silver;
          const tax=a.tax(),afterTax=q.getGame().silver;
          const build=city.act({kind:'build',id:'nl_city_residence',actionId:'qa:u1:journey-build'});
          return {tax,afterTax,before,build,after:q.getGame().silver};
        }""")
        assert city_result['tax'] and city_result['afterTax']>city_result['before'] and city_result['build']['ok'],city_result
        journey.screenshot(path=str(OUT/'journey-city.png'))
        open_recruit(journey,'zhao')
        assert journey.evaluate("window.__P2_QA__.getGame().roster.includes('zhao')")
        # The successful recruitment transaction already selects the new hero.
        # The portrait rail is intentionally hidden on the Tavern screen.
        assert journey.evaluate("window.__P2_QA__.getGame().heroDevelopment.selectedHero")=='zhao'
        select_hero_system(journey,'training')
        journey.locator('[data-nlh-action="trainBatch"][data-nlh-count="10"]').click()
        assert journey.evaluate("window.__P2_QA__.getGame().hero.zhao.level")>1
        open_nav(journey,'barracks')
        # Native paid upgrade and native troop selection, using QA interfaces
        # for deterministic cross-module action sequencing.
        # Residence and barracks share one construction queue. Let the
        # actual 45-second job settle before requesting a second debit.
        journey.wait_for_function("()=>{__NL_CITY_QA__.view();return !__NL_CITY_QA__.snapshot().construction}",timeout=75000,polling=500)
        army_result=journey.evaluate("""()=>{
          const q=window.__P2_QA__,c=window.__NL_CONTENT_C_QA__,h=window.__NL_HERO_SYSTEMS_QA__,a=window.__NL_CLASSIC_A2_QA__;
          const g=q.getGame(),before=g.buildings.barracks;
          if(before<2)a.upgrade('barracks');
          const owner='zhao',r=window.__NL_TROOP_ROLL_QA__,info=r.slots(owner);
          const quote=info?r.quote(owner,info.activeType,1):null,balance=q.getGame().gold;
          const started=!!quote?.allowed&&r.start(owner,quote.type,quote.tier,quote.serial,quote.day,quote.fee);
          const pending=r.ledger().pending,chosen=started&&r.resolve(owner,pending.serial,true);
          // Train through the paid native progression owner, not direct stat edits.
          for(const id of q.getGame().roster)for(let i=0;i<5;i++)h.trainBatch(id,10);
          h.selectHero('liu');
          return {before,after:q.getGame().buildings.barracks,chosen,quote,receipt:pending,goldDebit:balance-q.getGame().gold,profile:c.mobileTroopAssigned(owner),levels:Object.fromEntries(q.getGame().roster.map(id=>[id,q.getGame().hero[id].level]))};
        }""")
        assert army_result['after']>=2 and army_result['chosen'] and army_result['profile']['id']==army_result['receipt']['result'] and army_result['profile']['tier']==1 and army_result['goldDebit']==army_result['quote']['fee'],army_result
        journey.locator('.nav[data-tab="equipment"]').click()
        bridge=journey.locator('[data-nl-item-bridge]')
        bridge.wait_for(state='visible',timeout=10000)
        assert bridge.locator('[data-nli-hero]').input_value()=='liu'
        bridge.locator('[data-nli-shop="1"]').click()
        bridge.locator('[data-nli-search]').fill("Thiết Kiếm")
        select_equipment_tile(bridge, 'id:mdt-equip02-1')
        bridge.locator('[data-nli-action="buy"][data-item="mdt-equip02-1"]:visible').click()
        uid=journey.evaluate("window.__P2_QA__.getGame().items.find(x=>x.base==='mdt-equip02-1').uid")
        bridge.locator('[data-nli-shop="0"]').click()
        select_equipment_tile(bridge, 'uid:'+uid)
        bridge.locator('[data-nli-action="equip"][data-uid="'+uid+'"]:visible').click()
        assert journey.evaluate("window.__P2_QA__.getGame().gear.liu.weapon")==uid
        journey.screenshot(path=str(OUT/'journey-equipment.png'))
        journey.locator('.nav[data-tab="formation"]').click()
        journey.locator('.formation-board').wait_for(state='visible',timeout=10000)
        # Place the newly recruited general on a free real board position.
        slot=journey.evaluate("window.__P2_QA__.getGame().slots.findIndex(x=>!x)")
        if not journey.evaluate("window.__P2_QA__.getGame().slots.includes('zhao')"):
            journey.locator('.nl-deploy-roster [data-choose-hero="zhao"]').click()
            journey.locator('.formation-board [data-slot="'+str(slot)+'"]').click()
        assert journey.evaluate("window.__P2_QA__.getGame().slots.includes('zhao')")
        journey.screenshot(path=str(OUT/'journey-formation.png'))
        journey.locator('.nav[data-tab="campaign"]').click()
        target=journey.evaluate("window.__NL_CONTENT_C_QA__.nextNpc().n.id")
        journey.locator('[data-nlc-panel="campaign"] [data-nlc-action="next-objective"]').click()
        journey.locator('[data-nlc-action="npc"][data-nlc-id="'+target+'"]').click()
        assert journey.evaluate("window.__P2_QA__.debugBattle()?.nlContentC?.id")==target
        journey.screenshot(path=str(OUT/'journey-battle.png'))
        outcome=journey.evaluate("""(target)=>{
          const q=window.__P2_QA__,c=window.__NL_CONTENT_C_QA__,b=q.debugBattle();
          const deployed=b.p.map(u=>({id:u.id,troop:u.nlArmyProfile?.id}));
          for(let i=0;i<1200&&!b.finished;i++)q.stepBattle();
          const g=q.getGame(),wallet=g.silver,events=b.events?.length||0,won=!!b.won,finished=!!b.finished;
          if(finished)q.finishBattle();
          return {finished,won,events,deployed,cleared:c.state().cleared[target]===true,duplicateSafe:q.getGame().silver===wallet,version:g.version,legacy:g.cleared,next:c.nextNpc()?.n.id||null};
        }""",target)
        report['u1_connected_journey']={'classification':'PREPARED_STARTER_NATIVE_ACTIONS_NO_FORCED_WIN','city':city_result,'army':army_result,'equipmentUID':uid,'npc':target,'battle':outcome}
        (OUT/'journey-report.json').write_text(json.dumps(report['u1_connected_journey'],indent=2))
        assert outcome['finished'] and outcome['won'] and outcome['events']>0 and outcome['cleared'] and outcome['duplicateSafe'] and outcome['version']==5 and outcome['next']!=target,outcome
        assert any(x['id']=='zhao' and x['troop']==army_result['receipt']['result'] for x in outcome['deployed']) and any(x['id']=='liu' for x in outcome['deployed']),outcome
        journey.screenshot(path=str(OUT/'journey-result.png'))
        journey.reload(wait_until='domcontentloaded',timeout=180000)
        persisted=journey.evaluate("""(id)=>{const q=window.__P2_QA__,g=q.getGame();return {clear:window.__NL_CONTENT_C_QA__.state().cleared[id]===true,gear:g.gear.liu.weapon,roster:g.roster,version:g.version,slots:g.slots}}""",target)
        assert persisted['clear'] and persisted['gear']==uid and 'zhao' in persisted['roster'] and 'zhao' in persisted['slots'] and persisted['version']==5,persisted
        report['u1_connected_journey']['reload']=persisted
        journey.close()
        # U1.7 genuine starter state. No setGame, wallet fixture, commander
        # injection, enemy mutation, synthetic clock or forced result.
        earned=browser.new_page(viewport={'width':1280,'height':720})
        earned.add_init_script('window.__P2_ENABLE_QA__=true;let seed=20261201;Math.random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}')
        earned.on('pageerror',lambda e:report['page_errors'].append(str(e)))
        earned.goto(GAME_URL,wait_until='domcontentloaded',timeout=180000)
        initial=earned.evaluate("window.__P2_QA__.getGame()")
        assert not initial['cleared'] and initial['freeRecruit'],initial['cleared']
        preparation=earned.evaluate("""()=>{
          const q=window.__P2_QA__,a=window.__NL_CLASSIC_A_QA__,city=window.__NL_CITY_QA__;
          const tax=a.tax(),build=city.act({kind:'build',id:'nl_city_residence',actionId:'qa:u17:earned-city'});
          return {tax,build,remaining:q.getGame().silver};
        }""")
        assert preparation['tax'] and preparation['build']['ok'],preparation
        open_recruit(earned,'zhao')
        earned.locator('.nav[data-tab="formation"]').click()
        place=earned.evaluate("window.__P2_QA__.getGame().slots.findIndex(x=>!x)")
        earned.locator('.nl-deploy-roster [data-choose-hero="zhao"]').click()
        earned.locator('.formation-board [data-slot="'+str(place)+'"]').click()
        assert earned.evaluate("window.__P2_QA__.getGame().slots.includes('zhao')")
        # All spending and troop recovery use the existing native authorities.
        actions=earned.evaluate("""()=>{
          const q=window.__P2_QA__,h=window.__NL_HERO_SYSTEMS_QA__,c=window.__NL_CONTENT_C_QA__;
          const r=window.__NL_TROOP_ROLL_QA__,info=r.slots('zhao');
          const troop=info?.slots[info.types.find(t=>t!==info.activeType)];
          const beforeGold=q.getGame().gold,chosen=troop?c.mobileTroopChoose('zhao',troop):false;
          let trained=0;
          for(const id of q.getGame().roster){if(h.trainBatch(id,1))trained++;}
          h.selectHero('liu');
          return {trained,troop:chosen?troop:null,silver:q.getGame().silver,goldDebit:beforeGold-q.getGame().gold};
        }""")
        assert actions['trained']>0 and actions['troop'] and actions['goldDebit']==0,actions
        earned.locator('.nav[data-tab="equipment"]').click()
        bridge=earned.locator('[data-nl-item-bridge]')
        bridge.wait_for(state='visible',timeout=10000)
        bridge.locator('[data-nli-shop="1"]').click()
        bridge.locator('[data-nli-search]').fill("Thiết Kiếm")
        select_equipment_tile(bridge, 'id:mdt-equip02-1')
        weapon=bridge.locator('[data-nli-action="buy"][data-item="mdt-equip02-1"]:visible')
        weapon.click()
        earned_uid=earned.evaluate("window.__P2_QA__.getGame().items.find(x=>x.base==='mdt-equip02-1').uid")
        bridge.locator('[data-nli-shop="0"]').click()
        select_equipment_tile(bridge, 'uid:'+earned_uid)
        bridge.locator('[data-nli-action="equip"][data-uid="'+earned_uid+'"]:visible').click()
        assert earned.evaluate("window.__P2_QA__.getGame().gear.liu.weapon")==earned_uid
        earned_target=earned.evaluate("window.__NL_CONTENT_C_QA__.nextNpc().n.id")
        attempts=[]
        for attempt in range(3):
            earned.evaluate("""()=>{
              const q=window.__P2_QA__,a=window.__NL_CLASSIC_A_QA__,h=window.__NL_HERO_SYSTEMS_QA__;
              if(a.taxRemaining()>0)a.tax();
              for(const id of q.getGame().roster){
                const g=q.getGame();
                if(g.hero[id].troops<220&&g.reserve<80&&g.silver>=600&&g.grain>=450)q.enlist();
                for(let n=0;n<5&&q.getGame().hero[id].troops<220&&q.getGame().reserve>=80;n++)q.giveTroops(id);
                if(q.getGame().silver>=3000)h.trainBatch(id,1);
              }
            }""")
            earned.locator('.nav[data-tab="campaign"]').click()
            earned.locator('[data-nlc-panel="campaign"] [data-nlc-action="next-objective"]').click()
            launch=earned.locator('[data-nlc-action="npc"][data-nlc-id="'+earned_target+'"]')
            assert launch.is_enabled()
            launch.click()
            outcome=earned.evaluate("""(id)=>{
              const q=window.__P2_QA__,c=window.__NL_CONTENT_C_QA__,b=q.debugBattle();
              for(let i=0;i<1200&&!b.finished;i++)q.stepBattle();
              const g=q.getGame(),silver=g.silver,won=!!b.won,finished=!!b.finished;
              if(finished)q.finishBattle();
              return {finished,won,events:b.events?.length||0,clear:c.state().cleared[id]===true,duplicateSafe:q.getGame().silver===silver,silver,grain:g.grain,orders:g.nlClassicA.orders};
            }""",earned_target)
            attempts.append(outcome)
            assert outcome['finished'] and outcome['events']>0 and outcome['duplicateSafe'],outcome
            earned.screenshot(path=str(OUT/f'earned-attempt-{attempt+1}.png'))
            if outcome['won'] and outcome['clear']:break
            earned.evaluate("window.__P2_QA__.closeBattle('city')")
        result={'classification':'FRESH_SAVE_EARNED_ONLY_NATIVE_ACTIONS','initialWallet':{k:initial[k] for k in ['silver','grain','iron']},'preparation':preparation,'actions':actions,'gear':earned_uid,'target':earned_target,'attempts':attempts}
        report['u17_earned_journey']=result
        (OUT/'earned-journey-report.json').write_text(json.dumps(result,indent=2))
        print('U1.7 earned-only journey:',json.dumps(result),flush=True)
        assert attempts[-1]['won'] and attempts[-1]['clear'],result
        earned.reload(wait_until='domcontentloaded',timeout=180000)
        persisted=earned.evaluate("""id=>{const g=window.__P2_QA__.getGame();return {clear:window.__NL_CONTENT_C_QA__.state().cleared[id]===true,gear:g.gear.liu.weapon,roster:g.roster,version:g.version,legacy:g.cleared}}""",earned_target)
        assert persisted['clear'] and persisted['gear']==earned_uid and 'zhao' in persisted['roster'] and persisted['version']==5 and not persisted['legacy'],persisted
        report['u17_earned_journey']['reload']=persisted
        # Continue the same fresh save; real paid actions and P2 only.
        sequence=[]
        # V3 awards variable XP. Play at least five NPCs and reach the
        # actual tier-one commander gate, without granting levels or Gold.
        for n in range(1,28):
            if n>=5 and earned.evaluate("__NL_CONTENT_C_QA__.state().mobileCommanderLevel>=20"):
                break
            target=earned.evaluate("window.__NL_CONTENT_C_QA__.nextNpc()?.n.id||null")
            if not target and n==5:
                label=verify_campaign_boundary(earned)
                raise AssertionError('Mobile-only tier 1 route blocked after five victories: '+label)
            assert target and target!=earned_target and target not in {row['id'] for row in sequence},target
            record={'id':target,'attempts':[]}
            for retry in range(3):
                ready=earned.evaluate("""()=>{
                  const q=window.__P2_QA__,a=window.__NL_CLASSIC_A_QA__,h=window.__NL_HERO_SYSTEMS_QA__;
                  if(a.taxRemaining()>0)a.tax();
                  for(const id of q.getGame().roster){
                    if(q.getGame().hero[id].troops<220&&q.getGame().reserve<80&&q.getGame().silver>=600&&q.getGame().grain>=450)q.enlist();
                    for(let n=0;n<5&&q.getGame().hero[id].troops<220&&q.getGame().reserve>=80;n++)q.giveTroops(id);
                    if(q.getGame().silver>=4500)h.trainBatch(id,1);
                  }
                  return {silver:q.getGame().silver,grain:q.getGame().grain,orders:q.getGame().nlClassicA.orders};
                }""")
                earned.locator('.nav[data-tab="campaign"]').click()
                earned.locator('[data-nlc-panel="campaign"] [data-nlc-action="next-objective"]').click()
                launch=earned.locator('[data-nlc-action="npc"][data-nlc-id="'+target+'"]')
                assert launch.is_enabled(),ready
                launch.click()
                out=earned.evaluate("""id=>{
                  const q=window.__P2_QA__,c=window.__NL_CONTENT_C_QA__,b=q.debugBattle();
                  const units=b.p.map(u=>({id:u.id,troop:u.nlArmyProfile?.id||null})),enemy=b.e.length,boss=!!b.nlContentC?.boss;
                  for(let i=0;i<1200&&!b.finished;i++)q.stepBattle();
                  const g=q.getGame(),silver=g.silver,grain=g.grain,merit=g.nlClassicA.merit,events=b.events?.length||0;
                  const xpBefore=c.state(),nextBefore=c.nextNpc();
                  if(b.finished)q.finishBattle();
                  const a=q.getGame(),xpAfter=c.state();
                  return {finished:!!b.finished,won:!!b.won,clear:xpAfter.cleared[id]===true,events,enemy,boss,units,orders:a.nlClassicA.orders,silver,grain,merit,duplicateSafe:a.silver===silver&&a.grain===grain&&a.nlClassicA.merit===merit&&xpBefore.mobileCommanderLevel===xpAfter.mobileCommanderLevel&&xpBefore.mobileCommanderXp===xpAfter.mobileCommanderXp,commander:xpAfter.mobileCommanderLevel,commanderXp:xpAfter.mobileCommanderXp,next:c.nextNpc()?.n.id||null,nextMap:c.nextNpc()?.map.id||null,chapterBridge:b.nlContentC?.mobileChapterBridge||null};
                }""",target)
                record['attempts'].append(out)
                assert out['finished'] and out['events']>0 and out['duplicateSafe'],out
                earned.screenshot(path=str(OUT/f'earned-chain-{n}-{retry}.png'))
                earned.evaluate("window.__P2_QA__.closeBattle('city')")
                if out['won'] and out['clear']:break
            sequence.append(record)
            report['d_mobile_chain']=sequence
            (OUT/'d-mobile-chain.json').write_text(json.dumps(sequence,indent=2))
            assert record['attempts'][-1]['won'] and record['attempts'][-1]['clear'],record
        assert len(sequence)==4 and sequence[-1]['attempts'][-1]['commander']>=20 and sequence[-1]['attempts'][-1]['nextMap']=='wiki-map-2',sequence
        earned.wait_for_function("()=>{__NL_CITY_QA__.view();return !__NL_CITY_QA__.snapshot().construction}",timeout=75000,polling=500)
        promotion=earned.evaluate("""()=>{
          const q=window.__P2_QA__,c=window.__NL_CONTENT_C_QA__,a=window.__NL_CLASSIC_A2_QA__,tax=window.__NL_CLASSIC_A_QA__,p=window.__NL_PROGRESS_QA__;
          for(let n=0;n<12&&tax.taxRemaining()>0&&q.getGame().silver<3500;n++){if(!tax.tax())break;}
          if(q.getGame().buildings.barracks<2)a.upgrade('barracks');
          const r=window.__NL_TROOP_ROLL_QA__,info=r.slots('zhao'),quote=info?r.quote('zhao',info.activeType,1):null;
          const balance=q.getGame().gold,started=!!quote?.allowed&&r.start('zhao',quote.type,quote.tier,quote.serial,quote.day,quote.fee);
          const receipt=r.ledger().pending,chosen=started&&r.resolve('zhao',receipt.serial,true),after=q.getGame();
          return {quote,receipt,chosen,unit:c.p2Unit('zhao','p',0,1).nlArmyProfile,price:balance-after.gold,commander:c.state().mobileCommanderLevel,progress:p.snapshot(),legacy:after.cleared,barracks:after.buildings.barracks,saveVersion:after.version};
        }""")
        report['d_earned_tier1']=promotion
        print('D earned mobile chain:',json.dumps({'sequence':sequence,'promotion':promotion}),flush=True)
        assert promotion['chosen'] and promotion['receipt']['tier']==1 and promotion['price']==promotion['quote']['fee'] and promotion['unit']['id']==promotion['receipt']['result'],promotion
        assert promotion['progress']['mobileClears']>=5 and promotion['progress']['milestone']==min(3,promotion['progress']['mobileMaps']),promotion
        assert promotion['commander']>=20 and not promotion['legacy'] and promotion['saveVersion']==5,promotion
        earned.reload(wait_until='domcontentloaded',timeout=180000)
        final_save=earned.evaluate("""()=>{const q=window.__P2_QA__,c=window.__NL_CONTENT_C_QA__,g=q.getGame(),s=c.state();return {troop:c.mobileTroopAssigned('zhao')?.id,clears:Object.keys(s.cleared).filter(id=>s.cleared[id]===true),gear:g.gear.liu.weapon,version:g.version,legacy:g.cleared}}""")
        assert final_save['troop']==promotion['receipt']['result'] and set(final_save['clears'])=={earned_target,*(row['id'] for row in sequence)} and final_save['gear']==earned_uid and final_save['version']==5 and not final_save['legacy'],final_save
        report['d_earned_reload']=final_save
        earned.close()
        browser.close()
    (OUT/'report.json').write_text(json.dumps(report,indent=2))
    assert not report['page_errors'],report['page_errors']
    assert len(report['screens'])==12
    assert not any(x['documentOverflow'] for x in report['screens']), 'Document overflow'
    assert not any(x['visibleBrokenImages'] for x in report['screens']), 'Visible broken image'
    print('12 actual hero screens captured; visual acceptance remains separate')
if __name__=='__main__':main()
