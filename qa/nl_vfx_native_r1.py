#!/usr/bin/env python3
"""Capture four frames from one real Native P2 action; no synthetic resolver."""
import base64,io,json,subprocess
from pathlib import Path
from PIL import Image
from playwright.sync_api import sync_playwright
from nl_native_pve_a1_browser import open_page,errors
ROOT=Path(__file__).resolve().parents[1]
OUT=ROOT/'qa'/'vfx-native-r1'
def main():
 OUT.mkdir(parents=True,exist_ok=True)
 with sync_playwright() as p:
  browser=p.chromium.launch(headless=True,args=['--no-sandbox','--disable-dev-shm-usage'])
  page=open_page(browser,width=1280)
  page.wait_for_function("__NL_ART_D2_QA__?.ready() && __NL_ART_D2_QA__?.sourceReady()",timeout=120000)
  inventory=page.evaluate("__NL_ART_D2_QA__.sourceInventory()")
  assert len(inventory)==265 and len({x['id'] for x in inventory})==265,len(inventory)
  (OUT/'source-inventory.json').write_text(json.dumps(inventory,indent=2))
  initial=page.evaluate("""()=>{const q=__P2_QA__,g=q.getGame();
   g.grain=Math.max(g.grain,10000);q.setGame(g);q.beginBattle(1,'campaign');
   const b=q.debugBattle();b.next=Date.now()+999999;b.speed=1;
   const u=b.p.find(x=>x.id==='zhang')||b.p.find(x=>x.skill&&x.hp>0);
   if(!u)throw Error('No actual skill actor');
   u.morale=100;q.perform(u);b.next=Date.now()+999999;
   return {actor:u.id,skill:b.current?.skill,events:b.events.length,save:q.getGame().version};}""")
  assert initial['skill'] and initial['save']==5,initial
  page.wait_for_function("__NL_R51_QA__?.state()?.skill",timeout=15000)
  # One JS task: autonomous clocks cannot interleave the four read-only draws.
  capture=page.evaluate("""()=>{
    const q=__P2_QA__,b=q.debugBattle();
    const snapshot=()=>({save:structuredClone(q.getGame()),events:structuredClone(b.events),units:[...b.p,...b.e].map(u=>[u.id,u.hp,u.morale,structuredClone(u.effects)])});
    const before=snapshot();
    const frames=[170,1100,2600,3400].map(ms=>__NL_R51_QA__.captureAt(ms));
    const after=snapshot(),changed=Object.keys(before).filter(k=>JSON.stringify(before[k])!==JSON.stringify(after[k]));
    return {frames,changed,beforeEvents:before.events.length,afterEvents:after.events.length};
  }""")
  frames=[];records=[]
  for f,phase in zip(capture['frames'],['lead','cutin','release','result']):
   assert f['phase']==phase and f['actor']==initial['actor'] and f['skill']==initial['skill'],f['phase']
   raw=base64.b64decode(f.pop('png').split(',',1)[1]);im=Image.open(io.BytesIO(raw)).convert('RGB')
   im.save(OUT/(phase+'.png'));frames.append(im);records.append(f)
  (OUT/'state-check.json').write_text(json.dumps({k:v for k,v in capture.items() if k!='frames'},indent=2))
  assert not capture['changed'],capture['changed']
  assert records[0]['targets'] and all(f['targets']==records[0]['targets'] for f in records)
  metrics=page.evaluate("__NL_ART_D2_QA__.metrics()")
  assert metrics['sourceFx']>0 and metrics['bySourceFx'],metrics
  assert all(metrics['bySourceFx'].get(id,0)>0 for id in ['txf_96_2','TX_sf_0122','TX_hit_0122']),metrics
  profiles=page.evaluate('__NL_ART_D2_QA__.semanticProfiles()')
  assert len(profiles)==14 and all(id in {x['id'] for x in inventory} for row in profiles.values() for id in row),profiles
  timing=page.evaluate("""()=>{
   const d=__NL_ART_D2_QA__,s=d.spriteTiming;
   return {start:s(430,2),mid:s(650,2),late:s(790,3),end:s(1000,3)};
  }""")
  assert timing['start']['t']==0 and timing['end']['t']==1 and timing['end']['alpha']==0,timing
  assert 0<timing['mid']['t']<timing['late']['t']<1 and timing['mid']['alpha']>0,timing
  signatures=page.evaluate("__NL_ART_D2_QA__.heroSpriteSignatures()")
  manifest={}
  for name in ('hero_art_v5.json','hero_art_v6.json'):
   manifest.update(json.loads((ROOT/'assets/ngoalong/nl_v1/portraits'/name).read_text())['heroes'])
  assert len(signatures)==374 and {x['id'] for x in signatures}==set(manifest),len(signatures)
  assert all(x['name']==manifest[x['id']]['name'] for x in signatures)
  assert len({(x['hue'],x['scale'],x['glow'],x['curve']) for x in signatures})==374
  assert metrics['lastSprite']['hero']==initial['actor'] and metrics['lastSprite']['style'] is not None,metrics['lastSprite']
  (OUT/'hero-sprite-signatures.json').write_text(json.dumps(signatures,ensure_ascii=False,indent=2))
  assert not errors,errors
  w,h=frames[0].size;sheet=Image.new('RGB',(w*2,h*2))
  for i,im in enumerate(frames):sheet.paste(im,((i%2)*w,(i//2)*h))
  sheet.save(OUT/'native-vfx-four-phases.jpg',quality=94,subsampling=0)
  (OUT/'report.json').write_text(json.dumps({'sha':subprocess.check_output(['git','rev-parse','HEAD'],cwd=ROOT,text=True).strip(),'sourceCount':len(inventory),'initial':initial,'frames':records,'metrics':metrics,'unchanged':True},indent=2,ensure_ascii=False))
  browser.close()
if __name__=='__main__':main()
