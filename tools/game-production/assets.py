"""Non-destructive asset production CLI; never overwrite originals."""
import argparse, hashlib, json, math
from pathlib import Path
from PIL import Image, ImageDraw
from rectpack import newPacker
def files(src):
    p=Path(src)
    return [p] if p.is_file() else sorted(x for x in p.rglob("*") if x.is_file() and x.suffix.lower() in {".png",".webp",".jpg",".jpeg",".gif"})
def fresh(out):
    p=Path(out)
    if p.exists(): raise SystemExit(f"Refusing overwrite: {p}")
    p.parent.mkdir(parents=True,exist_ok=True)
    return p
def dump(out,obj):
    fresh(out).write_text(json.dumps(obj,ensure_ascii=False,indent=2),encoding="utf-8")
def main():
    p=argparse.ArgumentParser()
    p.add_argument("cmd",choices=["inventory","contact","atlas","crop","split","gif","webp"])
    p.add_argument("src"); p.add_argument("out")
    p.add_argument("--size",type=int,default=2048,choices=[512,1024,2048,4096])
    p.add_argument("--padding",type=int,default=2,choices=range(0,17))
    p.add_argument("--cols",type=int,default=1,choices=range(1,65))
    p.add_argument("--rows",type=int,default=1,choices=range(1,65))
    p.add_argument("--fps",type=float,default=12)
    a=p.parse_args(); paths=files(a.src)
    if not paths: raise SystemExit("No source images")
    if a.cmd=="inventory":
        rows=[]
        for path in paths:
            try:
                with Image.open(path) as im:
                    rows.append(dict(file=str(path),size=list(im.size),alpha_bbox=im.convert("RGBA").getchannel("A").getbbox(),frames=getattr(im,"n_frames",1),bytes=path.stat().st_size,sha256=hashlib.sha256(path.read_bytes()).hexdigest()))
            except Exception as e: rows.append(dict(file=str(path),error=str(e)))
        dump(a.out,rows)
    elif a.cmd=="contact":
        if len(paths)>200: raise SystemExit("Limit 200 images per review")
        cols=min(8,len(paths)); sheet=Image.new("RGB",(cols*160,math.ceil(len(paths)/cols)*152),"#28333a"); d=ImageDraw.Draw(sheet)
        for i,path in enumerate(paths):
            with Image.open(path) as im:
                tile=im.convert("RGBA"); tile.thumbnail((148,124),Image.Resampling.LANCZOS)
                x=(i%cols)*160+(160-tile.width)//2; y=(i//cols)*152+4
                sheet.paste(tile,(x,y),tile)
            d.text(((i%cols)*160+4,(i//cols)*152+132),f"{i+1:03d} "+path.name[:20].encode("ascii","replace").decode(),fill="white")
        sheet.save(fresh(a.out))
    elif a.cmd=="atlas":
        folder=fresh(a.out); packer=newPacker(rotation=False); dims=[]
        for i,path in enumerate(paths):
            with Image.open(path) as im: w,h=im.size
            if max(w,h)+2*a.padding>a.size: raise SystemExit(f"Too large: {path}")
            dims.append((w,h)); packer.add_rect(w+2*a.padding,h+2*a.padding,rid=i)
        packer.add_bin(a.size,a.size,count=len(paths)); packer.pack(); rects=packer.rect_list()
        if len(rects)!=len(paths): raise SystemExit("Incomplete packing")
        folder.mkdir(); pages={}; rows=[]
        for b,x,y,w,h,i in rects:
            if b not in pages: pages[b]=Image.new("RGBA",(a.size,a.size))
            with Image.open(paths[i]) as im: pages[b].paste(im.convert("RGBA"),(x+a.padding,y+a.padding))
            rows.append(dict(file=str(paths[i]),page=b,rect=[x+a.padding,y+a.padding,*dims[i]],original_size=list(dims[i])))
        for b,im in pages.items(): im.save(folder/f"atlas-{b:03d}.png")
        dump(folder/"atlas.json",dict(size=a.size,padding=a.padding,rotation=False,frames=rows))
    elif a.cmd=="crop":
        with Image.open(a.src) as im:
            rgba=im.convert("RGBA"); bbox=rgba.getchannel("A").getbbox()
            if not bbox: raise SystemExit("Fully transparent")
            rgba.crop(bbox).save(fresh(a.out))
            dump(a.out+".json",dict(source=a.src,source_size=list(im.size),crop=list(bbox),offset=list(bbox[:2])))
    elif a.cmd=="split":
        with Image.open(a.src) as im:
            if im.width%a.cols or im.height%a.rows: raise SystemExit("Grid not exact")
            w,h=im.width//a.cols,im.height//a.rows; folder=fresh(a.out); folder.mkdir()
            for j in range(a.rows):
                for i in range(a.cols): im.crop((i*w,j*h,(i+1)*w,(j+1)*h)).save(folder/f"{j*a.cols+i:04d}.png")
    elif a.cmd=="gif":
        frames=[]
        for path in paths:
            with Image.open(path) as im: frames.append(im.convert("RGBA"))
        if a.fps<=0 or len({im.size for im in frames})!=1: raise SystemExit("FPS or frame alignment invalid")
        frames[0].save(fresh(a.out),save_all=True,append_images=frames[1:],duration=round(1000/a.fps),loop=0,disposal=2)
    elif a.cmd=="webp":
        with Image.open(a.src) as im: im.convert("RGBA").save(fresh(a.out),lossless=True,method=6)
if __name__=="__main__": main()
