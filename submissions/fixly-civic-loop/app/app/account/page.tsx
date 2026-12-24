"use client";
import { useCallback, useEffect, useState } from "react";
import { MessageCircle, UserRound, Trash2, LogOut } from "lucide-react";
import { Shell } from "@/components/Shell";
import { Gate, useAuth } from "@/components/Auth";
import { api } from "@/lib/api";
import { phoneProblem } from "@/lib/phone";
import { PasswordInput } from "@/components/PasswordInput";
import { WhatsAppSender, LimitsAndTimers, XAccount } from "@/components/AdminSettings";

type Profile = { name: string; email: string; emailVerified: boolean; role: string; phone: string | null; phoneMasked: string | null; whatsapp: boolean; whatsappLive: boolean };

function Section({ icon, title, sub, children }: { icon: React.ReactNode; title: string; sub?: string; children: React.ReactNode }) {
  return (<section className="card acc-sec"><header><span className="acc-ico" aria-hidden="true">{icon}</span><div><h2>{title}</h2>{sub && <p className="muted">{sub}</p>}</div></header><div className="acc-body">{children}</div></section>);
}
function Row({ label, value, action, children }: { label: string; value: React.ReactNode; action?: React.ReactNode; children?: React.ReactNode }) {
  return (<div className="acc-r"><div className="acc-rl"><span>{label}</span><b>{value}</b></div>{action && <div className="acc-ra">{action}</div>}{children && <div className="acc-rf">{children}</div>}</div>);
}
function Msg({ ok, text }: { ok?: boolean; text: string }) { return text ? <p className={ok ? "acc-ok" : "err"} role={ok ? "status" : "alert"}>{text}</p> : null; }
/** The security check shared by every change: type the current password again. */
function PwField({ id, value, set, label = "Current password" }: { id: string; value: string; set: (v: string) => void; label?: string }) {
  return (<div><label className="label" htmlFor={id}>{label}</label><PasswordInput id={id} autoComplete="current-password" value={value} onChange={(e) => set(e.target.value)} /></div>);
}

function NameForm({ p, done }: { p: Profile; done: () => void }) {
  const { refresh } = useAuth(); const [open, setOpen] = useState(false); const [name, setName] = useState(p.name); const [pw, setPw] = useState(""); const [msg, setMsg] = useState(""); const [ok, setOk] = useState(false); const [busy, setBusy] = useState(false);
  const save = async (e: React.FormEvent) => { e.preventDefault(); setBusy(true); setMsg(""); const r = await api("/api/me/profile", { name, password: pw }, "PATCH"); setBusy(false); if (!r.ok) { setOk(false); setMsg(r.error ?? ""); return; } setOk(true); setMsg("Name updated."); setOpen(false); setPw(""); await refresh(); done(); };
  const btn = !open && <button className="btn ghost sm" onClick={() => { setOpen(true); setMsg(""); }}>Change</button>;
  if (!open) return <Row label="Name" value={p.name} action={btn}><Msg ok={ok} text={msg} /></Row>;
  return (<Row label="Name" value={p.name}><form className="acc-form" onSubmit={save}><div><label className="label" htmlFor="nm">Name</label><input id="nm" className="field" value={name} onChange={(e) => setName(e.target.value)} maxLength={60} autoComplete="name" /></div>
    <PwField id="nm-pw" value={pw} set={setPw} /><Msg ok={ok} text={msg} />
    <div className="acc-row"><button type="button" className="btn ghost sm" onClick={() => setOpen(false)}>Cancel</button><button className="btn primary sm" disabled={busy || name.trim().length < 2 || !pw}>Save name</button></div></form></Row>);
}

function EmailForm({ p }: { p: Profile }) {
  const [open, setOpen] = useState(false); const [email, setEmail] = useState(""); const [pw, setPw] = useState(""); const [msg, setMsg] = useState(""); const [ok, setOk] = useState(false); const [busy, setBusy] = useState(false); const [link, setLink] = useState("");
  const save = async (e: React.FormEvent) => { e.preventDefault(); setBusy(true); setMsg(""); const r = await api<{ devLink?: string }>("/api/me/email", { email, password: pw }); setBusy(false); if (!r.ok) { setOk(false); setMsg(r.error ?? ""); return; } setOk(true); setMsg(`We sent a link to ${email}. Your email changes only when you open it.`); setLink(r.data.devLink ?? ""); setOpen(false); setPw(""); setEmail(""); };
  const val = <>{p.email} <small>{p.emailVerified ? "· confirmed" : "· not confirmed yet"}</small></>;
  if (!open) return <Row label="Email" value={val} action={<button className="btn ghost sm" onClick={() => { setOpen(true); setMsg(""); setLink(""); }}>Change</button>}><Msg ok={ok} text={msg} />{link && <p className="muted">Development link: <a href={link}>{link}</a></p>}</Row>;
  return (<Row label="Email" value={val}><form className="acc-form" onSubmit={save}><div><label className="label" htmlFor="em">New email</label><input id="em" type="email" className="field" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" maxLength={120} /></div>
    <PwField id="em-pw" value={pw} set={setPw} /><Msg ok={ok} text={msg} />
    <div className="acc-row"><button type="button" className="btn ghost sm" onClick={() => setOpen(false)}>Cancel</button><button className="btn primary sm" disabled={busy || !email || !pw}>Send confirmation link</button></div></form></Row>);
}

function PasswordForm() {
  const [open, setOpen] = useState(false); const [cur, setCur] = useState(""); const [nw, setNw] = useState(""); const [again, setAgain] = useState(""); const [msg, setMsg] = useState(""); const [ok, setOk] = useState(false); const [busy, setBusy] = useState(false);
  const save = async (e: React.FormEvent) => { e.preventDefault(); if (nw !== again) { setOk(false); setMsg("The two new passwords do not match."); return; } setBusy(true); setMsg(""); const r = await api("/api/me/password", { current: cur, next: nw }); setBusy(false); if (!r.ok) { setOk(false); setMsg(r.error ?? ""); return; } setOk(true); setMsg("Password changed. Your other devices were logged out."); setOpen(false); setCur(""); setNw(""); setAgain(""); };
  if (!open) return <Row label="Password" value="••••••••••" action={<button className="btn ghost sm" onClick={() => { setOpen(true); setMsg(""); }}>Change</button>}><Msg ok={ok} text={msg} /></Row>;
  return (<Row label="Password" value="••••••••••"><form className="acc-form" onSubmit={save}><PwField id="pw-cur" value={cur} set={setCur} />
    <div><label className="label" htmlFor="pw-new">New password (8 or more characters)</label><PasswordInput id="pw-new" autoComplete="new-password" value={nw} onChange={(e) => setNw(e.target.value)} /></div>
    <div><label className="label" htmlFor="pw-again">New password again</label><PasswordInput id="pw-again" autoComplete="new-password" value={again} onChange={(e) => setAgain(e.target.value)} /></div>
    <Msg ok={ok} text={msg} /><div className="acc-row"><button type="button" className="btn ghost sm" onClick={() => setOpen(false)}>Cancel</button><button className="btn primary sm" disabled={busy || !cur || nw.length < 8}>Save password</button></div></form></Row>);
}

function WhatsApp({ p, done }: { p: Profile; done: () => void }) {
  const [step, setStep] = useState<"idle" | "number" | "code" | "remove">("idle"); const [phone, setPhone] = useState(""); const [pw, setPw] = useState(""); const [code, setCode] = useState(""); const [sentTo, setSentTo] = useState(""); const [devCode, setDevCode] = useState("");
  const [msg, setMsg] = useState(""); const [ok, setOk] = useState(false); const [busy, setBusy] = useState(false);
  const fail = (e?: string) => { setOk(false); setMsg(e ?? "Something went wrong."); };
  const send = async (e: React.FormEvent) => { e.preventDefault(); setBusy(true); setMsg(""); const r = await api<{ phone: string; devCode?: string }>("/api/me/phone", { phone, password: pw }); setBusy(false); if (!r.ok) return fail(r.error); setSentTo(r.data.phone); setDevCode(r.data.devCode ?? ""); setPw(""); setCode(""); setStep("code"); };
  const verify = async (e: React.FormEvent) => { e.preventDefault(); setBusy(true); setMsg(""); const r = await api("/api/me/phone", { code }, "PUT"); setBusy(false); if (!r.ok) return fail(r.error); setOk(true); setMsg("WhatsApp number confirmed. Updates are on."); setStep("idle"); setPhone(""); done(); };
  const toggle = async () => { const r = await api("/api/me/phone", { whatsapp: !p.whatsapp }, "PATCH"); if (!r.ok) return fail(r.error); setOk(true); setMsg(p.whatsapp ? "WhatsApp updates are off." : "WhatsApp updates are on."); done(); };
  const remove = async (e: React.FormEvent) => { e.preventDefault(); setBusy(true); setMsg(""); const r = await api("/api/me/phone", { password: pw }, "DELETE"); setBusy(false); if (!r.ok) return fail(r.error); setOk(true); setMsg("Number removed. No more WhatsApp messages."); setStep("idle"); setPw(""); done(); };
  return (<div className="acc-rows acc-wa">
    {step === "idle" && <>
      <Row label="WhatsApp number" value={p.phone ? <>{p.phoneMasked} <small>· confirmed</small></> : "Not added yet"}
        action={<span className="acc-acts"><button className="btn ghost sm" onClick={() => { setStep("number"); setMsg(""); }}>{p.phone ? "Change" : "Add number"}</button>{p.phone && <button className="btn ghost sm" onClick={() => { setStep("remove"); setMsg(""); }}>Remove</button>}</span>} />
      <Row label="Updates" value={p.phone ? (p.whatsapp ? "On, you get messages on WhatsApp" : "Off, no messages sent") : "Add a number to turn them on"}
        action={p.phone ? <label className="acc-switch"><input type="checkbox" role="switch" aria-label="WhatsApp updates" checked={p.whatsapp} onChange={toggle} /><span /></label> : undefined}>
        <Msg ok={ok} text={msg} /></Row></>}
    {step === "number" && <form className="acc-form" onSubmit={send}><div><label className="label" htmlFor="ph">WhatsApp number</label><input id="ph" className="field" inputMode="tel" autoComplete="tel" placeholder="0300 1234567 or +92 300 1234567" value={phone} onChange={(e) => setPhone(e.target.value)} maxLength={30} aria-invalid={!!phoneProblem(phone)} aria-describedby="ph-err" />{phoneProblem(phone) && <p id="ph-err" className="err" role="alert" style={{ marginTop: 6 }}>{phoneProblem(phone)}</p>}</div>
      <PwField id="ph-pw" value={pw} set={setPw} /><Msg ok={ok} text={msg} />
      <div className="acc-row"><button type="button" className="btn ghost sm" onClick={() => setStep("idle")}>Cancel</button><button className="btn primary sm" disabled={busy || !phone.trim() || !!phoneProblem(phone) || !pw}>Send code on WhatsApp</button></div></form>}
    {step === "code" && <form className="acc-form" onSubmit={verify}><p className="muted">We sent a 6-digit code to {sentTo} on WhatsApp. It works for 10 minutes.</p>
      <div><label className="label" htmlFor="cd">Code</label><input id="cd" className="field" inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))} /></div><Msg ok={ok} text={msg} />
      <div className="acc-row"><button type="button" className="btn ghost sm" onClick={() => setStep("number")}>Use another number</button><button className="btn primary sm" disabled={busy || code.length !== 6}>Confirm number</button></div></form>}
    {step === "remove" && <form className="acc-form" onSubmit={remove}><p className="muted">You will stop getting messages on WhatsApp. In-app notifications stay on.</p><PwField id="rm-pw" value={pw} set={setPw} /><Msg ok={ok} text={msg} />
      <div className="acc-row"><button type="button" className="btn ghost sm" onClick={() => setStep("idle")}>Cancel</button><button className="btn primary sm" disabled={busy || !pw}>Remove number</button></div></form>}
    {step === "idle" && <p className="muted acc-note">We message only a number you confirm with a code. You can turn it off or remove it any time.</p>}
  </div>);
}

function Danger() {
  const [pw, setPw] = useState(""); const [open, setOpen] = useState(false); const [err, setErr] = useState(""); const [busy, setBusy] = useState(false);
  const del = async () => { setBusy(true); setErr(""); const r = await api("/api/me", { password: pw }, "DELETE"); setBusy(false); if (!r.ok) setErr(r.error ?? ""); else location.href = "/"; };
  return (<>{!open ? <button className="btn ghost sm acc-del" onClick={() => setOpen(true)}>Delete my account</button> : <div className="acc-form">
    <label className="label" htmlFor="dp">Type your password to confirm</label><PasswordInput id="dp" autoComplete="current-password" value={pw} onChange={(e) => setPw(e.target.value)} />
    {err && <p className="err" role="alert">{err}</p>}<div className="acc-row"><button className="btn ghost sm" onClick={() => setOpen(false)}>Cancel</button><button className="btn primary sm" disabled={busy || !pw} onClick={del} style={{ background: "var(--alert)" }}>Delete for good</button></div></div>}</>);
}

function Body() {
  const { me, logout } = useAuth(); const [p, setP] = useState<Profile | null>(null);
  const load = useCallback(async () => { const r = await api<Profile>("/api/me/profile"); if (r.ok) setP(r.data); }, []);
  useEffect(() => { load(); }, [load, me?.email]);
  if (!p) return <div className="card" style={{ padding: 28 }}><div className="skel" style={{ width: "40%", marginBottom: 12 }} /><div className="skel" style={{ width: "70%" }} /></div>;
  const roleName = p.role === "citizen" ? "Citizen" : p.role === "admin" ? "Admin" : "Department";
  return (<>
    <header className="acc-top"><span className="acc-av" aria-hidden="true">{p.name.trim().charAt(0).toUpperCase()}</span>
      <div><h1 className="d">Profile</h1><p className="muted">{p.name} · {roleName} account</p></div>
      <button className="btn sm acct-out" onClick={logout}><LogOut size={16} aria-hidden="true" /> Log out</button></header>
    <div className="acc-grid">
      <Section icon={<UserRound size={20} />} title="Sign-in details" sub="Changing any of these asks for your current password.">
        <div className="acc-rows"><NameForm p={p} done={load} /><EmailForm p={p} /><PasswordForm /></div>
      </Section>
      <Section icon={<MessageCircle size={20} />} title="WhatsApp updates" sub="Get the same updates you see in Notifications, on WhatsApp."><WhatsApp p={p} done={load} /></Section>
      {p.role === "admin" && <div className="acc-admin"><h2 className="acc-admin-h">Admin settings</h2><div className="acc-admin-g"><WhatsAppSender /><XAccount /><LimitsAndTimers /></div></div>}
      <section className="card acc-sec acc-danger"><header><span className="acc-ico" aria-hidden="true"><Trash2 size={20} /></span><div><h2>Delete my account</h2><p className="muted">Your account is closed and you are logged out everywhere. Your name is removed from public pages, and complaints still waiting for a department are withdrawn. Fixly keeps the details you gave us (name, email, phone and your complaints) on file. You cannot log back in to this account.</p></div></header><div className="acc-body"><Danger /></div></section>
    </div>
  </>);
}
export default function Page() { return <Shell><Gate><Body /></Gate></Shell>; }
