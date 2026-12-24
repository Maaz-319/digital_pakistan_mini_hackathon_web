"use client";
import { statusInfo } from "@/lib/data";
import type { Status } from "@/lib/rules";
import { Ring } from "./Ring";
export const StatusChip = ({ status, overdue }: { status: Status; overdue?: boolean }) => { const s = statusInfo[status]; return <span className={`chip ${overdue ? "alert" : s.tone}`}>{overdue ? "Overdue" : s.label}</span>; };
export const StatusRing = ({ status, size = 50 }: { status: Status; size?: number }) => { const s = statusInfo[status]; return <Ring step={s.arcs} size={size} tone={status === "rejected" || status === "withdrawn" || status === "discarded" ? "grey" : status === "reopened" ? "alert" : "pine"} />; };
export function Empty({ title, text, children }: { title: string; text: string; children?: React.ReactNode }) { return <div className="card" style={{ textAlign: "center", padding: 40 }}><h3 style={{ marginBottom: 6 }}>{title}</h3><p className="muted" style={{ marginBottom: 14 }}>{text}</p>{children}</div>; }
export function Skeleton() { return <div className="card" style={{ display: "grid", gap: 10 }}><div className="skel" style={{ width: "50%" }} /><div className="skel" style={{ width: "80%" }} /><div className="skel" style={{ width: "30%" }} /></div>; }
export function Retry({ error, onRetry }: { error: string; onRetry: () => void }) { return <div className="card" role="alert"><p className="err">{error}</p><button className="btn ghost sm" style={{ marginTop: 10 }} onClick={onRetry}>Try again</button></div>; }
