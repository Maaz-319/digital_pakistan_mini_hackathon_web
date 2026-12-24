"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Ring } from "./Ring";
import { useAuth } from "./Auth";
import { User } from "lucide-react";
import { NotifMenu } from "@/components/NotifMenu";
import { LANDING, accountHome } from "@/lib/home";

const links = [["/how-it-works", "How it works"], ["/city", "City data"], ["/departments", "Departments"], ["/faq", "FAQ"], ["/about", "About"], ["/contact", "Contact"]];

/** The tabs a signed-in user sees inside the app. */
const tabsFor = (me: { role: string; isHead?: boolean }): string[][] =>
  me.role === "citizen" ? [["/dashboard", "Dashboard"], ["/nearby", "Nearby"], ["/mine", "My complaints"]]
  : me.role === "department" ? [["/dashboard", "Dashboard"], ["/desk", "Complaints"]]
  : [["/dashboard", "Admin Dashboard"], ["/nearby", "Nearby"], ["/mine", "My complaints"], ["/admin", "Admin"], ["/access", "Access"]];

/** `account` is only for the signed-in app screens. Public pages (landing, city data and so on) always show the same logged-out bar. */
export function SiteNav({ dark = false, account = false }: { dark?: boolean; account?: boolean }) {
  const p = usePathname(); const auth = useAuth(); const me = account ? auth.me : null; const { unread, logout } = auth; const nav = me ? tabsFor(me) : links; const on = (h: string) => (p === h || p.startsWith(h + "/") ? "page" : undefined);
  const [hide, setHide] = useState(false); const [scrolled, setScrolled] = useState(false); const [open, setOpen] = useState(false);
  useEffect(() => {
    let y = 0; const f = () => { const n = scrollY; setHide(n > y && n > 400 && !open); setScrolled(n > 30); y = n; };
    addEventListener("scroll", f, { passive: true }); return () => removeEventListener("scroll", f);
  }, [open]);
  useEffect(() => setOpen(false), [p]);
  return (
    <header className={`sn ${me ? "sn-acct" : ""} ${hide ? "hide" : ""} ${scrolled ? "sc" : ""} ${dark && !scrolled ? "onDark" : ""}`}>
      <Link href={LANDING} className="sn-logo" aria-label="Fixly home"><Ring step={3} size={30} tone={dark && !scrolled ? "lime" : "pine"} animate={false} label="" text="" /><span>Fixly</span></Link>
      <nav className="sn-links" aria-label="Main">
        {nav.map(([h, e]) => <Link key={h} href={h} aria-current={on(h)}>{e}</Link>)}
      </nav>
      <div className="sn-act">
        {me && <NotifMenu />}
        {me ? <Link href="/account" className="sn-prof" aria-current={on("/account")} aria-label="Profile"><span aria-hidden="true"><User size={16} /></span>{me.name.split(" ")[0]}</Link>
          : <Link href={auth.me ? accountHome(auth.me.role) : "/login"} className="sn-login">Log in</Link>}
        {(!me || me.role === "citizen" || me.role === "admin") && <Link href={auth.me ? (auth.me.role === "department" ? accountHome(auth.me.role) : "/report") : "/login?next=%2Freport"} className="btn lime sm">Report an issue</Link>}
        <button className="sn-burger" aria-expanded={open} aria-label="Menu" onClick={() => setOpen(!open)}><i /><i /></button>
      </div>
      {open && <div className="sn-sheet">{me
        ? <>{nav.map(([h, e]) => <Link key={h} href={h}>{e}</Link>)}<Link href="/alerts">Notifications{unread ? ` (${unread})` : ""}</Link><Link href="/account">Profile</Link>{(me.role === "citizen" || me.role === "admin") && <Link href="/report">Report an issue</Link>}<button onClick={logout} style={{ textAlign: "start", padding: "16px 18px", font: "inherit", fontWeight: 600, fontSize: 18, background: "none", border: 0, color: "inherit" }}>Log out</button></>
        : <>{links.map(([h, e]) => <Link key={h} href={h}>{e}</Link>)}<Link href={auth.me ? accountHome(auth.me.role) : "/login"}>Open the app</Link><Link href={auth.me ? accountHome(auth.me.role) : "/login"}>Log in</Link></>}</div>}
    </header>
  );
}
export function SiteFooter() {
  const { me } = useAuth();
  return (
    <footer className="sf">
      <div className="wrap sf-grid">
        <div><span className="sn-logo" style={{ color: "#fff" }}><Ring step={4} size={34} tone="lime" animate={false} label="" text="" /><span>Fixly</span></span>
          <p>An independent civic platform. Not a government service. Starting in Lahore.</p>
          <p className="sf-copy">© 2026 Fixly. All rights reserved.</p></div>
        <nav aria-label="Footer"><b>Explore</b><Link href="/how-it-works">How it works</Link><Link href="/city">City data</Link><Link href="/departments">Departments</Link><Link href="/faq">FAQ</Link><Link href={me ? accountHome(me.role) : "/login"}>Open the app</Link></nav>
        <nav aria-label="Legal"><b>Fixly</b><Link href="/about">About</Link><Link href="/contact">Contact</Link><Link href="/privacy">Privacy</Link><Link href="/terms">Terms</Link><Link href={me ? accountHome(me.role) : "/login"}>Log in</Link></nav>
      </div>
      <div className="sf-sky" aria-hidden="true" />
    </footer>
  );
}
export function PageHead({ title, lead, children }: { title: string; lead: string; children?: React.ReactNode }) {
  return (
    <section className="ph2" aria-label="Page title"><div className="wrap"><h1>{title.split(/\[\[|\]\]/).map((t, i) => (i % 2 ? <em key={i}>{t}</em> : t))}</h1><p>{lead}</p>{children}</div></section>
  );
}
