import { addLinks, removeLink } from "@/lib/store";

type Ctx = { params: Promise<{ id: string }> };

/** Add one or more links: { links: "DES-123\nhttps://www.figma.com/design/..." } */
export async function POST(request: Request, ctx: Ctx) {
  const { id } = await ctx.params;
  const { links } = (await request.json().catch(() => ({}))) as { links?: string };
  try {
    await addLinks(id, String(links ?? ""));
    return Response.json({ ok: true });
  } catch (e) {
    return Response.json({ error: (e as Error).message }, { status: 400 });
  }
}

/** Remove one link: DELETE ?link=<link ID> */
export async function DELETE(request: Request, ctx: Ctx) {
  const { id } = await ctx.params;
  const link = new URL(request.url).searchParams.get("link") ?? "";
  try {
    await removeLink(id, link);
    return Response.json({ ok: true });
  } catch (e) {
    return Response.json({ error: (e as Error).message }, { status: 400 });
  }
}
