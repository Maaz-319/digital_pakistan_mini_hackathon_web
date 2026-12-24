const root=document.getElementById('atlas'),G=data.guides
const blank=()=>({pins:[],trip:[],ticks:{},history:[],tools:{},lang:'en',theme:'system',motion:'on',scale:'normal'})
const storageKey='dz:visits:3',caseStorageKey='dz:mycases:v2'
// Match the exact bytes read before each write. A tab must never blindly
// write a cached profile back after another tab removed or replaced it.
let profileBaseline=null,profileTemporary=false,caseMemory=null
let state=blank(),notice='',page='/',query='',area='',filter='',limit=20,dirty=null,menu=false,slide=0
const idOk=i=>Number.isInteger(i)&&!!G[i]
const T=(en,ur)=>state.lang==='ur'&&ur?ur:en
const cleanIds=(ids,max)=>Array.isArray(ids)?[...new Set(ids.filter(idOk))].slice(0,max):[]
function restoreProfile(raw){
 const out=blank()
 if(!raw||raw.length>500000)return out
 const x=JSON.parse(raw)
 if(!x||typeof x!=='object'||Array.isArray(x))return out
 out.pins=cleanIds(x.pins,G.length);out.history=cleanIds(x.history,30);out.trip=cleanIds(x.trip,8)
 for(const [k,allowed] of Object.entries({lang:['en','ur'],theme:['system','light','dark'],motion:['on','off'],scale:['small','normal','large','largest']}))if(allowed.includes(x[k]))out[k]=x[k]
 if(x.ticks&&typeof x.ticks==='object')for(const g of G){
  if(x.revision!==4&&[3,7,14,50,69,105].includes(g.id))continue
  const items=x.ticks[g.id]
  if(Array.isArray(items))out.ticks[g.id]=[...new Set(items.filter(n=>Number.isInteger(n)&&n>=0&&n<g.docs.length+g.steps.length))]
 }
 if(x.tools&&typeof x.tools==='object'&&!Array.isArray(x.tools))out.tools=x.tools
 return out
}
const profileWarning=()=>T('Changes are kept only in this tab. Earlier saved records may still remain on this device.','تبدیلیاں صرف اس ٹیب میں ہیں۔ پہلے سے محفوظ ریکارڈ آلے پر موجود ہو سکتا ہے۔')
const storageChanged=()=>T('Saved records changed in another tab. Review the latest version before editing.','دوسرے ٹیب میں محفوظ ریکارڈ بدل گیا ہے۔ ترمیم سے پہلے تازہ ریکارڈ دیکھیں۔')
function loadProfile(){
 state=blank()
 profileTemporary=false
 profileBaseline=null
 try{
  const raw=localStorage.getItem(storageKey)
  if(raw!==null&&(!raw||raw.length>500000))throw Error('Invalid stored profile')
  state=restoreProfile(raw)
  profileBaseline=raw
 }catch{
  profileTemporary=true
  notice=profileWarning()
 }
}
loadProfile()
function save(){
 if(!profileTemporary)try{
  if(localStorage.getItem(storageKey)!==profileBaseline){
   loadProfile()
   state.tools=sanitizeToolState(state.tools)
   notice=profileTemporary?profileWarning():storageChanged()
   return false
  }
  const raw=JSON.stringify({...state,revision:4,tools:sanitizeToolState(state.tools)})
  if(raw.length>500000)throw Error('Profile too large')
  localStorage.setItem(storageKey,raw)
  profileBaseline=raw
  return true
 }catch{profileTemporary=true}
 notice=profileWarning()
 const message=root.querySelector('#notice')
 if(message)message.textContent=notice
 return false
}
function eraseProfile(){
 state=blank()
 caseMemory=null
 profileBaseline=null
 profileTemporary=false
 let failed=false
 for(const key of [caseStorageKey,storageKey]){
  try{localStorage.removeItem(key);if(localStorage.getItem(key)!==null)failed=true}
  catch{failed=true}
 }
 profileTemporary=failed
 notice=failed?T('Deletion could not be verified. Use browser settings to clear this site’s data.','حذف ہونے کی تصدیق نہیں ہو سکی۔ براؤزر کی ترتیبات سے اس سائٹ کا ڈیٹا صاف کریں۔'):T('Local records deleted.','مقامی ریکارڈ حذف ہو گیا۔')
}
const $=s=>root.querySelector(s)
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const label=g=>T(g.en,g.ur)
const portable=window.location.protocol==='file:'||window.location.pathname.endsWith('.html')
const link=(path,title,cls='link')=>`<a href="${portable?'#':''}${esc(path)}" class="${cls}" data-go="${esc(path)}">${title}</a>`
const ext=(domain,title,tail='')=>/^(?:[a-z0-9-]+\.)+[a-z]{2,}$/i.test(domain)&&domain!=='kp.gov.pk'&&(!tail||/^\/(?!\/)/.test(tail))?`<a class="link" rel="noopener noreferrer" target="_blank" href="https://${esc(domain+tail)}">${esc(title||domain)} ↗</a>`:''
const btn=(action,title,cls='soft')=>`<button class="${cls}" type="button" data-action="${esc(action)}">${title}</button>`
const grid=html=>`<div class="grid">${html}</div>`
const section=(title,html)=>`<section class="paper"><h2>${esc(title)}</h2>${html}</section>`
const heading=(tag,title,desc='')=>`<div class="heading"><small>${esc(tag)}</small><h1>${esc(title)}</h1><p>${esc(desc)}</p></div>`
const empty=msg=>`<p class="empty">${esc(msg)}</p>`
const row=(name,sub,actions)=>`<div class="row"><div><strong>${esc(name)}</strong><p>${esc(sub)}</p></div><div class="actions">${actions}</div></div>`
const toggle=(a,i)=>a.includes(i)?a.filter(n=>n!==i):[...a,i]
const matches=(...args)=>localQuery(query).toLowerCase().trim().split(/\s+/).every(w=>args.join(' ').toLowerCase().includes(w))
const regions={federal:'Federal',kp:'Khyber Pakhtunkhwa',ict:'Islamabad',punjab:'Punjab',sindh:'Sindh',balochistan:'Balochistan'}
const wizard={0:'crc',1:'reprint',3:'cnic',4:'renewid',5:'frc',6:'juvenile',8:'birth',10:'domicile',11:'marriage',13:'lostpass',14:'passport',16:'renewpass',17:'sms',18:'apostille',19:'nicop',24:'atl',25:'returntax',26:'ntn',28:'psid',48:'challan',50:'learner',51:'license',53:'regcar',54:'token',55:'vehicle',56:'mtmis',59:'sindhcar',63:'fard',65:'property',72:'kpfir',73:'police',74:'complaint',95:'doctor',105:'degree',107:'equiv',122:'campus',134:'electric',136:'phone',140:'voter'}
const artId=i=>wizard[i]||({2:'jobpolice',7:'domicile',9:'loss',12:'passport',15:'renewpass',20:'nicop',21:'passport',22:'jobs',23:'receipt',45:'learner',49:'license',57:'challan',58:'regcar',60:'fard',66:'verifyfard',68:'complaint',70:'fir',71:'jobpolice',93:'doctor',106:'aid',109:'student',135:'electric',137:'phone',139:'complaint',142:'frc'})[i]||['cnic','passport','nicop','receipt','ntn','vehicle','property','police','aid','doctor','campus','jobs','electric','voter'][[0,12,18,24,33,39,60,68,76,92,103,126,134,139].findLastIndex(n=>i>=n)]
const tripButton=i=>btn('trip:'+i,state.trip.includes(i)?T('✓ In visit · remove','فہرست سے ہٹائیں'):T('＋ Add to visit','دورے میں شامل کریں'),'quiet')
function guideCard(g){
 return `<article class="service">${link(g.path,`<div><small>${esc(localName(regions[g.area]||g.area))}</small><strong>${esc(label(g))}</strong><span>${g.steps.length} ${T('steps','مراحل')} →</span></div>${picture({id:artId(g.id)})}`,'tile')}${tripButton(g.id)}</article>`
}
function select(name,arr,title,value){
 return `<select aria-label="${esc(localName(title))}" data-find="${name}"><option value="">${esc(localName(title))}</option>${[...new Set(arr.filter(Boolean))].sort().map(s=>`<option value="${esc(s)}" ${value===s?'selected':''}>${esc(localName(regions[s]||s))}</option>`).join('')}</select>`
}
function search(controls='',hint='Search by name or city'){
 return `<div class="filters"><input type="search" id="query" value="${esc(query)}" aria-label="${T('Search','تلاش')}" placeholder="${esc(localName(hint))}" maxlength="100">${controls}${btn('reset',T('Reset','صاف کریں'),'quiet')}</div>`
}
function paged(items,fn,tiles=false){
 const html=items.slice(0,limit).map(fn).join('')
 return `<p class="muted">${items.length} ${T('results','نتائج')}</p>`+(html?(tiles?grid(html):html):empty(T('No matches. Try a different search.','کوئی نتیجہ نہیں ملا۔ دوسرے الفاظ آزما کر دیکھیں۔')))+(items.length>limit?btn('more',T('Show more ↓','مزید دیکھیں ↓')):'')
}
const directions=q=>ext('www.google.com',T('Directions','راستہ دیکھیں'),'/maps/search/?api=1&query='+encodeURIComponent(q))
