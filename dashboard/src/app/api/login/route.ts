import { COOKIE, passwordOk, sessionToken } from "@/lib/auth";

export async function POST(request: Request) {
  const form = await request.formData();
  const ok = passwordOk(String(form.get("password") ?? ""));
  const token = await sessionToken();
  const url = new URL(ok && token ? "/" : "/login?error=1", request.url);
  const res = Response.redirect(url, 303);
  if (!ok || !token) return res;
  const headers = new Headers(res.headers);
  headers.append(
    "Set-Cookie",
    `${COOKIE}=${token}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${60 * 60 * 24 * 30}`,
  );
  return new Response(null, { status: 303, headers });
}
