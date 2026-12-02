import { createProject } from "@/lib/store";

/** Create a project: { name?, links? } where links is any mix of Linear ticket IDs and Figma links. */
export async function POST(request: Request) {
  const { name, links } = (await request.json().catch(() => ({}))) as { name?: string; links?: string };
  try {
    const id = await createProject(name, String(links ?? ""));
    return Response.json({ ok: true, id });
  } catch (e) {
    return Response.json({ error: (e as Error).message }, { status: 400 });
  }
}
