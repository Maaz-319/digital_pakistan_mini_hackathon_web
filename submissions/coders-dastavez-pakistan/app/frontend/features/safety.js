const toolSamples=[
  ['Benefit offer','BISP benefit approved. Transfer a processing fee to this wallet now.','امداد کی پیشکش','بے نظیر انکم سپورٹ پروگرام کی امداد منظور ہو گئی۔ ابھی اس اکاؤنٹ میں فیس بھیجیں۔'],
  ['Bank alert','Your bank account will be blocked. Send your OTP immediately.','بینک کا پیغام','آپ کا بینک اکاؤنٹ بند کر دیا جائے گا۔ فوری طور پر اپنا او ٹی پی بھیجیں۔'],
  ['Laptop winner','Free laptop selected! Register at https://example.invalid/offer','لیپ ٹاپ کا انعام','مفت لیپ ٹاپ کے لیے آپ کا نام منتخب ہوا ہے۔ یہاں اندراج کریں https://example.invalid/offer'],
  ['Delivery fee','Your parcel is waiting. Pay the fee today to arrange delivery.','پارسل کی فیس','آپ کا پارسل تیار ہے۔ وصولی کے لیے آج ہی فیس دیں۔']
]
const toolWarnings=[
  [/\b(otp|pin|password|cvv|passcode)\b|پن کوڈ|پاس ورڈ|او ٹی پی|خفیہ کوڈ/i,'References a security code or password','خفیہ کوڈ یا پاس ورڈ کا ذکر ہے'],
  [/blocked|urgent|now\b|immediately|suspended|فوری|بند کر|ابھی|آج ہی/i,'Uses pressure to act quickly','فوراً عمل کرنے کا دباؤ ہے'],
  [/pay\b|transfer|wallet|fee|رقم|فیس|ادائیگی/i,'Mentions a payment or transfer','ادائیگی یا رقم کی منتقلی کا ذکر ہے'],
  [/prize|lottery|reward|free|winner|انعام|مبارک|مفت/i,'Offers a prize or reward','انعام یا مفت چیز کی پیشکش ہے'],
  [/https?:|www\.|bit\.ly|tinyurl|\.xyz|\.top\b/i,'Includes a possible web link','ویب لنک موجود ہو سکتا ہے'],
  [/cnic|شناختی|bank|account|card number|بینک|اکاؤنٹ/i,'Mentions identity or banking information','شناختی یا بینک کی معلومات کا ذکر ہے'],
  [/bisp|8171|nadra|fbr|benazir|نادرا|بے نظیر|ایف بی آر/i,'Names a public programme or authority','سرکاری پروگرام یا محکمے کا نام لیا گیا ہے'],
  [/install|download|\.apk|remote access|screen share|ڈاؤن لوڈ|انسٹال|اسکرین/i,'Mentions a software download or remote access','سافٹ ویئر اتارنے یا دور سے رسائی کا ذکر ہے']
]
function toolAssess(text){
  const flags=toolWarnings.filter(([re])=>re.test(text)).map(([,en,ur])=>T(en,ur))
  return section(flags.length?T('Warning signs · ','خطرے کی نشانیاں · ')+flags.length:T('No rule matched','کوئی نشانی نہیں ملی'),
    '<ul>'+flags.map(note=>'<li>'+esc(note)+'</li>').join('')+'</ul><p>'+T('This cannot confirm whether the sender is genuine. A message with no matches may still be fraudulent.','یہ جانچ بھیجنے والے کی شناخت کی تصدیق نہیں کرتی۔ کسی نشانی کا نہ ملنا بھی پیغام کے محفوظ ہونے کی ضمانت نہیں۔')+'</p>')
}
function toolSafetyPage(){
  const notes=[
    T('Pause. Avoid opening links or disclosing security codes.','رکیں۔ لنک نہ کھولیں اور خفیہ کوڈ کسی کو نہ بتائیں۔'),
    T('Find the organisation through an independent channel.','ادارے کا رابطہ کسی دوسرے معتبر ذریعے سے تلاش کریں۔'),
    T('If money or credentials were shared, contact your bank immediately through a trusted channel.','اگر رقم یا خفیہ معلومات دے چکے ہیں تو معتبر ذریعے سے اپنے بینک کو فوراً اطلاع دیں۔'),
    T('Preserve evidence privately and report the incident.','ثبوت نجی طور پر محفوظ رکھیں اور واقعے کی رپورٹ درج کروائیں۔')
  ]
  return heading(T('Safety','حفاظت'),T('Check a suspicious message','مشکوک پیغام کی جانچ'),T('This checks wording locally. Remove personal details before you paste anything.','یہ جانچ اسی آلے پر ہوتی ہے۔ پیغام یہاں ڈالنے سے پہلے ذاتی معلومات ہٹا دیں۔'))+
    '<form class="paper" data-utility="risk" method="post" autocomplete="off"><label>'+T('Sender, optional','بھیجنے والا، اختیاری')+' <input dir="auto" spellcheck="false" name="sender" maxlength="80"></label>'+
    '<p><label>'+T('Message','پیغام')+'<br><textarea dir="auto" spellcheck="false" rows="5" name="message" maxlength="5000" required></textarea></label></p>'+
    '<div class="actions"><button class="primary">'+T('Check message','پیغام جانچیں')+'</button><button type="reset" class="quiet">'+T('Clear','صاف کریں')+'</button></div></form>'+
    '<div id="tool-risk" aria-live="polite"></div><p>'+T('Try a sample','مثال آزمائیں')+'</p><div class="actions">'+toolSamples.map(([name,,ur],i)=>'<button type="button" class="soft" data-sample="'+i+'">'+esc(T(name,ur))+'</button>').join('')+'</div>'+
    section(T('If you suspect fraud','اگر دھوکے کا شبہ ہو'),'<ol>'+notes.map(s=>'<li>'+esc(s)+'</li>').join('')+'</ol><div class="actions">'+link('/complaints/cybercrime',T('Report cybercrime','سائبر جرم کی اطلاع دیں'))+link('/directory',T('Check a domain','ویب پتہ دیکھیں'))+'</div>')
}
function toolIdeas(input=state.tools){
  return Array.isArray(input?.ideas)?input.ideas.slice(0,12).map(x=>toolField(x,500)).filter(Boolean):[]
}
function toolSuggestions(){
  return heading(T('Feedback','رائے'),T('Suggest a service','کسی خدمت کی تجویز دیں'),T('Draft a request and copy it for your team. Anyone using this browser can see saved drafts.','درخواست کا مسودہ تیار کریں اور اپنی ٹیم کے لیے نقل کریں۔ اس براؤزر کا ہر صارف محفوظ مسودے دیکھ سکتا ہے۔'))+
    '<form method="post" data-utility="suggest" class="paper" autocomplete="off"><label>'+T('Missing service or correction','غیر موجود خدمت یا تصحیح')+'<br><textarea name="idea" dir="auto" spellcheck="false" required maxlength="500" rows="4" placeholder="'+T('Mention the department and region. Leave out personal details.','محکمے اور علاقے کا نام لکھیں۔ ذاتی معلومات شامل نہ کریں۔')+'"></textarea></label><p><button class="primary">'+T('Save draft','مسودہ محفوظ کریں')+'</button></p><p id="tool-idea-status" role="status"></p></form>'+
    toolIdeas().map((s,i)=>'<div class="paper"><textarea readonly dir="auto" rows="3" aria-label="'+T('Draft ','مسودہ ')+(i+1)+'">'+esc(s)+'</textarea><div class="actions"><button type="button" class="soft" data-copy-idea="'+i+'">'+T('Copy','نقل کریں')+'</button><button type="button" class="quiet" data-remove-idea="'+i+'">'+T('Delete','حذف کریں')+'</button><span role="status"></span></div></div>').join('')
}
root.addEventListener('submit',e=>{
  const task=e.target.dataset.utility
  if(!['risk','suggest'].includes(task))return
  e.preventDefault()
  const v=Object.fromEntries(new FormData(e.target))
  if(task==='risk'){
    const text=toolField(v.message,5000)
    const result=root.querySelector('#tool-risk')
    if(!text){result.textContent=T('Enter a message to check.','جانچ کے لیے پیغام درج کریں۔');return}
    result.innerHTML=toolAssess(toolField(v.sender,80)+' '+text)
    return
  }
  const idea=toolField(v.idea,500),msg=root.querySelector('#tool-idea-status')
  if(!idea){msg.textContent=T('Enter your suggestion.','اپنی تجویز لکھیں۔');return}
  const ideas=toolIdeas()
  if(ideas.length>=12){msg.textContent=T('Delete an older draft to free space.','جگہ بنانے کے لیے پرانا مسودہ حذف کریں۔');return}
  state.tools.ideas=[idea,...ideas]
  save()
  render()
})
root.addEventListener('reset',e=>{if(e.target.dataset.utility==='risk')root.querySelector('#tool-risk').innerHTML=''})
root.addEventListener('input',e=>{if(e.target.form?.dataset.utility==='risk')root.querySelector('#tool-risk').innerHTML=''})
root.addEventListener('click',async e=>{
  const el=e.target.closest('[data-sample],[data-copy-idea],[data-remove-idea]')
  if(!el)return
  const d=el.dataset
  if(d.sample!==undefined){
    const form=root.querySelector('[data-utility="risk"]')
    if(!form||!/^\d$/.test(d.sample)||!toolSamples[Number(d.sample)])return
    const sample=toolSamples[Number(d.sample)]
    form.reset()
    form.elements.message.value=T(sample[1],sample[3])
    form.elements.message.focus()
    return
  }
  const items=toolIdeas(),raw=d.copyIdea??d.removeIdea
  if(!/^\d{1,2}$/.test(raw)||!items[Number(raw)])return
  if(d.copyIdea!==undefined){
    const output=el.closest('.paper')
    try{await navigator.clipboard.writeText(items[Number(raw)]);output.querySelector('[role=status]').textContent=T('Copied.','نقل ہو گئی۔')}
    catch{output.querySelector('textarea').select();output.querySelector('[role=status]').textContent=T('Use Copy for the selected text.','منتخب عبارت نقل کریں۔')}
  }else if(window.confirm(T('Remove this draft?','کیا یہ مسودہ حذف کریں؟'))){
    items.splice(Number(raw),1)
    state.tools.ideas=items
    save()
    render()
  }
})

