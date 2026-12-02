import { NextResponse, type NextRequest } from "next/server";
import { COOKIE, cookieOk } from "@/lib/auth";

// Machine endpoints check their own bearer token; everything else needs the sign-in cookie.
const PUBLIC = ["/login", "/api/login", "/api/events", "/api/queue/claim", "/api/projects/steps"];

/** Machine endpoints that check the bearer token themselves. */
const PUBLIC_PATTERNS = [/^\/api\/queue\/[0-9a-f-]{36}\/opened$/];

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  if (PUBLIC.some((p) => pathname === p) || PUBLIC_PATTERNS.some((re) => re.test(pathname))) return NextResponse.next();
  if (await cookieOk(request.cookies.get(COOKIE)?.value)) return NextResponse.next();
  if (pathname.startsWith("/api/")) return Response.json({ error: "Sign in first" }, { status: 401 });
  const url = request.nextUrl.clone();
  url.pathname = "/login";
  url.search = "";
  return NextResponse.redirect(url);
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|icon.svg).*)"],
};
