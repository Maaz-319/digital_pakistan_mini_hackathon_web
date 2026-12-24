// Prints the opening page as HTML. Runs as its own process during the build, because the app keeps a channel open between tabs.
import react from '@vitejs/plugin-react'
import { writeSync } from 'node:fs'
import { createServer } from 'vite'

const s = await createServer({ configFile: false, plugins: [react()], appType: 'custom', logLevel: 'error', server: { middlewareMode: true, hmr: false, ws: false }, optimizeDeps: { noDiscovery: true, include: [] } })
const { render } = await s.ssrLoadModule('/src/prerender.tsx')
const html = Buffer.from(render())
for (let at = 0; at < html.length; ) at += writeSync(1, html, at)
process.exit(0)
