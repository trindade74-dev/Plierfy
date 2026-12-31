(()=>{
const D=window.DATA,KEY='eletrica.v1';
const $=s=>document.querySelector(s);
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const fmt=(n,d=1)=>Number(n).toLocaleString('pt-BR',{maximumFractionDigits:d,minimumFractionDigits:0});
/* Serviços (obras) e quadros. S.it, S.bays, S.pentes, S.wires, S.cap e S.zoom
   apontam para o quadro aberto (S.cur), então o resto do app não muda. */
const QF=['it','bays','pentes','wires','cap','zoom'];
const uid=p=>p+Date.now().toString(36)+Math.random().toString(36).slice(2,6);
const novoQ=nome=>({id:uid('q'),nome,it:[],bays:[[]],pentes:[],wires:[],cap:30,zoom:0});
function curS(o=S){return o.servicos.find(x=>x.id===o.cur.s)||o.servicos[0]}
function curQ(o=S){const s=curS(o);return s.quadros.find(x=>x.id===o.cur.q)||s.quadros[0]}
function load(){const def={padrao:'neo',volt:220,seq:1,nr:{},servicos:[],cur:{}};let o;
 try{o=Object.assign(def,JSON.parse(localStorage.getItem(KEY)||'{}'))}catch(e){o=def}
 if(!o.servicos.length){ // migra o quadro único das versões anteriores
  const q=novoQ('Quadro 1');QF.forEach(k=>{if(o[k]!==undefined)q[k]=o[k]});
  o.servicos=[{id:uid('s'),nome:'Meu serviço',quadros:[q]}]}
 QF.forEach(k=>delete o[k]);
 // potência digitada no antigo campo "Carga (A)": vira watts e recalcula a corrente
 o.servicos.forEach(sv=>sv.quadros.forEach(q=>q.it.forEach(c=>{if(!c.pot&&c.ib>200&&c.ib>(c.In||0)*3){
  c.pot=c.ib;c.volt=c.volt||(c.poles>1?220:o.volt);c.ib=c.poles===3?c.pot/(Math.sqrt(3)*c.volt):c.pot/c.volt}})));
 const s=curS(o);o.cur={s:s.id,q:curQ(o).id};
 QF.forEach(k=>Object.defineProperty(o,k,{enumerable:false,configurable:true,get(){return curQ(o)[k]},set(v){curQ(o)[k]=v}}));
 return o}
let S=load();
/* Desfazer/refazer: cada save() guarda o estado anterior. Mudanças só de zoom ou de
   quadro aberto não entram no histórico. Vários saves da mesma ação (mesmo ciclo de eventos) contam como um passo. */
const UN=[],RE=[],HMAX=60;let hLock=false;
const semUI=t=>{try{const o=JSON.parse(t);delete o.cur;(o.servicos||[]).forEach(sv=>sv.quadros.forEach(q=>delete q.zoom));return JSON.stringify(o)}catch(e){return t}};
function save(){try{const prev=localStorage.getItem(KEY),next=JSON.stringify(S);
 if(prev&&prev!==next&&semUI(prev)!==semUI(next)){if(!hLock){UN.push(prev);if(UN.length>HMAX)UN.shift();hLock=true;setTimeout(()=>hLock=false,0)}RE.length=0}
 localStorage.setItem(KEY,next)}catch(e){}updUR()}
function updUR(){const u=$('#undo'),r=$('#redo');if(u)u.disabled=!UN.length;if(r)r.disabled=!RE.length}
function voltar(de,para,msg){if(!de.length)return;para.push(localStorage.getItem(KEY));const t=de.pop();
 try{localStorage.setItem(KEY,t)}catch(e){}S=load();M.a=null;
 if(!$('#sheet').hidden)closeSheet();hdr();const y=scrollY;
 ({inicio:vInicio,calc:vCalc,quadro:vQuadro,mont:vMont,normas:vNormas,cfg:vCfg})[tab]();scrollTo(0,y);updUR();toast(msg)}
document.addEventListener('keydown',e=>{if(!(e.ctrlKey||e.metaKey)||/INPUT|TEXTAREA|SELECT/.test(e.target.tagName))return;
 const k=e.key.toLowerCase();if(k==='z'&&!e.shiftKey){e.preventDefault();voltar(UN,RE,'Desfeito')}else if(k==='y'||(k==='z'&&e.shiftKey)){e.preventDefault();voltar(RE,UN,'Refeito')}});
function toast(t){const e=$('#toast');e.textContent=t;e.classList.add('on');clearTimeout(toast.t);toast.t=setTimeout(()=>e.classList.remove('on'),1800)}
let tab='inicio',aberto=null;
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
 all.forEach(c=>{if(used+c.poles>S.cap){S.bays.push([]);used=0}S.bays[S.bays.length-1].push(c.id);used+=c.poles});
 save();
}
function sync(){const ids=new Set(S.it.map(c=>c.id));
 S.bays=(S.bays&&S.bays.length?S.bays:[[]]).map(b=>b.filter(i=>ids.has(i)));
 const placed=new Set(S.bays.flat());
 S.it.forEach(c=>{if(!placed.has(c.id)){
  let bi=S.bays.findIndex(b=>poles(b)+c.poles<=S.cap);
  if(bi<0){S.bays.push([]);bi=S.bays.length-1}
  S.bays[bi].push(c.id)}});
 // baia acima da capacidade: o excedente desce para a baia seguinte
 for(let i=0;i<S.bays.length;i++)while(poles(S.bays[i])>S.cap&&S.bays[i].length>1){const id=S.bays[i].pop();if(!S.bays[i+1])S.bays.push([]);S.bays[i+1].unshift(id)}
 const ok=r=>{const [a,s,p]=r.split('|');if(a==='IN')return ENT.includes(s);if(a==='BAR')return s==='N'||s==='PE';const c=S.it.find(c=>c.id===a);return!!c&&+p<c.poles};
 S.wires=S.wires.filter(w=>ok(w.a)&&ok(w.b));
 S.pentes.forEach(p=>{p.bay=Math.max(0,Math.min(p.bay,S.bays.length-1));p.len=Math.min(p.len,S.cap);p.start=Math.max(0,Math.min(p.start,S.cap-p.len))});
}
function poles(bay){return bay.reduce((a,i)=>a+(S.it.find(c=>c.id===i)?.poles||0),0)}
function addItem(o){const c=Object.assign({id:'c'+(S.seq++),k:'dj',nome:'Circuito',poles:1,In:20,ib:0,fase:null},o);
 if((c.k==='dj'||c.k==='smart')&&!c.fase)c.fase=lightest(c.poles);
 S.it.push(c);sync();save();return c}

/* ---------- navegação ---------- */
function setTab(t){tab=t;document.querySelectorAll('#nav button').forEach(b=>b.classList.toggle('on',b.dataset.tab===t));$('#main').classList.toggle('wide',t==='mont');({inicio:vInicio,calc:vCalc,quadro:vQuadro,mont:vMont,normas:vNormas,cfg:vCfg})[t]();window.scrollTo(0,0)}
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
 const pc={};S.pentes.forEach(p=>{const k=`Pente ${['','mono','bi','tri'][p.fases.length]}fásico ${p.len} módulos`;pc[k]=(pc[k]||0)+1});
 Object.keys(pc).forEach(k=>h+=`<div class="kv"><span>${k}</span><b>${pc[k]} un</b></div>`);
 if(S.wires.length){sync();const cb={},tt={};route().ws.forEach(o=>{const w=o.w,k=`Cabo interno ${fmt(w.s)} mm² ${CORN[w.cor].toLowerCase()}`;cb[k]=(cb[k]||0)+o.len*.5/1000+.15;tt[w.s]=(tt[w.s]||0)+2});
  Object.keys(cb).sort().forEach(k=>h+=`<div class="kv"><span>${k}</span><b>${fmt(cb[k]*1.2)} m</b></div>`);
  Object.keys(tt).sort((a,b)=>a-b).forEach(s=>h+=`<div class="kv"><span>Terminal tubular ${fmt(s)} mm²</span><b>${tt[s]} un</b></div>`)}
 return h;
}

/* ---------- tela: montagem ---------- */
// Escala: 1 módulo DIN (18 mm) = 36 px, então 1 px = 0,5 mm.
const MW=36,MH=128,TS=8,PB=18,GP=12,EH=40,HS=16;
const COR={preto:'#151515',vermelho:'#e0352f',branco:'#f3f3f3',azul:'#3ab4ff',verde:'#43cf3a'};
const CORN={preto:'Preto',vermelho:'Vermelho',branco:'Branco',azul:'Azul',verde:'Verde'};
const FCOR={R:'preto',S:'vermelho',T:'branco'};
const PHC={R:'#151515',S:'#e0352f',T:'#f3f3f3'};
const ENT=['R','S','T','N','PE'];
const SEC=[1.5,2.5,4,6,10,16,25,35,50];
const NS='http://www.w3.org/2000/svg';
let M={mode:'move',cor:'preto',a:null};
const item=id=>S.it.find(c=>c.id===id);
const penteFase=(p,j)=>p.fases[(j-p.start)%p.fases.length];
const normF=s=>s.length===2?(pairs.find(q=>q.includes(s[0])&&q.includes(s[1]))||s):s.length===3?'RST':s;
const wireW=s=>1.6+Math.sqrt(s||2.5)*.9;
const AMP=()=>window.ENG.ampacidade('COBRE','PVC','B1',2);

// papel elétrico de cada borne: F (fase), N (neutro), PE (terra), any
function termRole(r){
 const [a,s,p]=r.split('|');
 if(a==='IN')return{role:s==='N'?'N':s==='PE'?'PE':'F',ph:'RST'.includes(s)?s:null,nome:'Entrada '+s};
 if(a==='BAR')return{role:s,nome:s==='N'?'Barramento N':'Barramento PE'};
 const c=item(a);if(!c)return null;const i=+p,lado=s==='t'?' (entrada)':' (saída)';
 if(c.k==='dps')return{role:s==='b'?'PE':'any',nome:c.nome+lado,c};
 if(c.k==='dr')return{role:i===c.poles-1?'N':'F',ph:c.poles===4&&i<3?'RST'[i]:null,nome:c.nome+lado,c};
 return{role:'F',ph:c.fase&&c.fase.length===c.poles?c.fase[i]:null,nome:c.nome+lado,c};
}

// disjuntores inteiros embaixo de um pente, com a fase que cada polo recebe
function sobPente(p){const r=[];let x=0;
 for(const id of S.bays[p.bay]||[]){const c=item(id);if(!c)continue;const a=x;x+=c.poles;
  if((c.k==='dj'||c.k==='smart')&&a>=p.start&&x<=p.start+p.len)r.push({c,ph:Array.from({length:c.poles},(_,k)=>penteFase(p,a+k))})}
 return r}

/* Roteamento: cabo só anda nas calhas horizontais entre baias e nos canais
   laterais. Nunca passa por cima de módulo. Cada trecho ganha uma pista
   própria (coloração de intervalos), então cabos não se sobrepõem. */
function route(){
 const n=S.bays.length,cap=S.cap,BW=cap*MW,pos={};
 S.bays.forEach((b,bi)=>{let x=0;b.forEach(id=>{const c=item(id);if(!c)return;pos[id]={bi,x,c};x+=c.poles*MW})});
 const hasP=S.bays.map((_,i)=>S.pentes.some(p=>p.bay===i));
 const end=r=>{const [a,s,p]=r.split('|');
  if(a==='IN')return{r,x:14+ENT.indexOf(s)*28,g:0,up:false,inn:true};
  if(a==='BAR')return{r,x:null,g:n,up:true,bar:s};
  const q=pos[a];if(!q)return null;const x=q.x+(+p)*MW+MW/2;
  return s==='t'?{r,x,g:q.bi,up:true}:{r,x,g:q.bi+1,up:false}};
 const ws=[];
 S.wires.forEach(w=>{const A=end(w.a),B=end(w.b);if(A&&B)ws.push({w,A,B})});
 // mais de um cabo no mesmo borne: afasta um pouco
 const cnt={},kk={};
 ws.forEach(o=>[o.A,o.B].forEach(e=>{if(!e.bar)cnt[e.r]=(cnt[e.r]||0)+1}));
 ws.forEach(o=>[o.A,o.B].forEach(e=>{if(e.bar)return;const i=kk[e.r]=(kk[e.r]||0)+1;e.x+=(i-1-(cnt[e.r]-1)/2)*5}));
 // barramentos lado a lado, embaixo
 const holes={N:[],PE:[]};
 for(let x=12;x<=BW/2-22;x+=HS)holes.N.push(x);
 for(let x=BW/2+22;x<=BW-12;x+=HS)holes.PE.push(x);
 const mid={N:BW/4,PE:BW*3/4},ex=e=>e.bar?mid[e.bar]:e.x;
 ws.forEach(o=>{o.same=o.A.g===o.B.g;o.side=(ex(o.A)+ex(o.B))/2<BW/2?'L':'R'});
 // furo do barramento mais perto de onde o cabo chega
 const used={N:new Map(),PE:new Map()},be=[];
 ws.forEach(o=>[['A','B'],['B','A']].forEach(([m,t])=>{if(o[m].bar)be.push({e:o[m],tg:o.same?ex(o[t]):(o.side==='L'?0:BW)})}));
 be.sort((a,b)=>a.tg-b.tg).forEach(({e,tg})=>{const u=used[e.bar];let best=holes[e.bar][0]||0,bd=1e12;
  for(const h of holes[e.bar]){const d=Math.abs(h-tg)+(u.get(h)||0)*1e6;if(d<bd){bd=d;best=h}}
  e.x=best;u.set(best,(u.get(best)||0)+1)});
 // trechos horizontais por calha
 const G=Array.from({length:n+1},()=>[]);
 ws.forEach(o=>{
  if(o.same){o.sa={x1:Math.min(o.A.x,o.B.x),x2:Math.max(o.A.x,o.B.x)};G[o.A.g].push(o.sa)}
  else{const e=o.side==='L'?-1:BW+1;
   o.sa={x1:Math.min(o.A.x,e),x2:Math.max(o.A.x,e)};o.sb={x1:Math.min(o.B.x,e),x2:Math.max(o.B.x,e)};
   G[o.A.g].push(o.sa);G[o.B.g].push(o.sb)}});
 const pistas=(segs)=>{const tr=[];segs.slice().sort((p,q)=>p.x1-q.x1||p.x2-q.x2).forEach(s=>{let t=tr.findIndex(e=>e<s.x1-6);if(t<0){t=tr.length;tr.push(0)}tr[t]=s.x2;s.t=t});return tr.length};
 const nt=G.map(pistas);
 // altura das calhas e posição das baias
 let y=EH;const gut=[],bays=[];
 for(let g=0;g<=n;g++){const top=y;y+=GP;const lane=y;y+=Math.max(1,nt[g])*TS+GP;gut.push({top,lane,n:nt[g]});
  if(g<n){if(hasP[g])y+=PB;bays.push({y});y+=MH}}
 const barY=y+4,H=barY+22+22;
 const ly=(g,t)=>gut[g].lane+t*TS+TS/2;
 const ty=e=>e.inn?EH-14:e.bar?barY+11:e.up?bays[e.g].y+14:bays[e.g-1].y+MH-14;
 // canais laterais
 const V={L:[],R:[]};
 ws.forEach(o=>{if(o.same)return;const a=ly(o.A.g,o.sa.t),b=ly(o.B.g,o.sb.t);o.v={x1:Math.min(a,b),x2:Math.max(a,b)};V[o.side].push(o.v)});
 const nL=pistas(V.L),nR=pistas(V.R),LW=16+nL*TS,RW=16+nR*TS;
 ws.forEach(o=>{const ya=ty(o.A),yb=ty(o.B);let pts;
  if(o.same){const l=ly(o.A.g,o.sa.t);pts=[[o.A.x,ya],[o.A.x,l],[o.B.x,l],[o.B.x,yb]]}
  else{const la=ly(o.A.g,o.sa.t),lb=ly(o.B.g,o.sb.t),x=o.side==='L'?-(10+o.v.t*TS):BW+10+o.v.t*TS;
   pts=[[o.A.x,ya],[o.A.x,la],[x,la],[x,lb],[o.B.x,lb],[o.B.x,yb]]}
  o.d=rp(pts,5);o.len=pts.reduce((s,p,i)=>i?s+Math.abs(p[0]-pts[i-1][0])+Math.abs(p[1]-pts[i-1][1]):0,0)});
 return{n,cap,BW,pos,bays,gut,barY,holes,ws,LW,RW,W:LW+BW+RW,H};
}
// polilinha ortogonal com cantos arredondados
function rp(p,r){p=p.filter((q,i)=>!i||q[0]!==p[i-1][0]||q[1]!==p[i-1][1]);
 const f=v=>Math.round(v*10)/10;let d=`M${f(p[0][0])},${f(p[0][1])}`;
 for(let i=1;i<p.length-1;i++){const [x0,y0]=p[i-1],[x1,y1]=p[i],[x2,y2]=p[i+1];
  const l1=Math.hypot(x1-x0,y1-y0),l2=Math.hypot(x2-x1,y2-y1),q=Math.min(r,l1/2,l2/2);
  d+=`L${f(x1-(x1-x0)/l1*q)},${f(y1-(y1-y0)/l1*q)}Q${f(x1)},${f(y1)} ${f(x1+(x2-x1)/l2*q)},${f(y1+(y2-y1)/l2*q)}`}
 const z=p[p.length-1];return d+`L${f(z[0])},${f(z[1])}`}

function modSVG(c,x,y){
 const w=c.poles*MW-3,k=c.k,o=[];
 o.push(`<g class="mod" data-id="${c.id}" data-x="${x+1.5}" data-y="${y}" transform="translate(${x+1.5},${y})">`);
 o.push(`<rect x="2" y="3" width="${w}" height="${MH}" rx="5" fill="rgba(0,0,0,.3)"/>`);
 o.push(`<rect width="${w}" height="${MH}" rx="5" fill="${k==='dps'?'#e9ecef':'#f6f7f9'}" stroke="${k==='smart'?'#fc6e20':'#b7bcc5'}" stroke-width="${k==='smart'?2:1}"/>`);
 o.push(`<rect x="3" y="27" width="${w-6}" height="${MH-54}" rx="3" fill="#eceef2"/>`);
 for(let p=0;p<c.poles;p++){const cx=p*MW+MW/2-1.5;
  [[4,14],[MH-24,MH-14]].forEach(([ry,cy])=>o.push(`<rect x="${cx-12}" y="${ry}" width="24" height="20" rx="3" fill="#dde1e6" stroke="#c3c8cf"/><circle cx="${cx}" cy="${cy}" r="6.5" fill="url(#scr)" stroke="#7d848e"/><path d="M${cx-3.5} ${cy}h7M${cx} ${cy-3.5}v7" stroke="#6b727c" stroke-width="1.2"/>`))}
 const t=k==='dr'?'DR':k==='dps'?'DPS':'C'+c.In;
 const sub=k==='dr'?`${c.In}A 30mA`:k==='dps'?`${c.In} kA`:c.nome,mx=Math.max(4,Math.floor(w/4.6));
 o.push(`<text x="${w/2}" y="40" text-anchor="middle" font-size="10" font-weight="700" fill="#1c3f8f">${t}</text>`);
 o.push(`<text x="${w/2}" y="50" text-anchor="middle" font-size="7" fill="#4b5260">${esc(sub.length>mx?sub.slice(0,mx-1)+'…':sub)}</text>`);
 if((k==='dj'||k==='smart')&&c.fase)[...c.fase].forEach((f,p)=>o.push(`<circle cx="${p*MW+MW/2-1.5}" cy="58" r="3.5" fill="${PHC[f]}" stroke="#666" stroke-width=".6"/>`));
 if(k==='dj'||k==='smart'){
  o.push(`<rect x="5" y="66" width="${w-10}" height="32" rx="3" fill="#2b5fb5" stroke="#1d4588"/><rect x="7" y="68" width="${w-14}" height="9" rx="2" fill="#5a88d6"/>`);
  for(let p=1;p<c.poles;p++)o.push(`<line x1="${p*MW-1.5}" y1="78" x2="${p*MW-1.5}" y2="96" stroke="#1d4588"/>`);
  if(k==='smart')o.push(`<path d="M${w-13} 33a6 6 0 0 1 8 0M${w-11.5} 35.5a3 3 0 0 1 5 0" stroke="#fc6e20" fill="none" stroke-width="1.3"/>`)}
 if(k==='dr'){
  o.push(`<rect x="6" y="66" width="13" height="13" rx="2" fill="#2b5fb5"/><text x="12.5" y="75.5" text-anchor="middle" font-size="7" fill="#fff">T</text>`);
  o.push(`<rect x="${w/2}" y="66" width="${w/2-6}" height="32" rx="3" fill="#2b5fb5" stroke="#1d4588"/><rect x="${w/2+2}" y="68" width="${w/2-10}" height="9" rx="2" fill="#5a88d6"/>`);
  o.push(`<text x="${(c.poles-1)*MW+MW/2-1.5}" y="32" text-anchor="middle" font-size="7" font-weight="700" fill="#2b9be0">N</text>`)}
 if(k==='dps')o.push(`<rect x="${w/2-8}" y="64" width="16" height="11" rx="2" fill="#3bbf55" stroke="#2a8a3d"/><text x="${w/2}" y="${MH-30}" text-anchor="middle" font-size="7" fill="#2a8a3d">PE</text>`);
 o.push('</g>');return o.join('');
}

function boardSVG(R){
 const {BW,LW,W,H}=R,o=[];
 o.push(`<svg id="board" xmlns="${NS}" viewBox="0 0 ${W} ${H}"><defs>
 <pattern id="gr" width="24" height="24" patternUnits="userSpaceOnUse"><path d="M24 0H0V24" fill="none" stroke="rgba(255,255,255,.09)"/></pattern>
 <pattern id="rl" width="30" height="26" patternUnits="userSpaceOnUse"><rect x="7" y="9" width="16" height="8" rx="4" fill="#959ca8"/></pattern>
 <radialGradient id="scr" cx=".4" cy=".35"><stop offset="0" stop-color="#f4f6f8"/><stop offset="1" stop-color="#9aa1ab"/></radialGradient></defs>
 <rect width="${W}" height="${H}" fill="#1a4a9e"/><rect width="${W}" height="${H}" fill="url(#gr)"/>
 <g id="cg" transform="translate(${LW},0)">`);
 // entrada de energia
 o.push(`<text x="${14+5*28}" y="${EH-10}" font-size="9" fill="#cfe0ff">ENTRADA</text>`);
 ENT.forEach((s,i)=>{const x=14+i*28,c={R:PHC.R,S:PHC.S,T:PHC.T,N:COR.azul,PE:COR.verde}[s];
  o.push(`<rect x="${x-11}" y="${EH-26}" width="22" height="22" rx="3" fill="#e9ecef" stroke="#aab0b8"/><rect x="${x-11}" y="${EH-26}" width="22" height="4" rx="1" fill="${c}"/><circle cx="${x}" cy="${EH-14}" r="5.5" fill="url(#scr)" stroke="#7d848e"/><text x="${x}" y="${EH-29}" text-anchor="middle" font-size="8" font-weight="700" fill="#fff">${s}</text>`)});
 // trilhos DIN e vagas livres
 R.bays.forEach((b,i)=>{const u=poles(S.bays[i]);
  o.push(`<rect x="-4" y="${b.y+MH/2-13}" width="${BW+8}" height="26" rx="2" fill="#c7cbd2" stroke="#9097a2"/><rect x="-4" y="${b.y+MH/2-13}" width="${BW+8}" height="26" fill="url(#rl)"/>`);
  for(let j=u;j<R.cap;j++)o.push(`<rect x="${j*MW+3}" y="${b.y+3}" width="${MW-6}" height="${MH-6}" rx="4" fill="none" stroke="rgba(255,255,255,.16)" stroke-dasharray="3 4"/>`);
  o.push(`<text x="${BW-4}" y="${b.y+MH/2+4}" text-anchor="end" font-size="9" font-weight="700" fill="#3a4250">BAIA ${i+1} · ${u}/${R.cap}</text>`)});
 // módulos
 for(const id in R.pos){const q=R.pos[id];o.push(modSVG(q.c,q.x,R.bays[q.bi].y))}
 // pentes
 S.pentes.forEach(p=>{const b=R.bays[p.bay];if(!b)return;const x=p.start*MW,y=b.y-PB+1;
  o.push(`<g class="pente" data-pid="${p.id}" data-x="${x}" data-y="${y}" transform="translate(${x},${y})">`);
  for(let j=0;j<p.len;j++){const cx=j*MW+MW/2;o.push(`<line x1="${cx}" y1="8" x2="${cx}" y2="${PB+6}" stroke="#a0662f" stroke-width="5"/><line x1="${cx}" y1="8" x2="${cx}" y2="${PB+6}" stroke="${PHC[penteFase(p,p.start+j)]}" stroke-width="2.6"/>`)}
  o.push(`<rect x="2" y="0" width="${p.len*MW-4}" height="10" rx="3" fill="#e7dcc0" stroke="#9c8a5f"/><text x="6" y="8" font-size="7" font-weight="700" fill="#5b4b2a">PENTE ${p.fases.length}F · ${p.fases}</text></g>`)});
 // barramentos de neutro e terra
 const by=R.barY,half=BW/2-10;
 o.push(`<rect x="0" y="${by}" width="${half}" height="22" rx="4" fill="#2b9be0" stroke="#1b6aa3"/>${R.holes.N.map(x=>`<circle cx="${x}" cy="${by+11}" r="3.6" fill="#0d2d4d"/>`).join('')}<text x="2" y="${by+36}" font-size="9" font-weight="700" fill="#bfe4ff">BARRAMENTO N (NEUTRO)</text>`);
 o.push(`<rect x="${BW/2+10}" y="${by}" width="${half}" height="22" rx="4" fill="#39b84a" stroke="#257a31"/>${R.holes.PE.map(x=>`<circle cx="${x}" cy="${by+11}" r="3.6" fill="#0f3315"/>`).join('')}<text x="${BW/2+12}" y="${by+36}" font-size="9" font-weight="700" fill="#c9f5cf">BARRAMENTO PE (TERRA) ⏚</text>`);
 // cabos
 R.ws.forEach(q=>{const w=q.w,sw=wireW(w.s);
  o.push(`<path d="${q.d}" fill="none" stroke="${w.cor==='preto'?'rgba(255,255,255,.4)':'rgba(0,0,0,.35)'}" stroke-width="${sw+2}" stroke-linecap="round" stroke-linejoin="round"/><path d="${q.d}" fill="none" stroke="${COR[w.cor]}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round"/>`);
  if(M.mode==='move')o.push(`<path class="wire" data-w="${w.id}" d="${q.d}" fill="none" stroke="transparent" stroke-width="10"/>`)});
 // pontos de conexão
 if(M.mode==='wire'){
  const T=ENT.map((s,i)=>[`IN|${s}`,14+i*28,EH-14]);
  for(const id in R.pos){const q=R.pos[id],b=R.bays[q.bi];for(let p=0;p<q.c.poles;p++){const cx=q.x+p*MW+MW/2;T.push([`${id}|t|${p}`,cx,b.y+14],[`${id}|b|${p}`,cx,b.y+MH-14])}}
  T.forEach(([r,x,y])=>o.push(`<circle class="term${M.a===r?' on':''}" data-t="${r}" cx="${x}" cy="${y}" r="11"/>`));
  o.push(`<rect class="term${M.a==='BAR|N'?' on':''}" data-t="BAR|N" x="0" y="${by}" width="${half}" height="22" rx="4"/><rect class="term${M.a==='BAR|PE'?' on':''}" data-t="BAR|PE" x="${BW/2+10}" y="${by}" width="${half}" height="22" rx="4"/>`)}
 o.push('</g></svg>');return o.join('');
}

function zoomOf(R){if(S.zoom>0)return S.zoom;const w=($('#bwrap')?.clientWidth||360)-4;return Math.max(.5,Math.min(1,w/R.W))}
function vMont(){
 sync();const L=loads(),R=route(),wm=M.mode==='wire';
 const old=$('#bwrap'),sl=old?old.scrollLeft:0,stp=old?old.scrollTop:0;
 $('#main').innerHTML=`
 <div class="mtools">
  <div class="seg"><button data-act="m_mode" data-v="move" class="${!wm?'on':''}">Mover / editar</button><button data-act="m_mode" data-v="wire" class="${wm?'on':''}">Criar conexão</button></div>
  <div class="seg"><button data-act="m_zoom" data-v="-1">−</button><button data-act="m_zoom" data-v="0">Ajustar</button><button data-act="m_zoom" data-v="1">+</button><button id="undo" data-act="undo" title="Desfazer (Ctrl+Z)" aria-label="Desfazer">↶</button><button id="redo" data-act="redo" title="Refazer (Ctrl+Y)" aria-label="Refazer">↷</button></div>
 </div>
 ${wm?`<div class="mtools"><div class="sw">${Object.keys(COR).map(k=>`<button data-act="m_cor" data-v="${k}" class="${M.cor===k?'on':''}" title="${CORN[k]}" style="--c:${COR[k]}"></button>`).join('')}</div>
  <span class="muted">${M.a?`Ponto A: <b>${esc(termRole(M.a)?.nome||'')}</b>. Toque no ponto B.`:'Toque no ponto A (início da conexão).'}</span>${M.a?'<button class="btn sm ghost" data-act="m_cancel">Cancelar</button>':''}</div>`
 :`<div class="muted" style="margin:0 0 8px">Toque para editar. Segure e arraste disjuntores e pentes. Toque num cabo para mudar cor ou seção.</div>`}
 <div class="bwrap" id="bwrap">${boardSVG(R)}</div>
 <div class="row" style="margin-top:8px"><button class="btn ghost" data-act="addbay">+ Baia</button><button class="btn" data-act="delbay">− Baia vazia</button>${S.wires.length?'<button class="btn bad" data-act="m_clear">Apagar cabos</button>':''}</div>
 <button class="btn" style="width:100%;margin-top:8px" data-act="pr_open">🖨 Imprimir etiqueta da tampa</button>
 <label>Módulos por baia</label><div class="seg">${[12,18,24,30].map(v=>`<button data-act="m_cap" data-v="${v}" class="${S.cap===v?'on':''}">${v}</button>`).join('')}</div>
 <h2>Painel</h2>
 <div class="card">${['R','S','T'].map(p=>`<div class="kv"><span><span class="ph ${p}"></span>Fase ${p}</span><b>${fmt(L.l[p])} A</b></div>`).join('')}
 <div class="kv"><span>Desequilíbrio</span><b class="${L.imb<=10?'ok':L.imb<=20?'warn':'bad'}">${fmt(L.imb)} %</b></div>
 ${obs()}</div>
 <div class="fab"><button class="btn cta" data-act="add">+ Equipamento</button> <button class="btn" style="background:#0b0a14" data-act="size">Dimensionar</button></div>`;
 const z=zoomOf(R),sv=$('#board');sv.setAttribute('width',Math.round(R.W*z));sv.setAttribute('height',Math.round(R.H*z));
 const nw=$('#bwrap');nw.scrollLeft=sl;nw.scrollTop=stp;
 bindBoard(R);updUR();
}

function obs(){
 const o=[],cs=S.it.filter(c=>c.k==='dj'||c.k==='smart');
 const bad=t=>o.push(`<span class="bad">${t}</span>`),warn=t=>o.push(`<span class="warn">${t}</span>`);
 cs.forEach(c=>{
  if(c.ib&&c.ib>c.In)bad(`${esc(c.nome)}: carga de ${fmt(c.ib)} A acima do disjuntor de ${c.In} A`);
  else if(c.ib&&c.cont&&c.In<c.ib*D.margemCont)warn(`${esc(c.nome)}: disjuntor de ${c.In} A quase no limite da carga (${fmt(c.ib)} A)`);
  if(c.s&&c.Iz&&c.In>c.Iz)bad(`${esc(c.nome)}: disjuntor de ${c.In} A acima da capacidade do cabo (${fmt(c.Iz)} A)`);
  if(!c.ib)o.push(`<span class="muted">${esc(c.nome)}: carga não informada, sem conferência</span>`);
 });
 if(cs.length&&!S.it.some(c=>c.k==='dr'))warn('Sem DR no quadro');
 if(cs.length&&!S.it.some(c=>c.k==='dps'))warn('Sem DPS no quadro');
 // pentes
 S.pentes.forEach(p=>sobPente(p).forEach(({c,ph})=>{
  if(c.poles>1&&new Set(ph).size<c.poles)bad(`${esc(c.nome)}: ${c.poles} polos no pente ${p.fases.length}F ficam com fase repetida (${ph.join('')})`);
  else if(c.fase&&normF(ph.join(''))!==c.fase)warn(`${esc(c.nome)}: no pente recebe ${normF(ph.join(''))}, mas está cadastrado em ${c.fase}. Toque no pente e aplique as fases.`)}));
 // cabos: cores e ligações conforme NBR 5410, 6.1.5.3
 const iz=AMP();
 S.wires.forEach(w=>{const A=termRole(w.a),B=termRole(w.b);if(!A||!B)return;
  const nm=`Cabo ${CORN[w.cor].toLowerCase()} ${esc(A.nome)} → ${esc(B.nome)}`,rs=[A.role,B.role],fc=FCOR.R===w.cor||FCOR.S===w.cor||FCOR.T===w.cor;
  if(w.cor==='azul'&&rs.some(r=>r==='F'||r==='PE'))bad(`${nm}: azul é exclusivo do neutro (NBR 5410, 6.1.5.3)`);
  if(w.cor==='verde'&&rs.some(r=>r!=='PE'))bad(`${nm}: verde é exclusivo do condutor de proteção PE (NBR 5410, 6.1.5.3)`);
  if(fc&&rs.some(r=>r==='N'||r==='PE'))bad(`${nm}: cor de fase ligada em neutro ou terra`);
  if(rs.includes('N')&&rs.includes('F'))bad(`${nm}: liga neutro em fase`);
  if(rs.includes('PE')&&(rs.includes('F')||rs.includes('N')))bad(`${nm}: liga terra em ${rs.includes('F')?'fase':'neutro'}`);
  if(A.ph&&B.ph&&A.ph!==B.ph)bad(`${nm}: curto entre as fases ${A.ph} e ${B.ph}`);
  const ph=A.ph||B.ph;if(ph&&fc&&FCOR[ph]!==w.cor)warn(`${nm}: fase ${ph} usa ${CORN[FCOR[ph]].toLowerCase()} na convenção do quadro`);
  const dps=[A,B].some(t=>t.c&&t.c.k==='dps');
  if(!dps)[A,B].forEach(t=>{const c=t.c;if(c&&(c.k==='dj'||c.k==='smart')){const z=(iz.find(r=>r[0]==w.s)||[])[1];if(z&&z<c.In)bad(`${nm}: ${fmt(w.s)} mm² conduz ${z} A, abaixo do disjuntor de ${c.In} A`)}});
  if([A,B].some(t=>t.c&&t.c.k==='dps')&&w.s<4)warn(`${nm}: condutor de DPS com menos de 4 mm²`);
 });
 if(S.wires.length)S.it.filter(c=>c.k==='dps').forEach(c=>{for(let p=0;p<c.poles;p++){const r=`${c.id}|b|${p}`;
  if(!S.wires.some(w=>(w.a===r&&w.b==='BAR|PE')||(w.b===r&&w.a==='BAR|PE')))warn(`${esc(c.nome)}: saída do DPS não está ligada ao barramento PE`)}});
 return`<p class="muted" style="margin-top:8px">${o.length?o.join('<br>'):'<span class="ok">Sem alertas.</span>'}</p>`;
}

function pick(r){
 if(!M.a){M.a=r;const t=termRole(r)||{};const sg=t.role==='N'?'azul':t.role==='PE'?'verde':t.ph?FCOR[t.ph]:null;
  if(sg&&sg!==M.cor){M.cor=sg;toast('Cor sugerida: '+CORN[sg])}return vMont()}
 if(M.a===r){M.a=null;return vMont()}
 if(S.wires.some(w=>(w.a===M.a&&w.b===r)||(w.a===r&&w.b===M.a))){toast('Essa conexão já existe');M.a=null;return vMont()}
 S.wires.push({id:'w'+(S.seq++),a:M.a,b:r,cor:M.cor,s:secSug(M.a,r)});M.a=null;save();vMont();toast('Conexão criada');
}
// seção sugerida: a do circuito ligado; DPS 4 mm²; alimentação e DR a maior do quadro (mín. 10)
function secSug(a,b){const ts=[a,b].map(termRole).filter(Boolean);
 const br=ts.map(t=>t.c).filter(c=>c&&(c.k==='dj'||c.k==='smart')&&c.s).map(c=>c.s);
 if(br.length)return Math.max(...br);
 if(ts.some(t=>t.c&&t.c.k==='dps'))return 4;
 const all=S.it.filter(c=>c.s).map(c=>c.s),mx=all.length?Math.max(...all):2.5;
 return ts.some(t=>!t.c||t.c.k==='dr')?Math.max(mx,10):2.5;
}

/* ---------- arrastar no quadro: mouse e toque ---------- */
let noScroll=false;
document.addEventListener('touchmove',e=>{if(noScroll)e.preventDefault()},{passive:false});
function bindBoard(R){
 const sv=$('#board'),cg=sv&&sv.querySelector('#cg'),wrap=$('#bwrap');if(!sv)return;
 const P=e=>{const p=sv.createSVGPoint();p.x=e.clientX;p.y=e.clientY;return p.matrixTransform(cg.getScreenCTM().inverse())};
 let st=null,ind=null;
 sv.addEventListener('click',e=>{const t=e.target.closest('.term,.wire');if(!t)return;
  if(M.mode==='wire'&&t.classList.contains('term'))pick(t.dataset.t);
  else if(M.mode==='move'&&t.classList.contains('wire'))wireSheet(t.dataset.w)});
 sv.addEventListener('pointerdown',e=>{
  if(M.mode!=='move'||(e.pointerType==='mouse'&&e.button!==0))return;
  const t=e.target.closest('.mod,.pente');if(!t)return;
  const kind=t.classList.contains('mod')?'mod':'pente';
  st={kind,id:kind==='mod'?t.dataset.id:t.dataset.pid,el:t,sx:e.clientX,sy:e.clientY,p0:P(e),pt:e.pointerType,on:false,bx:+t.dataset.x,by:+t.dataset.y};
  if(e.pointerType!=='mouse')st.timer=setTimeout(()=>{if(st&&!st.on)start()},300);
  addEventListener('pointermove',mv,{passive:false});addEventListener('pointerup',up);addEventListener('pointercancel',cancel);
 });
 function start(){st.on=true;noScroll=true;cg.appendChild(st.el);st.el.classList.add('held');
  ind=document.createElementNS(NS,'rect');ind.setAttribute('class','ins');ind.style.display='none';cg.appendChild(ind);
  if(navigator.vibrate)try{navigator.vibrate(12)}catch(_){}}
 function mv(e){if(!st)return;const d=Math.hypot(e.clientX-st.sx,e.clientY-st.sy);
  if(!st.on){if(st.pt==='mouse'&&d>5)start();else{if(st.pt!=='mouse'&&d>12)end();return}}
  e.preventDefault();const p=P(e);
  st.el.setAttribute('transform',`translate(${st.bx+p.x-st.p0.x},${st.by+p.y-st.p0.y})`);
  show(p);
  const wr=wrap.getBoundingClientRect();
  if(e.clientX<wr.left+30)wrap.scrollLeft-=14;else if(e.clientX>wr.right-30)wrap.scrollLeft+=14;
  if(e.clientY<wr.top+30)wrap.scrollTop-=14;else if(e.clientY>wr.bottom-30)wrap.scrollTop+=14;
  if(e.clientY<80)scrollBy(0,-12);else if(e.clientY>innerHeight-100)scrollBy(0,12)}
 function tgt(p){
  if(st.kind==='mod'){let bi=-1,bd=1e9;R.bays.forEach((b,i)=>{const d=Math.abs(p.y-(b.y+MH/2));if(d<bd){bd=d;bi=i}});if(bi<0||bd>MH*1.3)return null;
   const list=S.bays[bi].filter(i=>i!==st.id);let idx=list.length,x=0,ix=0;
   for(let i=0;i<list.length;i++){const w=item(list[i]).poles*MW;if(p.x<x+w/2){idx=i;break}x+=w}
   for(let i=0;i<idx;i++)ix+=item(list[i]).poles*MW;
   return{bi,idx,ix}}
  const pe=S.pentes.find(q=>q.id===st.id);let bi=-1,bd=1e9;
  R.bays.forEach((b,i)=>{const d=Math.abs(p.y-(b.y-PB/2));if(d<bd){bd=d;bi=i}});if(bi<0||bd>MH)return null;
  const s=Math.max(0,Math.min(R.cap-pe.len,Math.round((st.bx+p.x-st.p0.x)/MW)));return{bi,s,len:pe.len}}
 function show(p){const t=tgt(p);if(!t){ind.style.display='none';return}ind.style.display='';const b=R.bays[t.bi];
  if(st.kind==='mod'){ind.setAttribute('x',t.ix-3);ind.setAttribute('y',b.y-4);ind.setAttribute('width',4);ind.setAttribute('height',MH+8);ind.setAttribute('class','ins')}
  else{ind.setAttribute('x',t.s*MW);ind.setAttribute('y',b.y-PB-2);ind.setAttribute('width',t.len*MW);ind.setAttribute('height',PB+10);ind.setAttribute('class','ins ghost')}}
 function up(e){if(!st)return;clearTimeout(st.timer);
  const was=st.on,kind=st.kind,id=st.id,tap=!was&&Math.hypot(e.clientX-st.sx,e.clientY-st.sy)<8;
  let t=null;if(was)t=tgt(P(e));end();
  if(was){if(!t)return vMont();
   if(kind==='mod'){const c=item(id),rest=S.bays[t.bi].filter(i=>i!==id);
    if(poles(rest)+c.poles>S.cap){toast(`Baia cheia (${S.cap} módulos)`);return vMont()}
    S.bays=S.bays.map(b=>b.filter(i=>i!==id));S.bays[t.bi]=rest;rest.splice(t.idx,0,id)}
   else{const pe=S.pentes.find(q=>q.id===id);pe.bay=t.bi;pe.start=t.s}
   save();vMont()}
  else if(tap)kind==='mod'?editSheet(id):penteSheet(id)}
 function cancel(){const was=st&&st.on;end();if(was)vMont()}
 function end(){if(!st)return;clearTimeout(st.timer);noScroll=false;if(ind){ind.remove();ind=null}st.el.classList.remove('held');
  removeEventListener('pointermove',mv);removeEventListener('pointerup',up);removeEventListener('pointercancel',cancel);st=null}
}

function wireSheet(id){const w=S.wires.find(w=>w.id===id);if(!w)return;const A=termRole(w.a),B=termRole(w.b);
 sheet(`<h2 style="margin-top:0">Cabo</h2><div class="muted">${esc(A?.nome||'?')} → ${esc(B?.nome||'?')}</div>
 <label>Cor</label><div class="sw">${Object.keys(COR).map(k=>`<button data-act="w_cor" data-id="${id}" data-v="${k}" class="${w.cor===k?'on':''}" title="${CORN[k]}" style="--c:${COR[k]}"></button>`).join('')}</div>
 <label>Seção (mm²)</label><div class="seg">${SEC.map(s=>`<button data-act="w_s" data-id="${id}" data-v="${s}" class="${w.s==s?'on':''}">${fmt(s)}</button>`).join('')}</div>
 <div class="row" style="margin-top:14px"><button class="btn bad" data-act="w_del" data-id="${id}">Excluir cabo</button><button class="btn ghost" data-act="close">Fechar</button></div>`)}
function penteSheet(pid){const p=S.pentes.find(p=>p.id===pid);if(!p)return;const n=p.fases.length;
 const seqs=n===1?['R','S','T']:n===2?['RS','ST','TR']:['RST','STR','TRS'];
 const lens=[...new Set([6,12,18,24,30,p.len])].filter(v=>v<=S.cap).sort((a,b)=>a-b);
 sheet(`<h2 style="margin-top:0">Pente ${['','monofásico','bifásico','trifásico'][n]}</h2>
 <label>Tipo</label><div class="seg">${[[1,'Mono'],[2,'Bi'],[3,'Tri']].map(([v,l])=>`<button data-act="p_n" data-id="${pid}" data-v="${v}" class="${n===v?'on':''}">${l}</button>`).join('')}</div>
 <label>Sequência de fases</label><div class="seg">${seqs.map(f=>`<button data-act="p_f" data-id="${pid}" data-v="${f}" class="${p.fases===f?'on':''}">${f}</button>`).join('')}</div>
 <label>Comprimento (módulos)</label><div class="seg">${lens.map(v=>`<button data-act="p_len" data-id="${pid}" data-v="${v}" class="${p.len===v?'on':''}">${v}</button>`).join('')}</div>
 <p class="muted">O pente liga o borne de entrada dos disjuntores que ficam embaixo dele. Segure e arraste para posicionar.</p>
 <button class="btn" style="width:100%" data-act="p_apply" data-id="${pid}">Aplicar fases do pente aos disjuntores</button>
 <div class="row" style="margin-top:8px"><button class="btn bad" data-act="p_del" data-id="${pid}">Excluir</button><button class="btn ghost" data-act="close">Fechar</button></div>`)}

/* ---------- folhas ---------- */
function sheet(h){const s=$('#sheet');s.innerHTML=`<div>${h}</div>`;s.hidden=false}
function closeSheet(){$('#sheet').hidden=true}
function editSheet(id){
 const c=S.it.find(c=>c.id===id);if(!c)return;
 const isc=c.k==='dj'||c.k==='smart';
 sheet(`<h2 style="margin-top:0">Editar ${c.k==='dj'?'disjuntor':c.k==='dr'?'DR':c.k==='dps'?'DPS':'disjuntor inteligente'}</h2>
 <label>Nome do circuito</label><input id="e_nome" value="${esc(c.nome)}">
 <div class="row"><div><label>${c.k==='dps'?'kA':'Corrente (A)'}</label><input id="e_in" type="number" value="${c.In}"></div>
 ${isc?`<div><label>Potência (W)</label><input id="e_pot" type="number" inputmode="decimal" placeholder="soma dos aparelhos" value="${Math.round(potDe(c))||''}"></div>`:''}</div>
 ${isc?`<label>Tensão</label>${seg('e_volt',[[127,'127 V'],[220,'220 V']],voltDe(c))}
 <div class="kv"><span>Corrente de carga</span><b id="e_ibv">—</b></div><div id="e_sug" class="muted" style="margin-top:4px"></div>`:''}
 <label>Polos</label>${seg('e_poles',[[1,'1P'],[2,'2P'],[3,'3P'],[4,'4P']].filter(x=>c.k==='dr'?x[0]>=2:c.k==='dps'?(x[0]==1||x[0]==4):x[0]<4),c.poles)}
 ${isc?`<label>Fase</label>${seg('e_fase',(c.poles==1?['R','S','T']:c.poles==2?pairs:['RST']).map(p=>[p,p]),c.fase)}`:''}
 <div class="row" style="margin-top:14px"><button class="btn cta" data-act="e_ok" data-id="${id}">Salvar</button><button class="btn ghost" data-act="e_dup" data-id="${id}">Duplicar</button><button class="btn bad" data-act="e_del" data-id="${id}">Excluir</button></div>
 <button class="btn ghost" style="width:100%;margin-top:8px" data-act="close">Fechar</button>`);
 eLive();
}
// potência e tensão do circuito: usa o que veio do cálculo; senão deduz da corrente salva
function voltDe(c){return c.volt||(c.poles>1?220:S.volt)}
function potDe(c){if(c.pot)return c.pot;if(!c.ib)return 0;
 if(c.ib>200&&c.ib>c.In*3)return c.ib; // watts digitados no antigo campo de ampères
const v=voltDe(c),fp=c.fp||1;return c.poles===3?c.ib*Math.sqrt(3)*v*fp:c.ib*v*fp}
function ibDe(pot,poles,v,fp){return!pot?0:poles===3?pot/(Math.sqrt(3)*v*fp):pot/(v*fp)}
function eLive(){const sh=$('#sheet'),pe=$('#e_pot');if(!pe||sh.hidden)return;
 const g=n=>sh.querySelector(`[data-seg=${n}] .on`)?.dataset.v,c=S.it.find(c=>c.id===sh.querySelector('[data-act=e_ok]').dataset.id);
 const P=+pe.value||0,po=+(g('e_poles')||c.poles),v=+(g('e_volt')||voltDe(c)),ib=ibDe(P,po,v,c.fp||1);
 $('#e_ibv').textContent=ib?fmt(ib)+' A':'—';
 if(!ib){$('#e_sug').textContent='';return}
 const need=ib*(c.cont?D.margemCont:1),min=Math.max(D.breakers.find(b=>b>need)||D.breakers[D.breakers.length-1],c.minIn||0),In=+$('#e_in').value||0;
 $('#e_sug').innerHTML=`Disjuntor mínimo para essa carga: <b>${min} A</b>${In&&In<min?' <span class="bad">· o atual está abaixo</span>':''}${c.s?` · cabo ${fmt(c.s)} mm² aguenta ${fmt(c.Iz||0)} A`:''}`}
let AD={k:'dj',poles:1};
function addSheet(){
 const K={dj:['Disjuntor',[1,2,3],[10,16,20,25,32,40,50,63,70]],dr:['DR',[2,4],[25,40,63,80]],dps:['DPS',[1,4],[20,45]],smart:['Inteligente',[1,2],[10,16,20,25,32,40]],pente:['Pente',[1,2,3],[6,12,18,24,30].filter(v=>v<=S.cap)]};
 const [n,pl,am]=K[AD.k];if(!pl.includes(AD.poles))AD.poles=pl[0];
 sheet(`<h2 style="margin-top:0">Adicionar equipamento</h2>
 ${seg('ad_k',Object.entries(K).map(([k,v])=>[k,v[0]]),AD.k)}
 <label>${AD.k==='pente'?'Tipo':'Polos'}</label>${seg('ad_p',pl.map(p=>[p,AD.k==='pente'?['','Monofásico','Bifásico','Trifásico'][p]:p+'P']),AD.poles)}
 <label>${AD.k==='dps'?'Corrente de surto (kA)':AD.k==='pente'?'Comprimento (módulos)':'Amperagem'}</label>
 <div class="seg">${am.map(a=>`<button data-act="ad_add" data-a="${a}">${a}${AD.k==='dps'?' kA':AD.k==='pente'?' mód':' A'}</button>`).join('')}</div>
 ${AD.k==='pente'?'<p class="muted">O pente entra na primeira baia. Segure e arraste até os disjuntores.</p>':''}
 <button class="btn ghost" style="width:100%;margin-top:14px" data-act="close">Fechar</button>`);
}

/* ---------- etiqueta para a tampa do quadro ---------- */
// Tamanho real: 1 módulo DIN = 18 mm, para alinhar com os disjuntores. Sem cabos.
let PR={escala:'real',vagas:'0',lista:'1'};
function printSheet(){
 sheet(`<h2 style="margin-top:0">Etiqueta da tampa</h2>
 <p class="muted">Imprime os disjuntores e os nomes dos circuitos, sem os cabos. Folha A4 deitada.</p>
 <label>Escala</label>${seg('pr_escala',[['real','Tamanho real (18 mm/módulo)'],['fit','Caber na folha']],PR.escala)}
 <p class="muted">Tamanho real alinha com os disjuntores; baia longa sai em partes para emendar.</p>
 <label>Vagas livres</label>${seg('pr_vagas',[['0','Não mostrar'],['1','Mostrar como reserva']],PR.vagas)}
 <label>Lista de circuitos</label>${seg('pr_lista',[['1','Incluir'],['0','Não incluir']],PR.lista)}
 <button class="btn cta" style="width:100%;margin-top:14px" data-act="pr_go">Salvar PDF</button>
 <div class="row" style="margin-top:8px"><button class="btn ghost" data-act="pr_print">Imprimir pelo navegador</button><button class="btn ghost" data-act="close">Fechar</button></div>
 <p class="muted">No celular o PDF abre a tela de compartilhar (Salvar em Arquivos, WhatsApp, Imprimir). No computador ele é baixado. Imprima em 100%, sem ajustar à página.</p>`)}
function printHTML(){
 const W=281,real=PR.escala==='real',num={};let n=0;
 S.bays.flat().forEach(id=>{const c=item(id);if(c&&(c.k==='dj'||c.k==='smart'))num[id]=++n});
 const nomeDe=c=>c.k==='dr'?(c.nome||'DR'):c.k==='dps'?(c.nome||'DPS'):(c.nome||'Circuito');
 const cell=(m,mw)=>{const w=m.p*mw;
  if(!m.c)return`<div class="pm vaga" style="width:${w}mm"><div class="pt">&nbsp;</div><div class="pa">&nbsp;</div><div class="pnm" style="font-size:${Math.min(12,(w-2)/.42)}pt">RESERVA</div><div class="pf">&nbsp;</div></div>`;
  const c=m.c,k=c.k,nm=nomeDe(c);
  const top=k==='dr'?'DR':k==='dps'?'DPS':String(num[c.id]),amp=k==='dps'?`${c.In} kA`:`${c.In} A`;
  // fonte do nome: cabe na altura (56 mm) e na largura do módulo
  // Arial negrito: ~0,21 mm por caractere a cada pt; altura útil ~54 mm
  const L=nm.length,f1=Math.min(16,54/(L*.212),(w-2)/.42);
  const f2=/\s/.test(nm.trim())?Math.min(16,54/((Math.ceil(L/2)+3)*.212),(w-2)/(2*.45)):0;
  const fs=Math.max(7,f1,f2);
  return`<div class="pm k-${k}" style="width:${w}mm"><div class="pt" style="font-size:${Math.min(15,(w-1)/.45)}pt">${top}</div><div class="pa" style="font-size:${Math.min(11,(w-1)/.5)}pt">${amp}</div><div class="pnm" style="font-size:${fs.toFixed(1)}pt">${esc(nm)}</div><div class="pf">${(k==='dj'||k==='smart')&&c.fase?c.fase:'&nbsp;'}</div></div>`};
 const out=[`<div class="phd"><b>${esc(curS().nome)} · ${esc(curQ().nome)}</b><span>${new Date().toLocaleDateString('pt-BR')}</span></div>`];
 S.bays.forEach((b,bi)=>{
  const mods=b.map(item).filter(Boolean).map(c=>({c,p:c.poles}));
  if(PR.vagas==='1')for(let j=poles(b);j<S.cap;j++)mods.push({c:null,p:1});
  if(!mods.length)return;
  const tot=mods.reduce((a,m)=>a+m.p,0),mw=real?18:Math.min(18,W/tot),per=Math.floor(W/mw+1e-6);
  const parts=[];let cur=[],u=0;mods.forEach(m=>{if(u+m.p>per&&cur.length){parts.push(cur);cur=[];u=0}cur.push(m);u+=m.p});if(cur.length)parts.push(cur);
  parts.forEach((pt,i)=>out.push(`<div class="pbay"><div class="pbl">BAIA ${bi+1}${parts.length>1?` · parte ${i+1} de ${parts.length} (emende pela direita)`:''}</div><div class="prow">${pt.map(m=>cell(m,mw)).join('')}</div></div>`))});
 if(PR.lista==='1'){
  const rows=S.bays.flat().map(item).filter(Boolean);
  out.push(`<table class="plist"><thead><tr><th>Nº</th><th>Circuito</th><th>Disjuntor</th><th>Fase</th><th>Cabo</th><th>Potência</th></tr></thead><tbody>${rows.map(c=>{const isc=c.k==='dj'||c.k==='smart';
   return`<tr><td><b>${isc?num[c.id]:c.k==='dr'?'DR':'DPS'}</b></td><td>${esc(nomeDe(c))}</td><td>${c.k==='dps'?c.In+' kA':c.In+' A'} · ${c.poles}P</td><td>${isc&&c.fase?c.fase:'—'}</td><td>${c.s?fmt(c.s)+' mm²':'—'}</td><td>${c.pot?fmt(c.pot,0)+' W':'—'}</td></tr>`}).join('')}</tbody></table>`)}
 return out.join('');
}
// mesma etiqueta, gerada como arquivo PDF (pdf.js), sem depender do diálogo de impressão
function etiquetaPDF(){
 const P=window.PDF,d=new P.Doc(),MM=P.MM,X0=8,WU=281,real=PR.escala==='real',num={};let n=0;
 S.bays.flat().forEach(id=>{const c=item(id);if(c&&(c.k==='dj'||c.k==='smart'))num[id]=++n});
 const nomeDe=c=>c.k==='dr'?(c.nome||'DR'):c.k==='dps'?(c.nome||'DPS'):(c.nome||'Circuito');
 const fit=(t,wmm,max,bold=true)=>Math.min(max,(wmm*MM)/Math.max(1,P.tw(t,1,bold)));
 const cab=()=>{d.text(`${curS().nome} · ${curQ().nome}`,X0,12,11,{bold:true});d.text(new Date().toLocaleDateString('pt-BR'),X0+WU,12,10,{align:'right'});d.line(X0,14,X0+WU,14,1.2)};
 cab();let y=19;const CH=84;
 // nome vertical: 1 linha ou 2 linhas quebrando no espaço mais perto do meio
 const nome=(t,x,w,yb,gray=0)=>{const H=58*MM,wpt=(w-3)*MM;
  let best={fs:Math.min(18,H/P.tw(t,1,true),wpt/.9),ls:[t]};
  const sp=[...t.matchAll(/ /g)].map(m=>m.index);
  if(sp.length){const i=sp.reduce((a,b)=>Math.abs(b-t.length/2)<Math.abs(a-t.length/2)?b:a),l=[t.slice(0,i),t.slice(i+1)];
   const f2=Math.min(18,H/Math.max(P.tw(l[0],1,true),P.tw(l[1],1,true)),wpt/1.95);if(f2>best.fs*1.08)best={fs:f2,ls:l}}
  const fs=Math.max(6,best.fs),ls=1.1*fs,cx=x+w/2;
  const x1=best.ls.length===1?cx+.36*fs/MM:cx+(.72*fs-ls)/2/MM;
  best.ls.forEach((L,k)=>d.vtext(L,x1+k*ls/MM,yb,fs,{gray}))};
 const cel=(m,x,w)=>{
  if(!m.c){d.rect(x,y,w,CH,{dash:'3 2',lw:.6});nome('RESERVA',x,w,y+77,.5);return}
  const c=m.c,k=c.k,top=k==='dr'?'DR':k==='dps'?'DPS':String(num[c.id]),amp=k==='dps'?`${c.In} kA`:`${c.In} A`;
  d.rect(x,y,w,CH);d.line(x,y+16,x+w,y+16);d.line(x,y+79,x+w,y+79);
  d.text(top,x+w/2,y+8.5,fit(top,w-2,k==='dj'||k==='smart'?16:11),{bold:true,align:'center'});
  d.text(amp,x+w/2,y+14,fit(amp,w-2,11),{bold:true,align:'center'});
  nome(nomeDe(c),x,w,y+77);
  if((k==='dj'||k==='smart')&&c.fase)d.text(c.fase,x+w/2,y+82.8,9,{bold:true,align:'center'})};
 S.bays.forEach((b,bi)=>{
  const mods=b.map(item).filter(Boolean).map(c=>({c,p:c.poles}));
  if(PR.vagas==='1')for(let j=poles(b);j<S.cap;j++)mods.push({c:null,p:1});
  if(!mods.length)return;
  const tot=mods.reduce((a,m)=>a+m.p,0),mw=real?18:Math.min(18,WU/tot),per=Math.floor(WU/mw+1e-6);
  const parts=[];let cur=[],u=0;mods.forEach(m=>{if(u+m.p>per&&cur.length){parts.push(cur);cur=[];u=0}cur.push(m);u+=m.p});if(cur.length)parts.push(cur);
  parts.forEach((pt,i)=>{if(y+4+CH>203){d.add();cab();y=19}
   d.text(`BAIA ${bi+1}${parts.length>1?` · parte ${i+1} de ${parts.length} (emende pela direita)`:''}`,X0,y+2.5,8,{bold:true});y+=4;
   let x=X0;pt.forEach(m=>{cel(m,x,m.p*mw);x+=m.p*mw});y+=CH+6})});
 if(PR.lista==='1'){
  const cols=[['Nº',16],['Circuito',105],['Disjuntor',40],['Fase',25],['Cabo',45],['Potência',50]],RH=7;
  const row=(vals,head)=>{if(y+RH>203){d.add();cab();y=19;if(!head)row(cols.map(c=>c[0]),true)}let x=X0;if(head)d.fill(X0,y,WU,RH,.9);
   vals.forEach((v,i)=>{const w=cols[i][1];d.rect(x,y,w,RH,{lw:.5});let t=String(v),fs=10;while(fs>6&&P.tw(t,fs,head||i===0)>(w-3)*MM)fs-=.5;d.text(t,x+1.5,y+4.9,fs,{bold:head||i===0});x+=w});y+=RH};
  y+=2;row(cols.map(c=>c[0]),true);
  S.bays.flat().map(item).filter(Boolean).forEach(c=>{const isc=c.k==='dj'||c.k==='smart';
   row([isc?num[c.id]:c.k==='dr'?'DR':'DPS',nomeDe(c),`${c.k==='dps'?c.In+' kA':c.In+' A'} · ${c.poles}P`,isc&&c.fase?c.fase:'—',c.s?fmt(c.s)+' mm²':'—',c.pot?fmt(c.pot,0)+' W':'—'])})}
 return d.blob();
}
async function salvarPDF(){
 const limpa=t=>t.normalize('NFC').replace(/[^\p{L}\p{N} ._-]+/gu,' ').replace(/\s+/g,' ').trim();
 const nome=`Etiqueta ${limpa(curS().nome)} - ${limpa(curQ().nome)}.pdf`,blob=etiquetaPDF(),f=new File([blob],nome,{type:'application/pdf'});
 closeSheet();
 if(matchMedia('(pointer:coarse)').matches&&navigator.canShare&&navigator.canShare({files:[f]})){
  try{await navigator.share({files:[f],title:nome});return}catch(e){if(e.name==='AbortError')return}}
 const u=URL.createObjectURL(blob),a=document.createElement('a');a.href=u;a.download=nome;document.body.appendChild(a);a.click();a.remove();
 setTimeout(()=>URL.revokeObjectURL(u),60000);toast('PDF salvo: '+nome)}
function imprimir(){let el=$('#print');if(!el){el=document.createElement('div');el.id='print';document.body.appendChild(el)}
 el.innerHTML=printHTML();closeSheet();setTimeout(()=>window.print(),80)}

/* ---------- tela: serviços e quadros ---------- */
function vInicio(){
 const ab=aberto||S.cur.s,dois=(a,id,t,cls='bad')=>`<button class="btn sm ${cls}" data-act="${a}" data-id="${id}">${t}</button>`;
 $('#main').innerHTML=`<h2>Selecionar serviço</h2>
 ${S.servicos.map(s=>{const open=s.id===ab,n=s.quadros.reduce((a,q)=>a+q.it.length,0);
  return`<div class="card ${s.id===S.cur.s?'hl':''}">
  <div class="srow" data-act="s_open" data-id="${s.id}"><div><b>${esc(s.nome)}</b><div class="muted">${s.quadros.length} ${s.quadros.length>1?'quadros':'quadro'} · ${n} equipamento${n==1?'':'s'}</div></div><span class="muted">${open?'▲':'▼'}</span></div>
  ${open?`<div class="qlist">${s.quadros.map(q=>{const on=s.id===S.cur.s&&q.id===S.cur.q;
   return`<div class="qrow ${on?'on':''}"><div data-act="q_sel" data-s="${s.id}" data-id="${q.id}" style="flex:1"><b>${esc(q.nome)}</b>${on?' <span class="tag" style="color:var(--cta)">aberto</span>':''}<div class="muted">${q.it.length} equipamento${q.it.length==1?'':'s'} · ${q.bays.length} baia${q.bays.length==1?'':'s'}</div></div>
   ${dois('q_ren',q.id,'Renomear','ghost').replace('data-id','data-s="'+s.id+'" data-id')}${s.quadros.length>1?dois('q_del',q.id,'Excluir').replace('data-id','data-s="'+s.id+'" data-id'):''}</div>`}).join('')}
   <div class="row" style="margin-top:10px"><button class="btn" data-act="q_new" data-s="${s.id}">+ Adicionar quadro</button>${dois('s_ren',s.id,'Renomear serviço','ghost')}</div>
   ${S.servicos.length>1?`<div style="margin-top:8px">${dois('s_del',s.id,'Excluir serviço')}</div>`:''}</div>`:''}
  </div>`}).join('')}
 <button class="btn cta" style="width:100%;margin-top:6px" data-act="s_new">+ Criar serviço</button>
 <p class="muted" style="margin-top:10px">Cada quadro guarda seus circuitos, baias, pentes e cabos. Calcular, Quadro e Montagem trabalham no quadro aberto, mostrado no topo.</p>`;
}
function nomeSheet(tit,val,act,s,id){
 sheet(`<h2 style="margin-top:0">${tit}</h2><label>Nome</label><input id="nm" value="${esc(val)}" placeholder="Ex.: Casa Renato">
 <div class="row" style="margin-top:14px"><button class="btn cta" data-act="${act}" data-s="${s||''}" data-id="${id||''}">Salvar</button><button class="btn ghost" data-act="close">Cancelar</button></div>`);
 const i=$('#nm');i.focus();i.select();
 i.onkeydown=e=>{if(e.key==='Enter')$('#sheet [data-act="'+act+'"]').click()}}
function abrirQ(s,q){S.cur={s,q};M.a=null;F.volt=S.volt;save();hdr()}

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
 <h2>Dados</h2><div class="card"><button class="btn bad" data-act="wipe">Esvaziar o quadro aberto</button><p class="muted">Apaga circuitos, pentes e cabos de ${esc(curS().nome)} · ${esc(curQ().nome)}. Serviços e quadros se excluem na tela Início.</p><p class="muted">Tudo fica só neste aparelho.</p></div>`;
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
  else{sb.parentElement.querySelectorAll('button').forEach(b=>b.classList.toggle('on',b===sb));eLive()}
  return}
 if(e.target.id==='sheet')return closeSheet();
 const a=e.target.closest('[data-act]');if(!a)return;
 const act=a.dataset.act,id=a.dataset.id;
 if(act==='save'){const r=calc(F);if(!r.ok)return toast('Corrija o cálculo antes');
  addItem({nome:F.nome||'Circuito',poles:F.poles,In:r.In,ib:r.Ib,pot:F.pot,volt:F.volt,fp:F.fp,minIn:F.minIn,dist:F.dist,s:r.s,Iz:r.Iz,mol:F.mol,cont:F.cont});toast(`Salvo em ${curS().nome} · ${curQ().nome}`)}
 else if(act==='balance'){balance();vQuadro();toast('Fases balanceadas')}
 else if(act==='edit')editSheet(id);
 else if(act==='close')closeSheet();
 else if(act==='e_ok'){const c=S.it.find(c=>c.id===id),sh=$('#sheet');
  c.nome=$('#e_nome').value||c.nome;c.In=+$('#e_in').value||c.In;
  const g=n=>sh.querySelector(`[data-seg=${n}] .on`)?.dataset.v;
  if(g('e_poles'))c.poles=+g('e_poles');
  if($('#e_pot')){c.pot=+$('#e_pot').value||0;c.volt=+(g('e_volt')||voltDe(c));c.ib=ibDe(c.pot,c.poles,c.volt,c.fp||1)}
  if(c.k==='dj'||c.k==='smart'){const ok=c.poles==1?['R','S','T']:c.poles==2?pairs:['RST'],w=g('e_fase');
   c.fase=ok.includes(w)?w:ok.includes(c.fase)?c.fase:lightest(c.poles)}
  sync();save();closeSheet();refresh()}
 else if(act==='e_dup'){const c=S.it.find(c=>c.id===id);addItem(Object.assign({},c,{id:undefined,nome:c.nome+' (cópia)'}));closeSheet();refresh()}
 else if(act==='e_del'){S.it=S.it.filter(c=>c.id!==id);sync();save();closeSheet();refresh()}
 else if(act==='add')addSheet();
 else if(act==='ad_add'&&AD.k==='pente'){S.pentes.push({id:'p'+(S.seq++),fases:['','R','RS','RST'][AD.poles],bay:0,start:0,len:Math.min(+a.dataset.a,S.cap)});sync();save();closeSheet();vMont();toast('Pente adicionado: arraste até os disjuntores')}
 else if(act==='ad_add'){addItem({k:AD.k,poles:AD.poles,In:+a.dataset.a,nome:AD.k==='dr'?'DR geral':AD.k==='dps'?'DPS':'Novo circuito'});closeSheet();vMont();toast('Adicionado')}
 else if(act==='size'){balance();organize();vMont();toast('Quadro dimensionado')}
 else if(act==='addbay'){S.bays.push([]);save();vMont()}
 else if(act==='delbay'){const i=S.bays.findIndex((b,i)=>i>0&&!b.length);if(i>0){S.bays.splice(i,1);S.pentes=S.pentes.filter(p=>p.bay!==i);S.pentes.forEach(p=>{if(p.bay>i)p.bay--});save();vMont()}else toast('Nenhuma baia vazia')}
 else if(act==='undo')voltar(UN,RE,'Desfeito');
 else if(act==='redo')voltar(RE,UN,'Refeito');
 else if(act==='home')setTab('inicio');
 else if(act==='s_open'){aberto=(aberto||S.cur.s)===id?'-':id;vInicio()}
 else if(act==='s_new')nomeSheet('Criar serviço','','s_new_ok');
 else if(act==='s_new_ok'){const nome=$('#nm').value.trim();if(!nome)return toast('Dê um nome ao serviço');
  const q=novoQ('Quadro 1'),sv={id:uid('s'),nome,quadros:[q]};S.servicos.push(sv);abrirQ(sv.id,q.id);aberto=sv.id;closeSheet();vInicio();toast('Serviço criado')}
 else if(act==='s_ren'){const sv=S.servicos.find(x=>x.id===id);nomeSheet('Renomear serviço',sv.nome,'s_ren_ok','',id)}
 else if(act==='s_ren_ok'){const sv=S.servicos.find(x=>x.id===id),nome=$('#nm').value.trim();if(nome)sv.nome=nome;save();hdr();closeSheet();vInicio()}
 else if(act==='s_del'){if(!a.dataset.sure){a.dataset.sure=1;a.textContent='Toque de novo: apaga o serviço e todos os quadros';return}
  S.servicos=S.servicos.filter(x=>x.id!==id);if(S.cur.s===id){const sv=S.servicos[0];abrirQ(sv.id,sv.quadros[0].id)}save();hdr();vInicio();toast('Serviço excluído')}
 else if(act==='q_new'){const sv=S.servicos.find(x=>x.id===a.dataset.s);nomeSheet('Adicionar quadro','Quadro '+(sv.quadros.length+1),'q_new_ok',sv.id)}
 else if(act==='q_new_ok'){const sv=S.servicos.find(x=>x.id===a.dataset.s),q=novoQ($('#nm').value.trim()||'Quadro '+(sv.quadros.length+1));
  sv.quadros.push(q);abrirQ(sv.id,q.id);closeSheet();vInicio();toast('Quadro adicionado e aberto')}
 else if(act==='q_ren'){const q=S.servicos.find(x=>x.id===a.dataset.s).quadros.find(x=>x.id===id);nomeSheet('Renomear quadro',q.nome,'q_ren_ok',a.dataset.s,id)}
 else if(act==='q_ren_ok'){const q=S.servicos.find(x=>x.id===a.dataset.s).quadros.find(x=>x.id===id),nome=$('#nm').value.trim();if(nome)q.nome=nome;save();hdr();closeSheet();vInicio()}
 else if(act==='q_del'){if(!a.dataset.sure){a.dataset.sure=1;a.textContent='Toque de novo';return}
  const sv=S.servicos.find(x=>x.id===a.dataset.s);sv.quadros=sv.quadros.filter(x=>x.id!==id);if(S.cur.q===id)abrirQ(sv.id,sv.quadros[0].id);save();hdr();vInicio();toast('Quadro excluído')}
 else if(act==='q_sel'){abrirQ(a.dataset.s,id);aberto=a.dataset.s;toast(`${curS().nome} · ${curQ().nome} aberto`);setTab('quadro')}
 else if(act==='pr_open')printSheet();
 else if(act==='pr_go'){const sh=$('#sheet'),g=n=>sh.querySelector(`[data-seg=${n}] .on`)?.dataset.v;PR={escala:g('pr_escala')||'real',vagas:g('pr_vagas')||'0',lista:g('pr_lista')||'1'};salvarPDF()}
 else if(act==='pr_print'){const sh=$('#sheet'),g=n=>sh.querySelector(`[data-seg=${n}] .on`)?.dataset.v;PR={escala:g('pr_escala')||'real',vagas:g('pr_vagas')||'0',lista:g('pr_lista')||'1'};imprimir()}
 else if(act==='m_mode'){M.mode=a.dataset.v;M.a=null;vMont()}
 else if(act==='m_cor'){M.cor=a.dataset.v;vMont()}
 else if(act==='m_cancel'){M.a=null;vMont()}
 else if(act==='m_zoom'){const R=route(),v=+a.dataset.v,w=($('#bwrap')?.clientWidth||360)-4;
  S.zoom=v===0?Math.min(1.5,w/R.W):Math.max(.25,Math.min(2,zoomOf(R)*(v>0?1.25:.8)));save();vMont()}
 else if(act==='m_cap'){S.cap=+a.dataset.v;sync();save();vMont()}
 else if(act==='m_clear'){if(a.dataset.sure){S.wires=[];save();vMont()}else{a.dataset.sure=1;a.textContent='Toque de novo para apagar'}}
 else if(act==='w_cor'||act==='w_s'||act==='w_del'){const w=S.wires.find(w=>w.id===id);if(!w)return;
  if(act==='w_cor')w.cor=a.dataset.v;else if(act==='w_s')w.s=+a.dataset.v;else S.wires=S.wires.filter(x=>x!==w);
  save();vMont();act==='w_del'?closeSheet():wireSheet(id)}
 else if(act.startsWith('p_')){const p=S.pentes.find(p=>p.id===id);if(!p)return;const v=a.dataset.v;
  if(act==='p_n')p.fases=['','R','RS','RST'][+v];
  else if(act==='p_f')p.fases=v;
  else if(act==='p_len'){p.len=+v;p.start=Math.min(p.start,S.cap-p.len)}
  else if(act==='p_apply'){let n=0,x=0;sobPente(p).forEach(({c,ph})=>{if(new Set(ph).size===c.poles){c.fase=normF(ph.join(''));n++}else x++});
   toast(n?`${n} disjuntor(es) atualizado(s)`+(x?`, ${x} com fase repetida`:''):'Nenhum disjuntor inteiro embaixo do pente')}
  else if(act==='p_del'){S.pentes=S.pentes.filter(q=>q!==p);save();closeSheet();return vMont()}
  save();vMont();penteSheet(id)}
 else if(act==='nrreset'){S.nr={};save();vNormas()}
 else if(act==='atualizar'){
  a.textContent='Atualizando…';
  (async()=>{try{
   if('serviceWorker' in navigator){const rs=await navigator.serviceWorker.getRegistrations();for(const r of rs)await r.unregister()}
   if(window.caches){const ks=await caches.keys();for(const k of ks)await caches.delete(k)}
  }catch(e){}
  location.reload(true)})()}
 else if(act==='wipe'){if(a.dataset.sure){S.it=[];S.bays=[[]];S.pentes=[];S.wires=[];save();toast('Apagado');vCfg()}else{a.dataset.sure=1;a.textContent='Toque de novo para confirmar'}}
});
function refresh(){({quadro:vQuadro,mont:vMont})[tab]?.()}
document.addEventListener('input',e=>{
 if(e.target.id==='e_pot'||e.target.id==='e_in')return eLive();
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
function hdr(){$('#std').textContent=S.padrao==='neo'?'NEOENERGIA DF':'PADRÃO GENÉRICO';$('#cur').textContent=`${curS().nome} › ${curQ().nome}`}
try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){} // grava a migração sem entrar no histórico
F.volt=S.volt;hdr();updUR();setTab('inicio');
if('serviceWorker' in navigator)navigator.serviceWorker.register('/sw.js',{scope:'/'}).catch(()=>{});
})();
