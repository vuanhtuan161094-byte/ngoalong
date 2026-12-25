// R2 lifecycle: release references only to cold images outside live/replay battle.
// Existing Image objects held by other consumers remain valid. No resolution changes.
function r2Bytes(im){return im?.complete?4*(im.naturalWidth||0)*(im.naturalHeight||0):0;}
function r2OriginalBytes(bank){return Object.values(bank).reduce((n,im)=>n+r2Bytes(im),0);}
function r2DirectBytes(bank){return Object.values(bank).reduce((n,f)=>n+r2Bytes(f.im),0);}
function r2Prune(map,use,bytes,budget,max,now,onDrop){
 let total=[...map.values()].reduce((n,v)=>n+bytes(v),0);
 for(const [id,v] of [...map].sort((a,b)=>(use.get(a[0])||0)-(use.get(b[0])||0))){
  const age=now-(use.get(id)||0);
  if(age<8000)continue;
  if(age<20000&&total<=budget&&map.size<=max)continue;
  total-=bytes(v);map.delete(id);use.delete(id);onDrop?.(id);r2Evictions++;
 }
 for(const id of use.keys())if(!map.has(id))use.delete(id);
}
function r2Lifecycle(){
 const now=performance.now();if(battle){r2LastBattle=now;return;}
 if(now-r2LastBattle<8000)return;
 r2Prune(directCombatMasterCache,r2DirectUse,r2DirectBytes,32*1048576,8,now);
 r2Prune(originalImages,r2OriginalUse,r2OriginalBytes,32*1048576,12,now,id=>{const m=originalChibi[id];if(m)validatedOriginalModels.delete(m);});
 r2Prune(atlasImages,r2AtlasUse,r2Bytes,64*1048576,24,now);
 // Geometry cache only; no visual changes to the next cast.
 if(now-r2LastBattle>=15000&&premiumMasterFrames.size){for(const c of premiumMasterFrames.values()){c.width=0;c.height=0;}premiumMasterFrames.clear();}
}
setInterval(r2Lifecycle,2000);
if(window.__P2_ENABLE_QA__)window.__NL_R2_CACHE_STATS__=()=>({
 directModels:directCombatMasterCache.size,originalModels:originalImages.size,atlasImages:atlasImages.size,
 decodedPayloadEstimate:[...directCombatMasterCache.values()].reduce((n,b)=>n+r2DirectBytes(b),0)+[...originalImages.values()].reduce((n,b)=>n+r2OriginalBytes(b),0)+[...atlasImages.values()].reduce((n,b)=>n+r2Bytes(b),0),
 evictions:r2Evictions,requests:imageRequests,activeBattle:!!battle
});
