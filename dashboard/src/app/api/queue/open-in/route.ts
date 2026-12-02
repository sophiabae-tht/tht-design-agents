import { setOpenIn } from "@/lib/store";

/** { openIn: "cmux" | "terminal" } */
export async function POST(request: Request) {
  const { openIn } = (await request.json().catch(() => ({}))) as { openIn?: string };
  if (openIn !== "cmux" && openIn !== "terminal") return Response.json({ error: "openIn must be cmux or terminal" }, { status: 400 });
  await setOpenIn(openIn);
  return Response.json({ ok: true, openIn });
}
