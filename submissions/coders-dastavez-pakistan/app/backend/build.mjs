import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {compile} from './checklists.mjs'
import {prepare} from './catalogue.mjs'
const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8')
const json=name=>JSON.parse(read('data/'+name+'.json'))
export const data=prepare(json,compile)
const {guides,checklists}=data
const files=['core','locale','art','pages/checklists','pages/visit','pages/services','pages/directories','features/catalogue','features/plans','features/schemes','features/complaints','features/safety','features/integrity','features/router','layout','router']
export const source=files.map(n=>read('frontend/'+n+'.js')).join('\n')
export const bundle='(function(data){\n"use strict";\n'+source+'\n})('+JSON.stringify(data)+');'
export const css=['app','checklists','urdu'].map(n=>read('frontend/styles/'+n+'.css')).join('\n')
export const html=read('frontend/index.html')
const revision=createHash('sha256').update(html+bundle+css).digest('hex').slice(0,20)
export const worker=read('frontend/sw.js').replace('__REVISION__',revision)
const catalogue=read('frontend/features/catalogue.js')
export const routes=new Set(['/', '/visit','/services','/schemes','/schemes/check','/plan','/legal','/saved','/complaints','/complaints/track','/scam-check','/fee-check','/appearance','/suggest','/places','/offices','/helplines','/directory','/checklists','/checklists/history','/checklists/cases',...checklists.records.map(r=>'/checklists/'+r.id),...guides.map(g=>g.path)])
const groups=[['plan','toolPlans'],['complaints','toolIssues']]
for(const [prefix,name] of groups){
 const body=catalogue.split('const '+name)[1].split('const ')[0]
 for(const m of body.matchAll(/\['([a-z0-9-]+)',/g))routes.add('/'+prefix+'/'+m[1])
}

