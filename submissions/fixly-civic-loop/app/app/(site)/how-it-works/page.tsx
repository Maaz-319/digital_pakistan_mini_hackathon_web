import { ReportLink } from "@/components/ReportLink";
import Link from "next/link";
import { SiteNav, PageHead } from "@/components/SiteChrome";
import { Ring } from "@/components/Ring";
import { Reveal } from "@/components/Motion";
import { Snow } from "@/components/Scene";
import { HeroRing } from "@/components/HeroRing";
import { X, RotateCcw, Clock } from "lucide-react";
export const metadata = { title: "How Fixly works" };
const steps = [
  ["Report", "You add a pin and a few lines in any language. Photos are optional, up to 3. AI may suggest a category and department. You can change it, and reporting works without it. You can file up to 5 a day.", "Submitted"],
  ["Support", "Neighbours upvote instead of filing the same problem again. Severity rises with upvotes and with each day open, so the worst problems rise to the top of the department's queue.", "Processing"],
  ["Prove", "A department cannot mark a complaint solved without a written note for you, and it can add a photo of the repaired spot. It can also reject or redirect, and must give a reason each time.", "Marked solved"],
  ["Confirm", "You see the proof and answer. Yes, fixed, and the loop closes. Still broken, and it reopens with its whole history. If you never answer, an admin reviews it after 72 hours and it is counted as closed by admin, never as confirmed.", "Confirmed"],
] as const;
const wrong = [
  [X, "Rejected", "A department must give a reason. You can raise it again. After the third rejection an admin reviews it, and the department has to explain in writing."],
  [RotateCcw, "Reopened", "Every reopen is counted and shown in department figures. A problem that returns after a confirmed fix is filed as a new, linked complaint marked \"Comeback\"."],
  [Clock, "Overdue", "Not solved 72 hours after filing is marked overdue. With 25 upvotes, an admin gets a draft public post. Nothing is posted without an admin approving it."],
] as const;
export default function Page() {
  return (<div className="hiw"><SiteNav dark /><Snow front />
    <div className="hiw-hero"><HeroRing />
      <PageHead title="Four steps. [[You hold the last one.]]" lead="Fixly is a loop, not a ticket. It only closes when the person who reported the problem says it is fixed.">
        <ul className="hiw-facts"><li><b>4</b> steps</li><li><b>72 h</b> to answer</li><li><b>Optional</b> photos</li></ul>
      </PageHead></div>
    <main id="main" className="wrap pg hiw-main">
      <div className="hiw-steps">
        {steps.map(([h, p, st], i) => (
          <Reveal key={h} delay={(i % 2) * 0.08}><section className="hiw-card">
            <div className="hiw-top"><Ring step={i + 1} size={88} stroke={10} label={`Step ${i + 1} of 4`} /><div><span className="hiw-step">Step {i + 1}</span><h2 className="d">{h}</h2><span className="chip grey">{st}</span></div></div>
            <p>{p}</p></section></Reveal>))}
      </div>
      <Reveal><h2 className="d hiw-h">When it goes wrong</h2></Reveal>
      <div className="hiw-wrong">
        {wrong.map(([Icon, h, p], i) => (
          <Reveal key={h} delay={i * 0.08}><section className="hiw-card small"><span className="hiw-ico"><Icon size={22} aria-hidden="true" /></span><h3>{h}</h3><p>{p}</p></section></Reveal>))}
      </div>
      <Reveal><div className="hiw-cta"><h2 className="d">Seen a broken street?</h2><ReportLink className="btn primary">Report an issue</ReportLink></div></Reveal>
    </main></div>);
}
