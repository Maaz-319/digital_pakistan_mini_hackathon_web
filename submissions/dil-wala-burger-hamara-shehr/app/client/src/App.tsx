import { Component, Suspense, lazy, useEffect, type ReactNode } from 'react';
import { Navigate, Outlet, Route, Routes, useLocation } from 'react-router-dom';
import type { Role } from '../../shared/rules.ts';
import { AppShell } from './components/AppShell.tsx';
import { PublicLayout } from './components/PublicLayout.tsx';
import { Button, LoadingRows, useToast } from './components/ui.tsx';
import { useI18n } from './lib/i18n.tsx';
import { flush } from './lib/outbox.ts';
import { homeFor, useSession } from './lib/session.tsx';
import Landing from './pages/Landing.tsx';

/** Pages load on demand, and the likely next ones are fetched quietly while the browser is idle. */
const load = {
  Explore: () => import('./pages/Explore.tsx'), ComplaintPage: () => import('./pages/ComplaintPage.tsx'), Impact: () => import('./pages/Impact.tsx'), Cities: () => import('./pages/Cities.tsx'), CityPage: () => import('./pages/CityPage.tsx'),
  Report: () => import('./pages/Report.tsx'), Dashboard: () => import('./pages/citizen/Dashboard.tsx'), MyReports: () => import('./pages/citizen/MyReports.tsx'),
  OfficerHome: () => import('./pages/officer/OfficerHome.tsx'), OfficerQueue: () => import('./pages/officer/OfficerQueue.tsx'),
  AdminHome: () => import('./pages/admin/AdminHome.tsx'), AdminComplaints: () => import('./pages/admin/AdminComplaints.tsx'), AdminReview: () => import('./pages/admin/AdminReview.tsx'),
};
const LIKELY: Record<Role | 'VISITOR', (keyof typeof load)[]> = {
  VISITOR: ['Explore', 'Cities', 'Impact'], CITIZEN: ['Dashboard', 'Explore', 'Report', 'MyReports', 'ComplaintPage'],
  OFFICER: ['OfficerHome', 'OfficerQueue', 'ComplaintPage', 'Explore'], ADMIN: ['AdminHome', 'AdminComplaints', 'AdminReview', 'ComplaintPage'],
};
const Explore = lazy(load.Explore);
const ComplaintPage = lazy(load.ComplaintPage);
const Impact = lazy(load.Impact);
const Cities = lazy(load.Cities);
const CityPage = lazy(load.CityPage);
const Report = lazy(load.Report);
const Dashboard = lazy(load.Dashboard);
const MyReports = lazy(load.MyReports);
const OfficerHome = lazy(load.OfficerHome);
const OfficerQueue = lazy(load.OfficerQueue);
const AdminHome = lazy(load.AdminHome);
const AdminComplaints = lazy(load.AdminComplaints);
const AdminReview = lazy(load.AdminReview);
const Awareness = lazy(() => import('./pages/Awareness.tsx'));
const Auth = lazy(() => import('./pages/Auth.tsx'));
const Tutorial = lazy(() => import('./pages/Tutorial.tsx'));
const Settings = lazy(() => import('./pages/Settings.tsx'));
const Contributions = lazy(() => import('./pages/citizen/Contributions.tsx'));
const Notifications = lazy(() => import('./pages/Notifications.tsx'));
const AdminUsers = lazy(() => import('./pages/admin/AdminUsers.tsx'));
const AdminDepartments = lazy(() => import('./pages/admin/AdminDepartments.tsx'));
const AdminCategories = lazy(() => import('./pages/admin/AdminDepartments.tsx').then((m) => ({ default: m.AdminCategories })));
const AdminAreas = lazy(() => import('./pages/admin/AdminAreas.tsx'));
const AdminAudit = lazy(() => import('./pages/admin/AdminAudit.tsx'));
const AdminSystem = lazy(() => import('./pages/admin/AdminSystem.tsx'));
const NotFound = lazy(() => import('./pages/NotFound.tsx'));

const Waiting = () => <div className="container-page py-28"><LoadingRows rows={5} /></div>;

class PageBoundary extends Component<{ children: ReactNode; label: string; button: string }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div className="container-page grid min-h-[60vh] place-content-center justify-items-center gap-4 text-center">
        <p className="text-lg font-semibold">{this.props.label}</p>
        <Button onClick={() => location.reload()}>{this.props.button}</Button>
      </div>
    );
  }
}

function Page() {
  const { pathname } = useLocation();
  const { t } = useI18n();
  return (
    <PageBoundary key={pathname} label={t('This page could not be loaded.')} button={t('Reload')}>
      <Suspense fallback={<Waiting />}>
        <div className="anim-page"><Outlet /></div>
      </Suspense>
    </PageBoundary>
  );
}
/** Signed-in people keep their workspace navigation on shared pages. Visitors get the public one. Never both. */
function SharedLayout() {
  const { user, ready } = useSession();
  if (!ready) return <Waiting />;
  return user ? <AppShell><Page /></AppShell> : <PublicLayout><Page /></PublicLayout>;
}
function Private({ role }: { role?: Role }) {
  const { user, ready } = useSession();
  const loc = useLocation();
  if (!ready) return <Waiting />;
  if (!user) return <Navigate to="/login" replace state={{ from: loc.pathname + loc.search }} />;
  if (role && user.role !== role) return <Navigate to={homeFor(user.role)} replace />;
  return <AppShell><Page /></AppShell>;
}

/** Sends reports that were saved while offline as soon as there is a connection. */
function OutboxSender() {
  const { user, refreshUnread } = useSession();
  const { t } = useI18n();
  const toast = useToast();
  const id = user?.role === 'CITIZEN' ? user.id : null;
  useEffect(() => {
    if (!id || !('indexedDB' in window)) return;
    const go = () =>
      flush(id).then(({ sent, refused }) => {
        for (const r of sent) toast(t('Your saved report was sent. Tracking ID: {ref}', { ref: r }));
        for (const m of refused) toast(t('A saved report could not be accepted: {why}', { why: t(m) }), 'danger');
        if (sent.length) {
          refreshUnread();
          window.dispatchEvent(new Event('hs-sent'));
        }
      }).catch(() => {});
    go();
    window.addEventListener('online', go);
    return () => window.removeEventListener('online', go);
  }, [id, t, toast, refreshUnread]);
  return null;
}

export function App() {
  const { pathname, hash } = useLocation();
  const { user, ready } = useSession();
  const { forceEnglish } = useI18n();
  useEffect(() => {
    if (!hash) window.scrollTo(0, 0);
    else setTimeout(() => document.getElementById(hash.slice(1))?.scrollIntoView(), 60);
  }, [pathname, hash]);
  const role = ready ? (user?.role ?? 'VISITOR') : null;
  useEffect(() => {
    if (!role || (navigator as { connection?: { saveData?: boolean } }).connection?.saveData) return;
    const h = setTimeout(() => LIKELY[role].forEach((k) => load[k]().catch(() => {})), 2500);
    return () => clearTimeout(h);
  }, [role]);
  useEffect(() => forceEnglish(Boolean(user && user.role !== 'CITIZEN')), [user, forceEnglish]);
  return (
    <>
      <OutboxSender />
      <Routes>
        <Route element={<PublicLayout><Page /></PublicLayout>}>
          <Route index element={<Landing />} />
          <Route path="login" element={<Auth mode="login" />} />
          <Route path="register" element={<Auth mode="register" />} />
        </Route>
        <Route element={<SharedLayout />}>
          <Route path="explore" element={<Explore />} />
          <Route path="complaints/:ref" element={<ComplaintPage />} />
          <Route path="cities" element={<Cities />} />
          <Route path="cities/:slug" element={<CityPage />} />
          <Route path="impact" element={<Impact />} />
          <Route path="awareness" element={<Awareness />} />
          <Route path="awareness/:slug" element={<Awareness />} />
          <Route path="*" element={<NotFound />} />
        </Route>
        <Route element={<Private />}>
          <Route path="notifications" element={<Notifications />} />
          <Route path="settings" element={<Settings />} />
          <Route path="tutorial" element={<Tutorial />} />
        </Route>
        <Route element={<Private role="CITIZEN" />}>
          <Route path="dashboard" element={<Dashboard />} />
          <Route path="report" element={<Report />} />
          <Route path="my-reports" element={<MyReports />} />
          <Route path="contributions" element={<Contributions />} />
        </Route>
        <Route path="officer" element={<Private role="OFFICER" />}>
          <Route index element={<OfficerHome />} />
          <Route path="complaints" element={<OfficerQueue />} />
        </Route>
        <Route path="admin" element={<Private role="ADMIN" />}>
          <Route index element={<AdminHome />} />
          <Route path="review" element={<Navigate to="/admin/disputes" replace />} />
          <Route path="disputes" element={<AdminReview kind="disputes" />} />
          <Route path="flags" element={<AdminReview kind="flags" />} />
          <Route path="duplicates" element={<AdminReview kind="duplicates" />} />
          <Route path="complaints" element={<AdminComplaints />} />
          <Route path="users" element={<AdminUsers />} />
          <Route path="officers" element={<AdminUsers officers />} />
          <Route path="departments" element={<AdminDepartments />} />
          <Route path="categories" element={<AdminCategories />} />
          <Route path="areas" element={<AdminAreas />} />
          <Route path="audit" element={<AdminAudit />} />
          <Route path="system" element={<AdminSystem />} />
        </Route>
      </Routes>
    </>
  );
}
