import { Menu, X } from 'lucide-react';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { CITIES } from '../../../shared/cities.ts';
import { useFormat, useI18n } from '../lib/i18n.tsx';
import { homeFor, useSession } from '../lib/session.tsx';
import { LangToggle } from './LangToggle.tsx';
import { ThemeToggle } from './ThemeToggle.tsx';
import { Logo } from './Logo.tsx';
import { LinkButton, cx, useLeaveGhost } from './ui.tsx';

const LINKS = [
  { to: '/explore', label: 'Civic Grid' },
  { to: '/cities', label: 'Cities' },
  { to: '/#how-it-works', label: 'How It Works' },
  { to: '/impact', label: 'Civic Impact' },
  { to: '/awareness', label: 'Awareness Centre' },
];

function MobileMenu({ children, className }: { children: ReactNode; className: string }) {
  const { t } = useI18n();
  const ref = useRef<HTMLElement>(null);
  useLeaveGhost(ref);
  return <nav ref={ref} id="mobile-menu" aria-label={t('Main')} className={cx('anim-fade', className)}>{children}</nav>;
}

function PublicNav() {
  const { t } = useI18n();
  const { user } = useSession();
  const { pathname, hash } = useLocation();
  const [open, setOpen] = useState(false);
  useEffect(() => setOpen(false), [pathname, hash]);
  useEffect(() => {
    if (!open) return;
    const k = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [open]);
  const active = (to: string) => (to.includes('#') ? pathname === '/' && hash === '#how-it-works' : pathname.startsWith(to));
  const block = 'inline-flex min-h-9 items-center rounded-[10px] px-4 text-sm font-semibold whitespace-nowrap transition-[background-color,box-shadow]';
  return (
    <header className="sticky top-0 z-50 bg-canvas shadow-[0_6px_18px_var(--neu-d)]">
      <div className="flex h-16 items-stretch ps-4 sm:ps-[clamp(1rem,2.6vw,2rem)]">
        <Link to="/" className="me-auto flex items-center pe-6" aria-label={t('Hamara Shehr')}><Logo /></Link>
        <nav aria-label={t('Main')} className="hidden items-stretch gap-1.5 lg:flex">
          {LINKS.map((l) => (
            <Link key={l.to} to={l.to} aria-current={active(l.to) ? 'page' : undefined} className={cx('my-auto inline-flex min-h-9 items-center rounded-[10px] px-3.5 text-sm font-medium whitespace-nowrap transition-[box-shadow,color]', active(l.to) ? 'bg-raised font-semibold text-accent neu-in-sm' : 'text-muted hover:text-fg hover:neu-sm')}>
              {t(l.label)}
            </Link>
          ))}
        </nav>
        <div className="ms-3 flex items-stretch">
          <div className="flex items-center gap-1.5 px-1.5"><LangToggle /><ThemeToggle /></div>
          <div className="hidden items-center gap-3 ps-1.5 pe-4 sm:flex sm:pe-[clamp(1rem,2.6vw,2rem)]">
            {user ? <Link to={homeFor(user.role)} className={cx(block, 'bg-mark text-on-mark neu-sm hover:bg-mark-hover')}>{t('My workspace')}</Link> : <><Link to="/login" className={cx(block, 'neu-sm hover:text-accent active:neu-in-sm')}>{t('Sign In')}</Link><Link to="/register" className={cx(block, 'bg-mark text-on-mark neu-sm hover:bg-mark-hover')}>{t('Get Started')}</Link></>}
          </div>
          <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} aria-controls="mobile-menu" aria-label={open ? t('Close menu') : t('Open menu')} className="my-auto me-3 grid size-10 place-items-center rounded-[14px] neu-sm active:neu-in-sm lg:hidden">
            {open ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>
      </div>
      {open && (
        <MobileMenu className="absolute inset-x-0 top-full max-h-[calc(100dvh-4rem)] overflow-y-auto rounded-b-[24px] bg-canvas pt-3 pb-5 shadow-float lg:hidden">
          {LINKS.map((l) => <Link key={l.to} to={l.to} className={cx('mx-4 my-1 block rounded-[14px] px-4 py-3 text-base font-semibold', active(l.to) && 'bg-raised text-accent neu-in-sm')}>{t(l.label)}</Link>)}
          <div className="grid grid-cols-2 gap-4 px-4 pt-4 sm:hidden [&>:only-child]:col-span-2">{user ? <LinkButton to={homeFor(user.role)} variant="light">{t('My workspace')}</LinkButton> : <><LinkButton to="/login" variant="secondary">{t('Sign In')}</LinkButton><LinkButton to="/register" variant="light">{t('Get Started')}</LinkButton></>}</div>
        </MobileMenu>
      )}
    </header>
  );
}

function Footer() {
  const { t } = useI18n();
  const f = useFormat();
  const col = (title: string, links: [string, string][], wide?: boolean) => (
    <nav aria-label={t(title)} className="min-w-0">
      <h2 className="text-sm">{t(title)}</h2>
      <ul className={cx('mt-2.5 grid gap-x-6 gap-y-1.5 text-sm', wide && 'grid-cols-2 xs:grid-cols-3')}>
        {links.map(([to, l]) => <li key={to}><Link to={to} className="text-muted transition-colors hover:text-fg hover:underline">{l}</Link></li>)}
      </ul>
    </nav>
  );
  const tr = (x: [string, string][]) => x.map(([to, l]) => [to, t(l)] as [string, string]);
  return (
    <footer className="mt-20 rounded-t-[36px] bg-canvas shadow-[0_-8px_20px_var(--neu-d),inset_0_2px_0_var(--neu-l)]">
      <div className="container-page grid gap-x-10 gap-y-8 py-9 sm:grid-cols-2 lg:grid-cols-[1.35fr_0.8fr_0.8fr_1.5fr]">
        <div className="flex min-w-0 flex-col items-start gap-4">
          <div><Logo /><p className="amaranth-regular-italic mt-2.5 text-base text-muted">{t('Report. Verify. Resolve.')}</p></div>
          <div className="on-pine flex w-full max-w-xs items-center justify-between gap-4 rounded-[20px] on-page bg-pine px-4 py-3">
            <p className="text-[0.8125rem] leading-snug font-semibold">{t('In an emergency, call Rescue')}</p>
            <a href="tel:1122" dir="ltr" className="figure hover:underline">1122</a>
          </div>
          <p className="max-w-xs text-xs text-muted">{t('This is a prototype, so there is no public help desk yet.')}</p>
        </div>
        {col('Platform', tr([['/explore', 'Civic Grid'], ['/cities', 'Cities'], ['/impact', 'Civic Impact'], ['/report', 'Report an Issue']]))}
        {col('Learn', tr([['/#how-it-works', 'How It Works'], ['/awareness', 'Awareness Centre'], ['/login', 'Sign In']]))}
        {col('Cities', CITIES.map((c) => [`/cities/${c.key}`, f.name(c)]), true)}
      </div>
      <div className="container-page flex flex-wrap justify-between gap-x-8 gap-y-1 border-t border-line py-4 text-xs text-muted">
        <p>{t('Built by team Dil Wala Burger for the Digital Pakistan Mini Hackathon 2026.')}</p>
        <p>{t('Independent student prototype. Not affiliated with any government body.')}</p>
      </div>
    </footer>
  );
}

export function PublicLayout({ children }: { children: ReactNode }) {
  const { t } = useI18n();
  const { pathname } = useLocation();
  return (
    <>
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:start-4 focus:top-4 focus:z-[70] focus:bg-mark focus:px-4 focus:py-2 focus:text-on-mark">{t('Skip to content')}</a>
      <PublicNav />
      <main id="main" className={pathname === '/' || pathname === '/explore' ? '' : 'min-h-[60vh] pt-6 pb-4 sm:pt-8'}>{children}</main>
      <Footer />
    </>
  );
}
