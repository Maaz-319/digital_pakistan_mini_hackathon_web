import { useState, type FormEvent } from 'react'
import { useStore } from '../../store/store'
import type { MohallaId } from '../../domain/types'
import { S } from './strings'

export function EventForm() {
  const { state, dispatch, now } = useStore()
  const s = S[state.lang]
  const me = state.session

  const [title, setTitle] = useState('')
  const [kind, setKind] = useState<'cleanup' | 'meeting'>('cleanup')
  const [mohallaId, setMohallaId] = useState<MohallaId>(me.mohallaId)
  const [when, setWhen] = useState('')
  const [place, setPlace] = useState('')
  const [err, setErr] = useState('')

  if (me.role === 'auditor') {
    return <p className="card p-3 text-xs text-slate-600">{s.readOnlyNote}</p>
  }

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    setErr('')
    const startsAt = when ? new Date(when).getTime() : NaN
    if (!title.trim() || !place.trim() || !Number.isFinite(startsAt) || startsAt <= now) {
      setErr(s.errFields)
      return
    }
    dispatch({
      type: 'ADD_EVENT',
      event: {
        id: `ev-${now}`,
        kind,
        title: title.trim(),
        place: place.trim(),
        mohallaId,
        startsAt,
        rsvpIds: [],
      },
    })
    setTitle('')
    setPlace('')
    setWhen('')
  }

  return (
    <form onSubmit={handleSubmit} className="card space-y-2.5 p-3">
      <h3 className="text-base font-bold text-green-950">{s.formTitle}</h3>

      <label className="block space-y-1 text-xs font-medium text-slate-800">
        {s.eventTitle}
        <input
          type="text"
          dir="auto"
          value={title}
          onChange={e => setTitle(e.target.value)}
          className="btn w-full font-normal"
        />
      </label>

      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        <label className="block space-y-1 text-xs font-medium text-slate-800">
          {s.kind}
          <select className="btn w-full font-normal" value={kind} onChange={e => setKind(e.target.value as 'cleanup' | 'meeting')}>
            <option value="cleanup">{s.cleanup}</option>
            <option value="meeting">{s.meeting}</option>
          </select>
        </label>

        <label className="block space-y-1 text-xs font-medium text-slate-800">
          {s.mohalla}
          <select className="btn w-full font-normal" value={mohallaId} onChange={e => setMohallaId(e.target.value as MohallaId)}>
            {state.mohallas.map(m => (
              <option key={m.id} value={m.id}>{m.name[state.lang]}</option>
            ))}
          </select>
        </label>
      </div>

      <label className="block space-y-1 text-xs font-medium text-slate-800">
        {s.dateTime}
        <input
          type="datetime-local"
          value={when}
          onChange={e => setWhen(e.target.value)}
          className="btn w-full font-normal"
        />
      </label>

      <label className="block space-y-1 text-xs font-medium text-slate-800">
        {s.place}
        <input
          type="text"
          dir="auto"
          value={place}
          onChange={e => setPlace(e.target.value)}
          className="btn w-full font-normal"
        />
      </label>

      {err && <p role="alert" className="text-xs font-medium text-red-700">{err}</p>}

      <button type="submit" className="btn btn-primary w-full text-sm font-semibold">
        {s.create}
      </button>
    </form>
  )
}
