// The offline shopping helper: works out what was asked, then answers with the same functions the screens use.
import { product } from '../data/catalog.ts'
import { asciiDigits, lineTotal, perText, PRICE_UNIT, rateFor, rs, type Bi } from './money.ts'
import { budgetState, explain, findLine, fits, listedRate, previewPrice, previewQuantity, scanDetails, storesNear, suggestionList, type Context, type Outcome } from './tools.ts'
import { understand } from './understand.ts'

export type Memory = {
  focus: string | null
  pending: { kind: 'basis'; paisa: number; product: string | null } | { kind: 'price'; product: string } | null
}
export type Answer = Outcome & { memory: Memory; chips: Bi[]; understood: boolean }

const CHIP = {
  why: ['Why this difference?', 'یہ فرق کیوں ہے؟'],
  half: ['What if I buy half a kilo?', 'اگر آدھا کلو لوں تو؟'],
  budget: ['How much money is left?', 'کتنے پیسے باقی ہیں؟'],
  fit: ['How many grams fit my budget?', 'باقی پیسوں میں کتنے گرام آئیں گے؟'],
  cheaper: ['Where is it cheaper?', 'سستا کہاں ہے؟'],
  rate: ["What is today's onion rate?", 'آج پیاز کا نرخ کیا ہے؟'],
  source: ['Where does this rate come from?', 'یہ نرخ کہاں سے آیا؟'],
} satisfies Record<string, Bi>

const plain = (text: Bi, more: Partial<Outcome> = {}): Outcome => ({ facts: {}, text, cards: [], changes: [], opens: [], ...more })

export function answer(input: string, c: Context, m: Memory): Answer {
  const u = understand(input)
  const named = u.products[0] ?? null
  const focus = named ?? m.focus ?? c.open?.productId ?? null
  const done = (o: Outcome, more: Partial<Answer> = {}): Answer => ({ ...o, memory: { focus, pending: null }, chips: chipsFor(c), understood: true, ...more })
  const kindOf = (id: string | null) => (id && (findLine(c, id)?.qty.kind ?? product(id)?.kind)) || 'mass'

  // A short reply to our own question comes first.
  if (m.pending?.kind === 'basis') {
    const basis = u.basisOnly ?? (u.quote?.basis === 'whole' ? 'whole' : null)
    if (basis) {
      const id = m.pending.product ?? focus
      const quote = basis === 'whole' ? { basis, paisa: m.pending.paisa } as const : { basis, rate: rateFor(m.pending.paisa, PRICE_UNIT[kindOf(id)]) } as const
      return done(previewPrice(c, id, quote), { memory: { focus: id, pending: null } })
    }
  }
  const askBasis = (paisa: number, id: string | null): Answer => {
    const unit = perText(rateFor(paisa, PRICE_UNIT[kindOf(id)]), 'en')
    const unitUr = perText(rateFor(paisa, PRICE_UNIT[kindOf(id)]), 'ur')
    return done(plain([`Is ${rs(paisa, 'en')} ${unit}, or for the whole bag?`, `${rs(paisa, 'ur')} ${unitUr} ہے یا پوری تھیلی کے؟`]), {
      memory: { focus: id, pending: { kind: 'basis', paisa, product: id } },
      chips: [[unit[0]!.toUpperCase() + unit.slice(1), unitUr], ['Whole bag', 'پوری تھیلی']],
    })
  }

  switch (u.intent) {
    case 'greet':
      return done(plain(['Hello. Tell me an item and its price, or ask what something should cost.', 'السلام علیکم۔ چیز اور اس کی قیمت بتائیں، یا پوچھیں کہ کتنے کی ہونی چاہیے۔']))
    case 'help':
      return done(plain(['I can check a price against the listed rate, work out other quantities, see what fits your budget, compare saved shop prices and help with a report.', 'میں نرخ کا موازنہ، دوسری مقدار کا حساب، بجٹ میں کیا آئے گا، محفوظ دکانوں کی قیمتیں اور رپورٹ میں مدد کر سکتا ہوں۔']))
    case 'why':
      return done(explain(c, named ?? (m.focus && findLine(c, m.focus) ? m.focus : null)))
    case 'what-if':
      if (u.quote) return done(previewPrice(c, focus, u.quote, u.qty))
      if (u.bareAmount !== null && !u.qty) return askBasis(u.bareAmount, focus)
      if (u.qty) return done(previewQuantity(c, pick(c, focus, u.qty.value.kind), u.qty.value.base, u.qty.unit))
      break
    case 'fit': {
      // The last item named is the one being asked about: "tea too, how many grams of tomatoes?"
      const target = u.products.at(-1) ?? pick(c, focus, 'mass')
      if (!target) return done(plain(['Which item do you mean?', 'کس چیز کا پوچھنا ہے؟']))
      return done(fits(c, target, u.products), { memory: { focus: target, pending: null } })
    }
    case 'quote':
      if (u.quote) return done(previewPrice(c, focus, u.quote, u.qty))
      if (u.bareAmount !== null) return askBasis(u.bareAmount, focus)
      break
    case 'basis':
      if (u.bareAmount !== null) return askBasis(u.bareAmount, focus)
      break
    case 'rate':
      if (focus) return done(listedRate(c, focus))
      break
    case 'source':
      if (focus) {
        const r = listedRate(c, focus)
        return done({ ...r, opens: [{ screen: 'source' }] })
      }
      return done(plain(['Every rate shows its notice, date and grade. Open the source to see the original list.', 'ہر نرخ کے ساتھ اس کا نوٹس، تاریخ اور درجہ لکھا ہے۔ اصل فہرست دیکھنے کے لیے ماخذ کھولیں۔'], { opens: [{ screen: 'source' }] }))
    case 'budget':
    case 'total':
      return done(budgetState(c))
    case 'stores':
      return done(storesNear(c))
    case 'dates':
      return done(scanDetails(c, named))
    case 'suggest':
      return done(suggestionList(c))
    case 'report':
      return done(plain(['I can prepare a report from your saved comparison. You check every word, and nothing is sent from here.', 'آپ کے محفوظ موازنے سے رپورٹ تیار ہو سکتی ہے۔ ہر لفظ پہلے آپ کے سامنے ہوگا، یہاں سے کچھ نہیں بھیجا جاتا۔'], { opens: [{ screen: 'report', lineId: (focus && findLine(c, focus)?.id) || undefined }] }))
    case 'scan':
      return done(plain(['Open the scanner to photograph produce or a package label.', 'پھل، سبزی یا پیکٹ کی تصویر لینے کے لیے سکینر کھولیں۔'], { opens: [{ screen: 'scan' }] }))
    case 'slip':
      return done(plain(['Show this slip to the seller and ask to check the rate together.', 'یہ پرچی دکاندار کو دکھائیں اور مل کر نرخ دیکھنے کو کہیں۔'], { opens: [{ screen: 'show-shopkeeper', lineId: (focus && findLine(c, focus)?.id) || undefined }] }))
    case 'pay':
      return done(plain(['You pay the cashier yourself. Review the basket first, then confirm after paying.', 'ادائیگی خود کیشئر کو کرنی ہے۔ پہلے ٹوکری دیکھ لیں، پھر ادائیگی کے بعد تصدیق کریں۔'], { opens: [{ screen: 'basket' }] }))
    case 'add':
    case 'remove': {
      if (!named) break
      const l = c.trip.lines.find((x) => x.productId === named)
      if (u.intent === 'remove') {
        return l
          ? done(plain([`Remove ${l.name[0]} from the basket?`, `کیا ${l.name[1]} ٹوکری سے نکال دیں؟`], { changes: [{ label: ['Remove it', 'نکال دیں'], change: { kind: 'remove', lineId: l.id } }] }))
          : done(plain([`${product(named)!.name[0]} is not in your basket.`, `${product(named)!.name[1]} آپ کی ٹوکری میں نہیں ہے۔`]))
      }
      const draft = { productId: named, ...(u.qty ? { unit: u.qty.unit, qtyText: String(u.qty.value.base / (u.qty.unit === 'kg' || u.qty.unit === 'l' ? 1000 : u.qty.unit === 'dozen' ? 12 : 1)) } : {}), ...(u.quote ? { basis: u.quote.basis, quoteText: String((u.quote.basis === 'whole' ? u.quote.paisa : u.quote.rate.paisa) / 100) } : {}) }
      return done(plain([`I have filled in a slip for ${product(named)!.name[0]}. Check it, then add it.`, `${product(named)!.name[1]} کی پرچی بھر دی ہے۔ دیکھ کر شامل کریں۔`], { opens: [{ screen: 'slip', draft }] }))
    }
  }
  return {
    ...plain(['I did not follow that. Try an item and a price, such as "tomatoes 160 per kilo", or pick a question below.', 'میں سمجھ نہیں سکا۔ چیز اور قیمت لکھیں، جیسے "ٹماٹر 160 روپے کلو"، یا نیچے سے سوال چنیں۔']),
    memory: m,
    chips: chipsFor(c),
    understood: false,
  }
}

/** Uses the item in focus if the units fit, otherwise the most recent item that does. */
function pick(c: Context, focus: string | null, kind: string): string | null {
  const l = focus ? findLine(c, focus) : null
  if (l && l.qty.kind === kind) return focus
  const all = [...(c.open ? [c.open] : []), ...[...c.trip.lines].reverse()]
  return all.find((x) => x.qty.kind === kind && x.productId)?.productId ?? focus
}

export function chipsFor(c: Context): Bi[] {
  const items = [...(c.open ? [c.open] : []), ...c.trip.lines]
  const gap = items.some((l) => l.reference && l.quote && lineTotal(l.quote, l.qty) !== lineTotal({ basis: 'rate', rate: l.reference.rate }, l.qty))
  if (gap && c.budget.set) return [CHIP.why, CHIP.half, CHIP.fit, CHIP.budget]
  if (items.length) return [CHIP.budget, CHIP.cheaper, CHIP.source, CHIP.rate]
  return [CHIP.rate, CHIP.cheaper, CHIP.budget]
}

const numbers = (s: string): string[] => (asciiDigits(s).replace(/[⁦-⁩]/g, '').match(/\d[\d,]*(?:\.\d+)?/g) ?? []).map((n) => String(Number(n.replaceAll(',', ''))))
/** A live model may only repeat figures that came from the app or from the shopper. */
export function onlyKnownNumbers(reply: string, sources: string[]): boolean {
  const known = new Set(sources.flatMap(numbers))
  return numbers(reply).every((n) => known.has(n))
}
