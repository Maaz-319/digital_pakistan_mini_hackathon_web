import type { L, LedgerEntry, Mohalla, MohallaId, Resident, State, Submission, Ticket, Point } from './types'
import { HOUR, tranche } from './machine'
import { samplePhotos } from '../features/report/samples'

const l = (en: string, ur: string): L => ({ en, ur })
const square = (x: number, y: number): Point[] => [[x, y], [x + 180, y], [x + 180, y + 180], [x, y + 180]]
const area = (id: MohallaId, name: L, population: number, leaderName: L, x: number, y: number): Mohalla =>
  ({ id, name, population, leaderName, polygon: square(x, y), center: [x + 90, y + 90] })

export function seed(): State {
  const t0 = Date.now()
  const D = 24 * HOUR
  const mohallas = [
    area('mtk', l('Model Town Block K', 'ماڈل ٹاؤن بلاک کے'), 8500, l('Demo Leader A', 'نمونہ لیڈر الف'), 0, 0),
    area('tsb', l('Township Sector B1', 'ٹاؤن شپ سیکٹر بی ون'), 14000, l('Demo Leader B', 'نمونہ لیڈر ب'), 180, 0),
    area('gbc', l('Gulberg III Sector C', 'گلبرگ تھری سیکٹر سی'), 4200, l('Demo Leader C', 'نمونہ لیڈر ج'), 0, 180),
    area('shd', l('Shadman I', 'شادمان ون'), 2600, l('Demo Leader D', 'نمونہ لیڈر د'), 180, 180),
  ]
  const residents: Resident[] = mohallas.flatMap(m => [1, 2, 3, 4, 5].map(n =>
    ({ id: `${m.id}-${n}`, name: l(`Resident ${m.id}-${n}`, `رہائشی ${m.id}-${n}`), mohallaId: m.id })))

  const make = (id: string, m: MohallaId, category: Ticket['category'], title: L, more: Partial<Ticket> = {}): Ticket => {
    const c = mohallas.find(x => x.id === m)!.center
    return { id, title, category, urgency: 'medium', status: 'OPEN', route: 'local', leadMohallaId: m,
      shares: [{ mohallaId: m, pct: 100 }], pin: [c[0], c[1]], reporterId: `${m}-1`, supporterIds: [],
      createdAt: t0 - 2 * D, spend: [], round: 0, verifierIds: [], votes: [], ...more }
  }
  const yes = (ids: string[]) => ids.map(residentId => ({ residentId, ok: true, at: t0 - HOUR, round: 1 }))
  const v = (m: string) => [`${m}-1`, `${m}-3`, `${m}-2`]

  const tickets: Ticket[] = [
    make('MM-101', 'gbc', 'garbage', l('Garbage pile near the park', 'پارک کے قریب کچرے کا ڈھیر'), { pin: [65, 245], dueAt: t0 + 40 * HOUR, supporterIds: ['gbc-3', 'gbc-4'] }),
    make('MM-102', 'shd', 'streetlight', l('Street light not working', 'گلی کی بتی خراب ہے'), { pin: [240, 245], dueAt: t0 - 20 * HOUR, urgency: 'high' }),
    make('MM-103', 'tsb', 'water_power', l('Transformer fault', 'ٹرانسفارمر خراب ہے'), { pin: [275, 90], status: 'ESCALATED_EXTERNAL', route: 'utility', urgency: 'critical', dueAt: t0 + 5 * D }),
    make('MM-104', 'mtk', 'road', l('Broken road', 'ٹوٹی ہوئی سڑک'), { pin: [65, 65], status: 'ESCROW_50_RELEASED', quote: 30000, dueAt: t0 + 3 * D, supporterIds: ['mtk-3', 'mtk-4', 'mtk-5'],
      pledges: [{ residentId: 'mtk-3', amount: 2000 }, { residentId: 'mtk-4', amount: 1500 }] }),
    make('MM-105', 'mtk', 'streetlight', l('Two street lights repaired, please check', 'دو بتیاں مرمت ہوئیں، تصدیق کریں'),
      { pin: [118, 122], status: 'PENDING_VERIFICATION', quote: 6000, beforePhoto: samplePhotos.streetlight, dueAt: t0 + 96 * HOUR, round: 1, verifierIds: v('mtk'), votes: yes(['mtk-1', 'mtk-3']) }),
    make('MM-106', 'gbc', 'garbage', l('Market garbage cleared', 'بازار کا کچرا صاف ہوا'),
      { pin: [125, 305], status: 'VERIFIED_100_RELEASED', quote: 9000, beforePhoto: samplePhotos.garbage, afterPhoto: samplePhotos.garbage, round: 1, verifierIds: v('gbc'), votes: yes(v('gbc')) }),
    make('MM-107', 'shd', 'water_power', l('Water pipe leaking', 'پانی کا پائپ لیک ہے'),
      { pin: [300, 305], status: 'DISPUTED', quote: 12000, round: 1, verifierIds: v('shd'),
        votes: [{ residentId: 'shd-3', ok: false, reason: 'Still leaking / اب بھی لیک ہے', at: t0 - HOUR, round: 1 }] }),
    make('MM-108', 'mtk', 'sewage', l('Shared main drain blocked', 'مشترکہ مین نالہ بند ہے'),
      { status: 'ESCROW_50_RELEASED', quote: 24000, urgency: 'high', dueAt: t0 + 2 * D, pin: [180, 90],
        shares: [{ mohallaId: 'mtk', pct: 60 }, { mohallaId: 'tsb', pct: 40 }] }),
  ]

  let ledger: LedgerEntry[] = []
  for (const t of tickets) {
    if (!t.quote) continue
    ledger = [...ledger, ...tranche(t, 1, ledger, t0 - D, 'seed')]
    if (t.status === 'VERIFIED_100_RELEASED') ledger = [...ledger, ...tranche(t, 2, ledger, t0 - HOUR, 'seed')]
  }

  const counts: [MohallaId, number][] = [['tsb', 40], ['mtk', 22], ['gbc', 14], ['shd', 11]]
  const submissions: Submission[] = counts.flatMap(([m, n]) => Array.from({ length: n }, (_, i): Submission =>
    ({ id: `seed-${m}-${i}`, campaignId: 'plant', phase: 1, mohallaId: m, residentId: `${m}-s${i}`, at: t0 - D })))

  return {
    v: 1, lang: 'en', clockOffset: 0, session: { role: 'citizen', userId: 'mtk-2', mohallaId: 'mtk' },
    mohallas, residents, tickets, ledger, submissions,
    events: [
      { id: 'ev1', kind: 'cleanup', title: l('Street clean-up', 'گلی کی صفائی'), place: l('Block K park', 'بلاک کے پارک'), mohallaId: 'mtk', startsAt: t0 + 2 * D, rsvpIds: [] },
      { id: 'ev2', kind: 'meeting', title: l('Mohalla meeting', 'محلہ اجلاس'), place: l('Community hall', 'کمیونٹی ہال'), mohallaId: 'tsb', startsAt: t0 + 4 * D, rsvpIds: [] },
    ],
    campaigns: [
      { id: 'plant', title: l('Green Punjab Spring Plantation', 'سرسبز پنجاب بہار شجرکاری'), phases: [
        { no: 1, points: 30, startsAt: t0 - 5 * D, endsAt: t0 + 20 * HOUR },
        { no: 2, points: 70, startsAt: t0 + 20 * HOUR, endsAt: t0 + 21 * D }] },
      { id: 'dengue', title: l('Anti-Dengue Mohalla Sweep', 'انسداد ڈینگی محلہ مہم'), phases: [
        { no: 1, points: 30, startsAt: t0 + 30 * D, endsAt: t0 + 37 * D },
        { no: 2, points: 70, startsAt: t0 + 37 * D, endsAt: t0 + 51 * D }] },
    ],
  }
}
