"use client";
import Link from "next/link";
import { useAuth } from "./Auth";
import { accountHome } from "@/lib/home";

/** "Report an issue" on public pages: citizens (and signed-out visitors) go to the form, staff and admins to their own account. */
export function ReportLink({ className, style, children }: { className?: string; style?: React.CSSProperties; children: React.ReactNode }) {
  const { me } = useAuth();
  return <Link href={me ? (me.role === "department" ? accountHome(me.role) : "/report") : "/login?next=%2Freport"} className={className} style={style}>{children}</Link>;
}
