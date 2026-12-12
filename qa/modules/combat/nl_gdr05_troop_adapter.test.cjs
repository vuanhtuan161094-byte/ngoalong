'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const src=fs.readFileSync(path.resolve(__dirname,'../../../tools/nl_content_c_runtime.js'),'utf8');
const begin=src.indexOf('function gdrRearDepth('),end=src.indexOf('// === END WIKI-TROOP-DESCRIPTION-ADAPTER ===',begin);
assert.ok(begin>=0&&end>begin,'native troop adapter slice present');
// These are narrowly scoped adapter contracts, not full P2/browser combat acceptance.
function fixture(team,id,desc,opponents){
 const other=team==='p'?'e':'p',status=[],debuff=[];
 const unit=(slot,hp=100,morale=40)=>({slot,hp,maxHp:100,morale,team:other,name:'enemy'+slot});
 const actor={id:'actor',name:'actor',slot:2,hp:100,maxHp:100,morale:65,team};
 const ally={id:'ally',slot:4,hp:100,morale:40,team};
 const deadAlly={id:'dead',slot:7,hp:0,morale:40,team};
 const enemies=opponents.map(x=>unit(x[0],x[1]));
 const battle={[team]:[actor,ally,deadAlly],[other]:enemies,mode:'campaign',replay:false};
 const ctx={battle,mobileTextKey:v=>String(v||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/đ/g,'d'),
   mobileSingleHit:(a,u,kind,mult)=>{u.hp-=10;u.morale+=25;return {team:u.team,slot:u.slot,kind,amount:10,mult};},
   p2Morale:(u,n)=>{u.morale=Math.min(130,u.morale+n);},p2Snapshot:()=>({}),
   applyMobileSourceStatus:(u,v)=>{status.push({slot:u.slot,team:u.team,...v});return true;},
   wikiTimed:(u,key,turns,values,polarity)=>{debuff.push({slot:u.slot,key,turns,values,polarity});return true;},
   MOBILE_SOURCE_MORALE_IMMUNITY:'morale-guard'};
 vm.createContext(ctx);vm.runInContext(src.slice(begin,end),ctx);
 actor.nlMobileTroop={name:'source'+id,plan:ctx.wikiTroopPlan({desc,type:1},id)};
 return {ctx,actor,ally,deadAlly,enemies,status,debuff,other,
   event:slot=>({actor:actor.name,mode:'normal',description:'normal',hits:[{team:other,slot,amount:100}]})};
}
test('GDR rear adapter keeps original depth after primary dies on either team',()=>{
 for(const team of ['p','e']){
   const f=fixture(team,'84','Tấn công quân hậu phương',[[0,0],[3,100],[1,100],[4,100],[8,100]]);
   assert.equal(f.ctx.gdrRearPrimary(f.enemies).slot,3);
   assert.equal(f.ctx.gdrRearPrimary(f.enemies.filter(x=>x.slot!==3)).slot,1);
   assert.equal(f.ctx.gdrRearPrimary([]),null);
   const event=f.event(0);
   assert.equal(f.ctx.wikiTroopAction(f.actor,event,40),true);
   assert.deepEqual(event.hits.map(h=>h.slot),[0,3]);
   assert.equal(f.enemies.find(u=>u.slot===1).hp,100);
 }
});
test('GDR source overrides use one native normal owner; correct axis, support and immunity',()=>{
 const a=fixture('p','182','Tấn công 2 lần, tấn công thường giảm phòng thủ thường của mục tiêu.',[[2,80]]);
 a.ctx.wikiTroopAction(a.actor,a.event(2),40);
 assert.equal(a.actor.nlMobileTroop.plan.defDown,'def');
 assert.equal(JSON.stringify(a.debuff[0].values),'{"wiki-def":-0.15}');
 const b=fixture('p','281','Lực mạnh, tấn công tăng 50 sĩ khí và sĩ khí không giảm 2 lượt, địch không tăng sĩ khí.',[[2,80]]);
 assert.equal(b.actor.nlMobileTroop.plan.noMorale,true);
 b.ctx.wikiTroopAction(b.actor,b.event(2),40);
 assert.equal(b.actor.morale,90);assert.equal(b.status[0].kind,'morale-guard');assert.equal(b.status[0].turns,2);
 const c=fixture('e','298','Pháp Phòng cao, tấn công +15 sĩ khí cho đồng đội và không tăng sĩ khí mục tiêu.',[[2,80]]);
 assert.equal(c.actor.nlMobileTroop.plan.noMorale,true);
 c.ctx.wikiTroopAction(c.actor,c.event(2),40);
 assert.equal(c.ally.morale,55);assert.equal(c.deadAlly.morale,40);assert.equal(c.actor.morale,65);
 const untouched=fixture('p','307','Mỗi lượt tăng cho phe ta 30 sĩ khí, bản thân tăng 35 sĩ khí.',[[2,80]]);
 assert.equal(untouched.actor.nlMobileTroop.plan.teamMorale,0);
});
