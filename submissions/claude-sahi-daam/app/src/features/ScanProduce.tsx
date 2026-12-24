import { useState } from 'react'
import type { ProduceResult } from '../ai/contracts.ts'
import { PRODUCTS, product } from '../data/catalog.ts'
import { STORAGE, STORAGE_SOURCE, type Range } from '../data/storage.ts'
import { useT } from '../i18n/index.ts'
import { External, Field, Seg } from '../ui/parts.tsx'
import { openSlip } from './model.ts'

const CHECKS = ['check.firm', 'check.skin', 'check.smell', 'check.mould'] as const

export function ProduceResultView({ result: r, thumb, onRetake }: { result: ProduceResult; thumb: () => string; onRetake: () => void }) {
  const { t, p } = useT()
  const [id, setId] = useState(r.productId ?? '')
  const [where, setWhere] = useState<'room' | 'fridge'>('room')
  const [checks, setChecks] = useState<string[]>([])
  const item = product(id)
  const same = id === (r.productId ?? '')
  const quality = r.image === 'good' && same ? r.quality : 'unable'
  const store = id ? STORAGE[id] : undefined
  const range = store?.[where] ?? null
  const fresh = PRODUCTS.filter((x) => x.cat !== 'grocery')
  return (
    <div className="stack found">
      <div>
        <p className="legend">{t('found.item')}</p>
        <h3 className="found-name">{r.productId ? p(product(r.productId)!.name) : t('found.unknown')}</h3>
        {r.productId && <p className="quiet">{t(`sure.${r.confidence}`)}</p>}
        {r.image !== 'good' && <p className="error">{t(`image.${r.image}`)}</p>}
      </div>
      <Field label={r.productId ? t('found.confirm') : t('found.pick')}>
        {(a) => (
          <select {...a} className="select" value={id} onChange={(e) => setId(e.target.value)}>
            <option value="" disabled>
              {t('found.pick')}
            </option>
            {r.alternatives.length > 0 && (
              <optgroup label={t('sure.low')}>
                {r.alternatives.map((x) => product(x)).map((x) => x && <option key={`a${x.id}`} value={x.id}>{p(x.name)}</option>)}
              </optgroup>
            )}
            <optgroup label={`${t('cat.vegetable')}, ${t('cat.fruit')}`}>
              {fresh.map((x) => (
                <option key={x.id} value={x.id}>
                  {p(x.name)}
                </option>
              ))}
            </optgroup>
          </select>
        )}
      </Field>
      <section className="look">
        <h3>{t('look.title')}</h3>
        <p className={`look-word ${quality}`}>{t(`look.${quality}`)}</p>
        {same && r.observations.length > 0 && (
          <ul className="bul">
            {r.observations.map((o, i) => (
              <li key={i}>{p([o.en, o.ur])}</li>
            ))}
          </ul>
        )}
        <p className="caution">{t('look.limit')}</p>
      </section>
      <details>
        <summary className="link">{t('check.title')}</summary>
        {CHECKS.map((c) => (
          <label key={c} className="check">
            <input type="checkbox" checked={checks.includes(c)} onChange={(e) => setChecks(e.target.checked ? [...checks, c] : checks.filter((x) => x !== c))} />
            {t(c)}
          </label>
        ))}
      </details>
      {item && (
        <section className="keep">
          <h3>{t('keep.title')}</h3>
          <Seg legend={t('keep.where')} value={where} options={[{ value: 'room', label: t('keep.room') }, { value: 'fridge', label: t('keep.fridge') }]} onChange={setWhere} />
          {quality === 'poor' || (quality === 'unable' && checks.length < CHECKS.length) ? <p>{t('keep.none')}</p> : range ? <Band r={range} /> : <p>{t('keep.nodata')}</p>}
          {store && <p className="small">{p(store.tip)}</p>}
          <p className="small quiet">
            {t('keep.assume')} {store && <External href={STORAGE_SOURCE.url} className="inline">{p(STORAGE_SOURCE.title)}</External>}
          </p>
        </section>
      )}
      <div className="row">
        <button className="btn main" disabled={!id} onClick={() => openSlip(id, { source: 'produce-scan', thumb: thumb() }, true)}>
          {t('scan.use')}
        </button>
        <button className="link" onClick={onRetake}>
          {t('scan.retake')}
        </button>
      </div>
      {quality === 'poor' && <span className="sr">{t('look.poor')}</span>}
    </div>
  )
}

/** Soft ends show that this is a guide, not a countdown. */
function Band({ r }: { r: Range }) {
  const { t } = useT()
  const top = [7, 14, 30, 60, 90].find((x) => x >= r.hi) ?? r.hi
  return (
    <div className="band">
      <p className="band-text num">
        {r.lo === r.hi ? t('keep.one', { n: r.hi }) : t('keep.range', { lo: r.lo, hi: r.hi })}
        {r.ripe && `, ${t('keep.ripe')}`}
      </p>
      <div className="band-bar" aria-hidden="true">
        <span style={{ insetInlineStart: `${(r.lo / top) * 70}%`, width: `${Math.max(14, ((r.hi - r.lo * 0.7) / top) * 100)}%` }} />
      </div>
      <p className="band-scale small quiet num" aria-hidden="true">
        <bdi>0</bdi>
        <bdi>{top}</bdi>
      </p>
    </div>
  )
}
