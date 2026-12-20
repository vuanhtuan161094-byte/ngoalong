// Offline renderer fixture. Run at repo root with @napi-rs/canvas installed.
const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict'),{createHash}=require('crypto'),{createCanvas,loadImage}=require('@napi-rs/canvas');
const read=p=>JSON.parse(fs.readFileSync(p,'utf8'));
(async()=>{
 const code=fs.readFileSync('tools/nl_art_d2.js','utf8');
 const part=(a,b)=>code.slice(code.indexOf(a),code.indexOf(b,code.indexOf(a)+1));
 const registry=read('data/ngoalong/skill_vfx_c9.json'),rows=read(registry.source).routes;
 const art6={skills:registry.skills,fx:{}},images={},metrics={},game={heroDevelopment:{heroes:{}},nlClassicAdvanced:{growth:{}}},battle={replay:false};
 for(const [key,s] of Object.entries(read('data/ngoalong/total_c10_bindings.json').sheets)){
  if(!/^V\d$/.test(key))continue;
  images['skill_'+key]=await loadImage(fs.readFileSync(s.path));
  art6.fx[key]={frames:s.rows*s.columns,cols:s.columns,cell:s.cell};
 }
 const draw=vm.runInNewContext(part('const vfxKey=','const c6Fx=')+part('function atlasCel','const p41=')+part('function spriteTiming','function effects(')+';drawSkillLayer',
 {game,battle,metrics,art6,window:{__P2_ENABLE_QA__:true},atlasImage:id=>images[id],ready:im=>!!im,clamp:(x,l,h)=>Math.max(l,Math.min(x,h))});
 const ctx=createCanvas(224,224).getContext('2d'),pos={x:112,y:150},seen=new Set(),ranks=new Set(),stages=new Set(),at=[105,316,570,740];
 let draws=0;
 function render(ev,phase,k){
  ctx.clearRect(0,0,224,224);
  assert(draw(ctx,{actor:phase<2,hit:phase>=2,elapsed:at[phase],ev},phase,pos,k,false),ev.skill);
  const bytes=ctx.getImageData(0,0,224,224).data;
  assert(bytes.some((v,i)=>i%4===3&&v>20),ev.skill);
  return createHash('sha256').update(bytes).digest('hex');
 }
 for(const [id,tier,origin,declared,skill,profile] of rows){
  const q=Number.isInteger(tier)?tier:0,stage=tier==='ORANGE'?2:tier==='GOLD'?3:0;
  game.heroDevelopment.heroes[id]={awakening:{orange:stage===2,gold:stage===3}};
  const ev={attacker:{id,team:'p',nlMobileHero:{quality:q}},skill},before=JSON.stringify(ev);
  for(let phase=0;phase<4;phase++){render(ev,phase,profile==='morale'?'support':profile);draws++}
  const actual=metrics.lastSkillLayer;
  assert.equal(actual.q,q);assert.equal(actual.stage,stage);
  assert.equal(JSON.stringify(ev),before);seen.add(actual.tile);ranks.add(q);stages.add(stage);
 }
 assert.equal(seen.size,583);assert.equal(draws,11024);
 const attacker={team:'p',id:'sun',nlMobileHero:{quality:1}},skill='Lôi Tiễn',variants=new Set();
 game.heroDevelopment.heroes.sun={awakening:{}};
 for(let q of [1,2,3,5,6,7,8]){
  attacker.nlMobileHero.quality=q;variants.add(render({attacker,skill},2,'physical'));
 }
 game.nlClassicAdvanced.growth.sun={awakened:true};
 for(let a of [{},{orange:true},{gold:true}]){
  game.heroDevelopment.heroes.sun.awakening=a;variants.add(render({attacker,skill},2,'physical'));
 }
 assert.equal(variants.size,10);
 battle.replay=true;render({attacker,skill},2,'physical');assert.equal(metrics.lastSkillLayer.stage,0);
 for(const v of [{hit:false},{hit:true,elapsed:890},{hit:true,elapsed:590,ev:{attacker,skill:'unknown'}}])
  assert(!draw(ctx,{ev:{attacker,skill},...v},2,pos,'physical',true));
 console.log({draws,tiles:seen.size,ranks:[...ranks],stages:[...stages],variants:variants.size});
})();
