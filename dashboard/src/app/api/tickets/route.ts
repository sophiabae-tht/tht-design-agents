import { addTicket } from "@/lib/store";

export async function POST(request: Request) {
  const { id } = (await request.json().catch(() => ({}))) as { id?: string };
  try {
    await addTicket(String(id ?? "").trim().toUpperCase());
    return Response.json({ ok: true });
  } catch (e) {
    return Response.json({ error: (e as Error).message }, { status: 400 });
  }
}
