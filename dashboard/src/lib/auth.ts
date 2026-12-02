export const COOKIE = "tad_session";

async function sha256Hex(input: string): Promise<string> {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(input));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

function safeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

/** Cookie value for a signed-in browser. Changes if the password or secret changes. */
export async function sessionToken(): Promise<string | null> {
  const pw = process.env.DASHBOARD_PASSWORD;
  const secret = process.env.AUTH_SECRET;
  if (!pw || !secret) return null;
  return sha256Hex(`${pw}:${secret}`);
}

export async function cookieOk(value: string | undefined): Promise<boolean> {
  const expected = await sessionToken();
  return !!expected && !!value && safeEqual(value, expected);
}

export function passwordOk(input: string): boolean {
  const pw = process.env.DASHBOARD_PASSWORD;
  return !!pw && safeEqual(input, pw);
}

/** Machine callers (the reporting hook and the queue runner) send Authorization: Bearer <INGEST_TOKEN>. */
export function bearerOk(req: Request): boolean {
  const token = process.env.INGEST_TOKEN;
  const header = req.headers.get("authorization") ?? "";
  return !!token && header.startsWith("Bearer ") && safeEqual(header.slice(7), token);
}
