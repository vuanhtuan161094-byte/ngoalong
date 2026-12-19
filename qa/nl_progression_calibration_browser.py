"""P2 comparative calibration: isolated synthetic saves, not earned player progression.
No production source edits. Record losses and launch blocks, not forced victories."""
from pathlib import Path
from collections import defaultdict
import json
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]
OUT=ROOT/"qa/player-guide-runtime"
OUT.mkdir(parents=True,exist_ok=True)
report={"classification":"DETERMINISTIC_SYNTHETIC_PROFILE_NOT_PLAYER_WIN_RATE","samples":[],"errors":[]}
with sync_playwright() as p:
    browser=p.chromium.launch(headless=True,args=["--no-sandbox","--disable-dev-shm-usage"])
    context=browser.new_context(offline=True,viewport={"width":1280,"height":720})
    page=context.new_page()
    page.add_init_script("window.__P2_ENABLE_QA__=true")
    page.on("pageerror",lambda e:report["errors"].append(str(e)))
    try:
        page.goto((ROOT/"index.html").as_uri(),wait_until="domcontentloaded",timeout=180000)
        page.wait_for_function("()=>document.getElementById('nl-boot-screen')?.hidden&&window.__NL_CONTENT_C_QA__&&window.__P3_QA__",timeout=180000)
        page.locator('#nl-player-guide [data-nl-guide="nation"]:visible').click()
        page.locator('#view [data-nation="thuc"]:visible').click()
        base=page.evaluate("()=>__P2_QA__.getGame()")
        catalog=page.evaluate("""()=>{const c=__NL_CONTENT_C_QA__,x=c.campaignIdCrosswalk(),maps=[];
          for(const r of x.maps){const k=r.mapId||r.runtimeMapId||r.id||('wiki-map-'+r.sourceId),m=c.map(k)||c.map('wiki-map-'+String(k).replace(/^wiki-map-/,''));
          if(m)maps.push(m);}
          if(maps.length!==249){maps.length=0;for(let i=1;i<=10000;i++){const m=c.map('wiki-map-'+i);if(m)maps.push(m);}}
          const list=maps.flatMap(m=>m.npcs.map((n,i)=>({id:n.id,map:m.id,mapName:m.name,gate:m.sourceUnlockLevel??null,boss:!!n.boss,index:i,scale:c.npcDifficulty(n.id),previous:m.npcs.slice(0,i).map(v=>v.id)})));
          const chosen=[];for(let band=0;band<9;band++){const mid=band*10+5.5,rows=list.filter(n=>n.boss&&Math.floor((n.scale-1)/10)===band);rows.sort((a,b)=>Math.abs(a.scale-mid)-Math.abs(b.scale-mid)||a.id.localeCompare(b.id));if(rows.length)chosen.push(rows[0]);}
          const registry=window.__NL_MOBILE_RECRUIT__.routeRegistry();
          return {maps:maps.length,npcs:list.length,unique:new Set(list.map(n=>n.id)).size,bosses:list.filter(n=>n.boss).length,chosen,gateAudit:c.campaignGateAudit(),routes:registry.map(r=>({id:r.id,method:r.sourceMethod,classification:r.classification,source:r.source,guide:r.guide,fallback:r.fallback})),presets:__P3_QA__.presets.map(p=>p.id)};}""")
        report["catalog"]=catalog
        if catalog["maps"]!=249 or catalog["unique"]!=5063:
            raise AssertionError(("catalog coverage",catalog["maps"],catalog["unique"]))
        # Equal profiles across all three modes. No injected gear or passive bonuses.
        profiles=[{"name":"early","level":20,"troops":450,"rebirth":0,"hall":3},
                  {"name":"middle","level":60,"troops":1000,"rebirth":0,"hall":6},
                  {"name":"late","level":100,"troops":2000,"rebirth":8,"hall":12}]
        objectives=[{"kind":"web","stage":s} for s in range(1,29)]
        objectives += [{"kind":"mobile",**r} for r in catalog["chosen"]]
        objectives += [{"kind":"tower","floor":n} for n in (21,40,60,80,100,200,300,400,500)]
        report["profiles"]=profiles
        for profile in profiles:
            for objective in objectives:
                for trial,preset in enumerate(catalog["presets"][:2]):
                    row=page.evaluate("""({base,profile,o,preset,trial})=>{
                      const q=__P2_QA__,c=__NL_CONTENT_C_QA__,g=structuredClone(base);
                      q.closeBattle();g.roster=['liu','guan','zhang','zhao','huang'];
                      g.hero=g.hero||{};g.nlClassicAdvanced.growth=g.nlClassicAdvanced.growth||{};g.nlClassicWorldA4.rebirth=g.nlClassicWorldA4.rebirth||{};
                      for(const id of g.roster){g.hero[id]={...(g.hero[id]||{}),level:profile.level,xp:0,troops:profile.troops};g.nlClassicAdvanced.growth[id]={advanced:profile.level>40};g.nlClassicWorldA4.rebirth[id]=profile.rebirth;}
                      g.buildings.palace=profile.hall;g.nlCity.levels.nl_city_hall=profile.hall;
                      g.silver=1000000;g.grain=1000000;g.reserve=50000;g.nlClassicA.orders=60;
                      g.cleared=Array.from({length:o.kind==='web'?o.stage-1:o.kind==='tower'?3:1},(_,i)=>i+1);
                      g.nlContentC.cleared={};g.nlContentC.mobileCommanderLevel=440;
                      g.activity.towerTries=3;
                      if(o.kind==='mobile')for(const id of o.previous)g.nlContentC.cleared[id]=true;
                      if(o.kind==='tower'){g.towerFloor=20;g.nlContentC.extraFloor=o.floor-21;}
                      q.setGame(g);__P3_QA__.assign(preset);
                      const loaded=q.getGame(),levelCheck=loaded.roster.every(id=>loaded.hero[id].level===profile.level);
                      if(!levelCheck)return {opened:false,error:'FIXTURE_LEVEL_DRIFT',levels:loaded.roster.map(id=>loaded.hero[id].level)};
                      if(o.kind==='web')q.beginBattle(o.stage);else if(o.kind==='mobile')c.startNpc(o.id);else c.startTower();
                      const b=q.debugBattle();if(!b||b.finished)return {opened:false,error:'LAUNCH_BLOCKED',levels:loaded.roster.map(id=>loaded.hero[id].level)};
                      b.seed=7777+trial*101;
                      const hp=x=>x.reduce((s,u)=>s+Math.max(0,u.hp||0),0),opening={p:hp(b.p),e:hp(b.e),players:b.p.length,enemies:b.e.length};
                      q.skipBattle();const d=q.getBattle();
                      return {opened:true,win:d?.won===true,finished:!!d?.finished,turns:d?.turns??null,opening,remaining:d?hp(d.p):null,enemyRemaining:d?hp(d.e):null};
                    }""",{"base":base,"profile":profile,"o":objective,"preset":preset,"trial":trial})
                    data={"profile":profile["name"],"level":profile["level"],"kind":objective["kind"],"objective":objective.get("stage",objective.get("id",objective.get("floor"))),"scale":objective.get("scale"),"preset":preset,"trial":trial,**row}
                    report["samples"].append(data)
                    print("PROGRESSION ACTUAL",json.dumps(data,ensure_ascii=False),flush=True)
            (OUT/"progression-calibration.json").write_text(json.dumps(report,ensure_ascii=False,indent=2),encoding="utf-8")
        grouped=defaultdict(list)
        for row in report["samples"]:grouped[(row["kind"],row["objective"],row["profile"])].append(row)
        report["summary"]=[{"kind":k[0],"objective":k[1],"profile":k[2],"trials":len(v),"opened":sum(x["opened"] for x in v),"wins":sum(x.get("win",False) for x in v),"finished":sum(x.get("finished",False) for x in v)} for k,v in grouped.items()]
        assert report["samples"] and not report["errors"],report["errors"]
        assert all(x.get("opened") and x.get("finished") for x in report["samples"]),"Incomplete samples: see report; no invented equivalences"
    finally:
        (OUT/"progression-calibration.json").write_text(json.dumps(report,ensure_ascii=False,indent=2),encoding="utf-8")
        context.close()
        browser.close()
