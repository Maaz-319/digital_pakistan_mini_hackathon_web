import {
  Award, BarChart3, Bell, BookOpen, Building2, ClipboardList, FileText, LayoutDashboard, LogOut, Map as MapIcon, MapPinned, Menu, PanelLeft,
  PanelLeftClose, PanelTopClose, Plus, Scale, ScrollText, Users, X,
} from 'lucide-react';
import { useEffect, useRef, useState, type ComponentType, type ReactNode } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import type { Role } from '../../../shared/rules.ts';
import { api, post } from '../lib/api.ts';
import { useFormat, useI18n } from '../lib/i18n.tsx';
import { homeFor, useSession } from '../lib/session.tsx';
import { LangToggle } from './LangToggle.tsx';
import { Logo, LogoMark } from './Logo.tsx';
import { Empty, LinkButton, LoadingRows, cx } from './ui.tsx';

type Item = { to: string; label: string; icon: ComponentType<any>; end?: boolean; main?: boolean };
const NAV: Record<Role, Item[]> = {
  CITIZEN: [
    { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard, main: true },
    { to: '/explore', label: 'Civic Grid', icon: MapIcon, main: true },
    { to: '/my-reports', label: 'My reports', icon: FileText, main: true },
    { to: '/contributions', label: 'Contributions', icon: Award },
    { to: '/impact', label: 'Civic Impact', icon: BarChart3 },
    { to: '/awareness', label: 'Awareness Centre', icon: BookOpen },
  ],
  OFFICER: [
    { to: '/officer', label: 'Overview', icon: LayoutDashboard, end: true, main: true },
    { to: '/officer/complaints', label: 'Complaints', icon: ClipboardList, main: true },
    { to: '/explore', label: 'Civic Grid', icon: MapIcon, main: true },
    { to: '/impact', label: 'Performance', icon: BarChart3, main: true },
  ],
  ADMIN: [
    { to: '/admin', label: 'Overview', icon: LayoutDashboard, end: true, main: true },
    { to: '/admin/review', label: 'Review', icon: Scale, main: true },
    { to: '/admin/complaints', label: 'Complaints', icon: ClipboardList, main: true },
    { to: '/admin/users', label: 'Users and officers', icon: Users },
    { to: '/admin/departments', label: 'Departments', icon: Building2 },
    { to: '/admin/areas', label: 'Areas', icon: MapPinned },
    { to: '/admin/audit', label: 'Audit log', icon: ScrollText },
    { to: '/explore', label: 'Civic Grid', icon: MapIcon, main: true },
    { to: '/impact', label: 'Analytics', icon: BarChart3 },
  ],
};
const ROLE_LABEL: Record<Role, string> = { CITIZEN: 'Citizen', OFFICER: 'Officer', ADMIN: 'Administrator' };

type Mode = 'expanded' | 'collapsed' | 'hidden';
const media = (q: string) => (typeof matchMedia === 'undefined' ? false : matchMedia(q).matches);
/** The saved preference applies on desktop. Tablets start compact and phones always use the tab bar. */
function useSidebar() {
  const [mobile, setMobile] = useState(() => media('(max-width: 767px)'));
  const [mode, setModeState] = useState<Mode>(() => {
    if (media('(max-width: 1099px)')) return 'collapsed';
    const s = localStorage.getItem('hs-sidebar');
    return s === 'collapsed' || s === 'hidden' ? s : 'expanded';
  });
  useEffect(() => {
    const m = matchMedia('(max-width: 767px)');
    const f = () => setMobile(m.matches);
    m.addEventListener('change', f);
    return () => m.removeEventListener('change', f);
  }, []);
  const setMode = (m: Mode) => {
    if (!media('(max-width: 1099px)')) localStorage.setItem('hs-sidebar', m);
    setModeState(m);
  };
  return { mobile, mode, setMode };
}

/** Closes a popover on outside click, Escape or navigation. */
function usePopover() {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const { pathname } = useLocation();
  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    if (!open) return;
    const down = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    const key = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', down);
    document.addEventListener('keydown', key);
    return () => {
      document.removeEventListener('mousedown', down);
      document.removeEventListener('keydown', key);
    };
  }, [open]);
  return { open, setOpen, ref };
}
const iconBtn = 'relative grid size-10 place-items-center rounded-lg text-ink hover:bg-ink/5';
const popover = 'anim-pop absolute end-0 top-full z-50 mt-2 rounded-2xl border border-line bg-surface shadow-float';

export interface Note { id: number; type: string; body: string; ref: string | null; readAt: number | null; createdAt: number }
const URDU_NOTES: Record<string, string> = {
  SUBMITTED: 'Your report {ref} was submitted. Neighbours can now confirm it.', CONFIRMATION: 'A neighbour confirmed {ref}.', VERIFIED: '{ref} is now community verified.',
  ACCEPTED: '{ref} was accepted by the department.', ASSIGNED: '{ref} was assigned to a field team.', STATUS: 'There is an update on {ref}.',
  RESOLUTION: '{ref} was marked as fixed. Please check and confirm.', CONFIRMED: 'Neighbours confirmed that {ref} is fixed.', REJECTED: '{ref} was rejected. Open it to read the reason.', REOPENED: '{ref} was reopened.',
};
export function useNoteText() {
  const { t, lang } = useI18n();
  return (n: Note) => (lang === 'ur' && URDU_NOTES[n.type] ? t(URDU_NOTES[n.type], { ref: n.ref ?? '' }) : n.body);
}

function Bell_() {
  const { unread, refreshUnread } = useSession();
  const { t } = useI18n();
  const f = useFormat();
  const text = useNoteText();
  const { open, setOpen, ref } = usePopover();
  const [items, setItems] = useState<Note[] | null>(null);
  useEffect(() => {
    if (open) api<{ items: Note[] }>('/notifications').then((r) => setItems(r.items.slice(0, 6))).catch(() => setItems([]));
  }, [open]);
  const readAll = () => post('/notifications/read').then(() => { refreshUnread(); setItems((x) => x?.map((n) => ({ ...n, readAt: 1 })) ?? null); });
  return (
    <div ref={ref} className="relative">
      <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} aria-label={unread ? t('Notifications, {n} unread', { n: unread }) : t('Notifications')} className={iconBtn}>
        <Bell size={19} />
        {unread > 0 && <span className="tnum absolute end-1 top-1 grid h-4.5 min-w-4.5 place-items-center rounded-full bg-danger px-1 text-[0.6875rem] leading-none font-bold text-white">{unread > 9 ? '9+' : unread}</span>}
      </button>
      {open && (
        <div className={cx(popover, 'w-[min(23rem,calc(100vw-1.5rem))] max-sm:fixed max-sm:end-3 max-sm:top-16 max-sm:mt-0')}>
          <div className="flex items-center justify-between px-4 pt-3 pb-2">
            <h2 className="font-semibold">{t('Notifications')}</h2>
            {unread > 0 && <button type="button" onClick={readAll} className="link text-sm">{t('Mark all read')}</button>}
          </div>
          {!items ? <LoadingRows rows={3} /> : items.length ? (
            <ul className="max-h-96 overflow-y-auto">
              {items.map((n) => (
                <li key={n.id}>
                  <Link to={n.ref ? `/complaints/${n.ref}` : '/notifications'} onClick={() => post('/notifications/read', { id: n.id }).then(refreshUnread)} className="flex gap-3 border-t border-line px-4 py-3 hover:bg-canvas/70">
                    <span className={cx('mt-2 size-2 shrink-0 rounded-full', n.readAt ? 'bg-line-strong' : 'bg-emerald')} aria-label={n.readAt ? undefined : t('Unread')} />
                    <span className="min-w-0"><span className="block text-sm">{text(n)}</span><span className="text-xs text-muted">{f.ago(n.createdAt)}</span></span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : <Empty icon={Bell} title={t('Nothing yet')} />}
          <Link to="/notifications" className="block border-t border-line px-4 py-3 text-center text-sm font-semibold text-emerald hover:bg-canvas/70">{t('See all')}</Link>
        </div>
      )}
    </div>
  );
}

function Account() {
  const { user, logout } = useSession();
  const { t } = useI18n();
  const f = useFormat();
  const nav = useNavigate();
  const { open, setOpen, ref } = usePopover();
  // Leave the private page before the session ends. Otherwise its guard can win and send people to the sign-in page.
  const signOut = async () => { await nav('/'); await logout(); };
  if (!user) return null;
  return (
    <div ref={ref} className="relative">
      <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} aria-label={t('Account')} className="grid size-10 place-items-center rounded-lg hover:bg-ink/5">
        <span className="grid size-8 place-items-center rounded-full bg-emerald text-sm font-bold text-white">{user.name[0]?.toUpperCase()}</span>
      </button>
      {open && (
        <div className={cx(popover, 'w-64 p-2')}>
          <div className="border-b border-line px-2.5 pt-1.5 pb-3">
            <p className="font-semibold">{user.name}</p>
            <p className="truncate text-sm text-muted" dir="ltr">{user.email}</p>
            <p className="mt-1 text-sm text-muted">{t(ROLE_LABEL[user.role])}{user.department ? ` · ${user.department.name}` : user.area ? ` · ${f.name(user.area)}` : ''}</p>
          </div>
          <Link to="/" className="mt-1 block rounded-lg px-2.5 py-2 hover:bg-ink/5">{t('Public home page')}</Link>
          <button type="button" onClick={signOut} className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-start hover:bg-ink/5"><LogOut size={16} aria-hidden />{t('Sign out')}</button>
        </div>
      )}
    </div>
  );
}

const NavItem = ({ i, collapsed, onClick }: { i: Item; collapsed?: boolean; onClick?: () => void }) => {
  const { t } = useI18n();
  return (
    <NavLink to={i.to} end={i.end} onClick={onClick} aria-label={collapsed ? t(i.label) : undefined} className={({ isActive }) => cx('group relative flex h-11 items-center gap-3 rounded-[var(--radius-control)] px-3 font-medium transition-colors', isActive ? 'bg-mint text-emerald' : 'text-ink/75 hover:bg-ink/5 hover:text-ink')}>
      <i.icon size={19} strokeWidth={1.9} className="shrink-0" aria-hidden />
      <span className={cx('whitespace-nowrap transition-opacity duration-200', collapsed && 'pointer-events-none opacity-0')} aria-hidden={collapsed}>{t(i.label)}</span>
      {collapsed && <span role="tooltip" className="pointer-events-none absolute start-full z-50 ms-3 rounded-md bg-ink px-2.5 py-1 text-sm whitespace-nowrap text-white opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">{t(i.label)}</span>}
    </NavLink>
  );
};

export function AppShell({ children }: { children: ReactNode }) {
  const { user } = useSession();
  const { t } = useI18n();
  const { mobile, mode, setMode } = useSidebar();
  const [drawer, setDrawer] = useState(false);
  const { pathname } = useLocation();
  useEffect(() => setDrawer(false), [pathname]);
  if (!user) return null;
  const items = NAV[user.role];
  const main = items.filter((i) => i.main);
  const citizen = user.role === 'CITIZEN';
  const collapsed = mode === 'collapsed';
  const hidden = mode === 'hidden';
  const full = pathname === '/explore';

  const skip = <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:start-4 focus:top-4 focus:z-[70] focus:rounded-lg focus:bg-ink focus:px-4 focus:py-2 focus:text-white">{t('Skip to content')}</a>;

  // One tree for every screen size: rotating a phone must never remount the page and lose a half-written report.
  return (
    <div className="flex min-h-screen">
      {skip}
      {!mobile && <aside aria-label={t('Sidebar')} aria-hidden={hidden} inert={hidden} className={cx('sticky top-0 z-40 h-screen shrink-0 border-line bg-surface transition-[width] duration-[240ms] ease-[var(--ease-calm)]', hidden ? 'w-0 overflow-hidden' : collapsed ? 'w-[4.75rem] border-e' : 'w-64 border-e')}>
        <div className={cx('flex h-full flex-col p-3', collapsed ? 'w-[4.75rem]' : 'w-64 overflow-hidden')}>
          <Link to={homeFor(user.role)} className="mb-4 flex h-12 items-center rounded-lg px-1.5">{collapsed ? <><LogoMark /><span className="sr-only">{t('Hamara Shehr')}</span></> : <Logo />}</Link>
          {citizen && (collapsed ? <Link to="/report" aria-label={t('Report an Issue')} className="mb-3 grid h-11 place-items-center rounded-[var(--radius-control)] bg-emerald text-white hover:bg-emerald-deep"><Plus size={19} aria-hidden /></Link> : <LinkButton to="/report" icon={Plus} className="mb-3">{t('Report an Issue')}</LinkButton>)}
          <nav aria-label={t('Main')} className="grid grid-cols-[minmax(0,1fr)] gap-1">{items.map((i) => <NavItem key={i.to} i={i} collapsed={collapsed} />)}</nav>
          <div className={cx('mt-auto flex gap-1 border-t border-line pt-3', collapsed && 'flex-col items-center')}>
            <button type="button" onClick={() => setMode(collapsed ? 'expanded' : 'collapsed')} title={collapsed ? t('Expand sidebar') : t('Collapse sidebar')} aria-label={collapsed ? t('Expand sidebar') : t('Collapse sidebar')} className={cx(iconBtn, 'text-muted')}>{collapsed ? <PanelLeft size={18} className="rtl:-scale-x-100" /> : <PanelLeftClose size={18} className="rtl:-scale-x-100" />}</button>
            <button type="button" onClick={() => setMode('hidden')} title={t('Hide sidebar')} aria-label={t('Hide sidebar')} className={cx(iconBtn, 'text-muted')}><PanelTopClose size={18} /></button>
          </div>
        </div>
      </aside>}
      <div key="content" className="min-w-0 flex-1">
        {mobile ? (
          <>
        <header className="sticky top-0 z-40 flex h-14 items-center gap-1 border-b border-line bg-surface/95 px-3 backdrop-blur-sm">
          <Link to={homeFor(user.role)} className="me-auto flex"><Logo /></Link>
          <LangToggle />
          <Bell_ />
          <button type="button" className={iconBtn} aria-label={t('Open menu')} aria-expanded={drawer} onClick={() => setDrawer(true)}><Menu size={20} /></button>
        </header>
        {drawer && (
          <div className="fixed inset-0 z-50">
            <button type="button" aria-label={t('Close menu')} onClick={() => setDrawer(false)} className="anim-fade absolute inset-0 bg-ink/40" />
            <div className="anim-fade absolute inset-y-0 end-0 flex w-72 flex-col gap-1 overflow-y-auto bg-surface p-3 shadow-float">
              <div className="mb-2 flex items-center justify-between"><Account /><button type="button" className={iconBtn} aria-label={t('Close menu')} onClick={() => setDrawer(false)}><X size={20} /></button></div>
              <nav aria-label={t('Main')} className="grid gap-1">{items.map((i) => <NavItem key={i.to} i={i} onClick={() => setDrawer(false)} />)}</nav>
            </div>
          </div>
        )}
          </>
        ) : hidden ? (
          <div className="pointer-events-none sticky top-0 z-40 px-4 pt-3">
            <header className="anim-drop pointer-events-auto mx-auto flex h-14 w-fit max-w-full items-center gap-1 rounded-2xl border border-line-strong bg-white/92 px-2 shadow-float backdrop-blur-md">
              <button type="button" onClick={() => setMode('expanded')} title={t('Show sidebar')} aria-label={t('Show sidebar')} className={iconBtn}><PanelLeft size={19} className="rtl:-scale-x-100" /></button>
              <span className="mx-1 h-6 w-px bg-line-strong" aria-hidden />
              <nav aria-label={t('Main')} className="flex items-center gap-0.5 overflow-x-auto [scrollbar-width:none]">
                {items.map((i) => (
                  <NavLink key={i.to} to={i.to} end={i.end} title={t(i.label)} className={({ isActive }) => cx('flex h-10 items-center gap-2 rounded-lg px-2.5 text-sm font-medium whitespace-nowrap', isActive ? 'bg-mint text-emerald' : 'text-ink/75 hover:bg-ink/5')}>
                    <i.icon size={18} strokeWidth={1.9} aria-hidden /><span className={i.main ? 'hidden lg:inline' : 'sr-only'}>{t(i.label)}</span>
                  </NavLink>
                ))}
              </nav>
              <span className="mx-1 h-6 w-px bg-line-strong" aria-hidden />
              {citizen && <LinkButton to="/report" size="sm" icon={Plus}>{t('Report')}</LinkButton>}
              <LangToggle /><Bell_ /><Account />
            </header>
          </div>
        ) : (
          <header className="sticky top-0 z-30 flex h-16 items-center justify-end gap-1 border-b border-line bg-canvas/90 px-6 backdrop-blur-sm">
            <p className="me-auto text-sm text-muted">{user.role === 'OFFICER' ? `${user.department?.name} department` : user.role === 'ADMIN' ? 'Administration' : t('Report. Verify. Resolve.')}</p>
            <LangToggle /><Bell_ /><Account />
          </header>
        )}
        <main key="main" id="main" className={full ? '' : mobile ? 'px-4 pt-6 pb-28' : cx('mx-auto px-6 pb-16 lg:px-8', hidden ? 'max-w-[90rem] pt-8' : 'max-w-[80rem] pt-8')}>{children}</main>
        {mobile && (
        <nav aria-label={t('Quick navigation')} className={cx('fixed inset-x-0 bottom-0 z-40 grid border-t border-line bg-surface pb-[env(safe-area-inset-bottom)]', 'grid-cols-4')}>
          {(citizen ? [main[0], main[1], { to: '/report', label: 'Report', icon: Plus }, main[2]] : main.slice(0, 4)).map((i) => (
            <NavLink key={i.to} to={i.to} end={'end' in i ? i.end : undefined} className={({ isActive }) => cx('grid h-16 place-content-center justify-items-center gap-1 text-xs font-semibold', isActive ? 'text-emerald' : 'text-muted')}>
              {i.to === '/report' ? <span className="grid size-8 place-items-center rounded-lg bg-emerald text-white"><Plus size={19} aria-hidden /></span> : <i.icon size={21} strokeWidth={1.9} aria-hidden />}
              <span className="leading-tight">{t(i.label)}</span>
            </NavLink>
          ))}
        </nav>
        )}
      </div>
    </div>
  );
}
