"use client";
import { Reveal, Bar, CountUp } from "./Motion";
import { Snow } from "./Scene";
import { HeroRing } from "./HeroRing";
import { Droplets, Trash2, Construction, Zap, Wind, Flame, Wifi, Tag, MapPin, Gauge, BarChart3, TrendingUp, TrendingDown, Minus } from "lucide-react";

const CAT_ICON: Record<string, typeof Tag> = { "Water & sewerage": Droplets, Garbage: Trash2, Roads: Construction, Electricity: Zap, "Smog & burning": Wind, Gas: Flame, Internet: Wifi };
const SEV: [keyof LiveStats["severity"], string][] = [["Low", "#5FD3A0"], ["Medium", "#6FA8FF"], ["High", "#F2B84B"], ["Urgent", "#FF7A6B"]];
import { useLiveStats, type LiveStats } from "@/lib/useLiveStats";

const fmt = (iso: string) => new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "Asia/Karachi" });

const hm = (iso: string) => new Date(iso).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Karachi" });

const trend = (n: number, prev: number) => { const d = n - prev; return d > 0 ? { Icon: TrendingUp, text: `${d} more than last week` } : d < 0 ? { Icon: TrendingDown, text: `${-d} fewer than last week` } : { Icon: Minus, text: "same as last week" }; };

/** City page body. Every number comes from the database, first on the server and then from /api/stats every hour. */
export function CityLive({ initial }: { initial: LiveStats }) {
  const { data: s, live } = useLiveStats(initial);
  const max = Math.max(1, ...s.categories.map((c) => c[1]));
  const T = s.totals; const top = s.hotspots[0]; const sevTotal = Object.values(s.severity).reduce((x, y) => x + y, 0);
  const tr = top ? trend(top.n, top.prev ?? 0) : null; const TopIcon = top?.topCategory ? (CAT_ICON[top.topCategory] ?? Tag) : Tag; const wshare = top && s.weekTotal ? Math.round((top.n / s.weekTotal) * 100) : 0;
  const daily = top?.daily ?? [];
  const pct = T.registered ? Math.round((T.confirmed / T.registered) * 100) : 0;
  const C = 2 * Math.PI * 54;
  return (<div className="city">
    <Snow front />
    <section className="ph2 city-hero" aria-label="Page title"><div className="wrap city-hero-in">
      <div className="city-hero-txt">
        <h1>What Lahore <em>is reporting.</em></h1>
        <p>Counts by category, the busiest areas this week and how severe the open problems are.</p>
        <span className="livepill" data-live={live}>{live ? `Updated ${hm(s.asOf)}, refreshes hourly` : "Offline: showing the last numbers"}</span>
      </div>
      <div className="city-panel" aria-label="Lahore right now">
        <div className="city-donut"><div className="city-ring"><svg viewBox="0 0 128 128" width="150" height="150" role="img" aria-label={`${pct}% confirmed fixed`}><circle cx="64" cy="64" r="54" fill="none" stroke="rgba(255,255,255,.12)" strokeWidth="12" /><circle cx="64" cy="64" r="54" fill="none" stroke="var(--lime-400)" strokeWidth="12" strokeLinecap="round" strokeDasharray={`${(pct / 100) * C} ${C}`} transform="rotate(-90 64 64)" /></svg><span className="city-ring-logo" aria-hidden="true"><HeroRing className="city-ring3d" sharp zoom={1.25} /></span></div><div><b className="d">{pct}%</b><span>confirmed fixed ({T.confirmed} of {T.registered})</span></div></div>
        <div className="city-mini"><div><b className="d"><CountUp to={T.registered} /></b><span>registered</span></div><div><b className="d"><CountUp to={T.inProgress} /></b><span>in progress</span></div><div><b className="d"><CountUp to={T.waiting} /></b><span>waiting</span></div><div><b className="d"><CountUp to={T.closedByAdmin} /></b><span>closed by admin</span></div></div>
        {top && tr ? <div className="city-top"><div className="city-top-row"><span className="city-top-l"><MapPin size={15} aria-hidden="true" />Hotspot this week</span><em>{top.n} new</em></div><b className="d">{top.name}</b><p><tr.Icon size={15} aria-hidden="true" />{tr.text}{top.topCategory ? <> · mostly {top.topCategory}</> : null}</p></div> : null}
      </div>
    </div></section>
    <main id="main" className="wrap pg">
    <div className="city-grid">
      <Reveal className="city-col"><section className="cc"><header><span className="cc-ico"><BarChart3 size={20} aria-hidden="true" /></span><div><h2 className="d">By category</h2><p>{T.registered} complaints, all time</p></div></header>
        {s.categories.length === 0 ? <p>No complaints yet.</p> : <ul className="cc-cats">{s.categories.map(([n, v]) => { const Icon = CAT_ICON[n] ?? Tag; const share = T.registered ? Math.round((v / T.registered) * 100) : 0; return <li key={n}><span className="cc-cat-ico"><Icon size={18} aria-hidden="true" /></span><div className="cc-cat-main"><div className="cc-cat-top"><span>{n}</span><b>{v}</b></div><Bar pct={(v / max) * 100} /></div><em>{share}%</em></li>; })}</ul>}
      </section></Reveal>
      <Reveal delay={0.1} className="city-col"><section className="cc"><header><span className="cc-ico"><Gauge size={20} aria-hidden="true" /></span><div><h2 className="d">Severity of open issues</h2><p>{sevTotal} still open</p></div></header>
        <div className="cc-stack" role="img" aria-label={SEV.map(([k]) => `${k} ${s.severity[k]}`).join(", ")}>{SEV.map(([k, c]) => s.severity[k] > 0 ? <i key={k} style={{ flex: s.severity[k], background: c }} /> : null)}</div>
        <ul className="cc-sev">{SEV.map(([k, c]) => <li key={k}><i style={{ background: c }} /><div><b className="d"><CountUp to={s.severity[k]} /></b><span>{k}</span></div><em>{sevTotal ? Math.round((s.severity[k] / sevTotal) * 100) : 0}%</em></li>)}</ul>
      </section></Reveal>
    </div>
    <Reveal><section className="cc cc-hot"><header><span className="cc-ico"><MapPin size={20} aria-hidden="true" /></span><div><h2 className="d">Hotspots this week</h2><p>{fmt(s.since)} to {fmt(s.asOf)}. The window moves forward on its own, so this list changes as new complaints come in.</p></div></header>
      {s.hotspots.length === 0 || !top ? <p>No complaints in the last 7 days.</p> : <div className="cc-hot-body"><div className="cc-hot-top"><MapPin className="cc-hot-pin" size={64} aria-hidden="true" /><span>Busiest area</span><b className="d">{top.name}</b><em><CountUp to={top.n} /> new complaints, {wshare}% of this week</em>
          <div className="cc-spark" role="img" aria-label={`Complaints per day, oldest to newest: ${daily.join(", ")}`}>{daily.map((v, i) => <i key={i} style={{ height: `${Math.max(8, (v / Math.max(1, ...daily)) * 100)}%` }} data-n={v} />)}</div><small>Last 7 days, one bar per day</small>
          <ul className="cc-hot-facts">{tr ? <li><tr.Icon size={15} aria-hidden="true" />{tr.text}</li> : null}{top.topCategory ? <li><TopIcon size={15} aria-hidden="true" />Mostly {top.topCategory}</li> : null}</ul></div>
        <ol className="cc-hot-list">{s.hotspots.map((h, i) => <li key={h.name}><span className="cc-rank">{i + 1}</span><div><div className="cc-cat-top"><span>{h.name}</span><b>{h.n}</b></div><Bar pct={(h.n / top.n) * 100} /></div></li>)}</ol></div>}
    </section></Reveal>
    </main></div>);
}
