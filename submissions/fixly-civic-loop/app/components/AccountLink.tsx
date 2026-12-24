"use client";
import Link from "next/link";
import { useAuth } from "./Auth";
import { accountHome } from "@/lib/home";

/** A link that opens the signed-in user's own account (citizen, department or admin), or the login page when nobody is signed in. */
export function AccountLink({ className, style, children }: { className?: string; style?: React.CSSProperties; children: React.ReactNode }) {
  const { me } = useAuth();
  return <Link href={me ? accountHome(me.role) : "/login"} className={className} style={style}>{children}</Link>;
}
