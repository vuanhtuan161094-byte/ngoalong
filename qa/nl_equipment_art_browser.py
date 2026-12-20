"""WLY2 equipment art: exact-ID binding and read-only full registry audit."""
import json, subprocess
from datetime import datetime, timezone
from collections import Counter
from pathlib import Path
from playwright.sync_api import sync_playwright
from nl_native_pve_a1_browser import open_page, errors

ROOT=Path(__file__).resolve().parents[1]
OUT=ROOT/'qa/equipment-art-evidence'
OUT.mkdir(exist_ok=True)

with sync_playwright() as p:
    browser=p.chromium.launch(headless=True,args=['--no-sandbox','--disable-dev-shm-usage'])
    # This audit is deliberately read-only (apart from its disposable bag fixture).
    # Freeze wall time BEFORE the runtime captures its clock dependency; late
    # Date.now reassignment cannot freeze a previously captured function.
    page=open_page(browser,width=1280,fixed_time=datetime.now(timezone.utc))
    page.wait_for_function('window.__NL_ITEM_ART_QA__?.audit && window.__NL_PREMIUM_ICONS__?.equipment',timeout=120000)
    result=page.evaluate("""async ()=>{
      const a=__NL_ITEM_ART_QA__, art=__NL_ITEM_ART__, pack=__NL_PREMIUM_ICONS__,q=__P2_QA__;
      const before=JSON.stringify(q.getGame()),rows=a.audit(),images=new Set(),wrong=[];
      for(const row of rows){
        const bound=art.equipmentSource(row),all=art.equipmentBinding(row);
        if(!all?.src||row.expectedSource!==!!bound||bound&&bound.src!==pack.equipment[row.sourceId]||(!row.expectedSource&&(all.binding!=='representative'||!all.representativeKey||all.representativeSourceId&&all.src!==pack.equipment[all.representativeSourceId])))wrong.push(row.id);
        if(all?.src)images.add(all.src);
      }
      const sameState=before===JSON.stringify(q.getGame());
      const personal=Object.entries(pack.personalWeaponMeta||{});
      for(const [id,m] of personal)if(pack.personalWeapon?.[id])images.add(pack.personalWeapon[id]);
      const decodes=await Promise.all([...images].map(async src=>{try{const im=new Image();im.src=src;await im.decode();return im.naturalWidth>0&&im.naturalHeight>0;}catch(e){return false;}}));
      return {rows,wrong,decoded:decodes.filter(Boolean).length,totalImages:images.size,personalCount:personal.length,
        personalLoaded:personal.filter(([id])=>pack.personalWeapon?.[id]).length,saveVersion:q.getGame().version,sameState};
    }""")
    counts=Counter(r['binding'] for r in result['rows'])
    result['counts']=dict(counts)
    result['sha']=subprocess.check_output(['git','rev-parse','HEAD'],cwd=ROOT,text=True).strip()
    (OUT/'equipment-art-matrix.json').write_text(json.dumps(result,ensure_ascii=False,indent=2))
    print('EQUIPMENT ART MATRIX',json.dumps({'rows':len(result['rows']),'counts':result['counts'],'personalCount':result['personalCount'],'personalLoaded':result['personalLoaded'],'decoded':result['decoded'],'wrong':result['wrong']}),flush=True)
    assert len(result['rows'])==810 and len({r['id'] for r in result['rows']})==810
    assert counts['source-id']==397 and counts['source-crosswalk']==390 and counts['representative']==23,counts
    assert Counter(r['representativeMode'] for r in result['rows'] if r['binding']=='representative')=={'source-family':1,'project-raster':22}
    assert all(r['hasArt'] for r in result['rows']) and not result['wrong'] and result['decoded']==result['totalImages']
    assert result['personalCount']==121 and result['personalLoaded']==121,(result['personalCount'],result['personalLoaded'])
    assert result['saveVersion']==5 and result['sameState'] and not errors,errors
    page.locator('.nav[data-tab="equipment"]').click()
    page.wait_for_selector('#view .nli-panel',timeout=120000)
    page.screenshot(path=str(OUT/'equipment-runtime.png'))
    page.locator('.nav[data-tab="heroes"]').click()
    page.locator('.nlh-system-button[data-nlh-target="equipment"]').click()
    page.wait_for_selector('.nlh-root[data-premium-system="equipment"]')
    page.screenshot(path=str(OUT/'hero-equipment-runtime.png'))
    assert not errors,errors
    # Audit the actual 1,416 playable warehouse IDs, not just the old 669-row
    # project SVG registry. Never grant or spend resources during this audit.
    warehouse=page.evaluate("""async ()=>{
      const q=__P2_QA__,a=__NL_ITEM_ART__,pack=__NL_PREMIUM_ICONS__,before=JSON.stringify(q.getGame());
      const rows=__NL_ITEM_QA__.warehouseArtRows(),images=new Set(),wrong=[],matrix=[];
      for(const row of rows){
        const b=a.itemBinding(row);
        if(!b.src||!b.src.startsWith('data:image/')||b.binding==='representative'&&!b.representativeKey||
          b.binding!=='representative'&&(!b.sourceId||b.src!==pack.item?.[b.sourceId])||
          b.binding==='source-id'&&b.sourceId!==String(row.sourceId)||
          b.reason==='IDENTITY_NOT_VERIFIED')wrong.push(row.id);
        if(b.src)images.add(b.src);
        matrix.push({id:row.id,name:row.name,category:row.sourceCategory||row.category,
          sourceEdition:row.sourceEdition,sourceId:row.sourceId??null,binding:b.binding,
          artSourceId:b.sourceId??null,sourceCandidateId:b.sourceCandidateId??null,
          representativeKey:b.representativeKey??null,reason:b.reason,hasArt:!!b.src});
      }
      const sameState=before===JSON.stringify(q.getGame());
      const decodes=await Promise.all([...images].map(async src=>{try{const im=new Image();im.src=src;await im.decode();return im.naturalWidth>0&&im.naturalHeight>0;}catch(e){return false;}}));
      return {rows:matrix,wrong,sameState,saveVersion:q.getGame().version,
        totalImages:images.size,decoded:decodes.filter(Boolean).length,loadedSourceIds:Object.keys(pack.item||{}).length};
    }""")
    wc=Counter(r['binding'] for r in warehouse['rows'])
    warehouse['counts']=dict(wc)
    warehouse['sha']=result['sha']
    (OUT/'warehouse-art-matrix.json').write_text(json.dumps(warehouse,ensure_ascii=False,indent=2))
    print('WAREHOUSE ART MATRIX',json.dumps({'rows':len(warehouse['rows']),'counts':warehouse['counts'],
      'reasons':dict(Counter(r['reason'] for r in warehouse['rows'])),
      'loadedSourceIds':warehouse['loadedSourceIds'],'decoded':warehouse['decoded'],
      'totalImages':warehouse['totalImages'],'wrong':warehouse['wrong'],'sameState':warehouse['sameState']},ensure_ascii=False),flush=True)
    assert len(warehouse['rows'])==1416 and len({r['id'] for r in warehouse['rows']})==1416
    pill=next(r for r in warehouse['rows'] if r['id']=='nl-v3-rebirth-pill')
    assert pill['name']=='Chuyển Sinh Đan' and pill['category']=='Vật Liệu' and pill['binding']=='representative' and pill['representativeKey']=='c6:nl-v3-rebirth-pill' and pill['reason']=='PROJECT_ORIGINAL' and pill['hasArt'],pill
    assert wc=={'source-id':737,'source-crosswalk':663,'source-shared':1,'representative':15},wc
    assert warehouse['loadedSourceIds']==737
    assert warehouse['decoded']==warehouse['totalImages'] and not warehouse['wrong']
    assert warehouse['saveVersion']==5 and warehouse['sameState'] and not errors,errors
    # Use actual screen routes, not an HTML mockup. Isolated QA fixture only.
    page.locator('.nav[data-tab="equipment"]').click()
    chooser=page.locator('#nl-screen-select')
    # The semantic navigator rebuilds options in requestAnimationFrame.
    # Wait for the actual equipment screen and its native warehouse option.
    # Do not bypass visibility, change state or skip any original assertions.
    page.wait_for_function("""()=>document.getElementById('app')?.dataset.nlScreen==='equipment'&&[...document.querySelectorAll('#nl-screen-select option')].some(o=>/kho vật phẩm/i.test(o.textContent||''))""",timeout=15000)
    chooser.wait_for(state='visible')
    inventory_option=chooser.locator('option').evaluate_all("els=>els.find(el=>/kho vật phẩm/i.test(el.textContent||''))?.value??null")
    assert inventory_option is not None,'Native warehouse subview missing'
    chooser.select_option(inventory_option)
    panel=page.locator('[data-nl-consumables-bridge] .nli-items-panel')
    panel.wait_for(state='visible',timeout=120000)
    def assert_cards():
        cards=panel.locator('.nli-items-card')
        assert cards.count()>0,'Warehouse mode empty'
        metrics=cards.evaluate_all("""async cards=>Promise.all(cards.map(async card=>{
          const im=card.querySelector('img.nli-item-atlas-icon'),id=card.dataset.nlArtItem;
          try{await im.decode();}catch(e){return {id,ok:false,error:String(e)};}
          const row=__NL_ITEM_QA__.warehouseArtRows().find(x=>x.id===id),b=__NL_ITEM_ART__.itemBinding(row);
          return {id,ok:!!im&&im.dataset.artItemId===id&&im.dataset.artBinding===b.binding&&
            (im.dataset.artSourceId||null)===(b.sourceId||null)&&im.getAttribute('src')===b.src&&im.naturalWidth>0};
        }))""")
        assert all(r['ok'] for r in metrics),metrics
        return metrics
    # The empty-state shortcuts legitimately duplicate the destination.
    # Use the primary mode switch, requiring a unique visible control.
    switch=panel.locator('.nli-items-switch')
    assert switch.count()==1 and switch.is_visible()
    for mode in ('wiki','shop'):
        control=switch.locator('[data-nli-item-mode="'+mode+'"]')
        assert control.count()==1 and control.is_visible()
        control.click()
        assert switch.locator('[data-nli-item-mode="'+mode+'"][aria-pressed="true"]').count()==1
        panel.locator('.nli-items-card').first.wait_for(state='visible')
        assert_cards()
        if mode=='wiki':
            # Production grants resources every ten seconds independently of UI.
            # Isolate wall-clock progression in this read-only browser probe;
            # do not edit game state, suppress receipts or skip any real click.
            # Keep RAF, browser events and the native timer itself running.
            page.wait_for_function("()=>Date.now()-Number(__P2_QA__.getGame().lastTick||Date.now())<5000",timeout=15000)
            page.evaluate("""()=>{const now=Date.now();window.__D02_QA_ORIGINAL_NOW__=Date.now;Date.now=()=>now;}""")
            try:
                before=page.evaluate('()=>JSON.stringify(__P2_QA__.getGame())')
                grid=panel.locator('.nli-items-list')
                assert panel.get_attribute('data-d02-layout')=='1'
                assert grid.locator(':scope>.nli-items-card').count()==24
                layout=grid.evaluate("""g=>{const css=getComputedStyle(g),r=g.getBoundingClientRect();
                  const cards=[...g.querySelectorAll(':scope>.nli-items-card')];
                  return {cols:css.gridTemplateColumns.split(' ').length,rows:css.gridTemplateRows.split(' ').length,
                    fits:cards.every(c=>{const b=c.getBoundingClientRect();return b.width>0&&b.height>0&&b.left>=r.left-1&&b.right<=r.right+1&&b.top>=r.top-1&&b.bottom<=r.bottom+1;}),
                    ids:cards.map(c=>c.dataset.nlArtItem)};}""")
                assert layout['cols']==6 and layout['rows']==4 and layout['fits'] and len(set(layout['ids']))==24,layout
                second=grid.locator('.nli-items-card').nth(1).get_attribute('data-nl-art-item')
                grid.locator('[data-d02-select]').nth(1).click()
                selected=grid.locator('.nli-items-card[data-d02-selected="1"]')
                assert selected.count()==1 and selected.get_attribute('data-nl-art-item')==second
                assert selected.locator('.d02-item-detail').is_visible()
                assert panel.locator('[data-nli-item-action]').count()==0
                panel.locator('[data-nli-item-page="1"]').click()
                next_ids=grid.locator('.nli-items-card').evaluate_all('els=>els.map(e=>e.dataset.nlArtItem)')
                assert len(next_ids)==24 and len(set(next_ids))==24 and not set(layout['ids']).intersection(next_ids)
                panel.locator('[data-d02-sort]').select_option('name')
                assert panel.locator('.nli-items-pagination span').inner_text().startswith('Trang 1/')
                panel.locator('[data-d02-sort]').select_option('native')
                after=page.evaluate('()=>JSON.stringify(__P2_QA__.getGame())')
                first,last=json.loads(before),json.loads(after)
                changed=sorted(k for k in set(first)|set(last) if first.get(k)!=last.get(k))
                print('D02 READONLY',json.dumps({'layout':layout,'saveEqual':after==before,'changedFields':changed},ensure_ascii=False),flush=True)
                page.screenshot(path=str(OUT/'warehouse-wiki.png'))
                assert after==before,{'changedFields':changed}
            finally:
                page.evaluate("()=>{Date.now=window.__D02_QA_ORIGINAL_NOW__;delete window.__D02_QA_ORIGINAL_NOW__;}")
        page.screenshot(path=str(OUT/('warehouse-'+mode+'.png')))
    # Seed disposable state with representative + source-bound items to exercise
    # the genuine owned-bag rendering without changing production acquisition rules.
    fixture=page.evaluate("""()=>{
      const q=__P2_QA__,g=structuredClone(q.getGame()),a=__NL_ITEM_ART__,rows=__NL_ITEM_QA__.warehouseArtRows();
      const one=rows.find(x=>a.itemBinding(x).binding==='source-id');
      const two=rows.find(x=>a.itemBinding(x).binding==='representative');
      const three=rows.find(x=>a.itemBinding(x).binding==='source-crosswalk');
      g.nlItemsV1=g.nlItemsV1||{};g.nlItemsV1.stacks={[one.id]:1,[two.id]:1,[three.id]:1};
      q.setGame(g);return [one.id,two.id,three.id];
    }""")
    # setGame replaces the native DOM. Resolve the current semantic route,
    # not an index captured before the replacement; still use the real UI.
    page.wait_for_function("""()=>document.getElementById('app')?.dataset.nlScreen==='equipment'&&
      [...document.querySelectorAll('#nl-screen-select option')].some(o=>/kho vật phẩm/i.test(o.textContent||''))&&
      !window.__NL_WINDOW_PERF_QA__?.metrics().pending""",timeout=15000)
    inventory_option=chooser.locator('option').evaluate_all("els=>els.find(el=>/kho vật phẩm/i.test(el.textContent||''))?.value??null")
    assert inventory_option is not None,'Native warehouse subview missing after replacement'
    chooser.select_option(inventory_option)
    panel.wait_for(state='visible',timeout=15000)
    bag_control=switch.locator('[data-nli-item-mode="bag"]')
    bag_control.wait_for(state='visible',timeout=15000)
    assert bag_control.count()==1 and bag_control.is_visible()
    bag_control.click()
    assert switch.locator('[data-nli-item-mode="bag"][aria-pressed="true"]').count()==1
    panel.locator('.nli-items-card').first.wait_for(state='visible')
    bag=assert_cards()
    assert {x['id'] for x in bag}==set(fixture),bag
    page.screenshot(path=str(OUT/'warehouse-bag.png'))
    card=panel.locator('.nli-items-card[data-nl-art-item="'+fixture[0]+'"]')
    # Use the same isolated wall-clock window as the proven Wiki read-only
    # check. Keep both original whole-Save assertions, all real browser
    # clicks and exact image bindings. Restore the clock even on failure.
    page.wait_for_function("()=>Date.now()-Number(__P2_QA__.getGame().lastTick||Date.now())<5000",timeout=15000)
    page.evaluate("""()=>{const now=Date.now();window.__D02_QA_ORIGINAL_NOW__=Date.now;Date.now=()=>now;}""")
    try:
        before_detail=page.evaluate('()=>JSON.stringify(__P2_QA__.getGame())')
        card.locator('.e04-item-open').click()
        dialog=page.locator('dialog.e04-item-dialog[open]')
        dialog.wait_for(state='visible')
        # The native dialog keeps the original executable card and a separate,
        # read-only enlarged art preview. Validate both exact bindings, not a
        # global count of one image across two intentional presentation roles.
        selector='img[data-art-item-id="'+fixture[0]+'"][data-art-binding="source-id"]'
        preview=dialog.locator('.e04-item-visual > '+selector)
        native=dialog.locator('.nli-items-card[data-nl-art-item="'+fixture[0]+'"]')
        original=native.locator(selector)
        assert dialog.locator(selector).count()==2 and native.count()==1
        assert preview.count()==1 and preview.is_visible() and original.count()==1
        metrics=dialog.locator(selector).evaluate_all("""async imgs=>{
          const id=imgs[0].dataset.artItemId;
          const row=__NL_ITEM_QA__.warehouseArtRows().find(x=>x.id===id);
          const b=__NL_ITEM_ART__.itemBinding(row);
          return Promise.all(imgs.map(async im=>{
            await im.decode();
            return im.naturalWidth>0&&im.dataset.artItemId===id&&
              im.dataset.artBinding===b.binding&&im.dataset.artSourceId===String(b.sourceId)&&
              im.getAttribute('src')===b.src;
          }));
        }""")
        assert metrics==[True,True],metrics
        after_detail=page.evaluate('()=>JSON.stringify(__P2_QA__.getGame())')
        initial,current=json.loads(before_detail),json.loads(after_detail)
        changed=sorted(k for k in set(initial)|set(current) if initial.get(k)!=current.get(k))
        print('D02 DETAIL OPEN',json.dumps({'saveEqual':after_detail==before_detail,'changedFields':changed},ensure_ascii=False),flush=True)
        assert after_detail==before_detail,{'phase':'open','changedFields':changed}
        page.screenshot(path=str(OUT/'warehouse-detail.png'))
        dialog.locator('.e04-item-close').click()
        dialog.wait_for(state='detached')
        # Wait for the live native card after the restoration/observer cycle;
        # still require one exact card, visible and on the same inventory page.
        card.wait_for(state='visible',timeout=5000)
        assert card.count()==1 and card.is_visible()
        assert card.locator('img[data-art-item-id="'+fixture[0]+'"][data-art-binding="source-id"]').count()==1
        after_detail=page.evaluate('()=>JSON.stringify(__P2_QA__.getGame())')
        initial,current=json.loads(before_detail),json.loads(after_detail)
        changed=sorted(k for k in set(initial)|set(current) if initial.get(k)!=current.get(k))
        print('D02 DETAIL CLOSE',json.dumps({'saveEqual':after_detail==before_detail,'changedFields':changed},ensure_ascii=False),flush=True)
        assert after_detail==before_detail,{'phase':'close','changedFields':changed}
    finally:
        page.evaluate("()=>{Date.now=window.__D02_QA_ORIGINAL_NOW__;delete window.__D02_QA_ORIGINAL_NOW__;}")
    assert page.evaluate('()=>__P2_QA__.getGame().version')==5 and not errors,errors
    browser.close()
