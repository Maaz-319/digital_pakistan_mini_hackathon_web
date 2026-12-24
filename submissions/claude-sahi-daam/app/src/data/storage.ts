// Typical storage times for sound produce. General guidance, not a measurement of the item in the photo.
import type { Bi } from '../core/money.ts'

export const STORAGE_SOURCE = {
  title: ['The Food Keeper (2015), USDA Food Safety and Inspection Service, Cornell University and Food Marketing Institute', 'دی فوڈ کیپر (2015)، امریکی محکمہ زراعت، کورنیل یونیورسٹی اور فوڈ مارکیٹنگ انسٹیٹیوٹ'] as Bi,
  url: 'https://www.foodsafety.gov/keep-food-safe/foodkeeper-app',
}
/** Days, as a low and high end. `ripe` means the count starts once the item is ripe. */
export type Range = { lo: number; hi: number; ripe?: boolean }
export type Storage = { room: Range | null; fridge: Range | null; tip: Bi }

export const STORAGE: Record<string, Storage> = {
  apple: { room: { lo: 14, hi: 21 }, fridge: { lo: 28, hi: 42 }, tip: ['Keep dry. Take out any bruised apple.', 'خشک رکھیں۔ دبا ہوا سیب الگ کر دیں۔'] },
  banana: { room: null, fridge: { lo: 2, hi: 3, ripe: true }, tip: ['Leave at room temperature until ripe. The skin darkens in a fridge.', 'پکنے تک کمرے میں رکھیں۔ فریج میں چھلکا کالا ہو جاتا ہے۔'] },
  tomato: { room: { lo: 1, hi: 7, ripe: true }, fridge: { lo: 2, hi: 7, ripe: true }, tip: ['Keep out of the sun, stem side down. Refrigerate once fully ripe.', 'دھوپ سے دور رکھیں۔ پوری طرح پک جائیں تو فریج میں رکھیں۔'] },
  potato: { room: { lo: 30, hi: 60 }, fridge: { lo: 7, hi: 14 }, tip: ['Keep cool, dark and airy, away from onions.', 'ٹھنڈی، اندھیری اور ہوادار جگہ پر، پیاز سے الگ رکھیں۔'] },
  onion: { room: { lo: 21, hi: 30 }, fridge: { lo: 45, hi: 60 }, tip: ['Keep dry and airy, away from potatoes.', 'خشک اور ہوادار جگہ پر، آلو سے الگ رکھیں۔'] },
  kinnow: { room: { lo: 7, hi: 10 }, fridge: { lo: 7, hi: 21 }, tip: ['Keep in one layer so the fruit is not pressed.', 'ایک تہہ میں رکھیں تاکہ پھل نہ دبے۔'] },
  garlic: { room: { lo: 21, hi: 30 }, fridge: null, tip: ['Keep the bulb whole, dry and airy.', 'پوتھی ثابت، خشک اور ہوادار جگہ پر رکھیں۔'] },
  ginger: { room: { lo: 2, hi: 5 }, fridge: { lo: 14, hi: 21 }, tip: ['Refrigerate unpeeled.', 'چھیلے بغیر فریج میں رکھیں۔'] },
  carrot: { room: null, fridge: { lo: 14, hi: 21 }, tip: ['Refrigerate in a bag.', 'تھیلی میں ڈال کر فریج میں رکھیں۔'] },
  cauliflower: { room: null, fridge: { lo: 3, hi: 5 }, tip: ['Refrigerate and use early.', 'فریج میں رکھیں اور جلد استعمال کریں۔'] },
  cabbage: { room: null, fridge: { lo: 7, hi: 14 }, tip: ['Refrigerate whole.', 'ثابت فریج میں رکھیں۔'] },
  cucumber: { room: null, fridge: { lo: 4, hi: 6 }, tip: ['Refrigerate. Do not freeze.', 'فریج میں رکھیں، جمائیں نہیں۔'] },
  brinjal: { room: { lo: 1, hi: 1 }, fridge: { lo: 4, hi: 7 }, tip: ['Refrigerate and do not press.', 'فریج میں رکھیں اور دبائیں نہیں۔'] },
  capsicum: { room: null, fridge: { lo: 4, hi: 14 }, tip: ['Refrigerate dry.', 'خشک کر کے فریج میں رکھیں۔'] },
  chilli: { room: null, fridge: { lo: 4, hi: 14 }, tip: ['Refrigerate dry.', 'خشک کر کے فریج میں رکھیں۔'] },
  grapes: { room: { lo: 1, hi: 1 }, fridge: { lo: 5, hi: 7 }, tip: ['Refrigerate and wash just before eating.', 'فریج میں رکھیں اور کھانے سے پہلے دھوئیں۔'] },
  pear: { room: { lo: 1, hi: 2, ripe: true }, fridge: { lo: 3, hi: 5, ripe: true }, tip: ['Leave out until ripe, then refrigerate.', 'پکنے تک باہر رکھیں، پھر فریج میں۔'] },
}
