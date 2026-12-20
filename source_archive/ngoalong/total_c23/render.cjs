// Run from root with @napi-rs/canvas and sharp. Art only.
const fs=require('fs'),{createCanvas,loadImage}=require('@napi-rs/canvas'),sharp=require('sharp'),crypto=require('crypto');
const read=x=>JSON.parse(fs.readFileSync(x)),norm=x=>x.split(' · ')[0].trim().normalize('NFC').toLowerCase();
const skills=read('data/ngoalong/skill_vfx_c9.json').skills;
const routes=read('docs/art/NL_C8_audit.json').routes,targets=new Map();
for(const [id,tier,origin,declared,skill] of routes){
 if(tier==='base')continue;
 const name=norm(skill),key=tier+'|'+name;
 if(!targets.has(key))targets.set(key,{name,tier,heroes:new Set()});
 targets.get(key).heroes.add(id)
}
const list=[...targets.values()].map(r=>[r.tier+'|'+r.name,skills[r.name],r]);
if(list.length!==665)throw Error('C8 tier coverage drift');
const n=23,size=192,cols=10,rows=10,dir='assets/ngoalong/total_c'+n+'/',sheets={},seen=new Set();
function halo(g,tier,path,spread){
 const gold=tier==='GOLD',orange=tier==='ORANGE',q=gold?10:orange?9:tier;
 const hue=['','#fbc885','#9ce6f6','#91ead3','','#ba95ff','#f3aa52','#ff7c68','#ffdd8e','#ff963d','#ffdf77'][q];
 const count=[0,1,2,3,0,5,3,7,8,2,6][q];
 g.save();g.lineJoin='round';g.scale(.97,.97);g.rotate((path%4-1.5)*.075);g.globalCompositeOperation='lighter';
 for(let i=0;i<count;i++){
  g.rotate(2*Math.PI/count);g.beginPath();
  switch(q){
  case 1:g.arc(0,0,73,.22,2.93);g.moveTo(0,67);g.lineTo(-9,75);g.lineTo(0,82);g.lineTo(9,75);g.closePath();break;
  case 2:g.moveTo(53,40);g.quadraticCurveTo(87,17,67,-42);g.lineTo(63,-16);g.quadraticCurveTo(75,1,53,40);break;
  case 3:g.arc(0,0,68,-.6,.77);g.lineTo(47,32);g.moveTo(61,0);g.lineTo(81,-7);g.lineTo(74,4);g.closePath();break;
  case 5:g.moveTo(48,-24);g.quadraticCurveTo(82,-2,77,0);g.quadraticCurveTo(82,2,48,24);g.lineTo(62,0);g.closePath();break;
  case 6:g.moveTo(22,54);g.bezierCurveTo(39,73,78,28,75,-30);g.lineTo(64,-14);g.quadraticCurveTo(63,32,22,54);g.moveTo(41,-56);g.lineTo(71,-18);break;
  case 7:g.moveTo(60,-22);g.lineTo(65,-4);g.lineTo(81,0);g.lineTo(65,4);g.lineTo(60,22);break;
  case 8:g.arc(0,0,71,-.28,.28);g.moveTo(67,-4);g.lineTo(83,0);g.lineTo(67,4);g.lineTo(57,0);g.closePath();break;
  case 9:for(let j=0;j<4;j++){g.moveTo(38,30);g.quadraticCurveTo(62+j*4,24-j*8,54+j*9,-58+j*15);g.quadraticCurveTo(60,-10,38,30)}break;
  case 10:g.moveTo(39,0);g.bezierCurveTo(66,-30,76,-6,82,0);g.bezierCurveTo(76,6,66,30,39,0);g.moveTo(54,0);g.lineTo(78,0);g.arc(0,0,66,0,.55);break;
  default:throw Error('unknown tier')
  }
  for(const [w,a] of [[8,.13],[4,.38],[1.45,.93]]){g.strokeStyle=hue;g.globalAlpha=a;g.lineWidth=w;g.stroke()}
  g.fillStyle='#fffadd';g.globalAlpha=.92;
  for(let j=0;j<2+spread;j++){const a=.21+j*.14;g.beginPath();g.arc((81-j)*Math.cos(a),(81-j)*Math.sin(a),j===0?2.4:1.2,0,Math.PI*2);g.fill()}
 }
 g.restore()
}
(async()=>{
const src=await Promise.all([0,1,2,3,4].map(i=>loadImage('assets/ngoalong/total_c10/V'+i+'.webp')));
for(let start=0;start<list.length;start+=cols*rows){
 const group=list.slice(start,start+cols*rows),height=Math.ceil(group.length/cols),c=createCanvas(size*cols,size*height),g=c.getContext('2d'),cells=[];
 for(let [index,[key,[tile,motif,path,spread],route]] of group.entries()){
 let x=index%cols*size,y=Math.floor(index/cols)*size;
 g.save();g.translate(x+size/2,y+size/2);
 const cell=tile%121;
 g.drawImage(src[Math.floor(tile/121)],cell%11*160,Math.floor(cell/11)*160,160,160,-79,-79,158,158);
 halo(g,route.tier,path,spread);
 g.restore();cells.push({key,index,tile,heroes:[...route.heroes]})
 }
 const name='Evolution'+start/(cols*rows),path=dir+name+'.webp';
 await sharp(c.toBuffer('image/png')).webp({quality:95,alphaQuality:100}).toFile(path);
 const {data,info}=await sharp(path).ensureAlpha().raw().toBuffer({resolveWithObject:true});
 for(const cell of cells){
 let x=cell.index%cols*size,y=Math.floor(cell.index/cols)*size,h=crypto.createHash('sha256'),count=0;
 for(let r=0;r<size;r++){let off=((y+r)*info.width+x)*4;h.update(data.subarray(off,off+4*size));for(let j=0;j<size;j++)if(data[off+4*j+3]>24){count++;if(Math.min(r,j,size-1-r,size-1-j)<2)throw Error('edge '+cell.key)}}
 cell.sha256=h.digest('hex');if(count<240||seen.has(cell.sha256))throw Error('duplicate/blank '+cell.key);seen.add(cell.sha256)
 }
 sheets[name]={path,columns:cols,rows:height,cell:size,cells};console.log(name,seen.size)
}
fs.writeFileSync('data/ngoalong/total_c'+n+'_bindings.json',JSON.stringify({schema:1,order:'zero based row-major',sheets},null,2)+'\n')
})()
