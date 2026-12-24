// Results use stored guides. Answers are only used to order and filter the current view.
const toolTopicsUr={Education:'تعلیم',Housing:'رہائش',Business:'کاروبار',Farming:'زراعت',Health:'صحت','Family support':'خاندانی مدد'}
function toolSchemeResults({topic,region,age,bisp,q}={}){
  const words=toolField(q,100).toLowerCase().split(/\s+/)
  const relevant=toolSchemeIds.filter(id=>{
    const g=G[id]
    if(region&&g.area!=='federal'&&g.area!==region)return false
    if(topic&&(!Object.hasOwn(toolInterests,topic)||!toolInterests[topic].includes(id)))return false
    return words.every(w=>[g.en,g.ur,g.agency,g.host,g.path].join(' ').toLowerCase().includes(w))
  })
  function score(id){
    let rank=0
    if(bisp==='yes'&&[77,78,104,127].includes(id))rank+=2
    if(age==='minor'&&[104,81,83,78].includes(id))rank++
    if(age==='youth'&&[34,36,47,109,119,130].includes(id))rank++
    if(age==='adult'&&[84,88,94,99].includes(id))rank++
    return rank
  }
  if(!relevant.length)return '<p>'+T('No matches. Try all regions or a broader topic.','کوئی نتیجہ نہیں ملا۔ تمام علاقے یا کوئی اور موضوع چنیں۔')+'</p>'
  return '<p>'+relevant.length+T(' possible matches',' ممکنہ اسکیمیں')+'</p>'+grid(relevant.sort((a,b)=>score(b)-score(a)).map(id=>guideCard(G[id])).join(''))
}
function toolSchemePage(matcher){
  const topics=Object.keys(toolInterests).map(t=>'<option value="'+esc(t)+'">'+esc(T(t,toolTopicsUr[t]))+'</option>').join('')
  const filters='<label>'+T('Region','علاقہ')+' <select name="region"><option value="">'+T('All regions','تمام علاقے')+'</option>'+toolAreasOptions()+'</select></label>'+
    '<label>'+T('Support','مدد کی قسم')+' <select name="topic"><option value="">'+T('All topics','تمام موضوعات')+'</option>'+topics+'</select></label>'
  const profile='<label>'+T('Age','عمر')+' <select name="age"><option value="">'+T('Prefer not to say','بتانا نہیں چاہتا')+'</option><option value="minor">'+T('Under 18','۱۸ سال سے کم')+'</option><option value="youth">'+T('18–35','۱۸ سے ۳۵ سال')+'</option><option value="adult">'+T('36 or older','۳۶ سال یا اس سے زیادہ')+'</option></select></label>'+
    '<label>'+T('Registered with BISP?','کیا آپ بے نظیر انکم سپورٹ پروگرام میں رجسٹرڈ ہیں؟')+' <select name="bisp"><option value="">'+T('Unsure','معلوم نہیں')+'</option><option value="yes">'+T('Yes','ہاں')+'</option><option value="no">'+T('No','نہیں')+'</option></select></label>'
  return heading(T('Public support','سرکاری معاونت'),matcher?T('Which schemes fit?','کون سی اسکیمیں موزوں ہیں؟'):T('Government schemes','سرکاری اسکیمیں'),matcher?T('Topic and region filter results. Age and BISP registration adjust their order. Confirm eligibility with each provider.','موضوع اور علاقہ اسکیموں کی فہرست طے کرتے ہیں۔ عمر اور بے نظیر انکم سپورٹ پروگرام میں اندراج سے ترتیب بدلتی ہے۔ اہلیت کی تصدیق متعلقہ ادارے سے کریں۔'):T('Browse the saved catalogue. Confirm dates and availability with the issuing authority.','محفوظ فہرست دیکھیں۔ دستیابی اور تاریخوں کی تصدیق متعلقہ ادارے سے کریں۔'))+
    (matcher?link('/schemes',T('← All schemes','تمام اسکیمیں →')):link('/schemes/check',T('Match my situation →','میرے لیے اسکیم تلاش کریں ←'),'primary'))+
    '<form data-utility="schemes" class="paper" autocomplete="off" method="post"><div class="actions">'+filters+(matcher?profile:'<input type="search" dir="auto" name="q" placeholder="'+T('Search schemes','اسکیم تلاش کریں')+'" aria-label="'+T('Search schemes','اسکیم تلاش کریں')+'" maxlength="100">')+
    '<button type="submit" class="soft">'+T('Show matches','نتائج دکھائیں')+'</button></div></form><div id="tool-scheme-results" aria-live="polite">'+(matcher?'':toolSchemeResults())+'</div>'
}
root.addEventListener('submit',e=>{
  if(e.target.dataset.utility!=='schemes')return
  e.preventDefault()
  const results=root.querySelector('#tool-scheme-results')
  results.innerHTML=toolSchemeResults(Object.fromEntries(new FormData(e.target)))
  results.scrollIntoView?.({block:'nearest'})
})

