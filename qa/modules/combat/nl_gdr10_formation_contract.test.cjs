'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'../../..');
const src=fs.readFileSync(path.join(root,'tools/nl_classic_web_b4.js'),'utf8');
const alpha=require(path.join(root,'data/ngoalong/alpha_content.json')),data=require(path.join(root,'data/ngoalong/modules/troops/classic_web55_v1.json'));
test('GDR10 B4 renders actual native P3 geometry and selects the same preset through native owner',()=>{
 const native=alpha.formations.families.flatMap(f=>alpha.formations.plans.map(p=>({id:f.id+'-'+p.key,formation:f.id,title:f.name+' · '+p.name,slots:[...p.slots]})));
 const formations=Object.fromEntries(alpha.formations.families.map(f=>[f.id,{name:f.name,desc:f.description,...f.combatModifiers}]));
 for(const f of data.formations){if(formations[f.id])continue;formations[f.id]={name:f.name,desc:f.role,...f.modifiers};native.push({id:f.id+'-van',formation:f.id,title:f.name,slots:[...f.slots]});}
 assert.equal(native.length,29);assert.equal(Object.keys(formations).length,11);
 const code=src.slice(src.indexOf('// === GDR10 NATIVE FORMATION PLANS ==='),src.indexOf('const nlwB4PriorFormation=renderFormation;'));
 const game={formation:'spear',p3PresetId:'spear-van',slots:['a',null,'b',null,null,'c',null,'d','e'],buildings:{academy:3},nlContentC:{}},before=JSON.stringify(game),applied=[];
 const make=new Function('P3_PRESETS','FORMATIONS','NLW_B4','game','HEROES','esc','fmt','render','p3AssignPreset','battle','gdr08ActiveSeals',code+';return {gdr10ResolvePlan,gdr10SelectPlan,gdr10ApplyPlan,gdr10ProgressionPreview,gdr10FormationCard,nlwB4FormationPanel};');
 const api=make(native,formations,data,game,{},String,String,()=>{},id=>{applied.push(id);return true;},null,()=>[]);
 for(const f of data.formations){
  const p=api.gdr10ResolvePlan(f.id,null,null),card=api.gdr10FormationCard(f.id,f),grid=card.match(/<div class="nlw-mini-grid".*?<\/div>/)[0];
  const filled=[...grid.matchAll(/<span class="([^"]*)"/g)].flatMap((m,i)=>m[1]==='filled'?[i]:[]);
  assert.equal(p.id,f.id+'-van');assert.deepEqual(filled,[...p.slots].sort((a,b)=>a-b));assert.ok(card.includes('data-gdr10-preset="'+p.id+'"'));
 }
 for(const p of native){const preview=api.gdr10ProgressionPreview(p);assert.deepEqual(preview.rows.map(r=>r.slots),[2,3,4,5].map(k=>p.slots.slice(0,k)));assert.deepEqual(preview.rows.map(r=>[r.silver,r.merit,r.academy]),[[0,0,1],[2200,70,1],[29700,490,3],[211200,1890,5]]);}
 assert.equal(api.gdr10SelectPlan('spear','spear-thu'),true);assert.equal(api.gdr10ApplyPlan('spear'),true);assert.equal(applied.at(-1),'spear-thu');
 assert.equal(api.gdr10SelectPlan('spear','fish-thu'),false);assert.equal(JSON.stringify(game),before);
 assert.match(api.nlwB4FormationPanel(),/data-gdr10-formation-progression/);assert.match(api.nlwB4FormationPanel(),/data-gdr10-legacy-family="turtle"/);
 const busy=make(native,formations,data,game,{},String,String,()=>{},()=>{throw Error('battle write');},{},()=>[]);
 assert.equal(busy.gdr10SelectPlan('fish','fish-thu'),false);assert.equal(busy.gdr10ApplyPlan('fish'),false);
});
