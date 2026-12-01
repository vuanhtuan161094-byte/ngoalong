"""Real Web hero journey: semantic menu, twelve tabs, art and layout evidence."""
import hashlib,json,os,shutil
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]
OUT=Path(os.environ.get('NL_HERO_EVIDENCE',str(ROOT/'qa'/'hero-production')))
GAME_URL=os.environ.get('NGOA_LONG_TEST_BASE_URL') or (ROOT/'index.html').as_uri()
TABS=['hero','training','troops','commander','specialWeapon','inheritance','destiny','equipment','formation','rewards','recruit','awakening']
def open_recruit(page,hero_id):
    page.locator('.nav[data-tab="heroes"]').click()
    page.locator('.nlh-system-button[data-nlh-target="recruit"]').click()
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
        report['runtime'] = page.evaluate("""()=>{const q=window.__P2_QA__, c=window.__NL_CONTENT_C_QA__, g=q.getGame();return {saveVersion:g.version,roster:g.roster,sourceCounts:c.counts,troopCoverage:c.mobileTroopRuntimeCoverage(),skillAudit:c.skillAudit(),auditWarning:'Existing unresolved counter is a lower-bound; partial labels may be excluded'}}""")
        assert report['runtime']['saveVersion']==5
        roster=report['runtime']['roster']
        assert len(roster)>=2, 'Expected two owned heroes in fresh game'
        chosen=roster[1]
        page.locator('.nlh-portrait-card[data-nlh-hero="'+chosen+'"]').click()
        assert page.evaluate("window.__P2_QA__.getGame().heroDevelopment.selectedHero")==chosen
        report['selectedHero']=chosen
        for tab in TABS:
            button=page.locator('.nlh-system-button[data-nlh-target="'+tab+'"]')
            button.click()
            body=page.locator('[data-nlh-system-body="'+tab+'"]')
            body.wait_for(state='visible',timeout=10000)
            assert page.evaluate("window.__P2_QA__.getGame().heroDevelopment.selectedHero")==chosen,tab
            page.evaluate("()=>Promise.all([...document.querySelectorAll('.nlh-root img')].map(i=>i.decode().catch(()=>null)))")
            metrics=body.evaluate("""el=>({documentOverflow:document.documentElement.scrollWidth>innerWidth+2||document.documentElement.scrollHeight>innerHeight+2,bodyHeight:el.clientHeight,bodyScrollHeight:el.scrollHeight,images:[...document.querySelectorAll('.nlh-root img')].map(i=>({loaded:i.complete&&i.naturalWidth>0,visible:!!i.getClientRects().length}))})""")
            page.screenshot(path=str(OUT/(tab+'.png')))
            metrics['visibleBrokenImages']=sum(1 for im in metrics['images'] if im['visible'] and not im['loaded'])
            report['screens'].append({'tab':tab,**metrics})
        # U1: real default navigation, shared hero selection, legacy reachability.
        page.locator('.nav[data-tab="barracks"]').click()
        troop=page.locator('[data-nlc-panel="mobile-troops"]')
        troop.wait_for(state='visible',timeout=10000)
        assert troop.locator('[data-nlc-hero]').input_value()==chosen
        second=roster[0]
        troop.locator('[data-nlc-hero]').select_option(second)
        page.wait_for_function("(id)=>window.__P2_QA__.getGame().heroDevelopment.selectedHero===id",arg=second)
        report['u1_barracks_selected']=second
        page.screenshot(path=str(OUT/'u1-barracks.png'))
        page.locator('.nav[data-tab="heroes"]').click()
        page.locator('.nlh-system-button[data-nlh-target="commander"]').click()
        elite=page.locator('[data-nlh-system-body="commander"] [data-nlc-elite-hero]')
        assert elite.input_value()==second
        elite.select_option(chosen)
        page.wait_for_function("(id)=>window.__P2_QA__.getGame().heroDevelopment.selectedHero===id",arg=chosen)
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
        page.locator('.nlh-portrait-card[data-nlh-hero="'+chosen+'"]').click()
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
          for(const e of b.e)e.hp=0;
          if(!b.finished)q.finishBattle();
          const after=q.getGame(),p=progress.snapshot(),silver=after.silver,merit=after.nlClassicA.merit;
          q.finishBattle();const repeated=q.getGame();
          return {launched:true,isNpc,before,after:p,legacyUnchanged:JSON.stringify(after.cleared)===legacy,
            orderOnce:after.nlClassicA.orders===orders-1,settled:c.state().cleared[next.n.id]===true,
            gate1:progress.gate(1),gate2:progress.gate(2),
            duplicateSafe:repeated.silver===silver&&repeated.nlClassicA.merit===merit,
            saveVersion:after.version,classification:'CONTROLLED_SETTLEMENT_FIXTURE'};
        }""")
        report['u1_progression_fixture']=result
        assert result['launched'] and result['isNpc'],result
        assert result['before']['milestone']==0 and result['after']['milestone']==1,result
        assert result['legacyUnchanged'] and result['orderOnce'] and result['settled'],result
        assert result['gate1'] and not result['gate2'] and result['duplicateSafe'] and result['saveVersion']==5,result
        fresh.reload(wait_until='domcontentloaded',timeout=180000)
        assert fresh.evaluate("window.__NL_PROGRESS_QA__.snapshot().milestone")==1
        # Check all three adapters against one real catalogue and one debit.
        fresh.close()
        recruits=browser.new_page(viewport={'width':1280,'height':720})
        recruits.add_init_script('window.__P2_ENABLE_QA__=true;')
        recruits.goto(GAME_URL,wait_until='domcontentloaded',timeout=180000)
        recruit_result=recruits.evaluate("""()=>{
          const q=window.__P2_QA__,a=window.__NL_UNIFIED_RECRUIT_QA__,base=q.getGame();
          const g=structuredClone(base);g.cleared=Array.from({length:28},(_,i)=>i+1);g.silver=1000000;g.freeRecruit=true;q.setGame(g);
          const rows=a.rows(),unique=new Set(rows.map(x=>x.id)).size===rows.length;
          const results=[];
          for(const adapter of ['classic','hero207','mobile']){
            const h=a.rows().find(x=>x.adapter===adapter&&x.enabled);
            if(!h){results.push({adapter,ok:false,reason:'no eligible row'});continue;}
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
        recruits.close()
        browser.close()
    (OUT/'report.json').write_text(json.dumps(report,indent=2))
    assert not report['page_errors'],report['page_errors']
    assert len(report['screens'])==12
    assert not any(x['documentOverflow'] for x in report['screens']), 'Document overflow'
    assert not any(x['visibleBrokenImages'] for x in report['screens']), 'Visible broken image'
    print('12 actual hero screens captured; visual acceptance remains separate')
if __name__=='__main__':main()
