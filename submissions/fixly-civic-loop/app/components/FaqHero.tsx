"use client";
import { useEffect, useState } from "react";
import { useReducedMotion } from "motion/react";

type QA = { q: string; a: string };

/** A small live chat: it asks one FAQ question, "types", answers, then moves on to the next. Reads from the same list as the accordion. */
export function FaqChat({ items }: { items: QA[] }) {
  const reduce = useReducedMotion();
  const [i, setI] = useState(0);
  const [phase, setPhase] = useState<0 | 1 | 2>(2); // 0 question, 1 typing, 2 answer
  useEffect(() => {
    if (reduce) { setPhase(2); return; }
    setPhase(0);
    const t1 = setTimeout(() => setPhase(1), 900);
    const t2 = setTimeout(() => setPhase(2), 2100);
    const t3 = setTimeout(() => setI((n) => (n + 1) % items.length), 7600);
    return () => { clearTimeout(t1); clearTimeout(t2); clearTimeout(t3); };
  }, [i, reduce, items.length]);
  const it = items[i];
  return (
    <div className="fchat" role="group" aria-label="Example question and answer" aria-live="off">
      <header><span className="fchat-dot" aria-hidden="true" /><b>Ask Fixly</b><em>plain answers</em></header>
      <div className="fchat-body" key={i}>
        <div className="fb q"><span>A citizen asks</span>{it.q}</div>
        {phase === 1 && <div className="fb a typing" aria-hidden="true"><i /><i /><i /></div>}
        {phase === 2 && <div className="fb a"><span>Fixly answers</span>{it.a}</div>}
      </div>
      <footer aria-hidden="true">{items.map((_, k) => <i key={k} className={k === i ? "on" : ""} />)}</footer>
    </div>
  );
}

/** Topic chips: open the matching question below and scroll to it. */
export function FaqChips({ topics }: { topics: string[] }) {
  const go = (k: number) => {
    const d = document.getElementById(`q-${k}`) as HTMLDetailsElement | null;
    if (!d) return;
    document.querySelectorAll<HTMLDetailsElement>(".faq-card details").forEach((x) => { x.open = x === d; });
    d.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "center" });
  };
  return (
    <ul className="faq-chips" aria-label="Jump to a topic">
      {topics.map((t, k) => <li key={t}><button type="button" onClick={() => go(k)}>{t}</button></li>)}
    </ul>
  );
}
