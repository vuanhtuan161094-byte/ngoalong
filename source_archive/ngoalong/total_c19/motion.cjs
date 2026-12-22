// From the project root, run with @napi-rs/canvas and sharp.
// Use admitted masters via alpha-safe WebP crops; every clip has its own motion.
const {createCanvas,loadImage}=require('@napi-rs/canvas'),fs=require('fs'),sharp=require('sharp'),hash=b=>require('crypto').createHash('sha256').update(b).digest('hex');
const names=['10/CORE','10/MYTH','3/AURA','2/STATE','16/STATE2','18/ELEMENT'];
const keys='00 07 02 14 01 05 06 0k 5f 50 11 51 52 27 53 0c 08 54 55 56 57 58 17 59 0l 5a 0k 0j 4b 38 0a 4a 30 31 20 21 25 24 5b 5c 0f 5d 5e 22'.split(' ');
const jobs=JSON.parse(fs.readFileSync('docs/art/total-c1/vfx-review.json')).filter(x=>x.status==='REUSE_REVIEW');
const root='assets/ngoalong/total_c19/',seen=new Set(),clips=[];
(async()=>{
 const sheets=await Promise.all(names.map(x=>loadImage('assets/ngoalong/total_c'+x+'.webp')));
 for(let page=0;page<4;page++){
 let canvas=createCanvas(1920,1760),g=canvas.getContext('2d'),file=root+'Motion'+page+'.webp';
 for(let j=0;j<11;j++){
 const i=page*11+j,{id,name}=jobs[i],bank=+keys[i][0],idx=parseInt(keys[i][1],36),s=sheets[bank],cols=[5,4,3,4,4,4][bank],w=s.width/cols;
 clips.push({id,name,file,firstFrame:12*j,frames:12,source:names[bank],index:idx});
 const flight=/^(A03|A07|A11|B01|B02|B05|B06|D13|D15)$/.test(id),rise=/^(C01|C05|B04|B08|C11|D02)$/.test(id),fall=/^(B03|B09|C06|D05|D06|D07|D08|D12)$/.test(id),spin=/^(B10|B12|B16|C13|C14|D09)$/.test(id),slash=/^(A01|A02|A04|A06|B15)$/.test(id);
 for(let f=0;f<12;f++){
 let t=(f+.5)/12,e=1-(1-t)**3,z=Math.sin(t*Math.PI),size=53+62*z,fade=Math.min(1,t*7,(1-t)*3.1);
 g.save();g.translate(80+160*f,80+160*j);g.globalAlpha=fade;
 g.strokeStyle=bank===3||id[0]==='C'?'#97ffff':'#ffe390';g.lineWidth=1.35;
 const x=flight?(e-.84)*47:0,y=fall?(e-.84)*48:rise?21-44*t:0;
 if(flight||fall||rise){g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x-14,y-8,flight?-54:9,fall?-54:rise?42:12);g.stroke()}
 if(t>.32&&!rise){g.globalAlpha=fade*.64;g.beginPath();g.ellipse(0,14,62*t,22*t,0,0,2*Math.PI);g.stroke()}
 g.save();g.translate(x,y);g.rotate(spin?Math.PI*1.2*t:slash?(e-.6)*1.8:flight?.08*z:0);g.globalAlpha=fade;
 g.drawImage(s,idx%cols*w,Math.floor(idx/cols)*w,w,w,-size/2,-size/2,size,size);g.restore();
 g.fillStyle='#fff6c4';g.globalAlpha=fade*.91;
 for(let h=0;h<5+i%6;h++){let a=6.283*h/(5+i%6)+i*.8+t,r=8+55*t*(1-.1*(h%3));g.save();g.translate(Math.cos(a)*r,Math.sin(a)*r);g.rotate(a);g.fillRect(-2,-.75,3+z*4,1.5);g.restore()}
 g.restore()
 }}
 await sharp(canvas.toBuffer('image/png')).webp({quality:91,alphaQuality:98}).toFile(file);
 const raw=await sharp(file).ensureAlpha().raw().toBuffer();
 for(let k=0;k<132;k++){let buf=Buffer.alloc(102400),p=0;for(let y=0;y<160;y++){let a=((Math.floor(k/12)*160+y)*1920+k%12*160)*4;raw.copy(buf,640*y,a,a+640);for(let x=0;x<160;x++)if(raw[a+x*4+3]>22){if(x<2||y<2||x>157||y>157)throw Error('margin '+k);p++}}
 let h=hash(buf);if(p<30||seen.has(h))throw Error('empty or duplicate '+k);seen.add(h)}
 console.log(file,seen.size)
 }
 fs.writeFileSync('data/ngoalong/total_c19_bindings.json',JSON.stringify({schema:1,stage:'rendered',columns:12,cell:160,clips},null,2)+'\n')
})()
