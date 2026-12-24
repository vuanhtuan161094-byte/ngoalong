import functools,http.server,json,sys,threading
from pathlib import Path
from playwright.sync_api import sync_playwright
out=Path(sys.argv[1]).resolve()
srv=http.server.ThreadingHTTPServer(("127.0.0.1",0),functools.partial(http.server.SimpleHTTPRequestHandler,directory=str(out)))
threading.Thread(target=srv.serve_forever,daemon=True).start()
results=[]
try:
    with sync_playwright() as p:
        browser=p.chromium.launch(headless=True,args=["--no-sandbox","--disable-dev-shm-usage","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"])
        for mode in ("canvas","pixi"):
            page=browser.new_page(viewport={"width":1600,"height":900})
            errors=[];page.on("pageerror",lambda e:errors.append(str(e)))
            page.goto(f"http://127.0.0.1:{srv.server_port}/browser.html?mode={mode}")
            page.wait_for_function("window.__pilotReady===true",timeout=120000)
            result=page.evaluate("()=>runPilot()")
            page.locator("canvas").screenshot(path=str(out/f"{mode}-layer.png"))
            result["errors"]=errors
            assert not errors,errors
            results.append(result);page.close()
        browser.close()
finally:srv.shutdown()
(out/"browser-metrics.json").write_text(json.dumps(results,indent=2))
print(json.dumps(results,indent=2))
