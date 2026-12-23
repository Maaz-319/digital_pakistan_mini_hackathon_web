import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react'
import { HOUR } from '../../domain/machine'
import { tx } from '../../domain/format'
import { useStore } from '../../store/store'
import type { Category, Point, Ticket, Urgency } from '../../domain/types'
import { MohallaMap } from '../map/MohallaMap'
import { mohallaAt } from '../map/geometry'
import { compress } from './compress'
import { findDuplicate } from './duplicate'
import { samplePhotos } from './samples'
import { S } from './strings'

const categories: Category[] = ['garbage', 'streetlight', 'sewage', 'road', 'water_power']
const urgencies: Urgency[] = ['low', 'medium', 'high', 'critical']

function nextTicketId(tickets: Ticket[]): string {
  const max = tickets.reduce((m, t) => {
    const match = /^MM-(\d+)$/.exec(t.id)
    return match ? Math.max(m, Number(match[1])) : m
  }, 100)
  return `MM-${max + 1}`
}

export function ReportPage({ onDone }: { onDone: (id: string) => void }) {
  const { state, dispatch, now } = useStore()
  const s = S[state.lang]
  const me = state.session
  const isResident = me.role === 'citizen' || me.role === 'reporter'

  const myCenter = (): Point => {
    const m = state.mohallas.find(x => x.id === me.mohallaId) ?? state.mohallas[0]
    return [m.center[0], m.center[1]]
  }

  const [title, setTitle] = useState('')
  const [category, setCategory] = useState<Category>('garbage')
  const [urgency, setUrgency] = useState<Urgency>('medium')
  const [route, setRoute] = useState<'local' | 'utility'>('local')
  const [pin, setPin] = useState<Point>(myCenter)
  const [photo, setPhoto] = useState<string>('')
  const [photoErr, setPhotoErr] = useState('')
  const [formErr, setFormErr] = useState('')
  const [dup, setDup] = useState<Ticket | null>(null)
  const [submitted, setSubmitted] = useState(false)

  const cameraRef = useRef<HTMLInputElement>(null)
  const fileRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    setPin(myCenter())
    setDup(null)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [me.mohallaId])

  if (!isResident) {
    return (
      <div className="space-y-3">
        <h2 className="text-lg font-bold text-green-950">{s.title}</h2>
        <p className="card p-5 text-center text-sm text-slate-700">{s.switchPrompt}</p>
      </div>
    )
  }

  const pickedMohalla = mohallaAt(pin)
  const wrongMohalla = pickedMohalla !== me.mohallaId
  const mohallaName = (id: string) => state.mohallas.find(m => m.id === id)?.name[state.lang] ?? id

  const handleCategory = (c: Category) => {
    setCategory(c)
    setRoute(c === 'water_power' ? 'utility' : 'local')
    setDup(null)
  }

  const handleFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    setPhotoErr('')
    try {
      const dataUrl = await compress(file)
      setPhoto(dataUrl)
    } catch {
      setPhoto('')
      setPhotoErr(s.photoError)
    }
  }

  const fileTicket = () => {
    if (submitted) return
    const cleanTitle = title.trim().slice(0, 80)
    const id = nextTicketId(state.tickets)
    const ticket: Ticket = {
      id,
      title: cleanTitle,
      category,
      urgency,
      status: 'OPEN',
      route,
      leadMohallaId: pickedMohalla,
      shares: [{ mohallaId: pickedMohalla, pct: 100 }],
      pin,
      reporterId: me.userId,
      supporterIds: [],
      createdAt: now,
      dueAt: now + 48 * HOUR,
      beforePhoto: photo,
      spend: [],
      round: 0,
      verifierIds: [],
      votes: [],
    }
    setSubmitted(true)
    dispatch({ type: 'ADD_TICKET', ticket })
    onDone(id)
  }

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    if (submitted) return
    setFormErr('')
    if (!title.trim() || title.trim().length > 80) {
      setFormErr(s.needTitle)
      return
    }
    if (wrongMohalla) {
      setFormErr(s.wrongMohalla)
      return
    }
    if (!photo) {
      setFormErr(s.needPhoto)
      return
    }
    const found = findDuplicate(state.tickets, category, pin)
    if (found) {
      setDup(found)
      return
    }
    fileTicket()
  }

  const canSupportDup = dup
    ? dup.reporterId !== me.userId && !dup.supporterIds.includes(me.userId)
    : false

  return (
    <form className="space-y-3" onSubmit={handleSubmit} noValidate>
      <h2 className="text-lg font-bold text-green-950">{s.title}</h2>

      <label className="block space-y-1 text-sm font-medium text-slate-800">
        {s.issueTitle}
        <input
          type="text"
          required
          maxLength={80}
          dir="auto"
          value={title}
          onChange={e => setTitle(e.target.value)}
          placeholder={s.titlePlaceholder}
          className="btn w-full text-start font-normal"
        />
      </label>

      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        <label className="block space-y-1 text-sm font-medium text-slate-800">
          {s.category}
          <select
            className="btn w-full font-normal"
            value={category}
            onChange={e => handleCategory(e.target.value as Category)}
          >
            {categories.map(c => (
              <option key={c} value={c}>{s[`cat_${c}` as keyof typeof s]}</option>
            ))}
          </select>
        </label>

        <label className="block space-y-1 text-sm font-medium text-slate-800">
          {s.urgency}
          <select
            className="btn w-full font-normal"
            value={urgency}
            onChange={e => setUrgency(e.target.value as Urgency)}
          >
            {urgencies.map(u => (
              <option key={u} value={u}>{s[`urg_${u}` as keyof typeof s]}</option>
            ))}
          </select>
        </label>
      </div>

      <fieldset className="card space-y-2 p-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <legend className="text-sm font-bold text-slate-800">{s.location}</legend>
          <button
            type="button"
            className="btn text-xs"
            onClick={() => {
              setPin(myCenter())
              setDup(null)
            }}
          >
            {s.useDemoLocation}
          </button>
        </div>

        <MohallaMap
          tickets={state.tickets}
          selected={me.mohallaId}
          picked={pin}
          onPick={p => {
            setPin(p)
            setDup(null)
          }}
        />

        <p className="text-xs text-slate-700">
          {s.pickedAt}: <span className="font-semibold">{mohallaName(pickedMohalla)}</span>{' '}
          <bdi className="text-slate-500">({pin[0]}, {pin[1]})</bdi>
        </p>
        {wrongMohalla && (
          <p className="rounded-lg border border-red-200 bg-red-50 p-2 text-xs font-medium text-red-800">
            {s.wrongMohalla}
          </p>
        )}
      </fieldset>

      <fieldset className="card space-y-2 p-3">
        <legend className="text-sm font-bold text-slate-800">{s.photo}</legend>

        <input
          ref={cameraRef}
          type="file"
          accept="image/*"
          capture="environment"
          className="hidden"
          onChange={handleFile}
        />
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={handleFile}
        />

        <div className="flex flex-wrap gap-2">
          <button type="button" className="btn text-sm" onClick={() => cameraRef.current?.click()}>
            {s.takePhoto}
          </button>
          <button type="button" className="btn text-sm" onClick={() => fileRef.current?.click()}>
            {s.choosePhoto}
          </button>
          <button
            type="button"
            className="btn text-sm"
            onClick={() => {
              setPhoto(samplePhotos[category])
              setPhotoErr('')
            }}
          >
            {s.useSample}
          </button>
        </div>

        {photoErr && (
          <p className="rounded-lg border border-red-200 bg-red-50 p-2 text-xs text-red-800">{photoErr}</p>
        )}

        {photo && (
          <div className="space-y-1">
            <img src={photo} alt={s.photo} className="h-40 w-full rounded-lg border border-slate-200 object-cover" />
            <p className="text-xs font-medium text-green-800">{s.photoReady}</p>
          </div>
        )}
      </fieldset>

      <label className="block space-y-1 text-sm font-medium text-slate-800">
        {s.route}
        <select
          className="btn w-full font-normal"
          value={route}
          onChange={e => setRoute(e.target.value as 'local' | 'utility')}
        >
          <option value="local">{s.route_local}</option>
          <option value="utility">{s.route_utility}</option>
        </select>
      </label>

      {formErr && (
        <p role="alert" className="rounded-lg border border-red-200 bg-red-50 p-2.5 text-sm text-red-800">
          {formErr}
        </p>
      )}

      {dup && (
        <section role="alert" className="card space-y-2 border-amber-400 bg-amber-50 p-3">
          <h3 className="text-sm font-bold text-amber-950">{s.dupHeading}</h3>
          <p className="text-xs text-amber-950">
            {s.dupBody} <bdi className="font-bold">{dup.id}</bdi> — <span dir="auto">{tx(dup.title, state.lang)}</span>
          </p>
          {!canSupportDup && (
            <p className="text-xs text-amber-900">{s.alreadySupported}</p>
          )}
          <div className="flex flex-wrap gap-2">
            {canSupportDup ? (
              <button
                type="button"
                className="btn btn-primary text-sm"
                onClick={() => {
                  dispatch({ type: 'SUPPORT', id: dup.id })
                  onDone(dup.id)
                }}
              >
                {s.supportIt}
              </button>
            ) : (
              <button
                type="button"
                className="btn text-sm"
                onClick={() => onDone(dup.id)}
              >
                {s.openExisting}
              </button>
            )}
            <button
              type="button"
              className="btn text-sm"
              onClick={fileTicket}
              disabled={submitted}
            >
              {s.fileSeparately}
            </button>
          </div>
        </section>
      )}

      <button
        type="submit"
        disabled={submitted || wrongMohalla}
        className="btn btn-primary w-full text-base font-bold"
      >
        {submitted ? s.submitting : s.submit}
      </button>
    </form>
  )
}
