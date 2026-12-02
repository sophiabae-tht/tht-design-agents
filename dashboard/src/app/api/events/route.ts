import { bearerOk } from "@/lib/auth";
import { ingest } from "@/lib/store";
import type { IncomingEvent } from "@/lib/types";

export async function POST(request: Request) {
  if (!bearerOk(request)) return Response.json({ error: "unauthorized" }, { status: 401 });
  let body: IncomingEvent;
  try {
    body = (await request.json()) as IncomingEvent;
  } catch {
    return Response.json({ error: "bad json" }, { status: 400 });
  }
  if (!body?.event || !body?.sessionId || typeof body.sessionId !== "string" || body.sessionId.length > 100) {
    return Response.json({ error: "event and sessionId are required" }, { status: 400 });
  }
  await ingest(body);
  return Response.json({ ok: true });
}
