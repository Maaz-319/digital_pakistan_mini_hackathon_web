// Writes the hosted edition to public/ for Vercel or Netlify.
import {mkdirSync,writeFileSync} from 'node:fs'
import {html,css,bundle,worker} from '../backend/build.mjs'
const out=new URL('../public/',import.meta.url)
mkdirSync(out,{recursive:true})
for(const [n,v] of [['index.html',html],['app.css',css],['app.js',bundle],['sw.js',worker]])writeFileSync(new URL(n,out),v)
