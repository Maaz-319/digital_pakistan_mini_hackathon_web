export function compile(input){
 const data=JSON.parse(JSON.stringify(input)), records=data.services, ids=["passport","crc","birth","cnic","marriage","domicile","police","learner","vehicle","renewid","reprint","frc","juvenile","nicop","renewpass","lostpass","sms","apostille","fir","loss","tenants","jobpolice","complaint","kpfir","regcar","mtmis","sindhcar","kpcar","plate","token","challan","license","atl","ntn","returntax","psid","receipt","property","fard","verifyfard","degree","board","equiv","campus","aid","jobs","electric","telecom","phone","voter","newvote","doctor","student"]
 const hosts=["dgip.gov.pk","www.nadra.gov.pk","lgcd.punjab.gov.pk","sheikhupura.punjab.gov.pk","ictadministration.gov.pk","lahorepolice.punjab.gov.pk","www.punjabpolice.gov.pk","dlims.punjab.gov.pk","dastak.punjab.gov.pk","excise.punjab.gov.pk","pitb.gov.pk","www.dgip.gov.pk","punjabpolice.gov.pk","www.kppolice.gov.pk","excise.gos.pk","www.kpexcise.gov.pk","iris.fbr.gov.pk","fbr.gov.pk","www.fbr.gov.pk","www.hec.gov.pk","ibcc.edu.pk","attestation.mofa.gov.pk","ecp.gov.pk","bill.pitc.com.pk","www.punjab-zameen.gov.pk","onlinefard.punjab-zameen.gov.pk","www.pmdc.pk","www.njp.gov.pk","complaint.pta.gov.pk"]
 const check=ok=>{if(!ok)throw Error('Invalid release data')}
 const count=n=>n===null||Number.isSafeInteger(n)&&n>=0&&n<1000000
 const text=(v,max=300)=>typeof v==='string'&&v.trim().length>0&&v.length<=max
 check(data.currency==='PKR'&&text(data.version,64)&&/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(data.checkedOn))
 check(Array.isArray(records)&&data.sources&&typeof data.sources==='object'&&!Array.isArray(data.sources))
 check(Object.keys(data.sources).every(k=>/^[A-Za-z][A-Za-z0-9_]{0,63}$/.test(k)))
 check(records.length===ids.length&&new Set(ids).size===ids.length&&ids.every((k,i)=>records[i].id===k))
 for(const url of Object.values(data.sources)){
   check(text(url,2048))
   const m=/^https:\/\/([a-z.-]+)\/[A-Za-z0-9._%/#?=-]*$/.exec(url)
   check(m&&hosts.includes(m[1])&&!url.includes('..')&&(!url.includes('?')||url==='https://www.kppolice.gov.pk/detail.php?pid=45'||/\?action=(renew|new|reprint)$/.test(url)))
 }
 const conditions=['always','age_10_17','under_10','minor_standard','adult','adult_public_employee','dual_national','over_3_or_passport','already_registered','dual_address','lease','age_over_50','file_return_scheme']
 for(const s of records){
   check(Array.isArray(s.office)&&s.office.length===2&&Array.isArray(s.rules)&&s.rules.every(r=>Array.isArray(r)&&r.length===6))
   check(Array.isArray(s.sources)&&s.sources.every(k=>typeof k==='string'&&Object.hasOwn(data.sources,k)))
   check(['plan','check','guide'].includes(s.type)&&Array.isArray(s.aliases)&&[s.en,s.ur,...s.office,...s.aliases].every(v=>typeof v==='string'&&v.trim()&&v.length<=300))
   check(Number.isInteger(s.g)&&s.g>=0&&s.g<9&&s.rules.length>0&&s.rules.length<=30);check(s.sources.length&&s.sources.every(k=>Object.hasOwn(data.sources,k)))
   check(['PK','PK-IS','PK-PB','PK-KP','PK-SD'].includes(s.region)&&s.en&&s.ur&&s.office.length===2)
   const keys=new Set()
   for(const [key,when,en,ur,copies,src] of s.rules){
     check(typeof key==='string'&&/^[a-z][a-z0-9_]{0,30}$/.test(key)&&!keys.has(key)&&conditions.includes(when)&&text(en,600)&&text(ur,600)&&count(copies)&&s.sources.includes(src))
     keys.add(key)
   }
   const validFigure=(field,n)=>Array.isArray(field)&&field.length===n&&field[0]!==null&&count(field[0])&&s.sources.includes(field[n-1])
   check(s.fee===null||validFigure(s.fee,2))
   check(s.time===null||validFigure(s.time,3)&&['days','working_days_excluding_delivery','approx_working_days','working_days_after_application'].includes(s.time[1]))
 }
 const list=Object.fromEntries(records.map(s=>[s.id,s]))
 const options={},plans={}
 const q=(key,en,ur,...items)=>[key,en,ur,items]
 const yn=[['no','No','نہیں'],['yes','Yes','ہاں']]
 const reg=q('reg','Birth certificate','پیدائش کا سرٹیفکیٹ',['have','Have it','موجود ہے'],['copy','Registered, need copy','اندراج ہے، نقل چاہیے'],['ask','Unregistered / unsure','اندراج نہیں یا معلوم نہیں'])
 const alt=q('id','Child’s ID','بچے کی شناخت',['unknown','Choose ID','منتخب کریں'],['crc','Updated B-Form','نیا ب فارم'],['card','Juvenile Card','جووینائل کارڈ'],['none','Neither · get B-Form','دونوں نہیں، ب فارم بنوانا ہے'])
 const child=q('age','Applicant','درخواست گزار',['teen','10–17 years','۱۰ تا ۱۷ سال'],['young','Under 10','۱۰ سے کم'],['adult','18 or older','۱۸ یا زیادہ'])
 const dual=q('dual','Dual national','دوہری شہریت',...yn)
 const protocol=(id,a)=>{
   if(id==='passport'){
    if(!a.age)return child
    if(a.age==='adult'&&!a.job)return q('job','Public-sector employee','سرکاری ملازم',...yn)
    if(a.age!=='adult'&&!a.id)return a.age==='teen'?alt:q('id','Child’s ID','بچے کی شناخت',alt[3][0],['crc','B-Form','ب فارم'],['frc','FRC','ایف آر سی'],alt[3][3])
    if(a.id==='none'&&!a.reg)return reg
    if(!a.dual)return dual
   }
   if(id==='crc'&&!a.reg)return reg
   if(id==='birth'&&!a.reg)return q('reg','Birth registration','پیدائش کا اندراج',...reg[3].slice(1))
   if(id==='domicile'&&!a.dualAddress)return q('dualAddress','Two addresses on CNIC','شناختی کارڈ پر دو پتے',...yn)
   if(id==='domicile'&&!a.lease)return q('lease','Using a lease as proof','کرایہ نامہ بطور ثبوت',...yn)
   if(id==='learner'&&!a.older)return q('older','Older than 50','عمر ۵۰ سال سے زیادہ',...yn)
   if(id==='vehicle'&&!a.returned)return q('returned','File Return Scheme','فائل ریٹرن اسکیم',...yn)
 }
 const explore=(id,a,qs)=>{
   const question=protocol(id,a)
   if(question){
    for(const [k] of question[3])explore(id,{...a,[question[0]]:k},[...qs,question])
    return
   }
   const on=new Set(['always','over_3_or_passport','already_registered'])
   if(a.age==='adult')on.add('adult')
   else if(a.age){on.add('minor_standard');on.add(a.age==='teen'?'age_10_17':'under_10')}
   for(const [k,c] of Object.entries({dual:'dual_national',job:'adult_public_employee',older:'age_over_50',lease:'lease',dualAddress:'dual_address',returned:'file_return_scheme'}))if(a[k]==='yes')on.add(c)
   let route=[id]
   if(a.id==='none')route.unshift('crc')
   if((a.id==='none'||id==='crc')&&a.reg!=='have')route.unshift('birth')
   if(a.reg==='ask')route=['birth']
   check(new Set(route).size===route.length)
   const rows=route.filter(k=>k!=='birth').flatMap(k=>list[k].rules.filter(r=>on.has(r[1])&&a.reg!=='ask').map(r=>[k,r[0]]))
   check(rows.length<=30)
   const amounts=route.map(k=>list[k].fee?.[0]??null)
   const nums=rows.map(([k,n])=>list[k].rules.find(r=>r[0]===n)[4])
   const sum=arr=>arr.reduce((x,v)=>x+(v??0),0)
   plans[id].push({a,qs:qs.map(item=>{const key=JSON.stringify(item);return options[key]??=(Object.keys(options).length+1)}),route,rows,fee:sum(amounts),unknown:amounts.includes(null),copies:sum(nums),more:nums.includes(null),hold:route.includes('birth')||a.id==='unknown'||a.id==='none'})
 }
 for(const k of ids){plans[k]=[];explore(k,{},[])}
 const questions=Object.fromEntries(Object.entries(options).map(([key,n])=>[n,JSON.parse(key)]))
 for(const s of records){delete s.branches;delete s.scope;delete s.refer;delete s.constraints}
 return {records,urls:data.sources,version:data.version,plans,questions,date:data.checkedOn}
}
