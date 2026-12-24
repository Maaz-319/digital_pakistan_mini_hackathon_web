import { AlertTriangle, ArrowLeft, ArrowRight, Check, CircleCheckBig, CloudOff, Copy, LocateFixed, MapPin, RefreshCw } from 'lucide-react';
import { Suspense, lazy, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { HAZARDS, IMPACTS, PRIORITY_LABEL, SEVERITIES, SLA_HOURS, computePriority, inPakistan, suggestHazard, type Status } from '../../../shared/rules.ts';
import { CategoryIcon } from '../components/CategoryIcon.tsx';
import { Button, Field, LinkButton, Notice, PageHead, PhotoPicker, PriorityBadge, Skeleton, cx, useToast } from '../components/ui.tsx';
import { ApiError, api, qs } from '../lib/api.ts';
import { GEO_ERROR, useGeolocation } from '../lib/geo.ts';
import { useFormat, useI18n } from '../lib/i18n.tsx';
import { queueReport, toForm } from '../lib/outbox.ts';
import { useSession } from '../lib/session.tsx';

const PointMap = lazy(() => import('../components/PointMap.tsx'));
const STEPS = ['Category', 'Details', 'Photos', 'Location', 'Seriousness', 'Check and send'];
const TITLES = ['What kind of problem is it?', 'Describe it', 'Show what you see', 'Where is it?', 'How serious is it?', 'Check and send'];
/** The step where each field from the server is filled in, so an error can open the right one. */
const STEP_OF: Record<string, number> = { categoryId: 0, title: 1, description: 1, photos: 2, lat: 3, lng: 3, location: 3, address: 3, severity: 4, impact: 4, hazard: 4 };
const LOW_ACCURACY_M = 150;
const DRAFT = 'hs-draft';
interface Draft { title: string; description: string; categoryId: number | null; severity: number | null; impact: number | null; hazard: string | null }
const EMPTY: Draft = { title: '', description: '', categoryId: null, severity: null, impact: null, hazard: null };
interface Nearby { ref: string; title: string; status: Status; confirmations: number; distanceM: number; mine: boolean }

/** randomUUID exists only on secure origins; getRandomValues works everywhere. */
const uuid = () => {
  const b = crypto.getRandomValues(new Uint8Array(16));
  b[6] = (b[6] & 15) | 64;
  b[8] = (b[8] & 63) | 128;
  const h = Array.from(b, (x) => x.toString(16).padStart(2, '0')).join('');
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
};

export function EmergencyNotice() {
  const { t } = useI18n();
  return (
    <Notice tone="danger" title={t('Is anyone in danger right now? Call Rescue 1122 first.')} action={<a href="tel:1122" className="inline-flex min-h-9 items-center rounded-[10px] bg-crit px-3.5 text-[0.8125rem] font-semibold text-inkblack">{t('Call 1122')}</a>}>
      {t('This website does not send emergency help. Keep people away and never touch an electric wire.')}
    </Notice>
  );
}

function Choice({ name, on, onPick, title, hint }: { name: string; on: boolean; onPick: () => void; title: string; hint?: string }) {
  return (
    <label className={cx('flex min-h-12 items-center gap-3 rounded-[14px] px-3.5 py-2 transition-[box-shadow,background-color] has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-fg', on ? 'on-pine bg-pine shadow-[inset_3px_3px_8px_rgb(0_22_21/0.7),inset_-3px_-3px_8px_rgb(96_178_166/0.25)]' : 'neu-sm hover:bg-hover')}>
      <input type="radio" name={name} checked={on} onChange={onPick} className="size-4 shrink-0 accent-mark" />
      <span><span className="block text-sm font-semibold">{title}</span>{hint && <span className={cx('text-[0.8125rem]', on ? 'opacity-85' : 'text-muted')}>{hint}</span>}</span>
    </label>
  );
}

export default function Report() {
  const { t, lang } = useI18n();
  const f = useFormat();
  const { user, meta, refreshUnread } = useSession();
  const toast = useToast();
  const [params] = useSearchParams();
  const [step, setStep] = useState(0);
  const [d, setD] = useState<Draft>(() => {
    try { return { ...EMPTY, ...JSON.parse(sessionStorage.getItem(DRAFT) ?? '{}') }; } catch { return EMPTY; }
  });
  const [photos, setPhotos] = useState<File[]>([]);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [manual, setManual] = useState<{ lat: number; lng: number } | null>(null);
  // Without GPS the map opens near home, but there is no location until the person marks one.
  const [start, setStart] = useState<{ lat: number; lng: number; zoom: number } | null>(null);
  const [address, setAddress] = useState<string | null | undefined>(undefined);
  const [areaName, setAreaName] = useState<{ name: string; nameUr: string } | null | undefined>(undefined);
  const [nearby, setNearby] = useState<Nearby[]>([]);
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState('');
  const [done, setDone] = useState<{ ref: string | null } | null>(null);
  const [key, setKey] = useState(uuid);
  const top = useRef<HTMLDivElement>(null);
  // The location request starts as soon as the form opens, so it is usually ready when that step is reached.
  const { geo, locate } = useGeolocation(true);

  const set = (p: Partial<Draft>) => setD((x) => ({ ...x, ...p }));
  // A shortcut such as /report?category=road opens with that category chosen.
  const wanted = meta?.categories.find((c) => c.key === params.get('category'))?.id;
  useEffect(() => { if (wanted) { setD((x) => ({ ...x, categoryId: wanted })); setStep((s) => (s === 0 ? 1 : s)); } }, [wanted]);
  useEffect(() => sessionStorage.setItem(DRAFT, JSON.stringify(d)), [d]);

  const place = useMemo(() => (manual ? { ...manual, accuracy: null, source: 'MANUAL' as const } : geo.state === 'ok' ? { lat: geo.lat, lng: geo.lng, accuracy: geo.accuracy, source: 'GPS' as const } : null), [manual, geo]);
  const pk = place ? `${place.lat.toFixed(5)},${place.lng.toFixed(5)}` : '';
  useEffect(() => {
    if (!place) return;
    const c = new AbortController();
    setAddress(undefined);
    setAreaName(undefined);
    api(`/geocode/reverse${qs({ lat: place.lat, lng: place.lng, lang })}`, { signal: c.signal })
      .then((r) => { setAddress(r.address); setAreaName(r.area); })
      .catch((e) => e.name !== 'AbortError' && setAddress(null));
    return () => c.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pk, lang]);
  useEffect(() => {
    if (!place || !d.categoryId) return setNearby([]);
    const c = new AbortController();
    api<{ items: Nearby[] }>(`/complaints/nearby-duplicates${qs({ lat: place.lat, lng: place.lng, categoryId: d.categoryId })}`, { signal: c.signal }).then((r) => setNearby(r.items)).catch(() => {});
    return () => c.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pk, d.categoryId]);

  const hint = useMemo(() => (d.hazard ? null : suggestHazard(`${d.title} ${d.description}`)), [d]);
  const preview = d.severity && d.impact ? computePriority({ severity: d.severity, impact: d.impact, confirmations: 0, createdAt: 0, hazard: d.hazard }, 0) : null;

  const check = (s: number) => {
    const e: Record<string, string> = {};
    if (s === 0 && !d.categoryId) e.categoryId = 'Choose a category.';
    if (s === 2 && !photos.length) e.photos = 'Add at least one photo.';
    if (s === 1) {
      if (d.title.trim().length < 8) e.title = 'Write a short title, at least 8 characters.';
      if (d.description.trim().length < 15) e.description = 'Describe the problem in at least 15 characters.';
    }
    if (s === 3) {
      if (!place) e.location = 'We need a location before you continue.';
      else if (!inPakistan(place.lat, place.lng)) e.location = 'This location is outside Pakistan. Please check it and try again.';
    }
    if (s === 4) {
      if (!d.severity) e.severity = 'Choose how serious it is.';
      if (!d.impact) e.impact = 'Choose who is affected.';
    }
    setErrors(e);
    return !Object.keys(e).length;
  };
  const go = (s: number) => {
    setStep(s);
    requestAnimationFrame(() => { window.scrollTo({ top: 0 }); top.current?.focus({ preventScroll: true }); });
  };
  const next = () => { if (check(step)) go(step + 1); };

  const reset = () => { setD(EMPTY); setPhotos([]); setManual(null); setStart(null); setDone(null); setKey(uuid()); setFormError(''); go(0); locate(); };

  const submit = async () => {
    for (const s of [0, 1, 2, 3, 4]) if (!check(s)) return go(s);
    const fields: Record<string, string> = {
      title: d.title, description: d.description, categoryId: String(d.categoryId), lat: String(place!.lat), lng: String(place!.lng), locationSource: place!.source,
      address: address ?? '', severity: String(d.severity), impact: String(d.impact), clientKey: key,
      ...(place!.accuracy !== null ? { accuracy: String(place!.accuracy) } : {}), ...(d.hazard ? { hazard: d.hazard } : {}),
    };
    setBusy(true);
    setFormError('');
    try {
      const r = await api<{ ref: string }>('/complaints', { method: 'POST', body: toForm(fields, photos) });
      sessionStorage.removeItem(DRAFT);
      setDone({ ref: r.ref });
      refreshUnread();
    } catch (e) {
      const err = e as ApiError;
      if (err.offline) {
        try {
          await queueReport({ key, userId: user!.id, fields, photos, savedAt: Date.now() });
          sessionStorage.removeItem(DRAFT);
          setDone({ ref: null });
        } catch {
          setFormError(err.message);
        }
      } else {
        setFormError(err.message);
        const first = Math.min(...Object.keys(err.fields).map((k) => STEP_OF[k] ?? 9));
        if (Object.keys(err.fields).length) setErrors(err.fields);
        if (first < 9) setStep(first);
      }
    } finally {
      setBusy(false);
      window.scrollTo({ top: 0 });
    }
  };

  if (done)
    return (
      <div className={cx('tile pin-corner max-w-3xl p-5 sm:p-7', done.ref ? 'on-pine bg-pine!' : 'bg-deep!')}>
        {done.ref ? <CircleCheckBig size={30} className="text-good" aria-hidden /> : <CloudOff size={28} className="text-wait-ink" aria-hidden />}
        {done.ref ? (
          <>
            <h1 className="headline mt-3">{t('Your report is live')}</h1>
            <p className="mt-5 text-[0.8125rem] font-semibold text-muted">{t('Tracking ID')}</p>
            <p className="mt-1 flex items-center gap-2">
              <span dir="ltr" data-testid="tracking-id" className="figure-lg">{done.ref}</span>
              <button type="button" aria-label={t('Copy tracking ID')} onClick={() => navigator.clipboard?.writeText(done.ref!).then(() => toast(t('Tracking ID copied')))} className="grid size-9 place-items-center rounded-[10px] hover:bg-fg/10"><Copy size={18} /></button>
            </p>
            <p className="mt-3 max-w-lg text-sm text-muted">{d.hazard ? t('This is a safety hazard, so it went straight to the department with a 24 hour target.') : t('It is on the Civic Grid now. Share the ID with neighbours: three confirmations start the department’s deadline.')}</p>
            {d.hazard && <div className="mt-4 max-w-2xl rounded-[14px] bg-inkblack/70"><EmergencyNotice /></div>}
            <div className="mt-6 flex flex-wrap gap-2.5">
              <LinkButton to={`/explore?id=${done.ref}`} icon={MapPin}>{t('See it on the map')}</LinkButton>
              <LinkButton to={`/complaints/${done.ref}`} variant="secondary">{t('Open report')}</LinkButton>
              <Button variant="ghost" onClick={reset}>{t('Report another')}</Button>
            </div>
          </>
        ) : (
          <>
            <h1 className="headline mt-3">{t('Saved on this device')}</h1>
            <p className="mt-2 max-w-lg text-sm text-muted">{t('There is no connection right now. Your report and photos are safe here and will be sent when you are online and this website is open. You will get the tracking ID then.')}</p>
            <div className="mt-5 flex flex-wrap gap-2.5"><LinkButton to="/dashboard">{t('Go to dashboard')}</LinkButton><Button variant="ghost" onClick={reset}>{t('Report another')}</Button></div>
          </>
        )}
      </div>
    );

  const cat = meta?.categories.find((c) => c.id === d.categoryId);
  const low = geo.state === 'ok' && !manual && geo.accuracy > LOW_ACCURACY_M;

  const last = STEPS.length - 1;
  const area = address ?? (areaName ? f.name(areaName) : null);
  const facts: [number, string, React.ReactNode][] = [
    [0, 'Category', cat && <span className="flex items-center gap-2"><CategoryIcon k={cat.key} size={18} />{f.name(cat)}</span>],
    [1, 'Details', d.title.trim() && <span dir="auto" className="line-clamp-2">{d.title}</span>],
    [2, 'Photos', photos.length > 0 && <Thumbs files={photos} small />],
    [3, 'Location', place ? <span dir="auto" className="line-clamp-2">{area ?? `${place.lat.toFixed(4)}, ${place.lng.toFixed(4)}`}</span> : geo.state === 'locating' ? <span className="font-normal text-muted">{t('Finding your location…')}</span> : null],
    [4, 'Seriousness', preview && <PriorityBadge level={preview.level} score={preview.score} />],
  ];

  return (
    <div ref={top} tabIndex={-1} className="outline-none">
      <PageHead title={t('Report an Issue')} />
      {formError && <div className="mb-4"><Notice tone="danger" title={t(formError)} /></div>}
      <div className="grid grid-cols-1 items-stretch gap-5 lg:grid-cols-[minmax(0,1fr)_18rem]">
      <section className="tile overflow-hidden" aria-labelledby="step-title">
      <ol className="grid grid-cols-6 gap-px border-b border-line bg-line" aria-label={t('Steps')}>
        {STEPS.map((s, i) => (
          <li key={s} aria-current={i === step ? 'step' : undefined}>
            <button type="button" disabled={i >= step} onClick={() => go(i)} aria-label={t(s)} className={cx('flex h-full min-h-11 w-full items-center gap-2 px-2 py-2 text-start transition-colors duration-300 max-lg:justify-center lg:px-3', i === step ? 'bg-raised text-accent neu-in-sm' : i < step ? 'bg-surface hover:bg-raised' : 'bg-surface text-muted')}>
              <span className={cx('tabular grid size-6 shrink-0 place-items-center rounded-full text-xs font-bold', i === step ? 'bg-mark text-on-mark' : i < step ? 'bg-good text-inkblack' : 'bg-raised neu-in-sm')}>{i < step ? <Check size={14} strokeWidth={3} aria-hidden /> : i + 1}</span><span className="hidden min-w-0 text-xs leading-tight font-semibold lg:block" aria-hidden>{t(s)}</span>
            </button>
          </li>
        ))}
      </ol>
      <div className="flex flex-1 flex-col p-4 sm:p-6">
      <p className="text-xs font-semibold text-muted">{t('Step {a} of {b}', { a: step + 1, b: STEPS.length })}</p>
      <h2 id="step-title" key={step} className="headline anim-page mt-0.5 mb-4">{t(TITLES[step])}</h2>

      {step === 0 && (
        <fieldset key="0" className="anim-page">
          <legend className="sr-only">{t('Category')}</legend>
          <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 sm:gap-4">
            {(meta?.categories ?? []).map((c) => (
              <label key={c.id} className={cx('flex min-h-14 items-center gap-3 rounded-[14px] px-3.5 py-3 text-sm leading-tight font-semibold transition-[box-shadow,background-color] duration-200 max-sm:last:odd:col-span-2 sm:min-h-22 sm:flex-col sm:items-start sm:justify-between sm:last:[&:nth-child(3n+1)]:col-span-3 sm:last:[&:nth-child(3n+1)]:min-h-0 sm:last:[&:nth-child(3n+1)]:flex-row sm:last:[&:nth-child(3n+1)]:items-center sm:last:[&:nth-child(3n+1)]:justify-start has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-fg', d.categoryId === c.id ? 'on-pine bg-pine shadow-[inset_3px_3px_8px_rgb(0_22_21/0.7),inset_-3px_-3px_8px_rgb(96_178_166/0.25)]' : 'neu-sm hover:bg-hover')}>
                <input type="radio" name="category" className="sr-only" checked={d.categoryId === c.id} onChange={() => { set({ categoryId: c.id }); setErrors({}); }} />
                <CategoryIcon k={c.key} size={34} className="shrink-0" /><span>{f.name(c)}</span>
              </label>
            ))}
          </div>
          {errors.categoryId && <p role="alert" className="mt-3 text-sm text-crit-ink">{t(errors.categoryId)}</p>}
        </fieldset>
      )}

      {step === 1 && (
        <div key="1" className="anim-page grid gap-6">
          <Field label={t('Title')} error={errors.title}>{(p) => <input {...p} dir="auto" maxLength={120} placeholder={t('For example: Garbage pile beside the park gate')} value={d.title} onChange={(e) => set({ title: e.target.value })} />}</Field>
          <Field label={t('Description')} error={errors.description} hint={t('What is wrong, since when, and who does it affect? You can write in Urdu or English.')}>{(p) => <textarea {...p} dir="auto" rows={6} maxLength={2000} value={d.description} onChange={(e) => set({ description: e.target.value })} />}</Field>
        </div>
      )}

      {step === 2 && (
        <div key="2" className="anim-page">
          <PhotoPicker files={photos} onChange={(p) => { setPhotos(p); setErrors((e) => ({ ...e, photos: '' })); }} error={errors.photos} label={t('Photos of the problem')} />
          <p className="mt-5 max-w-prose text-muted">{t('One clear photo from a few steps away helps most. Leave out faces and number plates if you can, because photos are public.')}</p>
        </div>
      )}

      {step === 3 && (
        <div key="3" className="anim-page grid gap-5" aria-live="polite">
          {geo.state === 'locating' && !manual && <Notice tone="info" title={t('Finding your location…')}>{t('Allow location access if your browser asks. This can take up to 15 seconds.')}</Notice>}
          {geo.state === 'error' && !manual && (
            <Notice tone="warn" title={t('We could not get your location')} action={<><Button size="sm" icon={RefreshCw} onClick={locate}>{t('Try again')}</Button><Button size="sm" variant="secondary" onClick={() => { const a = meta?.areas.find((x) => x.id === user?.area?.id) ?? user?.ownArea; setStart(a ? { lat: a.lat, lng: a.lng, zoom: 14 } : { lat: 30.4, lng: 69.4, zoom: 5 }); }}>{t('Set it on the map instead')}</Button></>}>{t(GEO_ERROR[geo.reason])}</Notice>
          )}
          {start && !place && (
            <div>
              <div className="overflow-hidden rounded-[14px] neu-sm"><Suspense fallback={<Skeleton className="h-64 sm:h-72" />}><PointMap lat={start.lat} lng={start.lng} empty zoom={start.zoom} onMove={(lat, lng, zoom) => { setStart({ lat, lng, zoom }); setManual({ lat, lng }); }} className="h-64 w-full sm:h-72" label={t('Location of the problem')} /></Suspense></div>
              <p className="mt-2 text-sm font-semibold">{t('Zoom in and tap the exact place of the problem.')}</p>
            </div>
          )}
          {place && (
            <>
              <div className="overflow-hidden rounded-[14px] neu-sm">
                <Suspense fallback={<Skeleton className="h-64 sm:h-72" />}><PointMap lat={place.lat} lng={place.lng} accuracy={place.accuracy} zoom={manual ? Math.max(14, start?.zoom ?? 14) : 17} onMove={manual ? (lat, lng) => setManual({ lat, lng }) : undefined} className="h-64 w-full sm:h-72" label={t('Location of the problem')} /></Suspense>
                <div className="flex items-start gap-3 border-t border-line bg-raised px-4 py-3">
                  <LocateFixed size={18} className="mt-0.5 shrink-0 text-good-ink" aria-hidden />
                  <div className="min-w-0 flex-1">
                    <p dir="auto" className="font-semibold">{address === undefined ? t('Looking up the address…') : address ?? (areaName ? t('Inside {area}. The street address is not available.', { area: f.name(areaName) }) : t('Address not available. The coordinates will be saved.'))}</p>
                    <p className="tnum mt-1 text-sm text-muted"><span dir="ltr">{place.lat.toFixed(5)}, {place.lng.toFixed(5)}</span> · {place.source === 'GPS' ? t('GPS, accurate to about {n} m', { n: f.n(Math.round(place.accuracy!)) }) : t('Set by hand on the map')}</p>
                    {areaName === null && <p className="mt-1 text-sm text-muted">{t('This place is not in a listed area. That is fine: your report still goes to the right department.')}</p>}
                  </div>
                </div>
              </div>
              {manual && <Notice tone="info">{t('Tap the map or drag the dot to the exact place. This report will be marked as “location set by hand”.')}</Notice>}
              {low && <Notice tone="warn" title={t('This location is not very exact')} action={<><Button size="sm" icon={RefreshCw} onClick={locate}>{t('Try again')}</Button><Button size="sm" variant="secondary" onClick={() => setManual({ lat: place.lat, lng: place.lng })}>{t('Correct it on the map')}</Button></>}>{t('Computers and phones indoors often give a rough position. Try again outside, or correct it.')}</Notice>}
              {(manual || !low) && <Button variant="secondary" size="sm" icon={RefreshCw} className="justify-self-start" onClick={() => { setManual(null); locate(); }}>{manual ? t('Use GPS instead') : t('Detect again')}</Button>}
            </>
          )}
          {nearby.length > 0 && (
            <Notice tone="warn" title={t('Someone may have reported this already')}>
              <p>{t('Confirming an existing report is faster and makes it stronger.')}</p>
              <ul className="mt-2 grid gap-1.5">{nearby.map((n) => <li key={n.ref}><Link to={`/complaints/${n.ref}`} className="link"><span dir="ltr">{n.ref}</span>: <bdi>{n.title}</bdi></Link> <span className="text-sm">({t('{n} m away', { n: n.distanceM })}{n.mine ? `, ${t('your report')}` : ''})</span></li>)}</ul>
            </Notice>
          )}
          {errors.location && <p className="text-sm text-crit-ink">{t(errors.location)}</p>}
        </div>
      )}

      {step === 4 && (
        <div key="4" className="anim-page grid gap-5">
          <fieldset>
            <legend className="sr-only">{t('How serious is it?')}</legend>
            <div className="grid gap-3.5 sm:grid-cols-2">{SEVERITIES.map((s) => <Choice key={s.value} name="severity" on={d.severity === s.value} onPick={() => set({ severity: s.value })} title={t(s.label)} hint={t(s.hint)} />)}</div>
            {errors.severity && <p className="mt-1.5 text-sm text-crit-ink">{t(errors.severity)}</p>}
          </fieldset>
          <fieldset>
            <legend className="mb-2 font-semibold">{t('Who is affected?')}</legend>
            <div className="grid gap-3.5 sm:grid-cols-2">{IMPACTS.map((s) => <Choice key={s.value} name="impact" on={d.impact === s.value} onPick={() => set({ impact: s.value })} title={t(s.label)} />)}</div>
            {errors.impact && <p className="mt-1.5 text-sm text-crit-ink">{t(errors.impact)}</p>}
          </fieldset>
          <fieldset>
            <legend className="mb-1 font-semibold">{t('Is it an immediate danger to life?')}</legend>
            <p className="mb-2 text-sm text-muted">{t('These reports skip the confirmation step. Please choose one only if it is true.')}</p>
            {hint && <div className="mb-3"><Notice tone="warn" title={t('Your description sounds like a safety hazard')} action={<Button size="sm" variant="secondary" icon={AlertTriangle} onClick={() => set({ hazard: hint })}>{t('Mark as: {what}', { what: t(HAZARDS.find((h) => h.value === hint)!.label) })}</Button>} /></div>}
            <div className="grid gap-2.5 sm:grid-cols-2">
              <Choice name="hazard" on={!d.hazard} onPick={() => set({ hazard: null })} title={t('No')} />
              {HAZARDS.map((h) => <Choice key={h.value} name="hazard" on={d.hazard === h.value} onPick={() => set({ hazard: h.value })} title={t(h.label)} />)}
            </div>
          </fieldset>
          {d.hazard && <EmergencyNotice />}
          {preview && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-[14px] bg-raised p-4 neu-in-sm">
              <span className="font-semibold">{t('Starting priority')}</span><PriorityBadge level={preview.level} score={preview.score} />
              <p className="w-full text-sm text-fg/75">{t('Target once verified: {n} hours for {level} priority. Confirmations and time raise the score.', { n: SLA_HOURS[preview.level], level: t(PRIORITY_LABEL[preview.level]) })}</p>
            </div>
          )}
        </div>
      )}

      {step === last && place && (
        <div key="5" className="anim-page grid gap-4">
          {d.hazard && <EmergencyNotice />}
          <dl className="grid divide-y divide-line border-y border-line [&>div]:grid [&>div]:gap-1 text-sm [&>div]:py-2.5 sm:[&>div]:grid-cols-[9rem_1fr_auto] [&_dt]:text-muted">
            {([
              [1, 'Problem', <><p dir="auto" className="font-semibold">{d.title}</p><p dir="auto" className="mt-1 whitespace-pre-line text-fg/80">{d.description}</p></>],
              [0, 'Category', cat && f.name(cat)],
              [2, 'Photos', <Thumbs files={photos} />],
              [3, 'Location', <><p dir="auto">{address ?? (areaName ? f.name(areaName) : t('Address not available. The coordinates will be saved.'))}</p><p dir="ltr" className="tnum text-sm text-muted rtl:text-end">{place.lat.toFixed(5)}, {place.lng.toFixed(5)}</p></>],
              [4, 'Seriousness', `${t(SEVERITIES[d.severity! - 1].label)} · ${t(IMPACTS[d.impact! - 1].label)}${d.hazard ? ` · ${t(HAZARDS.find((h) => h.value === d.hazard)!.label)}` : ''}`],
            ] as [number, string, React.ReactNode][]).map(([s, l, v]) => <div key={l}><dt>{t(l)}</dt><dd className="min-w-0 break-words">{v}</dd><button type="button" onClick={() => go(s)} className="link justify-self-start text-sm" aria-label={`${t('Change')}: ${t(l)}`}>{t('Change')}</button></div>)}
          </dl>
          <p className="text-sm text-muted">{t('Your report will be public. Others will see your first name and initial, not your email.')}</p>
        </div>
      )}

      <div className="mt-auto pt-6"><div className="flex justify-between gap-3 border-t border-line pt-4">
        {step > 0 ? <Button variant="ghost" onClick={() => go(step - 1)}><ArrowLeft size={17} className="rtl:rotate-180" aria-hidden />{t('Back')}</Button> : <span />}
        {step < last ? <Button size="lg" onClick={next}>{t('Continue')}<ArrowRight size={17} className="rtl:rotate-180" aria-hidden /></Button> : <Button size="lg" busy={busy} onClick={submit}>{busy ? t('Sending…') : t('Submit report')}</Button>}
      </div></div>
      </div>
      </section>
      <aside className="max-lg:hidden">
        <section className="tile h-full p-4 sm:p-5">
          <h2 className="feature">{t('Your report so far')}</h2>
          <dl className="mt-3 divide-y divide-line border-y border-line">
            {facts.map(([s, l, v]) => <div key={l} className="py-2.5 text-sm"><dt className="flex items-center justify-between text-xs text-muted">{t(l)}{v ? <Check size={14} strokeWidth={3} className="text-good-ink" aria-hidden /> : null}</dt><dd className="mt-0.5 min-h-5 font-semibold break-words">{v || <span className="font-normal text-muted">{t(s < step ? 'Missing' : 'Not yet')}</span>}</dd></div>)}
          </dl>
          <p className="mt-auto pt-5 text-xs text-muted">{t('If the connection drops, your report is kept on this device and sent later.')}</p>
        </section>
      </aside>
      </div>
    </div>
  );
}

function Thumbs({ files, small }: { files: File[]; small?: boolean }) {
  const urls = useMemo(() => files.map((f) => URL.createObjectURL(f)), [files]);
  useEffect(() => () => urls.forEach((u) => URL.revokeObjectURL(u)), [urls]);
  return <div className="flex gap-2">{urls.map((u) => <img key={u} src={u} alt="" className={cx('object-cover', small ? 'size-10 rounded-[10px]' : 'size-14 rounded-[10px]')} />)}</div>;
}
