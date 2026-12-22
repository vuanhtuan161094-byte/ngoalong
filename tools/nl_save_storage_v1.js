// === NL-R10 SAVE STORAGE V1 ===
// Original synchronous LZ77 block codec, UTF-8 + CRC32; no dependency or CDN.
// Only persistence representation changes. Save schema and P2 reports do not.
const NL_SAVE_CODEC=(()=>{
 const LIMIT=64*1024*1024,WINDOW=1024*1024,HASH_SIZE=1<<18;
 const encoder=new TextEncoder(),decoder=new TextDecoder('utf-8',{fatal:true});
 const table=new Uint32Array(256);
 for(let i=0;i<256;i++){let c=i;for(let j=0;j<8;j++)c=(c&1)?(0xedb88320^(c>>>1)):(c>>>1);table[i]=c>>>0;}
 const crc=a=>{let c=0xffffffff;for(let i=0;i<a.length;i++)c=table[(c^a[i])&255]^(c>>>8);return (c^0xffffffff)>>>0;};
 const b64=a=>{let s='';for(let i=0;i<a.length;i+=24576)s+=btoa(String.fromCharCode.apply(null,a.subarray(i,i+24576)));return s;};
 const from64=s=>{if(typeof s!=='string'||s.length>Math.ceil((LIMIT+LIMIT/8+64)/3)*4)throw Error('Invalid replay payload length');const b=atob(s),a=new Uint8Array(b.length);for(let i=0;i<b.length;i++)a[i]=b.charCodeAt(i);return a;};
 function encode(text){
  const a=encoder.encode(text),n=a.length;if(n>LIMIT)throw Error('Replay archive exceeds codec bound');
  const out=new Uint8Array(n+Math.ceil(n/8)+64),last=new Int32Array(HASH_SIZE);last.fill(-1);
  let i=0,anchor=0,o=0;
  const hash=p=>(Math.imul(a[p]|a[p+1]<<8|a[p+2]<<16|a[p+3]<<24,0x9e3779b1)>>>14)&(HASH_SIZE-1);
  const ext=v=>{while(v>=255){out[o++]=255;v-=255;}out[o++]=v;};
  const literal=(p,len)=>{out.set(a.subarray(p,p+len),o);o+=len;};
  while(i+4<=n){
   const h=hash(i),p=last[h];last[h]=i;
   if(p<0||i-p>WINDOW||a[p]!==a[i]||a[p+1]!==a[i+1]||a[p+2]!==a[i+2]||a[p+3]!==a[i+3]){i++;continue;}
   let len=4;while(i+len<n&&a[p+len]===a[i+len])len++;
   const l=i-anchor,m=len-4,d=i-p;
   out[o++]=(Math.min(l,15)<<4)|Math.min(m,15);
   if(l>=15)ext(l-15);literal(anchor,l);
   out[o++]=d&255;out[o++]=(d>>>8)&255;out[o++]=(d>>>16)&255;
   if(m>=15)ext(m-15);
   i+=len;anchor=i;
   if(i-2>=0&&i+2<=n)last[hash(i-2)]=i-2;
   if(i-1>=0&&i+3<=n)last[hash(i-1)]=i-1;
  }
  const l=n-anchor;out[o++]=Math.min(l,15)<<4;if(l>=15)ext(l-15);literal(anchor,l);
  if(o>out.length)throw Error('Replay codec output overflow');
  return {format:'nl-lz1',bytes:n,crc32:crc(a),payload:b64(out.subarray(0,o))};
 }
 function decode(record){
  if(!record||record.format!=='nl-lz1'||!Number.isSafeInteger(record.bytes)||record.bytes<0||record.bytes>LIMIT||!Number.isInteger(record.crc32)||record.crc32<0||record.crc32>0xffffffff)throw Error('Invalid replay codec header');
  const a=from64(record.payload),out=new Uint8Array(record.bytes);let i=0,o=0;
  const ext=base=>{let v=base;if(base===15){let b;do{if(i>=a.length)throw Error('Truncated replay length');b=a[i++];v+=b;if(v>LIMIT)throw Error('Replay length overflow');}while(b===255);}return v;};
  let ended=false;
  while(i<a.length){const token=a[i++],l=ext(token>>>4);
   if(i+l>a.length||o+l>out.length)throw Error('Invalid replay literals');out.set(a.subarray(i,i+l),o);i+=l;o+=l;
   if(i===a.length){if((token&15)!==0)throw Error('Invalid replay terminator');ended=true;break;}
   if(i+3>a.length)throw Error('Truncated replay distance');const d=a[i]|a[i+1]<<8|a[i+2]<<16;i+=3;
   const m=ext(token&15)+4;if(d<1||d>WINDOW||d>o||o+m>out.length)throw Error('Invalid replay match');
   for(let j=0;j<m;j++)out[o+j]=out[o+j-d];o+=m;
  }
  if(!ended||o!==out.length||crc(out)!==record.crc32)throw Error('Replay checksum mismatch');
  return decoder.decode(out);
 }
 return Object.freeze({encode,decode});
})();
let nlSaveReplayCache=null,nlSaveReadBlocked=false,nlSaveBlockedRaw=null,nlSaveImportPending=false;
const NL_SAVE_REPLAY_THRESHOLD=1024*1024;
function nlSaveCompactReports(record,reports){
 const text=JSON.stringify(reports);
 if(text.length<NL_SAVE_REPLAY_THRESHOLD){nlSaveReplayCache=null;return null;}
 let packed=nlSaveReplayCache?.text===text?nlSaveReplayCache.packed:null;
 if(!packed){packed=NL_SAVE_CODEC.encode(text);nlSaveReplayCache={text,packed};}
 // Keep outer Save v5 fields visible to old tooling. This versioned envelope
 // is decoded before any native replay/hydration code sees battleReports.
 const result={...record,battleReportsEncoding:'nl-lz1',battleReports:packed};
 delete result.battleReportKeyTable;return result;
}
// Validate before hydration or any copy into a live dictionary. JSON.parse alone
// accepts inherited-property names, excessive nesting and overflowing numbers.
function nlParseSave(raw){
 const root=JSON.parse(raw);
 function inspect(value,depth){
  if(depth>96)throw Error('Cấu trúc Save quá sâu.');
  if(typeof value==='number'&&!Number.isFinite(value))throw Error('Số trong Save không hợp lệ.');
  if(value===null||typeof value!=='object')return;
  for(const key of Object.keys(value)){
   if(key==='__proto__'||key==='constructor'||key==='prototype')throw Error('Khóa không hợp lệ trong Save.');
   inspect(value[key],depth+1);
  }
 }
 inspect(root,0);
 return root;
}
function nlSaveDecodeCompact(record){
 const reports=nlParseSave(NL_SAVE_CODEC.decode(record.battleReports));
 if(!Array.isArray(reports))throw Error('Invalid replay archive');
 record.battleReports=reports;delete record.battleReportsEncoding;delete record.battleReportKeyTable;return record;
}
function nlSaveWarning(message){
 if(!document.body)return;
 let node=document.getElementById('nl-save-storage-warning');
 if(!message){node?.remove();return;}
 if(!node){node=document.createElement('div');node.id='nl-save-storage-warning';node.setAttribute('role','alert');node.style.cssText='position:fixed;left:12px;right:12px;top:4px;z-index:2147483646;padding:8px 12px;background:#651f24;color:#fff4db;border:1px solid #e3b475;border-radius:5px;font:14px system-ui;pointer-events:none';document.body.appendChild(node);}
 node.textContent=message;
}
function nlSavePersist(record){
 if(nlSaveImportPending)return true; // hydration is staged, never overwrites old raw
 if(nlSaveReadBlocked){nlSaveWarning('Save đang được bảo vệ do lỗi đọc. Xuất bản lưu gốc hoặc nhập bản lưu hợp lệ.');return false;}
 try{const raw=JSON.stringify(nlLeanSaveRecord(record));localStorage.setItem(STORAGE,raw);nlSaveWarning('');return true;}
 catch(error){nlSaveWarning('Chưa lưu được tiến độ ('+(error?.name||'StorageError')+'). Bản lưu trước vẫn được giữ. Hãy Xuất save trước khi thoát.');return false;}
}
function nlSaveBlock(raw){nlSaveReadBlocked=true;nlSaveBlockedRaw=raw??null;nlSaveWarning('Save đang được bảo vệ do lỗi đọc. Xuất bản lưu gốc hoặc nhập bản lưu hợp lệ.');}

/* NL-R10.1: only the current session's last battle keeps its live replay.
 * Persistent Save v5 contains at most ten bounded, read-only summaries.
 * No change to combat events, settlement, rewards, hero XP or RNG. */
const NL_LEAN_REPORT_LIMIT=10;
function nlLeanScalar(v){return typeof v==='string'?v.slice(0,128):typeof v==='boolean'||v===null||Number.isFinite(v)?v:undefined;}
function nlLeanFields(value,keys){
 const out={};if(!value||typeof value!=='object')return out;
 for(const key of keys){const v=nlLeanScalar(value[key]);if(v!==undefined)out[key]=v;}
 return out;
}
function nlLeanRows(value,keys){return Array.isArray(value)?value.slice(0,9).map(row=>nlLeanFields(row,keys)):[];}
function nlLeanReport(r){
 if(!r||typeof r!=='object'||Array.isArray(r))return null;
 const out={summaryVersion:1,...nlLeanFields(r,['id','created','stage','mode','won','formation','seed','cost','loot','turns','rounds','p3PresetId','xp','enemyDefeated','enemyCount'])};
 out.rewards=Object.fromEntries(Object.entries(r.rewards||{}).filter(([k,v])=>typeof v==='number'&&Number.isFinite(v)).slice(0,24).map(([k,v])=>[k.slice(0,48),v]));
 const lossKeys=['id','heroId','name','initial','casualties','remaining','lost','wounded','killed','retreated','before','after','provenance'];
 out.troopLosses=r.troopLosses===null?null:nlLeanRows(r.troopLosses,lossKeys);
 if(Array.isArray(r.cltqTroopReceipt))out.cltqTroopReceipt=nlLeanRows(r.cltqTroopReceipt,lossKeys);
 if(r.cltqOutcome)out.cltqOutcome=nlLeanFields(r.cltqOutcome,['kind','targetId','won','title','receiptId','p4Stage','firstClear','terrain']);
 if(r.nlContentC)out.nlContentC=nlLeanFields(r.nlContentC,['id','kind','title','floor','stage','xp']);
 if(Array.isArray(r.final?.e)){out.enemyCount=r.final.e.length;out.enemyDefeated=r.final.e.filter(u=>u.hp<=0).length;}
 if(Array.isArray(r.opening?.p)&&Array.isArray(r.events)){
  const units=r.opening.p.slice(0,9),stats=new Map(units.map(u=>[u.slot,{...nlLeanFields(u,['id','name','slot']),damage:0,healing:0}]));
  for(const event of r.events){
   const team=event.actorTeam??event.attacker?.team,slot=event.actorSlot??event.attacker?.slot;
   const actor=team==='p'?stats.get(slot):null;if(!actor)continue;
   for(const hit of event.hits||[]){
    const target=hit.team??hit.target?.team,amount=hit.amount;
    if(!Number.isFinite(amount)||amount<=0)continue;
    if(hit.heal||hit.kind==='heal'){if(target==='p')actor.healing+=amount;}
    else if(target==='e')actor.damage+=amount;
   }
  }
  out.heroStats=[...stats.values()];
 }else out.heroStats=nlLeanRows(r.heroStats,['id','name','slot','damage','healing']);
 return out;
}
function nlLeanReportList(reports){return Array.isArray(reports)?reports.slice(0,NL_LEAN_REPORT_LIMIT).map(nlLeanReport).filter(Boolean):[];}
function nlLeanSaveRecord(record){
 if(!record||typeof record!=='object')return record;
 const result={...record,battleReports:nlLeanReportList(record.battleReports)};
 delete result.battleReportsEncoding;delete result.battleReportKeyTable;return result;
}
function nlLeanRenderReports(){
 const rows=Array.isArray(game.battleReports)?game.battleReports.slice(0,NL_LEAN_REPORT_LIMIT):[];
 const cards=rows.map((raw,i)=>{
  const r=nlLeanReport(raw);if(!r)return '';
  const title=r.nlContentC?.title||r.cltqOutcome?.title||(r.mode==='campaign'?STAGES[r.stage-1]?.[0]:r.mode==='tower'?'Tháp tầng '+r.stage:r.mode==='arena'?'Lôi Đài NPC':'Giao tranh');
  const losses=r.troopLosses||r.cltqTroopReceipt||[],sum=k=>losses.reduce((s,u)=>s+(Number(u[k])||0),0);
  const initial=sum('initial'),remaining=sum('remaining'),casualties=losses.reduce((s,u)=>s+(Number(u.casualties??u.lost)||0),0);
  const summary=losses.length?'Quân: '+fmt(initial)+' → '+fmt(remaining)+' · Tổn thất '+fmt(casualties):'';
  const enemies=Number.isFinite(r.enemyCount)?'Địch hạ '+fmt(r.enemyDefeated||0)+'/'+fmt(r.enemyCount):'';
  const perHero=(r.heroStats||[]).map(u=>'<div class="line"><span>'+esc(u.name||u.id||'Võ tướng')+'</span><b>'+fmt(u.damage||0)+' ST'+(u.healing?' · '+fmt(u.healing)+' hồi':'')+'</b></div>').join('');
  const reward=Object.keys(r.rewards||{}).length?earnedText(r.rewards):'Không có thưởng tài nguyên ghi nhận';
  const loot=r.loot?' · '+esc(EQUIPMENT[r.loot]?.name||r.loot):'';
  const replay=Array.isArray(raw.events)&&raw.opening?'<button class="gold-button" data-watch-replay="'+i+'">▶ Xem trận vừa đánh</button>':'';
  return '<div class="panel feature-card" data-nl-lean-report="'+i+'"><h3>'+(r.won?'🏆 Chiến thắng':'🛡️ Thất bại')+' · '+esc(title||'Giao tranh')+'</h3><p>'+esc(Number.isFinite(r.created)?new Date(r.created).toLocaleString('vi-VN'):'')+' · '+fmt(r.rounds||0)+' lượt · '+fmt(r.turns||0)+' hành động</p><p>'+esc([summary,enemies].filter(Boolean).join(' · '))+'</p><p>'+esc(reward)+loot+'</p>'+(perHero?'<details><summary>Thống kê võ tướng</summary>'+perHero+'</details>':'')+'<div class="feature-footer"><span class="tiny">Tóm tắt</span>'+replay+'</div></div>';
 }).join('');
 return head('Chiến báo','Quân Sử · Kết quả trận đấu','Chỉ giữ 10 kết quả gần nhất; xem lại diễn biến trận vừa đánh trong phiên hiện tại.', '<span class="pill">'+rows.length+'/10 chiến báo</span>')+'<div class="feature-grid">'+(cards||'<div class="panel mini-box"><h3>Chưa có chiến báo</h3><button class="gold-button" data-tab="campaign">Đi chinh phạt</button></div>')+'</div>';
}

// === END NL-R10 SAVE STORAGE V1 ===
