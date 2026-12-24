const scope = self.registration.scope
const prefix = 'missed-step:' + scope + ':'
const version = prefix + '7'
const urls = ['index.html','styles.css','app.js','geometry.js','lessons.js','studio.js','hub.js','planner.js','careers.js','teacher.js','school.css','manifest.webmanifest','icon.svg'].map(path => new URL(path,scope).href)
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
  const complete=async()=>(await Promise.all(urls.map(u=>cache.match(u)))).every(Boolean)
  if(e.data==='download' && !(await complete())){
    try {await cache.addAll(urls)}catch{}
  }
  e.ports[0]?.postMessage(await complete())
})())
self.onfetch = e => {
  const u = e.request.url.split(/[?#]/)[0]
  const key = u===scope ? urls[0] : u
  if(e.request.method==='GET' && urls.includes(key))
    e.respondWith(caches.open(version).then(c=>c.match(key)).then(res=>res||fetch(e.request)))
}



