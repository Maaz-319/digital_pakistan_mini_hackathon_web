import { tx } from '../../domain/format'
import { useStore } from '../../store/store'
import { S } from './strings'

export function EventList() {
  const { state, dispatch, now } = useStore()
  const s = S[state.lang]
  const me = state.session
  const isResident = me.role === 'citizen' || me.role === 'reporter'
  const locale = state.lang === 'ur' ? 'ur-PK' : 'en-PK'

  const mohallaName = (id: string) => state.mohallas.find(m => m.id === id)?.name[state.lang] ?? id
  const sorted = [...state.events].sort((a, b) => a.startsAt - b.startsAt)

  if (sorted.length === 0) {
    return <p className="card p-4 text-center text-sm text-slate-600">{s.empty}</p>
  }

  return (
    <ul className="space-y-2">
      {sorted.map(ev => {
        const ended = ev.startsAt < now
        const joined = ev.rsvpIds.includes(me.userId)
        return (
          <li key={ev.id} className="card space-y-2 p-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="rounded-full bg-green-100 px-2 py-0.5 text-[11px] font-semibold text-green-900">
                {ev.kind === 'cleanup' ? s.cleanup : s.meeting}
              </span>
              <span className="text-xs text-slate-600">
                <bdi>{ev.rsvpIds.length}</bdi> {s.attending}
              </span>
            </div>

            <h3 className="text-base font-bold text-slate-950" dir="auto">{tx(ev.title, state.lang)}</h3>
            <p className="text-xs text-slate-700">
              {mohallaName(ev.mohallaId)} · <span dir="auto">{tx(ev.place, state.lang)}</span>
            </p>
            <p className="text-xs text-slate-600">
              <bdi>{new Date(ev.startsAt).toLocaleString(locale, { dateStyle: 'medium', timeStyle: 'short' })}</bdi>
            </p>

            {ended ? (
              <span className="inline-block rounded bg-slate-200 px-2 py-1 text-xs font-semibold text-slate-700">
                {s.ended}
              </span>
            ) : isResident ? (
              <button
                type="button"
                aria-pressed={joined}
                onClick={() => dispatch({ type: 'TOGGLE_RSVP', id: ev.id })}
                className={`btn w-full text-sm font-semibold ${joined ? '' : 'btn-primary'}`}
              >
                {joined ? `✓ ${s.cancel}` : s.signUp}
              </button>
            ) : null}
          </li>
        )
      })}
    </ul>
  )
}
