import { getActions } from "@/lib/store";

/** A session's tool calls with their live status, for the run card's action list. Needs the sign-in cookie (proxy). */
export async function GET(_request: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  if (!id || id.length > 100) return Response.json({ error: "bad session id" }, { status: 400 });
  return Response.json(await getActions(id));
}
