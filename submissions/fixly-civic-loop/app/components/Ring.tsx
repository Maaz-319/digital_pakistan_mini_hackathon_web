"use client";
import { motion, useReducedMotion } from "motion/react";

/** The Fixly loop ring: four arcs. `step` = arcs filled (0-4). */
export function Ring({ step, size = 44, tone = "pine", label, text, animate = true, delay = 0, stroke }: {
  step: number; size?: number; tone?: "pine" | "lime" | "grey" | "alert"; label?: string; text?: string; animate?: boolean; delay?: number; stroke?: number;
}) {
  const reduce = useReducedMotion();
  const sw = stroke ?? Math.max(4, size * 0.11);
  const r = (size - sw) / 2 - 0.5, c = size / 2;
  const gap = 9; // degrees each side
  const col = tone === "lime" ? "#C6F36B" : tone === "grey" ? "#9AA8A1" : tone === "alert" ? "#FF8A80" : "var(--ring-on)";
  const off = tone === "lime" ? "rgba(255,255,255,.18)" : "var(--ring-off)";
  const pt = (deg: number) => { const a = ((deg - 90) * Math.PI) / 180; return [c + r * Math.cos(a), c + r * Math.sin(a)]; };
  const arc = (i: number) => { const [x1, y1] = pt(i * 90 + gap); const [x2, y2] = pt((i + 1) * 90 - gap); return `M${x1} ${y1} A${r} ${r} 0 0 1 ${x2} ${y2}`; };
  const t = text ?? (step >= 4 ? "✓" : `${step}/4`);
  const ink = tone === "lime" ? "#fff" : "var(--ring-ink)";
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} {...(label === "" ? { "aria-hidden": true } : { role: "img", "aria-label": label ?? `Step ${step} of 4` })} style={{ flex: "none" }}>
      {[0, 1, 2, 3].map((i) => (
        <g key={i}>
          <path d={arc(i)} fill="none" style={{ stroke: off }} strokeWidth={sw} strokeLinecap="round" />
          {i < step && (
            <motion.path d={arc(i)} fill="none" style={{ stroke: col }} strokeWidth={sw} strokeLinecap="round"
              initial={animate && !reduce ? { pathLength: 0 } : false}
              whileInView={{ pathLength: 1 }} viewport={{ once: true, margin: "-40px" }}
              transition={{ duration: 0.55, delay: delay + i * 0.28, ease: [0.2, 0.8, 0.2, 1] }} />
          )}
        </g>
      ))}
      {size >= 36 && step > 0 && <text x={c} y={c + size * 0.12} textAnchor="middle" fontFamily="var(--font-display)" fontWeight={700} fontSize={size * 0.26} style={{ fill: ink }}>{t}</text>}
    </svg>
  );
}
export const Logo = ({ dark = true }: { dark?: boolean }) => (
  <span className="logo" style={{ color: dark ? "#fff" : "var(--ink)" }}><Ring step={3} size={28} tone={dark ? "lime" : "pine"} animate={false} label="Fixly" text="" />Fixly</span>
);
