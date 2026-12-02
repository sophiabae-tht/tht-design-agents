import { moveQueued } from "@/lib/store";

/** { to: "up" | "down" | "top" } or { to: "index", index } for drag and drop */
export async function POST(request: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const { to, index } = (await request.json().catch(() => ({}))) as { to?: string; index?: number };
  if (to !== "up" && to !== "down" && to !== "top" && to !== "index")
    return Response.json({ error: "to must be up, down, top or index" }, { status: 400 });
  try {
    await moveQueued(id, to, Number(index) || 0);
    return Response.json({ ok: true });
  } catch (e) {
    return Response.json({ error: (e as Error).message }, { status: 400 });
  }
}
