import { Suspense } from "react";
import Dashboard from "@/components/Dashboard";

async function WithTicket({ searchParams }: { searchParams: Promise<{ t?: string }> }) {
  const { t } = await searchParams;
  return <Dashboard initialTicket={t || undefined} />;
}

export default function Home({ searchParams }: { searchParams: Promise<{ t?: string }> }) {
  return (
    <Suspense fallback={<div className="login">Loading…</div>}>
      <WithTicket searchParams={searchParams} />
    </Suspense>
  );
}
