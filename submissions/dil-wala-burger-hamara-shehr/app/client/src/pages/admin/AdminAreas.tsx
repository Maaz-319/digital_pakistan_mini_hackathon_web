import { Plus } from 'lucide-react';
import { useState } from 'react';
import PointMap from '../../components/PointMap.tsx';
import { Async, BandLabel, Button, Field, Modal, Notice, PageHead, useToast } from '../../components/ui.tsx';
import { ApiError, api, useApi, type AreaHealth } from '../../lib/api.ts';
import { useFormat } from '../../lib/i18n.tsx';
import { useSession } from '../../lib/session.tsx';

type Form = { id?: number; name: string; nameUr: string; lat: number; lng: number; radiusM: string; population: string; populationSource: string };

export default function AdminAreas() {
  const f = useFormat();
  const toast = useToast();
  const { reloadMeta } = useSession();
  const q = useApi<{ items: AreaHealth[] }>('/admin/areas');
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
      <PageHead title="Areas" action={<Button icon={Plus} onClick={() => { setErr(null); setForm({ name: '', nameUr: '', lat: 31.515, lng: 74.315, radiusM: '1500', population: '', populationSource: '' }); }}>Add area</Button>}>Boundaries decide which area a report counts towards. They are circles in this prototype.</PageHead>
      <Async q={q}>
        {(d) => (
          <div className="panel relative overflow-x-auto"><table className="w-full min-w-[46rem] text-sm">
            <thead><tr className="text-muted [&_th]:px-3 [&_th]:py-3 [&_th]:text-start [&_th]:font-medium [&_th]:first:ps-5"><th>Area</th><th>Radius</th><th>Residents used</th><th>Reports</th><th>Active users</th><th>Civic Health</th><th><span className="sr-only">Actions</span></th></tr></thead>
            <tbody>{d.items.map((a) => (
              <tr key={a.id} className="border-t border-line [&_td]:px-3 [&_td]:py-3 [&_td]:first:ps-5">
                <td><p className="font-semibold">{a.name}</p><p lang="ur" className="text-muted">{a.nameUr}</p></td><td className="tnum whitespace-nowrap">{f.n(a.radiusM)} m</td><td className="max-w-56"><p className="tnum">{a.population ? f.n(a.population) : 'Not set'}</p><p className="text-xs text-muted">{a.populationSource}</p></td><td className="tnum">{a.total}</td><td className="tnum">{a.health.activeUsers}</td>
                <td>{a.health.state === 'OK' ? <span className="flex items-center gap-3"><span className="tnum text-lg font-semibold">{a.health.score}</span><BandLabel band={a.health.band} /></span> : <span className="text-muted">Insufficient Data</span>}</td>
                <td className="text-end"><Button size="sm" variant="secondary" onClick={() => { setErr(null); setForm({ id: a.id, name: a.name, nameUr: a.nameUr ?? '', lat: a.lat, lng: a.lng, radiusM: String(a.radiusM), population: a.population ? String(a.population) : '', populationSource: a.populationSource }); }}>Edit</Button></td>
              </tr>
            ))}</tbody>
          </table></div>
        )}
      </Async>
      {form && (
        <Modal wide title={form.id ? `Edit ${form.name}` : 'Add an area'} onClose={() => setForm(null)} footer={<><Button variant="ghost" onClick={() => setForm(null)}>Cancel</Button><Button busy={busy} onClick={save}>Save area</Button></>}>
          {err && !Object.keys(e).length && <div className="mb-4"><Notice tone="danger" title={err.message} /></div>}
          <PointMap lat={form.lat} lng={form.lng} radius={Math.min(20000, Math.max(200, Number(form.radiusM) || 200))} onMove={(lat, lng) => set({ lat, lng })} className="h-60 w-full rounded-xl border border-line" label="Area boundary" />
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
