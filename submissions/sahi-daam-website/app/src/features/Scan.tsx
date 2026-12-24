import { m } from 'motion/react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { aiHealth, callAi } from '../ai/client.ts'
import type { Health, PackageResult, ProduceResult } from '../ai/contracts.ts'
import { dataUrl, fromVideo, PhotoError, readPhoto, release, thumbnail, type Photo } from '../ai/image.ts'
import { closeReader, OCR_MB, readLabel, type LabelRead } from '../ai/package.ts'
import { analyseOnDevice, VISION_MB, warmVision } from '../ai/produce.ts'
import { product } from '../data/catalog.ts'
import { useT, type Key } from '../i18n/index.ts'
import { getState, useApp } from '../store/app.ts'
import { closeLayer } from '../store/nav.ts'
import { Layer } from '../ui/Layer.tsx'
import { Icon, Seg, tell } from '../ui/parts.tsx'
import { announce } from '../voice/speech.ts'
import { Consent, useConsent } from './Consent.tsx'
import { openSlip } from './model.ts'
import { forgetPackage, PackageForm } from './ScanPackage.tsx'
import { ProduceResultView } from './ScanProduce.tsx'
import { enter } from '../ui/motion.ts'

type Kind = 'produce' | 'package'
type Shot = { photo: Photo; sample: string | null }
export type By = { by: 'device' } | { by: 'live'; provider: string; model: string }
type Found = { kind: 'produce'; result: ProduceResult; origin: By } | { kind: 'package'; read: LabelRead | null; live: PackageResult | null; origin: By }

const SAMPLES: Record<Kind, { file: string; name: Key | null; product?: string }[]> = {
  produce: ['tomato', 'apple', 'apple-decayed', 'banana', 'onion', 'potato', 'blurred'].map((file) => ({ file, name: null })),
  package: [{ file: 'tea-label', name: null }, { file: 'tea-label-smudged', name: null }],
}
const SAMPLE_NAMES: Record<string, readonly [string, string]> = {
  tomato: ['Tomatoes', 'ٹماٹر'],
  apple: ['Apple', 'سیب'],
  'apple-decayed': ['Old apple', 'پرانا سیب'],
  banana: ['Banana', 'کیلا'],
  onion: ['Onion', 'پیاز'],
  potato: ['Potatoes', 'آلو'],
  blurred: ['Blurred photo', 'دھندلی تصویر'],
  'tea-label': ['Tea label', 'چائے کا لیبل'],
  'tea-label-smudged': ['Tea label, date smudged', 'چائے کا لیبل، تاریخ مٹی ہوئی'],
}

/** Recognisers that have already been started since the page was opened. */
const used = new Set<Kind>()

export function ScanLayer({ mode }: { mode?: string }) {
  const { t, p } = useT()
  const sampleMode = useApp((s) => s.mode === 'sample')
  const [kind, setKind] = useState<Kind>(mode === 'package' ? 'package' : 'produce')
  const [shot, setShot] = useState<Shot | null>(null)
  const [found, setFound] = useState<Found | null>(null)
  const [busy, setBusy] = useState<string | null>(null)
  const [progress, setProgress] = useState(0)
  const [problem, setProblem] = useState<Key | null>(null)
  const [camera, setCamera] = useState(false)
  const [ai, setAi] = useState<Health['ai'] | null>(null)
  const work = useRef<AbortController | null>(null)
  const kept = useRef<Photo | null>(null)
  const consent = useConsent()

  useEffect(() => {
    void aiHealth().then(setAi)
    return () => {
      work.current?.abort()
      release(kept.current)
      closeReader()
      forgetPackage()
    }
  }, [])
  useEffect(() => {
    if (kind === 'produce') warmVision()
  }, [kind])

  const start = () => {
    work.current?.abort()
    work.current = new AbortController()
    return work.current.signal
  }
  const reset = () => {
    work.current?.abort()
    release(kept.current)
    kept.current = null
    setShot(null)
    setFound(null)
    setBusy(null)
    setProblem(null)
    consent.props.onNo()
  }
  const analyse = async (s: Shot, k: Kind) => {
    const signal = start()
    setFound(null)
    setProblem(null)
    setProgress(0)
    setBusy(t(k === 'produce' ? 'scan.working.produce' : 'scan.working.package'))
    const slow = setTimeout(() => !signal.aborted && setBusy(t(used.has(k) ? 'scan.working.slow' : 'scan.working.first')), 3500)
    try {
      if (k === 'produce') {
        const result = await analyseOnDevice(s.photo, signal)
        used.add(k)
        if (signal.aborted) return
        setFound({ kind: 'produce', result, origin: { by: 'device' } })
        const name = result.productId ? p(product(result.productId)!.name) : null
        const text = name ? `${t('found.item')}: ${name}. ${t(result.image === 'good' ? `look.${result.quality === 'unable' ? 'unable' : result.quality}` : `image.${result.image}`)}` : t(result.image === 'good' ? 'found.unknown' : `image.${result.image}`)
        tell(text)
        announce(text)
      } else {
        const read = await readLabel(s.photo, { signal, onProgress: (x) => !signal.aborted && setProgress(x) })
        if (signal.aborted) return
        setFound({ kind: 'package', read, live: null, origin: { by: 'device' } })
        tell(t('label.title'))
      }
    } catch (e) {
      if (!(e instanceof DOMException && e.name === 'AbortError')) setProblem('scan.error.reader')
    } finally {
      clearTimeout(slow)
      if (!signal.aborted) setBusy(null)
    }
  }
  const take = async (blob: Blob | Photo, sample: string | null, k: Kind = kind) => {
    setProblem(null)
    try {
      const photo = 'canvas' in blob ? blob : await readPhoto(blob)
      release(kept.current)
      kept.current = photo
      const s = { photo, sample }
      setCamera(false)
      setShot(s)
      await analyse(s, k)
    } catch (e) {
      setProblem(e instanceof PhotoError ? `scan.error.${e.code}` : 'scan.error.broken')
    }
  }
  const useSample = async (file: string) => {
    try {
      const r = await fetch(`/samples/${file}.jpg`)
      if (!r.ok) throw new Error()
      await take(await r.blob(), file)
    } catch {
      setProblem('scan.error.broken')
    }
  }
  const goLive = async () => {
    if (!shot || !ai?.configured) return
    const signal = start()
    const before = found
    const revision = getState().trip.revision
    setBusy(t('scan.working.live', { provider: ai.provider! }))
    const images = [dataUrl(shot.photo, kind === 'produce' ? 900 : 1500)]
    if (kind === 'produce') {
      const r = await callAi('produce', { images }, { tripRevision: revision, signal })
      if (signal.aborted) return
      setBusy(null)
      if (!r.ok) return setProblem(`ai.error.${r.error}`)
      setFound({ kind: 'produce', result: r.result, origin: { by: 'live', provider: r.provider, model: r.model } })
    } else {
      const r = await callAi('package', { images }, { tripRevision: revision, signal })
      if (signal.aborted) return
      setBusy(null)
      if (!r.ok) return setProblem(`ai.error.${r.error}`)
      setFound({ kind: 'package', read: before?.kind === 'package' ? before.read : null, live: r.result, origin: { by: 'live', provider: r.provider, model: r.model } })
    }
    setProblem(null)
  }
  const cancel = () => {
    work.current?.abort()
    setBusy(null)
    tell(t('scan.cancelled'))
  }
  const manual = () => openSlip(null, kind === 'package' ? { kind: 'pack', unit: 'pack', qtyText: '1' } : { unit: 'kg', qtyText: '1' }, true)

  return (
    <Layer title={t('scan.title')} shape="full" className="scan-layer">
      <div className="scan">
        <div className="stage on-green">
          <Seg
            hide
            wide
            legend={t('scan.mode')}
            value={kind}
            options={[
              { value: 'produce', label: t('scan.produce') },
              { value: 'package', label: t('scan.package') },
            ]}
            onChange={(k) => {
              setKind(k)
              if (shot) void analyse(shot, k)
            }}
          />
          <div className={`viewer ${busy ? 'busy' : ''}`}>
            {camera ? (
              <Camera onShot={(photo) => void take(photo, null)} onProblem={(k) => (setCamera(false), setProblem(k))} />
            ) : shot ? (
              <m.figure key={shot.photo.url} initial={enter({ opacity: 0, scale: 0.985 })} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.18 }}>
                <img src={shot.photo.url} width={shot.photo.width} height={shot.photo.height} alt={shot.sample ? t('scan.sample.photo', { name: p(SAMPLE_NAMES[shot.sample]!) }) : t('scan.photo')} />
                {busy && <span className="sweep" aria-hidden="true" />}
                {shot.sample && <figcaption className="sampletag">{t('scan.sample.photo', { name: p(SAMPLE_NAMES[shot.sample]!) })}</figcaption>}
              </m.figure>
            ) : (
              <div className="viewer-empty">
                <Icon name="scan" size={56} />
                <p>{t(kind === 'produce' ? 'scan.produce.help' : 'scan.package.help')}</p>
              </div>
            )}
          </div>
          {busy ? (
            <div className="stage-acts" role="status">
              <p>
                {busy}
                {kind === 'package' && progress > 0.02 && (
                  <bdi className="num"> {Math.round(progress * 100)}%</bdi>
                )}
              </p>
              <button className="btn line" onClick={cancel}>
                {t('common.cancel')}
              </button>
            </div>
          ) : (
            !camera && (
              <div className="stage-acts">
                <button className={`btn ${shot ? 'line' : 'main'}`} onClick={() => (reset(), setCamera(true))}>
                  <Icon name="camera" size={20} /> {t(shot ? 'scan.retake' : 'scan.camera')}
                </button>
                <label className="btn line filepick">
                  <Icon name="upload" size={20} /> {t('scan.upload')}
                  <input
                    type="file"
                    accept="image/*"
                    className="sr"
                    onChange={(e) => {
                      const f = e.target.files?.[0]
                      e.target.value = ''
                      if (f) void take(f, null)
                    }}
                  />
                </label>
                <button className="link" onClick={manual}>
                  {t('scan.manual')}
                </button>
              </div>
            )
          )}
          {!camera && (
            <div className="samples">
              <p className="small">{t('scan.samples')}</p>
              <div className="samples-row">
                {SAMPLES[kind].map((s) => (
                  <button key={s.file} onClick={() => void useSample(s.file)} aria-pressed={shot?.sample === s.file}>
                    <img src={`/samples/${s.file}.jpg`} alt="" width="72" height="72" loading="lazy" />
                    <span>{p(SAMPLE_NAMES[s.file]!)}</span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
        <div className="findings" aria-live="polite">
          {problem && (
            <div className="problem">
              <p className="error">{t(problem)}</p>
              {shot && (
                <button className="link" onClick={() => void analyse(shot, kind)}>
                  {t('common.retry')}
                </button>
              )}
            </div>
          )}
          {!found && !problem && (
            <div className="stack">
              <p>{t('scan.private')}</p>
              <p className="quiet small">{t('scan.download', { mb: kind === 'produce' ? VISION_MB : OCR_MB })}</p>
              {sampleMode && <p className="quiet small">{t('sample.banner')}</p>}
            </div>
          )}
          {found && shot && (
            <m.div key={`${shot.photo.url}${found.kind}${found.origin.by}`} initial={enter({ opacity: 0, y: 10 })} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.28, ease: [0.23, 1, 0.32, 1] }}>
              <p className="small quiet origin">{found.origin.by === 'device' ? t('scan.by.device') : t('scan.by.live', { provider: found.origin.provider, model: found.origin.model })}</p>
              {found.kind === 'produce' ? (
                <ProduceResultView result={found.result} thumb={() => thumbnail(shot.photo)} onRetake={reset} />
              ) : (
                <PackageForm key={found.live ? 'live' : 'device'} read={found.read} live={found.live} photo={shot.photo} sample={!!shot.sample} onRetake={reset} />
              )}
              <div className="live-ask">
                {ai && !ai.configured && <p className="small quiet">{t('scan.live.off')}</p>}
                {ai?.configured && found.origin.by === 'device' && !consent.asking && (
                  <button className="btn line" onClick={() => consent.ask(() => void goLive())} disabled={!!busy}>
                    {t('scan.live')}
                  </button>
                )}
                {consent.asking && <Consent kind="photo" provider={ai!.provider!} {...consent.props} />}
              </div>
            </m.div>
          )}
          {!found && (
            <button className="link" onClick={closeLayer}>
              {t('common.back')}
            </button>
          )}
        </div>
      </div>
    </Layer>
  )
}

function Camera({ onShot, onProblem }: { onShot: (p: Photo) => void; onProblem: (k: Key) => void }) {
  const { t } = useT()
  const video = useRef<HTMLVideoElement>(null)
  const stream = useRef<MediaStream | null>(null)
  const [facing, setFacing] = useState<'environment' | 'user'>('environment')
  const [many, setMany] = useState(false)
  const [ready, setReady] = useState(false)
  const fail = useRef(onProblem)
  fail.current = onProblem
  const halt = useCallback(() => {
    stream.current?.getTracks().forEach((x) => x.stop())
    stream.current = null
  }, [])
  useEffect(() => {
    let dead = false
    const run = async () => {
      if (!isSecureContext || !navigator.mediaDevices?.getUserMedia) return fail.current('scan.error.insecure')
      try {
        const s = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: facing }, width: { ideal: 1920 }, height: { ideal: 1440 } } })
        if (dead) return s.getTracks().forEach((x) => x.stop())
        stream.current = s
        video.current!.srcObject = s
        await video.current!.play()
        setReady(true)
        const all = await navigator.mediaDevices.enumerateDevices()
        setMany(all.filter((d) => d.kind === 'videoinput').length > 1)
      } catch (e) {
        if (dead) return
        const n = e instanceof DOMException ? e.name : ''
        fail.current(n === 'NotAllowedError' || n === 'SecurityError' ? 'scan.error.denied' : n === 'NotReadableError' || n === 'AbortError' ? 'scan.error.busy' : 'scan.error.missing')
      }
    }
    void run()
    // A camera left running in a hidden tab is a privacy problem, so it stops there too.
    const hide = () => document.hidden && halt()
    document.addEventListener('visibilitychange', hide)
    return () => {
      dead = true
      setReady(false)
      halt()
      document.removeEventListener('visibilitychange', hide)
    }
  }, [facing, halt])
  const shoot = async () => {
    if (!video.current?.videoWidth) return
    const p = await fromVideo(video.current)
    halt()
    onShot(p)
  }
  return (
    <div className="camera">
      <video ref={video} playsInline muted autoPlay className={facing === 'user' ? 'front' : ''} />
      <span className="guides" aria-hidden="true" />
      <div className="camera-acts">
        {many ? (
          <button className="icon-btn" onClick={() => setFacing(facing === 'user' ? 'environment' : 'user')} aria-label={t('scan.switch')}>
            <Icon name="flip" />
          </button>
        ) : (
          <span />
        )}
        <button className="shutter" onClick={() => void shoot()} disabled={!ready} aria-label={t('scan.shutter')} />
        <span />
      </div>
    </div>
  )
}
