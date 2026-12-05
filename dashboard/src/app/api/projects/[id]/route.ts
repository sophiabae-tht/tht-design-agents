import { deleteProject, renameProject, setFormats, setProjectSteps, setRunMode, setWorkFile } from "@/lib/store";

/** { name } to rename, { workFile } to change the work file ("" resets it to the [SB] file), { steps } to choose what /pipeline runs, { runMode } for Accept edits or Auto, { formats } for what the adapter makes. */
export async function PATCH(request: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const body = (await request.json().catch(() => ({}))) as { name?: string; workFile?: string; steps?: unknown; runMode?: unknown; formats?: unknown };
  try {
    if (body.formats !== undefined) await setFormats(id, body.formats);
    else if (body.runMode !== undefined) await setRunMode(id, body.runMode);
    else if (body.steps !== undefined) await setProjectSteps(id, body.steps);
    else if (typeof body.workFile === "string") await setWorkFile(id, body.workFile);
    else await renameProject(id, String(body.name ?? ""));
    return Response.json({ ok: true });
  } catch (e) {
    return Response.json({ error: (e as Error).message }, { status: 400 });
  }
}

/** Delete an archived project for good, with its sessions and activity. */
export async function DELETE(_request: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  try {
    await deleteProject(id);
    return Response.json({ ok: true });
  } catch (e) {
    return Response.json({ error: (e as Error).message }, { status: 400 });
  }
}
