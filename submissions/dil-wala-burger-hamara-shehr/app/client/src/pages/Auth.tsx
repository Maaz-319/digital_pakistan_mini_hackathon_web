import { useState, type FormEvent } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { Button, Field, Notice } from '../components/ui.tsx';
import { ApiError, post, type User } from '../lib/api.ts';
import { useFormat, useI18n } from '../lib/i18n.tsx';
import { homeFor, useSession } from '../lib/session.tsx';

const DEMO = [
  ['Citizen', 'Reports problems', 'citizen@demo.example'], ['Citizen 2', 'Confirms reports', 'citizen2@demo.example'],
  ['Citizen 3', 'Confirms reports', 'citizen3@demo.example'], ['Citizen 4', 'Confirms reports', 'citizen4@demo.example'],
  ['Officer', 'Sanitation department', 'officer@demo.example'], ['Admin', 'Reviews disputes', 'admin@demo.example'],
];
/** Public demo password, also printed in the README. It protects nothing real. */
const DEMO_PASSWORD = 'HamaraDemo2026';

export default function Auth({ mode }: { mode: 'login' | 'register' }) {
  const { t } = useI18n();
  const f = useFormat();
  const { user, ready, setUser, meta } = useSession();
  const nav = useNavigate();
  const from = (useLocation().state as { from?: string } | null)?.from;
  const [v, setV] = useState({ name: '', email: '', password: '', areaId: '' });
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
      nav(from ?? homeFor(user.role), { replace: true });
    } catch (e) {
      setErr(e as ApiError);
      setBusy('');
    }
  };
  if (ready && user && !busy) return <Navigate to={from ?? homeFor(user.role)} replace />;
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (login) send('/auth/login', { email: v.email, password: v.password }, 'form');
    else send('/auth/register', { name: v.name, email: v.email, password: v.password, ...(v.areaId ? { areaId: Number(v.areaId) } : {}) }, 'form');
  };
  const fields = err?.fields ?? {};
  return (
    <div className="container-page grid justify-center gap-12 lg:grid-cols-[26rem_24rem] lg:gap-20">
      <div>
        <h1 className="text-3xl">{login ? t('Sign in') : t('Create your account')}</h1>
        <p className="mt-2 text-muted">{login ? t('Continue to your workspace.') : t('Report problems and confirm the ones you see near you.')}</p>
        <form onSubmit={submit} noValidate className="mt-7 grid gap-4">
          {err && !Object.keys(fields).length && <Notice tone="danger" title={t(err.message)} />}
          {!login && <Field label={t('Full name')} error={fields.name}>{(p) => <input {...p} autoComplete="name" value={v.name} onChange={set('name')} />}</Field>}
          <Field label={t('Email')} error={fields.email}>{(p) => <input {...p} type="email" dir="ltr" autoComplete="email" value={v.email} onChange={set('email')} />}</Field>
          <Field label={t('Password')} error={fields.password} hint={login ? undefined : t('At least 8 characters, with a letter and a number.')}>{(p) => <input {...p} type="password" dir="ltr" autoComplete={login ? 'current-password' : 'new-password'} value={v.password} onChange={set('password')} />}</Field>
          {!login && (
            <Field label={t('Home area')} optional error={fields.areaId} hint={t('Used to show reports near you first.')}>
              {(p) => <select {...p} value={v.areaId} onChange={set('areaId')}><option value="">{t('Choose an area')}</option>{meta?.areas.map((a) => <option key={a.id} value={a.id}>{f.name(a)}</option>)}</select>}
            </Field>
          )}
          <Button type="submit" size="lg" busy={busy === 'form'} className="mt-1">{login ? t('Sign in') : t('Create account')}</Button>
        </form>
        {!login && <p className="mt-4 text-sm text-muted">{t('Prototype note: we check that each account is separate, but we do not verify phone numbers yet.')}</p>}
        <p className="mt-6 text-muted">
          {login ? t('New here?') : t('Already have an account?')}{' '}
          <Link to={login ? '/register' : '/login'} state={{ from }} className="link">{login ? t('Create an account') : t('Sign in')}</Link>
        </p>
      </div>
      {login && meta?.demoMode && (
        <aside className="h-fit rounded-2xl bg-cream p-6">
          <h2 className="text-lg">{t('Try it with a demo account')}</h2>
          <p className="mt-1.5 text-ink/70">{t('One tap signs you in. Everything you do uses the real system.')}</p>
          <div className="mt-5 grid gap-2">
            {DEMO.map(([name, what, email]) => (
              <button key={email} type="button" disabled={Boolean(busy)} onClick={() => send('/auth/login', { email, password: DEMO_PASSWORD }, email)} className="flex min-h-13 items-center justify-between gap-3 rounded-xl border border-gold/40 bg-surface px-4 py-2 text-start transition-colors hover:border-gold disabled:opacity-60">
                <span><span className="block font-semibold">{t(name)}</span><span className="text-sm text-muted">{t(what)}</span></span>
                <span className="text-sm font-semibold text-emerald">{busy === email ? t('Signing in…') : t('Sign in')}</span>
              </button>
            ))}
          </div>
          <p className="mt-4 text-sm text-ink/70">{t('A report needs three confirmations, so three neighbours are listed.')} {t('More officer and citizen accounts are listed in the README.')}</p>
        </aside>
      )}
    </div>
  );
}
