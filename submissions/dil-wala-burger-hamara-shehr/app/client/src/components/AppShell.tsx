import {
  Award, BarChart3, Bell, BookOpen, Building2, ClipboardList, Copy, FileText, Flag, GraduationCap, HardHat, Home, Landmark, LayoutDashboard, LogOut, Map as MapIcon, MapPinned, Menu, PanelLeft,
  PanelLeftClose, PanelTopClose, Plus, Scale, ScrollText, Settings, Shapes, SlidersHorizontal, Users, X,
} from 'lucide-react';
import { Fragment, useCallback, useEffect, useRef, useState, type ComponentType, type ReactNode } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import type { Role } from '../../../shared/rules.ts';
import { api, post } from '../lib/api.ts';
import { useFormat, useI18n } from '../lib/i18n.tsx';
import { homeFor, useSession } from '../lib/session.tsx';
import { LangToggle } from './LangToggle.tsx';
import { ThemeToggle } from './ThemeToggle.tsx';
import { Logo, LogoMark } from './Logo.tsx';
import { Empty, LinkButton, LoadingRows, cx, useLeaveGhost } from './ui.tsx';

type Item = { to: string; label: string; icon: ComponentType<any>; end?: boolean; main?: boolean; group?: string };
const NAV: Record<Role, Item[]> = {
  CITIZEN: [
    { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard, main: true },
    { to: '/explore', label: 'Civic Grid', icon: MapIcon, main: true },
    { to: '/my-reports', label: 'My reports', icon: FileText, main: true },
    { to: '/contributions', label: 'Contributions', icon: Award },
    { to: '/cities', label: 'Cities', icon: Landmark, group: 'Your city' },
    { to: '/impact', label: 'Civic Impact', icon: BarChart3 },
    { to: '/awareness', label: 'Awareness Centre', icon: BookOpen },
    { to: '/tutorial', label: 'Tutorial', icon: GraduationCap, group: 'Account' },
    { to: '/settings', label: 'Settings', icon: Settings },
  ],
  OFFICER: [
    { to: '/officer', label: 'Overview', icon: LayoutDashboard, end: true, main: true },
    { to: '/officer/complaints', label: 'Complaints', icon: ClipboardList, main: true },
    { to: '/explore', label: 'Civic Grid', icon: MapIcon, main: true },
    { to: '/impact', label: 'Performance', icon: BarChart3, main: true },
    { to: '/cities', label: 'Cities', icon: Landmark },
    { to: '/tutorial', label: 'Tutorial', icon: GraduationCap, group: 'Account' },
    { to: '/settings', label: 'Settings', icon: Settings },
  ],
  ADMIN: [
    { to: '/admin', label: 'Overview', icon: LayoutDashboard, end: true, main: true },
    { to: '/admin/complaints', label: 'Complaints', icon: ClipboardList, main: true },
    { to: '/admin/disputes', label: 'Disputes', icon: Scale, main: true },
    { to: '/admin/flags', label: 'False reports', icon: Flag },
    { to: '/admin/duplicates', label: 'Duplicates', icon: Copy },
    { to: '/explore', label: 'Civic Grid', icon: MapIcon, main: true, group: 'City' },
    { to: '/impact', label: 'Analytics', icon: BarChart3 },
    { to: '/cities', label: 'Cities', icon: Landmark },
    { to: '/admin/users', label: 'Users', icon: Users, group: 'Manage' },
    { to: '/admin/officers', label: 'Officers', icon: HardHat },
    { to: '/admin/departments', label: 'Departments', icon: Building2 },
    { to: '/admin/categories', label: 'Categories', icon: Shapes },
    { to: '/admin/areas', label: 'Areas', icon: MapPinned },
    { to: '/admin/audit', label: 'Audit log', icon: ScrollText },
    { to: '/admin/system', label: 'System', icon: SlidersHorizontal },
    { to: '/tutorial', label: 'Tutorial', icon: GraduationCap },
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
const iconBtn = 'relative grid size-9 shrink-0 place-items-center rounded-[10px] text-fg transition-shadow hover:neu-sm active:neu-in-sm';
const popover = 'anim-pop absolute end-0 top-full z-50 mt-3 overflow-hidden rounded-[20px] bg-surface shadow-float';

export interface Note { id: number; type: string; body: string; ref: string | null; readAt: number | null; createdAt: number }
const URDU_NOTES: Record<string, string> = {
  SUBMITTED: 'Your report {ref} was submitted. Neighbours can now confirm it.', CONFIRMATION: 'A neighbour confirmed {ref}.', VERIFIED: '{ref} is now community verified.',
  ACCEPTED: '{ref} was accepted by the department.', ASSIGNED: '{ref} was assigned to a field team.', STATUS: 'There is an update on {ref}.',
  RESOLUTION: '{ref} was marked as fixed. Please check and confirm.', CONFIRMED: 'Neighbours confirmed that {ref} is fixed.', REJECTED: '{ref} was rejected. Open it to read the reason.', REOPENED: '{ref} was reopened.',
  AREA_ADDED: 'Your area was added to the list and is now your home area.', AREA_LINKED: 'Your home area is now a listed one that covers the place you marked.', AREA_DECLINED: 'Your area was not added to the list. Open settings to read the reason.',
};
/** The page an update is about. */
export const noteLink = (n: Note) => (n.ref ? `/complaints/${n.ref}` : n.type.startsWith('AREA_') ? '/settings' : '/notifications');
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
        {unread > 0 && <span className="tnum absolute end-0 top-0 grid h-4.5 min-w-4.5 place-items-center rounded-full bg-mark px-1 text-[0.6875rem] leading-none font-bold text-on-mark">{unread > 9 ? '9+' : unread}</span>}
      </button>
      {open && (
        <div className={cx(popover, 'w-[min(23rem,calc(100vw-1.5rem))] max-sm:fixed max-sm:end-3 max-sm:top-16 max-sm:mt-0')}>
          <div className="flex items-center justify-between px-4 pt-3 pb-2">
            <h2 className="text-[0.9375rem]">{t('Notifications')}</h2>
            {unread > 0 && <button type="button" onClick={readAll} className="link text-sm">{t('Mark all read')}</button>}
          </div>
          {!items ? <LoadingRows rows={3} /> : items.length ? (
            <ul className="max-h-96 overflow-y-auto">
              {items.map((n) => (
                <li key={n.id}>
                  <Link to={noteLink(n)} onClick={() => post('/notifications/read', { id: n.id }).then(refreshUnread)} className={cx('block border-t border-line px-4 py-3 hover:bg-fg/8', !n.readAt && 'bg-tint')}>
                    <span className={cx('block text-sm', !n.readAt && 'font-semibold')}>{text(n)}</span><span className="text-xs text-muted">{f.ago(n.createdAt)}{!n.readAt && ` · ${t('New')}`}</span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : <Empty icon={Bell} title={t('Nothing yet')} />}
          <Link to="/notifications" className="block border-t border-line px-4 py-3 text-center text-sm font-semibold text-accent hover:bg-fg/8">{t('See all')}</Link>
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
      <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} aria-label={t('Account')} className="grid size-9 place-items-center rounded-full">
        <span className="grid size-8.5 place-items-center rounded-full on-pine on-page-sm bg-pine text-sm font-bold">{user.name[0]?.toUpperCase()}</span>
      </button>
      {open && (
        <div className={cx(popover, 'w-64 p-2')}>
          <div className="border-b border-line px-2.5 pt-1.5 pb-3">
            <p className="font-semibold">{user.name}</p>
            <p className="truncate text-sm text-muted" dir="ltr">{user.email}</p>
            <p className="mt-1 text-sm text-muted">{t(ROLE_LABEL[user.role])}{user.department ? ` · ${user.department.name}` : user.area ? ` · ${f.name(user.area)}` : user.ownArea ? ` · ${user.ownArea.name}` : ''}</p>
          </div>
          <Link to="/settings" className="mt-1 flex items-center gap-2 rounded-[14px] px-2.5 py-2 hover:bg-fg/8"><Settings size={16} aria-hidden />{t('Profile and settings')}</Link>
          <Link to="/" className="flex items-center gap-2 rounded-[14px] px-2.5 py-2 hover:bg-fg/8"><Home size={16} aria-hidden />{t('Public home page')}</Link>
          <button type="button" onClick={signOut} className="flex w-full items-center gap-2 rounded-[14px] px-2.5 py-2 text-start hover:bg-fg/8"><LogOut size={16} aria-hidden />{t('Sign out')}</button>
        </div>
      )}
    </div>
  );
}

const NavItem = ({ i, collapsed, dense, onClick }: { i: Item; collapsed?: boolean; dense?: boolean; onClick?: () => void }) => {
  const { t } = useI18n();
  return (
    <NavLink to={i.to} end={i.end} onClick={onClick} aria-label={collapsed ? t(i.label) : undefined} className={({ isActive }) => cx('group relative flex items-center gap-3', dense ? 'h-8.5' : 'h-9.5', 'mx-3 rounded-[14px] px-3 text-sm font-medium transition-[box-shadow,color]', isActive ? 'bg-raised font-semibold text-accent neu-in-sm' : 'text-muted hover:text-fg hover:neu-sm')}>
      <i.icon size={18} strokeWidth={1.9} className="shrink-0" aria-hidden />
      <span className={cx('whitespace-nowrap transition-opacity duration-200', collapsed && 'pointer-events-none opacity-0')} aria-hidden={collapsed}>{t(i.label)}</span>
      {collapsed && <span role="tooltip" className="pointer-events-none absolute start-full z-50 ms-2 rounded-[10px] bg-mark px-3 py-1.5 text-sm whitespace-nowrap text-on-mark opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">{t(i.label)}</span>}
    </NavLink>
  );
};

/** The links, with a small heading where a new group starts. */
function NavList({ items, collapsed, onClick }: { items: Item[]; collapsed?: boolean; onClick?: () => void }) {
  const { t } = useI18n();
  const dense = items.length > 10;
  return <>{items.map((i) => <Fragment key={i.to}>{i.group && (collapsed ? <span className="mx-5 my-1.5 h-px bg-line" aria-hidden /> : <p className={cx('px-5.5 text-xs text-muted', dense ? 'pt-3 pb-1' : 'pt-4.5 pb-1.5')}>{t(i.group)}</p>)}<NavItem i={i} collapsed={collapsed} dense={dense} onClick={onClick} /></Fragment>)}</>;
}
/** The menu that slides in on phones. It keeps keyboard focus inside and gives it back on close. */
function Drawer({ items, onClose }: { items: Item[]; onClose: () => void }) {
  const { t } = useI18n();
  const ref = useRef<HTMLDivElement>(null);
  useLeaveGhost(ref);
  useEffect(() => {
    const el = ref.current!;
    const before = document.activeElement as HTMLElement | null;
    el.querySelector<HTMLElement>('[data-close]')?.focus();
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key !== 'Tab') return;
      const all = [...el.querySelectorAll<HTMLElement>('a[href],button:not([tabindex="-1"])')];
      const edge = e.shiftKey ? all[0] : all[all.length - 1];
      if (document.activeElement === edge) { e.preventDefault(); (e.shiftKey ? all[all.length - 1] : all[0]).focus(); }
    };
    document.addEventListener('keydown', key);
    return () => { document.removeEventListener('keydown', key); before?.focus?.(); };
  }, [onClose]);
  return (
    <div ref={ref} role="dialog" aria-modal="true" aria-label={t('Menu')} className="fixed inset-0 z-50">
      <button type="button" tabIndex={-1} aria-hidden onClick={onClose} className="anim-fade absolute inset-0 bg-black/60" />
      <div className="anim-sheet absolute inset-y-0 end-0 flex w-72 max-w-[85vw] flex-col overflow-y-auto rounded-s-[28px] bg-canvas pb-4 shadow-float">
        <div className="mb-3 flex items-center justify-between border-b border-line py-3 ps-6 pe-3"><Logo /><button type="button" data-close className={iconBtn} aria-label={t('Close menu')} onClick={onClose}><X size={20} /></button></div>
        <nav aria-label={t('Main')} className="grid grid-cols-[minmax(0,1fr)]"><NavList items={items} onClick={onClose} /></nav>
      </div>
    </div>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const { user } = useSession();
  const { t } = useI18n();
  const { mobile, mode, setMode } = useSidebar();
  const [drawer, setDrawer] = useState(false);
  const closeDrawer = useCallback(() => setDrawer(false), []);
  const { pathname } = useLocation();
  useEffect(() => setDrawer(false), [pathname]);
  if (!user) return null;
  const items = NAV[user.role];
  const main = items.filter((i) => i.main);
  const citizen = user.role === 'CITIZEN';
  const collapsed = mode === 'collapsed';
  const hidden = mode === 'hidden';
  const full = pathname === '/explore';

  const skip = <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:start-4 focus:top-4 focus:z-[70] focus:bg-mark focus:px-4 focus:py-2 focus:text-on-mark">{t('Skip to content')}</a>;

  // One tree for every screen size: rotating a phone must never remount the page and lose a half-written report.
  return (
    <div className="flex min-h-screen">
      {skip}
      {!mobile && <aside aria-label={t('Sidebar')} aria-hidden={hidden} inert={hidden} className={cx('sticky top-0 z-40 h-screen shrink-0 bg-canvas transition-[width] duration-[240ms] ease-[var(--ease-calm)]', hidden ? 'w-0 overflow-hidden' : collapsed ? 'w-[4.25rem] shadow-[0_0_20px_var(--neu-d)]' : 'w-60 shadow-[0_0_20px_var(--neu-d)]')}>
        <div className={cx('flex h-full flex-col', collapsed ? 'w-[4.25rem]' : 'w-60 overflow-hidden')}>
          <Link to={homeFor(user.role)} className={cx('flex h-16 shrink-0 items-center', collapsed ? 'justify-center' : 'px-5')}>{collapsed ? <><LogoMark /><span className="sr-only">{t('Hamara Shehr')}</span></> : <Logo />}</Link>
          {citizen && (collapsed ? <Link to="/report" aria-label={t('Report an Issue')} className="mx-3 mb-3 grid h-10 shrink-0 place-items-center rounded-[14px] bg-mark text-on-mark neu-sm hover:bg-mark-hover"><Plus size={19} aria-hidden /></Link> : <Link to="/report" className="mx-3 mb-4 flex h-11 shrink-0 items-center justify-between rounded-[14px] bg-mark px-4 text-sm font-semibold text-on-mark neu-sm transition-colors hover:bg-mark-hover">{t('Report an Issue')}<Plus size={18} aria-hidden /></Link>)}
          <nav aria-label={t('Main')} className="grid min-h-0 shrink grid-cols-[minmax(0,1fr)] content-start gap-1 [scrollbar-color:#3b4f50_transparent] [scrollbar-width:thin] [@media(max-height:820px)]:overflow-x-hidden [@media(max-height:820px)]:overflow-y-auto"><NavList items={items} collapsed={collapsed} /></nav>
          <div className={cx('mt-auto flex gap-1 border-t border-line px-3 py-2', collapsed && 'flex-col items-center')}>
            <button type="button" onClick={() => setMode(collapsed ? 'expanded' : 'collapsed')} title={collapsed ? t('Expand sidebar') : t('Collapse sidebar')} aria-label={collapsed ? t('Expand sidebar') : t('Collapse sidebar')} className={cx(iconBtn, 'text-muted')}>{collapsed ? <PanelLeft size={18} className="rtl:-scale-x-100" /> : <PanelLeftClose size={18} className="rtl:-scale-x-100" />}</button>
            <button type="button" onClick={() => setMode('hidden')} title={t('Hide sidebar')} aria-label={t('Hide sidebar')} className={cx(iconBtn, 'text-muted')}><PanelTopClose size={18} /></button>
          </div>
        </div>
      </aside>}
      <div key="content" className="min-w-0 flex-1">
        {mobile ? (
          <>
        <header className="sticky top-0 z-40 flex h-14 items-center gap-1 bg-canvas px-3 shadow-[0_5px_16px_var(--neu-d)]">
          <Link to={homeFor(user.role)} className="me-auto flex"><Logo /></Link>
          <LangToggle /><ThemeToggle />
          <Bell_ /><Account />
          <button type="button" className={iconBtn} aria-label={t('Open menu')} aria-expanded={drawer} onClick={() => setDrawer(true)}><Menu size={20} /></button>
        </header>
        {drawer && <Drawer items={items} onClose={closeDrawer} />}
          </>
        ) : hidden ? (
          <div className="pointer-events-none sticky top-0 z-40 px-4 pt-3">
            <header className="anim-drop pointer-events-auto mx-auto flex h-12 w-fit max-w-full items-center gap-1.5 rounded-[20px] bg-canvas px-2 shadow-float">
              <button type="button" onClick={() => setMode('expanded')} title={t('Show sidebar')} aria-label={t('Show sidebar')} className={iconBtn}><PanelLeft size={19} className="rtl:-scale-x-100" /></button>
              <span className="mx-1 h-6 w-px bg-line" aria-hidden />
              <nav aria-label={t('Main')} className="flex items-center gap-0.5 overflow-x-auto [scrollbar-width:none]">
                {items.map((i) => (
                  <NavLink key={i.to} to={i.to} end={i.end} title={t(i.label)} className={({ isActive }) => cx('flex h-9 items-center gap-2 rounded-[10px] px-2.5 text-sm font-medium whitespace-nowrap', isActive ? 'bg-raised font-semibold text-accent neu-in-sm' : 'text-muted hover:text-fg')}>
                    <i.icon size={18} strokeWidth={1.9} aria-hidden /><span className={i.main ? 'hidden lg:inline' : 'sr-only'}>{t(i.label)}</span>
                  </NavLink>
                ))}
              </nav>
              <span className="mx-1 h-6 w-px bg-line" aria-hidden />
              {citizen && <LinkButton to="/report" size="sm" icon={Plus}>{t('Report')}</LinkButton>}
              <LangToggle /><ThemeToggle /><Bell_ /><Account />
            </header>
          </div>
        ) : (
          <header className="sticky top-0 z-30 flex h-14 items-center justify-end gap-2.5 bg-canvas px-5 shadow-[0_5px_16px_var(--neu-d)] lg:px-6">
            <p className="me-auto text-sm text-muted">{user.role === 'OFFICER' ? `${user.department?.name} department` : user.role === 'ADMIN' ? 'Administration' : t('Report. Verify. Resolve.')}</p>
            <LangToggle /><ThemeToggle /><Bell_ /><Account />
          </header>
        )}
        <main key="main" id="main" className={full ? '' : mobile ? 'px-3.5 pt-5 pb-24' : cx('mx-auto px-5 pt-6 pb-12 lg:px-6', hidden ? 'max-w-[88rem]' : 'max-w-[86rem]')}>{children}</main>
        {mobile && (
        <nav aria-label={t('Quick navigation')} className={cx('fixed inset-x-0 bottom-0 z-40 grid rounded-t-[24px] bg-canvas px-2 pt-1.5 pb-[max(0.375rem,env(safe-area-inset-bottom))] gap-1.5 shadow-[0_-6px_18px_var(--neu-d)]', 'grid-cols-4')}>
          {(citizen ? [main[0], main[1], { to: '/report', label: 'Report', icon: Plus }, main[2]] : main.slice(0, 4)).map((i) => (
            <NavLink key={i.to} to={i.to} end={'end' in i ? i.end : undefined} className={({ isActive }) => cx('grid h-13 place-content-center justify-items-center gap-0.5 rounded-[20px] text-[0.6875rem] font-semibold', isActive ? 'bg-raised text-accent neu-in-sm' : i.to === '/report' ? 'bg-mark text-on-mark neu-sm' : 'text-muted')}>
              <i.icon size={20} strokeWidth={1.9} aria-hidden />
              <span className="leading-tight">{t(i.label)}</span>
            </NavLink>
          ))}
        </nav>
        )}
      </div>
    </div>
  );
}
