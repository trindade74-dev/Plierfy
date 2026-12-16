(()=>{
const D=window.DATA,CAP=12,KEY='eletrica.v1';
const $=s=>document.querySelector(s);
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const fmt=(n,d=1)=>Number(n).toLocaleString('pt-BR',{maximumFractionDigits:d,minimumFractionDigits:0});
let S=load();
function load(){const def={padrao:'neo',volt:220,it:[],bays:[[]],seq:1,nr:{}};try{return Object.assign(def,JSON.parse(localStorage.getItem(KEY)||'{}'))}catch(e){return def}}
function save(){try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}}
function toast(t){const e=$('#toast');e.textContent=t;e.classList.add('on');setTimeout(()=>e.classList.remove('on'),1800)}
let tab='calc';
let F={nome:'Chuveiro 5500 W',pot:5500,dist:15,poles:2,volt:220,fp:1,metodo:'B1',agrup:2,temp:30,min:2.5,mol:true};

/* ---------- cálculo ---------- */
function calc(f){
 const n=f.poles==3?3:2;
 const Ib=f.poles==3?f.pot/(Math.sqrt(3)*f.volt*f.fp):f.pot/(f.volt*f.fp);
 const fk=(D.agrup[Math.min(f.agrup,D.agrup.length-1)]||0.5)*(D.temp[f.temp]||1);
 const In=D.breakers.find(b=>b>=Ib);
 if(!isFinite(Ib)||Ib<=0)return{ok:false,Ib:0};
 for(const [s,i] of D.amp[f.metodo][n]){
  if(s<f.min)continue;
  const Iz=i*fk;
  if(!In||In>Iz)continue;
  const k=n==3?Math.sqrt(3):2,dv=k*D.rho*f.dist*Ib/s,pct=dv/f.volt*100;
  if(pct>D.limQueda)continue;
  return{ok:true,Ib,In,s,Iz,pct,dv,fk};
 }
 return{ok:false,Ib,In,fk};
}
const pairs=['RS','ST','TR'];
function loads(){const l={R:0,S:0,T:0};let nm={R:0,S:0,T:0};
 S.it.forEach(c=>{if(!c.ib||!c.fase||c.k==='dr'||c.k==='dps')return;[...c.fase].forEach(p=>{l[p]+=c.ib;if(c.fase.length==1)nm[p]+=c.ib})});
 const a=nm.R,b=nm.S,c=nm.T,N=Math.sqrt(Math.max(0,a*a+b*b+c*c-a*b-b*c-a*c));
 const avg=(l.R+l.S+l.T)/3,mx=Math.max(l.R,l.S,l.T);
 return{l,N,avg,mx,imb:avg>0?(mx-avg)/avg*100:0};
}
function lightest(poles){const {l}=loads();
 if(poles==3)return'RST';
 if(poles==2)return pairs.slice().sort((x,y)=>(l[x[0]]+l[x[1]])-(l[y[0]]+l[y[1]]))[0];
 return['R','S','T'].sort((x,y)=>l[x]-l[y])[0];}
function balance(){
 const its=S.it.filter(c=>c.ib&&c.poles<3&&(c.k==='dj'||c.k==='smart')).sort((a,b)=>b.ib-a.ib);
 S.it.forEach(c=>{if(its.includes(c))c.fase=null});
 its.forEach(c=>{c.fase=lightest(c.poles)});
 organize();save();
}
function organize(){
 const ord={dps:0,dr:1,dj:2,smart:2};
 const all=S.it.slice().sort((a,b)=>(ord[a.k]-ord[b.k])||String(a.fase||'').localeCompare(String(b.fase||''))||a.nome.localeCompare(b.nome));
 S.bays=[[]];let used=0;
 all.forEach(c=>{if(used+c.poles>CAP){S.bays.push([]);used=0}S.bays[S.bays.length-1].push(c.id);used+=c.poles});
}
function sync(){const ids=new Set(S.it.map(c=>c.id));S.bays=S.bays.map(b=>b.filter(i=>ids.has(i)));
 const placed=new Set(S.bays.flat());S.it.forEach(c=>{if(!placed.has(c.id)){S.bays[S.bays.length-1].push(c.id)}});
 if(!S.bays.length)S.bays=[[]];}
function addItem(o){const c=Object.assign({id:'c'+(S.seq++),k:'dj',nome:'Circuito '+S.seq,poles:1,In:20,ib:0,fase:null},o);
 if(c.k==='dj'||c.k==='smart')c.fase=c.fase||lightest(c.poles);
 S.it.push(c);sync();save();return c}

/* ---------- views ---------- */
function setTab(t){tab=t;document.querySelectorAll('#nav button').forEach(b=>b.classList.toggle('on',b.dataset.tab===t));({calc:vCalc,quadro:vQuadro,mont:vMont,normas:vNormas,cfg:vCfg})[t]();window.scrollTo(0,0)}
function seg(name,opts,val){return`<div class="seg" data-seg="${name}">${opts.map(([v,l])=>`<button data-v="${v}" class="${String(v)===String(val)?'on':''}">${l}</button>`).join('')}</div>`}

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
  <div class="row"><div><label>Método</label><select id="f_metodo"><option value="B1">B1 · eletroduto embutido</option><option value="C">C · sobre parede</option></select></div>
  <div><label>Fator de potência</label><input id="f_fp" type="number" step="0.05" value="${F.fp}"></div></div>
  <div class="row"><div><label>Circuitos agrupados</label><input id="f_agrup" type="number" min="1" max="9" value="${F.agrup}"></div>
  <div><label>Temp. ambiente °C</label><select id="f_temp">${Object.keys(D.temp).map(t=>`<option ${t==F.temp?'selected':''}>${t}</option>`).join('')}</select></div></div>
  <div class="row"><div><label>Seção mínima</label><select id="f_min">${[1.5,2.5,4,6].map(s=>`<option ${s==F.min?'selected':''}>${s}</option>`).join('')}</select></div>
  <div><label>Área molhada / DR</label>${seg('mol',[[1,'Sim'],[0,'Não']],F.mol?1:0)}</div></div>
 </div>
 <h2>Resultado</h2><div id="res"></div>`;
 $('#f_metodo').value=F.metodo;res();
}
function res(){
 const r=calc(F),e=$('#res');if(!e)return;
 if(!r.Ib){e.innerHTML='<div class="card muted">Informe potência e tensão.</div>';return}
 if(!r.ok){e.innerHTML=`<div class="card" style="border-color:var(--bad)"><b class="bad">Sem solução na tabela.</b><p class="muted">Corrente de projeto ${fmt(r.Ib)} A. Aumente a seção, divida o circuito ou revise distância e agrupamento (queda máx. ${D.limQueda}%).</p></div>`;return}
 e.innerHTML=`<div class="card hl"><div class="row">
  <div><div class="muted">CABO</div><div class="big">${fmt(r.s,1)}<small style="font-size:14px"> mm²</small></div></div>
  <div><div class="muted">DISJUNTOR</div><div class="big">${r.In}<small style="font-size:14px"> A</small></div></div></div>
  <div class="kv"><span>Corrente de projeto Ib</span><b>${fmt(r.Ib,2)} A</b></div>
  <div class="kv"><span>Capacidade corrigida Iz</span><b>${fmt(r.Iz,1)} A</b></div>
  <div class="kv"><span>Fator de correção</span><b>${fmt(r.fk,2)}</b></div>
  <div class="kv"><span>Queda de tensão</span><b class="${r.pct>3?'warn':'ok'}">${fmt(r.pct,2)} % (${fmt(r.dv,1)} V)</b></div>
  <div class="kv"><span>Curva sugerida</span><b>C${F.poles==1&&F.pot<1500?' / B':''}</b></div>
  <div style="margin-top:8px">${F.mol?'<span class="tag ok">DR 30 mA obrigatório</span>':'<span class="tag warn">DR 30 mA recomendado</span>'}<span class="tag ok">Ib ≤ In ≤ Iz</span></div>
  <div style="margin-top:10px"><button class="btn cta" data-act="save">+ Salvar no quadro</button></div></div>`;
}

function vQuadro(){
 const L=loads(),cs=S.it.filter(c=>c.k==='dj'||c.k==='smart');
 const max=Math.max(1,L.l.R,L.l.S,L.l.T),cls=L.imb<=10?'ok':L.imb<=20?'warn':'bad';
 const bar=(p,col)=>`<div class="bar" style="${p==='T'?'':''}"><i style="width:${L.l[p]/max*100}%;background:${col}"></i><span>${p} · ${fmt(L.l[p])} A</span></div>`;
 const mat=materials();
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
 <div class="card">${mat||'<span class="muted">Vazia.</span>'}<p class="muted">Cabos com +10% de sobra, contando fase(s), neutro e terra por circuito.</p></div>`;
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

/* montagem */
function vMont(){
 sync();
 const mod=(c)=>`<div class="mod ${c.k==='smart'?'smart':''}" data-id="${c.id}" style="width:${c.poles*34+(c.poles-1)*3}px">
  <b>${c.k==='dr'?'DR':c.k==='dps'?'DPS':'C'+c.In}</b>${c.k==='dr'?c.In+'A':c.k==='dps'?c.In+'kA':c.k==='smart'?'📶':[...(c.fase||'')].map(p=>`<span class="ph ${p}" style="width:8px;height:8px"></span>`).join('')}<div class="n">${esc(c.nome)}</div></div>`;
 const fixed=['GERAL','DPS R','DPS S','DPS T','DPS N'].map((t,i)=>`<div class="mod fixed" style="width:${i?34:68}px"><b style="color:var(--ion);font-size:9px">${t}</b></div>`).join('');
 const L=loads();
 $('#main').innerHTML=`
 <div class="muted" style="margin-bottom:8px">Toque para editar. Segure e arraste para mover entre baias.</div>
 <div class="board" id="board">${S.bays.map((b,i)=>`<div class="bay" data-bay="${i}"><span class="bay-lbl">BAIA ${i+1}</span>${i==0?fixed:''}${b.map(id=>S.it.find(c=>c.id===id)).filter(Boolean).map(mod).join('')}</div>`).join('')}</div>
 <div class="row"><button class="btn ghost" data-act="addbay">+ Baia</button><button class="btn" data-act="delbay">− Baia vazia</button></div>
 <h2>Painel</h2>
 <div class="card">${['R','S','T'].map(p=>`<div class="kv"><span><span class="ph ${p}"></span>Fase ${p}</span><b>${fmt(L.l[p])} A</b></div>`).join('')}
 <div class="kv"><span>Desequilíbrio</span><b class="${L.imb<=10?'ok':L.imb<=20?'warn':'bad'}">${fmt(L.imb)} %</b></div>
 ${obs()}</div>
 <div class="fab"><button class="btn cta" data-act="add">+ Equipamento</button> <button class="btn" style="background:#0b0a14" data-act="size">Dimensionar</button></div>`;
 bindDrag();
}
function obs(){
 const o=[];
 S.it.filter(c=>c.k==='dj'||c.k==='smart').forEach(c=>{
  if(c.ib&&c.ib>c.In)o.push(`<span class="bad">${esc(c.nome)}: ${fmt(c.ib)} A acima do disjuntor de ${c.In} A</span>`);
  if(c.s&&c.Iz&&c.In>c.Iz)o.push(`<span class="bad">${esc(c.nome)}: disjuntor maior que a capacidade do cabo</span>`);
 });
 if(!S.it.some(c=>c.k==='dr'))o.push('<span class="warn">Sem DR no quadro</span>');
 if(!S.it.some(c=>c.k==='dps'))o.push('<span class="warn">Sem DPS no quadro</span>');
 return`<p class="muted" style="margin-top:8px">${o.length?o.join('<br>'):'<span class="ok">Sem alertas.</span>'}</p>`;
}
function bindDrag(){
 let t,drag=null,sx,sy,moved=false;
 const board=$('#board');if(!board)return;
 board.querySelectorAll('.mod[data-id]').forEach(m=>{
  m.addEventListener('pointerdown',e=>{
   sx=e.clientX;sy=e.clientY;moved=false;clearTimeout(t);
   t=setTimeout(()=>{start(m,e)},320);
  });
  m.addEventListener('pointermove',e=>{if(!drag&&Math.hypot(e.clientX-sx,e.clientY-sy)>8){clearTimeout(t);moved=true}});
  m.addEventListener('pointerup',()=>{clearTimeout(t);if(!drag&&!moved)editSheet(m.dataset.id)});
  m.addEventListener('pointercancel',()=>clearTimeout(t));
 });
 function start(m,e){
  const r=m.getBoundingClientRect(),g=m.cloneNode(true);g.classList.add('dragg');g.style.width=r.width+'px';
  document.body.appendChild(g);drag={id:m.dataset.id,g,dx:r.width/2};m.style.opacity=.3;
  if(navigator.vibrate)navigator.vibrate(15);
  try{m.setPointerCapture(e.pointerId)}catch(_){}
  m.onpointermove=ev=>{if(!drag)return;g.style.left=ev.clientX-drag.dx+'px';g.style.top=ev.clientY-48+'px';
   board.querySelectorAll('.bay').forEach(b=>b.classList.remove('over'));
   const bay=bayAt(ev.clientX,ev.clientY);if(bay)bay.classList.add('over')};
  m.onpointermove(e);
  m.onpointerup=ev=>{if(!drag)return;const bay=bayAt(ev.clientX,ev.clientY);g.remove();
   if(bay)moveTo(drag.id,+bay.dataset.bay,ev.clientX,bay);drag=null;vMont()};
 }
 function bayAt(x,y){return[...board.querySelectorAll('.bay')].find(b=>{const r=b.getBoundingClientRect();return x>=r.left&&x<=r.right&&y>=r.top&&y<=r.bottom})}
 function moveTo(id,bi,x,bay){
  const used=S.bays[bi].filter(i=>i!==id).reduce((a,i)=>a+(S.it.find(c=>c.id===i)?.poles||0),0)+(bi==0?6:0),c=S.it.find(c=>c.id===id);
  if(used+c.poles>CAP){toast('Baia cheia');return}
  S.bays=S.bays.map(b=>b.filter(i=>i!==id));
  const mods=[...bay.querySelectorAll('.mod[data-id]')].filter(m=>m.dataset.id!==id);
  let pos=mods.findIndex(m=>{const r=m.getBoundingClientRect();return x<r.left+r.width/2});
  const arr=S.bays[bi];const idsOrder=mods.map(m=>m.dataset.id);
  const ordered=arr.slice().sort((a,b)=>idsOrder.indexOf(a)-idsOrder.indexOf(b));
  if(pos<0)pos=ordered.length;ordered.splice(pos,0,id);S.bays[bi]=ordered;save();
 }
 document.addEventListener('touchmove',e=>{if(drag)e.preventDefault()},{passive:false});
}

/* sheets */
function sheet(h){const s=$('#sheet');s.innerHTML=`<div>${h}</div>`;s.hidden=false}
function closeSheet(){$('#sheet').hidden=true}
function editSheet(id){
 const c=S.it.find(c=>c.id===id);if(!c)return;
 const isc=c.k==='dj'||c.k==='smart';
 sheet(`<h2 style="margin-top:0">Editar ${c.k==='dj'?'disjuntor':c.k==='dr'?'DR':c.k==='dps'?'DPS':'disjuntor inteligente'}</h2>
 <label>Nome do circuito</label><input id="e_nome" value="${esc(c.nome)}">
 <div class="row"><div><label>${c.k==='dps'?'kA':'Corrente (A)'}</label><input id="e_in" type="number" value="${c.In}"></div>
 ${isc?`<div><label>Carga (A)</label><input id="e_ib" type="number" step="0.1" value="${c.ib?Math.round(c.ib*10)/10:0}"></div>`:''}</div>
 <label>Polos</label>${seg('e_poles',[[1,'1P'],[2,'2P'],[3,'3P'],[4,'4P']].filter(x=>c.k==='dr'?x[0]>=2:c.k==='dps'?x[0]<=1||x[0]==4:x[0]<4),c.poles)}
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

function vNormas(){
 $('#main').innerHTML=`<h2>NBR 5410</h2>${D.nbr.map(x=>`<div class="card"><b>${x.t}</b><div class="muted">${x.d}</div></div>`).join('')}
 <h2>NR-10 · desenergização</h2><div class="card">${D.nr10.map((t,i)=>`<label style="text-transform:none;letter-spacing:0;font:14px system-ui;color:var(--sand);display:flex;gap:10px;align-items:center"><input type="checkbox" style="width:22px;height:22px" data-nr="${i}" ${S.nr[i]?'checked':''}>${t}</label>`).join('')}<button class="btn ghost sm" data-act="nrreset" style="margin-top:8px">Limpar</button></div>
 <h2>Neoenergia Brasília</h2><div class="card">${D.categorias.map(c=>`<div class="kv"><span>${c.c}</span><b>${c.d}</b></div>`).join('')}<p class="muted">Conferir categoria e demanda no DIS-NOR-030 vigente.</p></div>`;
}
function vCfg(){
 $('#main').innerHTML=`<h2>Padrão da obra</h2><div class="card">${seg('padrao',[['neo','Neoenergia Brasília'],['outro','Outra distribuidora']],S.padrao)}
 <p class="muted">${S.padrao==='neo'?'Padrão de Brasília ativo.':'Padrão genérico (NBR 5410). Categorias de entrada da distribuidora não se aplicam.'}</p>
 <label>Tensão padrão do cálculo</label>${seg('cvolt',[[127,'127 V'],[220,'220 V']],S.volt)}</div>
 <h2>Fontes dos parâmetros</h2>${D.fontes.map(x=>`<div class="card"><b>${x.t}</b><div class="muted">${x.d}</div></div>`).join('')}
 <h2>Dados</h2><div class="card"><button class="btn bad" data-act="wipe">Apagar quadro e circuitos</button><p class="muted">Tudo fica só neste aparelho. Versão dos dados ${D.versao}.</p></div>`;
}

/* ---------- eventos ---------- */
document.addEventListener('click',e=>{
 const nb=e.target.closest('#nav button');if(nb)return setTab(nb.dataset.tab);
 const sb=e.target.closest('.seg button:not([data-act])');
 if(sb){const g=sb.parentElement.dataset.seg,v=sb.dataset.v;
  if(g==='volt'){F.volt=+v;vCalc()}else if(g==='poles'){F.poles=+v;vCalc()}else if(g==='mol'){F.mol=v==='1';vCalc()}
  else if(g==='padrao'){S.padrao=v;save();vCfg();hdr()}else if(g==='cvolt'){S.volt=+v;F.volt=+v;save();vCfg()}
  else if(g==='ad_k'){AD.k=v;addSheet()}else if(g==='ad_p'){AD.poles=+v;addSheet()}
  else sb.parentElement.querySelectorAll('button').forEach(b=>b.classList.toggle('on',b===sb));
  return}
 const a=e.target.closest('[data-act]');
 if(e.target.id==='sheet')return closeSheet();
 if(!a)return;const act=a.dataset.act,id=a.dataset.id;
 if(act==='save'){const r=calc(F);if(!r.ok)return;addItem({nome:F.nome||'Circuito',poles:F.poles,In:r.In,ib:r.Ib,pot:F.pot,dist:F.dist,s:r.s,Iz:r.Iz,mol:F.mol});toast('Salvo no quadro')}
 else if(act==='balance'){balance();vQuadro();toast('Fases balanceadas')}
 else if(act==='edit')editSheet(id);
 else if(act==='close')closeSheet();
 else if(act==='e_ok'){const c=S.it.find(c=>c.id===id),sh=$('#sheet');
  c.nome=$('#e_nome').value||c.nome;c.In=+$('#e_in').value||c.In;if($('#e_ib'))c.ib=+$('#e_ib').value||0;
  const g=n=>sh.querySelector(`[data-seg=${n}] .on`)?.dataset.v;
  if(g('e_poles'))c.poles=+g('e_poles');
  if(c.k==='dj'||c.k==='smart'){const ok=c.poles==1?['R','S','T']:c.poles==2?pairs:['RST'];const want=g('e_fase');c.fase=ok.includes(want)?want:ok.includes(c.fase)?c.fase:lightest(c.poles)}
  save();closeSheet();refresh()}
 else if(act==='e_dup'){const c=S.it.find(c=>c.id===id);addItem(Object.assign({},c,{id:undefined,nome:c.nome+' (cópia)'}));closeSheet();refresh()}
 else if(act==='e_del'){S.it=S.it.filter(c=>c.id!==id);sync();save();closeSheet();refresh()}
 else if(act==='add'){addSheet()}
 else if(act==='ad_add'){const am=+a.dataset.a;addItem({k:AD.k,poles:AD.poles,In:am,nome:AD.k==='dr'?'DR':AD.k==='dps'?'DPS':'Novo circuito'});closeSheet();vMont();toast('Adicionado')}
 else if(act==='size'){balance();vMont();toast('Quadro dimensionado')}
 else if(act==='addbay'){S.bays.push([]);save();vMont()}
 else if(act==='delbay'){const i=S.bays.findIndex((b,i)=>i>0&&!b.length);if(i>0){S.bays.splice(i,1);save();vMont()}else toast('Nenhuma baia vazia')}
 else if(act==='nrreset'){S.nr={};save();vNormas()}
 else if(act==='wipe'){if(a.dataset.sure){S.it=[];S.bays=[[]];save();toast('Apagado');vCfg()}else{a.dataset.sure=1;a.textContent='Toque de novo para confirmar'}}
});
function refresh(){({quadro:vQuadro,mont:vMont})[tab]?.()}
document.addEventListener('input',e=>{
 const t=e.target,m={f_nome:'nome',f_pot:'pot',f_dist:'dist',f_fp:'fp',f_agrup:'agrup'}[t.id];
 if(m){F[m]=m==='nome'?t.value:(parseFloat(t.value)||0);res();return}
 if(t.id==='f_metodo'){F.metodo=t.value;res()}
 if(t.id==='f_temp'){F.temp=+t.value;res()}
 if(t.id==='f_min'){F.min=+t.value;res()}
 if(t.id==='preset'&&t.value!==''){const p=D.presets[t.value];Object.assign(F,{nome:p.n,pot:p.p,fp:p.fp,min:p.min,mol:p.mol,volt:p.v,poles:p.poles});vCalc();$('#preset').value=t.value}
 if(t.dataset.nr!==undefined){S.nr[t.dataset.nr]=t.checked;save()}
});
function hdr(){$('#std').textContent=S.padrao==='neo'?'NEOENERGIA DF':'PADRÃO GENÉRICO'}
F.volt=S.volt;hdr();setTab('calc');
if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
})();
