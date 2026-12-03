/* I04 canonical merchant bridge — staged, not included in the current HTML builder.
 * Inject after inventory and Content C. Uses existing game, save, render, nonce and receipt owner.
 */
(function(){
 'use strict';
 const i04=window.NLI04.createModule(NL_ITEM_CATALOGUE,NL_ITEM_RULES,__NL_I04_RUNTIME_RULES__,window.NLItemInventory);
 const locked=__NL_I04_RUNTIME_RULES__,rows=new Map([...NL_ITEM_CATALOGUE.equipment,...NL_ITEM_CATALOGUE.items].map(x=>[x.id,x]));
 let kind='gear',page=0,query='';const size=8;
 function panel(){
  const list=Object.keys(locked[kind==='gear'?'gear':'items']).filter(id=>[id,rows.get(id)?.name].some(x=>String(x||'').toLocaleLowerCase('vi').includes(query)));
  const pages=Math.max(1,Math.ceil(list.length/size));page=Math.max(0,Math.min(page,pages-1));
  const line=(label,detail,button)=>'<div class="line"><span><b>'+esc(label)+'</b><small> '+esc(detail)+'</small></span>'+button+'</div>';
  const button=(action,id,label,off=false,uid='')=>'<button class="gold-button" data-i04-action="'+esc(action)+'" data-i04-id="'+esc(id)+'" data-i04-uid="'+esc(uid)+'" '+(off?'disabled':'')+'>'+esc(label)+'</button>';
  const choices=list.slice(page*size,(page+1)*size).map(id=>{
   const q=i04.choiceQuote(game,kind,id,Date.now()),rule=locked[kind==='gear'?'gear':'items'][id];
   return line(rows.get(id).name,'Lv '+rule.commander+' · '+fmt(rule.silver)+' Bạc · '+(q.code||'Đủ điều kiện'),button('choice',id,'Nhận',!!battle||!q.ok));
  }).join('');
  const craft=locked.recipes.flatMap(rule=>game.items.filter(x=>x.base===rule.inputGear).map(x=>({rule,x}))).slice(0,12).map(({rule,x})=>{
   const q=i04.recipeQuote(game,x.uid,rule.id);
   return line(rows.get(rule.outputGear).name,(q.materials||rule.materials).map(m=>(rows.get(m.id)?.name||m.id)+' ×'+m.quantity).join(' · ')+' · '+fmt(q.silver||rule.silver)+' Bạc',button('craft',rule.id,'Ghép',!!battle||!q.ok,String(x.uid)));
  }).join('');
  const salvage=locked.salvage.filter(x=>game.nlItemsV1.stacks[x.id]>0).map(x=>line(rows.get(x.id).name,'Thu hồi 950 Bạc, không giả định nội dung rương',button('salvage',x.id,'Thu hồi',!!battle))).join('');
  const materials=['mobile-vng-item-mat_26','mobile-vng-item-mat_27','mobile-vng-item-mat_28','mobile-vng-resource-res_62'].filter(id=>game.nlItemsV1.stacks[id]>0).map(id=>line(rows.get(id).name,'Chuyển 1 vào nguyên liệu vũ khí đặc biệt',button('material',id,'Chuyển',!!battle||!i04.contextualQuote(game,id).ok))).join('');
  const meritId='mobile-vng-resource-res_3',meritHave=game.nlItemsV1.stacks[meritId]||0;
  const merit=meritHave>0?line('Chiến Công','Chuyển 1 vào số dư Chiến Công hiện có',button('merit',meritId,'Chuyển',!!battle||!i04.meritQuote(game).ok)):'';
  return '<section class="panel" data-i04-merchant="1"><h3>Thương thành · Đổi bằng Bạc</h3><p class="tiny">Điều kiện thắng trận, không trừ Chiến Công. Trang bị: 10 thắng/ngày, 1/tuần. Vật phẩm: 3 thắng/ngày, 3/ngày. SIMULATED.</p><div>'+button('kind','gear','Trang bị')+button('kind','item','Vật phẩm')+'</div><input data-i04-query value="'+esc(query)+'" placeholder="Tên hoặc ID"><div>'+choices+'</div><div>'+button('page','prev','◀',page===0)+' '+(page+1)+'/'+pages+' '+button('page','next','▶',page+1>=pages)+'</div></section>'+
   '<section class="panel" data-i04-crafting="1"><h3>Ghép và sử dụng nguyên liệu</h3>'+(craft||'<p>Chưa sở hữu trang bị nguồn phù hợp.</p>')+salvage+materials+merit+'</section>';
 }
 const previous=renderEquipment;renderEquipment=function(){return previous.apply(this,arguments)+panel();};
 document.addEventListener('click',ev=>{
  const el=ev.target.closest?.('[data-i04-action]');if(!el||el.disabled||!el.closest('[data-i04-merchant],[data-i04-crafting]'))return;
  ev.preventDefault();ev.stopPropagation();const a=el.dataset.i04Action,id=el.dataset.i04Id;
  if(a==='kind'){if(id!=='gear'&&id!=='item')return;kind=id;page=0;render();return;}
  if(a==='page'){page+=id==='next'?1:-1;render();return;}
  if(battle)return;
  const nonce=nlItemHydrate().actionNonce+1,receipt='nli:ui:'+nonce;
  const result=a==='choice'?i04.choice(game,kind,id,receipt,Date.now()):a==='craft'?i04.craft(game,el.dataset.i04Uid,id,receipt):a==='salvage'?i04.salvageBox(game,id,receipt):a==='material'?i04.transferMaterial(game,id,1,receipt):a==='merit'&&id==='mobile-vng-resource-res_3'?i04.transferMerit(game,1,receipt):{ok:false,code:'I04_ACTION'};
  nlItemApply(result,{actionNonce:nonce});
 },true);
 document.addEventListener('change',ev=>{if(ev.target.matches?.('[data-i04-query]')&&ev.target.closest('[data-i04-merchant]')){query=String(ev.target.value||'').trim().toLocaleLowerCase('vi');page=0;render();}},true);
 if(window.__P2_ENABLE_QA__)window.__NL_I04_QA__=i04;
})();
