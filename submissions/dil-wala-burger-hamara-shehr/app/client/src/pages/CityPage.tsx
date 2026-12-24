import { ArrowLeft, ArrowRight, Camera, MapPin } from 'lucide-react';
import { Suspense, lazy } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { cityByKey } from '../../../shared/cities.ts';
import { CategoryFigure, DepartmentFigure, HealthFigure, TrendFigure } from '../components/charts.tsx';
import { CityPhoto } from '../components/CityPhoto.tsx';
import { HealthPanel } from '../components/HealthPanel.tsx';
import { HeatLegend } from '../components/HeatLegend.tsx';
import { ResolvedCard } from '../components/ResolvedCard.tsx';
import { Async, Bento, BentoLoading, DemoNote, Empty, LinkButton, Skeleton, Tile, WhenVisible, cx } from '../components/ui.tsx';
import { STORIES } from '../content/photos.ts';
import { useApi, type Analytics, type Complaint, type MapItem, type Paged } from '../lib/api.ts';
import { useFormat, useI18n } from '../lib/i18n.tsx';
import { useSession } from '../lib/session.tsx';
import NotFound from './NotFound.tsx';

const CivicMap = lazy(() => import('../components/CivicMap.tsx'));

export default function CityPage() {
  const { slug } = useParams();
  const { t, lang } = useI18n();
  const f = useFormat();
  const nav = useNavigate();
  const { user } = useSession();
  const city = cityByKey(slug);
  const q = useApi<Analytics>(city && `/analytics?city=${city.key}`, 60_000);
  const map = useApi<{ items: MapItem[] }>(city && `/complaints/map?city=${city.key}`, 60_000);
  const fixed = useApi<Paged<Complaint>>(city && `/complaints?city=${city.key}&group=resolved&sort=closed&pageSize=3`);
  if (!city) return <NotFound />;
  const [main, ...others] = STORIES[city.key].photos;
  const name = f.name(city);
  const staff = user && user.role !== 'CITIZEN';
  return (
    <div className={user ? '' : 'container-page'}>
      <Link to="/cities" className="link mb-4 inline-flex items-center gap-2 text-sm"><ArrowLeft size={16} className="rtl:rotate-180" aria-hidden />{t('All cities')}</Link>
      <Bento className="mb-3">
        <Tile at="12 12 5" tone="pine" as="div" className="justify-between gap-6 sm:p-6!">
          <div>
            <p className="text-[0.8125rem] font-semibold text-muted">{lang === 'ur' ? city.provinceUr : city.province}</p>
            <h1 className="headline mt-1">{name}</h1>
            <p className="mt-2.5 max-w-[52ch] text-sm text-muted">{STORIES[city.key][lang]}</p>
          </div>
          <dl className="grid grid-cols-2 gap-x-6 sm:grid-cols-4 lg:grid-cols-2 [&_dt]:mt-1 [&_dt]:text-xs [&_dt]:text-muted [&>div]:border-t [&>div]:border-line [&>div]:py-3">
            {([[t('Total reports'), q.data?.totals.total], [t('Unresolved'), q.data?.totals.open], [t('Resolved'), q.data?.totals.resolved], [t('Average days to resolve'), q.data?.totals.avgResolutionDays]] as const).map(([l, n]) => <div key={l}><dd className="figure">{q.data ? (n ?? '—') : '…'}</dd><dt>{l}</dt></div>)}
          </dl>
          <div className="flex flex-wrap gap-2.5">{!staff && <LinkButton to="/report" icon={Camera}>{t('Report an Issue')}</LinkButton>}<LinkButton to={`/explore?city=${city.key}`} variant="secondary" icon={MapPin}>{t('Open on the Civic Grid')}</LinkButton></div>
        </Tile>
        {/* The pictures keep to themselves: nothing is written on them. */}
        <div className="grid gap-2.5 sm:gap-3" style={{ '--s': 12, '--m': 12, '--l': 7 } as React.CSSProperties}>
          <div className={cx('tile pin-corner overflow-hidden', others.length ? 'min-h-56 sm:min-h-64' : 'min-h-64 sm:min-h-80')}><CityPhoto id={main} eager className="absolute! inset-0" /></div>
          {others.length > 0 && <div className="grid auto-cols-fr grid-flow-col gap-2.5 sm:gap-3">{others.map((id) => <div key={id} className="tile min-h-28 overflow-hidden sm:min-h-36"><CityPhoto id={id} small className="absolute! inset-0" /></div>)}</div>}
        </div>
      </Bento>
      <Async q={q} loading={<BentoLoading />}>
        {(a) => (
          <div className="grid gap-3">
            <DemoNote demo={a.demoRecords} total={a.totals.total} />
            <Bento>
              {a.city && <HealthPanel at="12 12 4" place={{ name, ...a.city, populationSource: t('Sum of the mapped areas') }} />}
              <Tile at="12 12 8" pad={false} as="div" className="isolate min-h-[26rem] overflow-hidden">
                <div className="relative flex-1">
                  <WhenVisible className="absolute inset-0" fallback={<Skeleton className="size-full" />}>
                    <Suspense fallback={<Skeleton className="size-full" />}>
                      <CivicMap items={map.data?.items ?? []} mode="both" wheel={false} fitKey={city.key} focus={{ ...city, zoom: 12 }} onSelect={(r) => nav(`/complaints/${r}`)} className="size-full" label={t('Map of reports in {city}', { city: name })} />
                    </Suspense>
                  </WhenVisible>
                </div>
                <div className="grid gap-x-8 gap-y-4 border-t border-line p-4 sm:grid-cols-[1.2fr_1fr] sm:px-5">
                  <HeatLegend brief />
                  <dl className="grid grid-cols-2 gap-4 [&_dt]:mt-1 [&_dt]:text-xs [&_dt]:text-muted"><div><dd className={cx('figure', a.totals.overdue > 0 && 'text-crit-ink')}>{a.totals.overdue}</dd><dt>{t('Overdue')}</dt></div><div><dd className="figure text-good-ink">{a.totals.confirmed}</dd><dt>{t('Confirmed by citizens')}</dt></div></dl>
                </div>
              </Tile>
              <TrendFigure at="12 12 7" trend={a.trend} />
              <CategoryFigure at="12 12 5" categories={a.categories} />
              <DepartmentFigure at="12 12 7" departments={a.departments} />
              <HealthFigure at="12 12 5" title={t('Neighbourhoods')} sub={t('Civic Health Score of each mapped area')} items={a.areas.map((x) => ({ key: String(x.id), name: f.name(x), note: t('{n} open of {total}', { n: x.unresolved, total: x.total }), health: x.health, previous: x.previous }))} />
            </Bento>
          </div>
        )}
      </Async>
      <div className="mt-10">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-4"><h2 className="headline">{t('Recently fixed in {city}', { city: name })}</h2><Link to={`/explore?city=${city.key}&group=resolved&view=list`} className="link inline-flex items-center gap-1.5 text-sm">{t('See all')}<ArrowRight size={15} className="rtl:rotate-180" aria-hidden /></Link></div>
        <Async q={fixed} loading={<Skeleton className="h-64" />}>
          {(d) => d.items.length ? <Bento>{d.items.map((c) => <div key={c.ref} style={{ '--s': 12, '--m': 6, '--l': 4 } as React.CSSProperties}><ResolvedCard c={c} /></div>)}</Bento> : <Tile at="12"><Empty icon={MapPin} title={t('Nothing has been fixed here yet')} /></Tile>}
        </Async>
      </div>
    </div>
  );
}
