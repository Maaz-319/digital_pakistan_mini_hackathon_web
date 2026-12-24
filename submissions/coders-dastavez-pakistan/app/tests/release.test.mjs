import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {handle} from '../backend/server.mjs'
import {bundle,data,css,worker} from '../backend/build.mjs'
import {compile} from '../backend/checklists.mjs'
import {prepare} from '../backend/catalogue.mjs'
const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8')
const json=n=>JSON.parse(read('data/'+n+'.json'))
function request(headers){
 let response={}
 handle({method:'GET',url:'/app.js',headers:{host:'127.0.0.1:'+(process.env.PORT||4173),...headers}},{
 writeHead(code,h){response={code,headers:h}},end(body){response.body=body}})
 return response
}
test('Read-only requests reject bodies and cross-site resource embedding',()=>{
 assert.equal(request({'content-length':'1'}).code,400)
 assert.equal(request({'transfer-encoding':'chunked'}).code,400)
 assert.equal(request({'sec-fetch-site':'cross-site','sec-fetch-mode':'no-cors'}).code,403)
 assert.equal(request({'accept-encoding':'gzip;q=0'}).headers['Content-Encoding'],undefined)
 assert.equal(request({'accept-encoding':'gzip'}).headers['Content-Encoding'],'gzip')
})
test('Portable edition contains the latest assets and matching CSP hashes',()=>{
 const html=read('Open-Dastavez.html').replaceAll('\r\n','\n')
 for(const [kind,expected] of [['script',bundle],['style',css]]){
  const content=html.split('<'+kind+'>')[1].split('</'+kind+'>')[0]
  assert.equal(content,expected.replaceAll('\r\n','\n'))
  assert.ok(html.includes('sha256-'+createHash('sha256').update(content).digest('base64')))
 }
 assert.doesNotMatch(html,/<script\s+src=|<link rel="stylesheet"/i)
 assert.match(worker,/dastavez-visit-[a-f0-9]{20}/)
})
test('Checklist compiler rejects malformed rules, units and domains',()=>{
 for(const change of [v=>v.services[0].time[1]='unknown',v=>v.services[0].fee.push('x'),v=>v.sources.dgip='http://invalid.example/',v=>v.services[0].rules[0][4]=-1]){
  let d=json('checklists');change(d);assert.throws(()=>compile(d))
 }
})
test('Incomplete translations, invalid offices and non-web references fail closed',()=>{
 for(const [name,change] of [['urdu-guides',d=>d[0].steps.pop()],['offices',d=>d[0][2].push(8888)],['evidence',d=>d.guides[0].url='file:///private']]){
  assert.throws(()=>prepare(n=>{const d=json(n);if(n===name)change(d);return d},compile))
 }
})
test('Public fee and time displays require field-specific evidence',()=>{
 const review=json('crosschecks'),e=json('evidence')
 for(const g of data.guides){
  if(g.fee)assert.ok(e.guides[g.id].fields.includes('fee'))
  if(g.time)assert.ok(review.timings[g.id])
  else assert.equal(g.translation.time,'')
 }
 const dialled=new Set(data.helplines.map(r=>r[3]))
 json('helplines').forEach((r,i)=>{if(!e.helplines[i].fields.includes('phone'))assert.ok(!data.helplines.some(t=>t[1]===r[1]))})
 assert.ok(dialled.has('1122'))
 assert.equal(new Set(review.hecIndex).size,284)
})
