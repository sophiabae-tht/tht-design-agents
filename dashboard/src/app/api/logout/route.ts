import { COOKIE } from "@/lib/auth";

export async function POST(request: Request) {
  const headers = new Headers({ Location: new URL("/login", request.url).toString() });
  headers.append("Set-Cookie", `${COOKIE}=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0`);
  return new Response(null, { status: 303, headers });
}
