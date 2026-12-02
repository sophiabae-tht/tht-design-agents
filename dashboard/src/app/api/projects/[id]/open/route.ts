import { startProjectSession } from "@/lib/store";

/** Open a plain Claude Code session for this project on Sophia's Mac (cmux, or Terminal). The queue runner opens it with THT_PROJECT set, so it files under the project. */
export async function POST(_request: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  try {
    const item = await startProjectSession(id, true);
    return Response.json({ ok: true, id: item.id });
  } catch (e) {
    return Response.json({ error: (e as Error).message }, { status: 400 });
  }
}
