import { setArchived } from "@/lib/store";

/** { archived: true } archives the project; { archived: false } restores it. */
export async function POST(request: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const body = (await request.json().catch(() => ({}))) as { archived?: boolean };
  try {
    await setArchived(id, body.archived !== false);
    return Response.json({ ok: true });
  } catch (e) {
    return Response.json({ error: (e as Error).message }, { status: 400 });
  }
}
