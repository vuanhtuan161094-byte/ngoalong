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
  before=page.evaluate("""()=>{const q=__P2_QA__,b=q.debugBattle();return JSON.stringify({save:q.getGame(),events:b.events,units:[...b.p,...b.e].map(u=>[u.id,u.hp,u.morale,u.effects])})}""")
  frames=[];records=[]
  for ms,phase in [(170,'lead'),(1100,'cutin'),(2600,'release'),(3300,'result')]:
   f=page.evaluate("(ms)=>__NL_R51_QA__.captureAt(ms)",ms)
   assert f['phase']==phase and f['actor']==initial['actor'] and f['skill']==initial['skill'],f['phase']
   raw=base64.b64decode(f.pop('png').split(',',1)[1]);im=Image.open(io.BytesIO(raw)).convert('RGB')
   im.save(OUT/(phase+'.png'));frames.append(im);records.append(f)
  after=page.evaluate("""()=>{const q=__P2_QA__,b=q.debugBattle();return JSON.stringify({save:q.getGame(),events:b.events,units:[...b.p,...b.e].map(u=>[u.id,u.hp,u.morale,u.effects])})}""")
  assert before==after,'Presentation changed authoritative battle or Save'
  assert records[0]['targets'] and all(f['targets']==records[0]['targets'] for f in records)
  metrics=page.evaluate("__NL_ART_D2_QA__.metrics()")
  assert metrics['sourceFx']>0 and metrics['bySourceFx'],metrics
  assert not errors,errors
  w,h=frames[0].size;sheet=Image.new('RGB',(w*2,h*2))
  for i,im in enumerate(frames):sheet.paste(im,((i%2)*w,(i//2)*h))
  sheet.save(OUT/'native-vfx-four-phases.jpg',quality=94,subsampling=0)
  (OUT/'report.json').write_text(json.dumps({'sha':subprocess.check_output(['git','rev-parse','HEAD'],cwd=ROOT,text=True).strip(),'sourceCount':len(inventory),'initial':initial,'frames':records,'metrics':metrics,'unchanged':True},indent=2,ensure_ascii=False))
  browser.close()
if __name__=='__main__':main()
