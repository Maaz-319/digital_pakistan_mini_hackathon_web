import test from 'node:test'
import assert from 'node:assert/strict'
import {runInNewContext} from 'node:vm'
import {bundle,data,routes} from '../backend/build.mjs'

function browser(){
 const listeners={},storage=new Map()
 const make=()=>({dataset:{},innerHTML:'',querySelector:()=>make(),addEventListener(){},focus(){},scrollIntoView(){}})
 const root=make()
 root.addEventListener=(k,fn)=>(listeners[k]??=[]).push(fn)
 const localStorage={getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)}
 const scope={document:{getElementById:()=>root},window:{location:{pathname:'/'},history:{pushState(){}},addEventListener(){},scrollTo(){}},navigator:{},localStorage,confirm:()=>true}
 const api=runInNewContext(bundle.replace('\ngo(getPath(),false)','\ngo(getPath(),false);return {go,action,pack,get state(){return state},render,toolPaths,toolSchemeIds,syncStorage,save,restoreProfile,eraseProfile,sanitizeToolState}'),scope)
 return {root,api,listeners,storage}
}
test('Every approved route renders with actual app data',()=>{
 const {root,api}=browser()
 assert.equal(routes.size,245)
 assert.equal(api.toolSchemeIds.length,35)
 for(const p of api.toolPaths)assert.ok(routes.has(p),p)
 for(const p of routes){
  api.go(p)
  assert.ok(root.innerHTML.includes('bodymain'),p)
  assert.ok(!/Page unavailable|undefined<\/svg>/.test(root.innerHTML),p)
 }
})
test('Visit planner orders prerequisites, deduplicates and updates shared checks',()=>{
 const {api,listeners,root}=browser()
 const visit=api.pack([14,0,8])
 assert.deepEqual(Array.from(visit.order),[8,0,14])
 const doc=visit.docs.find(d=>d.uses.length>1)
 assert.ok(doc)
 assert.ok(visit.stops.some(o=>o.ids.length>1))
 api.action('kit:0')
 assert.ok(root.innerHTML.includes('Pack together'))
 const n=visit.docs.indexOf(doc)
 for(const checked of [true,false]){
  for(const fn of listeners.change)fn({target:{dataset:{pack:String(n)},checked}})
  for(const [id,i] of doc.uses)assert.equal(api.state.ticks[id].includes(i),checked)
 }
})
test('Saved guides persist and the catalogue is complete',()=>{
 const {api,root,storage}=browser()
 api.action('pin:3')
 api.go('/saved')
 assert.match(root.innerHTML,/First CNIC/i)
 assert.ok(JSON.parse(storage.get('dz:visits:3')).pins.includes(3))
 api.go('/services')
 assert.equal(data.guides.length,146)
 assert.equal(data.checklists.records.length,53)
 assert.equal(data.directory.length,213)
 assert.equal(data.places.Hospital.length,474)
 assert.equal(data.places.University.length,284)
})
test('All routes also render in Urdu with RTL and aligned steps',()=>{
 const {root,api}=browser()
 api.action('lang')
 assert.equal(api.state.lang,'ur')
 for(const path of routes){
  api.go(path)
  assert.equal(root.dir,'rtl')
  assert.ok(!root.innerHTML.includes('undefined</svg>'),path)
 }
 for(const g of data.guides){
  api.go(g.path)
  assert.ok(root.innerHTML.includes(g.translation.steps[0]),g.path)
  assert.ok(!root.innerHTML.includes('Cost and timing'))
  assert.equal(g.docs.length,g.translation.docs.length)
  assert.equal(g.steps.length,g.translation.steps.length)
 }
})
test('Stale profiles cannot restore erased history on the next save',()=>{
 const {api,storage}=browser()
 api.action('pin:3')
 storage.delete('dz:visits:3')
 assert.equal(api.save(),false)
 assert.equal(storage.size,0)
 assert.equal(api.state.pins.length,0)
 api.syncStorage({key:null})
 assert.equal(api.state.trip.length,0)
})
test('Invalid profile preferences, indices and extra properties are discarded',()=>{
 const {api}=browser()
 const x=api.restoreProfile(JSON.stringify({pins:[3,3,999,-1,'1'],revision:4,theme:'unknown',ticks:{3:[-1,0,0,999]},extra:'unwanted'}))
 assert.deepEqual(Array.from(x.pins),[3])
 assert.deepEqual(Array.from(x.ticks[3]),[0])
 assert.equal(x.theme,'system')
 assert.equal(x.extra,undefined)
})
test('Contact modes, HEC warning and unconfirmed fees',()=>{
 const {root,api}=browser()
 assert.equal(data.helplines.find(r=>r[3]==='9121')[5],'sms')
 assert.equal(data.places.University.filter(r=>r[4]==='suspended').length,1)
 assert.equal(data.guides[57].fee,'')
 assert.equal(data.guides[57].hostConfirmed,false)
 api.go('/visit')
 assert.ok(root.innerHTML.includes('One folder'))
})
test('Local drafts are rendered as text and erasure clears both keys',()=>{
 const {api,storage,root}=browser()
 api.state.tools.ideas=['A < B & C']
 api.save()
 api.go('/suggest')
 assert.match(root.innerHTML,/A &lt; B &amp; C/)
 storage.set('dz:mycases:v2','{}')
 api.eraseProfile()
 assert.equal(storage.size,0)
 assert.equal(api.state.pins.length,0)
})
test('Malformed tool entries are discarded',()=>{
 const {api}=browser()
 const out=api.sanitizeToolState({tickets:[{slug:'unknown'},null],plans:{unexpected:[0]},ideas:[{}]})
 assert.equal(out.tickets.length,0)
 assert.equal(Object.keys(out.plans).length,0)
 assert.equal(out.ideas.length,0)
})
test('Checklist progress from older requirements is never mapped onto new documents',()=>{
 const {api}=browser()
 const old=api.restoreProfile(JSON.stringify({ticks:{14:[0,1],0:[0]},pins:[14]}))
 assert.equal(old.ticks[14],undefined)
 assert.equal(old.ticks[0][0],0)
 assert.equal(old.pins[0],14)
})

