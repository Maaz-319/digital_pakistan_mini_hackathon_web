// Turns the finished build into the folder Vercel publishes: .vercel/output. Run by `npm run build:vercel`.
import { createHash } from 'node:crypto'
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { build } from 'vite'
import { SECURITY } from '../server/headers.ts'

const OUT = '.vercel/output'
rmSync(OUT, { recursive: true, force: true })
mkdirSync(OUT, { recursive: true })
// Vercel compresses files itself, so our own compressed copies stay behind.
cpSync('dist', `${OUT}/static`, { recursive: true, filter: (f) => !f.endsWith('.br') })

const fn = `${OUT}/functions/api.func`
await build({ configFile: false, logLevel: 'warn', publicDir: false, ssr: { noExternal: true }, build: { ssr: 'server/vercel.ts', outDir: fn, emptyOutDir: true, target: 'node22', rollupOptions: { output: { entryFileNames: 'index.mjs' } } } })
writeFileSync(`${fn}/.vc-config.json`, JSON.stringify({ runtime: 'nodejs22.x', handler: 'index.mjs', launcherType: 'Nodejs', maxDuration: 60 }))
writeFileSync(`${fn}/package.json`, JSON.stringify({ type: 'module' }))

/** Each page has one small inline script, allowed by its exact hash. */
const policy = (file: string) => {
  const hashes = [...readFileSync(`dist/${file}`, 'utf8').matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => `'sha256-${createHash('sha256').update(m[1]!).digest('base64')}'`)
  return SECURITY['content-security-policy']!.replace("script-src 'self'", ["script-src 'self'", ...hashes].join(' '))
}
const page = (src: string, file: string) => ({ src, dest: `/${file}`, headers: { ...SECURITY, 'content-security-policy': policy(file), 'cache-control': 'no-cache' } })
writeFileSync(
  `${OUT}/config.json`,
  JSON.stringify({
    version: 3,
    routes: [
      { src: '/api/.*', dest: '/api' },
      page('/(?:index\\.html)?', 'index.html'),
      page('/(?:prices|shops|basket|receipts|app\\.html)/?', 'app.html'),
      { src: '/.*', headers: { ...SECURITY, 'cache-control': 'public, max-age=3600' }, continue: true },
      { src: '/assets/.*', headers: { 'cache-control': 'public, max-age=31536000, immutable' }, continue: true },
      { src: '/sw\\.js', headers: { 'cache-control': 'no-cache' }, continue: true },
      { handle: 'filesystem' },
      { src: '/.*', status: 404 },
    ],
  }, null, 2),
)
console.log('Ready for Vercel in', OUT)
