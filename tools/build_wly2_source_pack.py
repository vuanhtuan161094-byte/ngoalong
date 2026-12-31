#!/usr/bin/env python3
"""Build the authorized WLY2 source asset library from hash-pinned originals.
All indexed binary resources retained in cache; only image derivatives embedded.
No source Lua execution or changes to combat state.
"""
import argparse, base64, hashlib, io, json, math, plistlib, re, urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from PIL import Image

ROOT=Path(__file__).resolve().parents[1]
PIN="2270db0984a6455cf3b0f33b553fb80d97d91da8"
BASE="https://raw.githubusercontent.com/MatrixHan/-111111/"+PIN+"/"

def nums(s): return [int(float(n)) for n in re.findall(r"-?\d+(?:\.\d+)?",s)]
def natural(s): return [int(n) if n.isdigit() else n for n in re.split(r"(\d+)",s)]
def pack_image(raw,meta,cell,normalize_soldier=False):
    with Image.open(io.BytesIO(raw)) as original:
        im=original.convert("RGBA")
    entries=sorted(meta,key=natural) if meta else ["static"]
    cols=min(8,len(entries)); rows=math.ceil(len(entries)/cols)
    sheet=Image.new("RGBA",(cols*cell,rows*cell))
    index={}
    source_frames=[]
    # Keep a stable crop per action to eliminate the huge source-canvas
    # transparency while retaining animation alignment between adjacent cels.
    unions={}
    def action_of(key):
        match=re.search(r"_(idle|stand|move|attack|skill|hit|death|retreat)\d*\.png$",key,re.I)
        return match.group(1).lower() if match else "other"
    for key in entries:
        if meta:
            m=meta[key]
            x,y,_,_=nums(m["textureRect"])
            tw,th=nums(m["spriteSize"])
            fw,fh=nums(m["spriteSourceSize"])
            ox,oy=nums(m["spriteOffset"])
            rot=m["textureRotated"]
            sw,sh=(th,tw) if rot else (tw,th)
            if min(fw,fh,sw,sh)<=0 or x<0 or y<0 or x+sw>im.width or y+sh>im.height:
                raise ValueError("Invalid source rectangle "+key)
            cel=im.crop((x,y,x+sw,y+sh))
            if rot: cel=cel.transpose(Image.Transpose.ROTATE_90)
            canvas=Image.new("RGBA",(fw,fh))
            canvas.paste(cel,(round((fw-tw)/2+ox),round((fh-th)/2-oy)))
        else: canvas=im.copy()
        source_frames.append(canvas)
        if normalize_soldier:
            # Real opaque pixels occupy ~10px inside the old 96px cell.
            # Use the unscaled source alpha, not the compressed WebP fringe.
            bounds=canvas.getchannel("A").point(lambda a:255 if a>=24 else 0).getbbox()
            if bounds:
                action=action_of(key)
                old=unions.get(action)
                unions[action]=bounds if old is None else (
                    min(old[0],bounds[0]),min(old[1],bounds[1]),
                    max(old[2],bounds[2]),max(old[3],bounds[3]))
    effective=[]
    for i,(key,canvas) in enumerate(zip(entries,source_frames)):
        if normalize_soldier:
            bounds=unions.get(action_of(key))
            if bounds:
                pad=max(2,round(max(bounds[2]-bounds[0],bounds[3]-bounds[1])*.08))
                bounds=(max(0,bounds[0]-pad),max(0,bounds[1]-pad),
                        min(canvas.width,bounds[2]+pad),min(canvas.height,bounds[3]+pad))
                canvas=canvas.crop(bounds)
        if normalize_soldier:
            # PIL.thumbnail never enlarges small sprites. Explicit resizing is
            # essential here; several WLY2 infantry frames are only ~60 source
            # pixels high after trimming their oversized logical canvas.
            scale=min((cell-12)/max(canvas.width,1),(cell-12)/max(canvas.height,1))
            canvas=canvas.resize((max(1,round(canvas.width*scale)),
                                  max(1,round(canvas.height*scale))),Image.Resampling.LANCZOS)
        else:
            canvas.thumbnail((cell,cell),Image.Resampling.LANCZOS)
        sheet.paste(canvas,((i%cols)*cell+(cell-canvas.width)//2,(i//cols)*cell+cell-canvas.height))
        index[key]=i
        if normalize_soldier:
            box=canvas.getchannel("A").point(lambda a:255 if a>=24 else 0).getbbox()
            if box: effective.append(max(box[2]-box[0],box[3]-box[1]))
    if normalize_soldier and (len(effective)<6 or sorted(effective)[len(effective)//2]<45):
        raise ValueError("Source soldier cel remains too small after normalization")
    buf=io.BytesIO()
    sheet.save(buf,format="WEBP",quality=85,method=4)
    return {"webp":base64.b64encode(buf.getvalue()).decode(),"cell":cell,"cols":cols,"frames":len(entries)},index


# R20: read the exact retained source PNG, not a resized derivative.
# The source texture may contain rotated rectangles. Retain source logical
# canvas and offsets, while reproducing the existing 128px layout normalized
# to the actual drawing rectangle. No pixel resampling or new art in this pack.
HD_EFFECT_IDS = ["TX_sf_0152","TX_hit_0152","TX_sf_0165","TX_hit_0165","TX_hit_0371","TX_hit_0129","TX_sf_0130","TX_tiebi_BUFF","TX_zhongdu_BUFF","TX_shiqi_BUFF","TX_juqi_BUFF","TX_sf_0122","TX_hit_0122","TX_skill_0015","TX_sf_0104","TX_sf_0106","TX_sf_0108","TX_sf_0111","TX_sf_0125","TX_sf_0138","TX_sf_0147","TX_sf_0154","TX_sf_0159","TX_sf_0371","TX_hit_0104","TX_hit_0106","TX_hit_0108","TX_hit_0109","TX_hit_0115","TX_hit_0118","TX_hit_0125","TX_hit_0138","TX_hit_0145","TX_hit_0146","TX_hit_0154","TX_hit_0157","TX_hit_0201","TX_hit_1082","TX_hit_1052","TX_hit1_0111","TX_hit_0057","TX_skill_0027"]
def native_hd_effects(cache, registry, ids=HD_EFFECT_IDS):
    result={}
    for name in ids:
        rel="project_wly2_lua_client/res/animation/effect/"+name
        png=(cache/(rel+".png")).read_bytes()
        plist=(cache/(rel+".plist")).read_bytes()
        manifest=registry["assets"][name]
        for raw,key in ((png,"png"),(plist,"plist")):
            got=hashlib.sha1(("blob "+str(len(raw))+"\0").encode()+raw).hexdigest()
            if got!=manifest[key]:raise ValueError("R20 source blob mismatch "+name+" "+key)
        with Image.open(io.BytesIO(png)) as im:
            width,height=im.size
            im.verify()
        meta=plistlib.loads(plist)["frames"]
        frames=[]
        for key in sorted(meta,key=natural):
            m=meta[key]
            x,y,_,_=nums(m["textureRect"])
            tw,th=nums(m["spriteSize"])
            fw,fh=nums(m["spriteSourceSize"])
            ox,oy=nums(m["spriteOffset"])
            rotated=bool(m["textureRotated"])
            sw,sh=(th,tw) if rotated else (tw,th)
            if min(tw,th,fw,fh)<=0 or x<0 or y<0 or x+sw>width or y+sh>height:
                raise ValueError("R20 invalid source frame "+name+" "+key)
            px=round((fw-tw)/2+ox);py=round((fh-th)/2-oy)
            # Source packer aligned its thumbnail at bottom-center. Compute
            # the same integer thumbnail size and placement using Pillow,
            # without sampling any original pixels.
            with Image.new("L",(fw,fh)) as logical:
                logical.thumbnail((128,128),Image.Resampling.NEAREST)
                lw,lh=logical.size
            sx,sy=lw/fw,lh/fh
            dx=((128-lw)//2+px*sx)/128;dy=(128-lh+py*sy)/128
            dw=tw*sx/128;dh=th*sy/128
            # Clip at original logical canvas exactly as the old paste did.
            # All selected source cels should be contained; fail rather than
            # silently change the authored geometry.
            if px<0 or py<0 or px+tw>fw or py+th>fh:
                raise ValueError("R20 source logical clipping requires explicit adapter "+name+" "+key)
            frames.append({"key":key,"rect":[x,y,sw,sh],"rotated":rotated,"dst":[dx,dy,dw,dh],"source":[fw,fh,ox,oy,tw,th]})
        result[name]={"png":base64.b64encode(png).decode(),"sha256":hashlib.sha256(png).hexdigest(),
                      "sourceTexture":[width,height],"frames":frames,"sourceFrameMs":1000/12,
                      "bytes":len(png),"classification":"EXACT_SOURCE_PNG_RECTANGLES"}
    return result

def main():
    ap=argparse.ArgumentParser()
    ap.add_argument("--cache",type=Path,required=True)
    ap.add_argument("--out",type=Path,required=True)
    args=ap.parse_args()
    inv=json.loads((ROOT/"data/ngoalong_external_reference_inventory_20261127.json").read_text())
    files={f["path"]:f for g in inv["inventory"] for f in g["files"] if "/res/animation/" in f["path"]}
    def pull(path):
        f=files[path]; target=args.cache/path
        def ok(b): return len(b)==f["bytes"] and hashlib.sha1(("blob "+str(len(b))+chr(0)).encode()+b).hexdigest()==f["blob_sha"]
        if target.exists() and ok(target.read_bytes()): return
        with urllib.request.urlopen(urllib.request.Request(BASE+path,headers={"User-Agent":"Ngoalong-WLY2-production"}),timeout=90) as r:
            b=r.read(f["bytes"]+1)
        if not ok(b): raise ValueError("Hash mismatch "+path)
        target.parent.mkdir(parents=True,exist_ok=True);target.write_bytes(b)
    with ThreadPoolExecutor(max_workers=6) as ex:
        for _ in ex.map(pull,files): pass
    output={"schema":1,"pin":PIN,"rawFiles":len(files),"soldiers":{},"effects":{},"gaps":[]}
    def read(p): return (args.cache/p).read_bytes()
    for path in sorted(p for p in files if p.endswith(".png")):
        stem=path[:-4]; name=Path(stem).name; soldier="/soldier/" in path
        try:
            meta=plistlib.loads(read(stem+".plist"))["frames"] if stem+".plist" in files else None
            atlas,index=pack_image(read(path),meta,96 if soldier else 128,normalize_soldier=soldier)
            if soldier and stem+".txt" in files:
                clips={}
                for line in read(stem+".txt").decode("utf-8-sig").splitlines():
                    if not line.strip():continue
                    action,rest=line.split(":",1); names=rest.split(";",1)[0].split(",")
                    keys=[name+"_"+n.strip()+".png" for n in names]
                    good=[index[k] for k in keys if k in index]
                    if len(good)!=len(keys): output["gaps"].append({"id":name,"action":action,"missing":[k for k in keys if k not in index]})
                    if good: clips[action]=good
                if not clips.get("idle") or not clips.get("attack"): raise ValueError("essential clip missing")
                atlas["clips"]=clips
                atlas["normalized"]=True
                output["soldiers"][name]=atlas
            else:
                output["effects"][name]=atlas
        except Exception as e:
            output["gaps"].append({"id":name,"error":str(e)})
    if len(output["soldiers"])!=28: raise ValueError("Expected 28 directional troop atlases; got "+str(len(output["soldiers"])))
    if not output["effects"]: raise ValueError("No effects packed")
    args.out.parent.mkdir(parents=True,exist_ok=True)
    args.out.write_text(json.dumps(output,separators=(",",":")),encoding="utf-8")
    report={k:v for k,v in output.items() if k not in ("soldiers","effects")}
    report.update(soldiers=len(output["soldiers"]),effects=len(output["effects"]),bytes=args.out.stat().st_size)
    args.out.with_suffix(".report.json").write_text(json.dumps(report,indent=2),encoding="utf-8")
    print(json.dumps(report))
if __name__=="__main__": main()
