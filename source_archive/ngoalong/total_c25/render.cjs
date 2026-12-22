// Run from root with @napi-rs/canvas and sharp. Art only.
const fs=require('fs'),{createCanvas,loadImage}=require('@napi-rs/canvas'),sharp=require('sharp'),crypto=require('crypto');
const read=x=>JSON.parse(fs.readFileSync(x)),norm=x=>x.split(' · ')[0].trim().normalize('NFC').toLowerCase();
function halo(g,tier,path,spread){
 if(tier==='PURPLE'){g.save();g.rotate(.24);for(let i=0;i<3;i++){g.rotate(Math.PI*2/3);g.beginPath();g.moveTo(39,0);g.bezierCurveTo(62,-38,80,-12,81,0);g.quadraticCurveTo(67,23,39,0);g.lineWidth=3;g.strokeStyle='#e9adff';g.stroke()}g.restore();return}const gold=tier==='GOLD',orange=tier==='ORANGE',q=gold?10:orange?9:tier;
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
const tiers=[1,2,3,5,6,7,8,'PURPLE','ORANGE','GOLD'],sheets={},seen=new Set(),size=192,frames=12;
for(const [k,tier] of tiers.entries()){
 const canvas=createCanvas(size*frames,size),g=canvas.getContext('2d');
 for(let i=0;i<frames;i++){
 const t=(i+.5)/frames,s=Math.sin(Math.PI*t),spin=k%2?1:-1;
 g.save();g.translate(size*i+96,96);g.globalAlpha=.28+.72*s;
 g.rotate(spin*(t-.5)*Math.PI*(.38+k*.049));let z=.71+.28*Math.sin(t*2.6);g.scale(z,z);
 const color=k===7?'#d699ff':k>7?'#ffcc65':'#beeaff';
 g.lineCap='round';g.lineWidth=1.3;g.strokeStyle=color;g.fillStyle='#fff2ca';
 for(let j=0;j<k+3;j++){
 g.rotate(2*Math.PI/(k+3));let d=21+60*((t+j*.27)%1);
 g.beginPath();g.moveTo(d,0);g.quadraticCurveTo(d-4,-3,d-11,-5);g.stroke();g.beginPath();g.arc(d,0,1.2+s,0,Math.PI*2);g.fill();
 }
 halo(g,tier,k,2);g.restore()
 }
 const path='assets/ngoalong/total_c25/Stage'+tier+'.webp';
 await sharp(canvas.toBuffer('image/png')).webp({quality:96,alphaQuality:100}).toFile(path);
 const raw=await sharp(path).ensureAlpha().raw().toBuffer(),cells=[];
 for(let i=0;i<frames;i++){
 const h=crypto.createHash('sha256');let count=0;
 for(let y=0;y<size;y++){let a=(y*frames+i)*size*4;h.update(raw.subarray(a,a+size*4));for(let x=0;x<size;x++)if(raw[a+x*4+3]>30){count++;if(Math.min(x,y,size-1-x,size-1-y)<3)throw Error('edge')}}
 let sha256=h.digest('hex');if(count<120||seen.has(sha256))throw Error('blank or duplicate');seen.add(sha256);cells.push({index:i,sha256})
 }
 sheets[tier]={path,columns:frames,rows:1,cell:size,cells}
}
console.log(seen.size);fs.writeFileSync('data/ngoalong/total_c25_bindings.json',JSON.stringify({schema:1,order:'left to right, normalized time, alpha blend centered on C10. Select only recorded rank and awakening; no timing changes. C23 stills are separate previews.',sheets},null,2)+'\n')
})()
