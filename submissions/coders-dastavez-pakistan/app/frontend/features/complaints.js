const toolPhases=['Filed','Follow-up','Resolved']
const toolPhaseUr={Filed:'درج ہو چکی ہے','Follow-up':'پیروی جاری ہے',Resolved:'حل ہو گئی'}
const toolToday=()=>{
  const date=new Date()
  return new Date(date.getTime()-date.getTimezoneOffset()*60000).toISOString().slice(0,10)
}
function toolValidDay(day){
  return typeof day==='string'&&/^[1-9]\d{3}-\d{2}-\d{2}$/.test(day)&&day<=toolToday()&&Number.isFinite(Date.parse(day))&&new Date(day).toISOString().slice(0,10)===day
}
function toolTickets(input=state.tools){
  const t=input?.tickets
  if(!Array.isArray(t))return []
  return t.slice(0,100)
    .filter(v=>v&&typeof v==='object'&&toolIssues.some(a=>a[0]===v.slug)&&typeof v.area==='string'&&Object.hasOwn(toolAreas,v.area)&&toolPhases.includes(v.stage)&&toolValidDay(v.day))
    .map(({slug,area,day,stage})=>({slug,area,day,stage}))
}
function toolComplaintIndex(){
  return heading(T('Get support','مدد حاصل کریں'),T('File a complaint','شکایت درج کریں'),T('Choose an issue to find the reporting channel and prepare a letter. Submit directly to the authority.','متعلقہ دفتر تلاش کرنے اور درخواست تیار کرنے کے لیے مسئلہ چنیں۔ شکایت خود متعلقہ ادارے کو بھیجیں۔'))+
    link('/complaints/track',T('My tracker →','میری شکایات ←'),'primary')+
    grid(toolIssues.map(toolIssueText).map(([slug,title,desk])=>'<div class="paper"><h3>'+esc(title)+'</h3><p>'+esc(desk)+'</p>'+link('/complaints/'+slug,T('Prepare complaint →','شکایت تیار کریں ←'))+'</div>').join(''))
}
const toolExternal=(domain,title)=>ext(domain,title)+' <bdi dir="ltr">'+esc(domain)+'</bdi>'
function toolComplaintPage(item){
  const [slug,title,desk,host,next,site,proof]=toolIssueText(item)
  const location='<label>'+T('Location','علاقہ')+' <select required name="area"><option value="">'+T('Choose a region','علاقہ چنیں')+'</option>'+toolAreasOptions()+'</select></label>'
  const firstLinks=[toolExternal(host,T('Reporting information','شکایت کا طریقہ')),link('/helplines',T('Helplines','ہیلپ لائنیں'))]
  if(slug==='gas')firstLinks.push(toolExternal('ssgc.com.pk',T('Southern distributor','سوئی سدرن')))
  if(slug==='police')firstLinks.push(link(G[74].path,T('Punjab police complaints','پنجاب پولیس کو شکایت')))
  if(slug==='overpricing')firstLinks.push(link(G[145].path,T('Karachi price complaints','کراچی میں زائد قیمت کی شکایت')))
  const compose='<form method="post" data-utility="letter" autocomplete="off" data-issue="'+esc(slug)+'">'+location+
    '<p><label>'+T('What happened?','کیا ہوا؟')+'<br><textarea dir="auto" spellcheck="false" rows="4" maxlength="1200" required name="story" placeholder="'+T('Include dates. Leave out private details.','تاریخیں لکھیں۔ نجی معلومات شامل نہ کریں۔')+'"></textarea></label></p>'+
    '<p><label>'+T('What would resolve this?','آپ کیا حل چاہتے ہیں؟')+'<br><input name="goal" dir="auto" spellcheck="false" required maxlength="300"></label></p>'+
    '<button class="primary">'+T('Prepare letter','درخواست تیار کریں')+'</button><p role="status" id="tool-letter-error"></p></form>'+
    '<div hidden id="tool-output"><p><label>'+T('Review and copy your letter','اپنی درخواست پڑھیں اور نقل کریں')+'<br><textarea dir="auto" spellcheck="false" readonly rows="10" id="tool-letter"></textarea></label></p><button type="button" data-util="copy-letter" class="soft">'+T('Copy letter','درخواست نقل کریں')+'</button><p id="tool-copy-status" role="status"></p></div>'
  const tracking='<form method="post" data-utility="ticket" autocomplete="off" data-issue="'+esc(slug)+'">'+location+
    '<p><label>'+T('Filing date','اندراج کی تاریخ')+' <input required type="date" name="day" value="'+toolToday()+'" max="'+toolToday()+'"></label></p>'+
    '<label><input required type="checkbox" name="filed"> '+T('I have already filed this complaint with the provider.','میں نے متعلقہ ادارے کو شکایت بھیج دی ہے۔')+'</label><p><button class="soft">'+T('Add to my tracker','میری شکایات میں شامل کریں')+'</button></p><p role="status" id="tool-ticket-error"></p></form>'
  const caution=T('External links open third-party websites. Check the address and the agency’s jurisdiction before sharing personal information. Some links lead to general guidance.','بیرونی روابط دوسری ویب سائٹس کھولتے ہیں۔ ذاتی معلومات دینے سے پہلے ویب پتے اور متعلقہ ادارے کے دائرۂ اختیار کی تصدیق کریں۔ کچھ روابط صرف رہنمائی دیتے ہیں۔')
  return link('/complaints',T('← All complaints','تمام شکایات →'))+heading(T('Complaint guide','شکایت کا طریقہ'),title,T('Your letter stays on this screen. Keep photos, IDs and original records private.','درخواست صرف اس صفحے پر رہتی ہے۔ تصاویر، شناختی معلومات اور اصل ریکارڈ نجی رکھیں۔'))+
    section(T('1. Find the right channel','۱۔ متعلقہ ادارہ تلاش کریں'),'<p>'+esc(desk)+'</p><p>'+T('Gather before filing · ','شکایت سے پہلے جمع کریں · ')+esc(proof)+'</p><p>'+caution+'</p><div class="actions">'+firstLinks.join('')+'</div>')+
    section(T('2. Prepare a letter','۲۔ درخواست تیار کریں'),compose)+
    section(T('3. Submit directly and keep a receipt','۳۔ شکایت خود درج کریں اور رسید سنبھالیں'),'<p>'+toolExternal(host,T('Open provider guidance','ادارے کی ہدایات دیکھیں'))+'</p><p>'+T('Keep the official reference number separately. This tracker saves only topic, region, date and manual status in your browser.','سرکاری حوالہ نمبر الگ رکھیں۔ اس براؤزر میں صرف موضوع، علاقہ، تاریخ اور آپ کی درج کردہ صورت حال محفوظ ہوتی ہے۔')+'</p>'+tracking)+
    section(T('4. Follow up','۴۔ پیروی کریں'),'<p>'+T('Check the response window on your receipt and confirm the next office has jurisdiction.','رسید پر جواب کی مدت دیکھیں اور تصدیق کریں کہ اگلا دفتر اس معاملے کی سماعت کر سکتا ہے۔')+'</p><div class="actions">'+toolExternal(site,next)+link('/complaints/track',T('My tracker','میری شکایات'))+'</div>')
}
function toolComplaintTracker(){
  const entries=toolTickets().map((t,i)=>{
    const item=toolIssueText(toolIssues.find(a=>a[0]===t.slug))
    const days=Math.floor((Date.parse(toolToday())-Date.parse(t.day))/86400000)
    const action=t.stage==='Filed'?T('Mark follow-up','پیروی درج کریں'):t.stage==='Follow-up'?T('Mark resolved','حل شدہ قرار دیں'):T('Reopen','دوبارہ کھولیں')
    return section(item[1]+' · '+toolAreaName(t.area),
      '<p>'+esc(T(t.stage,toolPhaseUr[t.stage]))+' · '+T('Filed ','اندراج ' )+'<bdi dir="ltr">'+esc(t.day)+'</bdi> · '+days+T(' days ago',' دن پہلے')+'</p><div class="actions">'+link('/complaints/'+t.slug,T('Follow-up details','پیروی کی تفصیل'))+
      '<button type="button" class="soft" data-util="advance" data-index="'+i+'">'+action+'</button>'+
      '<button type="button" class="quiet" data-util="delete" data-index="'+i+'">'+T('Delete','حذف کریں')+'</button></div>')
  })
  return heading(T('My activity','میری سرگرمی'),T('Complaint tracker','شکایات کی پیروی'),T('Local entries only. Contact the provider to check the official status.','یہ آپ کا ذاتی ریکارڈ ہے۔ اصل صورت حال جاننے کے لیے متعلقہ ادارے سے رابطہ کریں۔'))+
    link('/complaints',T('Choose an issue','مسئلہ چنیں'),'primary')+(entries.join('')||'<p>'+T('After filing, record the date from the corresponding complaint guide.','شکایت بھیجنے کے بعد متعلقہ شکایت کے صفحے پر تاریخ درج کریں۔')+'</p>')
}
function toolMakeLetter(issue,values){
  const [slug,title,desk]=toolIssueText(issue)
  const {area}=values,story=toolField(values.story,1200),goal=toolField(values.goal,300)
  if(!story||!goal||typeof area!=='string'||!Object.hasOwn(toolAreas,area))return ''
  return [T('To ','بخدمت ')+desk,T('Subject — ','موضوع — ')+title+T(', ','، ')+toolAreaName(area),'',story,'',T('Requested outcome — ','مطلوبہ کارروائی — ')+goal,T('Please acknowledge receipt and provide a tracking reference.','براہ کرم وصولی کی تصدیق کریں اور شکایت کا حوالہ نمبر فراہم کریں۔')].join('\n')
}
root.addEventListener('input',e=>{
  if(e.target.form?.dataset.utility!=='letter')return
  root.querySelector('#tool-output').hidden=true
  root.querySelector('#tool-letter').value=''
  root.querySelector('#tool-copy-status').textContent=''
  root.querySelector('#tool-letter-error').textContent=''
})
root.addEventListener('submit',e=>{
  const form=e.target
  const task=form.dataset.utility
  if(!['letter','ticket'].includes(task))return
  e.preventDefault()
  const issue=toolIssues.find(a=>a[0]===form.dataset.issue)
  const v=Object.fromEntries(new FormData(form))
  if(!issue||typeof v.area!=='string'||!Object.hasOwn(toolAreas,v.area))return
  if(task==='letter'){
    const output=root.querySelector('#tool-letter')
    output.value=toolMakeLetter(issue,v)
    if(!output.value){
      root.querySelector('#tool-letter-error').textContent=T('Describe the issue and requested outcome.','مسئلہ اور مطلوبہ حل بیان کریں۔')
      return
    }
    root.querySelector('#tool-output').hidden=false
    root.querySelector('[data-utility="ticket"] select').value=v.area
    output.focus()
    return
  }
  const msg=root.querySelector('#tool-ticket-error')
  if(v.filed!=='on'||!toolValidDay(v.day)){
    msg.textContent=T('Confirm that you filed and enter a valid filing date.','شکایت بھیجنے کی تصدیق کریں اور درست تاریخ درج کریں۔')
    return
  }
  const stored=toolTickets()
  if(stored.length>=100){msg.textContent=T('The tracker is full. Remove an old entry before adding another.','فہرست بھر چکی ہے۔ پہلے پرانا اندراج حذف کریں۔');return}
  state.tools.tickets=[{slug:issue[0],area:v.area,day:v.day,stage:'Filed'},...stored]
  save()
  go('/complaints/track')
})
root.addEventListener('click',async e=>{
  const el=e.target.closest('button[data-util]')
  if(!el)return
  const op=el.dataset.util
  if(op==='copy-letter'){
    const output=root.querySelector('#tool-letter'),msg=root.querySelector('#tool-copy-status')
    if(!output?.value||!msg)return
    try{await navigator.clipboard.writeText(output.value);msg.textContent=T('Copied.','نقل ہو گئی۔')}
    catch{output.select();msg.textContent=T('Use the Copy command for the selected text.','منتخب عبارت کو نقل کرنے کا اختیار استعمال کریں۔')}
    return
  }
  if(!['advance','delete'].includes(op)||!/^\d{1,2}$/.test(el.dataset.index))return
  const index=Number(el.dataset.index),tickets=toolTickets(),ticket=tickets[index]
  if(!ticket)return
  if(op==='delete'){
    if(!window.confirm(T('Remove this local entry?','کیا یہ مقامی اندراج حذف کریں؟')))return
    tickets.splice(index,1)
  }else ticket.stage=toolPhases[(toolPhases.indexOf(ticket.stage)+1)%toolPhases.length]
  state.tools.tickets=tickets
  save()
  render()
})

