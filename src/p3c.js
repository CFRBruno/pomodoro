
/* ---------- painéis ---------- */
const panel=$('#panel'),bd=$('#bd');let panelKind=null;
function openPanel(k){panelKind=k;renderPanel();panel.classList.add('on');bd.classList.add('on');panel.scrollTop=0;setTimeout(()=>panel.querySelector('button,input')?.focus({preventScroll:true}),50)}
function closePanel(){panelKind=null;panel.classList.remove('on');bd.classList.remove('on')}
bd.addEventListener('click',closePanel);
addEventListener('keydown',e=>{if(e.key==='Escape'&&panelKind&&!popOpen())closePanel()});
$('#bSet').onclick=()=>openPanel('set');$('#bStats').onclick=()=>openPanel('stats');$('#bHist').onclick=()=>openPanel('hist');
function renderPanel(){const k=panelKind;if(!k)return;panel.innerHTML=k==='set'?settingsHTML():k==='stats'?statsHTML():histHTML();if(k==='set')bindSettings();if(k==='stats')bindStats();if(k==='hist')bindHist()}
const closeBtn=`<button class="ib" data-close aria-label="Fechar">${ICO_X}</button>`;
panel.addEventListener('click',e=>{if(e.target.closest('[data-close]'))closePanel()});
let toastT;function toast(m){const t=$('#toast');t.textContent=m;t.classList.add('on');clearTimeout(toastT);toastT=setTimeout(()=>t.classList.remove('on'),2600)}

/* --- configurações --- */
const THEMES=[['ember','Ember','terracota · neumorphism',['#C4552D','#E8A87C','#F4E9DC'],'#F4E9DC','#2A1614'],['zen','Ichigo Ichie','zen · washi',['#b03a2e','#2b2a28','#f6f1e6'],'#f6f1e6','#2b2a28'],['peach','Pêssego e menta','claro · vibrante',['#FF6B5B','#4CC9A6','#FFF8F0'],'#FFF8F0','#3a2f2a'],['night','Noite suave','escuro · âmbar',['#FFB547','#3DD6C6','#1B1F2B'],'#242938','#EDEFF5']];
const SOUNDS=[['sino','Sino'],['marimba','Marimba'],['gota','Gota d\'água']];
function dynHTML(){
  const st=S.settings,b=planBlocks(),tot=b.reduce((x,y)=>x+y,0),brk=st.breakAuto?autoBreak(tot):st.brk,validN=validCombos(tot);
  const totalT=tot+brk*(b.length-1)+st.longBreak;
  return `   <div class="crow"><label>Períodos</label><div class="chips" id="chPer">${[2,3,4,5,6].map(n=>`<button class="chip${b.length===n?' on':''}" data-n="${n}" ${validN[n]?'':'disabled'}>${n}</button>`).join('')}</div></div>
   <div class="crow"><label>Decaimento</label><div class="chips" id="chDec">${[0,5,10].map(d=>`<button class="chip${!st.custom&&st.decay===d?' on':''}" data-d="${d}" ${(validN[b.length]||[]).includes(d)&&!st.custom?'':'disabled'}>${d===0?'0':d+' min'}</button>`).join('')}</div></div>
   <div class="srow"><label for="sBrk">Intervalo</label><input type="range" id="sBrk" min="5" max="15" step="5" value="${brk}" ${st.breakAuto?'disabled':''}><output id="oBrk">${brk} min</output></div>
   <label class="chk"><input type="checkbox" id="optAuto" ${st.breakAuto?'checked':''}> Intervalo automático (5, 10 ou 15 min conforme o foco)</label>
   <div class="srow"><label for="sLong">Pausa longa</label><input type="range" id="sLong" min="10" max="45" step="5" value="${st.longBreak}"><output id="oLong">${st.longBreak} min</output></div>
   <div class="pv" aria-hidden="true">${b.map((m,i)=>`<i style="flex:${m}"></i>`+(i<b.length-1?`<u style="flex:${brk}"></u>`:`<u style="flex:${st.longBreak}"></u>`)).join('')}</div>
   <div class="sum">Blocos: <b>${b.join(' · ')}</b><br>Pausas: <b>${brk} min</b> · Pausa longa: <b>${st.longBreak} min</b> · Total: <b>${fmtMin(totalT)}</b></div>
   <div class="note">Ajuste cada bloco manualmente (múltiplos de 5, de 5 a 90 min):</div>
   <div class="blocks" id="blk">${b.map((m,i)=>`<label>${i+1}<input class="num" type="number" min="5" max="90" step="5" value="${m}" data-i="${i}"></label>`).join('')}${st.custom?'<button class="btn ghost sm" id="bRecalc">Recalcular</button>':''}</div>
   <div class="note" id="applyNote">${T.status==='idle'&&T.idx===0?'As mudanças já valem para o timer.':'Há um timer em andamento: as mudanças valem para a próxima sessão.'}</div>
   <div class="row2"><button class="btn sm" id="bReset">Reiniciar timer com estas configurações</button><button class="btn ghost sm" id="bNew">Encerrar sessão e começar outra</button></div>`;
}
function settingsHTML(){
  const st=S.settings,b=planBlocks(),tot=b.reduce((x,y)=>x+y,0),brk=st.breakAuto?autoBreak(tot):st.brk,validN=validCombos(tot);
  const totalT=tot+brk*(b.length-1)+st.longBreak;
  return `<h2>Configurações ${closeBtn}</h2>
  <div class="sec"><h4>Aparência</h4><div class="themes">${THEMES.map(t=>`<button class="th${st.theme===t[0]?' on':''}" data-theme="${t[0]}" style="background:${t[4]};color:${t[5]}"><span class="sw">${t[3].map(c=>`<i style="background:${c}"></i>`).join('')}</span><b>${t[1]}</b><small style="color:var(--dim)">${t[2]}</small></button>`).join('')}</div>
   <label class="chk" style="margin-top:14px"><input type="checkbox" id="optTl" ${st.timeline?'checked':''}> Mostrar linha do tempo dos blocos no timer</label></div>
  <div class="sec"><h4>Sessão de foco</h4>
   <label class="chk"><input type="checkbox" id="optAutoSetup" ${st.autoSetup?'checked':''}> Ajustar o resto automaticamente ao definir o foco total</label>
   <div class="srow"><label for="sTotal">Foco total</label><input type="range" id="sTotal" min="30" max="240" step="5" value="${tot}"><output id="oTotal">${fmtMin(tot)}</output></div>
   <div id="dyn">${dynHTML()}</div></div>
  <div class="sec"><h4>Aviso sonoro</h4>
   <div class="row2" style="margin-bottom:14px">${SOUNDS.map(s=>`<button class="btn sm${st.sound===s[0]?' p':''}" data-sound="${s[0]}">${s[1]}</button>`).join('')}</div>
   <div class="srow"><label for="sVol">Volume</label><input type="range" id="sVol" min="0" max="1" step="0.05" value="${st.volume}"><output id="oVol">${Math.round(st.volume*100)}%</output></div>
   <div class="row2" style="margin-bottom:12px"><button class="btn sm" id="bTest">Testar som</button></div>
   <label class="chk"><input type="checkbox" id="optRep" ${st.repeat?'checked':''}> O aviso toca por 10 s (ou até você clicar). Repetir a cada 1 min, até 3 vezes, se eu não clicar</label></div>
  <div class="sec"><h4>Conforto</h4>
   <label class="chk"><input type="checkbox" id="optCur" ${st.customCursor?'checked':''}> Cursor do mouse personalizado</label>
   <label class="chk"><input type="checkbox" id="optCtx" ${st.noCtx?'checked':''}> Desativar o menu do botão direito</label></div>
  <div class="sec"><h4>Dados</h4><div class="note">Tudo fica salvo neste navegador. Exporte um backup para levar a outro dispositivo.</div>
   <div class="row2"><button class="btn sm" id="bExp">Exportar</button><button class="btn sm" id="bImp">Importar</button><button class="btn ghost sm" id="bWipe">Apagar tudo</button><input type="file" id="fImp" accept="application/json" hidden></div></div>`;
}
function applySettings(){
  const st=S.settings;
  if(T.status==='idle'&&T.idx===0)T.plan=buildPhases();
  save();renderTimer();renderTime();
}
function bindSettings(){
  const st=S.settings,q=s=>panel.querySelector(s);
  panel.querySelectorAll('[data-theme]').forEach(b=>b.onclick=()=>{st.theme=b.dataset.theme;document.documentElement.dataset.theme=st.theme;applyCursor();save();renderPanel()});
  q('#optTl').onchange=e=>{st.timeline=e.target.checked;save();renderTimer()};
  const live=(id,out,fmt)=>{const i=q(id),o=q(out);i.oninput=()=>{o.textContent=fmt(+i.value)};return i};
  const total=()=>planBlocks().reduce((a,b)=>a+b,0);
  const syncTotal=()=>{const F=total();q('#sTotal').value=F;q('#oTotal').textContent=fmtMin(F)};
  const renderDyn=()=>{q('#dyn').innerHTML=dynHTML();bindDyn()};
  const refresh=()=>{applySettings();syncTotal();renderDyn()};
  const sT=q('#sTotal');
  sT.oninput=()=>{ // atualiza todos os números enquanto arrasta
    const F=clamp(M5(+sT.value),30,240);st.total=F;st.custom=null;
    if(st.autoSetup)Object.assign(st,autoPlan(F));else{const[n,d]=nearestValid(F,st.periods,st.decay);st.periods=n;st.decay=d}
    applySettings();q('#oTotal').textContent=fmtMin(total());renderDyn();
  };
  q('#optAutoSetup').onchange=e=>{st.autoSetup=e.target.checked;save();if(st.autoSetup){const F=total();st.total=F;st.custom=null;Object.assign(st,autoPlan(F));refresh()}};
  function bindDyn(){
    panel.querySelectorAll('#chPer [data-n]').forEach(b=>b.onclick=()=>{const F=total();const[n,d]=nearestValid(F,+b.dataset.n,st.decay);st.total=F;st.custom=null;st.periods=n;st.decay=d;refresh()});
    panel.querySelectorAll('#chDec [data-d]').forEach(b=>b.onclick=()=>{st.decay=+b.dataset.d;st.custom=null;refresh()});
    const sB=live('#sBrk','#oBrk',v=>v+' min');sB.onchange=()=>{st.brk=clamp(M5(+sB.value),5,15);refresh()};
    q('#optAuto').onchange=e=>{st.breakAuto=e.target.checked;if(!st.breakAuto)st.brk=autoBreak(total());refresh()};
    const sL=live('#sLong','#oLong',v=>v+' min');sL.onchange=()=>{st.longBreak=+sL.value;refresh()};
    q('#blk').addEventListener('change',e=>{
      if(!e.target.matches('.num'))return;
      const arr=[...q('#blk').querySelectorAll('.num')].map(i=>clamp(M5(+i.value)||5,5,90));
      st.custom=arr;st.total=arr.reduce((a,b)=>a+b,0);st.periods=arr.length;refresh();
    });
    const rc=q('#bRecalc');if(rc)rc.onclick=()=>{st.custom=null;const F=clamp(M5(st.total),30,240);const[n,d]=nearestValid(F,st.periods,st.decay);st.total=F;st.periods=n;st.decay=d;refresh()};
    q('#bReset').onclick=async()=>{const r=await askBox({title:'Reiniciar o timer?',text:'O timer volta para o bloco 1 com as configurações atuais. O bloco em andamento é descartado. Tarefas e anotações são mantidas.',ok:'Reiniciar timer'});if(!r.ok)return;tReset();renderPanel();toast('Timer reiniciado.')};
    q('#bNew').onclick=async()=>{await newSessionClick();if(panelKind==='set')renderPanel()};
  }
  bindDyn();
  panel.querySelectorAll('[data-sound]').forEach(b=>b.onclick=()=>{st.sound=b.dataset.sound;save();playSound(st.sound,st.volume);renderPanel()});
  const v=q('#sVol');v.oninput=()=>{q('#oVol').textContent=Math.round(v.value*100)+'%'};v.onchange=()=>{st.volume=+v.value;save();playSound(st.sound,st.volume)};
  q('#bTest').onclick=()=>{ac();playSound(st.sound,st.volume)};
  q('#optCur').onchange=e=>{st.customCursor=e.target.checked;save();applyCursor()};
  q('#optCtx').onchange=e=>{st.noCtx=e.target.checked;save()};
  q('#optRep').onchange=e=>{st.repeat=e.target.checked;save()};
  q('#bExp').onclick=()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(S,null,1)],{type:'application/json'}));a.download='foco-backup-'+key(new Date())+'.json';a.click()};
  q('#bImp').onclick=()=>q('#fImp').click();
  q('#fImp').onchange=e=>{const f=e.target.files[0];if(!f)return;f.text().then(async t=>{let d;try{d=JSON.parse(t);if(!d.settings||!d.cur)throw 0}catch(_){toast('Arquivo inválido.');return}const r=await askBox({title:'Importar backup?',text:'Os dados atuais serão substituídos pelos do arquivo.',ok:'Importar'});if(r.ok){localStorage.setItem(LS,JSON.stringify(d));location.reload()}})};
  q('#bWipe').onclick=async()=>{const r=await askBox({title:'Apagar tudo?',text:'Todas as sessões, tarefas, notas e estatísticas deste navegador serão apagadas. Isso não pode ser desfeito.',ok:'Apagar tudo'});if(r.ok){localStorage.removeItem(LS);location.reload()}};
}

/* --- estatísticas --- */
const key=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
let statTab='week';
function statsData(){
  const now=new Date(),byDay={};
  S.log.forEach(l=>{const k=key(new Date(l.t));byDay[k]=(byDay[k]||0)+l.m});
  let bars=[],from,to;
  if(statTab==='day'){
    from=new Date(now.getFullYear(),now.getMonth(),now.getDate());to=new Date(+from+864e5);
    const hrs=Array(24).fill(0);S.log.forEach(l=>{if(l.t>=+from&&l.t<+to)hrs[new Date(l.t).getHours()]+=l.m});
    for(let h=6;h<24;h++)bars.push([h%3===0?h+'h':'',hrs[h],`${h}h: ${fmtMin(hrs[h])}`]);
  }else if(statTab==='week'){
    const dow=(now.getDay()+6)%7;from=new Date(now.getFullYear(),now.getMonth(),now.getDate()-dow);to=new Date(+from+7*864e5);
    ['seg','ter','qua','qui','sex','sáb','dom'].forEach((n,i)=>{const d=new Date(+from+i*864e5);bars.push([n,byDay[key(d)]||0,`${n}: ${fmtMin(byDay[key(d)]||0)}`])});
  }else{
    from=new Date(now.getFullYear(),now.getMonth(),1);to=new Date(now.getFullYear(),now.getMonth()+1,1);
    const n=Math.round((+to-+from)/864e5);
    for(let i=1;i<=n;i++){const d=new Date(from.getFullYear(),from.getMonth(),i);bars.push([i%5===0||i===1?String(i):'',byDay[key(d)]||0,`dia ${i}: ${fmtMin(byDay[key(d)]||0)}`])}
  }
  const total=S.log.filter(l=>l.t>=+from&&l.t<+to).reduce((a,l)=>a+l.m,0);
  const all=[...S.sessions,S.cur].filter(s=>s.focusMin>0&&s.createdAt>=+from&&s.createdAt<+to).length;
  const days=new Set(S.log.filter(l=>l.t>=+from&&l.t<+to).map(l=>key(new Date(l.t)))).size;
  return{bars,total,sessions:all,days};
}
function statsHTML(){
  const d=statsData(),mx=Math.max(1,...d.bars.map(b=>b[1]));
  return `<h2>Estatísticas ${closeBtn}</h2>
  <div class="tabs" role="tablist">${[['day','Dia'],['week','Semana'],['month','Mês']].map(t=>`<button class="tab${statTab===t[0]?' on':''}" data-tab="${t[0]}" role="tab">${t[1]}</button>`).join('')}</div>
  <div class="big"><div><b>${fmtMin(d.total)}</b>de foco</div><div><b>${d.sessions}</b>sessões</div>${statTab!=='day'?`<div><b>${d.days?fmtMin(d.total/d.days):'0 min'}</b>média por dia ativo</div>`:''}</div>
  <div class="cols">${d.bars.map(b=>`<div class="col${b[1]?'':' z'}" title="${b[2]}"><i style="height:${b[1]?Math.max(4,b[1]/mx*100):3}%"></i><s>${b[0]}</s></div>`).join('')}</div>
  <div class="note" style="margin-top:14px">Conta os minutos de foco realmente cumpridos (um bloco pulado conta só o tempo decorrido).</div>`;
}
function bindStats(){panel.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>{statTab=b.dataset.tab;renderPanel()})}

/* --- sessões anteriores --- */
let openSess=null;
const fmtDate=t=>new Date(t).toLocaleDateString('pt-BR',{weekday:'short',day:'2-digit',month:'short'})+' · '+new Date(t).toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'});
function histHTML(){
  const all=[S.cur,...S.sessions.slice().reverse()];
  return `<h2>Sessões ${closeBtn}</h2><div class="note">Cada sessão guarda suas tarefas e anotações.</div>`+all.map((s,i)=>{
    const cur=s===S.cur,done=s.tasks.filter(t=>t.done).length,o=openSess===s.id;
    return `<div class="sess"><button data-s="${s.id}" aria-expanded="${o}"><span class="d">${cur?'Sessão atual':fmtDate(s.createdAt)}</span><span class="m">${fmtMin(s.focusMin)} de foco · ${done}/${s.tasks.length} tarefas</span></button>${o?`<div class="det">${cur?'<div class="note">Edite na tela inicial.</div>':''}${s.tasks.length?`<ul>${s.tasks.map(t=>`<li class="${t.done?'dn':''}">${t.done?'✓':'○'} ${esc(t.text)}</li>`).join('')}</ul>`:'<div class="empty">Sem tarefas.</div>'}${s.notes.trim()?`<pre>${esc(s.notes)}</pre>`:'<div class="empty">Sem anotações.</div>'}<div class="row2">${s.notes.trim()?`<button class="btn sm" data-copy="${s.id}">Copiar notas</button>`:''}${cur?'':`<button class="btn sm" data-reuse="${s.id}">Trazer pendentes para a sessão atual</button><button class="btn ghost sm" data-del="${s.id}">Excluir</button>`}</div></div>`:''}</div>`;
  }).join('');
}
function bindHist(){
  const find=id=>[S.cur,...S.sessions].find(s=>s.id===id);
  panel.querySelectorAll('[data-s]').forEach(b=>b.onclick=()=>{openSess=openSess===b.dataset.s?null:b.dataset.s;renderPanel()});
  panel.querySelectorAll('[data-copy]').forEach(b=>b.onclick=()=>{navigator.clipboard?.writeText(find(b.dataset.copy).notes).then(()=>toast('Notas copiadas.'),()=>toast('Não foi possível copiar.'))});
  panel.querySelectorAll('[data-reuse]').forEach(b=>b.onclick=()=>{const s=find(b.dataset.reuse),n=s.tasks.filter(t=>!t.done).map(t=>({id:uid(),text:t.text,done:false}));S.cur.tasks.push(...n);save();renderTasks();toast(n.length+' tarefa(s) trazida(s).')});
  panel.querySelectorAll('[data-del]').forEach(b=>b.onclick=async()=>{const r=await askBox({title:'Excluir esta sessão?',text:'As tarefas e anotações dela serão apagadas. Os minutos continuam nas estatísticas.',ok:'Excluir'});if(r.ok){S.sessions=S.sessions.filter(s=>s.id!==b.dataset.del);openSess=null;save();renderPanel()}});
}

/* ---------- início ---------- */
document.documentElement.dataset.theme=S.settings.theme;applyCursor();
$('#notes').value=S.cur.notes||'';
// recupera timer após recarregar
if(T.status==='running'&&Date.now()>=T.endAt){const ph=phase();if(ph.k==='focus')logFocus(ph.m);T.status=T.idx>=T.plan.length-1?'finished':'await';T.endAt=0}
renderTasks();setTab(S.settings.notesTab==='img'?'img':'notes');renderTimer();renderTime();
let worker=null;
try{worker=new Worker(URL.createObjectURL(new Blob(['setInterval(()=>postMessage(0),250)'],{type:'text/javascript'})));worker.onmessage=tick}catch(e){setInterval(tick,250)}
document.addEventListener('visibilitychange',tick);
</script>
</body>
</html>
