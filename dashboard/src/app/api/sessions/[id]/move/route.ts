import { createProject, moveSession } from "@/lib/store";

/** File a session under a project: { project } for an existing one, or { newName } to start one. */
export async function POST(request: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const body = (await request.json().catch(() => ({}))) as { project?: string; newName?: string };
  try {
    const pid = typeof body.newName === "string" ? await createProject(body.newName, "") : String(body.project ?? "");
    await moveSession(id, pid);
    return Response.json({ ok: true, project: pid });
  } catch (e) {
    return Response.json({ error: (e as Error).message }, { status: 400 });
  }
}
