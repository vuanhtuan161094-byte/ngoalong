"""Capture source-derived battle image commands; never write production files."""
import ast, base64, hashlib, io, json, sys, time
from pathlib import Path
from PIL import Image
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[2]
OUT=Path(sys.argv[1]).resolve(); OUT.mkdir(parents=True,exist_ok=True)
sys.path.insert(0,str(ROOT/"qa"))
from nl_native_pve_a1_browser import open_page, errors
# Existing guide has top-level execution; import only its exact fixture definition.
src=ROOT/"qa/nl_player_guide_browser.py"
fn=next(n for n in ast.parse(src.read_text()).body if isinstance(n,ast.FunctionDef) and n.name=="open_combat_5v5")
ns={"open_page":open_page}
exec(compile(ast.Module(body=[fn],type_ignores=[]),str(src),"exec"),ns)
capture_js=r"""()=>{
 const c=document.querySelector('#battle-canvas'), proto=CanvasRenderingContext2D.prototype, raw=proto.drawImage;
 const state=window.__V2_CAPTURE__??={next:0,ids:new WeakMap(),cache:new Map(),pending:{}};
 const commands=[], skipped={}, stats={drawImage:0,other:0};
 const reject=k=>skipped[k]=(skipped[k]||0)+1;
 const other=['fillRect','strokeRect','fill','stroke','fillText','strokeText','clip','putImageData'];
 const originals=other.map(k=>[k,proto[k]]);
 for(const [k,orig] of originals)proto[k]=function(...a){if(this.canvas===c){stats.other++;reject(k)}return orig.apply(this,a)};
 proto.drawImage=function(im,...a){
   if(this.canvas!==c)return raw.call(this,im,...a);
   stats.drawImage++;
   const result=raw.call(this,im,...a);
   if(this.globalCompositeOperation!=='source-over'){reject('blend:'+this.globalCompositeOperation);return result}
   if(this.filter&&this.filter!=='none'||this.shadowBlur||this.shadowOffsetX||this.shadowOffsetY){reject('filter/shadow');return result}
   if(im===c){reject('self-copy');return result}
   const iw=im.naturalWidth||im.videoWidth||im.width,ih=im.naturalHeight||im.videoHeight||im.height;
   let sx=0,sy=0,sw=iw,sh=ih,dx,dy,dw,dh;
   if(a.length===2){[dx,dy]=a;dw=iw;dh=ih}
   else if(a.length===4){[dx,dy,dw,dh]=a}
   else if(a.length===8){[sx,sy,sw,sh,dx,dy,dw,dh]=a}
   else {reject('arg-count');return result}
   if(![sx,sy,sw,sh,dx,dy,dw,dh].every(Number.isFinite)||sw<=0||sh<=0||dw<=0||dh<=0){reject('geometry');return result}
   if(sx<0||sy<0||sx+sw>iw+0.001||sy+sh>ih+0.001){reject('out-of-source');return result}
   const w=Math.ceil(sw),h=Math.ceil(sh);
   if(w>2046||h>2046){reject('oversize');return result}
   let id=state.ids.get(im);if(id===undefined){id=state.next++;state.ids.set(im,id)}
   const immutable=im instanceof HTMLImageElement||typeof ImageBitmap!=='undefined'&&im instanceof ImageBitmap;
   const key=immutable?[id,im.currentSrc||im.src||'',sx,sy,sw,sh].join(':'):null;
   let token=key&&state.cache.get(key);
   if(!token){
     const crop=document.createElement('canvas');crop.width=w;crop.height=h;
     const g=crop.getContext('2d');g.imageSmoothingEnabled=this.imageSmoothingEnabled;
     raw.call(g,im,sx,sy,sw,sh,0,0,w,h);
     token='s'+state.next++;state.pending[token]=crop.toDataURL('image/png').split(',')[1];
     if(key)state.cache.set(key,token);
   }
   const m=this.getTransform();
   commands.push({token,w,h,m:[m.a*dw/w,m.b*dw/w,m.c*dh/h,m.d*dh/h,m.a*dx+m.c*dy+m.e,m.b*dx+m.d*dy+m.f],alpha:this.globalAlpha,smooth:this.imageSmoothingEnabled});
   return result;
 };
 try{__P41_QA__.drawScene(performance.now())}
 finally{proto.drawImage=raw;for(const [k,orig] of originals)proto[k]=orig}
 const b=__P2_QA__.debugBattle(), images=state.pending;state.pending={};
 return {width:c.width,height:c.height,commands,images,skipped,stats,events:b.events.length,aliveP:b.p.filter(u=>u.hp>0).length,aliveE:b.e.filter(u=>u.hp>0).length,save:__P2_QA__.getGame().version};
}"""
def main():
    frames=[]; crops={}; tokens={}; event_meta=[]
    with sync_playwright() as p:
        browser=p.chromium.launch(headless=True,args=["--no-sandbox","--disable-dev-shm-usage"])
        page,opening=ns["open_combat_5v5"](browser)
        page.wait_for_function("()=>__NL_ART_D2_QA__?.ready() && __NL_ART_D2_QA__?.sourceReady() && __NL_BT_PICK_POINTS__().length>=10",timeout=120000)
        page.screenshot(path=str(OUT/"native-full-battle.png"))
        for i in range(12):
            frame=page.evaluate(capture_js)
            for token,b64 in frame.pop("images").items():
                raw=base64.b64decode(b64); im=Image.open(io.BytesIO(raw)).convert("RGBA")
                digest=hashlib.sha256(im.tobytes()+str(im.size).encode()).hexdigest()
                crops.setdefault(digest,im);tokens[token]=digest
            for cmd in frame["commands"]:cmd["id"]=tokens[cmd.pop("token")]
            assert frame["save"]==5 and frame["commands"],(i,frame["stats"],frame["skipped"])
            frames.append(frame)
            page.wait_for_timeout(120)
        event_meta=page.evaluate("()=>__P2_QA__.debugBattle().events.map(e=>({attacker:e.attacker?.id||e.attacker||null,skill:e.skill?.id||e.skill||null,hits:(e.hits||[]).length}))")
        browser.close()
    assert not errors,errors
    assert len({(f["width"],f["height"]) for f in frames})==1
    # Deterministic lossless RGBA shelf packing. Crop identity dedup is by RGBA+size.
    size=2048; pages=[]; rects={}; x=y=1; row=0
    for ident,im in sorted(crops.items(),key=lambda p:(-p[1].height,-p[1].width,p[0])):
        w,h=im.size
        if x+w+1>size:x=1;y+=row+2;row=0
        if not pages or y+h+1>size:
            pages.append(Image.new("RGBA",(size,size)));x=y=1;row=0
        pages[-1].paste(im,(x,y))
        rects[ident]={"page":len(pages)-1,"x":x,"y":y,"w":w,"h":h}
        x+=w+2;row=max(row,h)
    for i,im in enumerate(pages):im.save(OUT/f"atlas-{i}.png")
    for frame in frames:
        for cmd in frame["commands"]:cmd.update(rects[cmd["id"]])
    doc={"classification":"NATIVE_5V5_IMAGE_LAYER_REPLAY_NOT_FULL_RENDERER","opening":opening,"width":frames[0]["width"],"height":frames[0]["height"],"atlasSize":size,"pages":len(pages),"atlasRgbaBytes":len(pages)*size*size*4,"uniqueCrops":len(crops),"frames":frames,"eventMeta":event_meta,"pageErrors":errors}
    (OUT/"trace.json").write_text(json.dumps(doc,ensure_ascii=False),encoding="utf-8")
    print(json.dumps({k:v for k,v in doc.items() if k not in ("frames","eventMeta")},ensure_ascii=False))
    print("source draws",sum(f["stats"]["drawImage"] for f in frames),"supported",sum(len(f["commands"]) for f in frames))
if __name__=="__main__":main()
