"""Same source trace, PNG vs KTX2/UASTC. Allocation payload is not physical VRAM."""
import functools,http.server,json,sys,threading
from pathlib import Path
from PIL import Image,ImageChops,ImageStat
from playwright.sync_api import sync_playwright
out=Path(sys.argv[1]).resolve()
srv=http.server.ThreadingHTTPServer(("127.0.0.1",0),functools.partial(http.server.SimpleHTTPRequestHandler,directory=str(out)))
threading.Thread(target=srv.serve_forever,daemon=True).start()
results={}
try:
    with sync_playwright() as p:
        browser=p.chromium.launch(headless=True,args=["--no-sandbox","--disable-dev-shm-usage","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"])
        for mode in ("png","ktx2"):
            page=browser.new_page(viewport={"width":1600,"height":900})
            errors=[];page.on("pageerror",lambda e:errors.append(str(e)))
            page.goto(f"http://127.0.0.1:{srv.server_port}/index.html?mode={mode}")
            page.wait_for_function("window.__pilotReady===true",timeout=120000)
            r=page.evaluate("()=>runPilot()")
            page.locator("canvas").screenshot(path=str(out/f"{mode}-layer.png"))
            r["release"]=page.evaluate("()=>releaseAtlas()")
            r["fileBytes"]=sum(f.stat().st_size for f in out.glob(f"atlas-*.{mode}"))
            r["errors"]=errors
            results[mode]=r
            (out/"atlas-metrics.json").write_text(json.dumps(results,indent=2))
            assert not errors,errors
            assert r["release"]["views"]==0 and all(r["release"]["sourceDestroyed"]) and not any(r["release"]["cached"]),r["release"]
            page.close()
        browser.close()
finally:srv.shutdown()
a,b=[Image.open(out/f"{m}-layer.png").convert("RGB") for m in ("png","ktx2")]
assert a.size==b.size
diff=ImageChops.difference(a,b)
results["visual"]={"meanAbsoluteRGB":ImageStat.Stat(diff).mean,"extrema":diff.getextrema(),"classification":"IMAGE_LAYER_COMPARISON_NOT_FULL_VISUAL_PARITY"}
results["vram"]={"physicalBytes":None,"note":"Software renderer; report actual compressed resource payload and RGBA allocation estimate, not device VRAM."}
(out/"atlas-metrics.json").write_text(json.dumps(results,indent=2))
print(json.dumps(results))
