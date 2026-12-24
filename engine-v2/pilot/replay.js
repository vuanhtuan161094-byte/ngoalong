const t=await fetch("trace.json").then(r=>r.json());
const mode=new URLSearchParams(location.search).get("mode")||"canvas";
const images=await Promise.all(Array.from({length:t.pages},(_,i)=>new Promise((ok,fail)=>{const im=new Image();im.onload=()=>ok(im);im.onerror=fail;im.src="atlas-"+i+".png"})));
let draw,view,backend=mode;
if(mode==="canvas"){
 view=document.createElement("canvas");view.width=t.width;view.height=t.height;document.body.append(view);
 const c=view.getContext("2d");
 draw=f=>{c.setTransform(1,0,0,1,0,0);c.globalAlpha=1;c.fillStyle="#000";c.fillRect(0,0,t.width,t.height);
 for(const d of f.commands){c.setTransform(...d.m);c.globalAlpha=d.alpha;c.imageSmoothingEnabled=d.smooth;c.drawImage(images[d.page],d.x,d.y,d.w,d.h,0,0,d.w,d.h)}};
}else{
 const {Application,Texture,Rectangle,Sprite,Matrix}=PIXI,app=new Application();
 await app.init({width:t.width,height:t.height,preference:"webgl",antialias:false,autoStart:false,background:0,resolution:1});
 view=app.canvas;document.body.append(view);
 const sources=images.map(im=>Texture.from(im).source);
 const textures=new Map(),sprites=Array.from({length:Math.max(...t.frames.map(f=>f.commands.length))},()=>{const s=new Sprite();app.stage.addChild(s);return s});
 const matrix=new Matrix();
 function texture(d){const key=d.id;if(!textures.has(key))textures.set(key,new Texture({source:sources[d.page],frame:new Rectangle(d.x,d.y,d.w,d.h)}));return textures.get(key)}
 for(const f of t.frames)for(const d of f.commands)texture(d);
 draw=f=>{for(let i=0;i<sprites.length;i++){const s=sprites[i],d=f.commands[i];s.visible=!!d;if(!d)continue;s.texture=texture(d);matrix.set(...d.m);s.setFromMatrix(matrix);s.alpha=d.alpha}app.render()};
 backend=app.renderer.name||"Pixi WebGL";
}
const raf=()=>new Promise(requestAnimationFrame);
draw(t.frames[0]);await raf();window.__pilotReady=true;
window.runPilot=async()=>{
 let n=0,start=performance.now();
 while(performance.now()-start<2000){await raf();draw(t.frames[n++%t.frames.length])}
 n=0;let intervals=[],submit=[],last=await raf();start=last;
 while(last-start<8000){const now=await raf(),a=performance.now();draw(t.frames[n++%t.frames.length]);submit.push(performance.now()-a);intervals.push(now-last);last=now}
 const p95=a=>a.slice().sort((x,y)=>x-y)[Math.ceil(.95*a.length)-1];
 draw(t.frames[0]);await raf();
 const gl=mode==="pixi"?view.getContext("webgl2")||view.getContext("webgl"):null;
 const ext=gl?.getExtension("WEBGL_debug_renderer_info");
 return {mode,backend,frames:n,fps:n*1000/(last-start),frameP95Ms:p95(intervals),submitP95Ms:p95(submit),heapBytes:performance.memory?.usedJSHeapSize??null,glRenderer:ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):null,atlasRgbaBytes:t.atlasRgbaBytes};
};
