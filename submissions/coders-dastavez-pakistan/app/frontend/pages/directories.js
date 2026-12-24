const directories={
 '/directory':[['Agency websites','اداروں کی ویب سائٹس'],['Find a department by name or domain. Confirm the address before entering personal details.','ادارے کا نام یا ویب پتہ تلاش کریں۔ ذاتی معلومات درج کرنے سے پہلے ویب پتے کی تصدیق کریں۔']],
 '/helplines':[['Helplines & emergency','ہیلپ لائن اور ہنگامی مدد'],['Choose your region. Only numbers backed by a listed source are shown.','اپنا علاقہ منتخب کریں۔ یہاں صرف وہ نمبر دکھائے گئے ہیں جن کے لیے ماخذ موجود ہے۔']],
 '/places':[['Hospitals & universities','ہسپتال اور جامعات'],['Check the campus, programme or treatment directly. Names and street addresses retain their published spelling.','کیمپس، پروگرام یا علاج کی براہِ راست تصدیق کریں۔ تلاش میں آسانی کے لیے اداروں کے اصل نام اور پتے برقرار رکھے گئے ہیں۔']],
 '/offices':[['Service offices','سرکاری دفاتر'],['Search by city or office. Confirm the service counter before travelling.','شہر یا دفتر تلاش کریں۔ سفر سے پہلے متعلقہ کاؤنٹر کی دستیابی معلوم کر لیں۔']]
}
function directory(){
 const controls=page==='/directory'?select('filter',data.directory.map(r=>r[0]),'All departments',filter):page==='/helplines'?select('filter',data.helplines.map(r=>r[0]),'All categories',filter)+select('area',data.helplines.map(r=>r[2]),'All regions',area):page==='/places'?select('filter',['Hospital','University'],'All facilities',filter)+select('area',Object.values(data.places).flat().map(r=>r[2]),'All types',area):''
 return heading(T('Directory','فہرست'),...directories[page].map(x=>T(...x)))+(page==='/places'?`<div class="actions">${ext('www.google.com',T('Search nearby','قریب تلاش کریں'),'/maps/search/?api=1&query='+encodeURIComponent((filter||'hospital')+' near me'))}${ext('www.hec.gov.pk',T('HEC campus list','ایچ ای سی کی کیمپس فہرست'),'/english/universities/Pages/DAIs/HEC-recognized-Campuses.aspx')}</div>`:page==='/helplines'?btn('emergency',T('Emergency numbers','ہنگامی نمبر'),'danger'):'')+search(controls)+`<div id="results">${directoryItems()}</div>`
}
function directoryItems(){
 if(page==='/directory')return paged(data.directory.filter(([c,d,n,u])=>(!filter||filter===c)&&matches(c,d,n,u,localName(c))),([c,d,n,u,ok])=>row(T(n,u),localName(c),ok?ext(d):T('Check with agency','ادارے سے تصدیق کریں')))
 if(page==='/helplines')return paged(data.helplines.filter(([c,n,a,t,u])=>(!filter||filter===c)&&(!area||area===a)&&matches(c,n,a,t,u,localName(a),localName(c))),([c,n,a,t,u,mode,src])=>row(T(n,u),[localName(a),localName(c)].join(' · '),`<a class="soft" href="${mode}:${t.replace(/\D/g,'')}">${mode==='sms'?T('SMS only','صرف پیغام'):T('Call','کال کریں')} <bdi dir="ltr">${esc(t)}</bdi></a>`+sourceLink(src,T('Source','ماخذ'))))
 if(page==='/offices')return paged(data.offices.filter(([n,a])=>matches(n,a)),([n,a,ids,confirmed])=>row(n,a,officeAction(n,a,confirmed)))
 const places=Object.entries(data.places).flatMap(([kind,r])=>filter&&filter!==kind?[]:r.map(x=>[...x,kind]))
 return paged(places.filter(([n,a,k])=>(!area||area===k)&&matches(n,a,k,localName(k))),([n,a,k,d,matchType,kind])=>{
  const suspended=matchType==='suspended'
  const msg=suspended?T('HEC lists admissions as stopped. Check with HEC before applying.','ایچ ای سی کی فہرست کے مطابق داخلے بند ہیں۔ درخواست سے پہلے ایچ ای سی سے تصدیق کریں۔'):kind==='University'?T('Confirm campus recognition with HEC','کیمپس کی منظوری ایچ ای سی سے معلوم کریں'):T('Confirm services before visiting','جانے سے پہلے سہولیات معلوم کریں')
  return row(n,[localName(kind),localName(k),a,msg].join(' · '),suspended?sourceLink(data.hec,T('HEC notice','ایچ ای سی کا نوٹس')):directions(n+' '+a)+' '+ext(d,T('Website','ویب سائٹ')))
 })
}
function officeAction(n,a,confirmed){
 return (confirmed?'':'<span>'+T('Confirm this address','پتے کی تصدیق کریں')+'</span>')+directions(n+' '+a)
}
