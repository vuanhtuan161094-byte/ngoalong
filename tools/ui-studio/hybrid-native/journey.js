/* One Studio entry, actual R2 source, isolated native engine.
   Prototype projections never compute prices, combat, equipment or Save. */
(()=>{
"use strict";
if(!new URLSearchParams(location.search).has("journey"))return;
const host=document.getElementById("professional-lab");
host.dataset.journey="1";
const e=NLUI.escape;
const $=s=>host.querySelector(s), wait=ms=>new Promise(r=>setTimeout(r,ms));
const icon=NLUI.icon;
const navs=[["city","Thành trì","palace"],["heroes","Võ tướng","hero"],["equipment","Trang bị","equipment"],["battle","Chiến đấu","formation"]];
host.innerHTML='<div class="jy-studio"><header class="jy-studiohead"><div><h1>NGOẠ LONG · Golden Screens</h1><small>Screen-first / native R2 / phiên chơi cô lập · chưa phải bản phát hành</small></div><div class="jy-native-tools"><label><input id="jy-sound" type="checkbox"> Âm thanh mẫu</label><button id="jy-return">Về prototype</button><button id="jy-open-native">Mở engine gốc</button><a href="index.html">Thư viện component ↗</a></div></header><div class="jy-view"><div class="jy-stage"><iframe class="jy-native" data-active="false" title="Phiên native R2 cô lập" src="../../../retained-r2/web/journey.html"></iframe><div class="jy-shell"><header class="jy-top"><h2 id="jy-title">Thành trì</h2><div class="jy-res" id="jy-resource"></div></header><main class="jy-main" id="jy-content"><p>Đang nạp engine R2…</p></main><nav class="jy-bottom" aria-label="Hành trình chơi">'+navs.map(([id,n,i])=>'<button data-jy-route="'+id+'">'+icon(i)+e(n)+'</button>').join("")+'</nav></div></div></div><footer class="jy-status"><span id="jy-status" role="status">Đang xác minh native</span><span>1280 × 720 · Artwork gốc · chữ động · không chỉnh luật chơi</span></footer></div>';
let route="city",selectedBuilding=null,heroFocus=null,shop=false,nativeMode=false;
const ui=NLUI.mount(host,$(".jy-stage"),$(".jy-view"));
host.querySelector("#jy-sound").addEventListener("change",e=>ui.setSound(e.target.checked));
window.__JY_UI_RECEIPT__=()=>ui.receipt();
const frame=$(".jy-native");
const doc=()=>frame.contentDocument, win=()=>frame.contentWindow;
const q=()=>win().__P2_QA__;
const g=()=>q().getGame();
const n=s=>doc().querySelector(s);
const visible=x=>!!x&&x.getBoundingClientRect().width>0&&x.getBoundingClientRect().height>0&&win().getComputedStyle(x).display!=="none"&&win().getComputedStyle(x).visibility!=="hidden";
const all=s=>[...doc().querySelectorAll(s)];
const pick=s=>all(s).find(visible)||n(s);
const text=x=>x?.innerText?.trim()||x?.textContent?.trim()||"";
const src=x=>x?.currentSrc||x?.src||"";
async function until(fn,label){let end=Date.now()+30000;while(Date.now()<end){try{let r=fn();if(r)return r}catch(_){}await wait(80)}throw Error("Không tìm thấy native: "+label)}
function status(s){$("#jy-status").textContent=s}
function showNative(on){nativeMode=on;frame.dataset.active=String(on);$(".jy-shell").dataset.native=String(on);$("#jy-return").disabled=!on;$("#jy-open-native").disabled=on;if(on)ui.handoff({route,hero:heroFocus,building:selectedBuilding,item:window.__JY_GEAR__?.selected||null,shop});else ui.handoff(null)}
showNative(false);
function refreshHeader(){let s=g(),wallet=all("#resources .res").map(r=>[text(r.querySelector("span")),text(r.querySelector("b"))]).filter(a=>a[0]&&a[1]);if(!wallet.length)wallet=[["Bạc",s.silver],["Lương",s.grain],["Sắt",s.iron]];$("#jy-resource").innerHTML=wallet.map(([k,v])=>'<span>'+e(k)+'<b>'+e(Number.isFinite(v)?v.toLocaleString("vi-VN"):v)+'</b></span>').join("");$("#jy-title").textContent=navs.find(a=>a[0]===route)[1];host.querySelectorAll("[data-jy-route]").forEach(b=>b.setAttribute("aria-current",b.dataset.jyRoute===route?"page":"false"))}
function clickNative(sel){const b=pick(sel);if(!b||b.disabled)throw Error("Native chưa mở thao tác: "+sel);b.click();return b}
async function goNative(tab){if(q().debugBattle()&&!q().debugBattle().finished)throw Error("Đang chiến đấu; hoàn tất trận trên engine gốc trước.");const selector='.nav[data-tab="'+tab+'"]';const b=pick(selector);if(!b)throw Error("Không có route "+tab);b.click();await wait(200)}
function stats(rows){return rows.map(([k,v])=>'<div class="jy-statline"><span>'+e(k)+'</span><b>'+e(v)+'</b></div>').join("")}
function images(x,cls=""){return x?'<img class="'+cls+'" src="'+e(x)+'" alt="">':""}
function city(){
 const scene=n(".city-visual[data-e04-modular-city='1']");if(!scene)throw Error("native city unavailable");
 const b=scene.getBoundingClientRect(),scale=Math.min(b.width/1672,b.height/941),w=1672*scale,h=941*scale,x=b.x+(b.width-w)/2,y=b.y+(b.height-h)/2;
 const spots=[...scene.querySelectorAll("[data-e04-hotspot]")].map(v=>{let r=v.getBoundingClientRect();return {id:v.dataset.focusBuilding,label:v.getAttribute("aria-label")||v.title||v.dataset.focusBuilding,left:(r.x-x)/w*100,top:(r.y-y)/h*100,width:r.width/w*100,height:r.height/h*100}});
 if(spots.length!==11)throw Error("city hotspot count "+spots.length);
 const bg=win().getComputedStyle(scene).backgroundImage;if(bg==="none")throw Error("city artwork unavailable");
 let sel=spots.find(a=>a.id===selectedBuilding);
 $("#jy-content").innerHTML='<section class="jy-map" aria-label="Thành trì · artwork gốc">'+spots.map(s=>'<button data-jy-building="'+e(s.id)+'" aria-label="'+e(s.label)+'" data-ui-tip="'+e(s.label)+'" aria-pressed="'+(s.id===selectedBuilding)+'" style="left:'+s.left+'%;top:'+s.top+'%;width:'+s.width+'%;height:'+s.height+'%"></button>').join("")+'</section><section class="jy-citycontext"><div class="jy-eyebrow">Chính vụ</div><h3>'+e(sel?sel.label:"Sơn Hà Đan Thành")+'</h3><p>'+e(sel?"Xem điều kiện và thao tác chính xác trong cửa sổ công trình gốc.":"Chọn trực tiếp kiến trúc trên bản đồ.")+'</p>'+(sel?'<button class="jy-primary" data-jy-building-open>Quản lý công trình ›</button>':'')+'<div class="jy-rule"></div><button data-jy-route="heroes">Võ tướng ›</button><button data-jy-native-route="quests">Nhiệm vụ ›</button><button data-jy-native-route="tech">Khoa kỹ ›</button><button data-jy-native-route="campaign">Chinh phạt ›</button></section>';
 // Source URL is resolved by browser computed style; do not recreate/crop city art.
 $(".jy-map").style.backgroundImage=bg;window.__JY_CITY_SPOTS__=spots;
}
async function hero(){
 let root=await until(()=>pick('.nlh-root[data-premium-system="hero"]'),"hero profile");
 const picker=root.querySelector(".nlux-b03-picker"),id=root.dataset.heroId;
 if(picker&&!picker.open)picker.open=true;
 await wait(100);
 const cards=[...root.querySelectorAll(".nlh-portrait-card[data-nlh-hero]")].map(c=>({id:c.dataset.nlhHero,name:(c.getAttribute("aria-label")||text(c)).replace(/^Chọn /,""),art:src(c.querySelector("img"))}));
 if(picker)picker.open=false;
 const portrait=src(root.querySelector(".nlh-hero-art img.nlh-character"));
 const summary=root.querySelector(".nlh-hero-overview"),name=root.dataset.heroName||text(summary.querySelector(".nlh-section-head span")),power=text(summary.querySelector(".nlh-hero-power strong")),meta=text(summary.querySelector(".nlh-hero-power>span"));
 const rows=[...summary.querySelectorAll(".nlh-hero-stat")].map(c=>[text(c.querySelector("small")),text(c.querySelector("b"))]);
 const skill=text(summary.querySelector(".rc-b05-entry")),quote=text(summary.querySelector(".rc-training-quote"));
 const actions=[...summary.querySelectorAll(".nlh-hero-actions button")].map((b,i)=>({i,label:text(b),quote:b.title||b.getAttribute("aria-label")||text(b),disabled:b.disabled}));
 if(!portrait||!name||rows.length===0)throw Error("hero source incomplete");
 $("#jy-content").innerHTML='<section class="jy-heroart">'+images(portrait)+'</section><section class="jy-profile"><div class="jy-profile-identity"><div class="jy-eyebrow">Hồ sơ võ tướng</div><h3>'+e(name)+'</h3><div class="jy-eyebrow">Lực chiến</div><div class="jy-power">'+e(power)+'</div><div class="jy-hero-meta">'+e(meta)+'</div><div class="jy-rule"></div></div><div class="jy-profile-scroll"><div class="jy-rows">'+stats(rows.slice(0,3))+'</div><details class="jy-detail"><summary>Toàn bộ thuộc tính</summary><div class="jy-rows">'+stats(rows.slice(3))+'</div></details><details class="jy-detail" open><summary>Chiến pháp hiện tại</summary><p style="white-space:pre-line">'+e(skill)+'</p><button data-jy-skill>Chi tiết chiến pháp ›</button></details><p class="jy-hero-meta">'+e(quote)+'</p></div><div class="jy-actions">'+actions.map((a,i)=>'<button '+(i===0?'class="jy-primary" ':'')+'data-jy-hero-action="'+a.i+'" data-ui-tip="'+e(a.quote)+'" '+(a.disabled?"disabled":"")+'>'+e(a.label)+'</button>').join("")+'<button data-jy-route="equipment">Trang bị ›</button></div></section><div class="jy-roster">'+cards.map(c=>'<button data-jy-hero="'+e(c.id)+'" aria-pressed="'+(c.id===id)+'">'+images(c.art)+e(c.name)+'</button>').join("")+'</div>';
 heroFocus=id;window.__JY_HERO__={id,name,stats:rows.length,roster:cards.map(c=>c.id)};
}
function armory(){return all("#view .nli-panel[data-d09-armory]").find(visible)}
function activeItem(){return armory()?.querySelector('.d09-tile[data-d09-selected="1"]')?.dataset.d09Select||null}
function currentShop(){return armory()?.querySelector('[data-nli-shop="1"]')?.getAttribute("aria-pressed")==="true"}
function gear(){
 const root=armory();if(!root)throw Error("native armory unavailable");
 shop=currentShop();
 // Original native loadout is intentionally hidden by D09 CSS; read its actual seven entries without copying event handlers.
 const slots=[...root.querySelectorAll(".d09-native-loadout .nli-slot")].map(v=>({id:v.dataset.d01Slot,name:text(v)||v.getAttribute("aria-label")||"Ô trang bị",art:src(v.querySelector("img")),empty:!v.dataset.d01Uid}));
 const cards=[...root.querySelectorAll(".d09-tile[data-d09-select]")].filter(visible).map(c=>({key:c.dataset.d09Select,name:c.getAttribute("aria-label")||text(c),art:src(c.querySelector("img")),selected:c.dataset.d09Selected==="1"}));
 const selected=cards.find(c=>c.selected);
 // Exact current native detail and quote; no fabricated before/after numbers.
 const detail=root.querySelector(".d09-inspector");
 const actions=[...root.querySelectorAll("[data-nli-action]")].filter(visible).filter(b=>["buy","equip","unequip","reinforce"].includes(b.dataset.nliAction));
 const owner=root.closest("[data-nl-item-bridge]")?.querySelector("[data-nli-hero]");
 $("#jy-content").innerHTML='<div class="jy-armory"><section><div class="jy-eyebrow">Đang sử dụng</div><h3>'+e(owner?.selectedOptions?.[0]?.textContent||heroFocus||"Võ tướng")+'</h3><div class="jy-slots">'+slots.map(s=>'<div class="jy-slot" data-ui-empty="'+s.empty+'" data-slot="'+e(s.id)+'">'+images(s.art)+'<span>'+e(s.empty?s.name.replace(/\s*Trống\s*$/u,"").trim():s.name)+'</span>'+(s.empty?'<small class="jy-slot-empty">Trống</small>':'')+'</div>').join("")+'</div></section><section><div class="jy-eyebrow">Trang bị</div><h3>Kho quân nhu</h3><div class="jy-actions"><button data-jy-shop="0" aria-pressed="'+(!shop)+'">Sở hữu</button><button data-jy-shop="1" aria-pressed="'+shop+'">Cửa hàng</button></div><div class="jy-items">'+cards.map(c=>'<button data-jy-item="'+e(c.key)+'" data-ui-tip="'+e(c.name)+'" aria-pressed="'+c.selected+'">'+images(c.art)+e(c.name)+'</button>').join("")+'</div>'+(!cards.length?'<p>Không có vật phẩm trong bộ lọc hiện tại.</p>':'')+'<button data-jy-native-route="equipment">Mở lọc, trang và kho gốc ›</button></section><section class="jy-itemdetail"><div class="jy-eyebrow">Thông tin theo lựa chọn</div><h3>'+e(selected?.name||"Chọn trang bị")+'</h3>'+images(selected?.art)+'<pre>'+e(text(detail)||"Chưa có thông tin chi tiết. Mở giao diện native để xem điều kiện và so sánh.")+'</pre><button class="jy-primary" data-jy-native-route="equipment">Xem so sánh / thao tác gốc ›</button></section></div>';
 window.__JY_GEAR__={slots:slots.length,cards:cards.length,selected:selected?.key||null,shop,nativeActions:actions.length};
}
async function navigate(r){route=r;ui.setRoute(r);refreshHeader();if(r==="battle"){await goNative("campaign");showNative(true);status("Chinh phạt native: chọn ải và quan sát trận; không mô phỏng combat.");return}await goNative(r);if(r==="city"){await until(()=>n(".city-visual[data-e04-modular-city='1']"),"city map");city()}else if(r==="heroes"){await hero()}else{await until(armory,"equipment");gear()}showNative(false);refreshHeader();status("Prototype "+navs.find(a=>a[0]===route)[1]+" · native Save v"+g().version)}
async function guarded(fn){return ui.exclusive(fn,err=>{status(err.message);console.error(err)})}
host.addEventListener("click",ev=>{const b=ev.target.closest("button");if(!b||b.closest(".nl-ui-dialog"))return;guarded(async()=>{
 if(b.id==="jy-open-native"){showNative(true);status("Engine gốc · giao dịch chỉ trong phiên cô lập.");return}
 if(b.id==="jy-return"){if(q().debugBattle()&&!q().debugBattle().finished){status("Đang chiến đấu. Hoàn tất trận trước khi quay lại.");return}if(route==="equipment"&&armory()){gear();showNative(false);refreshHeader();status("Trang bị · giữ ngữ cảnh native");return}await navigate(route==="battle"?"city":route);return}
 if(b.dataset.jyRoute){await navigate(b.dataset.jyRoute);return}
 if(b.dataset.jyBuilding){selectedBuilding=b.dataset.jyBuilding;city();$(".jy-map [data-jy-building='"+CSS.escape(selectedBuilding)+"']").focus();return}
 if(b.hasAttribute("data-jy-building-open")){clickNative('[data-focus-building="'+CSS.escape(selectedBuilding)+'"]');showNative(true);status("Cửa sổ công trình native");return}
 if(b.dataset.jyHero){const root=pick('.nlh-root[data-premium-system="hero"]'),p=root.querySelector(".nlux-b03-picker");if(p)p.open=true;clickNative('.nlh-portrait-card[data-nlh-hero="'+CSS.escape(b.dataset.jyHero)+'"]');await wait(200);await hero();return}
 if(b.hasAttribute("data-jy-skill")){clickNative('.nlh-root[data-premium-system="hero"] [data-nlh-action="skillDetail"]');showNative(true);status("Chi tiết chiến pháp native");return}
 if(b.dataset.jyHeroAction!==undefined){let buttons=pick('.nlh-root[data-premium-system="hero"]').querySelectorAll(".nlh-hero-actions button"),act=buttons[+b.dataset.jyHeroAction];if(!act||act.disabled)return;
  if(act.dataset.nlhAction==="trainBatch"){const label=act.title||act.getAttribute("aria-label");if(!await ui.confirm("Huấn luyện võ tướng",label||text(act)))return;buttons=pick('.nlh-root[data-premium-system="hero"]').querySelectorAll(".nlh-hero-actions button");act=buttons[+b.dataset.jyHeroAction];if(!act||act.disabled||(act.title||act.getAttribute("aria-label"))!==label)throw Error("Báo giá native đã đổi");act.click();await wait(200);await hero();refreshHeader();ui.tone("confirm");return}
  act.click();showNative(true);status("Thao tác võ tướng gốc · không có bộ tính phí thứ hai");return}
 if(b.dataset.jyShop!==undefined){const target=b.dataset.jyShop==="1",control=armory()?.querySelector('[data-nli-shop="'+b.dataset.jyShop+'"]');if(!control||control.disabled)throw Error("Thiếu bộ lọc native");control.click();await until(()=>armory()&&currentShop()===target,"shop state");gear();return}
 if(b.dataset.jyItem){const key=b.dataset.jyItem,control=armory()?.querySelector('.d09-tile[data-d09-select="'+CSS.escape(key)+'"]');if(!control||control.disabled)throw Error("Không còn vật phẩm trong danh sách");control.click();await until(()=>activeItem()===key,"selected item "+key);gear();return}
 if(b.dataset.jyNativeRoute){if(b.dataset.jyNativeRoute!==route)await goNative(b.dataset.jyNativeRoute);else if(route==="equipment"&&activeItem()!==window.__JY_GEAR__?.selected){gear();throw Error("Lựa chọn đã đổi; hãy kiểm tra chi tiết trước khi mở native")}showNative(true);status("Giao diện native "+b.dataset.jyNativeRoute);return}
 })});
(async()=>{try{await until(()=>q()?.getGame&&g().version===5&&n(".city-visual[data-e04-modular-city='1']"),"R2 ready");await navigate("city");window.__JOURNEY_READY__=true}catch(err){$("#jy-content").innerHTML='<div class="jy-error">'+e(err.message)+'</div>';status(err.message);window.__JOURNEY_READY__=false}})();
})();
