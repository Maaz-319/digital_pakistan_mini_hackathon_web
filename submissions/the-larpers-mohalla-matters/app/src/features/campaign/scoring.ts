import type { Campaign, MohallaId, State } from '../../domain/types'

export function currentPhase(c: Campaign, now: number): 1 | 2 | null {
  for (const p of c.phases) {
    if (now >= p.startsAt && now <= p.endsAt) return p.no
  }
  return null
}

export function score(
  state: State,
  campaignId: string,
): { mohallaId: MohallaId; raw: number; perThousand: number }[] {
  const campaign = state.campaigns.find(c => c.id === campaignId)
  const ptsFor = (no: 1 | 2) => campaign?.phases.find(p => p.no === no)?.points ?? (no === 1 ? 30 : 70)
  const subs = state.submissions.filter(s => s.campaignId === campaignId)
  return state.mohallas.map(m => {
    const raw = subs
      .filter(s => s.mohallaId === m.id)
      .reduce((sum, s) => sum + ptsFor(s.phase), 0)
    const perThousand = m.population > 0 ? (raw / m.population) * 1000 : 0
    return { mohallaId: m.id, raw, perThousand }
  })
}
