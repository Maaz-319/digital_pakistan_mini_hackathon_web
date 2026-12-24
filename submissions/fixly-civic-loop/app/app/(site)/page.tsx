import { redirect } from "next/navigation";
import { Home } from "@/components/Home";
import { stats } from "@/lib/server/service";
import { currentUser } from "@/lib/server/auth";
import { accountHome } from "@/lib/home";
export const dynamic = "force-dynamic";
/** Signed-in people who open the site go straight to their account. The logo links to /?landing, which shows this page anyway. */
export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  if (!("landing" in sp)) { const u = await currentUser(); if (u) redirect(accountHome(u.role)); }
  return <Home data={stats()} />;
}
