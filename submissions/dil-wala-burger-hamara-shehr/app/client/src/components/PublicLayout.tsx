import { Menu, X } from 'lucide-react';
import { useEffect, useState, type ReactNode } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { useI18n } from '../lib/i18n.tsx';
import { homeFor, useSession } from '../lib/session.tsx';
import { LangToggle } from './LangToggle.tsx';
import { Logo } from './Logo.tsx';
import { LinkButton, cx } from './ui.tsx';

const LINKS = [
  { to: '/', label: 'Home' },
  { to: '/explore', label: 'Explore City' },
  { to: '/#how-it-works', label: 'How It Works' },
  { to: '/impact', label: 'Civic Impact' },
  { to: '/awareness', label: 'Awareness Centre' },
];

function PublicNav() {
  const { t } = useI18n();
  const { user } = useSession();
  const { pathname, hash } = useLocation();
  const [compact, setCompact] = useState(false);
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const f = () => setCompact(window.scrollY > 40);
    f();
    window.addEventListener('scroll', f, { passive: true });
    return () => window.removeEventListener('scroll', f);
  }, []);
  useEffect(() => setOpen(false), [pathname, hash]);
  useEffect(() => {
    if (!open) return;
    const k = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [open]);
  const active = (to: string) => (to.includes('#') ? pathname === '/' && hash === '#how-it-works' : to === '/' ? pathname === '/' && !hash : pathname.startsWith(to));
  const actions = user ? (
    <LinkButton to={homeFor(user.role)} size="sm">{t('My workspace')}</LinkButton>
  ) : (
    <>
      <LinkButton to="/login" variant="ghost" size="sm">{t('Sign In')}</LinkButton>
      <LinkButton to="/register" size="sm">{t('Get Started')}</LinkButton>
    </>
  );
  return (
    <div className="fixed inset-x-0 top-0 z-50 px-3 pt-3">
      <div className={cx('anim-drop mx-auto rounded-2xl border bg-white/88 backdrop-blur-md transition-[max-width,box-shadow,border-color] duration-300', compact ? 'max-w-5xl border-line-strong shadow-float' : 'max-w-6xl border-line shadow-panel')}>
        <div className={cx('flex items-center gap-2 ps-4 pe-2.5 transition-[height] duration-300', compact ? 'h-14' : 'h-16')}>
          <Link to="/" className="me-auto flex rounded-lg" aria-label={t('Hamara Shehr')}><Logo /></Link>
          <nav aria-label={t('Main')} className="hidden items-center lg:flex">
            {LINKS.map((l) => (
              <Link key={l.to} to={l.to} aria-current={active(l.to) ? 'page' : undefined} className={cx('rounded-lg px-3 py-2 text-sm font-medium whitespace-nowrap transition-colors', active(l.to) ? 'text-emerald' : 'text-ink/75 hover:bg-ink/5 hover:text-ink')}>
                {t(l.label)}
              </Link>
            ))}
          </nav>
          <div className="ms-auto flex items-center gap-1">
            <LangToggle />
            <div className="hidden items-center gap-1 sm:flex">{actions}</div>
            <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} aria-controls="mobile-menu" aria-label={open ? t('Close menu') : t('Open menu')} className="grid size-10 place-items-center rounded-lg hover:bg-ink/5 lg:hidden">
              {open ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </div>
        {open && (
          <nav id="mobile-menu" aria-label={t('Main')} className="anim-fade grid gap-1 border-t border-line p-3 lg:hidden">
            {LINKS.map((l) => (
              <Link key={l.to} to={l.to} className={cx('rounded-lg px-3 py-2.5 font-medium', active(l.to) ? 'bg-mint text-emerald' : 'hover:bg-ink/5')}>{t(l.label)}</Link>
            ))}
            <div className="mt-2 grid grid-cols-2 gap-2 border-t border-line pt-3 sm:hidden [&>:only-child]:col-span-2">{actions}</div>
          </nav>
        )}
      </div>
    </div>
  );
}

function Footer() {
  const { t } = useI18n();
  const col = (title: string, links: [string, string][]) => (
    <nav aria-label={t(title)}>
      <h2 className="text-sm font-semibold">{t(title)}</h2>
      <ul className="mt-3 grid gap-2.5">
        {links.map(([to, l]) => <li key={to}><NavLink to={to} className="text-muted hover:text-ink">{t(l)}</NavLink></li>)}
      </ul>
    </nav>
  );
  return (
    <footer className="border-t border-line bg-surface">
      <div className="container-page grid gap-10 py-14 sm:grid-cols-2 lg:grid-cols-[1.8fr_1fr_1fr_1.3fr]">
        <div>
          <Logo />
          <p className="mt-4 max-w-xs text-muted">{t('Report local problems, verify community concerns, and track real progress towards a better neighbourhood.')}</p>
        </div>
        {col('Platform', [['/explore', 'Explore City'], ['/report', 'Report an Issue'], ['/impact', 'Civic Impact']])}
        {col('Learn', [['/#how-it-works', 'How It Works'], ['/awareness', 'Awareness Centre'], ['/login', 'Sign In']])}
        <div>
          <h2 className="text-sm font-semibold">{t('Contact')}</h2>
          <p className="mt-3 text-muted">{t('This is a prototype, so there is no public help desk yet. In an emergency, call Rescue 1122.')}</p>
        </div>
      </div>
      <div className="border-t border-line">
        <div className="container-page flex flex-wrap justify-between gap-x-8 gap-y-2 py-5 text-sm text-muted">
          <p>{t('Built by team Dil Wala Burger for the Digital Pakistan Mini Hackathon 2026.')}</p>
          <p>{t('Independent student prototype. Not affiliated with any government body.')}</p>
        </div>
      </div>
    </footer>
  );
}

export function PublicLayout({ children }: { children: ReactNode }) {
  const { t } = useI18n();
  const { pathname } = useLocation();
  return (
    <>
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:start-4 focus:top-4 focus:z-[70] focus:rounded-lg focus:bg-ink focus:px-4 focus:py-2 focus:text-white">{t('Skip to content')}</a>
      <PublicNav />
      <main id="main" className={pathname === '/' ? '' : pathname === '/explore' ? 'pt-24' : 'min-h-[70vh] pt-28 pb-20'}>{children}</main>
      <Footer />
    </>
  );
}
