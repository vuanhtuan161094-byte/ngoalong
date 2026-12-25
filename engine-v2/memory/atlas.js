import * as PIXI from 'pixi.js';
import 'pixi.js/ktx2';
const trace=await fetch('./trace.json').then(r=>{if(!r.ok)throw Error('trace missing');return r.json()});
const mode=new URLSearchParams(location.search).get('mode')||'png';
if(!['png','ktx2'].includes(mode))throw Error('invalid mode');
PIXI.setKTXTranscoderPath({jsUrl:new URL('./transcoders/libktx.js',location.href).href,wasmUrl:new URL('./transcoders/libktx.wasm',location.href).href});
const urls=Array.from({length:trace.pages},(_,i)=>'./atlas-'+i+'.'+mode);
const app=new PIXI.Application();
await app.init({width:trace.width,height:trace.height,preference:'webgl',antialias:false,autoStart:false,background:0,resolution:1});
document.body.append(app.canvas);
const started=performance.now();
const atlas=await Promise.all(urls.map(u=>PIXI.Assets.load(u)));
const loadMs=performance.now()-started;
const sources=atlas.map(t=>t.source);
const textures=new Map(),sprites=Array.from({length:Math.max(...trace.frames.map(f=>f.commands.length))},()=>{const s=new PIXI.Sprite();app.stage.addChild(s);return s});
const matrix=new PIXI.Matrix();
function texture(d){if(!textures.has(d.id))textures.set(d.id,new PIXI.Texture({source:sources[d.page],frame:new PIXI.Rectangle(d.x,d.y,d.w,d.h)}));return textures.get(d.id)}
function draw(f){for(let i=0;i<sprites.length;i++){const s=sprites[i],d=f.commands[i];s.visible=!!d;if(!d)continue;s.texture=texture(d);matrix.set(...d.m);s.setFromMatrix(matrix);s.alpha=d.alpha}app.render()}
const raf=()=>new Promise(requestAnimationFrame);
for(const f of trace.frames)for(const d of f.commands)texture(d);
draw(trace.frames[0]);await raf();window.__pilotReady=true;
window.runPilot=async()=>{
 let n=0,start=performance.now();
 while(performance.now()-start<2000){await raf();draw(trace.frames[n++%trace.frames.length])}
 n=0;let intervals=[],submit=[],last=await raf();start=last;
 while(last-start<8000){const now=await raf(),a=performance.now();draw(trace.frames[n++%trace.frames.length]);submit.push(performance.now()-a);intervals.push(now-last);last=now}
 const p95=a=>a.slice().sort((x,y)=>x-y)[Math.ceil(.95*a.length)-1];
 draw(trace.frames[0]);await raf();
 const gl=app.canvas.getContext('webgl2')||app.canvas.getContext('webgl');
 const ext=gl?.getExtension('WEBGL_debug_renderer_info');
 const format=sources.map(s=>s.format);
 const bytes=sources.map(s=>{const r=s.resource;return Array.isArray(r)?r.reduce((n,x)=>n+(x?.byteLength||0),0):null});
 return {classification:'SOURCE_DERIVED_IMAGE_LAYER_ONLY',mode,backend:app.renderer.name||'Pixi WebGL',frames:n,fps:n*1000/(last-start),frameP95Ms:p95(intervals),submitP95Ms:p95(submit),loadMs,format,compressedResourceBytes:bytes,atlasRgbaBytes:trace.atlasRgbaBytes,atlasPages:sources.length,textureViews:textures.size,glRenderer:ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):null,heapBytes:performance.memory?.usedJSHeapSize??null};
};
window.releaseAtlas=async()=>{
 app.stage.removeChildren();for(const s of sprites)s.destroy({texture:false,textureSource:false});
 for(const t of textures.values())t.destroy(false);textures.clear();
 await Promise.all(urls.map(u=>PIXI.Assets.unload(u)));
 app.render();
 return {views:textures.size,sourceDestroyed:sources.map(s=>s.destroyed===true),cached:urls.map(u=>PIXI.Cache.has(u))};
};
