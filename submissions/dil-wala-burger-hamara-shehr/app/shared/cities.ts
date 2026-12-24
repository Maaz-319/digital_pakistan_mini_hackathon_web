/**
 * The cities the map and city pages know about. A complaint's city is worked out from its saved
 * coordinates: the nearest centre whose radius contains it. Nothing is stored, so moving a centre
 * or adding a city never rewrites a record. Keep this file free of Node and browser APIs.
 */
import { distanceM } from './rules.ts';

export interface City {
  key: string;
  name: string;
  nameUr: string;
  province: string;
  provinceUr: string;
  lat: number;
  lng: number;
  radiusM: number;
}

export const CITIES: City[] = [
  { key: 'lahore', name: 'Lahore', nameUr: 'لاہور', province: 'Punjab', provinceUr: 'پنجاب', lat: 31.5204, lng: 74.3387, radiusM: 32000 },
  { key: 'karachi', name: 'Karachi', nameUr: 'کراچی', province: 'Sindh', provinceUr: 'سندھ', lat: 24.8907, lng: 67.0611, radiusM: 45000 },
  { key: 'islamabad', name: 'Islamabad', nameUr: 'اسلام آباد', province: 'Federal Capital', provinceUr: 'وفاقی دارالحکومت', lat: 33.6938, lng: 73.0479, radiusM: 25000 },
  { key: 'rawalpindi', name: 'Rawalpindi', nameUr: 'راولپنڈی', province: 'Punjab', provinceUr: 'پنجاب', lat: 33.6007, lng: 73.0579, radiusM: 25000 },
  { key: 'faisalabad', name: 'Faisalabad', nameUr: 'فیصل آباد', province: 'Punjab', provinceUr: 'پنجاب', lat: 31.4187, lng: 73.0791, radiusM: 25000 },
  { key: 'multan', name: 'Multan', nameUr: 'ملتان', province: 'Punjab', provinceUr: 'پنجاب', lat: 30.1978, lng: 71.4697, radiusM: 25000 },
  { key: 'peshawar', name: 'Peshawar', nameUr: 'پشاور', province: 'Khyber Pakhtunkhwa', provinceUr: 'خیبر پختونخوا', lat: 34.0, lng: 71.5249, radiusM: 25000 },
  { key: 'quetta', name: 'Quetta', nameUr: 'کوئٹہ', province: 'Balochistan', provinceUr: 'بلوچستان', lat: 30.1834, lng: 67.0014, radiusM: 25000 },
  { key: 'gujranwala', name: 'Gujranwala', nameUr: 'گوجرانوالہ', province: 'Punjab', provinceUr: 'پنجاب', lat: 32.1617, lng: 74.1883, radiusM: 20000 },
  { key: 'sialkot', name: 'Sialkot', nameUr: 'سیالکوٹ', province: 'Punjab', provinceUr: 'پنجاب', lat: 32.4972, lng: 74.5361, radiusM: 20000 },
  { key: 'hyderabad', name: 'Hyderabad', nameUr: 'حیدرآباد', province: 'Sindh', provinceUr: 'سندھ', lat: 25.38, lng: 68.3573, radiusM: 20000 },
  { key: 'bahawalpur', name: 'Bahawalpur', nameUr: 'بہاولپور', province: 'Punjab', provinceUr: 'پنجاب', lat: 29.3895, lng: 71.6833, radiusM: 20000 },
];

export const cityByKey = (key: string | null | undefined): City | null => CITIES.find((c) => c.key === key) ?? null;

export function cityFor(lat: number, lng: number): City | null {
  let best: City | null = null;
  let d = Infinity;
  for (const c of CITIES) {
    const m = distanceM(lat, lng, c.lat, c.lng);
    if (m <= c.radiusM && m < d) [best, d] = [c, m];
  }
  return best;
}
