// Run at repository root. Lossless WebP panels with fixed-size ornamental corners.
// Draw centre and borders with nine-slicing. All typography stays native.
const {createCanvas,loadImage}=require('@napi-rs/canvas'),fs=require('fs'),sharp=require('sharp'),hash=x=>require('crypto').createHash('sha256').update(x).digest('hex');
(async()=>{
const art=await loadImage('assets/ngoalong/total_c18/FLAIR.webp'),dir='assets/ngoalong/total_c20/',sheets={};
for(const [sheet,names,w,h,cols,cut] of [
 ['Windows','dialog roster equipment details reward combatReport mission mapLegend shop skillInfo confirmation warning',480,288,4,72],
 ['Tabs','primaryIdle primaryHover primarySelected primaryDisabled subIdle subHover subSelected subDisabled pageIdle pageHover pageSelected pageDisabled',360,112,4,44],
 ['Widgets','searchInput textInput focusedInput invalidInput dropdown dropdownOpen notification successToast warningToast emptySlot pendingSlot selectedSlot',360,128,4,42]
]){
const canvas=createCanvas(w*cols,h*3),g=canvas.getContext('2d'),path=dir+sheet+'.webp',cells=[];
const ornament=(i,x,y,s)=>g.drawImage(art,i%4*256,Math.floor(i/4)*256,256,256,x-s/2,y-s/2,s,s);
for(const [index,key] of names.split(' ').entries()){
 const selected=/Selected|selected|focused|success|reward|Open/.test(key),dim=/Disabled|pending/.test(key),danger=/warning|invalid|combatReport/.test(key),hover=/Hover/.test(key),panel=sheet==='Windows',tab=sheet==='Tabs';
 const gold=dim?'#736c62':selected?'#fff1a0':hover?'#ffe384':'#d29f58',tone=dim?'#514e51':danger?'#902b32':selected?'#a7442e':hover?'#9e5035':['#304558','#273647','#274d50','#4f343e'][panel?index%4:Math.floor(index/4)];
 const x=index%4*w,y=Math.floor(index/4)*h;
 g.save();g.translate(x,y);g.beginPath();g.roundRect(5,5,w-10,h-10,tab?17:10);g.clip();
 let grad=g.createLinearGradient(0,4,0,h-4);grad.addColorStop(0,tone);grad.addColorStop(.22,panel?'#192632':tone);grad.addColorStop(.82,panel?'#0d1723':'#191926');grad.addColorStop(1,'#090f18');g.fillStyle=grad;g.fillRect(0,0,w,h);
 const inset=(v,c,l)=>{g.strokeStyle=c;g.lineWidth=l;g.beginPath();g.roundRect(v,v,w-v*2,h-v*2,tab?13:7);g.stroke()};
 inset(7,'#542e1b',5);inset(9,gold,2.4);inset(13,'#75492f',1.5);inset(16,gold+'77',1);
 if(panel){
  for(let a of [1,-1])for(let b of [1,-1]){g.save();g.translate(a<0?w:0,b<0?h:0);g.scale(a,b);ornament(0,41,41,58);g.restore()}
  g.globalAlpha=.21;g.fillStyle=gold;g.fillRect(62,47,w-124,1.4);g.globalAlpha=1;
  ornament([2,1,4,9,12,15,8,10,11,3,13,5][index],w/2,31,41);
 }else{
  let tag=tab?[2,1,12][Math.floor(index/4)]:[11,1,12,9,8,10,9,13,15,1,14,12][index];
  g.globalAlpha=dim?.42:.95;ornament(tag,28,h/2,27);
  if(tab)ornament(tag,w-28,h/2,27);
  if(selected||hover){g.strokeStyle=gold;g.lineWidth=selected?4:2;g.beginPath();g.moveTo(42,h-13);g.lineTo(w-42,h-13);g.stroke()}
 }
 g.restore();
 cells.push({key,index,rect:[x+4,y+4,w-8,h-8],slice:panel?[cut,cut,cut,cut]:[cut,cut,cut,cut],mode:panel?'fixed-header center-stretch':'nine-slice'})
}
await sharp(canvas.toBuffer('image/png')).webp({lossless:true}).toFile(path);
let seen=new Set();for(let c of cells){let [left,top,width,height]=c.rect;let raw=await sharp(path).extract({left,top,width,height}).raw().toBuffer();let sha=hash(raw);if(seen.has(sha))throw Error('duplicate '+c.key);seen.add(sha);c.rgbaSha256=sha}
sheets[sheet]={path,columns:cols,rows:3,cell:w,height:h,cells};console.log(sheet,cells.length)
}
fs.writeFileSync('data/ngoalong/total_c20_bindings.json',JSON.stringify({schema:1,order:'zero-based',sheets},null,2)+'\n')
})()
