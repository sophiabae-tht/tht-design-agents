import { enqueue } from "@/lib/store";

export async function POST(request: Request) {
  const { ticket, command, args } = (await request.json().catch(() => ({}))) as {
    ticket?: string;
    command?: string;
    args?: string;
  };
  try {
    const item = await enqueue(String(ticket ?? ""), String(command ?? ""), args?.trim() || undefined);
    return Response.json({ item });
  } catch (e) {
    return Response.json({ error: (e as Error).message }, { status: 400 });
  }
}
