// Serves the built app and the API from one origin. Start with: npm start
import { spawn } from 'node:child_process'
import { createHash } from 'node:crypto'
import { createReadStream, existsSync, readFileSync, statSync } from 'node:fs'
import { createServer, type IncomingMessage, type ServerResponse } from 'node:http'
import { createServer as createSecure } from 'node:https'
import { extname, join, normalize, resolve } from 'node:path'
import { handleApi } from './api.ts'
import { HOST, PORT } from './config.ts'
import { SECURITY } from './headers.ts'

const ROOT = resolve(import.meta.dirname, '../dist')
const TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.avif': 'image/avif', '.woff2': 'font/woff2', '.wasm': 'application/wasm', '.onnx': 'application/octet-stream',
  '.gz': 'application/octet-stream', '.txt': 'text/plain; charset=utf-8', '.webmanifest': 'application/manifest+json', '.csv': 'text/csv; charset=utf-8',
  '.mp3': 'audio/mpeg', '.m4a': 'audio/mp4', '.ogg': 'audio/ogg', '.opus': 'audio/ogg', '.wav': 'audio/wav', '.webm': 'audio/webm',
}
const PAGES = new Set(['/', '/prices', '/shops', '/basket', '/receipts'])

/** Pages carry one small inline script. It is allowed by its exact hash, so no other inline script can run. */
const hashes = new Map<string, string>()
function policyFor(file: string, stamp: number): string {
  const key = `${file}:${stamp}`
  let p = hashes.get(key)
  if (!p) {
    const found = [...readFileSync(file, 'utf8').matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => `'sha256-${createHash('sha256').update(m[1]!).digest('base64')}'`)
    p = SECURITY['content-security-policy']!.replace("script-src 'self'", ["script-src 'self'", ...found].join(' '))
    if (hashes.size > 8) hashes.clear()
    hashes.set(key, p)
  }
  return p
}

function serve(req: IncomingMessage, res: ServerResponse) {
  if (req.method !== 'GET' && req.method !== 'HEAD') return void res.writeHead(405).end()
  let path: string
  try {
    path = decodeURIComponent(new URL(req.url ?? '/', 'http://local').pathname)
  } catch {
    return void res.writeHead(400).end()
  }
  const page = PAGES.has(path.replace(/(.)\/+$/, '$1'))
  const file = page ? join(ROOT, path === '/' || !existsSync(join(ROOT, 'app.html')) ? 'index.html' : 'app.html') : normalize(join(ROOT, path))
  if (!file.startsWith(ROOT) || !existsSync(file) || !statSync(file).isFile()) {
    return void res.writeHead(404, { 'content-type': 'text/plain; charset=utf-8', ...SECURITY }).end('Not found')
  }
  const accepts = String(req.headers['accept-encoding'] ?? '')
  const packed = /\bbr\b/.test(accepts) && existsSync(`${file}.br`) ? 'br' : null
  const real = packed ? `${file}.br` : file
  const info = statSync(real)
  const tag = `"${info.size.toString(36)}-${Math.floor(info.mtimeMs).toString(36)}"`
  const head: Record<string, string | number> = {
    ...SECURITY,
    'content-type': TYPES[extname(file)] ?? 'application/octet-stream',
    'cache-control': path.startsWith('/assets/') ? 'public, max-age=31536000, immutable' : page || path === '/sw.js' ? 'no-cache' : 'public, max-age=3600',
    etag: tag,
    vary: 'accept-encoding',
  }
  // Also for app.html itself, which the offline copy is made from.
  if (page || extname(file) === '.html') head['content-security-policy'] = policyFor(file, statSync(file).mtimeMs)
  if (req.headers['if-none-match'] === tag) return void res.writeHead(304, head).end()
  if (packed) head['content-encoding'] = packed
  // Moving the slider of a recording asks for a part of the file.
  const sound = TYPES[extname(file)]?.startsWith('audio/')
  if (sound) head['accept-ranges'] = 'bytes'
  const part = sound && /^bytes=(\d+)-(\d*)$/.exec(String(req.headers.range ?? ''))
  if (part) {
    const start = Number(part[1])
    const end = Math.min(part[2] ? Number(part[2]) : info.size - 1, info.size - 1)
    if (start > end) return void res.writeHead(416, { ...head, 'content-range': `bytes */${info.size}` }).end()
    res.writeHead(206, { ...head, 'content-range': `bytes ${start}-${end}/${info.size}`, 'content-length': end - start + 1 })
    if (req.method === 'HEAD') return void res.end()
    return void createReadStream(real, { start, end }).on('error', () => res.destroy()).pipe(res)
  }
  head['content-length'] = info.size
  res.writeHead(200, head)
  if (req.method === 'HEAD') return void res.end()
  createReadStream(real).on('error', () => res.destroy()).pipe(res)
}

const app = (req: IncomingMessage, res: ServerResponse) => {
  handleApi(req, res)
    .then((done) => done || serve(req, res))
    .catch(() => !res.headersSent && res.writeHead(500).end())
}
if (!existsSync(join(ROOT, 'index.html'))) {
  console.error('The app has not been built yet. Run: npm run build')
  process.exit(1)
}
const { HTTPS_KEY, HTTPS_CERT } = process.env
const secure = HTTPS_KEY && HTTPS_CERT ? { key: readFileSync(HTTPS_KEY), cert: readFileSync(HTTPS_CERT) } : null
const url = `${secure ? 'https' : 'http'}://${HOST === '0.0.0.0' ? 'localhost' : HOST}:${PORT}`
/** `--open` is used by "Start Sahi Daam.cmd", so the browser opens only when there is something to show. */
const show = () => {
  if (process.argv.includes('--open') && process.platform === 'win32') spawn('cmd', ['/c', 'start', '', url], { stdio: 'ignore', windowsHide: true })
}
const server = secure ? createSecure(secure, app) : createServer(app)
server.on('error', (e: NodeJS.ErrnoException) => {
  if (e.code !== 'EADDRINUSE') throw e
  console.log(`Sahi Daam seems to be running already: ${url}`)
  show()
})
server.listen(PORT, HOST, () => {
  console.log(`Sahi Daam is ready: ${url}`)
  show()
})
