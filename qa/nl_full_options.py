"""Owner-mandated 1280x720 FULL OPTIONS visual pass, separate from earned QA."""
from __future__ import annotations
import io
import json
import unicodedata
from time import perf_counter
from pathlib import Path


MAIN_TABS = ('city','heroes','barracks','tech','equipment','formation','campaign',
             'tower','arena','world','quests','nation','replays','journal','settings')
HERO_SYSTEMS = ('hero','training','awakening','troops','commander','specialWeapon',
                'inheritance','destiny','equipment','formation','rewards','recruit')


def capture_full_options(browser, url: str, out: Path) -> dict:
    """Use only a fresh QA context; retain existing native early-game gates."""
    report = {'profile':'FULL_OPTIONS_V1','classification':'QA_ONLY_NOT_EARNED',
              'screens':[], 'errors':[], 'performance':{'navigation':[],'frames':[]}, 'transactionOnly':['B04 unowned candidate',
              'B06 recruit success','first upgrade/build/earned progression',
              'max-minus-one forge uses a disposable clone']}
    page = browser.new_page(viewport={'width':1280,'height':720},device_scale_factor=1)
    page.add_init_script('window.__P2_ENABLE_QA__=true;')
    page.on('pageerror',lambda error: report['errors'].append('JS: '+str(error)))
    def shot(name, selector=None):
        if selector:
            page.locator(selector).first.wait_for(state='visible',timeout=8000)
        page.wait_for_timeout(180)
        png='FULL-'+name+'.png'
        page.screenshot(path=str(out/png),full_page=False)
        metrics=page.evaluate("""()=>({width:document.documentElement.scrollWidth,
          height:document.documentElement.scrollHeight,viewport:[innerWidth,innerHeight],
          active:document.querySelector('.nav.active[data-tab]')?.dataset.tab,
          caption:document.querySelector('#nl-screen-caption')?.textContent||'',
          visible:!!document.querySelector('#view')?.getClientRects().length})""")
        report['screens'].append({'name':name,'image':png,**metrics})
        if name.startswith('main-') or name=='battle-live':
            # Diagnostic only: the actual Chromium runner, not a claim about
            # device FPS. No arbitrary new pass threshold.
            frame=page.evaluate("""()=>new Promise(resolve=>{
              const samples=[];let start,last;
              const next=now=>{
                if(start===undefined){start=last=now;}
                else {samples.push(now-last);last=now;}
                if(now-start<600){requestAnimationFrame(next);return;}
                samples.sort((a,b)=>a-b);
                resolve({frames:samples.length,elapsedMs:now-start,
                  fps:1000*samples.length/(now-start),
                  p95FrameMs:samples[Math.max(0,Math.ceil(samples.length*.95)-1)]||0});
              };requestAnimationFrame(next);
            })""")
            report['performance']['frames'].append({'screen':name,**frame})
        if metrics['width']>1282 or metrics['height']>722 or not metrics['visible']:
            report['errors'].append(name+': viewport overflow or collapsed view')
    def run(name, func):
        try:
            func()
        except Exception as exc:
            report['errors'].append(name+': '+type(exc).__name__+': '+str(exc)[:2500])
    def nav(tab,primary=False):
        # Retain the previous driver metric and add the browser clock at the
        # actual native navigation click, excluding menu opening/poll setup.
        page.evaluate("""tab=>{
          window.__nlFullNavAbort?.abort();const controller=new AbortController();
          window.__nlFullNavAbort=controller;window.__nlFullNavAt=null;window.__nlFullNavSequence=null;
          window.addEventListener('click',ev=>{
            if(ev.target.closest?.('.nav[data-tab]')?.dataset.tab!==tab)return;
            window.__nlFullNavAt=performance.now();window.__nlFullNavSequence=window.__NL_NATIVE_RENDER_PERF__?.sequence||0;controller.abort();
          },{capture:true,signal:controller.signal});
        }""",tab)
        started=perf_counter()
        dock=page.locator(f'#rc-bottom-dock .nav[data-tab="{tab}"]')
        if dock.count() and dock.is_visible(): dock.click(timeout=10000)
        else:
            if page.locator('#rc-global-menu').get_attribute('aria-hidden')!='false':
                page.locator('#rc-open-menu').click(timeout=10000)
            page.locator(f'#rc-global-menu .nav[data-tab="{tab}"]').click(timeout=10000)
        page.wait_for_function("(tab)=>document.querySelector('.nav.active[data-tab]')?.dataset.tab===tab",arg=tab,timeout=15000)
        metric=page.evaluate("""()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>{
          const view=document.getElementById('view'),at=window.__nlFullNavAt;
          resolve({browserClickToTwoFramesMs:at==null?null:Math.round((performance.now()-at)*10)/10,
            viewDomNodes:view.querySelectorAll('*').length,
            nativeRender:window.__NL_NATIVE_RENDER_PERF__||null,
            frameCoordinator:window.__NL_UI_FRAME__?.metrics?.()||null,
            shell:window.__NL_R5_SHELL_QA__?.metrics()||null,
            beforeNativeSequence:window.__nlFullNavSequence,
            deferredPanels:view.querySelectorAll('[data-nl-lazy-panel],[data-nl-lazy-group]').length,
            deferredRosterLists:view.querySelectorAll('option[data-nl-roster-rows]').length,
            hydratedRosterLists:view.querySelectorAll('select[data-nl-roster-hydrated]').length,
            deploymentDetailCards:view.querySelectorAll('.nl-deploy-card[data-nlh-deploy-ready]').length,
            formationComposer:document.querySelector('.nav.active[data-tab]')?.dataset.tab==='formation'?window.__NL_WAR_RENDER_METRICS__||null:null,
            formationRoots:document.querySelector('.nav.active[data-tab]')?.dataset.tab==='formation'?[...view.children].map(r=>({kind:r.dataset.nlcPanel||r.dataset.nlLazyPanel||r.className,nodes:r.querySelectorAll('*').length,hidden:r.classList.contains('nl-pane-hidden')})):null,
            armoryDetailCards:view.querySelectorAll('[data-d09-armory] .nli-list>.nli-gear').length,
            armoryHeroCards:view.querySelectorAll('[data-d09-armory] .d09-hero-pick').length,
            composition:window.__NL_UI_PERF_QA__?.metrics(),windowing:window.__NL_WINDOW_PERF_QA__?.metrics()});
        })))""")
        report['performance']['navigation'].append({'screen':tab,'main':primary,
            'clickToTwoFramesMs':round((perf_counter()-started)*1000,1),**metric})
        page.wait_for_timeout(220)
    def reveal(selector):
        target=page.locator(selector).first
        if target.is_visible():return target
        chooser=page.locator('#nl-screen-select')
        for i in range(chooser.locator('option').count()):
            chooser.select_option(str(i))
            page.wait_for_timeout(90)
            if target.is_visible():return target
        raise RuntimeError('No native visible route: '+selector)
    def hero_system(system):
        nav('heroes')
        # R1: Tavern is a separate native menu destination; formation uses
        # the actual deployment screen. Preserve the compatibility hero
        # formation panel in nl_ui_runtime_delivery, not as a fake live route.
        if system=='recruit':
            if not page.locator('.nlh-root[data-premium-system="recruit"]:visible').count():
                if page.locator('#rc-global-menu').get_attribute('aria-hidden')!='false':
                    page.locator('#rc-open-menu').click(timeout=10000)
                page.locator('.rc-menu-tavern:visible').click(timeout=10000)
        else:
            if page.locator('.nlh-root[data-premium-system="recruit"]:visible').count():
                page.locator('.nlh-root[data-premium-system="recruit"] .nlh-system-button[data-nlh-target="hero"]:visible').first.click(timeout=10000)
                page.locator('.nlh-root[data-premium-system="hero"]:visible').wait_for(timeout=10000)
            if system=='formation':
                nav('formation')
                page.locator('.formation-board:visible').wait_for(timeout=15000)
                shot('hero-formation','.formation-board:visible')
                report['screens'][-1]['route']='native deployment dock; legacy summary separately inspected'
                return
            parent={'rewards':'training','specialWeapon':'equipment','commander':'troops','destiny':'inheritance'}.get(system)
            button=page.locator(f'.nlh-root .nlh-system-button[data-nlh-target="{system}"]:visible')
            if not button.count() and parent:
                page.locator(f'[data-hero-ux-group-button][data-nlh-target="{parent}"]:visible').click(timeout=10000)
                button.first.wait_for(state='visible',timeout=10000)
            button.first.click(timeout=10000)
        page.locator(f'.nlh-root[data-premium-system="{system}"]:visible').wait_for(timeout=15000)
        shot('hero-'+system,f'.nlh-root[data-premium-system="{system}"]')
        if system=='equipment':
            loadout=page.locator('[data-nl-hero-equipment] .e04-r5-loadout-open')
            loadout.click(timeout=10000)
            shot('D03-full-seven-slots','dialog.e04-r5-read[open]')
            page.locator('dialog.e04-r5-read[open]').get_by_role('button',name='Đóng ✕').click()
    try:
        page.goto(url,wait_until='domcontentloaded',timeout=180000)
        page.wait_for_function("()=>typeof window.__NL_ITEM_QA__?.fullOptionsFixture==='function'&&!!window.__NL_CONTENT_C_QA__",timeout=60000)
        contract=page.evaluate("""()=>{
          const q=__P2_QA__,f=__NL_ITEM_QA__.fullOptionsFixture();
          q.setGame(f.game);const troop=__NL_ITEM_QA__.fullOptionsTroops();q.setGame(troop.game);
          q.setGame(__NL_ITEM_QA__.fullOptionsArmyCaps());
          return {contract:f.contract,troopAssignments:troop.selected,eliteAssignments:troop.eliteAssignments};
        }""")
        report['fixture']=page.evaluate("(c)=>__NL_ITEM_QA__.fullOptionsAudit(c)",contract['contract'])
        report['fixture']['troopProfiles']=len(contract['troopAssignments'])
        report['fixture']['expectedEliteAssignments']=contract['eliteAssignments']
        print('FULL_OPTIONS_FIXTURE '+json.dumps(report['fixture'],ensure_ascii=False),flush=True)
        if not report['fixture']['valid']:
            raise RuntimeError('FULL OPTIONS fixture does not satisfy native caps: '+str(report['fixture']))
        # Preserve one immutable baseline in the isolated browser; reset only
        # this context after test-only state changes. No player storage touched.
        page.evaluate("()=>{window.__NL_FULL_OPTIONS_BASELINE__=structuredClone(__P2_QA__.getGame())}")
        def restore():
            page.evaluate("()=>__P2_QA__.setGame(structuredClone(window.__NL_FULL_OPTIONS_BASELINE__))")
        def check_formation_pages():
            chooser=page.locator('#nl-screen-select')
            options=chooser.locator('option').evaluate_all("""els=>els.filter(e=>e.textContent.includes('Bày binh · Võ tướng')).map(e=>e.value)""")
            roster=page.evaluate("()=>__P2_QA__.getGame().roster")
            assert len(options)==(len(roster)+5)//6, 'Expected native six-hero roster pages'
            def snapshot():
                return page.evaluate("""()=>{const root=document.querySelector('#view .nl-command-deployment'),all=[...root.querySelectorAll('.nl-deploy-roster [data-choose-hero]')],visible=all.filter(b=>!b.classList.contains('nl-pane-hidden')),rich=all.filter(b=>b.dataset.nlhDeployReady==='1'),slots=__P2_QA__.getGame().slots;
                  const registry=__NL_WINDOW_PERF_QA__.formationRoster();
                  return {all:registry.ids,pages:registry.pages,mounted:all.map(b=>b.dataset.chooseHero),visible:visible.map(b=>b.dataset.chooseHero),rich:rich.map(b=>b.dataset.chooseHero),exact:visible.every(b=>{const id=b.dataset.chooseHero,src=__NL_HERO_PORTRAIT__(id),im=b.querySelector('img[data-hero-id]');return b.dataset.nlhDeployReady==='1'&&b.dataset.e01Deployed===(slots.includes(id)?'1':'0')&&(src?im?.dataset.heroId===id&&im.getAttribute('src')===src:!im);})};}""")
            initial_snapshot=snapshot()
            order=initial_snapshot['all']
            assert sorted(order)==sorted(roster), 'Every native owned hero must remain selectable'
            assert [hero for group in initial_snapshot['pages'] for hero in group]==order
            assert len(initial_snapshot['mounted'])<=6, 'R5 must mount only the live roster page'
            initial=chooser.input_value()
            # FORMATION-01.5: the five native CL selects must be deferred on
            # the primary page but still fully accessible on their own page.
            legacy=page.locator('#view [data-nl-lazy-panel="formation-cl-commanders"]')
            assert legacy.count()==1 and page.locator('#view [data-cl-commander]').count()==0
            commander_before=page.evaluate("()=>JSON.stringify(__P2_QA__.getGame().cltq.commanders)")
            cl_option=chooser.locator('option').filter(has_text='Năm vị trí chỉ huy')
            assert cl_option.count()==1
            chooser.select_option(cl_option.get_attribute('value'))
            commander_root=page.locator('#view [data-nl-world-commanders="1"]:visible')
            commander_root.wait_for(state='visible')
            cl_controls=commander_root.locator('[data-cl-commander]')
            assert cl_controls.count()==5
            cl_orders=cl_controls.evaluate_all("els=>els.map(e=>[...e.options].map(o=>o.value))")
            assert all(ids==['',*roster] for ids in cl_orders), 'Native CL commander options must preserve every owned ID'
            assert page.evaluate("()=>JSON.stringify(__P2_QA__.getGame().cltq.commanders)")==commander_before
            chooser.select_option(initial)
            assert snapshot()['mounted']==initial_snapshot['mounted']
            report['performance']['formationLazyCommander']={'deferredAtEntry':True,'nativeSelects':5,'ownedOptionsPerSelect':len(roster),'readOnly':True}
            receipts=[]
            try:
                for option,expected in ((options[0],order[:6]),(options[-1],order[(len(options)-1)*6:])):
                    chooser.select_option(option)
                    result=snapshot()
                    assert result['all']==order and result['mounted']==expected and result['visible']==expected and result['rich']==expected and result['exact'], 'Native roster page identity/portrait mismatch'
                    receipts.append({'page':option,'allIds':len(result['all']),'mountedIds':result['mounted'],'visibleIds':result['visible'],'richCards':len(result['rich']),'exact':result['exact']})
                report['performance']['formationPaging']=receipts
            finally:
                chooser.select_option(initial)
            # FORMATION-01: retain the exact native registry through filtering,
            # capture the real player interactions in the existing evidence job.
            from PIL import Image
            root=page.locator('[data-war-room="1"]:visible')
            root.wait_for(state='visible')
            # FORMATION-01.9: use actual decoded pixels, not canvas element size alone.
            page.wait_for_function("""()=>{const slots=[...document.querySelectorAll('[data-war-room="1"] .nl-deploy-position.occupied')];return slots.length>0&&slots.every(s=>{const c=s.querySelector('canvas[data-war-troop-showcase="1"]');return c?.dataset.warShowcaseReady==='1'&&c.dataset.e01Painted==='1'&&c.dataset.e01Model&&c.dataset.warShowcaseSource;});}""",timeout=12000)
            showcase=root.evaluate("""r=>[...r.querySelectorAll('.nl-deploy-position.occupied')].map(s=>{
              const c=s.querySelector('canvas[data-war-troop-showcase="1"]'),p=s.querySelector('.nl-native-hero-portrait'),n=s.querySelector('.nl-deploy-name'),b=s.getBoundingClientRect(),cr=c.getBoundingClientRect(),pr=p.getBoundingClientRect(),nr=n.getBoundingClientRect(),pixels=c.getContext('2d').getImageData(0,0,c.width,c.height).data;
              let x0=c.width,y0=c.height,x1=-1,y1=-1;
              for(let y=0;y<c.height;y++)for(let x=0;x<c.width;x++)if(pixels[(y*c.width+x)*4+3]>20){x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y);}
              const k=Math.min(cr.width/c.width,cr.height/c.height),inside=a=>a.left>=b.left-1&&a.right<=b.right+1&&a.top>=b.top-1&&a.bottom<=b.bottom+1;
              return {slot:s.dataset.slot,hero:s.querySelector('.nl-deploy-name>b').textContent,troop:s.querySelector('.nl-deploy-name>small').textContent,model:c.dataset.e01Model,source:c.dataset.e01ArtSource,sourceId:c.dataset.warShowcaseSource,artBinding:c.dataset.troopArtBinding,actualArtModel:c.dataset.troopArtModel,artIdentity:(()=>{const a=window.__NL_TROOP_ART_IDENTITY__?.(JSON.parse(c.dataset.e01Appearance));return !!a&&c.dataset.troopArtBinding===a.binding&&c.dataset.troopArtModel===a.modelId&&c.dataset.troopArtSourceId===a.sourceId;})(),portrait:[Math.round(pr.width),Math.round(pr.height)],sprite:[Math.round(Math.max(0,x1-x0+1)*k),Math.round(Math.max(0,y1-y0+1)*k)],separate:pr.right<=cr.left+1&&cr.right<=nr.left+1&&inside(pr)&&inside(cr)&&inside(nr),textFits:n.scrollHeight<=n.clientHeight+2&&n.scrollWidth<=n.clientWidth+2};
            })""")
            assert showcase and all(s['source'] in ('original-chibi','premium48') and s['artIdentity'] and s['separate'] and s['textFits'] and min(s['portrait'])>=64 and max(s['sprite'])>=56 and min(s['sprite'])>=28 for s in showcase),showcase
            report['performance']['formationTroopShowcase']=showcase
            shot('formation-war-showcase','[data-war-room="1"]')
            frames=[]
            def frame():
                with Image.open(io.BytesIO(page.screenshot(full_page=False))) as im: frames.append(im.convert('RGB'))
            before=page.evaluate("()=>{const g=__P2_QA__.getGame();return {slots:g.slots,formation:g.formation,plan:g.p3PresetId}}")
            frame()
            # FORMATION-01.3: real hover, exact content, keyboard and cleanup.
            hovered=root.locator('.nl-deploy-position.occupied').first
            hero_name=hovered.locator('.nl-deploy-name>b').inner_text()
            troop_name=hovered.locator('.nl-deploy-name>small').inner_text()
            native_title=hovered.get_attribute('title')
            page.mouse.move(5,5)
            page.wait_for_timeout(400)
            hovered.hover()
            tip=page.locator('#nl-war-ui-tooltip[role="tooltip"]')
            tip.wait_for(state='visible',timeout=3000)
            assert tip.locator('header>b').inner_text()==hero_name
            assert troop_name in tip.inner_text()
            hover_receipt=hovered.evaluate("""a=>{const t=document.querySelector('#nl-war-ui-tooltip'),r=t.getBoundingClientRect(),b=a.getBoundingClientRect(),hit=document.elementFromPoint(b.x+b.width/2,b.y+b.height/2);return {single:document.querySelectorAll('#nl-war-ui-tooltip').length===1,within:r.x>=0&&r.y>=0&&r.right<=innerWidth+1&&r.bottom<=innerHeight+1,transparent:getComputedStyle(t).pointerEvents==='none',targetHit:!!hit&&a.contains(hit),described:(a.getAttribute('aria-describedby')||'').includes(t.id)};}""")
            assert all(hover_receipt.values()),hover_receipt
            shot('formation-war-tooltip','#nl-war-ui-tooltip')
            page.mouse.move(5,5)
            tip.wait_for(state='detached',timeout=3000)
            assert hovered.get_attribute('title')==native_title
            roster_card=root.locator('.nl-deploy-card:not(.nl-pane-hidden)').first
            roster_card.focus()
            tip.wait_for(state='visible',timeout=3000)
            assert tip.locator('header>b').inner_text()==roster_card.locator('.nl-deploy-card-copy>b').inner_text()
            page.keyboard.press('Escape')
            tip.wait_for(state='detached',timeout=3000)
            assert page.evaluate("()=>{const g=__P2_QA__.getGame();return {slots:g.slots,formation:g.formation,plan:g.p3PresetId}}")==before
            hovered.click()
            root.locator('.war-intel-troop').wait_for(state='visible')
            root.locator('.nl-deploy-position.bux-selected.war-ui-pulse').wait_for(state='visible',timeout=3000)
            assert root.locator('.nl-deploy-position.bux-selected').evaluate("a=>getComputedStyle(a,'::after').pointerEvents==='none'||matchMedia('(prefers-reduced-motion:reduce)').matches")
            hover_receipt.update({'keyboard':True,'escapeCleanup':True,'nativeTitleRestored':True,'readOnly':True,'selectedPulse':True})
            shot('formation-war-selected','[data-war-room="1"]')
            frame()
            # FORMATION-01.4: two separate native-derived readouts and
            # mirrored spatial shapes, never a simulated P2 action.
            models=root.locator('[data-war-impact-open]').evaluate("b=>JSON.parse(b.dataset.warImpactModels)")
            assert len(models)==2 and models[0]['title']=='Chiến pháp' and models[1]['title']=='Binh chủng · đánh thường'
            # AF-R3/R4: preserve every original ID and verify the complete additive registry.
            af_root=Path(__file__).resolve().parents[1]/"assets/ngoalong/asset_factory"
            af_r3=json.loads((af_root/"r3/skill-art-runtime.json").read_text(encoding="utf-8"))["art"]
            af_r4=json.loads((af_root/"r4/reviewed-bindings.json").read_text(encoding="utf-8"))["bindings"]
            expected_af={name: {"id": row["id"], "sha256": row["sha256"]} for name,row in af_r3.items()}
            expected_af.update({row["key"]: {"id":row["assetId"], "sha256":row["sha256"]} for row in af_r4 if row["kind"]=="heroSkill"})
            af_receipt=root.evaluate("""async r=>{
              const pack=window.__NL_AF_SKILL_ART__||{};
              const rows=[...r.querySelectorAll('.nl-deploy-position.occupied')].map(e=>{
                const name=e.querySelector('.bt-deploy-skill')?.textContent||'',a=e.querySelector('[data-war-slot-kind="skill"] .af-skill-art'),normal=e.querySelector('[data-war-slot-kind="normal"] .af-skill-art'),expected=Object.hasOwn(pack,name)?pack[name]:null;
                return {name,expected:expected?.id||null,observed:a?.dataset.afSkillArt||null,exact:expected?!!a&&a.dataset.afSkillArt===expected.id&&a.dataset.afSkillName===name:!a,normalElite:normal?.dataset.afEliteNormal||null};
              });
              const entries=Object.entries(pack), decoded=await Promise.all(entries.map(async ([name,row])=>{try{const im=new Image();im.src=row.uri;await im.decode();return im.naturalWidth===128&&im.naturalHeight===128;}catch(_){return false;}}));
              return {packCount:entries.length,rows,bindings:Object.fromEntries(entries.map(([name,row])=>[name,{id:row.id,sha256:row.sha256}])),decoded:decoded.filter(Boolean).length};
            }""")
            assert af_receipt['packCount']==len(expected_af) and af_receipt['bindings']==expected_af and af_receipt['decoded']==len(expected_af) and af_receipt['rows'],af_receipt
            assert all(row['exact'] for row in af_receipt['rows']),af_receipt
            assert any(row['expected'] for row in af_receipt['rows']),af_receipt
            report['performance']['assetFactorySkillArt']=af_receipt
            if models[1]['name']=='Hồng Hoang Thần Thương' and models[1]['origin']=='Kế hoạch đánh thường Tinh Nhuệ':
                assert models[1]['pattern']=='single' and models[1]['side']=='enemy', models[1]
            assert root.locator('.war-impact-mini').count()==2
            # FORMATION-01.7: one readable card per mechanic; no duplicated
            # skill/troop summary below the comparison. Verify real bounds in
            # the collapsed selected rail, before the existing action checks.
            assert root.locator('.nlux-intel-body .nlux-intel-skill').count()==1
            assert root.locator('.nlux-intel-body .war-intel-troop').count()==1
            assert root.locator('.war-intel-unified .war-mechanic-name').all_inner_texts()==[m['name'] for m in models]
            assert root.locator('.nlux-intel-body > .nlux-intel-skill,.nlux-intel-body > .war-intel-troop').count()==0
            visual_receipt=root.evaluate("""r=>{
              const body=r.querySelector('.nlux-intel-body'),box=body.getBoundingClientRect(),cards=[...r.querySelectorAll('.war-intel-unified .war-impact-mini')],rects=cards.map(x=>x.getBoundingClientRect());
              const inside=(a,b)=>a.left>=b.left-1&&a.right<=b.right+1&&a.top>=b.top-1&&a.bottom<=b.bottom+1;
              const marks=[...r.querySelectorAll('.war-slot-marks')];
              return {twoCards:cards.length===2,stacked:rects.length===2&&rects[1].top>=rects[0].bottom-1,visible:rects.every(x=>x.width>0&&x.height>0&&inside(x,box)),glyphsFit:marks.every(x=>inside(x.getBoundingClientRect(),x.closest('[data-slot]').getBoundingClientRect())),noHorizontalScroll:body.scrollWidth<=body.clientWidth+2};
            }""")
            assert all(visual_receipt.values()),visual_receipt
            report['performance']['formationVisualPolish']=visual_receipt
            # FORMATION-01.6: every effect token retains its exact descriptor
            # detail; semantic icons never infer new mechanics.
            assert all([t['detail'] for t in m['icons']]==m['effects'] for m in models)
            assert page.evaluate("""()=>{const q=__NL_WAR_IMPACT_QA__;return q.iconKeys().length>=24&&q.effectIcon('periodic-burn')==='fire'&&q.effectIcon('periodic-poison')==='poison'&&q.effectIcon('negative-morale-immunity')==='moraleGuard'&&q.effectIcon('unmapped-effect')==='effect'}""")
            assert root.locator('.nl-deploy-position.occupied .war-slot-marks').count()==root.locator('.nl-deploy-position.occupied').count()
            assert root.locator('.nl-deploy-position.occupied .war-slot-marks').evaluate_all("els=>els.every(e=>e.querySelectorAll('.war-raster-glyph').length===2&&e.querySelectorAll('svg').length===0&&getComputedStyle(e).pointerEvents==='none'&&[...e.children].every(x=>getComputedStyle(x).pointerEvents==='auto'&&x.closest('[data-slot]')&&x.getAttribute('aria-label')))")
            inventory=page.evaluate("()=>__NL_WAR_IMPACT_QA__.rasterInventory()")
            assert len(inventory)==30 and all(x['valid'] for x in inventory),inventory
            expected_war={row['key']:'af_r4_'+row['assetId'] for row in af_r4 if row['kind']=='warIcon'}
            actual_war={row['icon']:row['asset'] for row in inventory}
            assert all(actual_war.get(k)==v for k,v in expected_war.items()),inventory
            expected_families=sorted(row['key'] for row in af_r4 if row['kind']=='itemFamily')
            family_receipt=page.evaluate("""async keys=>{const art=window.__NL_ITEM_ART_QA__.familyArt(); const rows=await Promise.all(keys.map(async key=>{try{const src=art[key],im=new Image();im.src=src;await im.decode();return {key,valid:src.startsWith('data:image/webp;base64,')&&im.naturalWidth===128&&im.naturalHeight===128};}catch(_){return {key,valid:false};}}));return {count:Object.keys(art).length,rows};}""",expected_families)
            assert family_receipt['count']==16 and [row['key'] for row in family_receipt['rows']]==expected_families and all(row['valid'] for row in family_receipt['rows']),family_receipt
            report['performance']['assetFactoryR4']={'tacticalOverrides':expected_war,'families':family_receipt}
            assert root.locator('svg.war-tactical-glyph').count()==0
            assert root.locator('.war-tactical-chip').evaluate_all("els=>els.every(e=>e.textContent.trim()===''&&e.querySelector('.war-raster-glyph')&&e.getAttribute('aria-label'))")
            assert page.evaluate("""async()=>{const nodes=[...document.querySelectorAll('[data-war-room="1"] .war-raster-glyph')],images=[...new Set(nodes.map(e=>getComputedStyle(e).backgroundImage))];if(!images.length||images.some(s=>!s.startsWith('url("data:image/')))return false;return (await Promise.all(images.map(async s=>{try{const im=new Image();im.src=s.slice(5,-2);await im.decode();return im.naturalWidth>0&&im.naturalHeight>0;}catch(_){return false;}}))).every(Boolean);}""")
            mark=root.locator('.nl-deploy-position.bux-selected [data-war-slot-kind="skill"]')
            page.mouse.move(5,5)
            page.wait_for_timeout(400)
            mark.hover()
            tip.wait_for(state='visible',timeout=3000)
            assert tip.locator('header>b').inner_text()=='Chiến pháp'
            assert tip.locator('p').inner_text()==mark.get_attribute('data-war-icon-note')
            if mark.locator('.af-skill-art').count():
                assert tip.locator('.af-skill-art').get_attribute('data-war-art')==mark.locator('.af-skill-art').get_attribute('data-war-art')
            assert mark.evaluate("e=>{const r=e.getBoundingClientRect(),hit=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return !!hit&&e.contains(hit)&&!!hit.closest('[data-slot]');}")
            shot('formation-war-slot-icon-tooltip','[data-war-room="1"]')
            page.mouse.move(5,5)
            tip.wait_for(state='detached',timeout=3000)
            report['performance']['formationRasterIcons']={'categories':len(inventory),'uniquePaintings':len(set(x['asset'] for x in inventory)),'decodedVisible':True,'slotHover':True,'noSvg':True,'iconOnly':True}
            assert page.evaluate("""()=>{const f=__NL_WAR_IMPACT_QA__.cells,e=(p,a)=>f({side:'enemy',pattern:p},a,'enemy').join(',');return e('row',1)==='0,1,2'&&e('column',1)==='1,4,7'&&e('row',7)==='6,7,8'&&e('back',3)==='0,3,6'&&e('all',4)==='0,1,2,3,4,5,6,7,8'&&e('single',6)==='6'&&e('double',4)===''&&e('unknown',4)===''&&f({title:'Chiến pháp',side:'enemy',pattern:'back'},3,'enemy').join(',')==='3'&&f({side:'ally',mode:'SELF',slot:2},4,'ally').join(',')==='2'&&f({side:'both',mode:'ALL_UNITS_EXCEPT_SELF',slot:4},4,'ally').length===8;}""")
            root.locator('[data-war-impact-open]').click()
            impact_dialog=page.locator('.war-impact-dialog[open]')
            impact_dialog.wait_for(state='visible')
            assert impact_dialog.locator('[data-war-impact-card]').count()==2
            af_expected=page.evaluate("(name)=>window.__NL_AF_SKILL_ART__?.[name]?.id||null",models[0]['name'])
            if af_expected:
                assert impact_dialog.locator('[data-war-impact-card="0"] .af-skill-art').get_attribute('data-af-skill-art')==af_expected
            for board in impact_dialog.locator('.war-impact-board').all():
                expected_order=[2,1,0,5,4,3,8,7,6] if board.get_attribute('data-war-impact-side')=='enemy' else list(range(9))
                assert board.locator('[data-war-impact-slot]').evaluate_all("els=>els.map(e=>Number(e.dataset.warImpactSlot))")==expected_order
            shot('formation-war-impact','.war-impact-dialog[open]')
            for i,model in enumerate(models):
                card=impact_dialog.locator(f'[data-war-impact-card="{i}"]')
                chips=card.locator('[data-war-tactical-icon]')
                assert chips.count()==len(model['icons'])
                assert chips.evaluate_all("els=>els.map(e=>e.getAttribute('aria-label'))")==model['effects']
                assert chips.evaluate_all("els=>els.every(e=>e.querySelector('.war-raster-glyph')&&!e.querySelector('svg')&&e.textContent.trim()===''&&e.tabIndex===0)")
                if model['effects']:
                    detail=card.locator('.war-impact-detail')
                    assert detail.count()==1 and detail.get_attribute('open') is None
                    detail.locator('summary').click()
                    assert detail.locator('li').all_inner_texts()==model['effects']
                    detail.locator('summary').click()
            chip=impact_dialog.locator('[data-war-tactical-icon]').first
            if chip.count():
                page.mouse.move(5,5)
                page.wait_for_timeout(400)
                chip.focus()
                tip.wait_for(state='visible',timeout=3000)
                assert tip.locator('header>b').inner_text()==chip.get_attribute('data-war-icon-label')
                assert tip.locator('p').inner_text()==chip.get_attribute('data-war-icon-note')
                assert tip.evaluate("t=>{const r=t.getBoundingClientRect(),d=t.closest('dialog').getBoundingClientRect();return r.left>=d.left&&r.top>=d.top&&r.right<=d.right+1&&r.bottom<=d.bottom+1&&getComputedStyle(t).pointerEvents==='none';}")
                shot('formation-war-icon-tooltip','.war-impact-dialog[open]')
                impact_dialog.locator('[data-war-impact-close]').focus()
                tip.wait_for(state='detached',timeout=3000)
            shot('formation-war-icons','.war-impact-dialog[open]')
            frame()
            selectable=impact_dialog.locator('[data-war-impact-slot]:not([disabled])[aria-pressed="false"]').first
            if selectable.count():
                target=int(selectable.get_attribute('data-war-impact-slot'))
                card_id=int(selectable.locator('xpath=ancestor::section[@data-war-impact-card]').get_attribute('data-war-impact-card'))
                selectable.click()
                card=impact_dialog.locator(f'[data-war-impact-card="{card_id}"]')
                actual=card.locator('[data-war-impact-hit="damage"],[data-war-impact-hit="support"]').evaluate_all("els=>els.map(e=>Number(e.dataset.warImpactSlot)).sort((a,b)=>a-b)")
                expected=page.evaluate("([m,a])=>__NL_WAR_IMPACT_QA__.cells(m,a,m.side).sort((x,y)=>x-y)",[models[card_id],target])
                assert actual==expected,(actual,expected)
            shot('formation-war-impact-alt','.war-impact-dialog[open]')
            frame()
            impact_dialog.locator('[data-war-impact-close]').click()
            impact_dialog.wait_for(state='detached')
            assert page.evaluate("()=>{const g=__P2_QA__.getGame();return {slots:g.slots,formation:g.formation,plan:g.p3PresetId}}")==before
            hover_receipt['impactReadout']={'models':models,'spatialOracle':True,'readOnly':True,'iconReceipt':{'semanticTokens':True,'fullDetailsRetained':True,'keyboardTooltip':True,'slotGlyphs':True,'rasterOnly':True,'slotHover':True,'iconOnly':True}}

            # Auto-scroll is not proof of a visible action. Test both states.
            def selected_actions():
                return root.evaluate("""root=>{const rail=root.querySelector('.e01-formation-info'),r=rail.getBoundingClientRect(),detail=rail.querySelector('.war-plan-details'),buttons=[...rail.querySelectorAll('.nlux-position-actions>button')];return {open:detail.open,count:buttons.length,fit:buttons.every(b=>{const x=b.getBoundingClientRect(),hit=document.elementFromPoint(x.x+x.width/2,x.y+x.height/2);return !b.disabled&&x.width>0&&x.height>0&&x.left>=r.left&&x.right<=r.right+1&&x.top>=r.top&&x.bottom<=r.bottom+1&&x.bottom<=innerHeight&&!!hit&&b.contains(hit);})};}""")
            collapsed=selected_actions()
            assert collapsed=={'open':False,'count':3,'fit':True},collapsed
            root.locator('.war-plan-details>summary').click()
            expanded=selected_actions()
            assert expanded=={'open':True,'count':3,'fit':True},expanded
            root.locator('.war-plan-details>summary').click()
            assert selected_actions()==collapsed
            root.locator('[data-bux-clear-selection]').click()
            root.locator('[data-war-plans]').click()
            dialog=page.locator('.war-plan-dialog[open]')
            dialog.wait_for(state='visible')
            assert dialog.locator('[data-war-plan-id]').count()==29
            plan=dialog.locator('[data-war-plan-id][aria-pressed="false"]').first
            plan.click()
            assert dialog.locator('.war-plan-preview [data-war-mask-slot]').count()==9
            shot('formation-war-plans','.war-plan-dialog[open]')
            frame()
            dialog.locator('[data-war-close]').click()
            root.locator('[data-war-roster-state]').select_option('active')
            expected=[id for id in order if id in before['slots']]
            filtered=snapshot()
            assert filtered['all']==order and filtered['mounted']==expected and filtered['exact'],filtered
            shot('formation-war-filtered','[data-war-room="1"]')
            frame()
            root.locator('[data-war-clear-filter]').click()
            reset=snapshot()
            assert reset['all']==order and reset['mounted']==order[:6] and reset['exact'],reset
            assert page.evaluate("()=>{const g=__P2_QA__.getGame();return {slots:g.slots,formation:g.formation,plan:g.p3PresetId}}")==before
            frame()
            video=out.parent/'video'/'FULL-formation-war-room.gif'
            video.parent.mkdir(parents=True,exist_ok=True)
            frames[0].save(video,save_all=True,append_images=frames[1:],duration=1100,loop=0,optimize=True)
            report['formationWarRoom']={'nativeRegistry':len(order),'filteredActive':expected,'previewNoChange':True,'selectedActionsCollapsed':collapsed,'selectedActionsExpanded':expanded,'gif':'video/'+video.name,'tooltipFeedback':hover_receipt}
            # FA06: drive the real controls and compare every filtered page
            # against the native roster/troop state, never against the filter itself.
            oracle={row['id']:row for row in page.evaluate("()=>__NL_WAR_ROSTER_QA__()")}
            assert set(oracle)==set(order)
            def norm(value):
                return ''.join(c for c in unicodedata.normalize('NFD',str(value)) if not '\u0300'<=c<='\u036f').lower().replace('đ','d').strip()
            def check_filter(label,ids):
                result=snapshot()
                assert result['all']==order and [i for p in result['pages'] for i in p]==ids and result['mounted']==ids[:6] and result['exact'],(label,result,ids[:6])
                assert root.locator('[data-nlux-roster-status]').inner_text()==str(len(ids))+'/'+str(len(order))+' phù hợp'
                return {'case':label,'matches':len(ids),'firstPage':result['mounted']}
            def reset_filter():
                root.locator('[data-war-clear-filter]').click()
            receipts=[]
            search=root.locator('[data-nlux-roster-query]')
            for label,value in [('id',order[-1]),('name_without_accents',norm(oracle[order[0]]['name'])),('no_match','__no_owned_hero_01_2__')]:
                reset_filter();search.fill(value)
                root.locator('[data-war-filter] button[type="submit"]').click()
                ids=[i for i in order if norm(value) in norm(i) or norm(value) in norm(oracle[i]['name'])]
                receipts.append(check_filter(label,ids))
            for state,ids in [('reserve',[i for i in order if i not in before['slots']]),('ready',[i for i in order if oracle[i]['troops']>=30]),('short',[i for i in order if oracle[i]['troops']<30])]:
                reset_filter();root.locator('[data-war-roster-state]').select_option(state)
                receipts.append(check_filter(state,ids))
            reset_filter()
            troop=oracle[expected[0]]['troop']
            select=root.locator('[data-war-roster-troop]');select.focus()
            assert set(select.locator('option').evaluate_all("els=>els.map(e=>e.value)"))=={'',*(row['troop'] for row in oracle.values())}
            select.select_option(troop)
            receipts.append(check_filter('troop',[i for i in order if oracle[i]['troop']==troop]))
            root.locator('[data-war-roster-state]').select_option('active')
            receipts.append(check_filter('active_and_troop',[i for i in expected if oracle[i]['troop']==troop]))
            reset_filter();receipts.append(check_filter('reset',order))
            assert page.evaluate("()=>{const g=__P2_QA__.getGame();return {slots:g.slots,formation:g.formation,plan:g.p3PresetId}}")==before
            # FA07: actual native footer navigation and campaign preparation
            # must receive the exact deployed IDs, order and formation.
            brief=page.evaluate("()=>__NL_BATTLE_DEPLOYMENT_BRIEF__()")
            root.locator('[data-nl-deploy-route="campaign"]').click()
            page.wait_for_function("()=>document.querySelector('.nav.active[data-tab]')?.dataset.tab==='campaign'",timeout=15000)
            assert page.evaluate("()=>__NL_PLAYER_GUIDE_REVEAL__('campaign','[data-nlc-panel=\\\"campaign-preparation\\\"]')")
            panel=page.locator('[data-nlc-panel="campaign-preparation"]:visible')
            panel.wait_for(state='visible')
            prepared=panel.locator('[data-nlc-action="prepare-garrison"]').evaluate_all("els=>els.map(e=>e.dataset.nlcId)")
            assert prepared==[i for i in before['slots'] if i] and page.evaluate("()=>__NL_BATTLE_DEPLOYMENT_BRIEF__()")==brief
            assert page.evaluate("()=>{const g=__P2_QA__.getGame();return {slots:g.slots,formation:g.formation,plan:g.p3PresetId}}")==before
            report['formationWarRoom']['campaignRoute']={'native':True,'preparedIds':prepared,'sameDeployment':True}
            nav('formation')
            # FULL OPTIONS normally has no short troops. Verify the positive
            # boundary on a disposable QA-only clone, then restore its state.
            if not any(row['troops']<30 for row in oracle.values()):
                short_id=next(i for i in reversed(order) if i not in before['slots'])
                try:
                    page.evaluate("(id)=>{const q=__P2_QA__,g=structuredClone(q.getGame());g.hero[id].troops=29;q.setGame(g)}",short_id)
                    nav('formation')
                    root.locator('[data-war-roster-state]').select_option('short')
                    receipts.append(check_filter('short_positive_29',[short_id]))
                finally:
                    if root.locator('[data-war-clear-filter]').is_visible():reset_filter()
                    restore();nav('formation')
            report['formationWarRoom']['filterReceipts']=receipts
        def check_armory_pages():
            reveal('#view [data-nl-item-bridge] [data-d09-armory]')
            panel=page.locator('#view [data-nl-item-bridge] [data-d09-armory]:visible').first
            strip=panel.locator('.d09-roster')
            assert int(strip.get_attribute('data-d09-roster-total'))==374
            assert panel.locator('.nli-list>.nli-gear').count()==1
            initial=strip.get_attribute('data-d09-roster-index')
            ids=strip.locator('[data-d09-hero]').evaluate_all("els=>els.map(b=>b.dataset.d09Hero)")
            assert 0<len(ids)<=8
            step=-1 if initial=='46' else 1
            target=str(int(initial)+step)
            strip.locator('[data-d09-roster-page="'+target+'"]').click(timeout=10000)
            other=panel.locator('.d09-roster [data-d09-hero]').evaluate_all("els=>els.map(b=>b.dataset.d09Hero)")
            assert other and not set(ids).intersection(other) and len(other)<=8
            panel.locator('[data-d09-roster-page="'+initial+'"]').click(timeout=10000)
            assert panel.locator('.d09-roster [data-d09-hero]').evaluate_all("els=>els.map(b=>b.dataset.d09Hero)")==ids
            report['performance']['armoryPaging']={'total':374,'firstIds':ids,'otherIds':other,'detailCards':1}
        def check_lazy_barracks():
            chooser=page.locator('#nl-screen-select')
            initial=chooser.input_value()
            stub=page.locator('[data-nl-lazy-panel="r03-lineage"]')
            assert stub.count()==1 and stub.locator('[data-r03-row]').count()==0
            try:
                option=chooser.locator('option').filter(has_text='Tiến hóa · tương thích R03').first
                chooser.select_option(option.get_attribute('value'))
                panel=page.locator('[data-r03-lineage]:visible')
                ids=panel.locator('[data-r03-row]').evaluate_all("els=>els.map(e=>e.dataset.r03Row)")
                roster=page.evaluate("()=>__P2_QA__.getGame().roster")
                assert ids and len(ids)==len(set(ids)) and set(ids)<=set(roster)
                assert panel.locator('[data-r03-evolve]').count()==len(ids)
                assert stub.count()==0
                report['performance']['lazyLineage']={'nativeRows':len(ids),'exactIds':True}
            finally:
                chooser.select_option(initial)
        def check_lazy_equipment():
            chooser=page.locator('#nl-screen-select')
            assert page.locator('[data-nl-lazy-group="equipment-legacy"]').count()==1
            assert page.locator('.nl-equipment-workspace').count()==0
            option=chooser.locator('option').filter(has_text='Trang bị di sản · danh mục').first
            chooser.select_option(option.get_attribute('value'))
            assert page.locator('[data-nl-lazy-group="equipment-legacy"]').count()==0
            assert page.locator('.equipment-slots').count()>0 and page.locator('[data-equip]').count()>0
            report['performance']['lazyLegacyEquipment']={'nativeSlots':page.locator('.equipment-slots').count(),'nativeControls':page.locator('[data-equip]').count()}
            armory=chooser.locator('option').filter(has_text='Trang bị · Kho chung').first
            chooser.select_option(armory.get_attribute('value'))
        def check_r4_native_garrison():
            chooser=page.locator('#nl-screen-select')
            initial=chooser.input_value()
            stub=page.locator('[data-nl-lazy-panel="legacy-garrison"]')
            assert stub.count()==1 and stub.locator('[data-garrison]').count()==0
            try:
                option=chooser.locator('option').filter(has_text='Quân số các tướng').first
                chooser.select_option(option.get_attribute('value'))
                ids=page.locator('[data-nl-legacy-garrison]:visible [data-garrison]').evaluate_all("els=>els.map(e=>e.dataset.garrison)")
                roster=page.evaluate("()=>__P2_QA__.getGame().roster")
                assert ids==roster and stub.count()==0
                report['performance']['r4NativeGarrison']={'nativeIds':len(ids),'exact':True}
            finally:
                chooser.select_option(initial)
        def check_r4_world():
            stub=page.locator('[data-nl-lazy-panel="world-commanders"]')
            assert stub.count()==1 and stub.locator('select').count()==0
            try:
                page.locator('[data-rc-world-pane="commanders"]').click(timeout=10000)
                rows=page.locator('[data-nl-world-commanders]:visible select[data-cl-commander]').evaluate_all("els=>els.map(e=>({slot:Number(e.dataset.clCommander),ids:[...e.options].map(o=>o.value),value:e.value}))")
                state=page.evaluate("()=>{const g=__P2_QA__.getGame();return {roster:g.roster,commanders:g.cltq.commanders}}")
                assert len(rows)==5 and all(r['ids']==['']+state['roster'] and r['value']==(state['commanders'][r['slot']] or '') for r in rows)
                assert stub.count()==0
                report['performance']['r4WorldCommanders']={'lists':5,'idsPerList':len(rows[0]['ids']),'exact':True}
            finally:
                page.locator('[data-rc-world-pane="march"]').click(timeout=10000)
        page.evaluate("""()=>{window.__NL_R5_SHELL_BASELINE__=new Map([...document.querySelectorAll('#rc-bottom-dock .nav[data-tab],#rc-global-menu .nav[data-tab]')].map(b=>[b.dataset.tab,b]));}""")
        for tab in MAIN_TABS:
            run('main-'+tab,lambda tab=tab:(nav(tab,primary=True),shot('main-'+tab)))
            if tab=='formation':run('formation-native-paging',check_formation_pages)
            if tab=='equipment':
                run('armory-native-paging',check_armory_pages)
                run('lazy-legacy-equipment',check_lazy_equipment)
            if tab=='barracks':
                run('lazy-lineage-native',check_lazy_barracks)
                run('r4-native-garrison',check_r4_native_garrison)
            if tab=='world':run('r4-world-commanders',check_r4_world)
        shell=page.evaluate("""()=>{const now=[...document.querySelectorAll('#rc-bottom-dock .nav[data-tab],#rc-global-menu .nav[data-tab]')],old=window.__NL_R5_SHELL_BASELINE__,metrics=__NL_R5_SHELL_QA__.metrics(),frame=__NL_UI_FRAME__.metrics();return {routes:now.length,sameNodes:now.every(b=>old.get(b.dataset.tab)===b),metrics,frame};}""")
        report['performance']['r5Architecture']=shell
        if shell['routes']!=len(MAIN_TABS) or not shell['sameNodes'] or not shell['metrics']['updates'] or not shell['frame']['frames']:
            report['errors'].append('R5 persistent native shell / coordinator identity mismatch')
        for system in HERO_SYSTEMS:
            run('hero-'+system,lambda system=system:hero_system(system))
        def city():
            from PIL import Image
            nav('city')
            page.locator('[data-nlux-rebuild="city-r3"]:visible').wait_for(timeout=10000)
            frames=[]
            def city_frame():
                with Image.open(io.BytesIO(page.screenshot(full_page=False))) as im: frames.append(im.convert('RGB'))
            page.wait_for_timeout(180)
            geometry=page.evaluate("""()=>{const map=document.querySelector('.city-visual'),v=document.getElementById('view'),r=map.getBoundingClientRect(),p=v.getBoundingClientRect(),a=1672/941,w=Math.min(r.width,r.height*a),h=w/a;return {paintedAreaShare:w*h/(p.width*p.height),hotspots:map.querySelectorAll('[data-focus-building]').length};}""")
            assert geometry['paintedAreaShare']>=.65 and geometry['hotspots']==11, geometry
            # R7: actual full-options rail commands must fit and be hittable,
            # not merely exist in a scroll container below the playable view.
            rail=page.evaluate("""()=>{const edge=document.querySelector('.nlux-city-edge'),r=edge.getBoundingClientRect(),buttons=[...edge.querySelectorAll('button[data-city-ux-route],button[data-nlux-city-open-filter]')],daily=edge.querySelector('.nlux-city-daily'),summary=daily?.querySelector('summary'),tax=document.querySelector('[data-city-ux-tax]'),manage=edge.querySelector('.nlux-city-manage');const fits=b=>{const t=b.getBoundingClientRect(),hit=document.elementFromPoint(t.x+t.width/2,t.y+t.height/2);return t.width>0&&t.height>0&&t.top>=r.top&&t.bottom<=r.bottom+1&&b.contains(hit)};const primary=b=>getComputedStyle(b).backgroundImage.includes('rgb(160, 82, 64)');return {commandCount:buttons.length,commandsFit:buttons.length===7&&buttons.every(fits),summaryFits:!!summary&&fits(summary),dailyClosed:!!daily&&!daily.open,primaryColors:!!tax&&!!manage&&primary(tax)&&primary(manage)};}""")
            assert rail['commandsFit'] and rail['summaryFits'] and rail['dailyClosed'] and rail['primaryColors'],rail
            seq=page.evaluate("()=>__P2_QA__.getGame().nlCity.seq")
            daily=page.locator('.nlux-city-daily:visible')
            daily.locator('summary').click()
            assert daily.evaluate("el=>el.open&&!!el.querySelector('.rc-v3-city-objectives button')") and daily.locator('.rc-v3-city-objectives button:visible').count()>0
            daily.locator('summary').click()
            assert not daily.evaluate("el=>el.open")
            assert page.evaluate("()=>__P2_QA__.getGame().nlCity.seq")==seq
            rail['disclosureWorks']=True
            city_frame()
            page.locator('.city-visual [data-focus-building="farm"]').click()
            page.locator('#detail-building[data-nlux-city-context="1"]:visible').wait_for(timeout=10000)
            page.wait_for_timeout(180)
            context=page.evaluate("""()=>{const map=document.querySelector('.city-visual').getBoundingClientRect(),dock=document.getElementById('detail-building').getBoundingClientRect(),b=document.querySelector('#detail-building [data-upgrade="farm"]'),r=b?.getBoundingClientRect();return {mapVisible:map.width>0&&map.height>0,split:map.right<=dock.left+2,actionFits:!!r&&r.width>0&&r.top>=dock.top&&r.bottom<=dock.bottom};}""")
            assert all(context.values()),context
            city_frame()
            shot('city-context-farm','#detail-building')
            page.locator('#detail-building [data-rc-world-open-map]:visible').click()
            page.locator('[data-city-ux-route="buildings"]:visible').click()
            atlas=page.locator('[data-nlux-city-atlas="1"]:visible')
            atlas.wait_for(timeout=10000)
            page.wait_for_timeout(180)
            assert atlas.locator('.nlcity-tile').count()==17, {'actual':atlas.locator('.nlcity-tile').count(),'expected':17,'route':'buildings'}
            atlas.locator('[data-nl-city-kind="toggleCompatibility"]:visible').click()
            page.wait_for_function("()=>document.querySelectorAll('[data-nlux-city-atlas] .nlcity-tile').length===38")
            pager=atlas.locator('.e04-city-pager:visible').first
            pager.wait_for(state='visible',timeout=5000)
            assert pager.evaluate("""el=>{const r=el.getBoundingClientRect(),p=el.closest('.nlux-atlas-list').getBoundingClientRect(),b=el.querySelector('button:last-child').getBoundingClientRect(),hit=document.elementFromPoint(b.x+b.width/2,b.y+b.height/2);return r.top>=p.top&&r.bottom<=p.bottom+1&&!!hit?.closest('.e04-city-pager')}"""), 'Native pager fits catalogue before grid'
            city_frame()
            shot('city-management','[data-nlux-city-atlas="1"]:visible')
            atlas.locator('[data-nlux-atlas-status]').select_option('max')
            page.wait_for_timeout(180)
            assert atlas.locator('.nlcity-tile:visible').count()>0
            assert atlas.locator('.nlcity-tile:visible').evaluate_all("(els)=>els.every(el=>el.dataset.nluxCityFlags.split(' ').includes('max'))")
            city_frame()
            shot('city-management-filtered','[data-nlux-city-atlas="1"]:visible')
            atlas.locator('[data-nlux-atlas-status]').select_option('all')
            page.locator('[data-city-ux-back]:visible').click()
            page.locator('.city-visual:visible').wait_for(timeout=10000)
            city_frame()
            assert page.evaluate("()=>__P2_QA__.getGame().nlCity.seq")==seq
            video=out.parent/'video'/'FULL-city-adaptive.gif'
            video.parent.mkdir(parents=True,exist_ok=True)
            frames[0].save(video,save_all=True,append_images=frames[1:],duration=1000,loop=0,optimize=True)
            report['cityAdaptive']={**geometry,**context,**rail,'primaryTileCount':17,'nativeTileCount':38,'navigationOnlyReceiptSeq':seq,'gif':'video/'+video.name}
            for focus in ('palace','farm','market','mine','academy','barracks','tavern','walls'):
                def building(focus=focus):
                    if not page.locator('.city-visual:visible').count():
                        nav('city')
                    page.locator('.city-visual:visible').wait_for(timeout=15000)
                    page.locator('[data-city-ux-resources]:visible').wait_for(timeout=15000)
                    hot=page.locator(f'.city-visual .building[data-focus-building="{focus}"]:visible')
                    if not hot.count():
                        raise RuntimeError('Native city hotspot missing: '+focus)
                    hot.click(timeout=10000)
                    # These two hotspots are native direct destinations, not
                    # legacy building-detail windows. Prove the actual route.
                    if focus=='barracks':
                        page.wait_for_function("()=>document.querySelector('.nav.active[data-tab]')?.dataset.tab==='barracks'",timeout=10000)
                        shot('city-barracks','.nl-rc-barracks-layout:visible')
                    elif focus=='tavern':
                        page.wait_for_function("()=>document.querySelector('.nav.active[data-tab]')?.dataset.tab==='heroes'",timeout=10000)
                        # The Tavern hotspot must itself open recruitment.
                        page.locator('.nlh-root[data-premium-system="recruit"]:visible').wait_for(timeout=15000)
                        shot('city-tavern','.nlh-root[data-premium-system="recruit"]:visible')
                    else:
                        if focus=='academy':
                            link=page.locator('#detail-building .nlux-city-context-more>.rc-v3-building-research-link:visible')
                            link.wait_for(timeout=10000)
                            academy=link.evaluate("""b=>{const r=b.getBoundingClientRect(),parent=b.parentElement.getBoundingClientRect(),label=b.querySelector('span')?.getBoundingClientRect(),ico=b.querySelector('svg,img.rc-v3-icon')?.getBoundingClientRect(),hit=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return {height:r.height,iconWidth:ico?.width||0,iconHeight:ico?.height||0,labelFits:!!label&&label.width>0&&label.height>0&&label.left>=r.left-1&&label.right<=r.right+1&&label.top>=r.top-1&&label.bottom<=r.bottom+1,buttonFits:r.left>=parent.left-1&&r.right<=parent.right+1&&r.top>=parent.top-1&&r.bottom<=parent.bottom+1,hit:!!hit&&b.contains(hit),nativeRoute:b.dataset.rcOpenNativeScreen==='tech'};}""")
                            assert 30<=academy['height']<=56 and 12<=academy['iconWidth']<=24 and 12<=academy['iconHeight']<=24 and academy['labelFits'] and academy['buttonFits'] and academy['hit'] and academy['nativeRoute'],academy
                            report['cityAdaptive']['academyCTA']=academy
                        shot('city-'+focus,'#detail-building')
                        page.locator('#detail-building [data-rc-world-open-map]:visible').click(timeout=8000)
                        page.locator('.city-visual:visible').wait_for(timeout=15000)
                run('city-'+focus,building)
        run('city-subviews',city)
        def bag():
            nav('equipment')
            chooser=page.locator('#nl-screen-select')
            option=chooser.locator('option').filter(has_text='Kho vật phẩm').first
            stub=page.locator('[data-nl-lazy-panel="item-warehouse"]')
            was_deferred=stub.count()==1
            chooser.select_option(option.get_attribute('value'))
            assert stub.count()==0
            report['performance']['lazyWarehouse']={'wasDeferred':was_deferred,'mounted':page.locator('[data-nl-consumables-bridge] .nli-items-panel:visible').count()==1}
            shot('D02-full-warehouse','[data-nl-consumables-bridge] .nli-items-panel')
        run('warehouse',bag)
        def forge():
            from PIL import Image
            restore()
            f=page.evaluate("""()=>{
              const p=__NL_ITEM_QA__.fullOptionsForgeFixture();__P2_QA__.setGame(p.game);
              return {uid:p.uid,name:p.name,cap:p.cap};
            }""")
            try:
                nav('equipment')
                panel=reveal('#view .nli-panel[data-d09-armory]')
                panel.locator('[data-nli-tab="all"]').click()
                panel.locator('[data-nli-search]').fill(f['name'])
                tile=page.locator(f'#view .d09-tile[data-uid="{f["uid"]}"]')
                tile.click(timeout=10000)
                selected=page.locator('#view .nli-gear[data-d09-selected="1"]:visible')
                assert selected.get_attribute('data-uid')==f['uid']
                forge_button=selected.locator('.e04-item-open')
                forge_button.scroll_into_view_if_needed(timeout=5000)
                try:
                    forge_button.click(timeout=10000)
                except Exception:
                    shot('D04-forge-blocker','#view .nli-panel[data-d09-armory]')
                    report['forgeHit']=forge_button.evaluate("""b=>{const r=b.getBoundingClientRect(),hit=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return {rect:{x:r.x,y:r.y,w:r.width,h:r.height},hit:hit?.outerHTML?.slice(0,700),inside:b.contains(hit)};}""")
                    raise
                dialog=page.locator('dialog.e04-item-dialog[open][data-d09-forge]')
                shot('D04-cap-minus-one','dialog.e04-item-dialog[open][data-d09-forge]')
                before=page.evaluate("uid=>{const g=__P2_QA__.getGame();return {level:g.items.find(i=>String(i.uid)===uid).lv,silver:g.silver,nonce:g.nlItemsV1.actionNonce,materials:structuredClone(g.nlItemsV1.stacks)}}",f['uid'])
                dialog.locator('[data-nli-action="reinforce"]:not([disabled])').click(timeout=10000)
                page.wait_for_selector('dialog.e04-item-dialog[open][data-e04-item-settled="1"]',timeout=10000)
                frames=[]
                for _ in range(10):
                    with Image.open(io.BytesIO(page.screenshot(full_page=False))) as im:frames.append(im.convert('RGB'))
                    page.wait_for_timeout(90)
                gif=out.parent/'video'/'FULL-D04-cap-settlement.gif'
                gif.parent.mkdir(parents=True,exist_ok=True)
                frames[0].save(gif,save_all=True,append_images=frames[1:],duration=135,loop=0,optimize=True)
                after=page.evaluate("uid=>{const g=__P2_QA__.getGame();return {level:g.items.find(i=>String(i.uid)===uid).lv,silver:g.silver,nonce:g.nlItemsV1.actionNonce,materials:structuredClone(g.nlItemsV1.stacks)}}",f['uid'])
                assert before['level']==f['cap']-1 and after['level']==f['cap'] and after['silver']<before['silver'] and after['nonce']==before['nonce']+1
                assert any(after['materials'].get(k,0)<v for k,v in before['materials'].items())
                report['forge']={'uid':f['uid'],'cap':f['cap'],'before':before['level'],'after':after['level'],'gif':str(gif.relative_to(out.parent))}
                shot('D04-max-settled','dialog.e04-item-dialog[open][data-e04-item-settled="1"]')
                page.locator('dialog.e04-item-dialog[open] .e04-item-close').click()
            finally:
                restore()
        run('forge',forge)
        def campaign():
            nav('campaign')
            reveal('#view [data-rc-chapter-tab]')
            for stage in (2,5,8,12,16,20,24,28):
                def chapter(stage=stage):
                    chapter_id=page.evaluate("n=>__NL_RAID_CHAPTERS__().find(c=>c.stages.includes(n)).id",stage)
                    target=page.locator(f'#view .stage[data-stage="{stage}"]')
                    if not target.is_visible():
                        page.locator(f'#view button[data-rc-chapter-tab="{chapter_id}"]').click(timeout=10000)
                    target.click(timeout=10000)
                    page.wait_for_function("n=>!!document.querySelector('#view [data-stage=\"'+n+'\"].chosen')",arg=stage,timeout=10000)
                    shot('campaign-stage-'+str(stage),f'#view .stage[data-stage="{stage}"]')
                run('campaign-stage-'+str(stage),chapter)
            launch=reveal('#view button[data-battle="28"]')
            launch.click(timeout=10000)
            page.wait_for_selector('.nl-premium-battle .battle-canvas-wrap canvas',timeout=15000)
            shot('battle-live','.nl-premium-battle .battle-canvas-wrap canvas')
            b=page.evaluate("()=>{const b=__P2_QA__.debugBattle();return {players:b.p.length,enemies:b.e.length}}")
            assert b['players']==5 and b['enemies']>0,b
            report['battle']=b
            page.evaluate("()=>__P2_QA__.skipBattle()")
            shot('battle-result','#battle-result[data-e04-settled="true"] .result-box')
            page.locator('#battle-result [data-replay-last]').click(timeout=10000)
            shot('battle-replay','.nl-premium-battle')
            page.evaluate("()=>__P2_QA__.closeBattle('city')")
            nav('replays')
            shot('battle-reports','#view')
        run('campaign-and-battle',campaign)
        def menu():
            nav('city')
            page.locator('#rc-open-menu').click()
            shot('global-menu','#rc-global-menu[aria-hidden="false"]')
        run('global-menu',menu)
    except Exception as exc:
        report['errors'].append('fixture/capture: '+type(exc).__name__+': '+str(exc)[:1200])
    finally:
        page.close()
    names={x['name'] for x in report['screens']}
    mandatory={*('main-'+t for t in MAIN_TABS),*('hero-'+s for s in HERO_SYSTEMS),
               *('city-'+b for b in ('palace','farm','market','mine','academy','barracks','tavern','walls')),
               'city-context-farm','city-management','city-management-filtered',
               'formation-war-showcase','formation-war-selected','formation-war-plans','formation-war-filtered','formation-war-tooltip','formation-war-impact','formation-war-impact-alt','formation-war-icons','formation-war-icon-tooltip','formation-war-slot-icon-tooltip',
               'D03-full-seven-slots','D02-full-warehouse','D04-cap-minus-one','D04-max-settled',
               *('campaign-stage-'+str(i) for i in (2,5,8,12,16,20,24,28)),
               'battle-live','battle-result','battle-replay','battle-reports','global-menu'}
    report['missing']=sorted(mandatory-names)
    main=[m for m in report['performance']['navigation'] if m.get('main')]
    for n in main:
        timing=n.get('nativeRender')
        before=n.get('beforeNativeSequence')
        if not timing or timing.get('tab')!=n['screen'] or before is None or timing.get('sequence',0)<=before:
            report['errors'].append('R4.1 missing fresh exact native renderer timing: '+n['screen'])
    # Keep per-screen measured evidence available even when the artifact is
    # large or the visual gate fails. Do not change the 200ms target.
    print('FULL_OPTIONS_PER_SCREEN '+json.dumps([{'screen':n['screen'],'browserMs':n['browserClickToTwoFramesMs'],'driverMs':n['clickToTwoFramesMs'],'nodes':n['viewDomNodes'],'native':n.get('nativeRender'),'windowing':n.get('windowing'),'composition':n.get('composition')} for n in main],ensure_ascii=False),flush=True)
    report['performance']['main15']={'targetMs':200,'measured':len(main),
      'driverWithinTarget':sum(m['clickToTwoFramesMs']<200 for m in main),
      'browserWithinTarget':sum(m['browserClickToTwoFramesMs'] is not None and m['browserClickToTwoFramesMs']<200 for m in main),
      'allDriverWithinTarget':len(main)==len(MAIN_TABS) and all(m['clickToTwoFramesMs']<200 for m in main),
      'allBrowserWithinTarget':len(main)==len(MAIN_TABS) and all(m['browserClickToTwoFramesMs'] is not None and m['browserClickToTwoFramesMs']<200 for m in main)}
    print('FULL_OPTIONS_PERFORMANCE '+json.dumps(report['performance']['main15']),flush=True)
    measured=[m for m in report['performance']['navigation'] if m['screen']=='formation']
    report['performance']['formation01_2']={'targetMs':200,'measurements':[{'main':m['main'],'browserMs':m['browserClickToTwoFramesMs'],'driverMs':m['clickToTwoFramesMs'],'nodes':m['viewDomNodes'],'composer':m.get('formationComposer'),'roots':m.get('formationRoots')} for m in measured],
      'allBrowserWithinTarget':bool(measured) and all(m['browserClickToTwoFramesMs'] is not None and m['browserClickToTwoFramesMs']<200 for m in measured)}
    print('FORMATION_01_2_PERFORMANCE '+json.dumps(report['performance']['formation01_2'],ensure_ascii=False),flush=True)
    if 'formationWarRoom' in report:print('FORMATION_01_2_RECEIPTS '+json.dumps(report['formationWarRoom'],ensure_ascii=False),flush=True)
    report['status']='PASS' if report.get('fixture',{}).get('valid') and not report['missing'] and not report['errors'] else 'BLOCKED_OR_FAIL'
    (out/'FULL-options-results.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
    print('FULL_OPTIONS_STATUS',report['status'],'screens',len(names),'missing',report['missing'],flush=True)
    for e in report['errors']:print('FULL_OPTIONS_ERROR',e,flush=True)
    return report
