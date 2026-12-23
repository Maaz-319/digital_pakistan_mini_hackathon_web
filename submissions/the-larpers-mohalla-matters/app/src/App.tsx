// Temporary Phase 1 debug screen. Phase 2 replaces it.
import { useStore } from './store/store'
import { useT } from './i18n'
import { bucket, isConfirmed, isNeighbour, pickVerifiers, pledged } from './domain/machine'
import { pkr, timeLeft, tx } from './domain/format'
import { rateCard } from './domain/rateCard'
import type { MohallaId, Role, Session, Ticket } from './domain/types'

const roles: Role[] = ['citizen', 'reporter', 'leader', 'auditor']

export default function App() {
  const { state, dispatch, now } = useStore()
  const t = useT()
  const me = state.session

  const session = (role: Role, mohallaId: MohallaId, n = '2'): Session => ({
    role, mohallaId,
    userId: role === 'leader' ? `leader-${mohallaId}` : role === 'auditor' ? 'auditor' : `${mohallaId}-${role === 'reporter' ? '1' : n}`,
  })

  const actions = (k: Ticket) => {
    const list: [string, () => void][] = []
    const id = k.id
    const leads = me.role === 'leader' && me.mohallaId === k.leadMohallaId
    const resident = me.role === 'citizen' || me.role === 'reporter'
    if (resident && isNeighbour(k, me.mohallaId) && k.reporterId !== me.userId && !k.supporterIds.includes(me.userId))
      list.push([t.confirm, () => dispatch({ type: 'SUPPORT', id })])
    if (resident && isNeighbour(k, me.mohallaId) && k.quote && bucket(k.status) !== 'resolved' && pledged(k) + 500 <= k.quote)
      list.push([t.pledge, () => dispatch({ type: 'PLEDGE', id, amount: 500 })])
    if (leads && k.status === 'OPEN') {
      list.push(['Benchmark', () => dispatch({ type: 'BENCHMARK', id, quote: rateCard[k.category][0] })])
      list.push(['Out-of-range quote', () => dispatch({ type: 'BENCHMARK', id, quote: rateCard[k.category][1] + 1000, justification: 'Demo reason' })])
      list.push(['Escalate', () => dispatch({ type: 'ESCALATE', id })])
    }
    if (k.status === 'REVIEWED_BENCHMARKED' && (k.outOfRange ? me.role === 'auditor' : leads))
      list.push(['Release 50%', () => dispatch({ type: 'RELEASE_T1', id })])
    if (leads && ['ESCROW_50_RELEASED', 'AUDIT_REWORK', 'ESCALATED_EXTERNAL'].includes(k.status))
      list.push(['Submit sample proof', () => dispatch({ type: 'SUBMIT_PROOF', id, photo: 'sample', spend: [], verifierIds: pickVerifiers(k, state.residents) })])
    if (resident && k.status === 'PENDING_VERIFICATION' && k.verifierIds.includes(me.userId)
      && !k.votes.some(v => v.round === k.round && v.residentId === me.userId)) {
      list.push([t.verify, () => dispatch({ type: 'VOTE', id, ok: true })])
      list.push([t.reject, () => dispatch({ type: 'VOTE', id, ok: false, reason: 'Demo rejection' })])
    }
    if (me.role === 'auditor' && k.status === 'DISPUTED') {
      list.push(['Audit release', () => dispatch({ type: 'AUDIT_RELEASE', id })])
      list.push(['Audit rework', () => dispatch({ type: 'AUDIT_REWORK', id })])
    }
    return list
  }

  return (
    <main className="mx-auto max-w-xl p-3">
      <h1 className="text-2xl font-bold">{t.appName}</h1>
      <p className="mb-3 text-sm">{t.demoData}</p>
      <div className="flex flex-wrap gap-2">
        <button className="btn" onClick={() => dispatch({ type: 'SET_LANG', lang: state.lang === 'en' ? 'ur' : 'en' })}>{t.language}</button>
        <button className="btn" onClick={() => dispatch({ type: 'RESET' })}>{t.reset}</button>
        <button className="btn" onClick={() => dispatch({ type: 'ADVANCE_CLOCK', ms: 86400000 })}><bdi>+24h</bdi></button>
        <select className="btn" aria-label="Role" value={me.role} onChange={e => dispatch({ type: 'SET_SESSION', session: session(e.target.value as Role, me.mohallaId) })}>
          {roles.map(r => <option key={r} value={r}>{t[r]}</option>)}
        </select>
        <select className="btn" aria-label="Mohalla" value={me.mohallaId} onChange={e => dispatch({ type: 'SET_SESSION', session: session(me.role, e.target.value as MohallaId) })}>
          {state.mohallas.map(m => <option key={m.id} value={m.id}>{m.name[state.lang]}</option>)}
        </select>
        {me.role === 'citizen' && (
          <select className="btn" aria-label="Resident" value={me.userId} onChange={e => dispatch({ type: 'SET_SESSION', session: { ...me, userId: e.target.value } })}>
            {state.residents.filter(r => r.mohallaId === me.mohallaId).map(r => <option key={r.id} value={r.id}>{r.name[state.lang]}</option>)}
          </select>
        )}
      </div>
      <h2 className="mt-4 text-lg font-bold">{t.issues}</h2>
      {state.tickets.length === 0 && <p>No issues</p>}
      <ul>
        {state.tickets.map(k => {
          const due = k.dueAt === undefined ? null : timeLeft(k.dueAt, now)
          const paid = state.ledger.filter(e => e.ticketId === k.id).map(e => `${e.mohallaId} T${e.tranche} ${pkr(e.amount)}`)
          return (
            <li key={k.id} className="mt-2 rounded-md border border-green-900/30 bg-white p-3">
              <p className="font-bold"><bdi>{k.id}</bdi> {tx(k.title, state.lang)}</p>
              <p className="text-sm">
                {t[bucket(k.status)]} <bdi>({k.status})</bdi>
                {due && <> · <bdi>{due.hours}h</bdi> {due.overdue && <b className="text-red-700">{t.overdue}</b>}</>}
              </p>
              <p className="text-sm">{t.confirmations}: <bdi>{k.supporterIds.length}/3</bdi>{isConfirmed(k) && <b> ✓ {t.confirmed}</b>}</p>
              {k.quote && <p className="text-sm">{t.pledged}: <bdi>{pkr(pledged(k))} / {pkr(k.quote)}</bdi></p>}
              {paid.length > 0 && <p className="text-sm" dir="ltr">{paid.join(' | ')}</p>}
              {k.status === 'PENDING_VERIFICATION' && <p className="text-sm" dir="ltr">Verifiers: {k.verifierIds.join(', ')}</p>}
              <div className="mt-2 flex flex-wrap gap-2">
                {actions(k).map(([label, run]) => <button key={label} className="btn" onClick={run}>{label}</button>)}
              </div>
            </li>
          )
        })}
      </ul>
      <h2 className="mt-4 text-lg font-bold">{t.events}</h2>
      <ul>
        {state.events.map(e => (
          <li key={e.id} className="mt-2 rounded-md border border-green-900/30 bg-white p-3">
            <p className="font-bold">{tx(e.title, state.lang)}</p>
            <p className="text-sm">{tx(e.place, state.lang)} · {t.going}: <bdi>{e.rsvpIds.length}</bdi></p>
            {(me.role === 'citizen' || me.role === 'reporter') &&
              <button className="btn" aria-pressed={e.rsvpIds.includes(me.userId)} onClick={() => dispatch({ type: 'TOGGLE_RSVP', id: e.id })}>{e.rsvpIds.includes(me.userId) ? '✓ ' : ''}{t.join}</button>}
          </li>
        ))}
      </ul>
    </main>
  )
}
