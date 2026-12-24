import { useEffect, useRef, useState } from 'react'
import { readPhoto, release } from '../ai/image.ts'
import { perText, rs } from '../core/money.ts'
import type { Observation, Store } from '../core/types.ts'
import { useT } from '../i18n/index.ts'
import { addObservation, addStore, allStores, savePhoto, useApp } from '../store/app.ts'
import { closeLayer } from '../store/nav.ts'
import { Layer } from '../ui/Layer.tsx'
import { Field, Icon, Seg, toast } from '../ui/parts.tsx'
import { readDraft } from './model.ts'

export function ObserveLayer() {
  const { t, p, lang } = useT()
  const draft = useApp((s) => s.trip.draft)
  const trip = useApp((s) => s.trip)
  const app = useApp((s) => s)
  const line = draft ? readDraft(draft).line : null
  const stores = [...(trip.store ? [trip.store] : []), ...allStores(app).filter((s) => s.id !== trip.store?.id)]
  const [store, setStore] = useState(stores[0]?.id ?? 'new')
  const [name, setName] = useState('')
  const [place, setPlace] = useState('')
  const [how, setHow] = useState<Observation['how']>('displayed')
  const [photo, setPhoto] = useState<{ blob: Blob; url: string } | null>(null)
  const [tried, setTried] = useState(false)
  const [failed, setFailed] = useState(false)
  const url = useRef<string | null>(null)
  useEffect(() => () => void (url.current && URL.revokeObjectURL(url.current)), [])
  const usable = line?.productId && line.variantId && line.quote?.basis === 'rate' ? line : null

  const save = async () => {
    setTried(true)
    if (!usable || (store === 'new' && !name.trim())) return
    let s: Store | undefined = stores.find((x) => x.id === store)
    if (!s) {
      s = { id: `own-${crypto.randomUUID()}`, name: [name.trim(), name.trim()], kind: ['Shop you added', 'آپ کی لکھی دکان'], area: [place.trim() || 'Lahore', place.trim() || 'لاہور'], lat: null, lng: null, origin: 'user' }
      addStore(s)
    } else if (s.origin === 'osm') addStore(s)
    const photoId = photo ? await savePhoto(photo.blob) : null
    const ok = await addObservation({ storeId: s.id, storeName: s.name, productId: usable.productId!, variantId: usable.variantId!, grade: usable.grade, rate: (usable.quote as { rate: Observation['rate'] }).rate, how, stock: 'seen', ...(photoId ? { photoId } : {}) })
    if (!ok) return setFailed(true)
    toast(t('observe.saved'))
    closeLayer()
  }
  return (
    <Layer title={t('observe.title')} shape="narrow">
      <form className="stack" onSubmit={(e) => (e.preventDefault(), void save())}>
        <p className="small quiet">{t('observe.note')}</p>
        {usable ? (
          <p className="card-title num">
            {p(usable.name)}, {rs((usable.quote as { rate: Observation['rate'] }).rate.paisa, lang)} {perText((usable.quote as { rate: Observation['rate'] }).rate, lang)}
          </p>
        ) : (
          <p className="error">{t('observe.need')}</p>
        )}
        <Field label={t('observe.store')}>
          {(a) => (
            <select {...a} className="select" value={store} onChange={(e) => setStore(e.target.value)}>
              {stores.slice(0, 60).map((s) => (
                <option key={s.id} value={s.id}>
                  {p(s.name)}
                </option>
              ))}
              <option value="new">{t('observe.store.other')}</option>
            </select>
          )}
        </Field>
        {store === 'new' && (
          <div className="two">
            <Field label={t('observe.store.new')} error={tried && !name.trim() ? t('error.shop') : null}>
              {(a) => <input {...a} className="input" dir="auto" maxLength={60} value={name} onChange={(e) => setName(e.target.value)} />}
            </Field>
            <Field label={`${t('observe.store.place')} (${t('common.optional')})`}>{(a) => <input {...a} className="input" dir="auto" maxLength={80} value={place} onChange={(e) => setPlace(e.target.value)} />}</Field>
          </div>
        )}
        <Seg legend={t('observe.how')} value={how} options={(['displayed', 'quoted', 'paid'] as const).map((h) => ({ value: h, label: t(`how.${h}`) }))} onChange={setHow} />
        <div className="photos">
          {photo && (
            <figure>
              <img src={photo.url} alt={t('scan.photo')} />
            </figure>
          )}
          <label className="btn line filepick">
            <Icon name="camera" size={20} /> {t('observe.photo')}
            <input
              type="file"
              accept="image/*"
              className="sr"
              onChange={(e) => {
                const f = e.target.files?.[0]
                e.target.value = ''
                if (!f) return
                void readPhoto(f, 1200).then(
                  (x) => {
                    if (url.current) URL.revokeObjectURL(url.current)
                    url.current = URL.createObjectURL(x.blob)
                    setPhoto({ blob: x.blob, url: url.current })
                    release(x)
                  },
                  () => toast(t('scan.error.broken')),
                )
              }}
            />
          </label>
        </div>
        {failed && <p className="error">{t('storage.failed')}</p>}
        <button className="btn main wide" disabled={!usable}>
          {t('common.save')}
        </button>
      </form>
    </Layer>
  )
}
