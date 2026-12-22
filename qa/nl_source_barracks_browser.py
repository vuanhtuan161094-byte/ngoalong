"""Real Chromium: Barracks uses exact Mobile-ID art, preserving original chibi."""
from pathlib import Path
import json,io,os
from PIL import Image
from playwright.sync_api import sync_playwright
from nl_native_pve_a1_browser import open_page,errors
ROOT=Path(__file__).resolve().parents[1]
ORIGINAL_IDS={"1","2","3","4","5","10","11","12","13","14","15","24","25","26","34","64","65","67"}
def capture_pose(page,sid,actual,dest):
 ready="""args=>{
  const c=document.querySelector('.nl-a02-stage canvas[data-a02-troop-id]'),note=c?.closest('.nl-a02-parade')?.querySelector('.nl-a02-art-note');
  if(c?.dataset.a02ArtSourceId!==args[0]||c.dataset.a02ActualPose!==args[1]||c.dataset.a02Painted!=='9'||c.dataset.a02ArtBinding!=='original-source-id'||note?.textContent!=='Đội hình 3 × 3')return null;
  const r=c.getBoundingClientRect(),style=getComputedStyle(c);
  if(r.width<=0||r.height<=0||r.left<0||r.top<0||r.right>innerWidth||r.bottom>innerHeight||style.visibility!=='visible'||Number(style.opacity)<=0)return null;
  const d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;let hash=2166136261,alpha=0;
  for(let i=0;i<d.length;i++){if(i%4===3&&d[i]>24)alpha++;hash=Math.imul(hash^d[i],16777619)>>>0;}
  if(alpha<=30)return null;
  return {id:args[0],pose:args[1],hash,alpha,width:c.width,height:c.height,note:note.textContent};
 }"""
 for attempt in range(12):
  page.wait_for_function(ready,arg=[sid,actual],timeout=15000)
  # Freeze the native preview clock at attack_contact. The renderer's 120 ms
  # paint timer may continue, but every repaint now uses the same pose/frame.
  frozen=page.evaluate("""()=>{const canvas=document.querySelector('.nl-a02-stage canvas[data-a02-troop-id]');
   const n=Number(canvas?.dataset.a02PaintTime);
   if(!Number.isFinite(n))throw Error('Missing native frame timestamp');
   if(Object.prototype.hasOwnProperty.call(performance,'now'))throw Error('preview clock already overridden');Object.defineProperty(performance,'now',{configurable:true,value:()=>n});return n;}""")
  try:
   before=page.evaluate(ready,[sid,actual])
   if not before:continue
   raw=page.screenshot(full_page=False,scale="css")
   after=page.evaluate(ready,[sid,actual])
   if before!=after:continue
   with Image.open(io.BytesIO(raw)) as img:
    assert img.size==(1280,720),img.size
   dest.write_bytes(raw)
   return {**before,"frozen_performance_ms":round(frozen,3),"screenshot_bytes":len(raw)}
  finally:
   # A freeze is local to one capture, never to the subsequent native pose.
   page.evaluate("()=>{delete performance.now;}")
 raise AssertionError(f"B03 screenshot frame changed after preview-clock freeze: {sid} {actual}")
def capture_targeted_six(page,before):
 search=page.locator('.nl-a02-catalog [data-nlc-mobile-troop-search]')
 # Final six recovery: use the existing read-only Barracks controls and native renderer.
 targets=(("19","Trùng Kỵ"),("21","Trường Cung"),("22","Mưu Sĩ"),("67","Lang Tử Sĩ"),("447","Tử Tiêu Lôi Kỵ"),("448","Ảm Diệt Thần Kỵ"))
 target_receipt=[]
 missing_only=os.environ.get("NL_B03_TARGET_ONLY")=="1"
 # Reuse all accepted CI900 captures; the sole new viewport capture is ID448 Attack.
 if missing_only:targets=(("448","Ảm Diệt Thần Kỵ"),)
 for sid,name in targets:
  search.fill(name);search.press('Tab')
  card=page.locator(f'#view .nl-a02-card[data-nlc-a02-preview="{sid}"]:visible')
  card.wait_for(timeout=15000)
  card.click()
  page.wait_for_function("""id=>{const c=document.querySelector('.nl-a02-stage canvas[data-a02-troop-id]');return c?.dataset.a02ArtSourceId===id&&c.dataset.a02ArtBinding==='original-source-id'&&c.dataset.a02Painted==='9';}""",arg=sid,timeout=15000)
  row=page.evaluate("""id=>{const d=__NL_ART_D2_QA__,u={nlMobileTroop:{id},team:'p'};return {id,idle:d.originalChibiProbe(u),attack:d.originalChibiProbe(u,true),binding:__NL_TROOP_ART_IDENTITY__(u,{preferOriginal:true})};}""",sid)
  assert row["idle"] and row["attack"] and row["idle"]["sourceId"]==row["attack"]["sourceId"]==sid and row["idle"]["pose"]=="idle_00" and row["attack"]["pose"]=="attack_contact" and row["idle"]["alpha"]>30 and row["attack"]["alpha"]>30 and row["idle"]["hash"]!=row["attack"]["hash"],row
  captures={}
  for pose,actual in (("idle","idle_00"),("attack","attack_contact")):
   if missing_only and (sid,pose)!=("448","attack"):continue
   page.locator(f'.nl-a02-pose [data-nlc-a02-pose="{pose}"]:visible').click()
   page.wait_for_function("""args=>{const c=document.querySelector('.nl-a02-stage canvas[data-a02-troop-id]');return c?.dataset.a02ArtSourceId===args[0]&&c.dataset.a02ActualPose===args[1]&&c.dataset.a02Painted==='9';}""",arg=[sid,actual],timeout=15000)
   # Verify that the screenshot actually contains the painted sprite pixels,
   # not a canvas replaced by a transient loading render between wait and capture.
   captures[pose]=capture_pose(page,sid,actual,ROOT/'qa'/f'A02-targeted-{sid}-{pose}.png')
  row["captures"]=captures
  target_receipt.append(row)
 assert page.evaluate("""()=>{const g=__P2_QA__.getGame();return {version:g.version,assigned:g.nlContentC?.mobileTroopAssigned||{},reserve:g.reserve};}""")==before
 (ROOT/'qa'/'B03-targeted-six-runtime.json').write_text(json.dumps(target_receipt,indent=2),encoding='utf-8')
 print("PASS B03 one-pose final capture: ID448 Attack" if missing_only else "PASS B03 targeted six native Idle/Attack",flush=True)
 page.locator('.nl-a02-pose [data-nlc-a02-pose="idle"]:visible').click()

def run():
 with sync_playwright() as p:
  browser=p.chromium.launch(headless=True,args=['--no-sandbox','--disable-dev-shm-usage'])
  targeted_only=os.environ.get("NL_B03_TARGET_ONLY")=="1"
  for width in ((1280,) if targeted_only else (1280,390)):
   page=open_page(browser,width=width)
   dock=page.locator('#rc-bottom-dock .nav[data-tab="barracks"]')
   visible=page.locator('.nav[data-tab="barracks"]:visible')
   if dock.count() and dock.is_visible():
    dock.click()
   elif visible.count():
    visible.first.click()
   else:
    menu=page.locator('#rc-global-menu')
    if menu.get_attribute('aria-hidden') != 'false':
     page.locator('#rc-open-menu').click()
    menu.locator('.nav[data-tab="barracks"]').click()
   page.wait_for_function("window.__NL_ART_D2_QA__?.sourceReady() && window.__NL_ART_D2_QA__?.originalChibiReady()",timeout=120000)
   if targeted_only:
    before=page.evaluate("""()=>{const g=__P2_QA__.getGame();return {version:g.version,assigned:g.nlContentC?.mobileTroopAssigned||{},reserve:g.reserve};}""")
    assert before["version"]==5
    capture_targeted_six(page,before)
    page.close()
    continue
   selector='#view .nl-a02-card:visible'
   page.wait_for_function("""()=>{const cards=[...document.querySelectorAll('#view .nl-a02-card')].filter(c=>c.offsetWidth&&c.offsetHeight);return cards.length>=6&&cards.every(c=>{const a=c.querySelector('canvas');return a?.dataset.a02ArtBinding==='original-source-id'&&a.dataset.a02ArtSourceId===c.dataset.nlcA02Preview&&a.dataset.a02Painted==='1';});}""",timeout=45000)
   rows=page.locator(selector).evaluate_all("""els=>els.map(card=>{
    const c=card.querySelector('canvas'),id=card.dataset.nlcA02Preview;
    const data=c.getContext('2d').getImageData(0,0,c.width,c.height).data;let alpha=0,hash=2166136261;
    for(let i=0;i<data.length;i++){if(i%4===3&&data[i]>24)alpha++;hash=Math.imul(hash^data[i],16777619)>>>0;}
    return {id,model:c.dataset.a02ArtModel,binding:c.dataset.a02ArtBinding,alpha,hash,singleArt:card.querySelectorAll('.nl-a02-card-art canvas').length===1&&!card.querySelector('.nl-a02-card-art img')};
   })""")
   assert len(rows)>=6 and all(r["id"] in ORIGINAL_IDS and r["binding"]=="original-source-id" and r["alpha"]>30 and r["singleArt"] for r in rows),rows
   assert len({r["model"] for r in rows})==len(rows) and len({r["hash"] for r in rows})==len(rows),rows
   before=page.evaluate("""()=>{const g=__P2_QA__.getGame();return {version:g.version,assigned:g.nlContentC?.mobileTroopAssigned||{},reserve:g.reserve};}""")
   for r in rows:
    sid=r["id"]
    page.locator(f'#view .nl-a02-card[data-nlc-a02-preview="{sid}"]:visible').click()
    page.wait_for_function("""id=>{const p=document.querySelector('.nl-a02-stage .nl-a02-parade'),c=p?.querySelector('canvas'),im=p?.querySelector('img');return p?.dataset.a02PreviewId===id&&c?.dataset.a02ArtSourceId===id&&c.dataset.a02ArtBinding==='original-source-id'&&c.dataset.a02Painted==='9'&&im?.complete&&im.naturalWidth>0&&(window.__NL_TROOP_DISPLAY_IMAGE__?.(id)?(im.dataset.displayTroopId===id&&im.dataset.troopArtBinding==='master-display-id'&&im.dataset.displayMasterSha256===window.__NL_TROOP_DISPLAY_IMAGE__(id).masterSha256&&im.getAttribute('src')===window.__NL_TROOP_DISPLAY_IMAGE__(id).src&&Math.max(im.naturalWidth,im.naturalHeight)>128):(im.dataset.originalTroopId===id&&im.dataset.troopArtBinding==='original-source-id'&&im.getAttribute('src')===window.__NL_TROOP_ORIGINAL_IMAGE__(id)?.src));}""",arg=sid,timeout=15000)
    if width==1280:
     page.screenshot(path=str(ROOT/'qa'/f'A02-original-{sid}.png'),full_page=False)
   # Preview actions and real state are separate. Clicking art or changing pose cannot transfer troops.
   page.locator('.nl-a02-pose [data-nlc-a02-pose="attack"]:visible').click()
   page.wait_for_function("""()=>document.querySelector('.nl-a02-stage canvas[data-nl-a02-pose="attack"]')?.dataset.a02ActualPose==='attack_contact'""",timeout=8000)
   page.locator('.nl-a02-pose [data-nlc-a02-pose="hit"]:visible').click()
   page.wait_for_function("""()=>document.querySelector('.nl-a02-stage canvas[data-nl-a02-pose="hit"]')?.dataset.a02Painted==='9'""",timeout=8000)
   after=page.evaluate("""()=>{const g=__P2_QA__.getGame();return {version:g.version,assigned:g.nlContentC?.mobileTroopAssigned||{},reserve:g.reserve};}""")
   assert before==after and after["version"]==5,(before,after)
   page.screenshot(path=str(ROOT/'qa'/f'wly2-barracks-{width}.png'),full_page=False)
   print('PASS A02 exact original chibi single model',width,json.dumps(rows,ensure_ascii=False),flush=True)
   if width==1280:
    # Read-only existing Barracks search: capture the four master-derived displays.
    search=page.locator('.nl-a02-catalog [data-nlc-mobile-troop-search]')
    capture_targeted_six(page,before)
    display_receipt=[]
    for sid,name in (("10","Thương"),("11","Kỵ"),("12","Cung"),("13","Quan văn")):
     search.fill(name);search.press('Tab')
     page.locator(f'#view .nl-a02-card[data-nlc-a02-preview="{sid}"]:visible').click(timeout=15000)
     page.wait_for_function("""id=>{const p=document.querySelector('.nl-a02-stage .nl-a02-parade'),im=p?.querySelector('img[data-display-troop-id]'),c=p?.querySelector('canvas[data-a02-troop-id]'),a=window.__NL_TROOP_DISPLAY_IMAGE__(id);return !!a&&p?.dataset.a02PreviewId===id&&im?.dataset.displayTroopId===id&&im.getAttribute('src')===a.src&&im.dataset.displayMasterSha256===a.masterSha256&&im.complete&&im.naturalWidth===a.dimensions[0]&&im.naturalHeight===a.dimensions[1]&&Math.max(...a.dimensions)>128&&c?.dataset.a02ArtSourceId===id&&c.dataset.a02Painted==='9';}""",arg=sid,timeout=15000)
     display_receipt.append(page.evaluate("""id=>{const {src,...a}=window.__NL_TROOP_DISPLAY_IMAGE__(id);return a}""",sid))
     page.screenshot(path=str(ROOT/'qa'/f'A02-display-master-{sid}.png'),full_page=False)
    (ROOT/'qa'/'B03-display-master-receipt.json').write_text(json.dumps(display_receipt,indent=2),encoding='utf-8')
    print("PASS B03 four native master displays",json.dumps(display_receipt,ensure_ascii=False),flush=True)
    # ID61 now has a committed exact master; verify both card and stage plus source portrait.
    search.fill("Giáp Bộ");search.press('Tab')
    card=page.locator('#view .nl-a02-card[data-nlc-a02-preview="61"]:visible')
    card.wait_for(timeout=15000)
    page.wait_for_function("""id=>{const card=[...document.querySelectorAll('.nl-a02-card')].find(x=>x.dataset.nlcA02Preview===id&&x.offsetWidth);const c=card?.querySelector('canvas');return c?.dataset.a02ArtBinding==='original-source-id'&&c.dataset.a02ArtModel==='master_a01_a02_'+id&&c.dataset.a02ArtSourceId===id&&c.dataset.a02Painted==='1'&&c.offsetWidth>0&&!card.querySelector('.nl-a02-card-art img');}""",arg="61",timeout=15000)
    card.click()
    page.wait_for_function("""id=>{const c=document.querySelector('.nl-a02-stage canvas[data-a02-troop-id]');return c?.dataset.a02ArtSourceId===id&&c.dataset.a02ArtBinding==='original-source-id'&&c.dataset.a02ArtModel==='master_a01_a02_'+id&&c.dataset.a02Painted==='9';}""",arg="61",timeout=15000)
    assert card.locator('canvas').get_attribute('data-a02-art-model')=="master_a01_a02_61"
    assert page.locator('.nl-a02-stage canvas[data-a02-troop-id="61"]').get_attribute('data-a02-art-model')=="master_a01_a02_61"
    state=page.evaluate("""()=>{const g=__P2_QA__.getGame();return {version:g.version,assigned:g.nlContentC?.mobileTroopAssigned||{},reserve:g.reserve};}""")
    assert state==before,(state,before)
    page.screenshot(path=str(ROOT/'qa'/'A02-representative-and-exact-portrait.png'),full_page=False)
    print("PASS A02 exact master single model","61","master_a01_a02_61",flush=True)
    for sid,name in (("16","Trùng Thương"),("17","Trùng Kích"),("20","Nỏ Binh")):
     search.fill(name);search.press("Tab")
     card=page.locator(f'#view .nl-a02-card[data-nlc-a02-preview="{sid}"]:visible')
     card.wait_for(timeout=15000)
     page.wait_for_function("""id=>{const card=[...document.querySelectorAll('.nl-a02-card')].find(x=>x.dataset.nlcA02Preview===id&&x.offsetWidth);const c=card?.querySelector('canvas');return c?.dataset.a02ArtBinding==='original-source-id'&&c.dataset.a02ArtModel==='dta02_'+id&&c.dataset.a02Painted==='1'&&!card.querySelector('.nl-a02-card-art img');}""",arg=sid,timeout=15000)
     card.click()
     page.wait_for_function("""id=>{const c=document.querySelector('.nl-a02-stage canvas[data-a02-troop-id]');return c?.dataset.a02ArtSourceId===id&&c.dataset.a02ArtBinding==='original-source-id'&&c.dataset.a02ArtModel==='dta02_'+id&&c.dataset.a02Painted==='9';}""",arg=sid,timeout=15000)
     page.screenshot(path=str(ROOT/'qa'/f'A02-dta02-{sid}.png'),full_page=False)
    assert page.evaluate("""()=>{const g=__P2_QA__.getGame();return {version:g.version,assigned:g.nlContentC?.mobileTroopAssigned||{},reserve:g.reserve};}""")==before
    print("PASS DTA02 native Barracks candidates 16/17/20",flush=True)
    receipt=json.loads((ROOT/"assets/ngoalong/troops_factory_r6/manifest.json").read_text(encoding="utf-8"))
    hd_manifest=json.loads((ROOT/"assets/ngoalong/troops_factory_r6/hd-manifest.json").read_text(encoding="utf-8"))
    hd_rows={}
    for entry in hd_manifest["files"]:
     payload=json.loads((ROOT/"assets/ngoalong/troops_factory_r6"/entry["name"]).read_text(encoding="utf-8"))
     for u in payload["units"]:
      assert u["id"] not in hd_rows
      hd_rows[u["id"]]={"id":u["id"],"sha256":u["sha256"]["idle_00"],"tier":u["tier"]}
    assert len(hd_rows)==76
    # Read-only resolver identities; reuse existing three HD tier captures.
    hd_receipt=page.evaluate("""rows=>rows.map(u=>{const a=window.__NL_TROOP_DISPLAY_IMAGE__(u.id),b=window.__NL_TROOP_ORIGINAL_IMAGE__(u.id);if(!a||a.binding!=='hd-derivative-display-id'||a.masterSha256||a.sourceId!==u.id||a.modelId!=='factory_r6_'+u.id||a.sourceDerivativeSha256!==u.sha256||!b||b.sourceId!==u.id||Math.max(...a.dimensions)>192)return null;const {src,...meta}=a;return meta;})""",list(hd_rows.values()))
    assert len(hd_receipt)==76 and all(hd_receipt),hd_receipt
    (ROOT/'qa'/'B03-display-hd-receipt.json').write_text(json.dumps(hd_receipt,indent=2),encoding="utf-8")
    print("PASS B03 existing HD display resolver 76 exact IDs; original master debt unchanged",flush=True)
    for tier in range(1,8):
     unit=next(x for x in receipt["eligible"] if x["tier"]==tier and (tier<5 or x["id"] in hd_rows))
     sid,name=unit["id"],unit["name"]
     search.fill(name);search.press("Tab")
     card=page.locator(f'#view .nl-a02-card[data-nlc-a02-preview="{sid}"]:visible')
     card.wait_for(timeout=15000)
     page.wait_for_function("""id=>{const card=[...document.querySelectorAll('.nl-a02-card')].find(x=>x.dataset.nlcA02Preview===id&&x.offsetWidth);const c=card?.querySelector('canvas');return c?.dataset.a02ArtBinding==='original-source-id'&&c.dataset.a02ArtModel==='factory_r6_'+id&&c.dataset.a02Painted==='1'&&!card.querySelector('.nl-a02-card-art img');}""",arg=sid,timeout=15000)
     card.click()
     page.wait_for_function("""id=>{const c=document.querySelector('.nl-a02-stage canvas[data-a02-troop-id]');return c?.dataset.a02ArtSourceId===id&&c.dataset.a02ArtModel==='factory_r6_'+id&&c.dataset.a02Painted==='9';}""",arg=sid,timeout=15000)
     if tier>=5:
      page.wait_for_function("""id=>{const a=window.__NL_TROOP_DISPLAY_IMAGE__(id),im=document.querySelector('.nl-a02-stage .nl-a02-parade img[data-display-troop-id]');return !!a&&im?.dataset.displayTroopId===id&&im.dataset.troopArtBinding==='hd-derivative-display-id'&&!im.hasAttribute('data-display-master-sha256')&&im.dataset.displayDerivativeSha256===a.sourceDerivativeSha256&&im.dataset.displaySha256===a.sha256&&im.getAttribute('src')===a.src&&im.complete&&im.naturalWidth===a.dimensions[0]&&im.naturalHeight===a.dimensions[1]&&getComputedStyle(im).objectFit==='scale-down';}""",arg=sid,timeout=15000)
     page.screenshot(path=str(ROOT/'qa'/f'wly2-barracks-factory-tier{tier}-{sid}.png'),full_page=False)
    assert page.evaluate("""()=>{const g=__P2_QA__.getGame();return {version:g.version,assigned:g.nlContentC?.mobileTroopAssigned||{},reserve:g.reserve};}""")==before
    print("PASS FACTORY_R6 real Barracks sample each tier",flush=True)
   page.close()
  assert not errors,errors
  browser.close()
if __name__=='__main__':run()
