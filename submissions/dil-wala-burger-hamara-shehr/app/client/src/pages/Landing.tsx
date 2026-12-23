import { ArrowRight, BookOpen, Camera, CheckCheck, Link2, Lock, MapPin, Timer, Users } from 'lucide-react';
import { Suspense, lazy } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { CONFIRMATION_WINDOW_DAYS, VERIFICATIONS_NEEDED } from '../../../shared/rules.ts';
import { ARTICLES } from '../content/awareness.ts';
import { Counter, DemoTag, LinkButton, Reveal, Skeleton, StatusBadge, WhenVisible, cx } from '../components/ui.tsx';
import { Skyline } from '../components/Skyline.tsx';
import { useApi, type Analytics, type MapItem } from '../lib/api.ts';
import { useFormat, useI18n } from '../lib/i18n.tsx';

const CivicMap = lazy(() => import('../components/CivicMap.tsx'));

function HeroPin({ className, tone, label, sub, delay, stem = 'h-9' }: { stem?: string; className: string; tone: string; label: string; sub: string; delay: number }) {
  return (
    <div className={cx('absolute flex-col items-center', className)} aria-hidden>
      <div style={{ animationDelay: `${delay}ms`, animationFillMode: 'backwards' }} className="anim-pop rounded-xl border border-line bg-white px-3.5 py-2 shadow-float">
        <p className="flex items-center gap-2 text-sm font-semibold"><span className={cx('size-2.5 rounded-full', tone)} />{label}</p>
        <p className="text-xs whitespace-nowrap text-muted">{sub}</p>
      </div>
      <span className={cx('w-px bg-ink/35', stem)} />
      <span className={cx('size-2.5 rounded-full border-2 border-white shadow', tone)} />
    </div>
  );
}

export default function Landing() {
  const { t, lang } = useI18n();
  const f = useFormat();
  const nav = useNavigate();
  const stats = useApi<Analytics>('/analytics');
  const map = useApi<{ items: MapItem[] }>('/complaints/map');
  const s = stats.data?.totals;
  const recent = map.data?.items.slice(0, 4) ?? [];

  return (
    <>
      <section className="relative isolate flex min-h-[min(100svh,56rem)] flex-col overflow-hidden bg-[linear-gradient(#F3F5F2_35%,#EAF0EB)] pt-32">
        <div className={cx('container-page relative z-10', lang === 'ur' && 'pb-14')}>
          <h1 className={cx('anim-page font-bold', lang === 'en' ? 'text-[clamp(2.6rem,6.6vw,4.9rem)] leading-[1.03]! tracking-[-0.035em]!' : 'text-[clamp(2rem,4.6vw,3.2rem)] leading-[1.75]!')}>
            <span className="block">{t('Your City.')}</span><span className="block">{t('Your Voice.')}</span><span className="block text-emerald">{t('Your Responsibility.')}</span>
          </h1>
          <p className="anim-page mt-6 max-w-[34rem] text-lg text-ink/75">{t('Report local problems, verify community concerns, and track real progress towards a better neighbourhood.')}</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <LinkButton to="/explore" size="lg" icon={MapPin}>{t('Explore Civic Grid')}</LinkButton>
            <LinkButton to="/report" size="lg" variant="secondary" icon={Camera}>{t('Report an Issue')}</LinkButton>
          </div>
        </div>
        <div className="relative mt-auto h-[clamp(13rem,26vw,36rem)] w-full" dir="ltr">
          <Skyline className="absolute inset-0 size-full" />
          <HeroPin className="bottom-[27%] left-[53%] hidden -translate-x-1/2 md:flex" tone="bg-ink" label={t('Reported')} sub={t('Photo and GPS location')} delay={300} />
          <HeroPin className="bottom-[31%] left-[62.5%] hidden -translate-x-1/2 lg:flex" tone="bg-gold" label={t('Verified')} sub={t('{n} neighbours agree', { n: VERIFICATIONS_NEEDED })} delay={550} stem="h-28" />
          <HeroPin className="bottom-[33%] left-[92%] hidden -translate-x-1/2 xl:flex" tone="bg-emerald" label={t('Resolved')} sub={t('Confirmed by citizens')} delay={800} />
        </div>
      </section>

      <section aria-label={t('Live figures')} className="border-b border-line bg-surface">
        <div className="container-page py-9">
          <dl className="grid grid-cols-2 gap-x-6 gap-y-7 lg:grid-cols-4">
            {[
              ['Total reports', s?.total, 0], ['Verified by the community', s?.verified, 0], ['Issues resolved', s?.resolved, 0], ['Average days to resolve', s?.avgResolutionDays, 1],
            ].map(([label, v, d]) => (
              <div key={label as string} className="border-s-2 border-gold ps-4">
                <dd className="text-[2.4rem] leading-none font-semibold tracking-tight">{s ? (v === null ? '—' : <Counter value={v as number} decimals={d as number} />) : <Skeleton className="h-10 w-16" />}</dd>
                <dt className="mt-2 text-muted">{t(label as string)}</dt>
              </div>
            ))}
          </dl>
          {stats.data && stats.data.demoRecords > 0 && (
            <p className="mt-7 flex flex-wrap items-center gap-2.5 text-sm text-muted"><DemoTag>{t('Demonstration data')}</DemoTag>{t('{n} of these {total} reports are fictional examples. The figures are calculated live from the database.', { n: stats.data.demoRecords, total: stats.data.totals.total })}</p>
          )}
        </div>
      </section>

      <section id="how-it-works" className="container-page py-20 sm:py-28">
        <Reveal className="max-w-2xl">
          <h2 className="text-3xl sm:text-4xl">{t('A complaint is not finished until citizens say it is')}</h2>
          <p className="mt-4 text-lg text-muted">{t('Most problems are either never reported, or reported and forgotten. Every report here follows the same path in public.')}</p>
        </Reveal>
        <ol className="mt-12 grid gap-10 lg:grid-cols-3 lg:gap-8">
          {[
            { n: 1, title: 'Report', text: 'Submit a civic problem with a photo. Your phone adds the location by itself.', img: '/demo/garbage-before.svg', alt: 'Illustration of a garbage pile on a street' },
            { n: 2, title: 'Verify', text: 'Neighbours confirm that the problem is real. Three confirmations start the deadline.', img: null, alt: '' },
            { n: 3, title: 'Resolve', text: 'The department uploads proof of the repair. The complaint closes when a citizen confirms it.', img: '/demo/garbage-after.svg', alt: 'Illustration of the same street after cleaning' },
          ].map((x, i) => (
            <li key={x.n}>
              <Reveal delay={i * 90}>
                <div className="relative aspect-[4/3] overflow-hidden rounded-2xl border border-line bg-surface">
                  {x.img ? <img src={x.img} alt={t(x.alt)} loading="lazy" className="size-full object-cover" /> : <VerifyIllustration />}
                </div>
                <h3 className="mt-5 flex items-baseline gap-3 text-xl"><span className="tnum text-gold-ink">{x.n}</span>{t(x.title)}</h3>
                <p className="mt-2 text-muted">{t(x.text)}</p>
              </Reveal>
            </li>
          ))}
        </ol>
      </section>

      <section className="border-y border-line bg-surface py-20 sm:py-28">
        <div className="container-page">
          <Reveal className="flex flex-wrap items-end justify-between gap-6">
            <div className="max-w-xl">
              <h2 className="text-3xl sm:text-4xl">{t('See what is happening around you')}</h2>
              <p className="mt-4 text-lg text-muted">{t('Every report is on one public map. No account is needed to look.')}</p>
            </div>
            <LinkButton to="/explore" variant="secondary">{t('Open the Civic Grid')}<ArrowRight size={17} className="rtl:rotate-180" aria-hidden /></LinkButton>
          </Reveal>
          <div className="mt-10 grid overflow-hidden rounded-2xl border border-line-strong lg:grid-cols-[1fr_22rem]">
            <WhenVisible fallback={<div className="h-[26rem] bg-[#e8ece8]" />} className="relative">
              <Suspense fallback={<div className="h-[26rem] bg-[#e8ece8]" />}>
                <CivicMap items={map.data?.items ?? []} wheel={false} onSelect={(r) => nav(`/complaints/${r}`)} className="h-[26rem] w-full lg:h-full lg:min-h-[26rem]" label={t('Preview of the Civic Grid')} />
              </Suspense>
            </WhenVisible>
            <div className="border-t border-line bg-surface lg:border-s lg:border-t-0">
              <h3 className="border-b border-line px-5 py-4 font-semibold tracking-normal">{t('Latest reports')}</h3>
              <ul>
                {recent.map((c) => (
                  <li key={c.ref} className="border-b border-line last:border-0">
                    <Link to={`/complaints/${c.ref}`} className="block px-5 py-3.5 hover:bg-canvas/70">
                      <span dir="auto" className="line-clamp-1 font-semibold">{c.title}</span>
                      <span className="mt-1.5 flex items-center justify-between gap-3"><StatusBadge status={c.status} /><span className="text-sm text-muted">{f.ago(c.createdAt)}</span></span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      <section className="container-page grid gap-12 py-20 sm:py-28 lg:grid-cols-[1fr_1.15fr] lg:gap-20">
        <Reveal>
          <h2 className="text-3xl sm:text-4xl">{t('Discipline is built into the rules')}</h2>
          <p className="mt-4 text-lg text-muted">{t('We chose the Quaid’s principle of discipline, duty and public service. So we asked what a complaint system would look like if nobody could quietly skip their duty.')}</p>
          <p className="mt-4 text-muted">{t('Citizens have duties too: you cannot confirm your own report, and points come only after others verify it.')}</p>
        </Reveal>
        <ul className="grid gap-px overflow-hidden rounded-2xl border border-line bg-line">
          {[
            { icon: CheckCheck, title: 'Officers cannot close their own work', text: `A repair stays open until a citizen confirms it. After ${CONFIRMATION_WINDOW_DAYS} days of silence it is marked “Unconfirmed”, never simply “Resolved”.` },
            { icon: Timer, title: 'Every verified report has a deadline', text: 'Safety hazards get 24 hours. Others get 3, 7 or 30 days. Late work is shown to everyone.' },
            { icon: Link2, title: 'History cannot be erased', text: 'Each step is chained to the one before it. If anyone edits or removes an entry, the page shows that the record is broken.' },
          ].map((x, i) => (
            <li key={x.title} className="bg-surface p-6">
              <Reveal delay={i * 80} className="flex gap-5">
                <x.icon size={24} className="mt-0.5 shrink-0 text-emerald" aria-hidden />
                <div><h3 className="text-lg">{t(x.title)}</h3><p className="mt-1.5 text-muted">{t(x.text)}</p></div>
              </Reveal>
            </li>
          ))}
        </ul>
      </section>

      <section className="border-t border-line bg-mint/60 py-20 sm:py-28">
        <div className="container-page">
          <Reveal className="grid gap-x-16 gap-y-6 lg:grid-cols-[1.1fr_1fr]">
            <h2 className="text-3xl sm:text-4xl">{t('Why your report matters')}</h2>
            <p className="text-lg text-ink/75">{t('One complaint is easy to ignore. The same complaint, confirmed by neighbours and tracked in public, is not. You also save someone else from the same broken step or open drain.')}</p>
          </Reveal>
          <div className="mt-12 grid gap-x-8 gap-y-3 sm:grid-cols-2 lg:grid-cols-3">
            {ARTICLES.slice(0, 6).map((a) => (
              <Link key={a.slug} to={`/awareness/${a.slug}`} className="group flex items-center gap-4 border-b border-emerald/20 py-4">
                <BookOpen size={19} className="shrink-0 text-emerald" aria-hidden />
                <span className="flex-1 font-semibold group-hover:text-emerald">{a[lang].title}</span>
                <ArrowRight size={17} className="shrink-0 text-emerald transition-transform group-hover:translate-x-1 rtl:rotate-180 rtl:group-hover:-translate-x-1" aria-hidden />
              </Link>
            ))}
          </div>
          <div className="mt-14 flex flex-wrap items-center gap-x-8 gap-y-5">
            <LinkButton to="/register" size="lg">{t('Create a citizen account')}</LinkButton>
            <p className="flex items-center gap-2 text-sm text-muted"><Lock size={15} aria-hidden />{t('Other people see only your first name and initial.')}</p>
          </div>
        </div>
      </section>
    </>
  );
}

function VerifyIllustration() {
  const { t } = useI18n();
  return (
    <div className="grid size-full place-content-center gap-3 bg-mint p-6">
      {['Ayesha', 'Bilal', 'Sana'].map((n, i) => (
        <div key={n} className="flex w-60 items-center gap-3 rounded-xl border border-line bg-white px-4 py-3" style={{ marginInlineStart: i * 14 }}>
          <span className="grid size-8 place-items-center rounded-full bg-cream text-gold-ink"><Users size={16} aria-hidden /></span>
          <span className="flex-1 text-sm font-semibold">{t('A neighbour confirmed')}</span>
          <span className="tnum text-sm font-semibold text-emerald">{i + 1}/3</span>
        </div>
      ))}
    </div>
  );
}
