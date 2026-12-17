<script>
"use strict";
const $=s=>document.querySelector(s);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const LS='foco.v1';
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const newSession=(tasks=[])=>({id:uid(),createdAt:Date.now(),endedAt:null,focusMin:0,tasks,notes:'',focusTask:null});
const DEF=()=>({settings:{theme:'ember',total:150,periods:5,decay:10,breakAuto:true,brk:10,longBreak:20,volume:.5,sound:'sino',repeat:true,timeline:true,custom:null,autoSetup:true,customCursor:true,noCtx:true,notesTab:'notes'},sessions:[],log:[],cur:newSession(),timer:null});
let S;
try{S=JSON.parse(localStorage.getItem(LS)||'null')}catch(e){S=null}
if(!S||!S.settings){S=DEF()}else{const d=DEF();S.settings={...d.settings,...S.settings};S.sessions=S.sessions||[];S.log=S.log||[];S.cur=S.cur||d.cur}
const IMGS=new Map(); // id da tarefa -> object URL (não persiste)
let saveT;
function save(){clearTimeout(saveT);saveT=setTimeout(saveNow,150)}
function saveNow(){try{localStorage.setItem(LS,JSON.stringify(S))}catch(e){}}
addEventListener('pagehide',saveNow);

/* ---------- plano da sessão ---------- */
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
const M5=v=>5*Math.round(v/5);
function exactBlocks(F,N,s){ // progressão aritmética só com múltiplos de 5 (ou null)
  const a=F/N+s*(N-1)/2,b=Array.from({length:N},(_,i)=>a-s*i);
  return b.every(x=>Number.isInteger(x)&&x%5===0&&x>=10)?b:null;
}
function calcBlocks(F,N,s){
  const e=exactBlocks(F,N,s);if(e)return e;
  const ideal=Array.from({length:N},(_,i)=>F/N+s*(N-1)/2-s*i),fl=ideal.map(x=>Math.max(10,Math.floor(x/5)*5));
  let rem=Math.round((F-fl.reduce((x,y)=>x+y,0))/5);
  while(rem>0){let k=0;ideal.forEach((x,i)=>{if(x-fl[i]>ideal[k]-fl[k])k=i});fl[k]+=5;rem--}
  while(rem<0){let k=0;fl.forEach((x,i)=>{if(x>fl[k])k=i});if(fl[k]<=10)break;fl[k]-=5;rem++}
  return fl;
}
function validCombos(F){const m={};for(let N=2;N<=6;N++)for(const s of[0,5,10])if(exactBlocks(F,N,s))(m[N]=m[N]||[]).push(s);return m}
function nearestValid(F,N,s){
  const v=validCombos(F);let best=null,bc=1e9;
  for(const n in v)for(const d of v[n]){const c=Math.abs(n-N)*3+Math.abs(d-s)/5;if(c<bc){bc=c;best=[+n,d]}}
  return best||[2,0];
}
function autoPlan(F){
  const Nt=F<=45?2:F<=75?3:F<=110?4:F<=190?5:6,st=F/Nt>=40?5:F/Nt>=25?10:5,v=validCombos(F);let best=null,bc=1e9;
  for(const n in v)for(const d of v[n]){const first=exactBlocks(F,+n,d)[0];const c=Math.abs(n-Nt)*2+Math.abs(d-(F/Nt>=20?10:5))/5+(first>60?(first-60)/5:0)+(exactBlocks(F,+n,d)[+n-1]<15?.5:0)-d*.01;if(c<bc){bc=c;best=[+n,d]}}
  const [N,s]=best||[2,0];
  return{periods:N,decay:s,breakAuto:true,longBreak:clamp(5*Math.round(F/7.5/5),10,45)};
}
const autoBreak=F=>clamp(5*Math.round(F/75),5,15);
function planBlocks(st=S.settings){return st.custom&&st.custom.length?st.custom.slice():calcBlocks(st.total,st.periods,st.decay)}
function buildPhases(st=S.settings){
  const b=planBlocks(st),brk=st.breakAuto?autoBreak(b.reduce((x,y)=>x+y,0)):st.brk,ph=[];
  b.forEach((m,i)=>{ph.push({k:'focus',m,n:i+1,of:b.length}); ph.push(i<b.length-1?{k:'break',m:brk}:{k:'long',m:st.longBreak})});
  return ph;
}
const fmtMin=m=>{m=Math.round(m);const h=Math.floor(m/60),r=m%60;return h?(r?`${h}h${String(r).padStart(2,'0')}`:`${h}h`):`${m} min`};
const mmss=ms=>{const s=Math.max(0,Math.ceil(ms/1000));return String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0')};

(function sanitize(){
  const st=S.settings;
  st.total=clamp(M5(st.total),30,240);st.brk=clamp(M5(st.brk),5,15);st.longBreak=clamp(M5(st.longBreak),10,45);
  if(st.custom&&st.custom.length)st.custom=st.custom.map(x=>clamp(M5(x),5,90));
  else{st.custom=null;st.decay=[0,5,10].includes(st.decay)?st.decay:M5(st.decay);const [N,s]=nearestValid(st.total,st.periods,st.decay);st.periods=N;st.decay=s}
})();
/* ---------- timer ---------- */
function freshTimer(){return{plan:buildPhases(),idx:0,status:'idle',endAt:0,rem:0}}
if(!S.timer||!S.timer.plan||!S.timer.plan.length)S.timer=freshTimer();
let T=S.timer;
const phase=()=>T.plan[T.idx];
const phaseMs=()=>phase().m*60000;
function remMs(){return T.status==='running'?T.endAt-Date.now():T.status==='paused'?T.rem:T.status==='idle'?phaseMs():0}
let alertTimer=null,alertN=0,loopTimer=null,loopMaster=null;
const CYCLE={sino:3.2,marimba:1.8,gota:1.2},ALARM_MS=10000;
function stopLoop(){clearTimeout(loopTimer);loopTimer=null;if(loopMaster){try{const g=loopMaster.gain,t=AC.currentTime;g.cancelScheduledValues(t);g.setValueAtTime(g.value,t);g.linearRampToValueAtTime(0,t+.08)}catch(e){}loopMaster=null}}
function ringLoop(){ // toca repetidamente por pelo menos 10 s (ou até você clicar)
  stopLoop();const t0=Date.now(),c=(CYCLE[S.settings.sound]||3)*1000,m=ac();if(!m)return;
  const master=m.createGain();master.connect(m.destination);loopMaster=master;
  const step=()=>{playSound(S.settings.sound,S.settings.volume,master);if(Date.now()-t0+c<ALARM_MS){loopTimer=setTimeout(step,c)}else{loopTimer=setTimeout(()=>{loopMaster=null},c)}};
  step();
}
function stopAlert(){clearTimeout(alertTimer);alertTimer=null;alertN=0;stopLoop()}
function startAlert(){
  stopAlert();ringLoop();
  if(!S.settings.repeat)return;
  const again=()=>{alertTimer=setTimeout(()=>{if(T.status!=='await'&&T.status!=='finished')return;ringLoop();if(++alertN<3)again()},60000)};again();
}
['pointerdown','keydown'].forEach(ev=>addEventListener(ev,()=>{if(loopMaster||loopTimer)stopLoop()},true));
function logFocus(min){
  if(min<0.1)return 0; min=Math.round(min*10)/10;
  let t=Date.now();while(S.log.some(l=>l.t===t))t++;
  S.log.push({t,m:min}); S.cur.focusMin=Math.round((S.cur.focusMin+min)*10)/10;return t;
}
function undoPhaseLog(i){
  const ph=T.plan[i];if(!ph||!ph.logT)return 0;
  const k=S.log.findIndex(l=>l.t===ph.logT);let m=0;
  if(k>=0){m=S.log[k].m;S.log.splice(k,1);S.cur.focusMin=Math.max(0,Math.round((S.cur.focusMin-m)*10)/10)}
  delete ph.logT;return m;
}
function tStart(){ // idle -> running, await -> próxima fase
  ac(); stopAlert();
  if(T.status==='await'){T.idx++;T.status='idle'}
  if(T.status==='idle'||T.status==='paused'){
    T.endAt=Date.now()+(T.status==='paused'?T.rem:phaseMs()); T.status='running';
  }
  commit();
}
function tPause(){if(T.status!=='running')return;T.rem=remMs();T.status='paused';commit()}
function tSkip(){
  if(T.status==='running'||T.status==='paused'||T.status==='idle'){
    const ph=phase();
    if(ph.k==='focus'&&T.status!=='idle'){const t=logFocus((phaseMs()-remMs())/60000);if(t)ph.logT=t}
    complete(true);
  }
}
function complete(skipped){
  const ph=phase();
  if(ph.k==='focus'&&!skipped){const t=logFocus(ph.m);if(t)ph.logT=t}
  const last=T.idx>=T.plan.length-1;
  T.status=last?'finished':'await'; T.endAt=0; T.rem=0;
  commit(); startAlert();
}
function tReset(){stopAlert();T=S.timer=freshTimer();commit()}
const phName=p=>p.k==='focus'?`bloco ${p.n}`:p.k==='long'?'pausa longa':'pausa';
function prevFocusIdx(){const ph=phase();const t=ph.k==='focus'?T.idx-2:T.idx-1;return t>=0&&T.plan[t]&&T.plan[t].k==='focus'?t:-1}
async function askRestartBlock(){
  const ph=phase(),done=(T.status==='await'||T.status==='finished')&&ph.logT,loggedM=done?(S.log.find(l=>l.t===ph.logT)||{m:0}).m:0;
  const r=await askBox({title:`Reiniciar ${phName(ph)}?`,text:`O tempo volta para ${ph.m}:00 e fica esperando você iniciar.`+(loggedM?` Os ${fmtMin(loggedM)} já registrados deste bloco serão descontados.`:'')+(T.status==='running'||T.status==='paused'?' O progresso atual deste bloco será descartado.':''),ok:'Reiniciar bloco'});
  if(!r.ok)return;
  stopAlert();if(done)undoPhaseLog(T.idx);T.status='idle';T.endAt=0;T.rem=0;commit();toast('Bloco reiniciado.');
}
async function askBack(){
  const tg=prevFocusIdx();if(tg<0)return;
  let m=0;for(let i=tg;i<=T.idx;i++){const p=T.plan[i];if(p&&p.logT)m+=(S.log.find(l=>l.t===p.logT)||{m:0}).m}
  const r=await askBox({title:`Voltar para o ${phName(T.plan[tg])}?`,text:`O timer volta para o ${phName(T.plan[tg])} (${T.plan[tg].m} min), esperando você iniciar. `+(m?`Os ${fmtMin(m)} de foco registrados desse trecho serão descontados. `:'')+'O que estava em andamento é descartado.',ok:'Voltar'});
  if(!r.ok)return;
  stopAlert();for(let i=tg;i<=T.idx;i++)undoPhaseLog(i);T.idx=tg;T.status='idle';T.endAt=0;T.rem=0;commit();toast('Voltou para o '+phName(T.plan[tg])+'.');
}
async function askResetSession(){
  const has=T.plan.some(p=>p.logT);
  const r=await askBox({title:'Reiniciar a sessão do timer?',text:'O timer volta para o bloco 1, com o plano atual das configurações. Tarefas e anotações são mantidas.',ok:'Reiniciar sessão',check:has?'Descontar dos totais o foco já registrado nesta sessão':null});
  if(!r.ok)return;
  if(r.checked)T.plan.forEach((p,i)=>undoPhaseLog(i));
  tReset();toast('Sessão reiniciada.');
}
function askBox({title,text,ok='Confirmar',cancel='Cancelar',check=null}){
  return new Promise(res=>{
    const prev=document.activeElement,bd=document.createElement('div');bd.className='dlg-bd';
    bd.innerHTML=`<div class="dlg card" role="alertdialog" aria-modal="true" aria-labelledby="dlgT" aria-describedby="dlgD"><h2 id="dlgT">${esc(title)}</h2><p id="dlgD">${esc(text)}</p>${check?`<label class="chk"><input type="checkbox" id="dlgC"> ${esc(check)}</label>`:''}<div class="dlg-btns"><button class="btn sm" data-r="0">${esc(cancel)}</button><button class="btn sm p" data-r="1">${esc(ok)}</button></div></div>`;
    document.body.appendChild(bd);requestAnimationFrame(()=>bd.classList.add('on'));
    const btns=[...bd.querySelectorAll('button')];btns[0].focus();
    const close=v=>{document.removeEventListener('keydown',key,true);const c=bd.querySelector('#dlgC');const checked=!!(c&&c.checked);bd.classList.remove('on');setTimeout(()=>bd.remove(),150);try{prev&&prev.focus()}catch(e){}res({ok:v,checked})};
    const key=e=>{
      if(e.key==='Escape'){e.preventDefault();e.stopPropagation();close(false)}
      else if(e.key==='Tab'){const f=[...bd.querySelectorAll('button,input')],i=f.indexOf(document.activeElement);e.preventDefault();f[(i+(e.shiftKey?-1:1)+f.length)%f.length].focus()}
    };
    document.addEventListener('keydown',key,true);
    bd.addEventListener('click',e=>{const b=e.target.closest('[data-r]');if(b)close(b.dataset.r==='1');else if(e.target===bd)close(false)});
  });
}
function tick(){
  if(T.status==='running'&&Date.now()>=T.endAt)complete(false);
  renderTime();
}
function commit(){save();renderTimer();renderTime()}

/* ---------- sessões ---------- */
function archiveSession(keepTimer){
  const c=S.cur;
  if(c.focusMin>0||c.tasks.length||c.notes.trim()){c.endedAt=Date.now();S.sessions.push(c)}
  const carry=c.tasks.filter(t=>!t.done).map(t=>{const n={id:uid(),text:t.text,done:false};if(IMGS.has(t.id))IMGS.set(n.id,IMGS.get(t.id));return n});
  S.cur=newSession(carry); $('#notes').value='';
  renderTasks();
}
async function newSessionClick(){
  const r=await askBox({title:'Encerrar a sessão?',text:'A sessão atual vai para o histórico (com tarefas e anotações) e uma nova começa. As tarefas pendentes são trazidas.',ok:'Encerrar e começar outra'});
  if(!r.ok)return;
  if(T.status==='running'||T.status==='paused'){if(phase().k==='focus')logFocus((phaseMs()-remMs())/60000)}
  archiveSession();
  tReset();toast('Nova sessão. Tarefas pendentes foram trazidas.');
}

/* ---------- áudio ---------- */
let AC=null;
function ac(){try{if(!AC)AC=new(window.AudioContext||window.webkitAudioContext)();if(AC.state==='suspended')AC.resume()}catch(e){}return AC}
const SND={
  sino:{notes:[[0,784],[.3,1046.5]],partials:[[1,1,1.8],[2.76,.35,1.0],[5.4,.12,.5]]},
  marimba:{notes:[[0,523.25],[.18,659.25],[.36,783.99]],partials:[[1,1,.45],[4,.25,.12],[9.9,.05,.06]]},
  gota:{drops:[[0,500,1100],[.35,420,950]]}
};
function playSound(name,vol,bus){
  const c=ac();if(!c)return;const s=SND[name]||SND.sino,t0=c.currentTime+.03,m=c.createGain();
  m.gain.value=clamp(vol,0,1)*.3;m.connect(bus||c.destination);
  const env=(g,t,peak,dec)=>{g.gain.setValueAtTime(0.0001,t);g.gain.linearRampToValueAtTime(peak,t+.005);g.gain.exponentialRampToValueAtTime(.0001,t+dec)};
  if(s.drops){s.drops.forEach(([dt,f0,f1])=>{const o=c.createOscillator(),g=c.createGain(),t=t0+dt;o.type='sine';o.frequency.setValueAtTime(f0,t);o.frequency.exponentialRampToValueAtTime(f1,t+.12);env(g,t,.9,.2);o.connect(g);g.connect(m);o.start(t);o.stop(t+.25)});return}
  const tot=s.partials.reduce((a,p)=>a+p[1],0);
  s.notes.forEach(([dt,f])=>s.partials.forEach(([r,a,d])=>{const o=c.createOscillator(),g=c.createGain(),t=t0+dt;o.type='sine';o.frequency.value=f*r;env(g,t,a/tot,d);o.connect(g);g.connect(m);o.start(t);o.stop(t+d+.05)}));
}

/* ---------- render: timer ---------- */
const C=829.38;
const IC={rs:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/></svg>',bk:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 20L9 12l10-8z"/><path d="M5 19V5"/></svg>',rr:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12a9 9 0 1 1-3-6.7L21 8"/><path d="M21 3v5h-5"/></svg>'};
const LBL={focus:'Foco',break:'Pausa',long:'Pausa longa'};
function renderTimer(){
  const ph=phase(),st=T.status,b=$('#btns');
  document.body.dataset.phase=ph.k==='focus'?'focus':'break';
  let label=ph.k==='focus'?`Foco<span>bloco ${ph.n} de ${ph.of}</span>`:LBL[ph.k];
  if(st==='await')label=ph.k==='focus'?'Bloco concluído':'Pausa concluída';
  if(st==='finished')label='Sessão concluída';
  if(st==='paused')label+='<span>pausado</span>';
  $('#state').innerHTML=label;
  const nextPh=T.plan[T.idx+1],cur=S.cur.tasks.find(t=>t.id===S.cur.focusTask&&!t.done);
  $('#cur').innerHTML=ph.k==='focus'&&cur&&st!=='await'&&st!=='finished'?`<b>${esc(cur.text)}</b>`:(st==='idle'&&ph.k==='focus'&&!cur?'':'');
  const nm=p=>p.k==='focus'?`bloco ${p.n} · ${p.m} min`:`${p.k==='long'?'pausa longa':'pausa'} · ${p.m} min`;
  let h='';
  if(st==='idle')h=`<button class="btn p" data-a="start">Iniciar ${nm(ph)}</button>`+(T.idx>0?`<button class="btn ghost sm" data-a="skip">Pular</button>`:'');
  else if(st==='running')h=`<button class="btn p" data-a="pause">Pausar</button><button class="btn" data-a="skip">Pular</button>`;
  else if(st==='paused')h=`<button class="btn p" data-a="start">Continuar</button><button class="btn" data-a="skip">Pular</button>`;
  else if(st==='await')h=`<button class="btn p" data-a="start">Iniciar ${nm(nextPh)}</button>`;
  else h=`<button class="btn p" data-a="new">Nova sessão</button>`;
  b.innerHTML=h;
  const canBack=prevFocusIdx()>=0,canRestart=st!=='idle',canReset=!(T.idx===0&&st==='idle');
  $('#tools').innerHTML=`<button data-t="restart" ${canRestart?'':'disabled'} title="Reiniciar este bloco">${IC.rs}Reiniciar bloco</button><button data-t="back" ${canBack?'':'disabled'} title="Voltar ao bloco anterior">${IC.bk}Bloco anterior</button><button data-t="reset" ${canReset?'':'disabled'} title="Reiniciar a sessão do timer">${IC.rr}Reiniciar sessão</button>`;
  // linha do tempo
  const tl=$('#tl');tl.hidden=!S.settings.timeline;
  if(S.settings.timeline){
    const tot=T.plan.reduce((a,p)=>a+p.m,0);
    const fl=(p,i)=>`flex:${p.m}`;
    const cls=(p,i)=>(p.k==='focus'?'seg':'seg b')+(i<T.idx||(i===T.idx&&(st==='await'||st==='finished'))?' done':i===T.idx?' now':'');
    tl.innerHTML=`<div class="bar">${T.plan.map((p,i)=>`<div class="${cls(p,i)}" style="${fl(p)}" title="${LBL[p.k]} ${p.m} min"></div>`).join('')}</div><div class="lb">${T.plan.map(p=>`<div style="flex:${p.m}">${p.k==='focus'?p.m:''}</div>`).join('')}</div>`;
  }
  updTitle();
}
function renderTime(){
  const ph=phase(),r=remMs(),tot=phaseMs();
  $('#time').textContent=T.status==='await'||T.status==='finished'?'00:00':mmss(r);
  const frac=T.status==='await'||T.status==='finished'?0:clamp(r/tot,0,1);
  $('#arc').setAttribute('stroke-dashoffset',(C*(1-frac)).toFixed(2));
  updTitle();
}
function updTitle(){
  const ph=phase(),st=T.status;let t='foco';
  if(st==='running')t=`${mmss(remMs())} · ${ph.k==='focus'?`Foco ${ph.n}/${ph.of}`:LBL[ph.k]} — foco`;
  else if(st==='paused')t=`⏸ ${mmss(T.rem)} — foco`;
  else if(st==='await')t=`🔔 ${ph.k==='focus'?'Bloco concluído!':'Pausa concluída!'} — foco`;
  else if(st==='finished')t='✅ Sessão concluída — foco';
  if(document.title!==t)document.title=t;
}
$('#tools').addEventListener('click',e=>{const t=e.target.closest('[data-t]')?.dataset.t;if(t==='restart')askRestartBlock();else if(t==='back')askBack();else if(t==='reset')askResetSession()});
$('#btns').addEventListener('click',e=>{
  const a=e.target.closest('[data-a]')?.dataset.a;
  if(a==='start')tStart();else if(a==='pause')tPause();else if(a==='skip')tSkip();else if(a==='new')newSessionClick();
});
