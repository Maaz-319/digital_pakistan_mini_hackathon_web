"use client";
import { useEffect, useState } from "react";

/** The public numbers, as the API returns them. Both the home page and the city page render from this. */
export type LiveStats = {
  asOf: string; since: string;
  rules: { answerHours: number; dailyLimit: number; overdueUpvotes: number; fast: boolean };
  totals: { registered: number; confirmed: number; closedByAdmin: number; inProgress: number; waiting: number };
  categories: readonly (readonly [string, number])[];
  hotspots: { name: string; n: number; prev: number; topCategory: string | null; daily: number[] }[];
  weekTotal: number;
  severity: Record<"Low" | "Medium" | "High" | "Urgent", number>;
};

/** Starts from the server-rendered numbers, then asks the API again every hour while the tab is visible. */
export function useLiveStats(initial: LiveStats, every = 60 * 60 * 1000) {
  const [data, setData] = useState(initial);
  const [live, setLive] = useState(true);
  useEffect(() => {
    let stop = false;
    const pull = async () => {
      if (document.hidden) return;
      try { const r = await fetch("/api/stats", { cache: "no-store" }); if (!r.ok) throw 0; const j = await r.json(); if (!stop) { setData(j); setLive(true); } }
      catch { if (!stop) setLive(false); }
    };
    const id = setInterval(pull, every); document.addEventListener("visibilitychange", pull);
    return () => { stop = true; clearInterval(id); document.removeEventListener("visibilitychange", pull); };
  }, [every]);
  return { data, live };
}
