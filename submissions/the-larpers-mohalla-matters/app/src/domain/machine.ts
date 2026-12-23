import type { Action, LedgerEntry, Resident, State, Status, Ticket } from './types'
import { inRange } from './rateCard'

export const HOUR = 3600000
export const now = (s: State) => Date.now() + s.clockOffset

export const bucket = (s: Status) =>
  s === 'OPEN' || s === 'ESCALATED_EXTERNAL' ? 'open'
  : s === 'VERIFIED_100_RELEASED' || s === 'AUDIT_RELEASED' ? 'resolved'
  : s === 'DISPUTED' ? 'disputed' : 'inProgress'

/** A report is neighbour-confirmed after 3 residents other than the reporter agree. */
export const isConfirmed = (t: Ticket) => t.supporterIds.length >= 3
export const pledged = (t: Ticket) => (t.pledges ?? []).reduce((n, p) => n + p.amount, 0)
export const isNeighbour = (t: Ticket, m: string) => t.shares.some(x => x.mohallaId === m)

/** Reporter + 2 random neighbours. Cluster: reporter + 1 lead + 1 co-signer. Call before dispatch. */
export function pickVerifiers(t: Ticket, residents: Resident[]): string[] {
  const chosen = [t.reporterId]
  const pick = (m: string) => {
    const pool = residents.filter(r => r.mohallaId === m && !chosen.includes(r.id))
    if (pool.length) chosen.push(pool[Math.floor(Math.random() * pool.length)].id)
  }
  const other = t.shares.find(x => x.mohallaId !== t.leadMohallaId)
  pick(t.leadMohallaId)
  pick(other ? other.mohallaId : t.leadMohallaId)
  return chosen
}

/** Ledger rows for one tranche, split by share. Returns [] if that tranche was already written. */
export function tranche(t: Ticket, no: 1 | 2, ledger: LedgerEntry[], at: number, by: string): LedgerEntry[] {
  if (!t.quote || ledger.some(e => e.ticketId === t.id && e.tranche === no)) return []
  const first = Math.floor(t.quote / 2)
  const total = no === 1 ? first : t.quote - first
  let used = 0
  return t.shares.map((x, i) => {
    const amount = i === t.shares.length - 1 ? total - used : Math.floor((total * x.pct) / 100)
    used += amount
    return { id: `${t.id}-${no}-${x.mohallaId}`, ticketId: t.id, mohallaId: x.mohallaId, tranche: no, amount, at, by }
  })
}

export function reducer(s: State, a: Action): State {
  const at = now(s)
  const me = s.session
  const isResident = me.role === 'citizen' || me.role === 'reporter'
  const find = (id: string) => s.tickets.find(t => t.id === id)
  const leads = (t: Ticket) => me.role === 'leader' && me.mohallaId === t.leadMohallaId
  const put = (t: Ticket, ledger: LedgerEntry[] = []): State =>
    ({ ...s, tickets: s.tickets.map(x => (x.id === t.id ? t : x)), ledger: [...s.ledger, ...ledger] })

  switch (a.type) {
    case 'SET_LANG': return { ...s, lang: a.lang }
    case 'SET_SESSION': return { ...s, session: a.session }
    case 'RESET': return s // handled in the store, which builds a fresh seed
    case 'ADD_TICKET': {
      if (!isResident || a.ticket.leadMohallaId !== me.mohallaId || find(a.ticket.id)) return s
      const t: Ticket = { ...a.ticket, status: 'OPEN', createdAt: at, dueAt: at + 48 * HOUR,
        round: 0, verifierIds: [], votes: [], reporterId: me.userId, supporterIds: [], pledges: [] }
      return { ...s, tickets: [t, ...s.tickets] }
    }
    case 'SUPPORT': {
      const t = find(a.id)
      if (!t || !isResident || !isNeighbour(t, me.mohallaId) || t.reporterId === me.userId || t.supporterIds.includes(me.userId)) return s
      const supporterIds = [...t.supporterIds, me.userId]
      const levels = ['low', 'medium', 'high', 'critical'] as const
      const urgency = supporterIds.length === 3
        ? levels[Math.min(levels.indexOf(t.urgency) + 1, levels.length - 1)]
        : t.urgency
      return put({ ...t, supporterIds, urgency })
    }
    case 'PLEDGE': {
      const t = find(a.id)
      if (!t || !isResident || !isNeighbour(t, me.mohallaId) || !t.quote || bucket(t.status) === 'resolved') return s
      if (!Number.isInteger(a.amount) || a.amount <= 0 || pledged(t) + a.amount > t.quote) return s
      return put({ ...t, pledges: [...(t.pledges ?? []), { residentId: me.userId, amount: a.amount }] })
    }
    case 'BENCHMARK': {
      const t = find(a.id)
      if (!t || !leads(t) || (t.status !== 'OPEN' && t.status !== 'REVIEWED_BENCHMARKED') || !Number.isInteger(a.quote) || a.quote <= 0) return s
      const outOfRange = !inRange(t.category, a.quote)
      if (outOfRange && !a.justification?.trim()) return s
      return put({ ...t, status: 'REVIEWED_BENCHMARKED', quote: a.quote, justification: outOfRange ? a.justification?.trim() : undefined, outOfRange, dueAt: undefined })
    }
    case 'ESCALATE': {
      const t = find(a.id)
      if (!t || !leads(t) || t.status !== 'OPEN') return s
      return put({ ...t, status: 'ESCALATED_EXTERNAL', route: 'utility', dueAt: at + 168 * HOUR })
    }
    case 'RELEASE_T1': {
      const t = find(a.id)
      if (!t || t.status !== 'REVIEWED_BENCHMARKED') return s
      if (t.outOfRange ? me.role !== 'auditor' : !leads(t)) return s
      return put({ ...t, status: 'ESCROW_50_RELEASED', dueAt: at + 72 * HOUR }, tranche(t, 1, s.ledger, at, me.userId))
    }
    case 'SUBMIT_PROOF': {
      const t = find(a.id)
      if (!t || !leads(t) || !['ESCROW_50_RELEASED', 'AUDIT_REWORK', 'ESCALATED_EXTERNAL'].includes(t.status)) return s
      if (!a.photo || new Set(a.verifierIds).size !== 3 || !a.verifierIds.includes(t.reporterId)) return s
      return put({ ...t, status: 'PENDING_VERIFICATION', afterPhoto: a.photo, spend: a.spend,
        verifierIds: a.verifierIds, round: t.round + 1, dueAt: at + 120 * HOUR })
    }
    case 'VOTE': {
      const t = find(a.id)
      if (!t || !isResident || t.status !== 'PENDING_VERIFICATION' || !t.verifierIds.includes(me.userId)) return s
      if (t.dueAt !== undefined && at > t.dueAt) return s
      if (t.votes.some(v => v.round === t.round && v.residentId === me.userId)) return s
      if (!a.ok && !a.reason?.trim()) return s
      const votes = [...t.votes, { residentId: me.userId, ok: a.ok, reason: a.reason, at, round: t.round }]
      if (!a.ok) return put({ ...t, votes, status: 'DISPUTED', dueAt: undefined })
      if (votes.filter(v => v.round === t.round && v.ok).length < 3) return put({ ...t, votes })
      return put({ ...t, votes, status: 'VERIFIED_100_RELEASED', dueAt: undefined }, tranche(t, 2, s.ledger, at, 'neighbours'))
    }
    case 'AUDIT_RELEASE': {
      const t = find(a.id)
      if (!t || me.role !== 'auditor' || t.status !== 'DISPUTED') return s
      return put({ ...t, status: 'AUDIT_RELEASED' }, tranche(t, 2, s.ledger, at, me.userId))
    }
    case 'AUDIT_REWORK': {
      const t = find(a.id)
      if (!t || me.role !== 'auditor' || t.status !== 'DISPUTED') return s
      return put({ ...t, status: 'AUDIT_REWORK', dueAt: at + 72 * HOUR })
    }
    case 'ADD_EVENT':
      return s.events.some(e => e.id === a.event.id) ? s : { ...s, events: [...s.events, a.event] }
    case 'TOGGLE_RSVP': {
      if (!isResident) return s
      return { ...s, events: s.events.map(e => e.id !== a.id ? e : { ...e, rsvpIds: e.rsvpIds.includes(me.userId)
        ? e.rsvpIds.filter(x => x !== me.userId) : [...e.rsvpIds, me.userId] }) }
    }
    case 'ADD_SUBMISSION': {
      const n = a.submission
      const phase = s.campaigns.find(c => c.id === n.campaignId)?.phases.find(p => p.no === n.phase)
      if (!phase || !isResident || n.residentId !== me.userId || n.mohallaId !== me.mohallaId) return s
      if (at < phase.startsAt || at > phase.endsAt) return s
      const mine = s.submissions.filter(x => x.campaignId === n.campaignId && x.residentId === me.userId)
      if (n.phase === 1 && mine.some(x => x.phase === 1)) return s
      if (n.phase === 2 && (!mine.some(x => x.phase === 1 && x.id === n.parentId) || mine.some(x => x.phase === 2))) return s
      return { ...s, submissions: [...s.submissions, { ...n, at }] }
    }
    case 'ADVANCE_CLOCK':
      return reducer({ ...s, clockOffset: s.clockOffset + a.ms }, { type: 'TICK' })
    case 'TICK': {
      const late = (t: Ticket) => t.status === 'PENDING_VERIFICATION' && t.dueAt !== undefined && at > t.dueAt
      if (!s.tickets.some(late)) return s
      return { ...s, tickets: s.tickets.map(t => (late(t) ? { ...t, status: 'DISPUTED' as const, dueAt: undefined } : t)) }
    }
  }
}
