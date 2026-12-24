import { useEffect, useRef, useState } from 'react'
import { Produce } from '../art/Produce.tsx'
import { Scale, Tag, tiltFor } from '../art/Scale.tsx'
import { totals } from '../core/compare.ts'
import { amount, editable, rs, UNITS, UNITS_OF, type UnitKind } from '../core/money.ts'
import type { Draft } from '../core/types.ts'
import { product } from '../data/catalog.ts'
import { hasGrades, isBlank } from '../data/rates.ts'
import { useT, type Key } from '../i18n/index.ts'
import { defaultGradeFor, draftFor, getState, putLine, setDraft, setPrefs, useApp, wantItem } from '../store/app.ts'
import { closeLayer, go, openLayer } from '../store/nav.ts'
import { Layer } from '../ui/Layer.tsx'
import { Field, Icon, Seg, tell, toast } from '../ui/parts.tsx'
import { announce, speak } from '../voice/speech.ts'
import { describe, readDraft, toBasketLine, unitLabel } from './model.ts'
import { Figures, SourceLine, Working } from './SlipFigures.tsx'

export function SlipLayer() {
  const { t, p, lang } = useT()
  const saved = useApp((s) => s.trip.draft)
  const book = useApp((s) => s.book)
  const district = useApp((s) => s.prefs.district)
  const [d, setLocal] = useState<Draft>(() => saved ?? draftFor(null))
  const [tried, setTried] = useState(false)
  // Another view, such as the helper or the shopkeeper slip, may change the draft underneath.
  const own = useRef(d)
  useEffect(() => {
    if (saved && saved !== own.current) setLocal(saved)
  }, [saved])
  const change = (patch: Partial<Draft>) => {
    const next = { ...d, ...patch }
    own.current = next
    setLocal(next)
    setDraft(next)
  }
  const r = readDraft(d)
  const item = product(d.productId)
  const blank = d.productId && !r.reference ? isBlank(book, d.productId) : undefined
  const graded = d.productId && d.variantId ? hasGrades(book, d.productId, d.variantId) : false
  const nameError = !d.productId && tried && !d.customName.trim()
  const priced = r.result?.shop != null

  // Speaks the finished comparison once the shopper stops typing.
  const said = useRef('')
  useEffect(() => {
    if (!r.line || !priced) return
    const timer = setTimeout(() => {
      const text = p(describe(r.line!).text)
      if (text !== said.current) {
        said.current = text
        tell(text)
        announce(text)
      }
    }, 1100)
    return () => clearTimeout(timer)
  })

  const add = () => {
    setTried(true)
    if (!r.line || r.priceError || (!d.productId && !d.customName.trim())) return
    const line = toBasketLine(r.line)
    putLine(line)
    const total = rs(totals(getState().trip.lines).subtotal, lang)
    toast(t(d.lineId ? 'slip.saved' : 'slip.added', { item: p(line.name), total }))
    closeLayer()
  }
  /** Shops are compared for this item too, so it joins the list they are compared for. */
  const nearby = () => {
    if (r.line?.productId && r.line.variantId) wantItem({ productId: r.line.productId, variantId: r.line.variantId, grade: r.line.grade, qty: r.line.qty, unit: r.line.unit })
    go('shops')
  }
  const setKind = (kind: UnitKind) => change({ kind, unit: UNITS_OF[kind].at(-1)!, qtyText: '1' })

  return (
    <Layer title={t('slip.title')} shape="page" className="slip-layer">
      <div className="slip">
        <div className="slip-in stack">
          {item ? (
            <div className="slip-title">
              <Produce id={item.id} size={84} />
              <h3 className="slip-name">{p(item.name)}</h3>
              <p className="quiet" lang={lang === 'ur' ? 'en' : 'ur'}>
                {item.name[lang === 'ur' ? 0 : 1]}
              </p>
            </div>
          ) : (
            <>
              <Field label={t('slip.name')} error={nameError ? t('error.name') : null}>
                {(a) => <input {...a} className="input" value={d.customName} maxLength={60} onChange={(e) => change({ customName: e.target.value })} />}
              </Field>
              <Seg legend={t('slip.measure')} value={d.kind} options={(['mass', 'volume', 'count', 'pack'] as const).map((k) => ({ value: k, label: UNITS[UNITS_OF[k].at(-1)!].name[lang === 'ur' ? 1 : 0] }))} onChange={setKind} />
            </>
          )}
          <div className="stack tight">
            <div className="amountrow">
              <Field label={t('slip.quantity')} error={r.qtyError ? t(`error.${r.qtyError}` as Key) : null}>
                {(a) => <input {...a} className="input big" inputMode="decimal" autoComplete="off" value={d.qtyText} onChange={(e) => change({ qtyText: e.target.value })} dir="ltr" />}
              </Field>
              {UNITS_OF[d.kind].length > 1 ? (
                <Seg
                  hide
                  legend={t('slip.unit')}
                  value={d.unit}
                  options={UNITS_OF[d.kind].map((u) => ({ value: u, label: UNITS[u].short[lang === 'ur' ? 1 : 0] }))}
                  onChange={(unit) => change({ unit, qtyText: r.line ? editable(r.line.qty.base, unit) : d.qtyText })}
                />
              ) : (
                <span className="unitword">{UNITS[d.unit].name[lang === 'ur' ? 1 : 0]}</span>
              )}
            </div>
            <div className="chips">
              {(item?.common ?? (d.kind === 'mass' || d.kind === 'volume' ? [250, 500, 750, 1000] : [])).map((base) => {
                const u = d.kind === 'mass' || d.kind === 'volume' ? (base >= 1000 ? UNITS_OF[d.kind][1]! : UNITS_OF[d.kind][0]!) : d.unit
                return (
                  <button key={base} className="chip num" aria-pressed={r.line?.qty.base === base} onClick={() => change({ unit: u, qtyText: editable(base, u) })}>
                    <bdi>{editable(base, u)}</bdi> {UNITS[u].short[lang === 'ur' ? 1 : 0]}
                  </button>
                )
              })}
            </div>
          </div>
          <div className="stack tight">
            <Field label={t('slip.quote')} error={r.priceError ? t(`error.${r.priceError}` as Key) : null}>
              {(a) => (
                <div className="rupee">
                  <span aria-hidden="true">{lang === 'ur' ? 'روپے' : 'Rs'}</span>
                  <input {...a} className="input big" inputMode="decimal" autoComplete="off" value={d.quoteText} onChange={(e) => change({ quoteText: e.target.value })} dir="ltr" />
                </div>
              )}
            </Field>
            <Seg legend={t('slip.basis')} value={d.basis} options={[{ value: 'rate', label: unitLabel(d, lang) }, { value: 'whole', label: t(d.kind === 'pack' || d.kind === 'count' ? 'slip.whole.pack' : 'slip.whole') }]} onChange={(basis) => change({ basis })} />
            {!!d.mrp && <p className="small quiet">{t('slip.mrp', { amount: rs(d.mrp, lang) })}</p>}
          </div>
        </div>

        <div className="paper slip-out">
          <div className="sheetface ruled printing">
            {r.result?.shop != null && r.result.ref !== null && <Scale className="mini" tilt={tiltFor(r.result.shop, r.result.ref)} left={<Tag text={amount(r.result.shop)} tone="shop" />} right={<Tag text={amount(r.result.ref)} tone="list" />} />}
            {r.line && r.result && (priced || r.result.ref !== null) ? (
              <>
                {!priced && r.result.ref !== null ? (
                  <div>
                    <p className="say">{t(r.reference!.status === 'sample' ? 'slip.should.sample' : 'slip.should')}</p>
                    <p className="should">
                      <AmountBig paisa={r.result.ref} />
                    </p>
                    <hr className="brass" />
                    <p className="quiet padded">{t('slip.enter')}</p>
                  </div>
                ) : (
                  <Figures line={r.line} result={r.result} reference={r.reference} />
                )}
                {priced && (
                  <div className="slip-next">
                    <div className="slip-next-acts">
                      <button className="btn shop" onClick={nearby}>
                        <Icon name="pin" size={21} /> {t('slip.nearby')}
                      </button>
                      <button className="btn pera" onClick={() => openLayer({ name: 'report' })}>
                        <Icon name="edit" size={21} /> {t('slip.report')}
                      </button>
                    </div>
                    <p className="small quiet">{t('slip.report.note')}</p>
                  </div>
                )}
                <Working line={r.line} result={r.result} />
              </>
            ) : (
              <p className="quiet padded">{t(r.qtyError ? (`error.${r.qtyError}` as Key) : 'slip.enter')}</p>
            )}
            {r.reference ? (
              <SourceLine snap={r.reference}>
                <button className="link" onClick={() => openLayer({ name: 'source', id: r.reference!.rateId })}>
                  {t('open.source')}
                </button>
              </SourceLine>
            ) : (
              <p className="quiet padded">{t(blank ? 'slip.blank' : 'slip.noref')}</p>
            )}
            {priced && (
              <button className="link" onClick={() => speak(p(describe(r.line!).text))}>
                <Icon name="sound" size={20} /> {t('voice.listen')}
              </button>
            )}
          </div>
          <div className="slip-acts">
            <button className="btn main wide" onClick={add} disabled={!r.line || !!r.priceError}>
              {t(d.lineId ? 'slip.update' : priced ? 'slip.add' : 'slip.add.noprice')}
            </button>
            {priced && (
              <button className="btn line wide" onClick={() => openLayer({ name: 'show' })}>
                {t('slip.show')}
              </button>
            )}
            <div className="row acts-more">
              {priced && (
                <button className="link" onClick={() => openLayer({ name: 'observe' })}>
                  {t('slip.observe')}
                </button>
              )}
              <button className="link" onClick={() => openLayer({ name: 'ask' })}>
                {t('slip.ask')}
              </button>
            </div>
          </div>
        </div>

        <div className="slip-more stack">
          {item && (item.variants.length > 1 || graded) && (
            <div className="two">
              {item.variants.length > 1 && (
                <Field label={t('slip.variety')}>
                  {(a) => (
                    <select {...a} className="select" value={d.variantId ?? ''} onChange={(e) => change({ variantId: e.target.value, grade: defaultGradeFor(item.id, e.target.value) })}>
                      {item.variants.map((v) => (
                        <option key={v.id} value={v.id}>
                          {p(v.name)}
                        </option>
                      ))}
                    </select>
                  )}
                </Field>
              )}
              {graded && (
                <Field label={t('slip.grade')} hint={t('slip.grade.note')}>
                  {(a) => (
                    <select {...a} className="select" value={d.grade ?? 'first'} onChange={(e) => change({ grade: e.target.value as 'first' | 'second' })}>
                      <option value="first">{t('grade.first')}</option>
                      <option value="second">{t('grade.second')}</option>
                    </select>
                  )}
                </Field>
              )}
            </div>
          )}
          <Field label={t('district.label')} hint={district === 'other' ? t('district.note') : undefined}>
            {(a) => (
              <select {...a} className="select" value={district} onChange={(e) => setPrefs({ district: e.target.value as 'lahore' | 'other' })}>
                <option value="lahore">{t('district.lahore')}</option>
                <option value="other">{t('district.other')}</option>
              </select>
            )}
          </Field>
        </div>
      </div>
    </Layer>
  )
}
const AmountBig = ({ paisa }: { paisa: number }) => {
  const { lang } = useT()
  return <span className="num">{rs(paisa, lang)}</span>
}
