import { LocateFixed } from 'lucide-react';
import { Suspense, lazy, useEffect, useState } from 'react';
import { CITIES, cityByKey } from '../../../shared/cities.ts';
import { distanceM } from '../../../shared/rules.ts';
import { GEO_ERROR, useGeolocation } from '../lib/geo.ts';
import { useFormat, useI18n } from '../lib/i18n.tsx';
import { useSession } from '../lib/session.tsx';
import { Button, Field, Skeleton } from './ui.tsx';

const PointMap = lazy(() => import('./PointMap.tsx'));

/** A home area: one from the list, one the person describes, or none. */
export interface Home { areaId: string; own: { name: string; lat?: number; lng?: number } | null }
export const homeBody = (h: Home) => (h.own ? { newArea: h.own } : { areaId: h.areaId ? Number(h.areaId) : null });
export const sameHome = (a: Home, b: Home) => a.areaId === b.areaId && a.own?.name.trim() === b.own?.name && a.own?.lat === b.own?.lat && a.own?.lng === b.own?.lng;

const OTHER = 'other';
/** About 100 metres. The exact place a person lives never leaves their device. */
const coarse = (n: number) => Math.round(n * 1000) / 1000;

export function AreaPicker({ value, onChange, errors }: { value: Home; onChange: (h: Home) => void; errors: Record<string, string> }) {
  const { t } = useI18n();
  const f = useFormat();
  const { meta } = useSession();
  const { geo, locate } = useGeolocation(false);
  const own = value.own;
  // Where the map opens before there is a pin. It is only a view: nothing is saved until the person marks a place.
  const [view, setView] = useState({ lat: own?.lat ?? 30.4, lng: own?.lng ?? 69.4, zoom: own?.lat === undefined ? 5 : 14 });
  const [city, setCity] = useState('');
  const areas = meta?.areas ?? [];
  // An answer about the pin stops applying as soon as the pin moves.
  const [moved, setMoved] = useState<Record<string, string> | null>(null);
  const pinError = errors === moved ? undefined : errors['newArea.lat'] || errors['newArea.lng'];
  const mark = (lat: number, lng: number) => {
    if (!own) return;
    setMoved(errors);
    onChange({ areaId: '', own: { ...own, lat: coarse(lat), lng: coarse(lng) } });
  };
  useEffect(() => {
    if (geo.state !== 'ok') return;
    setView({ lat: geo.lat, lng: geo.lng, zoom: 14 });
    mark(geo.lat, geo.lng);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [geo]);
  const placed = own?.lat !== undefined && own.lng !== undefined;
  const inside = placed ? areas.map((a) => ({ a, d: distanceM(own.lat!, own.lng!, a.lat, a.lng) })).filter((x) => x.d <= x.a.radiusM).sort((x, y) => x.d - y.d)[0]?.a : undefined;
  const option = (a: (typeof areas)[number]) => <option key={a.id} value={a.id}>{f.name(a)}</option>;
  return (
    <div className="grid gap-3.5">
      <Field label={t('Home area')} optional error={errors.areaId} hint={own ? undefined : t('Used to show reports near you first.')}>
        {(p) => (
          <select {...p} value={own ? OTHER : value.areaId} onChange={(e) => onChange(e.target.value === OTHER ? { areaId: '', own: { name: '' } } : { areaId: e.target.value, own: null })}>
            <option value="">{t('Choose an area')}</option>
            <option value={OTHER}>{t('My area is not in this list')}</option>
            {CITIES.map((c) => { const mine = areas.filter((a) => a.city === c.key); return mine.length > 0 && <optgroup key={c.key} label={f.name(c)}>{mine.map(option)}</optgroup>; })}
            {areas.filter((a) => !a.city).map(option)}
          </select>
        )}
      </Field>
      {own && (
        <div className="anim-pop grid gap-3.5 rounded-[14px] neu-in-sm p-3.5 sm:p-4">
          <p className="text-sm text-muted">{t('No problem. Name your area and mark it on the map. You can use it right away, and the administrator is asked to add it to the list.')}</p>
          <Field label={t('Name of your area')} error={errors['newArea.name']}>{(p) => <input {...p} dir="auto" maxLength={60} value={own.name} onChange={(e) => onChange({ areaId: '', own: { ...own, name: e.target.value } })} />}</Field>
          <div>
            <div className="mb-2 flex flex-wrap items-center gap-2">
              <Button type="button" size="sm" variant="secondary" icon={LocateFixed} busy={geo.state === 'locating'} onClick={locate}>{t('Use my location')}</Button>
              <select aria-label={t('Move the map to a city')} className="field min-w-0 flex-1 basis-36" value={city} onChange={(e) => { setCity(e.target.value); const c = cityByKey(e.target.value); if (c) setView({ lat: c.lat, lng: c.lng, zoom: 12 }); }}>
                <option value="">{t('Move the map to a city')}</option>
                {CITIES.map((c) => <option key={c.key} value={c.key}>{f.name(c)}</option>)}
              </select>
            </div>
            <div className="overflow-hidden rounded-[14px] neu-sm">
              <Suspense fallback={<Skeleton className="h-56" />}>
                <PointMap key={`${view.lat},${view.lng},${view.zoom}`} lat={own.lat ?? view.lat} lng={own.lng ?? view.lng} start={view} empty={!placed} zoom={view.zoom} onMove={mark} className="h-56 w-full" label={t('Your area')} />
              </Suspense>
            </div>
            <p className={`mt-1.5 text-sm ${pinError ? 'text-crit-ink' : 'text-muted'}`} role="status">
              {pinError ? t(pinError)
                : geo.state === 'error' && !placed ? `${t(GEO_ERROR[geo.reason])} ${t('You can also tap the map.')}`
                : placed ? t('Marked. Tap somewhere else to move it.') : t('Tap the map in the middle of your area.')}
            </p>
            <p className="mt-1 text-xs text-muted">{t('Saved only to about 100 metres. Only you and the administrator can see it.')}</p>
          </div>
          {inside && (
            <p className="flex flex-wrap items-center gap-x-3 gap-y-2 text-sm"><span>{t('This place is inside {area}, which is in the list.', { area: f.name(inside) })}</span>
              <Button type="button" size="sm" variant="secondary" onClick={() => onChange({ areaId: String(inside.id), own: null })}>{t('Use {area}', { area: f.name(inside) })}</Button></p>
          )}
        </div>
      )}
    </div>
  );
}
