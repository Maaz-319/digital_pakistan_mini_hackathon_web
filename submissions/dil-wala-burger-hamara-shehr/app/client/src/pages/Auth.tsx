import { useState, type FormEvent } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { CityPhoto } from '../components/CityPhoto.tsx';
import { Button, Field, Notice, cx } from '../components/ui.tsx';
import { ApiError, post, type User } from '../lib/api.ts';
import { useI18n } from '../lib/i18n.tsx';
import { homeFor, useSession } from '../lib/session.tsx';
import { needsTutorial } from '../lib/tour.ts';
import { AreaPicker, homeBody, type Home } from '../components/AreaPicker.tsx';

const DEMO = [
  ['Ayesha Nadeem', 'Citizen', 'Reports problems', 'citizen@demo.example'], ['Bilal Ahmed', 'Citizen', 'Confirms reports', 'citizen2@demo.example'],
  ['Sana Aslam', 'Citizen', 'Confirms reports', 'citizen3@demo.example'], ['Hamza Raza', 'Citizen', 'Confirms reports', 'citizen4@demo.example'],
  ['Naveed Aslam', 'Officer', 'Sanitation department', 'officer@demo.example'], ['Imtiaz Hussain', 'Officer', 'Lighting department', 'officer.lighting@demo.example'],
  ['Farhan Qureshi', 'Administrator', 'Reviews disputes', 'admin@demo.example'],
];
/** Public demo password, also printed in the README. It protects nothing real. */
const DEMO_PASSWORD = 'HamaraDemo2026';

export default function Auth({ mode }: { mode: 'login' | 'register' }) {
  const { t } = useI18n();
  const { user, ready, setUser, meta } = useSession();
  const nav = useNavigate();
  const from = (useLocation().state as { from?: string } | null)?.from;
  const [v, setV] = useState({ name: '', email: '', password: '' });
  const [home, setHome] = useState<Home>({ areaId: '', own: null });
  const [err, setErr] = useState<ApiError | null>(null);
  const [busy, setBusy] = useState('');
  const login = mode === 'login';
  const set = (k: keyof typeof v) => (e: { target: { value: string } }) => setV({ ...v, [k]: e.target.value });

  const send = async (path: string, body: unknown, key: string) => {
    setBusy(key);
    setErr(null);
    try {
      const { user } = await post<{ user: User }>(path, body);
      setUser(user);
      if (needsTutorial(user)) nav('/tutorial', { replace: true, state: { from } });
      else nav(from ?? homeFor(user.role), { replace: true });
    } catch (e) {
      setErr(e as ApiError);
      setBusy('');
    }
  };
  if (ready && user && !busy) return <Navigate to={from ?? homeFor(user.role)} replace />;
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (login) send('/auth/login', { email: v.email, password: v.password }, 'form');
    else send('/auth/register', { name: v.name, email: v.email, password: v.password, ...(home.areaId || home.own ? homeBody(home) : {}) }, 'form');
  };
  const fields = err?.fields ?? {};
  const demo = login && meta?.demoMode && meta.samples;
  const adminOnly = login && meta?.demoMode && !meta.samples;
  const photo = login ? 'karachi-mazar' : 'islamabad-faisal';
  return (
    <div className="container-page">
    <div className={cx('grid items-stretch gap-6', demo ? 'md:grid-cols-2 lg:grid-cols-[1fr_1.1fr_1fr]' : 'mx-auto max-w-5xl md:grid-cols-2')}>
      <div className={cx('tile pin-corner min-h-52 overflow-hidden', demo && 'max-lg:order-last md:max-lg:col-span-2 md:max-lg:min-h-64')}>
        <CityPhoto id={photo} eager className="absolute! inset-0" />
      </div>
      <div className="tile justify-center p-5 sm:p-7">
        <h1 className="headline">{login ? t('Sign in') : t('Create your account')}</h1>
        <p className="mt-1.5 text-sm text-muted">{login ? t('Continue to your workspace.') : t('Report problems and confirm the ones you see near you.')}</p>
        <form onSubmit={submit} noValidate className="mt-5 grid gap-3.5">
          {err && !Object.keys(fields).length && <Notice tone="danger" title={t(err.message)} />}
          {!login && <Field label={t('Full name')} error={fields.name}>{(p) => <input {...p} autoComplete="name" value={v.name} onChange={set('name')} />}</Field>}
          <Field label={t('Email')} error={fields.email}>{(p) => <input {...p} type="email" dir="ltr" autoComplete="email" value={v.email} onChange={set('email')} />}</Field>
          <Field label={t('Password')} error={fields.password} hint={login ? undefined : t('At least 8 characters, with a letter and a number.')}>{(p) => <input {...p} type="password" dir="ltr" autoComplete={login ? 'current-password' : 'new-password'} value={v.password} onChange={set('password')} />}</Field>
          {!login && <AreaPicker value={home} onChange={setHome} errors={fields} />}
          <Button type="submit" size="lg" busy={busy === 'form'} className="mt-1">{login ? t('Sign in') : t('Create account')}</Button>
        </form>
        {adminOnly && (
          <div className="mt-4 border-t border-line pt-4">
            <Button size="lg" variant="secondary" className="w-full" busy={busy === 'admin'} disabled={Boolean(busy)} onClick={() => send('/auth/login', { email: 'admin@demo.example', password: DEMO_PASSWORD }, 'admin')}>{t('Sign in as the administrator')}</Button>
            <p className="mt-2 text-xs text-muted">{t('This is the only account on a new site. Citizens create their own, and the administrator adds officers.')}</p>
          </div>
        )}
        {!login && <p className="mt-3 text-xs text-muted">{t('Prototype note: we check that each account is separate, but we do not verify phone numbers yet.')}</p>}
        <p className="mt-4 text-sm text-muted">
          {login ? t('New here?') : t('Already have an account?')}{' '}
          <Link to={login ? '/register' : '/login'} state={{ from }} className="link">{login ? t('Create an account') : t('Sign in')}</Link>
        </p>
      </div>
      {demo && (
        <aside className="tile overflow-hidden">
          <div className="p-4 sm:p-5"><h2 className="feature">{t('Try it with a demo account')}</h2>
          <p className="mt-1 text-[0.8125rem] text-muted">{t('One tap signs you in. Everything you do uses the real system.')}</p></div>
          <div className="flex flex-1 flex-col">
            {DEMO.map(([name, role, what, email]) => (
              <button key={email} type="button" disabled={Boolean(busy)} onClick={() => send('/auth/login', { email, password: DEMO_PASSWORD }, email)} className="group flex min-h-13 flex-1 items-center justify-between gap-3 border-t border-line px-4 py-2 text-start transition-colors hover:bg-hover disabled:opacity-60 sm:px-5">
                <span><span className="block text-sm leading-snug font-semibold">{name}</span><span className="text-xs text-muted">{t(role)} · {t(what)}</span></span>
                <span className="text-[0.8125rem] font-semibold underline underline-offset-4">{busy === email ? t('Signing in…') : t('Sign in')}</span>
              </button>
            ))}
          </div>
          <p className="border-t border-line px-4 py-3.5 text-xs text-muted sm:px-5">{t('A report needs three confirmations, so three neighbours are listed.')} {t('More officer and citizen accounts are listed in the README.')}</p>
        </aside>
      )}
    </div>
    </div>
  );
}
