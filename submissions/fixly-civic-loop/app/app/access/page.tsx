"use client";
import { useCallback, useEffect, useState } from "react";
import { Shell } from "@/components/Shell";
import { Gate, useAuth } from "@/components/Auth";
import { Skeleton, Retry } from "@/components/Bits";
import { api } from "@/lib/api";
import { Search, ShieldCheck, Building2, UserRound, UserX } from "lucide-react";

type U = { id: number; name: string; email: string; role: string; departmentId: number | null; department: string | null };
type D = { id: number; name: string; handle: string | null; description: string | null; staff: number; account: string | null; account_id: number | null; account_name: string | null };
type O = { departments: D[]; people: U[] };
const NEW = -1;
const roleText = (u: U) => u.role === "admin" ? "Admin" : u.role === "department" ? `${u.department ?? "Department"} account` : "Citizen";

function Body() {
  const { me } = useAuth(); const [o, setO] = useState<O | null>(null); const [err, setErr] = useState("");
  const [email, setEmail] = useState(""); const [u, setU] = useState<U | null>(null); const [matches, setMatches] = useState<U[]>([]); const [open, setOpen] = useState(false); const [finding, setFinding] = useState(false); const [msg, setMsg] = useState(""); const [ok, setOk] = useState("");
  const [role, setRole] = useState<"admin" | "department">("admin"); const [dept, setDept] = useState(NEW); const [saving, setSaving] = useState(false);
  const [nn, setNn] = useState(""); const [nh, setNh] = useState(""); const [nd, setNd] = useState("");
  const load = useCallback(async () => { const r = await api<O>("/api/admin/access"); if (!r.ok) setErr(r.error ?? ""); else setO(r.data); }, []);
  useEffect(() => { load(); }, [load]);
  useEffect(() => {
    const q = email.trim(); if (!q) { setMatches([]); return; }
    let live = true; const t = setTimeout(async () => { setFinding(true); const r = await api<{ users: U[] }>(`/api/admin/access?q=${encodeURIComponent(q)}`); if (!live) return; setFinding(false); if (r.ok) setMatches(r.data.users); }, 200);
    return () => { live = false; clearTimeout(t); };
  }, [email]);
  if (err) return <Retry error={err} onRetry={load} />; if (!o) return <Skeleton />;
  const isMe = u?.id === me?.id; const admins = o.people.filter((x) => x.role === "admin");
  // one account per department: only departments with no account (or this person's own) can be picked
  const free = o.departments.filter((d) => !d.staff || d.id === u?.departmentId);
  const pick = (x: U) => { setU(x); setRole(x.role === "department" ? "department" : "admin"); setDept(x.departmentId ?? free[0]?.id ?? NEW); };

  const choose = (x: U) => { setEmail(x.email); setU(x); setMatches([]); setOpen(false); setMsg(""); setOk(""); setRole(x.role === "department" ? "department" : "admin"); setDept(x.departmentId ?? o.departments.find((d) => !d.staff)?.id ?? NEW); };
  const onType = (v: string) => { setEmail(v); setOpen(true); setMsg(""); setOk(""); if (!v.trim() || (u && v.trim().toLowerCase() !== u.email.toLowerCase())) setU(null); if (!v.trim()) setMatches([]); };
  const find = (e: React.FormEvent) => { e.preventDefault(); if (matches[0]) choose(matches[0]); };
  const apply = async (body: Record<string, unknown>, question: string, done: (x: U) => string) => {
    if (!u || !confirm(question)) return; setMsg(""); setOk(""); setSaving(true);
    const r = await api<{ user: U }>("/api/admin/access", { userId: u.id, ...body }); setSaving(false);
    if (!r.ok) { setMsg(r.error ?? "Could not save."); return; }
    setU(r.data.user); setOk(done(r.data.user)); setNn(""); setNh(""); setNd(""); load();
  };
  const save = (e: React.FormEvent) => { e.preventDefault(); if (!u) return;
    if (role === "admin") return apply({ role: "admin" }, `Make ${u.name} (${u.email}) an ADMIN? Admins can see every complaint and reporter, change settings and manage accounts.`, (x) => `${x.name} is now an admin.`);
    const body = dept === NEW ? { role: "department", newDepartment: { name: nn, handle: nh || undefined, description: nd } } : { role: "department", departmentId: dept };
    return apply(body, `Make ${u.name} (${u.email}) the account of ${dept === NEW ? nn || "a new department" : o.departments.find((d) => d.id === dept)?.name}? It will handle that department's complaints.`, (x) => `${x.name} now handles ${x.department}.`); };
  const demote = (x: U = u!) => { if (!confirm(`Remove ${x.role === "admin" ? "admin" : "department"} access from ${x.name} (${x.email})? They keep their account as a citizen.`)) return; setMsg(""); setOk("");
    api<{ user: U }>("/api/admin/access", { userId: x.id, role: "citizen" }).then((r) => { if (!r.ok) { setMsg(r.error ?? "Could not remove."); return; } setOk(`${x.name} is now a citizen.`); if (u?.id === x.id) setU(r.data.user); load(); }); };
  const del = async (x: U = u!) => {
    if (!confirm(`Remove ${x.name} (${x.email}) from Fixly completely?\n\nThey are logged out and cannot log in again. Their open, unassigned complaints are withdrawn. Past complaints stay on public pages without their name.`)) return;
    setMsg(""); setOk(""); const r = await api("/api/admin/access", { userId: x.id }, "DELETE"); if (!r.ok) { setMsg(r.error ?? "Could not remove."); return; }
    setOk(`${x.name} was removed from the website.`); if (u?.id === x.id) { setU(null); setEmail(""); } load();
  };
  const saveDesc = async (d: D, text: string) => { const r = await api("/api/admin/access", { departmentId: d.id, description: text }, "PATCH"); if (!r.ok) return r.error ?? "Could not save."; load(); return ""; };

  return (<div className="ac-grid">
    <section className="card ac-c" aria-label="Find an account">
      <h2 className="db-h"><Search size={18} aria-hidden="true" /> Find an account</h2>
      <p className="muted ac-p">Start typing an email. Matching accounts appear as you type; pick one to make them an admin or a department account, or take their access away.</p>
      <form className="ac-find ac-live" onSubmit={find} role="search">
        <input id="ac-email" className="field" type="search" placeholder="Start typing an email or name" value={email} onChange={(e) => onType(e.target.value)} onFocus={() => setOpen(true)} onBlur={() => setTimeout(() => setOpen(false), 150)} aria-label="Email address" aria-autocomplete="list" aria-expanded={open && matches.length > 0} autoComplete="off" />
        {open && email.trim() && !(u && u.email.toLowerCase() === email.trim().toLowerCase()) && <ul className="ac-sug" role="listbox">
          {matches.map((m) => <li key={m.id} role="option" aria-selected="false"><button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => choose(m)}><span className="ac-av"><UserRound size={16} aria-hidden="true" /></span><span className="ac-st"><b>{m.name}</b><small>{m.email}</small></span><span className={`chip ${m.role === "citizen" ? "grey" : "lime"}`}>{roleText(m)}</span></button></li>)}
          {!matches.length && <li className="ac-none-s">{finding ? "Searching…" : "No account matches that."}</li>}
        </ul>}
      </form>
      {msg && <p className="err" role="alert">{msg}</p>}
      {ok && <p className="notice" role="status">{ok}</p>}

      {u && <div className="ac-user">
        <div className="ac-who"><span className="ac-av"><UserRound size={18} aria-hidden="true" /></span><div><b>{u.name}</b><div className="muted">{u.email}</div></div><span className={`chip ${u.role === "citizen" ? "grey" : "lime"}`}>{roleText(u)}</span></div>
        {isMe ? <p className="muted">This is your own account, so it cannot be changed here.</p> : <>
          <form className="ac-form" onSubmit={save}>
            <div className="nb-seg ac-roles" role="tablist" aria-label="Give access as">{([["admin", "Admin"], ["department", "Department"]] as const).map(([k, l]) => <button type="button" key={k} role="tab" aria-selected={role === k} className={role === k ? "on" : ""} onClick={() => setRole(k)}>{l}</button>)}</div>
            {role === "admin" ? <p className="muted">Admins can see every complaint and reporter, change settings and manage accounts.</p> : <>
              <div><label className="label" htmlFor="ad">Department</label><select id="ad" className="field" value={dept} onChange={(e) => setDept(+e.target.value)}>{free.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}<option value={NEW}>+ Create a new department…</option></select>
                {free.length === 0 && <p className="muted" style={{ marginTop: 6 }}>Every department already has an account. Create a new one, or remove an account below first.</p>}</div>
              {dept === NEW && <div className="ac-new">
                <div><label className="label" htmlFor="an">Department name</label><input id="an" className="field" value={nn} onChange={(e) => setNn(e.target.value)} required minLength={3} maxLength={80} placeholder="e.g. Lahore Parks & Horticulture" /></div>
                <div><label className="label" htmlFor="ah">X handle (optional)</label><input id="ah" className="field" value={nh} onChange={(e) => setNh(e.target.value)} maxLength={40} placeholder="@LahoreParks" /></div>
                <div><label className="label" htmlFor="at">What does this department handle?</label><textarea id="at" className="field" rows={4} value={nd} onChange={(e) => setNd(e.target.value)} required minLength={20} maxLength={600} placeholder="Describe the problems it fixes, e.g. broken park lights, fallen trees, damaged benches." /><div className="muted ac-cnt">{nd.length}/600 · the AI uses this to send complaints to the right department</div></div>
              </div>}
              <p className="muted">One account runs the whole department. It sees and answers every complaint sent to it.</p>
            </>}
            <button className="btn lime sm ac-save" disabled={saving || (role === "admin" && u.role === "admin") || (role === "department" && dept !== NEW && dept === u.departmentId)}>{saving ? "Saving…" : role === "admin" ? (u.role === "admin" ? "Already an admin" : "Make admin") : dept === NEW ? "Create department and assign" : dept === u.departmentId ? "Already this department" : "Make department account"}</button>
          </form>
          <div className="ac-danger">
            {u.role !== "citizen" && <button type="button" className="btn ghost sm" onClick={() => demote()}>Remove {u.role === "admin" ? "admin" : "department"} access</button>}
            <button type="button" className="btn acct-out sm" onClick={() => del()}><UserX size={15} aria-hidden="true" /> Remove from website</button>
          </div></>}
      </div>}
    </section>

    <section className="card ac-c ac-wide" aria-label="Admins">
      <div className="nb-ph"><h2 className="db-h" style={{ margin: 0 }}><ShieldCheck size={18} aria-hidden="true" /> Admins <span className="nb-count">{admins.length}</span></h2></div>
      <ul className="db-list db-scroll ac-people" tabIndex={0}>{admins.map((a) => <li key={a.id}><div style={{ flex: 1, minWidth: 0 }}><b>{a.name}{a.id === me?.id ? " (you)" : ""}</b><div className="muted">{a.email}</div></div>
        <button type="button" className="btn ghost sm" onClick={() => demote(a)} disabled={a.id === me?.id} title={a.id === me?.id ? "You cannot change yourself" : "They keep a citizen account"}>Remove admin access</button>
        <button type="button" className="btn acct-out sm" onClick={() => del(a)} disabled={a.id === me?.id} title={a.id === me?.id ? "You cannot remove yourself" : "Delete from the website"}>Remove from website</button></li>)}</ul>
    </section>

    <section className="card ac-c" aria-label="Departments">
      <h2 className="db-h"><Building2 size={18} aria-hidden="true" /> Departments <span className="nb-count">{o.departments.length}</span></h2>
      <p className="muted ac-p">The description tells the AI what each department is responsible for. Keep it specific.</p>
      <ul className="ac-depts db-scroll" tabIndex={0}>{o.departments.map((d) => <Dept key={d.id} d={d} onSave={saveDesc} onDemote={(x) => demote(x)} onRemove={(x) => del(x)} />)}</ul>
    </section>

  </div>);
}
function Dept({ d, onSave, onDemote, onRemove }: { d: D; onSave: (d: D, t: string) => Promise<string>; onDemote: (u: U) => void; onRemove: (u: U) => void }) {
  const acct: U | null = d.account_id ? { id: d.account_id, name: d.account_name ?? d.account ?? "", email: d.account ?? "", role: "department", departmentId: d.id, department: d.name } : null;
  const [t, setT] = useState(d.description ?? ""); const [m, setM] = useState(""); const dirty = t.trim() !== (d.description ?? "");
  useEffect(() => setT(d.description ?? ""), [d.description]);
  return <li className="ac-dept"><div className="ac-dh"><b>{d.name}</b><span className="muted">{d.account ?? "No account yet"}{d.staff > 1 ? ` +${d.staff - 1} more` : ""}</span></div>
    <textarea className="field" rows={3} value={t} onChange={(e) => { setT(e.target.value); setM(""); }} maxLength={600} placeholder="No description yet. Add what this department handles." aria-label={`Description for ${d.name}`} />
    <div className="ac-df"><span className={m ? "err" : "muted"} role="status">{m || (d.description ? `${t.length}/600` : "Missing")}</span><button type="button" className="btn primary sm" disabled={!dirty} onClick={async () => setM(await onSave(d, t))}>Save description</button></div>
    {acct ? <div className="ac-da"><button type="button" className="btn ghost sm" onClick={() => onDemote(acct)}>Remove access</button><button type="button" className="btn acct-out sm" onClick={() => onRemove(acct)}>Remove from website</button></div>
      : <div className="ac-da ac-none"><button type="button" className="btn lime sm" onClick={() => { const i = document.getElementById("ac-email") as HTMLInputElement | null; i?.scrollIntoView({ behavior: "smooth", block: "center" }); i?.focus(); }}>Give this department an account</button><p className="muted">Search the person's email above, choose Department, then pick {d.name}.</p></div>}</li>;
}
export default function Access() { return <Shell><p className="muted">Admin</p><h1 className="d">Access</h1><Gate roles={["admin"]}><Body /></Gate></Shell>; }
