// Service worker único do Plierfy, escopo "/". Cobre a página inicial e o app.
const V='plierfy-v12';
const FILES=['/','/index.html','/manifest.webmanifest',
 '/app/','/app/index.html','/app/styles.css','/app/tabelas.js','/app/data.js','/app/calc.js','/app/pdf.js','/app/app.js',
 '/app/icons/icon-192.png','/app/icons/alicate.png','/app/icons/icon-512.png'];
self.addEventListener('install',e=>{e.waitUntil(
 caches.open(V).then(c=>Promise.allSettled(FILES.map(f=>c.add(f)))).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(
 caches.keys().then(k=>Promise.all(k.filter(x=>x!==V).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
self.addEventListener('message',e=>{if(e.data==='skipWaiting')self.skipWaiting()});
// rede primeiro para o HTML e os scripts (pega versão nova assim que houver sinal),
// cache primeiro para o resto; sem rede, cai no cache.
self.addEventListener('fetch',e=>{
 if(e.request.method!=='GET'||new URL(e.request.url).origin!==location.origin)return;
 const doc=e.request.mode==='navigate'||/\.(html|js|webmanifest)$/.test(new URL(e.request.url).pathname);
 e.respondWith(doc
  ? fetch(e.request).then(r=>{const c=r.clone();caches.open(V).then(ch=>ch.put(e.request,c));return r})
      .catch(()=>caches.match(e.request).then(r=>r||caches.match('/app/index.html')))
  : caches.match(e.request).then(r=>r||fetch(e.request)));
});
