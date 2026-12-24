import { SiteNav, PageHead } from "@/components/SiteChrome";
import { Reveal, CountUp } from "@/components/Motion";
import { stats } from "@/lib/server/service";
import { CheckCircle2, RotateCcw, Building2, Inbox, BadgeCheck, Percent, Clock, ShieldCheck } from "lucide-react";
import { Snow } from "@/components/Scene";
import { HeroRing } from "@/components/HeroRing";
export const metadata = { title: "Departments" };
export const dynamic = "force-dynamic";
type Weekly = { received: number[]; confirmed: number[] };
/** Five weeks, oldest first: bars for complaints filed (soft) and repairs confirmed (lime). Drawn on the server, no script. */
function Trend({ w, name }: { w: Weekly; name: string }) {
  const max = Math.max(1, ...w.received, ...w.confirmed), H = 56, G = 52;
  const bar = (v: number) => Math.max(v ? 4 : 2, Math.round((v / max) * H));
  return (<figure className="dep-trend">
    <svg viewBox={`0 0 ${G * 5} ${H + 2}`} preserveAspectRatio="none" role="img" aria-label={`${name}: complaints filed per week ${w.received.join(", ")}; repairs confirmed per week ${w.confirmed.join(", ")}; oldest week first`}>
      {w.received.map((v, i) => { const hh = bar(v), hc = bar(w.confirmed[i]); return (<g key={i} style={{ ["--k" as string]: i }}>
        <rect className="r" x={i * G + 8} y={H + 1 - hh} width="16" height={hh} rx="4" />
        <rect className="c" x={i * G + 27} y={H + 1 - hc} width="16" height={hc} rx="4" />
      </g>); })}
    </svg>
    <figcaption><span>5 weeks ago</span><span>This week</span></figcaption>
  </figure>);
}
const nice = (n: string) => n;
export default function Page() {
  const st = stats(), rows = st.departments;
  const meaning = [
    [Inbox, "Received", "Every complaint filed with the department that is visible on Fixly."],
    [CheckCircle2, "Confirmed", "Only repairs the reporter said yes to. Nothing else counts as fixed."],
    [Percent, "Confirmed share", "Confirmed repairs divided by complaints received. It is the bar and percentage on each card."],
    [Clock, "Avg. days", "Average days from filing to the reporter's confirmation, for confirmed repairs only. Shows n/a until there is one."],
    [RotateCcw, "Came back", "Complaints that were reopened, or filed again after a fix. A high number means repairs did not last."],
    [ShieldCheck, "Closed by admin", `If the reporter does not answer within ${st.rules.answerHours} hours, an admin reviews it. Those are counted separately and never as confirmed.`],
  ] as const;
  const ranked = rows.map((r) => ({ ...r, rate: r.received ? Math.round((r.confirmed / r.received) * 100) : 0 })).sort((x, y) => y.rate - x.rate);
  const got = rows.reduce((a, r) => a + r.received, 0), fixed = rows.reduce((a, r) => a + r.confirmed, 0);
  return (<div className="hiw dep"><SiteNav dark /><Snow front />
    <section className="ph2 dep-hero" aria-label="Page title"><HeroRing className="dep-ring" zoom={1.2} /><div className="wrap dep-top"><h1>How departments <em>are doing.</em></h1><p>Complaints received, repairs the reporter confirmed, average days to fix and how many came back.</p></div>
      <div className="wrap dep-row">
        <dl className="dep-nums">
          <div><span className="dep-ic"><Building2 size={20} aria-hidden="true" /></span><dd><CountUp to={rows.length} /></dd><dt>Departments</dt></div>
          <div><span className="dep-ic"><Inbox size={20} aria-hidden="true" /></span><dd><CountUp to={got} /></dd><dt>Complaints received</dt></div>
          <div className="hot"><span className="dep-ic"><BadgeCheck size={20} aria-hidden="true" /></span><dd><CountUp to={fixed} /></dd><dt>Confirmed fixed <span>· {got ? Math.round((fixed / got) * 100) : 0}%</span></dt></div>
        </dl>
      <div className="dep-board" role="group" aria-label="Share of complaints confirmed fixed, by department"><h2>Confirmed fixed, by department</h2>
        <ol>{ranked.map((r, i) => <li key={r.name} style={{ ["--i" as string]: i, ["--w" as string]: `${r.rate}%` }}><span className="dep-rk">{i + 1}</span><span className="dep-nm">{nice(r.name)}</span><span className="dep-bar"><i /></span><b>{r.rate}%</b></li>)}</ol>
        <p>Share of received complaints the reporter confirmed as fixed.</p></div>
    </div></section>
    <main id="main" className="wrap pg dep-main">
      <h2 className="dep-h dep-h-top">Department by department</h2>
      <p className="dep-sub">Complaints filed and repairs confirmed in each of the last five weeks.</p>
      <ul className="dep-cards">
        {rows.map((r, i) => { const rate = r.received ? Math.round((r.confirmed / r.received) * 100) : 0; return (
          <Reveal as="li" key={r.name} delay={(i % 3) * 0.07}><article className="dep-c">
            <header><h2>{nice(r.name)}</h2><span className="dep-pct"><b>{rate}%</b> confirmed</span></header>
            <div className="dep-meter" role="img" aria-label={`${rate}% of received complaints confirmed fixed`}><i style={{ width: `${rate}%` }} /></div>
            <dl>
              <div><dt>Received</dt><dd>{r.received}</dd></div>
              <div><dt>Confirmed</dt><dd>{r.confirmed}</dd></div>
              <div><dt>Avg. days</dt><dd>{r.avgDays ?? "n/a"}</dd></div>
              <div><dt>Came back</dt><dd>{r.cameBack}</dd></div>
            </dl>
            <div className="dep-tr"><div className="dep-tr-h"><span>Week by week</span><span className="dep-lg"><i className="r" />Filed<i className="c" />Confirmed</span></div><Trend w={r.weekly} name={nice(r.name)} /></div>
          </article></Reveal>); })}
      </ul>
      <h2 className="dep-h">What each number means</h2>
      <p className="dep-sub">How every figure on this page is counted.</p>
      <ul className="dep-mean">
        {meaning.map(([Icon, h, p], i) => (
          <Reveal as="li" key={h} delay={(i % 3) * 0.06}><div className="dep-m"><span><Icon size={22} aria-hidden="true" /></span><div><h3>{h}</h3><p>{p}</p></div></div></Reveal>
        ))}
      </ul>
      <p className="dep-foot">Weekly bars count complaints by the week they were filed, and confirmed repairs by the week the reporter confirmed them. All figures update from the live complaint records.</p>
    </main></div>);
}
