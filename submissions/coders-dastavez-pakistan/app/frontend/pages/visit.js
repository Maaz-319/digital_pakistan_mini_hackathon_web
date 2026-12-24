// Equal document names share a packing row, while each service retains its own progress.
function pack(ids){
 const docs=new Map(),order=[],missing=[]
 const prerequisites={0:[8],14:[0],3:[0],55:[56]}
 function visit(id){
  if(order.includes(id))return
  for(const before of prerequisites[id]||[]){
   if(ids.includes(before))visit(before)
   else missing.push([id,before])
  }
  order.push(id)
 }
 ids.forEach(visit)
 for(const id of order)G[id].docs.forEach((doc,i)=>{
  const key=doc.toLowerCase().replace(/\s+/g,' ').trim()
  if(!docs.has(key))docs.set(key,{doc,uses:[]})
  docs.get(key).uses.push([id,i])
 })
 const stops=data.offices.map(([name,address,services,confirmed])=>({name,address,confirmed,ids:order.filter(i=>services.includes(i))})).filter(o=>o.ids.length).sort((a,b)=>b.ids.length-a.ids.length)
 return {order,docs:[...docs.values()],missing,stops}
}
function visitPage(){
 const p=pack(state.trip)
 const done=p.docs.filter(d=>d.uses.every(([id,i])=>state.ticks[id]?.includes(i))).length
 const shared=p.docs.filter(d=>d.uses.length>1).length
 const headingHtml=heading(T('Visit Planner','دورے کی منصوبہ بندی'),T('One folder for your visit','ایک دورے کی مشترکہ فہرست'),T('Choose up to eight services. Check what to carry once, what comes first and where counters may overlap.','آٹھ تک خدمات منتخب کریں۔ مشترکہ کاغذات، کام کی ترتیب اور ایک ہی دفتر میں دستیاب خدمات دیکھیں۔'))
 const kits=`<div class="actions noprint">${btn('kit:0',T('Child passport','بچے کا پاسپورٹ'))}${btn('kit:1',T('First CNIC & family record','پہلا شناختی کارڈ اور خاندانی ریکارڈ'))}${btn('kit:2',T('Buying a car','گاڑی کی خریداری'))}${link('/services',T('Browse all services →','تمام خدمات دیکھیں ←'))}</div>`
 return headingHtml+`<form data-main="add" class="filters noprint"><select required name="id" aria-label="${T('Add a service','خدمت شامل کریں')}"><option value="">${T('Choose a service…','خدمت منتخب کریں…')}</option>${G.filter(g=>!state.trip.includes(g.id)).map(g=>`<option value="${g.id}">${esc(label(g))}</option>`).join('')}</select><button class="primary">${T('Add to visit','دورے میں شامل کریں')}</button></form>`+kits+
 (p.order.length?`<div class="stats"><div><strong>${p.order.length}</strong>${T(' services',' خدمات')}</div><div><strong>${done}/${p.docs.length}</strong>${T(' packed',' تیار')}</div><div><strong>${shared}</strong>${T(' shared items',' مشترکہ دستاویزات')}</div></div>`+
 section(T('01　Recommended order','۱۔ تجویز کردہ ترتیب'),p.order.map((id,k)=>row(`${k+1}. ${label(G[id])}`,translated(G[id]).agency,link(G[id].path,T('View steps','مراحل دیکھیں'))+btn('trip:'+id,T('Remove','ہٹائیں'),'quiet noprint'))).join('')+p.missing.map(([id,b])=>`<p>${esc(label(G[id]))} · ${T('First check whether you need','پہلے دیکھیں کہ کیا یہ درکار ہے')} ${link(G[b].path,esc(label(G[b])))} ${tripButton(b)}</p>`).join('')+T('<p>Skip records you already have. A document issued at one stop may be needed on a later day.</p>','<p>جو دستاویزات آپ کے پاس ہیں انہیں چھوڑ دیں۔ کسی ایک دفتر سے ملنے والی دستاویز بعد میں درکار ہو سکتی ہے۔</p>'))+
 section(T('02　Pack together','۲۔ ضروری کاغذات اکٹھے کریں'),p.docs.map(({doc,uses},k)=>`<label class="tick"><input type="checkbox" data-pack="${k}" ${uses.every(([id,i])=>state.ticks[id]?.includes(i))?'checked':''}><span><b>${esc(translated(G[uses[0][0]]).docs[uses[0][1]])}</b><small>${uses.map(([id])=>esc(label(G[id]))).join(' · ')}</small></span></label>`).join('')+T('<p>Shared rows combine identical checklist labels. Bring separate copies where required and check whose documents are needed.</p>','<p>ایک ہی نام والی دستاویز صرف ایک بار درج ہے۔ ضرورت کے مطابق الگ نقول رکھیں اور دیکھیں کہ کس فرد کے کاغذات درکار ہیں۔</p>'))+
 section(T('03　Find a shared stop','۳۔ مشترکہ دفتر تلاش کریں'),`<p>${T('Matches use saved listings. Call ahead to confirm each counter and required appointments. This list does not guarantee same-day service.','یہ فہرست محفوظ معلومات کے مطابق ہے۔ جانے سے پہلے کاؤنٹر اور وقت کی تصدیق کریں۔ ایک ہی دن میں تمام کام مکمل ہونے کی ضمانت نہیں۔')}</p>`+search('','Filter by city, e.g. Lahore')+`<div id="results">${visitStops(p)}</div>`)+
 `<div class="actions noprint">${btn('print',T('Print visit sheet / PDF','فہرست پرنٹ کریں یا پی ڈی ایف بنائیں'),'primary')}${btn('cleartrip',T('Clear visit','دورے کی فہرست صاف کریں'),'quiet')}</div>`:section(T('Try a ready-made visit','تیار فہرست آزمائیں'),T('<p>Select a journey above or add a service to begin. Progress is saved on this device.</p>','<p>اوپر دی گئی فہرست منتخب کریں یا کوئی خدمت شامل کریں۔ پیش رفت یہیں محفوظ رہے گی۔</p>')))
}
function visitStops(p){
 let a=p.stops.filter(o=>matches(o.name,o.address))
 const missing=p.order.filter(i=>!a.some(o=>o.ids.includes(i)))
 return (missing.length?T('<p>No local match for ','<p>اس علاقے میں ان خدمات کا دفتر نہیں ملا۔ ')+missing.map(n=>link(G[n].path,esc(label(G[n])))).join(', ')+T('. Check the provider directly.</p>','۔ متعلقہ ادارے سے تصدیق کریں۔</p>'):'')+
 paged(a,o=>row(o.name,o.address,`<span>${o.ids.map(i=>esc(label(G[i]))).join(' · ')}</span>`+officeAction(o.name,o.address,o.confirmed)))
}
