import { SiteNav } from "@/components/SiteChrome";
import { Reveal } from "@/components/Motion";
import { Snow } from "@/components/Scene";
import { FaqChat, FaqChips } from "@/components/FaqHero";
import { Landmark, EyeOff, Clock, BadgeCheck, Sparkles, Plus, Ban, RotateCcw, CalendarCheck, Camera, ClipboardCheck } from "lucide-react";
import { stats } from "@/lib/server/service";
export const dynamic = "force-dynamic";
export const metadata = { title: "Questions and answers" };

export default function Page() {
  const { answerHours: hrs, dailyLimit: lim } = stats().rules;
  const faq = [
    [Landmark, "Is Fixly a government service?", "No. It is an independent platform. A department is shown as participating only after it has been onboarded."],
    [EyeOff, "Who can see my name?", "You and the platform admin. Departments and other citizens cannot."],
    [Clock, "What if nobody answers?", `The delay is visible. After ${hrs} hours it is marked overdue, and with enough upvotes an admin can review a public post about it.`],
    [BadgeCheck, "What if I never confirm a repair?", "An admin reviews it. It is counted as closed by admin, never as confirmed by you."],
    [Sparkles, "Is AI deciding my complaint?", "It only suggests a category and department. You can change it, and reporting works without it."],
    [Ban, "What if a department rejects my complaint?", "It must give a reason each time, and you can raise it again. After the third rejection an admin reviews it and the department has to explain in writing."],
    [RotateCcw, "What if the repair does not last?", "Answer Still broken and the complaint reopens with its whole history. If the problem returns after a confirmed fix, it is filed as a new, linked complaint marked Comeback."],
    [CalendarCheck, "How many complaints can I file?", `Up to ${lim} a day per person, so the feed stays honest. Neighbours can upvote an existing complaint instead of filing the same problem again.`],
    [Camera, "Do I have to add photos?", "No. Photos are optional, up to three. Give a pin on the map and a few lines in any language. AI may suggest a category and department, and you can change it."],
    [ClipboardCheck, "Who can mark a complaint as solved?", "Only the department, and only with a written note for you. It can add a photo of the repaired spot. Nothing is fixed until you answer Yes, fixed."],
  ] as const;
  return (<div className="hiw faqpg"><SiteNav dark /><Snow front />
    <section className="ph2 faq-hero" aria-label="Page title"><div className="wrap faq-top">
      <div className="faq-copy"><h1>Fair <em>questions.</em></h1><p>Short, plain answers about who sees what, and what happens when nobody answers.</p>
        <FaqChips topics={["Who runs it", "Privacy", "Delays", "Repairs", "AI", "Rejections", "Comebacks", "Limits", "Photos", "Proof"]} /></div>
      <div className="faq-stage"><span className="faq-q1" aria-hidden="true">?</span><span className="faq-q2" aria-hidden="true">?</span><FaqChat items={faq.map(([, q, a]) => ({ q, a }))} /></div>
    </div></section>
    <main id="main" className="wrap pg faq-main"><Reveal><div className="faq-card">{faq.map(([Icon, q, a], i) => (
      <details key={q} id={`q-${i}`} open={i === 0}><summary><span className="faq-ic"><Icon size={20} aria-hidden="true" /></span><span className="faq-q">{q}</span><Plus className="faq-plus" size={22} aria-hidden="true" /></summary><p>{a}</p></details>))}
    </div></Reveal></main></div>);
}
