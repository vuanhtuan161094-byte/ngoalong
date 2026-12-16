/* Mưu Định Tam Quốc / Chat 03 city 38-building interaction panel.
 * In-scope handoff component; Chat 08 embeds via canonical generator.
 * This file does NOT write Save, DOM global listeners or runtime bootstraps.
 * All formulas and building operations are original project SIMULATED rules. */
(function(root,create){
  const api=create();
  if(typeof module==='object'&&module.exports)module.exports=api;
  else root.NLCityPanel=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(){
  'use strict';
  const escape=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({
    '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'
  })[c]);
  const num=n=>Number(n||0).toLocaleString('vi-VN');
  const resources={silver:'Bạc',grain:'Lương',iron:'Sắt',prestige:'Uy danh',
    goods:'Hàng',parts:'Linh kiện',rations:'Quân nhu',tradeNotes:'Tín phiếu',
    orders:'Quân lệnh',engravingStones:'Đá khắc',horseGear:'Dụng cụ ngựa',
    soulShards:'Mảnh võ hồn',ships:'Thuyền',navalSupplies:'Vật tư biển',
    drillManuals:'Binh thư',permits:'Giấy thông hành',heroScrolls:'Thư chiêu mộ',trialTokens:'Thẻ thí luyện'};
  const labels={build:'Xây / nâng cấp',harvest:'Thu hoạch',operate:'Thực hiện',collect:'Nhận thành phẩm',research:'Nghiên cứu'};
  const stylesheet=String.raw`.nlcity{font-family:system-ui,sans-serif;color:#e8e3d7}
.nlcity-toolbar{display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px}
.nlcity-pill{padding:5px 8px;border:1px solid #5f5b54;border-radius:6px}
.nlcity-layout{display:grid;grid-template-columns:minmax(270px,1.6fr) minmax(280px,1fr);gap:14px}
.nlcity-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px}
.nlcity-tile{background:#282b31;border:1px solid #52565c;color:#eee5d9;text-align:left;padding:9px;border-radius:8px;min-height:82px;cursor:pointer}
.nlcity-tile[aria-pressed="true"]{outline:2px solid #c7a76a}
.nlcity-tile:disabled,.nlcity-action:disabled{opacity:.55;cursor:not-allowed}
.nlcity-tile b,.nlcity-tile small{display:block;overflow-wrap:anywhere}
.nlcity-detail{background:#242830;border:1px solid #57595d;border-radius:9px;padding:12px;min-width:0}
.nlcity-operations,.nlcity-tech{display:grid;gap:7px;margin-top:12px}
.nlcity-action{background:#4c3d2f;border:1px solid #ae8957;color:#f8e9cf;border-radius:6px;padding:8px 10px;text-align:left;cursor:pointer}
.nlcity-hint{opacity:.75;font-size:.88em;margin:6px 0;overflow-wrap:anywhere}
.nlcity-section{margin:16px 0 8px}
@media(max-width:760px){.nlcity-layout{grid-template-columns:1fr}.nlcity-grid{grid-template-columns:repeat(2,minmax(0,1fr))}}`;
  const groupNames={government:'Thành Chính',economy:'Kinh tế',military:'Quân sự',production:'Sản xuất & thương mại',hero:'Phát triển tướng',naval:'Hải Cảng'};
  function adaptiveGroup(b,legacy){
    if(legacy)return ({market:'economy',farm:'economy',mine:'production',academy:'hero',barracks:'military',walls:'military',lumberyard:'production'})[b.id]||'government';
    if(['nl_city_mill','nl_city_mint'].includes(b.id))return 'economy';
    if(b.id==='nl_city_depot')return 'military';
    if(['commerce','support','quest'].includes(b.category))return 'production';
    if(b.category==='equipment')return 'hero';
    return Object.hasOwn(groupNames,b.category)?b.category:'government';
  }
  function adaptiveFlags(b,dto,legacy=false){
    const a=[];
    if(!legacy){
      if(dto.construction?.id===b.id)a.push('building');
      if(b.unlocked===false)a.push('locked');
      if(Number(b.stock)>0)a.push('harvest');
      if(b.retired)a.push('compat');
      else if(b.level>=b.maxLevel)a.push('max');
      if(!b.retired&&b.unlocked!==false&&b.level<b.maxLevel&&!dto.construction&&b.nextCost&&Object.entries(b.nextCost).every(([k,n])=>Number.isSafeInteger(dto.resources[k])&&dto.resources[k]>=n))a.push('upgrade');
    }
    if(b.pendingOperation?.ready)a.unshift('collect');
    return a;
  }
  const statusLabels={building:'Đang xây',collect:'Có thành phẩm',harvest:'Có thu hoạch',upgrade:'Có thể nâng',locked:'Chưa mở',max:'Tối đa',compat:'Tương thích'};
  function adaptiveStatus(flags,legacy=false){return flags.length?statusLabels[flags[0]]:legacy?'Công trình nền':'Xem chi tiết';}
  function createPanel(deps){
    if(!deps||!deps.engine||typeof deps.getGame!=='function'||typeof deps.save!=='function')
      throw Error('NL_CITY_PANEL_DEPENDENCIES_REQUIRED');
    const engine=deps.engine,clock=deps.now||Date.now;
    const catalog=deps.catalog,research=deps.research;
    if(!catalog||!Array.isArray(catalog.buildings)||catalog.buildings.length!==31||
       !Array.isArray(catalog.legacy)||catalog.legacy.length!==7)throw Error('NL_CITY_CATALOG_COVERAGE_MISMATCH');
    const v2=catalog.policy.cityV2||null;
    const main=id=>!v2||v2.primary.includes(id);
    let selected='nl_city_hall',showCompatibility=false;
    let rootElement=null;
    const allIds=new Set([...catalog.buildings,...catalog.legacy].map(b=>b.id));
    if(allIds.size!==38)throw Error('NL_CITY_DUPLICATE_BUILDING_ID');
    const techIds=new Set(catalog.research.ids);
    function snapshot(){
      return engine.view(deps.getGame(),clock());
    }
    function amount(amounts){
      const parts=Object.entries(amounts||{}).map(([id,qty])=>
        escape(resources[id]||id)+': '+num(qty));
      return parts.length?parts.join(' · '):'Không';
    }
    function token(kind,id,operationId){
      const g=deps.getGame(),seq=(g.nlCity&&g.nlCity.seq)||0;
      return ['city-ui',seq+1,kind,id,operationId||''].join(':');
    }
    function button(kind,id,operationId,label,disabled=false){
      return '<button type="button" class="nlcity-action" data-nl-city-kind="'+escape(kind)+
        '" data-nl-city-id="'+escape(id)+'" data-nl-city-operation="'+escape(operationId||'')+
        '" data-nl-city-action-id="'+escape(token(kind,id,operationId))+
        '"'+(disabled?' disabled':'')+'>'+label+'</button>';
    }
    function tile(b,legacy=false,dto){
      const isSelected=selected===b.id;
      const level=b.level||0,group=adaptiveGroup(b,legacy),flags=adaptiveFlags(b,dto,legacy);
      return '<button type="button" class="nlcity-tile" aria-pressed="'+isSelected+
        '" data-nl-city-kind="select" data-nl-city-id="'+escape(b.id)+'" data-nlux-city-group="'+group+'" data-nlux-city-flags="'+flags.join(' ')+'">'+
        '<b>'+escape(b.name)+'</b><small>Cấp '+num(level)+(b.maxLevel?'/'+num(b.maxLevel):'')+'</small>'+
        '<small>'+escape(legacy?'Công trình hiện có':groupNames[group])+(b.unlocked===false?' · Chưa mở':'')+'</small><span class="nlux-atlas-state">'+escape(adaptiveStatus(flags,legacy))+'</span></button>';
    }
    function detail(dto){
      const b=[...dto.buildings,...dto.legacy].find(x=>x.id===selected)||dto.buildings[0];
      if(!b)return '';
      const legacy=dto.legacy.some(x=>x.id===b.id);
      let html='<section class="nlcity-detail" data-nl-city-detail="'+escape(b.id)+'"><header class="nlux-atlas-building-head"><small>HỒ SƠ CÔNG TRÌNH</small><h3>'+
        escape(b.name)+'</h3><p class="nlcity-hint">Cấp '+num(b.level)+
        (b.maxLevel?'/'+num(b.maxLevel):'')+'</p></header>',primary='';
      if(v2&&b.id==='nl_city_hall'){
        html+='<p class="nlcity-hint">Thành Chính dùng cùng cấp và hàng đợi với bản đồ.</p>';
        primary+=button('navigateLegacy','palace','','Mở Thành Chính');
      }else if(legacy){
        html+='<p class="nlcity-hint">Công trình có sẵn: sử dụng nâng cấp và tính năng bản gốc, không tạo bản sao.</p>';
        primary+=button('navigateLegacy',b.id,'','Mở công trình gốc');
      }else{
        if(!b.unlocked)html+='<p class="nlcity-hint">Chưa đủ điều kiện mở khóa (xem Thành Chính / Doanh Trại / Quân Sư Phủ).</p>';
        if(b.retired){
          html+='<p class="nlcity-hint">Công trình tương thích · giữ cấp, kho, lợi ích và giao dịch đã có. Không nâng mới.</p>';
        }else if(b.level<b.maxLevel){
          html+='<p class="nlcity-hint">Nâng cấp: '+amount(b.nextCost)+' · '+num(b.nextSeconds)+' giây</p>';
          primary+=button('build',b.id,'',b.level?'Nâng cấp':'Xây công trình',
            !b.unlocked||Boolean(dto.construction));
        }else html+='<p class="nlcity-hint">Đã đạt cấp tối đa.</p>';
        if(b.productionResource){
          const base=catalog.buildings.find(x=>x.id===b.id)?.production?.perMinutePerLevel;
          html+='<section class="nlux-atlas-yield"><small>SẢN LƯỢNG CƠ SỞ</small><strong>'+num(b.productionPerMinute)+'/phút</strong>'+
            (!b.retired&&b.level<b.maxLevel&&Number.isFinite(base)?'<span>Cấp kế tiếp: '+num((b.level+1)*base)+'/phút (chưa tính thưởng bổ sung)</span>':'')+
            '<span>'+escape(resources[b.productionResource]||b.productionResource)+' · Kho '+num(b.stock)+'/'+num(b.capacity)+'</span></section>';
          html+='<p class="nlcity-hint nlux-yield-compat">Sản xuất '+escape(resources[b.productionResource]||b.productionResource)+
            ': '+num(b.productionPerMinute)+'/phút · Kho '+num(b.stock)+'/'+num(b.capacity)+'</p>';
          primary+=button('harvest',b.id,'','Thu hoạch',!(b.stock>0));
        }
      }
      if(dto.construction&&dto.construction.id===b.id){
        html+='<p class="nlcity-hint">Hoàn thành dự kiến: '+escape(new Date(dto.construction.finishAt).toLocaleTimeString('vi-VN',{hour:'2-digit',minute:'2-digit',second:'2-digit'}))+'</p>';
      }
      if(b.pendingOperation){
        html+='<p class="nlcity-hint">Lệnh đang xử lý: '+escape(b.pendingOperation.operationId)+
          (b.pendingOperation.ready?' · Đã hoàn thành':' · Chờ đến '+num(b.pendingOperation.finishAt))+'</p>';
        primary+=button('collect',b.id,b.pendingOperation.operationId,'Nhận thành phẩm',
          !b.pendingOperation.ready);
      }
      if(primary)html+='<div class="nlux-atlas-primary">'+primary+'</div>';
      if(b.operations&&b.operations.length){
        html+='<h4 class="nlcity-section">Thao tác</h4><div class="nlcity-operations">';
        for(const a of b.operations){
          html+=button('operate',b.id,a.id,'<strong class="nlux-op-name">'+escape(a.label)+'</strong><span class="nlux-op-quote">Phí '+amount(a.cost)+
            ' · Nhận '+amount(a.reward)+(a.durationSeconds?' · '+num(a.durationSeconds)+'s':'')+
            (Number.isFinite(a.dailyLimit)?' · '+num(a.dailyUsed)+'/'+num(a.dailyLimit)+' lượt/ngày':'')+'</span>',
            !b.level||Boolean(b.pendingOperation)||clock()<a.availableAt||
            (Number.isFinite(a.dailyLimit)&&a.dailyUsed>=a.dailyLimit));
        }
        html+='</div>';
      }
      // Describe the actual V2 consumers, not obsolete V1 catalog metadata.
      const v2Descriptions={
        nl_city_hall:'Mở khóa công trình theo cấp Thành Chính; tăng 125 Bạc mỗi cấp trong công thức trưng thu.',
        nl_city_residence:'Tăng 3% tiền trưng thu mỗi cấp (tối đa 18%). Thu hoạch Bạc theo sản lượng kho.',
        nl_city_trade_society:'Tăng 4% Bạc ủy phái mỗi cấp (tối đa 24% từ cấp mới). Quyền lợi Tiền Trang cũ được giữ theo mức cao hơn, trần chung 25%.',
        nl_city_workshop:'Giảm phí cường hóa tương thích theo cấp 1–6: 2%, 4%, 6%, 9%, 12%, 16%. Giữ ưu đãi Khắc Văn cũ nếu cao hơn, trần 16%. Không thay đổi giá gốc trang bị Mobile.',
        nl_city_warehouse:'Tăng 5 ô trang bị mỗi cấp.',
        nl_city_drillground:'Tăng 3% EXP huấn luyện nâng cao mỗi cấp; dùng chung trần 18% với Dinh Phủ.',
        nl_city_manor:'Mở Tri kỷ và con cái theo điều kiện tiến trình; tăng 2% EXP huấn luyện nâng cao mỗi cấp, trần chung 18%.',
        nl_city_state_office:'Mỗi cấp tăng 4 Uy danh khi đầu tư chính vụ.',
        nl_city_naval_port:'Mở vận tải và tuyến hải chiến theo điều kiện. Tăng 3% Bạc vận tải và giảm 2% thời gian vận tải mỗi cấp (trần 12% thời gian); giữ quyền lợi cảng cũ theo mức cao hơn.',
        nl_city_dock:'Tăng sức chứa tàu 1 chiếc/cấp và sức chứa vận tải 200/cấp; giữ quyền lợi kho hải quân cũ nếu cao hơn.',
        nl_city_naval_drill:'Tăng 3,5% chỉ số chiến thuyền mỗi cấp và hiệu quả vận tải theo cấp huấn luyện.'
      };
      if(v2&&v2Descriptions[b.id]){
        html+='<h4 class="nlcity-section">Hiệu ứng</h4><p class="nlcity-hint">'+escape(v2Descriptions[b.id])+'</p>';
      }else if(b.effects&&b.effects.length){
        html+='<h4 class="nlcity-section">Hiệu ứng</h4><p class="nlcity-hint">'+
          b.effects.map(x=>escape(({cityTier:'Bậc thành trì',grainStorageFlat:'Sức chứa Lương',silverStorageFlat:'Sức chứa Bạc',taxCollectionBonus:'Hiệu quả trưng thu',reserveCapacityFlat:'Sức chứa quân dự bị',ironEscrowFlat:'Sức chứa Sắt',inventorySlotFlat:'Ô kho trang bị'})[x.target]||x.target)+' (+'+num(x.perLevel)+'/cấp)').join(' · ')+
          '</p><p class="nlcity-hint">Hiệu ứng ngoài kinh tế chờ module chuyên trách tiếp nhận.</p>';
      }
      return html+'</section>';
    }
    function researchPanel(dto){
      if(!research||!Array.isArray(research.catalog))return '';
      let html='<h3 class="nlcity-section">Khoa kỹ hiện hành (8 ngành)</h3><div class="nlcity-tech">';
      const game=deps.getGame(),gate=research.progression;
      for(const t of research.catalog){
        if(!techIds.has(t.id))continue;
        const lv=game.technology&&game.technology[t.id]||0,next=lv+1;
        const academy=game.buildings&&game.buildings.academy||0;
        const max=lv>=t.maxLevel,locked=academy<Math.ceil(next/gate.academyLevelsPerTechLevel);
        let cost={};
        if(!max)for(const [key,rule] of Object.entries(gate.cost))
          cost[key]=key==='prestige'&&next===1&&rule.freeFirstLevel?0:
            Math.round(rule.base*Math.pow(next,rule.nextLevelExponent));
        html+=button('research',t.id,'',escape(t.name)+' · cấp '+lv+'/'+t.maxLevel+
          (max?' · Tối đa':' · '+amount(cost)),max||locked);
      }
      return html+'</div>';
    }
    function render(){
      const dto=snapshot();
      if(!allIds.has(selected))selected=dto.buildings[0].id;
      const finance=Object.entries(dto.resources).map(([id,n])=>
        '<span class="nlcity-pill">'+escape(resources[id]||id)+': '+num(n)+'</span>').join('');
      const show=b=>!v2||showCompatibility||main(b.id);
      const visibleBuildings=dto.buildings.filter(show),visibleLegacy=dto.legacy.filter(show);
      const owned=visibleBuildings.map(b=>tile(b,false,dto)).join('');
      const legacy=visibleLegacy.map(b=>tile(b,true,dto)).join('');
      const count=visibleBuildings.length+visibleLegacy.length;
      const compat=v2?'<button type="button" class="dark-button" data-nl-city-kind="toggleCompatibility">'+(showCompatibility?'Chỉ xem 17 công trình chính':'Hồ sơ tương thích · 21 công trình')+'</button>':'';
      const stock=v2&&showCompatibility?'<p class="nlcity-hint">Kho di sản: '+amount(dto.warehouse)+' · giữ nguyên, chưa tự chuyển đổi.</p>':'';
      const filters='<section class="nlux-atlas-controls"><header><small>THÀNH CHÍNH</small><h3>Danh mục kiến trúc</h3></header><div class="nlux-atlas-fields"><label>Nghiệp vụ<select data-nlux-atlas-group aria-label="Nghiệp vụ"><option value="all">Tất cả</option>'+Object.entries(groupNames).map(([key,name])=>'<option value="'+key+'">'+escape(name)+'</option>').join('')+'</select></label><label>Trạng thái<select data-nlux-atlas-status aria-label="Trạng thái"><option value="all">Tất cả</option><option value="upgrade">Có thể nâng cấp</option><option value="building">Đang xây dựng</option><option value="harvest">Có thu hoạch</option><option value="collect">Có thành phẩm</option><option value="locked">Chưa mở khóa</option><option value="max">Đạt cấp tối đa</option></select></label><label>Tìm công trình<input data-nlux-atlas-query placeholder="Nhập tên" aria-label="Tìm công trình"></label></div><output data-nlux-atlas-count aria-live="polite">'+count+' công trình</output>'+compat+stock+'</section>';
      return '<section class="nlcity" data-nl-city-panel="1" data-nlux-city-atlas="1">'+
        '<div class="nlcity-toolbar">'+finance+'</div>'+
        '<div class="nlcity-layout"><div class="nlux-atlas-list">'+filters+
        '<h3 class="nlux-atlas-group-title">Kiến trúc · '+visibleBuildings.length+' công trình</h3>'+
        '<div class="nlcity-grid">'+owned+'</div>'+
        '<h3 class="nlcity-section nlux-atlas-group-title">Công trình nền · '+visibleLegacy.length+'</h3>'+
        '<div class="nlcity-grid">'+legacy+'</div></div>'+
        '<div class="nlux-atlas-inspector">'+detail(dto)+researchPanel(dto)+'</div></div>'+
        '</section>';
    }
    function handle(input){
      if(!input||typeof input!=='object'||typeof input.kind!=='string')return {ok:false,code:'INVALID_UI_INTENT'};
      if(input.kind==='toggleCompatibility'&&v2){
        showCompatibility=!showCompatibility;
        if(!showCompatibility&&!main(selected))selected='nl_city_hall';
        return {ok:true,selected};
      }
      if(input.kind==='select'){
        if(!allIds.has(input.id))return {ok:false,code:'UNKNOWN_BUILDING'};
        if(!main(input.id))showCompatibility=true;
        selected=input.id;
        return {ok:true,selected};
      }
      if(input.kind==='navigateLegacy'){
        if(!(v2&&input.id==='palace')&&!catalog.legacy.some(b=>b.id===input.id))return {ok:false,code:'INVALID_LEGACY_BUILDING'};
        if(typeof deps.openLegacy!=='function')return {ok:false,code:'LEGACY_HANDLER_REQUIRED'};
        deps.openLegacy(input.id);
        return {ok:true,kind:'navigateLegacy'};
      }
      if(!['build','harvest','operate','collect','research'].includes(input.kind))
        return {ok:false,code:'UNKNOWN_UI_ACTION'};
      if(input.kind==='research'){
        if(!techIds.has(input.id))return {ok:false,code:'UNKNOWN_RESEARCH'};
      }else if(!allIds.has(input.id))return {ok:false,code:'UNKNOWN_BUILDING'};
      const opKey=input.operationId||'';
      const expected=token(input.kind,input.id,opKey);
      if(input.actionId!==expected) {
        // Already committed click from a prior panel render: duplicate via persisted receipt key.
        const led=deps.getGame().nlCity&&deps.getGame().nlCity.receiptIndex;
        if(led&&led[input.actionId])return Object.assign({duplicate:true},led[input.actionId]);
        return {ok:false,code:'STALE_UI_ACTION_ID'};
      }
      const r=engine.act(deps.getGame(),{
        kind:input.kind,id:input.id,operationId:opKey,
        actionId:input.actionId,now:clock()
      });
      if(r.ok&&!r.duplicate)deps.save();
      if(typeof deps.onResult==='function')deps.onResult(r);
      return r;
    }
    function bind(element){
      if(!element||typeof element.addEventListener!=='function')throw Error('NL_CITY_ROOT_REQUIRED');
      if(rootElement)throw Error('NL_CITY_ALREADY_BOUND');
      rootElement=element;
      rootElement.innerHTML=render();
      const listener=event=>{
        const btn=event.target&&event.target.closest&&event.target.closest('[data-nl-city-kind]');
        if(!btn||btn.disabled||!rootElement.contains(btn))return;
        const result=handle({kind:btn.getAttribute('data-nl-city-kind'),
          id:btn.getAttribute('data-nl-city-id'),
          operationId:btn.getAttribute('data-nl-city-operation')||'',
          actionId:btn.getAttribute('data-nl-city-action-id')||''});
        if(result.ok&&!result.duplicate&&result.kind!=='navigateLegacy')rootElement.innerHTML=render();
      };
      element.addEventListener('click',listener);
      return ()=>{element.removeEventListener('click',listener);rootElement=null;};
    }
    return Object.freeze({render,handle,bind,select:id=>handle({kind:'select',id}),getSelection:()=>selected,
      coverage:Object.freeze({cityBuildings:catalog.buildings.length,legacyBuildings:catalog.legacy.length,
        techs:techIds.size})});
  }
  return Object.freeze({createPanel,stylesheet,adaptiveFlags,adaptiveStatus});
});
