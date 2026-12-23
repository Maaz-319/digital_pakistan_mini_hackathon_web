import { useRef, useState, type ChangeEvent, type FormEvent } from 'react'
import { pkr } from '../../domain/format'
import { pickVerifiers } from '../../domain/machine'
import { useStore } from '../../store/store'
import type { Ticket } from '../../domain/types'
import { compress } from '../report/compress'
import { samplePhotos } from '../report/samples'
import { S } from './strings'

interface Line {
  label: string
  amount: string
}

export function ProofForm({ ticket }: { ticket: Ticket }) {
  const { state, dispatch } = useStore()
  const s = S[state.lang]
  const [photo, setPhoto] = useState('')
  const [photoErr, setPhotoErr] = useState('')
  const [lines, setLines] = useState<Line[]>(ticket.quote ? [{ label: '', amount: '' }] : [])
  const [err, setErr] = useState('')
  const cameraRef = useRef<HTMLInputElement>(null)
  const fileRef = useRef<HTMLInputElement>(null)

  const handleFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    setPhotoErr('')
    try {
      setPhoto(await compress(file))
    } catch {
      setPhoto('')
      setPhotoErr(s.photoError)
    }
  }

  const updateLine = (i: number, patch: Partial<Line>) =>
    setLines(prev => prev.map((x, idx) => (idx === i ? { ...x, ...patch } : x)))

  const total = lines.reduce((n, l) => n + (Number(l.amount) > 0 ? Math.floor(Number(l.amount)) : 0), 0)

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    setErr('')
    if (!photo) {
      setErr(s.proofErrPhoto)
      return
    }
    const clean = lines
      .map(l => ({ label: l.label.trim(), amount: Number(l.amount) }))
      .filter(l => l.label.length > 0 && Number.isInteger(l.amount) && l.amount > 0)

    if (ticket.quote !== undefined) {
      if (clean.length === 0) {
        setErr(s.proofErrLine)
        return
      }
      const sum = clean.reduce((n, x) => n + x.amount, 0)
      if (sum > ticket.quote) {
        setErr(s.proofErrCap)
        return
      }
    }

    dispatch({
      type: 'SUBMIT_PROOF',
      id: ticket.id,
      photo,
      spend: clean,
      verifierIds: pickVerifiers(ticket, state.residents),
    })
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-3 rounded-lg border border-slate-200 bg-slate-50 p-3">
      <h4 className="text-sm font-bold text-slate-900">{s.proofTitle}</h4>

      <div className="space-y-2">
        <p className="text-xs font-medium text-slate-700">{s.afterPhoto}</p>
        <input ref={cameraRef} type="file" accept="image/*" capture="environment" className="hidden" onChange={handleFile} />
        <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={handleFile} />
        <div className="flex flex-wrap gap-2">
          <button type="button" className="btn text-xs" onClick={() => cameraRef.current?.click()}>{s.takePhoto}</button>
          <button type="button" className="btn text-xs" onClick={() => fileRef.current?.click()}>{s.choosePhoto}</button>
          <button type="button" className="btn text-xs" onClick={() => { setPhoto(samplePhotos[ticket.category]); setPhotoErr('') }}>{s.useSample}</button>
        </div>
        {photoErr && <p className="text-xs text-red-700">{photoErr}</p>}
        {photo && (
          <div className="space-y-1">
            <img src={photo} alt={s.afterPhoto} className="h-36 w-full rounded border border-slate-200 object-cover" />
            <p className="text-xs text-green-800">{s.photoReady}</p>
          </div>
        )}
      </div>

      <div className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs font-medium text-slate-700">{s.spendLines}</p>
          <button
            type="button"
            className="btn text-xs"
            onClick={() => setLines(prev => [...prev, { label: '', amount: '' }])}
          >
            + {s.addLine}
          </button>
        </div>

        {lines.map((line, i) => (
          <div key={i} className="grid grid-cols-1 gap-1.5 sm:grid-cols-[1fr_110px_auto]">
            <input
              type="text"
              dir="auto"
              placeholder={s.itemLabel}
              value={line.label}
              onChange={e => updateLine(i, { label: e.target.value })}
              className="btn w-full font-normal"
            />
            <input
              type="number"
              inputMode="numeric"
              min={1}
              step={1}
              placeholder={s.amountPkr}
              value={line.amount}
              onChange={e => updateLine(i, { amount: e.target.value })}
              className="btn w-full font-normal"
            />
            <button
              type="button"
              className="btn border-slate-300 text-xs text-slate-700"
              onClick={() => setLines(prev => prev.filter((_, idx) => idx !== i))}
            >
              {s.remove}
            </button>
          </div>
        ))}

        {ticket.quote !== undefined && (
          <p className={`text-xs ${total > ticket.quote ? 'font-semibold text-red-700' : 'text-slate-700'}`}>
            {s.total}: <bdi>{pkr(total)}</bdi> / {s.quoteCap}: <bdi>{pkr(ticket.quote)}</bdi>
          </p>
        )}
      </div>

      {err && <p role="alert" className="text-xs font-medium text-red-700">{err}</p>}

      <button type="submit" className="btn btn-primary w-full text-sm font-semibold">
        {s.submitProof}
      </button>
    </form>
  )
}
