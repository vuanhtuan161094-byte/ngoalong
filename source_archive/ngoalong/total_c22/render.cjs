// Run from root with @napi-rs/canvas and sharp. Art only.
const fs=require('fs'),{createCanvas,loadImage}=require('@napi-rs/canvas'),sharp=require('sharp'),crypto=require('crypto');
const read=x=>JSON.parse(fs.readFileSync(x)),norm=x=>x.split(' · ')[0].trim().normalize('NFC').toLowerCase();
const locked=new Set([...Object.keys(read('assets/ngoalong/asset_factory/r3/skill-art-runtime.json').art),...read('assets/ngoalong/asset_factory/r4/reviewed-bindings.json').bindings.filter(x=>x.kind==='heroSkill').map(x=>x.key)].map(norm));
const skills=read('data/ngoalong/skill_vfx_c9.json').skills;
const list=Object.entries(skills).filter(([key])=>!locked.has(key));
if(list.length!==429)throw Error('icon catalogue drift');
const n=22,size=128,cols=11,rows=13,dir='assets/ngoalong/total_c'+n+'/',sheets={},seen=new Set();
const palette=['#4d88bd','#aa3b2e','#976430','#693aad','#357f78','#284b91'];
(async()=>{
const src=await Promise.all([0,1,2,3,4].map(i=>loadImage('assets/ngoalong/total_c10/V'+i+'.webp')));
for(let start=0;start<list.length;start+=cols*rows){
 const group=list.slice(start,start+cols*rows),height=Math.ceil(group.length/cols),c=createCanvas(size*cols,size*height),g=c.getContext('2d'),cells=[];
 for(let [index,[key,[tile,motif,path,spread]]] of group.entries()){
 let x=index%cols*size,y=Math.floor(index/cols)*size;
 g.save();g.translate(x+size/2,y+size/2);
 let shade=g.createRadialGradient(0,-6,5,0,0,63);
 shade.addColorStop(0,palette[motif%6]);shade.addColorStop(.88,'#0c1526');shade.addColorStop(1,'#040914');
 g.beginPath();g.roundRect(-59,-59,118,118,17);g.fillStyle=shade;g.fill();g.clip();
 g.strokeStyle='#efc576';g.lineWidth=4;g.stroke();
 const cell=tile%121;
 g.drawImage(src[Math.floor(tile/121)],cell%11*160,Math.floor(cell/11)*160,160,160,-62,-62,124,124);
 for(let i=0;i<4;i++){g.rotate(Math.PI/2);g.beginPath();g.moveTo(32,54);g.lineTo(53,53);g.lineTo(54,32);g.lineTo(48,48);g.fillStyle='#ffda8b';g.fill()}
 g.restore();cells.push({key,index,tile})
 }
 const name='Skill'+start/(cols*rows),path=dir+name+'.webp';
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
