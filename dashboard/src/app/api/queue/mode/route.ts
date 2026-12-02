import { setQueueMode } from "@/lib/store";

/** { mode: "auto" | "manual" | "paused" } */
export async function POST(request: Request) {
  const { mode } = (await request.json().catch(() => ({}))) as { mode?: string };
  if (mode !== "auto" && mode !== "manual" && mode !== "paused")
    return Response.json({ error: "mode must be auto, manual or paused" }, { status: 400 });
  await setQueueMode(mode);
  return Response.json({ ok: true, mode });
}
