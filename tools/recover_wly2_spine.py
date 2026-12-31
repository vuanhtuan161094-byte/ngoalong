#!/usr/bin/env python3
"""Private WLY2 Spine 3.6 source idle evaluation. Preserve raw source hashes.
Render authentic poses, not fake parallax. Do not ship a third-party runtime binary."""
import base64,hashlib,io,json,math,re,subprocess,sys,tempfile,time,urllib.request,urllib.parse
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
import numpy as np
ROOT=Path(__file__).resolve().parents[1]
PIN="2270db0984a6455cf3b0f33b553fb80d97d91da8"
RUNTIME="654c20e5b0e523040b6366bbd1042510d2645134"
BASE="https://raw.githubusercontent.com/MatrixHan/-111111/"+PIN+"/"
# Strict source name matches; donor identities must remain preview-only.
NAMES={"caocao":"Tào Tháo","caoxiu":"Tào Hưu","caozhi":"Tào Thực","diaochan":"Điêu Thuyền","dongzhuo":"Đổng Trác","gaolan":"Cao Lãm","gongsunzan":"Công Tôn Toản","guanxing":"Quan Hưng","handang":"Hàn Đương","hansui":"Hàn Toại","huanggai":"Hoàng Cái","huaxiong":"Hoa Hùng","jiling":"Kỷ Linh","jushou":"Thư Thụ","liaohua":"Liêu Hóa","liubiao":"Lưu Biểu","masu":"Mã Tốc","mateng":"Mã Đằng","mayunlu":"Mã Vân Lộc","peiyuanshao":"Bùi Nguyên Thiệu","shamoke":"Sa Ma Kha","shenpei":"Thẩm Phối","sunjian":"Tôn Kiên","wenchou":"Văn Sú","yuanshao":"Viên Thiệu","yuanshu":"Viên Thuật","zhangjiao":"Trương Giác","zhangliang":"Trương Lương","zhangren":"Trương Nhiệm","zhenji":"Chân Cơ","zhoucang":"Chu Thương","zhoutai":"Chu Thái","zhuran":"Chu Nhiên","bocai":"Ba Tài","dengmao":"Đặng Mậu","caiwenji":"Thái Văn Cơ","huangyueying":"Hoàng Nguyệt Anh","yanbo":"Dương Bách","wangyi":"Vương Dị"}
FOLDER_NAMES={"baosanniang":"Bào Tam Nương","zhugeliang":"Gia Cát Lượng","luxun":"Lục Tốn","pangtong":"Bàng Thống","maliang":"Mã Lương","xushu":"Từ Thứ","wangyun":"Vương Doãn","zhangbao":"Trương Bảo","zhangliao":"Trương Liêu","zhangning":"Trương Ninh","zhurong":"Chúc Dung","yufan":"Ngu Phiên","huangfusong":"Hoàng Phủ Tung","huangpusong":"Hoàng Phủ Tung","yangbo":"Dương Bách","suonu":"Tác Nô"}
def fetch(f,cache):
    dest=cache/f["path"]
    def valid(b):return len(b)==f["bytes"] and hashlib.sha1(("blob "+str(len(b))+"\0").encode()+b).hexdigest()==f["sha"]
    if dest.exists() and valid(dest.read_bytes()):return dest
    for attempt in range(4):
        try:
            req=urllib.request.Request(BASE+urllib.parse.quote(f["path"],safe="/"),headers={"User-Agent":"Ngoalong-source-evaluation"})
            with urllib.request.urlopen(req,timeout=120) as res:b=res.read(f["bytes"]+1)
            if not valid(b):raise ValueError("source hash mismatch "+f["path"])
            dest.parent.mkdir(parents=True,exist_ok=True);dest.write_bytes(b);return dest
        except Exception:
            if attempt==3:raise
            time.sleep(2**attempt)
def straight(im):
    a=np.asarray(im.convert("RGBA")).astype(np.float32);alpha=a[:,:,3:4]
    a[:,:,:3]=np.where(alpha>0,np.minimum(255,a[:,:,:3]*255/np.maximum(alpha,1)),0)
    return Image.fromarray(np.rint(a).astype(np.uint8),"RGBA")
def sheet_bytes(frames):
    cols=min(4,len(frames));rows=math.ceil(len(frames)/cols);sheet=Image.new("RGBA",(384*cols,512*rows))
    for i,im in enumerate(frames):sheet.paste(im,(i%cols*384,i//cols*512))
    out=io.BytesIO();sheet.save(out,format="WEBP",quality=88,alpha_quality=100,method=3)
    return cols,out.getvalue()
def main():
    out=Path(sys.argv[1]);cache=Path(sys.argv[2]);runtime=Path(sys.argv[3]).resolve();out.mkdir(parents=True,exist_ok=True);cache.mkdir(parents=True,exist_ok=True)
    registry=json.loads((ROOT/"data/ngoalong/references/wly2_native_vfx_source_v1.json").read_text())
    groups={}
    for f in registry["inventory"]:
        if "/res/animation/spine/" in f["path"]:
            name=f["path"].split("/spine/",1)[1].split("/")[0];groups.setdefault(name,[]).append(f)
    sets={k:v for k,v in groups.items() if any(re.search(r"\.skel(?:\.bytes)?$",f["path"]) for f in v) and any(re.search(r"\.atlas(?:\.txt)?$",f["path"]) for f in v)}
    assert len(sets)==56 and sum(len(v) for v in sets.values())==168,(len(sets),sum(len(v) for v in sets.values()))
    files=[f for v in sets.values() for f in v]
    with ThreadPoolExecutor(max_workers=6) as ex:list(ex.map(lambda f:fetch(f,cache),files))
    source_manifest={"pin":PIN,"runtimePin":RUNTIME,"groups":len(groups),"completeSets":len(sets),"staticOnly":len(groups)-len(sets),"files":files,"bytes":sum(f["bytes"] for f in files)}
    (out/"source-manifest.json").write_text(json.dumps(source_manifest,indent=2))
    assert subprocess.check_output(["git","-C",str(runtime),"rev-parse","HEAD"],text=True).strip()==RUNTIME
    (out/"SPINE-RUNTIME-LICENSE.txt").write_bytes((runtime/"LICENSE").read_bytes())
    build=out/"native-build";build.mkdir(exist_ok=True);core=runtime/"spine-c/spine-c";sfml=runtime/"spine-sfml/src";objects=[]
    for f in sorted((core/"src/spine").glob("*.c")):
        obj=build/(f.stem+".o");subprocess.run(["gcc","-O2","-I",str(core/"include"),"-c",str(f),"-o",str(obj)],check=True);objects.append(str(obj))
    exe=(build/"idle-preview").resolve()
    subprocess.run(["g++","-std=c++17","-O2","-DSPINE_MESH_VERTEX_COUNT_MAX=65536","-I",str(core/"include"),"-I",str(sfml),str(ROOT/"tools/wly2_spine_preview.cpp"),str(sfml/"spine/spine-sfml.cpp"),*objects,"-lsfml-graphics","-lsfml-window","-lsfml-system","-lm","-o",str(exe)],check=True)
    clips={};receipts=[];firsts={};banks=out/"banks";banks.mkdir(exist_ok=True)
    for name,fs in sets.items():
        skel=next(cache/f["path"] for f in fs if re.search(r"\.skel(?:\.bytes)?$",f["path"]))
        atlas=next(cache/f["path"] for f in fs if re.search(r"\.atlas(?:\.txt)?$",f["path"]))
        ver=re.search(rb"3\.6\.\d+",skel.read_bytes()[:128])
        row={"id":name,"version":ver.group().decode() if ver else None,"sourceFiles":len(fs),"sourceBytes":sum(f["bytes"] for f in fs)}
        try:
            if not ver:raise ValueError("unsupported source binary version")
            with tempfile.TemporaryDirectory() as td:
                run=subprocess.run([str(exe),str(atlas.resolve()),str(skel.resolve()),td],capture_output=True,text=True,timeout=180)
                if run.returncode:raise ValueError((run.stderr or run.stdout or "native renderer exited")[-600:])
                native=json.loads((Path(td)/"native.json").read_text());n=native["frames"];ims=[straight(Image.open(Path(td)/f"{i}.png")) for i in range(n)]
                if not all(im.getchannel("A").getbbox() for im in ims):raise ValueError("blank native frame")
                distinct=len({hashlib.sha256(im.tobytes()).hexdigest() for im in ims})
                if distinct<2:raise ValueError("native idle has no changing frames")
                firsts[name]=ims[0].copy();descriptors=[]
                for start in range(0,n,16):
                    cols,raw=sheet_bytes(ims[start:start+16]);filename=f"{name}-{start//16}.webp";(banks/filename).write_bytes(raw)
                    descriptors.append({"file":filename,"start":start,"count":min(16,n-start),"cols":cols,"sha256":hashlib.sha256(raw).hexdigest(),"bytes":len(raw)})
                clips[name]={"id":name,"name":NAMES.get(name,FOLDER_NAMES.get(name,name)),"frames":n,"duration":native["duration"],"width":384,"height":512,"banks":descriptors,"binding":"SOURCE_NAME_MATCH" if name in NAMES else "FOLDER_ID_PREVIEW_ONLY","darkTint":native["darkTint"]}
                row.update(native,distinctFrames=distinct,status="RENDERED",binding=clips[name]["binding"])
        except Exception as e:row.update(status="HOLD",error=str(e))
        receipts.append(row);print("SPINE_NATIVE_IDLE",json.dumps(row,ensure_ascii=False),flush=True)
    runtime_clips={}
    for k,v in clips.items():
        if v["binding"]!="SOURCE_NAME_MATCH" or v["darkTint"]:continue
        runtime_clips[k]={**v,"banks":[{**b,"uri":"data:image/webp;base64,"+base64.b64encode((banks/b["file"]).read_bytes()).decode()} for b in v["banks"]]}
    pack={"clips":runtime_clips,"sourcePin":PIN,"runtimePin":RUNTIME,"classification":"BAKED_NATIVE_IDLE_3_6_PRIVATE_PREVIEW"}
    (out/"hero-pack.json").write_text(json.dumps(pack,ensure_ascii=False,separators=(",",":")))
    report={"sourceSets":len(sets),"recoveredFiles":len(files),"rendered":len(clips),"integratedCandidates":len(runtime_clips),"frames":sum(v["frames"] for v in clips.values()),"holds":[r for r in receipts if r["status"]!="RENDERED"],"records":receipts,"packBytes":(out/"hero-pack.json").stat().st_size}
    (out/"spine-receipt.json").write_text(json.dumps(report,ensure_ascii=False,indent=2))
    (out/"gallery-data.json").write_text(json.dumps(clips,ensure_ascii=False))
    gallery=ROOT/"engine-v2/art-direction/professional/spine-gallery.html"
    (out/"gallery.html").write_text(gallery.read_text().replace("/*DATA*/null",json.dumps(clips,ensure_ascii=False,separators=(",",":"))))
    font=ImageFont.load_default();names=list(firsts)
    for offset in range(0,len(names),12):
        im=Image.new("RGB",(1200,900),(24,21,28));draw=ImageDraw.Draw(im)
        for i,k in enumerate(names[offset:offset+12]):
            a=firsts[k].copy();a.thumbnail((286,264));x=(i%4)*300;y=(i//4)*300;im.paste(a,(x+(300-a.width)//2,y+4),a);draw.text((x+8,y+278),k,fill=(245,223,185),font=font)
        im.save(out/f"spine-contact-{offset//12+1:02}.jpg",quality=92)
    if clips:
        proc=subprocess.Popen(["ffmpeg","-y","-loglevel","error","-f","rawvideo","-pix_fmt","rgb24","-s","1200x900","-r","12","-i","-","-c:v","libx264","-pix_fmt","yuv420p","-crf","19",str(out/"spine-source-idles.mp4")],stdin=subprocess.PIPE)
        for offset in range(0,len(clips),12):
            group=list(clips.values())[offset:offset+12];loaded={}
            for v in group:
                for b in v["banks"]:loaded[b["file"]]=Image.open(banks/b["file"]).convert("RGBA")
            for t in range(48):
                im=Image.new("RGB",(1200,900),(24,21,28));draw=ImageDraw.Draw(im)
                for i,v in enumerate(group):
                    n=int(t/12/v["duration"]*v["frames"])%v["frames"];b=v["banks"][n//16];k=n-b["start"];sheet=loaded[b["file"]];sx=k%b["cols"]*384;sy=k//b["cols"]*512
                    cel=sheet.crop((sx,sy,sx+384,sy+512));cel.thumbnail((286,264));x=i%4*300;y=i//4*300;im.paste(cel,(x+(300-cel.width)//2,y+4),cel);draw.text((x+8,y+278),v["id"],fill=(245,223,185),font=font)
                proc.stdin.write(im.tobytes())
            for im in loaded.values():im.close()
        proc.stdin.close()
        if proc.wait():raise RuntimeError("source preview video encoding failed")
    print("SPINE_RECOVERY_SUMMARY",json.dumps({k:v for k,v in report.items() if k not in ("records","holds")}),flush=True)
    if not clips or not runtime_clips:raise RuntimeError("No usable source idle render")
if __name__=="__main__":main()
