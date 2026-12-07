"""Exact-build diagnostics, not hardware-independent FPS acceptance thresholds."""
import hashlib
import json
import platform
import subprocess
import time
from pathlib import Path

from playwright.sync_api import Error as PlaywrightError


def _metrics(cdp):
    return {m["name"]: m["value"] for m in cdp.send("Performance.getMetrics")["metrics"]}


def _processes(cdp):
    try:
        return {str(p["id"]): p for p in cdp.send("SystemInfo.getProcessInfo")["processInfo"]}
    except PlaywrightError:
        return {}


def _memory(processes):
    result = {"pssBytes": 0, "rssBytes": 0, "pssReadableProcesses": 0,
              "rssReadableProcesses": 0, "processCount": len(processes)}
    for pid in processes:
        for filename, prefix, field, count in (
            ("smaps_rollup", "Pss:", "pssBytes", "pssReadableProcesses"),
            ("status", "VmRSS:", "rssBytes", "rssReadableProcesses"),
        ):
            try:
                line = next(x for x in Path("/proc", pid, filename).read_text().splitlines()
                            if x.startswith(prefix))
                result[field] += int(line.split()[1]) * 1024
                result[count] += 1
            except (OSError, StopIteration, ValueError, IndexError):
                pass
    for field, count in (("pssBytes", "pssReadableProcesses"), ("rssBytes", "rssReadableProcesses")):
        if not result[count]:
            result[field] = None
    return result


class RuntimeProfile:
    def __init__(self, root, out, browser):
        self.out = out
        self.browser_cdp = browser.new_browser_cdp_session()
        with (root / "index.html").open("rb") as f:
            digest = hashlib.file_digest(f, "sha256").hexdigest()
        self.report = {
            "status": "PARTIAL",
            "sourceCommit": subprocess.check_output(["git", "rev-parse", "HEAD"], cwd=root, text=True).strip(),
            "htmlSha256": digest,
            "htmlBytes": (root / "index.html").stat().st_size,
            "browser": browser.version,
            "platform": platform.platform(),
            "sampling": "headless Chromium, 1280x720, real RAF and performance clock; game wall clock fixed by existing QA",
            "cpuNote": "Process CPU uses CPU seconds/wall seconds, one logical core=100%; renderer task utilization is not system-wide CPU. PSS/RSS cover readable Chromium processes only; RSS may double-count shared pages.",
            "latencyNote": "Real Playwright click capture to two RAFs after visible target; includes polling/automation overhead, not physical display latency.",
            "samples": [], "transitions": []
        }
        self.write()

    def write(self):
        self.out.write_text(json.dumps(self.report, indent=2, ensure_ascii=False), encoding="utf-8")

    def sample(self, page, label, duration_ms=1800):
        cdp = page.context.new_cdp_session(page)
        cdp.send("Performance.enable")
        before = _metrics(cdp)
        proc_before = _processes(self.browser_cdp)
        wall_start = time.perf_counter()
        frames = page.evaluate("""duration=>new Promise(resolve=>{
          const times=[],longTasks=[];
          const start=performance.now();
          const active=()=>!!(window.__P2_QA__?.debugBattle?.()&&!window.__P2_QA__.debugBattle().finished);
          const battleAtStart=active();
          let observer,done=false;
          try{observer=new PerformanceObserver(list=>{for(const e of list.getEntries())longTasks.push(e.duration)});observer.observe({entryTypes:['longtask']});}catch(_){}
          function finish(){
            if(done)return;done=true;clearTimeout(timeout);observer?.disconnect();
            const intervals=times.slice(1).map((v,i)=>v-times[i]).sort((a,b)=>a-b);
            const span=times.length>1?times.at(-1)-times[0]:0;
            resolve({sampleMs:performance.now()-start,frameCount:times.length,
              rafFps:span>0?(times.length-1)*1000/span:null,
              frameP95Ms:intervals.length?intervals[Math.ceil(intervals.length*.95)-1]:null,
              frameMaxMs:intervals.at(-1)??null,longTaskCount:longTasks.length,
              longTaskMaxMs:longTasks.length?Math.max(...longTasks):null,
              battleAtStart,battleAtEnd:active(),visibility:document.visibilityState});
          }
          const timeout=setTimeout(finish,duration+5000);
          function frame(t){if(done)return;times.push(t);if(performance.now()-start>=duration)finish();else requestAnimationFrame(frame);}
          requestAnimationFrame(frame);
        })""", duration_ms)
        after = _metrics(cdp)
        proc_after = _processes(self.browser_cdp)
        elapsed = time.perf_counter() - wall_start
        shared = proc_before.keys() & proc_after.keys()
        cpu_seconds = sum(max(0, proc_after[k]["cpuTime"] - proc_before[k]["cpuTime"])
                          for k in shared)
        metric = {
            "label": label, **frames, "wallSeconds": elapsed,
            "rendererTaskPercent": 100 * max(0, after["TaskDuration"] - before["TaskDuration"]) / elapsed
                if "TaskDuration" in after and "TaskDuration" in before else None,
            "chromiumCpuPercentOneCore": 100 * cpu_seconds / elapsed if shared else None,
            "cpuMatchedProcesses": len(shared),
            "cpuStartProcesses": len(proc_before), "cpuEndProcesses": len(proc_after),
            "memory": _memory(proc_after),
            "jsHeapUsedBytes": after.get("JSHeapUsedSize"),
            "jsHeapTotalBytes": after.get("JSHeapTotalSize"),
            "domNodes": after.get("Nodes"),
            "documents": after.get("Documents"),
        }
        self.report["samples"].append(metric)
        self.write()
        print("RUNTIME PERF", json.dumps(metric), flush=True)
        cdp.detach()

    def begin_click(self, page):
        page.evaluate("""()=>{window.__nlPerfClickAt=null;window.addEventListener('click',
          ()=>{window.__nlPerfClickAt=performance.now()},{capture:true,once:true})}""")
        return time.perf_counter()

    def finish_click(self, page, label, started):
        measured = page.evaluate("""async()=>{await new Promise(requestAnimationFrame);
          await new Promise(requestAnimationFrame);return window.__nlPerfClickAt==null?null:performance.now()-window.__nlPerfClickAt}""")
        metric = {"label": label, "clickToReadyTwoFramesMs": measured,
                  "driverElapsedMs": (time.perf_counter() - started) * 1000}
        self.report["transitions"].append(metric)
        self.write()
        print("RUNTIME LATENCY", json.dumps(metric), flush=True)

    def complete(self):
        self.report["status"] = "GUIDED_JOURNEY_COMPLETED"
        self.write()
