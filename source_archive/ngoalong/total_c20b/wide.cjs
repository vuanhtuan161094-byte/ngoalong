// At repository root: node source_archive/ngoalong/total_c20b/wide.cjs [0..3]
// Existing adult hero depictions only. Reuse character by verified catalogue ID.
const fs=require('fs'),sharp=require('sharp'),crypto=require('crypto'),{createCanvas,loadImage}=require('@napi-rs/canvas'),read=p=>JSON.parse(fs.readFileSync(p,'utf8')),hash=b=>crypto.createHash('sha256').update(b).digest('hex');
const root='assets/ngoalong/',prefix=root+'nl_v1/portraits/',all=Object.assign({},...[5,6].map(i=>read(prefix+'hero_art_v'+i+'.json').heroes)),items=Object.entries(all).filter(([,v])=>!v.splash?.runtimeWebp).sort(([a],[b])=>a<b?-1:a>b?1:0);
if(items.length!==337)throw Error('catalogue changed');
(async()=>{
const page=+process.argv[2],out=root+'total_c20b/',b={schema:1,mode:'derived 16:9 hero presentation, existing character and scene assets',sheets:{}},used=new Set();
const locations=['17/ARENA','17/ACADEMY','17/TOWER','17/WORKSHOP','20a/FORMATION','20a/JOURNAL','20a/QUESTS','20a/REPLAYS'];
const scenes=await Promise.all(locations.map(s=>loadImage(root+'total_c'+s+'.webp'))),orn=await loadImage(root+'total_c18/FLAIR.webp');
const w=768,h=432,sx=776,sy=440;
for(let p=page*5;p<Math.min(20,page*5+5);p++){
 let entries=items.slice(p*18,p*18+18);if(!entries.length)break;
 const rows=Math.ceil(entries.length/3),canvas=createCanvas(sx*3,sy*rows),g=canvas.getContext('2d'),cells=[];
 for(let i=0;i<entries.length;i++){
  const [id,v]=entries[i],f=v.character,src=prefix+f.runtimeWebp,bytes=fs.readFileSync(src),digest=hash(bytes);
  if(f.runtimeSha256&&digest!==f.runtimeSha256||used.has(digest))throw Error(id);used.add(digest);
  const im=await loadImage(bytes),x=i%3*sx+4,y=Math.floor(i/3)*sy+4;
  let slot=(p*18+i)%8,scene=scenes[slot],ink=({'Ngụy':'#112a58','Thục':'#004b40','Ngô':'#6c1c1a','Quần':'#452449'})[v.faction]||'#63381c';
  g.save();g.translate(x,y);g.beginPath();g.rect(0,0,w,h);g.clip();
  g.drawImage(scene,0,0,w,h);
  let shade=g.createLinearGradient(0,0,477,0);shade.addColorStop(0,'#08101adf');shade.addColorStop(.57,ink+'94');shade.addColorStop(1,'#06122248');g.fillStyle=shade;g.fillRect(0,0,w,h);
  let band=g.createLinearGradient(0,0,0,h);band.addColorStop(0,'#060919a8');band.addColorStop(.48,'#11223900');band.addColorStop(1,'#070b18e3');g.fillStyle=band;g.fillRect(0,0,w,h);
  // Gilded screen inset at right, native image proportions. Left remains free of lettering.
  const l=404,r=692;
  g.shadowColor='#000b';g.shadowBlur=24;g.fillStyle=ink;g.fillRect(l-13,-10,r-l+26,h+20);g.shadowBlur=0;
  for(let z of [l-10,l-4,r+4,r+10]){g.fillStyle='#e3bf7c';g.fillRect(z,0,1.5,h)}
  g.drawImage(im,l,0,r-l,h);
  for(let u of [1,-1])for(let t of [1,-1]){
   g.save();g.translate(u===1?l-10:r+10,t===1?0:h);g.scale(u,t);g.drawImage(orn,0,0,256,256,0,0,52,52);g.restore()
  }
  g.drawImage(orn,256,0,256,256,90,250,192,156);
  g.restore();
  cells.push({id,name:v.name,source:src,sourceSha256:digest,scene:locations[slot],rect:[x,y,w,h]})
 }
 let k='Hero'+String(p).padStart(2,'0'),path=out+k+'.webp';
 await sharp(canvas.toBuffer('image/png')).webp({quality:87,alphaQuality:100,effort:3}).toFile(path);
 const {data,info}=await sharp(path).ensureAlpha().raw().toBuffer({resolveWithObject:true});
 for(let c of cells){let [x,y]=c.rect,hsh=crypto.createHash('sha256');for(let j=0;j<h;j++)hsh.update(data.subarray(4*((y+j)*info.width+x),4*((y+j)*info.width+x+w)));c.rgbaSha256=hsh.digest('hex')}
 b.sheets[k]={path,columns:3,rows,cells};console.log(k,cells.length,fs.statSync(path).size)
}
fs.writeFileSync('data/ngoalong/total_c20b_'+page+'_bindings.json',JSON.stringify(b,null,2)+'\n')
})()
