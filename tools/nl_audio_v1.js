// === NL-AUDIO-V1: original browser-synthesized cues and optional ambient motif ===
(()=>{
'use strict';
const KEY='muu_dinh_tam_quoc_audio_v1';
const sourceAudio=__NL_SOURCE_AUDIO__, activeAudio=new Set();
let sourceMusic=null,sourceMusicId='',sourcePlays=0;
function sourcePlay(kind){
 if(!sourceAudio[kind]||settings.muted||settings.effects<=0)return false;
 try{const a=new Audio(sourceAudio[kind]);a.volume=settings.effects;activeAudio.add(a);const cleanup=()=>activeAudio.delete(a);a.addEventListener('ended',cleanup,{once:true});a.addEventListener('error',cleanup,{once:true});sourcePlays++;a.play().catch(cleanup);return true;}catch{return false;}
}
const number=(v,fallback)=>Number.isFinite(v)?Math.min(1,Math.max(0,v)):fallback;
function read(){
 try{const raw=JSON.parse(localStorage.getItem(KEY)||'null');if(raw&&typeof raw==='object')return {
  muted:raw.muted===true,music:raw.music===true,effects:number(raw.effects,.18),musicVolume:number(raw.musicVolume,.08)
 };}catch{}
 return {muted:false,music:false,effects:.18,musicVolume:.08};
}
let settings=read(),context=null,master=null,effectsBus=null,musicBus=null,musicTimer=0,musicIndex=0,lastEffectAt=-Infinity,pendingImpact=null;
function persist(){try{localStorage.setItem(KEY,JSON.stringify(settings));}catch{}}
function ensure(){
 if(context)return true;
 const Ctor=window.AudioContext||window.webkitAudioContext;if(!Ctor)return false;
 try{context=new Ctor();master=context.createGain();effectsBus=context.createGain();musicBus=context.createGain();
  effectsBus.connect(master);musicBus.connect(master);master.connect(context.destination);sync();
 }catch{context=null;master=null;effectsBus=null;musicBus=null;return false;}
 try{const resumed=context.resume();resumed?.catch?.(()=>{});}catch{}
 return true;
}
function sync(){
 if(master)master.gain.value=settings.muted?0:1;
 if(effectsBus)effectsBus.gain.value=settings.effects;
 if(musicBus)musicBus.gain.value=settings.musicVolume;
 for(const a of activeAudio){a.volume=settings.muted?0:settings.effects;if(settings.muted)a.pause();}
 if(sourceMusic)sourceMusic.volume=settings.musicVolume;
 if(settings.music&&!settings.muted)startMusic();else stopMusic();
}
function tone(freq,at,duration,amp,bus,wave='sine',endFreq=0){
 if(!context||!bus||settings.muted)return;
 try{
  const osc=context.createOscillator(),env=context.createGain();osc.type=wave;
  osc.frequency.setValueAtTime(freq,at);if(endFreq>0)osc.frequency.exponentialRampToValueAtTime(endFreq,at+duration);
  env.gain.setValueAtTime(.0001,at);env.gain.exponentialRampToValueAtTime(Math.max(.0002,amp),at+.018);
  env.gain.exponentialRampToValueAtTime(.0001,at+duration);
  osc.connect(env);env.connect(bus);osc.start(at);osc.stop(at+duration+.025);
 }catch{}
}
const CUES={
 click:[{f:659,d:.055,a:.11,w:'sine'}],
 preview:[{f:392,d:.24,a:.22,w:'triangle'},{f:523,d:.3,a:.18,w:'sine',delay:.12},{f:784,d:.38,a:.12,w:'sine',delay:.25}],
 strike:[{f:196,d:.09,a:.17,w:'triangle',end:115},{f:392,d:.07,a:.06,w:'sine',delay:.025,end:290}],
 ranged:[{f:950,d:.075,a:.07,w:'triangle',end:360},{f:270,d:.065,a:.08,w:'sine',delay:.025,end:155}],
 skill:[{f:220,d:.12,a:.10,w:'triangle',end:440},{f:330,d:.19,a:.12,w:'sine',delay:.04,end:165}],
 magic:[{f:392,d:.20,a:.08,w:'sine',end:660},{f:587,d:.21,a:.07,w:'triangle',delay:.045,end:330}],
 drum:[{f:92,d:.19,a:.32,w:'sine',end:48},{f:180,d:.08,a:.10,w:'triangle',end:85,delay:.075},{f:85,d:.14,a:.23,w:'sine',end:42,delay:.14}],
 shield:[{f:720,d:.16,a:.10,w:'triangle',end:460},{f:1120,d:.09,a:.065,w:'sine',delay:.015,end:840}],
 heal:[{f:523,d:.16,a:.12,w:'sine'},{f:659,d:.2,a:.1,w:'sine',delay:.09}],
 victory:[{f:392,d:.4,a:.18,w:'triangle'},{f:494,d:.45,a:.16,w:'sine',delay:.12},{f:587,d:.5,a:.16,w:'sine',delay:.24},{f:784,d:.7,a:.13,w:'sine',delay:.38}],
 defeat:[{f:392,d:.35,a:.16,w:'triangle',end:350},{f:330,d:.42,a:.15,w:'sine',delay:.16,end:294},{f:262,d:.55,a:.13,w:'sine',delay:.36,end:220}]
};
function play(kind='click'){
 if(settings.muted||settings.effects<=0||!ensure())return false;
 if(sourcePlay(kind))return true;
 try{const fallback=/^hit\d+$/.test(kind)?'strike':({melee:'strike',ranged:'ranged',skill:'skill',magic:'magic'})[kind]||kind;
 const now=context.currentTime+.012,notes=CUES[kind]||CUES[fallback]||CUES.click;
  for(const n of notes)tone(n.f,now+(n.delay||0),n.d,n.a,effectsBus,n.w,n.end||0);
  return true;
 }catch{return false;}
}
const SCALE=[293.66,349.23,392,440,523.25,587.33,698.46,783.99];
const MELODY=[0,2,3,5,4,2,1,3,5,6,4,2,0,1,3,4,2,5,3,1];
function musicStep(){
 musicTimer=0;if(!settings.music||settings.muted||!ensure())return;
 const now=context.currentTime+.035,index=musicIndex++%MELODY.length,note=SCALE[MELODY[index]];
 tone(note,now,1.05,.19,musicBus,'triangle');tone(note*2,now,.34,.055,musicBus,'sine');
 if(index%5===0)tone(SCALE[(MELODY[index]+3)%SCALE.length]/2,now,.9,.11,musicBus,'sine');
 musicTimer=window.setTimeout(musicStep,1250);
}
function startMusic(){
 if(!settings.music||settings.muted||!ensure())return;
 const id=battle&&!battle.finished?'battleMusic':({world:'worldMusic',campaign:'campaignMusic',tower:'towerMusic',arena:'arenaMusic'}[tab]||'cityMusic');
 if(sourceAudio[id]){
  if(sourceMusicId!==id){sourceMusic?.pause();sourceMusic=new Audio(sourceAudio[id]);sourceMusic.loop=true;sourceMusicId=id;}
  sourceMusic.volume=settings.musicVolume;
  if(sourceMusic.paused)sourceMusic.play().catch(()=>{});
  return;
 }
 if(!musicTimer)musicStep();
}
function stopMusic(){if(musicTimer){clearTimeout(musicTimer);musicTimer=0;}sourceMusic?.pause();}
function update(changes){settings={...settings,...changes,effects:number(changes.effects,settings.effects),musicVolume:number(changes.musicVolume,settings.musicVolume)};persist();sync();return snapshot();}
function snapshot(){return {...settings};}
function panel(){
 const s=settings;
 const cueCopy=Object.keys(sourceAudio).length
  ?'Nhạc nền và hiệu ứng MatrixHan đã sẵn sàng phát offline.'
  :'Hiệu ứng và giai điệu nền được tổng hợp trực tiếp trên thiết bị.';
 return `<section class="rc-audio-settings" data-nl-audio-settings>
  <article class="rc-audio-atmosphere" aria-label="Không gian âm thanh Tam Quốc">
   <div class="rc-audio-orbit" aria-hidden="true"><svg viewBox="0 0 200 200" focusable="false"><circle cx="100" cy="100" r="78"/><circle cx="100" cy="100" r="62"/><circle cx="100" cy="100" r="41"/><path d="M100 12v40m0 96v40M12 100h40m96 0h40M38 38l28 28m68 68 28 28m0-124-28 28M66 134l-28 28"/><path d="M74 84v32l33-16z"/></svg></div>
   <div class="rc-audio-atmosphere-copy"><small>THIẾT LẬP TRẢI NGHIỆM</small><h2>Âm hưởng Tam Quốc</h2><p>${cueCopy}</p></div>
   <div class="rc-audio-source"><span class="rc-audio-source-dot"></span><span>${Object.keys(sourceAudio).length} âm thanh trong thư viện offline</span></div>
  </article>
  <section class="rc-audio-console" aria-label="Điều chỉnh âm thanh">
   <header class="rc-audio-console-head"><div><small>THIẾT LẬP TRÊN THIẾT BỊ</small><h2>Hòa âm cung đình</h2></div><span class="rc-audio-local-badge">Lưu cục bộ</span></header>
   <label class="rc-audio-switch-row"><span><b>Âm thanh hiệu ứng</b><small>Tiếng thao tác, kỹ năng và trận chiến</small></span><input type="checkbox" data-nlaudio-mute ${s.muted?'checked':''} aria-label="Tắt toàn bộ âm thanh"></label>
   <label class="rc-audio-switch-row"><span><b>Nhạc nền</b><small>Phát giai điệu theo khu vực đang mở</small></span><input type="checkbox" data-nlaudio-music ${s.music?'checked':''} aria-label="Bật nhạc nền"></label>
   <div class="rc-audio-volume-grid">
    <label class="rc-audio-volume"><span><b>Hiệu ứng</b><output data-nlaudio-effects-value>${Math.round(s.effects*100)}%</output></span><input type="range" min="0" max="100" value="${Math.round(s.effects*100)}" data-nlaudio-effects aria-label="Âm lượng hiệu ứng"></label>
    <label class="rc-audio-volume"><span><b>Nhạc nền</b><output data-nlaudio-music-value>${Math.round(s.musicVolume*100)}%</output></span><input type="range" min="0" max="100" value="${Math.round(s.musicVolume*100)}" data-nlaudio-music-volume aria-label="Âm lượng nhạc"></label>
   </div>
   <footer class="rc-audio-console-foot"><p>Các mức âm lượng được lưu riêng trên trình duyệt này, không làm thay đổi Save v5.</p><button class="rc-audio-preview" data-nlaudio-action="preview"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg><span>Nghe thử giai điệu</span></button></footer>
  </section>
 </section>`;
}
if(!NAV.some(item=>item[0]==='settings'))NAV.push(['settings','⚙️','Cài Đặt']);
const oldRender=render;
render=function(){
 if(tab!=='settings')return oldRender();
 // R4.1: settings is a genuine separate native renderer. Publish its own
 // measured phases, not a renamed or reused previous tab's sample.
 const start=performance.now();
 resetDaily();tickSafe();const stateDone=performance.now();renderResources();renderSidebar();
 const markupAt=performance.now(),html=head('Thiết lập trải nghiệm','Cài đặt','Âm thanh được lưu riêng trên thiết bị này.')+panel(),built=performance.now();
 document.dispatchEvent(new CustomEvent('nl:native-view-before',{detail:{tab:'settings'}}));
 $('view').innerHTML=html;
 const atmosphere=$('view').querySelector('.rc-audio-atmosphere');
 const scene=window.__RC_UI_ASSETS__?.scene_campaign||window.__NL_PREMIUM_SCENES__?.campaign;
 if(atmosphere&&scene)atmosphere.style.setProperty('--rc-audio-scene',`url("${scene}")`);
 const done=performance.now(),round=n=>Math.round(n*10)/10;
 const metrics={tab:'settings',sequence:(window.__NL_NATIVE_RENDER_PERF__?.sequence||0)+1,totalMs:round(done-start),stateMs:round(stateDone-start),chromeMs:round(markupAt-stateDone),markupMs:round(built-markupAt),mountMs:round(done-built)};
 if(window.__P2_ENABLE_QA__)window.__NL_NATIVE_RENDER_PERF__=metrics;
 document.dispatchEvent(new CustomEvent('nl:native-view-rendered',{detail:metrics}));
};
document.addEventListener('change',ev=>{
 const t=ev.target;if(t.matches?.('[data-nlaudio-mute]'))update({muted:t.checked});
 else if(t.matches?.('[data-nlaudio-music]'))update({music:t.checked});
});
document.addEventListener('input',ev=>{
 const t=ev.target;
 if(t.matches?.('[data-nlaudio-effects]')){const value=Number(t.value)/100;update({effects:value});const out=document.querySelector('[data-nlaudio-effects-value]');if(out)out.textContent=Math.round(value*100)+'%';}
 else if(t.matches?.('[data-nlaudio-music-volume]')){const value=Number(t.value)/100;update({musicVolume:value});const out=document.querySelector('[data-nlaudio-music-value]');if(out)out.textContent=Math.round(value*100)+'%';}
});
document.addEventListener('click',ev=>{
 const audioAction=ev.target.closest?.('[data-nlaudio-action]');
 if(audioAction){if(audioAction.dataset.nlaudioAction==='preview')play('preview');return;}
 const target=ev.target.closest?.('button,[data-tab],[data-focus-building],[data-stage],[data-battle],[data-recruit],[data-formation]');
 if(!target)return;
 const tag=String([target.dataset?.action,target.dataset?.nliAction,target.dataset?.nlaAction,target.textContent].join(' ')).toLowerCase();
 const cue=target.matches('[data-focus-building]')?'building':target.matches('[data-tab]')?'switch':target.matches('[data-battle]')?'start':/chiêu mộ|recruit/.test(tag)?'recruit':/nâng cấp|upgrade/.test(tag)?'upgrade':/nghiên cứu|research/.test(tag)?'research':/trang bị|equip/.test(tag)?'equip':/nhận thưởng|reward/.test(tag)?'reward':'click';
 play(cue);if(settings.music&&!settings.muted&&target.matches('[data-tab]'))setTimeout(startMusic,0);
});
const oldPerform=p2Perform;
p2Perform=function(actor){
 const current=battle,count=current?.events?.length||0;oldPerform(actor);if(settings.music&&!settings.muted)startMusic();
 if(!current||current!==battle||current.replay)return;
 const event=current.events?.[count];if(event&&current.current){
 const t=String(actor?.troop||actor?.type||''),k=String(event.kind||''),hits=event.hits||[];
 const hasDamage=hits.some(h=>!h.heal&&h.kind!=='heal'&&Number(h.amount)>0),hasHeal=hits.some(h=>h.heal||h.kind==='heal');
 const cue=event.mode==='drum'||event.mode==='dancer'?'drum':hasHeal&&!hasDamage?'heal':
  /magic|spell/i.test(k)||t==='strategist'?'magic':event.skill?'skill':t==='archer'?'ranged':'melee';
 // Synchronous skip/auto-resolution must not create a storm of sounds.
 const now=performance.now();if(now-lastEffectAt>=75){play(cue);lastEffectAt=now;}
 const damage=hits.filter(h=>!h.heal&&h.kind!=='heal'&&Number(h.amount)>0);
 const hitId=damage.some(h=>h.crit)?7:t==='cavalry'?5:t==='archer'?3:/magic|spell/i.test(k)?9:1;
 pendingImpact={owner:current,cur:current.current,cue:hits.some(h=>h.nlEffectBlock)?'shield':damage.length?'hit'+hitId:null};
 }
};
// R5.1 remaps draw time into the same native 430ms contact phase. Play
// impact once when the visible contact occurs, not in the resolver.
const audioScene=drawScene;
drawScene=function(now){
 const result=audioScene.apply(this,arguments),p=pendingImpact;
 if(p&&(!battle||p.owner!==battle||p.cur!==battle.current)){pendingImpact=null;return result;}
 const finale=!!window.__NL_BATTLE_FINAL_PRESENTING__?.();
 if(p&&now>=p.cur.time&&((now-p.cur.time)*(finale?1:(battle.speed||1))>=430||(battle.finished&&!finale))){
   pendingImpact=null;if(p.cue&&(!battle.finished||finale))play(p.cue);
 }
 return result;
};
const oldFinish=finishBattle;
finishBattle=function(){
 const active=!!battle&&!battle.finished&&!battle.replay;oldFinish();
 if(active&&battle?.finished){
  const owner=battle,announce=()=>{if(battle!==owner)return;play(owner.won?'victory':'defeat');if(settings.music&&!settings.muted)startMusic();};
  if(!window.__NL_DEFER_RESULT_AUDIO__?.(owner,announce))announce();
 }
};
if(window.__P2_ENABLE_QA__){
 if(window.__P2_QA__){window.__P2_QA__.perform=p2Perform;window.__P2_QA__.finishBattle=finishBattle;}
 window.__NL_AUDIO_QA__=Object.freeze({settings:snapshot,update,play,available:()=>!!(window.AudioContext||window.webkitAudioContext),contextState:()=>context?.state||'not-created',sourceCount:()=>Object.keys(sourceAudio).length,sourcePlays:()=>sourcePlays});
}
})();
// === end NL-AUDIO-V1 ===
