// === NL-CLASSIC-A-RESEARCH-LATE: bind after R03 final research catalog ===
// R03 remains the authoritative combat technology progression. This replaces
// ONLY the payment contract to use Silver + Chiến công, not a second modifier.
if(typeof nlr03TechCost!=='function'||typeof nlAState!=='function'||typeof NLR03_RESEARCH==='undefined')
  throw Error('NL-CLASSIC-A: research dependencies missing');
techCost=function(id){
  const old=nlr03TechCost(id),level=game.technology[id]||0;
  return {silver:old.silver,merit:(level+1)*35};
};
research=function(id){
  const technology=TECHNOLOGY[id];if(!technology)return;
  const level=game.technology[id]||0,next=level+1,
    gate=NLR03_RESEARCH.progression.academyLevelsPerTechLevel;
  if(level>=technology.max)return toast('Đã đạt cấp tối đa.');
  if(game.buildings.academy<Math.ceil(next/gate))return toast('Cần nâng Quân Sư Phủ để nghiên cứu tiếp.');
  const cost=techCost(id);
  if(!payment(cost))return toast('Thiếu Bạc hoặc Chiến công để nghiên cứu.');
  game.technology[id]=next;
  nlAState().meritSpent+=cost.merit;
  countTask('research');
  log('Nghiên cứu '+technology.name+' cấp '+next+' bằng Bạc và Chiến công (SIMULATED).');
  save();toast('Hoàn tất khoa kỹ: '+technology.name);render();
};
renderTechnology=function(){
  const gate=NLR03_RESEARCH.progression.academyLevelsPerTechLevel;
  // These are presentation filters only. Each technology remains an independent
  // native R03 track; the UI does not invent prerequisites or connecting edges.
  const groups=[
    {id:'civil',name:'Nội Chính',icon:'<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M5 25h22M8 22V11h16v11M11 11V7h10v4M12 15h2m4 0h2m-6 4h2m4 0h2"/></svg>',ids:['harvest','commerce']},
    {id:'military',name:'Quân Sự',icon:'<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M16 3 19 12l-3 17-3-17 3-9Zm-7 9 14 10M23 12 9 22M7 8l17 17"/></svg>',ids:['arms','strategy','morale']},
    {id:'troops',name:'Binh Chủng',icon:'<svg viewBox="0 0 32 32" aria-hidden="true"><path d="m16 3 11 4v8c0 6-4 11-11 14C9 26 5 21 5 15V7l11-4Zm-5 13 3 3 7-8"/></svg>',ids:['command','recruit']},
    {id:'defense',name:'Phòng Thủ',icon:'<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M16 3 27 7v8c0 6-4 11-11 14C9 26 5 21 5 15V7l11-4Zm-5 13 3 3 7-8"/></svg>',ids:['armor']}
  ].map(group=>({...group,ids:group.ids.filter(id=>TECHNOLOGY[id])})).filter(group=>group.ids.length);
  const byId=Object.fromEntries(groups.flatMap(group=>group.ids.map(id=>[id,group])));
  const academy=Number(game.buildings.academy)||0;
  const effectLabels={atkMultiplierBonus:'Vật Công',catkMultiplierBonus:'Chiến Công',defMultiplierBonus:'Phòng thủ',
    matkMultiplierBonus:'Mưu Công',hpMultiplierBonus:'Sinh lực',grainProductionMultiplierBonus:'Sản lượng Lương',
    silverProductionMultiplierBonus:'Sản lượng Bạc',startingMoraleFlat:'Sĩ khí đầu trận',reserveCapacityFlat:'Sức chứa dự bị'};
  const detail=id=>{
    const technology=TECHNOLOGY[id];
    if(!technology)return '<p class="rc-tech-empty">Chọn một khoa kỹ để xem chi tiết.</p>';
    const level=Number(game.technology[id])||0,next=level+1,cost=techCost(id),
      max=level>=technology.max,requiredAcademy=Math.ceil(next/gate),
      locked=academy<requiredAcademy,progress=Math.min(100,level/technology.max*100),
      group=byId[id];
    const costText=Object.entries(cost).map(([key,value])=>key==='merit'?fmt(value)+' Chiến công':fmt(value)+' Bạc').join(' · ');
    const effects=(technology.effects||[]).filter(effect=>effectLabels[effect.target]).map(effect=>{
      const value=Number(effect.valuePerLevel||0)*level,percent=/MultiplierBonus$/.test(effect.target);
      const shown=percent?'+'+(value*100).toLocaleString('vi-VN',{maximumFractionDigits:1})+'%':'+'+fmt(value);
      return `<div><span>${esc(effectLabels[effect.target])}</span><strong>${shown}</strong></div>`;
    }).join('');
    return `<div class="rc-tech-detail-art">${group.icon}<span>${esc(group.name)}</span></div>
      <h2>${esc(technology.name)}</h2><p class="rc-tech-description">${esc(technology.desc)}</p>
      <div class="rc-tech-progress-label"><span>Cấp ${level}/${technology.max}</span><span>${Math.round(progress)}%</span></div>
      <div class="rc-tech-progress"><i style="width:${progress}%"></i></div>
      <div class="rc-tech-effect-grid" aria-label="Hiệu lực hiện tại">${effects}</div>
      <dl class="rc-tech-facts"><div><dt>Học viện cần</dt><dd>Cấp ${requiredAcademy}</dd></div><div><dt>Hiện tại</dt><dd>Cấp ${academy}</dd></div></dl>
      <div class="rc-tech-cost"><small>Chi phí cấp tiếp theo</small><strong>${max?'Đã đạt tối đa':costText||'Không có'}</strong><span>Chiến công là mức phí mô phỏng của dự án.</span></div>
      <button class="rc-tech-upgrade" data-research="${esc(id)}" ${max||locked?'disabled':''}>${max?'Đã tối đa':locked?'Cần nâng Học viện':'Nghiên cứu'}</button>`;
  };
  const activeGroup=groups.find(group=>group.id==='military')||groups[0];
  const firstId=activeGroup.ids[0];
  const nodes=groups.flatMap(group=>group.ids.map(id=>{
    const technology=TECHNOLOGY[id],level=Number(game.technology[id])||0,
      percent=Math.min(100,level/technology.max*100);
    return `<button class="rc-tech-node" data-rc-tech-node="${esc(id)}" data-rc-tech-group="${group.id}" ${group.id===activeGroup.id?'':'hidden'} aria-pressed="${id===firstId?'true':'false'}">
      <span class="rc-tech-node-icon">${group.icon}</span><span class="rc-tech-node-copy"><small>${esc(group.name)}</small><strong>${esc(technology.name)}</strong><span>Cấp ${level}/${technology.max}</span><em>${esc(technology.desc)}</em></span>
      <span class="rc-tech-node-progress"><i style="width:${percent}%"></i></span></button>`;
  })).join('');
  window.__NL_RC_TECH_DETAIL__=detail;
  if(!document.documentElement.dataset.nlRcTechBound){
    document.documentElement.dataset.nlRcTechBound='1';
    document.addEventListener('click',event=>{
      const root=event.target.closest('[data-rc-tech-root]');if(!root)return;
      const groupButton=event.target.closest('[data-rc-tech-group-select]');
      if(groupButton&&root.contains(groupButton)){
        const groupId=groupButton.dataset.rcTechGroupSelect;
        root.querySelectorAll('[data-rc-tech-group-select]').forEach(button=>button.setAttribute('aria-pressed',String(button===groupButton)));
        const title=root.querySelector('[data-rc-tech-group-title]');
        if(title)title.textContent=groupButton.querySelector('span')?.textContent||'';
        const count=root.querySelector('[data-rc-tech-group-count]');
        const visible=[...root.querySelectorAll('[data-rc-tech-node]')].filter(node=>node.dataset.rcTechGroup===groupId);
        if(count)count.textContent=visible.length+' ngành';
        root.querySelectorAll('[data-rc-tech-node]').forEach(node=>{node.hidden=node.dataset.rcTechGroup!==groupId;});
        const first=visible[0];if(first){first.click();}
        return;
      }
      const node=event.target.closest('[data-rc-tech-node]');
      if(node&&root.contains(node)){
        root.querySelectorAll('[data-rc-tech-node]').forEach(item=>item.setAttribute('aria-pressed',String(item===node)));
        const panel=root.querySelector('[data-rc-tech-detail]');
        if(panel&&typeof window.__NL_RC_TECH_DETAIL__==='function')panel.innerHTML=window.__NL_RC_TECH_DETAIL__(node.dataset.rcTechNode);
      }
    });
  }
  const advisorId=(game.roster||[]).find(id=>window.__NL_HERO_PORTRAIT__?.(id));
  const advisor=advisorId?window.__NL_HERO_PORTRAIT__(advisorId):null;
  return head('Quân Sư Phủ','Khoa Kỹ',
    'Chọn một ngành để xem hiệu quả, cấp mở và chi phí nghiên cứu từ dữ liệu native.',
    `<span class="pill">Học viện cấp ${academy}</span>`)+
    `<section class="rc-tech-layout" data-rc-tech-root="1">
      <aside class="rc-tech-rail"><div class="rc-tech-seal"><span>HỌC VIỆN</span><strong>Cấp ${academy}</strong><small>Mở cấp nghiên cứu theo quy tắc hiện hành.</small></div>
        <nav class="rc-tech-groups" aria-label="Lọc nhóm khoa kỹ">${groups.map(group=>`<button data-rc-tech-group-select="${group.id}" aria-pressed="${group.id===activeGroup.id?'true':'false'}"><i>${group.icon}</i><span>${esc(group.name)}</span><small>${group.ids.length}</small></button>`).join('')}</nav>
        <p class="rc-tech-filter-note">Nhóm chỉ dùng để lọc danh sách. Các khoa kỹ hoạt động độc lập, không có điều kiện nối tiếp giữa chúng.</p>
      </aside>
      <div class="rc-tech-map"><div class="rc-tech-advisor" aria-hidden="true">${advisor?`<img src="${advisor}" alt="">`:''}</div><header><div><small>QUÂN SƯ PHỦ · NGHIÊN CỨU</small><h2 data-rc-tech-group-title="1">${esc(activeGroup.name)}</h2></div><span data-rc-tech-group-count="1">${activeGroup.ids.length} ngành</span></header>
        <div class="rc-tech-node-grid">${nodes}</div><p class="rc-tech-map-note">Tiến trình từng ngành lưu theo Save v5. Nâng cấp chỉ áp dụng khi đủ tài nguyên và cấp Học viện.</p>
      </div>
      <aside class="rc-tech-inspector" data-rc-tech-detail>${detail(firstId)}</aside>
    </section>`;
};
// === end NL-CLASSIC-A-RESEARCH-LATE ===
