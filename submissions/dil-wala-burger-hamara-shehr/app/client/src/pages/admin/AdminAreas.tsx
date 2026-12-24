import { MapPinned, Plus } from 'lucide-react';
import { useState } from 'react';
import { cityByKey, CITIES } from '../../../../shared/cities.ts';
import { SortButton } from '../../components/ComplaintTable.tsx';
import { Pick, SearchBox } from '../../components/ListFilters.tsx';
import PointMap from '../../components/PointMap.tsx';
import { Async, BandLabel, Button, Empty, Field, Modal, Notice, PageHead, Pager, useToast } from '../../components/ui.tsx';
import { ApiError, api, useApi, type AreaHealth } from '../../lib/api.ts';
import { useFormat } from '../../lib/i18n.tsx';
import { useSession } from '../../lib/session.tsx';

type Form = { id?: number; name: string; nameUr: string; lat: number; lng: number; radiusM: string; population: string; populationSource: string };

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
      toast('Area saved. Reports were matched to the new boundary.');
      setForm(null);
      q.reload();
      reloadMeta();
    } catch (e) { setErr(e as ApiError); } finally { setBusy(false); }
  };
  const e = err?.fields ?? {};
  const set = (p: Partial<Form>) => setForm((x) => ({ ...x!, ...p }));
  return (
    <>
      <PageHead title="City and area boundaries" action={<Button icon={Plus} onClick={() => { setErr(null); setForm({ name: '', nameUr: '', lat: 31.515, lng: 74.315, radiusM: '1500', population: '', populationSource: '' }); }}>Add area</Button>}>Boundaries decide which area a report counts towards. They are circles in this prototype.</PageHead>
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
