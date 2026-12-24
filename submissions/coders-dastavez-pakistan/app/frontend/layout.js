const nav=[['/services','Services','خدمات'],['/fee-check','Fee check','فیس کی جانچ'],['/visit','Visit planner','میرا دورہ'],['/plan','Life events','اہم مراحل'],['/schemes','Schemes','اسکیمیں'],['/checklists','Checklists','فہرستیں'],['/legal','Legal help','قانونی مدد'],['/complaints','Complaints','شکایات'],['/scam-check','Scam check','فراڈ کی جانچ'],['/places','Hospitals & universities','ہسپتال اور جامعات'],['/offices','Service offices','دفاتر'],['/helplines','Helplines','ہیلپ لائن'],['/directory','Official websites','سرکاری ویب سائٹس'],['/suggest','Suggest a service','تجویز'],['/appearance','Appearance & privacy','ترتیبات']]
function navMenu(items){
 return items.map(([p,e,u])=>link(p,esc(T(e,u))+(p==='/visit'&&state.trip.length?' ('+state.trip.length+')':''),'navitem '+(page===p?'active':''))).join('')
}
function appearance(){
 const setting=(k,title,opts)=>`<label>${esc(localName(title))}<select data-pref="${k}">${opts.map(v=>`<option value="${v}" ${state[k]===v?'selected':''}>${esc(localName(v))}</option>`).join('')}</select></label>`
 return heading(T('Preferences','ترتیبات'),T('Appearance & privacy','ظاہری انداز اور رازداری'))+`<div class="paper">${setting('theme','Theme',['system','light','dark'])}${setting('scale','Text size',['small','normal','large','largest'])}${setting('motion','Animations',['on','off'])}<p>${T('Sample · Prepare your documents','نمونہ · اپنی دستاویزات تیار کریں')}</p></div>`+section(T('Privacy','رازداری'),`<p>${T('Progress, drafts and cases are visible to anyone using this browser profile. Leave out identity numbers and private details. Links may open external sites.','یہ براؤزر استعمال کرنے والے دوسرے لوگ بھی آپ کی پیش رفت، مسودے اور کیس دیکھ سکتے ہیں۔ شناختی نمبر اور نجی معلومات درج نہ کریں۔ روابط دوسری ویب سائٹس کھول سکتے ہیں۔')}</p>${btn('erase',T('Delete my local records','میرا محفوظ ڈیٹا حذف کریں'),'danger')}`)
}
const guideHere=()=>G.find(g=>g.path===page)
const screens={'/':home,'/visit':visitPage,'/services':catalog,'/appearance':appearance,'/saved':workspace}
function content(){
 if(Object.hasOwn(screens,page))return screens[page]()
 if(Object.hasOwn(directories,page))return directory()
 if(guideHere())return guide(guideHere())
 if(/^\/checklists(\/[\w-]+)?$/.test(page))return '<div id="dz"></div>'
 return toolsPage(page)||heading('404',T('Page unavailable','صفحہ دستیاب نہیں'))+link('/',T('Home','سرورق'))
}
let first=true
function render(transition=false){
 const book=page.startsWith('/checklists'),body=content()
 document.documentElement?.setAttribute('lang',state.lang)
 document.title=T('Dastavez Pakistan · Services and visit planner','دستاویز پاکستان · خدمات اور دورے کی منصوبہ بندی')
 root.dir=state.lang==='ur'?'rtl':'ltr';root.lang=state.lang
 for(const k of ['theme','scale','motion'])root.dataset[k]=state[k]
 root.innerHTML=`${(first||transition===true)&&state.motion==='on'?`<div aria-hidden="true" class="splash ${first?'':'brief'}">${mark}<b>${T('Dastavez','دستاویز')}</b></div>`:''}
 <header class="mast"><div>${link('/',mark+'<strong>'+T('Dastavez','دستاویز')+'<small>'+T('PAKISTAN','پاکستان')+'</small></strong>','brand')}<nav>${navMenu(nav.slice(0,4))}</nav><div class="actions">${link('/saved',T('Saved','محفوظ'),'quiet')}${btn('lang',T('اردو','English'))}${btn('menu',menu?T('Close ×','بند کریں ×'):T('Menu ☰','مینو ☰'),'primary')}</div></div></header>
 ${menu?`<nav class="drawer">${navMenu(nav)}</nav>`:''}
 <main class="bodymain ${book?'wide':''}"><div role="status" id="notice">${esc(notice)}</div>${body}</main>
 <footer><div>${navMenu(nav.slice(4))}</div><p>${T('Independent guide · Confirm current requirements with the issuing office.','آزاد رہنمائی · موجودہ شرائط کی تصدیق متعلقہ دفتر سے کریں۔')}</p></footer>`
 first=false;dirty=null;notice=''
 if(book)dirty=start($('#dz'),data.checklists,true,page.split('/')[2],state.lang==='ur')
}
