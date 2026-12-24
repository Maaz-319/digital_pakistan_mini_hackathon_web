/**
 * Demonstration areas, residents and reports outside Lahore. The neighbourhoods are real and their
 * centres come from OpenStreetMap; every report is fictional and stored with is_demo = 1.
 */
import type { Case, Step } from './seed.ts';

/** Name, Urdu name, latitude, longitude, radius in metres, active demo residents. Fewer than 10 in a city withholds its score. */
export const CITY_AREAS: [string, string, number, number, number, number][] = [
  ['Clifton', 'کلفٹن', 24.8191, 67.0262, 2600, 11],
  ['Saddar Karachi', 'صدر کراچی', 24.8606, 67.0317, 1900, 6],
  ['Gulshan-e-Iqbal', 'گلشن اقبال', 24.9067, 67.0987, 3000, 11],
  ['North Nazimabad', 'نارتھ ناظم آباد', 24.9425, 67.0477, 2600, 4],
  ['F-7', 'ایف سیون', 33.7204, 73.0561, 1400, 11],
  ['G-9', 'جی نائن', 33.6914, 73.0307, 1400, 5],
  ['I-10', 'آئی ٹین', 33.6482, 73.0369, 1500, 4],
  ['Saddar Rawalpindi', 'صدر راولپنڈی', 33.5979, 73.0501, 1500, 11],
  ['Satellite Town Rawalpindi', 'سیٹلائٹ ٹاؤن راولپنڈی', 33.6384, 73.0697, 1700, 4],
  ['Clock Tower Faisalabad', 'گھنٹہ گھر فیصل آباد', 31.4187, 73.0791, 1500, 11],
  ['Peoples Colony', 'پیپلز کالونی', 31.4085, 73.1083, 1800, 4],
  ['Hayatabad', 'حیات آباد', 33.9767, 71.4373, 2600, 11],
  ['University Town', 'یونیورسٹی ٹاؤن', 33.9941, 71.4967, 1500, 4],
  ['Multan Cantonment', 'ملتان چھاؤنی', 30.1764, 71.4142, 2000, 4],
  ['Gulgasht Colony', 'گلگشت کالونی', 30.2303, 71.4741, 1800, 11],
  ['Jinnah Road Quetta', 'جناح روڈ کوئٹہ', 30.1912, 67.008, 1400, 5],
  ['Satellite Town Quetta', 'سیٹلائٹ ٹاؤن کوئٹہ', 30.1662, 67.0015, 1500, 4],
  ['Satellite Town Gujranwala', 'سیٹلائٹ ٹاؤن گوجرانوالہ', 32.162, 74.2004, 1500, 5],
  ['Civil Lines Gujranwala', 'سول لائنز گوجرانوالہ', 32.1767, 74.1873, 1300, 4],
  ['Sialkot Cantonment', 'سیالکوٹ چھاؤنی', 32.5163, 74.5607, 1900, 6],
  ['Latifabad', 'لطیف آباد', 25.3678, 68.3566, 2400, 5],
  ['Qasimabad', 'قاسم آباد', 25.3954, 68.3334, 2000, 4],
  ['Satellite Town Bahawalpur', 'سیٹلائٹ ٹاؤن بہاولپور', 29.3888, 71.7093, 1700, 6],
];

/** title, description, category, severity, impact, street, what the crew did */
const KINDS: Record<string, [string, string, string, number, number, string, string]> = {
  heap: ['Uncollected waste beside the shops', 'Bags have been left beside the shops for several days and are spreading into the road.', 'garbage', 2, 3, 'Market road', 'Waste removed and the pavement washed.'],
  bin: ['Waste container overflowing', 'The container is full and rubbish is piling up around it. Cats and dogs tear the bags at night.', 'garbage', 2, 2, 'Near the park', 'Container emptied and moved off the footpath.'],
  burn: ['Rubbish being burned near homes', 'Waste is set on fire most evenings. The smoke comes straight into nearby houses.', 'garbage', 4, 2, 'Empty plot', 'Plot cleared and a warning board installed.'],
  drainwaste: ['Rubbish dumped into the drain', 'Plastic and food waste is thrown into the open drain, and it has stopped flowing.', 'garbage', 3, 3, 'Drain road', 'Drain cleared by hand and with a loader.'],
  pothole: ['Large pothole on the main road', 'Vehicles brake suddenly or swerve to avoid it. It fills with water and cannot be seen after rain.', 'road', 3, 3, 'Main road', 'Pothole cut, filled and levelled.'],
  crack: ['Road surface breaking up', 'The top layer has come loose along this stretch and stones are thrown up by traffic.', 'road', 2, 3, 'Link road', 'Section resurfaced.'],
  cut: ['Trench left open after pipe work', 'A trench was dug across the street and never filled. Cars cannot pass and people step around it in the dark.', 'road', 3, 2, 'Residential street', 'Trench filled and compacted.'],
  leak: ['Water line leaking into the street', 'Clean water has been running into the street for days while nearby homes have low pressure.', 'water', 3, 2, 'Residential street', 'Joint replaced and the line tested.'],
  dry: ['No water supply for four days', 'The whole street has had no supply for four days. Families are paying for tankers.', 'water', 3, 3, 'Residential block', 'Valve repaired and supply restored.'],
  dirty: ['Tap water has a bad smell', 'The water has been yellow and smells since last week. Children in two homes have been unwell.', 'water', 4, 2, 'Residential block', 'Line flushed and samples checked.'],
  sewage: ['Sewage standing in the street', 'A blocked line has pushed sewage into the street. People cannot reach the mosque without stepping in it.', 'sewerage', 4, 3, 'Mosque street', 'Main line opened with a suction machine.'],
  gutter: ['Broken gutter cover near the school', 'The cover is cracked and moves when stepped on. Children pass here twice a day.', 'sewerage', 3, 2, 'School road', 'Cover replaced with a new one.'],
  manhole: ['Open manhole in the market street', 'There is no cover on this manhole and the street is crowded in the evening.', 'sewerage', 4, 3, 'Market street', 'New cover fitted and sealed.'],
  dark: ['Street lights not working', 'Every light on this stretch is off. It is completely dark after sunset.', 'lighting', 3, 2, 'Service road', 'Fuse and four lamps replaced.'],
  crossing: ['No light at the busy crossing', 'Drivers cannot see people crossing here at night because the only light has failed.', 'lighting', 3, 3, 'Main crossing', 'Lamp replaced and aimed at the crossing.'],
  wire: ['Loose electric wire near a shop', 'A bare wire hangs at head height outside the shop and sparks when the wind blows.', 'lighting', 4, 2, 'Bazaar street', 'Wire isolated and secured.'],
  bench: ['Broken railing in the public park', 'The railing beside the steps has come off and older people have nothing to hold.', 'property', 2, 2, 'Public park', 'Railing welded and repainted.'],
  wall: ['Boundary wall leaning at the playground', 'The wall leans over the path where children play and bricks have already fallen.', 'property', 4, 2, 'Playground', 'Unsafe section removed and rebuilt.'],
};
type Stage = 'new' | 'one' | 'verified' | 'accepted' | 'assigned' | 'working' | 'awaiting' | 'unconfirmed' | 'fixed' | 'disputed' | 'rejected';
const HAZARD: Record<string, string> = { manhole: 'OPEN_MANHOLE', wire: 'LIVE_WIRE' };

/** `slow` stretches the repair, so some work finishes after its deadline. */
function steps(stage: Stage, i: number, done: string, slow: boolean): Step[] {
  const three: Step = ['confirm', 1, i, i + 1, i + 2];
  const team: Step[] = [three, ['accept', 2], ['assign', 2.6]];
  const fixed = slow ? 13 : 4;
  return ({
    new: [], one: [['confirm', 0.4, i]], verified: [three], accepted: [three, ['accept', 2]], assigned: team,
    working: [...team, ['start', 3.2, 'Crew inspected the site and started work.']],
    awaiting: [...team, ['resolve', 3.5, done]], unconfirmed: [...team, ['resolve', fixed, done]],
    fixed: [...team, ['resolve', fixed, done], ['yes', fixed + 1.5, i % 2 ? 'Fixed. Thank you.' : '']],
    disputed: [...team, ['resolve', 3.5, done], ['no', 5, 'Only part of the problem was fixed. Please check again.']],
    rejected: [['reject', 3, 'Our team visited twice and could not find this problem at the marked place.']],
  } as Record<Stage, Step[]>)[stage];
}

/** kind, east and north of the area centre in metres, age in days, stage, slow repair */
type Spot = [keyof typeof KINDS & string, number, number, number, Stage, boolean?];
const SPOTS: [string, string, Spot[]][] = [
  ['Karachi', 'Clifton', [['sewage', 320, 210, 6, 'working'], ['drainwaste', 410, 150, 4, 'verified'], ['heap', 260, 330, 2, 'one'], ['pothole', -640, 480, 23, 'fixed'], ['dark', -900, -300, 48, 'fixed', true], ['bench', 1100, -620, 74, 'fixed']]],
  ['Karachi', 'Saddar Karachi', [['heap', 90, 140, 5, 'accepted'], ['manhole', 180, 60, 0.6, 'new'], ['drainwaste', -60, 230, 11, 'assigned'], ['crack', -420, -310, 37, 'unconfirmed'], ['wire', 520, -240, 58, 'fixed']]],
  ['Karachi', 'Gulshan-e-Iqbal', [['dry', 540, 380, 7, 'working'], ['leak', 620, 300, 9, 'verified'], ['dirty', 480, 450, 3, 'verified'], ['bin', -820, 610, 7, 'awaiting'], ['pothole', -300, -740, 31, 'fixed', true], ['crossing', 1300, -200, 66, 'fixed'], ['cut', -1200, -560, 92, 'fixed']]],
  ['Karachi', 'North Nazimabad', [['sewage', -240, 160, 13, 'accepted'], ['gutter', -170, 240, 8, 'verified'], ['burn', 760, -520, 44, 'fixed']]],
  ['Islamabad', 'F-7', [['dark', 210, -160, 5, 'verified'], ['crack', -380, 290, 14, 'assigned'], ['bench', 520, 410, 34, 'fixed'], ['leak', -610, -350, 63, 'fixed']]],
  ['Islamabad', 'G-9', [['heap', 60, 90, 8, 'working'], ['bin', 150, 20, 3, 'one'], ['gutter', -330, 270, 8, 'awaiting'], ['pothole', 440, -390, 51, 'fixed']]],
  ['Islamabad', 'I-10', [['drainwaste', 140, -210, 12, 'accepted'], ['burn', 230, -130, 6, 'verified'], ['crossing', -470, 360, 80, 'fixed', true]]],
  ['Rawalpindi', 'Saddar Rawalpindi', [['heap', 120, 80, 9, 'assigned'], ['sewage', 200, 170, 4, 'verified'], ['wire', -260, -140, 1.1, 'new'], ['pothole', -420, 330, 28, 'fixed', true], ['dark', 510, -370, 70, 'fixed']]],
  ['Rawalpindi', 'Satellite Town Rawalpindi', [['dry', -190, 220, 10, 'working'], ['leak', -110, 300, 9, 'disputed'], ['bin', 480, -260, 55, 'fixed']]],
  ['Faisalabad', 'Clock Tower Faisalabad', [['heap', 70, 60, 6, 'accepted'], ['drainwaste', -120, 130, 3, 'verified'], ['bin', 190, -70, 1.5, 'one'], ['crack', -390, -280, 26, 'unconfirmed'], ['crossing', 430, 340, 60, 'fixed']]],
  ['Faisalabad', 'Peoples Colony', [['dirty', 230, 180, 5, 'verified'], ['cut', -440, -260, 41, 'fixed']]],
  ['Peshawar', 'Hayatabad', [['dry', 260, -330, 8, 'working'], ['dark', 340, -250, 4, 'one'], ['pothole', -720, 410, 6, 'awaiting'], ['bench', 870, 530, 57, 'fixed']]],
  ['Peshawar', 'University Town', [['sewage', 110, 150, 12, 'accepted'], ['heap', 180, 90, 5, 'verified'], ['gutter', -360, -290, 46, 'fixed', true]]],
  ['Multan', 'Gulgasht Colony', [['heap', 160, 120, 7, 'assigned'], ['burn', 240, 50, 3, 'verified'], ['leak', -410, 330, 29, 'fixed'], ['dark', 530, -420, 68, 'fixed']]],
  ['Multan', 'Multan Cantonment', [['crack', -150, 210, 10, 'accepted'], ['wall', 420, -330, 24, 'rejected'], ['bin', 260, 370, 53, 'fixed']]],
  ['Quetta', 'Jinnah Road Quetta', [['dry', 90, -120, 9, 'accepted'], ['heap', 170, -60, 4, 'verified'], ['crossing', -340, 280, 36, 'fixed', true]]],
  ['Quetta', 'Satellite Town Quetta', [['leak', 210, 190, 6, 'one'], ['pothole', -380, -240, 62, 'fixed']]],
  ['Gujranwala', 'Satellite Town Gujranwala', [['drainwaste', 130, 100, 11, 'working'], ['sewage', 60, 180, 5, 'verified'], ['dark', -400, -310, 47, 'fixed']]],
  ['Gujranwala', 'Civil Lines Gujranwala', [['burn', -140, 160, 3, 'one'], ['crack', 350, -260, 39, 'fixed']]],
  ['Sialkot', 'Sialkot Cantonment', [['pothole', 180, 140, 8, 'assigned'], ['cut', 260, 80, 4, 'verified'], ['bin', -520, -310, 32, 'fixed'], ['bench', 610, 420, 71, 'fixed']]],
  ['Hyderabad', 'Latifabad', [['sewage', 220, -180, 7, 'accepted'], ['gutter', 300, -110, 2, 'one'], ['dry', -610, 440, 43, 'fixed', true]]],
  ['Hyderabad', 'Qasimabad', [['leak', -160, 240, 10, 'working'], ['heap', 480, -330, 59, 'fixed']]],
  ['Bahawalpur', 'Satellite Town Bahawalpur', [['dark', 170, 130, 5, 'verified'], ['bin', 90, 220, 9, 'awaiting'], ['crack', -430, -290, 38, 'fixed'], ['bench', 520, 360, 65, 'fixed']]],
];

export const CITY_CASES: Case[] = SPOTS.flatMap(([city, area, spots], n) =>
  spots.map(([kind, east, north, age, stage, slow], i) => {
    const [title, text, cat, sev, imp, street, done] = KINDS[kind];
    const hazard = HAZARD[kind];
    return { title, text, cat, area, city, at: [east, north], street: `${street}, ${area}`, age, sev, imp, hazard, steps: steps(stage, n + i, done, Boolean(slow)) };
  }));
