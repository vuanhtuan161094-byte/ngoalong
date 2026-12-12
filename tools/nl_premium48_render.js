// PREMIUM48: read-only troop appearance adapter. No combat clock, state, or save ownership.
(function(root,factory){
 'use strict';
 const api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;
 if(root)root.NLPremium48Art=api;
})(typeof window!=='undefined'?window:null,function(){
 'use strict';
 const prefixes=Object.freeze({infantry:'INF',spear:'SPR',cavalry:'CAV',archer:'ARC',strategist:'STR',support:'SUP',drum:'DRM'});
 const variants=Object.freeze({bulwark:'infantry',crusher:'infantry',shieldbreaker:'infantry',spearwall:'spear',halberd:'spear',phalanx:'spear',impaler:'spear',shock:'cavalry',raider:'cavalry','swift-wing':'cavalry',marksman:'archer',volley:'archer','rain-volley':'archer',ember:'strategist',disrupt:'strategist','seal-master':'strategist',medic:'support','ward-bearer':'support',dancer:'support',rally:'drum'});
 const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
 const own=(o,k)=>Object.prototype.hasOwnProperty.call(o||{},k);
 const tier=n=>Math.min(4,Math.max(1,Math.floor(Number(n)||1)));
 function resolve(pack,u){
  if(!pack||!u)return null;
  const models=pack.models||{},sid=String(u.nlMobileTroop?.id??u.nlMobileSource?.troopId??'');
  const source=own(pack.mobile,sid)?pack.mobile[sid]:null;
  // Preserve legacy presentation for naval and unclassified special tier-zero NPCs.
  if(source?.excluded||/^Thuyền\s/i.test(String(u.nlMobileTroop?.typeName||'')))return null;
  const eid=String(u.nlMobileElite?.id??'');
  const elite=own(pack.elite,eid)?pack.elite[eid]:null;
  if(elite&&own(models,elite))return models[elite];
  const raw=String(u.troop||u.type||'infantry'),branch=String(u.r03Branch||u.branch||'');
  const webId=String(u.nlClassicWebUnit||'');
  const web=own(pack.web,webId)?pack.web[webId]:null;
  let family=variants[raw]||raw,rank=1;
  if(web){family=web.family;rank=web.visualTier;}
  else if(Number.isFinite(Number(u.nlClassicWebTier))&&Number(u.nlClassicWebTier)>0){rank=tier(u.nlClassicWebTier);}
  else if(branch){family=variants[branch]||family;rank=2;}
  else if(source){family=source.family;rank=source.visualTier;}
  else if(u.nlMobileTroop){
   // An unknown source ID is not a license to guess its appearance.
   return null;
  }else if(variants[raw]&&raw!=='dancer'){rank=2;}
  if(!own(prefixes,family))return null;
  const id=prefixes[family]+String(tier(rank)).padStart(2,'0');
  return own(models,id)?models[id]:null;
 }
 function formation(model,team,desktop=false){
  const dir=team==='e'?-1:1,wide=model.mountedVisual||model.family==='cavalry';
  // CIR3: desktop focuses on larger, distinct troop silhouettes instead
  // of a dense nine-figure stamp. Preserve the narrow/mobile contract.
  if(desktop){
   const formations={
    infantry:[[-30,-27],[30,-27],[-30,27],[30,27]],
    spear:[[-30,-28],[34,-25],[-34,25],[30,28]],
    cavalry:[[-34,-28],[30,-24],[-30,24],[34,28]],
    archer:[[-33,-27],[33,-27],[-26,27],[26,27]],
    strategist:[[-28,-28],[32,-25],[-32,25],[28,28]],
    support:[[-30,-27],[30,-27],[-25,27],[35,27]],
    drum:[[-30,-28],[30,-28],[-30,28],[30,28]]
   };
   return (formations[model.family]||formations.infantry).map(([x,y])=>[x*dir,y]).sort((a,b)=>a[1]-b[1]||a[0]-b[0]);
  }
  // Narrow screen: nine presentation-only figures per squad. Keep the formation
  // footprint inside the native 112 x 110 slot pitch. A smaller cel and
  // 28px depth separation leaves space for the next native slot's label.
  const step=wide?38:35, depth=desktop?33:28;
  const rows=[-1,0,1].flatMap(r=>[-1,0,1].map(col=>[col*step+(wide?0:r*(desktop?4:2)),r*depth]));
  return rows.map(([x,y])=>[x*dir,y]).sort((a,b)=>a[1]-b[1]||a[0]-b[0]);
 }
 // Desktop side cards free the old nameplate area; do not enlarge narrow/legacy squads.
 function height(model,desktop=false,row=2){
  const wide=model.mountedVisual||model.family==='cavalry';
  // Desktop196: adjacent ranks touch; WLY2 226 measured SPR04 overlap 10.02024% > 10%. Preserve slot pitch and footprint; leave separation headroom.
  return (desktop?(model.id==='ELT26'?68:wide?66:72):(wide?27:32))*(.96+row*.02);
 }
 function motion(v,now,offset,team){
  const t=Number.isFinite(v.elapsed)?v.elapsed:0,dir=team==='e'?-1:1;
  const idle=Math.sin(now/290+offset*.7),moving=!!v.moving;
  const hit=v.action==='hit',dead=v.action==='disappear';
  // Native event phases own timing: charge 0-220, release 220-430, contact 430-650, fade 650-1000.
  const phase=clamp((t-210)/440,0,1),strike=v.actor&&t>=220&&t<650;
  const recoil=hit?Math.sin(Math.PI*clamp((t-430)/210,0,1)):0;
  const fall=dead?clamp((t-430)/570,0,1):0;
  const f=v.family||'infantry',stride=f==='cavalry'?5.8:f==='spear'?2.5:3.8;
  const thrust=f==='spear'?6.5:f==='cavalry'?8:f==='infantry'?5:1.6;
  const bob=moving?-Math.abs(Math.sin(now/(f==='cavalry'?48:78)+offset*.85))*stride:dead?fall*3:idle*.65;
  return {frame:strike?1:0,x:dir*((strike?Math.sin(Math.PI*phase)*thrust:0)-recoil*(f==='cavalry'?8:5)),y:bob,angle:dead?dir*fall*.92:dir*recoil*-.12,alpha:dead?1-fall*.94:1,flash:hit&&t>=430&&t<510};
 }
 function paint(ctx,im,pack,model,v,x,y,height,offset,now,team){
  if(!im?.complete||!im.naturalWidth||!model)return false;
  const m=motion({...v,family:model.family},now,offset,team),index=model.frames[m.frame].index;
  const [cw,ch]=pack.cell,[ax,ay]=pack.anchor,s=height/ch,dir=team==='e'?-1:1;
  ctx.save();ctx.translate(x+m.x,y+m.y);ctx.rotate(m.angle);ctx.scale(dir,1);ctx.globalAlpha*=m.alpha;
  // Preserve faction palette on elites; visually distinguish sides via team footing/HP bars.
  if(m.flash)ctx.filter='brightness(1.55) saturate(0.8)';
  ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
  ctx.drawImage(im,index%pack.cols*cw,Math.floor(index/pack.cols)*ch,cw,ch,-ax*s,-ay*s,cw*s,ch*s);
  ctx.restore();return true;
 }
 return Object.freeze({resolve,formation,height,motion,paint,prefixes});
});
