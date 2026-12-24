import Link from "next/link";
import { SiteNav } from "@/components/SiteChrome";
import { Reveal } from "@/components/Motion";
import { Snow } from "@/components/Scene";
import { HeroRing } from "@/components/HeroRing";
import { ContactForm } from "@/components/ContactForm";
import { CONTACT_TOPICS } from "@/lib/server/service";
import { Megaphone, ShieldCheck, CircleHelp, Lock } from "lucide-react";
export const metadata = { title: "Contact Fixly" };
const ways = [
  [Megaphone, "A street problem?", "Use Report an issue. A message here is not a complaint and is not shown to any department.", "/report", "Report an issue"],
  [ShieldCheck, "A privacy question?", "See what Fixly keeps and how to delete it, or write to us here.", "/privacy", "Read the privacy page"],
  [CircleHelp, "Looking for a quick answer?", "Who sees your name, what happens when nobody answers, and how repairs are confirmed.", "/faq", "Read the FAQ"],
  [Lock, "Who reads your message?", "Only Fixly admins. It is never posted publicly and never shown to a department.", "", ""],
] as const;
export default function Page() {
  return (<div className="hiw ctpg"><SiteNav dark /><Snow front />
    <section className="ph2 ct-hero" aria-label="Page title"><div className="wrap"><HeroRing className="ct-ring" zoom={1.2} /><h1>Get in <em>touch.</em></h1>
      <p>Questions, feedback or something not working. Send a message and add your email if you would like a reply.</p></div></section>
    <main id="main" className="wrap pg ct-main"><div className="ct-grid">
      <Reveal><ContactForm topics={CONTACT_TOPICS} /></Reveal>
      <ul className="ct-ways">{ways.map(([Icon, h, p, href, cta], i) => (
        <Reveal as="li" key={h} delay={i * 0.07}><div className="ct-way"><span><Icon size={22} aria-hidden="true" /></span><div><h3>{h}</h3><p>{p}</p>{href && <Link href={href}>{cta} →</Link>}</div></div></Reveal>))}
      </ul>
    </div></main></div>);
}
