import { bearerOk } from "@/lib/auth";
import { claim } from "@/lib/store";


export async function POST(request: Request) {
  if (!bearerOk(request)) return Response.json({ error: "unauthorized" }, { status: 401 });
  const { max } = (await request.json().catch(() => ({}))) as { max?: number };
  const limit = Math.min(Math.max(Number(max) || 3, 1), 8);
  return Response.json({ item: await claim(limit) });
}
