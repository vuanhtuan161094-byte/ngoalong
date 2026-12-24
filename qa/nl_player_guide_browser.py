"""Fresh-Save player guide; all transactions through real visible native controls."""
from datetime import datetime,timezone
from pathlib import Path
import json
import os
from playwright.sync_api import sync_playwright
from nl_native_pve_a1_browser import open_page,errors
from nl_runtime_perf import RuntimeProfile

ROOT=Path(__file__).resolve().parents[1]
OUT=ROOT/"qa/player-guide-runtime"
OUT.mkdir(parents=True,exist_ok=True)
def open_combat_5v5(browser,record_video_dir=None,build=None):
    combat=open_page(browser,width=1280,record_video_dir=record_video_dir,base_url=build.as_uri() if build else None)
    opening=combat.evaluate("""()=>{
      const q=__P2_QA__,base=structuredClone(q.getGame());
      for(const stage of [28,24,20,16,12]){
        q.closeBattle('city');
        const g=structuredClone(base);
        g.roster=['liu','guan','zhang','zhao','huang'];
        g.slots=['guan','zhang','liu','zhao','huang',null,null,null,null];
        g.hero=g.hero||{};g.nlClassicAdvanced.growth=g.nlClassicAdvanced.growth||{};
        g.nlClassicWorldA4.rebirth=g.nlClassicWorldA4.rebirth||{};
        for(const id of g.roster){
          g.hero[id]={...(g.hero[id]||{}),level:60,xp:0,troops:1600};
          g.nlClassicAdvanced.growth[id]={advanced:true};g.nlClassicWorldA4.rebirth[id]=0;
        }
        g.buildings.palace=12;g.nlCity.levels.nl_city_hall=12;
        g.silver=1000000;g.grain=1000000;g.nlClassicA.orders=60;
        g.cleared=Array.from({length:stage-1},(_,i)=>i+1);
        q.setGame(g);q.beginBattle(stage,'campaign');
        const battle=q.debugBattle();
        if(battle&&!battle.finished&&battle.p.filter(u=>u.hp>0).length===5&&battle.e.filter(u=>u.hp>0).length===5)
          return {stage,players:battle.p.length,enemies:battle.e.length,playerIds:battle.p.map(u=>u.id),enemyIds:battle.e.map(u=>u.id),classification:'ISOLATED_NATIVE_COMBAT_PERFORMANCE_FIXTURE'};
      }
      return null;
    }""")
    assert opening and opening["players"]==opening["enemies"]==5,opening
    combat.wait_for_selector("#battle-canvas:visible")
    return combat,opening

def sample_combat_5v5(browser,profile,build=None,screenshot=None):
    combat,opening=open_combat_5v5(browser,build=build)
    profile.sample(combat,"native-combat-5v5",duration_ms=10000)
    sample=profile.report["samples"][-1]
    sample["opening"]=opening
    sample["end"]=combat.evaluate("""()=>{const b=__P2_QA__.debugBattle();return {finished:!!b?.finished,events:b?.events?.length||0,aliveP:b?.p?.filter(u=>u.hp>0).length,aliveE:b?.e?.filter(u=>u.hp>0).length};}""")
    sample["hardware"]=Path("/proc/cpuinfo").read_text().split("model name",1)[-1].splitlines()[0].strip(" :\t") if Path("/proc/cpuinfo").exists() else "not available"
    profile.write()
    print("COMBAT 5V5 PERF "+json.dumps(sample,ensure_ascii=False),flush=True)
    assert sample["battleAtStart"],sample
    if build is not None:
        sample["masterCache"]=combat.evaluate("()=>window.__NL_ART_D2_QA__?.directMasterCacheStats?.()||null")
        profile.write()
    combat.screenshot(path=str(screenshot or OUT/"combat-5v5.png"))
    combat.context.close()
    return sample

def render_premium_vfx_masters(page):
    """Export reusable source-backed RGBA master sheets; no synthetic P2 casts."""
    import base64, hashlib, shutil, subprocess
    from PIL import Image, ImageDraw
    master=OUT/"ce-vfx-masters"
    master.mkdir(exist_ok=True)
    page.evaluate("()=>__P2_QA__.closeBattle('city')")
    profiles=page.evaluate("()=>Object.keys(__NL_ART_D2_QA__.semanticProfiles()).sort()")
    assert len(profiles)==14
    # R2 modifies only these four master profiles. Reuse ten accepted R1 sheets.
    profiles=[name for name in profiles if name in {"blade","dragon","lightning","strategy"}]
    assert len(profiles)==4
    cell=320; fps=60; frame_count=60
    records=[]; sheets={}; baseline={}
    for profile in profiles:
        result=page.evaluate("""async profile=>{
          const p=__NL_ART_D2_QA__.premiumMaster(profile),deadline=performance.now()+30000;
          while(!p.ready()){if(performance.now()>deadline)throw Error('master decode '+profile);await new Promise(r=>setTimeout(r,50));}
          const cell=320,c=document.createElement('canvas');c.width=c.height=cell*8;const x=c.getContext('2d');
          const b=document.createElement('canvas');b.width=cell*4;b.height=cell;const y=b.getContext('2d');
          const times=[110,325,32*1000/60,790];
          function draw(ctx,i,ms,premium){
            const xx=(i%8)*cell,yy=Math.floor(i/8)*cell;
            ctx.save();ctx.beginPath();ctx.rect(xx,yy,cell,cell);ctx.clip();ctx.translate(xx+cell/2,yy+cell/2);
            ctx.scale(1.55,1.55);const ok=p.paint(ctx,ms,{x:0,y:47},premium);ctx.restore();return ok;
          }
          let painted=0;
          for(let i=0;i<60;i++)if(draw(x,i,i*1000/60,true))painted++;
          times.forEach((ms,i)=>draw(y,i,ms,false));
          return {sourceIds:p.sourceIds,painted,rgba:c.toDataURL('image/png').split(',')[1],baseline:b.toDataURL('image/png').split(',')[1]};
        }""",profile)
        assert result["painted"]==60,(profile,result["painted"])
        name="MASTER-"+profile+".png"
        raw=base64.b64decode(result["rgba"])
        (master/name).write_bytes(raw)
        from io import BytesIO
        im=Image.open(BytesIO(raw)).convert("RGBA")
        assert im.size==(2560,2560)
        counts=[]
        for i in range(frame_count):
            x=(i%8)*cell;y=(i//8)*cell
            a=im.crop((x,y,x+cell,y+cell)).getchannel("A")
            counts.append(a.point(lambda p:255 if p>16 else 0).histogram()[255])
        assert max(counts)>0,profile
        sheets[profile]=im
        baseline[profile]=Image.open(BytesIO(base64.b64decode(result["baseline"]))).convert("RGBA")
        records.append({"profile":profile,"file":name,"sourceIds":result["sourceIds"],"sha256":hashlib.sha256(raw).hexdigest(),"cell":cell,"columns":8,"rows":8,"frameCount":frame_count,"fps":fps,"durationMs":1000,"visibleFrames":sum(n>0 for n in counts)})
    # Side-by-side actual master frames: old source painter / new source + master.
    # Dark field, no extra post-processing, same position and scale.
    try:
        from PIL import ImageFont
        titlefont=ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf",24)
        font=ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",15)
    except OSError:
        titlefont=font=ImageFont.load_default()
    def frame(profile,i):
        x=(i%8)*cell;y=(i//8)*cell
        return sheets[profile].crop((x,y,x+cell,y+cell))
    for offset in range(0,len(profiles),4):
        batch=profiles[offset:offset+4]
        board=Image.new("RGB",(1280,720),"#151d26");d=ImageDraw.Draw(board)
        d.text((25,18),"NGOA LONG  /  PREMIUM MASTER R2   •   SOURCE VS LAYERED",font=titlefont,fill="#f0d4a6")
        d.text((25,49),"Source-only vs R2 contact (~533 ms). No simulated damage.",font=font,fill="#b0c1c7")
        for j,profile in enumerate(batch):
            x=16+(j%2)*632;y=78+(j//2)*310
            d.rounded_rectangle((x,y,x+616,y+298),radius=10,fill="#202e36")
            d.text((x+15,y+9),profile.upper(),font=titlefont,fill="#f0d4a6")
            old=baseline[profile].crop((2*cell,0,3*cell,cell)).resize((236,236),Image.Resampling.LANCZOS)
            new=frame(profile,32).resize((236,236),Image.Resampling.LANCZOS)
            board.paste(old,(x+34,y+35),old);board.paste(new,(x+344,y+35),new)
            d.text((x+58,y+275),"SOURCE ONLY",font=font,fill="#b0c1c7");d.text((x+361,y+275),"PREMIUM R2",font=font,fill="#f0d4a6")
        board.save(OUT/("CE-vfx-master-before-after-"+str(offset//4+1).zfill(2)+".png"))
    # Native master render frames, not a browser recording with variable fps.
    ffmpeg=shutil.which("ffmpeg")
    if not ffmpeg:
        import imageio_ffmpeg
        ffmpeg=imageio_ffmpeg.get_ffmpeg_exe()
    assert ffmpeg and Path(ffmpeg).is_file(),"FFmpeg dependency unavailable"
    video_dir=OUT/"ce-video";video_dir.mkdir(exist_ok=True)
    video=video_dir/"CE-premium-masters-R2-60fps.mp4"
    proc=subprocess.Popen([ffmpeg,"-y","-loglevel","error","-f","rawvideo","-pix_fmt","rgb24","-s","1280x720","-r","60","-i","-","-c:v","libx264","-threads","2","-preset","fast","-crf","18","-pix_fmt","yuv420p","-movflags","+faststart",str(video)],stdin=subprocess.PIPE)
    for offset in range(0,len(profiles),4):
        batch=profiles[offset:offset+4]
        for i in range(84):
            board=Image.new("RGB",(1280,720),"#151d26");d=ImageDraw.Draw(board)
            d.text((25,18),"NGOA LONG  /  PREMIUM VFX MASTERS R2",font=titlefont,fill="#f0d4a6")
            d.text((25,48),"60 FPS • reusable RGBA source-backed masters • no gameplay simulation",font=font,fill="#b0c1c7")
            for j,profile in enumerate(batch):
                x=16+(j%2)*632;y=78+(j//2)*310
                d.rounded_rectangle((x,y,x+616,y+298),radius=10,fill="#202e36")
                if i<60:
                    im=frame(profile,i)
                    board.paste(im,(x+148,y-3),im)
                d.text((x+15,y+12),profile.upper(),font=titlefont,fill="#f0d4a6")
                phase="charge" if i<14 else "release" if i<26 else "impact" if i<39 else "afterglow" if i<60 else "rest"
                d.text((x+15,y+273),phase.upper(),font=font,fill="#c2d1d6")
            proc.stdin.write(board.tobytes())
    proc.stdin.close()
    assert proc.wait()==0
    shutil.copyfile(ROOT/"tools/nl_art_d2.js",master/"nl_art_d2.js")
    manifest={"classification":"REUSABLE_SOURCE_BACKED_FAMILY_MASTERS_NOT_INDIVIDUAL_CASTS","revision":"PREMIUM-R2","retainedR1Profiles":10,"baselineCommit":"b01896f99b8a76c8ba044693d25a6ba3d6426e19","baseCoverage":970,"registeredC9":583,"npcFamilyOnly":387,"profileCount":len(profiles),"frames":len(profiles)*frame_count,"frameCountPerProfile":frame_count,"fps":fps,"sourceFile":"nl_art_d2.js","sourceSha256":hashlib.sha256((master/"nl_art_d2.js").read_bytes()).hexdigest(),"masters":records,"video":video.name,"videoSha256":hashlib.sha256(video.read_bytes()).hexdigest(),"scope":"art-only; four revised families; ten R1 families retained; no independent acceptance of 970 casts"}
    (master/"manifest.json").write_text(json.dumps(manifest,ensure_ascii=False,indent=2))
    (OUT/"ce-premium-vfx-master-receipt.json").write_text(json.dumps(manifest,ensure_ascii=False,indent=2))
    print("CE_PREMIUM_VFX_MASTERS "+json.dumps({k:manifest[k] for k in ["profileCount","frames","fps","sourceSha256","videoSha256"]}),flush=True)
    return manifest


def render_total_vfx_gallery(page):
    """Render all 583 registered names using the exact shared browser painter.
    One representative audited route per name; other route variants retained
    in the manifest. This is art evidence, not a simulated native P2 cast."""
    import base64
    from collections import Counter, defaultdict
    registry=json.loads((ROOT/"data/ngoalong/skill_vfx_c9.json").read_text(encoding="utf-8"))
    audit=json.loads((ROOT/registry["source"]).read_text(encoding="utf-8"))
    r3_icons=json.loads((ROOT/"assets/ngoalong/asset_factory/r3/skill-art-runtime.json").read_text(encoding="utf-8"))["art"]
    r4_plan=json.loads((ROOT/"assets/ngoalong/asset_factory/r4/reviewed-bindings.json").read_text(encoding="utf-8"))
    expected_icons={name:{"id":row["id"],"sha256":row["sha256"]} for name,row in r3_icons.items()}
    for row in r4_plan["bindings"]:
        if row["kind"]=="heroSkill":
            assert row["key"] not in expected_icons,row["key"]
            expected_icons[row["key"]]={"id":row["assetId"],"sha256":row["sha256"]}
    assert len(r3_icons)==79 and len(expected_icons)==79+r4_plan["coverage"]["newSkillNames"]
    def key(s):
        import unicodedata
        return unicodedata.normalize("NFC",s.split(" · ")[0].strip()).lower()
    routes=defaultdict(list)
    for row in audit["routes"]:
        routes[key(row[4])].append(row)
    assert set(routes)==set(registry["skills"]) and len(routes)==583
    assert set(map(key,r3_icons))<=set(routes)
    priority={"equipped-mobile":0,"source-descriptor":1,"native-base":2,"awakening-fallback":3,"fallback-candidate":4}
    groups=defaultdict(list)
    entries=[]
    for name,rows in sorted(routes.items()):
        representative=min(rows,key=lambda r:priority.get(r[2],9))
        profiles=sorted({r[5] for r in rows})
        groups[representative[5]].append(representative)
        entries.append({"key":name,"tile":registry["skills"][name][0],"recipe":registry["skills"][name],"primaryProfile":representative[5],"profiles":profiles,"representative":representative,"routeCount":len(rows)})
    page.evaluate("()=>__P2_QA__.closeBattle('city')")
    inventory=page.evaluate("""()=>{const q=__NL_ART_D2_QA__,p=__NL_C6__;return {names:Object.keys(p.skills),effects:q.sourceInventory(),profiles:q.semanticProfiles(),icons:Object.fromEntries(Object.entries(window.__NL_AF_SKILL_ART__||{}).map(([name,a])=>[name,{id:a.id,sha256:a.sha256}]))}}""")
    assert set(inventory["names"])==set(routes)
    assert inventory["icons"]==expected_icons,{"expected":len(expected_icons),"actual":len(inventory["icons"]),"missing":sorted(set(expected_icons)-set(inventory["icons"])),"extra":sorted(set(inventory["icons"])-set(expected_icons))}
    # Inventory NPC catalogue separately. Only explicit skill fields count:
    # do not infer labels from NPC names or raw prose.
    npc=page.evaluate("""()=>{
      const c=__NL_CONTENT_C_QA__,names=new Map(),ids=new Set();
      function scan(o){
       if(!o||typeof o!=='object')return;
       if(Array.isArray(o)){o.forEach(scan);return;}
       for(const [k,v] of Object.entries(o)){
        if(k==='skill'&&v){const name=typeof v==='string'?v:v.name||v.tag;if(typeof name==='string'&&name.trim())names.set(name,(names.get(name)||0)+1);}
        if(v&&typeof v==='object')scan(v);
       }
      }
      for(let i=1;i<=400;i++){const m=c.map('wiki-map-'+i);for(const n of m?.npcs||[]){if(ids.has(n.id))continue;ids.add(n.id);scan(n);}}
      return {npcRecords:ids.size,expectedNpcIds:c.campaignNpcIds().length,explicitLabels:[...names].map(([name,count])=>({name,count,key:name.split(' · ')[0].trim().normalize('NFC').toLowerCase()}))};
    }""")
    npc["notInC9"]=[r for r in npc["explicitLabels"] if r["key"] not in routes]
    overhaul=os.environ.get("NL_VFX_OVERHAUL")=="1"
    npc_rows=[]
    if overhaul:
        # Source catalogue names are not necessarily the effective P2 cast.
        coverage=page.evaluate("""()=>{
          const a=__NL_ART_D2_QA__,c=__NL_CONTENT_C_QA__,keys=new Map(a.npcVfxCoverage().map(r=>[r.key,r]));
          const candidates=new Map();
          const normalize=s=>String(s||'').split(' · ')[0].trim().normalize('NFC').toLowerCase();
          for(let i=1;i<=400;i++){
           const m=c.map('wiki-map-'+i);
           for(const npc of m?.npcs||[])for(const [index,u] of (npc.units||[]).entries()){
            const name=typeof u.skill==='string'?u.skill:u.skill?.name||u.skill?.tag,key=normalize(name);
            if(!key||!keys.has(key)||keys.get(key).exactCell)continue;
            const old=candidates.get(key),score=(typeof u.skill==='object'&&u.skill?.desc?2:0)+(u.provenance==='SOURCE_EXACT_WITH_P2_ADAPTER'?1:0);
            if(old&&old.score>=score)continue;
            candidates.set(key,{score,u,npc,m,index,name});
           }
          }
          const rows=[],unresolved=[],profiles=a.semanticProfiles();
          for(const [key,r] of keys){
           if(r.exactCell)continue;
           const candidate=candidates.get(key);
           if(!candidate){unresolved.push({...r,reason:'NO_EXPLICIT_UNIT_SKILL'});continue;}
           const {u,npc,m,index,name}=candidate;
           const role=u.role||c.family(u.label),f=role==='dancer'?'support':role;
           const skill=typeof u.skill==='string'?{name:u.skill}:u.skill;
           const d=c.describeSkill(skill,role,!!npc.boss&&index===(npc.units||[]).length-1,u.effects||[]);
           if(!d){unresolved.push({...r,reason:'NO_SOURCE_DESCRIPTOR'});continue;}
           const k=d.sourceMoraleOnly||d.sourceNoHealing||d.pattern==='morale'?'support':d.pattern==='heal'?'heal':d.kind;
           const ev={skill:name,kind:k,attacker:{name:u.name||'',team:'e',troop:role}};
           const profile=a.semanticProfile(ev,f,k);
           if(!profiles[profile]){unresolved.push({...r,reason:'NO_FAMILY'});continue;}
           rows.push({key,route:[npc.id,'npc','npc-source',name,name,profile,{role,kind:d.kind,pattern:d.pattern,sourceClassification:d.sourceSkillClassification||null,replacementRequired:c.mobileNpcSkillNeedsReplacement(d),mapId:m.id,npcId:npc.id,slot:u.slot,unitIndex:index}],count:r.count});
          }
          return {catalogue:[...keys.values()],rows,unresolved};
        }""")
        assert {r["key"] for r in coverage["catalogue"]}=={r["key"] for r in npc["explicitLabels"]}
        assert len({r["key"] for r in npc["notInC9"]})==387
        assert len(set(routes)|{r["key"] for r in coverage["catalogue"]})==970
        assert {r["key"] for r in coverage["rows"]}|{r["key"] for r in coverage["unresolved"]}=={r["key"] for r in npc["notInC9"]}
        npc["coverage"]=coverage
        npc_rows=coverage["rows"]
        # Preserve unaffected representative names and accepted icons.
        groups=defaultdict(list,{k:v for k,v in groups.items() if k in ("blade","strategy")})
        assert sum(map(len,groups.values()))==291
        for entry in npc_rows:
            groups["npc-"+entry["route"][5]].append(entry["route"])
    sheet_records=[]
    for group,rows in sorted(groups.items()):
        for offset in range(0,len(rows),20):
            batch=rows[offset:offset+20]
            result=page.evaluate("""async ({batch,group,offset,total})=>{
              const players=batch.map(r=>__NL_ART_D2_QA__.gallerySkill(r));
              const deadline=performance.now()+30000;
              while(!players.every(p=>p.ready())){if(performance.now()>deadline)throw Error('gallery atlas decode '+group);await new Promise(r=>setTimeout(r,50));}
              const w=1200,rowH=145,h=64+Math.ceil(batch.length/2)*rowH;
              const c=document.createElement('canvas');c.width=w;c.height=h;const ctx=c.getContext('2d');
              const tile=document.createElement('canvas');tile.width=138;tile.height=108;
              const tc=tile.getContext('2d',{willReadFrequently:true});
              ctx.fillStyle='#141c23';ctx.fillRect(0,0,w,h);
              ctx.fillStyle='#f1d2a0';ctx.font='bold 23px system-ui';ctx.fillText('NGOA LONG · '+group.toUpperCase(),18,30);
              ctx.fillStyle='#b2bec5';ctx.font='13px system-ui';ctx.fillText('Native VFX source sample · '+(offset+1)+'–'+(offset+batch.length)+' / '+total+' · không phải bản ghi trận',18,52);
              const phases=['Tụ lực','Thi triển','Va chạm','Dư âm'],times=[110,325,530,790],checks=[];
              batch.forEach((r,i)=>{
               const x=12+(i%2)*600,y=64+Math.floor(i/2)*rowH;
               ctx.fillStyle='#253139';ctx.fillRect(x,y,576,rowH-5);
               ctx.fillStyle='#f3e8d5';ctx.font='bold 15px system-ui';ctx.fillText(r[4],x+8,y+19,548);
               const p=players[i],frames=[];
               times.forEach((ms,j)=>{
                tc.clearRect(0,0,138,108);tc.save();tc.translate(69,83);tc.scale(.68,.68);
                const a=p.paint(tc,ms,{x:0,y:0});tc.restore();
                const data=tc.getImageData(0,0,138,108).data;
                let alpha=0;for(let k=3;k<data.length;k+=4)if(data[k]>16)alpha++;
                frames.push({ms,exact:a.exact,sprite:a.sprite,alpha});
                const xx=x+5+j*142;ctx.fillStyle='#152027';ctx.fillRect(xx,y+24,138,108);ctx.drawImage(tile,xx,y+24);
                ctx.fillStyle='#c7d1d3';ctx.font='11px system-ui';ctx.fillText(phases[j],xx+5,y+141-5,130);
               });
               checks.push({key:p.key,tile:p.style?.tile??null,binding:p.binding,profile:p.profile,frames});
              });
              return {png:c.toDataURL('image/png').split(',')[1],checks};
            }""",{"batch":batch,"group":group,"offset":offset,"total":len(rows)})
            file="CE-vfx-"+group+"-"+str(offset//20+1).zfill(2)+".png"
            (OUT/file).write_bytes(base64.b64decode(result["png"]))
            for row,check in zip(batch,result["checks"]):
                assert check["key"]==key(row[4]),check
                if row[2]=="npc-source":
                    assert check["tile"] is None and check["binding"]=="npc-source-family",check
                    assert all(not f["exact"] and f["sprite"] and f["alpha"]>0 for f in check["frames"]),check
                else:
                    assert check["tile"]==registry["skills"][key(row[4])][0] and check["binding"]=="exact-c9-cell",check
                    assert all(f["exact"] and f["sprite"] and f["alpha"]>0 for f in check["frames"]),check
            sheet_records.append({"file":file,"profile":group,"checks":result["checks"]})
    # All original exact named icons, decoded directly from the runtime registry.
    icon_rows=[] if overhaul else list(expected_icons)
    for offset in range(0,len(icon_rows),40):
        batch=icon_rows[offset:offset+40]
        png=page.evaluate("""async rows=>{
          const c=document.createElement('canvas');c.width=1200;c.height=70+Math.ceil(rows.length/8)*132;
          const ctx=c.getContext('2d');ctx.fillStyle='#172027';ctx.fillRect(0,0,c.width,c.height);
          ctx.font='bold 24px system-ui';ctx.fillStyle='#f1d2a0';ctx.fillText('NGOA LONG · ICON CHIẾN PHÁP GỐC',18,36);
          for(let i=0;i<rows.length;i++){
           const name=rows[i],a=window.__NL_AF_SKILL_ART__[name],im=new Image();im.src=a.uri;await im.decode();
           const x=15+(i%8)*148,y=63+Math.floor(i/8)*132;
           ctx.fillStyle='#253139';ctx.fillRect(x,y,140,124);
           const scale=Math.min(86/im.width,86/im.height);ctx.drawImage(im,x+70-im.width*scale/2,y+5,im.width*scale,im.height*scale);
           ctx.font='13px system-ui';ctx.fillStyle='#e9dcc7';ctx.textAlign='center';ctx.fillText(name,x+70,y+110,134);ctx.textAlign='left';
          }
          return c.toDataURL('image/png').split(',')[1];
        }""",batch)
        (OUT/("CE-vfx-icons-"+str(offset//40+1)+".png")).write_bytes(base64.b64decode(png))
    # Motion wall uses the same source painter and actual browser clock;
    # captured by the existing Playwright video, not a new Studio or fake battle.
    reps=[rows[0] for _,rows in sorted(groups.items())][:16]
    page.evaluate("""async rows=>{
      const players=rows.map(r=>__NL_ART_D2_QA__.gallerySkill(r));
      const deadline=performance.now()+30000;
      while(!players.every(p=>p.ready())){if(performance.now()>deadline)throw Error('motion wall decode');await new Promise(r=>setTimeout(r,50));}
      const c=document.createElement('canvas');c.width=1280;c.height=720;
      Object.assign(c.style,{position:'fixed',inset:'0',width:'100vw',height:'100vh',zIndex:'2147483647',background:'#172027'});
      document.body.append(c);const ctx=c.getContext('2d'),start=performance.now();
      function draw(now){
       const t=Math.min(999,(now-start)%1400);
       ctx.fillStyle='#141c23';ctx.fillRect(0,0,1280,720);
       ctx.font='bold 25px system-ui';ctx.fillStyle='#f1d2a0';ctx.fillText('NGOA LONG · VFX THEO NHÓM CƠ CHẾ',20,35);
       ctx.font='13px system-ui';ctx.fillStyle='#b2bec5';ctx.fillText('Mẫu hoạt ảnh atlas thật · '+(t<220?'Tụ lực':t<430?'Thi triển':t<650?'Va chạm':'Dư âm'),20,55);
       players.forEach((p,i)=>{const x=12+i%4*316,y=66+Math.floor(i/4)*160;
        ctx.fillStyle='#253139';ctx.fillRect(x,y,308,152);
        ctx.save();ctx.beginPath();ctx.rect(x,y,308,123);ctx.clip();ctx.translate(x+154,y+104);ctx.scale(.8,.8);p.paint(ctx,t,{x:0,y:0});ctx.restore();
        ctx.font='bold 14px system-ui';ctx.fillStyle='#f5e4cb';ctx.fillText(rows[i][4]+' · '+p.profile,x+8,y+143,292);
       });
       if(c.isConnected)requestAnimationFrame(draw);
      }requestAnimationFrame(draw);
    }""",reps)
    page.wait_for_timeout(4300)
    page.screenshot(path=str(OUT/"CE-vfx-motion-wall.png"))
    manifest={"classification":"ACTUAL_SOURCE_RENDERER_SAMPLES_NOT_CASTS","auditRows":len(audit["routes"]),"rawLabels":len({r[4] for r in audit["routes"]}),"registeredNames":len(routes),"iconCount":len(expected_icons),"iconR3":len(r3_icons),"iconR4":len(expected_icons)-len(r3_icons),"iconsOutsideC9":sorted(name for name in expected_icons if key(name) not in routes),"profiles":inventory["profiles"],"sourceEffects":inventory["effects"],"primaryGroups":{k:len(v) for k,v in groups.items()},"entries":entries,"sheets":sheet_records,"npcInventory":npc,"exceptionRecords":audit["exceptions"],"sampledVariants":"one audited route per normalized name, four phases; rank/awakening combinations retained in source audit, not independently reviewed","overhaul":overhaul,"coverageNames":len(set(routes)|{r["key"] for r in npc["explicitLabels"]}),"renderedNpcFamilies":len(npc_rows),"renderedNames":sum(len(s["checks"]) for s in sheet_records),"baselineRetained":"6fb8314: non-blade/strategy C9 representatives and original icons" if overhaul else None}
    (OUT/"ce-total-vfx-gallery.json").write_text(json.dumps(manifest,ensure_ascii=False,indent=2),encoding="utf-8")
    print("CE_TOTAL_VFX "+json.dumps({"registeredNames":len(routes),"fourPhaseDraws":sum(len(s["checks"])*4 for s in sheet_records),"sheets":len(sheet_records),"iconCount":len(expected_icons),"primaryGroups":manifest["primaryGroups"],"npcRecords":npc["npcRecords"],"npcExpected":npc["expectedNpcIds"],"npcExplicitLabels":len(npc["explicitLabels"]),"npcNotInC9":len({r["key"] for r in npc["notInC9"]}),"coverageNames":manifest["coverageNames"],"renderedNpcFamilies":len(npc_rows),"renderedNames":manifest["renderedNames"]},ensure_ascii=False),flush=True)
    return manifest


if os.environ.get("NL_TOTAL_VFX_GALLERY")=="1" and os.environ.get("NL_SKILL_PREVIEW")!="1":
    # Gallery-only recovery. Do not repeat the accepted popup interaction gate.
    with sync_playwright() as p:
        browser=p.chromium.launch(headless=True,args=["--no-sandbox","--disable-dev-shm-usage"])
        page=open_page(browser,width=1280,record_video_dir=OUT/"ce-video")
        try:
            page.wait_for_function("()=>!!window.__NL_ART_D2_QA__?.gallerySkill && !!window.__NL_C6__ && !!window.__NL_AF_SKILL_ART__",timeout=120000)
            gallery=render_total_vfx_gallery(page)
            assert not errors,errors
        finally:
            page.context.close()
            browser.close()
    raise SystemExit(0)

def render_simple_vfx_summary(page):
    """One compact native family board, not a new gallery or 970 forced casts."""
    import base64
    page.evaluate("()=>__P2_QA__.closeBattle('city')")
    result=page.evaluate("""async ()=>{
      const q=__NL_ART_D2_QA__,profiles=q.semanticProfiles(),names=Object.keys(profiles).sort();
      const registry=new Set(Object.keys(__NL_C6__.skills)),npc=q.npcVfxCoverage(),missing=npc.filter(r=>!registry.has(r.key));
      const all=new Set([...registry,...npc.map(r=>r.key)]);
      const sources=Object.fromEntries(q.sourceInventory().map(r=>[r.id,r]));
      const samples=names.map(name=>q.simpleFamilySample(name)),deadline=performance.now()+30000;
      while(!samples.every(p=>p.ready())){if(performance.now()>deadline)throw Error('simple family source decode');await new Promise(r=>setTimeout(r,50));}
      const c=document.createElement('canvas');c.width=1280;c.height=66+7*149;
      const ctx=c.getContext('2d'),tile=document.createElement('canvas');tile.width=148;tile.height=112;
      const tctx=tile.getContext('2d',{willReadFrequently:true});
      ctx.fillStyle='#152027';ctx.fillRect(0,0,c.width,c.height);
      ctx.fillStyle='#e9d1a8';ctx.font='bold 24px system-ui';ctx.fillText('NGOA LONG / SIMPLE VFX · 14 SOURCE FAMILIES',18,31);
      ctx.font='13px system-ui';ctx.fillStyle='#b9c6c9';ctx.fillText('Native renderer samples · source animation · one compact effect per recipient · 940 ms',18,52);
      const times=[110,325,540,790],labels=['Tụ lực','Thi triển','Va chạm','Dư âm'],checks=[];
      names.forEach((name,i)=>{
       const x=12+i%2*634,y=66+Math.floor(i/2)*149;
       ctx.fillStyle='#26343b';ctx.fillRect(x,y,622,143);
       ctx.font='bold 15px system-ui';ctx.fillStyle='#eddbb9';ctx.fillText(name.toUpperCase(),x+9,y+17);
       const frames=[];
       times.forEach((ms,j)=>{
        tctx.clearRect(0,0,148,112);tctx.save();tctx.translate(74,87);tctx.scale(.76,.76);
        const p=samples[i].paint(tctx,ms,{x:0,y:0},1);tctx.restore();
        const d=tctx.getImageData(0,0,148,112).data;let alpha=0;for(let k=3;k<d.length;k+=4)if(d[k]>16)alpha++;
        const xx=x+5+j*154;ctx.fillStyle='#172329';ctx.fillRect(xx,y+22,148,112);ctx.drawImage(tile,xx,y+22);
        ctx.fillStyle='#c5d0d1';ctx.font='11px system-ui';ctx.fillText(labels[j],xx+6,y+139);
        frames.push({ms,...p,alpha});
       });
       checks.push({name,ids:profiles[name],validSources:profiles[name].every(id=>!!sources[id]),frames});
      });
      return {policy:q.simpleVfxPolicy(),registered:registry.size,npcNames:npc.length,npcFamilyOnly:missing.length,total:all.size,checks,png:c.toDataURL('image/png').split(',')[1]};
    }""")
    (OUT/"CE-vfx-simple-families.png").write_bytes(base64.b64decode(result.pop("png")))
    assert result["registered"]==583 and result["npcFamilyOnly"]==387 and result["total"]==970,result
    assert len(result["checks"])==14 and all(c["validSources"] for c in result["checks"]),result
    assert all(f["drawn"] and f["source"] for c in result["checks"] for f in c["frames"]),result
    (OUT/"ce-simple-vfx-receipt.json").write_text(json.dumps(result,ensure_ascii=False,indent=2),encoding="utf-8")
    print("CE_SIMPLE_VFX "+json.dumps({k:v for k,v in result.items() if k!="checks"},ensure_ascii=False),flush=True)
    return result


if os.environ.get("NL_SKILL_PREVIEW") == "1":
    # Focused product acceptance: visible native controls, real source atlas
    # and an observed P2 cast. No additional progression/performance suite.
    receipt={"classification":"NATIVE_SKILL_PREVIEW_FIXTURE","completed":False}
    with sync_playwright() as p:
        browser=p.chromium.launch(headless=True,args=["--no-sandbox","--disable-dev-shm-usage"])
        clip,opening=open_combat_5v5(browser,record_video_dir=OUT/"ce-video")
        receipt["opening"]=opening
        try:
            # Same native 5v5 fixture, new HD terrain only. Ensure the
            # displayed texture is the full master, not the R1 fallback.
            clip.wait_for_function("""()=>{const c=document.querySelector('#battle-canvas');return c?.dataset.nlTerrainSource==='1859x846'&&c.dataset.nlTerrainCrop==='1859x846'}""",timeout=15000)
            clip.screenshot(path=str(OUT/"CE-golden-r2-battle.png"))
            panel=clip.locator(".bt-unit-inspector")
            ally=clip.locator('.nl-battle-hero-side.ally .nl-battle-hero-tile[data-bt-key]').first
            ally.click()
            panel.wait_for(state="visible")
            icon=panel.locator('[data-bt-preview]').first
            name=icon.get_attribute("data-bt-preview")
            assert name and icon.locator('[data-bt-art-source]').count()==1
            # Measure actual pixels, source binding and CSS size on the same native 5v5 fixture.
            if os.environ.get("NL_PREMIUM_TROOP_DISPLAY")=="1":
                clip.wait_for_function("""()=>{const q=__NL_ART_D2_QA__;return [11,12].every(id=>(q.directMasterDraws(id).idle_00||0)+(q.directMasterDraws(id).idle_01||0)+(q.directMasterDraws(id).attack_contact||0)>0)}""",timeout=30000)
                receipt["premiumTroop"]=clip.evaluate("""()=>{const q=__NL_ART_D2_QA__;return {directIds:q.directMasterIds(),coreIds:q.verifiedCoreMasterIds(),draws:Object.fromEntries([10,11,12,13].map(id=>[id,q.directMasterDraws(id)])),terrain:__NL_WEB55_QA__.terrain()}}""")
                assert set(receipt["premiumTroop"]["coreIds"])=={"10","11","12","13"},receipt["premiumTroop"]
                assert len(receipt["premiumTroop"]["directIds"])==157,receipt["premiumTroop"]
                assert receipt["premiumTroop"]["terrain"]["last"]=="golden-battlefield-r2",receipt["premiumTroop"]
            receipt["hdBattle"]=clip.evaluate("""()=>{const c=document.querySelector('#battle-canvas'),r=c.getBoundingClientRect(),b=__P2_QA__.debugBattle(),q=__NL_ART_D2_QA__;return {backing:[c.width,c.height],css:[r.width,r.height],dpr:devicePixelRatio,terrainSource:c.dataset.nlTerrainSource||null,terrainCrop:c.dataset.nlTerrainCrop||null,font:document.fonts.check('600 14px "Be Vietnam Pro"'),troops:[...b.p,...b.e].map(u=>({id:u.id,source:q.originalChibiResolve(u),directMaster:!!q.directMasterReady(q.originalChibiResolve(u))})),portraits:[...document.querySelectorAll('.nl-battle-hero-tile img')].map(i=>({native:[i.naturalWidth,i.naturalHeight],css:[i.clientWidth,i.clientHeight]}))}}""")
            clip.screenshot(path=str(OUT/"CE-skill-icon.png"))
            if os.environ.get("NL_PREMIUM_COMBAT_HUD")=="1":
                receipt["premiumHud"]=clip.evaluate("""()=>{const tiles=[...document.querySelectorAll('.nl-battle-hero-tile[data-bt-key]')];return {count:tiles.length,cards:tiles.map(t=>({id:t.dataset.btKey,hp:t.dataset.hp,morale:t.dataset.morale,hpText:t.querySelector('.nl-battle-card-value')?.textContent,moraleText:t.querySelector('.nl-battle-card-morale-value')?.textContent,portraitWidth:t.querySelector('img')?.getBoundingClientRect().width||0})),font:document.fonts.check('600 11px "Be Vietnam Pro"')}}""")
                assert receipt["premiumHud"]["count"]==10,receipt["premiumHud"]
                assert all(c["hpText"] and c["moraleText"] for c in receipt["premiumHud"]["cards"]),receipt["premiumHud"]

            icon.click()
            dlg=clip.locator('dialog.bt-ce-preview[open]')
            dlg.wait_for(state="visible")
            clip.wait_for_function("()=>document.querySelector('dialog.bt-ce-preview[open]')?.dataset.btPreviewDrawn==='1'",timeout=15000)
            assert name in dlg.inner_text()
            assert dlg.get_attribute("data-bt-preview-source") in ("registered-skill","semantic-family")
            assert dlg.locator(".bt-scope-preview .bt-hit-grid i").count()==9
            clip.wait_for_function("""()=>{const d=document.querySelector('dialog.bt-ce-preview[open]');return d?.dataset.btDemoUnits?.split(',').length>=2&&d.dataset.btDemoUnits.split(',').includes(d.dataset.btDemoActor)}""")
            receipt["demoUnits"]=dlg.get_attribute("data-bt-demo-units").split(",")
            receipt["demoMode"]=dlg.get_attribute("data-bt-demo-mode")
            if receipt["demoMode"] in ("unresolved-preview","descriptor-example"):
                assert dlg.get_attribute("data-bt-demo-targets")==""
                assert dlg.get_attribute("data-bt-preview-index") is None
                example=dlg.get_attribute("data-bt-demo-example")
                if receipt["demoMode"]=="descriptor-example":
                    assert example.startswith("e:") and example in receipt["demoUnits"]
                    assert "Mục tiêu mẫu" in dlg.inner_text()
                    assert dlg.locator("[data-bt-target]").count()==0
                else:
                    assert not example
                receipt["exampleSlot"]=example
            phase=dlg.get_attribute("data-bt-preview-phase")
            clip.wait_for_function("p=>document.querySelector('dialog.bt-ce-preview[open]')?.dataset.btPreviewPhase!==p",arg=phase)
            clip.wait_for_function("()=>document.querySelector('dialog.bt-ce-preview[open]')?.dataset.btPreviewPhase==='1'")
            clip.screenshot(path=str(OUT/"CE-skill-preview-cast.png"))
            clip.wait_for_function("()=>document.querySelector('dialog.bt-ce-preview[open]')?.dataset.btPreviewPhase==='2'")
            receipt["hdPreview"]=dlg.locator("canvas").evaluate("""c=>({backing:[c.width,c.height],css:[c.clientWidth,c.clientHeight],dpr:devicePixelRatio,font:getComputedStyle(c).fontFamily})""")
            clip.screenshot(path=str(OUT/"CE-skill-preview-impact.png"))
            receipt["inspector"]={"name":name,"source":dlg.get_attribute("data-bt-preview-source"),"animated":True}
            dlg.locator("[data-bt-preview-close]").click()
            panel.locator(".bt-close").click()
            clip.mouse.move(0,0)
            # Select an actually executed, registered skill. No forced
            # cooldown, injected event or manufactured damage.
            clip.wait_for_function("""()=>__NL_BATTLE_INTELLIGENCE__.history().some(e=>e.skill&&__NL_C6__.skills[String(e.skill).split(' · ')[0].trim().normalize('NFC').toLowerCase()])""",timeout=60000)
            if os.environ.get("NL_SIMPLE_VFX_CLOSURE")=="1":
                # Existing native battle; no new battle, injected skill or synthetic targets.
                clip.screenshot(path=str(OUT/"CE-combat-live.png"))
                receipt["liveNative"]=clip.evaluate("""()=>{const b=__P2_QA__.debugBattle();const q=__NL_ART_D2_QA__;return {events:b?.events?.length||0,players:b?.p?.length,enemies:b?.e?.length,skill:b?.current?.skill||null,metrics:q.metrics()}}""")
            clip.screenshot(path=str(OUT/"CE-hd-combat-live.png"))
            clip.locator("[data-bt-ce-history]:visible").click()
            hist=clip.locator("dialog.bt-ce-history[open]")
            hist.wait_for(state="visible")
            recorded=clip.evaluate("""()=>__NL_BATTLE_INTELLIGENCE__.history().filter(e=>e.skill&&__NL_C6__.skills[String(e.skill).split(' · ')[0].trim().normalize('NFC').toLowerCase()]).find(e=>document.querySelector('dialog.bt-ce-history details[data-bt-event="'+e.index+'"]'))""")
            assert recorded and recorded["rows"],recorded
            event=hist.locator('details[data-bt-event="%s"]'%recorded["index"])
            event.locator("summary").click()
            if os.environ.get("NL_PREMIUM_COMBAT_HUD")=="1":
                clip.screenshot(path=str(OUT/"CE-premium-combat-history.png"))
                receipt["premiumHud"]["historyChips"]=event.locator(".bt-hud-chip").count()
                assert receipt["premiumHud"]["historyChips"]>0
            event.locator("[data-bt-preview-event]").click()
            dlg.wait_for(state="visible")
            assert dlg.get_attribute("data-bt-preview-index")==str(recorded["index"])
            expected=[r["team"]+":"+str(r["slot"]) for r in recorded["rows"]]
            actual=dlg.locator("[data-bt-target]").evaluate_all("els=>els.map(e=>e.dataset.btTarget)")
            assert actual==expected,(actual,expected)
            assert dlg.locator("[data-bt-preview-slot]").count()==18
            assert dlg.locator('[data-bt-preview-slot][data-bt-actor="true"]').count()==1
            marked=dlg.locator('[data-bt-preview-slot]:not([data-bt-hit="none"])').evaluate_all("els=>els.map(e=>e.dataset.btPreviewSlot)")
            assert sorted(marked)==sorted(expected),(marked,expected)
            roles=dlg.locator('[data-bt-preview-slot]:not([data-bt-hit="none"])').evaluate_all("els=>Object.fromEntries(els.map(e=>[e.dataset.btPreviewSlot,e.dataset.btHit]))")
            expected_roles={r["team"]+":"+str(r["slot"]):("damage" if r["damage"] else "heal" if r["heal"] else "morale-loss" if r["delta"]<0 else "morale-gain" if r["delta"]>0 else "support") for r in recorded["rows"]}
            assert roles==expected_roles,(roles,expected_roles)
            clip.wait_for_function("()=>document.querySelector('dialog.bt-ce-preview[open]')?.dataset.btPreviewDrawn==='1'")
            assert dlg.get_attribute("data-bt-demo-mode")=="recorded-event"
            assert sorted(dlg.get_attribute("data-bt-demo-targets").split(","))==sorted(expected)
            clip.wait_for_function("""()=>{const d=document.querySelector('dialog.bt-ce-preview[open]');return d?.dataset.btDemoUnits?.split(',').includes(d.dataset.btDemoActor)&&d.dataset.btDemoUnits.split(',').length>=2&&d.dataset.btPreviewPhase==='2'}""")
            clip.screenshot(path=str(OUT/"CE-skill-preview-actual.png"))
            receipt["actualDemoUnits"]=dlg.get_attribute("data-bt-demo-units").split(",")
            receipt["actualDemoTargets"]=dlg.get_attribute("data-bt-demo-targets").split(",")
            clip.wait_for_timeout(3000)
            dlg.locator("[data-bt-preview-close]").click()
            hist.locator("[data-bt-ce-close]").click()
            assert clip.locator("dialog.bt-ce-preview").count()==0
            assert clip.evaluate("()=>__P2_QA__.getGame().version")==5
            assert not errors,errors
            receipt.update({"completed":True,"event":recorded,"exactTargetKeys":actual,"pageErrors":errors,"videoAudio":"not captured"})
            print("CE_SKILL_PREVIEW "+json.dumps(receipt,ensure_ascii=False),flush=True)
            if os.environ.get("NL_SIMPLE_VFX_CLOSURE")=="1":
                simple=render_simple_vfx_summary(clip)
                receipt["simpleVfx"]={"coverage":simple["total"],"profiles":len(simple["checks"])}
                assert not errors,errors
            if os.environ.get("NL_PREMIUM_VFX_MASTER")=="1":
                master=render_premium_vfx_masters(clip)
                receipt["premiumMaster"]={"profiles":master["profileCount"],"frames":master["frames"],"fps":master["fps"]}
                assert not errors,errors
            if os.environ.get("NL_TOTAL_VFX_GALLERY")=="1":
                gallery=render_total_vfx_gallery(clip)
                assert not errors,errors
                receipt["gallery"]={"names":gallery["registeredNames"],"sheets":len(gallery["sheets"]),"icons":gallery["iconCount"]}
        finally:
            (OUT/"ce-skill-preview-receipt.json").write_text(json.dumps(receipt,ensure_ascii=False,indent=2))
            clip.context.close()
            browser.close()
    raise SystemExit(0)

if os.environ.get("NL_COMBAT_FINALE") == "1":
    # Focused owner-playtest closure: real Canvas pointer events, then a
    # naturally resolved battle. No production formula or saved fixture change.
    from time import monotonic
    receipt={"status":"FAIL","picks":{},"pageErrors":[]}
    with sync_playwright() as p:
        browser=p.chromium.launch(headless=True,args=["--no-sandbox","--disable-dev-shm-usage"])
        clip=None
        try:
            clip,opening=open_combat_5v5(browser,record_video_dir=OUT/"ce-video")
            receipt["opening"]=opening
            clip.wait_for_function("()=>__NL_BT_PICK_POINTS__().length>=10",timeout=30000)
            panel=clip.locator(".bt-unit-inspector")
            for team in ("p","e"):
                match=None
                for attempt in range(12):
                    points=clip.evaluate("""team=>{const c=document.querySelector('#battle-canvas'),r=c.getBoundingClientRect(),s=Math.min(r.width/1056,r.height/480);return __NL_BT_PICK_POINTS__().filter(p=>p.key.startsWith(team+':')).map(p=>{const x=r.left+(r.width-1056*s)/2+p.x*s,y=r.top+(r.height-480*s)/2+p.y*s;return {...p,x,y,onCanvas:document.elementFromPoint(x,y)===c,hit:__NL_BT_PICK__(p.x,p.y)}})}""",team)
                    for pt in points:
                        if not pt["onCanvas"] or pt["hit"]!=pt["key"]:continue
                        clip.mouse.move(pt["x"],pt["y"])
                        if not panel.is_visible() or panel.get_attribute("data-bt-key")!=pt["key"]:continue
                        clip.mouse.click(pt["x"],pt["y"])
                        if panel.get_attribute("data-bt-pinned")=="true" and panel.get_attribute("data-bt-key")==pt["key"]:
                            match=pt;break
                        if panel.is_visible() and panel.get_attribute("data-bt-pinned")=="true":panel.locator(".bt-close").click()
                    if match:break
                    clip.mouse.move(0,0);clip.wait_for_timeout(100)
                assert match,(team,"actual canvas pointer did not select",points)
                name=panel.locator("[data-bt-troop-name]").get_attribute("data-bt-troop-name")
                identity=clip.evaluate("""key=>{const [t,s]=key.split(':'),u=__P2_QA__.debugBattle()[t].find(x=>String(x.slot)===s);return {hero:u.name||u.id,nativeName:u.nlMobileElite?.name||u.nlMobileTroop?.name||u.nlClassicWebName||null,family:u.troop,display:__NL_BT_TROOP_NAME__(u)}}""",match["key"])
                assert name and name!="Chưa rõ" and name==identity["display"],(name,identity)
                aliases={"Bộ":"Bộ binh","Kỵ":"Kỵ binh","Cung":"Cung binh","Thương":"Thương binh","Mưu":"Mưu sĩ","Trống":"Cổ Vũ Sĩ","Vũ":"Vũ Nữ"}
                if identity["nativeName"]:assert name==aliases.get(identity["nativeName"],identity["nativeName"]),(name,identity)
                assert identity["hero"] in panel.inner_text()
                receipt["picks"][team]={"key":match["key"],"troop":name,"identity":identity}
                clip.screenshot(path=str(OUT/("CE-troop-"+team+".png")))
                panel.locator(".bt-close").click();clip.mouse.move(0,0)
            # Begin a separate short native encounter with the earned-power
            # fixture roster. The actual scheduler resolves every action.
            # Do not call finishBattle, skipBattle, stepBattle or modify HP.
            ending=clip.evaluate("""()=>{const q=__P2_QA__;q.closeBattle('city');q.beginBattle(1,'campaign');const b=q.debugBattle();return b?{stage:b.stage,p:b.p.length,e:b.e.length}:null}""")
            assert ending and ending["stage"]==1 and ending["p"]>0 and ending["e"]>0,ending
            receipt["endingFixture"]=ending
            clip.wait_for_function("()=>__P2_QA__.debugBattle()?.finished && __NL_BATTLE_FINAL_PRESENTING__()",timeout=120000)
            settled=clip.evaluate("""()=>{const b=__P2_QA__.debugBattle(),r=document.querySelector('#battle-result');return {won:b.won,aliveP:b.p.filter(u=>u.hp>0).length,aliveE:b.e.filter(u=>u.hp>0).length,events:b.events.length,reportId:b.report?.id,save:__P2_QA__.getGame().version,hidden:!!r&&getComputedStyle(r).display==='none',at:performance.now(),actionTime:b.current?.time,lastHits:b.events.at(-1)?.hits?.length||0}}""")
            assert settled["won"] and settled["aliveE"]==0 and settled["aliveP"]>0 and settled["hidden"] and settled["lastHits"]>0 and settled["reportId"] and settled["save"]==5,settled
            receipt["settled"]=settled
            clip.wait_for_function("""()=>{const b=__P2_QA__.debugBattle();return __NL_BATTLE_FINAL_PRESENTING__()&&performance.now()-b.current.time>=Math.max(1000,__NL_R51_FINAL_DURATION__?.()||0)+100}""",timeout=5000)
            clip.screenshot(path=str(OUT/"CE-final-defeated.png"))
            banner=clip.locator(".nlh-battle-finale[data-result=win] strong")
            banner.wait_for(state="visible",timeout=5000)
            assert banner.inner_text()=="CHIẾN THẮNG"
            receipt["banner"]=clip.evaluate("""()=>({at:performance.now(),hidden:getComputedStyle(document.querySelector('#battle-result')).display==='none',events:__P2_QA__.debugBattle().events.length})""")
            assert receipt["banner"]["hidden"] and receipt["banner"]["events"]==settled["events"]
            clip.screenshot(path=str(OUT/"CE-final-victory.png"))
            clip.locator("#battle-result .result-box").wait_for(state="visible",timeout=5000)
            revealed=clip.evaluate("""()=>{const b=__P2_QA__.debugBattle();return {at:performance.now(),events:b.events.length,reportId:b.report?.id,save:__P2_QA__.getGame().version,holds:__NL_BATTLE_FINAL_PRESENTING__(),title:document.querySelector('#battle-result .win')?.textContent}}""")
            assert revealed["events"]==settled["events"] and revealed["reportId"]==settled["reportId"] and revealed["save"]==5 and not revealed["holds"] and revealed["title"]=="CHIẾN THẮNG",revealed
            receipt["revealed"]=revealed
            clip.screenshot(path=str(OUT/"CE-final-rewards.png"))
            assert not errors,errors
            receipt["status"]="PASS"
        finally:
            receipt["pageErrors"]=errors[:]
            if clip:
                if receipt["status"]!="PASS":
                    try:clip.screenshot(path=str(OUT/"CE-finale-failure.png"))
                    except Exception as e:receipt["screenshotError"]=str(e)
                clip.context.close()
            (OUT/"ce-finale-receipt.json").write_text(json.dumps(receipt,ensure_ascii=False,indent=2))
            print("CE_OWNER_COMBAT "+json.dumps(receipt,ensure_ascii=False),flush=True)
            browser.close()
    raise SystemExit(0)

if os.environ.get("NL_RELEASE_PICK_ONLY") == "1":
    # Recheck the unresolved CE pointer gate using the existing native fixture.
    # No extra performance recording or forced actions.
    out=ROOT/"qa/commercial-targeted";out.mkdir(parents=True,exist_ok=True)
    receipt={"status":"FAIL","attempts":[],"pageErrors":[]}
    with sync_playwright() as p:
        browser=p.chromium.launch(headless=True,args=["--no-sandbox","--disable-dev-shm-usage"])
        clip=None
        try:
            clip,opening=open_combat_5v5(browser)
            receipt["opening"]=opening
            clip.wait_for_function("()=>__P2_QA__.debugBattle()?.events?.length>=3",timeout=30000)
            panel=clip.locator(".bt-unit-inspector")
            for attempt in range(12):
                # Record all actual rendered enemy centres, including what
                # element receives the pointer; do not bypass overlays.
                trial=clip.evaluate("""()=>{const c=document.querySelector('#battle-canvas'),r=c.getBoundingClientRect(),scale=Math.min(r.width/1056,r.height/480);return {rect:{x:r.x,y:r.y,w:r.width,h:r.height},backing:[c.width,c.height],fit:getComputedStyle(c).objectFit,points:window.__NL_BT_PICK_POINTS__().filter(p=>p.key.startsWith('e:')&&p.x>=580).sort((a,b)=>b.x-a.x).map(p=>{const x=r.left+(r.width-1056*scale)/2+p.x*scale,y=r.top+(r.height-480*scale)/2+p.y*scale,el=document.elementFromPoint(x,y);return {key:p.key,x,y,pick:window.__NL_BT_PICK__(p.x,p.y),target:el?.tagName,elementId:el?.id,elementClass:String(el?.className||''),onCanvas:el===c}})}}""")
                receipt["attempts"].append(trial)
                for pt in trial["points"]:
                    if pt["pick"]!=pt["key"] or not pt["onCanvas"]:continue
                    clip.mouse.move(pt["x"],pt["y"])
                    if not panel.is_visible() or panel.get_attribute("data-bt-key")!=pt["key"]:continue
                    clip.mouse.click(pt["x"],pt["y"])
                    if panel.get_attribute("data-bt-pinned")=="true" and panel.get_attribute("data-bt-key")==pt["key"]:
                        receipt["enemy"]=pt["key"]
                        break
                    if panel.is_visible():panel.locator(".bt-close").click()
                if receipt.get("enemy"):break
                clip.mouse.move(0,0)
                clip.wait_for_timeout(150)
            assert receipt.get("enemy"),"No actual enemy canvas pointer selection; see retained point and hit diagnostics"
            assert not errors,errors
            receipt["status"]="PASS"
        finally:
            receipt["pageErrors"]=errors[:]
            if clip:
                try:clip.screenshot(path=str(out/"CE-enemy-pick.png"))
                except Exception as e:receipt["screenshotError"]=str(e)
                clip.context.close()
            (out/"CE-enemy-pick-receipt.json").write_text(json.dumps(receipt,ensure_ascii=False,indent=2))
            print("CE_ENEMY_PICK "+json.dumps(receipt,ensure_ascii=False),flush=True)
            browser.close()
    raise SystemExit(0)

if os.environ.get("NL_COMBAT_EXPERIENCE") == "1":
    # One native 5v5 fixture: record visual evidence separately from timing.
    # No forced action or test-only effects; the native scheduler owns the fight.
    with sync_playwright() as p:
        browser=p.chromium.launch(headless=True,args=["--no-sandbox","--disable-dev-shm-usage"])
        profile=RuntimeProfile(ROOT,OUT/"ce-performance.json",browser)
        sample=sample_combat_5v5(browser,profile)
        profile.report["status"]="MEASURED"
        profile.write()
        clip,opening=open_combat_5v5(browser,record_video_dir=OUT/"ce-video")
        clip.wait_for_function("()=>__P2_QA__.debugBattle()?.events?.length>=3",timeout=30000)
        clip.screenshot(path=str(OUT/"CE-combat-live.png"))
        panel=clip.locator(".bt-unit-inspector")
        ally=clip.locator(".nl-battle-hero-side.ally .nl-battle-hero-tile[data-bt-key]").first
        ally.wait_for(state="visible")
        key=ally.get_attribute("data-bt-key")
        unit=clip.evaluate("""key=>{const [side,slot]=key.split(':');const u=__P2_QA__.debugBattle()[side].find(x=>String(x.slot)===slot);return {name:u.name||u.id,slot:u.slot}}""",key)
        ally.hover()
        panel.wait_for(state="visible")
        assert panel.get_attribute("data-bt-key")==key and panel.get_attribute("data-bt-pinned")=="false"
        ally.click()
        assert panel.get_attribute("data-bt-key")==key and panel.get_attribute("data-bt-pinned")=="true"
        assert unit["name"] in panel.inner_text() and all(t in panel.inner_text() for t in ("Chiến pháp","Sĩ khí","Đánh thường")),panel.inner_text()
        clip.screenshot(path=str(OUT/"CE-ally-inspector.png"))
        panel.locator(".bt-close").click()
        clip.mouse.move(0,0)
        panel.wait_for(state="hidden")
        # Use the centers of actual painted squads, not the unstable edge
        # of a moving ellipse. Confirm DOM hit and the native picker agree.
        pt=None
        for attempt in range(6):
            pt=clip.evaluate("""()=>{const canvas=document.querySelector('#battle-canvas'),r=canvas.getBoundingClientRect(),scale=Math.min(r.width/1056,r.height/480);const points=window.__NL_BT_PICK_POINTS__().filter(p=>p.key.startsWith('e:')&&p.x>=580).sort((a,b)=>b.x-a.x);for(const p of points){const x=r.left+(r.width-1056*scale)/2+p.x*scale,y=r.top+(r.height-480*scale)/2+p.y*scale;if(window.__NL_BT_PICK__(p.x,p.y)===p.key&&document.elementFromPoint(x,y)===canvas)return {key:p.key,x,y};}return null;}""")
            if pt:
                clip.mouse.move(pt["x"],pt["y"])
                if panel.is_visible() and panel.get_attribute("data-bt-key")==pt["key"]:
                    break
            clip.mouse.move(0,0)
            clip.wait_for_timeout(150)
        assert pt and panel.is_visible() and panel.get_attribute("data-bt-key")==pt["key"],(pt,clip.evaluate("()=>({points:__NL_BT_PICK_POINTS__(),panel:document.querySelector('.bt-unit-inspector')?.outerHTML.slice(0,300)})"))
        clip.mouse.click(pt["x"],pt["y"])
        assert panel.get_attribute("data-bt-pinned")=="true" and panel.get_attribute("data-bt-key")==pt["key"]
        clip.screenshot(path=str(OUT/"CE-enemy-inspector.png"))
        panel.locator(".bt-close").click()
        clip.mouse.move(0,0)
        panel.wait_for(state="hidden")
        clip.locator("[data-bt-ce-history]:visible").click()
        history=clip.locator("dialog.bt-ce-history[open]")
        history.wait_for(state="visible")
        event=history.locator("details[data-bt-event]").first
        event.locator("summary").click()
        idx=int(event.get_attribute("data-bt-event"))
        expected=clip.evaluate("""i=>__NL_BATTLE_INTELLIGENCE__.history().find(e=>e.index===i)?.rows.map(r=>r.team+':'+r.slot)||[]""",idx)
        actual=event.locator("[data-bt-target]").evaluate_all("els=>els.map(e=>e.dataset.btTarget)")
        assert actual==expected,(actual,expected)
        clip.screenshot(path=str(OUT/"CE-event-timeline.png"))
        history.locator("[data-bt-ce-close]").click()
        clip.wait_for_timeout(4500)
        native=clip.evaluate("""()=>({save:__P2_QA__.getGame().version,events:__NL_BATTLE_INTELLIGENCE__.history().length,audio:__NL_AUDIO_QA__?.settings(),sourceAudio:__NL_AUDIO_QA__?.sourceCount()})""")
        assert native["save"]==5 and native["events"]>=3 and not errors,(native,errors)
        clip.context.close()
        receipt={"classification":"NATIVE_5V5_PRESENTATION_FIXTURE_NOT_EARNED_PROGRESSION","opening":opening,"native":native,"ally":key,"enemy":pt["key"],"event":idx,"exactTargetKeys":actual,"performance":sample,"pageErrors":errors,"videoAudio":"not captured by Playwright"}
        (OUT/"ce-receipt.json").write_text(json.dumps(receipt,ensure_ascii=False,indent=2))
        print("CE_NATIVE_5V5 "+json.dumps(receipt,ensure_ascii=False),flush=True)
        browser.close()
    raise SystemExit(0)

if os.environ.get("NL_PERFORMANCE_COMPARE") == "1":
    # Existing exact RuntimeProfile, native 5v5 fixture and real fresh entry.
    # No gameplay mutation in production, no extra studio or UI test suite.
    import hashlib, subprocess, platform
    baseline=(ROOT/"qa/perf-baseline").resolve()
    expected="9f79602a964cb4a33827d4304bdd0adcfade52f8"
    expected_html="c69be8e09b5a6376988301a777e239ae04c15e333ea410a8be53062fafcc98db"
    assert (baseline/"qa/commit-sha.txt").read_text().strip()==expected
    with (baseline/"index.html").open("rb") as f:
        assert hashlib.file_digest(f,"sha256").hexdigest()==expected_html
    current=subprocess.check_output(["git","rev-parse","HEAD"],cwd=ROOT,text=True).strip()
    result={"baselineCommit":expected,"candidateCommit":current,
            "environment":platform.platform(),"method":"one paired fresh-browser sample per build, same runner, 1280x720, 10s native battle, no video capture during measurement",
            "builds":{}}
    def retain():
        (OUT/"ce-performance-comparison.json").write_text(json.dumps(result,ensure_ascii=False,indent=2),encoding="utf-8")
    with sync_playwright() as p:
        for label,build,commit in [("before",baseline,expected),("after",ROOT,current)]:
            errors.clear()
            browser=p.chromium.launch(headless=True,args=["--no-sandbox","--disable-dev-shm-usage"])
            try:
                profile=RuntimeProfile(build,OUT/("ce-perf-"+label+".json"),browser)
                profile.report["sourceCommit"]=commit
                context=browser.new_context(viewport={"width":1280,"height":720},offline=True)
                page=context.new_page()
                page_errors=[]
                page.on("pageerror",lambda e:page_errors.append(str(e)))
                try:
                    page.goto((build/"index.html").as_uri(),wait_until="domcontentloaded",timeout=180000)
                    page.wait_for_function("()=>document.getElementById('nl-boot-screen')?.hidden===true && typeof window.__NL_BOOT_TIMING__?.readyMs==='number'",timeout=30000)
                    page.wait_for_function("()=>performance.getEntriesByName('first-contentful-paint').length>0",timeout=10000)
                    page.wait_for_function("()=>document.querySelector('#nl-player-guide')?.dataset.step==='nation' && document.querySelector('#app')?.dataset.nlScreen==='city'",timeout=30000)
                    profile.report["startup"]=page.evaluate("""()=>({...window.__NL_BOOT_TIMING__,firstContentfulPaintMs:performance.getEntriesByName('first-contentful-paint')[0].startTime,screen:document.querySelector('#app').dataset.nlScreen})""")
                    profile.sample(page,"fresh-city-idle",duration_ms=1800)
                    page.screenshot(path=str(OUT/("CE-perf-"+label+"-startup.png")))
                    assert not page_errors,page_errors
                finally:
                    context.close()
                sample=sample_combat_5v5(browser,profile,build=build,screenshot=OUT/("CE-perf-"+label+"-combat.png"))
                assert not errors,errors
                assert sample["battleAtStart"] and sample["battleAtEnd"],sample
                profile.report["status"]="MEASURED"
                profile.write()
                result["builds"][label]=profile.report
                retain()
            finally:
                browser.close()
        before,after=result["builds"]["before"],result["builds"]["after"]
        assert before["samples"][-1]["opening"]==after["samples"][-1]["opening"],"different battle fixture"
        result["status"]="PAIRED_MEASUREMENT_COMPLETE"
        retain()
        print("PERF COMPARISON "+json.dumps({k:v for k,v in result.items() if k!="builds"}),flush=True)
    raise SystemExit(0)

if os.environ.get("NL_COMBAT_ONLY") == "1":
    with sync_playwright() as p:
        browser=p.chromium.launch(headless=True,args=["--no-sandbox","--disable-dev-shm-usage"])
        profile=RuntimeProfile(ROOT,OUT/"combat-only-performance.json",browser)
        sample=sample_combat_5v5(browser,profile)
        assert not errors,errors
        assert sample["battleAtEnd"] and sample["end"]["aliveP"]==sample["end"]["aliveE"]==5,sample
        # Do not convert measured 53 FPS into a PASS. Preserve the observed target.
        profile.report["status"]="PASS" if sample["rafFps"]>=60 and sample["frameP95Ms"]<=20 and sample["longTaskCount"]==0 else "PERFORMANCE_TARGET_NOT_MET"
        profile.write()
        print("COMBAT TARGET "+profile.report["status"],flush=True)
        browser.close()
    raise SystemExit(0 if profile.report["status"]=="PASS" else 1)

if os.environ.get("NL_STARTUP_ONLY") == "1":
    # Real player entrypoint, no storage stub, no QA mode, no gameplay replay.
    with sync_playwright() as p:
        browser=p.chromium.launch(headless=True,args=["--no-sandbox","--disable-dev-shm-usage"])
        context=browser.new_context(viewport={"width":1280,"height":720},offline=True,record_video_dir=str(OUT),record_video_size={"width":1280,"height":720})
        page=context.new_page()
        page_errors=[]
        page.on("pageerror",lambda e:page_errors.append(str(e)))
        try:
            page.goto((ROOT/"index.html").as_uri(),wait_until="domcontentloaded",timeout=180000)
            page.wait_for_function("()=>document.getElementById('nl-boot-screen')?.hidden===true && typeof window.__NL_BOOT_TIMING__?.readyMs==='number'",timeout=30000)
            page.wait_for_function("()=>performance.getEntriesByName('first-contentful-paint').length>0",timeout=10000)
            page.wait_for_function("()=>document.querySelector('#nl-player-guide')?.dataset.step==='nation' && document.querySelector('#app')?.dataset.nlScreen==='city'")
            receipt=page.evaluate("""()=>({...window.__NL_BOOT_TIMING__,firstContentfulPaintMs:performance.getEntriesByName('first-contentful-paint')[0].startTime,guide:document.querySelector('#nl-player-guide').dataset.step,screen:document.querySelector('#app').dataset.nlScreen})""")
            receipt["pageErrors"]=page_errors
            (OUT/"startup.json").write_text(json.dumps(receipt,ensure_ascii=False,indent=2),encoding="utf-8")
            print("ACTUAL STARTUP",json.dumps(receipt,ensure_ascii=False),flush=True)
            page.screenshot(path=str(OUT/"startup-ready.png"))
            assert not page_errors, page_errors
            assert receipt["firstContentfulPaintMs"] < receipt["readyMs"],receipt
        finally:
            context.close()
            browser.close()
    raise SystemExit(0)
with sync_playwright() as p:
    browser=p.chromium.launch(headless=True,args=["--no-sandbox","--disable-dev-shm-usage"])
    profile=RuntimeProfile(ROOT,OUT/"performance.json",browser)
    page=open_page(browser,width=1280,fixed_time=datetime(2026,12,6,12,tzinfo=timezone.utc))
    def state():return page.evaluate("()=>__P2_QA__.getGame()")
    def click(selector):page.locator(selector+":visible").first.click(timeout=15000)
    def step(s):
        page.wait_for_function("(s)=>document.querySelector('#nl-player-guide')?.dataset.step===s",arg=s,timeout=15000)
    step("nation")
    page.wait_for_function("()=>document.getElementById('nl-boot-screen')?.hidden===true && window.__NL_BOOT_TIMING__?.readyMs!==null")
    print("ACTUAL STARTUP",page.evaluate("()=>({...window.__NL_BOOT_TIMING__,firstContentfulPaintMs:performance.getEntriesByName('first-contentful-paint')[0]?.startTime??null})"),flush=True)
    # Wait for an actual stable first screen. Count composition passes over
    # consecutive frames, not a machine-dependent FPS threshold.
    page.wait_for_function("()=>window.__NL_UI_PERF_QA__&&window.__NL_WINDOW_PERF_QA__&&window.__NL_E04_CITY_QA__?.metrics")
    idle=page.evaluate("""async()=>{const raf=()=>new Promise(requestAnimationFrame);for(let i=0;i<5;i++)await raf();
      const a=__NL_UI_PERF_QA__.metrics(),b=__NL_WINDOW_PERF_QA__.metrics();
      const root=document.querySelector('#view .city-visual');
      for(let i=0;i<12;i++)await raf();
      return {compositions:__NL_UI_PERF_QA__.metrics().compositions-a.compositions,rebuilds:__NL_WINDOW_PERF_QA__.metrics().rebuilds-b.rebuilds,stable:root===document.querySelector('#view .city-visual')};}""")
    assert idle["stable"] and idle["compositions"]<=3 and idle["rebuilds"]<=1,idle
    print("PASS stable idle city composition",idle,flush=True)
    profile.sample(page,"city-idle")
    g=state()
    assert g["version"]==5 and g["silver"]==14000 and len(g["roster"])==3
    assert page.locator("#nl-player-guide").is_visible()
    assert page.locator("#view .nlux-city-guide-host > #nl-player-guide.nlux-guide-compact:visible").count()==1
    # Resource desk and guide coexist in normal flow, no visible dropdown.
    assert not page.locator('#nl-screen-select').is_visible()
    assert page.locator('[data-city-ux-resources]:visible').count()==1
    assert page.evaluate("""()=>{const g=document.querySelector('#nl-player-guide'),v=document.querySelector('#view'),scene=v.querySelector('.city-visual'),cta=g.querySelector('footer button');const a=g.getBoundingClientRect(),b=v.getBoundingClientRect(),d=scene.getBoundingClientRect(),t=cta.getBoundingClientRect(),hit=document.elementFromPoint(t.x+t.width/2,t.y+t.height/2);return a.left>=b.left-1&&a.right<=b.right+1&&a.top>=d.bottom-1&&a.bottom<=b.bottom+1&&t.bottom<=a.bottom+1&&t.top>=a.top&&cta.contains(hit)&&getComputedStyle(g).position==='static'}"""), "Native guide strip must fit and not cover map or primary CTA"
    assert page.locator('[data-rc-component="city-stat-strip"]:visible').count()==0
    assert page.evaluate("""()=>{const r=__NL_CLASSIC_PRODUCTION_QUOTE__(),p=document.querySelector('[data-city-ux-value="silverHour"]');return p.textContent===((r.market+r.mine)*360).toLocaleString('vi-VN')}""")
    # Verify only the redundant text-only page is removed; all state stays native.
    assert page.locator('[data-nl-hero207-link]').count()==0
    assert not any('207 tướng mở rộng' in x for x in page.locator('#nl-screen-select option').all_text_contents())
    started=profile.begin_click(page)
    click('#nl-player-guide [data-nl-guide="nation"]')
    page.wait_for_selector('#view .feature-grid>p.tiny:visible')
    profile.finish_click(page,"city-to-nation",started)
    assert page.locator('#nl-screen-select option').count()==1 and page.locator('#view [data-nation]:visible').count()==3
    page.wait_for_selector('#nl-player-guide:visible')
    assert page.evaluate("""()=>{const g=document.querySelector('#nl-player-guide'),v=document.querySelector('#view'),a=g.getBoundingClientRect(),b=v.getBoundingClientRect();return !['fixed','absolute'].includes(getComputedStyle(g).position)&&a.bottom<=b.top+1&&document.querySelectorAll('#nl-player-guide').length===1}"""),"Guide must not cover faction controls"
    page.screenshot(path=str(OUT/"01a-nation-compact-guide.png"))
    assert state()["roster"]==g["roster"] and state()["silver"]==g["silver"] and state()["version"]==5
    assert not state()["nationLocked"]
    click('#view [data-nation="thuc"]')
    assert state()["nationLocked"] and state()["nation"]=="thuc"
    assert state()["roster"]==g["roster"] and state()["silver"]==g["silver"] and state()["grain"]==g["grain"]
    step("palace")
    page.locator('.nav[data-tab="city"]:visible').first.click()
    page.wait_for_selector('#nl-player-guide:visible')
    rates=page.evaluate("()=>({rates:__NL_CLASSIC_PRODUCTION_QUOTE__(),mine:[...document.querySelectorAll('#view .rc-v3-city .line')].find(x=>x.textContent.includes('Bạc từ Mỏ / 10 giây'))?.textContent})")
    # The independent fresh-save oracle matches the calibrated level-1
    # SIMULATED economy; the live mine label must still match the quote.
    assert rates["rates"]=={"market":9,"grain":3,"mine":20} and "+20" in rates["mine"],rates
    page.screenshot(path=str(OUT/"01-fresh.png"))
    click('#nl-player-guide [data-nl-guide="dismiss"]')
    page.wait_for_selector('#nl-player-guide [data-nl-guide="reopen"]:visible')
    click('#nl-player-guide [data-nl-guide="reopen"]')
    for building,next_step in [("palace","market"),("market","farm"),("farm","mine"),("mine","recruit")]:
        step(building)
        before=state()
        quote=page.evaluate("(id)=>__NL_CLASSIC_A2_QA__.legacyCost(id)",building)
        assert quote==page.evaluate("(id)=>__NL_GUIDE_NATIVE_QUOTE_QA__.building(id)",building),quote
        click('#nl-player-guide [data-nl-guide="'+building+'"]')
        action='#detail-building [data-upgrade="'+building+'"]'
        page.wait_for_selector(action+':visible',timeout=15000)
        page.screenshot(path=str(OUT/("01b-"+building+".png")))
        click(action)
        step(next_step)
        after=state()
        assert after["buildings"][building]==2 and before["buildings"][building]==1
        assert after["silver"]==before["silver"]-quote["silver"] and after["grain"]==before["grain"]-quote["grain"]
        assert after["version"]==5 and after["iron"]==before["iron"]
    g=state()
    click('#nl-player-guide [data-nl-guide="recruit"]')
    page.wait_for_selector('.rc-b04-shade [data-nl-unified-recruit-id="zhao"]:visible')
    assert state()["roster"]==g["roster"] and state()["silver"]==g["silver"]
    page.screenshot(path=str(OUT/"02-recruit.png"))
    click('.rc-b04-shade [data-nl-unified-recruit-id="zhao"]')
    page.wait_for_function("()=>__P2_QA__.getGame().roster.includes('zhao')")
    assert state()["silver"]==g["silver"] and len(state()["roster"])==4
    if page.locator('[data-rc-recruit-success-close]:visible').count():
        click('[data-rc-recruit-success-close]')
    step("formation")
    started=profile.begin_click(page)
    click('#nl-player-guide [data-nl-guide="formation"]')
    page.wait_for_function("()=>document.getElementById('app').dataset.nlScreen==='formation'")
    page.wait_for_selector('#view [data-slot]:visible')
    profile.finish_click(page,"heroes-to-formation",started)
    empty=state()["slots"].index(None)
    page.screenshot(path=str(OUT/"03-formation.png"))
    click('#view [data-slot="'+str(empty)+'"]')
    assert state()["slots"][empty]=="zhao"
    step("campaign")
    started=profile.begin_click(page)
    click('#nl-player-guide [data-nl-guide="campaign"]')
    page.wait_for_selector('#view [data-nlc-panel="campaign"] [data-nlc-action="npc"]:not([disabled]):visible')
    profile.finish_click(page,"formation-to-campaign",started)
    page.screenshot(path=str(OUT/"04-campaign.png"))
    started=profile.begin_click(page)
    click('#view [data-nlc-panel="campaign"] [data-nlc-action="npc"]:not([disabled])')
    page.wait_for_function("()=>!!__P2_QA__.debugBattle()")
    page.wait_for_function("()=>document.querySelector('#nl-player-guide').hidden")
    page.wait_for_selector('#battle-mount .battle-window:visible')
    profile.finish_click(page,"campaign-to-combat",started)
    assert not page.locator("#nl-player-guide").is_visible()
    page.screenshot(path=str(OUT/"05-combat.png"))
    profile.sample(page,"native-combat")
    if page.locator('[data-skip-battle="1"]:visible').count():click('[data-skip-battle="1"]')
    page.wait_for_function("()=>__P2_QA__.debugBattle()?.finished")
    result=page.evaluate("()=>({won:__P2_QA__.debugBattle().won,progress:__NL_PROGRESS_QA__.snapshot()})")
    assert result["won"] and result["progress"]["mobileClears"]==1 and result["progress"]["legacyClears"]==0,result
    page.screenshot(path=str(OUT/"06-reward.png"))
    click('[data-end-battle="1"]')
    # Keep the same earned-path expectation; include the actual guide blocker if it fails.
    try:
        step("training")
    except Exception:
        print("GUIDE_TRAINING_BLOCKER",page.evaluate("""()=>{const g=__P2_QA__.getGame(),s=__NL_PLAYER_GUIDE_STATE__();return {active:s.activeMission,training:s.missions.find(m=>m.id===\x27training\x27),ready:__NL_GUIDE_TRAINING_READY__(),silver:g.silver,guide:document.querySelector(\x27#nl-player-guide\x27)?.dataset.step}}"""),flush=True)
        raise
    click('#nl-player-guide [data-nl-guide="training"]')
    page.wait_for_selector('.nlh-root[data-premium-system="training"]:visible')
    before=state()["silver"]
    page.screenshot(path=str(OUT/"07-training.png"))
    click('#view .nlh-root[data-premium-system="training"] [data-nlh-action="trainBatch"][data-nlh-count="1"]')
    assert state()["silver"]==before-700
    step("supply")
    final=state()
    assert final["version"]==5 and not errors,errors
    stored=page.evaluate("()=>localStorage.getItem('muu_dinh_tam_quoc_v1')")
    reopened=open_page(browser,stored=stored,width=1280,fixed_time=datetime(2026,12,6,12,tzinfo=timezone.utc))
    reopened.wait_for_function("()=>document.querySelector('#nl-player-guide')?.dataset.step==='supply'")
    reloaded=reopened.evaluate("()=>__P2_QA__.getGame()")
    assert reloaded["version"]==5 and reloaded["slots"]==final["slots"] and reloaded["silver"]==final["silver"]
    assert reopened.locator("#nl-player-guide").is_visible() and not errors,errors
    reopened.locator('#nl-player-guide [data-nl-guide="roadmap"]:visible').click()
    reopened.wait_for_selector('[data-nl-guide-roadmap]:visible',timeout=15000)
    assert reopened.locator('[data-nl-guide-mission][data-group="intro"][data-status="done"]').count()==9
    # Verify the whole roadmap is a projection, including each source building,
    # not a second mutable save or reward ledger.
    reopened.screenshot(path=str(OUT/"08-roadmap.png"))
    assert reopened.evaluate("()=>{const before=JSON.stringify(__P2_QA__.getGame());__NL_PLAYER_GUIDE_STATE__();return before===JSON.stringify(__P2_QA__.getGame());}")
    guide=reopened.evaluate("()=>__NL_PLAYER_GUIDE_STATE__()")
    assert len(guide["buildings"])==31 and len({b["id"] for b in guide["buildings"]})==31
    assert len([m for m in guide["missions"] if m["id"].startswith("build:")])==30
    assert len([m for m in guide["missions"] if m["id"].startswith("research:")])==8
    assert guide["activeMission"]=="supply" and any(m["id"]=="campaign-next" for m in guide["missions"])
    assert len({m["id"] for m in guide["missions"]})==len(guide["missions"])
    # One visible native free enlist action, followed by exact reserve credit.
    reopened.locator('[data-nl-guide-roadmap] [data-nl-guide-open="supply"]:visible').first.click()
    reopened.wait_for_selector('#view [data-nlc-panel="mobile-troops"]:visible')
    army_before=reopened.evaluate("()=>__P2_QA__.getGame()")
    militia=reopened.locator('#view [data-nlc-action="claim-militia"]:visible')
    militia_quote=reopened.evaluate("()=>__NL_GUIDE_ARMY_STATUS__().militia")
    assert militia_quote["allowed"] and militia.is_enabled()
    militia.click()
    army_after=reopened.evaluate("()=>__P2_QA__.getGame()")
    assert army_after["reserve"]==army_before["reserve"]+militia_quote["gain"] and 0<militia_quote["gain"]<=80
    assert army_after["silver"]==army_before["silver"] and army_after["grain"]==army_before["grain"]
    def current_state():
        return reopened.evaluate("()=>__P2_QA__.getGame()")
    roadmap_visited=False
    def open_mission(mid):
        global roadmap_visited
        started=profile.begin_click(reopened)
        reopened.locator('.nav[data-tab="quests"]:visible').first.click()
        reopened.wait_for_function("""()=>document.getElementById('app')?.dataset.nlScreen==='quests'&&[...document.querySelectorAll('#nl-screen-select option')].some(o=>o.textContent.includes('Lộ trình tân thủ'))""")
        option=reopened.locator('#nl-screen-select option').evaluate_all("(opts)=>opts.find(o=>o.textContent.includes('Lộ trình tân thủ')).value")
        if roadmap_visited:
            # A same-tab dock click may complete on the next composition frame.
            # Wait for the requested visible page; do not select it a second time.
            reopened.wait_for_selector('[data-nl-guide-roadmap]:visible',timeout=15000)
            assert reopened.locator('#nl-screen-select').input_value()==option, "one-click return must resume roadmap"
            profile.finish_click(reopened,"one-click-roadmap:"+mid,started)
        else:
            reopened.locator('#nl-screen-select').select_option(option)
            roadmap_visited=True
        row=reopened.locator('[data-nl-guide-mission="'+mid+'"]')
        section=row.locator('xpath=ancestor::details[1]')
        if section.get_attribute("open") is None:
            section.locator('summary').click()
        row.locator('button').click()
    # Garrison uses the actual hero selected by the guide, no paid resource
    # mutation other than transfer of reserve soldiers.
    open_mission("garrison")
    reopened.wait_for_selector('#view [data-nlc-panel="mobile-troops"]:visible')
    before=current_state()
    hero=reopened.evaluate("()=>__NL_PLAYER_GUIDE_STATE__().missions.find(m=>m.id==='garrison').heroId")
    assert hero
    reopened.wait_for_function("(id)=>document.querySelector('#view [data-nlc-panel=\"mobile-troops\"] [data-nlc-hero]')?.value===id",arg=hero)
    gain=reopened.evaluate("(id)=>__NL_GUIDE_NATIVE_QUOTE_QA__.garrison(id)",hero)
    assert gain>0
    reopened.locator('#view [data-nlc-action="prepare-garrison"]:visible').click()
    after=current_state()
    assert after["hero"][hero]["troops"]==before["hero"][hero]["troops"]+gain
    assert after["reserve"]==before["reserve"]-gain and after["silver"]==before["silver"] and after["grain"]==before["grain"]
    quote=reopened.evaluate("()=>__NL_GUIDE_ARMY_STATUS__().enlist")
    assert quote["allowed"] and quote["gain"]>0
    reopened.locator(".nl-a02-enlist-open:visible").click()
    pre=current_state()
    reopened.locator('.nl-a02-enlist-window [data-nlc-action="prepare-enlist"]:visible').click()
    post=current_state()
    assert post["reserve"]==pre["reserve"]+quote["gain"]
    assert post["silver"]==pre["silver"]-600 and post["grain"]==pre["grain"]-450
    assert post["activity"]["counts"]["enlist"]==pre["activity"]["counts"].get("enlist",0)+1
    # Actual starter gear, one item receipt and native level increase.
    open_mission("equip")
    equip=reopened.locator('[data-nl-item-bridge] [data-nli-action="equip"]:not([disabled]):visible').first
    equip.wait_for(state="visible")
    uid=equip.get_attribute("data-uid")
    before=current_state()
    equip.click()
    after=current_state()
    assert any(str(v)==uid for slots in after["gear"].values() for v in slots.values())
    assert after["silver"]==before["silver"] and after["nlItemsV1"]["actionNonce"]==before["nlItemsV1"]["actionNonce"]+1
    open_mission("reinforce")
    reinforce=reopened.locator('[data-nl-item-bridge] [data-nli-action="reinforce"]:not([disabled]):visible').first
    reinforce.wait_for(state="visible")
    uid=reinforce.get_attribute("data-uid")
    before=current_state()
    old=next(i for i in before["items"] if str(i["uid"])==uid)
    target=int(reinforce.get_attribute("data-target-level") or old["lv"]+1)
    reinforce_quote=reopened.evaluate("([uid,lv])=>__NL_GUIDE_NATIVE_QUOTE_QA__.reinforcement(uid,lv)",[uid,target])
    reinforce.click()
    after=current_state()
    updated=next(i for i in after["items"] if str(i["uid"])==uid)
    assert updated["lv"]>old["lv"] and after["nlItemsV1"]["actionNonce"]==before["nlItemsV1"]["actionNonce"]+1
    assert updated["lv"]==target and after["version"]==5
    for resource in ("silver","grain","iron","prestige","gems","wood"):
        if resource in reinforce_quote:
            assert after[resource]==before[resource]-reinforce_quote[resource],(resource,reinforce_quote)
    for material in reinforce_quote.get("materials",[]):
        key=material["id"]
        assert after["nlItemsV1"]["stacks"].get(key,0)==before["nlItemsV1"]["stacks"].get(key,0)-material["quantity"]
    # Inline reinforcement must not create a blocking dialog. Preserve every
    # native payment, receipt, and level assertion above.
    result_card=reopened.locator('.nli-gear[data-uid="'+uid+'"]:visible').first
    inline_result=result_card.locator('[data-e04-inline-settled]')
    inline_result.wait_for(state="visible",timeout=15000)
    assert int(inline_result.get_attribute("data-e04-result-level"))==updated["lv"]
    assert reopened.locator('dialog.e04-item-dialog[open]').count()==0
    reopened.screenshot(path=str(OUT/"08b-native-reinforcement-result.png"))
    before_close=current_state()
    result_card.locator('[data-e04-item-open]').click()
    forge=reopened.locator('dialog.e04-item-dialog[open]')
    forge.wait_for(state="visible",timeout=15000)
    assert int(forge.get_attribute("data-e04-level"))==updated["lv"]
    forge.locator(".e04-item-close").click(timeout=15000)
    reopened.wait_for_function("()=>!document.querySelector('dialog.e04-item-dialog[open]')",timeout=15000)
    after_close=current_state()
    for key in ("version","silver","grain","iron","gear","items","nlItemsV1"):
        assert after_close[key]==before_close[key],("detail navigation changed transaction state",key)
    print("PASS guided native transactions, inline reinforcement and explicit detail close",flush=True)
    open_mission("research")
    research=reopened.locator('#view [data-research]:not([disabled]):visible').first
    research.wait_for(state="visible")
    rid=research.get_attribute("data-research")
    before=current_state()
    quote=reopened.evaluate("(id)=>__NL_GUIDE_NATIVE_QUOTE_QA__.research(id)",rid)
    research.click()
    after=current_state()
    assert after["technology"][rid]==before["technology"][rid]+1
    # The native late-bound research owner charges Bạc and Chiến công.
    # Chiến công lives inside nlClassicA in Save v5, never at game.merit.
    assert set(quote)=={"silver","merit"} and quote["merit"]==after["technology"][rid]*35
    assert after["silver"]==before["silver"]-quote["silver"],(rid,quote)
    assert after["nlClassicA"]["merit"]==before["nlClassicA"]["merit"]-quote["merit"],(rid,quote)
    assert after["nlClassicA"]["meritSpent"]==before["nlClassicA"]["meritSpent"]+quote["merit"]
    assert after["iron"]==before["iron"] and after["grain"]==before["grain"]
    assert after["activity"]["counts"]["research"]==before["activity"]["counts"].get("research",0)+1
    assert after["version"]==5 and not errors,errors
    print("PASS guided native research level, exact silver and nested merit debit, meritSpent and unchanged iron/grain",flush=True)
    # One genuine timed construction. The job is not a completed objective
    # until the native clock settles it; the guide never touches that clock.
    open_mission("build:nl_city_residence")
    reopened.wait_for_selector('[data-nl-city-detail="nl_city_residence"]:visible')
    build_before=current_state()
    cost=reopened.evaluate("()=>__NL_PLAYER_GUIDE_STATE__().buildings.find(b=>b.id==='nl_city_residence').cost")
    reopened.locator('[data-nl-city-detail="nl_city_residence"] [data-nl-city-kind="build"]:visible').click()
    build_after=current_state()
    job=build_after["nlCity"]["construction"]
    assert job["id"]=="nl_city_residence"
    assert build_after["silver"]==build_before["silver"]-cost["silver"] and build_after["grain"]==build_before["grain"]-cost["grain"]
    reopened.wait_for_selector('[data-e04-build-dock]:visible')
    reopened.wait_for_selector('[data-nl-city-detail="nl_city_residence"] .e04-detail-phase[data-e04-build-seconds]:visible')
    countdown=reopened.evaluate("""()=>{const node=document.querySelector('[data-nl-city-detail="nl_city_residence"] .e04-detail-phase');window.__guideTimerNode=node;return {seconds:Number(node.dataset.e04BuildSeconds),dock:document.querySelector('[data-e04-build-dock]').textContent};}""")
    # City V2 consolidation defines primary residence level 1 as 45 seconds.
    city_policy=json.loads((ROOT/"data/ngoalong/modules/city/consolidation_v2.json").read_text(encoding="utf-8"))
    duration=city_policy["scopedSeconds"][1]
    assert duration==45 and job["finishAt"]-job["startedAt"]==duration*1000,job
    assert countdown["seconds"]==duration and countdown["dock"]==f"00:{duration:02d}",countdown
    reopened.screenshot(path=str(OUT/"09-native-construction.png"))
    reopened.clock.set_fixed_time(datetime.fromtimestamp((job["startedAt"]+5000)/1000,tz=timezone.utc))
    reopened.wait_for_function("""()=>document.querySelector('[data-nl-city-detail="nl_city_residence"] .e04-detail-phase')?.dataset.e04BuildSeconds==='40'&&document.querySelector('[data-e04-build-dock]')?.textContent==='00:40'""",timeout=15000)
    assert reopened.evaluate("""()=>window.__guideTimerNode===document.querySelector('[data-nl-city-detail="nl_city_residence"] .e04-detail-phase')"""),"countdown must update in place"
    assert current_state()["nlCity"]["construction"]==job
    assert current_state()["nlCity"]["receiptIndex"]==build_after["nlCity"]["receiptIndex"]
    running=reopened.evaluate("()=>__NL_PLAYER_GUIDE_STATE__().missions.find(m=>m.id==='build:nl_city_residence')")
    assert not running["done"] and "Đang xây" in running["blocked"]
    assert build_after["version"]==5 and not errors,errors
    # Advance only the browser test clock (never inject a completed job or
    # state); let the native tick and existing receipt settle construction.
    reopened.clock.set_fixed_time(datetime.fromtimestamp((job["finishAt"]+1000)/1000,tz=timezone.utc))
    reopened.wait_for_function("()=>__P2_QA__.getGame().nlCity?.levels?.nl_city_residence===1",timeout=15000)
    settled=current_state()
    assert not settled["nlCity"].get("construction")
    reopened.wait_for_function("()=>!document.querySelector('[data-e04-build-dock]')",timeout=15000)
    assert reopened.evaluate("()=>__NL_PLAYER_GUIDE_STATE__().missions.find(m=>m.id==='build:nl_city_residence').done")
    assert settled["nlCity"]["receiptIndex"]==build_after["nlCity"]["receiptIndex"]
    assert settled["version"]==5 and not errors,errors
    # Claim an existing native daily reward, never a tutorial reward.
    open_mission("daily")
    claim=reopened.locator('#view [data-claim]:not([disabled]):visible').first
    claim.wait_for(state="visible")
    tid=claim.get_attribute("data-claim")
    reward=reopened.evaluate("(id)=>__NL_GUIDE_NATIVE_QUOTE_QA__.task(id).reward",tid)
    pre=current_state()
    claim.click()
    post=current_state()
    assert tid not in pre["activity"]["claimed"] and tid in post["activity"]["claimed"]
    for resource,amount in reward.items():assert post[resource]==pre[resource]+amount
    assert reopened.locator('#view [data-claim="'+tid+'"]:not([disabled])').count()==0
    # Route to the next actual eligible native NPC, not a dummy quest page.
    next_target=reopened.evaluate("()=>__NL_GUIDE_CAMPAIGN_TARGET__().next")
    assert next_target and next_target["id"] not in post["nlContentC"]["cleared"]
    open_mission("campaign-next")
    reopened.wait_for_selector('#view [data-nlc-panel="campaign"] [data-nlc-action="npc"]:not([disabled]):visible')
    exact_id=reopened.evaluate("""id=>[...document.querySelectorAll('#view [data-nlc-panel="campaign"] [data-nlc-action="npc"]:not([disabled])')].some(b=>Object.values(b.dataset).includes(id)&&b.getClientRects().length>0)""",next_target["id"])
    assert exact_id,next_target
    final_progress=current_state()
    persisted=reopened.evaluate("()=>localStorage.getItem('muu_dinh_tam_quoc_v1')")
    reload_check=open_page(browser,stored=persisted,width=1280,fixed_time=datetime.fromtimestamp((job["finishAt"]+1000)/1000,tz=timezone.utc))
    restored=reload_check.evaluate("()=>__P2_QA__.getGame()")
    for key in ("version","silver","grain","reserve","gear","items","technology","slots"):
        assert restored[key]==final_progress[key],key
    assert restored["nlCity"]["levels"]["nl_city_residence"]==1
    assert restored["nlItemsV1"]["actionNonce"]==final_progress["nlItemsV1"]["actionNonce"]
    assert restored["nlContentC"]["cleared"]==final_progress["nlContentC"]["cleared"]
    assert not errors,errors
    alternate=open_page(browser,width=1280,fixed_time=datetime(2026,12,6,12,tzinfo=timezone.utc))
    alternate.locator('#nl-player-guide [data-nl-guide="nation"]:visible').click()
    alternate.locator('#view [data-nation="nguy"]:visible').click()
    alt=alternate.evaluate("()=>__P2_QA__.getGame()")
    assert alt["nation"]=="nguy" and alt["nationLocked"] and set(alt["roster"])=={"cao","dian","xun"}
    assert alt["silver"]==14000 and alt["grain"]==6500 and alt["version"]==5
    alternate.wait_for_function("()=>document.querySelector('#nl-player-guide')?.dataset.step==='palace'")
    alternate.locator('#nl-player-guide [data-nl-guide="palace"]:visible').click()
    alternate.wait_for_selector('#detail-building [data-upgrade="palace"]:visible')
    # Record identity after the native focus action has completed, before the real tick.
    alternate.evaluate("""async()=>{for(let i=0;i<5;i++)await new Promise(requestAnimationFrame);window.__keepDetail=document.getElementById('detail-building')}""")
    assert alternate.locator('#detail-building [data-upgrade="palace"]:visible').count()==1
    t0=alternate.evaluate("()=>__P2_QA__.getGame()")
    alternate.clock.set_fixed_time(datetime.fromtimestamp((t0["lastTick"]+10000)/1000,tz=timezone.utc))
    # Both the original 10-second production tick AND retained CL-P3 economy
    # settle on this same timer. Verify both, without changing their accounting.
    alternate.wait_for_function("""prior=>{const g=__P2_QA__.getGame();return g.lastTick>prior.base&&g.cltq.economy.lastAt>prior.compat}""",arg={"base":t0["lastTick"],"compat":t0["cltq"]["economy"]["lastAt"]},timeout=15000)
    alternate.evaluate("""async()=>{for(let i=0;i<5;i++)await new Promise(requestAnimationFrame)}""")
    t1=alternate.evaluate("()=>__P2_QA__.getGame()")
    eco0,eco1=t0["cltq"]["economy"],t1["cltq"]["economy"]
    assert eco1["seq"]==eco0["seq"]+1,(eco0["seq"],eco1["seq"])
    receipt=eco1["receipts"][0]
    assert receipt["id"]=="economy-"+str(eco0["seq"]) and receipt["ticks"]>=1,receipt
    assert t1["wood"]==t0["wood"]+receipt["produced"]["wood"],receipt
    assert t1["version"]==t0["version"]==5
    assert t1["silver"]>t0["silver"] and t1["grain"]>t0["grain"] and t1["buildings"]==t0["buildings"]
    assert alternate.evaluate("()=>window.__keepDetail===document.getElementById('detail-building')"),"passive resource tick must not close selected building"
    assert alternate.locator('#detail-building [data-upgrade="palace"]:visible').count()==1
    print("PASS passive production keeps selected building mounted; both native and CL-P3 economy settled",flush=True)
    alternate.screenshot(path=str(OUT/"10-passive-building-retained.png"))
    assert not errors,errors
    (OUT/"report.json").write_text(json.dumps({"status":"PASS","source":"fresh Save visible native controls","save":5,"progress":result["progress"],"trainingDebit":700,"constructionCompleted":True,"paidEnlist":True,"garrison":True,"equipmentAndResearch":True,"nativeDailyClaim":True,"nextNpc":next_target,"errors":errors},indent=2))
    print("PASS guided nation, native opening upgrades, free recruit, deployment, battle, training, militia, garrison, gear, reinforcement, research, timed city settlement, roadmap, reload")
    # Separate isolated performance fixture: five native squads per side, real
    # wall clock and RAF, no video, no forced outcome. Not earned progression.
    for existing in list(browser.contexts):
        existing.close()
    sample_combat_5v5(browser,profile)
    # Only the two outstanding visual/navigation assertions. Reuse the
    # existing boundary helper; this isolated save is NOT earned evidence.
    from nl_hero_production_browser import verify_campaign_boundary, select_hero_system, OUT as boundary_out
    boundary_out.mkdir(parents=True,exist_ok=True)
    boundary=open_page(browser,width=1280)
    boundary.evaluate("""()=>{
      const q=__P2_QA__,c=__NL_CONTENT_C_QA__,g=structuredClone(q.getGame()),map=c.nextNpc().map;
      for(const n of map.npcs)g.nlContentC.cleared[n.id]=true;
      g.nlContentC.mapsCleared[map.id]=true;
      g.nlContentC.mobileCommanderLevel=14;g.nlContentC.mobileCommanderXp=86;
      q.setGame(g);
    }""")
    label=verify_campaign_boundary(boundary)
    print("PASS campaign boundary real page visibility and unchanged Save "+label,flush=True)
    boundary.locator('.nav[data-tab="heroes"]').click()
    select_hero_system(boundary,'troops')
    cards=boundary.locator('.rc-c03-panel .rc-c03-stat:visible')
    cards.first.wait_for(state="visible")
    metrics=cards.evaluate_all("""rows=>rows.map(r=>({height:r.getBoundingClientRect().height,font:parseFloat(getComputedStyle(r.querySelector('b')).fontSize)}))""")
    assert len(metrics)==6 and all(x["height"]>=36 and x["font"]>=15 for x in metrics),metrics
    print("PASS C03 readable stat rows "+json.dumps(metrics),flush=True)
    boundary.screenshot(path=str(OUT/"c03-stat-geometry.png"))
    assert not errors,errors
    profile.complete()
    browser.close()
