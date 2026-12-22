"""PREMIUM48: exact atlas models plus actual native P2 combat at desktop/mobile."""
import json
from pathlib import Path
from playwright.sync_api import sync_playwright
from nl_native_pve_a1_browser import open_page, errors

ROOT=Path(__file__).resolve().parents[1]
OUT=ROOT/"qa"/"premium48-runtime"
OUT.mkdir(parents=True,exist_ok=True)
MAN=json.loads((ROOT/"assets/ngoalong/premium48/manifest.json").read_text(encoding="utf-8"))
ROLES={"infantry":"INF","spear":"SPR","cavalry":"CAV","archer":"ARC","strategist":"STR","support":"SUP","drum":"DRM"}
probes=[]
for f,p in ROLES.items():
    for t in range(1,5): probes.append({"u":{"troop":f,"nlClassicWebTier":t,"team":"p"},"want":p+f"{t:02d}"})
for m in MAN["models"].values():
    if "sourceAppearanceId" in m:
        probes.append({"u":{"troop":m["family"],"nlMobileElite":{"id":m["sourceAppearanceId"]},"team":"e"},"want":m["id"]})
assert len(probes)==48
RECOVERY=json.loads((ROOT/"docs/art/troop_sprite_recovery_20261214.json").read_text(encoding="utf-8"))
with sync_playwright() as p:
    browser=p.chromium.launch(headless=True,args=["--no-sandbox","--disable-dev-shm-usage"])
    results=[]
    for width in (1280,390):
        page=open_page(browser,width=width)
        page.wait_for_function("__NL_ART_D2_QA__?.ready() && __NL_ART_D2_QA__?.premium48Ready() && __NL_ART_D2_QA__?.originalChibiReady()",timeout=120000)
        audit=page.evaluate("""rows=>{
          const d=__NL_ART_D2_QA__,q=__P2_QA__,before=JSON.stringify(q.getGame());
          const models=rows.map(({u,want})=>{
            const idle=d.premium48Probe(u),attack=d.premium48Probe(u,true);
            return {want,id:d.premium48Resolve(u),idle,attack,player:d.premium48Layout({...u,team:'p'}),enemy:d.premium48Layout({...u,team:'e'})};
          });
          const examples={'1':'INF01','14':'INF02','2':'INF03','60':'INF04','133':'INF04','57':'SUP03','58':'DRM03','112':null,'104':null};
          const mobile=Object.entries(examples).map(([id,want])=>({id,want,actual:d.premium48Resolve({troop:'infantry',nlMobileTroop:{id}})}));
          return {count:d.premium48ModelCount(),models,mobile,save:JSON.stringify(q.getGame())===before,legacy:d.premium48LegacyProbe()};
        }""",probes)
        audit["recovery"]=page.evaluate("""ledger=>{
          const q=__P2_QA__,before=JSON.stringify(q.getGame()),api=window.__NL_CONTENT_C_QA__,icons=window.__NL_PREMIUM_ICONS__||{};
          const ordinary=ledger.ordinary.map(r=>{const a=__NL_TROOP_ART_IDENTITY__({troop:r.role,nlMobileTroop:{id:r.id}}),src=api.mobileTroopRecord(r.id),f=icons.troopIconRefs?.[r.id],ref=icons.sourceIconFileRefs?.[f],uri=(ref&&icons[ref[0]]?.[ref[1]])||icons.sourceIconExtra?.[f];return {id:r.id,valid:a?.ready&&a.binding===r.binding&&a.modelId===r.modelId&&a.sourceId===r.id&&src?.name===r.name&&src?.tier===r.tier&&f===r.iconFilename&&typeof uri==='string'&&uri.startsWith('data:image/')};});
          const elite=ledger.elite.map(r=>{const a=__NL_TROOP_ART_IDENTITY__({troop:r.role,nlMobileElite:{id:r.id}});return {id:r.id,valid:a?.ready&&a.binding==='elite-source-id'&&a.modelId===r.modelId&&a.sourceId===r.id};});
          return {ordinary:ordinary.length,elite:elite.length,wrongOrdinary:ordinary.filter(r=>!r.valid).map(r=>r.id),wrongElite:elite.filter(r=>!r.valid).map(r=>r.id),save:before===JSON.stringify(q.getGame())};
        }""",RECOVERY)
        assert audit["recovery"]=={"ordinary":225,"elite":20,"wrongOrdinary":[],"wrongElite":[],"save":True},audit["recovery"]
        print("SPRITE_RECOVERY_FULL_ID_AUDIT",width,json.dumps(audit["recovery"],ensure_ascii=False),flush=True)
        assert audit["count"]==48 and audit["save"],audit
        assert all(x["id"]==x["want"] and x["idle"] and x["attack"] and x["idle"]["alpha"]>30 and
                   x["attack"]["alpha"]>30 and x["idle"]["index"]!=x["attack"]["index"] and
                   x["idle"]["hash"]!=x["attack"]["hash"] for x in audit["models"]),audit
        # R3: every exact model must occupy three rows of three on both
        # mirrored sides, with bounded slot footprint and separated ranks.
        for x in audit["models"]:
            p,e=x["player"],x["enemy"]
            assert p["id"]==e["id"]==x["want"]
            pts=p["points"]; ys=sorted(set(y for _,y in pts))
            assert len(pts)==9 and len({tuple(t) for t in pts})==9 and ys==[-28,0,28],(x["want"],pts)
            assert sorted((-a,b) for a,b in pts)==sorted(tuple(t) for t in e["points"])
            for y in ys:
                xs=sorted(a for a,b in pts if b==y)
                assert len(xs)==3 and all(b-a>=(38 if p["wide"] else 35) for a,b in zip(xs,xs[1:])),(x["want"],xs)
            assert max(abs(a) for a,b in pts)<=38
            assert p["footOffset"]==e["footOffset"]==8 and p["labelBaseline"]==e["labelBaseline"]==-53 and p["slotPitch"]==e["slotPitch"]==110
            # Allow 4px shadow/bob below the last feet and 14px above the next name baseline.
            assert p["slotPitch"]+p["labelBaseline"]-14-(max(ys)+p["footOffset"]+4)>=3
        if width==1280:
            scale=page.evaluate("""rows=>rows.map(({u,want})=>({want,
              phases:[false,true].map(action=>({
                p:__NL_ART_D2_QA__.premium48DesktopScaleProbe({...u,team:'p'},action),
                e:__NL_ART_D2_QA__.premium48DesktopScaleProbe({...u,team:'e'},action)}))}))""",probes)
            assert len(scale)==48
            for x in scale:
                for phase in x["phases"]:
                    p,e=phase["p"],phase["e"]
                    assert p["id"]==e["id"]==x["want"] and p["minAlpha"]>30 and e["minAlpha"]>30,x
                    # CI917/930 accepted family-dependent desktop sizing. Preserve
                    # all 48 models, both poses/sides, and the 10% overlap gate.
                    model=audit["models"][scale.index(x)]["player"]
                    expected=(47 if model["wide"] else 50)*(1.06 if model["family"]=="support" else 1.12)
                    assert abs(p["height"]-expected)<1e-6 and abs(e["height"]-expected)<1e-6,x
                    for side in (p,e):
                        assert len(side["points"])==9 and len({tuple(t) for t in side["points"]})==9 and sorted(set(b for a,b in side["points"]))==[-38,0,38],x
                        assert max(abs(a) for a,b in side["points"])<=46 and max(abs(b) for a,b in side["points"])<=38 and side["overlap"]<=.10,x
                    assert sorted((-a,b) for a,b in p["points"])==sorted(tuple(t) for t in e["points"]),x
            audit["desktopScale"]=scale
        assert all(x["want"]==x["actual"] for x in audit["mobile"]),audit["mobile"]
        if audit["legacy"] is not None:
            # The first probe requests the deferred legacy image; wait for decode, not just its request.
            page.wait_for_function("() => __NL_ART_D2_QA__.premium48LegacyProbe() === true",timeout=120000)
            audit["legacy"]=page.evaluate("() => __NL_ART_D2_QA__.premium48LegacyProbe()")
            assert audit["legacy"] is True
        page.evaluate("""()=>{const q=__P2_QA__;q.beginBattle(1,'campaign');q.debugBattle().next=Date.now()+999999;q.stepBattle()}""")
        page.wait_for_function("__P2_QA__.debugBattle()?.current?.attacker && __P2_QA__.debugBattle()?.current?.hits?.length")
        page.wait_for_function("__NL_WEB55_QA__?.terrain().ready && __NL_WEB55_QA__.terrain().last==='ancient-pve-r1'",timeout=120000)
        terrain=page.evaluate("()=>__NL_WEB55_QA__.terrain()")
        assert terrain=={"ready":True,"width":1056,"height":480,"last":"ancient-pve-r1","eligible":True,"scope":[True,False,False,False]},terrain
        audit["terrain"]=terrain
        if width==1280:
            page.wait_for_function("""()=>document.querySelector('.nl-side-battle-cards .nl-battle-hero-tile[data-hp]')""")
            hud=page.evaluate("""()=>{
              const b=__P2_QA__.debugBattle(),root=document.querySelector('.nl-side-battle-cards');
              const sides=[...root.querySelectorAll('.nl-battle-hero-strip>.nl-battle-hero-side')];
              const wrap=root.querySelector('.battle-canvas-wrap').getBoundingClientRect(),head=root.querySelector('.battle-head').getBoundingClientRect(),foot=root.querySelector('.battle-footer').getBoundingClientRect();
              return {canvas:{left:wrap.left,right:wrap.right,top:wrap.top,bottom:wrap.bottom},headBottom:head.bottom,footTop:foot.top,sides:sides.map((side,i)=>{
                const units=i?b.e:b.p,tiles=[...side.querySelectorAll('.nl-battle-hero-tile')];
                const r=side.getBoundingClientRect();
                return {count:tiles.length,want:Math.min(5,units.length),x:r.x,right:r.right,top:r.top,bottom:r.bottom,
                  exact:tiles.every((t,j)=>t.dataset.heroId===String(units[j].id||'')&&
                    t.querySelector('small').textContent===String(units[j].name||units[j].id||'')&&
                    Number(t.dataset.hp)===Math.max(0,Number(units[j].hp)||0)&&
                    Number(t.dataset.morale)===Math.max(0,Number(units[j].morale)||0)&&(()=>{const a=window.__NL_TROOP_ART_IDENTITY__(units[j]);return !a||(t.dataset.troopArtBinding===a.binding&&t.dataset.troopArtModel===a.modelId&&t.dataset.troopArtSourceId===a.sourceId);})())};
              })};
            }""")
            assert len(hud["sides"])==2 and all(s["count"]==s["want"] and s["exact"] and s["top"]>=0 and s["bottom"]<=hud["headBottom"]+1 for s in hud["sides"]),hud
            assert hud["sides"][0]["right"]<=hud["sides"][1]["x"] and hud["canvas"]["right"]-hud["canvas"]["left"]>=1240 and hud["canvas"]["bottom"]-hud["canvas"]["top"]>=540,hud
            assert hud["canvas"]["top"]>=hud["headBottom"]-1 and hud["canvas"]["bottom"]<=hud["footTop"]+1,hud
        result=page.evaluate("""()=>{
          const q=__P2_QA__,d=__NL_ART_D2_QA__,b=q.debugBattle();
          const before=JSON.stringify(q.getGame()),units=JSON.stringify([b.p,b.e]),events=b.events.length;
          const m0=d.metrics();
          for(const ms of [70,290,520,790]){
            __P41_QA__.setVisualElapsed(ms);__P41_QA__.drawScene(performance.now());
          }
          const m=d.metrics();
          return {saveVersion:q.getGame().version,saveInvariant:before===JSON.stringify(q.getGame()),
            unitInvariant:units===JSON.stringify([b.p,b.e]),eventInvariant:events===b.events.length,
            premiumDraws:m.premiumTroops-m0.premiumTroops,groups:m.premiumGroups-m0.premiumGroups,
            originalDraws:m.originalTroops-m0.originalTroops,originalGroups:m.originalGroups-m0.originalGroups,
            premiumExpected:m.premiumExpectedTroops-m0.premiumExpectedTroops,originalExpected:m.originalExpectedTroops-m0.originalExpectedTroops,
            originalAttackDraws:['attack_anticipation','attack_contact','attack_recovery','skill'].reduce((n,key)=>n+(m.originalByPose[key]||0)-(m0.originalByPose[key]||0),0),
            attackDraws:(m.premiumByFrame[1]||0)-(m0.premiumByFrame[1]||0),
            effects:m.fx-m0.fx,polish:m.polishFx-m0.polishFx,byModel:m.premiumByModel};
        }""")
        assert result["saveVersion"]==5 and result["saveInvariant"] and result["unitInvariant"] and result["eventInvariant"],result
        # Retain exact 48-model probes above; live units with exact original
        # Mobile art now use the separate, accurately counted source painter.
        assert result["premiumDraws"]>0 and result["groups"]>0 and result["originalDraws"]>0 and result["originalGroups"]>0 and result["attackDraws"]+result["originalAttackDraws"]>0 and result["polish"]>0,result
        # Full-strength model geometry remains nine figures (probes above).
        # On actual battle frames the native HP-driven roster may be smaller.
        # Verify exact successful draws against the planned visible figures.
        full_count=9
        assert result["premiumDraws"]==result["premiumExpected"] and result["groups"]<=result["premiumExpected"]<=full_count*result["groups"],result
        assert result["originalDraws"]==result["originalExpected"] and result["originalGroups"]<=result["originalExpected"]<=full_count*result["originalGroups"],result
        for ms in (70,290,520,790):
            page.evaluate("(ms)=>{__P41_QA__.setVisualElapsed(ms);__P41_QA__.drawScene(performance.now())}",ms)
            assert page.evaluate("()=>__NL_WEB55_QA__.terrain().last")=="ancient-pve-r1"
            page.locator("#battle-canvas").screenshot(path=str(OUT/f"{width}-{ms}.png"))
            if width==1280:
                page.screenshot(path=str(OUT/f"desktop-hud-{ms}.png"))
        results.append({"width":width,"audit":audit,"battle":result})
        print("PREMIUM48",width,json.dumps(result),flush=True)
        page.close()
    assert not errors,errors
    browser.close()
(OUT/"report.json").write_text(json.dumps(results,indent=2,ensure_ascii=False),encoding="utf-8")
