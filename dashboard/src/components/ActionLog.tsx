"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { CheckCircle, CircleDashed, CircleNotch, Hourglass, XCircle, type Icon } from "@phosphor-icons/react";
import type { AgentAction, Session } from "@/lib/types";
import { clock, duration } from "./shared";

type Shown = AgentAction["status"] | "noResult";

const STATUS: Record<Shown, { label: string; icon: Icon; cls: string }> = {
  running: { label: "Running", icon: CircleNotch, cls: "running" },
  waiting: { label: "Waiting on you", icon: Hourglass, cls: "waiting" },
  done: { label: "Done", icon: CheckCircle, cls: "done" },
  failed: { label: "Failed", icon: XCircle, cls: "failed" },
  noResult: { label: "No result (denied or interrupted)", icon: CircleDashed, cls: "noResult" },
};
const ORDER: Shown[] = ["running", "waiting", "failed", "done", "noResult"];

/**
 * Every tool call in one session, newest first, each with its live status: running, waiting on Sophia, done
 * (with how long it took) or failed (with the error). Filter by who made it: the main session or one agent run.
 */
export default function ActionLog({ s, now }: { s: Session; now: number }) {
  const active = ["starting", "running", "waiting"].includes(s.status) && !s.stale;
  const [data, setData] = useState<{ actions: AgentAction[]; trimmed: boolean } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [who, setWho] = useState<string>("all");

  const load = useCallback(async () => {
    try {
      const res = await fetch(`/api/sessions/${encodeURIComponent(s.id)}/actions`, { cache: "no-store" });
      if (!res.ok) throw new Error((await res.json().catch(() => ({})))?.error ?? `HTTP ${res.status}`);
      setData(await res.json());
      setError(null);
    } catch (e) {
      setError((e as Error).message);
    }
  }, [s.id]);

  // Load on open and whenever the session's update time moves; poll every 2s while it works.
  useEffect(() => {
    const first = setTimeout(load, 0);
    const id = active ? setInterval(() => !document.hidden && load(), 2000) : undefined;
    return () => {
      clearTimeout(first);
      if (id) clearInterval(id);
    };
  }, [active, load, s.updatedAt]);

  const actions = useMemo(() => data?.actions ?? [], [data]);
  // A call still "running" after its agent or session stopped never got a result.
  const shown = (a: AgentAction): Shown => {
    if (a.status !== "running" && a.status !== "waiting") return a.status;
    const run = a.agentId ? s.agents.find((r) => r.id === a.agentId) : undefined;
    const ownerDone = run ? run.status !== "running" : !active;
    return ownerDone ? "noResult" : a.status;
  };

  // Who made the calls: the main session, then each agent run in the order it started.
  const groups = useMemo(() => {
    const g = new Map<string, { key: string; label: string; count: number }>();
    for (const a of actions) {
      const key = a.agentId ?? "main";
      const run = a.agentId ? s.agents.find((r) => r.id === a.agentId) : undefined;
      const label = a.agentId ? (run?.type ?? a.agent ?? "agent") : "Main session";
      const cur = g.get(key) ?? { key, label, count: 0 };
      cur.count++;
      g.set(key, cur);
    }
    // Tell apart two runs of the same agent: designer, designer (2).
    const seen = new Map<string, number>();
    for (const v of g.values()) {
      const n = (seen.get(v.label) ?? 0) + 1;
      seen.set(v.label, n);
      if (n > 1) v.label = `${v.label} (${n})`;
    }
    return [...g.values()];
  }, [actions, s.agents]);

  const filtered = actions.filter((a) => who === "all" || (a.agentId ?? "main") === who);
  const tally = new Map<Shown, number>();
  for (const a of filtered) tally.set(shown(a), (tally.get(shown(a)) ?? 0) + 1);
  const labelOf = (a: AgentAction) => groups.find((g) => g.key === (a.agentId ?? "main"))?.label;

  if (error && !data) return <p className="t-tiny c-weaker">Couldn&apos;t load actions: {error}</p>;
  if (!data) return <p className="t-tiny c-weaker">Loading actions…</p>;
  if (!actions.length) return <p className="t-tiny c-weaker">No actions recorded yet. Sessions report each tool call from now on.</p>;

  return (
    <div className="actionLog">
      {groups.length > 1 ? (
        <div className="actionFilter" role="group" aria-label="Show actions by">
          <button className={`btn xs ${who === "all" ? "on" : ""}`} aria-pressed={who === "all"} onClick={() => setWho("all")}>
            All <span className="c-weaker">{actions.length}</span>
          </button>
          {groups.map((g) => (
            <button key={g.key} className={`btn xs ${who === g.key ? "on" : ""}`} aria-pressed={who === g.key} onClick={() => setWho(g.key)}>
              {g.label} <span className="c-weaker">{g.count}</span>
            </button>
          ))}
        </div>
      ) : null}

      <p className="t-tiny c-weak actionTally">
        {ORDER.filter((k) => tally.get(k)).map((k) => `${tally.get(k)} ${STATUS[k].label.toLowerCase().replace(/ \(.*\)$/, "")}`).join(" · ")}
      </p>

      <ol className="actionList" aria-live="polite">
        {[...filtered].reverse().map((a) => {
          const st = shown(a);
          const meta = STATUS[st];
          const I = meta.icon;
          const took = a.endedAt ? duration(a.endedAt - a.ts) : st === "running" || st === "waiting" ? `${duration(now - a.ts)} so far` : undefined;
          return (
            <li key={a.id} className={`actionRow ${meta.cls}`}>
              <span className={`actionIcon ${meta.cls}`} title={meta.label} aria-label={meta.label}>
                <I size={14} weight={st === "done" || st === "failed" ? "fill" : "bold"} />
              </span>
              <span className="actionBody">
                <span className="t-tiny c-strong">
                  {a.tool}
                  {who === "all" && groups.length > 1 ? <span className="c-weaker"> · {labelOf(a)}</span> : null}
                </span>
                {a.detail ? <span className="t-tiny c-weak actionDetail">{a.detail}</span> : null}
                {st === "failed" && a.error ? <span className="t-tiny actionError">{a.error}</span> : null}
              </span>
              <span className="t-tiny c-weaker actionWhen">
                <time dateTime={new Date(a.ts).toISOString()}>{clock(a.ts)}</time>
                {took ? <span>{took}</span> : null}
              </span>
            </li>
          );
        })}
      </ol>
      {data.trimmed ? <p className="t-tiny c-weaker">Older actions in this session aren&apos;t kept.</p> : null}
    </div>
  );
}
