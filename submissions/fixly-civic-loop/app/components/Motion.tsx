"use client";
import { motion, useInView, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState, type ReactNode } from "react";

export function Reveal({ children, delay = 0, className, as = "div" }: { children: ReactNode; delay?: number; className?: string; as?: "div" | "li" | "section" }) {
  const reduce = useReducedMotion();
  const M = motion[as];
  return <M className={className} initial={reduce ? false : { opacity: 0, y: 16 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: "-60px" }} transition={{ duration: 0.6, delay, ease: [0.2, 0.8, 0.2, 1] }}>{children}</M>;
}
export function CountUp({ to }: { to: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true });
  const reduce = useReducedMotion();
  const [n, setN] = useState(to); // SSR shows final value: readable without JS
  const from = useRef<number | null>(null);
  useEffect(() => {
    if (!inView || reduce) { setN(to); return; }
    let raf = 0; const t0 = performance.now(); const a = from.current ?? 0; from.current = to; setN(a);
    const tick = (t: number) => { const p = Math.min(1, (t - t0) / 1400); setN(Math.round(a + (to - a) * (1 - Math.pow(1 - p, 3)))); if (p < 1) raf = requestAnimationFrame(tick); };
    raf = requestAnimationFrame(tick); return () => cancelAnimationFrame(raf);
  }, [inView, to, reduce]);
  return <span ref={ref}>{n}</span>;
}
export function Bar({ pct }: { pct: number }) {
  const reduce = useReducedMotion();
  return <i className="barTrack"><motion.em initial={reduce ? false : { width: 0 }} whileInView={{ width: `${pct}%` }} viewport={{ once: true }} transition={{ duration: 0.9, ease: [0.2, 0.8, 0.2, 1] }} /></i>;
}
/** 3D tilt that follows the pointer (desktop only, off for reduced motion). */
export function Stage({ children, className }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const move = (e: React.PointerEvent) => {
    if (reduce || e.pointerType !== "mouse" || !ref.current) return;
    const b = ref.current.getBoundingClientRect();
    const x = (e.clientX - b.left) / b.width - 0.5, y = (e.clientY - b.top) / b.height - 0.5;
    ref.current.style.setProperty("--ry", `${x * 14}deg`); ref.current.style.setProperty("--rx", `${-y * 10}deg`);
  };
  const leave = () => { ref.current?.style.setProperty("--ry", "0deg"); ref.current?.style.setProperty("--rx", "0deg"); };
  return <div className="stage3d" onPointerMove={move} onPointerLeave={leave}><div ref={ref} className={className}>{children}</div></div>;
}
