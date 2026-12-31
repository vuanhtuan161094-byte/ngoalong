/* Group04 item warehouse UI. All mutations go through receipt-protected engine. */
(function(root,factory){
 const api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;
 else root.NLItemConsumablesUI=api;
})(typeof globalThis==='object'?globalThis:this,function(){
 'use strict';
 const esc=x=>String(x??'').replace(/[&<>"']/g,c=>
   ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const CATEGORIES=['all','Rương','Vật Liệu','Tài Nguyên','Túi Phúc','Túi Tầm Bảo',
   'Ấn Thạch','Danh Phẩm','Bí Tịch','Đạo Cụ','Truyền Thừa Lệnh','Lệnh','Chìa Khóa','Khác'];
 const STYLE=[
  '.nli-items-panel{padding:14px;margin:12px 0;background:#182a32;color:#e7ddca;border:1px solid #9b7942;border-radius:12px;font:13px/1.5 system-ui,sans-serif}',
  '.nli-items-panel *{box-sizing:border-box}.nli-items-panel h2{margin:0;color:#f0d49c;font-size:19px}',
  '.nli-items-meta{font-size:12px;color:#bac5c3;margin-bottom:8px}',
  '.nli-items-cats,.nli-items-switch,.nli-items-pagination{display:flex;gap:6px;overflow-x:auto;margin:8px 0}',
  '.nli-items-panel button{background:#34444c;border:1px solid #967b51;color:#eedcbc;padding:7px 10px;border-radius:6px;cursor:pointer;white-space:nowrap}',
  '.nli-items-panel button:disabled{opacity:.4;cursor:not-allowed}.nli-items-panel button[aria-pressed=true]{background:#816233}',
  '.nli-items-panel input{width:100%;max-width:430px;padding:9px;border:1px solid #94794e;border-radius:7px;background:#0e1c22;color:#fff}',
  '.nli-items-list{display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:9px;margin:12px 0}',
  '.nli-items-card{background:#263941;border:1px solid #6e6b58;border-radius:9px;padding:11px;min-width:0}',
  '.nli-items-card b{color:#f4dca7}.nli-items-card small{display:block;color:#a7babd}',
  '.nli-items-card{overflow-wrap:anywhere}.nli-items-meta{overflow-wrap:anywhere}',
  '.nli-items-summary{display:flex;justify-content:space-between;flex-wrap:wrap;gap:8px;padding:7px 0}',
  '.nli-items-card .nli-items-cost{padding:7px 8px;background:#1c3039;border-radius:5px;color:#e8d5a8}',
  '.nli-items-panel button:focus-visible,.nli-items-panel input:focus-visible{outline:2px solid #ffe0a1;outline-offset:2px}',
  '.nli-items-actions{margin-top:8px;display:flex;justify-content:space-between;gap:6px;flex-wrap:wrap}',
  '@media(max-width:500px){.nli-items-panel{padding:9px}.nli-items-list{grid-template-columns:1fr}}'
 ].join('');
 function view(pack,engine,state,options={}){
   const premium=options.premiumLayout===true;
   const perPage=premium?24:options.compactLayout?6:options.mode==='wiki'?25:8;
   const category=options.category||'all',search=String(options.search||'').toLocaleLowerCase('vi-VN');
   const page=Math.max(0,Math.floor(Number(options.page)||0));
   const stacks=state?.nlItemsV1?.stacks||{};
   const mode=['wiki','shop'].includes(options.mode)?options.mode:'bag';
   const rows=pack.items.filter(row=>mode==='wiki'?row.sourceEdition==='CURRENT_VNG_MOBILE_WIKI':
     row.integration==='PLAYABLE'&&(mode!=='shop'||(row.acquisitionRule?.awakeningPolicy!=='EARNED_ONLY'&&!(row.acquisitionRule?.awakeningPolicy==='ONE_TIME'&&state.nlContentC?.mobileAwakeningShopClaims?.[row.id])))&&(mode==='shop'?(['OPEN_SOURCE_BUNDLE','SOURCE_CHOICE_EXCHANGE','COMPLETE_WEEKLY_TASK','DIVORCE_BEAUTY'].includes(row.effectRule?.kind)&&row.acquisitionRule?.kind==='SHOP'&&(!row.effectRule.levelGift||row.effectRule.levelGift===1&&!state.nlContentC?.levelGiftClaims?.['1']&&!(stacks[row.id]>0))||row.effectRule?.kind==='SOURCE_EVENT_COLLECTION'&&row.acquisitionRule?.kind==='SHOP'&&!state.nlContentC?.sourceEventCollections?.[row.effectRule.collectionId]&&!(stacks[row.id]>0)||row.category==='material'&&row.acquisitionRule?.kind==='SHOP'&&row.sourceEdition==='CURRENT_VNG_MOBILE_WIKI'):(stacks[row.id]||0)>0));
   const filtered=rows.filter(row=>(category==='all'||row.sourceCategory===category)&&
     (!search||[row.name,row.sourceId,row.sourceDesc,row.sourceReference?.typeName].some(value=>String(value||'').toLocaleLowerCase('vi-VN').includes(search))));
   const sort=options.sort||'native';
   const qualityValue=row=>row.sourceReference?.quality==null?-1:Number(row.sourceReference.quality);
   if(premium&&sort!=='native')filtered.sort((a,b)=>{
     const name=String(a.name).localeCompare(String(b.name),'vi')||String(a.id).localeCompare(String(b.id));
     if(sort==='owned')return (stacks[b.id]||0)-(stacks[a.id]||0)||name;
     if(sort==='quality')return (qualityValue(b)-qualityValue(a))||name;
     return name;
   });
   const pages=Math.max(1,Math.ceil(filtered.length/perPage)),current=Math.min(page,pages-1);
   const pageRows=filtered.slice(current*perPage,(current+1)*perPage);
   const selected=pageRows.find(row=>row.id===options.selectedId)?.id||pageRows[0]?.id||null;
   const avatarOptions=new Map();
   for(const candidate of pack.items)for(const output of candidate.effectRule?.kind==='OPEN_SOURCE_BUNDLE'?candidate.effectRule.outputs||[]:[])
     if(output.wallet==='avatar'&&output.avatarId)avatarOptions.set(output.avatarId,output.name);
   const ownedAvatars=[...avatarOptions].filter(([id])=>state.nlContentC?.mobileAvatarUnlocks?.[id]);
   const avatarSummary=avatarOptions.size?'<p class="nli-items-meta" data-nli-avatar-progress="'+ownedAvatars.length+'/'+avatarOptions.size+'">Bộ sưu tập ngoại hình: '+ownedAvatars.length+'/'+avatarOptions.size+(ownedAvatars.length?' · '+ownedAvatars.map(([,name])=>esc(name)).join(' · '):'')+'</p>':'';
   const cards=pageRows.map(row=>{
     const owned=stacks[row.id]||0,rule=row.effectRule||{},needs=rule.needPieces||1;
     const sourceMaterial=row.provenance?.classification==='SOURCE_EXACT'&&row.sourceEdition==='CURRENT_VNG_MOBILE_WIKI';
     const silverCost=rule.silverCost||0;
     const canProcess=owned>=needs&&(state.silver||0)>=silverCost;
     const sourceGate=Number(row.acquisitionRule?.minCommander||rule.minCommander||0),sourceLocked=(state.nlContentC?.mobileCommanderLevel||0)<sourceGate;
     const avatarReward=rule.kind==='OPEN_SOURCE_BUNDLE'?(rule.outputs||[]).find(x=>x.wallet==='avatar'):null;
     const avatarOwned=!!(avatarReward&&state.nlContentC?.mobileAvatarUnlocks?.[avatarReward.avatarId]);
     const avatarPurchaseBlocked=avatarOwned&&!rule.randomOne&&!rule.repeatWhenOwned,avatarUseBlocked=avatarPurchaseBlocked&&!rule.skipOwnedAvatars;
     const gemReward=rule.kind==='OPEN_SOURCE_BUNDLE'?(rule.outputs||[]).find(x=>x.wallet==='hero-gem'):null;
     const commanderXpReward=rule.kind==='OPEN_SOURCE_BUNDLE'?(rule.outputs||[]).find(x=>x.wallet==='commander-xp'):null;
     const gemLevel=gemReward&&options.heroId?Number(state.nlContentC?.mobileGemSlots?.[options.heroId]?.[gemReward.gem]||0):0;
     const gemBlocked=!!(gemReward&&gemLevel>=gemReward.qty);
     const gemSlotName=gemReward?({bao:'Bạo',ne:'Né',phan:'Phản'}[gemReward.gem]||''):'';
     const weeklyTasks=rule.kind==='COMPLETE_WEEKLY_TASK'&&typeof engine.weeklyTasks==='function'?engine.weeklyTasks(state):[];
     const merchant=mode==='shop'&&typeof engine.shopAvailability==='function'?engine.shopAvailability(state,row.id):{ok:true};
     const action=mode==='shop'?'<button data-nli-item-action="'+(row.category==='material'?'buy-source-material':'buy-source-bundle')+'" data-nli-item-id="'+esc(row.id)+'" '+((!merchant.ok||sourceLocked||(state.silver||0)<row.acquisitionRule.shopCost.silver||gemBlocked||avatarPurchaseBlocked)?'disabled':'')+'>'+(!merchant.ok?esc(merchant.label||'Chưa đủ điều kiện'):gemBlocked?'Đã đạt cấp ngọc':avatarPurchaseBlocked?'Đã sở hữu phần thưởng':'Mua · '+esc(row.acquisitionRule.shopCost.silver)+' Bạc'+(sourceLocked?' · Chỉ huy '+sourceGate:''))+'</button>':mode==='wiki'||row.integration!=='PLAYABLE'||rule.kind==='DIVORCE_BEAUTY'||(sourceMaterial&&!['OPEN_SOURCE_BUNDLE','SOURCE_CHOICE_EXCHANGE','SOURCE_EVENT_COLLECTION','COMPLETE_WEEKLY_TASK','CRAFT_REAGENT'].includes(rule.kind))?'':rule.kind==='SOURCE_CHOICE_EXCHANGE'?
       (rule.outputs||[]).map((output,index)=>'<button data-nli-item-action="exchange-source-choice" data-nli-item-id="'+esc(row.id)+'" data-nli-item-index="'+index+'" '+(sourceLocked?'disabled':'')+'>'+(['MATERIAL_SELECTION','SIMULATED_ARTIFACT_MATERIAL_SELECTION'].includes(rule.sourceChoiceKind)?'Chọn nhận: ':'Đổi: ')+esc(output.name)+' ×'+esc(output.qty)+'</button>').join(''):rule.kind==='COMPLETE_WEEKLY_TASK'?
       (rule.taskOptions||[]).map((taskId,index)=>{const task=weeklyTasks.find(x=>x.id===taskId),blocked=!task||task.complete||task.claimed;return '<button data-nli-item-action="complete-weekly-task" data-nli-item-id="'+esc(row.id)+'" data-nli-item-index="'+index+'" '+(blocked?'disabled':'')+'>Hoàn tất: '+esc(task?.name||taskId)+' '+esc(task?.progress||0)+'/'+esc(task?.target||0)+'</button>'}).join(''):rule.kind==='CRAFT_REAGENT'?
       '<button data-nli-item-action="process" data-nli-item-id="'+esc(row.id)+'" '+(!canProcess?'disabled':'')+'>Gia công ×'+needs+'</button>':
       rule.kind==='REFINEMENT_REAGENT'?'':'<button data-nli-item-action="use" data-nli-item-id="'+esc(row.id)+'" '+((sourceLocked||avatarUseBlocked||gemBlocked)?'disabled':'')+'>'+
       (commanderXpReward?'Dùng EXP Chinh Chiến':gemReward?(gemBlocked?'Đã đạt cấp ngọc':'Gắn / nâng ngọc'):rule.kind==='SOURCE_EVENT_COLLECTION'?'Ghép bộ':(['OPEN_BUNDLE','OPEN_SOURCE_BUNDLE'].includes(rule.kind)?'Mở rương':'Sử dụng'))+'</button>';
     const outputName=pack.items.find(x=>x.id===rule.output)?.name||rule.output||'tinh khoáng';
     const wikiRecord=row.sourceReference||{},wikiText=String(row.sourceDesc||wikiRecord.desc||'');
     const eventParts=rule.kind==='SOURCE_EVENT_COLLECTION'?(rule.members||[]).map(id=>{const member=pack.items.find(x=>x.id===id);return {name:member?.name||id,owned:stacks[id]||0}}):[];
     const eventClaimed=!!state.nlContentC?.sourceEventCollections?.[rule.collectionId]?.claimed;
     const sourceBundleEffect=()=>{
       if(commanderXpReward)return 'Dùng '+esc(row.name)+' · EXP Chinh Chiến +'+esc(commanderXpReward.qty)+' · '+(rule.classification==='SOURCE_EXACT_QUANTITIES'?'Số lượng theo Wiki':'Lượng nhận SIMULATED');
       if(gemReward)return (gemBlocked?'Ô ngọc '+esc(gemSlotName)+' của tướng đang chọn đã đạt cấp '+esc(gemLevel):'Gắn '+esc(gemReward.name)+' vào ô ngọc '+esc(gemSlotName)+' của tướng đang chọn · Cấp '+esc(gemReward.qty))+' · Lối mua và ánh xạ chỉ số SIMULATED';
       if(rule.classification==='SIMULATED_COSMETIC_FRAME_UNLOCK')return 'Mở khóa '+esc(avatarReward?.name||'')+' · Bộ sưu tập Save-v5 SIMULATED'+(avatarOwned?' · Đã sở hữu':'');
       if(rule.classification==='SIMULATED_COSMETIC_FRAME_REPEAT_CURRENCY')return 'Mở '+esc(avatarReward?.name||'')+' và nhận Tranh Long Ngọc ×300; mở lại chỉ nhận Tranh Long Ngọc · Bộ sưu tập SIMULATED'+(avatarOwned?' · Đã sở hữu, lần này nhận ngọc':'');
       if(rule.classification==='SIMULATED_AVATAR_UNLOCK')return 'Mở khóa Avatar '+esc(avatarReward?.name||'')+(avatarOwned?' · Đã sở hữu':'');
       if(rule.classification==='SIMULATED_ARTIFACT_FORGE_RANDOM_MATERIAL')return 'Wiki xác nhận nhận ngẫu nhiên ×'+esc(rule.outputs?.[0]?.qty||0)+' nguyên liệu đúc báu vật; pool ba Đá Tinh Luyện và xác suất đồng đều SIMULATED: '+(rule.outputs||[]).map(x=>esc(x.name)+' ×'+esc(x.qty)).join(' · ');
       const outputs=(rule.outputs||[]).map(x=>x.wallet==='avatar'?'Avatar · '+esc(x.name):esc(x.name)+' ×'+esc(x.qty)+(x.maxQty&&x.maxQty>x.qty?'–'+esc(x.maxQty):'')).join(' · ');
       const prefix=rule.randomOne?'Ngẫu nhiên · tỉ lệ đồng đều SIMULATED: ':'Mở nhận ';
       const duplicate=avatarOwned?' · Avatar đã sở hữu, phần thưởng trùng bị loại':'';
       const classification=rule.classification==='SOURCE_EXACT_QUANTITIES'?'Số lượng theo Wiki':rule.classification==='SOURCE_EXACT_GOLD_RANGE_SIMULATED_SILVER'?'Dải Vàng theo Wiki · lượng Bạc và xác suất SIMULATED':rule.classification==='SOURCE_EXACT_QUANTITIES_SIMULATED_WALLET_ADAPTER'?'Số lượng theo Wiki · ánh xạ phần thưởng SIMULATED':esc(rule.classification||'SIMULATED');
       return prefix+outputs+duplicate+' · '+classification;
     };
     const effect=mode==='wiki'?(wikiText?esc(wikiText):'Wiki không ghi mô tả')+' · '+(row.sourceFallback?'Có lối dùng dự phòng SIMULATED':row.integration==='PLAYABLE'?'Đã nối route: '+esc(rule.kind||'xem tham chiếu'):'Chưa có thao tác gameplay nối nguồn'):
       rule.kind==='DIVORCE_BEAUTY'?'Dùng tại Dinh Phủ cho Tri Kỷ đang gán · giá mua SIMULATED; hoàn quà có giao dịch ghi nhận; hoàn Long Phượng Bội và đặt lại cấp là phần mô phỏng.':
       rule.kind==='COMPLETE_WEEKLY_TASK'?'Hoàn tất nhanh 1 nhiệm vụ Chinh Chiến tuần. Nhiệm vụ, phần thưởng và giá mua SIMULATED.':
       rule.kind==='SOURCE_EVENT_COLLECTION'?'Bộ '+esc(rule.collectionName)+' · '+eventParts.filter(x=>x.owned>0).length+'/'+eventParts.length+' loại vật phẩm · '+eventParts.map(x=>esc(x.name)+' '+x.owned+'/'+1).join(' · ')+' · Quy đổi '+(rule.outputs||[]).map(x=>esc(x.name)+' ×'+esc(x.qty)).join(' · ')+' · '+(eventClaimed?'Đã nhận':'Phần thưởng và giá mua SIMULATED'):
       rule.kind==='SOURCE_CHOICE_EXCHANGE'?(rule.sourceChoiceKind==='MATERIAL_SELECTION'?'Wiki liệt kê các loại đá chính xác; mỗi lần chọn nhận 1 viên và giá mua SIMULATED: ':rule.sourceChoiceKind==='SIMULATED_ARTIFACT_MATERIAL_SELECTION'?'Wiki xác nhận chọn 1 nguyên liệu đúc báu vật; pool ba Đá Tinh Luyện bảo vật và giá mua SIMULATED: ':rule.optionBasis==='SOURCE_EXACT_CATEGORIES'?'Wiki nêu loại tài nguyên có thể đổi; lượng nhận SIMULATED: ':'Danh sách đầu ra và lượng nhận của hoạt động này đều SIMULATED: ')+(rule.outputs||[]).map(x=>esc(x.name)+' ×'+esc(x.qty)).join(' · '):
       rule.kind==='OPEN_SOURCE_BUNDLE'?sourceBundleEffect():
       rule.classification==='SIMULATED_GENERIC_RECYCLING'?'Đổi '+needs+' '+esc(row.name)+' → '+esc(rule.outputQuantity||1)+' '+esc(outputName)+' · Công thức chuyển đổi SIMULATED':
       rule.classification==='SIMULATED_GENERIC_BUNDLE'?'Mở nhận '+(rule.outputs||[]).map(x=>esc(x.name)+' ×'+esc(x.qty)).join(' · ')+' · Nội dung fallback SIMULATED':
       rule.kind==='CRAFT_REAGENT'&&sourceMaterial?'Đổi '+needs+' '+esc(row.name)+' → '+esc(rule.outputQuantity||1)+' '+esc(outputName)+' · Tỷ lệ nguồn / phí mô phỏng':sourceMaterial?
       (esc(row.sourceDesc||'Nguồn Mobile xác nhận vật phẩm; cách dùng ngoài các khoản chi đã nối chưa được công bố.')+(row.sourceGift?' · Tặng tại Dinh Phủ / Tri kỷ.':'')+(rule.classification==='SOURCE_EXACT_QUANTITIES_SIMULATED_WALLET_ADAPTER'?' · Quy đổi ví dự án (mô phỏng).':'')):
       rule.kind==='OPEN_BUNDLE'?'Mở nhận '+Object.entries(rule.resources||{}).map(([key,value])=>
         esc(key)+' ×'+esc(value)).join(' · ')+(Object.keys(rule.stacks||{}).length?
         ' · '+Object.entries(rule.stacks).map(([key,value])=>esc(key)+' ×'+esc(value)).join(' · '):'') :
       rule.kind==='GRANT_RESOURCE'?'Nhận '+esc(rule.resource)+' ×'+esc(rule.amount):
       rule.kind==='TRAIN_HERO_XP'?'EXP tướng +'+esc(rule.amount):
       rule.kind==='CRAFT_REAGENT'?'Cần '+needs+' nguyên liệu và '+esc(silverCost)+' bạc → '+esc(rule.outputQuantity||1)+' tinh khoáng':
       'Nguyên liệu rèn luyện';
     // Three existing hero gem slots only. Values describe uncapped
     // contributions of the existing P2 adapter, not guaranteed final stats.
     const gemType=gemReward&&({bao:['Bạo kích','critical',1.5],ne:['Né tránh','dodge',1.2],phan:['Phản kích','counter',1.5]}[gemReward.gem]);
     const pct=n=>Number(n.toFixed(2)).toLocaleString('vi-VN')+'%';
     const gemVisual=gemType?'<section class="nl-gem-visual" data-nl-gem="'+esc(gemReward.gem)+'" aria-label="Ô ngọc '+esc(gemSlotName)+'"><div class="nl-gem-head"><span data-nl-sem-key="'+gemType[1]+'"></span><b>'+esc(gemType[0])+'</b><small>Cấp '+esc(gemReward.qty)+'/9</small></div>'+
       (options.heroId&&mode!=='wiki'?'<div class="nl-gem-flow"><div class="nl-gem-slot" data-filled="'+(gemLevel>0?'1':'0')+'"><span class="nl-gem-stone"></span><b>'+(gemLevel?'Lv '+gemLevel:'Trống')+'</b><small>Hiện tại</small></div><span data-nl-sem-key="arrow"></span><div class="nl-gem-slot" data-filled="1"><span class="nl-gem-stone"></span><b>Lv '+esc(Math.max(gemLevel,gemReward.qty))+'</b><small>Sau khi gắn</small></div></div><div class="nl-gem-gain"><span data-nl-sem-key="'+gemType[1]+'"></span><strong>+'+pct(Math.max(0,gemReward.qty-gemLevel)*gemType[2])+'</strong><small>đóng góp trước giới hạn</small></div>':'<div class="nl-gem-gain"><strong>+'+pct(gemReward.qty*gemType[2])+'</strong><small>đóng góp trước giới hạn</small></div>')+
       '<div class="nl-gem-pips" aria-label="Cấp '+esc(gemReward.qty)+' trên 9">'+Array.from({length:9},(_,i)=>'<i data-filled="'+(i<gemReward.qty?'1':'0')+'"></i>').join('')+'</div>'+(gemReward.gem==='phan'?'<small>Áp dụng binh chủng có phản kích.</small>':'')+'</section>':'';
     const wikiMeta=mode==='wiki'?' · ID '+esc(row.sourceId||wikiRecord.id||'')+
       (wikiRecord.qualityName?' · '+esc(wikiRecord.qualityName):'')+
       (wikiRecord.level!=null?' · Lv'+esc(wikiRecord.level):'')+
       (wikiRecord.sell!=null?' · Giá bán Wiki: '+esc(wikiRecord.sell)+' (nguồn không ghi loại tiền)':''):'';
     const binding=globalThis.__NL_ITEM_ART__?.itemBinding(row),src=binding?.src;
     const artLabel=binding?.binding==='source-id'?'Ảnh đúng ID Mobile':binding?.binding==='source-crosswalk'?'Ảnh nguồn đối chiếu':binding?.binding==='source-shared'?'Ảnh nguồn dùng chung':'Ảnh đại diện cùng nhóm';
     const art=src?'<img class="nli-item-atlas-icon" width="48" height="48" data-art-binding="'+esc(binding.binding)+'" data-art-item-id="'+esc(row.id)+'"'+(binding.sourceId?' data-art-source-id="'+esc(binding.sourceId)+'"':'')+' src="'+esc(src)+'" alt="'+esc(row.name+' · '+artLabel)+'" title="'+esc(artLabel)+'">':'';
     const quality=String(wikiRecord.qualityName||row.rarity||'');
     const picked=row.id===selected;
     const tile=premium?'<button type="button" class="d02-select" data-d02-select="'+esc(row.id)+'" aria-pressed="'+picked+'" aria-label="Chọn '+esc(row.name)+'" title="'+esc(row.name+' · Sở hữu '+owned)+'"></button><span class="d02-qty" aria-label="Sở hữu '+owned+'">'+esc(owned)+'</span>':'';
     const detailHead=premium?'<div class="d02-detail-head">'+(picked&&src?'<img src="'+esc(src)+'" alt="">':'')+'<div><strong>'+esc(row.name)+'</strong><small>'+esc(quality||'Chưa xác định phẩm chất')+'</small><small>Sở hữu: '+esc(owned)+'</small></div></div>':'';
     return '<article '+(premium?'data-d02-quality="'+esc(quality)+'" data-d02-selected="'+(picked?'1':'0')+'" ':'')+'class="nli-items-card" data-nl-art-item="'+esc(row.id)+'" data-nl-art-kind="'+esc(row.sourceCategory||row.sourceGroup||rule.kind||'token')+'" data-nl-art-rarity="'+esc(row.rarity||'')+'">'+art+'<b>'+esc(row.name)+'</b>'+tile+(premium?'<div class="d02-item-detail">'+detailHead:'')+'<small>'+
       esc(row.sourceCategory||row.sourceGroup||'Vật phẩm')+' · '+
       (mode==='wiki'?'Wiki (chỉ đọc)'+wikiMeta:sourceMaterial?(premium?'Nguồn Mobile':'Nguồn Mobile · Sở hữu: '+owned):(premium?'':'Sở hữu: '+owned))+'</small><p>'+effect+
       '</p>'+gemVisual+(rule.kind==='CRAFT_REAGENT'&&mode!=='wiki'?
       '<div class="nli-items-cost" data-nli-craft-status="'+(canProcess?'ready':'insufficient')+'">'+
       'Có '+owned+'/'+needs+' · Bạc '+esc(state.silver||0)+'/'+esc(silverCost)+
       (canProcess?' · Đủ điều kiện':' · Chưa đủ điều kiện')+'</div>':'')+
       '<div class="nli-items-actions"><small>'+
       (row.displayedLevel==null?'':'Cấp '+esc(row.displayedLevel))+
       '</small>'+action+'</div>'+(premium?'</div>':'')+'</article>';
   }).join('');
   const emptyIcon=typeof window!=='undefined'?window.__RC_UI_ASSETS__?.icon_equipment:'';
   const emptyMode=rows.length===0&&mode==='bag'?'empty':'filtered';
   const emptyTitle=emptyMode==='empty'?'Kho vật phẩm đang trống':'Không có vật phẩm phù hợp';
   const emptyText=emptyMode==='empty'?'Vật phẩm sẽ hiện ở đây khi thành chủ nhận từ chiến dịch, nhiệm vụ hoặc cửa hàng.':'Thử bỏ bộ lọc hoặc tìm theo tên khác để xem vật phẩm phù hợp.';
   const emptyActions=emptyMode==='empty'?'<button class="gold-button" data-nli-item-mode="shop">Cửa hàng vật tư</button><button data-nli-item-mode="wiki">Danh mục Wiki</button>':
     (mode==='shop'?'<button data-nli-item-mode="bag">Kho của tôi</button>':'')+'<button data-nli-empty-reset="1">Bỏ bộ lọc</button>';
   const emptyMarkup='<section class="nli-items-empty" data-nli-items-empty="'+emptyMode+'"><span class="nli-items-empty-seal" aria-hidden="true">'+(emptyIcon?'<img src="'+esc(emptyIcon)+'" alt="">':'')+'</span><div class="nli-items-empty-copy"><small>HOÀNG GIA · KHO VẬT PHẨM</small><h3>'+emptyTitle+'</h3><p>'+emptyText+'</p><div class="nli-items-empty-actions">'+emptyActions+'</div></div></section>';
   if(premium){
     const cats='<div class="nli-items-cats" aria-label="Loại vật phẩm">'+CATEGORIES.map(c=>'<button data-nli-item-category="'+esc(c)+'" aria-pressed="'+(c===category)+'">'+esc(c==='all'?'Tất cả':c)+' <span>'+rows.filter(row=>c==='all'||row.sourceCategory===c).length+'</span></button>').join('')+'</div>';
     const tabs='<div class="nli-items-switch">'+[['bag','Túi đồ'],['wiki','Wiki (chỉ đọc)'],['shop','Cửa hàng']].map(([id,label])=>'<button data-nli-item-mode="'+id+'" aria-pressed="'+(mode===id)+'">'+label+'</button>').join('')+'</div>';
     const searchBox='<input data-nli-item-search type="search" aria-label="Tìm vật phẩm" value="'+esc(options.search||'')+'" placeholder="Tìm tên, ID, mô tả..."/>';
     const sortBox='<label class="d02-sort">Sắp xếp <select data-d02-sort>'+[['native','Mặc định'],['name','Tên A–Z'],['owned','Sở hữu giảm dần'],['quality','Phẩm chất nguồn giảm dần']].map(([id,label])=>'<option value="'+id+'" '+(id===sort?'selected':'')+'>'+label+'</option>').join('')+'</select></label>';
     const pager='<div class="nli-items-pagination"><button data-nli-item-page="'+(current-1)+'" '+(current===0?'disabled':'')+'>Trang trước</button><span>Trang '+(current+1)+'/'+pages+' · '+filtered.length+' mục</span><button data-nli-item-page="'+(current+1)+'" '+(current===pages-1?'disabled':'')+'>Trang tiếp</button></div>';
     return '<style data-nli-items-style>'+STYLE+'</style><section class="nli-items-panel" data-nli-items-panel="1" data-d02-layout="1" data-d02-mode="'+mode+'">'+
       '<div class="d02-toolbar"><h2>Kho vật phẩm</h2>'+tabs+searchBox+sortBox+'</div>'+
       '<div class="nli-items-summary"><span data-nli-items-results="'+filtered.length+'">'+filtered.length+' mục phù hợp</span><span>Bạc: '+esc(state.silver||0)+' · Tinh khoáng: '+esc(stacks['mdt-tinh-khoang']||0)+'</span><details class="d02-source-note"><summary>Nguồn dữ liệu</summary><p>746 ID Wiki · công thức và giá bổ sung được ghi SIMULATED; Wiki chỉ đọc.</p>'+avatarSummary+'</details></div>'+
       '<div class="d02-body">'+cats+'<div class="nli-items-list">'+(cards||emptyMarkup)+'</div><aside class="d02-detail-placeholder">'+(selected?'':'Chọn vật phẩm để xem chi tiết')+'</aside></div>'+pager+'</section>';
   }
   return '<style data-nli-items-style>'+STYLE+'</style><section class="nli-items-panel" data-nli-items-panel="1">'+
     '<h2>Vật tư · Kho tàng</h2><p class="nli-items-meta">Đủ 746 ID vật phẩm Wiki. Dữ liệu tên, nhóm và mô tả được giữ nguyên; lối mua, mở và quy đổi chỉ dùng công thức nguồn khi đã được xác minh, phần thiếu được ghi SIMULATED. Giá thương nhân bổ sung là mô phỏng.</p>'+
     '<div class="nli-items-switch"><button data-nli-item-mode="bag" '+(mode==='bag'?'aria-pressed="true"':'')+'>Kho của tôi</button>'+
     '<button data-nli-item-mode="wiki" '+(mode==='wiki'?'aria-pressed="true"':'')+'>Danh mục Wiki (chỉ đọc)</button><button data-nli-item-mode="shop" '+(mode==='shop'?'aria-pressed="true"':'')+'>Cửa hàng vật tư</button></div>'+
     '<div class="nli-items-cats">'+CATEGORIES.map(c=>'<button data-nli-item-category="'+esc(c)+'" '+(c===category?'aria-pressed="true"':'')+'>'+esc(c==='all'?'Tất cả':c)+'</button>').join('')+'</div>'+
     '<input data-nli-item-search type="search" aria-label="Tìm vật phẩm" value="'+esc(options.search||'')+'" placeholder="Tìm vật phẩm..."/>'+
       '<div class="nli-items-summary"><span data-nli-items-results="'+filtered.length+'">'+
       filtered.length+' mục phù hợp</span><span>Bạc: '+esc(state.silver||0)+
       ' · Tinh khoáng: '+esc(stacks['mdt-tinh-khoang']||0)+'</span></div>'+avatarSummary+
     '<div class="nli-items-list">'+(cards||emptyMarkup)+'</div>'+
     '<div class="nli-items-pagination"><button data-nli-item-page="'+(current-1)+'" '+(current===0?'disabled':'')+'>Trang trước</button><span>Trang '+(current+1)+'/'+pages+' · '+filtered.length+' mục</span><button data-nli-item-page="'+(current+1)+'" '+(current===pages-1?'disabled':'')+'>Trang tiếp</button></div></section>';
 }
 function mount(host,options){
   if(!host||typeof host.addEventListener!=='function'||!options||
     typeof options.getState!=='function'||typeof options.setState!=='function'||
     typeof options.receiptId!=='function')throw Error('ITEM_HOST_REQUIRED');
   const {pack,engine,getState,setState,receiptId}=options;
   const filters={mode:'bag',category:'all',search:'',page:0};
   function render(){host.innerHTML=view(pack,engine,getState(),filters)}
   function click(ev){
     const t=ev.target.closest('[data-nli-item-action],[data-nli-item-mode],[data-nli-item-category],[data-nli-item-page],[data-nli-empty-reset]');
     if(!t||!host.contains(t))return;
     if(t.hasAttribute('data-nli-empty-reset')){filters.category='all';filters.search='';filters.page=0;render();return}
     if(t.hasAttribute('data-nli-item-mode')){filters.mode=t.getAttribute('data-nli-item-mode');filters.page=0;render();return}
     if(t.hasAttribute('data-nli-item-category')){filters.category=t.getAttribute('data-nli-item-category');filters.page=0;render();return}
     if(t.hasAttribute('data-nli-item-page')){filters.page=Math.max(0,Number(t.getAttribute('data-nli-item-page'))||0);render();return}
     const action=t.getAttribute('data-nli-item-action'),id=t.getAttribute('data-nli-item-id'),option=Number(t.getAttribute('data-nli-item-index'));
     const heroId=typeof options.getHeroId==='function'?options.getHeroId():null;
     const rid=receiptId(action,{id,heroId,option});
     if(typeof rid!=='string'||!rid)throw Error('RECEIPT_REQUIRED');
     const result=action==='buy-source-material'?engine.buySourceMaterial(getState(),id,rid):action==='buy-source-bundle'?engine.buySourceBundle(getState(),id,rid):action==='exchange-source-choice'?engine.exchangeSourceChoice(getState(),id,option,rid):action==='complete-weekly-task'?engine.completeWeeklyTask(getState(),id,option,rid):action==='use'?engine.use(getState(),id,rid,heroId):
       action==='process'?engine.process(getState(),id,rid):
       {ok:false,code:'UNKNOWN_ACTION'};
     if(result.ok&&!result.duplicate){setState(result.state,{receiptId:rid,detail:result.detail});render()}
     else if(options.onMessage)options.onMessage(result.code||'ALREADY_SETTLED',result);
   }
   function input(ev){
     if(!ev.target.matches('[data-nli-item-search]'))return;
     filters.search=ev.target.value;filters.page=0;render();
     const el=host.querySelector('[data-nli-item-search]');
     if(el){el.focus();el.setSelectionRange(filters.search.length,filters.search.length)}
   }
   host.addEventListener('click',click);host.addEventListener('input',input);render();
   return {render,dispose(){host.removeEventListener('click',click);host.removeEventListener('input',input)}};
 }
 return {CATEGORIES,STYLE,view,mount};
});
