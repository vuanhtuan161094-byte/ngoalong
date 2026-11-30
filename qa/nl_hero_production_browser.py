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
    target=page.locator('[data-nlh-system-body="recruit"] [data-nla-recruit="'+hero_id+'"]')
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
        page.reload(wait_until='domcontentloaded',timeout=180000)
        page.locator('.nav[data-tab="heroes"]').click()
        report['reloadSelectedHero']=page.evaluate("window.__P2_QA__.getGame().heroDevelopment.selectedHero")
        report['reloadSaveVersion']=page.evaluate("window.__P2_QA__.getGame().version")
        assert report['reloadSelectedHero']==chosen and report['reloadSaveVersion']==5
        browser.close()
    (OUT/'report.json').write_text(json.dumps(report,indent=2))
    assert not report['page_errors'],report['page_errors']
    assert len(report['screens'])==12
    assert not any(x['documentOverflow'] for x in report['screens']), 'Document overflow'
    assert not any(x['visibleBrokenImages'] for x in report['screens']), 'Visible broken image'
    print('12 actual hero screens captured; visual acceptance remains separate')
if __name__=='__main__':main()
