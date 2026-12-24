// Prints docs/summary.html to docs/summary.pdf with the installed Chrome, and fails if it is not exactly one page.
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { chromium } from '@playwright/test'
const b = await chromium.launch({ channel: 'chrome' })
const p = await b.newPage()
await p.goto(pathToFileURL(resolve('docs/summary.html')).href)
await p.evaluate(() => document.fonts.ready)
await p.pdf({ path: 'docs/summary.pdf', preferCSSPageSize: true, printBackground: true })
if (process.argv[2]) await (await p.pdf(), p.setViewportSize({ width: 900, height: 1230 }), p.screenshot({ path: process.argv[2], fullPage: true }))
await b.close()
const pages = readFileSync('docs/summary.pdf', 'latin1').match(/\/Type\s*\/Page\b/g)?.length
console.log(`docs/summary.pdf: ${pages} page(s)`)
process.exit(pages === 1 ? 0 : 1)
