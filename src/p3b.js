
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
