/* Shared UI policy and services, no gameplay state or dependencies.
   Existing DOM, CSS and browser input are the renderer. */
(()=>{
"use strict";
const families=Object.freeze({
 "scene-first":["A01","F03"],"character-first":["B01","B02","B03","B04","B05","B06","C01","C02","C03","C04","D05","D06","D07"],
 "inventory-first":["D01","D02","D03","D04"],"battlefield-first":["E01","E02","E03","E04","E05","G04"],
 "progression-first":["A02","A03","A04","A05","A06","A07","A08","C05","F01","F02","F04","F05","G01","G02","G03"],
 "decision-first":["G05","G06","G07"]});
const screenFamily=Object.fromEntries(Object.entries(families).flatMap(([family,ids])=>ids.map(id=>[id,family])));
if(Object.keys(screenFamily).length!==43)throw Error("43 screen contract coverage");
const routeIds={city:"A01",heroes:"B03",equipment:"D01",battle:"E03",campaign:"F01",quests:"G03",tech:"G01"};
const assets=Object.freeze({iconSource:"../../../assets/ngoalong/ui/royal-crimson/asset-kit/imperial-icons.svg",
 componentKit:"component-kit/manifest.json",componentMasterCount:72,runtimeCount:63,
 runtimeSha256:"7d187bb004d0dd37d9597ed4497b40c1e54964dc773ed25c9df03d50b07b3d8d",policy:"selective existing assets; no replacement of native artwork"});
const icon=id=>'<svg class="jy-icon" aria-hidden="true" viewBox="0 0 48 48"><use href="'+assets.iconSource+'#rc-ico-'+id+'"></use></svg>';
const escape=s=>String(s??"—").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
function mount(host,stage,view){
 let sound=false,audio=null,busy=false,context=null,tipTarget=null,opener=null,pointerBlocked=false,lastPoint=null,blockedPoint=null;
 const events=[],push=(type,data={})=>{events.push({type,...data});if(events.length>80)events.shift()};
 const tip=document.createElement("div");tip.id="nl-ui-shared-tip";tip.className="nl-ui-tip";tip.hidden=true;tip.role="tooltip";host.append(tip);
 const dialog=document.createElement("dialog");dialog.className="nl-ui-dialog";dialog.dataset.uiFamily="decision-first";dialog.setAttribute("aria-labelledby","nl-ui-dialog-title");
 dialog.innerHTML='<h2 id="nl-ui-dialog-title"></h2><p></p><div class="nl-ui-dialog-actions"><button data-ui-cancel>Hủy</button><button class="jy-primary" data-ui-confirm>Xác nhận</button></div>';host.append(dialog);
 function hideTip(){if(tipTarget)tipTarget.removeAttribute("aria-describedby");tipTarget=null;tip.hidden=true}
 function showTip(target){
  const content=target?.dataset.uiTip;if(!content||dialog.open||busy||!target.isConnected)return;
  hideTip();tipTarget=target;tip.textContent=content;tip.hidden=false;target.setAttribute("aria-describedby",tip.id);
  const r=target.getBoundingClientRect(),t=tip.getBoundingClientRect(),w=document.documentElement.clientWidth,h=document.documentElement.clientHeight;
  const above=r.top-t.height-9;tip.style.left=Math.max(8,Math.min(r.left,w-t.width-8))+"px";tip.style.top=Math.max(8,Math.min(above>=8?above:r.bottom+9,h-t.height-8))+"px";
 }
 // A DOM replacement can synthesize pointerover without a user's movement.
 // After a click/navigation only a new physical pointer position re-arms hover.
 const blockHover=()=>{pointerBlocked=true;blockedPoint=lastPoint&&{...lastPoint};hideTip()};
 const notePoint=ev=>{lastPoint={x:ev.clientX,y:ev.clientY}};
 function hover(ev){
  notePoint(ev);
  if(pointerBlocked){
   if(!blockedPoint){blockedPoint={...lastPoint};return}
   if(ev.type!=="pointermove"||Math.abs(lastPoint.x-blockedPoint.x)+Math.abs(lastPoint.y-blockedPoint.y)<2)return;
   pointerBlocked=false;
  }
  const el=ev.target.closest("[data-ui-tip]");if(el&&el!==tipTarget)showTip(el);
 }
 host.addEventListener("pointerover",hover);
 host.addEventListener("pointermove",hover);
 host.addEventListener("pointerout",ev=>{if(tipTarget&&!tipTarget.contains(ev.relatedTarget)&&document.activeElement!==tipTarget)hideTip()});
 host.addEventListener("focusin",ev=>{const el=ev.target.closest("[data-ui-tip]");if(el&&(!pointerBlocked||!el.matches(":hover")||el.matches(":focus-visible")))showTip(el);else hideTip()});
 host.addEventListener("focusout",ev=>{if(tipTarget===ev.target)hideTip()});
 // Removing a focused item sends focus to body. Escape must still
 // dismiss our visible tooltip, even when the event bypasses the host.
 document.addEventListener("keydown",ev=>{
  if(!host.isConnected)return;
  if(ev.key==="Escape"&&(!tip.hidden||host.contains(ev.target)))blockHover();
  else if(ev.key==="Tab"&&host.contains(ev.target))pointerBlocked=false;
 },true);
 host.addEventListener("pointerdown",ev=>{notePoint(ev);blockHover()},true);
 // The projection replaces DOM nodes after native selection; never keep a
 // floating label for a detached or superseded item.
 new MutationObserver(()=>{if(tipTarget&&!tipTarget.isConnected)hideTip()}).observe(stage,{childList:true,subtree:true});
 function resize(){hideTip();const w=Math.min(1280,view.clientWidth);view.style.height=w*720/1280+"px";stage.style.transform="scale("+w/1280+")";stage.style.left=Math.max(0,(view.clientWidth-w)/2)+"px"}
 new ResizeObserver(resize).observe(view);resize();
 function setRoute(r){hideTip();stage.dataset.uiFamily=screenFamily[routeIds[r]]||"progression-first";stage.dataset.uiScreen=routeIds[r]||"";push("route",{route:r,family:stage.dataset.uiFamily})}
 function tone(kind){if(!sound)return;try{audio??=new (window.AudioContext||window.webkitAudioContext)();audio.resume();const o=audio.createOscillator(),v=audio.createGain(),t=audio.currentTime;o.type="sine";o.frequency.setValueAtTime(kind==="confirm"?660:440,t);v.gain.setValueAtTime(.035,t);v.gain.exponentialRampToValueAtTime(.001,t+.12);o.connect(v).connect(audio.destination);o.start(t);o.stop(t+.13)}catch(_){}}
 async function exclusive(fn,onError){if(busy)return false;busy=true;host.setAttribute("aria-busy","true");blockHover();try{await fn();return true}catch(err){onError(err);return false}finally{blockHover();busy=false;host.setAttribute("aria-busy","false")}}
 function handoff(value){context=value?Object.freeze({...value}):null;push(value?"handoff":"return",value||{});hideTip()}
 function confirm(title,description){hideTip();opener=document.activeElement;dialog.querySelector("h2").textContent=title;dialog.querySelector("p").textContent=description;dialog.showModal();push("dialog-open");return new Promise(resolve=>{const ac=new AbortController();const finish=v=>{if(!dialog.open)return;ac.abort();dialog.close();opener?.focus({preventScroll:true});hideTip();push("dialog-close",{confirmed:v});resolve(v)};dialog.querySelector("[data-ui-confirm]").addEventListener("click",()=>finish(true),{signal:ac.signal});dialog.querySelector("[data-ui-cancel]").addEventListener("click",()=>finish(false),{signal:ac.signal});dialog.addEventListener("cancel",e=>{e.preventDefault();finish(false)},{signal:ac.signal})})}
 return {setRoute,resize,hideTip,confirm,exclusive,handoff,tone,setSound:v=>sound=!!v,get context(){return context},get busy(){return busy},receipt:()=>({screen:stage.dataset.uiScreen,family:stage.dataset.uiFamily,events:events.slice(),context})};
}
window.NLUI=Object.freeze({families,screenFamily,routeIds,assets,icon,escape,mount});
})();
