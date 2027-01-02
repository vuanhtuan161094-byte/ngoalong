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
# The previous region painting is an existing authorized project asset, not
# recovered client art. Use the original image without any generated replacement.
land_raw=Path("assets/p5/cl-p5-region-map.webp").read_bytes()
assert sha(land_raw)=="84e366e644078bc53f7b2def7ed4f8ec3035f0a5197728d5dbbfca713ebe7fc5"
(OUT/"ad-art/reset-region.webp").write_bytes(land_raw)
# Identify the actual native E04 background from the retained player.
# The hash-pinned known source is used only when it is referenced by that HTML.
known="5ae8fd7960b71c14cd9920250248df328348da9140c2e55dc22789aa3de448dc.webp"
center_raw=None
match=re.search(rb"__NL_E04_CITY_PACK__\s*=\s*(\{)",original)
if match:
    try:
        pack=json.JSONDecoder().raw_decode(original[match.start(1):].decode("utf-8"))[0]
        bg=pack["background"]
        if bg.startswith("data:image/"):
            center_raw=base64.b64decode(bg.split(",",1)[1],validate=True)
        else:
            key=re.search(r"[0-9a-f]{64}\.webp",bg)
            if key:
                p=SRC/"nl-assets"/key.group(0)
                center_raw=p.read_bytes();assert sha(center_raw)==p.stem
    except (ValueError,KeyError,AttributeError): pass
if center_raw is None:
    assert known.encode() in original and (SRC/"nl-assets"/known).is_file(),"native city master not proven"
    center_raw=(SRC/"nl-assets"/known).read_bytes()
    assert sha(center_raw)==Path(known).stem
center=Image.open(io.BytesIO(center_raw)).convert("RGB")
assert abs(center.width/center.height-1672/941)<.02,center.size
height=center.height;width=round(height*2.48)
pad=(width-center.width)//2;overlap=round(height*.065)
land=Image.open(io.BytesIO(land_raw)).convert("RGB")
land=land.resize((round(land.width*height/land.height),height),Image.Resampling.LANCZOS)
canvas=Image.new("RGB",(width,height))
# A single physical composition from sharp source pixels; only outer terrain
# is color-matched. A narrow irregular seam preserves the main painting.
def grade(tile,edge):
    ref=ImageStat.Stat(edge).mean
    avg=ImageStat.Stat(tile.crop((max(0,tile.width-overlap),0,tile.width,height))).mean
    factors=[min(1.22,max(.72,r/max(1,a))) for r,a in zip(ref,avg)]
    channels=tile.split()
    return Image.merge("RGB",tuple(ch.point(lambda v,k=k:min(255,round(v*k))) for ch,k in zip(channels,factors)))
span=pad+overlap
left=grade(land.crop((0,0,span,height)),center.crop((0,0,overlap,height)))
rightwidth=width-pad-center.width+overlap
right=grade(land.crop((land.width-rightwidth,0,land.width,height)),center.crop((center.width-overlap,0,center.width,height)))
canvas.paste(left,(0,0));canvas.paste(right,(pad+center.width-overlap,0))
mask=Image.new("L",center.size,255);px=mask.load()
for y in range(height):
    n=max(2,min(overlap,round(overlap*(.8+.13*math.sin(y/41)+.06*math.sin(y/83)))))
    for x in range(n):
        t=x/(n-1);value=round(255*t*t*(3-2*t))
        px[x,y]=px[center.width-1-x,y]=value
canvas.paste(center,(pad,0),mask)
assert canvas.crop((pad+overlap,0,pad+center.width-overlap,height)).tobytes()==center.crop((overlap,0,center.width-overlap,height)).tobytes()
plate=OUT/"ad-art/reset-city-panorama.webp"
canvas.save(plate,"WEBP",lossless=True,method=6)
art={"status":"CANDIDATE_VISUAL_REVIEW_REQUIRED","citySourceSha256":sha(center_raw),"citySourceDimensions":list(center.size),"regionSourceSha256":sha(land_raw),"panoramaDimensions":[width,height],"centerOffset":[pad,0],"centerUnscaled":True,"centerCorePixelParity":True,"maxSeamOverlapPixels":overlap,"panoramaSha256":sha(plate.read_bytes()),"newImageGeneration":False}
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
new=b"prop(scene,'background-image','var(--nl-reset-city-composite,var(--e04-shared-background))','important');prop(scene,'background-size','var(--nl-reset-city-fit,contain)','important');"
replace(old,new,"native E04 display binding only")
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
