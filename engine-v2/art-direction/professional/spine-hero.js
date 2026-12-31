/* Private source idle derivatives, no second game engine or Save authority. */
(()=>{
'use strict';
const data=/*NL_SPINE_HERO_PACK*/null;
const norm=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/đ/g,'d').trim();
const byName=new Map(),cache=new Map(),mounted=new WeakMap(),stats={portraitDraws:0,cutinDraws:0,last:null};
for(const clip of Object.values(data?.clips||{}))byName.set(norm(clip.name),clip);
for(const [alias,target] of [['Văn Xú','Văn Sú'],['Văn Sửu','Văn Sú'],['Thái Diễm','Thái Văn Cơ'],['Trương Nhậm','Trương Nhiệm'],['Công Tôn Tán','Công Tôn Toản']])if(byName.has(norm(target)))byName.set(norm(alias),byName.get(norm(target)));
function clipFor(name){return byName.get(norm(name))||null;}
function image(clip,i){
 const bank=clip?.banks[i];if(!bank)return null;const key=clip.id+':'+i;
 if(cache.has(key)){const im=cache.get(key);cache.delete(key);cache.set(key,im);return im;}
 const im=new Image();im.decoding='async';im.src=bank.uri;cache.set(key,im);
 while(cache.size>8)cache.delete(cache.keys().next().value);return im;
}
function warm(name){const clip=clipFor(name);if(clip)image(clip,0);return !!clip;}
function paint(ctx,name,x,y,w,h,ms,role){
 const clip=clipFor(name);if(!clip)return false;
 const n=Math.floor(Math.max(0,ms)/1000/clip.duration*clip.frames)%clip.frames,i=Math.floor(n/16),bank=clip.banks[i],im=image(clip,i);
 if(!im?.complete||!im.naturalWidth)return false;
 const k=n-bank.start,scale=Math.min(w/clip.width,h/clip.height),dw=clip.width*scale,dh=clip.height*scale;
 ctx.drawImage(im,k%bank.cols*clip.width,Math.floor(k/bank.cols)*clip.height,clip.width,clip.height,x+(w-dw)/2,y+(h-dh)/2,dw,dh);
 if(window.__P2_ENABLE_QA__){stats[role==='cutin'?'cutinDraws':'portraitDraws']++;stats.last={id:clip.id,name,frame:n,role};}
 return true;
}
function mount(root){
 if(!root)return;
 for(const profile of root.querySelectorAll('.nlh-profile[data-hero-id]')){
  const art=profile.querySelector('.nlh-hero-art'),name=profile.querySelector('.nlh-art-identity h2')?.textContent,clip=clipFor(name);
  if(!art||!clip||mounted.has(art))continue;
  const button=document.createElement('button'),canvas=document.createElement('canvas');button.type='button';button.className='nl-spine-toggle';button.textContent='Chuyển động';button.setAttribute('aria-pressed','false');
  canvas.className='nl-spine-portrait';canvas.width=384;canvas.height=512;canvas.hidden=true;canvas.setAttribute('aria-label','Idle nguồn '+name);
  art.append(canvas,button);let active=false,started=0,raf=0;
  const buffer=document.createElement('canvas');buffer.width=384;buffer.height=512;mounted.set(art,{buffer});
  const tick=now=>{
   if(!active||!art.isConnected){raf=0;return;}
   const g=canvas.getContext('2d'),b=buffer.getContext('2d');b.clearRect(0,0,384,512);
   const ok=paint(b,name,0,0,384,512,matchMedia('(prefers-reduced-motion: reduce)').matches?0:now-started,'portrait');
   if(ok){g.clearRect(0,0,384,512);g.drawImage(buffer,0,0);canvas.hidden=false;art.dataset.nlSpineActive='1';}
   raf=requestAnimationFrame(tick);
  };
  button.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();active=!active;button.setAttribute('aria-pressed',String(active));button.textContent=active?'Ảnh tĩnh':'Chuyển động';if(active){warm(name);started=performance.now();if(!raf)raf=requestAnimationFrame(tick);}else{cancelAnimationFrame(raf);raf=0;canvas.hidden=true;delete art.dataset.nlSpineActive;}});
 }
}
window.__NL_SPINE_HERO__=Object.freeze({warm,paint,mount,has:name=>!!clipFor(name),receipt:()=>({clips:Object.keys(data?.clips||{}).length,...stats,cachedBanks:cache.size})});
})();
