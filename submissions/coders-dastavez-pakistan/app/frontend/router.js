function go(path,push=true){
 if(dirty?.()&&!confirm(T('Leave the checklist without saving changes?','تبدیلیاں محفوظ کیے بغیر فہرست بند کریں؟')))return
 menu=false;limit=20;area=filter=query='';page=path
 const g=guideHere()
 if(g){state.history=[g.id,...state.history.filter(n=>n!==g.id)].slice(0,30);save()}
 if(push){try{window.history.pushState(null,'',portable?'#'+path:path)}catch{if(portable)window.location.hash=path}}
 render();window.scrollTo(0,0)
}
function refresh(){
 const r=$('#results')
 if(r)r.innerHTML=page==='/services'?catalogItems():page==='/visit'?visitStops(pack(state.trip)):guideHere()?officeItems(guideHere()):directoryItems()
}
function addTrip(id){
 if(!idOk(id))return
 if(state.trip.length>=8&&!state.trip.includes(id))notice=T('Your visit already has eight services.','آپ آٹھ خدمات پہلے ہی شامل کر چکے ہیں۔')
 else state.trip=toggle(state.trip,id)
 save()
}
function action(value){
 const [k,v]=value.split(':'),n=Number(v)
 if(k==='menu'){if(dirty?.())return alert(T('Save your checklist before opening the menu.','مینو کھولنے سے پہلے فہرست محفوظ کریں۔'));menu=!menu;render();return}
 if(k==='lang'){if(dirty?.())return alert(T('Save your checklist before changing language.','زبان بدلنے سے پہلے فہرست محفوظ کریں۔'));state.lang=state.lang==='ur'?'en':'ur';save();render(true);return}
 if(k==='more'){limit+=20;refresh();return}
 if(k==='reset'){area=query=filter='';limit=20;render();return}
 if(k==='next'||k==='prev'){slide=(slide+(k==='next'?1:2))%3;render();return}
 if(k==='cat'){go('/services');filter=[...new Set(G.map(g=>g.category))][n]}
 if(['pin','trip','uncheck','copy'].includes(k)&&!idOk(n))return
 if(k==='pin')state.pins=toggle(state.pins,n)
 if(k==='trip')addTrip(n)
 if(k==='kit'){
  if(![0,1,2].includes(n))return
  const next=[...new Set([...state.trip,...[[8,0,14],[3,5],[56,54,55]][n]])]
  if(next.length>8)return alert(T('Remove a service from your visit before adding this set.','یہ خدمات شامل کرنے سے پہلے کسی موجودہ خدمت کو نکال دیں۔'))
  state.trip=next;save();go('/visit');return
 }
 if(k==='copy'){
  const txt=label(G[n])+'\n'+translated(G[n]).docs.join('\n')
  Promise.resolve().then(()=>navigator.clipboard.writeText(txt)).then(()=>{$('#notice').textContent=T('Copied','نقل ہو گئی۔')}).catch(()=>prompt(T('Copy this list','یہ فہرست نقل کریں'),txt))
  return
 }
 if(k==='uncheck'&&confirm(T('Reset this guide’s progress?','اس رہنما میں درج پیش رفت ختم کریں؟')))delete state.ticks[n]
 if(k==='print'){window.print();return}
 if(k==='cleartrip'&&confirm(T('Clear your visit? Individual document checks will stay saved.','دورے کی فہرست صاف کریں؟ الگ الگ دستاویزات کے نشان محفوظ رہیں گے۔')))state.trip=[]
 if(k==='clearhistory'&&confirm(T('Clear recently viewed guides?','حال ہی میں دیکھے گئے رہنما ہٹائیں؟')))state.history=[]
 if(k==='emergency'){filter='Emergency';area=query=''}
 if(k==='erase'&&confirm(T('Delete all local cases, drafts and visit progress?','تمام محفوظ کیس، مسودے اور دورے کی پیش رفت حذف کریں؟'))){
  eraseProfile();render();return
 }
 save();render()
}
root.addEventListener('click',e=>{
 const b=e.target.closest('[data-go],[data-action]')
 if(!b||e.metaKey||e.ctrlKey||e.shiftKey)return
 e.preventDefault()
 if(b.dataset.go)go(b.dataset.go)
 else action(b.dataset.action)
})
root.addEventListener('input',e=>{if(e.target.id==='query'){query=e.target.value.slice(0,100);limit=20;refresh()}})
root.addEventListener('change',e=>{
 const t=e.target,d=t.dataset
 if(d.pref){
  const options={theme:['system','light','dark'],motion:['on','off'],scale:['small','normal','large','largest']}
  if(Object.hasOwn(options,d.pref)&&options[d.pref].includes(t.value)){state[d.pref]=t.value;save();render()}
  return
 }
 if(d.find){if(d.find==='area')area=t.value;else filter=t.value;limit=20;refresh()}
 if(d.tick){
  const [i,n]=d.tick.split(':').map(Number)
  if(!idOk(i)||!Number.isInteger(n)||n<0||n>=G[i].docs.length+G[i].steps.length)return
  state.ticks[i]=toggle(state.ticks[i]||[],n)
  if(!save()){render();return}
  $('#progress').textContent=state.ticks[i].length+' / '+(G[i].docs.length+G[i].steps.length)+T(' ready',' تیار')
 }
 if(d.pack!==undefined){
  if(!/^\d{1,4}$/.test(d.pack))return
  const item=pack(state.trip).docs[Number(d.pack)]
  if(!item)return
  for(const [i,n] of item.uses){
   const before=state.ticks[i]||[]
   if(t.checked!==before.includes(n))state.ticks[i]=toggle(before,n)
  }
  save();render();$('[data-pack="'+d.pack+'"]')?.focus({preventScroll:true})
 }
})
root.addEventListener('submit',e=>{
 const key=e.target.dataset.main
 if(!key)return
 e.preventDefault()
 const v=Object.fromEntries(new FormData(e.target))
 if(key==='search'){go('/services');query=v.q.trim();render()}
 if(key==='add'&&v.id!==''){addTrip(Number(v.id));render()}
})
// Handle changes from other windows and re-check pages restored by browser history.
// Read current storage instead of replaying event payloads, which may already be stale.
function syncStorage(event){
 const key=event.key
 if(key!==null&&key!==storageKey&&key!==caseStorageKey)return
 const erased=event.newValue===null
 let profileChanged=false,casesChanged=false
 try{
  if(event.storageArea&&event.storageArea!==localStorage)return
  profileChanged=(key===null||key===storageKey)&&(erased||!profileTemporary&&localStorage.getItem(storageKey)!==profileBaseline)
  casesChanged=(key===null||key===caseStorageKey)&&(erased||!!dirty?.stale?.())
 }catch{
  if(!erased)return
  profileChanged=key===null||key===storageKey
  casesChanged=key===null||key===caseStorageKey
 }
 if(!profileChanged&&!casesChanged)return
 if(profileChanged){
  loadProfile()
  state.tools=sanitizeToolState(state.tools)
 }
 if(casesChanged)caseMemory=null
 notice=profileTemporary?profileWarning():storageChanged()
 if(profileChanged&&!casesChanged&&!erased&&dirty?.()){
  const message=$('#notice')
  if(message)message.textContent=notice
  return
 }
 if(profileChanged||dirty)render()
}
window.addEventListener('storage',syncStorage)
window.addEventListener('pageshow',e=>{if(e.persisted)syncStorage({key:null})})
const getPath=()=>portable?window.location.hash.slice(1)||'/':window.location.pathname
window.addEventListener('popstate',()=>go(getPath(),false))
window.addEventListener('beforeunload',e=>{if(dirty?.()){e.preventDefault();e.returnValue=true}})
if(!portable&&'serviceWorker' in navigator)navigator.serviceWorker.register('/sw.js').catch(()=>{})
go(getPath(),false)
