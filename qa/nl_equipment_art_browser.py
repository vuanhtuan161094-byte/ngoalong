"""WLY2 equipment art: exact-ID binding and read-only full registry audit."""
import json, subprocess
from collections import Counter
from pathlib import Path
from playwright.sync_api import sync_playwright
from nl_native_pve_a1_browser import open_page, errors

ROOT=Path(__file__).resolve().parents[1]
OUT=ROOT/'qa/equipment-art-evidence'
OUT.mkdir(exist_ok=True)

with sync_playwright() as p:
    browser=p.chromium.launch(headless=True,args=['--no-sandbox','--disable-dev-shm-usage'])
    page=open_page(browser,width=1280)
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
    assert Counter(r['representativeMode'] for r in result['rows'] if r['binding']=='representative')=={'source-family':17,'local-family':6}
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
    browser.close()
