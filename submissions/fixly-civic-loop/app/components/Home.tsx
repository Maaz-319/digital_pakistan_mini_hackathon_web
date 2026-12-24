"use client";
import { ReportLink } from "./ReportLink";
import { AccountLink } from "./AccountLink";
import { useLiveStats, type LiveStats } from "@/lib/useLiveStats";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { motion, useScroll, useTransform, useMotionValueEvent, useReducedMotion } from "motion/react";
import { ThumbsUp, ThumbsDown, FileText, BadgeCheck, ShieldCheck, Wrench, Clock, X, Check } from "lucide-react";
import { useLang } from "@/lib/i18n";
import { Ring } from "./Ring";
import { Ring3D } from "./Ring3D";
import { Reveal, CountUp, Bar } from "./Motion";
import { SiteNav } from "./SiteChrome";
import { Snow } from "./Scene";
import { Phone, AreaScreen, ReportScreen, MineScreen } from "./Phones";

function Hero() {
  const { t } = useLang();
  const progress = useRef(0);
  const [done, setDone] = useState(false);
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) { progress.current = 4; setDone(true); return; }
    const a = setTimeout(() => (progress.current = 3), 500), b = setTimeout(() => { progress.current = 4; setDone(true); }, 3000);
    return () => { clearTimeout(a); clearTimeout(b); };
  }, []);
  return (
    <section className="hero2" aria-label="Introduction">
      <Ring3D progress={progress} className="hero2-canvas" />
      <div className="wrap hero2-in">
        <h1>
          <><span className="ln"><span>Not fixed</span></span><span className="ln"><span>until <em>you</em></span></span><span className="ln"><span>say so.</span></span></>
        </h1>
        <p className="hero2-sub">{t.sub}</p>
        <div className="hero2-cta"><ReportLink className="btn lime">{t.report}</ReportLink><AccountLink className="btn line">{t.near}</AccountLink></div>
        <div className={`hero2-confirm ${done ? "on" : ""}`} role="status"><Ring step={4} size={34} tone="lime" animate={false} label="" text="✓" /><span><b>{t.confirmed}</b> {t.byRep}</span></div>
      </div>
    </section>
  );
}

function LoopStory() {
  const { t } = useLang();
  const ref = useRef<HTMLDivElement>(null);
  const progress = useRef(0);
  const [active, setActive] = useState(0);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end end"] });
  useMotionValueEvent(scrollYProgress, "change", (v) => { const p = Math.min(4, Math.max(0, v * 4.6)); progress.current = p; setActive(Math.min(3, Math.floor(v * 4.2))); });
  const steps = [[t.st1, t.st1p, "Monday, 9:12", "Submitted"], [t.st2, t.st2p, "Monday, 11:40", "Processing"], [t.st3, t.st3p, "Wednesday", "Marked solved"], [t.st4, t.st4p, "Thursday", "Confirmed by Ayesha"]];
  return (
    <section className="story2" ref={ref} id="story" aria-label="The loop">
      <div className="story2-stick">
        <div className="wrap story2-grid">
          <div>
            <h2 className="h2">{t.storyH}</h2>
            <ol className="story2-list">
              {steps.map(([h, p, when, st], i) => (
                <li key={h} className={i === active ? "on" : i < active ? "past" : ""} aria-current={i === active}><span className="when2">{when} · {st}</span><h3>{h}</h3><p>{p}</p></li>))}
            </ol>
            <p className="muted2">{t.example}</p>
          </div>
          <div className="story2-vis"><Ring3D progress={progress} interactive={false} className="story2-canvas" />
            <div className="story2-count" aria-hidden="true"><b>{active + 1}</b>/4</div></div>
        </div>
      </div>
    </section>
  );
}

function Decide() {
  const [s, setS] = useState<"wait" | "yes" | "no">("wait");
  return (
    <section className="decide wrap sec2" aria-labelledby="dec-h">
      <div className="decide-copy">
        <h2 className="h2" id="dec-h">Try the last step.</h2>
        <p className="lead2">The department says the street light is fixed. Only the person who reported it can say if that is true.</p>
      </div>
      <div className="decide-card">
        <Ring step={s === "yes" ? 4 : s === "no" ? 1 : 3} size={150} stroke={16} tone={s === "no" ? "alert" : "lime"} key={s} label={s === "yes" ? "Confirmed, 4 of 4" : s === "no" ? "Reopened, 1 of 4" : "Waiting for you, 3 of 4"} />
        <div aria-live="polite" className="decide-text">
          {s === "wait" && <><h3>Is the street light really fixed?</h3><p>LESCO marked it solved with a photo and a note.</p></>}
          {s === "yes" && <><h3>Loop closed.</h3><p>Counted as confirmed by the reporter. Nobody else can do that for you.</p></>}
          {s === "no" && <><h3>Back with the department.</h3><p>It reopens with its whole history, and the reopen is counted.</p></>}
        </div>
        <div className="decide-btn">
          {s === "wait" ? <><button className="btn lime" onClick={() => setS("yes")}><ThumbsUp size={18} /> Yes, fixed</button><button className="btn line" onClick={() => setS("no")}><ThumbsDown size={18} /> Still broken</button></>
            : <button className="btn line" onClick={() => setS("wait")}>Try again</button>}
        </div>
      </div>
    </section>
  );
}

function PhoneStrip() {
  const { t } = useLang();
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const ry = useTransform(scrollYProgress, [0.1, 0.5, 0.9], [28, 0, -28]);
  const y1 = useTransform(scrollYProgress, [0, 1], [90, -90]), y2 = useTransform(scrollYProgress, [0, 1], [30, -30]), y3 = useTransform(scrollYProgress, [0, 1], [120, -60]);
  const ryN = useTransform(ry, (v) => -v);
  const items = [[t.p1, t.p1p, <AreaScreen key="a" />, "Fixly area screen"], [t.p2, t.p2p, <ReportScreen key="b" />, "Fixly report screen"], [t.p3, t.p3p, <MineScreen key="c" />, "Fixly my complaints screen"]] as const;
  const ys = [y1, y2, y3];
  return (
    <section className="phones2" ref={ref}>
      <div className="wrap"><h2 className="h2 inv">{t.phoneH}</h2><p className="phones2-lead">Report, follow and confirm, each on one screen you can use with a thumb.</p>
        <div className="phones2-row">
          {items.map(([h, p, scr, label], i) => (
            <motion.figure key={h} style={reduce ? undefined : { y: ys[i], rotateY: i === 0 ? ry : i === 2 ? ryN : 0 }} className="phones2-fig">
              <Phone w={292} label={label}>{scr}</Phone><figcaption><b>{h}</b>{p}</figcaption>
            </motion.figure>))}
        </div>
      </div>
    </section>
  );
}

export type HomeStats = LiveStats;
export function Home({ data: initial }: { data: HomeStats }) {
  const { t } = useLang();
  const { data, live } = useLiveStats(initial);
  const bandProgress = useRef(4);
  const T = data.totals; const cats = data.categories; const top = data.hotspots[0]; const max = Math.max(1, ...cats.map((c) => c[1]));
  const stats: [string, number, string][] = [[t.s1, T.registered, "var(--ink)"], [t.s2, T.confirmed, "var(--lime-400)"], [t.s3, T.closedByAdmin, "var(--ink-2)"], [t.s4, T.inProgress, "var(--lime-200)"], [t.s5, T.waiting, "#5FA383"]];
  const R = data.rules; const rules = [[`${R.answerHours} hours`, "to answer a repair. After that, an admin looks at it."], [`${R.dailyLimit} a day`, "new complaints per person, so the feed stays honest."], ["Photos", "are optional. Add up to 3 to a report. A department needs a written note before anything can be marked solved."], ["3 strikes", "of rejections or reopens send a complaint to an admin."]];
  return (
    <>
      <SiteNav dark />
      <Snow front />
      <Hero />
      <main id="main">
        <section className="wrap totals" aria-label="Totals (sample data)">
          <Reveal><div className="tot-head"><h2 className="h2">The loop, in numbers.</h2><p>Every complaint ends in one of these places. Bars show each count as a share of everything registered.</p></div></Reveal>
          <div className="tot-grid">
            {stats.map(([l, n, c], i) => { const Icon = [FileText, BadgeCheck, ShieldCheck, Wrench, Clock][i]; const pct = T.registered ? Math.round((n / T.registered) * 100) : 0;
              return (<Reveal key={l} delay={i * 0.06}><div className="tot-card" style={{ ["--c" as string]: c }}>
                <span className="tot-ico"><Icon size={22} aria-hidden="true" /></span>
                <div className="d tot-n"><CountUp to={n} /></div>
                <span className="tot-l">{l}</span>
                <span className="tot-bar" aria-hidden="true"><i style={{ width: `${pct}%` }} /></span>
                <span className="tot-p">{pct}% of all</span>
              </div></Reveal>); })}
          </div>
        </section>
        <LoopStory />
        <Decide />
        <section className="band2"><Ring3D progress={bandProgress} interactive={false} tone="mark" className="band2-ring" /><div className="wrap band2-in">
          <Reveal><h2 className="band2-h">{t.bandH}</h2></Reveal>
          <div className="band2-cols">
            <Reveal><div className="b-card no"><h3><span className="b-ico"><X size={18} aria-hidden="true" /></span>{t.ct}</h3><ul>{[t.cta1, t.cta2, t.cta3].map((x) => <li key={x}><X size={18} aria-hidden="true" /><span>{x}</span></li>)}</ul></div></Reveal>
            <span className="b-vs" aria-hidden="true">vs</span>
            <Reveal delay={0.12}><div className="b-card yes"><h3><span className="b-ico"><Check size={18} aria-hidden="true" /></span>{t.fl}</h3><ul>{[t.fl1, t.fl2, t.fl3].map((x) => <li key={x}><Check size={18} aria-hidden="true" /><span>{x}</span></li>)}</ul></div></Reveal>
          </div>
        </div></section>
        <PhoneStrip />
        <section className="wrap sec2" id="city">
          <Reveal><h2 className="h2">{t.cityH}</h2><p className="muted2">{t.sampleNote} <span className="livepill" data-live={live}>{live ? `Updated ${new Date(data.asOf).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Karachi" })}, refreshes hourly` : "Offline: showing the last numbers"}</span></p></Reveal>
          <div className="city2">
            <Reveal><div>{cats.length === 0 ? <p className="muted2">No complaints yet. The first report will show up here.</p> : cats.map(([n, v]) => <div className="bar" key={n}><span>{n}</span><Bar pct={(v / max) * 90} /><b>{v}</b></div>)}</div></Reveal>
            <Reveal delay={0.1}><div className="hot2"><span>{t.hot}</span>{top ? <><div className="d">{top.name}</div><p>{top.n} new complaint{top.n === 1 ? "" : "s"} in the last 7 days.</p></> : <><div className="d">None yet</div><p>No complaints in the last 7 days.</p></>}<Link href="/city" className="btn primary sm">See all city data</Link></div></Reveal>
          </div>
        </section>
        <section className="wrap sec2"><Reveal><h2 className="h2">The rules, in numbers.</h2></Reveal>
          <ul className="rules2">{rules.map(([a, b], i) => <Reveal as="li" key={a} delay={i * 0.06}><b className="d">{a}</b><span>{b}</span></Reveal>)}</ul>
          <Link href="/how-it-works" className="btn primary" style={{ marginTop: 24 }}>Read how it works</Link>
        </section>
        <Reveal><section className="end2">
          <div className="end2-ring"><Ring step={4} size={120} tone="lime" stroke={14} label="Loop complete" text="" /></div>
          <h2>{t.endH1}<br />{t.endH2}</h2>
          <ReportLink className="btn lime">{t.report}</ReportLink>
        </section></Reveal>
      </main>
    </>
  );
}
