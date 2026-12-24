import { currentUser } from "@/lib/server/auth";
import { photoAccess } from "@/lib/server/service";
import { readPhoto } from "@/lib/server/photos";
export async function GET(_r: Request, ctx: { params: Promise<{ id: string }> }) {
  const file = photoAccess((await ctx.params).id, await currentUser());
  if (!file) return new Response("Not found", { status: 404 });
  return new Response(new Uint8Array(await readPhoto(file)), { headers: { "Content-Type": "image/jpeg", "Cache-Control": "private, max-age=60", "X-Content-Type-Options": "nosniff" } });
}
