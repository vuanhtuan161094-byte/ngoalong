#!/usr/bin/env python3
"""Capture four frames from one real Native P2 action; no synthetic resolver."""
import base64,io,json,subprocess
from pathlib import Path
from PIL import Image
from playwright.sync_api import sync_playwright
from nl_native_pve_a1_browser import open_page,errors
ROOT=Path(__file__).resolve().parents[1]
OUT=ROOT/'qa'/'vfx-native-r1'
def audit_skill_matrix(page):
 # Read the 374 exact art IDs and the source records used by the native game.
 # Temporarily set rank in this isolated QA fixture, never the player's Save.
 result=page.evaluate("""()=>{
  const a=__NL_ART_D2_QA__,r=__NL_R51_QA__,c=__NL_CONTENT_C_QA__,q=__P2_QA__;
  const profiles=a.semanticProfiles(),inventory=new Set(a.sourceInventory().map(x=>x.id));
  const ids=a.heroSpriteSignatures(),catalog=window.__NL_ART_CATALOG__,rows=[],missing=[],regressions=[];
  const initial=structuredClone(q.getGame()),records=ids.map(h=>({h,record:c.mobileHeroRecord(h.id),fallback:a.skillAuditRecords(h.id)}));
  const choose=(h,d,tier,origin,declared)=> {
   if(!d?.tag){missing.push({id:h.id,tier,origin,declared,reason:'NO_DESCRIPTOR'});return;}
   const meta=catalog[h.id]||{},troop=meta.type||meta.role||'infantry';
   const support=d.sourceMoraleOnly||d.sourceNoHealing||d.pattern==='morale';
   const heal=d.pattern==='heal'&&!support;
   const target={id:'target',team:heal||support?'p':'e',slot:1};
   const event={skill:d.tag,kind:support?'morale':heal?'heal':d.kind,attacker:{id:h.id,name:h.name,troop,team:'p',slot:0},
    hits:support?[]:[{target,kind:heal?'heal':d.kind,heal:heal,amount:1}]};
   const profile=a.actionProfile(event),art=r.chooseArt(event);
   const tile=window.__NL_C6__.skills[d.tag.split(' · ')[0].trim().normalize('NFC').toLowerCase()]?.[0];
   if(!Number.isInteger(tile))regressions.push({id:h.id,tier,tag:d.tag,reason:'MISSING_C9_TILE'});
   if(!profiles[profile]||!profiles[profile].every(id=>inventory.has(id))||!['fire','dragon','bagua','flame','slash','comet','lotus','glint'].includes(art))
    regressions.push({id:h.id,tier,tag:d.tag,profile,art,reason:'UNMAPPED'});
   if(heal&&(profile!=='heal'||art!=='lotus'))regressions.push({id:h.id,tier,tag:d.tag,profile,art,reason:'HEAL_MOTIF'});
   rows.push({id:h.id,hero:h.name,tier,origin,declared,tile,skill:d.tag,kind:d.kind,pattern:d.pattern,profile,art,
     sourceClassification:d.sourceSkillClassification||null,sourceQuality:d.sourceQuality??null});
  };
  // Enumerate every published quality and source stage separately from equipped
  // rank selection. A null mobile descriptor is a fallback, not an art failure.
  try{
   const ranks=[...new Set(records.flatMap(({record})=>(record?.growth||[]).filter(x=>Number.isInteger(x.q)&&[x.lead,x.war,x.int].every(Number.isFinite)).map(x=>x.q)))].sort((a,b)=>a-b);
   for(const {h,record,fallback} of records){
    choose(h,fallback.base,'base','native-base',fallback.base?.tag);
    for(const [tier,entry] of Object.entries(fallback.awakening))choose(h,entry?.descriptor,tier,'awakening-fallback',entry?.descriptor?.tag);
    if(!record){missing.push({id:h.id,origin:'source',reason:'NO_SOURCE_RECORD'});continue;}
    for(const st of record.stages||[]){
     const sk=st.skill;
     if(!sk?.name||!sk.desc){missing.push({id:h.id,tier:st.q,origin:'source',reason:'NO_SOURCE_SKILL'});continue;}
     const effects=(sk.buffs||[]).map(id=>({id:String(id),name:c.mobileBuffSourceInfo(id)?.catalog?.name})).filter(x=>x.name);
     const d=c.describeSkill(sk,catalog[h.id]?.type||'infantry',false,effects);
     choose(h,d,st.q,'source-descriptor',sk.name);
    }
   }
   for(const tier of ranks){
    const g=structuredClone(initial);
    g.nlContentC={...(g.nlContentC||{}),mobileHeroRanks:{...(g.nlContentC?.mobileHeroRanks||{})}};
    for(const {h,record} of records)if(record?.growth?.some(x=>x.q===tier))g.nlContentC.mobileHeroRanks[h.id]=tier;
    q.setGame(g);
    for(const {h,record,fallback} of records){
     if(!record?.growth?.some(x=>x.q===tier&&[x.lead,x.war,x.int].every(Number.isFinite)))continue;
     const effective=c.mobileHeroQuality(h.id),d=c.mobileHeroSkill(h.id);
     if(effective?.growth?.q!==tier){missing.push({id:h.id,tier,origin:'equipped',reason:'RANK_NOT_SELECTED',effective:effective?.growth?.q});continue;}
     if(!d){const awakening=c.awakeningDescriptor(h.id)?.descriptor,base=awakening||fallback.base;missing.push({id:h.id,tier,origin:'equipped',reason:base?'NATIVE_OR_AWAKENING_FALLBACK':'UNRESOLVED_FALLBACK',declared:effective?.stage?.skill?.name});if(base)choose(h,base,tier,'fallback-candidate',effective?.stage?.skill?.name);continue;}
     choose(h,d,tier,'equipped-mobile',effective?.stage?.skill?.name);
    }
   }
  }finally{q.setGame(initial);}
  // Known regressions: actual fallback labels and exact published skills.
  const check=(name,skill,kind,troop,expected,art,id='test')=>{
   const event={skill,kind,attacker:{id,name,troop,team:'p',slot:0},hits:[{target:{team:kind==='heal'?'p':'e',slot:1},kind,heal:kind==='heal'}]};
   const profile=a.actionProfile(event),master=r.chooseArt(event);
   if(profile!==expected||master!==art)regressions.push({skill,profile,master,expected,art,reason:'KNOWN_REGRESSION'});
  };
  check('Vu Độc','Phá Trận Tiên Phong · Vu Độc','physical','infantry','blade','slash');
  check('Hàn Trung','Phá Trận Tiên Phong · Hàn Trung','physical','infantry','blade','slash');
  check('Trương Vệ','Thủ Thành Quyết · Trương Vệ','physical','infantry','blade','slash');
  check('Chu Du','Đại Viêm Đế','magic','strategist','fire','fire','zhou');
  check('Chu Du','Binh Tiển','magic','strategist','strategy','bagua','zhou');
  check('Quan Vũ','Thiên Lý Đơn Kỵ','physical','cavalry','charge','slash','guan');
  check('Lưu Bị','Nhân Đức','heal','infantry','heal','lotus','liu');
  const same={team:'p',slot:2},enemy={team:'e',slot:2};
  const mixed={attacker:{team:'p',slot:0},skill:'Vô Song',kind:'tactic',hits:[{target:same,kind:'tactic'},{target:enemy,kind:'tactic'},{target:same,heal:true}]};
  const targets=a.targetRoles(mixed,mixed.hits);
  if(targets.length!==2||targets.some(x=>x.role!=='damage'))regressions.push({reason:'CROSS_TEAM_OR_MIXED_TARGET'});
  if(a.hitRole({heal:true})!=='heal'||a.statusFx('mobile-source-poison')!=='TX_zhongdu_BUFF'||a.statusFx('mobile-source-burn')!=='TX_zhuoshao_BUFF')regressions.push({reason:'HEAL_OR_SOURCE_STATUS'});
  const covered=new Set(rows.map(x=>x.id)),uncovered=ids.filter(x=>!covered.has(x.id)).map(x=>({id:x.id,name:x.name}));
  if(uncovered.length)regressions.push({reason:'HERO_WITH_NO_MAPPED_DESCRIPTOR',uncovered});
  const groups={};for(const x of rows){const key=x.origin+':'+x.profile;groups[key]=(groups[key]||0)+1;}
  return {heroes:ids.length,coveredHeroes:covered.size,sourceRecords:records.filter(x=>x.record).length,groups,rows,missing,regressions};
 }""")
 (OUT/'skill-vfx-matrix.json').write_text(json.dumps(result,ensure_ascii=False,indent=2))
 print('SKILL VFX MATRIX',json.dumps({'heroes':result['heroes'],'sourceRecords':result['sourceRecords'],'coveredHeroes':result['coveredHeroes'],'rows':len(result['rows']),'fallbackOrMissing':len(result['missing']),'regressions':len(result['regressions'])}),flush=True)
 assert result['heroes']==374 and result['coveredHeroes']==374 and result['sourceRecords']>0 and result['rows'] and not result['regressions'],result['regressions'][:20]

def audit_recorded_targets(page):
 result=page.evaluate("""()=>{
  const q=__P2_QA__,c=__NL_CONTENT_C_QA__,a=__NL_ART_D2_QA__,initial=structuredClone(q.getGame()),out=[];
  for(const name of ['Tử Sanh','Vô Song']){
   q.closeBattle('city');
   const probe=c.skillProbe(name);if(!probe){out.push({name,error:'NO_SOURCE_PROBE'});continue;}
   const g=structuredClone(initial),cleared={};
   for(let i=1;i<=400;i++)for(const npc of c.map('wiki-map-'+i)?.npcs||[])if(npc.id!==probe.npcId)cleared[npc.id]=true;
   g.nlContentC={...(g.nlContentC||{}),mobileCommanderLevel:1000,cleared};
   g.cleared=[...new Set([...(g.cleared||[]),1])];g.nlClassicA={...(g.nlClassicA||{}),orders:10};
   const lineup=(g.roster||[]).filter(id=>g.hero?.[id]).slice(0,3);
   for(const id of lineup)g.hero[id].troops=Math.max(30,g.hero[id].troops||0);
   g.slots=[...lineup,...Array(9-lineup.length).fill(null)];q.setGame(g);
   if(!c.startNpc(probe.npcId)){out.push({name,error:'NPC_START',npcId:probe.npcId});continue;}
   const b=q.debugBattle(),actor=b?.e.find(u=>u.hp>0&&(u.skill===name||u.nlCDescriptor?.tag===name));
   if(!actor){out.push({name,error:'MISSING_ACTOR',npcId:probe.npcId});continue;}
   b.next=Date.now()+999999;actor.morale=130;
   if(name==='Tử Sanh')actor.hp=Math.max(1,actor.maxHp-Math.min(1000,Math.floor(actor.maxHp/2)));
   c.perform(actor);
   const event=b.events.at(-1),cur=b.current;
   if(!event||!cur){out.push({name,error:'NO_NATIVE_EVENT'});continue;}
   const expected=new Map();
   for(const hit of event.hits||[]){
    const key=hit.team+':'+hit.slot,role=a.hitRole(hit),prev=expected.get(key);
    if(!prev||role==='damage'||role==='heal'&&prev==='support')expected.set(key,role);
   }
   const targets=a.targetRoles(cur),actual=new Map(targets.map(x=>[x.target.team+':'+x.target.slot,x.role]));
   const sameTargets=expected.size===actual.size&&[...expected].every(([key,role])=>actual.get(key)===role);
   const candidates=targets.filter(({target,role})=>name==='Tử Sanh'?role==='heal':role==='damage'&&target.team===actor.team&&target.slot!==actor.slot);
   const poses=candidates.map(({target,role})=>({team:target.team,slot:target.slot,role,...a.visual(target,cur.time+500)}));
   out.push({name,npcId:probe.npcId,skill:event.skill,actor:actor.id,eventMode:event.mode,sameTargets,
      expected:[...expected],actual:[...actual],poses,
      pass:sameTargets&&poses.length>0&&poses.every(v=>name==='Tử Sanh'?(!v.damage&&!['hit','disappear'].includes(v.action)):v.damage&&['hit','disappear'].includes(v.action))});
  }
  q.closeBattle('city');q.setGame(initial);return out;
 }""")
 (OUT/'recorded-target-regression.json').write_text(json.dumps(result,ensure_ascii=False,indent=2))
 assert len(result)==2 and all(row.get('pass') for row in result),result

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
  page.wait_for_function("__NL_ART_D2_QA__.castSheetReady()",timeout=15000)
  # One JS task: autonomous clocks cannot interleave the four read-only draws.
  capture=page.evaluate("""()=>{
    const q=__P2_QA__,b=q.debugBattle();
    const snapshot=()=>({save:structuredClone(q.getGame()),events:structuredClone(b.events),units:[...b.p,...b.e].map(u=>[u.id,u.hp,u.morale,structuredClone(u.effects)])});
    const before=snapshot();
    const frames=[70,270,590,1050].map(ms=>__NL_R51_QA__.captureAt(ms));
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
  layer=metrics.get('lastSkillLayer')
  assert layer and layer['key']==initial['skill'].split(' · ')[0].strip().lower(),(initial,layer)
  assert 0<=layer['tile']<583 and layer['index']==layer['tile']%121,layer
  (OUT/'skill-layer.json').write_text(json.dumps(layer,ensure_ascii=False,indent=2))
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
  page.close()
  audit_page=open_page(browser,width=1280)
  audit_skill_matrix(audit_page)
  audit_recorded_targets(audit_page)
  assert not errors,errors
  browser.close()
if __name__=='__main__':main()

