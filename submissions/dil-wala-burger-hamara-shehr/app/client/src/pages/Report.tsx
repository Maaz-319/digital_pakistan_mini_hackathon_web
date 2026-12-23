import { AlertTriangle, ArrowLeft, ArrowRight, Check, CloudOff, Copy, LocateFixed, MapPin, RefreshCw } from 'lucide-react';
import { Suspense, lazy, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { HAZARDS, IMPACTS, PRIORITY_LABEL, SEVERITIES, SLA_HOURS, computePriority, inPakistan, suggestHazard, type Status } from '../../../shared/rules.ts';
import { CategoryIcon } from '../components/CategoryIcon.tsx';
import { Button, Field, LinkButton, Notice, PageHead, PhotoPicker, PriorityBadge, Skeleton, cx, useToast } from '../components/ui.tsx';
import { ApiError, api, qs } from '../lib/api.ts';
import { GEO_ERROR, useGeolocation } from '../lib/geo.ts';
import { useFormat, useI18n } from '../lib/i18n.tsx';
import { queueReport, toForm } from '../lib/outbox.ts';
import { useSession } from '../lib/session.tsx';

const PointMap = lazy(() => import('../components/PointMap.tsx'));
const STEPS = ['Problem', 'Location', 'Seriousness', 'Check and send'];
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
    <Notice tone="danger" title={t('Is anyone in danger right now? Call Rescue 1122 first.')} action={<a href="tel:1122" className="inline-flex min-h-9 items-center rounded-lg bg-danger px-3 text-sm font-semibold text-white">{t('Call 1122')}</a>}>
      {t('This website does not send emergency help. Keep people away and never touch an electric wire.')}
    </Notice>
  );
}

function Choice({ name, on, onPick, title, hint }: { name: string; on: boolean; onPick: () => void; title: string; hint?: string }) {
  return (
    <label className={cx('flex min-h-14 items-center gap-3 rounded-xl border bg-surface px-4 py-3 transition-colors has-focus-visible:outline-2 has-focus-visible:outline-emerald', on ? 'border-emerald bg-mint/60' : 'border-line-strong hover:border-[#b4bfb6]')}>
      <input type="radio" name={name} checked={on} onChange={onPick} className="size-4.5 shrink-0 accent-[#176B4A]" />
      <span><span className="block font-semibold">{title}</span>{hint && <span className="text-sm text-muted">{hint}</span>}</span>
    </label>
  );
}

export default function Report() {
  const { t, lang } = useI18n();
  const f = useFormat();
  const { user, meta, refreshUnread } = useSession();
  const toast = useToast();
  const [step, setStep] = useState(0);
  const [d, setD] = useState<Draft>(() => {
    try { return { ...EMPTY, ...JSON.parse(sessionStorage.getItem(DRAFT) ?? '{}') }; } catch { return EMPTY; }
  });
  const [photos, setPhotos] = useState<File[]>([]);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [manual, setManual] = useState<{ lat: number; lng: number } | null>(null);
  const [address, setAddress] = useState<string | null | undefined>(undefined);
  const [areaName, setAreaName] = useState<{ name: string; nameUr: string } | null>(null);
  const [nearby, setNearby] = useState<Nearby[]>([]);
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState('');
  const [done, setDone] = useState<{ ref: string | null } | null>(null);
  const [key, setKey] = useState(uuid);
  const top = useRef<HTMLDivElement>(null);
  // The location request starts as soon as the form opens, so it is usually ready by step 2.
  const { geo, locate } = useGeolocation(true);

  const set = (p: Partial<Draft>) => setD((x) => ({ ...x, ...p }));
  useEffect(() => sessionStorage.setItem(DRAFT, JSON.stringify(d)), [d]);

  const place = useMemo(() => (manual ? { ...manual, accuracy: null, source: 'MANUAL' as const } : geo.state === 'ok' ? { lat: geo.lat, lng: geo.lng, accuracy: geo.accuracy, source: 'GPS' as const } : null), [manual, geo]);
  const pk = place ? `${place.lat.toFixed(5)},${place.lng.toFixed(5)}` : '';
  useEffect(() => {
    if (!place) return;
    const c = new AbortController();
    setAddress(undefined);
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
    if (s === 0) {
      if (!photos.length) e.photos = 'Add at least one photo.';
      if (!d.categoryId) e.categoryId = 'Choose a category.';
      if (d.title.trim().length < 8) e.title = 'Write a short title, at least 8 characters.';
      if (d.description.trim().length < 15) e.description = 'Describe the problem in at least 15 characters.';
    }
    if (s === 1) {
      if (!place) e.location = 'We need a location before you continue.';
      else if (!inPakistan(place.lat, place.lng)) e.location = 'This location is outside Pakistan. Please check it and try again.';
    }
    if (s === 2) {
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

  const reset = () => { setD(EMPTY); setPhotos([]); setManual(null); setDone(null); setKey(uuid()); setFormError(''); go(0); locate(); };

  const submit = async () => {
    for (const s of [0, 1, 2]) if (!check(s)) return go(s);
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
        if (Object.keys(err.fields).length) setErrors(err.fields);
      }
    } finally {
      setBusy(false);
      window.scrollTo({ top: 0 });
    }
  };

  if (done)
    return (
      <div className="mx-auto max-w-xl py-6 text-center">
        <div className={cx('mx-auto grid size-16 place-items-center rounded-2xl', done.ref ? 'bg-emerald text-white' : 'bg-cream text-gold-ink')}>{done.ref ? <Check size={32} aria-hidden /> : <CloudOff size={30} aria-hidden />}</div>
        {done.ref ? (
          <>
            <h1 className="mt-6 text-3xl">{t('Your report is live')}</h1>
            <p className="mt-6 text-sm text-muted">{t('Tracking ID')}</p>
            <p className="mt-1 flex items-center justify-center gap-2">
              <span dir="ltr" data-testid="tracking-id" className="tnum text-4xl font-bold tracking-tight">{done.ref}</span>
              <button type="button" aria-label={t('Copy tracking ID')} onClick={() => navigator.clipboard?.writeText(done.ref!).then(() => toast(t('Tracking ID copied')))} className="grid size-10 place-items-center rounded-lg text-muted hover:bg-ink/5"><Copy size={18} /></button>
            </p>
            <p className="mx-auto mt-5 max-w-md text-muted">{d.hazard ? t('This is a safety hazard, so it went straight to the department with a 24 hour target.') : t('It is on the Civic Grid now. Share the ID with neighbours: three confirmations start the department’s deadline.')}</p>
            {d.hazard && <div className="mt-6 text-start"><EmergencyNotice /></div>}
            <div className="mt-8 flex flex-wrap justify-center gap-3">
              <LinkButton to={`/explore?id=${done.ref}`} icon={MapPin}>{t('See it on the map')}</LinkButton>
              <LinkButton to={`/complaints/${done.ref}`} variant="secondary">{t('Open report')}</LinkButton>
              <Button variant="ghost" onClick={reset}>{t('Report another')}</Button>
            </div>
          </>
        ) : (
          <>
            <h1 className="mt-6 text-3xl">{t('Saved on this device')}</h1>
            <p className="mx-auto mt-4 max-w-md text-muted">{t('There is no connection right now. Your report and photos are safe here and will be sent when you are online and this website is open. You will get the tracking ID then.')}</p>
            <div className="mt-8 flex justify-center gap-3"><LinkButton to="/dashboard">{t('Go to dashboard')}</LinkButton><Button variant="ghost" onClick={reset}>{t('Report another')}</Button></div>
          </>
        )}
      </div>
    );

  const cat = meta?.categories.find((c) => c.id === d.categoryId);
  const low = geo.state === 'ok' && !manual && geo.accuracy > LOW_ACCURACY_M;

  return (
    <div ref={top} tabIndex={-1} className="mx-auto max-w-2xl outline-none">
      <PageHead title={t('Report an Issue')} />
      <ol className="mb-8 grid grid-cols-4 gap-2" aria-label={t('Steps')}>
        {STEPS.map((s, i) => (
          <li key={s} aria-current={i === step ? 'step' : undefined}>
            <button type="button" disabled={i >= step} onClick={() => go(i)} className="block w-full text-start">
              <span className={cx('block h-1.5 rounded-full transition-colors duration-300', i <= step ? 'bg-emerald' : 'bg-line-strong')} />
              <span className={cx('mt-2 block text-sm leading-snug max-xs:text-xs', i === step ? 'font-semibold' : 'text-muted')}>{t(s)}</span>
            </button>
          </li>
        ))}
      </ol>

      {step === 0 && (
        <div key="0" className="anim-page grid gap-6">
          <PhotoPicker files={photos} onChange={(p) => { setPhotos(p); setErrors((e) => ({ ...e, photos: '' })); }} error={errors.photos} label={t('Photos of the problem')} />
          <fieldset>
            <legend className="mb-1.5 text-sm font-semibold">{t('Category')}</legend>
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
              {(meta?.categories ?? []).map((c) => (
                <label key={c.id} className={cx('flex min-h-14 items-center gap-2.5 rounded-xl border bg-surface px-3 py-2 text-[0.9rem] font-semibold transition-colors has-focus-visible:outline-2 has-focus-visible:outline-emerald', d.categoryId === c.id ? 'border-emerald bg-mint/60 text-emerald' : 'border-line-strong hover:border-[#b4bfb6]')}>
                  <input type="radio" name="category" className="sr-only" checked={d.categoryId === c.id} onChange={() => set({ categoryId: c.id })} />
                  <CategoryIcon k={c.key} size={21} className="shrink-0" /><span className="leading-snug">{f.name(c)}</span>
                </label>
              ))}
            </div>
            {errors.categoryId && <p className="mt-1.5 text-sm text-danger">{t(errors.categoryId)}</p>}
          </fieldset>
          <Field label={t('Title')} error={errors.title}>{(p) => <input {...p} dir="auto" maxLength={120} placeholder={t('For example: Garbage pile beside the park gate')} value={d.title} onChange={(e) => set({ title: e.target.value })} />}</Field>
          <Field label={t('Description')} error={errors.description} hint={t('What is wrong, since when, and who does it affect? You can write in Urdu or English.')}>{(p) => <textarea {...p} dir="auto" rows={4} maxLength={2000} value={d.description} onChange={(e) => set({ description: e.target.value })} />}</Field>
        </div>
      )}

      {step === 1 && (
        <div key="1" className="anim-page grid gap-5" aria-live="polite">
          {geo.state === 'locating' && !manual && <Notice tone="info" title={t('Finding your location…')}>{t('Allow location access if your browser asks. This can take up to 15 seconds.')}</Notice>}
          {geo.state === 'error' && !manual && (
            <Notice tone="warn" title={t('We could not get your location')} action={<><Button size="sm" icon={RefreshCw} onClick={locate}>{t('Try again')}</Button><Button size="sm" variant="secondary" onClick={() => { const a = meta?.areas.find((x) => x.id === user?.area?.id); setManual({ lat: a?.lat ?? 31.515, lng: a?.lng ?? 74.315 }); }}>{t('Set it on the map instead')}</Button></>}>{t(GEO_ERROR[geo.reason])}</Notice>
          )}
          {place && (
            <>
              <div className="panel overflow-hidden">
                <Suspense fallback={<Skeleton className="h-64 rounded-none!" />}><PointMap lat={place.lat} lng={place.lng} accuracy={place.accuracy} zoom={manual ? 14 : 17} onMove={manual ? (lat, lng) => setManual({ lat, lng }) : undefined} className="h-64 w-full" label={t('Location of the problem')} /></Suspense>
                <div className="flex items-start gap-3 p-4">
                  <LocateFixed size={20} className="mt-0.5 shrink-0 text-emerald" aria-hidden />
                  <div className="min-w-0 flex-1">
                    <p dir="auto" className="font-semibold">{address === undefined ? t('Looking up the address…') : address ?? (areaName ? t('Inside {area}. The street address is not available.', { area: f.name(areaName) }) : t('Address not available. The coordinates will be saved.'))}</p>
                    <p className="tnum mt-1 text-sm text-muted"><span dir="ltr">{place.lat.toFixed(5)}, {place.lng.toFixed(5)}</span> · {place.source === 'GPS' ? t('GPS, accurate to about {n} m', { n: f.n(Math.round(place.accuracy!)) }) : t('Set by hand on the map')}</p>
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
          {errors.location && <p className="text-sm text-danger">{t(errors.location)}</p>}
        </div>
      )}

      {step === 2 && (
        <div key="2" className="anim-page grid gap-7">
          <fieldset>
            <legend className="mb-2 font-semibold">{t('How serious is it?')}</legend>
            <div className="grid gap-2.5 sm:grid-cols-2">{SEVERITIES.map((s) => <Choice key={s.value} name="severity" on={d.severity === s.value} onPick={() => set({ severity: s.value })} title={t(s.label)} hint={t(s.hint)} />)}</div>
            {errors.severity && <p className="mt-1.5 text-sm text-danger">{t(errors.severity)}</p>}
          </fieldset>
          <fieldset>
            <legend className="mb-2 font-semibold">{t('Who is affected?')}</legend>
            <div className="grid gap-2.5 sm:grid-cols-2">{IMPACTS.map((s) => <Choice key={s.value} name="impact" on={d.impact === s.value} onPick={() => set({ impact: s.value })} title={t(s.label)} />)}</div>
            {errors.impact && <p className="mt-1.5 text-sm text-danger">{t(errors.impact)}</p>}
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
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-mint p-4">
              <span className="font-semibold">{t('Starting priority')}</span><PriorityBadge level={preview.level} score={preview.score} />
              <p className="w-full text-sm text-ink/75">{t('Target once verified: {n} hours for {level} priority. Confirmations and time raise the score.', { n: SLA_HOURS[preview.level], level: t(PRIORITY_LABEL[preview.level]) })}</p>
            </div>
          )}
        </div>
      )}

      {step === 3 && place && (
        <div key="3" className="anim-page grid gap-5">
          {formError && <Notice tone="danger" title={t(formError)} />}
          {d.hazard && <EmergencyNotice />}
          <dl className="panel grid divide-y divide-line [&>div]:grid [&>div]:gap-1 [&>div]:p-4 sm:[&>div]:grid-cols-[9rem_1fr_auto] [&_dt]:text-muted">
            {([
              [0, 'Problem', <><p dir="auto" className="font-semibold">{d.title}</p><p dir="auto" className="mt-1 whitespace-pre-line text-ink/80">{d.description}</p></>],
              [0, 'Category', cat && f.name(cat)],
              [0, 'Photos', <Thumbs files={photos} />],
              [1, 'Location', <><p dir="auto">{address ?? (areaName ? f.name(areaName) : t('Address not available. The coordinates will be saved.'))}</p><p dir="ltr" className="tnum text-sm text-muted rtl:text-end">{place.lat.toFixed(5)}, {place.lng.toFixed(5)}</p></>],
              [2, 'Seriousness', `${t(SEVERITIES[d.severity! - 1].label)} · ${t(IMPACTS[d.impact! - 1].label)}${d.hazard ? ` · ${t(HAZARDS.find((h) => h.value === d.hazard)!.label)}` : ''}`],
            ] as [number, string, React.ReactNode][]).map(([s, l, v]) => <div key={l}><dt>{t(l)}</dt><dd className="min-w-0 break-words">{v}</dd><button type="button" onClick={() => go(s)} className="link justify-self-start text-sm" aria-label={`${t('Change')}: ${t(l)}`}>{t('Change')}</button></div>)}
          </dl>
          <p className="text-sm text-muted">{t('Your report will be public. Others will see your first name and initial, not your email.')}</p>
        </div>
      )}

      <div className="mt-8 flex justify-between gap-3 border-t border-line-strong pt-5">
        {step > 0 ? <Button variant="ghost" onClick={() => go(step - 1)}><ArrowLeft size={17} className="rtl:rotate-180" aria-hidden />{t('Back')}</Button> : <span />}
        {step < 3 ? <Button size="lg" onClick={next}>{t('Continue')}<ArrowRight size={17} className="rtl:rotate-180" aria-hidden /></Button> : <Button size="lg" busy={busy} onClick={submit}>{busy ? t('Sending…') : t('Submit report')}</Button>}
      </div>
    </div>
  );
}

function Thumbs({ files }: { files: File[] }) {
  const urls = useMemo(() => files.map((f) => URL.createObjectURL(f)), [files]);
  useEffect(() => () => urls.forEach((u) => URL.revokeObjectURL(u)), [urls]);
  return <div className="flex gap-2">{urls.map((u) => <img key={u} src={u} alt="" className="size-16 rounded-lg object-cover" />)}</div>;
}
