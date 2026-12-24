/**
 * Creates the demonstration data. Complaints are replayed through the real service functions with
 * past dates, so every seeded record has a valid ledger, deadline, notifications and points.
 *
 * Only used with SAMPLE_DATA=true. Otherwise the site starts with the reference lists and one administrator.
 */
import { randomBytes } from 'node:crypto';
import bcrypt from 'bcryptjs';
import { DAY, HOUR } from '../../shared/rules.ts';
import { get, insert, run, tx } from './db.ts';
import { CITY_AREAS, CITY_CASES } from './seed-cities.ts';
import { ADMIN_NAME, CITIZEN_NAMES, OFFICER_NAMES, residentNames } from './seed-names.ts';
import { photosFor } from './seed-photos.ts';
import * as svc from './services/complaints.ts';
import type { Actor } from './services/complaints.ts';

const DEPARTMENTS = [
  ['sanitation', 'Sanitation', ['Sanitation Team A', 'Sanitation Team B']],
  ['roads', 'Roads', ['Road Repair Crew 1', 'Road Repair Crew 2']],
  ['lighting', 'Lighting', ['Street Light Crew']],
  ['sewerage', 'Sewerage', ['Drainage Crew 1', 'Drainage Crew 2']],
  ['water', 'Water', ['Water Line Crew']],
  ['property', 'Public Property', ['Parks and Property Crew']],
] as const;
const CATEGORIES = [
  ['garbage', 'Garbage and sanitation', 'کوڑا کرکٹ اور صفائی', 'sanitation'],
  ['road', 'Road damage', 'سڑک کی خرابی', 'roads'],
  ['water', 'Water supply', 'پانی کی فراہمی', 'water'],
  ['sewerage', 'Sewerage', 'سیوریج', 'sewerage'],
  ['lighting', 'Street lighting', 'اسٹریٹ لائٹس', 'lighting'],
  ['property', 'Public property', 'سرکاری املاک', 'property'],
  ['other', 'Other', 'دیگر', 'property'],
] as const;
/** Centres are approximate and boundaries are simple circles. Admins can edit both. */
const AREAS = [
  ['Johar Town', 'جوہر ٹاؤن', 31.4697, 74.2728, 2300],
  ['Gulberg', 'گلبرگ', 31.5162, 74.3451, 2100],
  ['Model Town', 'ماڈل ٹاؤن', 31.4835, 74.3239, 1700],
  ['Allama Iqbal Town', 'علامہ اقبال ٹاؤن', 31.5122, 74.2843, 1800],
  ['Walled City', 'اندرون شہر', 31.5822, 74.3172, 1300],
  ['Township', 'ٹاؤن شپ', 31.4486, 74.3097, 1900],
  ['Garden Town', 'گارڈن ٹاؤن', 31.5012, 74.3203, 1300],
  ['Shahdara', 'شاہدرہ', 31.6215, 74.2873, 2200],
] as const;

export function seedReference() {
  tx(() => {
    for (const [key, name, teams] of DEPARTMENTS) {
      const d = insert('departments', { key, name });
      for (const t of teams) insert('workers', { department_id: d, name: t });
    }
    for (const [key, label, label_ur, dept] of CATEGORIES)
      insert('categories', { key, label, label_ur, department_id: get('SELECT id FROM departments WHERE key = ?', dept)!.id });
    for (const [name, name_ur, lat, lng, radius_m] of AREAS) insert('areas', { name, name_ur, lat, lng, radius_m });
    for (const [name, name_ur, lat, lng, radius_m] of CITY_AREAS) insert('areas', { name, name_ur, lat, lng, radius_m });
    // Public tracking IDs start at HS-1001.
    run("INSERT INTO sqlite_sequence (name, seq) VALUES ('complaints', 1000)");
  });
}

/** The lists the site needs, and the shared administrator. No reports and no other people. */
export function seedClean(now = Date.now()) {
  seedReference();
  insert('users', { name: ADMIN_NAME, email: 'admin@demo.example', role: 'ADMIN', password_hash: bcrypt.hashSync(DEMO_PASSWORD, 10), is_demo: 1, created_at: now, last_active_at: now });
}

/** Outside demo mode the site needs one real administrator, also when an existing demo database is switched over. */
export function ensureAdmin() {
  const { ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;
  if (!ADMIN_EMAIL || !ADMIN_PASSWORD || get("SELECT 1 FROM users WHERE role = 'ADMIN' AND is_demo = 0") || get('SELECT 1 FROM users WHERE email = ?', ADMIN_EMAIL)) return;
  const now = Date.now();
  insert('users', { name: 'Administrator', email: ADMIN_EMAIL, password_hash: bcrypt.hashSync(ADMIN_PASSWORD, 10), role: 'ADMIN', created_at: now, last_active_at: now });
}

export type Step =
  | ['confirm', number, ...number[]] // days after report, demo resident indexes within the area
  | ['accept' | 'start' | 'note' | 'resolve' | 'yes' | 'reject', number, string?]
  | ['assign', number, number?]
  | ['no', number, string];

export interface Case {
  title: string; text: string; cat: string; area: string; at: [number, number]; street: string; age: number;
  sev: number; imp: number; hazard?: string; by?: 'ayesha' | 'bilal' | 'sana' | 'hamza'; steps?: Step[]; city?: string;
}

/** Fictional reports placed around real Lahore neighbourhoods. `at` is an offset from the area centre in metres (east, north). */
const CASES: Case[] = [
  // Johar Town
  { title: 'Garbage pile beside the corner market', text: 'Household waste has been collecting next to the market wall for more than a week. It attracts stray animals and the smell reaches nearby homes.', cat: 'garbage', area: 'Johar Town', at: [420, 310], street: 'Near the corner market, Johar Town', age: 9, sev: 3, imp: 3, by: 'ayesha', steps: [['confirm', 1, 0, 1, 2], ['accept', 2], ['assign', 3], ['start', 4, 'Loader booked. First half of the waste removed.']] },
  { title: 'Street lights out along the service road', text: 'Six lights in a row are off. The road is completely dark after Maghrib and people avoid walking here.', cat: 'lighting', area: 'Johar Town', at: [-700, 520], street: 'Service road, Johar Town', age: 16, sev: 3, imp: 2, by: 'ayesha', steps: [['confirm', 1, 3, 4, 5], ['accept', 2], ['assign', 3], ['resolve', 3.5, 'Replaced the faulty timer and four lamps.'], ['yes', 5, 'All six lights are working again. Thank you.']] },
  { title: 'Deep pothole at the U-turn', text: 'Motorcycles swerve into the next lane to avoid it. It has grown much larger since the last rain.', cat: 'road', area: 'Johar Town', at: [150, -820], street: 'Main boulevard U-turn, Johar Town', age: 5, sev: 3, imp: 3, by: 'bilal', steps: [['confirm', 1, 0, 6, 7]] },
  { title: 'Low water pressure in the evening', text: 'Water stops reaching first floor taps between 5 and 9 pm. Several houses on this street have the same problem.', cat: 'water', area: 'Johar Town', at: [900, -240], street: 'Residential block, Johar Town', age: 3, sev: 2, imp: 2, by: 'sana', steps: [['confirm', 1, 2]] },
  { title: 'Overflowing drain outside the school gate', text: 'Dirty water covers the footpath outside the gate. Children step into the road to get around it.', cat: 'sewerage', area: 'Johar Town', at: [-320, -430], street: 'School lane, Johar Town', age: 38, sev: 4, imp: 3, steps: [['confirm', 1, 1, 3, 8], ['accept', 1.4], ['assign', 1.8], ['resolve', 2.2, 'Main line cleared with a suction machine.'], ['yes', 4]] },
  { title: 'Rubbish heap by the market wall', text: 'A large heap of rubbish by the wall of the corner market. Stray dogs are tearing the bags open.', cat: 'garbage', area: 'Johar Town', at: [434, 317], street: 'Near the corner market, Johar Town', age: 1.6, sev: 2, imp: 2, by: 'hamza' },
  { title: 'Overfull waste container not collected', text: 'The container has not been emptied for days and bags are now piled on the road around it.', cat: 'garbage', area: 'Johar Town', at: [1240, 760], street: 'Near the park gate, Johar Town', age: 21, sev: 2, imp: 2, by: 'ayesha', steps: [['confirm', 2, 4, 5, 9], ['accept', 3], ['assign', 4], ['resolve', 5, 'Container emptied and the area swept.']] },
  // Gulberg
  { title: 'Open manhole on the footpath', text: 'The cover is missing on a busy footpath. Someone has placed a branch in it as a warning, but it is hard to see at night.', cat: 'sewerage', area: 'Gulberg', at: [260, 180], street: 'Commercial footpath, Gulberg', age: 0.4, sev: 4, imp: 3, hazard: 'OPEN_MANHOLE', by: 'hamza' },
  { title: 'Broken road edge outside the bus stop', text: 'The surface has broken away beside the kerb. Older people and wheelchair users struggle to reach the bus stop.', cat: 'road', area: 'Gulberg', at: [-540, 610], street: 'Bus stop, Gulberg', age: 13, sev: 2, imp: 3, steps: [['confirm', 2, 0, 1, 2], ['accept', 3], ['assign', 4]] },
  { title: 'Market waste dumped on the green belt', text: 'Boxes and food waste from nearby stalls are left on the green belt every night.', cat: 'garbage', area: 'Gulberg', at: [710, -350], street: 'Green belt, Gulberg', age: 27, sev: 2, imp: 3, by: 'bilal', steps: [['confirm', 1, 3, 4, 5], ['accept', 2], ['assign', 3], ['resolve', 4, 'Waste removed and two bins added.'], ['yes', 6, 'Clean now. The new bins help.']] },
  { title: 'No light at the pedestrian crossing', text: 'The light above the crossing has failed, so drivers do not see people crossing at night.', cat: 'lighting', area: 'Gulberg', at: [-180, -760], street: 'Pedestrian crossing, Gulberg', age: 2, sev: 3, imp: 2, by: 'ayesha', steps: [['confirm', 0.6, 6], ['confirm', 1.2, 7]] },
  { title: 'Water leaking from the main line', text: 'Clean water has been running into the road since the weekend and the surface is starting to break.', cat: 'water', area: 'Gulberg', at: [980, 420], street: 'Residential street, Gulberg', age: 52, sev: 3, imp: 2, steps: [['confirm', 1, 8, 9, 0], ['accept', 2], ['assign', 2.5], ['resolve', 4, 'Joint replaced and the road patched.'], ['yes', 5]] },
  { title: 'Hand pump broken in the public park', text: 'The handle and head of the hand pump are gone, so nobody in the park can get water.', cat: 'property', area: 'Gulberg', at: [-900, -210], street: 'Public park, Gulberg', age: 74, sev: 2, imp: 2, steps: [['confirm', 3, 1, 2, 3], ['accept', 5], ['assign', 7], ['resolve', 12, 'New pump head fitted and tested.'], ['yes', 13]] },
  // Model Town
  { title: 'Rubbish blocking the storm drain', text: 'The drain is fully blocked, so the street floods even after light rain.', cat: 'sewerage', area: 'Model Town', at: [210, 340], street: 'Inner circle road, Model Town', age: 11, sev: 2, imp: 2, by: 'sana', steps: [['confirm', 1, 0, 1, 2], ['accept', 2], ['assign', 3], ['resolve', 5, 'Drain opened and cleaned.'], ['no', 6, 'Only one side was cleared. Water still collects near the corner.']] },
  { title: 'Road surface worn out near the crossing', text: 'The surface is cracked across the whole width and drivers brake suddenly at the last moment.', cat: 'road', area: 'Model Town', at: [-610, -280], street: 'Link road, Model Town', age: 44, sev: 2, imp: 2, steps: [['confirm', 2, 3, 4, 5], ['accept', 3], ['assign', 3.5], ['resolve', 5, 'Surface relaid and lines painted.'], ['yes', 9]] },
  { title: 'Tangled wires on a street light pole', text: 'Loose cables hang around the pole and the street light has stopped working.', cat: 'lighting', area: 'Model Town', at: [560, -640], street: 'Market road, Model Town', age: 95, sev: 3, imp: 1, steps: [['confirm', 1, 6, 7, 8], ['accept', 2], ['assign', 3], ['resolve', 4, 'Loose cables removed and the light repaired.'], ['yes', 6]] },
  { title: 'Waste left along the roadside', text: 'Bags and wrappers have been lying along the wall for two weeks.', cat: 'garbage', area: 'Model Town', at: [-200, 820], street: 'Residential block, Model Town', age: 61, sev: 1, imp: 1, steps: [['confirm', 2, 9, 0, 1], ['accept', 4], ['assign', 6], ['resolve', 9, 'Waste collected and the path swept.'], ['yes', 10]] },
  // Allama Iqbal Town
  { title: 'Garbage burning in an empty plot', text: 'Waste is dumped and burned in this plot in the evenings. The smoke enters nearby houses.', cat: 'garbage', area: 'Allama Iqbal Town', at: [330, -210], street: 'Empty plot, Allama Iqbal Town', age: 24, sev: 4, imp: 3, steps: [['confirm', 1, 0, 1, 2], ['accept', 3], ['assign', 4], ['start', 5, 'Plot partly cleared. Waiting for a second loader.']] },
  { title: 'Road dug up and never repaired', text: 'The road was dug for a pipe and left open. It is now a line of dust and stones across the whole street.', cat: 'road', area: 'Allama Iqbal Town', at: [-480, 530], street: 'Main market street, Allama Iqbal Town', age: 33, sev: 3, imp: 3, steps: [['confirm', 1, 3, 4, 5], ['accept', 4]] },
  { title: 'Muddy tap water for three days', text: 'Tap water is brown and has a smell. Families are buying drinking water.', cat: 'water', area: 'Allama Iqbal Town', at: [620, 440], street: 'Residential block, Allama Iqbal Town', age: 6, sev: 4, imp: 3, by: 'hamza', steps: [['confirm', 0.5, 6, 7, 8], ['accept', 1], ['assign', 1.5], ['start', 2, 'Samples taken. Flushing the line tonight.']] },
  { title: 'گلی میں سیوریج کا پانی کھڑا ہے', text: 'ایک ہفتے سے گلی میں گندا پانی کھڑا ہے۔ بچوں اور بزرگوں کو گزرنے میں بہت مشکل ہوتی ہے۔', cat: 'sewerage', area: 'Allama Iqbal Town', at: [-150, -690], street: 'Residential lane, Allama Iqbal Town', age: 7, sev: 3, imp: 2, by: 'bilal', steps: [['confirm', 1, 9, 0]] },
  { title: 'Broken fence around the children’s park', text: 'Part of the fence has fallen beside the play area. Children can reach the loose boards.', cat: 'property', area: 'Allama Iqbal Town', at: [820, -520], street: 'Children’s park, Allama Iqbal Town', age: 120, sev: 3, imp: 2, steps: [['confirm', 2, 1, 2, 3], ['accept', 3], ['assign', 4], ['resolve', 5, 'Fence rebuilt and the play area checked.'], ['yes', 7]] },
  // Walled City
  { title: 'Hanging electric wires in a narrow lane', text: 'Bare wires hang low over the lane at head height. One of them sparks when it rains.', cat: 'lighting', area: 'Walled City', at: [140, 90], street: 'Narrow lane, Walled City', age: 1.3, sev: 4, imp: 2, hazard: 'LIVE_WIRE', steps: [['accept', 0.1, 'Safety case. Crew sent to isolate the line.'], ['assign', 0.15], ['start', 0.3, 'Power to the lane isolated. Rewiring in progress.']] },
  { title: 'Waste collecting at the old gate', text: 'Food waste and plastic collect at the gate every evening after the stalls close.', cat: 'garbage', area: 'Walled City', at: [-310, 260], street: 'Old gate, Walled City', age: 18, sev: 2, imp: 3, steps: [['confirm', 1, 0, 1, 2], ['accept', 2], ['assign', 3], ['resolve', 4, 'Evening collection added to the route.'], ['yes', 7]] },
  { title: 'Broken drain covers near the bazaar', text: 'Several covers are cracked and move when stepped on.', cat: 'sewerage', area: 'Walled City', at: [430, -320], street: 'Bazaar street, Walled City', age: 83, sev: 3, imp: 3, steps: [['confirm', 1, 3, 4, 5], ['accept', 2], ['assign', 3], ['resolve', 4, 'Eleven covers replaced.'], ['yes', 6]] },
  { title: 'Brick paving left unfinished', text: 'New bricks were laid on half of the lane and the rest was left as loose soil.', cat: 'road', area: 'Walled City', at: [-120, -480], street: 'Brick lane, Walled City', age: 140, sev: 2, imp: 1, steps: [['confirm', 2, 6, 7, 8], ['accept', 4], ['assign', 6], ['resolve', 11, 'Remaining bricks laid and levelled.'], ['yes', 12]] },
  // Township (few active users: score is withheld)
  { title: 'Illegal dumping behind the college', text: 'Household waste is dumped at night on the plot behind the college.', cat: 'garbage', area: 'Township', at: [380, 280], street: 'Behind the college, Township', age: 4, sev: 2, imp: 2, by: 'hamza', steps: [['confirm', 1, 0]] },
  { title: 'Street light always on during the day', text: 'Lights on this street stay on all day. The timer may be broken.', cat: 'lighting', area: 'Township', at: [-520, -300], street: 'Residential street, Township', age: 29, sev: 1, imp: 1, steps: [['reject', 3, 'Inspected twice. The lights are on a working daylight sensor and were off on both visits.']] },
  { title: 'Digging machine blocking the lane', text: 'A private digging machine is parked here every morning and blocks the lane for an hour.', cat: 'other', area: 'Township', at: [120, -710], street: 'Residential lane, Township', age: 67, sev: 1, imp: 1, steps: [['reject', 4, 'This is a traffic matter, not a public property fault. Please contact the traffic police.']] },
  // Garden Town
  { title: 'Cracked road near the canal crossing', text: 'Long cracks run across both lanes and pieces of the surface are coming loose.', cat: 'road', area: 'Garden Town', at: [-260, 190], street: 'Canal crossing, Garden Town', age: 48, sev: 2, imp: 3, steps: [['confirm', 1, 0, 1, 2], ['accept', 3], ['assign', 5], ['resolve', 9, 'Cracks sealed and the edge rebuilt.'], ['yes', 10]] },
  { title: 'No street lights near the hostel', text: 'The lane between the hostel and the main road has no working lights. Students walk here late.', cat: 'lighting', area: 'Garden Town', at: [410, -150], street: 'Hostel lane, Garden Town', age: 8, sev: 3, imp: 3, by: 'sana', steps: [['confirm', 1, 3, 4, 5], ['accept', 2], ['assign', 3], ['resolve', 6.5, 'Five new LED lamps installed.']] },
  { title: 'Litter along the walking track', text: 'People leave bottles and wrappers beside the track because there are no bins.', cat: 'garbage', area: 'Garden Town', at: [90, 620], street: 'Walking track, Garden Town', age: 110, sev: 1, imp: 2, steps: [['confirm', 3, 6, 7, 8], ['accept', 6], ['assign', 8], ['resolve', 14, 'Track cleaned and six bins installed.'], ['yes', 15]] },
  { title: 'Burst pipe flooding the footpath', text: 'A pipe burst overnight and the footpath is under water.', cat: 'water', area: 'Garden Town', at: [-530, -420], street: 'Residential street, Garden Town', age: 155, sev: 3, imp: 2, steps: [['confirm', 0.5, 9, 0, 1], ['accept', 1], ['assign', 1.2], ['resolve', 2, 'Pipe section replaced.'], ['yes', 3]] },
  // Shahdara (few active users: score is withheld)
  { title: 'Standing sewage near the railway crossing', text: 'Sewage has been standing beside the crossing for weeks and mosquitoes are everywhere.', cat: 'sewerage', area: 'Shahdara', at: [260, -340], street: 'Railway crossing, Shahdara', age: 19, sev: 4, imp: 3, steps: [['confirm', 2, 0, 1, 2], ['accept', 5]] },
  { title: 'Large potholes on the link road', text: 'Rickshaws and carts regularly get stuck in this section.', cat: 'road', area: 'Shahdara', at: [-420, 510], street: 'Link road, Shahdara', age: 102, sev: 3, imp: 3, steps: [['confirm', 2, 0, 1, 2], ['accept', 6], ['assign', 9], ['resolve', 20, 'Two hundred metres resurfaced.'], ['yes', 21]] },
];

export const DEMO_PASSWORD = 'HamaraDemo2026';
/** Area name, then how many active demo residents it has. Two areas stay below the minimum on purpose. */
const RESIDENTS: Record<string, number> = { 'Johar Town': 11, Gulberg: 11, 'Model Town': 11, 'Allama Iqbal Town': 11, 'Walled City': 11, Township: 4, 'Garden Town': 11, Shahdara: 4 };

const areaId = (n: string) => get('SELECT id FROM areas WHERE name = ?', n)!.id as number;
const deptId = (k: string) => get('SELECT id FROM departments WHERE key = ?', k)!.id as number;
const actor = (id: number) => get('SELECT id, role, department_id FROM users WHERE id = ?', id) as unknown as Actor;
const lockedHash = () => bcrypt.hashSync(randomBytes(24).toString('base64url'), 10);
// One equal round number everywhere, so nobody mistakes it for a census figure.
const PLACEHOLDER = { population: 50000, population_source: 'Equal demo placeholder for every area, not a census figure' };

/** Extra residents give areas enough activity for a score. Nobody can sign in to these accounts. */
function addResidents(counts: [string, number][], password_hash: string, now: number) {
  // Continues where the last batch stopped, so no two residents share a name.
  const names = [...residentNames()].slice(get<{ n: number }>("SELECT COUNT(*) n FROM users WHERE email LIKE 'resident.%@demo.example'")!.n).values();
  return Object.fromEntries(counts.map(([area, n]) => [area, Array.from({ length: n }, (_, i) =>
    insert('users', {
      name: names.next().value as string, email: `resident.${area.toLowerCase().replace(/ /g, '-')}.${i + 1}@demo.example`, role: 'CITIZEN', password_hash,
      is_demo: 1, area_id: areaId(area), created_at: now - 170 * DAY, last_active_at: now - (i + 1) * 3 * DAY,
    }))])) as Record<string, number[]>;
}
function addCityAreas(password_hash: string, now: number) {
  for (const [name, name_ur, lat, lng, radius_m] of CITY_AREAS)
    if (!get('SELECT 1 FROM areas WHERE name = ?', name)) insert('areas', { name, name_ur, lat, lng, radius_m, ...PLACEHOLDER });
  return addResidents(CITY_AREAS.map((a) => [a[0], a[5]]), password_hash, now);
}

/** Replays reports in date order, so tracking IDs and ledgers read naturally. */
function replay(cases: Case[], residents: Record<string, number[]>, officers: Record<string, number>, now: number, citizens: Partial<Record<NonNullable<Case['by']>, number>> = {}) {
  const jobs: { at: number; run: () => void }[] = [];
  for (const c of cases.toSorted((a, b) => b.age - a.age)) {
    const created = now - c.age * DAY;
    const { lat: aLat, lng: aLng } = get('SELECT lat, lng FROM areas WHERE id = ?', areaId(c.area)) as { lat: number; lng: number };
    const lat = aLat + c.at[1] / 111_320;
    const lng = aLng + c.at[0] / (111_320 * Math.cos((aLat * Math.PI) / 180));
    const pool = residents[c.area];
    const reporter = c.by ? citizens[c.by]! : pool.at(-1)!;
    const dept = CATEGORIES.find((k) => k[0] === c.cat)![3];
    const photo = photosFor(c.title);
    let id = 0;
    jobs.push({
      at: created,
      run: () => {
        id = svc.createComplaint(actor(reporter), {
          title: c.title, description: c.text, categoryId: get('SELECT id FROM categories WHERE key = ?', c.cat)!.id, lat, lng, accuracy: null,
          locationSource: 'DEMO', address: `${c.street}, ${c.city ?? 'Lahore'}`, severity: c.sev, impact: c.imp, hazard: c.hazard ?? null, photos: [photo.before], isDemo: true,
        }, created).id;
      },
    });
    for (const [kind, day, ...rest] of c.steps ?? []) {
      const at = created + day * DAY;
      const off = () => actor(officers[dept]);
      const msg = String(rest[0] ?? '');
      if (kind === 'confirm') (rest as number[]).forEach((r, i) => jobs.push({ at: at + i * 3 * HOUR, run: () => svc.verify(actor(pool[r % (pool.length - 1)]), id, '', [], at + i * 3 * HOUR) }));
      else
        jobs.push({
          at,
          run: () => {
            if (kind === 'accept') svc.accept(off(), id, msg, at);
            if (kind === 'reject') svc.reject(off(), id, msg, at);
            if (kind === 'assign') svc.assign(off(), id, get('SELECT id FROM workers WHERE department_id = ? ORDER BY id LIMIT 1', deptId(dept))!.id, at);
            if (kind === 'start' || kind === 'note') svc.progress(off(), id, msg, [], at);
            if (kind === 'resolve') {
              if (get('SELECT status FROM complaints WHERE id = ?', id)!.status === 'ASSIGNED') svc.progress(off(), id, 'Work started on site.', [], at - 5 * HOUR);
              svc.submitResolution(off(), id, msg, [photo.after], at);
            }
            if (kind === 'yes') svc.voteResolution(actor(reporter), id, 'CONFIRM', msg, [], at);
            if (kind === 'no') svc.voteResolution(actor(reporter), id, 'REJECT', msg, [], at);
          },
        });
    }
  }
  jobs.sort((a, b) => a.at - b.at);
  for (const j of jobs) j.run();
  svc.sweepUnconfirmed(now);
}

/** Fills a new site, or one that was started without samples. Accounts and reports people made themselves stay as they are. */
export function seed(now = Date.now()) {
  if (!get('SELECT 1 FROM departments')) seedReference();

  tx(() => {
    run('UPDATE areas SET population = ?, population_source = ? WHERE population IS NULL', PLACEHOLDER.population, PLACEHOLDER.population_source);
    const hash = bcrypt.hashSync(DEMO_PASSWORD, 10);
    const locked = lockedHash();
    const user = (name: string, email: string, role: string, extra: Record<string, number | string> = {}) =>
      insert('users', { name, email, role, password_hash: hash, is_demo: 1, created_at: now - 170 * DAY, last_active_at: now, ...extra });

    const citizens = {
      ayesha: user(CITIZEN_NAMES.ayesha, 'citizen@demo.example', 'CITIZEN', { area_id: areaId('Johar Town') }),
      bilal: user(CITIZEN_NAMES.bilal, 'citizen2@demo.example', 'CITIZEN', { area_id: areaId('Johar Town') }),
      sana: user(CITIZEN_NAMES.sana, 'citizen3@demo.example', 'CITIZEN', { area_id: areaId('Garden Town') }),
      hamza: user(CITIZEN_NAMES.hamza, 'citizen4@demo.example', 'CITIZEN', { area_id: areaId('Allama Iqbal Town') }),
    };
    const officers: Record<string, number> = {};
    for (const [key] of DEPARTMENTS)
      officers[key] = user(OFFICER_NAMES[key], key === 'sanitation' ? 'officer@demo.example' : `officer.${key}@demo.example`, 'OFFICER', { department_id: deptId(key) });
    run("UPDATE users SET name = ? WHERE email = 'admin@demo.example' AND name = 'Platform Admin'", ADMIN_NAME);
    if (!get("SELECT 1 FROM users WHERE email = 'admin@demo.example'")) user(ADMIN_NAME, 'admin@demo.example', 'ADMIN');

    const residents = addResidents(Object.entries(RESIDENTS), locked, now);
    Object.assign(residents, addCityAreas(locked, now));
    replay([...CASES, ...CITY_CASES], residents, officers, now, citizens);

    // One flag for the admin to review.
    const target = get("SELECT id FROM complaints WHERE title = 'Illegal dumping behind the college'")!.id;
    svc.flag(actor(residents.Township[1]), target, 'I passed here this morning and the plot was already clear.', now - 1.5 * DAY);
    run('UPDATE notifications SET read_at = created_at WHERE created_at < ?', now - 4 * DAY);
  });
}

/**
 * Adds the demonstration cities to a demo database made before they existed. Existing records are
 * left alone. Returns how many reports were added: zero when they are already there.
 */
export function topUpCities(now = Date.now()): number {
  if (!get("SELECT 1 FROM users WHERE email = 'citizen@demo.example' AND is_demo = 1") || get("SELECT 1 FROM users WHERE email = 'resident.clifton.1@demo.example'")) return 0;
  const officers: Record<string, number> = {};
  for (const [key] of DEPARTMENTS) {
    const o = get("SELECT u.id FROM users u JOIN departments d ON d.id = u.department_id WHERE u.role = 'OFFICER' AND u.active = 1 AND d.key = ? ORDER BY u.is_demo DESC, u.id", key);
    if (!o || !get('SELECT 1 FROM workers w JOIN departments d ON d.id = w.department_id WHERE d.key = ? AND w.active = 1', key)) return 0;
    officers[key] = o.id;
  }
  if (CATEGORIES.some(([key]) => !get('SELECT 1 FROM categories WHERE key = ? AND active = 1', key))) return 0;
  tx(() => {
    const last = get<{ n: number }>('SELECT COALESCE(MAX(id), 0) n FROM notifications')!.n;
    replay(CITY_CASES, addCityAreas(lockedHash(), now), officers, now);
    // The replayed history should not arrive as a pile of new notifications.
    run('UPDATE notifications SET read_at = created_at WHERE id > ? AND created_at < ?', last, now - 4 * DAY);
  });
  return CITY_CASES.length;
}
