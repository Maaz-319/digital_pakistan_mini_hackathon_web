// Offline support. Only the app's own files are ever cached: no photos, answers, reports or personal data.
const VERSION = '__VERSION__'
const SHELL = ['__SHELL__']
const EXTRA = ['__EXTRA__']
const CACHE = `sahi-daam-${VERSION}`
const BIG = 'sahi-daam-scanners'

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL.map((u) => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting()))
})
self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('sahi-daam-') && k !== CACHE && k !== BIG).map((k) => caches.delete(k))))
      // Page photos once lived here, where they were never replaced by newer ones.
      .then(() => caches.open(BIG))
      .then((c) => c.keys().then((all) => Promise.all(all.filter((r) => new URL(r.url).pathname.startsWith('/bg/')).map((r) => c.delete(r)))))
      .then(() => self.clients.claim()),
  )
})
// Files are looked up by address alone.
const same = { ignoreSearch: true, ignoreVary: true }
const PAGES = new Set(['/', '/prices', '/shops', '/basket', '/receipts'])
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url)
  if (e.request.method !== 'GET' || url.origin !== location.origin || url.pathname.startsWith('/api/')) return
  if (e.request.mode === 'navigate') {
    if (!PAGES.has(url.pathname.replace(/(.)\/+$/, '$1'))) return
    e.respondWith(
      (async () => {
        try {
          // A slow connection falls back to the saved page instead of leaving a blank screen.
          const res = await Promise.race([fetch(e.request), new Promise((_, no) => setTimeout(() => no(new Error('slow')), 4000))])
          if (res.ok) return res
        } catch {
          /* use the saved copy */
        }
        return (await caches.match(url.pathname === '/' ? '/' : '/app.html')) ?? Response.error()
      })(),
    )
    return
  }
  e.respondWith(
    (async () => {
      const own = await caches.open(CACHE)
      const hit = (await own.match(url.pathname, same)) ?? (await caches.match(url.pathname, same))
      if (hit) return hit
      const res = await fetch(e.request)
      // Scanner files are kept after their first use, so the second scan works anywhere.
      if (res.ok && res.status === 200 && EXTRA.includes(url.pathname)) {
        const copy = res.clone()
        e.waitUntil(caches.open(BIG).then((c) => c.put(url.pathname, copy)))
      }
      return res
    })(),
  )
})
self.addEventListener('message', (e) => {
  if (e.data !== 'prepare') return
  const port = e.ports[0]
  e.waitUntil(
    (async () => {
      const c = await caches.open(BIG)
      let done = 0
      try {
        for (const u of EXTRA) {
          if (!(await c.match(u))) await c.add(u)
          port.postMessage({ done: ++done, total: EXTRA.length })
        }
      } catch {
        port.postMessage({ done, total: EXTRA.length, error: true })
      }
    })(),
  )
})
