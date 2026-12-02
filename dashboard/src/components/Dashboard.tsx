"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  NO_TICKET,
  PIPELINE,
  type ActivityEvent,
  type QueueItem,
  type Session,
  type TicketSummary,
} from "@/lib/types";

interface State {
  now: number;
  tickets: TicketSummary[];
  needsYou: Session[];
  runningCount: number;
  queued: QueueItem[];
  detail?: { id: string; sessions: Session[]; events: ActivityEvent[]; queue: QueueItem[] };
}

const MAX_PARALLEL = 3; // keep in sync with the queue runner's QUEUE_MAX

const STATUS_LABEL: Record<string, string> = {
  starting: "Starting",
  running: "Working",
  waiting: "Needs you",
  idle: "Done for now",
  ended: "Ended",
  failed: "Failed",
  queued: "Queued",
  launched: "Opening",
  stale: "Quiet 30 min+",
  none: "No runs yet",
};

function ago(ts: number, now: number) {
  const s = Math.max(0, Math.round((now - ts) / 1000));
  if (s < 60) return `${s}s ago`;
  const m = Math.round(s / 60);
  if (m < 60) return `${m}m ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h}h ago`;
  return `${Math.round(h / 24)}d ago`;
}

function clock(ts: number) {
  return new Date(ts).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
}

function statusOf(s: Session) {
  return s.stale ? "stale" : s.status;
}

function ticketName(id: string) {
  return id === NO_TICKET ? "No ticket" : id;
}

function Pill({ status }: { status: string }) {
  return <span className={`pill ${status}`}>{STATUS_LABEL[status] ?? status}</span>;
}

export default function Dashboard({ initialTicket }: { initialTicket?: string }) {
  const [state, setState] = useState<State | null>(null);
  const [selected, setSelected] = useState<string | undefined>(initialTicket);
  const [newTicket, setNewTicket] = useState("");
  const [adaptArgs, setAdaptArgs] = useState("");
  const [toast, setToast] = useState<{ text: string; err?: boolean } | null>(null);
  const [loadError, setLoadError] = useState(false);

  const load = useCallback(async () => {
    try {
      const res = await fetch(`/api/state${selected ? `?ticket=${encodeURIComponent(selected)}` : ""}`, { cache: "no-store" });
      if (res.status === 401) {
        window.location.href = "/login";
        return;
      }
      setState(await res.json());
      setLoadError(false);
    } catch {
      setLoadError(true);
    }
  }, [selected]);

  useEffect(() => {
    const first = setTimeout(load, 0);
    const id = setInterval(load, 4000);
    return () => {
      clearTimeout(first);
      clearInterval(id);
    };
  }, [load]);

  useEffect(() => {
    if (!toast) return;
    const id = setTimeout(() => setToast(null), 3500);
    return () => clearTimeout(id);
  }, [toast]);

  const choose = (id?: string) => {
    setSelected(id);
    const url = new URL(window.location.href);
    if (id) url.searchParams.set("t", id);
    else url.searchParams.delete("t");
    window.history.replaceState(null, "", url);
  };

  const post = async (url: string, body: unknown, ok: string) => {
    const res = await fetch(url, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) setToast({ text: data.error ?? "Something went wrong", err: true });
    else setToast({ text: ok });
    load();
    return res.ok;
  };

  const queue = (command: string) => {
    if (!selected) return;
    const args = command === "adapt" ? adaptArgs.trim() || undefined : undefined;
    post("/api/queue", { ticket: selected, command, args }, `Queued /${command} ${selected}${args ? ` ${args}` : ""}`);
  };

  const cancelItem = async (id: string) => {
    const res = await fetch(`/api/queue/${id}`, { method: "DELETE" });
    setToast(res.ok ? { text: "Removed from the queue" } : { text: "Couldn't cancel", err: true });
    load();
  };

  const addTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    const id = newTicket.trim().toUpperCase();
    if (!id) return;
    if (await post("/api/tickets", { id }, `Added ${id}`)) {
      setNewTicket("");
      choose(id);
    }
  };

  const now = state?.now ?? 0;
  const detail = state?.detail?.id === selected ? state?.detail : undefined;
  const projects = (state?.tickets ?? []).filter((t) => t.id !== NO_TICKET);
  const unfiled = state?.tickets.find((t) => t.id === NO_TICKET);
  const isUnfiled = selected === NO_TICKET;

  return (
    <div className="shell">
      <aside className="side glass" aria-label="Navigation">
        <p className="eyebrow">THT Design Agents</p>

        <nav className="sysnav" aria-label="System">
          <button className={`sysItem ${!selected ? "active" : ""}`} onClick={() => choose(undefined)}>
            <span>Overview</span>
            {state?.needsYou.length ? <span className="count">{state.needsYou.length}</span> : null}
          </button>
          {unfiled ? (
            <button className={`sysItem ${selected === NO_TICKET ? "active" : ""}`} onClick={() => choose(NO_TICKET)}>
              <span>Sessions without a ticket</span>
              {unfiled.waiting ? (
                <span className="count">{unfiled.waiting}</span>
              ) : unfiled.active ? (
                <span className="sysMeta">{unfiled.active} active</span>
              ) : null}
            </button>
          ) : null}
        </nav>

        <div className="sideHead">
          <h2>Projects</h2>
          <span className="muted small">{projects.length}</span>
        </div>
        <form className="addRow" onSubmit={addTicket}>
          <input
            type="text"
            placeholder="Add ticket, e.g. DES-123"
            aria-label="Add a ticket"
            value={newTicket}
            onChange={(e) => setNewTicket(e.target.value)}
          />
          <button className="btn" type="submit">Add</button>
        </form>
        <nav className="tickets" aria-label="Projects">
          {projects.map((t) => (
            <button key={t.id} className={`ticket ${selected === t.id ? "active" : ""}`} onClick={() => choose(t.id)}>
              <span className={`dot ${t.status}`} />
              <span>
                <span className="id">{ticketName(t.id)}</span>
                <br />
                <span className="meta">
                  {STATUS_LABEL[t.status]}
                  {t.lastCommand ? ` · /${t.lastCommand}` : ""} · {ago(t.updatedAt, now)}
                </span>
              </span>
              {t.waiting ? <span className="count">{t.waiting}</span> : <span />}
            </button>
          ))}
          {state && projects.length === 0 ? (
            <p className="muted small">No projects yet. Add a ticket above, or run a command with a ticket ID in Claude Code.</p>
          ) : null}
        </nav>
        <form method="post" action="/api/logout">
          <button className="btn ghost sm" type="submit">Sign out</button>
        </form>
      </aside>

      <main className="main">
        <div className="topbar">
          <div>
            <p className="eyebrow">{!selected ? "Overview" : isUnfiled ? "System" : "Project"}</p>
            <h1>{!selected ? "What your agents are doing" : isUnfiled ? "Sessions without a ticket" : selected}</h1>
          </div>
          <div className="stats" aria-live="polite">
            <span className={`stat ${state?.needsYou.length ? "alert" : ""}`}>
              <b>{state?.needsYou.length ?? 0}</b> need you
            </span>
            <span className="stat">
              <b>{state?.runningCount ?? 0}</b> of {MAX_PARALLEL} running
            </span>
            <span className="stat">
              <b>{state?.queued.length ?? 0}</b> queued
            </span>
            {selected && !isUnfiled ? (
              <a className="btn sm" href={`https://linear.app/thrivemobile/issue/${selected}`} target="_blank" rel="noreferrer">
                Open in Linear
              </a>
            ) : null}
          </div>
        </div>

        {loadError ? <div className="glass panel">Can&apos;t reach the dashboard API. Retrying…</div> : null}
        {!state ? <div className="glass panel empty">Loading…</div> : null}

        {state && !selected ? <Overview state={state} now={now} onOpen={choose} onCancel={cancelItem} /> : null}

        {state && isUnfiled ? <UnfiledView detail={detail} now={now} /> : null}

        {state && selected && !isUnfiled ? (
          <TicketView
            id={selected}
            detail={detail}
            now={now}
            adaptArgs={adaptArgs}
            setAdaptArgs={setAdaptArgs}
            onQueue={queue}
            onCancel={cancelItem}
          />
        ) : null}
      </main>

      {toast ? <div className={`toast ${toast.err ? "err" : ""}`} role="status">{toast.text}</div> : null}
    </div>
  );
}

function SessionCard({ s, now, showTicket, onOpen }: { s: Session; now: number; showTicket?: boolean; onOpen?: (t: string) => void }) {
  const st = statusOf(s);
  return (
    <article className={`card ${st === "waiting" ? "waiting" : ""}`}>
      <div className="row between">
        <div className="row">
          {showTicket ? (
            <button className="btn sm" onClick={() => onOpen?.(s.ticket)}>{ticketName(s.ticket)}</button>
          ) : null}
          <h3>{s.command ? `/${s.command}` : "Session"}</h3>
        </div>
        <Pill status={st} />
      </div>
      {s.waitingReason && st === "waiting" ? (
        <div className="reason">{s.waitingReason} · approve it in the Terminal window for this session</div>
      ) : null}
      {s.tool && (st === "running" || st === "waiting") ? (
        <div className="tool">
          {s.agent ? <><b>{s.agent}</b> · </> : null}using <code>{s.tool}</code>
        </div>
      ) : null}
      {s.summary && st !== "running" ? <p className="summary">{s.summary}</p> : null}
      {s.agents.length ? (
        <div className="agents">
          {s.agents.map((a) => (
            <div key={a.id}>
              <div className="agentRow">
                <span className={`dot ${a.status === "running" ? "running" : a.status === "failed" ? "failed" : "idle"}`} />
                <span className="name">{a.type}</span>
                <span className="muted small">
                  {a.status === "running" ? (a.tool ? `using ${a.tool}` : "working") : `finished ${a.endedAt ? ago(a.endedAt, now) : ""}`}
                </span>
              </div>
              {a.summary && a.status !== "running" ? <p className="summary" style={{ marginLeft: 18, marginTop: 4 }}>{a.summary}</p> : null}
            </div>
          ))}
        </div>
      ) : null}
      <p className="muted small" style={{ margin: 0 }}>
        Started {clock(s.startedAt)} · updated {ago(s.updatedAt, now)}
        {s.workspace ? ` · ${s.workspace}` : ""}
      </p>
    </article>
  );
}

function Overview({ state, now, onOpen, onCancel }: { state: State; now: number; onOpen: (t: string) => void; onCancel: (id: string) => void }) {
  const running = useMemo(
    () => state.tickets.filter((t) => t.id !== NO_TICKET && t.active > 0 && t.waiting === 0),
    [state.tickets],
  );
  return (
    <>
      <section className="glass panel" aria-labelledby="needs">
        <div className="panelHead">
          <h2 id="needs">Needs you</h2>
          <span className="muted small">Approvals and questions waiting in Claude Code</span>
        </div>
        {state.needsYou.length ? (
          <div className="grid">
            {state.needsYou.map((s) => <SessionCard key={s.id} s={s} now={now} showTicket onOpen={onOpen} />)}
          </div>
        ) : (
          <p className="empty">Nothing is waiting on you.</p>
        )}
      </section>

      <section className="glass panel" aria-labelledby="running">
        <div className="panelHead">
          <h2 id="running">Working now</h2>
        </div>
        {running.length ? (
          <div className="grid">
            {running.map((t) => (
              <article key={t.id} className="card">
                <div className="row between">
                  <button className="btn sm" onClick={() => onOpen(t.id)}>{ticketName(t.id)}</button>
                  <Pill status={t.status} />
                </div>
                <p className="muted small" style={{ margin: 0 }}>
                  {t.lastCommand ? `/${t.lastCommand} · ` : ""}{t.active} active · updated {ago(t.updatedAt, now)}
                </p>
              </article>
            ))}
          </div>
        ) : (
          <p className="empty">No agents are running.</p>
        )}
      </section>

      <section className="glass panel" aria-labelledby="queued">
        <div className="panelHead">
          <h2 id="queued">Queue</h2>
          <span className="muted small">Your Mac opens these one ticket at a time, up to {MAX_PARALLEL} at once</span>
        </div>
        {state.queued.length ? <QueueList items={state.queued} now={now} onCancel={onCancel} onOpen={onOpen} /> : <p className="empty">Nothing queued.</p>}
      </section>
    </>
  );
}

function QueueList({ items, now, onCancel, onOpen }: { items: QueueItem[]; now: number; onCancel: (id: string) => void; onOpen?: (t: string) => void }) {
  return (
    <ul className="feed">
      {items.map((q) => (
        <li key={q.id}>
          <time>{ago(q.createdAt, now)}</time>
          <div className="row between">
            <span className="row">
              {onOpen ? <button className="btn sm" onClick={() => onOpen(q.ticket)}>{q.ticket}</button> : null}
              <b>/{q.command}{q.args ? ` ${q.args}` : ""}</b>
              <Pill status={q.status === "queued" ? "queued" : q.status === "launched" ? "launched" : q.status === "running" ? "running" : q.status === "done" ? "ended" : "none"} />
            </span>
            {q.status === "queued" ? <button className="btn ghost sm" onClick={() => onCancel(q.id)}>Cancel</button> : null}
          </div>
        </li>
      ))}
    </ul>
  );
}

function TicketView({
  id,
  detail,
  now,
  adaptArgs,
  setAdaptArgs,
  onQueue,
  onCancel,
}: {
  id: string;
  detail?: State["detail"];
  now: number;
  adaptArgs: string;
  setAdaptArgs: (v: string) => void;
  onQueue: (command: string) => void;
  onCancel: (id: string) => void;
}) {
  const sessions = detail?.sessions ?? [];
  const queue = detail?.queue ?? [];
  const canQueue = id !== NO_TICKET;
  const otherRuns = sessions.filter((s) => !PIPELINE.some((p) => p.command === s.command));

  return (
    <>
      <section className="glass panel" aria-labelledby="pipe">
        <div className="panelHead">
          <h2 id="pipe">Pipeline</h2>
          <span className="muted small">Queue a step and your Mac opens it in Terminal. Approvals happen there.</span>
        </div>
        <div className="pipeline">
          {PIPELINE.map((p) => {
            const latest = sessions.filter((s) => s.command === p.command).sort((a, b) => b.updatedAt - a.updatedAt)[0];
            const q = queue.find((x) => x.command === p.command && (x.status === "queued" || x.status === "launched"));
            const st = q ? (q.status === "queued" ? "queued" : "launched") : latest ? statusOf(latest) : "none";
            return (
              <div key={p.command} className={`stage ${st === "running" || st === "starting" ? "on" : ""} ${st === "waiting" ? "wait" : ""}`}>
                <div className="row between">
                  <h3>{p.label}</h3>
                  <span className={`dot ${st === "launched" ? "queued" : st}`} />
                </div>
                <span className="agent">{p.agent}</span>
                <Pill status={st} />
                <span className="muted small grow">{latest ? ago(latest.updatedAt, now) : ""}</span>
                {p.command === "adapt" ? (
                  <input type="text" placeholder="postcard social" aria-label="Formats for /adapt" value={adaptArgs} onChange={(e) => setAdaptArgs(e.target.value)} />
                ) : null}
                <button className="btn sm" disabled={!canQueue || !!q} onClick={() => onQueue(p.command)}>
                  {q ? "Queued" : `Queue /${p.command}`}
                </button>
              </div>
            );
          })}
        </div>
        {!canQueue ? <p className="muted small">Sessions without a ticket ID land here. Start commands with a ticket (for example /build DES-123) to file them.</p> : null}
        {queue.some((q) => q.status === "queued") ? (
          <QueueList items={queue.filter((q) => q.status === "queued")} now={now} onCancel={onCancel} />
        ) : null}
      </section>

      <section className="glass panel" aria-labelledby="sessions">
        <div className="panelHead">
          <h2 id="sessions">Agent sessions</h2>
          <span className="muted small">{sessions.length} total</span>
        </div>
        {sessions.length ? (
          <div className="grid">
            {[...sessions].sort((a, b) => b.updatedAt - a.updatedAt).map((s) => <SessionCard key={s.id} s={s} now={now} />)}
          </div>
        ) : (
          <p className="empty">No agent has worked on {ticketName(id)} yet.</p>
        )}
        {otherRuns.length ? <p className="muted small">Includes {otherRuns.length} run(s) outside the pipeline, like /audit or /read.</p> : null}
      </section>

      <section className="glass panel" aria-labelledby="activity">
        <div className="panelHead">
          <h2 id="activity">Activity</h2>
        </div>
        {detail?.events.length ? (
          <ul className="feed">
            {detail.events.map((e, i) => (
              <li key={`${e.ts}-${i}`}>
                <time dateTime={new Date(e.ts).toISOString()}>{clock(e.ts)}</time>
                <span>{e.text}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="empty">No activity yet.</p>
        )}
      </section>
    </>
  );
}

function UnfiledView({ detail, now }: { detail?: State["detail"]; now: number }) {
  const sessions = [...(detail?.sessions ?? [])].sort((a, b) => b.updatedAt - a.updatedAt);
  return (
    <>
      <section className="glass panel" aria-labelledby="unfiled">
        <div className="panelHead">
          <h2 id="unfiled">Sessions</h2>
          <span className="muted small">Claude Code sessions in tht-design-agents that never mentioned a ticket ID. They move to a project as soon as one does.</span>
        </div>
        {sessions.length ? (
          <div className="grid">{sessions.map((s) => <SessionCard key={s.id} s={s} now={now} />)}</div>
        ) : (
          <p className="empty">No sessions without a ticket.</p>
        )}
      </section>
      <section className="glass panel" aria-labelledby="unfiledActivity">
        <div className="panelHead">
          <h2 id="unfiledActivity">Activity</h2>
        </div>
        {detail?.events.length ? (
          <ul className="feed">
            {detail.events.map((e, i) => (
              <li key={`${e.ts}-${i}`}>
                <time dateTime={new Date(e.ts).toISOString()}>{clock(e.ts)}</time>
                <span>{e.text}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="empty">No activity yet.</p>
        )}
      </section>
    </>
  );
}
