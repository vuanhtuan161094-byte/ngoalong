#!/usr/bin/env python3
"""R10.1 Chromium: exact R9.1 Save420 migration, lean history and R10 protection."""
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
    def core(g):
        return {k:v for k,v in critical(g).items() if k!="battleReports"}
    def summaries_match(new,old):
        rows=new["battleReports"];source=old["battleReports"][:10]
        fields=("id","created","stage","mode","won","formation","seed","turns","rounds","loot","rewards","troopLosses")
        return len(rows)==len(source) and all(
            a.get("summaryVersion")==1 and not any(k in a for k in ("events","opening","final"))
            and all(a.get(k)==b.get(k) for k in fields)
            and (not isinstance(b.get("final",{}).get("e"),list) or a.get("enemyDefeated")==sum(u["hp"]<=0 for u in b["final"]["e"]))
            for a,b in zip(rows,source))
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
                # Every import must observe its OWN result. The previous
                # identical success toast stays mounted for 3.2 seconds.
                # Wait for the old toast to expire before choosing a file.
                page.locator("#toast-mount .toast").wait_for(state="detached",timeout=15000)
                page.once("dialog",lambda d:d.accept())
                page.locator("#import-save").set_input_files(str(path))
            ctx,page=open_page()
            import_file(page,source)
            page.get_by_text("Đã nhập Save và tiếp tục tại Thành Trì.",exact=False).wait_for(timeout=120000)
            restored=live(page)
            check("exact earned day420 core and report metadata migrated",core(restored)==core(fixture) and summaries_match(restored,fixture),{"reportCount":len(restored["battleReports"])})
            check("native persist succeeds",page.evaluate("()=>window.__P2_QA__.persist()") is True)
            packed=raw(page);envelope=json.loads(packed)
            report_bytes=len(json.dumps(envelope["battleReports"],ensure_ascii=False,separators=(",",":")).encode("utf-8"))
            check("real localStorage contains only bounded summary data",envelope["version"]==5 and "battleReportsEncoding" not in envelope and report_bytes<=20000 and summaries_match(envelope,fixture),{"storedChars":len(packed),"reportBytes":report_bytes})
            check("stored Save matches live migrated core",critical(envelope)==critical(restored))
            page.reload(wait_until="domcontentloaded",timeout=180000)
            check("real browser reload retains exact earned core and summaries",critical(live(page))==critical(restored))
            # Build a real R10-format archive with the unchanged legacy codec; do not use it for new writes.
            legacy_packed=page.evaluate("r=>window.__P2_QA__.encodeLegacyReportArchive(r)",fixture)
            # Verify all retained report statistics against the source events, not the migrated object.
            def damage_by_slot(r):
                sums={u["slot"]:{"damage":0,"healing":0} for u in r["opening"]["p"]}
                for e in r["events"]:
                    team=e.get("actorTeam") or (e.get("attacker") or {}).get("team");slot=e.get("actorSlot", (e.get("attacker") or {}).get("slot"))
                    if team!="p" or slot not in sums:continue
                    s=sums[slot]
                    for h in e.get("hits",[]):
                        v=h.get("amount",0)
                        if not isinstance(v,(int,float)) or v<=0:continue
                        if h.get("heal") or h.get("kind")=="heal":
                            if (h.get("team") or (h.get("target") if isinstance(h.get("target"),dict) else {}).get("team"))=="p":s["healing"]+=v
                        elif (h.get("team") or (h.get("target") if isinstance(h.get("target"),dict) else {}).get("team"))=="e":s["damage"]+=v
                return sums
            check("hero statistics agree with original native recorded hit rows",all(
                {u["slot"]:{"damage":u["damage"],"healing":u["healing"]} for u in a["heroStats"]}==damage_by_slot(b)
                for a,b in zip(restored["battleReports"],fixture["battleReports"])))
            # Same-page import of 12 distinct summaries exercises retention without another long simulation.
            stress=json.loads(json.dumps(restored));stress["battleReports"]=[{**restored["battleReports"][0],"id":"lean-"+str(i)} for i in range(12)]
            stressfile=Path(tmp)/"lean-cap.json";stressfile.write_text(json.dumps(stress,ensure_ascii=False),encoding="utf-8")
            import_file(page,stressfile)
            page.get_by_text("Đã nhập Save và tiếp tục tại Thành Trì.",exact=False).wait_for(timeout=120000)
            check("retention keeps exactly ten newest-first summaries", [r["id"] for r in live(page)["battleReports"]]==["lean-"+str(i) for i in range(10)])
            import_file(page,source)
            page.get_by_text("Đã nhập Save và tiếp tục tại Thành Trì.",exact=False).wait_for(timeout=120000)
            reimported=live(page)
            differing=[k for k,v in critical(restored).items() if critical(reimported).get(k)!=v]
            check("original fixture reimport restores expected summary set",not differing,{"differentFields":differing,"reportIds":[r.get("id") for r in reimported["battleReports"]]})
            export_button=open_journal(page)
            with page.expect_download(timeout=120000) as event:
                export_button.click()
            export=Path(tmp)/"r10-export.json";event.value.save_as(export)
            portable=json.loads(export.read_text(encoding="utf-8"))
            check("portable export retains Save v5 and all summary fields",critical(portable)==critical(restored) and "battleReportsEncoding" not in portable)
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
            ctx,page=open_page(legacy_packed)
            check("cold startup of legacy compressed Save migrates summaries",critical(live(page))==critical(restored))
            compressed_file=Path(tmp)/"r10-packed.json";compressed_file.write_text(legacy_packed,encoding="utf-8")
            import_file(page,compressed_file)
            page.get_by_text("Đã nhập Save và tiếp tục tại Thành Trì.",exact=False).wait_for(timeout=120000)
            check("compressed import uses native validated transfer",critical(live(page))==critical(restored))
            ctx.close()
            ctx,page=open_page(old_raw)
            old_state=page.evaluate("raw=>window.__P2_QA__.decodeSavedReports(JSON.parse(raw))",old_raw)
            check("real old keys-v1 Save opens and retains report metadata",core(live(page))==core(old_state) and summaries_match(live(page),old_state))
            ctx.close()
            corrupt=json.loads(legacy_packed);corrupt["battleReports"]["crc32"]^=1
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
