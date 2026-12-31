/* Equipment-panel UI bridge: ready to mount into the canonical Ngoa Long tab
 * by Chat08. No changes to Save, generator or shared runtime in this module.
 * Actual actions require caller-owned, durable receipt IDs.
 */
(function(root,factory){
  const api=factory();
  if(typeof module==='object'&&module.exports)module.exports=api;
  else root.NLItemEquipmentUI=api;
})(typeof globalThis==='object'?globalThis:this,function(){
  'use strict';
  const SLOTS=[
    ['all','Tất cả'],['weapon','Vũ khí'],['armor','Giáp'],
    ['horse','Ngựa'],['book','Binh thư'],['cloak','Áo choàng'],
    ['shield','Thuẫn'],['artifact','Bảo vật']
  ];
  const STYLES=`
.nli-panel{color:#e9dfc9;background:linear-gradient(155deg,#202f38,#111f29 80%);border:1px solid #957d4d;border-radius:12px;padding:16px;font:14px/1.5 system-ui,sans-serif;box-shadow:0 14px 40px #0005}
.nli-panel *{box-sizing:border-box}
.nli-panel .nli-heading{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:8px;border-bottom:1px solid #91785170;padding-bottom:10px}
.nli-panel h2{color:#f3d28c;font-size:21px;margin:0}
.nli-panel h3{color:#efc77a;font-size:15px;margin:14px 0 8px}
.nli-panel .nli-balance{font-variant-numeric:tabular-nums;color:#d8ccae}
.nli-panel .nli-tabs,.nli-panel .nli-switch,.nli-panel .nli-buttons{display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin:10px 0}
.nli-panel .nli-tabs{overflow-x:auto;flex-wrap:nowrap;padding-bottom:5px}
.nli-panel button{cursor:pointer;border:1px solid #ad8a54;background:#344550;color:#f3e6c9;padding:7px 10px;border-radius:7px;font-size:12px;white-space:nowrap}
.nli-panel button[aria-pressed=true],.nli-panel button:hover{background:#80612f;color:#fff6df}
.nli-panel button:disabled{opacity:.45;cursor:not-allowed}
.nli-panel label{display:block;color:#d5c4a1;margin:10px 0}
.nli-panel input{display:block;width:100%;max-width:410px;background:#101b25;border:1px solid #87754f;border-radius:7px;color:#f1e7ce;padding:9px;margin-top:5px;font-size:14px}
.nli-panel .nli-slots{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:7px}
.nli-panel .nli-slot{min-height:94px;padding:8px;background:#2c3c44;border:1px solid #8e7347;border-radius:8px;display:flex;flex-direction:column;justify-content:center;gap:4px}
.nli-panel .nli-slot span{font-size:11px;color:#b8c6c8}
.nli-panel .nli-slot strong{font-size:12px;color:#f4d291;line-height:1.3;overflow-wrap:anywhere}
.nli-panel .nli-slot small{font-size:11px;color:#d5d4c9}
.nli-panel .nli-total,.nli-panel .nli-sets{padding:10px;margin:9px 0;background:#283a44;border-left:3px solid #b79552;border-radius:4px}
.nli-panel .nli-list{display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:10px;margin-top:12px}
.nli-panel .nli-gear{background:#293a43;border:1px solid #796740;border-radius:9px;padding:11px;min-height:150px}
.nli-panel .nli-gear header{display:flex;align-items:center;justify-content:space-between;gap:8px}
.nli-panel .nli-gear header strong{font-size:14px;color:#f0d08c}
.nli-panel .nli-gear header span{font-size:11px;color:#ccc2ae}
.nli-panel .nli-gear small{color:#aebebf}
.nli-panel .nli-gear p{color:#e6d8b6}
.nli-panel .nli-gear .nli-buttons{margin-bottom:0}
.nli-panel .nli-gear{min-width:0;overflow-wrap:anywhere}
.nli-panel .nli-gear header{flex-wrap:wrap}
.nli-panel .nli-tools{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:7px}
.nli-panel .nli-pages{display:flex;align-items:center;justify-content:center;gap:8px;margin-top:12px}
.nli-panel .nli-price{color:#d8bf8c;font-size:12px;margin:7px 0}
.nli-panel .nli-meta{font-size:12px;color:#aebebf;margin:6px 0}
.nli-panel .nli-empty{padding:14px;background:#293a43;border-radius:8px}
.nli-panel .nli-upgrade-target{display:inline-flex;align-items:center;gap:4px;margin:0;font-size:10px}.nli-panel .nli-upgrade-target input{width:62px;padding:5px;margin:0}.nli-panel .nli-source-refine{margin-top:6px;padding:6px;border:1px solid #75643f;border-radius:5px;color:#d6c7a7;font-size:10px}.nli-panel .nli-source-refine summary{cursor:pointer;color:#e7d294}.nli-panel .nli-source-refine ul{margin:3px 0 6px;padding-left:15px}.nli-panel .nli-source-refine li{margin:2px 0}.nli-panel .nli-source-refine small{color:#d8a971}
.nli-panel .nli-list,.nli-panel .nli-slots{min-width:0}
.nli-panel .nli-gear>.nli-item-atlas-icon,.nli-panel .nli-slot>.nli-item-atlas-icon{width:48px;height:48px;object-fit:contain;float:left;margin:0 7px 4px 0;border:1px solid #d9aa9e55;border-radius:5px;filter:drop-shadow(0 3px 6px #0008)}
.nli-panel button:focus-visible,.nli-panel input:focus-visible{outline:2px solid #ffe0a1;outline-offset:2px}
@media(max-width:770px){.nli-panel{padding:11px}.nli-panel .nli-slots{grid-template-columns:repeat(3,minmax(0,1fr))}.nli-panel .nli-list{grid-template-columns:1fr}.nli-panel h2{font-size:19px}}
`;
  const statNames={atk:'Vật công',catk:'Pháp công',matk:'Mưu công',def:'Vật phòng',int:'Mưu công',
    hp:'Dẫn binh',tdef:'Chiến phòng',mdef:'Mưu phòng',
    crit:'Bạo kích',counter:'Phản kích',dodge:'Né tránh',weaponAtk:'Vũ khí',horseAtk:'Ngựa'};
  const escape=s=>String(s??'').replace(/[&<>"']/g,
    x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));
  const normArtName=s=>String(s??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/g,'d').toLowerCase();
  function equipmentArtKey(row){
    const slot=String(row?.slot||''),name=normArtName(row?.name||'');
    if(slot==='weapon'){
      if(/\b(thuong|mao|spear|lance)\b/.test(name))return 'gear_weapon_spear';
      if(/\b(cung|no|bow)\b/.test(name))return 'gear_weapon_bow';
      if(/\b(kich|dao|phu|glaive|halberd)\b/.test(name))return 'gear_weapon_glaive';
      if(/\b(kiem|jian|sword)\b/.test(name))return 'gear_weapon_sword';
      return 'gear_weapon_sword';
    }
    if(slot==='armor'){
      if(/\b(mu|non|khoi|helmet)\b/.test(name))return 'gear_armor_helmet';
      if(/\b(ung|giay|hai|boots)\b/.test(name))return 'gear_armor_boots';
      if(/(bao tay|thu giap|ho thu|bracer)/.test(name))return 'gear_armor_bracers';
      return 'gear_armor_breastplate';
    }
    if(slot==='book')return /\b(quat|phien|fan)\b/.test(name)?'gear_book_feather_fan':'gear_book_tactics_scroll';
    if(slot==='shield')return 'gear_shield_dragon';
    if(slot==='artifact'){
      if(/\b(nhan|hoan|ring)\b/.test(name))return 'gear_artifact_jade_ring';
      if(/(ngoc boi|day chuyen|chuoi hat|lien chau|necklace|pearl)/.test(name))return 'gear_artifact_pearl_necklace';
      if(/\b(tram|hairpin)\b|phuong/.test(name))return 'gear_artifact_phoenix_hairpin';
      if(/\b(an|phu|seal|talisman)\b/.test(name)||!name)return 'gear_artifact_command_seal';
    }
    if(slot==='banner')return 'gear_support_war_drum';
    return null;
  }
  function equipmentArt(row){
    const art=globalThis.__NL_ITEM_ART__?.equipmentBinding(row),key=equipmentArtKey(row);
    const src=art?.src||(key&&globalThis.__RC_UI_ASSETS__?.[key]);
    if(!src)return '';
    const label=SLOTS.find(x=>x[0]===row.slot)?.[1]||row.slot;
    const title=art?.sourceId?row.name+' · '+(art.binding==='source-id'?'Ảnh đúng ID Mobile':'Ảnh nguồn đã đối chiếu phẩm chất'):'Ảnh đại diện '+label+' · '+row.name;
    return '<img class="nli-item-atlas-icon nli-icon" data-art-binding="'+escape(art?.binding||'generated-category')+'" data-art-item-id="'+escape(row.id)+'"'+(art?.sourceId?' data-art-source-id="'+escape(art.sourceId)+'"':'')+(art?.representativeSourceId?' data-art-representative-source-id="'+escape(art.representativeSourceId)+'"':'')+' src="'+escape(src)+'" alt="'+escape(title)+'" title="'+escape(title)+'">';
  }
  const money=(n)=>Number.isFinite(n)?Math.round(n).toLocaleString('vi-VN'):'0';
  const priceNames={silver:'bạc',gold:'vàng',grain:'lương',iron:'sắt',prestige:'uy danh'};
  const priceText=(cost,separator=' / ')=>{
    const parts=Object.entries(cost||{}).filter(([k])=>!['materials','sourceExact','sourceBaseExact','discount','discountClassification'].includes(k))
      .map(([k,n])=>money(n)+' '+(priceNames[k]||k));
    for(const material of cost?.materials||[])parts.push(money(material.quantity)+' '+material.name);
    return parts.join(separator);
  };
  const affordable=(state,cost)=>Boolean(cost)&&Object.entries(cost).filter(([k])=>!['materials','sourceExact','sourceBaseExact','discount','discountClassification'].includes(k)).every(([k,n])=>
    Number.isSafeInteger(n)&&n>=0&&Number.isSafeInteger(state[k])&&state[k]>=n)&&
    (cost.materials||[]).every(x=>Number.isSafeInteger(state.nlItemsV1?.stacks?.[x.id]||0)&&(state.nlItemsV1?.stacks?.[x.id]||0)>=x.quantity);

  // Presentation metadata only. Mobile quality IDs and native caps are not modified.
  function effectAttrs(row,item,max){
    if(!row)return '';
    const source=Number(row.sourceQuality),legacy={'Thường':1,'Hiếm':2,'Sử thi':3,'Truyền kỳ':4,'Thần thoại':5};
    const mobile=Number.isInteger(source)&&source>=1&&source<=19;
    const quality=mobile?source:(legacy[row.rarity]||0);
    const cap=Math.max(1,Number(row.mobileEnhancement?.maxLevel||max)||1);
    const level=Math.max(1,Number(item?.lv)||1);
    const progress=item&&cap>1?Math.max(0,Math.min(1,(level-1)/(cap-1))):0;
    const band=progress>=1?4:progress>=.75?3:progress>=.4?2:progress>0?1:0;
    const tier=mobile?(quality>=16?4:quality>=11?3:quality>=7?2:quality>=3?1:0):Math.max(0,quality-1);
    return ' data-nl-visual-roles="'+escape(visualRoles(row).join(' '))+'" data-e04-quality="'+quality+'" data-e04-quality-system="'+(mobile?'mobile':'legacy')+'" data-e04-enhance-band="'+band+'" data-e04-level="'+level+'" data-e04-cap="'+cap+'" data-e04-owned="'+(item?'1':'0')+'" data-d09-tier="'+tier+'"';
  }

  const nativeNumber=n=>Number.isFinite(Number(n))?Number(n).toLocaleString('vi-VN',{maximumFractionDigits:3}):'—';
  function d09ItemStats(api,state,heroId,row,item){
    // Read-only isolated projection through the actual P2 item bonus engine.
    const sample={...(item||{uid:'d09-preview',base:row.id,lv:1})};
    const calculate=(lv,refine)=>{
      const copy={...sample,lv,refineLv:refine};
      return api.bonuses({...state,items:[copy],gear:{[heroId]:{[row.slot]:copy.uid}}},heroId);
    };
    const base=calculate(1,0),current=calculate(sample.lv||1,sample.refineLv||0);
    return {base,current,rows:Object.keys(statNames).filter(k=>!['weaponAtk','horseAtk'].includes(k)&&((base[k]||0)!==0||(current[k]||0)!==0)).map(k=>({key:k,label:statNames[k],base:base[k]||0,current:current[k]||0,delta:(current[k]||0)-(base[k]||0)}))};
  }
  // Role is a descriptive grouping of actual positive stats, not a
  // recommendation score or a change to equipment strength.
  function visualRoles(row){
    const keys=Object.entries(row.stats||{}).filter(([k,v])=>Number(v)>0).map(([k])=>k);
    return [...new Set(keys.map(k=>({atk:'physical',weaponAtk:'physical',horseAtk:'physical',catk:'tactic',matk:'strategy',int:'strategy',def:'tank',tdef:'tank',mdef:'tank',hp:'tank',crit:'critical',counter:'counter',dodge:'dodge',speed:'speed',accuracy:'accuracy',lifesteal:'lifesteal',heal:'heal',morale:'morale'})[k]).filter(Boolean))];
  }
  function d09Summary(api,state,heroId,row,item){
    const stats=d09ItemStats(api,state,heroId,row,item);
    const statRows=stats.rows.map(s=>'<div data-nl-stat-row="'+escape(s.key)+'"><span data-nl-stat-key="'+escape(s.key)+'">'+escape(s.label)+'</span><b>'+nativeNumber(s.current)+'</b>'+(s.delta?'<em class="'+(s.delta<0?'d09-negative':'')+'">'+(s.delta>0?'+':'')+nativeNumber(s.delta)+'</em>':'')+'</div>').join('');
    const refinements=Object.values(item?.mobileRefines||{}).flat().filter(x=>x&&x.name);
    const special=refinements.length?'<section><h4>Phụ ma đã có</h4>'+refinements.map(x=>'<div><span>'+escape(x.name)+'</span><b>'+escape(x.value)+'</b></div>').join('')+'</section>':'';
    const set=row.effectRule?.setId?'<section><h4>Bộ trang bị</h4><p>'+escape(row.sourceGroup||row.effectRule.setId)+'</p></section>':'';
    const source=(row.sourceStats||[]).length?'<details><summary>Thuộc tính gốc Wiki</summary>'+row.sourceStats.map(s=>'<div><span>'+escape(s.label)+'</span><b>'+nativeNumber(s.base)+(s.pct?'%':'')+'</b>'+(s.growth?'<em>+'+nativeNumber(s.growth)+'/Lv</em>':'')+'</div>').join('')+'</details>':'';
    return '<div class="d09-stat-sheet"><section><h4>Thuộc tính P2 <small>Tổng · tăng thêm</small></h4>'+(statRows||'<p>Chưa có chỉ số áp dụng.</p>')+'</section>'+special+set+source+'</div>';
  }
  function makeView(pack,api,state,heroId,{tab='all',search='',shop=false,page=0,reinforceTargets={},previewUid=null,heroLoadout=false,heroName=null,compactLayout=false,d08Grid=false,d09=false,d09Key=null,d09RosterPage=null}={}){
    const armory=d09&&compactLayout&&Number(globalThis.innerWidth)>=1000;
    if(!state||!state.hero||!state.hero[heroId])throw new Error('HERO_NOT_FOUND');
    const model=pack.equipment.filter(x=>x.integration==='PLAYABLE');
    const map=Object.fromEntries(model.map(x=>[x.id,x]));
    const equipped=state.gear?.[heroId]||{};
    const worn=Object.fromEntries(Object.entries(equipped).filter(([,uid])=>uid!=null).map(([slot,uid])=>[String(uid),slot]));
    const wornByOther=Object.fromEntries(Object.entries(state.gear||{}).flatMap(([owner,gear])=>
      owner===heroId?[]:Object.values(gear||{}).filter(uid=>uid!=null).map(uid=>[String(uid),owner])));
    const owned=state.items.filter(x=>map[x.base]).map(x=>({...x,definition:map[x.base]}));
    const filter=item=>(tab==='all'||item.definition.slot===tab)&&
      (!search||item.definition.name.toLocaleLowerCase('vi-VN').includes(search.toLocaleLowerCase('vi-VN')));
    const byStat=x=>Object.entries(x).filter(([k,v])=>v>0&&statNames[k])
      .map(([k,v])=>escape(statNames[k])+': +'+money(v)).join(' · ')||'Không có';
    const bonuses=api.bonuses(state,heroId);
    const previewItem=previewUid==null?null:owned.find(item=>String(item.uid)===String(previewUid));
    const previewResult=previewItem&&!shop&&!wornByOther[String(previewItem.uid)]&&
      (state.hero[heroId].level||1)>=(previewItem.definition.requiredLevel||1)?
      api.equip(state,heroId,String(previewItem.uid),'preview:'+heroId+':'+String(previewItem.uid)):null;
    const previewBonuses=previewResult?.ok?api.bonuses(previewResult.state,heroId):null;
    const compareRows=previewBonuses?Object.keys(statNames).map(key=>({key,label:statNames[key],before:Number(bonuses[key]||0),after:Number(previewBonuses[key]||0)}))
      .filter(row=>row.before!==row.after):[];
    const currentItem=previewItem&&owned.find(item=>String(item.uid)===String(equipped[previewItem.definition.slot]??(previewItem.definition.slot==='artifact'?equipped.banner:null)));
    const comparisonArt=(item,label)=>'<b class="d08-compare-label">'+label+'</b>'+(item?equipmentArt(item.definition)+'<strong>'+escape(item.definition.name)+'</strong><small>'+escape(item.definition.rarity)+' · Cường hóa +'+Math.max(0,(item.lv||1)-1)+'</small>':'<small>Chưa trang bị</small>');
    const comparison=previewBonuses?'<section class="nli-comparison" aria-label="So sánh chỉ số trang bị"><header><strong>So sánh sau khi trang bị</strong><span>'+escape(previewItem.definition.name)+'</span></header><div class="nli-compare-art" style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:5px 0"><div>'+comparisonArt(currentItem,'Đang mặc')+'</div><div>'+comparisonArt(previewItem,'Xem trước')+'</div></div>'+
      (compareRows.length?'<div class="nli-compare-grid"><b>Thuộc tính</b><b>Hiện tại</b><b>Sau trang bị</b>'+compareRows.map(row=>'<span data-nl-stat-key="'+escape(row.key)+'">'+escape(row.label)+'</span><span>'+nativeNumber(row.before)+'</span><strong class="'+(row.after>row.before?'up':row.after<row.before?'down':'')+'">'+nativeNumber(row.after)+(row.after>row.before?' (+'+nativeNumber(row.after-row.before)+')':row.after<row.before?' (−'+nativeNumber(row.before-row.after)+')':'')+'</strong>').join('')+'</div>':'<p>Không thay đổi chỉ số đang hiển thị.</p>')+'</section>':'';
    const setActivations=api.sets(state,heroId);
    const slotCards=SLOTS.slice(1).map(([slot,label])=>{
      const uid=equipped[slot]??(slot==='artifact'?equipped.banner:null);
      const item=owned.find(x=>String(x.uid)===String(uid));
      return '<div class="nli-slot" data-slot="'+slot+'" data-d01-slot="'+slot+'" data-d01-uid="'+escape(item?.uid||'')+'" data-d01-model-id="'+escape(item?.definition?.id||'')+'"'+effectAttrs(item?.definition,item,pack.rules?.reinforcement?.maxLevel)+'>'+ (item?equipmentArt(item.definition):'')+'<span>'+escape(label)+'</span>'+
        '<strong title="'+escape(item?.definition.name||'Chưa trang bị')+'">'+escape(item?.definition.name||'Trống')+'</strong>'+
        (item?'<small>+'+(item.lv-1)+' · '+escape(item.definition.rarity)+'</small>':'')+'</div>';
    }).join('');
    const reinforcement=pack.rules?.reinforcement||null;
    const costRules=pack.rules?.refinement||null;
    const heroLevel=state.hero[heroId].level||1;
    const ownedFiltered=owned.filter(filter).filter(item=>!heroLoadout||
      (!wornByOther[String(item.uid)]&&heroLevel>=(item.definition.requiredLevel||1)));
    const candidates=shop?model.filter(row=>['SHOP','SHOP_OR_AUTHORIZED_REWARD'].includes(row.acquisitionRule?.kind))
      .filter(row=>(tab==='all'||tab===row.slot)&&
        (!search||row.name.toLocaleLowerCase('vi-VN').includes(search.toLocaleLowerCase('vi-VN')))):ownedFiltered;
    const perPage=armory?(heroLoadout?8:24):heroLoadout?2:d08Grid&&compactLayout?12:compactLayout?3:30,pages=Math.max(1,Math.ceil(candidates.length/perPage));
    const currentPage=Math.min(Math.max(0,Math.floor(Number(page)||0)),pages-1);
    const visible=candidates.slice(currentPage*perPage,(currentPage+1)*perPage);
    const keyOf=x=>shop?'id:'+x.id:'uid:'+String(x.uid);
    const selected=visible.find(x=>keyOf(x)===d09Key)||visible[0];
    const activeKey=selected?keyOf(selected):'';
    // D09 icons contain identity and tooltip data. Only the selected item
    // needs a native transactional card; a tile click regenerates that card.
    // Non-D09/legacy/mobile rendering is deliberately unchanged.
    const detailVisible=armory?(selected?[selected]:[]):visible;
    const nativeAttrs=key=>armory?' data-d09-native="1" data-d09-selected="'+(key===activeKey?'1':'0')+'"':'';
    const summary=(row,item,key)=>armory&&key===activeKey?d09Summary(api,state,heroId,row,item):'';
    const tiles=armory?visible.map(x=>{
      const row=shop?x:x.definition,item=shop?null:x,key=keyOf(x),uid=item?String(item.uid):'';
      const selected=key===activeKey,occupied=uid&&Object.hasOwn(worn,uid),other=uid&&wornByOther[uid];
      return '<button type="button" class="d09-tile" data-d09-select="'+escape(key)+'" data-uid="'+escape(uid)+'" data-nl-art-item="'+escape(row.id)+'" data-nl-art-kind="'+escape(row.slot)+'" data-d09-selected="'+(selected?'1':'0')+'" aria-pressed="'+(selected?'true':'false')+'" aria-label="'+escape(row.name+(item?' · Lv '+(item.lv||1):''))+'" title="'+escape(row.name+(item?' · Lv '+(item.lv||1):'')+(row.rarity?' · '+row.rarity:''))+'"'+effectAttrs(row,item,pack.rules?.reinforcement?.maxLevel)+'>'+
        equipmentArt(row).replace(/ title="[^"]*"/,'')+(item?'<span class="d09-enhance-badge">+'+Math.max(0,(item.lv||1)-1)+'</span>':'')+(occupied?'<i class="d09-worn-mark" aria-label="Đang mặc">●</i>':other?'<i class="d09-worn-mark d09-other" aria-label="Tướng khác đang mặc">●</i>':'')+
        '<span class="d09-tile-name">'+escape(row.name)+'</span></button>';
    }).join(''):'';
    const rosterIds=armory?(state.roster||[]).filter(id=>state.hero[id]):[],rosterPageSize=8;
    const rosterPages=Math.max(1,Math.ceil(rosterIds.length/rosterPageSize));
    const rosterPage=Math.max(0,Math.min(rosterPages-1,d09RosterPage==null?Math.floor(Math.max(0,rosterIds.indexOf(heroId))/rosterPageSize):Math.floor(Number(d09RosterPage)||0)));
    const rosterPager=rosterPages>1?'<span class="d09-roster-pager"><button type="button" data-d09-roster-page="'+(rosterPage-1)+'" aria-label="Trang tướng trước" '+(!rosterPage?'disabled':'')+'>‹</button><small>'+ (rosterPage+1)+'/'+rosterPages+'</small><button type="button" data-d09-roster-page="'+(rosterPage+1)+'" aria-label="Trang tướng tiếp" '+(rosterPage===rosterPages-1?'disabled':'')+'>›</button></span>':'';
    const roster=armory?'<div class="d09-roster" data-d09-roster-total="'+rosterIds.length+'" data-d09-roster-index="'+rosterPage+'" aria-label="Chọn võ tướng">'+rosterPager+rosterIds.slice(rosterPage*rosterPageSize,(rosterPage+1)*rosterPageSize).map(id=>{
      const name=globalThis.__NL_D09_HERO_NAME__?.(id)||id,src=globalThis.__NL_HERO_PORTRAIT__?.(id);
      return '<button type="button" class="d09-hero-pick" data-d09-hero="'+escape(id)+'" '+(heroLoadout?'data-nlh-action="hero" data-nlh-hero="'+escape(id)+'" ':'')+'aria-pressed="'+(id===heroId?'true':'false')+'">'+(src?'<img src="'+escape(src)+'" alt="">':'')+'<span>'+escape(name)+'</span></button>';
    }).join('')+'</div>':'';
    const bagCards=(shop?[]:detailVisible).map(item=>{
      const row=item.definition,uid=String(item.uid),isWorn=Object.prototype.hasOwnProperty.call(worn,uid);
      const need=row.requiredLevel||1,allowed=heroLevel>=need&&!wornByOther[uid];
      if(heroLoadout){
        const level=item.lv||1,source=row.mobileEnhancement||null,maxLevel=source?.maxLevel||pack.rules?.reinforcement?.maxLevel||1;
        const next=Math.min(maxLevel,level+1);
        const reinforce=level<maxLevel?api.reinforcementCost(level,state,source?row.id:undefined,source?next:undefined):null;
        const paid=!!reinforce&&affordable(state,reinforce);
        const cost=reinforce?priceText(reinforce,' · '):'Cấp tối đa';
        const sourceClass=row.sourceId?'SOURCE_IDENTITY_WITH_PROJECT_ADAPTER':'PROJECT_SIMULATED';
        return '<article class="nli-gear nli-loadout-card" data-uid="'+escape(uid)+'" data-nl-art-item="'+escape(row.id)+'" data-nl-art-kind="'+escape(row.slot)+'" data-nl-art-rarity="'+escape(row.rarity)+'" data-d01-model-id="'+escape(row.id)+'" data-d01-source-id="'+escape(row.sourceId||'')+'" data-d01-rule="'+sourceClass+'" data-d01-reinforce-level="'+level+'" data-d01-reinforce-target="'+next+'" data-d01-reinforce-cap="'+maxLevel+'" data-d01-reinforce-silver="'+(reinforce?.silver||0)+'" data-d01-reinforce-iron="'+(reinforce?.iron||0)+'" data-d01-reinforce-available="'+(paid?'1':'0')+'"'+effectAttrs(row,item,pack.rules?.reinforcement?.maxLevel)+nativeAttrs('uid:'+uid)+'>'+equipmentArt(row)+
          '<header><strong>'+escape(row.name)+'</strong><span>'+escape(row.rarity)+'</span></header>'+
          '<small>'+escape(SLOTS.find(s=>s[0]===row.slot)?.[1]||row.slot)+' · '+(source?'Cấp Wiki '+money(row.displayedLevel||0):'Yêu cầu Lv '+need)+' · Cường hóa +'+Math.max(0,level-1)+'</small>'+
          '<p>'+byStat(row.stats)+'</p>'+summary(row,item,'uid:'+uid)+'<div class="nli-buttons d01-native-actions">'+
          '<button type="button" data-nli-preview="'+escape(uid)+'" '+(String(previewUid)===uid?'aria-pressed="true"':'')+'>So sánh</button>'+
          (isWorn?'<button type="button" data-nli-action="unequip" data-uid="'+escape(uid)+'" data-slot="'+escape(worn[uid])+'">Tháo</button>':'<button type="button" data-nli-action="equip" data-uid="'+escape(uid)+'" '+(!allowed?'disabled':'')+'>Trang bị</button>')+
          '<button type="button" data-nli-action="reinforce" data-uid="'+escape(uid)+'" data-target-level="'+(source?next:'')+'" title="'+escape(cost)+'" '+(!paid?'disabled':'')+'>'+(reinforce?'Cường hóa':'Đã tối đa')+'</button>'+
          '</div><div class="d01-reinforce-quote">'+(reinforce?'Phí nâng: '+escape(cost):'Đã đạt giới hạn cường hóa')+'</div></article>';
      }
      const r=pack.rules?.reinforcement;
      const f=pack.rules?.refinement;
      const level=item.lv||1,rank=item.refineLv||0;
      const sourceEnhancement=row.mobileEnhancement||null,maxLevel=sourceEnhancement?.maxLevel||r?.maxLevel||1;
      const targetLevel=sourceEnhancement?Math.min(maxLevel,Math.max(level+1,Number(reinforceTargets[uid])||level+1)):level+1;
      const rc=level<maxLevel?api.reinforcementCost(level,state,sourceEnhancement?row.id:undefined,sourceEnhancement?targetLevel:undefined):null;
      const premium=f?.highTierPricing?.groups?.[row.sourceGroup]&&row.sourceId?
        f.highTierPricing.groups[row.sourceGroup]:null;
      const needMat=(f?.materialPerLevel||0)+(premium?.materialExtra||0);
      const fc=f&&rank<f.maxLevel?Math.round(f.silverBase*(rank+1)*(premium?.silverMultiplier||1)):null;
      const haveMat=state.nlItemsV1?.stacks?.[f?.materialId]||0;
      const canReinforce=targetLevel>level&&targetLevel<=maxLevel&&affordable(state,rc);
      const canRefine=!sourceEnhancement&&fc!=null&&state.silver>=fc&&haveMat>=needMat;
      const sourceStats=(row.sourceStats||[]).map(x=>escape(x.label)+': '+money(x.base||0)+(x.growth?(' +'+money(x.growth)+'/Lv'):'')).join(' · ');
      const sourceRefine=row.mobileRefinement?.sourcePools;
      const sourceRefineDetail=sourceRefine?'<details class="nli-source-refine"><summary>Bảng thuộc tính Tinh Luyện Wiki (dữ liệu nguồn)</summary>'+Object.entries(sourceRefine).filter(([,entries])=>Array.isArray(entries)).map(([pool,entries])=>
        '<div><b>'+escape(pool)+'</b><ul>'+entries.map(x=>'<li>'+escape(x.name)+' · '+Math.round(x.rate*100)+'% · giá trị '+escape(x.value)+'</li>').join('')+'</ul></div>').join('')+
        '<small>Giữ nguyên giá trị nguồn. Bảng tổng vượt 100% được dùng làm trọng số chuẩn hóa; chi phí và điều kiện mở mô phỏng.</small></details>':'';
      const promotion=typeof api.mobilePromoteQuote==='function'?api.mobilePromoteQuote(state,uid):null;
      const promoteButton=promotion?'<button data-nli-action="mobile-promote" data-uid="'+escape(uid)+'" '+((state.silver||0)<promotion.silver||Math.max(10,Number(state.nlContentC?.mobileCommanderLevel)||10)<promotion.commander||promotion.materials?.some(m=>(state.nlItemsV1?.stacks?.[m.id]||0)<m.quantity)?'disabled':'')+'>Nâng phẩm: '+escape(promotion.name)+' · '+money(promotion.silver)+' Bạc'+(promotion.materials?.length?' · '+promotion.materials.map(m=>escape(m.name)+' ×'+m.quantity+' ('+(state.nlItemsV1?.stacks?.[m.id]||0)+' có)').join(' / '):'')+' · Chỉ huy '+promotion.commander+'</button>':'';
      const mobileRefineButtons=sourceRefine&&typeof api.mobileRefineQuote==='function'?['so','cao','dacKy'].map((pool,i)=>{
        const q=api.mobileRefineQuote(state,uid,pool);if(!q)return '';
        const have=state.nlItemsV1?.stacks?.[q.materialId]||0,rolls=item.mobileRefines?.[pool]||[];
        return '<div class="nli-meta">'+['Sơ cấp','Cao cấp','Đặc kỹ'][i]+': '+(rolls.map(x=>escape(x.name)).join(' · ')||'Chưa phụ ma')+
        ' <button data-nli-action="mobile-refine" data-uid="'+escape(uid)+'" data-pool="'+pool+'" '+(level<q.gate||state.silver<q.silver||have<q.stone?'disabled':'')+'>Phụ ma · '+money(q.silver)+' Bạc / '+q.stone+' Đá · Lv'+q.gate+'</button></div>';
      }).join(''):'';
      return '<article class="nli-gear" data-uid="'+escape(uid)+'" data-nl-art-item="'+escape(row.id)+'" data-nl-art-kind="'+escape(row.slot)+'" data-nl-art-rarity="'+escape(row.rarity)+'"'+effectAttrs(row,item,pack.rules?.reinforcement?.maxLevel)+nativeAttrs('uid:'+uid)+'>'+equipmentArt(row)+
        '<header><strong>'+escape(row.name)+'</strong><span>'+escape(row.rarity)+'</span></header>'+
        '<small>'+escape(SLOTS.find(s=>s[0]===row.slot)?.[1]||row.slot)+
        (sourceEnhancement?' · Cấp trang bị Wiki '+money(row.displayedLevel||0)+' · yêu cầu Chỉ huy Lv 1 (mô phỏng)':' · Cấp yêu cầu '+need)+
        ' · Cường hóa +'+(item.lv-1)+
        ' · Tinh luyện '+(item.refineLv||0)+'</small>'+
        '<p>'+(sourceEnhancement?'Chỉ số gốc Wiki · P2 ×0,001, làm tròn tối thiểu 1 điểm mỗi chỉ số dương: ':'')+byStat(row.stats)+'</p>'+
        (sourceEnhancement?'<div class="nli-meta">Wiki · cấp trang bị '+money(row.displayedLevel||0)+' · chỉ số nguồn: '+sourceStats+'</div>':'')+
        summary(row,item,'uid:'+uid)+'<div class="nli-buttons">'+
        '<button data-nli-preview="'+escape(uid)+'" '+(String(previewUid)===uid?'aria-pressed="true"':'')+'>So sánh</button>'+
        (isWorn?'<button data-nli-action="unequip" data-uid="'+escape(uid)+'" data-slot="'+escape(worn[uid])+'">Tháo</button>':
          '<button data-nli-action="equip" data-uid="'+escape(uid)+'" '+(!allowed?'disabled':'')+'>Trang bị</button>')+
        (row.mobileSale?'<button data-nli-action="sell" data-uid="'+escape(uid)+'" '+(isWorn?'disabled title="Tháo trang bị trước khi bán"':'')+'>Bán · '+money(row.mobileSale.amount)+' Bạc</button>':'')+
        (sourceEnhancement?'<label class="nli-upgrade-target">Đến Lv <input type="number" min="'+(level+1)+'" max="'+maxLevel+'" value="'+targetLevel+'" data-nli-reinforce-target="'+escape(uid)+'"></label>':'')+
        '<button data-nli-action="reinforce" data-uid="'+escape(uid)+'" data-target-level="'+(sourceEnhancement?targetLevel:'')+'" title="'+escape(rc?('Đến cấp '+targetLevel+' · '+priceText(rc)):'Đã tối đa')+'" '+(!canReinforce?'disabled':'')+'>'+
        (rc?'Cường hóa':'Đã tối đa')+'</button>'+
        (sourceEnhancement?promoteButton+mobileRefineButtons:'<button data-nli-action="refine" data-uid="'+escape(uid)+'" '+(!canRefine?'disabled':'')+'>'+
        (fc!=null?'Tinh luyện · '+money(fc)+' bạc / '+needMat+' tinh khoáng':'Tinh luyện tối đa')+'</button>')+'</div>'+
        (rc?'<div class="d01-reinforce-quote">Cấp '+level+' → '+targetLevel+' / '+maxLevel+' · '+priceText(rc)+'</div>':'')+(sourceEnhancement?'<details class="nli-meta"><summary>Quy tắc cường hóa</summary>Cường Hóa theo bảng Wiki Lv1–425. Giảm Bạc theo Cấp Chỉ huy mô phỏng: '+(rc?.discount?Math.round(rc.discount*100)+'%':'0%')+'; làm tròn từng cấp là giả định vì Wiki chỉ nêu mức giảm. Không áp dụng giảm giá công trình/khoa kỹ chưa có hệ số nguồn. Đá Tôi Luyện Wiki: '+(state.nlItemsV1?.stacks?.['mobile-vng-resource-res_62']||0)+'</details>':'')+
        (row.mobileSale?'<div class="nli-meta">Giá trị bán theo Wiki; quy đổi thành Bạc là mô phỏng vì nguồn không ghi loại tiền.</div>':'')+
        (sourceRefine?sourceRefineDetail:'<div class="nli-meta">Tinh khoáng: '+haveMat+' · '+(canRefine?'Đủ nguyên liệu':'Chưa đủ điều kiện tinh luyện')+'</div>')+'</article>';
    }).join('');
    const shopCards=(shop?detailVisible:[]).map(row=>{
        const cost={...(row.acquisitionRule.shopCost||{}),materials:row.acquisitionRule.shopMaterials||[]};
        const fallback=row.acquisitionRule.classification==='SIMULATED_FALLBACK',min=row.acquisitionRule.minCommander||1;
        const locked=fallback&&Math.max(10,Number(state.nlContentC?.mobileCommanderLevel)||10)<min;
        return '<article class="nli-gear" data-nl-art-item="'+escape(row.id)+'" data-nl-art-kind="'+escape(row.slot)+'" data-nl-art-rarity="'+escape(row.rarity)+'"'+effectAttrs(row,null,pack.rules?.reinforcement?.maxLevel)+nativeAttrs('id:'+row.id)+'>'+equipmentArt(row)+'<header><strong>'+escape(row.name)+'</strong><span>'+
          escape(row.rarity)+'</span></header><small>'+escape(SLOTS.find(s=>s[0]===row.slot)?.[1]||row.slot)+
          (row.mobileEnhancement?' · Cấp Wiki '+money(row.displayedLevel||0)+(fallback?' · Thương nhân bổ sung (mô phỏng), Chỉ huy '+min:' · Giá nguồn Wiki'):' · Cấp '+row.requiredLevel)+'</small><p>'+byStat(row.stats)+'</p>'+summary(row,null,'id:'+row.id)+
          '<div class="nli-buttons"><span>'+priceText(cost,' · ')+'</span>'+
          '<button data-nli-action="buy" data-item="'+escape(row.id)+'" '+
          (locked||!affordable(state,cost)?'disabled':'')+'>'+(locked?'Chưa mở':'Mua')+'</button></div></article>';
      }).join('');
    const tools='<div class="nli-tools"><span class="nli-meta" data-nli-result-count="'+candidates.length+'">'+(shop?'Tiệm trang bị: ':heroLoadout?'Kho phù hợp: ':'Đang sở hữu: ')+candidates.length+' mục</span><span class="nli-meta">Trang '+(currentPage+1)+'/'+pages+'</span></div>';
    const list='<div class="nli-list">'+((shop?shopCards:bagCards)||'<p class="nli-empty">Không có trang bị phù hợp.</p>')+'</div>';
    const pager='<div class="nli-pages"><button data-nli-page="'+(currentPage-1)+'" '+(!currentPage?'disabled':'')+'>Trước</button><span>Trang '+(currentPage+1)+'/'+pages+'</span><button data-nli-page="'+(currentPage+1)+'" '+(currentPage===pages-1?'disabled':'')+'>Sau</button></div>';
    return '<style data-nli-style="1">'+STYLES+'</style>'+
      '<section class="nli-panel '+(heroLoadout?'e04-loadout-panel':'')+'" data-nli-root="1" '+(armory?'data-d09-armory="1" data-d09-owner="'+escape(heroId)+'" ':!heroLoadout&&d08Grid&&compactLayout?'data-d08-grid="1" ':'')+(heroLoadout?'data-nli-hero-loadout="1" data-d01-hero="'+escape(heroId)+'" data-d01-slots="7" data-d01-owned="'+owned.length+'"':'')+' aria-label="Trang bị">'+
      '<header class="nli-heading"><h2>'+(heroLoadout?'Trang bị võ tướng <small class="d01-equipped-count">'+SLOTS.slice(1).filter(([s])=>equipped[s]||(s==='artifact'&&equipped.banner)).length+'/7 ô đang mặc</small>':'Trang bị · Kho chiến cụ')+'</h2>'+
      '<div class="nli-balance">Bạc: '+money(state.silver)+
      ' · Vàng: '+money(state.gold||0)+
      (pack.rules?.classicA3?' · Lương: '+money(state.grain):' · Sắt: '+money(state.iron))+
      ' · Trang bị: '+owned.length+'</div></header>'+roster+
      '<div class="nli-tabs" role="group" aria-label="Loại trang bị">'+
      SLOTS.map(([key,label])=>'<button data-nli-tab="'+key+'" '+(tab===key?'aria-pressed="true"':'')+'>'+escape(label)+'</button>').join('')+'</div>'+
      '<label>Tìm trang bị <input type="search" data-nli-search="1" value="'+escape(search)+'" placeholder="Nhập tên trang bị"/></label>'+
      (heroLoadout?'':'<div class="nli-switch"><button data-nli-shop="0" '+(!shop?'aria-pressed="true"':'')+'>Kho của tôi</button>'+
      '<button data-nli-shop="1" '+(shop?'aria-pressed="true"':'')+'>Tiệm trang bị</button>'+(compactLayout&&!armory?'<button type="button" data-nli-d08-grid="1" aria-pressed="'+(d08Grid?'true':'false')+'">'+(d08Grid?'Lưới icon · Bật':'Lưới icon')+'</button>':'')+'</div>')+
      (armory?'<div class="d09-native-loadout"><div class="nli-slots '+(heroLoadout?'e04-loadout-slots':'')+'">'+slotCards+'</div><p class="nli-total"><strong>Chỉ số trang bị:</strong> '+byStat(bonuses)+'</p>'+
        (setActivations.length?'<p class="nli-sets">Bộ kích hoạt: '+setActivations.map(x=>escape(pack.equipment.find(row=>row.effectRule?.setId===x.setId)?.sourceGroup||x.setId)+' ('+x.activatedAt+' món)').join(' · ')+'</p>':'')+'</div>'+
        '<div class="d09-workbench"><section class="d09-shelf">'+tools+'<div class="d09-icon-grid" role="group" aria-label="Kho trang bị">'+tiles+Array.from({length:Math.max(0,perPage-visible.length)},()=>'<span class="d09-empty-tile" aria-hidden="true"></span>').join('')+'</div>'+pager+'</section><section class="d09-inspector"><header class="d09-inspector-title">CHIẾN CỤ · '+escape(heroName||globalThis.__NL_D09_HERO_NAME__?.(heroId)||heroId)+'</header>'+list+comparison+'</section></div>':
        '<h3>Tướng '+escape(heroName||heroId)+' · Cấp '+Number(state.hero[heroId].level||1)+'</h3>'+
        '<div class="nli-slots '+(heroLoadout?'e04-loadout-slots':'')+'">'+slotCards+'</div>'+
        '<p class="nli-total"><strong>Chỉ số trang bị:</strong> '+byStat(bonuses)+'</p>'+comparison+
        (setActivations.length?'<p class="nli-sets">Bộ kích hoạt: '+setActivations.map(x=>escape(pack.equipment.find(row=>row.effectRule?.setId===x.setId)?.sourceGroup||x.setId)+' ('+x.activatedAt+' món)').join(' · ')+'</p>':'')+tools+list+pager)+'</section>';
  }
  function mount(host,options){
    if(!host||typeof host.addEventListener!=='function')throw new Error('INVALID_HOST');
    if(!options||typeof options.getState!=='function'||
      typeof options.setState!=='function'||
      typeof options.receiptId!=='function')throw new Error('RECEIPT_STATE_HOST_REQUIRED');
    const {pack,inventory,heroId,getState,setState,receiptId}=options;
    const ui={tab:'all',search:'',shop:false,page:0};
    function render(){host.innerHTML=makeView(pack,inventory,getState(),heroId,ui)}
    function handle(e){
      const t=e.target.closest('[data-nli-action], [data-nli-tab], [data-nli-shop], [data-nli-page]');
      if(!t||!host.contains(t))return;
      if(t.hasAttribute('data-nli-tab')){ui.tab=t.getAttribute('data-nli-tab');ui.page=0;render();return}
      if(t.hasAttribute('data-nli-shop')){ui.shop=t.getAttribute('data-nli-shop')==='1';ui.page=0;render();return}
      if(t.hasAttribute('data-nli-page')){ui.page=Math.max(0,Number(t.getAttribute('data-nli-page'))||0);render();return}
      const action=t.getAttribute('data-nli-action');
      const uid=t.getAttribute('data-uid'),id=t.getAttribute('data-item');
      const slot=t.getAttribute('data-slot');
      // A durable unique ID is supplied by the authoritative Save/receipt owner.
      const rid=receiptId(action,{uid,id,slot,heroId});
      if(typeof rid!=='string'||!rid)throw new Error('RECEIPT_REQUIRED');
      const state=getState();
      const result=action==='buy'?inventory.buy(state,id,rid):
        action==='sell'?inventory.sell(state,uid,rid):
        action==='equip'?inventory.equip(state,heroId,uid,rid):
        action==='unequip'?inventory.unequip(state,heroId,slot,rid):
        action==='reinforce'?inventory.reinforce(state,uid,rid):
        action==='refine'?inventory.refine(state,uid,rid):
        {ok:false,code:'UNSUPPORTED_ACTION'};
      if(result.ok&&!result.duplicate){
        setState(result.state, {action,receiptId:rid,detail:result.detail});
        render();
      }else if(typeof options.onMessage==='function'){
        options.onMessage(result.code||'ALREADY_SETTLED',result);
      }
    }
    function search(e){
      if(!e.target.matches('[data-nli-search]'))return;
      const next=e.target.value;
      ui.search=next;ui.page=0;
      render();
      const field=host.querySelector('[data-nli-search]');
      if(field){field.focus();field.setSelectionRange(next.length,next.length)}
    }
    host.addEventListener('click',handle);
    host.addEventListener('input',search);
    render();
    return {render,dispose(){host.removeEventListener('click',handle);
      host.removeEventListener('input',search)}};
  }
  return {SLOTS,STYLES,makeView,mount,effectAttrs,statNames,d09ItemStats,nativeNumber};
});
