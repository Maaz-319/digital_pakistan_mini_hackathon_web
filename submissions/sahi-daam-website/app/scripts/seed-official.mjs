// One-time transcription of the three Lahore notices into src/data/official.json and data/*.csv.
import { writeFileSync } from 'node:fs'
const S = 'https://lahore.punjab.gov.pk/system/files?file='
const veg = `potato|potato-new|آلو نیا کچا چھلکا|40|37
potato|potato-sugarfree|آلو شوگر فری|-|-
ginger|ginger-thai|ادرک تھائی لینڈ|370|355
ginger|ginger-china|ادرک چائینہ|335|320
arvi|arvi|اروی|140|134
brinjal|brinjal|بینگن|70|66
cabbage|cabbage|بند گوبھی|80|76
okra|okra|بھنڈی|220|210
onion|onion|پیاز|80|75
spinach|spinach-farm|پالک فارمی|40|38
spinach|spinach-desi|پالک دیسی|-|-
cauliflower|cauliflower|پھول گوبھی|42|40
tomato|tomato-1|ٹماٹر اول|80|73
tomato|tomato-2|ٹماٹر دوم|60|55
saag|saag|ساگ|60|57
chilli|chilli|سبز مرچ|140|133
capsicum|capsicum|شملہ مرچ|170|162
turnip|turnip|شلجم|60|57
karela|karela|کریلا|160|152
cucumber|cucumber|کھیرا فارمی|80|76
lauki|lauki|گھیا کدو|130|124
carrot|carrot-china|گاجر چائینہ|230|219
carrot|carrot-desi|گاجر دیسی|60|57
garlic|garlic-desi|لہسن دیسی|240|230
garlic|garlic-harnai|لہسن ہرنائی|365|350
garlic|garlic-china|لہسن چائینہ|420|400
lemon|lemon|لیموں چائینہ|50|47
methi|methi|میتھی|70|67
peas|peas|مٹر|160|152
radish|radish|مولی|30|28`
const fruit = `grapes|grapes-black|انگور کالا|295|282|kg
grapes|grapes-white|انگور سفید موٹا|200|191|kg
grapes|grapes-gola|انگور گولہ|260|248|kg
grapes|grapes-sundar|انگور سندر خانی|630|600|kg
grapes|grapes-toffee|انگور ٹافی|380|362|kg
guava|guava|امرود|200|190|kg
pomegranate|pomegranate-kandahari|انار قندھاری|950|907|kg
pomegranate|pomegranate-danedar|انار دانے دار|1090|1040|kg
papaya|papaya|پپیتا|290|277|kg
chikoo|chikoo|چیکو|240|229|kg
melon|melon|خربوزہ|170|162|kg
apple|apple-irani|سیب ایرانی|400|372|kg
apple|apple-white|سیب سفید نیا|265|247|kg
apple|apple-kala-plain|سیب کالا کولو میدانی|230|215|kg
apple|apple-kala-special|سیب کالا کولو پہاڑی سپیشل|425|396|kg
apple|apple-kala-hill|سیب کالا کولو پہاڑی|300|279|kg
sweet-potato|sweet-potato|شکر قندی|100|95|kg
fruiter|fruiter-special|فروٹر درجن سپیشل|190|182|dozen
fruiter|fruiter|فروٹر درجن|150|144|dozen
banana|banana-1|کیلا درجن اول|160|144|dozen
banana|banana-2|کیلا درجن دوم|110|100|dozen
dates|dates-iraqi|کھجور عراقی|360|341|kg
dates|dates-irani|کھجور ایرانی|435|415|kg
dates|dates-aseel|کھجور اصیل|330|314|kg
kinnow|kinnow-1|کنو اول درجن|290|277|dozen
kinnow|kinnow-2|کنو دوم درجن|150|143|dozen
grapefruit|grapefruit|گریپ فروٹ فی عدد|30|29|piece
musambi|musambi|مسمی درجن|165|157|dozen
malta|malta|مالٹا شکری درجن|150|143|dozen
pear|pear-china|ناشپاتی چائینہ|400|382|kg
coconut|coconut|ناریل فی عدد|485|465|piece`
const dc = `flour|flour-bag|آٹا تھیلا (سرکاری سبز تھیلا)|-|kg
rice|rice|چاول باسمتی سپر (نیا)|310|kg
daal-chana|daal-chana-fine|دال چنا (باریک)|210|kg
daal-chana|daal-chana-special|دال چنا (سپیشل)|220|kg
daal-masoor|daal-masoor|دال مسور (موٹی) امپورٹڈ|210|kg
daal-mash|daal-mash-washed|دال ماش دھلی (امپورٹڈ)|410|kg
daal-mash|daal-mash-skin|دال ماش چھلکے والی (امپورٹڈ)|360|kg
daal-moong|daal-moong|مونگ دال (چھلکے والی)|280|kg
chana-black|chana-black-large|کالا چنا (موٹا) لوکل|220|kg
chana-black|chana-black-fine|کالا چنا (باریک) لوکل|200|kg
chana-white|chana-white|سفید چنا امپورٹڈ (موٹا)|240|kg
besan|besan|بیسن|210|kg
milk|milk|دودھ|170|l`
const P = (x) => (x === '-' ? null : Number(x) * 100)
const two = (t, u) => t.split('\n').map((l) => { const [product, variant, printed, a, b, unit] = l.split('|'); return { product, variant, printed, unit: unit ?? u, first: P(a), second: P(b) } })
const one = (t) => t.split('\n').map((l) => { const [product, variant, printed, a, unit] = l.split('|'); return { product, variant, printed, unit, first: null, single: P(a) } })
const market = ['Market Committee Lahore, countersigned for the Deputy Commissioner', 'مارکیٹ کمیٹی لاہور، نمائندہ ڈپٹی کمشنر کے دستخط کے ساتھ']
const base = { origin: 'official', district: 'lahore', retrievedAt: '2026-12-23', verification: 'row-checked' }
const packs = [
  { notice: { id: 'lhr-veg-2026-12-23', ...base, title: ['Retail price list for vegetables', 'پرچون نرخ نامہ برائے سبزی'], authority: market, pageUrl: 'https://lahore.punjab.gov.pk/vegetables-rate-list', sourceUrl: S + 'WhatsApp%20Image%202026-12-23%20at%207.26.40%20AM.jpeg', copy: '/notices/lahore-vegetables-2026-12-23.webp', issueDate: '2026-12-23', cadence: 'daily' }, rows: two(veg, 'kg') },
  { notice: { id: 'lhr-fruit-2026-12-23', ...base, title: ['Retail price list for fruit', 'پرچون نرخ نامہ برائے پھل'], authority: market, pageUrl: 'https://lahore.punjab.gov.pk/fruits-rate-list', sourceUrl: S + 'WhatsApp%20Image%202026-12-23%20at%207.26.41%20AM%20%281%29.jpeg', copy: '/notices/lahore-fruit-2026-12-23.webp', issueDate: '2026-12-23', cadence: 'daily' }, rows: two(fruit) },
  { notice: { id: 'lhr-dc-2026-08-03', ...base, title: ['Deputy Commissioner notification, essential items', 'ڈپٹی کمشنر نوٹیفکیشن، اشیائے ضروریہ'], authority: ['Deputy Commissioner / Controller General of Prices, Lahore', 'ڈپٹی کمشنر / کنٹرولر جنرل پرائسز لاہور'], pageUrl: 'https://lahore.punjab.gov.pk/commodities-rate-list', sourceUrl: S + 'essential%20comm%2003.08.2026.jpeg', copy: '/notices/lahore-dc-2026-08-03.webp', issueDate: '2026-08-03', cadence: 'until-revised' }, rows: one(dc) },
]
writeFileSync('src/data/official.json', JSON.stringify(packs, null, 1) + '\n')
const csv = ['notice_id,title_en,title_ur,authority_en,authority_ur,district,page_url,source_url,issue_date,effective_to,cadence,retrieved_at,product_id,variant_id,printed_name,unit,grade,price_rupees']
const q = (s) => (/[",]/.test(s) ? `"${s.replaceAll('"', '""')}"` : s)
for (const { notice: n, rows } of packs) for (const r of rows) for (const [g, v] of [['first', r.first], ['second', r.second], ['', r.single]]) if (v != null) csv.push([n.id, n.title[0], n.title[1], n.authority[0], n.authority[1], n.district, n.pageUrl, n.sourceUrl, n.issueDate, '', n.cadence, n.retrievedAt, r.product, r.variant, r.printed, r.unit, g, v / 100].map((x) => q(String(x))).join(','))
writeFileSync('data/lahore-rates.csv', '\ufeff' + csv.join('\n') + '\n')
console.log(packs.map((p) => `${p.notice.id}: ${p.rows.length} rows`).join('\n'), '\ncsv rows', csv.length - 1)
