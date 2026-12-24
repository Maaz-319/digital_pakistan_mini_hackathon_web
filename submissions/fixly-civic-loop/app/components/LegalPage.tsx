import type { ComponentType } from "react";
import { SiteNav } from "@/components/SiteChrome";
import { Reveal } from "@/components/Motion";
import { Snow } from "@/components/Scene";
import { HeroRing } from "@/components/HeroRing";

type Icon = ComponentType<{ size?: number; "aria-hidden"?: boolean | "true" | "false" }>;
export type LegalItem = readonly [Icon, string, string] | readonly [Icon, string, string, number];

/** Shared layout for the Privacy and Terms pages: snow, a ring hero, three quick facts and one solid card per topic. */
export function LegalPage({ title, lead, glance, items, cols = 3 }: { title: React.ReactNode; lead: string; glance?: readonly (readonly [Icon, string])[]; items: readonly LegalItem[]; cols?: number }) {
  return (
    <div className="hiw legalpg"><SiteNav dark /><Snow front />
      <section className="ph2 lg-hero" aria-label="Page title"><div className="wrap">
        <HeroRing className="lg-ring" zoom={1.2} />
        <h1>{title}</h1><p>{lead}</p>
      </div></section>
      <main id="main" className={`wrap pg lg-main${cols === 2 ? " lg-h" : ""}`}>
        {glance && <ul className="lg-glance">{glance.map(([I, t]) => <li key={t}><span><I size={20} aria-hidden="true" /></span>{t}</li>)}</ul>}
        <ul className="lg-cards" style={{ "--c": cols } as React.CSSProperties}>{items.map(([I, h, p, span], i) => (
          <Reveal as="li" key={h} delay={(i % cols) * 0.07} className={span ? `lg-s${span}` : undefined}><article className="lg-card"><span><I size={22} aria-hidden="true" /></span><div><h2>{h}</h2><p>{p}</p></div></article></Reveal>))}
        </ul>
      </main>
    </div>
  );
}
