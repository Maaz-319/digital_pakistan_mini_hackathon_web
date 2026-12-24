import type { CSSProperties, ReactNode } from "react";
import { Ring, Logo } from "./Ring";
import { complaints, statusInfo } from "@/lib/data";
import { ArrowUp, Camera, Plus, ChevronLeft, Sparkles } from "lucide-react";

/** Phone frame rendering a 390x844 screen scaled to `w` px. Real components, not images. */
export function Phone({ w, children, className, style, label }: { w: number; children: ReactNode; className?: string; style?: CSSProperties; label: string }) {
  const s = (w - 18) / 390;
  return (
    <div className={`ph ${className ?? ""}`} style={{ width: w, height: 844 * s + 18, ...style }} role="img" aria-label={label}>
      <div className="ph-in" style={{ transform: `scale(${s})` }} aria-hidden="true" inert>{children}</div>
    </div>
  );
}
const TabBar = ({ on }: { on: string }) => (
  <div className="tabbar">{["Home", "Nearby"].map((x) => <span key={x} className={on === x ? "on" : ""}>{x}</span>)}<b>+ Report</b>{["Mine", "Alerts"].map((x) => <span key={x} className={on === x ? "on" : ""}>{x}</span>)}</div>
);
export const FeedScreen = () => (
  <div className="scr">
    <div><span className="muted">Ichhra · 3 km · <u>Change area</u></span><h3 className="d">Nearby</h3></div>
    <div className="seg"><span className="on">Active 12</span><span>Resolved 48</span></div>
    {complaints.slice(0, 4).map((c) => { const s = statusInfo[c.status]; return (
      <div className="item" key={c.id}><Ring step={s.arcs} size={46} animate={false} />
        <div style={{ flex: 1 }}><h4>{c.title}</h4><div className="meta">{c.dist} · {c.age} · {c.dept}</div><span className={`chip ${c.overdue ? "alert" : s.tone}`}>{c.overdue ? "Overdue" : s.label}</span></div>
        <div className={`up ${c.votes > 20 ? "on" : ""}`}><ArrowUp size={14} /><b>{c.votes}</b></div></div>); })}
    <TabBar on="Nearby" />
  </div>
);
export const DetailScreen = () => (
  <div className="scr" style={{ background: "var(--canvas)" }}>
    <div className="muted" style={{ display: "flex", justifyContent: "space-between" }}><ChevronLeft size={20} /><span>FX-1033</span></div>
    <div style={{ background: "var(--pine-950)", color: "#fff", borderRadius: 24, padding: 18, display: "flex", gap: 14, alignItems: "center" }}>
      <Ring step={3} size={64} tone="lime" animate={false} />
      <div><span className="chip tag" style={{ marginBottom: 6 }}>Your turn</span><div className="d" style={{ fontSize: 21 }}>Is the street light really fixed?</div></div>
    </div>
    <p className="muted" style={{ marginTop: -2 }}>LESCO marked it solved 2 hours ago. You have 70 hours to answer.</p>
    <div className="ba"><div className="photo">Before</div><div className="photo after">After</div></div>
    <button className="btn primary block" style={{ height: 52 }}>Yes, fixed</button>
    <button className="btn ghost block" style={{ height: 52, color: "var(--alert)", borderColor: "var(--alert)" }}>Still broken</button>
    <ul style={{ listStyle: "none", fontSize: 14, display: "grid", gap: 8 }}><li><b>Marked solved</b> · note and photo added</li><li><b>Processing</b> · crew assigned</li><li><b>Submitted</b> · 12 days ago</li></ul>
  </div>
);
export const AreaScreen = () => (
  <div className="scr"><Logo dark={false} />
    <div className="mapmock">
      <svg viewBox="0 0 354 260"><path d="M0 170 Q120 120 354 150" stroke="#fff" strokeWidth="14" fill="none"/><path d="M110 0 Q150 120 100 260" stroke="#fff" strokeWidth="10" fill="none"/><path d="M250 0 L230 260" stroke="#fff" strokeWidth="8" fill="none"/><circle cx="177" cy="130" r="100" fill="rgba(14,90,69,.1)" stroke="#0E5A45" strokeWidth="2.5"/><circle cx="177" cy="130" r="6" fill="#0E5A45"/></svg>
      <span className="pin" style={{ left: 110, top: 60, background: "#B3261E" }} /><span className="pin" style={{ left: 230, top: 90, background: "#C77A00" }} /><span className="pin" style={{ left: 140, top: 170, background: "#0E6B4F" }} /><span className="pin" style={{ left: 210, top: 170, background: "#1F55C4" }} />
    </div>
    <h3 className="d" style={{ fontSize: 26 }}>What area should we watch?</h3>
    <div className="seg"><span className="on">Use my location</span><span>Drop a pin</span></div>
    <div style={{ display: "flex", justifyContent: "space-between", fontWeight: 600 }}><span>Radius</span><span>3 km</span></div>
    <div style={{ height: 8, background: "#E1E8E4", borderRadius: 9, position: "relative" }}><i style={{ position: "absolute", inset: "0 70% 0 0", background: "var(--pine-700)", borderRadius: 9 }} /><i style={{ position: "absolute", left: "30%", top: -8, width: 24, height: 24, background: "#fff", border: "3px solid var(--pine-700)", borderRadius: "50%" }} /></div>
    <button className="btn primary block" style={{ marginTop: 10 }}>Show 12 issues here</button>
  </div>
);
export const ReportScreen = () => (
  <div className="scr">
    <div className="muted" style={{ display: "flex", justifyContent: "space-between" }}><span>Step 2 of 3</span><span>Save draft</span></div>
    <div className="steps"><i className="on" /><i className="on" /><i /></div>
    <h3 className="d">Show us the problem</h3>
    <div className="photo" style={{ height: 150 }}>Photo 1 · location data removed</div>
    <div><span className="label">Title</span><div className="field">Sewage overflowing at main drain</div></div>
    <div><span className="label">What is happening?</span><div className="field" style={{ minHeight: 90, color: "var(--ink-2)" }}>Gali ke paas naali phir bhar gayi hai. Bachay school nahi ja pa rahe.</div></div>
    <div className="ai"><Sparkles size={22} color="#0E5A45" /><div style={{ flex: 1, fontSize: 14 }}><span className="muted">Suggested department</span><br /><b>WASA · High</b></div><u style={{ color: "var(--pine-700)", fontWeight: 600 }}>Change</u></div>
    <button className="btn primary block">Check and submit</button>
  </div>
);
export const MineScreen = () => (
  <div className="scr"><Logo dark={false} /><h3 className="d">My complaints</h3>
    <div style={{ background: "var(--pine-950)", color: "#fff", borderRadius: 20, padding: 16, display: "flex", gap: 12, alignItems: "center" }}><Ring step={3} size={52} tone="lime" animate={false} /><div style={{ flex: 1 }}><b>1 repair needs your answer</b><div style={{ fontSize: 13, color: "#A9BDB4" }}>Street lights, Block C</div></div><span className="btn lime sm" style={{ height: 36 }}>Review</span></div>
    {complaints.slice(0, 3).map((c) => { const s = statusInfo[c.status]; return (<div className="item" key={c.id}><Ring step={s.arcs} size={42} animate={false} /><div style={{ flex: 1 }}><h4 style={{ fontSize: 15 }}>{c.title}</h4><span className={`chip ${s.tone}`}>{s.label}</span></div><div className="up"><b>{c.votes}</b></div></div>); })}
    <TabBar on="Mine" />
  </div>
);
export { Camera, Plus };
