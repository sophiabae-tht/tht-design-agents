import { Suspense } from "react";

async function ErrorNote({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  return error ? <p className="error">That password didn&apos;t match.</p> : null;
}

export default function Login({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  return (
    <main className="login">
      <form className="glass loginCard" method="post" action="/api/login">
        <p className="eyebrow">THT Design Agents</p>
        <h1>Sign in</h1>
        <label htmlFor="password">Password</label>
        <input id="password" name="password" type="password" autoComplete="current-password" required autoFocus />
        <Suspense fallback={null}>
          <ErrorNote searchParams={searchParams} />
        </Suspense>
        <button type="submit" className="btn primary">Open dashboard</button>
      </form>
    </main>
  );
}
