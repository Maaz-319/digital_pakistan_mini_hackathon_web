const banners=[
 [14,'Family travel','Your child’s first passport','بچے کا پہلا پاسپورٹ','Gather the birth record, B-Form and passport papers in one list.'],
 [3,'Identity','Your first identity card','پہلا شناختی کارڈ','Check what to bring and when a relative needs to come along.'],
 [55,'Vehicle transfer','Buying a used car','گاڑی کی خریداری','Check registration, tax and transfer steps before the handover.']]
function home(){
 const [id,tag,title,u,details]=banners[slide]
 return `<div class="hero"><div><small>${localName(tag)}　 /　 0${slide+1} — 03</small><h1>${T(title,u)}</h1><p>${T(details,['پیدائش کے اندراج، ب فارم اور پاسپورٹ کے کاغذات کی مشترکہ فہرست بنائیں۔','معلوم کریں کہ کیا ساتھ لانا ہے اور کسی رشتہ دار کا آنا کب ضروری ہے۔','گاڑی لینے سے پہلے رجسٹریشن، ٹیکس اور منتقلی کا طریقہ دیکھیں۔'][slide])}</p>${btn('kit:'+slide,T('Build my visit　→','میرا دورہ'),'ivory')}</div>${picture({id:artId(id)})}<div class="slides">${btn('prev','‹','circle')}${btn('next','›','circle')}</div></div>`+
 `<form data-main="search" class="filters"><input name="q" type="search" aria-label="${T('Service search','خدمات تلاش کریں')}" placeholder="${T('Search services · CNIC, passport, fard…','خدمات تلاش کریں، مثلاً شناختی کارڈ، پاسپورٹ، فرد…')}" maxlength="100"><button class="primary">${T('Search','تلاش')}</button></form>`+
 `<div class="quick">${link('/fee-check',T('Asked to pay extra? Check the fee','زیادہ رقم مانگی گئی؟ فیس جانچیں')+' ↗','primary')}${[['/visit','Plan a visit'],['/checklists','Personal checklists'],['/schemes/check','Match schemes'],['/scam-check','Check a message']].map(([p,s])=>link(p,localName(s)+' ↗','soft')).join('')}</div>`+
 `<div class="row"><h2>${T('Popular services','اہم خدمات')}</h2>${link('/services',T('All ','تمام ')+G.length+' →')}</div>`+grid([3,0,16,55,50,73,105,63,134].map(i=>guideCard(G[i])).join(''))+
 section(T('Explore by topic','موضوع کے لحاظ سے دیکھیں'),`<div class="actions">${[...new Set(G.map(g=>g.category))].map((c,i)=>btn('cat:'+i,esc(localName(c)))).join('')}</div>`)
}
function catalog(){
 return heading(T('Directory','فہرست'),T('Government services','سرکاری خدمات'),T('Choose a guide to see the steps, or add several services to a single visit.','مراحل دیکھنے کے لیے خدمت منتخب کریں یا ایک ہی دورے میں کئی خدمات شامل کریں۔'))+search(select('area',G.map(g=>g.area),'All areas',area)+select('filter',G.map(g=>g.category),'All topics',filter),'Find a service')+`<div id="results">${catalogItems()}</div>`
}
function catalogItems(){
 const terms={0:'b form bform bay form',3:'pehla shanakhti card new id',4:'renew expired',11:'nikah shadi',14:'bachay passport',25:'filer',50:'driving license',55:'gari car',63:'zameen',76:'8171 ehsaas',134:'bijli wapda',135:'sui gas'}
 return paged(G.filter(g=>(!area||area===g.area)&&(!filter||filter===g.category)&&matches(g.en,g.ur,g.category,g.agency,g.translation.agency,localName(g.category),g.path.replaceAll('-',' '),terms[g.id]||'')),guideCard,true)
}
function officeItems(g){
 return paged(data.offices.filter(([n,a,ids])=>ids.includes(g.id)&&matches(n,a)),([n,a,ids,confirmed])=>row(n,a,officeAction(n,a,confirmed)))
}
function guide(g){
 g=translated(g)
 const id=g.id,ticks=state.ticks[id]||[],w=wizard[id]
 const tasks=(arr,offset)=>arr.map((t,i)=>`<label class="tick"><input type="checkbox" data-tick="${id}:${i+offset}" ${ticks.includes(i+offset)?'checked':''}><span>${offset?`<b>${i+1}.</b> `:''}${esc(t)}</span></label>`).join('')
 return link('/services','← '+T('Services','خدمات'))+
 `<div class="hero"><div><small>${esc(localName(regions[g.area]||g.area))} / ${esc(localName(g.category))}</small><h1>${esc(label(g))}</h1><p>${esc(T(g.ur,g.translation.agency))}</p><div class="actions">${btn('pin:'+id,state.pins.includes(id)?T('★ Saved','★ محفوظ ہے'):T('☆ Save guide','☆ محفوظ کریں'),'ivory')}${btn('trip:'+id,state.trip.includes(id)?T('Remove from visit','دورے سے ہٹائیں'):T('＋ Add to visit','＋ دورے میں شامل کریں'),'glass')}</div></div>${picture({id:artId(id)})}</div>`+
 `<div class="columns"><div>`+section(T('Documents and details','ضروری دستاویزات'),`<div class="actions">${btn('copy:'+id,T('Copy list','فہرست نقل کریں'),'quiet')}<strong id="progress">${ticks.length} / ${g.steps.length+g.docs.length} ${T('ready','تیار')}</strong></div>`+tasks(g.docs,0))+
 section(T('Step by step','مرحلہ وار'),tasks(g.steps,g.docs.length)+`<div class="actions">${w?link('/checklists/'+w,T('Personal checklist','ذاتی فہرست'),'primary'):''}${btn('print',T('Print / PDF','پرنٹ یا پی ڈی ایف'))}${btn('uncheck:'+id,T('Reset','صاف کریں'),'quiet')}</div>`)+
 (data.offices.some(r=>r[2].includes(id))?section(T('Where to go','کہاں جائیں'),T('<p>Confirm counter availability before travelling.</p>','<p>جانے سے پہلے متعلقہ کاؤنٹر کی دستیابی کی تصدیق کریں۔</p>')+search('','Filter offices by city')+`<div id="results">${officeItems(g)}</div>`):'')+'</div><div>'+
 section(T('Who this is for','یہ خدمت کس کے لیے ہے؟'),`<p>${esc(g.who||g.en)}</p><p>${esc(g.agency)}</p>${g.hostConfirmed?ext(g.host,T('Visit ','ویب سائٹ ')+g.host):`<p>${T('Check directly with the agency.','براہ راست متعلقہ ادارے سے رابطہ کریں۔')}</p>`}`)+
 section(T('Cost and timing','فیس اور دورانیہ'),`<small>${T('Indicative amount','تخمینی رقم')}</small><h3>${esc(amount(g.fee))}${g.fee&&[50,105].includes(id)?(id===50?T(' per category',' فی قسم'):T(' per document',' فی دستاویز')):''}</h3><small>${T('Processing','کارروائی کا وقت')}</small><h3>${esc(g.time||T('Check current turnaround','متعلقہ دفتر سے دورانیہ معلوم کریں'))}</h3>${feeLink(g)}<p>${T('Rates vary by category. Confirm before payment.','فیس قسم کے لحاظ سے مختلف ہو سکتی ہے۔ ادائیگی سے پہلے تصدیق کریں۔')}</p>${g.reference?sourceLink(g.reference,T('Agency reference','ادارے کا حوالہ')):''} ${g.timeSource&&g.timeSource!==g.reference?sourceLink(g.timeSource,T('Time reference','دورانیے کا حوالہ')):''}`)+
 (g.procedure?section(T('Requirements','شرائط'),sourceLink(g.procedure,T('Check the official procedure','سرکاری طریقہ کار دیکھیں'))):'')+
 (g.schemeURL?section(T('Application window','درخواست کا دورانیہ'),'<p>'+schemeWindow(id)+'</p>'+sourceLink(g.schemeURL,T('Check the programme notice','اسکیم کا اعلان دیکھیں'))):'')+
 section(T('Related guides','متعلقہ خدمات'),G.filter(a=>a.category===g.category&&a.id!==id).slice(0,4).map(a=>`<p>${link(a.path,esc(label(a)))}</p>`).join('')+link('/complaints',T('Report a problem →','مسئلہ رپورٹ کریں ←')))+'</div></div>'
}
function workspace(){
 const tracked=G.filter(g=>state.ticks[g.id]?.length)
 return heading(T('My Dastavez','میری دستاویز'),T('Saved & tracking','محفوظ خدمات اور پیش رفت'),T('Progress is recorded on this device. Only the issuing office can confirm an application status.','پیش رفت اس ڈیوائس پر محفوظ ہوتی ہے۔ درخواست کی اصل صورتِ حال متعلقہ دفتر ہی بتا سکتا ہے۔'))+
 `<div class="actions">${link('/visit',T('My visit','میرا دورہ'),'primary')}${link('/checklists/cases',T('Checklist cases','میرے کیس'),'soft')}${link('/checklists/history',T('Case history','کیس کی تفصیل'),'soft')}${link('/complaints/track',T('Complaint tracker','شکایت کی پیش رفت'),'soft')}</div>`+
 section(T('Guide progress','خدمات کی پیش رفت'),tracked.map(g=>row(label(g),state.ticks[g.id].length+' / '+(g.steps.length+g.docs.length)+T(' complete',' مکمل'),link(g.path,T('Continue','جاری رکھیں')))).join('')||empty(T('Check items in a guide to start.','شروع کرنے کے لیے کسی رہنما فہرست میں مکمل کام پر نشان لگائیں۔')))+
 section(T('Saved guides','محفوظ خدمات'),state.pins.length?grid(state.pins.map(i=>guideCard(G[i])).join('')):link('/services',T('Browse services →','خدمات دیکھیں ←')))+
 section(T('Recently viewed','حال ہی میں دیکھی گئی خدمات'),state.history.map(id=>row(label(G[id]),localName(G[id].category),link(G[id].path,T('Open','کھولیں')))).join('')+btn('clearhistory',T('Clear history','ریکارڈ صاف کریں'),'quiet'))
}
function schemeWindow(id){
 const messages={
  62:['The referenced ballot has already taken place.','اس مرحلے کی قرعہ اندازی ہو چکی ہے۔'],
  87:['The high-power tractor round ended on 30 October 2026.','زیادہ طاقت والے ٹریکٹر کی اس اسکیم کا مرحلہ ۳۰ اکتوبر ۲۰۲۶ کو ختم ہوا۔'],
  91:['The provider lists online registration. Confirm whether intake is still open.','ادارے نے آن لائن رجسٹریشن کا طریقہ دیا ہے۔ موجودہ دستیابی کی تصدیق کریں۔'],
  115:['Published deadline for 2026–27 applications · 31 December 2026','سال ۲۰۲۶ تا ۲۰۲۷ کی درخواستوں کی شائع شدہ آخری تاریخ ۳۱ دسمبر ۲۰۲۶ ہے۔']
 }
 if([90,109,130,138].includes(id))return T('The cited round is closed. Check for a new notice.','اس مرحلے میں درخواستیں بند ہو چکی ہیں۔ نیا اعلان دیکھیں۔')
 return messages[id]?T(...messages[id]):T('Confirm application dates with the provider.','درخواستوں کی تاریخیں متعلقہ ادارے سے معلوم کریں۔')
}
