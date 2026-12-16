// Motor de cálculo: capacidade de condução, fatores de correção, queda de
// tensão em corrente alternada e escolha do disjuntor.
// Dados em tabelas.js. Método da queda conforme guia de baixa tensão Prysmian.
(()=>{
const T=window.TAB;
const F=60,PI=Math.PI;

const metodos=[
 {id:'A1',n:[2,3],t:'A1 · condutores em eletroduto em parede isolante'},
 {id:'A2',n:[2,3],t:'A2 · cabo multipolar em eletroduto em parede isolante'},
 {id:'B1',n:[2,3],t:'B1 · condutores em eletroduto em alvenaria'},
 {id:'B2',n:[2,3],t:'B2 · cabo multipolar em eletroduto em alvenaria'},
 {id:'C' ,n:[2,3],t:'C · cabo sobre parede, teto ou bandeja não perfurada'},
 {id:'D' ,n:[2,3],t:'D · cabo em eletroduto enterrado',solo:true},
 {id:'E' ,n:[2,3],t:'E · cabo multipolar ao ar livre'},
 {id:'F' ,n:[2,3],t:'F · cabos unipolares justapostos ao ar livre'},
 {id:'G' ,n:[3],  t:'G · cabos unipolares espaçados ao ar livre'}
];
// disposição dos condutores, quando o método tem mais de uma coluna
const disps={
 'F3':[['T','trifólio'],['J','em linha, justapostos']],
 'G3':[['H','espaçados na horizontal'],['V','espaçados na vertical']]
};
const refsAgrup=[
 ['Ref1','Em feixe, em eletroduto ou conduto fechado'],
 ['Ref2','Camada única sobre parede, piso ou bandeja não perfurada'],
 ['Ref3','Camada única no teto'],
 ['Ref4','Camada única em bandeja perfurada'],
 ['Ref5','Camada única sobre leito ou suporte']
];
function col(metodo,n,disp){
 if(metodo==='F'||metodo==='G'){
  if(metodo==='F'&&n===2)return'F2J';
  return metodo+n+(disp||(metodo==='F'?'T':'H'));
 }
 if(metodo==='E')return'E'+n+'n';
 return metodo+n+'n';
}
function tabela(material,isol,metodo){
 const nome=isol+'_'+(material==='AL'?'AL':'COBRE');
 return('EFG'.indexOf(metodo)>=0&&metodo.length===1)?T.EFG[nome]:T.AD[nome];
}
function colunas(metodo){return('EFG'.indexOf(metodo)>=0&&metodo.length===1)?T.colsEFG:T.colsAD}
/** Lista [seção, corrente admissível tabelada] das seções comerciais do material. */
function ampacidade(material,isol,metodo,n,disp){
 const tab=tabela(material,isol,metodo),c=colunas(metodo).indexOf(col(metodo,n,disp));
 if(!tab||c<0)return[];
 const ok=new Set(T.secoes[material==='AL'?'AL':'COBRE']);
 return tab.filter(r=>ok.has(r[0])&&r[1+c]>0).map(r=>[r[0],r[1+c]]);
}
/** Fator de correção por temperatura. Tabelas valem a 30 °C no ar e 20 °C no solo. */
function fTemp(t,local,isol){
 const tb=local==='solo'?T.tempSolo:T.tempAr,ref=local==='solo'?20:30;
 if(t===ref)return 1;
 const pares=tb.temperatura.map((x,i)=>[x,tb[isol][i]]).concat([[ref,1]]).sort((a,b)=>a[0]-b[0]);
 for(const [x,f] of pares)if(t<=x)return f;         // escolhe a faixa seguinte: conservador
 return pares[pares.length-1][1];
}
/** Fator de correção por agrupamento de circuitos. */
function fAgrup(ref,nCirc){
 const l=T.agrup[ref]||T.agrup.Ref1;
 return l[Math.min(Math.max(1,nCirc)-1,l.length-1)];
}
/** Diâmetro do condutor metálico (mm) estimado pela seção. */
function diametro(s){
 return 2.20403231067812+0.132602333215558*s-0.000442075287771815*s*s
  +8.00241761643337e-7*s*s*s-5.09391184552829e-10*s*s*s*s;
}
function r0(material,s){
 const t=T.r0[material==='AL'?'AL':'COBRE'],i=t.secaoRetaLista.indexOf(s);
 return i<0?null:t.R0[i];
}
const alfa=m=>m==='AL'?0.00403:0.00393;
const topo=i=>i==='EPR'?90:70;
/** GMD (mm) a partir da distância entre eixos e da disposição. */
function gmd(n,disp,d){
 if(n===2)return d;
 if(disp==='T')return d;              // trifólio
 return d*Math.cbrt(2);               // três em linha ou espaçados
}
/**
 * Queda de tensão em corrente alternada.
 * Resistência CC corrigida para a temperatura de operação, mais efeito
 * pelicular e de proximidade, mais reatância indutiva pela GMD.
 */
function queda(o){
 const R0=r0(o.material,o.s);if(!R0)return null;
 const Rl=R0*(1+alfa(o.material)*(topo(o.isol)-20));            // Ω/km a 70 ou 90 °C
 const dc=diametro(o.s),de=o.distEixos||2*dc;
 const xs2=(8*PI*F/Rl)*1e-4, xs4=xs2*xs2, ys=xs4/(192+0.8*xs4);
 const kp=o.material==='AL'?1:0.8;
 const xp2=(8*PI*F/Rl)*1e-4*kp, xp4=xp2*xp2, q=Math.pow(dc/de,2), b=xp4/(192+0.8*xp4);
 const yp=o.n===2?b*q*2.9:b*q*(0.312*q+1.18/(b+0.27));
 const Rca=Rl*(1+ys+yp);                                        // Ω/km
 const L=0.05+0.2*Math.log1p(2*gmd(o.n,o.disp,de)/dc);          // mH/km
 const XL=2*PI*F*L*1e-3;                                        // Ω/km
 const sen=Math.sqrt(Math.max(0,1-o.fp*o.fp));
 const k=o.n===3?Math.sqrt(3):2;
 const dVkm=k*(Rca*o.fp+XL*sen);                                // V por A·km
 const dv=dVkm*o.Ib*(o.dist/1000);
 return{dv,pct:dv/o.volt*100,Rca,XL,dc,de};
}
/** Menor disjuntor padrão acima da corrente de projeto. */
function disjuntor(Ib,cont,minIn,breakers,margem){
 const alvo=Ib*(cont?margem:1);
 let In=breakers.find(b=>b>Ib&&b>=alvo);
 if(minIn){const m=breakers.find(b=>b>=minIn);if(m&&(!In||m>In))In=m}
 return In;
}
/** Dimensionamento completo: corrente de projeto, disjuntor, seção e queda. */
function dimensionar(f,D){
 const n=f.poles===3?3:2;
 const Ib=f.poles===3?f.pot/(Math.sqrt(3)*f.volt*f.fp):f.pot/(f.volt*f.fp);
 if(!isFinite(Ib)||Ib<=0)return{ok:false,Ib:0};
 const local=f.metodo==='D'?'solo':'ar';
 const ft=fTemp(f.temp,local,f.isol), fa=fAgrup(f.ref,f.excl?1:Math.max(1,f.agrup)), fk=ft*fa;
 const In=disjuntor(Ib,f.cont,f.minIn,D.breakers,D.margemCont);
 if(!In)return{ok:false,Ib,fk,ft,fa};
 const lista=ampacidade(f.material,f.isol,f.metodo,n,f.disp);
 if(!lista.length)return{ok:false,Ib,In,fk,ft,fa,semTabela:true};
 let porIz=null;
 for(const [s,i0] of lista){
  if(s<f.min)continue;
  const Iz=i0*fk;
  if(In>Iz)continue;
  if(!porIz)porIz={s,Iz,i0};
  const q=queda({material:f.material,isol:f.isol,s,n,disp:f.disp,fp:f.fp,Ib,dist:f.dist,volt:f.volt,distEixos:f.distEixos});
  if(!q)continue;
  if(q.pct>D.limQueda)continue;
  const Inmax=D.breakers.filter(b=>b<=Iz).pop()||0;
  return{ok:true,Ib,In,s,Iz,i0,fk,ft,fa,local,Inmax,
   pct:q.pct,dv:q.dv,Rca:q.Rca,XL:q.XL,dc:q.dc,de:q.de,
   porQueda:porIz.s!==s,secaoIz:porIz.s,n};
 }
 return{ok:false,Ib,In,fk,ft,fa,porIz};
}
window.ENG={metodos,disps,refsAgrup,col,ampacidade,fTemp,fAgrup,diametro,queda,disjuntor,dimensionar};
})();
