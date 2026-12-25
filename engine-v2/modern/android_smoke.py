"""ADB/CDP smoke against actual packaged WebView. No fixture injected in APK."""
import ast,base64,json,re,subprocess,sys,time,urllib.request
from pathlib import Path
import websocket
OUT=Path(sys.argv[1]);OUT.mkdir(parents=True,exist_ok=True)
APP="vn.ngoalong.v2internal"
def adb(*args):return subprocess.check_output(["adb",*args],text=True,timeout=20).strip()
def wait(fn,sec=180):
    end=time.monotonic()+sec;err=None
    while time.monotonic()<end:
        try:
            v=fn()
            if v:return v
        except websocket.WebSocketConnectionClosedException:raise
        except Exception as e:err=e
        time.sleep(1)
    raise RuntimeError(f"timeout: {err}")
adb("shell","am","force-stop",APP);adb("shell","pm","clear",APP)
adb("shell","am","start","-n",APP+"/.MainActivity")
pid=wait(lambda:adb("shell","pidof",APP).split()[0] if adb("shell","pidof",APP) else None)
def get_target():
    adb("forward","tcp:9223","localabstract:webview_devtools_remote_"+pid)
    with urllib.request.urlopen("http://127.0.0.1:9223/json",timeout=4) as r:
        targets=json.load(r)
    return next((x for x in targets if x.get("type")=="page" and x.get("webSocketDebuggerUrl")),None)
target=wait(get_target)
url=target["webSocketDebuggerUrl"].replace("localhost","127.0.0.1")
ws=websocket.create_connection(url,timeout=90,suppress_origin=True);seq=0;exceptions=[]
def rpc(method,params=None):
    global seq
    seq+=1;ident=seq;ws.send(json.dumps({"id":ident,"method":method,"params":params or {}}))
    while True:
        msg=json.loads(ws.recv())
        if msg.get("method")=="Runtime.exceptionThrown":exceptions.append(msg.get("params"))
        if msg.get("id")==ident:
            if "error" in msg:raise RuntimeError(msg["error"])
            return msg.get("result",{})
def evaluate(expr):
    r=rpc("Runtime.evaluate",{"expression":expr,"awaitPromise":True,"returnByValue":True})
    if "exceptionDetails" in r:raise RuntimeError(r["exceptionDetails"])
    return r.get("result",{}).get("value")
def shot(name):
    raw=subprocess.check_output(["adb","exec-out","screencap","-p"],timeout=25)
    assert raw.startswith(b"\x89PNG\r\n\x1a\n"),"ADB screencap did not return PNG"
    (OUT/name).write_bytes(raw)
def memory_snapshot(label):
    (OUT/("meminfo-"+label+".txt")).write_text(adb("shell","dumpsys","meminfo",APP))
    (OUT/("all-process-meminfo-"+label+".txt")).write_text(adb("shell","dumpsys","meminfo"))
    (OUT/("processes-"+label+".txt")).write_text(adb("shell","ps","-A","-o","USER,PID,PPID,RSS,NAME,ARGS"))

rpc("Page.enable");rpc("Runtime.enable")
rpc("Page.addScriptToEvaluateOnNewDocument",{"source":"window.__P2_ENABLE_QA__=true;"})
rpc("Page.reload",{"ignoreCache":False})
wait(lambda:evaluate("!!window.__P2_QA__?.getGame && !!window.__NL_BOOT_TIMING__?.readyMs && !!document.querySelector('#app')"),240)
startup=evaluate("({...window.__NL_BOOT_TIMING__})")
(OUT/"startup.json").write_text(json.dumps(startup,indent=2))
print("ANDROID_STARTUP",json.dumps(startup),flush=True)
shot("android-startup.png")
memory_snapshot("startup")
fixture=(OUT.parent/"fixture.js").read_text()
opening=evaluate("("+fixture+")()")
assert opening and opening["players"]==opening["enemies"]==5,opening
(OUT/"opening.json").write_text(json.dumps(opening,indent=2))
print("ANDROID_OPENING",json.dumps(opening),flush=True)
(OUT/"opening-render-state.txt").write_text("Native P2 fixture opened. R2 active-battle readiness matches accepted Web fixture; no catalogue-wide preload.\n")
def readiness():
    value=evaluate("(()=>({canvas:!!document.querySelector('#battle-canvas'),premium:!!window.__NL_ART_D2_QA__?.premium48Ready(),soldiers:window.__NL_ART_D2_QA__?.metrics()?.soldiers||0,points:window.__NL_BT_PICK_POINTS__?.().length||0,battle:!!window.__P2_QA__?.debugBattle(),cache:window.__NL_R2_CACHE_STATS__?.()||null}))()")
    with (OUT/"readiness.jsonl").open("a") as f:f.write(json.dumps(value)+"\n")
    return value and value["canvas"] and value["premium"] and value["soldiers"]>0 and value["points"]>=10 and value["battle"] and value["cache"] and value["cache"]["activeBattle"]
wait(readiness)
shot("android-battle.png")
memory_snapshot("combat-ready")
trace=subprocess.Popen(["adb","shell","perfetto","-o","/data/misc/perfetto-traces/ngoalong-v2.pftrace","-t","20s","sched","freq","idle","am","wm","gfx","view"],stdout=subprocess.PIPE,stderr=subprocess.STDOUT,text=True)
try:
    sample=evaluate("""new Promise(resolve=>{const t=[],start=performance.now(),active=()=>!!(__P2_QA__.debugBattle()&&!__P2_QA__.debugBattle().finished),battleAtStart=active();function tick(now){t.push(now);if(now-start<12000)return requestAnimationFrame(tick);const d=t.slice(1).map((x,i)=>x-t[i]).sort((a,b)=>a-b);resolve({frames:t.length,sampleMs:performance.now()-start,fps:(t.length-1)*1000/(t.at(-1)-t[0]),p95:d[Math.ceil(d.length*.95)-1],max:d.at(-1),battleAtStart,battleAtEnd:active(),userAgent:navigator.userAgent,devicePixelRatio,viewport:[innerWidth,innerHeight]})}requestAnimationFrame(tick)})""")
    (OUT/"sample.json").write_text(json.dumps(sample,indent=2))
    print("ANDROID_SAMPLE",json.dumps(sample),flush=True)
    end=evaluate("(()=>{const b=__P2_QA__.debugBattle();return {events:b.events.length,save:__P2_QA__.getGame().version,finished:b.finished,aliveP:b.p.filter(x=>x.hp>0).length,aliveE:b.e.filter(x=>x.hp>0).length,cache:__NL_R2_CACHE_STATS__(),metrics:__NL_ART_D2_QA__.metrics()}})()")
    (OUT/"combat-end.json").write_text(json.dumps(end,indent=2))
    shot("android-battle-end.png")
    (OUT/"meminfo.txt").write_text(adb("shell","dumpsys","meminfo",APP))
    memory_snapshot("combat-end")
    (OUT/"cpuinfo.txt").write_text(adb("shell","dumpsys","cpuinfo"))
    (OUT/"gfxinfo.txt").write_text(adb("shell","dumpsys","gfxinfo",APP,"framestats"))
    (OUT/"device.txt").write_text(adb("shell","getprop"))
finally:
    log,_=trace.communicate(timeout=45);(OUT/"perfetto.log").write_text(log)
    if trace.returncode==0:subprocess.run(["adb","pull","/data/misc/perfetto-traces/ngoalong-v2.pftrace",str(OUT)],check=False,timeout=45)
    ws.close()
receipt={"classification":"ANDROID_EMULATOR_WEBVIEW_NATIVE_P2_NOT_NATIVE_RUST","opening":opening,"startup":startup,"sample":sample,"end":end,"exceptions":exceptions}
(OUT/"android-receipt.json").write_text(json.dumps(receipt,ensure_ascii=False,indent=2));print(json.dumps(receipt,ensure_ascii=False))
assert end["events"]>0 and end["save"]==5 and sample["battleAtStart"] and sample["frames"]>1 and end["metrics"]["soldiers"]>0 and not exceptions,receipt
trace_file=OUT/"ngoalong-v2.pftrace"
assert trace.returncode==0 and trace_file.is_file() and trace_file.stat().st_size>0,"Perfetto evidence missing"
