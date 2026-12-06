"""Exact original Mobile troop art, separate from the PREMIUM48 fallback."""
import json
from pathlib import Path
from playwright.sync_api import sync_playwright
from nl_native_pve_a1_browser import open_page,errors
OUT=Path(__file__).resolve().parents[1]/"qa/original-chibi-runtime"
OUT.mkdir(parents=True,exist_ok=True)
IDS=["1","2","3","4","5","10","11","12","14","15","24","25","26","34","64","65","67"]
with sync_playwright() as p:
    browser=p.chromium.launch(headless=True,args=["--no-sandbox","--disable-dev-shm-usage"])
    page=open_page(browser,width=1280)
    page.wait_for_function("()=>__NL_ART_D2_QA__?.premium48Ready() && __NL_ART_D2_QA__?.originalChibiReady()",timeout=120000)
    audit=page.evaluate("""ids=>{
      const d=__NL_ART_D2_QA__,q=__P2_QA__,before=JSON.stringify(q.getGame());
      const rows=ids.map(id=>{const u={nlMobileTroop:{id},team:'p'};return {id,idle:d.originalChibiProbe(u),attack:d.originalChibiProbe(u,true)}});
      const exclusions=[{nlMobileTroop:{id:'13'}},{nlMobileTroop:{id:'1'},nlMobileElite:{id:'20'}},{nlMobileTroop:{id:'1'},nlClassicWebUnit:'nlw-001'},{nlMobileTroop:{id:'999999'}},{troop:'infantry'}];
      return {rows,excluded:exclusions.every(u=>d.originalChibiResolve(u)===null),save:before===JSON.stringify(q.getGame())};
    }""",IDS)
    assert audit["excluded"] and audit["save"] and len(audit["rows"])==17
    assert all(r["idle"]["sourceId"]==r["attack"]["sourceId"]==r["id"] and r["idle"]["alpha"]>30 and r["attack"]["alpha"]>30 and r["idle"]["hash"]!=r["attack"]["hash"] for r in audit["rows"]),audit
    page.evaluate("""()=>{const c=__NL_CONTENT_C_QA__,n=c.nextNpc();if(!n||!c.startNpc(n.n.id))throw Error('first native Mobile battle unavailable');const q=__P2_QA__;q.debugBattle().next=Date.now()+999999;q.stepBattle()}""")
    page.wait_for_function("()=>__P2_QA__.debugBattle()?.current?.attacker")
    actual=page.evaluate("""()=>{
      const q=__P2_QA__,d=__NL_ART_D2_QA__,b=q.debugBattle(),before=JSON.stringify(q.getGame()),units=JSON.stringify([b.p,b.e]),events=b.events.length,m0=d.metrics();
      for(const ms of [70,290,520,790]){__P41_QA__.setVisualElapsed(ms);__P41_QA__.drawScene(performance.now());}
      const m=d.metrics();
      return {draws:m.originalTroops-m0.originalTroops,groups:m.originalGroups-m0.originalGroups,byId:m.originalById,byPose:m.originalByPose,save:before===JSON.stringify(q.getGame()),units:units===JSON.stringify([b.p,b.e]),events:events===b.events.length,version:q.getGame().version};
    }""")
    assert actual["draws"]>0 and actual["draws"]==9*actual["groups"] and actual["save"] and actual["units"] and actual["events"] and actual["version"]==5,actual
    for ms in (70,290,520,790):
        page.evaluate("(ms)=>{__P41_QA__.setVisualElapsed(ms);__P41_QA__.drawScene(performance.now())}",ms)
        page.screenshot(path=str(OUT/f"native-mobile-{ms}.png"))
    assert not errors,errors
    (OUT/"report.json").write_text(json.dumps({"audit":audit,"actual":actual,"errors":errors},indent=2))
    print("PASS 17 exact original source bindings, native Mobile draw and Save/event invariants")
    browser.close()
