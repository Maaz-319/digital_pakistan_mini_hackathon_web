// Reads everyday shopping sentences in English, Urdu and Roman Urdu without any network.
import { asciiDigits, parsePaisa, rateFor, UNITS, type Quantity, type Quote, type Unit } from './money.ts'
import { fold, PRODUCTS } from '../data/catalog.ts'

export type Intent =
  | 'why' | 'what-if' | 'fit' | 'quote' | 'rate' | 'budget' | 'stores' | 'dates' | 'add' | 'remove'
  | 'report' | 'scan' | 'source' | 'suggest' | 'total' | 'slip' | 'pay' | 'help' | 'greet' | 'basis' | 'unknown'

export type Understood = {
  intent: Intent
  products: string[]
  qty: { value: Quantity; unit: Unit } | null
  /** A price with its basis, or a bare amount whose basis is still unknown. */
  quote: Quote | null
  bareAmount: number | null
  basisOnly: 'rate' | 'whole' | null
}

const W = (s: string) => new RegExp(`(?<![\\p{L}\\p{N}])(?:${s})(?![\\p{L}\\p{N}])`, 'iu')
const KILO = 'kilo(?:gram)?s?|kg|kgs|کلو(?:گرام)?|کے جی'
const GRAM = 'grams?|gm|gms|g|گرام'
const FRACTIONS: [RegExp, number][] = [
  [W(`(?:aadh?a|adha|half(?: a)?|آدھا|ادھا|نصف) *(?:${KILO})`), 500],
  [W(`(?:paun[ae]?|poun[ae]?|پونا|پون|پونے|three[- ]quarters?(?: of)?(?: a)?) *(?:${KILO})`), 750],
  [W(`(?:sawa|سوا) *(?:${KILO})`), 1250],
  [W(`(?:derh|dedh|dairh|ڈیڑھ|one and a half) *(?:${KILO})`), 1500],
  [W(`(?:dhai|dhaai|ڈھائی|اڑھائی|two and a half) *(?:${KILO})`), 2500],
  [W(`(?:aadha|adha|آدھا) *(?:pao|pau|پاؤ|پاو)`), 125],
  [W(`(?:teen|3|تین) *(?:pao|pau|پاؤ|پاو)`), 750],
  [W(`(?:do|2|دو) *(?:pao|pau|پاؤ|پاو)`), 500],
  [W(`(?:ek |aik |ایک )?(?:pao|pau|پاؤ|پاو)|quarter(?: of)?(?: a)? *(?:${KILO})`), 250],
]
const NUMBER_WORDS: [RegExp, string][] = [
  [W('ek|aik|one|ایک'), '1'], [W('do|two|دو'), '2'], [W('teen|three|تین'), '3'], [W('char|chaar|four|چار'), '4'], [W('paanch|panch|five|پانچ'), '5'], [W('das|ten|دس'), '10'],
]
const N = '(\\d[\\d,]*(?:\\.\\d+)?)'
const RUPEE = '(?:rs\\.?|pkr|rupees?|rupay|rupaye|rupe|روپے|روپیہ|روپئے|₨)'
const PER = '(?:per|a|an|fi|\\/|ka|ke|ki|فی|کا|کے|کی|میں|mein|me)'
const has = (t: string, ...words: string[]) => W(words.join('|')).test(t)

export function understand(input: string): Understood {
  let t = fold(asciiDigits(input)).replace(/[؟?!۔،;]+/g, ' ').replace(/\s+/g, ' ').trim()
  const u: Understood = { intent: 'unknown', products: findProducts(t), qty: null, quote: null, bareAmount: null, basisOnly: null }
  const whole = has(t, 'whole', 'total', 'altogether', 'poor[aei]', 'kul', 'saar[aei]', 'thail[aei]', 'bag', 'pura thela', 'پورے', 'پورا', 'پوری', 'کل', 'سارا', 'ساری', 'تھیلی', 'تھیلا', 'تھیلے')

  // Prices first, so "160 per kilo" is never read as a weight of 160 kilos.
  const units: [string, Unit][] = [[KILO, 'kg'], ['dozens?|darjan|درجن', 'dozen'], ['litres?|liters?|litre|ltr|لیٹر|لٹر', 'l'], ['packs?|packets?|pack|dabba|dibba|پیکٹ|ڈبہ|ڈبا', 'pack'], ['pieces?|adad|عدد', 'piece']]
  for (const [names, unit] of units) {
    const patterns = [
      new RegExp(`(?:${RUPEE} *)?${N} *${RUPEE}? *(?:\\/-)? *${PER} *(?:${names})(?![\\p{L}])`, 'iu'),
      new RegExp(`${RUPEE} *${N} *(?:${names})(?![\\p{L}])`, 'iu'),
      new RegExp(`${N} *${RUPEE} *(?:${names})(?![\\p{L}])`, 'iu'),
      new RegExp(`(?<![\\p{L}])${PER} *(?:${names}) *${RUPEE}? *${N}`, 'iu'),
    ]
    for (const p of patterns) {
      const m = p.exec(t)
      const v = m && parsePaisa(m[1]!)
      if (m && v && v.ok) {
        u.quote = { basis: 'rate', rate: rateFor(v.value, unit) }
        t = t.replace(m[0], ' ')
        break
      }
    }
    if (u.quote) break
  }

  for (const [re, grams] of FRACTIONS) {
    if (!u.qty && re.test(t)) {
      u.qty = { value: { kind: 'mass', base: grams }, unit: grams >= 1000 ? 'kg' : 'g' }
      t = t.replace(re, ' ')
    }
  }
  if (!u.qty) {
    let q = t
    for (const [re, d] of NUMBER_WORDS) q = q.replace(new RegExp(`${re.source}(?= *(?:${KILO}|${GRAM}|dozen|darjan|درجن|litre|liter|لیٹر|pack|packet|پیکٹ))`, 'iu'), d)
    const sizes: [string, Unit][] = [[KILO, 'kg'], [GRAM, 'g'], ['dozens?|darjan|درجن', 'dozen'], ['litres?|liters?|ltr|لیٹر|لٹر', 'l'], ['ml|ملی لیٹر', 'ml'], ['packs?|packets?|پیکٹ', 'pack'], ['pieces?|adad|عدد', 'piece']]
    for (const [names, unit] of sizes) {
      const m = new RegExp(`${N} *(?:${names})(?![\\p{L}])`, 'iu').exec(q)
      if (!m) continue
      const base = Number(m[1]!.replaceAll(',', '')) * UNITS[unit].factor
      if (Number.isInteger(base) && base > 0 && base <= 1_000_000) {
        u.qty = { value: { kind: UNITS[unit].kind, base }, unit }
        t = q.replace(m[0], ' ')
        break
      }
    }
  }
  if (!u.quote) {
    const m = new RegExp(`${RUPEE} *${N}|${N} *${RUPEE}`, 'iu').exec(t) ?? (u.products.length || whole ? new RegExp(`(?<![\\p{L}\\d.])${N}(?![\\p{L}\\d])`, 'iu').exec(t) : null)
    const v = m && parsePaisa((m[1] ?? m[2])!)
    if (v && v.ok) {
      if (whole) u.quote = { basis: 'whole', paisa: v.value }
      else u.bareAmount = v.value
    }
  }
  if (!u.quote && u.bareAmount === null && !u.qty) {
    if (whole) u.basisOnly = 'whole'
    else if (has(t, `(?:per|fi|فی|ek|ایک)? *(?:${KILO})`)) u.basisOnly = 'rate'
  }
  u.intent = intentOf(t, u)
  return u
}

function intentOf(t: string, u: Understood): Intent {
  const money = has(t, 'budget', 'bajat', 'بجٹ', 'money left', 'paisa', 'paise', 'paisay', 'پیسے', 'پیسوں', 'rakam', 'رقم')
  const how = has(t, 'how much', 'how many', 'kitn[aei]', 'کتنا', 'کتنے', 'کتنی')
  const left = has(t, 'left', 'remaining', 'remain', 'baq[iy]', 'baaqi', 'bach[aei]?', 'bache', 'باقی', 'بچے', 'بچا', 'بچتے', 'بچیں')
  if (has(t, 'expiry', 'expire[sd]?', 'expiring', 'best before', 'fresh', 'taaz[aei]', 'taza', 'shelf life', 'kab tak', 'معیاد', 'میعاد', 'ایکسپائری', 'تازہ', 'تازگی', 'کب تک', 'خراب')) return 'dates'
  if (has(t, 'report', 'complain', 'complaint', 'shikayat', 'شکایت', 'رپورٹ', 'hoarding', 'ذخیرہ اندوزی', 'zakhira')) return 'report'
  if ((how || has(t, 'fit', 'afford', 'can i buy', 'le sakt[aei]', 'لے سکتی', 'لے سکتا', 'لے سکتے', 'خرید سکتی', 'خرید سکتا')) && (left || money || has(t, 'gram', 'grams', 'گرام')) && (u.products.length || has(t, 'gram', 'grams', 'گرام', 'afford', 'buy', 'لے سکتی', 'لے سکتا'))) return 'fit'
  if (has(t, 'what if', 'instead', 'agar', 'اگر', 'if i (?:buy|take|get)', 'suppose', 'loon to', 'lun to', 'لوں تو', 'کروں تو') && (u.qty || u.quote || u.bareAmount !== null)) return 'what-if'
  if (has(t, 'why', 'kyun', 'kyon', 'kiyun', 'kiun', 'کیوں', 'difference', 'farq', 'فرق', 'explain', 'samjha', 'سمجھا', 'سمجھائیں')) return 'why'
  if (has(t, 'source', 'official', 'notice', 'kahan se', 'proof', 'سرکاری', 'ماخذ', 'کہاں سے', 'نوٹس', 'who set', 'kis ne')) return 'source'
  if (has(t, 'where', 'nearby', 'nearest', 'cheap(?:er|est)?', 'sast[aei]', 'shops?', 'stores?', 'dukaan', 'dukan', 'kahan', 'سستا', 'سستی', 'سستے', 'قریب', 'قریبی', 'کہاں', 'دکانیں', 'direction', 'directions', 'raasta', 'راستہ')) return 'stores'
  if (has(t, 'remove', 'delete', 'nikal', 'nikaal', 'hata', 'نکال', 'ہٹا', 'ختم کر')) return 'remove'
  if (has(t, 'scan', 'photo', 'camera', 'picture', 'tasveer', 'سکین', 'اسکین', 'تصویر', 'کیمرہ')) return 'scan'
  if (has(t, 'cashier', 'pay', 'checkout', 'کیشئر', 'ادائیگی', 'paid')) return 'pay'
  if (has(t, 'suggest', 'recommend', 'what else', 'aur kya', 'mashwara', 'مشورہ', 'اور کیا', 'تجویز', 'cut', 'reduce', 'kam kar', 'کم کر')) return 'suggest'
  if (has(t, 'show (?:the )?(?:shopkeeper|seller)', 'recheck', 'dukandar ko', 'دکاندار کو', 'دوبارہ دیکھ')) return 'slip'
  if (money || (left && how) || left) return 'budget'
  if (has(t, 'add', 'daal do', 'dal do', 'daalo', 'shamil', 'ڈال', 'شامل', 'چاہیے', 'chahiye', 'chahiyay', 'لینی ہے', 'لینا ہے', 'leni hai', 'lena hai') && u.products.length) return 'add'
  if (u.quote || u.bareAmount !== null) return u.products.length || u.quote ? 'quote' : 'basis'
  if (u.basisOnly) return 'basis'
  if (has(t, 'rate', 'price', 'cost', 'nirkh', 'qeemat', 'qimat', 'daam', 'bhao', 'نرخ', 'قیمت', 'دام', 'بھاؤ', 'ریٹ')) return u.products.length ? 'rate' : 'total'
  if (has(t, 'total', 'basket', 'cart', 'kul', 'ٹوکری', 'کل', 'میزان')) return 'total'
  if (has(t, 'help', 'madad', 'مدد', 'how does', 'kaise', 'کیسے')) return 'help'
  if (u.qty) return 'what-if'
  if (u.products.length) return 'rate'
  if (has(t, 'hi', 'hello', 'hey', 'salam', 'salaam', 'assalam', 'السلام', 'سلام', 'aoa')) return 'greet'
  return 'unknown'
}

const NAMES = PRODUCTS.flatMap((p) => [p.name[0], p.name[1], ...p.aliases].map((a) => [fold(a), p.id] as const)).sort((a, b) => b[0].length - a[0].length)

/** Longest names first, so "sweet potato" is never read as "potato". Order follows the sentence. */
export function findProducts(text: string): string[] {
  let t = ` ${fold(text)} `
  const found: [number, string][] = []
  for (const [name, id] of NAMES) {
    const m = new RegExp(`(?<![\\p{L}\\p{N}])${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![\\p{L}\\p{N}])`, 'iu').exec(t)
    if (!m) continue
    found.push([m.index, id])
    t = t.slice(0, m.index) + ' '.repeat(m[0].length) + t.slice(m.index + m[0].length)
  }
  return [...new Set(found.sort((a, b) => a[0] - b[0]).map(([, id]) => id))]
}
