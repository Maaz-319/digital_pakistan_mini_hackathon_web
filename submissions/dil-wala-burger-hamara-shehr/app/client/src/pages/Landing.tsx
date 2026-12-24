import { ArrowRight, ArrowUpRight, BadgeCheck, Camera, CircleCheckBig, Flame, Layers, Link2, MapPin, Timer, UserX, UsersRound } from 'lucide-react';
import { Suspense, lazy, useMemo, useState, type CSSProperties, type ReactNode } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { CITIES, cityByKey } from '../../../shared/cities.ts';
import { CLOSED, CONFIRMATION_WINDOW_DAYS, MIN_ACTIVE_USERS, RESOLVED, VERIFICATIONS_NEEDED } from '../../../shared/rules.ts';
import { CategoryIcon } from '../components/CategoryIcon.tsx';
import { CityPhoto } from '../components/CityPhoto.tsx';
import type { MapMode } from '../components/CivicMap.tsx';
import { ScoreArc } from '../components/HealthPanel.tsx';
import { Journey } from '../components/Journey.tsx';
import { Pick } from '../components/ListFilters.tsx';
import { CityBars } from '../components/CityBars.tsx';
import { ResolvedCard } from '../components/ResolvedCard.tsx';
import { BandLabel, Bento, Counter, DemoNote, LinkButton, Reveal, Segmented, Skeleton, StatusCell, Tile, WhenVisible, cx } from '../components/ui.tsx';
import { ARTICLES } from '../content/awareness.ts';
import { STORIES } from '../content/photos.ts';
import { useApi, type Analytics, type Complaint, type MapItem, type Paged } from '../lib/api.ts';
import { useFormat, useI18n } from '../lib/i18n.tsx';
import { useSavedCity } from '../lib/place.ts';
import { useSession } from '../lib/session.tsx';

const CivicMap = lazy(() => import('../components/CivicMap.tsx'));
const HeatLegend = lazy(() => import('../components/HeatLegend.tsx').then((m) => ({ default: m.HeatLegend })));
const cols = (s: number, m = s, l = m) => ({ '--s': s, '--m': m, '--l': l }) as CSSProperties;

const Go = ({ to, children, className }: { to: string; children: string; className?: string }) => <Link to={to} className={cx('group inline-flex w-fit items-center gap-1.5 border-b border-current pb-0.5 text-sm font-semibold', className)}>{children}<ArrowRight size={15} className="transition-transform duration-200 group-hover:translate-x-1 rtl:rotate-180 rtl:group-hover:-translate-x-1" aria-hidden /></Link>;

export default function Landing() {
  const { t, lang } = useI18n();
  const f = useFormat();
  const nav = useNavigate();
  const { meta } = useSession();
  const { city: saved, save } = useSavedCity();
  const [show, setShow] = useState(saved ?? 'lahore');
  const [mode, setMode] = useState<MapMode>('both');
  const [cat, setCat] = useState('');
  const [stage, setStage] = useState(1);
  const stats = useApi<Analytics>('/analytics');
  const map = useApi<{ items: MapItem[] }>(`/complaints/map?city=${show}`);
  const fixed = useApi<Paged<Complaint>>('/complaints?group=resolved&sort=closed&pageSize=3');
  const newest = useApi<Paged<Complaint>>('/complaints?sort=newest&pageSize=1');
  const latest = newest.data?.items[0];
  const s = stats.data?.totals;
  const city = cityByKey(show)!;
  const cityStats = stats.data?.cities.find((c) => c.key === show);
  const choose = (k: string) => { setShow(k); save(k); };
  const count = (k: string) => stats.data?.categories.find((c) => c.key === k);
  const items = useMemo(() => (map.data?.items ?? []).filter((c) => !cat || c.category.key === cat), [map.data, cat]);
  const busiest = useMemo(() => {
    const m = new Map<number, { area: NonNullable<MapItem['area']>; n: number; open: number }>();
    for (const c of map.data?.items ?? []) if (c.area) { const x = m.get(c.area.id) ?? { area: c.area, n: 0, open: 0 }; x.n++; x.open += Number(!CLOSED.includes(c.status)); m.set(c.area.id, x); }
    return [...m.values()].sort((a, b) => b.n - a.n).slice(0, 5);
  }, [map.data]);

  const stages = [
    'A citizen takes a photo. The phone adds the exact location by itself.', `${VERIFICATIONS_NEEDED} other people confirm it. Nobody can confirm their own report.`, 'The right department accepts it and names a field team. The deadline is now running.',
    'The team posts updates. Everyone can see if the work is late.', 'The officer uploads a photo of the repair. They have no button to close it.', `A citizen checks and closes it. After ${CONFIRMATION_WINDOW_DAYS} days of silence it is marked “Unconfirmed”.`,
  ];

  return (
    <>
      {/* 1. Hero */}
      <section className="container-page pt-3 sm:pt-4">
        <Bento>
          <Tile at="12 12 7" tone="pine" as="div" className="justify-between gap-8 sm:p-8!">
            <div>
              <h1 className="display max-w-[16ch]">{t('A Better City Starts With Us.')}</h1>
              <p className="mt-3.5 max-w-[46ch] text-base text-muted">{t('Report local problems. Bring your community together. Make every neighbourhood more accountable.')}</p>
            </div>
            <div className="flex flex-wrap gap-2.5">
              <LinkButton to="/report" size="lg" icon={Camera}>{t('Report an Issue')}</LinkButton>
              <LinkButton to="/explore" size="lg" variant="secondary" icon={MapPin}>{t('Explore Civic Grid')}</LinkButton>
            </div>
          </Tile>
          <Tile at="12 6 5" rows={2} pad={false} as="div" className="pin-corner min-h-64 overflow-hidden sm:min-h-80">
            <CityPhoto id="lahore-badshahi" eager sizes="(min-width: 1024px) 42vw, 100vw" className="absolute! inset-0" />
          </Tile>
          <Tile at="12 6 4" to={latest ? `/complaints/${latest.ref}` : newest.data ? '/report' : '/explore'} className="justify-between gap-4">
            <span className="flex items-start justify-between gap-3 text-[0.8125rem] font-semibold text-muted">{t('Latest report')}<ArrowUpRight size={16} className="shrink-0 rtl:-scale-x-100" aria-hidden /></span>
            {latest ? <span><span dir="auto" className="line-clamp-2 text-base leading-snug font-semibold">{latest.title}</span><span className="mt-1 mb-3.5 block text-[0.8125rem] text-muted">{latest.city ? f.name(cityByKey(latest.city)) : ''} · {f.ago(latest.createdAt)}{latest.isDemo && ` · ${t('Demo record')}`}</span><StatusCell status={latest.status} /></span> : newest.data ? <span><span className="block text-base leading-snug font-semibold">{t('No reports yet')}</span><span className="mt-1 block text-[0.8125rem] text-muted">{t('Be the first to report a problem in your city.')}</span></span> : <Skeleton className="h-20" />}
          </Tile>
          <Tile at="12 12 3" tone="corn" as="div" className="justify-between gap-4">
            <p className="text-[0.8125rem] font-semibold">{t('Total reports')}</p>
            <div><p className="figure-lg">{s ? <Counter value={s.total} /> : '…'}</p><p className="mt-1.5 text-[0.8125rem] text-muted">{t('in {n} cities', { n: CITIES.length })}</p></div>
          </Tile>
        </Bento>
      </section>

      {/* 2. Civic impact */}
      <section className="container-page pt-4.5 sm:pt-6" aria-labelledby="impact-h">
        <h2 id="impact-h" className="sr-only">{t('Civic impact so far')}</h2>
        <Tile as="div" pad={false} className="overflow-hidden">
          <dl className="grid grid-cols-2 gap-px bg-line lg:grid-cols-4">
            {([['Verified by the community', s?.verified, 'good', BadgeCheck], ['Issues resolved', s?.resolved, 'good', CircleCheckBig], ['Confirmed by citizens', s?.confirmed, 'good', UsersRound], ['Average days to resolve', s?.avgResolutionDays, null, Timer]] as const).map(([l, v, c, I], i) => (
              <div key={l} className="flex flex-col gap-2 bg-surface p-4 sm:px-5">
                <dt className="flex items-start gap-2 text-[0.8125rem] leading-snug font-semibold text-muted"><I size={16} className={cx('mt-px shrink-0', c && 'text-good-ink')} aria-hidden />{t(l)}</dt>
                <dd className="figure mt-auto">{s ? (v === null || v === undefined ? '—' : <Counter value={v} decimals={i === 3 ? 1 : 0} />) : '…'}</dd>
                {i < 3 ? <dd className="my-1 h-2.5 rounded-full bg-raised p-[2px] neu-in-sm" aria-hidden><span className="block h-full rounded-full bg-good transition-[width] duration-700" style={{ width: s ? `${((v ?? 0) / Math.max(1, s.total)) * 100}%` : 0 }} /></dd> : <dd className="text-xs text-muted">{t('from report to repair')}</dd>}
              </div>
            ))}
          </dl>
        </Tile>
        {stats.data && <div className="mt-5"><DemoNote demo={stats.data.demoRecords} total={stats.data.totals.total} /></div>}
      </section>

      {/* 3. How it works */}
      <section id="how-it-works" className={section}>
        <Intro title={t('A complaint is not finished until citizens say it is')}>{t('Most problems are either never reported, or reported and forgotten. Every report here follows the same path in public.')}</Intro>
        <Bento>
          <Tile at="12 6 5" pad={false} className="overflow-hidden">
            <img src="/home/report.jpg" alt={t('Rubbish left on a street')} loading="lazy" className="h-44 w-full object-cover sm:h-52" />
            <Step n={1} title={t('Report')}>{t('Submit a civic problem with a photo. Your phone adds the location by itself.')}</Step>
          </Tile>
          <Tile at="12 6 3" tone="pine" pad={false} className="justify-between">
            <div className="grid flex-1 grid-cols-3 items-end gap-1.5 p-4 pb-0 sm:p-5 sm:pb-0" aria-hidden>{[1, 2, 3].map((n) => <Reveal key={n} delay={n * 140}><span className="grid place-items-center gap-1 rounded-[14px] py-3.5 neu-sm text-[0.8125rem] font-semibold"><BadgeCheck size={20} className="text-good" />{n}/{VERIFICATIONS_NEEDED}</span></Reveal>)}</div>
            <Step n={2} title={t('Verify')}>{t('Neighbours confirm that the problem is real. Three confirmations start the deadline.')}</Step>
          </Tile>
          <Tile at="12 12 4" pad={false} className="overflow-hidden">
            <img src="/home/resolve.jpg" alt={t('A clean road')} loading="lazy" className="h-44 w-full object-cover sm:h-52" />
            <Step n={3} title={t('Resolve')}>{t('The department uploads proof of the repair. The complaint closes when a citizen confirms it.')}</Step>
          </Tile>
        </Bento>
      </section>

      {/* 4. The Quaid's principle, and the rules it became */}
      <section className={section} aria-labelledby="duty-h">
        <Bento>
          <Tile at="12 12 5" tone="pine" as="div" className="justify-between gap-8 sm:p-7!">
            <h2 id="duty-h" className="headline">{t('Discipline is built into the rules')}</h2>
            <div className="grid gap-3"><p>{t('We chose the Quaid’s principle of discipline, duty and public service. So we asked what a complaint system would look like if nobody could quietly skip their duty.')}</p><p className="text-sm text-muted">{t('Citizens have duties too: you cannot confirm your own report, and points come only after others verify it.')}</p></div>
          </Tile>
          <Tile at="12 12 7" pad={false} as="div" className="overflow-hidden">
            <ul className="grid flex-1 gap-px bg-line">
              {([
                [UserX, 'Officers cannot close their own work', `A repair stays open until a citizen confirms it. After ${CONFIRMATION_WINDOW_DAYS} days of silence it is marked “Unconfirmed”, never simply “Resolved”.`],
                [Timer, 'Every verified report has a deadline', 'Safety hazards get 24 hours. Others get 3, 7 or 30 days. Late work is shown to everyone.'],
                [Link2, 'History cannot be erased', 'Each step is chained to the one before it. If anyone edits or removes an entry, the page shows that the record is broken.'],
              ] as const).map(([I, title, text]) => <li key={title} className="flex items-center gap-4 bg-surface p-4 sm:p-5"><I size={22} className="shrink-0" aria-hidden /><div className="min-w-0"><h3 className="feature">{t(title)}</h3><p className="mt-1 text-sm text-muted">{t(text)}</p></div></li>)}
            </ul>
          </Tile>
        </Bento>
      </section>

      {/* 5. Civic Grid preview */}
      <section className={section} aria-labelledby="grid-h">
        <Bento>
          <Tile at="12 12 4" as="div" className="justify-between gap-5">
            <div>
              <h2 id="grid-h" className="headline">{t('See where problems gather')}</h2>
              <p className="mt-1.5 text-sm text-muted">{t('Every report is on one public map. No account is needed to look.')}</p>
            </div>
            <div className="grid gap-2.5 sm:max-lg:grid-cols-2">
              <Pick label={t('City')} icon={MapPin} all={t('Choose a city')} value={show} onChange={(v) => v && choose(v)} options={CITIES.map((c) => [c.key, f.name(c)])} />
              <Pick label={t('Category')} all={t('Any category')} value={cat} onChange={setCat} options={(meta?.categories ?? []).map((c) => [c.key, f.name(c)])} />
              <Segmented<MapMode> label={t('View')} value={mode} onChange={setMode} items={[{ key: 'heat', label: t('Density'), icon: Flame }, { key: 'pins', label: t('Reports'), icon: MapPin }, { key: 'both', label: t('Combined'), icon: Layers }]} className="sm:max-lg:col-span-2 [&>button]:flex-1 [&>button]:px-1.5" />
            </div>
            <dl className="grid grid-cols-3 gap-3 border-t border-line pt-4">{([['Reports', items.length, ''], ['Active', items.filter((c) => !CLOSED.includes(c.status)).length, 'text-active-ink'], ['Resolved', items.filter((c) => RESOLVED.includes(c.status)).length, 'text-good-ink']] as const).map(([l, n, c]) => <div key={l}><dd className={cx('figure', c)}>{map.data ? n : '…'}</dd><dt className="mt-1 text-xs text-muted">{t(l)}</dt></div>)}</dl>
            <Go to={`/explore?city=${show}`}>{t('Open the Civic Grid')}</Go>
          </Tile>
          <Tile at="12 12 8" pad={false} as="div" className="isolate h-80 overflow-hidden sm:h-[26rem] lg:h-[30rem]">
            <WhenVisible fallback={<Skeleton className="size-full" />} className="size-full text-inkblack">
              <Suspense fallback={<Skeleton className="size-full" />}>
                <CivicMap items={items} mode={mode} wheel={false} fitKey={show} focus={{ ...city, zoom: 12 }} onSelect={(r) => nav(`/complaints/${r}`)} className="size-full" label={t('Preview of the Civic Grid')} />
              </Suspense>
            </WhenVisible>
          </Tile>
        </Bento>
      </section>

      {/* 6. The cities compared, and the busiest areas of the chosen one */}
      <section className="container-page pt-4.5 sm:pt-6" aria-labelledby="density-h">
        <Bento>
          <Tile at="12 12 7" as="div" className="gap-4">
            <div><h2 id="density-h" className="feature">{t('Reports in twelve cities')}</h2><p className="mt-0.5 text-[0.8125rem] text-muted">{t('How many were made and how many are resolved. Select a city to change the map above.')}</p></div>
            <CityBars cities={stats.data?.cities} on={show} onPick={choose} />
          </Tile>
          <Tile at="12 12 5" as="div" className="justify-between gap-6">
            <div>
              <h2 className="feature">{t('Busiest areas in {city}', { city: f.name(city) })}</h2>
              <ol className="mt-2.5">
                {map.data ? busiest.map((b, i) => (
                  <li key={b.area.id}><Link to={`/explore?city=${show}&areaId=${b.area.id}`} className="group grid grid-cols-[1.25rem_1fr_auto] items-center gap-3 border-t border-line py-2">
                    <span className="tabular text-xs text-muted">{i + 1}</span>
                    <span className="min-w-0"><span className="text-sm font-semibold group-hover:underline">{f.name(b.area)}</span><span className="mt-1 flex h-1.5 gap-px" style={{ width: `${Math.max(12, (b.n / busiest[0].n) * 100)}%` }} aria-hidden><span className="rounded-full bg-active" style={{ flex: b.open }} /><span className="rounded-full bg-good" style={{ flex: b.n - b.open }} /></span></span>
                    <span className="flex items-baseline gap-2 text-end"><span className="text-xs text-muted">{t('{n} open', { n: b.open })}</span><span className="figure-sm w-6">{b.n}</span></span>
                  </Link></li>
                )) : [0, 1, 2, 3].map((i) => <li key={i} className="py-1.5"><Skeleton className="h-9" /></li>)}
                {map.data && !busiest.length && <li className="text-muted">{t('No reports in the mapped areas yet.')}</li>}
              </ol>
            </div>
            <Suspense fallback={<div className="h-24" />}><HeatLegend /></Suspense>
          </Tile>
        </Bento>
      </section>

      {/* 7. Cities */}
      <section className={section} aria-labelledby="cities-h">
        <Bento>
          <Tile at="12 5 3" pad={false} className="overflow-hidden">
            <h2 id="cities-h" className="feature px-4 py-3.5 sm:px-5">{t('Your city, in the open')}</h2>
            <ul className="grid flex-1 grid-cols-2 content-stretch sm:grid-cols-1">
              {CITIES.map((c) => <li key={c.key} className="border-t border-line"><button type="button" aria-pressed={show === c.key} onClick={() => choose(c.key)} className={cx('flex h-full min-h-9 w-full items-center justify-between gap-3 px-4 text-start text-sm font-medium transition-colors sm:px-5', show === c.key ? 'bg-mark font-semibold text-on-mark' : 'hover:bg-fg/8')}>{f.name(c)}<span className="tabular text-[0.8125rem] opacity-75">{stats.data?.cities.find((y) => y.key === c.key)?.total ?? ''}</span></button></li>)}
            </ul>
          </Tile>
          <Tile at="12 7 5" pad={false} as="div" className="min-h-64 overflow-hidden sm:min-h-80">
            <CityPhoto key={show} id={STORIES[show].photos[show === 'lahore' ? 1 : 0]} sizes="(min-width: 1024px) 42vw, 100vw" className="absolute! inset-0" />
          </Tile>
          <Tile at="12 12 4" tone="pine" as="div" className="justify-between gap-6">
            <div>
              <h3 className="headline">{f.name(city)}</h3>
              <p className="mt-0.5 text-[0.8125rem] font-semibold">{lang === 'ur' ? city.provinceUr : city.province}</p>
              <p className="mt-3 text-sm text-muted">{STORIES[show][lang]}</p>
            </div>
            <div>
              {cityStats && <dl className="grid grid-cols-3 gap-3 border-t border-line pt-4 [&_dt]:mt-1 [&_dt]:text-xs [&_dt]:text-muted"><div><dd className="figure">{cityStats.total}</dd><dt>{t('Reports')}</dt></div><div><dd className="figure">{cityStats.resolved}</dd><dt>{t('Resolved')}</dt></div><div><dd className="figure">{cityStats.health.state === 'OK' ? cityStats.health.score : '—'}</dd><dt>{cityStats.health.state === 'OK' ? t('Civic Health') : t('Insufficient Data')}</dt></div></dl>}
              {cityStats?.health.state === 'OK' && <p className="mt-3"><BandLabel band={cityStats.health.band} /></p>}
              <Go to={`/cities/${show}`} className="mt-5">{t('Open city page')}</Go>
            </div>
          </Tile>
        </Bento>
      </section>

      {/* 8. Categories */}
      <section className={section} aria-labelledby="cat-h">
        <Intro id="cat-h" title={t('What can be reported')}>{t('Each category goes straight to the department that is responsible for it.')}</Intro>
        <ul className="grid gap-4 sm:grid-cols-2 sm:gap-5 lg:grid-cols-4">
          {(meta?.categories ?? []).slice(0, 8).map((c, i, all) => {
            const x = count(c.key);
            // A last tile alone on its row takes the whole row.
            return (
              <li key={c.id} className={cx(i === all.length - 1 && [all.length % 2 === 1 && 'sm:max-lg:col-span-2', all.length % 4 === 1 && 'lg:col-span-4', all.length % 4 === 2 && 'lg:col-span-3', all.length % 4 === 3 && 'lg:col-span-2'].filter(Boolean).join(' '))}><Link to={`/explore?city=all&category=${c.key}`} className="tile tile-link h-full flex-row! items-center gap-3.5 p-4 hover:bg-hover!">
                <CategoryIcon k={c.key} size={24} className="shrink-0" />
                <span className="min-w-0 flex-1"><span className="block leading-snug font-semibold">{f.name(c)}</span><span className="block text-xs text-muted">{t('{n} open', { n: x?.open ?? 0 })}</span></span>
                <span className="figure-sm">{x?.count ?? 0}</span>
              </Link></li>
            );
          })}
        </ul>
      </section>

      {/* 9 and 10. Verification and the score */}
      <section className={section}>
        <Bento>
          <Tile at="12 12 4" tone="corn" className="justify-between gap-7">
            <div className="flex items-end gap-1.5" aria-hidden>{[1, 2, 3].map((n) => <Reveal key={n} delay={n * 130} className="flex-1"><span className={cx('flex items-end justify-between rounded-[14px] p-2.5 text-base leading-none font-bold', n === 3 ? 'bg-good text-inkblack' : 'on-pine bg-pine')} style={{ height: `${n * 1.6 + 1.6}rem` }}>{n}{n === 3 && <BadgeCheck size={18} />}</span></Reveal>)}</div>
            <div><h2 className="headline">{t('Three neighbours, not one loud voice')}</h2><p className="mt-2 text-sm text-muted">{t('You cannot confirm your own report. Three other people have to agree before it counts as verified, and points come only after that.')}</p></div>
          </Tile>
          <Tile at="12 12 8" className="gap-5">
            <h2 className="headline">{t('One number for how a neighbourhood is doing')}</h2>
            <div className="grid flex-1 items-center gap-x-8 gap-y-5 sm:grid-cols-[1fr_1.25fr]">
              <div><ScoreArc score={cityStats?.health.state === 'OK' ? cityStats.health.score : null} label={t('Insufficient Data')} /><p className="mt-1.5 text-center text-[0.8125rem] font-semibold">{t('{city} today', { city: f.name(city) })}</p></div>
              <div>
                <p className="text-[0.8125rem] font-semibold">{t('Starts at 100 and loses up to')}</p>
                <dl className="mt-1.5">{([['Unresolved complaints per 1,000 residents', 30], ['Average seriousness', 25], ['Residents affected', 15], ['Unresolved share', 15], ['Age of open complaints', 15]] as const).map(([l, n]) => <div key={l} className="flex items-baseline justify-between gap-4 border-t border-line py-1.5 text-[0.8125rem]"><dt>{t(l)}</dt><dd className="tabular text-sm font-semibold">−{n}</dd></div>)}</dl>
                <p className="mt-2 text-xs text-muted">{t('An area with fewer than {n} active people shows “Insufficient Data” instead of a guess.', { n: MIN_ACTIVE_USERS })}</p>
              </div>
            </div>
            <Go to="/impact">{t('Compare scores')}</Go>
          </Tile>
        </Bento>
      </section>

      {/* 11. The transparent process */}
      <section className={section} aria-labelledby="path-h">
        <Intro id="path-h" title={t('Six stages, all of them public')}>{t('Select a stage to read what happens there.')}</Intro>
        <Tile as="div" className="sm:p-6!"><Journey at={stage} onPick={setStage} stages={stages.map((x) => ({ text: t(x) }))} /></Tile>
      </section>

      {/* 12. Recently resolved */}
      {fixed.data && fixed.data.items.length > 0 && (
        <section className={section} aria-labelledby="fixed-h">
          <div className="mb-4 flex flex-wrap items-end justify-between gap-x-6 gap-y-2"><h2 id="fixed-h" className="headline">{t('Recently fixed')}</h2><Go to="/explore?city=all&group=resolved&view=list">{t('All resolved reports')}</Go></div>
          <Bento>{fixed.data.items.map((c, i) => <div key={c.ref} style={i ? cols(12, 6, 3) : cols(12, 12, 6)}><ResolvedCard c={c} big={!i} /></div>)}</Bento>
        </section>
      )}

      {/* 13. Awareness */}
      <section className={section} aria-labelledby="learn-h">
        <Bento>
          <Tile at="12 12 4" tone="deep" as="div" className="justify-between gap-8">
            <div><h2 id="learn-h" className="headline">{t('Awareness Centre')}</h2><p className="amaranth-regular-italic mt-3 text-lg leading-snug">{t('One complaint is easy to ignore. The same complaint, confirmed by neighbours and tracked in public, is not.')}</p></div>
            <Go to="/awareness">{t('Read all seven guides')}</Go>
          </Tile>
          <Tile at="12 12 8" pad={false} as="div" className="overflow-hidden">
            <ul className="grid flex-1 gap-px bg-line sm:grid-cols-2">{ARTICLES.slice(0, 6).map((a) => (
              <li key={a.slug} className="bg-surface"><Link to={`/awareness/${a.slug}`} className="flex h-full items-start gap-3.5 p-4 transition-colors hover:bg-hover sm:px-5"><CategoryIcon k={a.icon} size={20} className="mt-0.5 shrink-0" /><span className="min-w-0 flex-1"><span className="block text-[0.9375rem] leading-snug font-semibold">{a[lang].title}</span><span className="mt-0.5 block text-[0.8125rem] text-muted">{a[lang].summary}</span></span></Link></li>
            ))}</ul>
          </Tile>
        </Bento>
      </section>

      {/* 14. Final call */}
      <section className={section} aria-labelledby="join-h">
        <Bento>
          <Tile at="12 6 7" pad={false} as="div" className="min-h-56 overflow-hidden sm:min-h-72"><CityPhoto id="islamabad-faisal" sizes="(min-width: 1024px) 55vw, 100vw" className="absolute! inset-0" /></Tile>
          <Tile at="12 6 5" tone="pine" as="div" className="justify-end gap-5 sm:p-7!">
            <div><h2 id="join-h" className="headline">{t('Your city needs the people who live in it')}</h2><p className="mt-2 text-sm text-muted">{t('Other people see only your first name and initial.')}</p></div>
            <div className="flex flex-wrap gap-2.5"><LinkButton to="/register" size="lg">{t('Create a citizen account')}</LinkButton><LinkButton to="/report" size="lg" variant="secondary">{t('Report an Issue')}</LinkButton></div>
          </Tile>
        </Bento>
      </section>
    </>
  );
}

const section = 'container-page pt-12 sm:pt-16';
const Intro = ({ title, id, children }: { title: string; id?: string; children: ReactNode }) => <Reveal className="mb-4 grid gap-x-10 gap-y-1.5 sm:mb-5 lg:grid-cols-[1.4fr_1fr] lg:items-end"><h2 id={id} className="headline max-w-[34ch]">{title}</h2><p className="max-w-[60ch] text-sm text-muted">{children}</p></Reveal>;
const Step = ({ n, title, children }: { n: number; title: string; children: ReactNode }) => <div className="flex gap-3.5 p-4 sm:p-5"><span className="grid size-8 shrink-0 place-items-center rounded-[14px] bg-mark text-sm font-bold text-on-mark" aria-hidden>{n}</span><div className="min-w-0"><h3 className="feature">{title}</h3><p className="mt-1 text-sm text-muted">{children}</p></div></div>;
