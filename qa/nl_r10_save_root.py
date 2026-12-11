#!/usr/bin/env python3
"""R10 real Chromium, exact R9.1 day420 Save, no replay/settlement changes."""
from pathlib import Path
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from threading import Thread
from functools import partial
from datetime import datetime,timezone
from playwright.sync_api import sync_playwright
import argparse,hashlib,json,shutil,subprocess,tempfile

ROOT=Path(__file__).resolve().parents[1]
KEY="muu_dinh_tam_quoc_v1"
OUT=ROOT/"qa/nl-r10-save"
BEFORE_SHA="939bc188ace1be07cfd8ae75efc31814ee6413ab3bc3314f9ec663ea2da55e90"
STORED_SHA="314d304a9f855aa66aee55ede383eeb64fcf9c19893ac18a9f7607a19ce8e977"
def sha(path):return hashlib.sha256(path.read_bytes()).hexdigest()
def main(evidence):
    OUT.mkdir(parents=True,exist_ok=True)
    source=list(evidence.rglob("save-420-before.json"));old=list(evidence.rglob("save-420-stored.json"))
    assert len(source)==len(old)==1
    source,old=source[0],old[0]
    assert sha(source)==BEFORE_SHA and sha(old)==STORED_SHA,"exact fixture mismatch"
    fixture=json.loads(source.read_text(encoding="utf-8"))
    old_raw=old.read_text(encoding="utf-8")
    assert fixture["version"]==5 and len(fixture["battleReports"])==5
    fixed=datetime.fromtimestamp(fixture["lastTick"]/1000,timezone.utc)
    checks=[];errors=[];receipt={"sha":subprocess.check_output(["git","rev-parse","HEAD"],cwd=ROOT,text=True).strip(),
      "htmlSha256":sha(ROOT/"index.html"),"sourceSha256":BEFORE_SHA,"legacySha256":STORED_SHA,"checks":checks,"errors":errors}
    def check(name,condition,details=None):
        row={"name":name,"pass":bool(condition),"details":details};checks.append(row)
        print("R10 "+json.dumps(row,ensure_ascii=False),flush=True)
        assert condition,(name,details)
    class Quiet(SimpleHTTPRequestHandler):
        def log_message(self,*args):pass
    server=ThreadingHTTPServer(("127.0.0.1",0),partial(Quiet,directory=str(ROOT)))
    Thread(target=server.serve_forever,daemon=True).start()
    origin=f"http://127.0.0.1:{server.server_port}"
    def critical(g):
        return {k:g.get(k) for k in ("version","silver","grain","reserve","hero","slots","roster","gear","items","cleared","towerFloor","battleReports","technology","formation")}
    try:
        with sync_playwright() as p, tempfile.TemporaryDirectory() as tmp:
            launch={"headless":True,"args":["--no-sandbox","--disable-dev-shm-usage"]}
            if shutil.which("chromium"):launch["executable_path"]=shutil.which("chromium")
            browser=p.chromium.launch(**launch)
            def open_page(raw=None):
                kw={"viewport":{"width":1280,"height":720},"accept_downloads":True}
                if raw is not None:kw["storage_state"]={"cookies":[],"origins":[{"origin":origin,"localStorage":[{"name":KEY,"value":raw}]}]}
                ctx=browser.new_context(**kw);page=ctx.new_page()
                page.add_init_script("window.__P2_ENABLE_QA__=true;")
                page.on("pageerror",lambda e:errors.append(str(e)))
                page.clock.set_fixed_time(fixed)
                page.goto(origin+"/index.html",wait_until="domcontentloaded",timeout=180000)
                assert page.evaluate("!!window.__P2_QA__")
                return ctx,page
            def live(page):return page.evaluate("()=>window.__P2_QA__.getGame()")
            def raw(page):return page.evaluate("key=>localStorage.getItem(key)",KEY)
            def open_journal(page):
                # Follow the visible Royal Crimson navigation used by the
                # legacy transfer test, not the QA-only tab selector.
                export_button=page.locator("#view [data-export]:visible").first
                if not export_button.is_visible():
                    journal=page.locator('.nav[data-tab="journal"]')
                    if not journal.is_visible():
                        page.locator("#rc-open-menu").click()
                    journal.click()
                export_button.wait_for(state="visible")
                return export_button
            def import_file(page,path):
                open_journal(page)
                page.locator("#import-save").wait_for(state="attached")
                page.once("dialog",lambda d:d.accept())
                page.locator("#import-save").set_input_files(str(path))
            ctx,page=open_page()
            import_file(page,source)
            page.get_by_text("Đã nhập Save và tiếp tục tại Thành Trì.",exact=False).wait_for(timeout=120000)
            restored=live(page)
            check("exact earned day420 core and every report imported",critical(restored)==critical(fixture),{"reportCount":len(restored["battleReports"]),"troops":sum(restored["hero"][i]["troops"] for i in restored["slots"] if i)})
            check("native persist succeeds",page.evaluate("()=>window.__P2_QA__.persist()") is True)
            packed=raw(page);envelope=json.loads(packed)
            check("real localStorage compact envelope below 2 million chars",envelope["version"]==5 and envelope["battleReportsEncoding"]=="nl-lz1" and len(packed)<2000000,{"storedChars":len(packed),"reportUtf8Bytes":envelope["battleReports"]["bytes"],"payloadChars":len(envelope["battleReports"]["payload"])})
            decoded=page.evaluate("key=>window.__P2_QA__.decodeSavedReports(JSON.parse(localStorage.getItem(key)))",KEY)
            check("decode is exact entire live Save",decoded==live(page))
            page.reload(wait_until="domcontentloaded",timeout=180000)
            check("real browser reload retains exact earned core and reports",critical(live(page))==critical(restored))
            # Exercise native replay for every persisted frame, no resolver/reward.
            replay=page.evaluate("""()=>{
              const q=window.__P2_QA__,g=q.getGame(),reports=g.battleReports,rows=[];
              const before=JSON.stringify(g);
              for(const r of reports){
                q.p2OpenReplay(r);let ok=true;
                for(let i=0;i<=r.events.length;i++){
                  q.p2LoadReplayFrame(i);const b=q.debugBattle(),s=i?r.events[i-1].state:r.opening;
                  if(!b?.replay||JSON.stringify(b.p)!==JSON.stringify(s.p)||JSON.stringify(b.e)!==JSON.stringify(s.e)){ok=false;break;}
                }
                q.closeBattle('city');rows.push({id:r.id,frames:r.events.length+1,ok});
              }
              const a=q.getGame();return {rows,unchanged:before===JSON.stringify(a)};
            }""")
            check("all existing reports replay every recorded frame without state mutation",replay["unchanged"] and len(replay["rows"])==5 and all(r["ok"] for r in replay["rows"]),replay)
            export_button=open_journal(page)
            with page.expect_download(timeout=120000) as event:
                export_button.click()
            export=Path(tmp)/"r10-export.json";event.value.save_as(export)
            portable=json.loads(export.read_text(encoding="utf-8"))
            check("portable export retains unpacked Save v5 and all replay fields",critical(portable)==critical(restored) and "battleReportsEncoding" not in portable)
            import_file(page,export)
            page.get_by_text("Đã nhập Save và tiếp tục tại Thành Trì.",exact=False).wait_for(timeout=120000)
            check("portable exported Save reimports with all earned core and reports",critical(live(page))==critical(restored))
            # Fail a real storage write after a known good commit.
            stable_raw=raw(page);stable=live(page)
            page.evaluate("""key=>{window.__R10_REAL_SET__=Storage.prototype.setItem;Storage.prototype.setItem=function(k,v){if(k===key)throw new DOMException('R10 injected quota failure','QuotaExceededError');return window.__R10_REAL_SET__.apply(this,arguments);}}""",KEY)
            check("quota failure is explicit and prior raw is unchanged",page.evaluate("()=>window.__P2_QA__.persist()") is False and raw(page)==stable_raw and page.locator("#nl-save-storage-warning").is_visible())
            # A distinct incoming core makes a failed rollback observable.
            rejected=json.loads(json.dumps(fixture))
            rejected["silver"]=stable["silver"]+1
            rejected_file=Path(tmp)/"r10-rejected-import.json"
            rejected_file.write_text(json.dumps(rejected,ensure_ascii=False),encoding="utf-8")
            import_file(page,rejected_file)
            page.get_by_text("Không thể nhập bản lưu:",exact=False).wait_for(timeout=120000)
            check("failed confirmed import rolls back without losing prior Save",raw(page)==stable_raw and critical(live(page))==critical(stable))
            page.evaluate("()=>{Storage.prototype.setItem=window.__R10_REAL_SET__;delete window.__R10_REAL_SET__;}")
            check("save recovers after quota obstruction removed",page.evaluate("()=>window.__P2_QA__.persist()") is True and page.locator("#nl-save-storage-warning").count()==0)
            packed=raw(page);ctx.close()
            # Cold-start and import from both formats.
            ctx,page=open_page(packed)
            check("cold startup of compressed Save",critical(live(page))==critical(restored))
            compressed_file=Path(tmp)/"r10-packed.json";compressed_file.write_text(packed,encoding="utf-8")
            import_file(page,compressed_file)
            page.get_by_text("Đã nhập Save và tiếp tục tại Thành Trì.",exact=False).wait_for(timeout=120000)
            check("compressed import uses native validated transfer",critical(live(page))==critical(restored))
            ctx.close()
            ctx,page=open_page(old_raw)
            old_state=page.evaluate("raw=>window.__P2_QA__.decodeSavedReports(JSON.parse(raw))",old_raw)
            check("real old keys-v1 Save opens without dropping reports",critical(live(page))==critical(old_state))
            ctx.close()
            corrupt=json.loads(packed);corrupt["battleReports"]["crc32"]^=1
            corrupt_raw=json.dumps(corrupt,ensure_ascii=False,separators=(",",":"))
            ctx,page=open_page(corrupt_raw)
            check("bad checksum protects original storage instead of resetting",raw(page)==corrupt_raw and page.evaluate("()=>window.__P2_QA__.persist()") is False and page.locator("#nl-save-storage-warning").is_visible())
            export_button=open_journal(page)
            with page.expect_download(timeout=120000) as event:
                export_button.click()
            protected=Path(tmp)/"protected.json";event.value.save_as(protected)
            check("protected original can be exported exactly",protected.read_text(encoding="utf-8")==corrupt_raw)
            import_file(page,source)
            page.get_by_text("Đã nhập Save và tiếp tục tại Thành Trì.",exact=False).wait_for(timeout=120000)
            check("explicit valid import recovers protected Save",critical(live(page))==critical(restored) and page.locator("#nl-save-storage-warning").count()==0)
            ctx.close();browser.close()
            check("no uncaught browser errors",not errors,errors)
            receipt["completed"]=True
    finally:
        (OUT/"report.json").write_text(json.dumps(receipt,ensure_ascii=False,indent=2),encoding="utf-8")
        server.shutdown();server.server_close()
if __name__=="__main__":
    a=argparse.ArgumentParser();a.add_argument("--evidence",type=Path,required=True);main(a.parse_args().evidence)
