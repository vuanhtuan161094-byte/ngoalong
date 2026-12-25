import functools,http.server,json,sys,threading
from pathlib import Path
from playwright.sync_api import sync_playwright
p=Path(sys.argv[1]).resolve()
srv=http.server.ThreadingHTTPServer(("127.0.0.1",0),functools.partial(http.server.SimpleHTTPRequestHandler,directory=str(p)))
threading.Thread(target=srv.serve_forever,daemon=True).start()
try:
 with sync_playwright() as pw:
    b=pw.chromium.launch(headless=True,args=["--no-sandbox","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"])
    page=b.new_page(viewport={"width":1232,"height":560});errors=[];page.on("pageerror",lambda e:errors.append(str(e)))
    page.goto(f"http://127.0.0.1:{srv.server_port}/index.html")
    page.wait_for_function("window.pilotFrames?.()>10",timeout=90000)
    r=page.evaluate("""()=>new Promise(ok=>{const start=performance.now(),a=pilotFrames(),t=[];function f(now){t.push(now);if(now-start<8000)return requestAnimationFrame(f);const d=t.slice(1).map((x,i)=>x-t[i]).sort((a,b)=>a-b);ok({renderedFrames:pilotFrames()-a,renderedFps:(pilotFrames()-a)*1000/(now-start),rafP95Ms:d[Math.ceil(.95*d.length)-1],classification:"MACROQUAD_WASM_IMAGE_LAYER_ONLY"})}requestAnimationFrame(f)})""")
    page.locator("canvas").screenshot(path=str(p/"wasm-layer.png"))
    r["errors"]=errors;(p/"wasm-metrics.json").write_text(json.dumps(r,indent=2));print(json.dumps(r));assert r["renderedFrames"]>0 and not errors
    b.close()
finally:srv.shutdown()
