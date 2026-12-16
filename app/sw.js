// Service worker antigo (escopo /app/). Só se desfaz: quem tiver este instalado
// de uma versão anterior passa a usar o /sw.js da raiz.
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',e=>{e.waitUntil((async()=>{
 for(const k of await caches.keys())await caches.delete(k);
 await self.registration.unregister();
 for(const c of await self.clients.matchAll({type:'window'}))c.navigate(c.url);
})())});
