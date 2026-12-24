// Entries point to stable IDs in data/guides.json. Local coverage differs by district.
const toolPlans = [
  ['moved-to-a-new-city', 'Moving to another city', 'Check the tenancy reporting rules in your destination. Update the records that still show your previous address.', [2, 7, 10, 140]],
  ['bought-used-car', 'Buying a used car', 'Confirm the owner and match the chassis number with the original registration. Choose the transfer route for the registering province.', [56, 59, 54, 55]],
  ['new-baby', 'Welcoming a baby', 'Start with birth registration. Keep a separate record of vaccination appointments.', [8, 0, 93, 14]],
  ['getting-married', 'Getting married', 'Confirm where your marriage is registered. Check name and family records before requesting an update.', [11, 2, 5]],
  ['starting-a-business', 'Starting a business', 'Choose a business structure. Tax registrations depend on the activity and location of your business.', [35, 33, 26, 27, 30, 32, 29]],
  ['going-abroad-for-work', 'Working overseas', 'Check the employer and recruiter with BEOE. Confirm destination visa rules with the relevant embassy.', [15, 18, 22, 19, 23]],
  ['death-in-the-family', 'After a death in the family', 'Ask the local register about a death certificate before updating the family record. Seek professional advice on disputed property.', [9, 5, 142]],
  ['turning-18', 'Turning eighteen', 'Start with an adult identity document. Confirm your electoral registration and check driving rules for your vehicle class.', [3, 140, 50, 15]],
  ['applying-to-university', 'Applying to university', 'Compare recognised campuses and application windows. Check whether you need equivalence for your examination board.', [107, 122, 123, 112, 106, 119]],
  ['lost-wallet-or-id', 'Lost wallet or ID', 'Contact card and SIM providers immediately through trusted channels. Ask the local police which losses need a formal report.', [1, 13, 137]],
  ['court-case', 'Facing a court case', 'Keep every notice, note hearing dates and consult a qualified lawyer promptly. Keep case documents private.', [70, 139]],
  ['divorce-or-khula', 'Divorce or khula', 'If at risk, seek safety first. Consult a family lawyer about court and council procedures before changing records.', [11, 5, 2]],
  ['buying-property', 'Buying property', 'Arrange an independent title check. Confirm ownership and restrictions before signing or transferring money.', [63, 60, 66, 64, 65]],
  ['renting-a-home', 'Renting a home', 'Verify the landlord’s authority to rent, record meter readings and check local tenant reporting rules.', [63, 66, 134, 135]],
  ['report-a-crime', 'Reporting a crime', 'Get to safety and contact local emergency services if necessary. Preserve original evidence and ask for a reference number.', [72, 70, 74, 68]],
  ['harassment', 'Harassment or threats', 'Prioritise safety and trusted support. Preserve evidence privately if safe. Ask about confidential reporting channels.', [68, 74, 139]]
]
const toolSchemeIds = [127,34,61,38,47,87,91,77,78,104,80,108,94,81,36,82,83,84,97,85,86,99,88,89,143,102,67,109,130,115,62,37,138,119,90]
const toolInterests = {
  Education: [47,104,108,109,130,115,119,127],
  Housing: [61,62,67,138],
  Business: [34,38,36,37,127,130],
  Farming: [87,91,89,90,34],
  Health: [94,97,99,102,86,78],
  'Family support': [77,78,104,80,81,82,83,84,85,86,88,102,143]
}
const toolIssues = [
  ['government-office', 'Government office', 'Department complaint desk', 'web.citizenportal.gov.pk', 'Federal ombudsman for qualifying federal matters', 'mohtasib.gov.pk', 'Office, visit dates and application receipt'],
  ['electricity', 'Electricity', 'Distributor listed on your bill', 'pitc.com.pk', 'NEPRA consumer affairs', 'nepra.org.pk', 'Billing period, meter reading and complaint ticket'],
  ['gas', 'Gas', 'Your distributor, SNGPL or SSGC', 'sngpl.com.pk', 'OGRA complaints process', 'ogra.org.pk', 'Billing period, location and previous correspondence'],
  ['overpricing', 'Overpricing', 'District price control office', 'web.citizenportal.gov.pk', 'District administration', 'web.citizenportal.gov.pk', 'Receipt, product, displayed price and shop name'],
  ['police', 'Police', 'Provincial police complaint centre', 'web.citizenportal.gov.pk', 'Police oversight desk in your province', 'web.citizenportal.gov.pk', 'Station, time of visit and complaint receipt'],
  ['cybercrime', 'Cybercrime', 'NCCIA complaint channel', 'complaint.nccia.gov.pk', 'NCCIA follow-up', 'nccia.gov.pk', 'Timeline and original evidence kept privately'],
  ['tax', 'Tax', 'FBR grievance desk', 'fbr.gov.pk', 'Federal Tax Ombudsman', 'fto.gov.pk', 'Tax period and relevant notice'],
  ['telecom', 'Telecom', 'Your mobile or broadband provider', 'pta.gov.pk', 'PTA complaint system', 'complaint.pta.gov.pk', 'Service provider, outage dates and earlier ticket'],
  ['medicine', 'Medicine', 'Drug Regulatory Authority of Pakistan', 'dra.gov.pk', 'Provincial drug inspector or DRAP', 'dra.gov.pk', 'Product, batch and pharmacy details']
]
const toolAreas = {punjab:'Punjab', sindh:'Sindh', kp:'Khyber Pakhtunkhwa', ict:'Islamabad', balochistan:'Balochistan', ajk:'Azad Jammu & Kashmir', gb:'Gilgit-Baltistan'}
const toolPaths = ['/plan','/legal','/schemes','/schemes/check','/complaints','/complaints/track','/scam-check','/fee-check','/suggest',...toolPlans.map(t=>'/plan/'+t[0]),...toolIssues.map(t=>'/complaints/'+t[0])]


// Keep language-neutral IDs in storage and choose the visible text on each render.
const toolPlansUr = {
  'moved-to-a-new-city':['دوسرے شہر منتقلی','نئے شہر میں کرایہ داری کے اندراج کے اصول معلوم کریں۔ پرانے پتے والی دستاویزات میں ضروری تبدیلی کروائیں۔'],
  'bought-used-car':['استعمال شدہ گاڑی کی خریداری','اصل رجسٹریشن کے مطابق مالک اور چیسس نمبر کی تصدیق کریں۔ منتقلی کا طریقہ اس صوبے کا چنیں جہاں گاڑی رجسٹرڈ ہے۔'],
  'new-baby':['بچے کی پیدائش','پہلے پیدائش درج کروائیں۔ حفاظتی ٹیکوں کی تاریخیں الگ لکھیں۔'],
  'getting-married':['شادی کی تیاری','معلوم کریں کہ نکاح کہاں درج ہوگا۔ تبدیلی کی درخواست سے پہلے نام اور خاندانی ریکارڈ دیکھ لیں۔'],
  'starting-a-business':['کاروبار کا آغاز','کاروبار کی قانونی نوعیت طے کریں۔ ٹیکس کا اندراج کاروبار اور علاقے کے مطابق ہوتا ہے۔'],
  'going-abroad-for-work':['بیرون ملک ملازمت','بیورو آف امیگریشن سے آجر اور بھرتی کرنے والے نمائندے کی تصدیق کریں۔ متعلقہ سفارت خانے سے ویزا کی شرائط پوچھیں۔'],
  'death-in-the-family':['اہل خانہ میں وفات','خاندانی ریکارڈ میں تبدیلی سے پہلے مقامی دفتر سے وفات کے سرٹیفکیٹ کا طریقہ پوچھیں۔ جائیداد کے تنازع پر وکیل سے رجوع کریں۔'],
  'turning-18':['اٹھارہ سال کی عمر کو پہنچنا','پہلے قومی شناختی کارڈ بنوائیں۔ ووٹ کا اندراج اور اپنی گاڑی کی قسم کے مطابق ڈرائیونگ کے اصول معلوم کریں۔'],
  'applying-to-university':['جامعہ میں داخلہ','تسلیم شدہ تعلیمی اداروں اور داخلے کی تاریخوں کا موازنہ کریں۔ معلوم کریں کہ آپ کے امتحانی بورڈ کی سند کے لیے مساوی سند درکار ہے یا نہیں۔'],
  'lost-wallet-or-id':['بٹوا یا شناختی کارڈ گم ہونا','معتبر ذرائع سے فوراً بینک اور موبائل کمپنی سے رابطہ کریں۔ مقامی پولیس سے پوچھیں کہ کس چیز کی گمشدگی کی رپورٹ درج کروانا ضروری ہے۔'],
  'court-case':['عدالتی مقدمہ','ہر نوٹس محفوظ رکھیں۔ سماعت کی تاریخیں لکھ لیں اور جلد کسی مستند وکیل سے مشورہ کریں۔ مقدمے کی دستاویزات نجی رکھیں۔'],
  'divorce-or-khula':['طلاق یا خلع','خطرے کی صورت میں پہلے محفوظ جگہ جائیں۔ ریکارڈ تبدیل کروانے سے پہلے عائلی معاملات کے وکیل سے عدالتی اور یونین کونسل کے طریقہ کار پر مشورہ کریں۔'],
  'buying-property':['جائیداد کی خریداری','ملکیت کے کاغذات کی آزادانہ جانچ کروائیں۔ ادائیگی یا دستخط سے پہلے ملکیت اور پابندیوں کی تصدیق کر لیں۔'],
  'renting-a-home':['کرائے پر گھر لینا','مالک کا گھر کرائے پر دینے کا اختیار جانچیں، میٹر کی ریڈنگ لکھیں اور کرایہ داری کے اندراج کے مقامی اصول معلوم کریں۔'],
  'report-a-crime':['جرم کی اطلاع','محفوظ مقام پر جائیں۔ ضرورت ہو تو ہنگامی مدد حاصل کریں۔ اصل ثبوت محفوظ رکھیں اور رپورٹ کا حوالہ نمبر لیں۔'],
  'harassment':['ہراسانی یا دھمکیاں','اپنی حفاظت کو ترجیح دیں اور کسی قابل اعتماد فرد سے مدد لیں۔ اگر محفوظ ہو تو ثبوت نجی رکھیں اور خفیہ شکایت کے بارے میں پوچھیں۔']
}
const toolIssuesUr = {
  'government-office':['سرکاری دفتر','متعلقہ محکمے کا شعبۂ شکایات','اہل وفاقی معاملات کے لیے وفاقی محتسب','دفتر، حاضری کی تاریخیں اور درخواست کی رسید'],
  electricity:['بجلی','بل پر درج بجلی فراہم کرنے والی کمپنی','نیپرا کا شعبۂ صارفین','بل کا مہینہ، میٹر ریڈنگ اور سابقہ شکایت نمبر'],
  gas:['گیس','متعلقہ سوئی ناردرن یا سوئی سدرن گیس کمپنی','اوگرا کا شعبۂ شکایات','بل کا مہینہ، پتہ اور سابقہ خط و کتابت'],
  overpricing:['زائد قیمت وصول کرنا','ضلعی دفتر برائے نگرانیٔ قیمتیں','ضلعی انتظامیہ','رسید، چیز کا نام، درج قیمت اور دکان کا نام'],
  police:['پولیس','صوبائی پولیس کا شکایتی مرکز','صوبائی پولیس کا متعلقہ نگران دفتر','تھانہ، حاضری کا وقت اور شکایت کی رسید'],
  cybercrime:['سائبر جرم','قومی ادارہ برائے تحقیقاتِ سائبر جرائم','سائبر جرائم کے تفتیشی ادارے کا متعلقہ دفتر','واقعات کی ترتیب اور نجی طور پر محفوظ اصل ثبوت'],
  tax:['ٹیکس','ایف بی آر کا شعبۂ شکایات','وفاقی ٹیکس محتسب','ٹیکس کی مدت اور متعلقہ نوٹس'],
  telecom:['ٹیلی فون اور انٹرنیٹ','متعلقہ موبائل یا انٹرنیٹ کمپنی','پاکستان ٹیلی کمیونیکیشن اتھارٹی کا شکایتی نظام','کمپنی، سروس معطل ہونے کی تاریخیں اور سابقہ شکایت نمبر'],
  medicine:['ادویات','ڈرگ ریگولیٹری اتھارٹی آف پاکستان','صوبائی ڈرگ انسپکٹر یا ڈریپ','دوا، بیچ نمبر اور دواخانے کی تفصیل']
}
const toolAreasUr = {federal:'وفاق',punjab:'پنجاب',sindh:'سندھ',kp:'خیبر پختونخوا',ict:'اسلام آباد',balochistan:'بلوچستان',ajk:'آزاد جموں و کشمیر',gb:'گلگت بلتستان'}
const toolAreaName = code => Object.hasOwn(toolAreasUr,code) ? T(toolAreas[code]||'Federal',toolAreasUr[code]) : ''
const toolAreasOptions = () => Object.keys(toolAreas).map(code=>'<option value="'+esc(code)+'">'+esc(toolAreaName(code))+'</option>').join('')
function toolIssueText([slug,title,desk,host,next,site,proof]){
  const u=toolIssuesUr[slug]
  return [slug,T(title,u[0]),T(desk,u[1]),host,T(next,u[2]),site,T(proof,u[3])]
}
function toolPlanText([slug,title,tip,ids]){
  const u=toolPlansUr[slug]
  return [slug,T(title,u[0]),T(tip,u[1]),ids]
}
function toolField(value,max){
  if(typeof value!=='string'||value.length>max)return ''
  return value.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g,'').trim()
}

