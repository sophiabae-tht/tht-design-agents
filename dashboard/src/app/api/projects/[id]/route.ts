import { renameProject, setProjectSteps, setWorkFile } from "@/lib/store";

/** { name } to rename, { workFile } to change the work file ("" resets it to the [SB] file), { steps } to choose what /pipeline runs. */
export async function PATCH(request: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const body = (await request.json().catch(() => ({}))) as { name?: string; workFile?: string; steps?: unknown };
  try {
    if (body.steps !== undefined) await setProjectSteps(id, body.steps);
    else if (typeof body.workFile === "string") await setWorkFile(id, body.workFile);
    else await renameProject(id, String(body.name ?? ""));
    return Response.json({ ok: true });
  } catch (e) {
    return Response.json({ error: (e as Error).message }, { status: 400 });
  }
}
