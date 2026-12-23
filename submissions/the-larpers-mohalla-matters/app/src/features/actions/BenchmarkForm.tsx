import { useState, type FormEvent } from 'react'
import { pkr } from '../../domain/format'
import { inRange, rateCard } from '../../domain/rateCard'
import { useStore } from '../../store/store'
import type { Ticket } from '../../domain/types'
import { S } from './strings'

export function BenchmarkForm({ ticket, onSaved }: { ticket: Ticket; onSaved?: () => void }) {
  const { state, dispatch } = useStore()
  const s = S[state.lang]
  const [low, high] = rateCard[ticket.category]
  const [quoteText, setQuoteText] = useState(ticket.quote ? String(ticket.quote) : '')
  const [justification, setJustification] = useState(ticket.justification ?? '')
  const [err, setErr] = useState('')

  const parsed = Number(quoteText)
  const validInt = Number.isInteger(parsed) && parsed > 0
  const outside = validInt && !inRange(ticket.category, parsed)

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    setErr('')
    if (!validInt) {
      setErr(s.quoteErrInt)
      return
    }
    if (outside && !justification.trim()) {
      setErr(s.quoteErrJust)
      return
    }
    dispatch({
      type: 'BENCHMARK',
      id: ticket.id,
      quote: parsed,
      justification: outside ? justification.trim() : undefined,
    })
    onSaved?.()
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-2 rounded-lg border border-slate-200 bg-slate-50 p-3">
      <p className="text-xs text-slate-700">
        {s.refRange}: <bdi className="font-semibold">{pkr(low)} – {pkr(high)}</bdi>
      </p>

      <label className="block space-y-1 text-xs font-medium text-slate-800">
        {s.quoteLabel}
        <input
          type="number"
          inputMode="numeric"
          min={1}
          step={1}
          value={quoteText}
          onChange={e => setQuoteText(e.target.value)}
          className="btn w-full font-normal"
        />
      </label>

      {outside && (
        <div className="space-y-1.5">
          <p className="rounded border border-amber-300 bg-amber-50 p-2 text-xs font-medium text-amber-950">
            {s.outOfRangeWarn}
          </p>
          <label className="block space-y-1 text-xs font-medium text-slate-800">
            {s.justificationLabel}
            <input
              type="text"
              dir="auto"
              value={justification}
              onChange={e => setJustification(e.target.value)}
              className="btn w-full font-normal"
            />
          </label>
        </div>
      )}

      {err && <p role="alert" className="text-xs font-medium text-red-700">{err}</p>}

      <button type="submit" className="btn btn-primary w-full text-sm font-semibold">
        {s.saveQuote}
      </button>
    </form>
  )
}
