// Turns the OpenStreetMap extracts in assets-src/ into a small catalogue. No prices are attached to any real shop.
import { readFileSync, writeFileSync } from 'node:fs'
const shops = JSON.parse(readFileSync('assets-src/osm-lahore-shops.json', 'utf8'))
const areasRaw = JSON.parse(readFileSync('assets-src/osm-lahore-areas.json', 'utf8'))
const skip = /pan (shop|wala)|shell|شیل|chen one|cooler|paint|plastic|herbal|value glass|japan store|business|busniss|tech mart|trading co|^department|csd department|liberty heights|shopping (jin|market|center)|container market|cb plaza|bakers$|bakery$|^imran|grocerz pia|canteen|cloth|flower|mobile|optical|marble|bird|carts|bridal|cinema|landa|fiber|utility store|cybermart|cctv|hitec|wmh|etihad|distributor|fish|gate$|saha?b$|time out|^noor$|dera$|falooda|ice lands|bakar mandi|barah? market|mall$/i
const KIND = { supermarket: ['Supermarket', 'سپر مارکیٹ'], department_store: ['Department store', 'ڈیپارٹمنٹل سٹور'], convenience: ['Grocery shop', 'کریانہ دکان'], general: ['Grocery shop', 'کریانہ دکان'], grocery: ['Grocery shop', 'کریانہ دکان'], wholesale: ['Supermarket', 'سپر مارکیٹ'], dairy: ['Milk shop', 'دودھ کی دکان'], marketplace: ['Market', 'بازار'], greengrocer: ['Fruit and vegetable shop', 'پھل اور سبزی کی دکان'] }
const AREAS = [
  ['Anarkali', 'انارکلی', 31.5679, 74.3074], ['Baghbanpura', 'باغبانپورہ', 31.5845, 74.3767], ['Cavalry Ground', 'کیولری گراؤنڈ', 31.5013, 74.3679],
  ['Dharampura', 'دھرم پورہ', 31.5526, 74.3652], ['DHA', 'ڈی ایچ اے', 31.4716, 74.3816], ['DHA Phase 5', 'ڈی ایچ اے فیز 5', 31.4576, 74.3955], ['DHA Phase 6', 'ڈی ایچ اے فیز 6', 31.4716, 74.4511],
  ['Garden Town', 'گارڈن ٹاؤن', 31.5017, 74.3248], ['Green Town', 'گرین ٹاؤن', 31.4321, 74.3075], ['Gulberg', 'گلبرگ', 31.512, 74.343], ['Ichhra', 'اچھرہ', 31.5306, 74.319],
  ['Islampura', 'اسلام پورہ', 31.5657, 74.2938], ['Johar Town', 'جوہر ٹاؤن', 31.4632, 74.2939], ['Kot Lakhpat', 'کوٹ لکھپت', 31.4664, 74.3383], ['Mozang', 'مزنگ', 31.5537, 74.3141],
  ['Mughalpura', 'مغلپورہ', 31.5649, 74.3786], ['Sabzazar', 'سبزہ زار', 31.5218, 74.2701], ['Saddar', 'صدر', 31.55, 74.3802], ['Samanabad', 'سمن آباد', 31.5395, 74.3017], ['Shad Bagh', 'شاد باغ', 31.5995, 74.338],
  ['Shadman', 'شادمان', 31.5402, 74.327], ['Shahdara', 'شاہدرہ', 31.6285, 74.305], ['Township', 'ٹاؤن شپ', 31.4565, 74.3201], ['Valencia', 'ویلنشیا', 31.4067, 74.2583], ['Walled City', 'اندرون شہر', 31.5832, 74.3185], ['Walton', 'والٹن', 31.4873, 74.3617], ['Wapda Town', 'واپڈا ٹاؤن', 31.4369, 74.27],
]
const MALL = ['Shopping mall', 'شاپنگ مال'], BIG = ['Supermarket', 'سپر مارکیٹ']
/** Well-known places people ask for. The key is the OpenStreetMap number, which gives the position. The name is the one Google Maps lists today. */
const KNOWN = {
  n5075321621: ['Carrefour - Packages Mall', 'کارفور، پیکجز مال', BIG], n5267980953: ['Carrefour - Emporium Mall', 'کارفور، ایمپوریم مال', BIG], w1538440166: ['Carrefour - DHA Phase 7', 'کارفور، ڈی ایچ اے فیز 7', BIG],
  n5271843719: ['Al Fatah Exclusive Mall - Hussain Chowk', 'الفتح، حسین چوک', MALL], n5510308721: ['Al Fatah - Wapda Town', 'الفتح، واپڈا ٹاؤن', BIG],
  n4632114489: ['Emporium Mall', 'ایمپوریم مال', MALL], n5096092621: ['Packages Mall', 'پیکجز مال', MALL], n5263722491: ['Fortress Square Mall', 'فورٹریس سکوائر مال', MALL], n2944220310: ['Mall of Lahore', 'مال آف لاہور', MALL],
  w544513085: ['Amanah Mall', 'امانہ مال', MALL], n5271802175: ['Xinhua Mall', 'شنہوا مال', MALL], w1361438542: ['Dolmen Mall', 'ڈولمن مال', MALL], n5252199924: ['Pace Shopping Mall', 'پیس شاپنگ مال', MALL], n2953190108: ['Panorama Shopping Centre', 'پینوراما شاپنگ سینٹر', MALL],
}
/** Open branches that OpenStreetMap does not hold yet. Only the neighbourhood is known, so their distance is shown as "about". */
const ABOUT = [['Al Fatah - Shadman', 'الفتح، شادمان', 'Shadman'], ['Al Fatah - Johar Town', 'الفتح، جوہر ٹاؤن', 'Johar Town']]
const rank = (la, lo) => AREAS.map((a) => [Math.hypot((a[2] - la) * 111.2, (a[3] - lo) * 94.8), a]).sort((a, b) => a[0] - b[0])[0]
const plain = (x) => x.toLowerCase().replace(/[^a-z0-9\u0600-\u06ff]+/g, ' ').trim()
const found = shops.elements.filter((e) => e.tags.name && KIND[e.tags.shop ?? e.tags.amenity])
const times = {}
for (const e of found) times[plain(e.tags['name:en'] || e.tags.name)] = (times[plain(e.tags['name:en'] || e.tags.name)] ?? 0) + 1
const out = []
const place = (name, ur, kind, id, lat, lng, more) => {
  const a = rank(lat, lng)[1]
  out.push({ id, name: [name, ur], kind, area: [`Near ${a[0]}`, `${a[1]} کے قریب`], lat, lng, find: `${name}, Lahore, Pakistan`, ...more })
}
for (const e of JSON.parse(readFileSync('assets-src/osm-lahore-malls.json', 'utf8'))) {
  const k = KNOWN[e.type[0] + e.id]
  if (k && !out.some((o) => o.name[0] === k[0])) place(k[0], k[1], k[2], `osm-${e.type[0]}${e.id}`, +(e.lat ?? e.center.lat).toFixed(5), +(e.lon ?? e.center.lon).toFixed(5))
}
if (out.length !== Object.keys(KNOWN).length) throw new Error('A well-known place is missing from the extract.')
for (const [en, ur, area] of ABOUT) {
  const a = AREAS.find((x) => x[0] === area)
  place(en, ur, BIG, `area-${plain(en).replaceAll(' ', '-')}`, a[2], a[3], { about: true })
}
for (const e of found) {
  if (out.some((o) => o.id === `osm-${e.type[0]}${e.id}`)) continue
  const t = { ...e.tags }
  // The old name of what is now Carrefour at Fortress Stadium.
  if (/^hyperstar$/i.test(t.name) || /^hyperstar$/i.test(t['name:en'] ?? '')) Object.assign(t, { name: 'Carrefour - Fortress Stadium', 'name:en': 'Carrefour - Fortress Stadium', 'name:ur': 'کارفور، فورٹریس سٹیڈیم', 'addr:street': 'Fortress Stadium' })
  const name = (t['name:en'] || t.name).replace(/\s+/g, ' ').trim()
  if (skip.test(t.name) || skip.test(name)) continue
  const lat = +(e.lat ?? e.center.lat).toFixed(5), lng = +(e.lon ?? e.center.lon).toFixed(5)
  const [km, a] = rank(lat, lng)
  // Farther than this from every neighbourhood of the city is out of town.
  if (km > 3.5) continue
  const twin = out.find((o) => plain(o.name[0]) === plain(name) && Math.hypot((o.lat - lat) * 111.2, (o.lng - lng) * 94.8) < 0.25)
  if (twin) continue
  const ur = t['name:ur'] || (/[\u0600-\u06ff]/.test(t.name) ? t.name : name)
  const street = /^[\x20-\x7e]{4,40}$/.test(t['addr:street'] ?? '') ? t['addr:street'].trim() : null
  // One name with several branches, or a name like "E Block Market", does not say which place is meant.
  const shared = times[plain(name)] > 1 || /block|^sector|^main market|^g-?\d/i.test(name) || !/[a-z]/i.test(name)
  out.push({ id: `osm-${e.type[0]}${e.id}`, name: [name, ur.replace(/\s+/g, ' ').trim()], kind: KIND[t.shop ?? t.amenity], area: [`Near ${a[0]}`, `${a[1]} کے قریب`], lat, lng, ...(shared && !street ? {} : { find: `${name}, ${street ?? a[0]}, Lahore, Pakistan` }) })
}
writeFileSync('src/data/places.json', JSON.stringify({ source: 'OpenStreetMap contributors, ODbL', retrieved: shops.osm3s.timestamp_osm_base.slice(0, 10), areas: AREAS.map(([en, ur, lat, lng]) => ({ name: [en, ur], lat, lng })), shops: out }))
console.log('shops', out.length, 'areas', AREAS.length)
console.log(areasRaw.elements.length, 'place names checked')
