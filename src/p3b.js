
/* ---------- tarefas ---------- */
const ICO_X='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>';
const ICO_OK='<svg viewBox="0 0 24 24"><path d="M5 12l5 5 9-10"/></svg>';
const ICO_GRIP='<svg viewBox="0 0 24 24" fill="currentColor"><circle cx="9" cy="6" r="1.6"/><circle cx="15" cy="6" r="1.6"/><circle cx="9" cy="12" r="1.6"/><circle cx="15" cy="12" r="1.6"/><circle cx="9" cy="18" r="1.6"/><circle cx="15" cy="18" r="1.6"/></svg>';
const ICO_ED='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/></svg>';
let editingId=null,dragId=null,dropTo=null,lastTap={id:null,t:0};
function dropImg(id){const u=IMGS.get(id);IMGS.delete(id);if(u&&![...IMGS.values()].includes(u))URL.revokeObjectURL(u)}
function renderTasks(){
  const ts=S.cur.tasks;
  $('#tCount').textContent=ts.length?`${ts.filter(t=>t.done).length}/${ts.length}`:'';
  $('#tasks').innerHTML=ts.length?ts.map(t=>`<div class="task${t.done?' done':''}${S.cur.focusTask===t.id&&!t.done?' on':''}" data-id="${t.id}"><button class="grip" data-a="grip" aria-label="Reordenar: arraste, ou use as setas para cima e para baixo" title="Arraste para reordenar">${ICO_GRIP}</button><button class="cb${t.done?' on':''}" data-a="done" role="checkbox" aria-checked="${t.done}" aria-label="Concluir">${ICO_OK}</button>${editingId===t.id?`<input type="text" class="in edit" value="${esc(t.text)}" maxlength="200" aria-label="Editar tarefa" autocomplete="off">`:`<button class="t" data-a="focus" title="Clique: tarefa em foco · duplo clique: editar">${esc(t.text)}</button>${IMGS.has(t.id)?`<button class="thumb" data-a="img" title="Ver imagem" aria-label="Ver imagem vinculada"><img src="${IMGS.get(t.id)}" alt=""></button>`:''}<button class="x" data-a="edit" aria-label="Editar tarefa" title="Editar">${ICO_ED}</button>`}<button class="x" data-a="del" aria-label="Remover tarefa" title="Remover">${ICO_X}</button></div>`).join(''):'<div class="empty">Nenhuma tarefa ainda.</div>';
  renderImg();
  const inp=$('#tasks .edit');
  if(inp){
    attachEmoji(inp);inp.focus();inp.setSelectionRange(inp.value.length,inp.value.length);
    let fin=false;
    const end=ok=>{if(fin)return;fin=true;const id=editingId,v=inp.value.trim();editingId=null;if(ok&&v){const t=S.cur.tasks.find(x=>x.id===id);if(t)t.text=v;save()}renderTasks();renderTimer()};
    inp.addEventListener('keydown',e=>{if(popOpen())return;if(e.key==='Enter'){e.preventDefault();end(true)}else if(e.key==='Escape'){e.preventDefault();end(false)}});
    inp.addEventListener('blur',()=>setTimeout(()=>end(true),150));
  }
}
function moveTask(id,targetId,before){
  const ts=S.cur.tasks,from=ts.findIndex(t=>t.id===id);if(from<0||id===targetId)return;
  const [t]=ts.splice(from,1);let to=ts.findIndex(x=>x.id===targetId);if(to<0){ts.splice(from,0,t);return}
  ts.splice(before?to:to+1,0,t);save();renderTasks();
}
function shiftTask(id,d){
  const ts=S.cur.tasks,i=ts.findIndex(t=>t.id===id),k=i+d;if(i<0||k<0||k>=ts.length)return;
  [ts[i],ts[k]]=[ts[k],ts[i]];save();renderTasks();$(`#tasks [data-id="${id}"] .grip`)?.focus();
}
const tasksEl=$('#tasks');
tasksEl.addEventListener('click',e=>{
  const row=e.target.closest('.task'),a=e.target.closest('[data-a]')?.dataset.a;if(!row||!a||a==='grip')return;
  const ts=S.cur.tasks,i=ts.findIndex(t=>t.id===row.dataset.id);if(i<0)return;
  if(a==='done'){ts[i].done=!ts[i].done;if(S.cur.focusTask===ts[i].id&&ts[i].done)S.cur.focusTask=null}
  else if(a==='focus'){
    const now=Date.now();
    if(lastTap.id===ts[i].id&&now-lastTap.t<400){lastTap={id:null,t:0};editingId=ts[i].id;renderTasks();return}
    lastTap={id:ts[i].id,t:now};S.cur.focusTask=ts[i].id;
  }
  else if(a==='img'){S.cur.focusTask=ts[i].id;setTab('img')}
  else if(a==='edit'){editingId=ts[i].id;renderTasks();return}
  else if(a==='del'){if(S.cur.focusTask===ts[i].id)S.cur.focusTask=null;dropImg(ts[i].id);ts.splice(i,1)}
  save();renderTasks();renderTimer();
});
tasksEl.addEventListener('keydown',e=>{
  const g=e.target.closest('.grip');if(!g)return;const id=g.closest('.task').dataset.id;
  if(e.key==='ArrowUp'){e.preventDefault();shiftTask(id,-1)}else if(e.key==='ArrowDown'){e.preventDefault();shiftTask(id,1)}
});
// arrastar e soltar (pela alça)
tasksEl.addEventListener('mousedown',e=>{const g=e.target.closest('.grip');if(g)g.closest('.task').draggable=true});
tasksEl.addEventListener('mouseup',()=>tasksEl.querySelectorAll('.task[draggable=true]').forEach(r=>r.draggable=false));
tasksEl.addEventListener('dragstart',e=>{
  const row=e.target.closest('.task');if(!row||!row.draggable){e.preventDefault();return}
  dragId=row.dataset.id;e.dataTransfer.effectAllowed='move';try{e.dataTransfer.setData('text/plain',dragId)}catch(_){}
  setTimeout(()=>row.classList.add('dragging'),0);
});
const clearDrop=()=>tasksEl.querySelectorAll('.ov-t,.ov-b').forEach(r=>r.classList.remove('ov-t','ov-b'));
tasksEl.addEventListener('dragover',e=>{
  if(!dragId)return;e.preventDefault();e.dataTransfer.dropEffect='move';
  const row=e.target.closest('.task');clearDrop();dropTo=null;
  if(!row||row.dataset.id===dragId)return;
  const r=row.getBoundingClientRect(),before=e.clientY<r.top+r.height/2;
  row.classList.add(before?'ov-t':'ov-b');dropTo={id:row.dataset.id,before};
});
tasksEl.addEventListener('drop',e=>{e.preventDefault();if(dragId&&dropTo)moveTask(dragId,dropTo.id,dropTo.before);dragId=null;dropTo=null;clearDrop()});
tasksEl.addEventListener('dragend',()=>{dragId=null;dropTo=null;clearDrop();tasksEl.querySelectorAll('.dragging').forEach(r=>r.classList.remove('dragging','draggable'));tasksEl.querySelectorAll('.task').forEach(r=>r.draggable=false)});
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
let caretRaf=0,caretSnap=true,typingT=0,cx=0,cy=0,tx=0,ty=0,animRaf=0,lastT=0;
function animCaret(now){
  animRaf=0;const dt=Math.min(64,Math.max(1,now-(lastT||now-16)));lastT=now;
  cx+=(tx-cx)*(1-Math.exp(-dt/34));cy+=(ty-cy)*(1-Math.exp(-dt/58));
  if(Math.abs(tx-cx)<.04)cx=tx;if(Math.abs(ty-cy)<.04)cy=ty;
  caret.style.transform=`translate3d(${cx}px,${cy}px,0)`;
  if(cx!==tx||cy!==ty)animRaf=requestAnimationFrame(animCaret);else lastT=0;
}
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
  tx=x;ty=y;
  if(caretSnap){cx=tx;cy=ty;caret.style.transform=`translate3d(${cx}px,${cy}px,0)`;caretSnap=false}
  else if(!animRaf){lastT=0;animRaf=requestAnimationFrame(animCaret)}
  caret.classList.toggle('off',!vis);
}
function schedCaret(){if(!caretRaf)caretRaf=requestAnimationFrame(placeCaret)}
function caretTyping(){
  caret.classList.add('typing');clearTimeout(typingT);typingT=setTimeout(()=>caret.classList.remove('typing'),650);
}
notes.addEventListener('input',()=>{caretTyping();schedCaret()});
notes.addEventListener('focus',()=>{caretSnap=true;schedCaret()});
notes.addEventListener('blur',()=>caret.classList.add('off'));
notes.addEventListener('scroll',()=>{caretSnap=true;schedCaret()});
['keydown','keyup','mouseup','click','select'].forEach(ev=>notes.addEventListener(ev,()=>setTimeout(schedCaret,0)));
document.addEventListener('selectionchange',()=>{if(document.activeElement===notes)schedCaret()});
addEventListener('resize',()=>{caretSnap=true;schedCaret()});
if(window.ResizeObserver)new ResizeObserver(()=>{caretSnap=true;schedCaret()}).observe(notes);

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


/* ---------- imagens vinculadas às tarefas (só na memória; somem ao recarregar) ---------- */
function setTab(t){
  S.settings.notesTab=t;save();
  $('#paneNotes').hidden=t!=='notes';$('#paneImg').hidden=t!=='img';
  [['notes','#tabNotes'],['img','#tabImg']].forEach(([k,id])=>{const el=$(id);el.classList.toggle('on',t===k);el.setAttribute('aria-selected',t===k)});
  renderImg();
}
function renderImg(){
  const f=S.cur.tasks.find(t=>t.id===S.cur.focusTask&&!t.done)||S.cur.tasks.find(t=>t.id===S.cur.focusTask);
  const has=f&&IMGS.has(f.id);
  $('#imgDot').hidden=!(has&&S.settings.notesTab!=='img');
  const box=$('#imgBox');
  if(S.settings.notesTab!=='img'){return}
  if(!f)box.innerHTML='<div class="imgph">Clique em uma tarefa para colocá-la <b>em foco</b> e depois cole uma imagem com <b>Ctrl+V</b>.</div>';
  else if(!has)box.innerHTML=`<div class="imgph">Cole uma imagem com <b>Ctrl+V</b> para vincular a<br><b>${esc(f.text)}</b></div>`;
  else box.innerHTML=`<figure><img src="${IMGS.get(f.id)}" alt="Imagem da tarefa ${esc(f.text)}" id="imgMain"><figcaption>${esc(f.text)}</figcaption></figure><div class="row2"><button class="btn sm" data-i="zoom">Ampliar</button><button class="btn ghost sm" data-i="del">Remover imagem</button></div>`;
}
document.querySelectorAll('[data-tab]').forEach(b=>{if(b.classList.contains('tab2'))b.addEventListener('click',()=>setTab(b.dataset.tab))});
function zoomImg(url){
  const lb=document.createElement('div');lb.className='lbx';lb.innerHTML=`<img src="${url}" alt="">`;
  const close=()=>{document.removeEventListener('keydown',k,true);lb.remove()};
  const k=e=>{if(e.key==='Escape'){e.stopPropagation();close()}};
  document.addEventListener('keydown',k,true);lb.addEventListener('click',close);document.body.appendChild(lb);
}
$('#imgBox').addEventListener('click',e=>{
  const f=S.cur.tasks.find(t=>t.id===S.cur.focusTask);if(!f)return;
  if(e.target.closest('#imgMain')||e.target.closest('[data-i=zoom]')){if(IMGS.has(f.id))zoomImg(IMGS.get(f.id))}
  else if(e.target.closest('[data-i=del]')){dropImg(f.id);renderTasks()}
});
function attachImage(file){
  const f=S.cur.tasks.find(t=>t.id===S.cur.focusTask);
  if(!f){toast('Clique em uma tarefa para colocá-la em foco e cole de novo.');return}
  const had=IMGS.has(f.id);if(had)dropImg(f.id);
  IMGS.set(f.id,URL.createObjectURL(file));
  setTab('img');renderTasks();toast(had?'Imagem substituída.':'Imagem vinculada à tarefa em foco.');
}
function imgFrom(dt){
  if(!dt)return null;
  for(const it of dt.items||[])if(it.kind==='file'&&it.type.startsWith('image/'))return it.getAsFile();
  for(const f of dt.files||[])if(f.type.startsWith('image/'))return f;
  return null;
}
addEventListener('paste',e=>{const f=imgFrom(e.clipboardData);if(!f)return;e.preventDefault();attachImage(f)});
$('#notesCard').addEventListener('dragover',e=>{if(!dragId&&[...(e.dataTransfer?.types||[])].includes('Files'))e.preventDefault()});
$('#notesCard').addEventListener('drop',e=>{const f=imgFrom(e.dataTransfer);if(f){e.preventDefault();attachImage(f)}});
