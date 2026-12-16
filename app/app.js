(()=>{
const D=window.DATA,CAP=12,PW=34,GAP=3,KEY='eletrica.v1';
const $=s=>document.querySelector(s);
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const fmt=(n,d=1)=>Number(n).toLocaleString('pt-BR',{maximumFractionDigits:d,minimumFractionDigits:0});
let S=load();
function load(){const def={padrao:'neo',volt:220,it:[],bays:[[]],seq:1,nr:{}};try{return Object.assign(def,JSON.parse(localStorage.getItem(KEY)||'{}'))}catch(e){return def}}
function save(){try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}}
function toast(t){const e=$('#toast');e.textContent=t;e.classList.add('on');clearTimeout(toast.t);toast.t=setTimeout(()=>e.classList.remove('on'),1800)}
let tab='calc';
let F={nome:'Chuveiro 5500 W',pot:5500,dist:15,poles:2,volt:220,fp:1,metodo:'B1',agrup:1,temp:30,min:2.5,mol:true,cont:true,excl:true,minIn:0,
 material:'COBRE',isol:'PVC',ref:'Ref1',disp:'T',distEixos:0};

/* ---------- cálculo: motor em calc.js ---------- */
const calc=f=>window.ENG.dimensionar(f,D);

/* ---------- cargas e fases ---------- */
const pairs=['RS','ST','TR'];
function loads(){const l={R:0,S:0,T:0},nm={R:0,S:0,T:0};
 S.it.forEach(c=>{if(!c.ib||!c.fase||c.k==='dr'||c.k==='dps')return;[...c.fase].forEach(p=>{l[p]+=c.ib;if(c.fase.length==1)nm[p]+=c.ib})});
 const a=nm.R,b=nm.S,c=nm.T,N=Math.sqrt(Math.max(0,a*a+b*b+c*c-a*b-b*c-a*c));
 const avg=(l.R+l.S+l.T)/3,mx=Math.max(l.R,l.S,l.T);
 return{l,N,avg,mx,imb:avg>0?(mx-avg)/avg*100:0};
}
function lightest(poles){const {l}=loads();
 if(poles>=3)return'RST';
 if(poles==2)return pairs.slice().sort((x,y)=>(l[x[0]]+l[x[1]])-(l[y[0]]+l[y[1]]))[0];
 return['R','S','T'].sort((x,y)=>l[x]-l[y])[0];}
function balance(){
 const its=S.it.filter(c=>c.ib&&c.poles<3&&(c.k==='dj'||c.k==='smart')).sort((a,b)=>b.ib-a.ib);
 its.forEach(c=>c.fase=null);
 its.forEach(c=>c.fase=lightest(c.poles));
 save();
}
function organize(){
 const ord={dps:0,dr:1,dj:2,smart:2};
 const all=S.it.slice().sort((a,b)=>(ord[a.k]-ord[b.k])||String(a.fase||'').localeCompare(String(b.fase||''))||a.nome.localeCompare(b.nome));
 S.bays=[[]];let used=0;
 all.forEach(c=>{if(used+c.poles>CAP){S.bays.push([]);used=0}S.bays[S.bays.length-1].push(c.id);used+=c.poles});
 save();
}
function sync(){const ids=new Set(S.it.map(c=>c.id));
 S.bays=(S.bays&&S.bays.length?S.bays:[[]]).map(b=>b.filter(i=>ids.has(i)));
 const placed=new Set(S.bays.flat());
 S.it.forEach(c=>{if(!placed.has(c.id)){
  let bi=S.bays.findIndex(b=>poles(b)+c.poles<=CAP);
  if(bi<0){S.bays.push([]);bi=S.bays.length-1}
  S.bays[bi].push(c.id)}});
}
function poles(bay){return bay.reduce((a,i)=>a+(S.it.find(c=>c.id===i)?.poles||0),0)}
function addItem(o){const c=Object.assign({id:'c'+(S.seq++),k:'dj',nome:'Circuito',poles:1,In:20,ib:0,fase:null},o);
 if((c.k==='dj'||c.k==='smart')&&!c.fase)c.fase=lightest(c.poles);
 S.it.push(c);sync();save();return c}

/* ---------- navegação ---------- */
function setTab(t){tab=t;document.querySelectorAll('#nav button').forEach(b=>b.classList.toggle('on',b.dataset.tab===t));({calc:vCalc,quadro:vQuadro,mont:vMont,normas:vNormas,cfg:vCfg})[t]();window.scrollTo(0,0)}
function seg(name,opts,val){return`<div class="seg" data-seg="${name}">${opts.map(([v,l])=>`<button data-v="${v}" class="${String(v)===String(val)?'on':''}">${l}</button>`).join('')}</div>`}

/* ---------- tela: calcular ---------- */
const E=window.ENG;
// mantém método e disposição válidos para o número de condutores carregados
function fixMetodo(){const n=F.poles==3?3:2;
 if(!E.metodos.find(m=>m.id===F.metodo&&m.n.includes(n)))F.metodo='B1';
 const d=E.disps[F.metodo+n];F.disp=d?d[0][0]:'T';}
function vCalc(){
 $('#main').innerHTML=`
 <h2>Equipamento</h2>
 <div class="card">
  <label>Modelo rápido</label>
  <select id="preset"><option value="">Personalizado</option>${D.presets.map((p,i)=>`<option value="${i}">${p.n}</option>`).join('')}</select>
  <label>Nome do circuito</label><input id="f_nome" value="${esc(F.nome)}">
  <div class="row"><div><label>Potência (W)</label><input id="f_pot" type="number" inputmode="decimal" value="${F.pot}"></div>
  <div><label>Distância (m)</label><input id="f_dist" type="number" inputmode="decimal" value="${F.dist}"></div></div>
  <label>Tensão</label>${seg('volt',[[127,'127 V'],[220,'220 V']],F.volt)}
  <label>Circuito</label>${seg('poles',[[1,'Mono (F+N)'],[2,'Bi (F+F)'],[3,'Tri']],F.poles)}
  <p class="muted">No trifásico a tensão escolhida é entre fases.</p>
 </div>
 <h2>Instalação</h2>
 <div class="card">
  <label>Método de instalação</label>
  <select id="f_metodo">${E.metodos.filter(m=>m.n.includes(F.poles==3?3:2)).map(m=>`<option value="${m.id}">${m.t}</option>`).join('')}</select>
  ${E.disps[F.metodo+(F.poles==3?3:2)]?`<label>Disposição dos cabos</label>${seg('disp',E.disps[F.metodo+(F.poles==3?3:2)],F.disp)}`:''}
  <div class="row"><div><label>Condutor</label>${seg('material',[['COBRE','Cobre'],['AL','Alumínio']],F.material)}</div>
  <div><label>Isolação</label>${seg('isol',[['PVC','PVC 70°'],['EPR','EPR 90°']],F.isol)}</div></div>
  <div class="row"><div><label>Fator de potência</label><input id="f_fp" type="number" step="0.05" value="${F.fp}"></div>
  <div><label>Temp. ${F.metodo=='D'?'do solo':'ambiente'} °C</label><input id="f_temp" type="number" value="${F.temp}"></div></div>
  <label>Circuito exclusivo</label>${seg('excl',[[1,'Sim'],[0,'Não']],F.excl?1:0)}
  ${F.excl?'':`<label>Circuitos agrupados</label><input id="f_agrup" type="number" min="1" max="20" value="${F.agrup}">
  <label>Como estão agrupados</label><select id="f_ref">${E.refsAgrup.map(([k,t])=>`<option value="${k}">${t}</option>`).join('')}</select>`}
  <label>Carga contínua (chuveiro, wallbox, ar-cond.)</label>${seg('cont',[[1,'Sim'],[0,'Não']],F.cont?1:0)}
  <div class="row"><div><label>Seção mínima</label><select id="f_min">${[1.5,2.5,4,6,10].map(s=>`<option ${s==F.min?'selected':''}>${s}</option>`).join('')}</select></div>
  <div><label>Área molhada / DR</label>${seg('mol',[[1,'Sim'],[0,'Não']],F.mol?1:0)}</div></div>
  <label>Distância entre eixos dos condutores (mm)</label><input id="f_de" type="number" step="0.5" value="${F.distEixos||''}" placeholder="automático: cabos encostados">
  <p class="muted">Usada só na reatância da queda de tensão. Em eletroduto, deixe em branco.</p>
 </div>
 <h2>Resultado</h2><div id="res"></div>`;
 $('#f_metodo').value=F.metodo;if($('#f_ref'))$('#f_ref').value=F.ref;res();
}
function res(){
 const r=calc(F),e=$('#res');if(!e)return;
 if(!r.Ib){e.innerHTML='<div class="card muted">Informe potência e tensão.</div>';return}
 if(!r.ok){
  const pq=r.porIz?`O cabo de ${fmt(r.porIz.s,1)} mm² aguenta a corrente, mas a queda passa de ${D.limQueda}%.`:'';
  e.innerHTML=`<div class="card" style="border-color:var(--bad)"><b class="bad">Sem solução na tabela.</b><p class="muted">Corrente de projeto ${fmt(r.Ib)} A${r.In?', disjuntor '+r.In+' A':''}. ${r.semTabela?'Esta combinação de método, material e número de condutores não existe na tabela.':pq+' Reduza a distância, aumente a seção mínima ou divida a carga.'}</p></div>`;return}
 e.innerHTML=`<div class="card hl"><div class="row">
  <div><div class="muted">CABO</div><div class="big">${fmt(r.s,1)}<small style="font-size:14px"> mm²</small></div></div>
  <div><div class="muted">DISJUNTOR</div><div class="big">${r.In}<small style="font-size:14px"> A</small></div></div></div>
  <div class="kv"><span>Corrente de projeto Ib</span><b>${fmt(r.Ib,2)} A</b></div>
  <div class="kv"><span>Corrente da tabela</span><b>${fmt(r.i0,1)} A (${F.metodo}, ${r.n} cond.)</b></div>
  <div class="kv"><span>Capacidade corrigida Iz</span><b>${fmt(r.Iz,1)} A</b></div>
  <div class="kv"><span>Fator de temperatura</span><b>${fmt(r.ft,2)} (${F.temp} °C, ${r.local})</b></div>
  <div class="kv"><span>Fator de agrupamento</span><b>${fmt(r.fa,2)}${F.excl?' (exclusivo)':' ('+F.agrup+' circ.)'}</b></div>
  <div class="kv"><span>Disjuntor máximo p/ este cabo</span><b>${r.Inmax} A</b></div>
  <div class="kv"><span>Queda de tensão</span><b class="${r.pct>3?'warn':'ok'}">${fmt(r.pct,2)} % (${fmt(r.dv,1)} V)</b></div>
  <div class="kv"><span>R e X do condutor</span><b>${fmt(r.Rca,3)} + j${fmt(r.XL,3)} Ω/km</b></div>
  <div class="kv"><span>Curva sugerida</span><b>${F.cont?'C':'B / C'}</b></div>
  <div style="margin-top:8px"><span class="tag ok">Ib ${fmt(r.Ib)} ≤ In ${r.In} ≤ Iz ${fmt(r.Iz)}</span>
  ${r.porQueda?`<span class="tag warn">subiu de ${fmt(r.secaoIz,1)} mm² por causa da queda</span>`:''}
  ${F.mol?'<span class="tag ok">DR 30 mA obrigatório</span>':'<span class="tag warn">DR 30 mA recomendado</span>'}
  ${F.excl?'<span class="tag ok">circuito exclusivo</span>':''}</div>
  <div style="margin-top:10px"><button class="btn cta" data-act="save">+ Salvar no quadro</button></div></div>
  <div class="card muted">Condutor de proteção (PE): ${r.s<=16?fmt(r.s,1):fmt(Math.max(16,r.s/2),1)} mm². Neutro do mesmo tamanho da fase em circuito monofásico.</div>`;
}

/* ---------- tela: quadro ---------- */
function vQuadro(){
 const L=loads(),cs=S.it.filter(c=>c.k==='dj'||c.k==='smart');
 const max=Math.max(1,L.l.R,L.l.S,L.l.T),cls=L.imb<=10?'ok':L.imb<=20?'warn':'bad';
 const bar=(p,col)=>`<div class="bar"><i style="width:${L.l[p]/max*100}%;background:${col}"></i><span>${p} · ${fmt(L.l[p])} A</span></div>`;
 $('#main').innerHTML=`
 <h2>Balanceamento de fases</h2>
 <div class="card">
  ${bar('R','#121212')}${bar('S','#e5484d')}${bar('T','#cfcfcf')}
  <div class="kv"><span>Desequilíbrio</span><b class="${cls}">${fmt(L.imb)} %</b></div>
  <div class="kv"><span>Corrente de neutro (monofásicos)</span><b>${fmt(L.N)} A</b></div>
  <p class="muted">Meta do app: até 10%. Cargas eletrônicas (LED, inversores) elevam a corrente de neutro por harmônicas.</p>
  <button class="btn cta" data-act="balance">Balancear automaticamente</button>
 </div>
 <h2>Circuitos (${cs.length})</h2>
 ${cs.length?cs.map(c=>`<div class="card" data-act="edit" data-id="${c.id}"><div class="row" style="align-items:center"><div><b>${esc(c.nome)}</b><div class="muted">${c.pot?fmt(c.pot)+' W · ':''}${c.s?fmt(c.s)+' mm² · ':''}${c.In} A · ${c.poles}P</div></div>
  <div style="text-align:right;flex:none">${[...(c.fase||'')].map(p=>`<span class="ph ${p}"></span>`).join('')}<span class="muted">${c.fase||'—'}</span></div></div></div>`).join(''):'<div class="card muted">Nenhum circuito ainda. Calcule um e toque em “Salvar no quadro”.</div>'}
 <h2>Lista de materiais</h2>
 <div class="card">${materials()||'<span class="muted">Vazia.</span>'}<p class="muted">Cabos com +10% de sobra, contando fase(s), neutro e terra por circuito.</p></div>`;
}
function materials(){
 const cab={},dj={};let dr=0;
 S.it.forEach(c=>{
  if(c.k==='dj'||c.k==='smart'){
   if(c.s&&c.dist){const n=c.poles==3?5:3;cab[c.s]=(cab[c.s]||0)+c.dist*n}
   const key=`${c.k==='smart'?'Inteligente ':'Disjuntor '}${c.poles}P ${c.In} A`;dj[key]=(dj[key]||0)+1;
   if(c.mol)dr++;
  }else{const key=`${c.k==='dr'?'DR':'DPS'} ${c.poles}P ${c.In} ${c.k==='dr'?'A':'kA'}`;dj[key]=(dj[key]||0)+1}
 });
 let h='';
 Object.keys(cab).sort((a,b)=>a-b).forEach(s=>h+=`<div class="kv"><span>Cabo ${fmt(s)} mm²</span><b>${Math.ceil(cab[s]*1.1)} m</b></div>`);
 Object.keys(dj).forEach(k=>h+=`<div class="kv"><span>${k}</span><b>${dj[k]} un</b></div>`);
 if(dr)h+=`<div class="kv"><span>Circuitos que exigem DR 30 mA</span><b>${dr}</b></div>`;
 return h;
}

/* ---------- tela: montagem ---------- */
function modHTML(c){
 const t=c.k==='dr'?'DR':c.k==='dps'?'DPS':'C'+c.In;
 const sub=c.k==='dr'?c.In+'A':c.k==='dps'?c.In+'kA':c.k==='smart'?'📶':[...(c.fase||'')].map(p=>`<span class="ph ${p}" style="width:8px;height:8px"></span>`).join('');
 return`<div class="mod ${c.k==='smart'?'smart':''}" data-id="${c.id}" style="width:${c.poles*PW+(c.poles-1)*GAP}px"><b>${t}</b>${sub}<div class="n">${esc(c.nome)}</div></div>`;
}
function vMont(){
 sync();
 const L=loads();
 $('#main').innerHTML=`
 <div class="muted" style="margin-bottom:8px">Toque (ou clique) para editar. Segure e arraste para mudar de lugar, na mesma baia ou em outra.</div>
 <div class="board" id="board">${S.bays.map((b,i)=>`<div class="bay" data-bay="${i}"><span class="bay-lbl">BAIA ${i+1} · ${poles(b)}/${CAP}P</span>${b.map(id=>S.it.find(c=>c.id===id)).filter(Boolean).map(modHTML).join('')}</div>`).join('')}</div>
 <div class="row"><button class="btn ghost" data-act="addbay">+ Baia</button><button class="btn" data-act="delbay">− Baia vazia</button></div>
 <h2>Painel</h2>
 <div class="card">${['R','S','T'].map(p=>`<div class="kv"><span><span class="ph ${p}"></span>Fase ${p}</span><b>${fmt(L.l[p])} A</b></div>`).join('')}
 <div class="kv"><span>Desequilíbrio</span><b class="${L.imb<=10?'ok':L.imb<=20?'warn':'bad'}">${fmt(L.imb)} %</b></div>
 ${obs()}</div>
 <div class="fab"><button class="btn cta" data-act="add">+ Equipamento</button> <button class="btn" style="background:#0b0a14" data-act="size">Dimensionar</button></div>`;
 bindDrag();
}
function obs(){
 const o=[],cs=S.it.filter(c=>c.k==='dj'||c.k==='smart');
 cs.forEach(c=>{
  if(c.ib&&c.ib>c.In)o.push(`<span class="bad">${esc(c.nome)}: carga de ${fmt(c.ib)} A acima do disjuntor de ${c.In} A</span>`);
  else if(c.ib&&c.cont&&c.In<c.ib*D.margemCont)o.push(`<span class="warn">${esc(c.nome)}: disjuntor de ${c.In} A quase no limite da carga (${fmt(c.ib)} A)</span>`);
  if(c.s&&c.Iz&&c.In>c.Iz)o.push(`<span class="bad">${esc(c.nome)}: disjuntor de ${c.In} A acima da capacidade do cabo (${fmt(c.Iz)} A)</span>`);
  if(!c.ib)o.push(`<span class="muted">${esc(c.nome)}: carga não informada, sem conferência</span>`);
 });
 if(cs.length&&!S.it.some(c=>c.k==='dr'))o.push('<span class="warn">Sem DR no quadro</span>');
 if(cs.length&&!S.it.some(c=>c.k==='dps'))o.push('<span class="warn">Sem DPS no quadro</span>');
 return`<p class="muted" style="margin-top:8px">${o.length?o.join('<br>'):'<span class="ok">Sem alertas.</span>'}</p>`;
}

/* ---------- arrastar: mouse e toque ---------- */
let noScroll=false;
document.addEventListener('touchmove',e=>{if(noScroll)e.preventDefault()},{passive:false});
function bindDrag(){
 const board=$('#board');if(!board)return;
 let st=null,ind=null;
 board.querySelectorAll('.mod[data-id]').forEach(m=>m.addEventListener('pointerdown',down));

 function down(e){
  if(e.pointerType==='mouse'&&e.button!==0)return;
  const m=e.currentTarget;
  st={id:m.dataset.id,el:m,sx:e.clientX,sy:e.clientY,pt:e.pointerType,pid:e.pointerId,on:false,tap:true};
  m.addEventListener('pointermove',move);
  m.addEventListener('pointerup',up);
  m.addEventListener('pointercancel',up);
  if(e.pointerType!=='mouse')st.timer=setTimeout(()=>{if(st)start(e.clientX,e.clientY)},300);
 }
 function start(x,y){
  const m=st.el,r=m.getBoundingClientRect();
  try{m.setPointerCapture(st.pid)}catch(_){}
  const g=m.cloneNode(true);g.classList.add('dragg');
  g.style.width=r.width+'px';g.style.height=r.height+'px';
  document.body.appendChild(g);
  ind=document.createElement('div');ind.className='ins';document.body.appendChild(ind);
  st.g=g;st.ox=x-r.left;st.oy=y-r.top;st.on=true;st.tap=false;noScroll=true;
  m.classList.add('held');
  if(navigator.vibrate)try{navigator.vibrate(12)}catch(_){}
  at(x,y);
 }
 function move(e){
  if(!st)return;
  const d=Math.hypot(e.clientX-st.sx,e.clientY-st.sy);
  if(!st.on){
   if(st.pt==='mouse'){if(d>5)start(e.clientX,e.clientY)}
   else if(d>12){clearTimeout(st.timer);off(false)}
   if(!st||!st.on)return;
  }
  e.preventDefault();
  at(e.clientX,e.clientY);
  const vh=innerHeight;
  if(e.clientY<90)scrollBy(0,-12);else if(e.clientY>vh-110)scrollBy(0,12);
 }
 function up(e){
  if(!st)return;
  clearTimeout(st.timer);
  const was=st.on,id=st.id,tap=st.tap;
  if(was){const t=target(e.clientX,e.clientY);off(true);if(t)drop(id,t.bay,t.idx)}
  else{off(false);if(tap)editSheet(id)}
 }
 function off(){
  if(!st)return;
  noScroll=false;
  if(st.g)st.g.remove();
  if(ind){ind.remove();ind=null}
  st.el.classList.remove('held');
  try{st.el.releasePointerCapture(st.pid)}catch(_){}
  st.el.removeEventListener('pointermove',move);
  st.el.removeEventListener('pointerup',up);
  st.el.removeEventListener('pointercancel',up);
  board.querySelectorAll('.bay').forEach(b=>b.classList.remove('over'));
  st=null;
 }
 function target(x,y){
  const bays=[...board.querySelectorAll('.bay')];
  let bay=bays.find(b=>{const r=b.getBoundingClientRect();return y>=r.top&&y<=r.bottom&&x>=r.left-40&&x<=r.right+40});
  if(!bay){ // fora: pega a baia mais próxima na vertical
   let best=1e9;bays.forEach(b=>{const r=b.getBoundingClientRect(),d=y<r.top?r.top-y:y>r.bottom?y-r.bottom:0;if(d<best){best=d;bay=b}});
   if(best>140)return null;
  }
  return{bay,idx:slot(bay,x,y)};
 }
 function slot(bay,x,y){
  const list=[...bay.querySelectorAll('.mod[data-id]')].filter(m=>m.dataset.id!==st.id);
  for(let i=0;i<list.length;i++){
   const r=list[i].getBoundingClientRect();
   if(y<r.top)return i;                       // linha acima
   if(y<=r.bottom&&x<r.left+r.width/2)return i;
  }
  return list.length;
 }
 function at(x,y){
  st.g.style.left=(x-st.ox)+'px';st.g.style.top=(y-st.oy)+'px';
  board.querySelectorAll('.bay').forEach(b=>b.classList.remove('over'));
  const t=target(x,y);
  if(!t){ind.style.display='none';return}
  t.bay.classList.add('over');
  const list=[...t.bay.querySelectorAll('.mod[data-id]')].filter(m=>m.dataset.id!==st.id);
  const br=t.bay.getBoundingClientRect();
  ind.style.display='block';
  if(!list.length){ind.style.left=(br.left+4)+'px';ind.style.top=(br.top+14)+'px';ind.style.height='96px'}
  else if(t.idx<list.length){const r=list[t.idx].getBoundingClientRect();ind.style.left=(r.left-4)+'px';ind.style.top=r.top+'px';ind.style.height=r.height+'px'}
  else{const r=list[list.length-1].getBoundingClientRect();ind.style.left=(r.right+1)+'px';ind.style.top=r.top+'px';ind.style.height=r.height+'px'}
 }
 function drop(id,bayEl,idx){
  const bi=+bayEl.dataset.bay,c=S.it.find(c=>c.id===id);if(!c)return;
  const rest=S.bays[bi].filter(i=>i!==id);
  if(poles(rest)+c.poles>CAP){toast('Baia cheia ('+CAP+' polos)');return}
  const order=[...bayEl.querySelectorAll('.mod[data-id]')].map(m=>m.dataset.id).filter(i=>i!==id);
  rest.sort((a,b)=>order.indexOf(a)-order.indexOf(b));
  S.bays=S.bays.map(b=>b.filter(i=>i!==id));
  S.bays[bi]=rest;
  S.bays[bi].splice(Math.min(idx,rest.length),0,id);
  save();vMont();
 }
}

/* ---------- folhas ---------- */
function sheet(h){const s=$('#sheet');s.innerHTML=`<div>${h}</div>`;s.hidden=false}
function closeSheet(){$('#sheet').hidden=true}
function editSheet(id){
 const c=S.it.find(c=>c.id===id);if(!c)return;
 const isc=c.k==='dj'||c.k==='smart';
 sheet(`<h2 style="margin-top:0">Editar ${c.k==='dj'?'disjuntor':c.k==='dr'?'DR':c.k==='dps'?'DPS':'disjuntor inteligente'}</h2>
 <label>Nome do circuito</label><input id="e_nome" value="${esc(c.nome)}">
 <div class="row"><div><label>${c.k==='dps'?'kA':'Corrente (A)'}</label><input id="e_in" type="number" value="${c.In}"></div>
 ${isc?`<div><label>Carga (A)</label><input id="e_ib" type="number" step="0.1" value="${c.ib?Math.round(c.ib*10)/10:0}"></div>`:''}</div>
 <label>Polos</label>${seg('e_poles',[[1,'1P'],[2,'2P'],[3,'3P'],[4,'4P']].filter(x=>c.k==='dr'?x[0]>=2:c.k==='dps'?(x[0]==1||x[0]==4):x[0]<4),c.poles)}
 ${isc?`<label>Fase</label>${seg('e_fase',(c.poles==1?['R','S','T']:c.poles==2?pairs:['RST']).map(p=>[p,p]),c.fase)}`:''}
 <div class="row" style="margin-top:14px"><button class="btn cta" data-act="e_ok" data-id="${id}">Salvar</button><button class="btn ghost" data-act="e_dup" data-id="${id}">Duplicar</button><button class="btn bad" data-act="e_del" data-id="${id}">Excluir</button></div>
 <button class="btn ghost" style="width:100%;margin-top:8px" data-act="close">Fechar</button>`);
}
let AD={k:'dj',poles:1};
function addSheet(){
 const K={dj:['Disjuntor',[1,2,3],[10,16,20,25,32,40,50,63,70]],dr:['DR',[2,4],[25,40,63,80]],dps:['DPS',[1,4],[20,45]],smart:['Inteligente',[1,2],[10,16,20,25,32,40]]};
 const [n,pl,am]=K[AD.k];if(!pl.includes(AD.poles))AD.poles=pl[0];
 sheet(`<h2 style="margin-top:0">Adicionar equipamento</h2>
 ${seg('ad_k',Object.entries(K).map(([k,v])=>[k,v[0]]),AD.k)}
 <label>Polos</label>${seg('ad_p',pl.map(p=>[p,p+'P']),AD.poles)}
 <label>${AD.k==='dps'?'Corrente de surto (kA)':'Amperagem'}</label>
 <div class="seg">${am.map(a=>`<button data-act="ad_add" data-a="${a}">${a}${AD.k==='dps'?' kA':' A'}</button>`).join('')}</div>
 <button class="btn ghost" style="width:100%;margin-top:14px" data-act="close">Fechar</button>`);
}

/* ---------- normas e ajustes ---------- */
function vNormas(){
 $('#main').innerHTML=`<h2>NBR 5410</h2>${D.nbr.map(x=>`<div class="card"><b>${x.t}</b><div class="muted">${x.d}</div></div>`).join('')}
 <h2>Referência rápida</h2><div class="card">${ref()}</div>
 <h2>NR-10 · desenergização</h2><div class="card">${D.nr10.map((t,i)=>`<label style="text-transform:none;letter-spacing:0;font:14px system-ui;color:var(--sand);display:flex;gap:10px;align-items:center"><input type="checkbox" style="width:22px;height:22px" data-nr="${i}" ${S.nr[i]?'checked':''}>${t}</label>`).join('')}<button class="btn ghost sm" data-act="nrreset" style="margin-top:8px">Limpar</button></div>
 <h2>Neoenergia Brasília</h2><div class="card">${D.categorias.map(c=>`<div class="kv"><span>${c.c}</span><b>${c.d}</b></div>`).join('')}<p class="muted">Conferir categoria e demanda no DIS-NOR-030 vigente.</p></div>`;
}
function ref(){
 let h='<div class="kv"><span class="muted">Cobre PVC, B1, exclusivo, 30 °C, 15 m</span><b class="muted">cabo · disj.</b></div>';
 D.presets.filter(p=>p.cont&&p.poles<3).forEach(p=>{
  [220,127].forEach(v=>{
   const r=calc({pot:p.p,dist:15,poles:v==127?1:p.poles,volt:v,fp:p.fp,metodo:'B1',agrup:1,temp:30,min:p.min,
    cont:true,excl:true,minIn:p.minIn||0,material:'COBRE',isol:'PVC',ref:'Ref1',disp:'T',distEixos:0});
   if(r.ok)h+=`<div class="kv"><span>${p.n} · ${v} V</span><b>${fmt(r.s,1)} mm² · ${r.In} A</b></div>`;
  });
 });
 return h;
}
function vCfg(){
 $('#main').innerHTML=`<h2>Padrão da obra</h2><div class="card">${seg('padrao',[['neo','Neoenergia Brasília'],['outro','Outra distribuidora']],S.padrao)}
 <p class="muted">${S.padrao==='neo'?'Padrão de Brasília ativo.':'Padrão genérico (NBR 5410). Categorias de entrada da distribuidora não se aplicam.'}</p>
 <label>Tensão padrão do cálculo</label>${seg('cvolt',[[127,'127 V'],[220,'220 V']],S.volt)}</div>
 <h2>Critério do disjuntor</h2><div class="card"><p class="muted">O app escolhe o menor disjuntor padrão acima da corrente de projeto, nunca igual a ela, e exige folga de ${Math.round((D.margemCont-1)*100)}% em carga contínua (chuveiro, wallbox, ar-condicionado, motor). Depois escolhe o cabo cuja capacidade corrigida seja maior ou igual ao disjuntor (Ib ≤ In ≤ Iz) e que fique dentro de ${D.limQueda}% de queda.</p></div>
 <h2>Fontes dos parâmetros</h2>${D.fontes.map(x=>`<div class="card"><b>${x.t}</b><div class="muted">${x.d}</div></div>`).join('')}
 <h2>Versão e cache</h2><div class="card">
 <div class="kv"><span>Versão dos dados</span><b>${D.versao}</b></div>
 <button class="btn" data-act="atualizar">Limpar cache e atualizar</button>
 <p class="muted">Use se o app abrir uma versão antiga. Apaga só o cache do aplicativo; os circuitos e o quadro continuam.</p></div>
 <h2>Dados</h2><div class="card"><button class="btn bad" data-act="wipe">Apagar quadro e circuitos</button><p class="muted">Tudo fica só neste aparelho.</p></div>`;
}

/* ---------- eventos ---------- */
document.addEventListener('click',e=>{
 const nb=e.target.closest('#nav button');if(nb)return setTab(nb.dataset.tab);
 const sb=e.target.closest('.seg button:not([data-act])');
 if(sb){const g=sb.parentElement.dataset.seg,v=sb.dataset.v;
  if(g==='volt'){F.volt=+v;vCalc()}
  else if(g==='poles'){F.poles=+v;fixMetodo();vCalc()}
  else if(g==='mol'){F.mol=v==='1';vCalc()}
  else if(g==='cont'){F.cont=v==='1';vCalc()}
  else if(g==='excl'){F.excl=v==='1';vCalc()}
  else if(g==='material'){F.material=v;if(v==='AL'&&F.min<10)F.min=10;vCalc()}
  else if(g==='isol'){F.isol=v;vCalc()}
  else if(g==='disp'){F.disp=v;vCalc()}
  else if(g==='padrao'){S.padrao=v;save();vCfg();hdr()}
  else if(g==='cvolt'){S.volt=+v;F.volt=+v;save();vCfg()}
  else if(g==='ad_k'){AD.k=v;addSheet()}
  else if(g==='ad_p'){AD.poles=+v;addSheet()}
  else sb.parentElement.querySelectorAll('button').forEach(b=>b.classList.toggle('on',b===sb));
  return}
 if(e.target.id==='sheet')return closeSheet();
 const a=e.target.closest('[data-act]');if(!a)return;
 const act=a.dataset.act,id=a.dataset.id;
 if(act==='save'){const r=calc(F);if(!r.ok)return toast('Corrija o cálculo antes');
  addItem({nome:F.nome||'Circuito',poles:F.poles,In:r.In,ib:r.Ib,pot:F.pot,dist:F.dist,s:r.s,Iz:r.Iz,mol:F.mol,cont:F.cont});toast('Salvo no quadro')}
 else if(act==='balance'){balance();vQuadro();toast('Fases balanceadas')}
 else if(act==='edit')editSheet(id);
 else if(act==='close')closeSheet();
 else if(act==='e_ok'){const c=S.it.find(c=>c.id===id),sh=$('#sheet');
  c.nome=$('#e_nome').value||c.nome;c.In=+$('#e_in').value||c.In;if($('#e_ib'))c.ib=+$('#e_ib').value||0;
  const g=n=>sh.querySelector(`[data-seg=${n}] .on`)?.dataset.v;
  if(g('e_poles'))c.poles=+g('e_poles');
  if(c.k==='dj'||c.k==='smart'){const ok=c.poles==1?['R','S','T']:c.poles==2?pairs:['RST'],w=g('e_fase');
   c.fase=ok.includes(w)?w:ok.includes(c.fase)?c.fase:lightest(c.poles)}
  sync();save();closeSheet();refresh()}
 else if(act==='e_dup'){const c=S.it.find(c=>c.id===id);addItem(Object.assign({},c,{id:undefined,nome:c.nome+' (cópia)'}));closeSheet();refresh()}
 else if(act==='e_del'){S.it=S.it.filter(c=>c.id!==id);sync();save();closeSheet();refresh()}
 else if(act==='add')addSheet();
 else if(act==='ad_add'){addItem({k:AD.k,poles:AD.poles,In:+a.dataset.a,nome:AD.k==='dr'?'DR geral':AD.k==='dps'?'DPS':'Novo circuito'});closeSheet();vMont();toast('Adicionado')}
 else if(act==='size'){balance();organize();vMont();toast('Quadro dimensionado')}
 else if(act==='addbay'){S.bays.push([]);save();vMont()}
 else if(act==='delbay'){const i=S.bays.findIndex((b,i)=>i>0&&!b.length);if(i>0){S.bays.splice(i,1);save();vMont()}else toast('Nenhuma baia vazia')}
 else if(act==='nrreset'){S.nr={};save();vNormas()}
 else if(act==='atualizar'){
  a.textContent='Atualizando…';
  (async()=>{try{
   if('serviceWorker' in navigator){const rs=await navigator.serviceWorker.getRegistrations();for(const r of rs)await r.unregister()}
   if(window.caches){const ks=await caches.keys();for(const k of ks)await caches.delete(k)}
  }catch(e){}
  location.reload(true)})()}
 else if(act==='wipe'){if(a.dataset.sure){S.it=[];S.bays=[[]];save();toast('Apagado');vCfg()}else{a.dataset.sure=1;a.textContent='Toque de novo para confirmar'}}
});
function refresh(){({quadro:vQuadro,mont:vMont})[tab]?.()}
document.addEventListener('input',e=>{
 const t=e.target,m={f_nome:'nome',f_pot:'pot',f_dist:'dist',f_fp:'fp',f_agrup:'agrup'}[t.id];
 if(m){F[m]=m==='nome'?t.value:(parseFloat(t.value)||0);res();return}
 if(t.id==='f_metodo'){F.metodo=t.value;const d=E.disps[F.metodo+(F.poles==3?3:2)];if(d)F.disp=d[0][0];vCalc()}
 if(t.id==='f_ref'){F.ref=t.value;res()}
 if(t.id==='f_de'){F.distEixos=parseFloat(t.value)||0;res()}
 if(t.id==='f_temp'){F.temp=+t.value;res()}
 if(t.id==='f_min'){F.min=+t.value;res()}
 if(t.id==='preset'&&t.value!==''){const p=D.presets[t.value];
  Object.assign(F,{nome:p.n,pot:p.p,fp:p.fp,min:p.min,mol:p.mol,volt:p.v,poles:p.poles,cont:!!p.cont,excl:!!p.excl,minIn:p.minIn||0});
  if(F.material==='AL'&&F.min<10)F.min=10;
  fixMetodo();vCalc();$('#preset').value=t.value}
 if(t.dataset.nr!==undefined){S.nr[t.dataset.nr]=t.checked;save()}
});
function hdr(){$('#std').textContent=S.padrao==='neo'?'NEOENERGIA DF':'PADRÃO GENÉRICO'}
F.volt=S.volt;hdr();setTab('calc');
if('serviceWorker' in navigator)navigator.serviceWorker.register('/sw.js',{scope:'/'}).catch(()=>{});
})();
