import { holdQueued } from "@/lib/store";

/** Pause or resume one queued step: { held: true | false } */
export async function POST(request: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const { held } = (await request.json().catch(() => ({}))) as { held?: boolean };
  try {
    await holdQueued(id, !!held);
    return Response.json({ ok: true });
  } catch (e) {
    return Response.json({ error: (e as Error).message }, { status: 400 });
  }
}
