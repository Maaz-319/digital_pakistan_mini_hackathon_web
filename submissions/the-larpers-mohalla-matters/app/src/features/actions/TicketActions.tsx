import { useState } from 'react'
import { useStore } from '../../store/store'
import { BenchmarkForm } from './BenchmarkForm'
import { ProofForm } from './ProofForm'
import { S } from './strings'

export function TicketActions({ id }: { id: string }) {
  const { state, dispatch } = useStore()
  const s = S[state.lang]
  const [editingQuote, setEditingQuote] = useState(false)

  const ticket = state.tickets.find(t => t.id === id)
  if (!ticket) return null

  const me = state.session
  const isLead = me.role === 'leader' && me.mohallaId === ticket.leadMohallaId

  const nextLine = () => {
    if (ticket.status === 'OPEN' || ticket.status === 'ESCROW_50_RELEASED' || ticket.status === 'AUDIT_REWORK' || ticket.status === 'ESCALATED_EXTERNAL') {
      return s.nextLeader
    }
    if (ticket.status === 'REVIEWED_BENCHMARKED') {
      return ticket.outOfRange ? s.nextAuditor : s.nextLeader
    }
    if (ticket.status === 'PENDING_VERIFICATION') return s.nextVerifiers
    if (ticket.status === 'DISPUTED') return s.nextAuditor
    return s.noneNeeded
  }

  let body = null

  if (isLead && ticket.status === 'OPEN') {
    body = (
      <div className="space-y-3">
        <BenchmarkForm ticket={ticket} />
        <button
          type="button"
          className="btn w-full border-amber-700 text-sm text-amber-900"
          onClick={() => dispatch({ type: 'ESCALATE', id: ticket.id })}
        >
          {s.escalate}
        </button>
      </div>
    )
  } else if (isLead && ticket.status === 'REVIEWED_BENCHMARKED') {
    body = (
      <div className="space-y-2.5">
        {editingQuote ? (
          <BenchmarkForm ticket={ticket} onSaved={() => setEditingQuote(false)} />
        ) : (
          <button type="button" className="btn w-full text-sm" onClick={() => setEditingQuote(true)}>
            {s.editQuote}
          </button>
        )}
        {ticket.outOfRange ? (
          <p className="rounded-lg border border-amber-300 bg-amber-50 p-2.5 text-sm font-medium text-amber-950">
            {s.waitingAuditor}
          </p>
        ) : (
          <button
            type="button"
            className="btn btn-primary w-full text-sm font-semibold"
            onClick={() => dispatch({ type: 'RELEASE_T1', id: ticket.id })}
          >
            {s.release50}
          </button>
        )}
      </div>
    )
  } else if (me.role === 'auditor' && ticket.status === 'REVIEWED_BENCHMARKED' && ticket.outOfRange) {
    body = (
      <button
        type="button"
        className="btn btn-primary w-full text-sm font-semibold"
        onClick={() => dispatch({ type: 'RELEASE_T1', id: ticket.id })}
      >
        {s.approveRelease50}
      </button>
    )
  } else if (
    isLead &&
    (ticket.status === 'ESCROW_50_RELEASED' ||
      ticket.status === 'AUDIT_REWORK' ||
      ticket.status === 'ESCALATED_EXTERNAL')
  ) {
    body = <ProofForm ticket={ticket} />
  }

  return (
    <section className="card space-y-2 p-3">
      <h3 className="text-base font-bold text-green-950">{s.actions}</h3>
      {body ?? (
        <p className="text-sm text-slate-700">
          <span className="font-semibold">{s.waitingNext}</span> {nextLine()}
        </p>
      )}
    </section>
  )
}
