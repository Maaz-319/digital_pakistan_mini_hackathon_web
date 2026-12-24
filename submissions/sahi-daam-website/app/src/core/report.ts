// The report text and the exported file. Every amount comes from the saved comparison.
import { compare } from './compare.ts'
import { dayText, stampText } from './dates.ts'
import { perText, quantityText, rs, type Bi, type Lang } from './money.ts'
import type { Report } from './types.ts'

const HOW: Record<Report['how'], Bi> = { displayed: ['displayed at the shop', 'دکان پر آویزاں'], quoted: ['quoted by the seller', 'دکاندار نے بتائی'], paid: ['paid by me', 'میں نے ادا کی'] }
export const comparisonOf = (r: Report) => (r.qty ? compare({ qty: r.qty, quote: r.quote, reference: r.reference, grade: r.grade }) : null)
const strip = (s: string) => s.replace(/[\u2066-\u2069]/g, '')

/** Facts for a live model, already formatted. */
export function factsOf(r: Report): Record<string, string> {
  const c = comparisonOf(r)
  const f: Record<string, string> = { 'Shop name': r.storeName, 'Shop location': r.place, District: 'Lahore', 'Item (English)': r.itemName[0], 'Item (Urdu)': r.itemName[1], 'Seen on': stampText(r.observedAt, 'en') }
  if (r.kind === 'price' && r.qty && c) {
    f.Quantity = quantityText(r.qty, 'en')
    if (r.quote) f['Shop price'] = r.quote.basis === 'whole' ? `${rs(r.quote.paisa, 'en')} for the whole bag` : `${rs(r.quote.rate.paisa, 'en')} ${perText(r.quote.rate, 'en')}`
    f['How the price was known'] = HOW[r.how][0]
    if (c.shop !== null) f['Shop total'] = rs(c.shop, 'en')
    if (r.reference && c.ref !== null) {
      f['Listed rate'] = `${rs(r.reference.rate.paisa, 'en')} ${perText(r.reference.rate, 'en')}, ${r.reference.title[0]}, ${dayText(r.reference.issueDate, 'en')}`
      f['Total at listed rate'] = rs(c.ref, 'en')
      f.Difference = rs(Math.abs(c.diff ?? 0), 'en')
    }
  }
  if (r.comments.trim()) f['What the shopper saw'] = r.comments.trim()
  return Object.fromEntries(Object.entries(f).filter(([, v]) => v.trim() && v !== '…').map(([k, v]) => [k, strip(v)]))
}

export function writeReport(r: Report): { en: string; ur: string } {
  const c = comparisonOf(r)
  const place: Bi = [[r.storeName, r.place].filter(Boolean).join(', '), [r.storeUr ?? r.storeName, r.placeUr ?? r.place].filter(Boolean).join('، ')]
  const when = (l: Lang) => stampText(r.observedAt, l)
  const en: string[] = []
  const ur: string[] = []
  const note = r.comments.trim()
  if (r.sample) {
    en.push('SAMPLE. This report is made up for a demonstration.')
    ur.push('نمونہ۔ یہ رپورٹ صرف دکھانے کے لیے ہے۔')
  }
  if (r.kind === 'price' && r.qty && c && c.shop !== null) {
    en.push(`On ${when('en')}${place[0] ? ` at ${place[0]}` : ''}, Lahore, ${r.itemName[0]} (${quantityText(r.qty, 'en')}) came to ${rs(c.shop, 'en')}${r.quote?.basis === 'rate' ? ` at ${rs(r.quote.rate.paisa, 'en')} ${perText(r.quote.rate, 'en')}` : ' for the whole bag'}. This price was ${HOW[r.how][0]}.`)
    ur.push(`${when('ur')} کو${place[1] ? ` ${place[1]}،` : ''} لاہور میں ${r.itemName[1]} (${quantityText(r.qty, 'ur')}) کی قیمت ${rs(c.shop, 'ur')} بنی${r.quote?.basis === 'rate' ? `، نرخ ${rs(r.quote.rate.paisa, 'ur')} ${perText(r.quote.rate, 'ur')}` : ''}۔ یہ قیمت ${HOW[r.how][1]}۔`)
    if (r.reference && c.ref !== null && c.diff !== null) {
      const L = r.reference
      en.push(`The ${L.title[0]} dated ${dayText(L.issueDate, 'en')} gives ${rs(L.rate.paisa, 'en')} ${perText(L.rate, 'en')}, which is ${rs(c.ref, 'en')} for the same quantity. The difference is ${rs(Math.abs(c.diff), 'en')}.${L.status === 'dated' ? ' A newer list may exist.' : ''}`)
      ur.push(`${L.title[1]} (${dayText(L.issueDate, 'ur')}) کے مطابق نرخ ${rs(L.rate.paisa, 'ur')} ${perText(L.rate, 'ur')} ہے، یعنی اسی مقدار کے ${rs(c.ref, 'ur')}۔ فرق ${rs(Math.abs(c.diff), 'ur')} ہے۔${L.status === 'dated' ? ' ممکن ہے نئی فہرست آ چکی ہو۔' : ''}`)
    }
  } else if (r.kind === 'no-price') {
    en.push(`On ${when('en')}${place[0] ? ` at ${place[0]}` : ''}, Lahore, I did not see a price displayed${r.itemName[0] !== '…' ? ` for ${r.itemName[0]}` : ''}.`)
    ur.push(`${when('ur')} کو${place[1] ? ` ${place[1]}،` : ''} لاہور میں${r.itemName[1] !== '…' ? ` ${r.itemName[1]} کا` : ''} نرخ آویزاں نظر نہیں آیا۔`)
  } else if (r.kind === 'hoarding') {
    en.push(`On ${when('en')}${place[0] ? ` at ${place[0]}` : ''}, Lahore, I saw something that made me suspect hoarding${r.itemName[0] !== '…' ? ` of ${r.itemName[0]}` : ''}. This is a suspicion, not a confirmed fact.`)
    ur.push(`${when('ur')} کو${place[1] ? ` ${place[1]}،` : ''} لاہور میں مجھے${r.itemName[1] !== '…' ? ` ${r.itemName[1]} کی` : ''} ذخیرہ اندوزی کا شبہ ہوا۔ یہ صرف شبہ ہے، تصدیق شدہ بات نہیں۔`)
  }
  if (note) {
    en.push(`What I saw: ${note}`)
    ur.push(`جو میں نے دیکھا: ${note}`)
  }
  en.push(r.kind === 'price' ? 'I request that the price be checked.' : 'I request that this be looked into.')
  ur.push(r.kind === 'price' ? 'درخواست ہے کہ اس نرخ کی جانچ کی جائے۔' : 'درخواست ہے کہ اس معاملے کو دیکھا جائے۔')
  return { en: strip(en.join('\n\n')), ur: strip(ur.join('\n\n')) }
}

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`)
/** One self-contained page. Photos are embedded, so it opens anywhere without internet. */
export function reportPage(r: Report, photos: string[], madeAt: number): string {
  const c = comparisonOf(r)
  const L = r.reference
  const row = (en: string, ur: string, value: string) => (value ? `<tr><th><span lang="en">${en}</span><span lang="ur" dir="rtl">${ur}</span></th><td dir="auto">${esc(strip(value))}</td></tr>` : '')
  const rows = [
    row('Shop', 'دکان', [r.storeName, r.place].filter(Boolean).join(', ')),
    row('District', 'ضلع', 'Lahore / لاہور'),
    row('Item', 'چیز', r.itemName[0] === '…' ? '' : r.itemName[0] === r.itemName[1] ? r.itemName[0] : `${r.itemName[0]} / ${r.itemName[1]}`),
    row('Seen on', 'کب دیکھا', stampText(r.observedAt, 'en')),
    r.kind === 'price' && r.qty ? row('Quantity', 'مقدار', quantityText(r.qty, 'en')) : '',
    r.kind === 'price' && r.quote ? row('Shop price', 'دکان کی قیمت', `${r.quote.basis === 'whole' ? `${rs(r.quote.paisa, 'en')} for the whole bag` : `${rs(r.quote.rate.paisa, 'en')} ${perText(r.quote.rate, 'en')}`} (${HOW[r.how][0]})`) : '',
    c?.shop != null && r.kind === 'price' ? row('Shop total', 'دکان پر میزان', rs(c.shop, 'en')) : '',
    L && c?.ref != null && r.kind === 'price' ? row('Listed rate', 'فہرست کا نرخ', `${rs(L.rate.paisa, 'en')} ${perText(L.rate, 'en')}`) : '',
    L && c?.ref != null && r.kind === 'price' ? row('Total at listed rate', 'فہرست کے مطابق میزان', rs(c.ref, 'en')) : '',
    c?.diff != null && r.kind === 'price' ? row('Difference', 'فرق', `${c.diff > 0 ? '+' : ''}${rs(c.diff, 'en')}`) : '',
    L && r.kind === 'price' ? row('Source of the rate', 'نرخ کا ماخذ', `${L.title[0]}, ${dayText(L.issueDate, 'en')}${L.status === 'dated' ? ' (dated, may have changed)' : L.status === 'sample' ? ' (made up for the demonstration)' : L.status === 'user' ? ' (imported by the shopper, not verified)' : ''}${L.sourceUrl ? `, ${L.sourceUrl}` : ''}`) : '',
  ].join('')
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Sahi Daam price evidence summary</title><style>
body{font:16px/1.6 system-ui,"Segoe UI",sans-serif;color:#132e26;max-width:760px;margin:32px auto;padding:0 20px;background:#fff}[lang=ur]{font-family:"Noto Naskh Arabic","Urdu Typesetting","Segoe UI",Tahoma,serif;line-height:2}
h1{font:500 30px/1.25 Georgia,serif;margin:0 0 4px}h2{font-size:18px;margin:28px 0 8px}.status{font-weight:700;border-block:1.5px solid #b28b47;padding:10px 0;margin:16px 0}.sample{background:#ead9b0;padding:10px 14px;font-weight:700}
table{width:100%;border-collapse:collapse}th,td{text-align:left;vertical-align:top;padding:8px 6px;border-bottom:1px solid #cfd6cf}th{width:38%;font-weight:600}th span{display:block}th span[lang=ur]{text-align:left;font-weight:500}td{overflow-wrap:anywhere}
.text{white-space:pre-wrap}img{max-width:100%;max-height:520px;margin:8px 0;border:1px solid #cfd6cf}.foot{font-size:14px;color:#4a5f56;margin-top:28px}@media print{body{margin:0}img{break-inside:avoid}}</style></head><body>
${r.sample ? '<p class="sample">SAMPLE. Made up for a demonstration. <span lang="ur" dir="rtl">نمونہ، صرف دکھانے کے لیے۔</span></p>' : ''}
<h1>Price evidence summary</h1><p lang="ur" dir="rtl" style="font-size:22px;margin:0">نرخ کے ثبوت کا خلاصہ</p>
<p class="status">Saved on this device. Not submitted. <span lang="ur" dir="rtl">اس آلے پر محفوظ، جمع نہیں کروائی گئی۔</span>${r.status === 'corrected' ? '<br>The seller corrected this price. <span lang="ur" dir="rtl">دکاندار نے قیمت درست کر دی۔</span>' : ''}</p>
<table>${rows}</table>
<h2>Report</h2><div class="text" lang="en">${esc(r.text.en)}</div><h2 lang="ur" dir="rtl">رپورٹ</h2><div class="text" lang="ur" dir="rtl">${esc(r.text.ur)}</div>
${photos.length ? `<h2>Photos</h2>${photos.map((p, i) => `<img src="${p}" alt="Photo ${i + 1}">`).join('')}` : ''}
<p class="foot">Shop details, prices and photos were entered by the shopper and are not verified. Made with Sahi Daam on ${esc(strip(stampText(madeAt, 'en')))}. Reference ${esc(r.id.slice(-8))} is for this device only and is not a complaint number.</p></body></html>`
}
