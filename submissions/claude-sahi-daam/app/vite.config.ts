import react from '@vitejs/plugin-react'
import { brotliCompressSync, constants } from 'node:zlib'
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { createHash } from 'node:crypto'
import { execFileSync } from 'node:child_process'
import { defineConfig, type Plugin } from 'vite'
import { handleApi } from './server/api.ts'

/** The same API runs in development. */
const api = (): Plugin => ({
  name: 'sahi-daam-api',
  configureServer(s) {
    s.middlewares.use((req, res, next) => void handleApi(req, res).then((done) => done || next(), next))
  },
})

const walk = (dir: string, base = ''): string[] => readdirSync(join(dir, base), { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(dir, `${base}${e.name}/`) : [`${base}${e.name}`]))

/**
 * Writes the opening page into index.html as plain HTML, so it shows before any script runs.
 * The other addresses get app.html, which starts empty, so nobody sees the opening flash by.
 */
function prerender() {
  const html = execFileSync(process.execPath, ['scripts/prerender.mjs'], { encoding: 'utf8', timeout: 60_000, env: { ...process.env, NODE_ENV: 'production' } })
  if (!html.includes('Black-marketing') || /official rate|class="note/i.test(html)) throw new Error('The ready-made opening is missing the quotation, or holds a rate or notice that depends on the moment.')
  const files = readdirSync('dist/assets')
  const font = (name: string) => files.find((f) => f.startsWith(name) && f.endsWith('.woff2'))!
  const early = [
    ...['newsreader-display', 'manrope-latin-wght', 'bricolage-grotesque-latin-wght'].map((n) => `<link rel="preload" as="font" type="font/woff2" href="/assets/${font(n)}" crossorigin />`),
    '<link rel="preload" as="image" type="image/avif" imagesrcset="/img/quaid-400.avif 400w, /img/quaid-650.avif 650w" imagesizes="(max-width: 820px) 160px, 420px" />',
  ]
  const css = files.find((f) => /^index-.*\.css$/.test(f))!
  const prices = files.find((f) => /^Prices-.*\.js$/.test(f))!
  // One round trip on a slow connection: the styles and the small start-up script travel inside the page.
  // The server allows this one inline script by its hash.
  const plain = readFileSync('dist/index.html', 'utf8')
    .replace(new RegExp(`\\s*<link rel="stylesheet"[^>]*${css}">`), '')
    .replace('<script src="/boot.js"></script>', () => `<script>${readFileSync('dist/boot.js', 'utf8').replace(/^\/\/.*\n/gm, '').trim()}</script>`)
    .replace('</head>', () => `  <style>${readFileSync(join('dist/assets', css), 'utf8')}</style>\n  </head>`)
  if (plain.includes('/boot.js') || plain.includes(css)) throw new Error('The styles or the start-up script were not placed in the page.')
  const put = (file: string, links: string[], root = '') =>
    writeFileSync(file, plain.replace('<div id="root"></div>', () => `<div id="root">${root}</div>`).replace('<link rel="icon"', () => `${links.join('\n    ')}\n    <link rel="icon"`))
  put('dist/app.html', [...early.slice(0, 3), `<link rel="modulepreload" crossorigin href="/assets/${prices}" />`])
  put('dist/index.html', early, html)
}

/** Fills in the offline file list and writes compressed copies for the server. */
const finish = (): Plugin => ({
  name: 'sahi-daam-finish',
  apply: 'build',
  closeBundle() {
    prerender()
    const files = walk('dist').filter((f) => !f.endsWith('.br'))
    // The map and scanners are kept out of the first download. They are saved on first use or when offline use is prepared.
    const later = (f: string) => /^assets\/(Map|vision\.worker|reader|ort-wasm)/.test(f)
    const shell = files.filter((f) => /^((index|app)\.html|boot\.js|manifest\.webmanifest|assets\/|bg\/|img\/(quaid-(400|650)\.avif|quaid-speech\.webp|(tomato|onion|apple|banana|flour|milk)(-280)?\.webp)|icons\/icon)/.test(f) && !later(f))
    const extra = files.filter((f) => later(f) || /^(ocr\/(worker|tesseract-core-(simd|relaxedsimd)-lstm|eng|urd)|vision\/|samples\/.*\.jpg$|notices\/)/.test(f))
    const version = createHash('sha256').update(shell.concat(extra).map((f) => f + statSync(join('dist', f)).size).join()).digest('hex').slice(0, 12)
    const sw = join('dist', 'sw.js')
    const url = (f: string) => (f === 'index.html' ? '/' : `/${f}`)
    writeFileSync(sw, readFileSync(sw, 'utf8').replace("'__VERSION__'", JSON.stringify(version)).replace("['__SHELL__']", JSON.stringify(shell.map(url))).replace("['__EXTRA__']", JSON.stringify(extra.map(url))))
    for (const f of files) {
      if (!/\.(js|mjs|css|html|json|svg|wasm|webmanifest|traineddata)$/.test(f)) continue
      const p = join('dist', f)
      const raw = readFileSync(p)
      if (raw.length > 1400) writeFileSync(`${p}.br`, brotliCompressSync(raw, { params: { [constants.BROTLI_PARAM_QUALITY]: raw.length > 3_000_000 ? 7 : 10 } }))
    }
  },
})

export default defineConfig({
  plugins: [react(), api(), finish()],
  build: { target: 'es2022', sourcemap: false, chunkSizeWarningLimit: 600 },
  worker: { format: 'es' },
  optimizeDeps: { exclude: ['onnxruntime-web'] },
})
