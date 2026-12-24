// Compare an amount someone asks for with the saved official fee range.
const feeRange=s=>{
 const n=(String(s||'').match(/\d[\d,]*/g)||[]).map(v=>Number(v.replaceAll(',','')))
 return n.length?[n[0],n[n.length-1]]:null
}
const feeGuides=()=>G.filter(g=>g.id!==38&&feeRange(g.fee))
const plainDigits=s=>String(s).replace(/[۰-۹]/g,d=>'۰۱۲۳۴۵۶۷۸۹'.indexOf(d)).replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[,،٬\s]/g,'')
const money=n=>T('Rs '+n.toLocaleString('en-US'),n.toLocaleString('en-US')+' روپے')
let feeState={id:'',asked:''}
function feeLink(g){
 return feeRange(g.fee)&&g.id!==38?`<p><button type="button" class="primary" data-fee-act="feecheck:${g.id}">${T('Asked to pay more? Check it','زیادہ رقم مانگی گئی؟ جانچ کریں')}</button></p>`:''
}
function feeResult(){
 const g=feeGuides().find(v=>v.id===Number(feeState.id)&&feeState.id!=='')
 const asked=Number(feeState.asked)
 if(!g||!/^\d{1,8}$/.test(feeState.asked))return ''
 const [low,high]=feeRange(g.fee),over=asked-high
 const facts=`<div class="stats"><div><strong><bdi>${esc(amount(g.fee))}</bdi></strong> ${T('listed fee','درج شدہ فیس')}</div><div><strong><bdi>${esc(money(asked))}</bdi></strong> ${T('you were asked','آپ سے مانگی گئی رقم')}</div>${over>0?`<div><strong><bdi>${esc(money(over))}</bdi></strong> ${T('above the list','درج فیس سے زیادہ')}</div>`:''}</div>`
 const source=g.reference?sourceLink(g.reference,T('See the agency reference','ادارے کا حوالہ دیکھیں')):''
 if(over<=0)return section(asked<low?T('Below the listed fee','درج فیس سے کم'):T('Within the listed fee','درج فیس کے مطابق'),facts+`<p>${T('Pay only at the official counter or bank, and keep the receipt.','رقم صرف سرکاری کاؤنٹر یا بینک میں جمع کروائیں اور رسید سنبھال کر رکھیں۔')}</p>`+source)
 return section(T('Do not pay the extra yet','اضافی رقم ابھی ادا نہ کریں'),facts+
 `<p>${T('A higher amount is not proof of wrongdoing. The fee may have changed or your case may be a different category. Ask these first:','زیادہ رقم لازماً غلط کام کا ثبوت نہیں۔ فیس بدل سکتی ہے یا آپ کا معاملہ کسی دوسری قسم کا ہو سکتا ہے۔ پہلے یہ پوچھیں:')}</p><ol><li>${T('What is this extra amount for?','یہ اضافی رقم کس چیز کی ہے؟')}</li><li>${T('Where is it written in the official fee list?','سرکاری فیس کی فہرست میں یہ کہاں لکھی ہے؟')}</li><li>${T('Will I get an official receipt for the full amount?','کیا مجھے پوری رقم کی سرکاری رسید ملے گی؟')}</li></ol><div class="actions"><button type="button" class="primary" data-fee-act="feeletter:${g.id}">${T('No receipt? Prepare a complaint','رسید نہیں ملی؟ شکایت تیار کریں')}</button>${source}</div>`)
}
function feePage(){
 return heading(T('Integrity','دیانت داری'),T('Fee check','فیس کی جانچ'),T('Were you asked to pay more than the official fee? Check before you pay.','کیا آپ سے سرکاری فیس سے زیادہ رقم مانگی گئی؟ ادائیگی سے پہلے جانچ لیں۔'))+
 `<form data-fee="1" class="paper" autocomplete="off"><label>${T('Service','خدمت')} <select required name="id"><option value="">${T('Choose a service…','خدمت منتخب کریں…')}</option>${feeGuides().map(g=>`<option value="${g.id}" ${feeState.id===String(g.id)?'selected':''}>${esc(label(g))}</option>`).join('')}</select></label><label>${T('Amount you were asked to pay (Rs)','مانگی گئی رقم (روپے)')} <input required name="asked" inputmode="numeric" maxlength="12" dir="ltr" value="${esc(feeState.asked)}"></label><button class="primary">${T('Check the fee','فیس جانچیں')}</button><p role="status" id="fee-error"></p></form><div id="fee-result" aria-live="polite">${feeResult()}</div>`+
 `<p>${T('Only services with a sourced fee are listed. Fees can change, so confirm with the office.','صرف وہ خدمات شامل ہیں جن کی فیس کا حوالہ موجود ہے۔ فیس بدل سکتی ہے، دفتر سے تصدیق کریں۔')}</p>`
}
root.addEventListener('submit',e=>{
 if(!e.target.dataset.fee)return
 e.preventDefault()
 const v=Object.fromEntries(new FormData(e.target)),asked=plainDigits(v.asked)
 const ok=/^\d{1,8}$/.test(asked)
 feeState={id:v.id,asked:ok?asked:''}
 root.querySelector('#fee-error').textContent=ok?'':T('Enter the amount in numbers only.','رقم صرف ہندسوں میں لکھیں۔')
 root.querySelector('#fee-result').innerHTML=feeResult()
})
root.addEventListener('click',e=>{
 const b=e.target.closest('[data-fee-act]')
 if(!b)return
 const [op,id]=b.dataset.feeAct.split(':'),g=feeGuides().find(v=>v.id===Number(id))
 if(!g)return
 if(op==='feecheck'){feeState={id,asked:''};go('/fee-check');return}
 const asked=feeState.asked
 go('/complaints/'+([69,70].includes(g.id)?'police':'government-office'))
 const story=root.querySelector('[name="story"]'),goal=root.querySelector('[name="goal"]')
 if(!story||!asked)return
 story.value=T('Service: ','خدمت: ')+label(g)+'\n'+T('Listed fee: ','درج شدہ فیس: ')+amount(g.fee)+'\n'+T('Amount I was asked to pay: ','مجھ سے مانگی گئی رقم: ')+money(Number(asked))+'\n'+T('Date and office: ','تاریخ اور دفتر: ')
 goal.value=T('Explain the extra amount in writing and issue an official receipt.','اضافی رقم کی تحریری وضاحت کی جائے اور سرکاری رسید جاری کی جائے۔')
})
