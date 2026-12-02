import { getState } from "@/lib/store";


export async function GET(request: Request) {
  const ticket = new URL(request.url).searchParams.get("ticket") ?? undefined;
  return Response.json(await getState(ticket));
}
