import { MapPinned, Plus } from 'lucide-react';
import { useState } from 'react';
import { cityByKey, CITIES } from '../../../../shared/cities.ts';
import { SortButton } from '../../components/ComplaintTable.tsx';
import { Pick, SearchBox } from '../../components/ListFilters.tsx';
import PointMap from '../../components/PointMap.tsx';
import { Async, BandLabel, Button, Empty, Field, Modal, Notice, PageHead, Pager, useToast } from '../../components/ui.tsx';
import { ApiError, api, post, useApi, type AreaHealth } from '../../lib/api.ts';
import { useFormat } from '../../lib/i18n.tsx';
import { useSession } from '../../lib/session.tsx';

type Form = { id?: number; requestId?: number; name: string; nameUr: string; lat: number; lng: number; radiusM: string; population: string; populationSource: string };

interface Request { id: number; name: string; lat: number; lng: number; createdAt: number; person: string; city: string | null; inside: { id: number; name: string } | null; reports: number }

const SORT = {
  name: ['Area', (a: AreaHealth) => a.name], radius: ['Radius', (a: AreaHealth) => a.radiusM], residents: ['Residents used', (a: AreaHealth) => a.population ?? 0],
  reports: ['Reports', (a: AreaHealth) => a.total], users: ['Active users', (a: AreaHealth) => a.health.activeUsers], health: ['Civic Health', (a: AreaHealth) => (a.health.state === 'OK' ? a.health.score : -1)],
} as const;
const SIZE = 12;

export default function AdminAreas() {
  const f = useFormat();
  const toast = useToast();
  const { reloadMeta } = useSession();
  const q = useApi<{ items: AreaHealth[] }>('/admin/areas');
  const asked = useApi<{ items: Request[] }>('/admin/area-requests', 60_000);
  const [answer, setAnswer] = useState<{ r: Request; areaId: string; note: string } | null>(null);
  const [text, setText] = useState('');
  const [city, setCity] = useState('');
  const [page, setPage] = useState(1);
  const [sort, setSort] = useState<{ key: keyof typeof SORT; down: boolean }>({ key: 'name', down: false });
  const [form, setForm] = useState<Form | null>(null);
  const [err, setErr] = useState<ApiError | null>(null);
  const [busy, setBusy] = useState(false);
  const save = async () => {
    const { id, ...b } = form!;
    setBusy(true);
    setErr(null);
    try {
      await api(`/admin/areas${id ? `/${id}` : ''}`, { method: id ? 'PUT' : 'POST', body: { ...b, population: b.population ? Number(b.population) : null } });
      toast(b.requestId ? 'Area added. The citizen was told, and reports were matched to it.' : 'Area saved. Reports were matched to the new boundary.');
      setForm(null);
      asked.reload();
      q.reload();
      reloadMeta();
    } catch (e) { setErr(e as ApiError); } finally { setBusy(false); }
  };
  const reply = async () => {
    setBusy(true);
    setErr(null);
    try {
      await post(`/admin/area-requests/${answer!.r.id}`, { areaId: answer!.areaId ? Number(answer!.areaId) : null, note: answer!.note });
      toast('Answer sent to the citizen.');
      setAnswer(null);
      asked.reload();
      q.reload();
    } catch (e) { setErr(e as ApiError); } finally { setBusy(false); }
  };
  const e = err?.fields ?? {};
  const set = (p: Partial<Form>) => setForm((x) => ({ ...x!, ...p }));
  return (
    <>
      <PageHead title="City and area boundaries" action={<Button icon={Plus} onClick={() => { setErr(null); setForm({ name: '', nameUr: '', lat: 31.515, lng: 74.315, radiusM: '1500', population: '', populationSource: '' }); }}>Add area</Button>}>Boundaries decide which area a report counts towards. They are circles in this prototype.</PageHead>
      {asked.data && asked.data.items.length > 0 && (
        <section className="tile mb-4 overflow-hidden" aria-label="Areas citizens asked for">
          <div className="px-4 py-3.5 sm:px-5"><h2 className="feature">Areas citizens asked for</h2><p className="mt-0.5 text-[0.8125rem] text-muted">They could not find their area in the list when they chose a home area. The pin is rounded to about 100 metres.</p></div>
          <ul>{asked.data.items.map((r) => (
            <li key={r.id} className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 border-t border-line px-4 py-3 sm:px-5">
              <div className="min-w-0"><p dir="auto" className="font-semibold">{r.name}</p><p className="text-sm text-muted">{cityByKey(r.city)?.name ?? 'Outside the 12 cities'} · asked by {r.person}, {f.ago(r.createdAt)}{r.reports > 0 && ` · ${r.reports} ${r.reports === 1 ? 'report' : 'reports'} nearby`}{r.inside && ` · inside ${r.inside.name}`}</p></div>
              <div className="flex flex-wrap gap-2">
                <Button size="sm" onClick={() => { setErr(null); setForm({ requestId: r.id, name: r.name, nameUr: '', lat: r.lat, lng: r.lng, radiusM: '1500', population: '', populationSource: '' }); }}>Add to the list</Button>
                <Button size="sm" variant="secondary" onClick={() => { setErr(null); setAnswer({ r, areaId: r.inside ? String(r.inside.id) : '', note: '' }); }}>Do not add</Button>
              </div>
            </li>
          ))}</ul>
        </section>
      )}
      <Async q={q}>
        {(d) => {
          const value = SORT[sort.key][1];
          const rows = d.items.filter((a) => (!city || a.city === city) && `${a.name} ${a.nameUr ?? ''}`.toLowerCase().includes(text.toLowerCase()))
            .sort((a, b) => { const [x, y] = [value(a), value(b)]; return (typeof x === 'string' ? x.localeCompare(String(y)) : x - Number(y)) * (sort.down ? -1 : 1); });
          return (
          <section className="panel overflow-hidden">
            <div className="flex flex-wrap gap-2 px-4 py-3"><SearchBox value={text} onChange={(v) => { setText(v); setPage(1); }} label="Search areas" /><Pick label="City" all="All cities" value={city} onChange={(v) => { setCity(v); setPage(1); }} options={CITIES.map((c) => [c.key, c.name])} /></div>
            {!rows.length && <Empty icon={MapPinned} title="No areas match">{city && !text ? 'This city has no mapped areas yet. Its reports still count towards the city.' : 'Try fewer filters.'}</Empty>}
            {rows.length > 0 && <div className="relative overflow-x-auto"><table className="grid-table lg:min-w-[46rem]">
            <thead><tr>{(Object.keys(SORT) as (keyof typeof SORT)[]).map((k) => <th key={k} scope="col" className={['name', 'health'].includes(k) ? undefined : 'max-lg:hidden'} aria-sort={sort.key === k ? (sort.down ? 'descending' : 'ascending') : 'none'}><SortButton on={sort.key === k} down={sort.down} onClick={() => setSort({ key: k, down: sort.key === k ? !sort.down : k !== 'name' })}>{SORT[k][0]}</SortButton></th>)}<th><span className="sr-only">Actions</span></th></tr></thead>
            <tbody>{rows.slice((page - 1) * SIZE, page * SIZE).map((a) => (
              <tr key={a.id}>
                <td><p className="font-semibold">{a.name}</p><p className="text-muted">{cityByKey(a.city)?.name ?? 'Outside the 12 cities'}</p></td><td className="tnum whitespace-nowrap max-lg:hidden">{f.n(a.radiusM)} m</td><td className="max-w-56 max-lg:hidden"><p className="tnum">{a.population ? f.n(a.population) : 'Not set'}</p><p className="text-xs text-muted" title={a.populationSource}>{/placeholder/i.test(a.populationSource) ? 'Demo placeholder' : a.populationSource}</p></td><td className="tnum max-lg:hidden">{a.total}</td><td className="tnum max-lg:hidden">{a.health.activeUsers}</td>
                <td>{a.health.state === 'OK' ? <span className="flex items-center gap-3 max-sm:flex-col max-sm:items-start max-sm:gap-0"><span className="tnum w-7 text-base font-semibold">{a.health.score}</span><BandLabel band={a.health.band} /></span> : <span className="text-muted">Insufficient Data</span>}</td>
                <td className="text-end"><Button size="sm" variant="secondary" onClick={() => { setErr(null); setForm({ id: a.id, name: a.name, nameUr: a.nameUr ?? '', lat: a.lat, lng: a.lng, radiusM: String(a.radiusM), population: a.population ? String(a.population) : '', populationSource: a.populationSource }); }}>Edit</Button></td>
              </tr>
            ))}</tbody>
          </table></div>}
          <Pager page={page} pageSize={SIZE} total={rows.length} onPage={setPage} />
          </section>
          );
        }}
      </Async>
      {answer && (
        <Modal title={`Answer without adding ${answer.r.name}`} onClose={() => setAnswer(null)} footer={<><Button variant="ghost" onClick={() => setAnswer(null)}>Cancel</Button><Button busy={busy} onClick={reply}>Send answer</Button></>}>
          {err && !Object.keys(e).length && <div className="mb-4"><Notice tone="danger" title={err.message} /></div>}
          <PointMap lat={answer.r.lat} lng={answer.r.lng} zoom={13} className="mb-4 h-48 w-full" label="Place the citizen marked" />
          <div className="grid gap-4">
            <Field label="Use a listed area instead" optional error={e.areaId} hint="It becomes this citizen’s home area.">{(x) => <select {...x} value={answer.areaId} onChange={(ev) => setAnswer({ ...answer, areaId: ev.target.value })}><option value="">None of them</option>{(q.data?.items ?? []).map((a) => <option key={a.id} value={a.id}>{a.name}{a.city ? `, ${cityByKey(a.city)?.name}` : ''}</option>)}</select>}</Field>
            {!answer.areaId && <Field label="Reason" error={e.note} hint="The citizen will read this.">{(x) => <textarea {...x} rows={3} maxLength={300} value={answer.note} onChange={(ev) => setAnswer({ ...answer, note: ev.target.value })} />}</Field>}
          </div>
        </Modal>
      )}
      {form && (
        <Modal wide title={form.id ? `Edit ${form.name}` : 'Add an area'} onClose={() => setForm(null)} footer={<><Button variant="ghost" onClick={() => setForm(null)}>Cancel</Button><Button busy={busy} onClick={save}>Save area</Button></>}>
          {err && !Object.keys(e).length && <div className="mb-4"><Notice tone="danger" title={err.message} /></div>}
          <PointMap lat={form.lat} lng={form.lng} radius={Math.min(20000, Math.max(200, Number(form.radiusM) || 200))} onMove={(lat, lng) => set({ lat, lng })} className="h-60 w-full" label="Area boundary" />
          <p className="mt-1.5 mb-4 text-sm text-muted">Tap the map to move the centre.</p>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Name" error={e.name}>{(x) => <input {...x} value={form.name} onChange={(ev) => set({ name: ev.target.value })} />}</Field>
            <Field label="Name in Urdu" optional error={e.nameUr}>{(x) => <input {...x} dir="rtl" lang="ur" value={form.nameUr} onChange={(ev) => set({ nameUr: ev.target.value })} />}</Field>
            <Field label="Radius in metres" error={e.radiusM}>{(x) => <input {...x} type="number" value={form.radiusM} onChange={(ev) => set({ radiusM: ev.target.value })} />}</Field>
            <Field label="Residents" optional error={e.population} hint="Without a figure, no score is shown.">{(x) => <input {...x} type="number" value={form.population} onChange={(ev) => set({ population: ev.target.value })} />}</Field>
            <div className="sm:col-span-2"><Field label="Source of the resident figure" optional={!form.population} error={e.populationSource}>{(x) => <input {...x} value={form.populationSource} onChange={(ev) => set({ populationSource: ev.target.value })} />}</Field></div>
          </div>
        </Modal>
      )}
    </>
  );
}
