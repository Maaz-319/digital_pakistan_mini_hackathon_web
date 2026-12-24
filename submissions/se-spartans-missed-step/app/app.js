import {tools, clearPair} from './studio.js'
import {roti, compare, strip, mini, fair, total} from './geometry.js'
import {t, diagnose} from './lessons.js'

const el = id => document.getElementById(id)
const cuts = {two:[180,180],four:[90,90,90,90],unequal:[60,80,100,120],six:Array(6).fill(60)}
const steps = {welcome:0,roti:1,result:2,diagnose:2,size:3,count:3,strip:4,done:5}
const key = 'missed-step:v1:' + new URL('.',location.href).pathname
const initial = lang => ({lang,stage:'welcome',cut:'four',selected:[],attempts:0,
  tries:0,first:null,practice:[],cells:8,error:'',fairIndex:0,history:[]})
function validEntry(item){
  if(!item || !['strip','roti','count','size'].includes(item.kind)
    || !Number.isSafeInteger(item.attempt) || item.attempt<1
    || !Array.isArray(item.parts) || !Array.isArray(item.selected))return false
  const {parts,selected,kind}=item
  const valid=kind==='strip'?[6,8,10].includes(parts.length)&&parts.every(i=>i===1):
    [...Object.values(cuts),[140,220]].some(a=>a.length===parts.length&&a.every((v,i)=>v===parts[i]))
  return valid && selected.length>0 && new Set(selected).size===selected.length &&
    selected.every(i=>Number.isInteger(i)&&i>=0&&i<parts.length)
}
function record(parts,selected){
  s.attempts++
  s.history.push({kind:s.stage,attempt:s.attempts,parts,selected:[...selected]})
  if(s.history.length>24)s.history.shift()
}
function restore(){
  try {
    const x=JSON.parse(localStorage.getItem(key))
    if (!x || !['en','ur','pa'].includes(x.lang) || !Object.keys(steps).includes(x.stage) ||
      !Object.keys(cuts).includes(x.cut) || ![6,8,10].includes(x.cells) ||
      ![null,true,false].includes(x.first) || ![0,1].includes(x.fairIndex) ||
      ![x.tries,x.attempts].every(i=>Number.isSafeInteger(i)&&i>=0) ||
      !['','wrongSize','wrongCount','stripFail'].includes(x.error) ||
      !Array.isArray(x.practice)||!x.practice.every(k=>['count','size'].includes(k)) ||
      !Array.isArray(x.selected)||new Set(x.selected).size!==x.selected.length ||
      !x.selected.every(i=>Number.isInteger(i)&&i>=0&&i<(x.stage==='strip'||x.stage==='done'?x.cells:cuts[x.cut].length))) return null
    // Older saves have no replay. Never invent attempts from aggregate counts.
    x.history=Array.isArray(x.history)?x.history.filter(validEntry).slice(-24):[]
    return x
  }catch{return null}
}
let s=restore() || initial('en')
let resume=s.stage!=='welcome'
let status='preparing', saved=true
const msg=k=>t(s.lang,k)
const showStatus=()=>{
  el('offline').textContent=msg(saved?status:'unsaved')
  el('offline').classList.toggle('ready',status==='offline'&&saved)
}
function save(){
  try {localStorage.setItem(key,JSON.stringify(s));saved=true}
  catch{saved=false}
  showStatus()
}
function go(stage){
  s.stage=stage
  s.error=''
  if(!['result','diagnose','size','done'].includes(stage))s.selected=[]
  if(stage==='count')s.cut='six'
  if(stage==='size')s.fairIndex=Math.floor(Math.random()*2)
  if(['count','size'].includes(stage)&&!s.practice.includes(stage))s.practice.push(stage)
  render(true)
}
function reset(){
  if(!confirm(msg('confirm')))return
  clearPair()
  s=initial(s.lang)
  resume=false
  render(true)
}
function nextStrip(){
  s.cells=({8:10,10:6,6:8})[s.cells]
  go('strip')
}
function check(){
  if(!s.selected.length)return
  record(s.stage==='strip'?Array(s.cells).fill(1):cuts[s.cut],s.selected)
  if(s.stage==='roti')return go('result')
  if(s.stage==='count'){
    if(s.selected.length===3)return go('strip')
    s.error='wrongCount'
  }else{
    const correct=s.selected.length*2===s.cells
    s.tries++
    if(s.first===null)s.first=correct
    if(correct)return go('done')
    s.cells=({8:10,10:6,6:8})[s.cells]
    go('count')
    s.error='stripFail'
  }
  render()
}
const art=el('art'),controls=el('controls'),actions=el('actions')
function button(label,fn,cls='primary',parent=actions,svg=''){
  const b=document.createElement('button')
  b.id='btn-'+label
  b.className=cls
  b.innerHTML=svg+'<span>'+msg(label)+'</span>'
  b.onclick=fn
  parent.append(b)
  return b
}
function render(focus=false){
  save()
  const ur=s.lang!=='en'
  const stage=resume?'welcome':s.stage
  const root=document.documentElement
  root.lang=s.lang
  root.dir=ur?'rtl':'ltr'
  document.body.dataset.stage=stage
  document.title=el('brand').textContent=msg('brand')
  el('lang').value=s.lang
  el('home').hidden=route!=='lab'||(stage==='welcome'&&!resume)
  el('progress').hidden=route!=='lab'
  el('home').hidden=stage==='welcome'&&!resume
  el('home').textContent=msg('reset')
  el('progress').value=steps[s.stage]
  el('step').textContent=stage==='welcome'?(s.lang==='pa'?'حساب  •  کسر':ur?'ریاضی  •  کسر':'Maths  •  Fractions'):msg('step')+' \u2066'+steps[stage]+' / 5\u2069'
  const title=el('title'),desc=el('desc')
  title.textContent=msg(stage+'Title')
  desc.textContent=msg(stage+'Desc')
  controls.replaceChildren()
  controls.className=''
  actions.replaceChildren()
  const angles=cuts[s.cut], sum=total(angles,stage==='strip'||stage==='done'?[]:s.selected)
  const choice=diagnose(angles,s.selected)
  const active=['welcome','roti','count','strip'].includes(stage)
  art.innerHTML=''
  if(stage==='welcome'){
    art.innerHTML=roti(resume?cuts.four:angles,resume?[0,1]:s.selected,s.lang)
    button(resume?'continue':'start',()=>{
      if(resume){resume=false;render(true)}
      else {s.stage='roti';render(true)}
    })
    if(resume){
      desc.textContent=msg('continue')+' · '+msg('step')+' '+steps[s.stage]+' / 5'
      art.inert=true
    }else art.inert=false
  }else art.inert=false
  if(stage==='roti'){
    controls.className='options'
    for(const k of ['two','four','unequal']){
      const b=button(k,()=>{if(s.cut!==k){s.cut=k;s.selected=[];render();el('btn-'+k).focus({preventScroll:true})}},'choice',controls,mini(cuts[k]))
      b.setAttribute('aria-pressed',String(s.cut===k))
    }
  }
  if(active&&stage!=='welcome'){
    art.innerHTML=stage==='strip'?strip(s.cells,s.selected,s.lang):roti(angles,s.selected,s.lang)
    button('check',check).disabled=!s.selected.length
    button('clear',()=>{s.selected=[];s.error='';render()},'secondary').disabled=!s.selected.length
  }
  if(stage==='result'||stage==='diagnose'){
    art.innerHTML=compare(sum,s.lang)
    if(stage==='result'){
      title.textContent=msg(sum===180?'exact':sum<180?'less':'more')
      desc.textContent=msg(choice==='correct'&&s.cut==='unequal'?'unequalCorrect':
        choice==='size'?'sizeHint':choice==='count'?'countHint':'comparison')
      button(choice==='correct'?'challenge':'practice',()=>go(choice==='correct'?'strip':choice==='ask'?'diagnose':choice))
      button('retry',()=>go('roti'),'secondary')
    }else{
      button('bySize',()=>go('size'))
      button('byCount',()=>go('count'),'secondary')
    }
  }
  if(stage==='size'){
    art.innerHTML=compare(sum,s.lang)
    controls.className='practiceSet'
    for(let i=0;i<2;i++){
      const b=button(String(i+1),()=>{
        record(i===s.fairIndex?cuts.two:[140,220],[0])
        if(i===s.fairIndex)return go('strip')
        s.error='wrongSize';render()
      },'practice',controls,fair(i===s.fairIndex,s.lang))
      b.setAttribute('aria-label',(ur?'روٹی ':'Roti ')+(i+1)+(s.lang==='pa'?(i===s.fairIndex?'، دو برابر حصے':'، اک وڈا تے اک نِکّا حصہ'):ur?(i===s.fairIndex?'، دو برابر حصے':'، ایک بڑا اور ایک چھوٹا حصہ'):(i===s.fairIndex?', matching halves':', one larger share')))
    }
  }
  if(stage==='done'){
    art.innerHTML=strip(s.cells,s.selected,s.lang)
    art.inert=true
    desc.textContent=msg('doneDesc')+' '+msg(s.first?'firstYes':'firstNo')
    for(const [k,v] of [['practised',s.practice.map(p=>msg(p+'Label')).join(ur?'، ':', ')||msg('none')],['attempts',s.attempts],['stripAttempts',s.tries]]){
      const row=document.createElement('div')
      row.textContent=msg(k)+' — '+v
      controls.append(row)
    }
    button('another',nextStrip)
    button('reset',reset,'secondary')
  }
  tools(stage,s.lang,lang=>{s.lang=lang;render();navigation()},s.history,{angles,selected:s.selected})
  if(s.error)desc.textContent=msg(s.error)+' '+msg(stage+'Desc')
  if(focus){title.focus({preventScroll:true});window.scrollTo(0,0)}
}
function toggle(e){
  const piece=e.target.closest('[data-piece]')
  if(!piece||resume||!['roti','strip','count','welcome'].includes(s.stage))return
  const i=Number(piece.dataset.piece)
  s.selected=s.selected.includes(i)?s.selected.filter(n=>n!==i):[...s.selected,i]
  s.error=''
  render()
  if(e.type==='keydown')art.querySelector('[data-piece="'+i+'"]').focus({preventScroll:true})
}
art.onclick=toggle
art.onkeydown=e=>{
  if(['Enter',' '].includes(e.key)){e.preventDefault();if(!e.repeat)toggle(e)}
}
el('home').onclick=reset
// Platform navigation
const routes = {
 lab:['Maths lab','ریاضی کی مشق','حساب دی مشق','M12 2a10 10 0 1 0 10 10H12ZM16 2v6h6A9 9 0 0 0 16 2Z'],
 hub:['Learning hub','سبق اور سوال','سبق تے سوال','M12 6Q7 2 2 5v15q5-3 10 1 5-4 10-1V5q-5-3-10 1v15'],
 teacher:['Teacher portal','استاد اور شاگرد','استاد تے شاگرد','M2 8l10-5 10 5-10 5zM6 11v6q6 6 12 0v-6M22 8v8'],
 planner:['Study planner','پڑھائی کا منصوبہ','پڑھائی دا منصوبہ','M4 5h16v16H4zM8 3v5m8-5v5M4 11h16m-12 5 3 2 5-5'],
 careers:['Career guide','پیشے کا انتخاب','کم دی چُون','M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M16 8l-3 5-5 3 3-5z']
}
const language=()=>['en','ur','pa'].indexOf(s.lang)
const current=()=>Object.hasOwn(routes,location.hash.slice(1))?location.hash.slice(1):'lab'
let route=current()
const space=el('workspace')
function navigation(){
  const lang=language()
  el('menu').replaceChildren()
  el('menu').setAttribute('aria-label',['Activities','سرگرمیاں','سرگرمیاں'][lang])
  el('lang').setAttribute('aria-label',['Language','زبان','بولی'][lang])
  for(const [name,values] of Object.entries(routes)){
    const link=document.createElement('a')
    link.href='#'+name
    link.id='nav-'+name
    link.innerHTML='<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+values[3]+'"/></svg><span>'+values[lang]+'</span>'
    if(name===route)link.setAttribute('aria-current','page')
    el('menu').append(link)
  }
  el('savePack').textContent=['Download lessons','اسباق ڈاؤن لوڈ کریں','سبق ڈاؤن لوڈ کرو'][lang]
  el('packInfo').textContent=['All activities work offline after the first download. Progress stays in this browser.','پہلے ڈاؤن لوڈ کے بعد تمام سرگرمیاں آف لائن چلتی ہیں۔ ریکارڈ اسی براؤزر میں رہتا ہے۔','پہلے ڈاؤن لوڈ توں بعد ساریاں سرگرمیاں آف لائن چلدیاں نیں۔ ریکارڈ ایس براؤزر وچ رہندا اے۔'][lang]
  el('packResult').textContent=''
}
async function screen(){
  route=current()
  document.body.dataset.route=route
  document.querySelector('main').hidden=route!=='lab'
  space.hidden=route==='lab'
  space.replaceChildren()
  navigation()
  render()
  if(route==='lab')return
  const name=route
  const module=await import('./'+name+'.js')
  if(name!==route)return
  module[name](space,s.lang,()=>{location.hash='lab'})
  document.title=routes[name][language()]+' — '+msg('brand')
}
window.addEventListener('hashchange',()=>{screen();window.scrollTo(0,0)})
el('lang').onchange=e=>{s.lang=e.target.value;screen()}
el('savePack').onclick=async()=>{
  const result=el('packResult')
  result.textContent=msg('preparing')
  try {
    const worker=navigator.serviceWorker.controller
    if(!worker)throw Error()
    const port=new MessageChannel()
    port.port1.onmessage=e=>{
      status=e.data?'offline':'onlineOnly'
      result.textContent=e.data?['All lessons saved on this device.','سارے اسباق محفوظ ہو گئے۔','سارے سبق سنبھال لَئے نیں۔'][language()]:msg('onlineOnly')
      showStatus()
      port.port1.close()
    }
    worker.postMessage('download',[port.port2])
  } catch {result.textContent=msg('onlineOnly')}
}
screen()
async function prepare(){
  const sw=navigator.serviceWorker
  if(!sw)throw Error()
  function verify(){
    if(!sw.controller)return
    const channel=new MessageChannel()
    channel.port1.onmessage=e=>{status=e.data?'offline':'onlineOnly';showStatus();channel.port1.close()}
    sw.controller.postMessage('ready',[channel.port2])
  }
  sw.addEventListener('controllerchange',verify)
  await sw.register('./sw.js')
  await sw.ready
  verify()
}
prepare().catch(()=>{status='onlineOnly';showStatus()})



