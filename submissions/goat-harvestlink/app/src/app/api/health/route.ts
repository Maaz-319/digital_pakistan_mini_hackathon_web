import { connection } from "next/server";
import { createPublicClient } from "@/lib/supabase/public";

const TIMEOUT_MS = 5000;

export async function GET(): Promise<Response> {
  await connection();
  const { data, error } = await createPublicClient()
    .from("crops")
    .select("code")
    .limit(1)
    .abortSignal(AbortSignal.timeout(TIMEOUT_MS));

  const isHealthy = !error && data.length === 1;
  return Response.json(
    { status: isHealthy ? "ok" : "error" },
    { status: isHealthy ? 200 : 503, headers: { "Cache-Control": "no-store" } },
  );
}
