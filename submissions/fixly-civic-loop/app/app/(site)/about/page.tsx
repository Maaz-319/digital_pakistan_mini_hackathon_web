import { ReportLink } from "@/components/ReportLink";
import Link from "next/link";
import { SiteNav } from "@/components/SiteChrome";
import { Reveal } from "@/components/Motion";
import { Snow } from "@/components/Scene";
import { HeroRing } from "@/components/HeroRing";
import { ShieldCheck, EyeOff, UserCheck, Tag, Landmark, MapPin, Flag, ArrowDown } from "lucide-react";
export const metadata = { title: "About Fixly" };
const promises = [
  [UserCheck, "Only the reporter confirms", "A complaint is confirmed only by its reporter."],
  [EyeOff, "Your name stays private", "Your name is visible to you and an admin, never to departments or other citizens."],
  [ShieldCheck, "No surprise posts", "Nothing is posted publicly without an admin approving it."],
  [Tag, "Sample data says so", "Sample data is always labelled as sample data."],
] as const;
export default function Page() {
  return (<div className="hiw aboutpg"><SiteNav dark /><Snow front />
    <section className="ph2 ab-hero" aria-label="Page title"><div className="wrap ab-top">
      <div className="ab-copy"><h1>Independent, and <em>on your side.</em></h1>
        <p>Fixly is a civic complaint platform for Pakistan, starting in Lahore. It is not a government service.</p>
        <div className="ab-cta"><ReportLink className="btn primary">Report an issue</ReportLink><Link href="/how-it-works" className="btn ghost">How it works</Link></div></div>
      <div className="ab-badge" aria-label="Fixly at a glance">
        <div className="ab-ring"><HeroRing className="ab-ring3d" sharp /></div>
        <ul>
          <li><span><Landmark size={20} aria-hidden="true" /></span><div><b>Independent platform</b><small>A civic complaint platform</small></div></li>
          <li><span><Flag size={20} aria-hidden="true" /></span><div><b>Not a government service</b><small>Departments join when onboarded</small></div></li>
          <li><span><MapPin size={20} aria-hidden="true" /></span><div><b>Starting in Lahore</b><small>Built for Pakistan, city by city</small></div></li>
        </ul>
      </div>
    </div></section>
    <main id="main" className="wrap pg ab-main">
      <Reveal><section className="ab-why">
        <div className="ab-why-copy"><h2>Why it exists</h2>
          <p>Most complaint systems measure how fast a ticket is closed. Fixly measures <b>whether the street was fixed</b>, and the only person who can say so is <b>the one who reported it</b>.</p></div>
        <div className="ab-vs" aria-hidden="true">
          <div className="old"><span>Most systems</span><b>How fast a ticket is closed</b></div>
          <div className="mid"><ArrowDown size={18} /></div>
          <div className="new"><span>Fixly</span><b>Whether the street was fixed</b><em>Only the reporter can say so</em></div>
        </div>
      </section></Reveal>
      <h2 className="ab-h">What we promise</h2>
      <ul className="ab-prom">{promises.map(([Icon, h, p], i) => (
        <Reveal as="li" key={h} delay={(i % 2) * 0.07}><div className="ab-p"><span><Icon size={22} aria-hidden="true" /></span><div><h3>{h}</h3><p>{p}</p></div></div></Reveal>))}
      </ul>
      <Reveal><section className="ab-status"><div><h2>Status</h2><p>This is an early build. Departments shown are sample entries until they have joined.</p></div>
        <ReportLink className="btn primary">Report an issue</ReportLink></section></Reveal>
    </main></div>);
}
