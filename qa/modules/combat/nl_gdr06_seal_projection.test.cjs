'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const source=fs.readFileSync(path.resolve(__dirname,'../../../tools/nl_content_c_runtime.js'),'utf8');
const data=require('../../../data/ngoalong/modules/seals/mobile_seal_v2.json');
function fixture(){
 const pick=(a,b)=>{const i=source.indexOf(a),j=source.indexOf(b,i);assert.ok(i>=0&&j>i);return source.slice(i,j);};
 const code=pick('const SEAL_DATA=NL_CONTENT_C.mobileSeals;','function migrateMobileSeals(s)')+
   pick('const sealLevel=(s,id)=>','function sealActivationCost(rank)')+
   pick('function sealStatsForRuntime(','function legacySealStats(){');
 const formations=Object.fromEntries(data.seals.filter(r=>r.linkedFormation&&!['1017','1024','1025'].includes(r.id)).map((r,i)=>['f'+i,{name:r.linkedFormation}]));
 const game={formation:'f0'},s={mobileSealLevels:{'1001':50,'1004':120,'1016':23},mobileSealActivations:{'1001':12,'1004':9,'1016':5}};
 const api=new Function('NL_CONTENT_C','FORMATIONS','game','nat','clamp','esc',code+';return {gdrSealProjection,gdrSealComparators,gdrSealCompareMarkup,sealStatsForRuntime};')({mobileSeals:data},formations,game,x=>Number.isSafeInteger(x)&&x>=0?x:0,(v,l,h)=>Math.min(h,Math.max(l,v)),x=>String(x));
 return {api,formations,game,s};
}
test('GDR06 same-formation seal preview uses actual levels and rank, no writes or illegal linked IDs',()=>{
 const {api,formations,s,game}=fixture(),before=JSON.stringify({s,game});
 for(const {name} of Object.values(formations)){
  const c=api.gdrSealComparators(s,name);assert.equal(c.current.entries.length,16);assert.equal(c.candidates.length,5);
  for(const {projection:p} of c.candidates){
   assert.ok([4,10].includes(p.entries.length));assert.equal(p.entries.filter(e=>e.linked).length,1);
   assert.ok(p.entries.every(e=>(!e.linked||e.linked===name)&&e.level===(s.mobileSealLevels[e.id]||1)&&e.rank===(s.mobileSealActivations[e.id]||0)));
  }
 }
 assert.equal(api.gdrSealProjection(s,['1001','1001'],'Ngư Lân Trận'),null);
 assert.equal(api.gdrSealProjection(s,['1016'],'Phong Thỉ Trận'),null);
 assert.equal(api.gdrSealProjection(s,['1024'],'Huyền Tương Trận'),null);
 assert.equal(api.gdrSealProjection(s,['unknown'],'Ngư Lân Trận'),null);
 assert.equal(api.gdrSealComparators(s,'Huyền Vũ Trận').current.entries.length,15);
 assert.match(api.gdrSealCompareMarkup(s),/data-gdr06-seal-preview="1"/);
 assert.equal(JSON.stringify({s,game}),before);
});
test('GDR06 level-one seal-layer baseline exact and candidate cost-free projection',()=>{
 const {api}=fixture(),s={mobileSealLevels:{},mobileSealActivations:{}},c=api.gdrSealComparators(s,'Ngư Lân Trận');
 const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-9,[a,b]);
 for(const k of ['atk','catk','matk'])near(c.current.pct[k],.14);
 near(c.current.pct.def,.19);near(c.current.pct.tdef,.04);near(c.current.pct.mdef,.04);
 near(c.current.flat.atk,.595);near(c.current.healingMultiplier,1.23);near(c.current.troopCapacity,1.68);near(c.current.hpBonus,1.68*.82);
 const physical=c.candidates[0].projection;near(physical.pct.atk,.14);near(physical.pct.catk,.04);near(physical.pct.matk,.04);
 near(physical.flat.atk,.595);near(physical.healingMultiplier,1);near(physical.troopCapacity,0);
});
