import { CONFIRMATION_WINDOW_DAYS, MAX_FILES, MIN_ACTIVE_USERS, POINTS, PRIORITIES, PRIORITY_LABEL, SLA_HOURS, VERIFICATIONS_NEEDED } from '../../../../shared/rules.ts';
import { Async, Bento, BentoLoading, PageHead, StatTile, Tile, TileHead } from '../../components/ui.tsx';
import { useApi } from '../../lib/api.ts';
import { useFormat } from '../../lib/i18n.tsx';

interface Data { demoMode: boolean; geocoder: string | null; secureCookies: boolean; node: string; uptimeS: number; databaseBytes: number; uploads: number; records: { complaints: number; demoComplaints: number; ledgerEntries: number; users: number; demoUsers: number; areas: number } }
const size = (b: number) => (b > 1e6 ? `${(b / 1e6).toFixed(1)} MB` : `${Math.round(b / 1e3)} KB`);
const span = (s: number) => (s > 172_800 ? `${Math.floor(s / 86_400)} days` : s > 7200 ? `${Math.floor(s / 3600)} hours` : `${Math.max(1, Math.round(s / 60))} min`);
const hours = (h: number) => (h < 48 ? `${h} hours` : `${h / 24} days`);

const List = ({ rows }: { rows: [string, React.ReactNode][] }) => <dl className="divide-y divide-line">{rows.map(([k, v]) => <div key={k} className="flex items-baseline justify-between gap-6 py-2 text-sm"><dt className="text-muted">{k}</dt><dd className="text-end font-semibold">{v}</dd></div>)}</dl>;

export default function AdminSystem() {
  const f = useFormat();
  const q = useApi<Data>('/admin/system');
  return (
    <>
      <PageHead title="System">The rules and settings this installation is running with. This page is read-only: rules live in the source code and settings in the server environment, so they cannot be changed quietly from a browser.</PageHead>
      <Async q={q} loading={<BentoLoading />}>
        {(d) => (
          <Bento>
            <StatTile at="12 6 4" tone="pine" className="pin-corner" label="Reports stored" value={d.records.complaints} note={`${d.records.demoComplaints} are demonstration records`} />
            <StatTile at="12 6 4" label="Accounts" value={d.records.users} note={`${d.records.demoUsers} are demonstration accounts`} />
            <StatTile at="6 6 2" tone="corn" label="Entries in the public record" value={d.records.ledgerEntries} />
            <StatTile at="6 6 2" label="Mapped areas" value={d.records.areas} />
            <Tile at="12 6 4">
              <TileHead title="Repair deadlines" sub="Counted from the moment a report is verified or accepted" />
              <List rows={PRIORITIES.map((p) => [PRIORITY_LABEL[p], hours(SLA_HOURS[p])])} />
            </Tile>
            <Tile at="12 6 4">
              <TileHead title="Community rules" />
              <List rows={[['Confirmations needed to verify', VERIFICATIONS_NEEDED], ['Days to check a repair', CONFIRMATION_WINDOW_DAYS], ['Active people needed for a health score', MIN_ACTIVE_USERS], ['Points for a verified report', POINTS.REPORT_VERIFIED], ['Points for a helpful confirmation', POINTS.HELPED_VERIFY], ['Photos in one report', `Up to ${MAX_FILES}`]]} />
            </Tile>
            <Tile at="12 12 4">
              <TileHead title="Server" />
              <div className="divide-y divide-line">
                <List rows={[['Demonstration mode', d.demoMode ? 'On' : 'Off'], ['Address lookup', d.geocoder ?? 'Off'], ['Secure cookies', d.secureCookies ? 'On' : 'Off, for local use only']]} />
                <List rows={[['Database size', size(d.databaseBytes)], ['Photos stored', f.n(d.uploads)], ['Running for', `${span(d.uptimeS)}, on Node ${d.node.replace('v', '')}`]]} />
              </div>
            </Tile>
          </Bento>
        )}
      </Async>
    </>
  );
}
