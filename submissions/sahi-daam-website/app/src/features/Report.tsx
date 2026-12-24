import { useEffect, useRef, useState } from 'react'
import { aiHealth, callAi } from '../ai/client.ts'
import type { Health } from '../ai/contracts.ts'
import { cover, dataUrl, PhotoError, readPhoto, release, type Box, type Photo } from '../ai/image.ts'
import { onlyKnownNumbers } from '../core/assist.ts'
import { now, stampText } from '../core/dates.ts'
import { quantityText, rs } from '../core/money.ts'
import { comparisonOf, factsOf, reportPage, writeReport } from '../core/report.ts'
import type { Line, Report, ReportKind } from '../core/types.ts'
import { comma, useT, type Key } from '../i18n/index.ts'
import { deleteReport, getState, loadPhoto, removePhoto, savePhoto, saveReport } from '../store/app.ts'
import { closeLayer } from '../store/nav.ts'
import { Layer } from '../ui/Layer.tsx'
import { Confirm, External, Field, Icon, Seg, tell, toast } from '../ui/parts.tsx'
import { Consent, useConsent } from './Consent.tsx'
import { readDraft } from './model.ts'
import { Figures } from './SlipFigures.tsx'

function begin(id?: string): Report {
  const s = getState()
  const old = s.reports.find((r) => r.id === id)
  if (old) return old
  const line: Line | undefined = s.trip.lines.find((l) => l.id === id) ?? (s.trip.draft ? (readDraft(s.trip.draft).line ?? undefined) : undefined)
  const usable = line?.quote ? line : undefined
  const store = s.trip.store
  const r: Report = {
    id: `report-${crypto.randomUUID()}`,
    kind: usable || !line ? 'price' : 'no-price',
    createdAt: now(),
    updatedAt: now(),
    status: 'draft',
    storeName: store ? store.name[0] : '',
    place: store ? store.area[0] : '',
    ...(store ? { storeUr: store.name[1], placeUr: store.area[1] } : {}),
    district: 'lahore',
    itemName: line?.name ?? ['…', '…'],
    grade: line?.grade ?? null,
    qty: line ? { ...line.qty } : null,
    quote: usable?.quote ? structuredClone(usable.quote) : null,
    how: 'quoted',
    // A copy, so a later change to the basket or the list cannot alter this evidence.
    reference: line?.reference ? structuredClone(line.reference) : null,
    observedAt: now(),
    comments: '',
    text: { en: '', ur: '' },
    textOrigin: 'template',
    photoIds: [],
    sample: s.mode === 'sample',
  }
  r.text = writeReport(r)
  return r
}

export function ReportLayer({ id }: { id?: string }) {
  const { t, lang } = useT()
  const [r, setR] = useState<Report>(() => begin(id))
  const [photos, setPhotos] = useState<{ id: string; url: string }[]>([])
  const [editing, setEditing] = useState<Photo | null>(null)
  const [problem, setProblem] = useState<Key | null>(null)
  const [saved, setSaved] = useState(r.status !== 'draft')
  const [ai, setAi] = useState<Health['ai'] | null>(null)
  const [busy, setBusy] = useState(false)
  const [manual, setManual] = useState(false)
  const consent = useConsent()
  const added = useRef<string[]>([])
  const isSaved = useRef(saved)
  const urls = useRef<string[]>([])
  useEffect(() => {
    void aiHealth().then(setAi)
    let dead = false
    void Promise.all(r.photoIds.map(async (x) => ({ id: x, blob: await loadPhoto(x) }))).then((all) => {
      if (dead) return
      const list = all.flatMap((x) => (x.blob ? [{ id: x.id, url: URL.createObjectURL(x.blob) }] : []))
      urls.current.push(...list.map((x) => x.url))
      setPhotos(list)
    })
    return () => {
      dead = true
      urls.current.forEach((u) => URL.revokeObjectURL(u))
      // Photos of a report that was never saved are not kept.
      if (!isSaved.current) added.current.forEach((x) => void removePhoto(x))
    }
    // eslint-disable-next-line
  }, [])
  const change = (patch: Partial<Report>, rewrite = true) => {
    const next = { ...r, ...patch }
    if (rewrite && r.textOrigin === 'template') next.text = writeReport(next)
    setR(next)
    setSaved(false)
  }
  const c = comparisonOf(r)
  const save = async (status: Report['status'] = r.status === 'corrected' ? 'corrected' : 'saved') => {
    const next = { ...r, status }
    if (await saveReport(next)) {
      setR(next)
      setSaved(true)
      isSaved.current = true
      toast(t(status === 'corrected' && r.status !== 'corrected' ? 'report.corrected.done' : 'report.saved'))
    } else setProblem('storage.failed')
  }
  const pickPhoto = async (f?: File) => {
    if (!f) return
    setProblem(null)
    try {
      setEditing(await readPhoto(f, 1400))
    } catch (e) {
      setProblem(e instanceof PhotoError ? `scan.error.${e.code}` : 'scan.error.broken')
    }
  }
  const usePhoto = async (p: Photo) => {
    const pid = await savePhoto(p.blob)
    if (!pid) return setProblem('storage.failed')
    added.current.push(pid)
    const url = URL.createObjectURL(p.blob)
    urls.current.push(url)
    setPhotos((x) => [...x, { id: pid, url }])
    change({ photoIds: [...r.photoIds, pid] }, false)
    release(editing)
    setEditing(null)
  }
  const wording = async () => {
    setBusy(true)
    const facts = factsOf(r)
    const a = await callAi('draft', { kind: r.kind, facts }, { tripRevision: 0 })
    setBusy(false)
    if (!a.ok) return setProblem(`ai.error.${a.error}`)
    const known = [...Object.values(facts), writeReport(r).ur]
    if (!onlyKnownNumbers(a.result.en, known) || !onlyKnownNumbers(a.result.ur, known)) return setProblem('ai.error.bad-output')
    setProblem(null)
    change({ text: { en: a.result.en, ur: a.result.ur }, textOrigin: 'live-ai' }, false)
  }
  const page = async () => {
    const data = await Promise.all(
      r.photoIds.map(async (x) => {
        const b = await loadPhoto(x)
        if (!b) return ''
        const p = await readPhoto(b, 1200)
        const u = dataUrl(p, 1200, 0.8)
        release(p)
        return u
      }),
    )
    return reportPage(r, data.filter(Boolean), now())
  }
  const download = async () => {
    const url = URL.createObjectURL(new Blob([await page()], { type: 'text/html' }))
    const a = document.createElement('a')
    a.href = url
    a.download = `sahi-daam-report-${r.id.slice(-8)}.html`
    a.click()
    setTimeout(() => URL.revokeObjectURL(url), 10_000)
  }
  const print = async () => {
    const f = document.createElement('iframe')
    f.className = 'printframe'
    f.title = t('report.doc')
    f.srcdoc = await page()
    f.onload = () => {
      f.contentWindow!.focus()
      f.contentWindow!.print()
      setTimeout(() => f.remove(), 60_000)
    }
    document.body.append(f)
  }
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(`${r.text.ur}\n\n${r.text.en}`)
      toast(t('report.copied'))
    } catch {
      setManual(true)
      tell(t('report.copy.failed'))
    }
  }

  if (editing) return <Redact photo={editing} onUse={(p) => void usePhoto(p)} onCancel={() => (release(editing), setEditing(null))} />
  return (
    <Layer title={t('report.title')} shape="page" className="report-layer">
      <div className="report">
        <div className="report-form stack">
          <p className="report-state">
            <b>{t(saved ? 'report.local' : 'report.draft')}</b>
          </p>
          {r.sample && <p className="note sample">{t('sample.banner')}</p>}
          <Seg legend={t('report.kind')} value={r.kind} options={(['price', 'no-price', 'hoarding'] as const).map((k) => ({ value: k, label: t(`report.kind.${k}`) }))} onChange={(kind: ReportKind) => change({ kind })} />
          {r.kind === 'hoarding' && <p className="quiet">{t('report.hoarding.note')}</p>}
          <div className="two">
            <Field label={t('report.store')}>{(a) => <input {...a} className="input" value={(lang === 'ur' && r.storeUr) || r.storeName} dir="auto" maxLength={80} onChange={(e) => change({ storeName: e.target.value, storeUr: undefined })} />}</Field>
            <Field label={t('report.place')}>{(a) => <input {...a} className="input" value={(lang === 'ur' && r.placeUr) || r.place} dir="auto" maxLength={120} onChange={(e) => change({ place: e.target.value, placeUr: undefined })} />}</Field>
          </div>
          <p className="small quiet">{t('report.unverified')}</p>
          {r.kind === 'price' && r.quote && r.qty ? (
            <div className="paper">
              <div className="sheetface ruled report-fig">
                <p className="card-title">
                  {r.itemName[lang === 'ur' ? 1 : 0]}
                  {comma(lang)}
                  {quantityText(r.qty, lang)}
                </p>
                {c && <Figures line={{ id: '', productId: null, variantId: null, grade: r.grade, name: r.itemName, qty: r.qty, unit: 'g', quote: r.quote, reference: r.reference, source: 'manual', addedAt: 0 }} result={c} reference={r.reference} />}
                <Seg legend={t('observe.how')} value={r.how} options={(['quoted', 'displayed', 'paid'] as const).map((h) => ({ value: h, label: t(`how.${h}`) }))} onChange={(how) => change({ how })} />
              </div>
            </div>
          ) : (
            <Field label={t('report.item')}>{(a) => <input {...a} className="input" value={r.itemName[lang === 'ur' ? 1 : 0] === '…' ? '' : r.itemName[lang === 'ur' ? 1 : 0]} dir="auto" maxLength={60} onChange={(e) => change({ itemName: [e.target.value || '…', e.target.value || '…'] })} />}</Field>
          )}
          <p className="small quiet">
            {t('report.when')}: {stampText(r.observedAt, lang)}
          </p>
          <Field label={t('report.comments')} hint={t('report.comments.hint')}>
            {(a) => <textarea {...a} className="area" rows={3} value={r.comments} dir="auto" maxLength={800} onChange={(e) => change({ comments: e.target.value })} />}
          </Field>
          <div className="stack tight">
            <p className="legend">{t('report.photos')}</p>
            <div className="photos">
              {photos.map((x, i) => (
                <figure key={x.id}>
                  <img src={x.url} alt={`${t('report.photos')} ${i + 1}`} />
                  <button className="icon-btn" aria-label={t('report.photo.remove', { n: i + 1 })} onClick={() => (setPhotos(photos.filter((y) => y.id !== x.id)), change({ photoIds: r.photoIds.filter((y) => y !== x.id) }, false), void removePhoto(x.id))}>
                    <Icon name="trash" size={20} />
                  </button>
                </figure>
              ))}
              {photos.length < 4 && (
                <label className="btn line filepick">
                  <Icon name="camera" size={20} /> {t('report.photo.add')}
                  <input type="file" accept="image/*" className="sr" onChange={(e) => (void pickPhoto(e.target.files?.[0]), (e.target.value = ''))} />
                </label>
              )}
            </div>
          </div>
          {problem && <p className="error">{t(problem)}</p>}
        </div>

        <div className="report-text stack">
          <h3>{t('report.text')}</h3>
          <p className="small quiet">{t(`report.text.by.${r.textOrigin}`)}</p>
          <Field label={t('report.text.ur')}>{(a) => <textarea {...a} className="area ur" lang="ur" dir="rtl" rows={8} value={r.text.ur} onChange={(e) => change({ text: { ...r.text, ur: e.target.value }, textOrigin: 'edited' }, false)} />}</Field>
          <Field label={t('report.text.en')}>{(a) => <textarea {...a} className="area" lang="en" dir="ltr" rows={8} value={r.text.en} onChange={(e) => change({ text: { ...r.text, en: e.target.value }, textOrigin: 'edited' }, false)} />}</Field>
          <div className="row">
            {r.textOrigin !== 'template' && (
              <button className="link" onClick={() => change({ text: writeReport(r), textOrigin: 'template' }, false)}>
                {t('report.text.make')}
              </button>
            )}
            {ai?.configured && !consent.asking && (
              <button className="link" disabled={busy} onClick={() => consent.ask(() => void wording())}>
                {t(busy ? 'ask.thinking' : 'report.text.live')}
              </button>
            )}
          </div>
          {consent.asking && <Consent kind="text" provider={ai!.provider!} {...consent.props} />}
          <button className="btn main wide" onClick={() => void save()} disabled={saved}>
            {t('report.save')}
          </button>
          {manual && <p className="small">{t('report.copy.failed')}</p>}
          <div className="row">
            <button className="link" onClick={() => void copy()}>
              {t('report.copy')}
            </button>
            <button className="link" onClick={() => void download()}>
              {t('report.download')}
            </button>
            <button className="link" onClick={() => void print()}>
              {t('report.print')}
            </button>
          </div>
          {saved && r.kind === 'price' && (
            <div>
              {r.status === 'corrected' ? (
                <p className="down">{t('report.corrected.done')}</p>
              ) : (
                <button className="link" onClick={() => void save('corrected')}>
                  {t('report.corrected')}
                </button>
              )}
            </div>
          )}
          <section className="route stack">
            <h3>{t('report.route')}</h3>
            {r.sample && <p className="note sample">{t('report.route.sample')}</p>}
            <p>{t('report.route.qeemat')}</p>
            <p className="small">{t('report.route.next')}</p>
            <div className="row">
              {r.sample ? (
                <span className="small quiet">
                  {t('report.route.call')}, {t('report.route.android')}, {t('report.route.ios')}
                </span>
              ) : (
                <>
                  <a className="btn line" href="tel:080002345">
                    {t('report.route.call')}
                  </a>
                  <External href="https://play.google.com/store/apps/details?id=com.pitb.qeematpunjab">{t('report.route.android')}</External>
                  <External href="https://apps.apple.com/pk/app/qeemat-punjab/id1461475435">{t('report.route.ios')}</External>
                </>
              )}
            </div>
            <p className="small quiet">{t('report.route.pera', { date: stampText(Date.parse('2026-12-23T16:20:00Z'), lang).split(/[,،]/)[0]! })}</p>
            {!r.sample && <External href="https://pera.punjab.gov.pk/complaint">{t('report.route.pera.link')}</External>}
          </section>
          {r.status !== 'draft' && (
            <Confirm
              ask={t('report.delete.ask')}
              yes={t('report.delete')}
              onYes={() => {
                void deleteReport(r.id)
                closeLayer()
              }}
            >
              {(open) => (
                <button className="link warn" onClick={open}>
                  {t('report.delete')}
                </button>
              )}
            </Confirm>
          )}
        </div>
      </div>
      <span className="sr">{c?.diff != null ? rs(c.diff, lang) : ''}</span>
    </Layer>
  )
}

function Redact({ photo, onUse, onCancel }: { photo: Photo; onUse: (p: Photo) => void; onCancel: () => void }) {
  const { t } = useT()
  const [boxes, setBoxes] = useState<Box[]>([])
  const [drag, setDrag] = useState<{ x: number; y: number } | null>(null)
  const area = useRef<HTMLDivElement>(null)
  const at = (e: React.PointerEvent) => {
    const r = area.current!.getBoundingClientRect()
    return { x: Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)), y: Math.min(1, Math.max(0, (e.clientY - r.top) / r.height)) }
  }
  const done = async () => {
    onUse(boxes.length ? await cover(photo, boxes) : photo)
  }
  const nudge = (dx: number, dy: number) => setBoxes((b) => b.map((x, i) => (i === b.length - 1 ? { ...x, x: Math.min(1 - x.w, Math.max(0, x.x + dx)), y: Math.min(1 - x.h, Math.max(0, x.y + dy)) } : x)))
  return (
    <Layer title={t('report.photo.hide')} shape="narrow" onClose={onCancel}>
      <div className="stack">
        <p className="small">{t('report.photo.hide.help')}</p>
        <div
          ref={area}
          className="redact"
          tabIndex={0}
          role="group"
          aria-label={t('report.photo.hide')}
          onKeyDown={(e) => {
            const k = { ArrowLeft: [-0.02, 0], ArrowRight: [0.02, 0], ArrowUp: [0, -0.02], ArrowDown: [0, 0.02] }[e.key]
            if (k && boxes.length) {
              e.preventDefault()
              nudge(k[0]!, k[1]!)
            }
          }}
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId)
            const p = at(e)
            setDrag(p)
            setBoxes([...boxes, { ...p, w: 0, h: 0 }])
          }}
          onPointerMove={(e) => {
            if (!drag) return
            const p = at(e)
            setBoxes((b) => [...b.slice(0, -1), { x: Math.min(drag.x, p.x), y: Math.min(drag.y, p.y), w: Math.abs(p.x - drag.x), h: Math.abs(p.y - drag.y) }])
          }}
          onPointerUp={() => {
            setDrag(null)
            setBoxes((b) => b.filter((x) => x.w > 0.01 && x.h > 0.01))
          }}
        >
          <img src={photo.url} alt={t('scan.photo')} draggable={false} />
          {boxes.map((b, i) => (
            <span key={i} style={{ left: `${b.x * 100}%`, top: `${b.y * 100}%`, width: `${b.w * 100}%`, height: `${b.h * 100}%` }} />
          ))}
        </div>
        <div className="row">
          <button className="link" onClick={() => (setBoxes([...boxes, { x: 0.35, y: 0.4, w: 0.3, h: 0.16 }]), area.current?.focus())}>
            {t('report.photo.cover.add')}
          </button>
          {boxes.length > 0 && (
            <button className="link" onClick={() => setBoxes(boxes.slice(0, -1))}>
              {t('report.photo.cover.undo')}
            </button>
          )}
        </div>
        <button className="btn main wide" onClick={() => void done()}>
          {t('report.photo.use')}
        </button>
      </div>
    </Layer>
  )
}
