/* Gerador de PDF mínimo, sem dependências: Helvetica e Helvetica-Bold (WinAnsi),
   retângulos, linhas e texto horizontal ou vertical. Coordenadas em mm, origem no
   canto superior esquerdo. */
(function(){
const WB=[0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,278,333,474,556,556,889,722,238,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,333,333,584,584,584,611,975,722,722,722,722,667,611,778,722,278,556,722,611,833,722,778,667,778,722,667,611,722,667,944,667,667,611,333,278,333,584,556,333,556,611,556,611,556,333,611,611,278,278,556,278,889,611,611,611,611,389,556,333,611,556,778,556,556,500,389,280,389,584,761,556,761,278,556,500,1000,556,556,333,1000,667,333,1000,761,611,761,761,278,278,500,500,350,556,1000,333,1000,556,333,944,761,500,667,278,333,556,556,556,556,280,556,333,737,370,556,584,333,737,333,400,584,333,333,333,611,556,278,333,333,365,556,834,834,834,611,722,722,722,722,722,722,1000,722,667,667,667,667,278,278,278,278,722,722,778,778,778,778,778,584,778,722,722,722,722,667,667,611,556,556,556,556,556,556,889,556,556,556,556,556,278,278,278,278,611,611,611,611,611,611,611,584,611,611,611,611,611,556,611,556],WR=[0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,278,278,355,556,556,889,667,191,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,278,278,584,584,584,556,1015,667,667,722,722,667,611,778,722,278,500,667,556,833,722,778,667,778,722,667,611,722,667,944,667,667,611,278,278,278,469,556,333,556,556,500,556,556,278,556,556,222,222,500,222,833,556,556,556,556,333,500,278,556,500,722,500,500,500,334,260,334,584,761,556,761,222,556,333,1000,556,556,333,1000,667,333,1000,761,611,761,761,222,222,333,333,350,556,1000,333,1000,500,333,944,761,500,667,278,333,556,556,556,556,260,556,333,737,370,556,584,333,737,333,400,584,333,333,333,556,537,278,333,333,365,556,834,834,834,611,667,667,667,667,667,667,1000,722,667,667,667,667,278,278,278,278,722,722,778,778,778,778,778,584,778,722,722,722,722,667,667,611,556,556,556,556,556,556,889,500,556,556,556,556,278,278,278,278,556,556,556,556,556,556,556,584,611,556,556,556,556,500,556,500];
const MM=72/25.4;
const SP={'\u2014':0x97,'\u2013':0x96,'\u2026':0x85,'\u203a':0x9B,'\u2039':0x8B,'\u2022':0x95,'\u20ac':0x80,'\u201c':0x93,'\u201d':0x94,'\u2018':0x91,'\u2019':0x92};
const code=ch=>{const c=ch.charCodeAt(0);return SP[ch]||(c>255?63:c)};
function enc(s){let o='';for(const ch of String(s)){const c=code(ch);
 if(c===40||c===41||c===92)o+='\\'+String.fromCharCode(c);else if(c<32||c>126)o+='\\'+c.toString(8).padStart(3,'0');else o+=String.fromCharCode(c)}return o}
// largura do texto em pt
function tw(s,fs,bold){const W=bold?WB:WR;let t=0;for(const ch of String(s))t+=W[code(ch)]||556;return t*fs/1000}
const n=v=>(+v).toFixed(2);
class Doc{
 constructor(){this.W=841.89;this.H=595.28;this.pages=[];this.add()}
 add(){this.c=[];this.pages.push(this.c)}
 X(x){return n(x*MM)} Y(y){return n(this.H-y*MM)}
 rect(x,y,w,h,o={}){this.c.push(`${o.lw||.8} w ${o.dash?`[${o.dash}] 0 d`:'[] 0 d'} ${o.gray!=null?o.gray+' G ':''}${this.X(x)} ${this.Y(y+h)} ${n(w*MM)} ${n(h*MM)} re S 0 G`)}
 fill(x,y,w,h,g){this.c.push(`${g} g ${this.X(x)} ${this.Y(y+h)} ${n(w*MM)} ${n(h*MM)} re f 0 g`)}
 line(x1,y1,x2,y2,lw=.6){this.c.push(`${lw} w [] 0 d ${this.X(x1)} ${this.Y(y1)} m ${this.X(x2)} ${this.Y(y2)} l S`)}
 text(s,x,y,fs,o={}){const w=tw(s,fs,o.bold)/MM,xx=o.align==='center'?x-w/2:o.align==='right'?x-w:x;
  this.c.push(`BT ${o.gray||0} g /${o.bold?'F2':'F1'} ${n(fs)} Tf 1 0 0 1 ${this.X(xx)} ${this.Y(y)} Tm (${enc(s)}) Tj ET 0 g`)}
 // texto vertical lido de baixo para cima; (x,y) é o início da linha de base
 vtext(s,x,y,fs,o={}){this.c.push(`BT ${o.gray||0} g /${o.bold===false?'F1':'F2'} ${n(fs)} Tf 0 1 -1 0 ${this.X(x)} ${this.Y(y)} Tm (${enc(s)}) Tj ET 0 g`)}
 blob(){const objs=[null,null,
  '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>',
  '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>'],kids=[];
  this.pages.forEach(c=>{const st=c.join('\n');objs.push(`<< /Length ${st.length} >>\nstream\n${st}\nendstream`);const cid=objs.length;
   objs.push(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${this.W} ${this.H}] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${cid} 0 R >>`);kids.push(objs.length)});
  objs[0]='<< /Type /Catalog /Pages 2 0 R >>';
  objs[1]=`<< /Type /Pages /Kids [${kids.map(k=>k+' 0 R').join(' ')}] /Count ${kids.length} >>`;
  let pdf='%PDF-1.4\n%\xE2\xE3\xCF\xD3\n';const off=[];
  objs.forEach((s,i)=>{off.push(pdf.length);pdf+=`${i+1} 0 obj\n${s}\nendobj\n`});
  const xr=pdf.length;
  pdf+=`xref\n0 ${objs.length+1}\n0000000000 65535 f \n`+off.map(o=>String(o).padStart(10,'0')+' 00000 n \n').join('')+`trailer\n<< /Size ${objs.length+1} /Root 1 0 R >>\nstartxref\n${xr}\n%%EOF`;
  const b=new Uint8Array(pdf.length);for(let i=0;i<pdf.length;i++)b[i]=pdf.charCodeAt(i)&255;
  return new Blob([b],{type:'application/pdf'})}
}
window.PDF={Doc,tw,MM};
})();
