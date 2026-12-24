import { existsSync, readdirSync, writeFileSync } from "node:fs";

const assets = existsSync("dist/assets")
	? readdirSync("dist/assets").map((x) => "assets/" + x)
	: [];

const files = [
	"./",
	"index.html",
	"book.svg",
	"hills.svg",
	"manifest.webmanifest",
	...(existsSync("dist/packs/index.json") ? ["packs/index.json"] : []),
	...assets,
];

writeFileSync(
	"dist/sw.js",
	`const SHELL='ilmraah-shell-${Date.now()}';
const PACKS='ilmraah-packs-v1';
const LEGACY='ilmraah-lessons';
const FILES=${JSON.stringify(files)};

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(SHELL)
      .then((c) => c.addAll(FILES))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    Promise.all([
      self.clients.claim(),
      caches.keys().then((keys) =>
        Promise.all(
          keys
            .filter((k) => k.startsWith('ilmraah-shell-') && k !== SHELL)
            .map((k) => caches.delete(k))
        )
      ),
    ])
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const reqUrl = new URL(req.url);
  if (reqUrl.origin !== self.location.origin) return;

  if (req.mode === 'navigate') {
    const shellUrl = new URL('./index.html', self.registration.scope).href;
    e.respondWith(
      caches.match(shellUrl, { ignoreVary: true })
        .then((hit) => hit || fetch(req))
        .catch(() => caches.match(shellUrl, { ignoreVary: true }))
    );
    return;
  }

  e.respondWith(
    caches.match(req, { ignoreVary: true }).then((hit) => {
      if (hit) return hit;
      return fetch(req).then((res) => {
        if (res && res.ok && reqUrl.pathname.includes('/packs/') && reqUrl.pathname.endsWith('.json')) {
          const clone = res.clone();
          caches.open(PACKS).then((c) => c.put(req, clone)).catch(() => {});
        }
        return res;
      });
    })
  );
});
`,
);
