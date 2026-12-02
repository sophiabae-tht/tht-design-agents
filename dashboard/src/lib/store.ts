import { redis } from "./redis";
import {
  ACTIVE_STATUSES,
  ARGS_RE,
  NO_TICKET,
  QUEUEABLE,
  STALE_MS,
  TICKET_RE,
  type ActivityEvent,
  type AgentRun,
  type IncomingEvent,
  type QueueItem,
  type Session,
  type SessionStatus,
  type TicketSummary,
} from "./types";

const K = {
  session: (id: string) => `s:${id}`,
  agents: (id: string) => `s:${id}:a`,
  sessions: "sessions",
  tickets: "tickets",
  ticketSessions: (t: string) => `t:${t}:s`,
  ticketEvents: (t: string) => `t:${t}:e`,
  queueList: "q",
  queueAll: "qall",
  queueItem: (id: string) => `q:${id}`,
};

const str = (v: unknown) => (v === undefined || v === null ? undefined : String(v));
const num = (v: unknown) => (v === undefined || v === null || v === "" ? 0 : Number(v));

/** "mcp__claude_ai_Figma__get_screenshot" → "Figma: get_screenshot" */
export function toolLabel(tool?: string): string | undefined {
  if (!tool) return undefined;
  if (!tool.startsWith("mcp__")) return tool;
  const parts = tool.split("__");
  const server = (parts[1] ?? "").replace(/^claude_ai_/, "").replace(/_/g, " ");
  return `${server}: ${parts.slice(2).join("__")}`;
}

function clip(s: string | undefined, n: number) {
  if (!s) return undefined;
  const t = s.replace(/\s+/g, " ").trim();
  return t.length > n ? `${t.slice(0, n - 1)}…` : t;
}

// ---------- ingest ----------

export async function ingest(e: IncomingEvent): Promise<void> {
  const r = redis();
  const now = Number(e.ts) || Date.now();
  const key = K.session(e.sessionId);
  const cur = ((await r.hgetall<Record<string, unknown>>(key)) ?? {}) as Record<string, unknown>;

  const prevTicket = str(cur.ticket);
  let ticket = e.ticket && TICKET_RE.test(e.ticket) ? e.ticket : prevTicket ?? NO_TICKET;
  if (prevTicket && prevTicket !== NO_TICKET && ticket === NO_TICKET) ticket = prevTicket;

  const upd: Record<string, string | number> = { id: e.sessionId, ticket, updatedAt: now };
  if (!cur.startedAt) upd.startedAt = now;
  if (e.workspace) upd.workspace = e.workspace;
  if (e.queueId) upd.queueId = e.queueId;

  const statusTs = num(cur.statusTs);
  const ended = str(cur.status) === "ended";
  const setStatus = (s: SessionStatus) => {
    if (ended && e.event !== "SessionStart") return;
    if (now >= statusTs) {
      upd.status = s;
      upd.statusTs = now;
    }
  };

  const label = toolLabel(e.tool);
  let activity: string | undefined;
  let agentUpdate: AgentRun | undefined;

  switch (e.event) {
    case "SessionStart":
      setStatus("starting");
      activity = "Session started";
      break;
    case "UserPromptSubmit":
      setStatus("running");
      upd.waitingReason = "";
      if (e.command) {
        upd.command = e.command;
        activity = `/${e.command}${ticket !== NO_TICKET ? ` ${ticket}` : ""}`;
      } else activity = "New instruction";
      break;
    case "PreToolUse":
      setStatus("running");
      upd.waitingReason = "";
      if (label) upd.tool = label;
      break;
    case "PostToolUse":
    case "PostToolUseFailure":
      setStatus("running");
      upd.waitingReason = "";
      break;
    case "PermissionRequest":
      setStatus("waiting");
      upd.waitingReason = `Approve ${label ?? "a tool"}`;
      activity = `Waiting on you: approve ${label ?? "a tool"}`;
      break;
    case "Notification": {
      const t = e.notificationType ?? "";
      if (t === "idle_prompt") {
        setStatus("idle");
        upd.waitingReason = "";
      } else if (["permission_prompt", "agent_needs_input", "elicitation_dialog"].includes(t)) {
        setStatus("waiting");
        upd.waitingReason = clip(e.message, 140) ?? "Needs your input";
        activity = `Waiting on you: ${upd.waitingReason}`;
      }
      break;
    }
    case "SubagentStart":
      if (e.agentId) {
        agentUpdate = { id: e.agentId, type: e.agentType ?? "agent", status: "running", startedAt: now };
        upd.agent = e.agentType ?? "agent";
        activity = `${e.agentType ?? "Agent"} started`;
      }
      break;
    case "SubagentStop":
      if (e.agentId) {
        const prev = await r.hget<AgentRun>(K.agents(e.sessionId), e.agentId);
        agentUpdate = {
          id: e.agentId,
          type: e.agentType ?? prev?.type ?? "agent",
          status: "done",
          startedAt: prev?.startedAt ?? now,
          endedAt: now,
          summary: clip(e.summary, 400),
        };
        upd.agent = "";
        activity = `${agentUpdate.type} finished`;
      }
      break;
    case "Stop":
      setStatus("idle");
      upd.tool = "";
      if (e.summary) upd.summary = clip(e.summary, 400)!;
      activity = "Finished its turn";
      break;
    case "StopFailure":
      setStatus("failed");
      activity = `Stopped with an error${e.message ? `: ${clip(e.message, 120)}` : ""}`;
      break;
    case "SessionEnd":
      setStatus("ended");
      upd.tool = "";
      upd.agent = "";
      activity = "Session ended";
      break;
  }

  // Attribute tool use inside a subagent to that agent.
  if (!agentUpdate && e.agentId && label && e.event === "PreToolUse") {
    const prev = await r.hget<AgentRun>(K.agents(e.sessionId), e.agentId);
    agentUpdate = {
      id: e.agentId,
      type: e.agentType ?? prev?.type ?? "agent",
      status: prev?.status ?? "running",
      startedAt: prev?.startedAt ?? now,
      endedAt: prev?.endedAt,
      summary: prev?.summary,
      tool: label,
    };
  }

  const p = r.pipeline();
  p.hset(key, upd);
  if (agentUpdate) p.hset(K.agents(e.sessionId), { [agentUpdate.id]: JSON.stringify(agentUpdate) });
  if (prevTicket && prevTicket !== ticket) p.srem(K.ticketSessions(prevTicket), e.sessionId);
  p.sadd(K.ticketSessions(ticket), e.sessionId);
  p.zadd(K.sessions, { score: now, member: e.sessionId });
  p.zadd(K.tickets, { score: now, member: ticket });
  if (activity) {
    const ev: ActivityEvent = { ts: now, sessionId: e.sessionId, kind: e.event, text: activity, agent: e.agentType };
    p.lpush(K.ticketEvents(ticket), JSON.stringify(ev));
    p.ltrim(K.ticketEvents(ticket), 0, 149);
  }
  const queueId = e.queueId ?? str(cur.queueId);
  if (queueId && (e.event === "SessionStart" || e.event === "SessionEnd")) {
    p.hset(K.queueItem(queueId), {
      status: e.event === "SessionStart" ? "running" : "done",
      sessionId: e.sessionId,
    });
  }
  await p.exec();
}

// ---------- read ----------

function parseSession(raw: Record<string, unknown> | null, agentsRaw: Record<string, unknown> | null, now: number): Session | null {
  if (!raw || !raw.id) return null;
  const agents = Object.values(agentsRaw ?? {})
    .map((a) => (typeof a === "string" ? (JSON.parse(a) as AgentRun) : (a as AgentRun)))
    .sort((a, b) => a.startedAt - b.startedAt);
  const status = (str(raw.status) ?? "starting") as SessionStatus;
  const updatedAt = num(raw.updatedAt);
  return {
    id: String(raw.id),
    ticket: str(raw.ticket) ?? NO_TICKET,
    workspace: str(raw.workspace),
    command: str(raw.command) || undefined,
    status,
    statusTs: num(raw.statusTs),
    tool: str(raw.tool) || undefined,
    agent: str(raw.agent) || undefined,
    waitingReason: str(raw.waitingReason) || undefined,
    summary: str(raw.summary) || undefined,
    startedAt: num(raw.startedAt),
    updatedAt,
    queueId: str(raw.queueId),
    agents,
    stale: ACTIVE_STATUSES.includes(status) && now - updatedAt > STALE_MS,
  };
}

function parseQueue(raw: Record<string, unknown> | null): QueueItem | null {
  if (!raw || !raw.id) return null;
  return {
    id: String(raw.id),
    ticket: String(raw.ticket),
    command: String(raw.command),
    args: str(raw.args) || undefined,
    status: String(raw.status) as QueueItem["status"],
    createdAt: num(raw.createdAt),
    launchedAt: raw.launchedAt ? num(raw.launchedAt) : undefined,
    sessionId: str(raw.sessionId) || undefined,
  };
}

async function loadSessions(limit = 150): Promise<Session[]> {
  const r = redis();
  const ids = await r.zrange<string[]>(K.sessions, 0, limit - 1, { rev: true });
  if (!ids.length) return [];
  const p = r.pipeline();
  for (const id of ids) {
    p.hgetall(K.session(String(id)));
    p.hgetall(K.agents(String(id)));
  }
  const res = (await p.exec()) as (Record<string, unknown> | null)[];
  const now = Date.now();
  const out: Session[] = [];
  for (let i = 0; i < ids.length; i++) {
    const s = parseSession(res[i * 2], res[i * 2 + 1], now);
    if (s) out.push(s);
  }
  return out;
}

async function loadQueue(limit = 100): Promise<QueueItem[]> {
  const r = redis();
  const ids = await r.zrange<string[]>(K.queueAll, 0, limit - 1, { rev: true });
  if (!ids.length) return [];
  const p = r.pipeline();
  for (const id of ids) p.hgetall(K.queueItem(String(id)));
  const res = (await p.exec()) as (Record<string, unknown> | null)[];
  return res.map(parseQueue).filter((q): q is QueueItem => !!q);
}

const isActive = (s: Session) => ACTIVE_STATUSES.includes(s.status) && !s.stale;

export async function getState(selected?: string) {
  const r = redis();
  const [sessions, queue, ticketIds] = await Promise.all([
    loadSessions(),
    loadQueue(),
    r.zrange<string[]>(K.tickets, 0, 99, { rev: true, withScores: true }),
  ]);

  const tickets = new Map<string, TicketSummary>();
  for (let i = 0; i < ticketIds.length; i += 2) {
    const id = String(ticketIds[i]);
    tickets.set(id, { id, updatedAt: Number(ticketIds[i + 1]), status: "none", active: 0, waiting: 0 });
  }
  const rank: Record<string, number> = { waiting: 6, running: 5, starting: 4, queued: 3, failed: 2, idle: 1, ended: 0, none: -1 };
  for (const s of sessions) {
    const t = tickets.get(s.ticket) ?? { id: s.ticket, updatedAt: s.updatedAt, status: "none" as const, active: 0, waiting: 0 };
    if (isActive(s)) t.active++;
    if (s.status === "waiting" && !s.stale) t.waiting++;
    const st = s.stale ? "idle" : s.status;
    if (rank[st] > rank[t.status]) t.status = st;
    if (!t.lastCommand && s.command) t.lastCommand = s.command;
    t.updatedAt = Math.max(t.updatedAt, s.updatedAt);
    tickets.set(s.ticket, t);
  }
  for (const q of queue) {
    if (q.status !== "queued" && q.status !== "launched") continue;
    const t = tickets.get(q.ticket) ?? { id: q.ticket, updatedAt: q.createdAt, status: "none" as const, active: 0, waiting: 0 };
    if (rank.queued > rank[t.status]) t.status = "queued";
    tickets.set(q.ticket, t);
  }

  // Sessions start under NO_TICKET and move once a ticket ID shows up; hide the empty bucket.
  if (!sessions.some((s) => s.ticket === NO_TICKET)) tickets.delete(NO_TICKET);

  const needsYou = sessions.filter((s) => s.status === "waiting" && !s.stale);
  const running = sessions.filter(isActive);

  let detail: { id: string; sessions: Session[]; events: ActivityEvent[]; queue: QueueItem[] } | undefined;
  if (selected) {
    const raw = await r.lrange<unknown>(K.ticketEvents(selected), 0, 99);
    const events = raw.map((e) => (typeof e === "string" ? JSON.parse(e) : e) as ActivityEvent);
    detail = {
      id: selected,
      sessions: sessions.filter((s) => s.ticket === selected),
      events,
      queue: queue.filter((q) => q.ticket === selected),
    };
  }

  return {
    now: Date.now(),
    tickets: [...tickets.values()].sort((a, b) => b.updatedAt - a.updatedAt),
    needsYou,
    runningCount: running.length,
    queued: queue.filter((q) => q.status === "queued"),
    detail,
  };
}

// ---------- tickets & queue ----------

export async function addTicket(id: string) {
  if (!TICKET_RE.test(id)) throw new Error("Ticket IDs look like DES-123");
  await redis().zadd(K.tickets, { score: Date.now(), member: id });
}

export function validateCommand(ticket: string, command: string, args?: string) {
  if (!TICKET_RE.test(ticket)) throw new Error("Ticket IDs look like DES-123");
  if (!QUEUEABLE.has(command)) throw new Error(`/${command} can't be queued from the dashboard`);
  if (args && !ARGS_RE.test(args)) throw new Error("Extra arguments may only be lowercase words, like: postcard social");
  if (args && command !== "adapt") throw new Error("Only /adapt takes extra arguments");
}

export async function enqueue(ticket: string, command: string, args?: string): Promise<QueueItem> {
  validateCommand(ticket, command, args);
  const r = redis();
  const existing = await loadQueue();
  if (existing.some((q) => q.ticket === ticket && q.command === command && q.status === "queued")) {
    throw new Error(`/${command} ${ticket} is already queued`);
  }
  const item: QueueItem = { id: crypto.randomUUID(), ticket, command, args, status: "queued", createdAt: Date.now() };
  const p = r.pipeline();
  p.hset(K.queueItem(item.id), { ...item, args: args ?? "" });
  p.rpush(K.queueList, item.id);
  p.zadd(K.queueAll, { score: item.createdAt, member: item.id });
  p.zadd(K.tickets, { score: item.createdAt, member: ticket });
  await p.exec();
  return item;
}

export async function cancel(id: string) {
  const r = redis();
  const item = parseQueue(await r.hgetall(K.queueItem(id)));
  if (!item || item.status !== "queued") throw new Error("Only queued items can be cancelled");
  const p = r.pipeline();
  p.hset(K.queueItem(id), { status: "cancelled" });
  p.lrem(K.queueList, 0, id);
  await p.exec();
}

/**
 * Called by the local queue runner. Returns the next queued item it may launch, or null.
 * Rules: at most `max` active runs overall, and at most one active run per ticket.
 */
export async function claim(max: number): Promise<QueueItem | null> {
  const r = redis();
  const [sessions, queue, order] = await Promise.all([loadSessions(), loadQueue(), r.lrange<string>(K.queueList, 0, -1)]);
  const now = Date.now();
  const busy = new Set<string>();
  let active = 0;
  for (const s of sessions) {
    if (isActive(s)) {
      active++;
      busy.add(s.ticket);
    }
  }
  for (const q of queue) {
    // Launched but its session hasn't reported in yet: count it for 10 minutes.
    if (q.status === "launched" && !q.sessionId && q.launchedAt && now - q.launchedAt < 10 * 60 * 1000) {
      active++;
      busy.add(q.ticket);
    }
  }
  if (active >= max) return null;
  const byId = new Map(queue.map((q) => [q.id, q]));
  for (const id of order.map(String)) {
    const q = byId.get(id);
    if (!q || q.status !== "queued") continue;
    if (busy.has(q.ticket)) continue;
    const p = r.pipeline();
    p.hset(K.queueItem(id), { status: "launched", launchedAt: now });
    p.lrem(K.queueList, 0, id);
    await p.exec();
    return { ...q, status: "launched", launchedAt: now };
  }
  return null;
}
