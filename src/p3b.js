
/* ---------- tarefas ---------- */
const ICO_X='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>';
const ICO_OK='<svg viewBox="0 0 24 24"><path d="M5 12l5 5 9-10"/></svg>';
function renderTasks(){
  const ts=S.cur.tasks;
  $('#tCount').textContent=ts.length?`${ts.filter(t=>t.done).length}/${ts.length}`:'';
  $('#tasks').innerHTML=ts.length?ts.map(t=>`<div class="task${t.done?' done':''}${S.cur.focusTask===t.id&&!t.done?' on':''}" data-id="${t.id}"><button class="cb${t.done?' on':''}" data-a="done" role="checkbox" aria-checked="${t.done}" aria-label="Concluir">${ICO_OK}</button><button class="t" data-a="focus" title="Definir como tarefa em foco">${esc(t.text)}</button><button class="x" data-a="del" aria-label="Remover tarefa">${ICO_X}</button></div>`).join(''):'<div class="empty">Nenhuma tarefa ainda.</div>';
}
$('#tasks').addEventListener('click',e=>{
  const row=e.target.closest('.task'),a=e.target.closest('[data-a]')?.dataset.a;if(!row||!a)return;
  const ts=S.cur.tasks,i=ts.findIndex(t=>t.id===row.dataset.id);if(i<0)return;
  if(a==='done'){ts[i].done=!ts[i].done;if(S.cur.focusTask===ts[i].id&&ts[i].done)S.cur.focusTask=null}
  else if(a==='focus'){S.cur.focusTask=S.cur.focusTask===ts[i].id?null:ts[i].id}
  else if(a==='del'){if(S.cur.focusTask===ts[i].id)S.cur.focusTask=null;ts.splice(i,1)}
  save();renderTasks();renderTimer();
});
$('#newTask').addEventListener('keydown',e=>{
  if(e.key==='Enter'&&!popOpen()){
    const v=e.target.value.trim();if(!v)return;
    const t={id:uid(),text:v,done:false};S.cur.tasks.push(t);
    if(!S.cur.focusTask)S.cur.focusTask=t.id;
    e.target.value='';save();renderTasks();renderTimer();
  }
});

/* ---------- anotações ---------- */
const notes=$('#notes');
notes.addEventListener('input',()=>{S.cur.notes=notes.value;save()});
let tabFree=false;
function insertText(el,txt){
  el.focus();
  if(!document.execCommand||!document.execCommand('insertText',false,txt)){
    const a=el.selectionStart,b=el.selectionEnd;el.setRangeText(txt,a,b,'end');el.dispatchEvent(new Event('input',{bubbles:true}));
  }
}
notes.addEventListener('keydown',e=>{
  if(popOpen())return;
  if(e.key==='Escape'){tabFree=true;return}
  if(e.key==='Tab'){
    if(tabFree&&!e.shiftKey){tabFree=false;return}
    e.preventDefault();
    const v=notes.value,a=notes.selectionStart,b=notes.selectionEnd;
    if(a===b&&!e.shiftKey){insertText(notes,'\t');return}
    const ls=v.lastIndexOf('\n',a-1)+1;let le=v.indexOf('\n',b);if(le<0)le=v.length;
    if(b>a&&v[b-1]==='\n')le=b-1;
    const lines=v.slice(ls,le).split('\n');
    const out=lines.map(l=>e.shiftKey?l.replace(/^(\t| {1,4})/,''):'\t'+l).join('\n');
    notes.setSelectionRange(ls,le);insertText(notes,out);
    notes.setSelectionRange(ls,ls+out.length);return;
  }
  tabFree=false;
  if(e.key==='Enter'&&!e.shiftKey&&!e.ctrlKey&&!e.metaKey&&notes.selectionStart===notes.selectionEnd){
    const v=notes.value,p=notes.selectionStart,ls=v.lastIndexOf('\n',p-1)+1,line=v.slice(ls,p);
    const m=line.match(/^(\s*)(- |• |\* |(\d+)\. )?/);
    if(!m||(!m[1]&&!m[2]))return;
    e.preventDefault();
    const rest=line.slice(m[0].length);
    if(m[2]&&!rest.trim()){notes.setSelectionRange(ls,p);insertText(notes,m[1]);return}
    const mark=m[3]?`${+m[3]+1}. `:(m[2]||'');
    insertText(notes,'\n'+m[1]+mark);
  }
});

/* ---------- emojis (:nome) ---------- */
const norm=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
const EXTRA={'👍':'joia,curtir,ok,like','😂':'kkk,risada,rindo,hahaha','❤️':'amor,coracao','🔥':'fogo,pegando_fogo','📚':'livros,estudo,estudar','🧠':'cerebro,mente','💡':'ideia','✅':'feito,pronto,concluido,check','⭐':'estrela','🎯':'foco,alvo,meta,objetivo','⏰':'despertador,alarme,tempo','☕':'cafe','💪':'forca,musculo','🚀':'foguete,lancar','📝':'nota,anotacao,notas,escrever','🎉':'festa,parabens,comemorar','😴':'sono,dormir,cansado','🍅':'tomate,pomodoro','🙏':'obrigado,por_favor,rezar','👏':'palmas,parabens','🎧':'fone,musica,foco','💻':'computador,notebook,codigo','📖':'leitura,ler,livro','⚠️':'atencao,aviso,cuidado','❓':'duvida,pergunta','📌':'fixar,importante,pin','🌱':'crescer,planta,comeco','😊':'feliz,sorriso','😅':'aliviado,suor,nervoso','🤔':'pensando,duvida,hmm','😎':'legal,oculos'};
let EMO=null;
function emoIndex(){
  if(EMO)return EMO;
  EMO=EMO_RAW.split('\n').map(l=>{
    const [e,pt,en]=l.split('|');
    const ex=EXTRA[e]||EXTRA[e.replace(/\uFE0F/g,'')]||'';
    const pn=[...(pt?pt.split(','):[]),...(ex?ex.split(','):[])].map(norm),en2=(en?en.split(','):[]).map(norm);
    return{e,pn,en:en2,label:(pt?pt.split(',')[0]:en.split(',')[0]).replace(/_/g,' ')};
  });
  return EMO;
}
function scoreName(n,q){return n===q?0:n.startsWith(q)?1:n.split('_').some(w=>w.startsWith(q))?2:n.includes(q)?3:9}
function emoSearch(q){
  q=norm(q);const out=[];
  for(const it of emoIndex()){
    let best=9;
    for(const n of it.pn)best=Math.min(best,scoreName(n,q));
    for(const n of it.en)best=Math.min(best,scoreName(n,q)+1.5);
    if(best<9)out.push([best,it]);
  }
  out.sort((a,b)=>a[0]-b[0]||a[1].label.length-b[1].label.length);
  return out.slice(0,8).map(x=>x[1]);
}
const pop=$('#pop');let pst=null; // {el,start,end,items,sel}
const popOpen=()=>!pop.hidden;
function caretXY(el){
  const cs=getComputedStyle(el),d=document.createElement('div'),pos=el.selectionStart;
  ['fontFamily','fontSize','fontWeight','lineHeight','letterSpacing','tabSize','padding','border','boxSizing','textTransform','wordSpacing'].forEach(k=>d.style[k]=cs[k]);
  d.style.cssText+=';position:absolute;visibility:hidden;white-space:pre-wrap;word-wrap:break-word;overflow:hidden;top:0;left:-9999px;width:'+el.clientWidth+'px';
  if(el.tagName==='INPUT')d.style.whiteSpace='pre';
  d.textContent=el.value.slice(0,pos);const sp=document.createElement('span');sp.textContent='\u200b';d.appendChild(sp);
  document.body.appendChild(d);const r=el.getBoundingClientRect();
  const lh=parseFloat(cs.lineHeight)||parseFloat(cs.fontSize)*1.3;
  const x=r.left+sp.offsetLeft-el.scrollLeft+parseFloat(cs.paddingLeft)*0,y=r.top+sp.offsetTop-el.scrollTop+lh;
  d.remove();return{x:Math.min(x,innerWidth-340),y:y+6};
}
function popClose(){pop.hidden=true;pst=null}
function popRender(){
  pop.innerHTML=pst.items.map((it,i)=>`<div class="${i===pst.sel?'sel':''}" data-i="${i}"><span class="e">${it.e}</span><span class="n">:${esc(it.label)}</span></div>`).join('');
}
function emoCheck(el){
  const pos=el.selectionStart;if(pos!==el.selectionEnd)return popClose();
  const before=el.value.slice(0,pos),m=before.match(/(?:^|[\s(])(:([\p{L}\p{N}_+-]{2,}))$/u);
  if(!m)return popClose();
  const items=emoSearch(m[2]);if(!items.length)return popClose();
  pst={el,start:pos-m[1].length,end:pos,items,sel:0};
  const {x,y}=caretXY(el);pop.style.left=Math.max(8,x)+'px';
  pop.hidden=false;popRender();
  const h=pop.offsetHeight;pop.style.top=(y+h>innerHeight-8?Math.max(8,y-h-30):y)+'px';
}
function emoAccept(i){
  if(!pst)return;const{el,start,end,items}=pst,it=items[i];popClose();
  el.focus();el.setSelectionRange(start,end);insertText(el,it.e);
}
pop.addEventListener('mousedown',e=>{e.preventDefault();const d=e.target.closest('[data-i]');if(d)emoAccept(+d.dataset.i)});
function attachEmoji(el){
  el.addEventListener('input',()=>emoCheck(el));
  el.addEventListener('click',()=>emoCheck(el));
  el.addEventListener('blur',()=>setTimeout(popClose,120));
  el.addEventListener('keydown',e=>{
    if(!popOpen()||pst.el!==el)return;
    if(e.key==='ArrowDown'){e.preventDefault();pst.sel=(pst.sel+1)%pst.items.length;popRender()}
    else if(e.key==='ArrowUp'){e.preventDefault();pst.sel=(pst.sel-1+pst.items.length)%pst.items.length;popRender()}
    else if(e.key==='Enter'||e.key==='Tab'){e.preventDefault();e.stopImmediatePropagation();emoAccept(pst.sel)}
    else if(e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();popClose()}
  },true);
}
attachEmoji(notes);attachEmoji($('#newTask'));

/* ---------- digitação suave (cursor deslizante) ---------- */
const caret=$('#caret'),caretI=caret.firstElementChild,mirror=document.createElement('div');
mirror.setAttribute('aria-hidden','true');document.body.appendChild(mirror);
const MIRROR_PROPS=['fontFamily','fontSize','fontWeight','fontStyle','lineHeight','letterSpacing','wordSpacing','textTransform','textIndent','tabSize','MozTabSize','paddingTop','paddingRight','paddingBottom','paddingLeft'];
let caretRaf=0,caretSnap=true,typingT=0;
function placeCaret(){
  caretRaf=0;
  if(document.activeElement!==notes||notes.selectionStart!==notes.selectionEnd){caret.classList.add('off');caretSnap=true;return}
  const cs=getComputedStyle(notes),ms=mirror.style;
  ms.cssText='position:absolute;visibility:hidden;left:-9999px;top:0;white-space:pre-wrap;overflow-wrap:break-word;word-wrap:break-word;box-sizing:border-box;border:0;width:'+notes.clientWidth+'px';
  MIRROR_PROPS.forEach(k=>{try{ms[k]=cs[k]}catch(e){}});
  mirror.textContent=notes.value.slice(0,notes.selectionStart);
  const sp=document.createElement('span');sp.textContent='\u200b';mirror.appendChild(sp);
  const fs=parseFloat(cs.fontSize)||16,lh=parseFloat(cs.lineHeight)||fs*1.5,h=Math.round(fs*1.25);
  const x=notes.clientLeft+sp.offsetLeft-notes.scrollLeft,y=notes.clientTop+sp.offsetTop-notes.scrollTop+(lh-h)/2;
  const vis=y>-h&&y<notes.clientHeight;
  caretI.style.height=h+'px';
  if(caretSnap){caret.classList.add('snap');caret.style.transform=`translate(${x}px,${y}px)`;void caret.offsetWidth;caret.classList.remove('snap');caretSnap=false}
  else caret.style.transform=`translate(${x}px,${y}px)`;
  caret.classList.toggle('off',!vis);
}
function schedCaret(){if(!caretRaf)caretRaf=requestAnimationFrame(placeCaret)}
function caretTyping(){
  caret.classList.add('typing');clearTimeout(typingT);typingT=setTimeout(()=>caret.classList.remove('typing'),650);
  caretI.classList.remove('bump');void caretI.offsetWidth;caretI.classList.add('bump');
}
notes.addEventListener('input',()=>{caretTyping();schedCaret()});
notes.addEventListener('focus',()=>{caretSnap=true;schedCaret()});
notes.addEventListener('blur',()=>caret.classList.add('off'));
notes.addEventListener('scroll',()=>{caretSnap=true;schedCaret()});
['keydown','keyup','mouseup','click','select'].forEach(ev=>notes.addEventListener(ev,()=>setTimeout(schedCaret,0)));
document.addEventListener('selectionchange',()=>{if(document.activeElement===notes)schedCaret()});
addEventListener('resize',()=>{caretSnap=true;schedCaret()});
if(window.ResizeObserver)new ResizeObserver(()=>{caretSnap=true;schedCaret()}).observe(notes);

/* ---------- som de digitação (bem suave) ---------- */
let noiseBuf=null;
function keyTick(kind){
  if(!S.settings.typeSound)return;const c=ac();if(!c)return;const t=c.currentTime;
  const vol=.05+S.settings.volume*.07;
  const o=c.createOscillator(),g=c.createGain(),f=c.createBiquadFilter();
  const base=kind==='space'?150:kind==='back'?190:kind==='enter'?130:230+Math.random()*50;
  o.type='triangle';o.frequency.setValueAtTime(base*2.1,t);o.frequency.exponentialRampToValueAtTime(base,t+.035);
  f.type='lowpass';f.frequency.value=1500;
  g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(vol,t+.003);g.gain.exponentialRampToValueAtTime(.0001,t+.07);
  o.connect(f);f.connect(g);g.connect(c.destination);o.start(t);o.stop(t+.09);
  if(!noiseBuf){noiseBuf=c.createBuffer(1,Math.floor(c.sampleRate*.02),c.sampleRate);const d=noiseBuf.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=(Math.random()*2-1)*(1-i/d.length)}
  const n=c.createBufferSource(),bp=c.createBiquadFilter(),ng=c.createGain();n.buffer=noiseBuf;bp.type='bandpass';bp.frequency.value=2200;ng.gain.value=vol*.45;
  n.connect(bp);bp.connect(ng);ng.connect(c.destination);n.start(t);
}
function typeKey(e){
  if(e.repeat&&e.key!=='Backspace')return;if(e.ctrlKey||e.metaKey||e.altKey)return;
  if(e.key.length===1)keyTick(e.key===' '?'space':'key');
  else if(e.key==='Backspace'||e.key==='Delete')keyTick('back');
  else if(e.key==='Enter'||e.key==='Tab')keyTick('enter');
}
notes.addEventListener('keydown',typeKey);$('#newTask').addEventListener('keydown',typeKey);

/* ---------- cursor do mouse personalizado + menu do botão direito ---------- */
const CUR={ember:['#C4552D','#2A1614','#F4E9DC'],zen:['#b03a2e','#2b2a28','#f6f1e6'],peach:['#FF6B5B','#3a2f2a','#FFF8F0'],night:['#FFB547','#EDEFF5','#1B1F2B']};
function svgCur(svg,x,y,fb){return `url("data:image/svg+xml,${encodeURIComponent(svg)}") ${x} ${y}, ${fb}`}
function applyCursor(){
  const r=document.documentElement.style;
  if(!S.settings.customCursor){['--cur-d','--cur-p','--cur-t'].forEach(k=>r.removeProperty(k));return}
  const [a,i,b]=CUR[S.settings.theme]||CUR.ember;
  r.setProperty('--cur-d',svgCur(`<svg xmlns="http://www.w3.org/2000/svg" width="26" height="26" viewBox="0 0 26 26"><path d="M5 3.5v16.2l4.3-3.9 2.9 6.1 3-1.4-2.9-6 5.8-.3z" fill="${a}" stroke="${b}" stroke-width="1.6" stroke-linejoin="round"/></svg>`,5,4,'default'));
  r.setProperty('--cur-p',svgCur(`<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32"><circle cx="16" cy="16" r="10" fill="${a}" fill-opacity=".18" stroke="${a}" stroke-width="2.4"/><circle cx="16" cy="16" r="3" fill="${a}"/></svg>`,16,16,'pointer'));
  r.setProperty('--cur-t',svgCur(`<svg xmlns="http://www.w3.org/2000/svg" width="20" height="28" viewBox="0 0 20 28"><path d="M6 3h8M6 25h8M10 3v22" stroke="${b}" stroke-width="4.4" stroke-linecap="round" fill="none"/><path d="M6 3h8M6 25h8M10 3v22" stroke="${a}" stroke-width="2.2" stroke-linecap="round" fill="none"/></svg>`,10,14,'text'));
}
addEventListener('contextmenu',e=>{if(S.settings.noCtx)e.preventDefault()});
