function toolCompleted(slug,ids,input=state.tools){
  const prior=input?.plans?.[slug]
  return ids.filter(n=>Array.isArray(prior)&&prior.includes(n))
}
function toolPlanIndex(legal){
  const intro=legal
    ? heading(T('Life events','زندگی کے اہم مراحل'),T('Legal help','قانونی مدد'),T('Use these guides to organise records and find support. Consult a qualified lawyer for case-specific rights and deadlines.','ان ہدایات سے کاغذات ترتیب دیں اور مدد تلاش کریں۔ اپنے حقوق اور قانونی مدت کے لیے مستند وکیل سے مشورہ کریں۔'))
    : heading(T('Life events','زندگی کے اہم مراحل'),T('Plan the next steps','اگلے مراحل کی منصوبہ بندی'),T('Choose a situation to organise several related services. Only use guides relevant to your location and circumstances.','متعلقہ خدمات کو اکٹھا دیکھنے کے لیے اپنی صورت حال چنیں۔ اپنے علاقے اور حالات کے مطابق ہدایات پر عمل کریں۔'))
  const cards=toolPlans.slice(legal?10:0).map(toolPlanText).map(([slug,title,tip,ids])=>{
    const count=toolCompleted(slug,ids).length
    const text=count?T(count+' of '+ids.length+' complete',ids.length+' میں سے '+count+' مکمل'):T('View '+ids.length+' guides',ids.length+' خدمات دیکھیں')
    return '<div class="paper"><h3>'+esc(title)+'</h3><p>'+esc(tip)+'</p>'+link('/plan/'+slug,esc(text)+T(' →',' ←'))+'</div>'
  })
  const support=section(T('Further help','مزید مدد'),'<div class="actions">'+link('/helplines',T('Helplines','ہیلپ لائنیں'))+link('/complaints',T('Complaint channels','شکایت کے ذرائع'))+ext('mohr.gov.pk',T('Ministry of Human Rights','وزارت انسانی حقوق'))+'</div>')
  return intro+grid(cards.join(''))+(legal?support:'')
}
const toolProgress=(n,total)=>T(n+' / '+total+' complete',total+' میں سے '+n+' مکمل')
function toolPlanPage(item){
  const [slug,title,tip,ids]=toolPlanText(item)
  const done=toolCompleted(slug,ids)
  const rows=ids.map((id,index)=>{
    const g=G[id]
    return '<div class="row"><label><input type="checkbox" data-tool-plan="'+esc(slug)+'" value="'+id+'" '+(done.includes(id)?'checked':'')+'> '+(index+1)+'. '+esc(label(g))+' · '+esc(toolAreaName(g.area))+'</label>'+link(g.path,T('Open guide →','ہدایات دیکھیں ←'))+'</div>'
  }).join('')
  return link('/plan',T('← All life plans','تمام منصوبے →'))+heading(T('Life plan','زندگی کا اہم مرحلہ'),title,tip)+section(T('Your sequence','کام کی ترتیب'),
    '<p>'+T('Mark the items you have handled. For different provinces or alternative routes, choose only what applies.','مکمل کاموں پر نشان لگائیں۔ مختلف صوبوں یا متبادل طریقوں میں صرف وہی چنیں جو آپ کے لیے ضروری ہیں۔')+'</p><strong id="tool-progress" aria-live="polite">'+toolProgress(done.length,ids.length)+'</strong>'+rows)+
    '<div class="actions">'+link('/helplines',T('Helplines','ہیلپ لائنیں'))+link('/legal',T('Legal help','قانونی مدد'))+link('/complaints',T('File a complaint','شکایت درج کریں'))+'</div>'
}
root.addEventListener('change',e=>{
  const el=e.target
  if(!el.dataset.toolPlan)return
  const item=toolPlans.find(t=>t[0]===el.dataset.toolPlan)
  if(!item||!item[3].some(id=>String(id)===el.value))return
  const [slug,,,ids]=item
  const done=toolCompleted(slug,ids).filter(n=>n!==Number(el.value))
  if(el.checked)done.push(Number(el.value))
  state.tools.plans={...state.tools.plans,[slug]:done}
  save()
  const progress=root.querySelector('#tool-progress')
  if(progress)progress.textContent=toolProgress(done.length,ids.length)
})

