import { useState } from 'react'
import type { PackageResult } from '../ai/contracts.ts'
import { thumbnail, type Photo } from '../ai/image.ts'
import type { LabelRead } from '../ai/package.ts'
import { totals } from '../core/compare.ts'
import { dayText, isRealDate } from '../core/dates.ts'
import { dateState, readDate, reconcile, validEan, type Field as Read } from '../core/label.ts'
import { asciiDigits, editablePaisa, parsePaisa, parseQuantity, rateFor, rs } from '../core/money.ts'
import type { DateKind } from '../core/types.ts'
import { useT, type Key } from '../i18n/index.ts'
import { getState, newLine, putLine } from '../store/app.ts'
import { closeAll } from '../store/nav.ts'
import { Field, Icon, Seg, toast } from '../ui/parts.tsx'

type Slot = 'name' | 'size' | 'barcode' | 'mrp' | 'mfg' | 'end'
// What the shopper typed for the pack being scanned. A second photo fills the gaps and never overwrites it.
let kept: { values: Partial<Record<Slot, string>>; kind?: DateKind } = { values: {} }
export const forgetPackage = () => (kept = { values: {} })

const okDate = (s: string) => /^\d{4}-\d{2}$/.test(s) || (/^\d{4}-\d{2}-\d{2}$/.test(s) && isRealDate(+s.slice(0, 4), +s.slice(5, 7), +s.slice(8)))

export function PackageForm({ read, live, photo, sample, onRetake }: { read: LabelRead | null; live: PackageResult | null; photo: Photo; sample: boolean; onRetake: () => void }) {
  const { t, lang } = useT()
  const f = read?.fields
  const ocr: Record<Slot, string | null> = { name: f?.name.value ?? null, size: f?.size.value ?? null, barcode: read?.barcode ?? null, mrp: f?.mrp.value ? editablePaisa(f.mrp.value) : null, mfg: f?.mfg.value ?? null, end: f?.end.value ?? null }
  const model: Record<Slot, string | null> = live
    ? { name: live.name, size: live.size, barcode: null, mrp: live.mrpRupees && live.mrpRupees > 0 && live.mrpRupees < 1_000_000 ? editablePaisa(Math.round(live.mrpRupees * 100)) : null, mfg: live.mfg.value && okDate(live.mfg.value) ? live.mfg.value : null, end: live.end.value && okDate(live.end.value) ? live.end.value : null }
    : { name: null, size: null, barcode: null, mrp: null, mfg: null, end: null }
  const merged = (k: Slot) => reconcile(ocr[k], model[k])
  const [v, setV] = useState<Record<Slot, string>>(() => Object.fromEntries((['name', 'size', 'barcode', 'mrp', 'mfg', 'end'] as const).map((k) => [k, kept.values[k] ?? merged(k).value ?? ''])) as Record<Slot, string>)
  const [kind, setKind] = useState<DateKind>(kept.kind ?? (f && f.end.kind !== 'unknown' ? f.end.kind : (live?.end.kind ?? 'unknown')))
  const [price, setPrice] = useState('')
  const [count, setCount] = useState('1')
  const [sure, setSure] = useState(false)
  const [tried, setTried] = useState(false)
  const set = (k: Slot, x: string) => {
    kept.values[k] = x
    setV((o) => ({ ...o, [k]: x }))
    setSure(false)
  }
  const snippet = (k: Slot): string | null => (k === 'mfg' ? (f?.mfg.snippet ?? live?.mfg.text ?? null) : k === 'end' ? (f?.end.snippet ?? live?.end.text ?? null) : k === 'barcode' ? null : (f?.[k].snippet ?? null))
  const problem = (k: Slot): Read<unknown>['problem'] | undefined => (v[k] ? undefined : k === 'barcode' ? undefined : f?.[k].problem)

  const dateField = (k: 'mfg' | 'end') => {
    const c = merged(k)
    const clash = c.conflict && !kept.values[k]
    const why = f?.[k].problem
    const seen = f?.[k].snippet ? readDate(f[k].snippet!) : null
    const bad = v[k] !== '' && !okDate(asciiDigits(v[k]))
    return (
      <div className="stack tight">
        <Field label={t(`label.${k}`)} error={bad ? t('label.problem.invalid') : null} hint={snippet(k) ? t('label.read', { text: snippet(k)!.slice(0, 60) }) : undefined}>
          {(a) => <input {...a} className="input num" value={v[k]} placeholder={t('date.placeholder')} dir="ltr" onChange={(e) => set(k, asciiDigits(e.target.value).slice(0, 10))} data-testid={`field-${k}`} />}
        </Field>
        {!v[k] && !clash && why && <p className="small error">{t(`label.problem.${why}` as Key)}</p>}
        {why === 'month-only' && v[k].length === 7 && <p className="small quiet">{t('label.problem.month-only')}</p>}
        {why === 'ambiguous' && !v[k] && seen?.options && (
          <div className="chips">
            {seen.options.map((o) => (
              <button key={o} type="button" className="chip" onClick={() => set(k, o)}>
                {dayText(o, lang)}
              </button>
            ))}
          </div>
        )}
        {clash && <Clash a={ocr[k]!} b={model[k]!} onPick={(x) => set(k, x)} />}
      </div>
    )
  }
  const textField = (k: 'name' | 'size' | 'mrp') => {
    const c = merged(k)
    const mrpBad = k === 'mrp' && v.mrp !== '' && !parsePaisa(v.mrp).ok
    return (
      <div className="stack tight">
        <Field label={t(`label.${k}`)} error={mrpBad ? t('label.problem.invalid') : null} hint={snippet(k) && k !== 'name' ? t('label.read', { text: snippet(k)!.slice(0, 60) }) : undefined}>
          {(a) => <input {...a} className="input" value={v[k]} dir="auto" inputMode={k === 'mrp' ? 'decimal' : undefined} maxLength={60} onChange={(e) => set(k, e.target.value)} data-testid={`field-${k}`} />}
        </Field>
        {!v[k] && problem(k) && !c.conflict && <p className="small error">{t(`label.problem.${problem(k)}` as Key)}</p>}
        {c.conflict && !kept.values[k] && <Clash a={ocr[k]!} b={model[k]!} onPick={(x) => set(k, x)} />}
      </div>
    )
  }

  const end = okDate(v.end) ? v.end : null
  const state = dateState(end)
  const p = parsePaisa(price)
  const n = parseQuantity(count, 'pack')
  const mrp = parsePaisa(v.mrp)
  const add = () => {
    setTried(true)
    if (!p.ok || !n.ok || !sure || !v.name.trim()) return
    const name = [v.name.trim(), v.size.trim()].filter(Boolean).join(', ')
    const tea = /\btea\b|چائے|chai/i.test(v.name)
    putLine(
      newLine({
        productId: tea ? 'tea' : null,
        variantId: tea ? (/^250 ?g/i.test(v.size) ? 'tea-250' : 'tea-other') : null,
        grade: null,
        name: [name, name],
        qty: { kind: 'pack', base: n.value },
        unit: 'pack',
        quote: { basis: 'rate', rate: rateFor(p.value, 'pack') },
        reference: null,
        source: 'package-scan',
        thumb: thumbnail(photo),
        mrp: mrp.ok ? mrp.value : null,
        barcode: v.barcode || null,
        dates: { mfg: okDate(v.mfg) ? v.mfg : null, end, endKind: kind, confirmed: sure },
      }),
    )
    forgetPackage()
    toast(t('slip.added', { item: name, total: rs(totals(getState().trip.lines).subtotal, lang) }))
    closeAll('basket')
  }
  return (
    <form
      className="stack found"
      onSubmit={(e) => {
        e.preventDefault()
        add()
      }}
    >
      <h3>{t('label.title')}</h3>
      {textField('name')}
      <div className="two">
        {textField('size')}
        {textField('mrp')}
      </div>
      {dateField('mfg')}
      {dateField('end')}
      <Seg legend={t('label.end.kind')} value={kind} options={(['expiry', 'best-before', 'unknown'] as const).map((k) => ({ value: k, label: t(`kind.${k}`) }))} onChange={(k) => ((kept.kind = k), setKind(k), setSure(false))} />
      <p className={`datestate ${state}`} data-testid="date-state">
        {t(`date.${state}`)}
        {end && `: ${end.length === 7 ? end : dayText(end, lang)}`}
      </p>
      {kind === 'best-before' && <p className="small quiet">{t('date.bb.note')}</p>}
      <Field label={t('label.barcode')} hint={t('label.barcode.note')} error={v.barcode && !validEan(v.barcode) && /^\d+$/.test(v.barcode) ? t('label.problem.invalid') : null}>
        {(a) => <input {...a} className="input num" value={v.barcode} dir="ltr" inputMode="numeric" maxLength={20} onChange={(e) => set('barcode', asciiDigits(e.target.value))} data-testid="field-barcode" />}
      </Field>
      <button type="button" className="link" onClick={onRetake}>
        <Icon name="scan" size={20} /> {t('label.retake')}
      </button>
      <hr className="brass" />
      <div className="two">
        <Field label={t('label.price')} hint={t('label.price.note')} error={(tried || price) && !p.ok ? t(`error.${p.error}`) : null}>
          {(a) => <input {...a} className="input big" inputMode="decimal" autoComplete="off" dir="ltr" value={price} onChange={(e) => setPrice(e.target.value)} data-testid="field-price" />}
        </Field>
        <Field label={t('label.count')} error={!n.ok ? t(`error.${n.error}`) : null}>
          {(a) => <input {...a} className="input big" inputMode="numeric" autoComplete="off" dir="ltr" value={count} onChange={(e) => setCount(e.target.value)} />}
        </Field>
      </div>
      <label className="check">
        <input type="checkbox" checked={sure} onChange={(e) => setSure(e.target.checked)} />
        {t('label.confirm')}
      </label>
      {tried && !v.name.trim() && <p className="error">{t('error.name')}</p>}
      <button className="btn main wide" disabled={!sure}>
        {t('slip.add')}
      </button>
      {sample && <p className="small quiet">{t('sample.banner')}</p>}
    </form>
  )
}
const Clash = ({ a, b, onPick }: { a: string; b: string; onPick: (v: string) => void }) => {
  const { t } = useT()
  return (
    <div className="clash">
      <p className="small error">{t('label.conflict')}</p>
      <div className="chips">
        <button type="button" className="chip" onClick={() => onPick(a)}>
          {t('label.conflict.ocr', { value: a })}
        </button>
        <button type="button" className="chip" onClick={() => onPick(b)}>
          {t('label.conflict.model', { value: b })}
        </button>
      </div>
    </div>
  )
}
