import type { ReactNode } from "react";

// Snowflakes at fixed values (no randomness, so server and browser draw the same sky).
const r = (n: number) => { const v = Math.sin(n) * 10000; return v - Math.floor(v); };
const FLAKES = Array.from({ length: 140 }, (_, i) => ({ x: +(r(i * 12.9 + 1) * 100).toFixed(2), size: +(2 + r(i * 7.7 + 2) * 4).toFixed(1), dur: +(9 + r(i * 3.3 + 5) * 11).toFixed(1), delay: +(-r(i * 5.1 + 9) * 20).toFixed(1), drift: Math.round((r(i * 2.9 + 4) - 0.5) * 120), o: +(0.35 + r(i * 8.2 + 6) * 0.5).toFixed(2) }));

/** Skyline of Pakistani landmarks (Mazar-e-Quaid, Badshahi Mosque, Minar-e-Pakistan, Faisal Mosque, Pakistan Monument, forts), supplied by the owner: white outlines on a green fill. Image: /public/skyline.webp. */
export function Skyline() {
  return (
    <div className="skyline-w" aria-hidden="true">
      <div className="sky-b" />
    </div>
  );
}

/** Falling snow. `front` puts it above page sections (the home page covers it again with the lime band and the footer). */
export function Snow({ front = false }: { front?: boolean }) {
  return (
    <div className={`scene-snow${front ? " snow-front" : ""}`} aria-hidden="true">
      {FLAKES.map((f, i) => <i key={i} style={{ left: `${f.x}%`, width: f.size, height: f.size, opacity: f.o, animationDuration: `${f.dur}s`, animationDelay: `${f.delay}s`, ["--drift" as string]: `${f.drift}px` }} />)}
    </div>
  );
}

/** Night-sky backdrop for sign-in screens: falling snow, soft glow, and the skyline along the bottom fifth. */
export function Scene() {
  return (<>
    <div className="scene-glow" aria-hidden="true" />
    <Snow />
    <Skyline />
  </>);
}
export const SceneBox = ({ children }: { children: ReactNode }) => <div className="scenebox">{children}</div>;
