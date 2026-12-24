import type { Bi } from '../core/money.ts'
import type { Category, Product, Variant } from '../core/types.ts'

const MASS = [250, 500, 750, 1000]
const v = (id: string, en: string, ur: string): Variant => ({ id, name: [en, ur] })
/** The everyday variety. Its name is left out of lists and receipts. */
const plain = (id: string, en: string, ur: string): Variant => ({ id, name: [en, ur], plain: true })

type Row = [id: string, name: Bi, aliases: string, variants?: Variant[], extra?: Partial<Product>]
const build = (cat: Category, rows: Row[]): Product[] =>
  rows.map(([id, name, aliases, variants, extra]) => ({
    id,
    cat,
    name,
    aliases: aliases.split('|'),
    kind: 'mass',
    unit: 'g',
    common: MASS,
    variants: variants ?? [v(id, 'Standard', 'عام')],
    ...extra,
  }))

const DOZEN: Partial<Product> = { kind: 'count', unit: 'dozen', common: [6, 12, 24] }
const PACK: Partial<Product> = { kind: 'pack', unit: 'pack', common: [1, 2, 3] }

export const PRODUCTS: Product[] = [
  ...build('grocery', [
    ['flour', ['Flour (atta)', 'آٹا'], 'flour|atta|aata|ata|آٹا|اٹا|آٹے', [v('flour', 'Loose flour', 'کھلا آٹا'), v('flour-bag', 'Government green bag', 'سرکاری سبز تھیلا')], { unit: 'kg', common: [1000, 5000, 10000, 20000] }],
    ['sugar', ['Sugar', 'چینی'], 'sugar|cheeni|chini|چینی', undefined, { common: [500, 1000, 2000, 5000] }],
    ['oil', ['Cooking oil', 'کوکنگ آئل'], 'oil|cooking oil|tel|teil|ghee oil|تیل|آئل|کوکنگ آئل', undefined, { kind: 'volume', unit: 'l', common: [1000, 3000, 5000] }],
    ['tea', ['Tea', 'چائے'], 'tea|chai|chaye|chay|patti|tea pack|چائے|چاۓ|پتی', [v('tea-250', '250 g pack', '250 گرام پیکٹ'), v('tea-other', 'Other pack', 'دوسرا پیکٹ')], PACK],
    ['milk', ['Fresh milk', 'دودھ'], 'milk|doodh|dudh|دودھ', undefined, { kind: 'volume', unit: 'l', common: [500, 1000, 2000] }],
    ['rice', ['Basmati rice', 'باسمتی چاول'], 'rice|chawal|chaawal|basmati|چاول|باسمتی', [v('rice', 'Super basmati, new crop', 'سپر باسمتی، نیا')], { common: [500, 1000, 2000, 5000] }],
    ['daal-chana', ['Chana lentils', 'دال چنا'], 'daal chana|dal chana|chana daal|chana dal|دال چنا', [v('daal-chana-fine', 'Fine', 'باریک'), v('daal-chana-special', 'Special', 'سپیشل')]],
    ['daal-masoor', ['Masoor lentils', 'دال مسور'], 'masoor|masoor daal|daal masoor|dal masoor|مسور|دال مسور', [v('daal-masoor', 'Imported, large', 'امپورٹڈ، موٹی')]],
    ['daal-mash', ['Mash lentils', 'دال ماش'], 'mash|daal mash|dal mash|ماش|دال ماش', [v('daal-mash-washed', 'Washed, imported', 'دھلی، امپورٹڈ'), v('daal-mash-skin', 'With skin, imported', 'چھلکے والی، امپورٹڈ')]],
    ['daal-moong', ['Moong lentils', 'مونگ دال'], 'moong|mong|daal moong|moong daal|مونگ|مونگ دال', [v('daal-moong', 'With skin', 'چھلکے والی')]],
    ['chana-black', ['Black chickpeas', 'کالا چنا'], 'kala chana|black chickpeas|black chana|کالا چنا|کالے چنے', [v('chana-black-large', 'Large, local', 'موٹا، لوکل'), v('chana-black-fine', 'Fine, local', 'باریک، لوکل')]],
    ['chana-white', ['White chickpeas', 'سفید چنا'], 'safaid chana|safed chana|white chickpeas|chickpeas|سفید چنا|سفید چنے', [v('chana-white', 'Imported, large', 'امپورٹڈ، موٹا')]],
    ['besan', ['Gram flour (besan)', 'بیسن'], 'besan|baisan|gram flour|بیسن'],
    ['biscuits', ['Biscuits', 'بسکٹ'], 'biscuit|biscuits|biskut|بسکٹ', undefined, PACK],
    ['soap', ['Soap', 'صابن'], 'soap|sabun|saabun|صابن', undefined, { ...PACK, unit: 'pack' }],
  ]),
  ...build('vegetable', [
    ['tomato', ['Tomatoes', 'ٹماٹر'], 'tomato|tomatoes|tamatar|tamater|timatar|ٹماٹر|ٹماٹروں', [plain('tomato-1', 'Main crop (ٹماٹر اول)', 'ٹماٹر اول'), v('tomato-2', 'Lower quality', 'دوم')]],
    ['onion', ['Onions', 'پیاز'], 'onion|onions|pyaaz|pyaz|piyaz|piaz|پیاز'],
    ['potato', ['Potatoes', 'آلو'], 'potato|potatoes|aloo|alu|aaloo|aalu|آلو', [plain('potato-new', 'New crop', 'نیا کچا چھلکا'), v('potato-sugarfree', 'Sugar-free', 'شوگر فری')]],
    ['garlic', ['Garlic', 'لہسن'], 'garlic|lehsan|lehsun|lahsan|لہسن', [v('garlic-desi', 'Local', 'دیسی'), v('garlic-harnai', 'Harnai', 'ہرنائی'), v('garlic-china', 'Chinese', 'چائینہ')], { common: [100, 250, 500, 1000] }],
    ['ginger', ['Ginger', 'ادرک'], 'ginger|adrak|adrik|ادرک', [v('ginger-china', 'Chinese', 'چائینہ'), v('ginger-thai', 'Thai', 'تھائی لینڈ')], { common: [100, 250, 500, 1000] }],
    ['chilli', ['Green chillies', 'سبز مرچ'], 'green chilli|green chillies|chilli|hari mirch|sabz mirch|mirch|سبز مرچ|ہری مرچ', undefined, { common: [100, 250, 500, 1000] }],
    ['cauliflower', ['Cauliflower', 'پھول گوبھی'], 'cauliflower|phool gobhi|gobhi|gobi|پھول گوبھی|گوبھی'],
    ['cabbage', ['Cabbage', 'بند گوبھی'], 'cabbage|band gobhi|بند گوبھی'],
    ['peas', ['Peas', 'مٹر'], 'peas|matar|mattar|مٹر'],
    ['carrot', ['Carrots', 'گاجر'], 'carrot|carrots|gajar|گاجر', [v('carrot-desi', 'Local', 'دیسی'), v('carrot-china', 'Chinese', 'چائینہ')]],
    ['spinach', ['Spinach', 'پالک'], 'spinach|palak|پالک', [v('spinach-farm', 'Farm', 'فارمی'), v('spinach-desi', 'Local', 'دیسی')]],
    ['brinjal', ['Brinjal', 'بینگن'], 'brinjal|eggplant|aubergine|baingan|bengan|بینگن'],
    ['okra', ['Okra', 'بھنڈی'], 'okra|bhindi|ladyfinger|بھنڈی'],
    ['cucumber', ['Cucumber', 'کھیرا'], 'cucumber|kheera|khira|کھیرا'],
    ['capsicum', ['Capsicum', 'شملہ مرچ'], 'capsicum|bell pepper|shimla mirch|شملہ مرچ'],
    ['turnip', ['Turnip', 'شلجم'], 'turnip|shaljam|شلجم'],
    ['radish', ['Radish', 'مولی'], 'radish|mooli|muli|مولی'],
    ['lemon', ['Lemons', 'لیموں'], 'lemon|lemons|nimbu|leemu|limu|لیموں', undefined, { common: [100, 250, 500, 1000] }],
    ['methi', ['Fenugreek', 'میتھی'], 'methi|fenugreek|میتھی'],
    ['saag', ['Mustard greens', 'ساگ'], 'saag|sarson|mustard greens|ساگ'],
    ['karela', ['Bitter gourd', 'کریلا'], 'karela|bitter gourd|کریلا'],
    ['arvi', ['Taro root', 'اروی'], 'arvi|arbi|taro|اروی'],
    ['lauki', ['Bottle gourd', 'گھیا کدو'], 'lauki|ghia|kaddu|bottle gourd|گھیا|کدو|لوکی'],
  ]),
  ...build('fruit', [
    ['apple', ['Apples', 'سیب'], 'apple|apples|saib|seb|sev|سیب', [v('apple-kala-plain', 'Kala Kulu, plains', 'کالا کولو میدانی'), v('apple-kala-hill', 'Kala Kulu, hills', 'کالا کولو پہاڑی'), v('apple-kala-special', 'Kala Kulu, hills special', 'کالا کولو پہاڑی سپیشل'), v('apple-white', 'White, new', 'سفید نیا'), v('apple-irani', 'Irani', 'ایرانی')], { common: [500, 1000, 1500, 2000] }],
    ['banana', ['Bananas', 'کیلا'], 'banana|bananas|kela|kaila|kele|کیلا|کیلے', [plain('banana-1', 'Main crop (کیلا اول)', 'کیلا اول'), v('banana-2', 'Lower quality', 'دوم')], DOZEN],
    ['guava', ['Guava', 'امرود'], 'guava|amrood|amrud|امرود'],
    ['kinnow', ['Kinnow', 'کنو'], 'kinnow|kinno|kinu|orange|oranges|کنو|کینو', [plain('kinnow-1', 'Main crop (کنو اول)', 'کنو اول'), v('kinnow-2', 'Lower quality', 'دوم')], DOZEN],
    ['fruiter', ['Fruiter', 'فروٹر'], 'fruiter|فروٹر', [v('fruiter', 'Standard', 'عام'), v('fruiter-special', 'Special', 'سپیشل')], DOZEN],
    ['musambi', ['Musambi', 'مسمی'], 'musambi|mosambi|mosami|مسمی|موسمی', undefined, DOZEN],
    ['malta', ['Malta orange', 'مالٹا'], 'malta|مالٹا', [v('malta', 'Shakri', 'شکری')], DOZEN],
    ['grapes', ['Grapes', 'انگور'], 'grapes|angoor|angur|انگور', [v('grapes-white', 'White, large', 'سفید موٹا'), v('grapes-black', 'Black', 'کالا'), v('grapes-gola', 'Gola', 'گولہ'), v('grapes-sundar', 'Sundar Khani', 'سندر خانی'), v('grapes-toffee', 'Toffee', 'ٹافی')]],
    ['pomegranate', ['Pomegranate', 'انار'], 'pomegranate|anaar|anar|انار', [v('pomegranate-kandahari', 'Kandahari', 'قندھاری'), v('pomegranate-danedar', 'Danedar', 'دانے دار')]],
    ['papaya', ['Papaya', 'پپیتا'], 'papaya|papita|پپیتا'],
    ['chikoo', ['Sapodilla', 'چیکو'], 'chikoo|chiku|cheeku|sapodilla|چیکو'],
    ['melon', ['Melon', 'خربوزہ'], 'melon|kharbooza|kharbuza|خربوزہ'],
    ['pear', ['Pears', 'ناشپاتی'], 'pear|pears|nashpati|ناشپاتی', [v('pear-china', 'Chinese', 'چائینہ')]],
    ['dates', ['Dates', 'کھجور'], 'dates|khajoor|khajur|کھجور', [v('dates-aseel', 'Aseel', 'اصیل'), v('dates-iraqi', 'Iraqi', 'عراقی'), v('dates-irani', 'Irani', 'ایرانی')], { common: [250, 500, 1000] }],
    ['sweet-potato', ['Sweet potato', 'شکر قندی'], 'sweet potato|shakarkandi|shakar qandi|شکر قندی'],
    ['grapefruit', ['Grapefruit', 'گریپ فروٹ'], 'grapefruit|گریپ فروٹ', undefined, { kind: 'count', unit: 'piece', common: [1, 2, 4] }],
    ['coconut', ['Coconut', 'ناریل'], 'coconut|nariyal|nariyel|ناریل', undefined, { kind: 'count', unit: 'piece', common: [1, 2] }],
  ]),
]

const byId = new Map(PRODUCTS.map((p) => [p.id, p]))
export const product = (id: string | null | undefined): Product | undefined => (id ? byId.get(id) : undefined)
export const variantOf = (id: string | null | undefined, variantId: string | null | undefined): Variant | undefined =>
  product(id)?.variants.find((x) => x.id === variantId)

/** Full display name, with the variety only when there is a real choice. */
export function itemName(id: string, variantId: string | null): Bi {
  const p = product(id)
  if (!p) return [id, id]
  const x = p.variants.find((q) => q.id === variantId)
  if (!x || x.plain || p.variants.length < 2) return p.name
  return [`${p.name[0]}, ${x.name[0].charAt(0).toLowerCase()}${x.name[0].slice(1)}`, `${p.name[1]}، ${x.name[1]}`]
}

const fold = (s: string) =>
  s
    .toLowerCase()
    .replace(/[ًٌٍَُِّْ]/g, '')
    .replace(/ي/g, 'ی')
    .replace(/ك/g, 'ک')
    .trim()

/** Finds products by English, Urdu or Roman Urdu name. Best matches first. */
export function searchProducts(q: string, cat?: Category): Product[] {
  const n = fold(q)
  const pool = cat ? PRODUCTS.filter((p) => p.cat === cat) : PRODUCTS
  if (!n) return pool
  const rank = (p: Product) => {
    const names = [p.name[0], p.name[1], ...p.aliases, ...p.variants.flatMap((x) => [x.name[0], x.name[1]])].map(fold)
    if (names.some((x) => x === n)) return 0
    if (names.some((x) => x.startsWith(n))) return 1
    if (n.length > 1 && names.some((x) => x.includes(n))) return 2
    return 9
  }
  return pool
    .map((p) => [rank(p), p] as const)
    .filter(([r]) => r < 9)
    .sort((a, b) => a[0] - b[0])
    .map(([, p]) => p)
}

export { fold }
export const itemOk = (id: string, variantId: string): boolean => !!variantOf(id, variantId)
