import { createProject, startProjectSession } from "@/lib/store";

/**
 * Create a project: { name?, links?, workFile?, open? } where links is any mix of Linear ticket IDs and Figma links.
 * open: also queue a session for it right away (/intake with links, a plain session without).
 */
export async function POST(request: Request) {
  const { name, links, workFile, open } = (await request.json().catch(() => ({}))) as { name?: string; links?: string; workFile?: string; open?: boolean };
  try {
    const id = await createProject(name, String(links ?? ""), workFile);
    const started = open ? (await startProjectSession(id)).command : undefined;
    return Response.json({ ok: true, id, started });
  } catch (e) {
    return Response.json({ error: (e as Error).message }, { status: 400 });
  }
}
