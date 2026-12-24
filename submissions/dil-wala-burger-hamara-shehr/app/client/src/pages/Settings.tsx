import { LogOut, Moon, ShieldCheck, Sun } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { CITIES } from '../../../shared/cities.ts';
import { Bento, Button, DemoTag, Field, Modal, Notice, PageHead, Segmented, Tile, TileHead, useToast } from '../components/ui.tsx';
import { ApiError, api, post, type User } from '../lib/api.ts';
import { useFormat, useI18n, type Lang } from '../lib/i18n.tsx';
import { setTheme, useTheme, type Theme } from '../lib/theme.ts';
import { useSession } from '../lib/session.tsx';

const ROLE = { CITIZEN: 'Citizen', OFFICER: 'Officer', ADMIN: 'Administrator' };

export function AreaSelect({ value, onChange, props }: { value: string; onChange: (v: string) => void; props: object }) {
  const { t } = useI18n();
  const f = useFormat();
  const { meta } = useSession();
  const rest = (meta?.areas ?? []).filter((a) => !a.city);
  return (
    <select {...props} value={value} onChange={(e) => onChange(e.target.value)}>
      <option value="">{t('Choose an area')}</option>
      {CITIES.map((c) => { const mine = (meta?.areas ?? []).filter((a) => a.city === c.key); return mine.length > 0 && <optgroup key={c.key} label={f.name(c)}>{mine.map((a) => <option key={a.id} value={a.id}>{f.name(a)}</option>)}</optgroup>; })}
      {rest.map((a) => <option key={a.id} value={a.id}>{f.name(a)}</option>)}
    </select>
  );
}

export default function Settings() {
  const theme = useTheme();
  const { t, lang, setLang, forced } = useI18n();
  const f = useFormat();
  const toast = useToast();
  const { user, setUser } = useSession();
  const [name, setName] = useState(user!.name);
  const [area, setArea] = useState(String(user!.area?.id ?? ''));
  const [pw, setPw] = useState({ current: '', next: '' });
  const [err, setErr] = useState<{ form: 'profile' | 'password'; e: ApiError } | null>(null);
  const [busy, setBusy] = useState('');
  const [ask, setAsk] = useState(false);
  const citizen = user!.role === 'CITIZEN';
  const e = (form: string) => (err?.form === form ? err.e : null);
  const run = async (form: 'profile' | 'password', fn: () => Promise<void>) => {
    setBusy(form);
    setErr(null);
    try { await fn(); } catch (x) { setErr({ form, e: x as ApiError }); } finally { setBusy(''); }
  };
  const saveProfile = (ev: FormEvent) => { ev.preventDefault(); run('profile', async () => {
    const r = await api<{ user: User }>('/auth/me', { method: 'PATCH', body: { name, ...(citizen ? { areaId: area ? Number(area) : null } : {}) } });
    setUser(r.user);
    toast(t('Profile saved.'));
  }); };
  const savePassword = (ev: FormEvent) => { ev.preventDefault(); run('password', async () => {
    await post('/auth/password', pw);
    setPw({ current: '', next: '' });
    toast(t('Password changed. Other devices were signed out.'));
  }); };
  const p = e('profile');
  const w = e('password');
  return (
    <>
      <PageHead title={t('Profile and settings')} />
      <Bento>
        <Tile at="12 12 7">
          <TileHead title={t('Profile')} sub={t('Other people see only your first name and initial.')} />
          <form onSubmit={saveProfile} noValidate className="grid gap-3.5">
            {p && !Object.keys(p.fields).length && <Notice tone="danger" title={t(p.message)} />}
            <Field label={t('Full name')} error={p?.fields.name}>{(x) => <input {...x} autoComplete="name" value={name} onChange={(ev) => setName(ev.target.value)} />}</Field>
            {citizen && <Field label={t('Home area')} optional error={p?.fields.areaId} hint={t('Used to show reports near you first.')}>{(x) => <AreaSelect props={x} value={area} onChange={setArea} />}</Field>}
            <div><Button type="submit" busy={busy === 'profile'} disabled={name.trim() === user!.name && area === String(user!.area?.id ?? '')}>{t('Save changes')}</Button></div>
          </form>
        </Tile>
        <Tile at="12 12 5" tone="pine" className="pin-corner">
          <TileHead title={t('Account')} />
          <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 text-sm [&_dd]:font-medium [&_dt]:text-muted">
            <dt>{t('Email')}</dt><dd dir="ltr" className="min-w-0 break-all rtl:text-end">{user!.email}</dd>
            <dt>{t('Role')}</dt><dd>{t(ROLE[user!.role])} {user!.isDemo && <DemoTag>{t('Demo account')}</DemoTag>}</dd>
            {user!.department && <><dt>{t('Department')}</dt><dd>{t(user!.department.name)}</dd></>}
            <dt>{t('Joined')}</dt><dd>{f.date(user!.createdAt)}</dd>
          </dl>
          <div className="mt-auto flex flex-wrap gap-x-8 gap-y-4 pt-5">
            {!forced && <div><p className="mb-1.5 text-[0.8125rem] font-semibold">{t('Language')}</p><Segmented<Lang> label={t('Language')} value={lang} onChange={setLang} items={[{ key: 'en', label: 'English' }, { key: 'ur', label: 'اردو' }]} /></div>}
            <div><p className="mb-1.5 text-[0.8125rem] font-semibold">{t('Appearance')}</p><Segmented<Theme> label={t('Appearance')} value={theme} onChange={setTheme} items={[{ key: 'light', label: t('Light'), icon: Sun }, { key: 'dark', label: t('Dark'), icon: Moon }]} /></div>
          </div>
        </Tile>
        <Tile at="12 12 7">
          <TileHead title={t('Password')} sub={t('Changing it signs you out everywhere else.')} />
          {user!.isDemo ? <Notice tone="info">{t('Demo accounts are shared, so their password cannot be changed.')}</Notice> : (
            <form onSubmit={savePassword} noValidate className="grid gap-3.5 sm:grid-cols-2">
              {w && !Object.keys(w.fields).length && <div className="sm:col-span-2"><Notice tone="danger" title={t(w.message)} /></div>}
              <Field label={t('Current password')} error={w?.fields.current}>{(x) => <input {...x} type="password" dir="ltr" autoComplete="current-password" value={pw.current} onChange={(ev) => setPw({ ...pw, current: ev.target.value })} />}</Field>
              <Field label={t('New password')} error={w?.fields.next} hint={t('At least 8 characters, with a letter and a number.')}>{(x) => <input {...x} type="password" dir="ltr" autoComplete="new-password" value={pw.next} onChange={(ev) => setPw({ ...pw, next: ev.target.value })} />}</Field>
              <div className="sm:col-span-2"><Button type="submit" variant="secondary" icon={ShieldCheck} busy={busy === 'password'} disabled={!pw.current || !pw.next}>{t('Change password')}</Button></div>
            </form>
          )}
        </Tile>
        <Tile at="12 12 5" tone="plain">
          <TileHead title={t('Sign out everywhere')} sub={t('Use this if you signed in on a shared phone or computer.')} />
          <div className="mt-auto"><Button variant="secondary" icon={LogOut} onClick={() => setAsk(true)}>{t('Sign out of all devices')}</Button></div>
        </Tile>
      </Bento>
      {ask && <Modal title={t('Sign out of all devices?')} onClose={() => setAsk(false)} footer={<><Button variant="ghost" onClick={() => setAsk(false)}>{t('Cancel')}</Button><Button variant="danger" onClick={() => post('/auth/logout-everywhere').then(() => { setAsk(false); setUser(null); }).catch((x: Error) => toast(t(x.message), 'danger'))}>{t('Sign out')}</Button></>}><p>{t('You will need to sign in again on this device too.')}</p></Modal>}
    </>
  );
}
