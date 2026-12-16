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
        check('no JavaScript errors',not report['pageErrors'],report['pageErrors'])
    finally:
        (OUT/'hero-v2-report.json').write_text(json.dumps(report,ensure_ascii=False,indent=2),encoding='utf-8')
        context.close()
        browser.close()
