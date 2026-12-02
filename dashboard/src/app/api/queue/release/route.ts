import { releaseNext } from "@/lib/store";

/** Manual mode: start the next { count } queued steps. */
export async function POST(request: Request) {
  const { count } = (await request.json().catch(() => ({}))) as { count?: number };
  const released = await releaseNext(Number(count) || 1);
  return Response.json({ ok: true, released });
}
