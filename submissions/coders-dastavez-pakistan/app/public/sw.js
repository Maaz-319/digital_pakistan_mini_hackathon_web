const name='dastavez-visit-4a41ad065ad71fd350db'
const files=['/','/app.css','/app.js']
self.addEventListener('install',e=>e.waitUntil(caches.open(name).then(c=>c.addAll(files))))
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 for(const old of await caches.keys())if(old.startsWith('dastavez-visit-')&&old!==name)await caches.delete(old)
 await self.clients.claim()
})()))
self.addEventListener('fetch',e=>{
 const r=e.request,u=new URL(r.url)
 if(r.method!=='GET'||u.origin!==self.location.origin||u.search)return
 if(r.mode!=='navigate'&&!files.includes(u.pathname))return
 e.respondWith(fetch(r).catch(async()=>{
  const cache=await caches.open(name)
  return await cache.match(r.mode==='navigate'?'/':u.pathname)||Response.error()
 }))
})
