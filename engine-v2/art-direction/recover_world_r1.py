"""Field Command art candidate from exact owner-rejected functional baseline.
Only presentation changes, with exact inverse to the verified World R1.1 player.
Existing capture and Windows runner remain the release gates.
"""
import base64, difflib, hashlib, io, json, math, re, shutil, subprocess
from pathlib import Path
from PIL import Image, ImageEnhance, ImageStat
BASE="b22f73efb50be49c978c08fb9f2a063eb5d82d25"
SRC=Path("retained-r3")
EVIDENCE=Path("retained-r3-evidence")
OUT=Path("ad-web")
HEAD=subprocess.check_output(["git","rev-parse","HEAD"]).decode().strip()
def sha(data): return hashlib.sha256(data).hexdigest()
def read_json(path): return json.loads(path.read_text(encoding="utf-8-sig"))
def git(*args): return subprocess.check_output(["git",*args])
def source(commit,path): return git("show",f"{commit}:{path}")
paths=["engine-v2/art-direction/professional/system.css","engine-v2/art-direction/professional/city.css","engine-v2/art-direction/professional/mount.js"]
allowed=set(paths+["engine-v2/art-direction/capture.py","engine-v2/art-direction/recover_world_r1.py",".github/workflows/ngoalong-art-direction.yml"])
assert set(git("diff","--name-only",BASE,HEAD).decode().splitlines())<=allowed
original=(SRC/"index.html").read_bytes()
delivery=read_json(SRC/"runtime/delivery.json")
direction=read_json(SRC/"runtime/direction-receipt.json")
windows=read_json(Path("retained-r3-windows/windows-launcher-receipt.json"))
assert windows["status"]=="PASS"
assert sha(original)==delivery["htmlSha256"]==direction["candidateSha256"]==windows["htmlSha256"]
assert sha((SRC/"CHƠI GAME.exe").read_bytes())==delivery["launcherSha256"]==windows["launcherSha256"]
assert delivery["origin"]==windows["origin"]=="http://127.0.0.1:18765"
assets=sorted((SRC/"nl-assets").glob("*"))
assert len(assets)==delivery["assetFiles"]==4445
for p in assets:
    assert p.is_file() and sha(p.read_bytes())==p.stem,p
OUT.mkdir(exist_ok=True)
for name in ("nl-assets","ad-art"): shutil.copytree(SRC/name,OUT/name,dirs_exist_ok=True)
# One existing E04 source painting, no composite, no new image.
known="5ae8fd7960b71c14cd9920250248df328348da9140c2e55dc22789aa3de448dc.webp"
assert known.encode() in original and (SRC/"nl-assets"/known).is_file()
center_raw=(SRC/"nl-assets"/known).read_bytes()
assert sha(center_raw)==Path(known).stem
center=Image.open(io.BytesIO(center_raw))
assert center.size==(1672,941),center.size
art={"status":"CANDIDATE_VISUAL_REVIEW_REQUIRED","citySourceSha256":sha(center_raw),"citySourceDimensions":list(center.size),"projection":"native single source, aspect preserving cover at compatible desktop ratio; same projection for hit targets","composited":False,"newImageGeneration":False}
(OUT/"ad-art/reset-art-receipt.json").write_text(json.dumps(art,indent=2))
candidate=original;edits=[]
def replace(before,after,label):
    global candidate
    assert before and before!=after and candidate.count(before)==1,(label,before[:100],candidate.count(before))
    candidate=candidate.replace(before,after,1);edits.append((label,before,after))
for path in paths:
    old=source(BASE,path);new=source(HEAD,path)
    if path.endswith(".css"):
        replace(old,new,path)
    else:
        a=old.splitlines(keepends=True);b=new.splitlines(keepends=True)
        for group in difflib.SequenceMatcher(None,a,b,autojunk=False).get_grouped_opcodes(4):
            replace(b"".join(a[group[0][1]:group[-1][2]]),b"".join(b[group[0][3]:group[-1][4]]),path)
# Narrow native presentation binding only. Preserve the original shared
# background for every building selection mask and hotspot projection.
old=b"prop(scene,'background-image','var(--e04-shared-background)','important');prop(scene,'background-size','contain','important');"
new=b"prop(scene,'background-image','var(--e04-shared-background)','important');const sceneBox=scene.getBoundingClientRect(),sceneRatio=sceneBox.width/Math.max(1,sceneBox.height),cameraCover=sceneRatio>=1672/941&&sceneRatio<=2.48;prop(scene,'background-size',cameraCover?'cover':'contain','important');"
replace(old,new,"native E04 single-source camera")
old=b"const dim=(p,hor)=>'min('+p+(hor?'cqw':'cqh')+', '+p*(hor?aspect:1/aspect)+(hor?'cqh':'cqw')+')';"
new=b"const dim=(p,hor)=>(cameraCover?'max(':'min(')+p+(hor?'cqw':'cqh')+', '+p*(hor?aspect:1/aspect)+(hor?'cqh':'cqw')+')';"
replace(old,new,"native E04 shared camera projection")
# Repair the existing native tooltip controller in place. Resource identity is
# derived from the actual native heading, never a cached/invented value.
old=b"function enter(a,delay){if(!a||target===a||performance.now()<mutedUntil)return;hide();target=a;oldTitle=a.getAttribute('title');if(oldTitle!==null)a.removeAttribute('title');timer=setTimeout(()=>show(a),delay);}"
new=b"""function resourceKey(a){return a?.matches?.('.topbar .res')?txt(a,':scope>span')||a.getAttribute('aria-label')||'':null;}
 let resourceFrame=0,resourceRoute='',resourceValue='';
 function adoptResource(a){
  if(!target||!resourceKey(target)||resourceKey(a)!==resourceKey(target)||tipBlocked)return false;
  if(a===target)return true;
  const visible=!!tip?.isConnected;
  hide();target=a;oldTitle=a.getAttribute('title');if(oldTitle!==null)a.removeAttribute('title');
  resourceValue=txt(a,'b');
  if(visible)show(a);else timer=setTimeout(()=>show(a),100);
  return true;
 }
 function refreshResourceTip(){
  if(resourceFrame||tipBlocked||!resourceKey(target))return;
  resourceFrame=requestAnimationFrame(()=>{
   resourceFrame=0;if(tipBlocked||!resourceKey(target))return;
   const under=tipPoint?anchor(document.elementFromPoint(tipPoint.x,tipPoint.y)):null;
   const focused=anchor(document.activeElement);
   const next=resourceKey(under)===resourceKey(target)?under:resourceKey(focused)===resourceKey(target)?focused:null;
   if(!next){hide();return;}
   if(next!==target){adoptResource(next);return;}
   const value=txt(next,'b');if(tip?.isConnected&&value!==resourceValue){resourceValue=value;show(next);}
  });
 }
 const resourceApp=document.getElementById('app');
 if(resourceApp)new MutationObserver(()=>{if(resourceKey(target))refreshResourceTip();}).observe(resourceApp,{childList:true,subtree:true,characterData:true});
 function enter(a,delay){if(!a||target===a||performance.now()<mutedUntil)return;if(adoptResource(a))return;hide();target=a;oldTitle=a.getAttribute('title');if(oldTitle!==null)a.removeAttribute('title');resourceRoute=resourceApp?.dataset.nlScreen||'';resourceValue=txt(a,'b');timer=setTimeout(()=>show(a),delay);}"""
replace(old,new,"native resource tooltip stable identity")
old=b"document.addEventListener('pointerout',e=>{if(target&&target.contains(e.target)&&!target.contains(e.relatedTarget))hide();});"
new=b"document.addEventListener('pointerout',e=>{if(target&&target.contains(e.target)&&!target.contains(e.relatedTarget)){if(resourceKey(target))refreshResourceTip();else hide();}});"
replace(old,new,"native resource tooltip rebind on DOM replacement")
old=b"document.addEventListener('nl:screen-page-changed',blockTip);"
new=b"document.addEventListener('nl:screen-page-changed',()=>{if(resourceKey(target)&&resourceRoute===(resourceApp?.dataset.nlScreen||''))refreshResourceTip();else blockTip();});"
replace(old,new,"native resource tooltip route-aware invalidation")
# R2: exact native rendering deltas on the retained player. No rule changes.
replace(" const golden=nlwB4AncientEligible(battle)&&nlwB4GoldenReady();".encode("utf-8")," // R2: prefer the existing camp landscape on desktop land campaign.\n const sceneDesktop=!!document.querySelector('.nl-side-battle-cards');\n const golden=nlwB4AncientEligible(battle)&&nlwB4GoldenReady()&&!(sceneDesktop&&ancient);".encode("utf-8"),"native campaign terrain selection")
replace(" const crop=golden?[0,0,1056,480]:desktop?(ancient?[88,80,880,400]:[55,50,946,430]):[0,0,1056,480];".encode("utf-8")," // One source plane: preserve the 11:5 camera and ground projection.\n const crop=golden?[0,0,1056,480]:desktop?(ancient?[88,80,880,400]:[55,50,946,430]):[0,0,1056,480];".encode("utf-8"),"native terrain camera framing")
replace(" g.filter='saturate(0.92) brightness(0.91) contrast(1.02)';".encode("utf-8")," // Grade the retained terrain only, not troops or accepted effects.\n g.filter=image===nlwB4AncientPve?'saturate(0.86) brightness(0.96) contrast(1.03)':'saturate(0.92) brightness(0.91) contrast(1.02)';".encode("utf-8"),"native battlefield depth grade")
replace(" if(window.__P2_ENABLE_QA__){const c=ctx.canvas;c.dataset.nlTerrainSource=terrain.width+'x'+terrain.height;c.dataset.nlTerrainCrop=Math.round(crop[2]*sx)+'x'+Math.round(crop[3]*sy);}".encode("utf-8")," if(window.__P2_ENABLE_QA__){const c=ctx.canvas;c.dataset.nlTerrainSource=terrain.width+'x'+terrain.height;c.dataset.nlTerrainCrop=Math.round(crop[2]*sx)+'x'+Math.round(crop[3]*sy);c.dataset.nlTerrainMaster=golden?'golden-battlefield-r2':ancient?'ancient-pve-r1':land?'land-r3':'legacy-r2';}".encode("utf-8"),"native source terrain camera receipt")
replace(" ctx.save();ctx.drawImage(im,x-w*.5,y-h*.5+1,w,h);".encode("utf-8")," ctx.save();\n // Cast a subtle directional ground shadow underneath existing contact.\n // Keep the original compact contact footprint and every sprite transform.\n if(paintDesktop()&&battle?.mode!=='cltq'&&battle?.nlContentC?.kind!=='naval'){\n  ctx.save();ctx.globalAlpha*=.36;ctx.translate(x+w*.18,y+h*.26);ctx.transform(1,0,.38,1,0,0);ctx.drawImage(im,-w*.54,-h*.5,w*1.22,h*.82);ctx.restore();\n }\n ctx.drawImage(im,x-w*.5,y-h*.5+1,w,h);".encode("utf-8"),"source squad directional contact lighting")
replace(" ctx.save();ctx.strokeStyle=casting?'#f6d07f':'#ffe4a1';ctx.lineWidth=casting?2.5:2;ctx.beginPath();ctx.ellipse(x,pos.y+40,65,15,0,0,Math.PI*2);ctx.stroke();".encode("utf-8")," ctx.save();ctx.strokeStyle=casting?'#f6d07f':team;ctx.lineWidth=casting?2.5:2;\n if(casting){ctx.beginPath();ctx.ellipse(x,pos.y+40,65,15,0,0,Math.PI*2);ctx.stroke();}\n else{const base=pos.y+40;ctx.beginPath();for(const side of [-1,1]){ctx.moveTo(x+side*63,base-5);ctx.lineTo(x+side*63,base+8);ctx.lineTo(x+side*44,base+12);}ctx.stroke();}".encode("utf-8"),"native focus indicator")
art["battlefield"]={"classification":"EXISTING_PROJECT_ART_NOT_CLIENT_EXTRACT","terrain":"ancient-pve-r1","source":"66b6ebbde4c9b7965c79e435421fb597a760423c0a146cdad2d63e872caf0953.webp","logicalCanvas":[1056,480],"cameraCrop":[88,80,880,400],"unchangedUnitCoordinates":True,"directionalContactShadow":True,"nativeFocusIndicator":True,"visualStatus":"OPEN"}
assert (SRC/"nl-assets"/art["battlefield"]["source"]).is_file()
(OUT/"ad-art/reset-art-receipt.json").write_text(json.dumps(art,indent=2))

# R3: native playback pacing + existing CLTQ tactical controls. No P2 rule delta.
replace("function drawBattle(now){\n if(!battle){battleAnimationActive=false;return;}\n if(battle.replay){if(battle.playing&&Date.now()>=battle.next){p2LoadReplayFrame(battle.replayIndex+1);battle.next=Date.now()+Math.max(160,1100/battle.speed);}drawScene(now);}\n else{if(!battle.finished&&Date.now()>=battle.next){stepBattle();if(battle)battle.next=Date.now()+Math.max(170,1100/battle.speed);}drawScene(now);}\n if(battle&&(battle.replay||!battle.finished))requestAnimationFrame(drawBattle);else battleAnimationActive=false;\n}".encode("utf-8"),"// R3: ephemeral presentation pacing only. Native stepBattle, target selection,\n // skill and settlement remain the sole action authority. No Save fields.\nconst nlR3Pacing=new WeakMap();\nfunction nlR3Pace(b){let p=nlR3Pacing.get(b);if(!p){p={paused:false,step:false};nlR3Pacing.set(b,p);}return p;}\nfunction nlR3SyncBattleControls(){\n if(!battle||battle.replay)return;\n const root=document.querySelector('#battle-mount .battle-window'),tools=root?.querySelector('.battle-tools');if(!tools)return;\n const state=nlR3Pace(battle),cl=battle.mode==='cltq';\n let group=tools.querySelector('[data-nl-r3-controls]');\n if(!group){\n  group=document.createElement('span');group.dataset.nlR3Controls='1';group.className='nl-r3-controls';\n  group.innerHTML='<button type=\"button\" data-nl-r3-pace=\"pause\" aria-pressed=\"false\" title=\"Dừng giữa hai hành động; không đổi thứ tự lượt\">Dừng</button><button type=\"button\" data-nl-r3-pace=\"step\" title=\"Thực thi một bước native khi đã dừng\">1 bước</button><small data-nl-r3-status aria-live=\"polite\"></small>';\n  tools.append(group);\n }\n const pause=group.querySelector('[data-nl-r3-pace=\"pause\"]'),step=group.querySelector('[data-nl-r3-pace=\"step\"]'),status=group.querySelector('[data-nl-r3-status]');\n const put=(node,value)=>{if(node.textContent!==value)node.textContent=value;};\n put(pause,state.paused?'Tiếp tục':'Dừng');pause.disabled=!!battle.finished;pause.setAttribute('aria-pressed',String(state.paused));\n step.disabled=!!battle.finished||!state.paused||state.step;\n put(status,battle.finished?'Kết thúc':state.step?'Đã yêu cầu 1 bước':state.paused?'Đang dừng':'Tự chạy');\n if(!cl)return;\n root.dataset.nlR3Clover='1';\n const auto=tools.querySelector('[data-cl-auto]');\n if(auto){put(auto,battle.autoSkills?'Chiến pháp: Auto':'Chiến pháp: Tay');auto.disabled=!!battle.finished;auto.setAttribute('aria-pressed',String(!battle.autoSkills));}\n for(const b of tools.querySelectorAll('[data-cl-skill]')){\n  const u=battle.p.find(x=>x.id===b.dataset.clSkill);if(!u)continue;\n  const queued=!!battle.skillQueue?.includes(u.id),morale=Math.floor(Number(u.morale)||0),ready=u.hp>0&&morale>=100;\n  const disabled=!!battle.finished||battle.autoSkills||!ready||queued;\n  const label=u.name+' · '+morale+' SK'+(queued?' · Đã lệnh':'');\n  put(b,label);b.disabled=disabled;b.dataset.nlR3Ready=String(ready&&!queued&&!battle.autoSkills&&!battle.finished);\n  b.setAttribute('aria-label',u.name+', '+morale+' sĩ khí'+(queued?', đã phát lệnh':ready?', đủ sĩ khí':', chưa đủ sĩ khí'));\n  b.title=(u.skill||'Chiến pháp')+' — '+(u.hp<=0?'Đã rút khỏi trận':queued?'Chờ lượt native':battle.autoSkills?'Tắt Auto để phát lệnh':ready?'Bấm để phát lệnh ở lượt của tướng':'Cần 100 sĩ khí');\n }\n const superButton=tools.querySelector('[data-p6-super]');\n if(superButton){superButton.disabled=!!battle.finished||!!battle.p6SuperUsed||game.grain<600||game.iron<220;put(superButton,battle.p6SuperUsed?'Đã dùng Hiệu Lệnh':'Hiệu Lệnh · 600 lương / 220 sắt');}\n}\ndocument.addEventListener('click',e=>{\n const b=e.target.closest?.('[data-nl-r3-pace]');if(!b||b.disabled||!battle||battle.replay||battle.finished)return;\n e.preventDefault();const p=nlR3Pace(battle);\n if(b.dataset.nlR3Pace==='pause'){p.paused=!p.paused;p.step=false;}\n else if(b.dataset.nlR3Pace==='step'&&p.paused)p.step=true;\n // Never invoke stepBattle directly from a DOM click: let the existing\n // animation scheduler and VFX phase guard finish the current action.\n nlR3SyncBattleControls();\n});\nfunction drawBattle(now){\n if(!battle){battleAnimationActive=false;return;}\n if(battle.replay){if(battle.playing&&Date.now()>=battle.next){p2LoadReplayFrame(battle.replayIndex+1);battle.next=Date.now()+Math.max(160,1100/battle.speed);}drawScene(now);}\n else{const p=nlR3Pace(battle);if(!battle.finished&&(!p.paused||p.step)&&Date.now()>=battle.next){p.step=false;stepBattle();if(battle)battle.next=Date.now()+Math.max(170,1100/battle.speed);}drawScene(now);nlR3SyncBattleControls();}\n if(battle&&(battle.replay||!battle.finished))requestAnimationFrame(drawBattle);else battleAnimationActive=false;\n}".encode("utf-8"),"native action pacing and CLTQ HUD")
replace("else if(t.dataset.clAuto&&battle?.mode==='cltq'){battle.autoSkills=!battle.autoSkills;renderBattleShell();}".encode("utf-8"),"else if(t.dataset.clAuto&&battle?.mode==='cltq'){if(battle.finished||battle.replay)return;battle.autoSkills=!battle.autoSkills;nlR3SyncBattleControls();}".encode("utf-8"),"native auto toggle without canvas remount")
art["tacticalR3"]={"livePause":"between native actions","singleStep":"native scheduler only","manualSkillMode":"CLTQ only","manualTargeting":False,"nativeCommandCost":{"grain":600,"iron":220},"ruleDelta":False,"visualStatus":"OPEN"}
(OUT/"ad-art/reset-art-receipt.json").write_text(json.dumps(art,indent=2))

# R4: unify supported CLTQ troop presentation; no changes to native commands or settlement.
replace("  if(!b||b.mode==='cltq')return;".encode("utf-8"),"  if(!b)return;".encode("utf-8"),"CLTQ warm exact troop models")
replace(" const nlwB4AncientEligible=b=>b?.mode==='campaign'&&b?.nlContentC?.kind!=='naval';".encode("utf-8")," const nlwB4AncientEligible=b=>(b?.mode==='campaign'||(b?.mode==='cltq'&&b?.cltq?.kind==='field'))&&b?.nlContentC?.kind!=='naval';".encode("utf-8"),"CLTQ field landscape eligibility")
replace(" const desktop=land&&!!document.querySelector('.nl-side-battle-cards');".encode("utf-8")," const desktop=(land&&!!document.querySelector('.nl-side-battle-cards'))||(ancient&&battle?.mode==='cltq'&&matchMedia('(min-width:1000px) and (min-aspect-ratio:4/3)').matches);".encode("utf-8"),"CLTQ field crop uses existing camera")
replace(" const sceneDesktop=!!document.querySelector('.nl-side-battle-cards');".encode("utf-8")," const sceneDesktop=!!document.querySelector('.nl-side-battle-cards')||(battle?.mode==='cltq'&&matchMedia('(min-width:1000px) and (min-aspect-ratio:4/3)').matches);".encode("utf-8"),"CLTQ field prefers ancient source")
replace("if(paintDesktop()&&battle?.mode!=='cltq'&&battle?.nlContentC?.kind!=='naval'){".encode("utf-8"),"if((paintDesktop()||battle?.mode==='cltq')&&battle?.nlContentC?.kind!=='naval'){".encode("utf-8"),"CLTQ contact shadow")
replace("const oldDraw=drawUnit;\ndrawUnit=function(ctx,u,now){\n if(!u||!battle||battle.mode==='cltq'||!Number.isFinite(now))return oldDraw.apply(this,arguments);\n paintFrame(now);insideCombatPaint=true;\n try{\n  const pos=coords(u);if(!pos||!Number.isFinite(pos.x)||!Number.isFinite(pos.y))return oldDraw.apply(this,arguments);\n  const v=visual(u,now);\n  const display=premiumSquad(ctx,u,now,pos,v)||sourceSquad(ctx,u,now,pos,v);\n  if(!display){if(window.__P2_ENABLE_QA__)troopScaleStats.legacy++;companions(ctx,u,now,pos,v);oldDraw.apply(this,arguments);}\n  effects(ctx,u,now,display||pos,v);\n  btDrawIdentity(ctx,u,display||pos);\n }finally{insideCombatPaint=false;}\n};".encode("utf-8"),"const oldDraw=drawUnit;\n// Shared source-backed renderer. CLTQ keeps its own formation projection,\n// native action/VFX policy and unknown/special-unit fallback.\nconst r4BattlePaintReceipts=new WeakMap();\nfunction r4PaintReceipt(u,mode,model){\n if(!window.__P2_ENABLE_QA__||!battle)return;\n let data=r4BattlePaintReceipts.get(battle);if(!data){data={mode:battle.mode,units:{},sharedDraws:0,fallbackDraws:0};r4BattlePaintReceipts.set(battle,data);}\n const key=u.team+':'+u.slot,entry=data.units[key]||={id:u.id,name:u.name,team:u.team,slot:u.slot,troop:u.troop,sourceId:u.nlMobileTroop?.id??u.nlMobileSource?.troopId??null,elite:u.nlMobileElite?.id??null,model:model?.id??null,shared:0,fallback:0};\n if(mode==='shared'){entry.shared++;data.sharedDraws++;}else{entry.fallback++;data.fallbackDraws++;}\n}\nif(window.__P2_ENABLE_QA__)window.__NL_R4_BATTLE_PAINT__=()=>r4BattlePaintReceipts.get(battle)||null;\ndrawUnit=function(ctx,u,now){\n if(!u||!battle||!Number.isFinite(now))return oldDraw.apply(this,arguments);\n const cl=battle.mode==='cltq';\n const model=cl?premiumModel(u):null;\n // No inferred family substitute for a source unit rejected by the resolver.\n if(cl&&(!model||battle.nlContentC?.kind==='naval'||!premiumReady())){\n  r4PaintReceipt(u,'fallback',model);return oldDraw.apply(this,arguments);\n }\n paintFrame(now);insideCombatPaint=true;\n try{\n  const pos=coords(u);if(!pos||!Number.isFinite(pos.x)||!Number.isFinite(pos.y))return oldDraw.apply(this,arguments);\n  const v=visual(u,now);\n  const display=premiumSquad(ctx,u,now,pos,v)||(!cl&&sourceSquad(ctx,u,now,pos,v));\n  if(!display){if(window.__P2_ENABLE_QA__)troopScaleStats.legacy++;if(cl)r4PaintReceipt(u,'fallback',model);else companions(ctx,u,now,pos,v);oldDraw.apply(this,arguments);}\n  else if(cl&&u.hp>0)r4PaintReceipt(u,'shared',model);\n  // Campaign source VFX remain untouched; CLTQ retains its native\n  // p41 aura/trajectory hooks and does not add campaign effect layers.\n  if(!cl)effects(ctx,u,now,display||pos,v);\n  btDrawIdentity(ctx,u,display||pos);\n }finally{insideCombatPaint=false;}\n};".encode("utf-8"),"shared unit renderer and per-battle evidence")
art["tacticalR4"]={"sharedRenderer":"native premium48/locked original sprites","unsupportedUnits":"native fallback, measured separately","cltqCoords":"unchanged","cltqEffects":"native aura/trajectory retained; no extra campaign effects","fieldTerrain":"existing ancient-pve-r1 for native field kind only","modeRulesChanged":False,"visualStatus":"OPEN"}
(OUT/"ad-art/reset-art-receipt.json").write_text(json.dumps(art,indent=2))

inverse=candidate
for label,before,after in reversed(edits):
    assert inverse.count(after)==1,label
    inverse=inverse.replace(after,before,1)
assert inverse==original
(OUT/"professional.html").write_bytes(candidate)
census=list(EVIDENCE.rglob("presentation-source-census.json"));assert len(census)==1,census
shutil.copy2(census[0],OUT/"presentation-source-census.json")
direction.update({"candidateSha256":sha(candidate),"visualStatus":"OWNER_REJECTED_BASELINE_RESET_CANDIDATE_OPEN","recovery":{"mode":"EXACT_R11_PRESENTATION_RESET","baseCommit":BASE,"releaseCommit":HEAD,"baseRun":53163310397,"basePlayerArtifact":18411996117,"baseHtmlSha256":sha(original),"retainedLauncherSha256":delivery["launcherSha256"],"assetCount":len(assets),"exactInverseToBase":True,"gameplayDelta":False,"sourceCensus":"R1.1 historical baseline","art":art,"edits":[{"path":label,"beforeSha256":sha(before),"afterSha256":sha(after)} for label,before,after in edits]}})
(OUT/"direction-receipt.json").write_text(json.dumps(direction,ensure_ascii=False,indent=2))
print("FIELD_COMMAND_RESET",json.dumps(direction["recovery"]),flush=True)
