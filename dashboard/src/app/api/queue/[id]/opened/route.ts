import { bearerOk } from "@/lib/auth";
import { markOpened } from "@/lib/store";

/** Queue runner only (bearer token): { openedIn: "cmux" | "terminal", note? } after it opens a claimed item. */
export async function POST(request: Request, ctx: { params: Promise<{ id: string }> }) {
  if (!bearerOk(request)) return Response.json({ error: "unauthorized" }, { status: 401 });
  const { id } = await ctx.params;
  const body = (await request.json().catch(() => ({}))) as { openedIn?: unknown; note?: unknown };
  try {
    await markOpened(id, body.openedIn, body.note);
    return Response.json({ ok: true });
  } catch (e) {
    return Response.json({ error: (e as Error).message }, { status: 400 });
  }
}
