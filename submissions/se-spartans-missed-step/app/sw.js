const scope = self.registration.scope
const prefix = 'missed-step:' + scope + ':'
const version = prefix + '2'
const urls = ['index.html','styles.css','app.js','geometry.js','lessons.js','manifest.webmanifest','icon.svg'].map(path => new URL(path,scope).href)
self.oninstall = e => e.waitUntil((async()=>{
  const cache = await caches.open(version)
  await cache.addAll(urls.map(u=>new Request(u,{cache:'reload'})))
  await self.skipWaiting()
})())
self.onactivate = e => e.waitUntil((async()=>{
  for(const key of await caches.keys()) if(key.startsWith(prefix)&&key!==version) await caches.delete(key)
  await clients.claim()
})())
self.onmessage = e => e.waitUntil((async()=>{
  const cache = await caches.open(version)
  e.ports[0]?.postMessage((await Promise.all(urls.map(u=>cache.match(u)))).every(Boolean))
})())
self.onfetch = e => {
  const u = e.request.url.split('?')[0]
  const key = u===scope ? urls[0] : u
  if(e.request.method==='GET' && urls.includes(key))
    e.respondWith(caches.open(version).then(c=>c.match(key)).then(res=>res||fetch(e.request)))
}

