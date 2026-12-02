import { renameProject, setWorkFile } from "@/lib/store";

/** { name } to rename, { workFile } to change the work file ("" resets it to the [SB] file). */
export async function PATCH(request: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const body = (await request.json().catch(() => ({}))) as { name?: string; workFile?: string };
  try {
    if (typeof body.workFile === "string") await setWorkFile(id, body.workFile);
    else await renameProject(id, String(body.name ?? ""));
    return Response.json({ ok: true });
  } catch (e) {
    return Response.json({ error: (e as Error).message }, { status: 400 });
  }
}
