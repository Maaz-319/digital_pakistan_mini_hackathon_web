function start(root,db,persistence,initial,lang){
const $=s=>root.querySelector(s),h=x=>String(x).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const icons={
grid:'M3 3h7v7H3zm11 0h7v7h-7zM3 14h7v7H3zm11 0h7v7h-7z',time:'M3 11a9 9 0 119 10 9 9 0 01-8-5M3 5v6h6m3-4v6l4 2',folder:'M2 6a2 2 0 012-2h5l3 3h8a2 2 0 012 2v10H2zm0 4h20',prev:'M15 6l-6 6 6 6',pay:'M3 7h18v13H3zM5 7V4h13v3m3 5h-6v4h6',edu:'M2 9l10-5 10 5-10 5zM6 11v6q6 5 12 0v-6m4-2v8',power:'M13 2L4 14h7l-1 8 10-13h-8z',plus:'M12 4v16M4 12h16',cross:'M6 6l12 12M18 6L6 18',people:'M15 7a4 4 0 11-8 0 4 4 0 018 0zM4 21v-2a7 6 0 0114 0v2m0-17q6 4 0 8m2 3q3 2 2 6',globe:'M12 2a10 10 0 100 20 10 10 0 000-20zM2 12h20M12 2q-9 10 0 20 9-10 0-20',trash:'M3 6h18M5 6l1 15h12l1-15M9 6V3h6v3m-5 4v7m4-7v7',logo:'M4 7V3h12l4 4v14H4V7zm11-4v6h5M8 11h3m-3 4h8m-8 3h6',
passport:'M4 2h13a3 3 0 013 3v17H4zm3 0v20m11-12a4 4 0 11-8 0 4 4 0 018 0m-8 0h8m-4-4q-3 4 0 8 3-4 0-8m-3 12h6',
crc:'M6 3h12v18H6zm9 5a3 3 0 11-6 0 3 3 0 016 0M8 15q4-6 8 0m-7 3h6',
cnic:'M2 5h20v14H2zm8 6a2.2 2.2 0 11-4.4 0 2.2 2.2 0 014.4 0M4.5 16q3.3-4 6.6 0M14 10h5m-5 4h4',
birth:'M9 4H5v17h14V4h-4M9 2h6v4H9zm3 7v6m-3-3h6m-6 6h6',
marriage:'M14 13a6 6 0 11-12 0 6 6 0 0112 0zm8 0a6 6 0 11-12 0 6 6 0 0112 0M10 4l2-2 2 2-2 2z',
domicile:'M2 11l10-9 10 9m-17-2v12h14V9M10 21v-7h4v7',
police:'M12 2l8 3v6q0 7-8 11-8-4-8-11V5zm-4 9 3 3 5-6',
learner:'M22 12a10 10 0 11-20 0 10 10 0 0120 0zm-7 0a3 3 0 11-6 0 3 3 0 016 0zM2 10l7 2m6 0 7-2m-10 5v7',
vehicle:'M3 10h18v8H3zm1 0 3-6h10l3 6M5 18v3m14-3v3M6 14h2m8 0h2',
search:'M17 10a7 7 0 11-14 0 7 7 0 0114 0zm-2 5 6 6',
arrow:'M9 6l6 6-6 6',back:'M20 12H4m7-7-7 7 7 7',save:'M6 3h12v18l-6-4-6 4z',check:'M5 12l5 5 9-10'}
const I=k=>'<svg viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.72" fill="none" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="'+(icons[k]||icons.logo)+'"/></svg>'


const word=()=>'<span class="logoPair">'+mark+'<span>'+T('Dastavez','دستاویز')+'<small>'+T('Pakistan','پاکستان')+'</small></span></span>'
const intro=()=>'<div class="opening" aria-hidden="true"><div class="openingInner">'+word()+'<span class="introLine"></span></div></div>'
const switcher=()=>'<div class="opening switch" aria-hidden="true"><div class="openingInner">'+mark+'<b>'+T('English','اردو')+'</b></div></div>'
let first=false

const special={passport:['For guardians, separated or deceased parents, or a previous passport, check the additional DGI&P rules.','سرپرست، والدین کی علیحدگی یا وفات یا پہلے پاسپورٹ کی صورت میں اضافی شرائط دیکھیں۔'],cnic:['If no blood relative is available, check NADRA’s witness procedure.','خونی رشتہ دار دستیاب نہ ہو تو نادرا سے گواہ کی شرائط دیکھیں۔'],domicile:['Already have a domicile elsewhere? Check cancellation and waiting rules first.','دوسرے ضلع کا ڈومیسائل ہو تو پہلے منسوخی اور انتظار کی شرائط دیکھیں۔'],vehicle:['Check the amount through ePay Punjab. The final charge depends on the vehicle and outstanding dues.','حتمی رقم گاڑی اور واجبات کے مطابق ای پے پنجاب پر دیکھیں۔'],learner:['Upload documents only on the official DLIMS platform.','دستاویزات صرف سرکاری ڈی ایل آئی ایم ایس پر اپ لوڈ کریں۔'],police:['Check the current charge at the Police Khidmat Markaz.','موجودہ فیس پولیس خدمت مرکز سے معلوم کریں۔'],crc:['For passport use, NADRA requires a photo even for a child under three.','پاسپورٹ کے لیے تین سال سے کم عمر بچے کی بھی تصویر درکار ہے۔']}

const T=(a,b)=>ur?b:a, label=s=>h(ur?s.ur:s.en),money=n=>ur?n.toLocaleString('ur-PK')+' روپے':'Rs '+n.toLocaleString('en-US')
const S=Object.fromEntries(db.records.map(s=>[s.id,s])),key=caseStorageKey
const cats=[['Identity & family','شناخت اور خاندان'],['Travel','سفر'],['Vehicles','گاڑیاں'],['Police','پولیس'],['Tax','ٹیکس'],['Property','جائیداد'],['Education & jobs','تعلیم و روزگار'],['Utilities','بل اور ٹیلی کام'],['Civic & health','شہری اور صحت']]
const names={PK:['Federal','وفاقی'],'PK-PB':['Punjab','پنجاب'],'PK-KP':['Khyber Pakhtunkhwa','خیبر پختونخوا'],'PK-IS':['Islamabad','اسلام آباد'],'PK-SD':['Sindh','سندھ']}
// Small, self-contained vector drawings. Inputs are named service IDs from the compiled catalogue.
function serviceCard(s){
 return '<section class="tile">'+B('open:'+s.id,picture(s)+'<span class="tileText"><span class="tileMeta">'+T(...names[s.region])+'</span><strong>'+label(s)+'</strong><span class="tileLink">'+(s.type==='plan'?T('View checklist','فہرست دیکھیں'):s.type==='check'?T('How to check','جانچ کا طریقہ'):T('View guide','رہنمائی دیکھیں'))+'<span class="arrow">'+I('arrow')+'</span></span></span>','opener')+'</section>'
}
const extras=[['Photocopy','فوٹوکاپی'],['Photograph','تصویر'],['Affidavit','بیان حلفی'],['Residence proof','رہائش کا ثبوت'],['NOC','این او سی'],['Other document','دیگر دستاویز']]
const highlights=[['passport','Family travel','خاندانی سفر','Your child’s first passport','بچے کا پہلا پاسپورٹ','Missing a B-Form? See which office to visit first.','ب فارم نہیں ہے؟ دیکھیں پہلے کس دفتر جانا ہے۔','Build my checklist','فہرست بنائیں'],['vehicle','Buying a car','گاڑی کی خریداری','Before you transfer a vehicle','گاڑی کی منتقلی سے پہلے','Check the buyer’s papers, the seller’s papers and the vehicle file.','خریدار، فروخت کنندہ اور گاڑی کے کاغذات چیک کریں۔','View transfer guide','طریقہ دیکھیں'],['degree','Higher education','اعلیٰ تعلیم','Get your degree attested','ڈگری کی تصدیق کروائیں','Check your academic record before starting your HEC application.','درخواست سے پہلے اپنا تعلیمی ریکارڈ چیک کریں۔','View HEC steps','مراحل دیکھیں'],['cnic','Identity','شناخت','Your first CNIC','آپ کا پہلا شناختی کارڈ','Turning 18? Check what to bring to NADRA and who can verify your details.','۱۸ سال کے ہو گئے؟ نادرا جانے سے پہلے کاغذات اور تصدیق کا طریقہ دیکھیں۔','See what to bring','فہرست دیکھیں'],['electric','Household bills','گھریلو بل','Missing an electricity bill?','بجلی کا بل نہیں ملا؟','Find your supplier and get a copy of your bill through PITC.','اپنی بجلی کمپنی تلاش کریں اور بل کی نقل حاصل کریں۔','Find my bill','بل تلاش کریں'],['fard','Punjab land records','پنجاب کے اراضی ریکارڈ','Get a copy of your Fard','اپنی زمین کی فرد حاصل کریں','See what you need online or at an Arazi Record Centre.','آن لائن یا اراضی ریکارڈ سینٹر سے فرد لینے کا طریقہ دیکھیں۔','View land guide','طریقہ دیکھیں']]
const status=[['Preparing','تیاری جاری'],['Ready','تیار'],['Submitted','درخواست جمع'],['Completed','مکمل']]
const logs=[['Checklist saved','فہرست محفوظ ہوئی'],['Progress updated','پیش رفت تبدیل ہوئی'],['Marked submitted','درخواست جمع کی گئی'],['Marked complete','کام مکمل ہوا'],['Reopened','دوبارہ کھولا'],['Entry confirmed','اندراج کی تصدیق ہوئی']]
const type=s=>s.type==='plan'?T('Checklist','فہرست'):s.type==='check'?T('Record check','ریکارڈ کی جانچ'):T('Step-by-step guide','مرحلہ وار رہنمائی')
let ur=!!lang,tab='browse',category=-1,area='all',query='',slide=0,limit=15,modal='',msg='',draft=null,cases=[],events=[],temp=!persistence,view='all',dirty=false,after='',seq=0
const option=(items,v)=>items.map(([key,...rest])=>'<option value="'+h(key)+'" '+(String(key)===String(v)?'selected':'')+'>'+h(T(...rest))+'</option>').join('')
const B=(act,title,cls='btn',attr='')=>'<button type="button" class="'+cls+'" data-act="'+act+'" '+attr+'>'+title+'</button>'
const src=(k,name)=>'<a href="'+h(db.urls[k])+'" rel="noopener noreferrer" target="_blank">'+h(name||T('Source','ماخذ'))+' ↗</a>'
const plan=c=>db.plans[c.id][c.n]
const now=()=>Date.now()
function current(c){
 if(c.stage>1)return c.stage
 let p=plan(c)
 return !p.hold&&p.rows.length&&p.rows.every(r=>c.done.includes(r.join('.')))?1:0
}
const copy=o=>JSON.parse(JSON.stringify(o))
const stamp=t=>new Date(t).toLocaleString(ur?'ur-PK':'en-GB',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'})
const fmt=k=>T('Case ','کیس ')+String(k).padStart(2,'0')
const caseWarning=()=>T('Case changes are kept only in this tab. Earlier saved cases may still remain on this device.','کیس کی تبدیلیاں صرف اس ٹیب میں ہیں۔ پہلے سے محفوظ کیس آلے پر موجود ہو سکتے ہیں۔')
let caseBaseline=null
function valid(c){
 if(!c||!Number.isSafeInteger(c.key)||c.key<1||c.key>1000000||typeof c.id!=='string'||!Object.hasOwn(S,c.id)||!Number.isInteger(c.n)||!plan(c)||![0,2,3].includes(c.stage)||!Number.isSafeInteger(c.time)||c.time<0||c.time>8e15)return false
 if(!Array.isArray(c.done)||c.done.length>30||new Set(c.done).size!==c.done.length||!c.done.every(t=>plan(c).rows.some(r=>r.join('.')===t)))return false
 if(c.stage===3&&c.id!=='birth'&&current({...c,stage:0})!==1)return false
 if(c.stage===2&&(current({...c,stage:0})!==1||S[c.id].type==='check'))return false
 return Array.isArray(c.extra)&&c.extra.length<=6&&new Set(c.extra).size===c.extra.length&&c.extra.every(n=>Number.isInteger(n)&&extras[n])
}
function restore(){
 cases=[];events=[];seq=0;caseBaseline=null
 temp=!persistence||caseMemory!==null
 try{
  const raw=temp?caseMemory:localStorage.getItem(key)
  if(raw===null)return
  if(!raw||raw.length>110000)throw Error('Case storage size')
  const x=JSON.parse(raw)
  if(x.v!==db.version||!Array.isArray(x.c)||x.c.length>80||!x.c.every(valid)||new Set(x.c.map(c=>c.key)).size!==x.c.length||!Array.isArray(x.e)||x.e.length>200||!x.e.every(e=>e&&Number.isInteger(e.kind)&&logs[e.kind]&&Number.isSafeInteger(e.t)&&e.t>=0&&e.t<=8e15&&x.c.some(c=>c.key===e.key)))throw Error('Invalid saved case')
  cases=x.c.map(({key,id,n,stage,time,done,extra})=>({key,id,n,stage,time,done,extra}))
  events=x.e.map(({kind,key,t})=>({kind,key,t}))
  seq=Math.max(0,...cases.map(c=>c.key))
  if(!temp)caseBaseline=raw
 }catch{temp=true;msg=caseWarning()}
}
function persist(clear=false){
 const raw=JSON.stringify({v:db.version,c:cases,e:events})
 if(!temp)try{
  if(localStorage.getItem(key)!==caseBaseline){
   draft=null;dirty=false;view='all';tab='cases';restore()
   msg=temp?caseWarning():T('Saved cases changed in another tab. Review the latest version.','دوسرے ٹیب میں کیس بدل گئے ہیں۔ تازہ ریکارڈ دیکھیں۔')
   return
  }
  if(raw.length>110000)throw Error('Case storage size')
  if(clear)localStorage.removeItem(key)
  else localStorage.setItem(key,raw)
  caseBaseline=clear?null:raw
  return
 }catch{temp=true}
 caseMemory=raw
 msg=caseWarning()
}
function commit(kind){
 if(!draft.key){
 if(cases.length>=80){msg=T('Delete a case to free space.','ایک کیس حذف کریں۔');return}
 do{seq=seq%1000000+1}while(cases.some(c=>c.key===seq))
 draft.key=seq
 }
 draft.time=now()
 cases=[copy(draft),...cases.filter(c=>c.key!==draft.key)]
 events=[{kind,key:draft.key,t:draft.time},...events].slice(0,200)
 dirty=false;msg=T('Saved','محفوظ ہوا')+' · '+fmt(draft.key)
 persist()
}
restore()
const header=()=>'<div class="bar"><div class="wrap">'+B('browse',word(),'brand')+'<nav class="nav">'+[['browse','grid','Services','خدمات'],['cases','folder','My cases','میرے کیس'],['history','time','History','سرگرمیاں']].map(([k,ico,en,u])=>B(k,I(ico)+T(en,u)+(k==='cases'&&cases.length?'<span class="number">'+cases.length+'</span>':''),tab===k?'on':'')).join('')+'</nav></div></div>'
const footer=()=>'<div class="wrap line foot"><span class="signature">'+mark+'<span>'+T('Independent document guide · 23 Dec 2026','دستاویزات کی رہنمائی · ۲۳ دسمبر ۲۰۲۶')+'</span></span>'+B('privacy',T('Privacy & storage','رازداری اور محفوظ معلومات'),'txt')+'</div>'
function poster(direction=''){
 const f=highlights[slide]
 return '<section aria-live="polite" class="poster '+direction+'">'+picture(S[f[0]])+'<div class="copy"><span class="kicker">'+T(f[1],f[2])+'　 /　0'+(slide+1)+' — 0'+highlights.length+'</span><h2>'+T(f[3],f[4])+'</h2><p>'+T(f[5],f[6])+'</p>'+B('open:'+f[0],T(f[7],f[8])+'<span class="arrow">'+I('arrow')+'</span>','btn inv')+'</div><div class="dots">'+highlights.map((x,i)=>B('slide:'+i,'<span></span>',i===slide?'here':'','aria-label="'+h(T(x[3],x[4]))+'" aria-pressed="'+(i===slide)+'"')).join('')+'</div><div class="controls">'+B('prev',I('prev'),'','aria-label="'+T('Previous guide','پچھلی رہنمائی')+'"')+B('next',I('arrow'),'','aria-label="'+T('Next guide','اگلی رہنمائی')+'"')+'</div></section>'
}
const norm=x=>x.toLowerCase().normalize('NFKC').replace(/[\u064b-\u065f]/g,'').replace(/[-’'\/]/g,' ').replace(/ي/g,'ی').replace(/ك/g,'ک').trim()
const popular=['passport','cnic','crc','learner','degree','vehicle','electric','police','frc']
function results(){
 let all=db.records.filter(s=>(category<0||category===s.g)&&(area==='all'||s.region===area)&&norm(query).split(/\s+/).every(w=>norm([s.en,s.ur,s.aliases.join(' '),...s.office,...cats[s.g],...names[s.region]].join(' ')).includes(w)))
 if(!query&&category===-1&&area==='all')all.sort((a,b)=>[...popular,''].indexOf(popular.includes(a.id)?a.id:'')-[...popular,''].indexOf(popular.includes(b.id)?b.id:''))
 return all
}
function tiles(){
 let arr=results()
 return '<div class="line"><h2>'+T(category===-1&&!query&&area==='all'?'All services':'Results',category===-1&&!query&&area==='all'?'تمام خدمات':'نتائج')+' <span class="size">('+arr.length+')</span></h2>'+((category>=0||area!=='all'||query)?B('reset',T('Reset filters','فلٹر ہٹائیں'),'txt'):arr.length>limit?B('more',T('Show all services','تمام خدمات دیکھیں'),'txt'):'')+'</div><div class="tabs">'+[[-1,'All','سب'],...cats.map((c,i)=>[i,...c])].map(([k,en,u])=>B('cat:'+k,T(en,u),k===category?'active':'','aria-pressed="'+(k===category)+'"')).join('')+'</div>'+
 (arr.length?'<div class="tiles">'+arr.slice(0,limit).map(serviceCard).join('')+'</div>'+(arr.length>limit?'<div class="center">'+B('more',T('Show all ','تمام ')+arr.length+T(' services',' خدمات دیکھیں'))+'</div>':''):'<div class="empty"><h3>'+T('No matching services','کوئی سروس نہیں ملی')+'</h3>'+B('reset',T('Show all services','تمام خدمات دیکھیں'))+'</div>')
}
function home(){
 return '<h1>'+T('Find a government service','سرکاری خدمات تلاش کریں')+'</h1><p class="lead">'+T('See the documents, fees and steps for your case.','اپنے معاملے کے لیے دستاویزات، فیس اور مراحل دیکھیں۔')+'</p><form class="lookup" role="search"><div class="find">'+I('search')+'<input type="search" id="q" maxlength="64" autocomplete="off" value="'+h(query)+'" aria-label="'+T('Search','تلاش')+'" placeholder="'+T('Search passport, gari, bijli bill…','پاسپورٹ، گاڑی، بجلی کا بل')+'"></div><select id="area" aria-label="'+T('Region','علاقہ')+'">'+option([['all','All regions','تمام علاقے'],...Object.entries(names).map(([k,v])=>[k,...v])],area)+'</select></form><div id="lead">'+(!query&&category===-1&&area==='all'?poster():'')+'</div><div id="catalog" class="catalog" aria-live="polite">'+tiles()+'</div>'
}

const literal={passport:['First passport in Pakistan · 36-page e-Passport · 5 years · normal','پہلا ای پاسپورٹ، ۳۶ صفحات، ۵ سال، عام فیس'],crc:['New registration · Child born in Pakistan · normal','پاکستان میں پیدا ہونے والے بچے کا نیا اندراج'],birth:['Punjab · Previously registered birth','پنجاب میں پہلے سے درج پیدائش'],cnic:['Age 18+ · First standard card · normal','۱۸ سال یا اس سے زیادہ، پہلا عام شناختی کارڈ'],marriage:['Punjab · Registered Nikah','پنجاب، رجسٹرڈ نکاح'],domicile:['New application · Islamabad residents','اسلام آباد کے رہائشیوں کے لیے نئی درخواست'],police:['In person · Applicant in Pakistan','پاکستان میں خود درخواست دینے کے لیے'],learner:['Punjab · Online application · Fee per category','پنجاب، آن لائن درخواست، فی کیٹیگری فیس'],vehicle:['Private sale · Punjab registered vehicle','پنجاب میں رجسٹرڈ گاڑی کی نجی فروخت']}

const storageNote=()=>temp?caseWarning():T('Anyone using this browser can see saved cases.','اس براؤزر کا استعمال کرنے والے بھی کیس دیکھ سکتے ہیں۔')
const personal=()=>T('You update this tracker yourself. It does not send or check an application.','یہ ریکارڈ آپ خود تبدیل کرتے ہیں۔ یہاں درخواست بھیجی یا چیک نہیں ہوتی۔')
const badge=c=>'<span class="badge">'+T(...status[current(c)])+'</span>'
const progress=c=>plan(c).rows.length?'<progress max="'+plan(c).rows.length+'" value="'+c.done.length+'" aria-label="'+T('Steps done','مکمل مراحل')+'"></progress>':''
const count=c=>c.done.length+' / '+plan(c).rows.length+T(' done',' مکمل')
const save=()=>B('save',I('save')+(draft.key?T('Save changes','تبدیلی محفوظ کریں'):T('Save case','کیس محفوظ کریں')),'btn main',draft.key&&!dirty?'disabled':'')
const hint=t=>'<div class="hint">'+t+'</div>'
const pair=(a,b)=>'<div class="line"><span>'+a+'</span><strong>'+b+'</strong></div>'
function offices(p){
 let html='<section class="panel route"><div class="stopArt"><h2>'+T('Where to go','کہاں جائیں')+'</h2>'+picture(S[draft.id])+'</div>'
 p.route.forEach((k,i)=>{
  const r=S[k],fee=r.fee,tm=r.time,wait=k==='birth'&&p.a.reg==='ask'
  html+='<div class="step"><span class="icon">'+(i+1)+'</span><div class="desc"><strong>'+h(T(...r.office))+'</strong><p class="muted">'+(wait?T('Ask about registration','اندراج معلوم کریں'):label(r))+'</p>'
  if(fee)html+='<div class="line">'+money(fee[0])+(k==='learner'?T(' per category',' فی کیٹیگری'):'')+src(fee[1],T('Fee','فیس'))+'</div>'
  if(tm)html+='<div class="line">'+(tm[1]==='approx_working_days'?'≈ ':'')+tm[0]+(tm[1]==='days'?T(' days',' دن'):T(' working days',' کام کے دن'))+(k==='passport'?T(' + delivery',' اور ترسیل'):'')+src(tm[2],T('Time','وقت'))+'</div>'
  html+='<div class="line">'+src(r.sources[0],T('Official website','سرکاری ویب سائٹ'))+'</div></div></div>'
 })
 return html+'<div class="sum">'+(p.route.length>1&&p.fee?pair(p.unknown?T('Known fees only','صرف معلوم فیس'):T('Listed fees','درج فیس'),money(p.fee)):'')+(p.copies?pair(T('Paper copies','کاغذی نقول'),p.copies+(p.more?'+':'')):'')+(p.unknown&&S[draft.id].type==='plan'?T('Confirm any unlisted charges with the office.','غیر درج شدہ فیس دفتر سے معلوم کریں۔'):'')+'</div></section>'
}
function detail(){
 const c=draft,s=S[c.id],p=plan(c),a=p.a,st=current(c),locked=st>1
 const help=a.reg==='ask'?T('Ask the registrar whether the birth is on record. First registration is a separate process.','متعلقہ دفتر سے اندراج معلوم کریں۔ پہلی بار اندراج کا طریقہ الگ ہے۔'):a.reg==='copy'?s.id==='birth'?T('Contact the Union Council holding the original entry. Confirm what you need to collect a copy.','اصل اندراج رکھنے والی یونین کونسل سے نقل کے لیے ضروری کاغذات معلوم کریں۔'):T('Ask the Union Council holding the record about a duplicate. After collection, update the birth certificate answer.','متعلقہ یونین کونسل سے نقل حاصل کریں۔ پھر جواب تبدیل کریں۔'):a.id==='unknown'?T('Choose the child’s ID above to confirm the route.','راستہ معلوم کرنے کے لیے بچے کی شناخت منتخب کریں۔'):a.id==='none'?T('Once you have the B-Form, select it above to update your route.','ب فارم بننے کے بعد اسے اوپر منتخب کریں۔'):''
 const questions=p.qs.map(n=>{const [k,en,u,opts]=db.questions[n];return '<label>'+T(en,u)+'<select id="ans-'+k+'" data-field="'+k+'" '+(locked?'disabled':'')+'>'+option(opts,a[k])+'</select></label>'}).join('')
 const form=questions?'<section class="panel flow"><div class="line"><h3>'+T('Your circumstances','آپ کی صورت حال')+'</h3>'+(s.id==='passport'&&!locked?B('missing',T('Missing ID and birth copy','شناخت اور پیدائش کی نقل نہیں ہے'),'txt'):'')+'</div><div class="qs">'+questions+'</div>'+(help?hint(help):'')+'</section>':''
 let last=''
 const tasks=p.rows.map(([id,k],i)=>{
  const r=S[id].rules.find(t=>t[0]===k),on=c.done.includes(id+'.'+k)
  const section=last!==id&&p.route.length>1?'<h3 class="gap">'+label(S[id])+'</h3>':''
  last=id
  return section+'<div class="task"><input id="step-'+i+'" type="checkbox" data-row="'+i+'" '+(on?'checked ':'')+(locked?'disabled':'')+'><div><label for="step-'+i+'">'+h(T(r[2],r[3]))+'</label><div class="line">'+(r[4]?'<small>'+r[4]+T(' copy',' نقل')+'</small>':'')+src(r[5])+'</div></div></div>'
 }).join('')
 const notes='<section class="panel flow"><h3>'+T('Extra papers requested at the office','دفتر میں مانگے گئے اضافی کاغذات')+'</h3>'+c.extra.map(i=>pair(T(...extras[i]),locked?'':B('remove:'+i,T('Remove','ہٹائیں'),'txt'))).join('')+(!locked?'<select aria-label="'+T('Add a paper','کاغذ شامل کریں')+'" id="extra">'+option([['',T('Add to personal notes…','ذاتی فہرست میں شامل کریں'),T('Add to personal notes…','ذاتی فہرست میں شامل کریں')],...extras.map((v,i)=>[i,...v]).filter(r=>!c.extra.includes(r[0]))],'')+'</select>':'')+'</section>'
 const tracker='<section class="panel flow"><div class="line"><h3>'+T('My progress','میری پیش رفت')+'</h3>'+badge(c)+'</div><p class="muted">'+personal()+'</p><div class="actions">'+
 ((st===1&&s.type!=='check')?B('submit',T('Mark submitted','درخواست جمع ہو گئی')):'')+
 ((st===2||st===1||s.id==='birth'&&st===0)?B('finish',T('Mark complete','مکمل کریں')):'')+
 (locked?B('reopen',T('Reopen case','دوبارہ کھولیں')):'')+
 (c.key?B('delete',T('Delete case','کیس حذف کریں'),'txt danger'):'')+'</div></section>'
 return B(c.key?'cases':'browse',I('back')+(c.key?T('My cases','میرے کیس'):T('All services','تمام خدمات')),'crumb txt')+'<div class="line title"><div><h1>'+label(s)+'</h1><p class="lead">'+(c.key?fmt(c.key)+' · ':'')+T(...(literal[s.id]||names[s.region]))+'</p></div>'+(!locked?save():badge(c))+'</div><div class="cols"><div class="flow">'+form+
 (tasks?'<section class="panel"><div class="line"><h2>'+type(s)+'</h2><strong class="strong">'+count(c)+'</strong></div>'+progress(c)+tasks+'<div class="gap actions">'+(!locked?save():'')+(s.type!=='plan'?src(s.sources[0],T('Open official service','سرکاری سروس کھولیں')):'')+'</div></section>':'')+
 (special[s.id]?hint(T(...special[s.id])):'')+tracker+'</div><div class="side flow">'+offices(p)+(s.type==='plan'?notes:'')+'</div></div>'
}

function lists(){
 const history=tab==='history'
 let content=history?events.map(e=>{
  const c=cases.find(v=>v.key===e.key)
  return '<div class="line history"><div><small>'+stamp(e.t)+' · '+fmt(e.key)+'</small><strong>'+T(...logs[e.kind])+'</strong>'+label(S[c.id])+'</div>'+B('resume:'+c.key,T('View case','کیس دیکھیں')+I('arrow'))+'</div>'
 }).join(''):cases.filter(c=>view==='all'||current(c)===+view).map(c=>{
  const s=S[c.id]
  return '<section class="panel filed">'+B('resume:'+c.key,picture(s)+'<span class="tileText"><span class="tileMeta">'+fmt(c.key)+'</span><strong>'+label(s)+'</strong><span class="tileLink">'+T('View case','کیس دیکھیں')+'<span class="arrow">'+I('arrow')+'</span></span></span>','opener')+'<div class="savedInfo"><div class="line"><small>'+(plan(c).rows.length?count(c):stamp(c.time))+'</small>'+badge(c)+'</div>'+progress(c)+'</div></section>'
 }).join('')
 return '<div class="title story"><div><h1>'+(history?T('History','سرگرمیاں'):T('My cases','میرے کیس'))+'</h1><p class="lead">'+storageNote()+' '+personal()+'</p></div>'+picture({id:history?'history':'saved'})+'</div>'+
 (cases.length&&!history?B('clear',I('trash')+T('Clear this device','تمام کیس حذف کریں'),'btn danger'):'')+(history?'':'<div class="tabs">'+[['All','سب'],...status].map((v,i)=>{const k=i?String(i-1):'all';return B('view:'+k,T(...v),view===k?'active':'','aria-pressed="'+(view===k)+'"')}).join('')+'</div>')+
 (content?'<div class="'+(history?'panel':'tiles')+'">'+content+'</div>':'<div class="empty"><h3>'+(cases.length?T('No cases with this status','اس حالت میں کوئی کیس نہیں'):T('No saved cases yet','ابھی کوئی کیس محفوظ نہیں'))+'</h3><p>'+T('Open a guide and choose Save case to start tracking.','رہنمائی کھولیں اور کیس محفوظ کریں۔')+'</p>'+B('browse',T('Find a service','سروس تلاش کریں'),'btn main')+'</div>')
}
function dialog(){
 const words={
 clear:[T('Clear all saved cases?','تمام کیس حذف کریں؟'),T('This removes every saved checklist, personal note and history entry from this browser. You cannot undo this.','اس براؤزر کے تمام کیس، اضافی کاغذات اور سرگرمیاں حذف ہو جائیں گی۔')],
 save:[draft?.key?T('Save changes?','تبدیلی محفوظ کریں؟'):T('Save this case?','کیس محفوظ کریں؟'),T('Save your selections, notes and progress in My cases and History.','آپ کے جوابات، اضافی دستاویزات اور پیش رفت محفوظ ہوں گے۔')+' '+storageNote()],
 submit:[T('Have you submitted the application?','کیا درخواست جمع ہو گئی؟'),personal()],
 finish:[T('Is this task complete?','کام مکمل ہوا؟'),personal()],
 reopen:[T('Reopen this case?','کیس دوبارہ کھولیں؟'),T('Keep your checklist and return to editing.','فہرست محفوظ رہے گی اور تبدیل کی جا سکے گی۔')],
 delete:[T('Delete this case?','کیس حذف کریں؟'),T('This also removes its history. You cannot undo this.','کیس اور اس کی سرگرمیاں ہمیشہ کے لیے حذف ہوں گی۔')],
 discard:[T('Discard unsaved changes?','غیر محفوظ تبدیلیاں چھوڑ دیں؟'),T('Changes since your last save will be lost.','غیر محفوظ تبدیلیاں ضائع ہو جائیں گی۔')],
 privacy:[T('Privacy & storage','رازداری اور محفوظ معلومات'),storageNote()+' '+T('Delete a case to remove its history. This guide never asks for ID numbers or scans. Official sites open separately.','کیس حذف کرنے سے اس کی سرگرمیاں بھی ہٹ جائیں گی۔ یہاں شناختی نمبر یا اسکین نہیں مانگے جاتے۔ سرکاری ویب سائٹس الگ کھلتی ہیں۔')]
 }
 const [title,body]=words[modal],info=modal==='privacy'
 return '<section class="panel box" role="dialog" aria-labelledby="question"><h2 id="question">'+title+'</h2>'+(!info&&draft?'<div class="gap"><strong>'+label(S[draft.id])+'</strong> · '+(plan(draft).rows.length?count(draft):T('Office visit','دفتر کا دورہ'))+'</div>':'')+'<p>'+body+(['submit','finish','reopen'].includes(modal)?' '+storageNote():'')+'</p><div class="actions">'+(info?'':B('confirm',(modal==='delete'||modal==='clear')?T('Delete','حذف کریں'):T('Confirm','تصدیق کریں'),'btn main'))+B('cancel',info?T('Close','بند کریں'):T('Cancel','واپس'))+'</div></section>'
}
function draw(top=false,focus='',change=false){
 if(temp&&!msg)msg=caseWarning()
 root.dir=ur?'rtl':'ltr';root.lang=ur?'ur':'en'
 root.className=first?'enter':change?'languageChange':top?'arrival':''
 root.innerHTML=(first?intro():change?switcher():'')+(modal?'':header())+'<div class="wrap body">'+(msg?'<p role="status" class="hint notice">'+h(msg)+'</p>':'')+(modal?dialog():draft?detail():tab==='browse'?home():lists())+'</div>'+(modal?'':footer())
 first=false
 if(top)root.scrollIntoView?.({block:'start'})
 if(focus)$(focus)?.focus({preventScroll:true})
}
function choose(k,val){
 const old=plan(draft),a={...old.a,[k]:val}
 if(k==='age'){delete a.id;delete a.reg;delete a.job}
 if(k==='id')delete a.reg
 const list=db.plans[draft.id],opts=list.filter(p=>p.a[k]===val)
 const p=opts.find(o=>Object.keys(o.a).every(x=>a[x]===undefined||a[x]===o.a[x]))||opts[0]
 if(p)adjust(list.indexOf(p))
}
function adjust(n){
 if(n<0||n===draft.n)return
 draft.n=n;dirty=true
 draft.done=draft.done.filter(x=>plan(draft).rows.some(r=>r.join('.')===x))
}
function act(action){
 if(typeof action!=='string')return
 const [k,v]=action.split(':')
 msg=''
 if(modal){
  if(k==='cancel'){modal='';after='';draw(true);return}
  if(k!=='confirm'||modal==='privacy')return
  const mode=modal;modal=''
  if(mode==='discard'){dirty=false;let next=after;after='';act(next);return}
  if(mode==='clear'){
   cases=[];events=[];seq=0;tab='cases';view='all';msg=T('All saved cases cleared.','تمام کیس حذف ہو گئے۔')
   persist(true)
  }else if(mode==='delete'){
   cases=cases.filter(c=>c.key!==draft.key);events=events.filter(e=>e.key!==draft.key);draft=null;dirty=false;view='all';tab='cases';msg=T('Case deleted','کیس حذف ہوا');persist()
  }else{
   const before=draft.stage
   if(mode!=='save')draft.stage=mode==='submit'?2:mode==='finish'?3:0
   commit(mode==='save'?draft.key?1:0:mode==='reopen'?4:draft.stage)
   if(draft&&!draft.key)draft.stage=before
  }
  draw(true);return
 }

 if(k==='privacy'||k==='clear'&&!draft&&cases.length){modal=k;draw(true,'[data-act="cancel"]');return}
 if(['cases','browse','history','open','resume'].includes(k)){
  if(dirty){after=action;modal='discard';draw(true,'[data-act="cancel"]');return}
  if(k==='open'){
   if(!Object.hasOwn(S,v))return
   draft={key:0,id:v,n:0,stage:0,time:now(),done:[],extra:[]};tab='browse'
  }else if(k==='resume'){
   const c=cases.find(c=>c.key===+v);if(!c)return
   draft=copy(c);tab='cases'
  }else{draft=null;tab=k;view='all'}
  draw(true);return
 }
 if(draft){
  const st=current(draft)
  if(k==='save'&&st<2||k==='submit'&&st===1&&S[draft.id].type!=='check'||k==='finish'&&(st===1||st===2||st===0&&draft.id==='birth')||k==='delete'&&draft.key||k==='reopen'&&st>=2){
   modal=k;draw(true,'[data-act="cancel"]');return
  }
  if(st>=2)return
  if(k==='missing'&&draft.id==='passport')adjust(db.plans.passport.findIndex(p=>p.a.age===(plan(draft).a.age==='young'?'young':'teen')&&p.a.id==='none'&&p.a.reg==='copy'&&p.a.dual===plan(draft).a.dual))
  if(k==='remove'&&draft.extra.includes(+v)){draft.extra=draft.extra.filter(x=>x!==+v);dirty=true}
  draw();return
 }
 if(k==='slide'&&Number.isInteger(+v)&&highlights[+v]){const dir=+v<slide?'prev':'next';slide=+v;$('#lead').innerHTML=poster(dir);$('#lead [data-act="slide:'+slide+'"]')?.focus({preventScroll:true});return}
 if(k==='next'||k==='prev'){slide=(slide+highlights.length+(k==='next'?1:-1))%highlights.length;$('#lead').innerHTML=poster(k);$('#lead [data-act="'+k+'"]')?.focus({preventScroll:true});return}
 if(k==='view'){view=v;draw();return}
 if(k==='cat'&&Number.isInteger(+v)&&(+v===-1||cats[+v])){category=+v;limit=15}
 if(k==='reset'){category=-1;area='all';query='';limit=15}
 if(k==='more')limit=db.records.length
 draw()
 if(k==='cat')$('#catalog')?.scrollIntoView?.({block:'start'})
}
root.addEventListener('click',e=>{const b=e.target.closest('button[data-act]');if(b&&!b.disabled)act(b.dataset.act)})
root.addEventListener('keydown',e=>{if(modal&&e.key==='Escape')act('cancel')})
root.addEventListener('submit',e=>{e.preventDefault();if(!draft&&!modal&&tab==='browse'){const r=results();if(r.length===1)act('open:'+r[0].id);else $('#catalog')?.scrollIntoView?.({block:'start'})}})
root.addEventListener('input',e=>{
 if(e.target.id!=='q'||modal||draft)return
 query=e.target.value.slice(0,64);limit=15
 $('#lead').innerHTML=!query&&category===-1&&area==='all'?poster():''
 $('#catalog').innerHTML=tiles()
})
root.addEventListener('change',e=>{
 if(modal)return
 const t=e.target,v=t.value,k=t.dataset.field
 msg=''
 if(t.id==='area'&&!draft&&(v==='all'||Object.hasOwn(names,v))){area=v;limit=15;draw(false,'#area');return}
 if(!draft||draft.stage>1)return
 const p=plan(draft)
 if(k&&p.qs.some(n=>db.questions[n][0]===k&&db.questions[n][3].some(a=>a[0]===v)))choose(k,v)
 else if(t.dataset.row!==undefined&&Number.isInteger(+t.dataset.row)&&p.rows[+t.dataset.row]){
  const x=p.rows[+t.dataset.row].join('.')
  draft.done=draft.done.filter(y=>y!==x);if(t.checked)draft.done.push(x);dirty=true
 }else if(t.id==='extra'&&v!==''&&Number.isInteger(+v)&&extras[+v]&&!draft.extra.includes(+v)){draft.extra.push(+v);dirty=true}
 else return
 draw(false,k?'#ans-'+k:t.id==='extra'?'#extra':'#step-'+Number(t.dataset.row))
})
if(initial&&Object.hasOwn(S,initial))act('open:'+initial);else if(['cases','history'].includes(initial))act(initial);else draw()
const pending=()=>dirty
pending.stale=()=>!temp&&localStorage.getItem(key)!==caseBaseline
return pending
}
