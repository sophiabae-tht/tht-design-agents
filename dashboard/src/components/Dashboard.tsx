"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import {
  NO_TICKET,
  PIPELINE,
  type ActivityEvent,
  type ProjectLink,
  type QueueItem,
  type QueueMode,
  type Session,
  type TicketSummary,
} from "@/lib/types";

interface State {
  now: number;
  tickets: TicketSummary[];
  needsYou: Session[];
  runningCount: number;
  queueRunningCount: number;
  maxParallel: number;
  queueMode: QueueMode;
  queued: QueueItem[];
  detail?: { id: string; sessions: Session[]; events: ActivityEvent[]; queue: QueueItem[] };
}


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

/** Project ID → display name, provided by Dashboard so every component shows the same names. */
const NamesContext = createContext<(id: string) => string>((id) => id);
const useName = () => useContext(NamesContext);

/** Queue controls shared by the overview and project views. */
interface QueueControls {
  order: string[];
  mode: QueueMode;
  onMove: (id: string, to: "up" | "down" | "top" | "index", index?: number) => void;
  onHold: (id: string, held: boolean) => void;
  onCancel: (id: string) => void;
}
const QueueContext = createContext<QueueControls>({
  order: [],
  mode: "auto",
  onMove: () => {},
  onHold: () => {},
  onCancel: () => {},
});

const MODE_TEXT: Record<QueueMode, string> = {
  auto: "Queued steps start on their own when a slot frees",
  manual: "Queued steps wait for Start next",
  paused: "Queue paused. Nothing new starts; running steps carry on",
};

function linkSummary(links: ProjectLink[]) {
  if (!links.length) return "No links";
  const tickets = links.filter((l) => l.kind === "linear").map((l) => l.label);
  const figma = links.filter((l) => l.kind === "figma").length;
  return [tickets.slice(0, 2).join(", ") + (tickets.length > 2 ? ` +${tickets.length - 2}` : ""), figma ? `${figma} Figma` : ""]
    .filter(Boolean)
    .join(" · ");
}

function Pill({ status }: { status: string }) {
  return <span className={`pill ${status}`}>{STATUS_LABEL[status] ?? status}</span>;
}

export default function Dashboard({ initialTicket }: { initialTicket?: string }) {
  const [state, setState] = useState<State | null>(null);
  const [selected, setSelected] = useState<string | undefined>(initialTicket);
  const [creating, setCreating] = useState(false);
  const [newName, setNewName] = useState("");
  const [newLinks, setNewLinks] = useState("");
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
    post("/api/queue", { ticket: selected, command, args }, `Queued /${command}${args ? ` ${args}` : ""} for ${nameOf(selected)}`);
  };

  const cancelItem = async (id: string) => {
    const res = await fetch(`/api/queue/${id}`, { method: "DELETE" });
    setToast(res.ok ? { text: "Removed from the queue" } : { text: "Couldn't cancel", err: true });
    load();
  };

  const send = async (method: string, url: string, body?: unknown) => {
    const res = await fetch(url, {
      method,
      headers: body ? { "content-type": "application/json" } : undefined,
      body: body ? JSON.stringify(body) : undefined,
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) setToast({ text: data.error ?? "Something went wrong", err: true });
    load();
    return res.ok ? data : null;
  };

  const createProject = async (e: React.FormEvent) => {
    e.preventDefault();
    const data = await send("POST", "/api/projects", { name: newName, links: newLinks });
    if (!data) return;
    setToast({ text: "Project created" });
    setNewName("");
    setNewLinks("");
    setCreating(false);
    choose(data.id);
  };

  const addLinks = async (pid: string, links: string) =>
    !!(await send("POST", `/api/projects/${pid}/links`, { links })) && (setToast({ text: "Link added" }), true);

  const removeLink = async (pid: string, link: ProjectLink) => {
    if (!window.confirm(`Remove ${link.label} from this project? Agent history stays.`)) return;
    if (await send("DELETE", `/api/projects/${pid}/links?link=${encodeURIComponent(link.id)}`)) setToast({ text: "Link removed" });
  };

  const rename = async (pid: string) => {
    const name = window.prompt("Project name", nameOf(pid));
    if (name === null || !name.trim()) return;
    if (await send("PATCH", `/api/projects/${pid}`, { name })) setToast({ text: "Renamed" });
  };

  const moveItem = async (id: string, to: "up" | "down" | "top" | "index", index?: number) => {
    await send("POST", `/api/queue/${id}/move`, { to, index });
  };

  const setMode = async (mode: QueueMode) => {
    if (await send("POST", "/api/queue/mode", { mode })) setToast({ text: MODE_TEXT[mode] });
  };

  const holdItem = async (id: string, held: boolean) => {
    if (await send("POST", `/api/queue/${id}/hold`, { held })) setToast({ text: held ? "Step paused" : "Step back in line" });
  };

  const startNext = async (count: number) => {
    const data = await send("POST", "/api/queue/release", { count });
    if (data) setToast({ text: data.released ? `Starting ${data.released} step${data.released > 1 ? "s" : ""}` : "Nothing to start" });
  };

  function nameOf(id: string) {
    if (id === NO_TICKET) return "Sessions without a project";
    return state?.tickets.find((t) => t.id === id)?.name ?? "Project";
  }

  const now = state?.now ?? 0;
  const detail = state?.detail?.id === selected ? state?.detail : undefined;
  const projects = (state?.tickets ?? []).filter((t) => t.id !== NO_TICKET);
  const unfiled = state?.tickets.find((t) => t.id === NO_TICKET);
  const isUnfiled = selected === NO_TICKET;
  const project = selected && !isUnfiled ? state?.tickets.find((t) => t.id === selected) : undefined;

  return (
    <NamesContext.Provider value={nameOf}>
    <QueueContext.Provider
      value={{
        order: (state?.queued ?? []).map((q) => q.id),
        mode: state?.queueMode ?? "auto",
        onMove: moveItem,
        onHold: holdItem,
        onCancel: cancelItem,
      }}
    >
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
              <span>Sessions without a project</span>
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
        {creating ? (
          <form className="newProject" onSubmit={createProject}>
            <input
              type="text"
              placeholder="Project name (optional)"
              aria-label="Project name"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              autoFocus
            />
            <textarea
              rows={4}
              placeholder={"Linear tickets and Figma links, one per line\nDES-123\nhttps://www.figma.com/design/…"}
              aria-label="Linear tickets and Figma links, one per line"
              value={newLinks}
              onChange={(e) => setNewLinks(e.target.value)}
            />
            <div className="row">
              <button className="btn primary sm" type="submit">Create project</button>
              <button className="btn ghost sm" type="button" onClick={() => setCreating(false)}>Cancel</button>
            </div>
          </form>
        ) : (
          <button className="btn" onClick={() => setCreating(true)}>New project</button>
        )}
        <nav className="tickets" aria-label="Projects">
          {projects.map((t) => (
            <button key={t.id} className={`ticket ${selected === t.id ? "active" : ""}`} onClick={() => choose(t.id)}>
              <span className={`dot ${t.status}`} />
              <span>
                <span className="id">{t.name}</span>
                <br />
                <span className="meta">{linkSummary(t.links)}</span>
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
            <p className="muted small">No projects yet. Create one above, or run a command with a Linear ticket or Figma link in Claude Code.</p>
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
            <div className="row">
              <h1>{!selected ? "What your agents are doing" : nameOf(selected)}</h1>
              {project ? <button className="btn ghost sm" onClick={() => rename(project.id)}>Rename</button> : null}
            </div>
          </div>
          <div className="stats" aria-live="polite">
            <span className={`stat ${state?.needsYou.length ? "alert" : ""}`}>
              <b>{state?.needsYou.length ?? 0}</b> need you
            </span>
            <span className="stat">
              <b>{state?.runningCount ?? 0}</b> running · <b>{state?.queueRunningCount ?? 0}</b> of {state?.maxParallel ?? 3} queue slots
            </span>
            <span className="stat">
              <b>{state?.queued.length ?? 0}</b> queued
            </span>
          </div>
        </div>

        {loadError ? <div className="glass panel">Can&apos;t reach the dashboard API. Retrying…</div> : null}
        {!state ? <div className="glass panel empty">Loading…</div> : null}

        {state && !selected ? <Overview state={state} now={now} onOpen={choose} onSetMode={setMode} onStartNext={startNext} /> : null}

        {state && isUnfiled ? <UnfiledView detail={detail} now={now} /> : null}

        {state && selected && !isUnfiled ? (
          <TicketView
            id={selected}
            project={project}
            onAddLinks={addLinks}
            onRemoveLink={removeLink}
            detail={detail}
            now={now}
            adaptArgs={adaptArgs}
            setAdaptArgs={setAdaptArgs}
            onQueue={queue}
          />
        ) : null}
      </main>

      {toast ? <div className={`toast ${toast.err ? "err" : ""}`} role="status">{toast.text}</div> : null}
    </div>
    </QueueContext.Provider>
    </NamesContext.Provider>
  );
}

function SessionCard({ s, now, showTicket, onOpen }: { s: Session; now: number; showTicket?: boolean; onOpen?: (t: string) => void }) {
  const nameOf = useName();
  const st = statusOf(s);
  return (
    <article className={`card ${st === "waiting" ? "waiting" : ""}`}>
      <div className="row between">
        <div className="row">
          {showTicket ? (
            <button className="btn sm" onClick={() => onOpen?.(s.ticket)}>{nameOf(s.ticket)}</button>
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

function Overview({
  state,
  now,
  onOpen,
  onSetMode,
  onStartNext,
}: {
  state: State;
  now: number;
  onOpen: (t: string) => void;
  onSetMode: (mode: QueueMode) => void;
  onStartNext: (count: number) => void;
}) {
  const free = Math.max(0, state.maxParallel - state.queueRunningCount);
  const canStart = Math.min(free, state.queued.filter((q) => !q.released && !q.held).length);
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
                  <button className="btn sm" onClick={() => onOpen(t.id)}>{t.name}</button>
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
          <span className="muted small">
            {state.queueRunningCount} of {state.maxParallel} slots in use. Read-only steps run side by side; build, revise and adapt wait
            for each other within a project.
          </span>
        </div>
        <div className="row between queueBar">
          <div className="segmented" role="radiogroup" aria-label="Queue mode">
            {(["auto", "manual", "paused"] as QueueMode[]).map((m) => (
              <button
                key={m}
                role="radio"
                aria-checked={state.queueMode === m}
                className={state.queueMode === m ? "on" : ""}
                onClick={() => onSetMode(m)}
              >
                {m === "auto" ? "Auto" : m === "manual" ? "Manual" : "Paused"}
              </button>
            ))}
          </div>
          <span className="muted small grow">{MODE_TEXT[state.queueMode]}</span>
          {state.queueMode === "manual" ? (
            <button className="btn primary sm" disabled={!canStart} onClick={() => onStartNext(canStart)}>
              {canStart ? `Start next ${canStart}` : free ? "Nothing waiting" : "All slots busy"}
            </button>
          ) : null}
        </div>
        {state.queued.length ? <QueueList items={state.queued} now={now} onOpen={onOpen} /> : <p className="empty">Nothing queued.</p>}
      </section>
    </>
  );
}

function QueueList({ items, now, onOpen }: { items: QueueItem[]; now: number; onOpen?: (t: string) => void }) {
  const nameOf = useName();
  const { order, mode, onMove, onHold, onCancel } = useContext(QueueContext);
  const [dragId, setDragId] = useState<string | null>(null);
  const [overId, setOverId] = useState<string | null>(null);
  const drop = (targetId: string) => {
    if (dragId && dragId !== targetId) onMove(dragId, "index", order.indexOf(targetId));
    setDragId(null);
    setOverId(null);
  };
  return (
    <ul className="feed">
      {items.map((q) => (
        <li
          key={q.id}
          className={`${q.status === "queued" ? "draggable" : ""} ${dragId === q.id ? "dragging" : ""} ${overId === q.id && dragId !== q.id ? "dropTarget" : ""}`}
          draggable={q.status === "queued"}
          onDragStart={(e) => {
            setDragId(q.id);
            e.dataTransfer.effectAllowed = "move";
          }}
          onDragOver={(e) => {
            if (!dragId || q.status !== "queued") return;
            e.preventDefault();
            setOverId(q.id);
          }}
          onDragLeave={() => setOverId((o) => (o === q.id ? null : o))}
          onDrop={(e) => {
            e.preventDefault();
            drop(q.id);
          }}
          onDragEnd={() => {
            setDragId(null);
            setOverId(null);
          }}
        >
          <time>
            {q.status === "queued" ? <span className="grip" aria-hidden="true" title="Drag to reorder" /> : null}
            {ago(q.createdAt, now)}
          </time>
          <div className="row between">
            <span className="row">
              {q.status === "queued" ? (
                <span className={`position ${q.held ? "held" : ""}`}>
                  {q.held
                    ? "Paused"
                    : mode === "paused"
                      ? `#${order.indexOf(q.id) + 1}`
                      : q.released && mode === "manual"
                        ? "Starting"
                        : order.indexOf(q.id) === 0
                          ? "Next"
                          : `#${order.indexOf(q.id) + 1}`}
                </span>
              ) : null}
              {onOpen ? <button className="btn sm" onClick={() => onOpen(q.ticket)}>{nameOf(q.ticket)}</button> : null}
              <b>/{q.command}{q.args ? ` ${q.args}` : ""}</b>
              <Pill status={q.status === "queued" ? "queued" : q.status === "launched" ? "launched" : q.status === "running" ? "running" : q.status === "done" ? "ended" : "none"} />
            </span>
            {q.status === "queued" ? (
              <span className="row">
                <button className="btn ghost sm" disabled={order.indexOf(q.id) <= 0} onClick={() => onMove(q.id, "top")} aria-label="Move to top">
                  Top
                </button>
                <button className="btn ghost sm" disabled={order.indexOf(q.id) <= 0} onClick={() => onMove(q.id, "up")} aria-label="Move up">
                  Up
                </button>
                <button
                  className="btn ghost sm"
                  disabled={order.indexOf(q.id) === order.length - 1}
                  onClick={() => onMove(q.id, "down")}
                  aria-label="Move down"
                >
                  Down
                </button>
                <button className="btn ghost sm" onClick={() => onHold(q.id, !q.held)}>{q.held ? "Resume" : "Pause"}</button>
                <button className="btn ghost sm" onClick={() => onCancel(q.id)}>Cancel</button>
              </span>
            ) : null}
          </div>
        </li>
      ))}
    </ul>
  );
}

function LinksPanel({
  project,
  onAddLinks,
  onRemoveLink,
}: {
  project?: TicketSummary;
  onAddLinks: (pid: string, links: string) => Promise<boolean>;
  onRemoveLink: (pid: string, link: ProjectLink) => void;
}) {
  const [text, setText] = useState("");
  if (!project) return null;
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (text.trim() && (await onAddLinks(project.id, text))) setText("");
  };
  return (
    <section className="glass panel" aria-labelledby="links">
      <div className="panelHead">
        <h2 id="links">Links</h2>
        <span className="muted small">Agents get every link here. Commands that mention any of them are filed under this project.</span>
      </div>
      {project.links.length ? (
        <ul className="links">
          {project.links.map((l) => (
            <li key={l.id} className="linkChip">
              <span className={`linkKind ${l.kind}`}>{l.kind === "linear" ? "Linear" : "Figma"}</span>
              <a href={l.url} target="_blank" rel="noreferrer">{l.label}</a>
              <button className="btn ghost sm" aria-label={`Remove ${l.label}`} onClick={() => onRemoveLink(project.id, l)}>
                Remove
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="empty">No links yet. Add a Linear ticket or a Figma link so the agents know what to work on.</p>
      )}
      <form className="addRow" onSubmit={submit}>
        <input
          type="text"
          placeholder="Add a Linear ticket or Figma link"
          aria-label="Add a Linear ticket or Figma link"
          value={text}
          onChange={(e) => setText(e.target.value)}
        />
        <button className="btn" type="submit">Add</button>
      </form>
    </section>
  );
}

function TicketView({
  id,
  project,
  onAddLinks,
  onRemoveLink,
  detail,
  now,
  adaptArgs,
  setAdaptArgs,
  onQueue,
}: {
  id: string;
  project?: TicketSummary;
  onAddLinks: (pid: string, links: string) => Promise<boolean>;
  onRemoveLink: (pid: string, link: ProjectLink) => void;
  detail?: State["detail"];
  now: number;
  adaptArgs: string;
  setAdaptArgs: (v: string) => void;
  onQueue: (command: string) => void;
}) {
  const sessions = detail?.sessions ?? [];
  const queue = detail?.queue ?? [];
  const nameOf = useName();
  const canQueue = id !== NO_TICKET && !!project?.links.length;
  const otherRuns = sessions.filter((s) => !PIPELINE.some((p) => p.command === s.command));

  return (
    <>
      <LinksPanel project={project} onAddLinks={onAddLinks} onRemoveLink={onRemoveLink} />
      <section className="glass panel" aria-labelledby="pipe">
        <div className="panelHead">
          <h2 id="pipe">Pipeline</h2>
          <span className="muted small">Queue a step and your Mac opens it in cmux with all of this project&apos;s links. Approvals happen there.</span>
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
        {!canQueue ? <p className="muted small">Add a Linear ticket or Figma link above before queueing a step.</p> : null}
        {queue.some((q) => q.status === "queued") ? (
          <QueueList items={queue.filter((q) => q.status === "queued")} now={now} />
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
          <p className="empty">No agent has worked on {nameOf(id)} yet.</p>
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
          <span className="muted small">Claude Code sessions in tht-design-agents that never mentioned a Linear ticket or Figma link. They move to a project as soon as one does.</span>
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
