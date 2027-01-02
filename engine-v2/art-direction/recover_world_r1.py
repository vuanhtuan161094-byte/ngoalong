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
