export function prepare(json,compile){
 const check=(v,k)=>{if(!v)throw Error('Invalid release field · '+k)}
 const host=s=>typeof s==='string'&&s.length<254&&/^(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,}$/i.test(s)&&!['kp.gov.pk','www.kp.gov.pk'].includes(s.toLowerCase())
 const reference=s=>{
  const u=new URL(s)
  check(u.protocol==='https:'&&host(u.hostname)&&!u.username&&!u.password&&!u.port&&!/[\u0000-\u001f]/.test(s),'evidence URL')
  return u.href
 }
 const text=s=>typeof s==='string'&&s.trim().length>0&&s.length<=1400&&!/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u202a-\u202e]/u.test(s)
 const ur=s=>text(s)&&/[\u0600-\u06ff]/u.test(s)
 const schemes=json('scheme-review')
 const eligibility=json('eligibility'), translations=json('urdu-guides'), titles=json('urdu-directory')
 const evidence=json('evidence'), review=json('crosschecks')
 const has=(v,key)=>v?.fields?.includes(key)===true
 const templates=json('checklists')
 for(const c of templates.services){
  const proof=review.checklists[c.id]
  if(c.fee&&c.fee[0]!==proof?.fee)c.fee=null
  if(c.time&&c.time[0]!==proof?.time)c.time=null
  if(c.time&&proof?.timeSource)c.time[2]=proof.timeSource
 }
 const checklists=compile(templates)
 const guides=json('guides').map((g,i)=>{
  const scheme=schemes[i]
  const loc=translations[i],info=eligibility[i],e=evidence.guides[i]
  check(g.id===i&&/^\/[\w-]+\/[\w-]+$/.test(g.path)&&host(g.host)&&text(g.agency)&&text(g.en)&&ur(g.ur)&&text(info.who)&&g.docs.length&&g.steps.length>=3,'guide '+i)
  check(ur(loc.agency)&&ur(loc.who)&&['docs','steps'].every(k=>g[k].every(text)&&g[k].length===loc[k].length&&loc[k].every(ur)),'translation '+i)
  const k=review.timings[i],timeSource=k?reference(templates.sources[k]||k):''
  const time=timeSource?info.time:'',fee=has(e,'fee')?g.fee:''
  check(!time||ur(loc.time),'time '+i)
  return {...g,schemeURL:scheme?reference(scheme.url):'',procedure:e?.procedure?reference(e.procedure.url):'',who:info.who,fee,time,timeSource,reference:e?.fields.length?reference(e.url):'',hostConfirmed:has(e,'host'),translation:{...loc,time:time?loc.time:''}}
 })
 check(guides.length===146&&translations.length===146&&new Set(guides.map(g=>g.path)).size===146,'guide count')
 const offices=json('offices').map(([n,a,ids],i)=>{
  check(text(n)&&text(a)&&ids.length&&ids.every(id=>Number.isInteger(id)&&guides[id]),'office '+i)
  return [n,a,ids,has(evidence.offices[i],'address')]
 })
 const directory=json('directory').map(([c,d,n],i)=>{
  const ok=!!review.directory[i]&&!review.inactiveDomains.includes(i)&&host(d)
  check(text(n)&&text(c)&&ur(titles.directory[i]),'directory '+i)
  if(ok)reference(review.directory[i])
  return [c,ok?d:'',n,titles.directory[i],ok]
 })
 const helplines=json('helplines').flatMap(([c,n,a,t],i)=>{
  const e=evidence.helplines[i]
  check([c,n,a].every(text)&&ur(titles.helplines[i])&&/^[0-9 -]{2,23}$/.test(t),'phone '+i)
  if(!has(e,'phone'))return []
  return [[c,n,a,t,titles.helplines[i],i===29?'sms':'tel',reference(e.url)]]
 })
 const places=json('places')
 for(const kind of ['University','Hospital']){
  places[kind]=places[kind].map(([n,a,k,d],i)=>{
   check(text(n)&&typeof a==='string'&&text(k)&&(!d||host(d)),'place '+kind+' '+i)
   const e=evidence[kind]?.[i]
   const suspended=kind==='University'&&i===review.suspended
   if(suspended)check(n==='Global Institute, Lahore','HEC warning')
   return [n,a,k,has(e,'host')&&host(d)?d:'',suspended?'suspended':'']
  })
 }
 check(titles.directory.length===directory.length&&titles.helplines.length===json('helplines').length,'title count')
 return {guides,checklists,offices,directory,helplines,places,hec:reference(review.hec)}
}
