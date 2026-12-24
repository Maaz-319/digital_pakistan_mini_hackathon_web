"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, MapPin, ClipboardList, Plus } from "lucide-react";
import { SiteNav } from "./SiteChrome";
import { useAuth, VerifyBanner } from "./Auth";

export function Shell({ children }: { children: React.ReactNode }) {
  const p = usePathname(); const { me } = useAuth();
  const on = (h: string) => (p === h || p.startsWith(h + "/") ? "on" : "");
  return (
    <div className="app light">
      <SiteNav account />
      <main id="main" className="page" style={{ paddingTop: 100 }}><div className="wrap"><VerifyBanner />{children}</div></main>
      {(!me || me.role === "citizen" || me.role === "admin") && <nav className="mobtab" aria-label="Primary">
        <Link href="/?landing" aria-label="Home"><Home size={18} /></Link>
        <Link href="/nearby" className={on("/nearby")}><MapPin size={18} />&nbsp;Nearby</Link>
        <Link href="/report" className="rep"><Plus size={16} /> Report</Link>
        <Link href="/mine" className={on("/mine")}><ClipboardList size={18} />&nbsp;Mine</Link>
      </nav>}
    </div>
  );
}
