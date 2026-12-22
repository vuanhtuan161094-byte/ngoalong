// Run from repository root with @napi-rs/canvas and sharp. No source assets overwritten.
const fs=require('fs'),sharp=require('sharp'),{createCanvas,loadImage}=require('@napi-rs/canvas'),hash=b=>require('crypto').createHash('sha256').update(b).digest('hex');
const dir='assets/ngoalong/total_c10/',size=160,cols=11,capacity=121;
(async()=>{
const src=await Promise.all([dir+'CORE.webp',dir+'MYTH.webp','assets/ngoalong/total_c3/AURA.webp','assets/ngoalong/total_c8/SIG.webp'].map(x=>loadImage(x)));
const entries=Object.entries(JSON.parse(fs.readFileSync('data/ngoalong/skill_vfx_c9.json')).skills),seen=new Set();
for(let start=0;start<entries.length;start+=capacity){
const rows=Math.ceil(Math.min(capacity,entries.length-start)/cols),canvas=createCanvas(cols*size,rows*size),g=canvas.getContext('2d');
for(const [name,[id,m,path,spread]] of entries.slice(start,start+capacity)){
 const idx=id-start,bank=m<25?0:m<41?1:m===41?2:3,cell=m-[0,25,41,42][bank],n=[5,4,3,4][bank],w=src[bank].width/n;
 g.save();g.translate((idx%cols+.5)*size,(Math.floor(idx/cols)+.5)*size);
 const tint=['#a3eaff','#ff8753','#ffe4a2','#da98ff','#9cfaff','#ffc877','#66ffb0','#fa7763','#85cbff','#aabaff','#ff753b','#ffad54','#89eaff','#cbefff','#aaff44'][m]||['#ffdb84','#96eaff','#d4a3ff','#ff9988'][m%4];
 const count=spread+2,angle=(id%11)*.15;
 function corona(){
 g.save();g.rotate(angle);g.globalCompositeOperation='lighter';g.lineCap='round';
 for(let j=0;j<count;j++){
 g.rotate(Math.PI*2/count);let r=48+spread*2,arc=4/count;
 g.beginPath();switch(path){
 case 0:g.arc(0,0,r,0,arc);break;
 case 1:g.moveTo(30,-24);g.quadraticCurveTo(68,-17,60,24);g.lineTo(55,9);break;
 case 2:g.moveTo(29,0);g.lineTo(55,-6);g.lineTo(47,2);g.lineTo(69,0);break;
 case 3:g.moveTo(46,-18);g.lineTo(61,0);g.lineTo(46,18);break;
 case 4:g.moveTo(18,-20);g.bezierCurveTo(64,-40,74,16,32,43);break;
 case 5:g.moveTo(42,0);g.lineTo(56,-8);g.lineTo(68,0);g.lineTo(56,8);g.closePath();break;
 case 6:g.moveTo(21,0);g.quadraticCurveTo(69,-35,64,0);g.quadraticCurveTo(69,35,21,0);break;
 case 7:g.arc(0,0,54,-arc/2,arc/2);g.moveTo(58,0);g.lineTo(69,0);break;}
 for(let [width,opacity] of [[8,.08],[4,.19],[1.5,.8]]){g.strokeStyle=tint;g.lineWidth=width;g.globalAlpha=opacity;g.stroke()}
 for(let k=0;k<3;k++){g.globalAlpha=.92-k*.23;g.fillStyle=k?tint:'#fffdea';g.beginPath();g.ellipse(60-k*4,9+k*6,2.8-k*.6,1.2,0,0,Math.PI*2);g.fill()}
 }g.restore()}
 corona();g.drawImage(src[bank],cell%n*w,Math.floor(cell/n)*w,w,w,-65,-65,130,130);g.restore()
}
const path=dir+'V'+start/capacity+'.webp';
await sharp(canvas.toBuffer('image/png')).webp({quality:91,alphaQuality:97}).toFile(path);
const d=await sharp(path).ensureAlpha().raw().toBuffer();
for(let t=0;t<rows*cols;t++){
 let bytes=Buffer.alloc(size*size*4),pixels=0;
 for(let y=0;y<size;y++){const off=((Math.floor(t/cols)*size+y)*cols*size+t%cols*size)*4;d.copy(bytes,y*size*4,off,off+size*4);for(let x=0;x<size;x++)if(d[off+4*x+3]>20){pixels++;if(x<3||y<3||x>=157||y>=157)throw Error('edge '+(t+start))}}
 let digest=hash(bytes);if(pixels<500||seen.has(digest))throw Error('empty or duplicate '+(t+start));seen.add(digest)
}console.log(path,seen.size,fs.statSync(path).size)
}
if(seen.size!==583)throw Error('coverage')
})()
