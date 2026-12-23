import { useState } from 'react'
import { useStore } from '../../store/store'
import { S } from './strings'

const showStatuses = new Set([
  'PENDING_VERIFICATION',
  'VERIFIED_100_RELEASED',
  'DISPUTED',
  'AUDIT_RELEASED',
])

export function VerifyPanel({ id }: { id: string }) {
  const { state, dispatch } = useStore()
  const s = S[state.lang]
  const [rejecting, setRejecting] = useState(false)
  const [reason, setReason] = useState('')
  const [err, setErr] = useState('')

  const ticket = state.tickets.find(t => t.id === id)
  if (!ticket || !showStatuses.has(ticket.status) || ticket.verifierIds.length === 0) return null

  const me = state.session
  const roundVotes = ticket.votes.filter(v => v.round === ticket.round)
  const yesCount = roundVotes.filter(v => v.ok).length
  const isPending = ticket.status === 'PENDING_VERIFICATION'
  const isResident = me.role === 'citizen' || me.role === 'reporter'
  const myVote = roundVotes.find(v => v.residentId === me.userId)
  const canVote = isPending && isResident && ticket.verifierIds.includes(me.userId) && !myVote

  const residentOf = (rid: string) => state.residents.find(r => r.id === rid)

  const handleReject = () => {
    setErr('')
    if (!reason.trim()) {
      setErr(s.reasonErr)
      return
    }
    dispatch({ type: 'VOTE', id: ticket.id, ok: false, reason: reason.trim() })
    setRejecting(false)
    setReason('')
  }

  return (
    <section className="card space-y-3 p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-base font-bold text-green-950">{s.title}</h3>
        <span className="rounded-full border border-green-300 bg-green-50 px-2 py-0.5 text-[11px] font-medium text-green-900">
          {s.locationBadge}
        </span>
      </div>

      <p className="text-sm font-semibold text-slate-900">
        <bdi>{yesCount} / 3</bdi> {s.progress} · {s.round} <bdi>{ticket.round}</bdi>
      </p>

      <ul className="space-y-2">
        {ticket.verifierIds.map(vid => {
          const r = residentOf(vid)
          const v = roundVotes.find(x => x.residentId === vid)
          const label = r ? `${r.name[state.lang]} (${r.id})` : vid
          return (
            <li key={vid} className="space-y-1.5 rounded-lg border border-slate-200 bg-slate-50 p-2.5 text-sm">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-medium text-slate-900">{label}</span>
                <span
                  className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                    !v
                      ? 'bg-slate-200 text-slate-700'
                      : v.ok
                        ? 'bg-green-100 text-green-800'
                        : 'bg-red-100 text-red-800'
                  }`}
                >
                  {!v ? s.waiting : v.ok ? `✓ ${s.yes}` : `× ${s.no}`}
                </span>
              </div>
              {v?.reason && (
                <p className="text-xs text-red-800" dir="auto">{v.reason}</p>
              )}
              {isPending && !v && vid !== me.userId && r && (
                <button
                  type="button"
                  className="btn text-xs"
                  onClick={() =>
                    dispatch({
                      type: 'SET_SESSION',
                      session: {
                        role: vid === ticket.reporterId ? 'reporter' : 'citizen',
                        userId: vid,
                        mohallaId: r.mohallaId,
                      },
                    })
                  }
                >
                  {s.actAs}
                </button>
              )}
            </li>
          )
        })}
      </ul>

      {canVote && (
        <div className="space-y-2 border-t border-slate-200 pt-2">
          {!rejecting ? (
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <button
                type="button"
                className="btn btn-primary w-full text-sm font-semibold"
                onClick={() => dispatch({ type: 'VOTE', id: ticket.id, ok: true })}
              >
                {s.verifyYes}
              </button>
              <button
                type="button"
                className="btn w-full border-red-700 text-sm font-semibold text-red-800"
                onClick={() => setRejecting(true)}
              >
                {s.verifyNo}
              </button>
            </div>
          ) : (
            <div className="space-y-2 rounded-lg border border-red-200 bg-red-50 p-2.5">
              <label className="block space-y-1 text-xs font-medium text-red-900">
                {s.reasonLabel}
                <input
                  type="text"
                  dir="auto"
                  value={reason}
                  onChange={e => setReason(e.target.value)}
                  className="btn w-full border-red-300 font-normal"
                />
              </label>
              {err && <p role="alert" className="text-xs font-medium text-red-800">{err}</p>}
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  className="btn border-red-700 bg-red-700 text-sm font-semibold text-white"
                  onClick={handleReject}
                >
                  {s.submitReject}
                </button>
                <button
                  type="button"
                  className="btn text-sm"
                  onClick={() => { setRejecting(false); setErr('') }}
                >
                  {s.cancel}
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  )
}
