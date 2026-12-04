import { redis } from "./redis";
import {
  ACTIVE_STATUSES,
  ARGS_RE,
  DEFAULT_MAX_PARALLEL,
  EDITING_COMMANDS,
  NO_TICKET,
  OPEN_COMMAND,
  PIPELINE,
  PIPELINE_RUNS,
  QUEUEABLE,
  STALE_MS,
  type ActivityEvent,
  type AgentAction,
  type ActionStatus,
  type AgentRun,
  type IncomingEvent,
  type QueueItem,
  type RunnerNotice,
  type Session,
  type SessionStatus,
  type OpenIn,
  type QueueMode,
  type TicketSummary, DEFAULT_RUN_MODE, type RunMode, canonicalCommand, canonicalAgent, } from "./types";
import {
  MAX_LINKS,
  OFFICIAL_FILE_KEY,
  SB_FILE_KEY,
  defaultProjectName,
  describeLink,
  isLinkId,
  isProjectId,
  newProjectId,
  parseLinkInput,
  parseWorkFile,
} from "./projects";

const K = {
  session: (id: string) => `s:${id}`,
  agents: (id: string) => `s:${id}:a`,
  /** List: the session's tool calls in order, as JSON (oldest first). */
  actions: (id: string) => `s:${id}:x`,
  /** Hash: tool call ID → its outcome ({ status, endedAt, error }). No entry yet = still running. */
  actionState: (id: string) => `s:${id}:xs`,
  sessions: "sessions",
  tickets: "tickets",
  ticketSessions: (t: string) => `t:${t}:s`,
  ticketEvents: (t: string) => `t:${t}:e`,
  project: (pid: string) => `p:${pid}`,
  /** Hash: link ID → project ID. */
  linkIndex: "links",
  /** Sorted set: archived project ID → when it was archived. */
  archived: "archived",
  queueList: "q",
  queueAll: "qall",
  queueItem: (id: string) => `q:${id}`,
  /** Parallel-run limit last reported by the queue runner. */
  maxParallel: "cfg:maxParallel",
  /** QueueMode: "auto" (default), "manual" (only after Start next) or "paused" (nothing starts). */
  queueMode: "cfg:queueMode",
  /** "cmux" (default) or "terminal". */
  openIn: "cfg:openIn",
};

const str = (v: unknown) => (v === undefined || v === null ? undefined : String(v));
const num = (v: unknown) => (v === undefined || v === null || v === "" ? 0 : Number(v));

/** "mcp__claude_ai_Figma__get_screenshot" → "Figma: get_screenshot" */
export function toolLabel(tool?: string): string | undefined {
  if (!tool) return undefined;
  if (!tool.startsWith("mcp__")) return tool;
  const parts = tool.split("__");
  const server = (parts[1] ?? "").replace(/^claude_ai_/, "").replace(/_/g, " ");
  // "notion-update-page" → "update page"; "get_screenshot" → "get screenshot"
  const name = parts.slice(2).join(" ").replace(new RegExp(`^${server.split(" ")[0]}[-_]`, "i"), "").replace(/[-_]+/g, " ");
  return `${server}: ${name}`;
}

function clip(s: string | undefined, n: number) {
  if (!s) return undefined;
  const t = s.replace(/\s+/g, " ").trim();
  return t.length > n ? `${t.slice(0, n - 1)}…` : t;
}

/** Tool calls kept per session. A long /full run makes a few hundred; the oldest beyond this are dropped. */
export const ACTION_CAP = 1500;

// ---------- projects ----------

interface ProjectRecord {
  id: string;
  name: string;
  links: string[];
  /** Figma link ID of the file the designer and adapter build in. Empty = the [SB] file. */
  workFile: string;
  /** Pipeline steps /pipeline runs for this project, in pipeline order. Empty = every step. */
  steps: string[];
  /** Accept edits (default) or Auto. Older records without it read as Accept edits. */
  runMode: RunMode;
  createdAt: number;
}

const STEP_IDS: string[] = PIPELINE.map((p) => p.command);
/** A project's chosen steps, in pipeline order; every step when none are chosen. */
export const resolveSteps = (steps: string[]) => (steps.length ? STEP_IDS.filter((s) => steps.includes(s)) : [...STEP_IDS]);

function parseProject(raw: Record<string, unknown> | null): ProjectRecord | null {
  if (!raw || !raw.id) return null;
  const links = typeof raw.links === "string" ? (JSON.parse(raw.links) as string[]) : ((raw.links as string[]) ?? []);
  return {
    id: String(raw.id),
    name: String(raw.name ?? ""),
    links: links.map(String),
    workFile: raw.workFile ? String(raw.workFile) : "",
    steps: (typeof raw.steps === "string" && raw.steps ? (JSON.parse(raw.steps) as string[]) : Array.isArray(raw.steps) ? (raw.steps as string[]).map(String) : []).map(canonicalCommand),
    runMode: raw.runMode === "auto" ? "auto" : DEFAULT_RUN_MODE,
    createdAt: num(raw.createdAt),
  };
}

async function getProject(pid: string): Promise<ProjectRecord | null> {
  return parseProject(await redis().hgetall<Record<string, unknown>>(K.project(pid)));
}

async function saveProject(pr: ProjectRecord, newLinks: string[], dropLinks: string[] = []) {
  const p = redis().pipeline();
  p.hset(K.project(pr.id), { id: pr.id, name: pr.name, links: JSON.stringify(pr.links), workFile: pr.workFile, steps: JSON.stringify(pr.steps), runMode: pr.runMode, createdAt: pr.createdAt });
  if (newLinks.length) p.hset(K.linkIndex, Object.fromEntries(newLinks.map((l) => [l, pr.id])));
  if (dropLinks.length) p.hdel(K.linkIndex, ...dropLinks);
  p.zadd(K.tickets, { score: Date.now(), member: pr.id });
  await p.exec();
}

/** Which project owns each link, or null. */
async function owners(links: string[]): Promise<(string | null)[]> {
  if (!links.length) return [];
  const res = await redis().hmget<Record<string, string | null>>(K.linkIndex, ...links);
  return links.map((l) => (res?.[l] ? String(res[l]) : null));
}

/**
 * File an event under a project.
 * 1. The queue runner passes THT_PROJECT: use it.
 * 2. Otherwise match any link in the prompt to a project that already has it.
 * 3. A session already in a project keeps it; new links in its prompts are added to that project.
 * 4. Links nobody has seen start a new project.
 */
async function resolveProject(e: IncomingEvent, current?: string): Promise<string | undefined> {
  if (e.project && isProjectId(e.project) && (await getProject(e.project))) return e.project;
  const links = [...new Set([...(e.links ?? []), ...(e.ticket ? [e.ticket] : [])])].filter(isLinkId).slice(0, MAX_LINKS);
  if (!links.length) return current;
  const own = await owners(links);
  const target = current ?? own.find((o): o is string => !!o);
  const unowned = links.filter((_, i) => !own[i]);
  if (target) {
    const pr = await getProject(target);
    if (pr && unowned.length) {
      const room = MAX_LINKS - pr.links.length;
      const add = unowned.slice(0, Math.max(0, room));
      if (add.length) await saveProject({ ...pr, links: [...pr.links, ...add] }, add);
    }
    return target;
  }
  const pr: ProjectRecord = { id: newProjectId(), name: defaultProjectName(unowned), links: unowned, workFile: "", steps: [], runMode: DEFAULT_RUN_MODE, createdAt: Date.now() };
  await saveProject(pr, unowned);
  return pr.id;
}

// ---------- ingest ----------

export async function ingest(e: IncomingEvent): Promise<void> {
  // A session still running an old agent definition reports the old name; record it as the agent it became.
  if (e.agentType) e = { ...e, agentType: canonicalAgent(e.agentType) };
  const r = redis();
  const now = Number(e.ts) || Date.now();
  const key = K.session(e.sessionId);
  const cur = ((await r.hgetall<Record<string, unknown>>(key)) ?? {}) as Record<string, unknown>;

  const prevTicket = str(cur.ticket);
  const current = prevTicket && prevTicket !== NO_TICKET ? prevTicket : undefined;
  const ticket = (await resolveProject(e, current)) ?? prevTicket ?? NO_TICKET;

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

  // /pipeline and /full only end a turn at a gate (or at the end of the run), so a finished turn means Sophia is up.
  const pipelineRun = PIPELINE_RUNS.has(String(upd.command ?? cur.command ?? ""));
  // Named agents still running in the background (started, no SubagentStop yet, within the last 2 hours).
  // When the main turn ends while one works, the session is busy, not waiting on Sophia and not done.
  const backgroundAgents = async () => {
    if (e.event !== "Stop" && !(e.event === "Notification" && e.notificationType === "idle_prompt")) return [];
    const all = await r.hgetall<Record<string, unknown>>(K.agents(e.sessionId));
    return Object.values(all ?? {})
      .map((v) => (typeof v === "string" ? (JSON.parse(v) as AgentRun) : (v as AgentRun)))
      .filter((a) => a?.status === "running" && now - num(a.startedAt) < 2 * 60 * 60 * 1000);
  };
  const busy = await backgroundAgents();

  // The desktop app runs unnamed helper agents (session titles etc.). Only track named agents.
  const namedAgent = !!e.agentType && e.agentType !== "agent";
  // Work picking up again after a "Waiting on you" gets its own row, so the feed shows the wait ended.
  const resumed = str(cur.status) === "waiting" && now >= statusTs;
  const who = namedAgent ? ` (${e.agentType})` : "";

  switch (e.event) {
    case "SessionStart":
      if (e.model) upd.model = clip(e.model, 60)!;
      setStatus("starting");
      activity = "Session started";
      break;
    case "UserPromptSubmit":
      setStatus("running");
      upd.waitingReason = "";
      if (e.command) {
        upd.command = canonicalCommand(e.command);
        activity = `/${upd.command}`;
      } else activity = "New instruction";
      break;
    case "PreToolUse":
      if (resumed) activity = `Back to work${who}`;
      setStatus("running");
      upd.waitingReason = "";
      if (label) upd.tool = label;
      break;
    case "PostToolUse":
    case "PostToolUseFailure":
      if (resumed) {
        const reason = str(cur.waitingReason) ?? "";
        const asked = reason.replace(/^Approve\s+/, "").replace(/\s*(\(| · ).*$/, "");
        activity = reason.startsWith("Approve")
          ? `Approved: ${asked}${who}${e.event === "PostToolUseFailure" ? " (the call returned an error; it carries on)" : ", back to work"}`
          : `Back to work${who}`;
      }
      setStatus("running");
      upd.waitingReason = "";
      break;
    case "PermissionRequest":
      setStatus("waiting");
      // A background agent's prompt doesn't show in the main chat, so name the agent.
      upd.waitingReason = `Approve ${label ?? "a tool"}${who}${e.detail ? ` · ${clip(e.detail, 120)}` : ""}`;
      activity = `Waiting on you: approve ${label ?? "a tool"}${who}${e.detail ? ` · ${clip(e.detail, 120)}` : ""}`;
      break;
    case "Notification": {
      const t = e.notificationType ?? "";
      if (t === "idle_prompt") {
        // Idle after a turn that asked Sophia something (or a paused pipeline) is still waiting on her.
        if (busy.length || str(cur.status) === "waiting") break;
        setStatus("idle");
        upd.waitingReason = "";
      } else if (["permission_prompt", "agent_needs_input", "elicitation_dialog"].includes(t)) {
        // Claude Code repeats a pending approval as a notification; don't log the same wait twice.
        if (str(cur.status) === "waiting" && str(cur.waitingReason)?.startsWith("Approve")) break;
        setStatus("waiting");
        upd.waitingReason = clip(e.message, 140) ?? "Needs your input";
        activity = `Waiting on you: ${upd.waitingReason}`;
      }
      break;
    }
    case "SubagentStart":
      if (e.agentId && namedAgent) {
        // An agent starting means work is under way again, even after a turn ended (background agents).
        setStatus("running");
        upd.waitingReason = "";
        agentUpdate = { id: e.agentId, type: e.agentType ?? "agent", status: "running", startedAt: now, model: clip(e.model, 60), actions: 0 };
        upd.agent = e.agentType ?? "agent";
        activity = `${e.agentType ?? "Agent"} started`;
      }
      break;
    case "SubagentStop":
      if (e.agentId && namedAgent) {
        const prev = await r.hget<AgentRun>(K.agents(e.sessionId), e.agentId);
        agentUpdate = {
          id: e.agentId,
          type: e.agentType ?? prev?.type ?? "agent",
          status: "done",
          startedAt: prev?.startedAt ?? now,
          endedAt: now,
          summary: clip(e.summary, 400),
          model: clip(e.model, 60) ?? prev?.model,
          actions: prev?.actions,
        };
        upd.agent = "";
        activity = `${agentUpdate.type} finished`;
      }
      break;
    case "Stop":
      upd.tool = "";
      if (e.model) upd.model = clip(e.model, 60)!;
      if (e.summary) upd.summary = clip(e.summary, 400)!;
      if (busy.length) {
        setStatus("running");
        upd.waitingReason = "";
        upd.agent = busy[0].type;
        activity = `Working in the background: ${[...new Set(busy.map((a) => a.type))].join(", ")}`;
      } else if (e.asks) {
        // The turn ended by asking Sophia something (any command, pipeline or not).
        setStatus("waiting");
        upd.waitingReason = clip(e.asks, 160)!;
        activity = `Waiting on you: ${clip(e.asks, 160)}`;
      } else if (pipelineRun) {
        setStatus("waiting");
        upd.waitingReason = "Pipeline paused for your go-ahead";
        activity = "Waiting on you: pipeline paused";
      } else {
        setStatus("idle");
        activity = "Finished its turn";
      }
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
  if (!agentUpdate && namedAgent && e.agentId && label && e.event === "PreToolUse") {
    const prev = await r.hget<AgentRun>(K.agents(e.sessionId), e.agentId);
    agentUpdate = {
      id: e.agentId,
      type: e.agentType ?? prev?.type ?? "agent",
      status: prev?.status ?? "running",
      startedAt: prev?.startedAt ?? now,
      endedAt: prev?.endedAt,
      summary: prev?.summary,
      tool: label,
      model: prev?.model,
      actions: (prev?.actions ?? 0) + 1,
    };
  }

  // Every tool call is an action with its own status: running → waiting on Sophia → done or failed.
  let action: AgentAction | undefined;
  let actionEnd: { id: string; state: { status: ActionStatus; endedAt?: number; error?: string } } | undefined;
  if (e.event === "PreToolUse" && label) {
    action = {
      id: clip(e.toolUseId, 100) ?? `t${now}`,
      ts: now,
      tool: label,
      detail: clip(e.detail, 160),
      agentId: namedAgent ? e.agentId : undefined,
      agent: namedAgent ? e.agentType : undefined,
      status: "running",
    };
  } else if ((e.event === "PostToolUse" || e.event === "PostToolUseFailure") && e.toolUseId) {
    actionEnd = {
      id: e.toolUseId,
      state: e.event === "PostToolUse" ? { status: "done", endedAt: now } : { status: "failed", endedAt: now, error: clip(e.error, 140) },
    };
  } else if (e.event === "PermissionRequest" && label) {
    // The approval prompt may not carry the call's ID: take the newest unfinished call to the same tool.
    let id = e.toolUseId;
    if (!id) {
      const [tail, states] = await Promise.all([
        r.lrange<unknown>(K.actions(e.sessionId), -30, -1),
        r.hgetall<Record<string, unknown>>(K.actionState(e.sessionId)),
      ]);
      const open = tail
        .map((a) => (typeof a === "string" ? JSON.parse(a) : a) as AgentAction)
        .filter((a) => a.tool === label && !states?.[a.id]);
      id = open.at(-1)?.id;
    }
    if (id) actionEnd = { id, state: { status: "waiting" } };
  }

  const p = r.pipeline();
  p.hset(key, upd);
  if (agentUpdate) p.hset(K.agents(e.sessionId), { [agentUpdate.id]: JSON.stringify(agentUpdate) });
  if (action) {
    p.rpush(K.actions(e.sessionId), JSON.stringify(action));
    p.ltrim(K.actions(e.sessionId), -ACTION_CAP, -1);
    p.hincrby(key, "actionCount", 1);
  }
  if (actionEnd) p.hset(K.actionState(e.sessionId), { [actionEnd.id]: JSON.stringify(actionEnd.state) });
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
    .map((a) => ({ ...a, type: canonicalAgent(a.type) }))
    .sort((a, b) => a.startedAt - b.startedAt);
  const status = (str(raw.status) ?? "starting") as SessionStatus;
  const updatedAt = num(raw.updatedAt);
  return {
    id: String(raw.id),
    ticket: str(raw.ticket) ?? NO_TICKET,
    workspace: str(raw.workspace),
    command: str(raw.command) ? canonicalCommand(String(raw.command)) : undefined,
    status,
    statusTs: num(raw.statusTs),
    tool: str(raw.tool) || undefined,
    agent: str(raw.agent) ? canonicalAgent(String(raw.agent)) : undefined,
    waitingReason: str(raw.waitingReason) || undefined,
    summary: str(raw.summary) || undefined,
    startedAt: num(raw.startedAt),
    updatedAt,
    queueId: str(raw.queueId),
    agents,
    model: str(raw.model) || undefined,
    actionCount: num(raw.actionCount) || undefined,
    // A session waiting on Sophia can sit for hours (a pipeline gate, an approval); only call it stalled after a day.
    stale: ACTIVE_STATUSES.includes(status) && now - updatedAt > (status === "waiting" ? 24 * 60 * 60 * 1000 : STALE_MS),
  };
}

function parseQueue(raw: Record<string, unknown> | null): QueueItem | null {
  if (!raw || !raw.id) return null;
  return {
    id: String(raw.id),
    ticket: String(raw.ticket),
    command: canonicalCommand(String(raw.command)),
    args: str(raw.args) || undefined,
    status: String(raw.status) as QueueItem["status"],
    createdAt: num(raw.createdAt),
    launchedAt: raw.launchedAt ? num(raw.launchedAt) : undefined,
    sessionId: str(raw.sessionId) || undefined,
    released: raw.released === 1 || raw.released === "1" || raw.released === true,
    held: raw.held === 1 || raw.held === "1" || raw.held === true,
    priority: raw.priority === 1 || raw.priority === "1" || raw.priority === true,
    openedIn: raw.openedIn === "terminal" ? "terminal" : raw.openedIn === "cmux" ? "cmux" : undefined,
    openNote: str(raw.openNote) || undefined,
  };
}

/** The runner reports where it opened a claimed item, and why when it fell back from the chosen app. */
export async function markOpened(id: string, openedIn: unknown, note: unknown) {
  if (openedIn !== "cmux" && openedIn !== "terminal") throw new Error("openedIn must be cmux or terminal");
  const r = redis();
  if (!(await r.exists(K.queueItem(id)))) throw new Error("Queue item not found");
  await r.hset(K.queueItem(id), { openedIn, openNote: typeof note === "string" ? note.replace(/\s+/g, " ").trim().slice(0, 240) : "" });
}

/** Sessions updated in the last `sinceMs`, newest first. Keeps reads (and Upstash usage) small. */
async function loadSessions(sinceMs = 3 * 24 * 60 * 60 * 1000, limit = 60): Promise<Session[]> {
  const r = redis();
  const ids = await r.zrange<string[]>(K.sessions, "+inf", Date.now() - sinceMs, {
    byScore: true,
    rev: true,
    offset: 0,
    count: limit,
  });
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
  const [sessions, queue, ticketIds, archivedIds, order, mode, maxRaw, openInRaw] = await Promise.all([
    loadSessions(),
    loadQueue(),
    r.zrange<string[]>(K.tickets, 0, 99, { rev: true, withScores: true }),
    r.zrange<string[]>(K.archived, 0, -1, { withScores: true }),
    r.lrange<string>(K.queueList, 0, -1),
    r.get<string>(K.queueMode),
    r.get<number>(K.maxParallel),
    r.get<string>(K.openIn),
  ]);
  const maxParallel = Number(maxRaw) || DEFAULT_MAX_PARALLEL;

  const blank = (id: string, updatedAt: number): TicketSummary => ({
    id,
    name: id === NO_TICKET ? "Sessions without a project" : "Untitled project",
    links: [],
    updatedAt,
    status: "none",
    active: 0,
    waiting: 0,
  });
  const tickets = new Map<string, TicketSummary>();
  for (let i = 0; i < ticketIds.length; i += 2) {
    const id = String(ticketIds[i]);
    tickets.set(id, blank(id, Number(ticketIds[i + 1])));
  }
  for (let i = 0; i < archivedIds.length; i += 2) {
    const id = String(archivedIds[i]);
    const t = tickets.get(id) ?? blank(id, Number(archivedIds[i + 1]));
    t.archivedAt = Number(archivedIds[i + 1]);
    tickets.set(id, t);
  }
  const rank: Record<string, number> = { waiting: 6, running: 5, starting: 4, queued: 3, failed: 2, idle: 1, ended: 0, none: -1 };
  for (const s of sessions) {
    const t = tickets.get(s.ticket) ?? blank(s.ticket, s.updatedAt);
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
    const t = tickets.get(q.ticket) ?? blank(q.ticket, q.createdAt);
    if (rank.queued > rank[t.status]) t.status = "queued";
    tickets.set(q.ticket, t);
  }

  // Sessions start under NO_TICKET and move once a ticket ID shows up; hide the empty bucket.
  if (!sessions.some((s) => s.ticket === NO_TICKET)) tickets.delete(NO_TICKET);

  // Project names and links. Anything that isn't a real project (old data) is dropped.
  const ids = [...tickets.keys()].filter((id) => id !== NO_TICKET);
  if (ids.length) {
    const p = r.pipeline();
    for (const id of ids) p.hgetall(K.project(id));
    const recs = ((await p.exec()) as (Record<string, unknown> | null)[]).map(parseProject);
    ids.forEach((id, i) => {
      const rec = recs[i];
      if (!rec) {
        tickets.delete(id);
        return;
      }
      const t = tickets.get(id)!;
      t.name = rec.name || defaultProjectName(rec.links);
      t.links = rec.links.map(describeLink);
      t.workFile = describeWorkFile(rec.workFile);
      t.steps = resolveSteps(rec.steps);
      t.runMode = rec.runMode;
    });
  }

  // Where each queue-opened session really opened, and recent fallbacks to show as notices.
  const openedBy = new Map(queue.filter((q) => q.openedIn).map((q) => [q.id, q.openedIn!]));
  for (const s of sessions) if (s.queueId && openedBy.has(s.queueId)) s.openedIn = openedBy.get(s.queueId);
  const notices: RunnerNotice[] = queue
    .filter((q) => q.openNote && q.launchedAt && Date.now() - q.launchedAt < 15 * 60 * 1000)
    .map((q) => ({ id: q.id, at: q.launchedAt!, text: q.openNote! }));

  const needsYou = sessions.filter((s) => s.status === "waiting" && !s.stale);
  const running = sessions.filter(isActive);

  let detail: { id: string; sessions: Session[]; events: ActivityEvent[]; queue: QueueItem[] } | undefined;
  if (selected) {
    const raw = await r.lrange<unknown>(K.ticketEvents(selected), 0, 99);
    const events = raw
      .map((e) => (typeof e === "string" ? JSON.parse(e) : e) as ActivityEvent)
      .map((e) => (e.agent ? { ...e, agent: canonicalAgent(e.agent) } : e));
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
    // Recent sessions for the overview board (newest first).
    recent: sessions.slice(0, 40),
    runningCount: running.length,
    queueRunningCount: slotsInUse(sessions, queue),
    maxParallel,
    queueMode: (mode === "manual" || mode === "paused" ? mode : "auto") as QueueMode,
    openIn: (openInRaw === "terminal" ? "terminal" : "cmux") as OpenIn,
    // In the order they'll start.
    queued: order
      .map((id) => queue.find((q) => q.id === String(id)))
      .filter((q): q is QueueItem => !!q && q.status === "queued"),
    detail,
    notices,
  };
}

// ---------- tickets & queue ----------

const cleanName = (name?: string) => name?.replace(/\s+/g, " ").trim().slice(0, 80) || "";

/** Parse a block of links (one per line or separated by spaces/commas) into link IDs. */
function parseLinks(text: string): string[] {
  const parts = text.split(/[\n,]+|\s+(?=https?:|[A-Za-z]{2,6}-\d)/).map((x) => x.trim()).filter(Boolean);
  const ids = [...new Set(parts.map(parseLinkInput))];
  if (ids.length > MAX_LINKS) throw new Error(`A project can hold up to ${MAX_LINKS} links`);
  return ids;
}

async function assertUnowned(links: string[], except?: string) {
  const own = await owners(links);
  const clash = links.findIndex((_, i) => own[i] && own[i] !== except);
  if (clash >= 0) {
    const other = await getProject(own[clash]!);
    throw new Error(`${describeLink(links[clash]).label} is already in “${other?.name || "another project"}”`);
  }
}

/** New project from a name and any mix of Linear tickets and Figma links. Returns its ID. */
export async function createProject(name: string | undefined, linksText: string, workFileText?: string): Promise<string> {
  const links = linksText.trim() ? parseLinks(linksText) : [];
  if (!links.length && !cleanName(name)) throw new Error("Give the project a name or at least one link");
  const workFile = workFileText?.trim() ? parseWorkFile(workFileText) : "";
  await assertUnowned(links);
  const pr: ProjectRecord = { id: newProjectId(), name: cleanName(name) || defaultProjectName(links), links, workFile, steps: [], runMode: DEFAULT_RUN_MODE, createdAt: Date.now() };
  await saveProject(pr, links);
  return pr.id;
}

export async function addLinks(pid: string, linksText: string) {
  const pr = await getProject(pid);
  if (!pr) throw new Error("Project not found");
  const links = parseLinks(linksText).filter((l) => !pr.links.includes(l));
  if (!links.length) throw new Error("That link is already in this project");
  if (pr.links.length + links.length > MAX_LINKS) throw new Error(`A project can hold up to ${MAX_LINKS} links`);
  await assertUnowned(links, pid);
  await saveProject({ ...pr, links: [...pr.links, ...links] }, links);
}

export async function removeLink(pid: string, linkId: string) {
  const pr = await getProject(pid);
  if (!pr) throw new Error("Project not found");
  if (!pr.links.includes(linkId)) throw new Error("That link isn't in this project");
  await saveProject({ ...pr, links: pr.links.filter((l) => l !== linkId) }, [], [linkId]);
}

/** Change (or clear, with "") the file the designer and adapter build in. */
export async function setWorkFile(pid: string, input: string) {
  const pr = await getProject(pid);
  if (!pr) throw new Error("Project not found");
  await saveProject({ ...pr, workFile: input.trim() ? parseWorkFile(input) : "" }, []);
}

export function describeWorkFile(workFile: string) {
  const id = workFile || `FIG-${SB_FILE_KEY}`;
  const d = describeLink(id);
  return { ...d, isDefault: !workFile, isOfficial: id.startsWith(`FIG-${OFFICIAL_FILE_KEY}`) };
}

/** Choose which pipeline steps /pipeline runs for a project. /full still runs every step. */
export async function setProjectSteps(pid: string, steps: unknown) {
  const pr = await getProject(pid);
  if (!pr) throw new Error("Project not found");
  if (!Array.isArray(steps)) throw new Error("Pick at least one step");
  const chosen = STEP_IDS.filter((s) => steps.includes(s));
  if (!chosen.length) throw new Error("Pick at least one step");
  await saveProject({ ...pr, steps: chosen.length === STEP_IDS.length ? [] : chosen }, []);
}

/** For /pipeline: the project (by ID, or by any of its links) and the steps chosen for it. */
export async function lookupProjectSteps(pid: string | undefined, links: string[]) {
  let id = pid && isProjectId(pid) ? pid : undefined;
  if (!id) id = (await owners(links.filter(isLinkId).slice(0, MAX_LINKS))).find((o): o is string => !!o);
  const pr = id ? await getProject(id) : null;
  if (!pr) return null;
  return { project: pr.id, name: pr.name, steps: resolveSteps(pr.steps), all: !pr.steps.length, runMode: pr.runMode };
}

/** Accept edits (step by step) or Auto for a project's runs. */
export async function setRunMode(pid: string, mode: unknown) {
  const pr = await getProject(pid);
  if (!pr) throw new Error("Project not found");
  if (mode !== "auto" && mode !== "acceptEdits") throw new Error("Mode must be auto or acceptEdits");
  await saveProject({ ...pr, runMode: mode }, []);
}

/** Archive (archived=true) or restore a project. Archiving keeps everything and cancels its queued steps. */
export async function setArchived(pid: string, archived: boolean) {
  if (!(await getProject(pid))) throw new Error("Project not found");
  const r = redis();
  if (!archived) {
    const p = r.pipeline();
    p.zrem(K.archived, pid);
    p.zadd(K.tickets, { score: Date.now(), member: pid });
    await p.exec();
    return;
  }
  const queued = (await loadQueue()).filter((q) => q.ticket === pid && q.status === "queued");
  for (const q of queued) await cancel(q.id);
  await r.zadd(K.archived, { score: Date.now(), member: pid });
}

/**
 * Delete an archived project for good: the project, its link index entries, its sessions, activity and queue items.
 * Refuses while one of its sessions is still running or waiting.
 */
export async function deleteProject(pid: string) {
  const r = redis();
  const pr = await getProject(pid);
  if (!pr) throw new Error("Project not found");
  if ((await r.zscore(K.archived, pid)) === null) throw new Error("Archive the project before deleting it");
  const [sids, queue, recent] = await Promise.all([r.smembers<string[]>(K.ticketSessions(pid)), loadQueue(), loadSessions()]);
  if (recent.some((s) => s.ticket === pid && isActive(s))) throw new Error("A session in this project is still running. Close it first.");
  const items = queue.filter((q) => q.ticket === pid);
  const p = r.pipeline();
  p.del(K.project(pid), K.ticketSessions(pid), K.ticketEvents(pid));
  for (const sid of sids.map(String)) p.del(K.session(sid), K.agents(sid), K.actions(sid), K.actionState(sid));
  if (sids.length) p.zrem(K.sessions, ...sids.map(String));
  if (pr.links.length) p.hdel(K.linkIndex, ...pr.links);
  for (const q of items) {
    p.lrem(K.queueList, 0, q.id);
    p.zrem(K.queueAll, q.id);
    p.del(K.queueItem(q.id));
  }
  p.zrem(K.tickets, pid);
  p.zrem(K.archived, pid);
  await p.exec();
}

/** A session's tool calls, oldest first, each with its current status. */
export async function getActions(sessionId: string): Promise<{ actions: AgentAction[]; trimmed: boolean }> {
  const r = redis();
  const [raw, states, count] = await Promise.all([
    r.lrange<unknown>(K.actions(sessionId), 0, -1),
    r.hgetall<Record<string, unknown>>(K.actionState(sessionId)),
    r.hget<unknown>(K.session(sessionId), "actionCount"),
  ]);
  const actions = raw.map((a) => {
    const base = (typeof a === "string" ? JSON.parse(a) : a) as AgentAction;
    const st = states?.[base.id];
    const state = (typeof st === "string" ? JSON.parse(st) : st) as Partial<AgentAction> | undefined;
    return { ...base, agent: base.agent ? canonicalAgent(base.agent) : undefined, ...(state ?? {}), status: state?.status ?? "running" } as AgentAction;
  });
  return { actions, trimmed: num(count) > actions.length };
}

export async function renameProject(pid: string, name: string) {
  const pr = await getProject(pid);
  if (!pr) throw new Error("Project not found");
  const n = cleanName(name);
  if (!n) throw new Error("Names can't be empty");
  await saveProject({ ...pr, name: n }, []);
}

/**
 * File a session under a project by hand (e.g. from Unfiled sessions). Its activity moves with it,
 * and later events keep it there, because ingest never moves a session out of a real project.
 */
export async function moveSession(sessionId: string, pid: string) {
  if (!isProjectId(pid)) throw new Error("Pick a project");
  const pr = await getProject(pid);
  if (!pr) throw new Error("Project not found");
  const r = redis();
  const cur = await r.hgetall<Record<string, unknown>>(K.session(sessionId));
  if (!cur?.id) throw new Error("Session not found");
  const from = str(cur.ticket) ?? NO_TICKET;
  if (from === pid) return;

  // Upstash returns stored JSON already parsed; re-stringifying gives back the stored string for LREM.
  const parse = (e: unknown) => (typeof e === "string" ? JSON.parse(e) : e) as ActivityEvent;
  const [fromRaw, toRaw] = await Promise.all([r.lrange<unknown>(K.ticketEvents(from), 0, -1), r.lrange<unknown>(K.ticketEvents(pid), 0, -1)]);
  const moved = fromRaw.map(parse).filter((e) => e.sessionId === sessionId);

  const p = r.pipeline();
  p.hset(K.session(sessionId), { ticket: pid });
  p.srem(K.ticketSessions(from), sessionId);
  p.sadd(K.ticketSessions(pid), sessionId);
  p.zadd(K.tickets, { score: Date.now(), member: pid });
  for (const e of moved) p.lrem(K.ticketEvents(from), 1, JSON.stringify(e));
  if (moved.length) {
    const merged = [...toRaw.map(parse), ...moved].sort((a, b) => b.ts - a.ts).slice(0, 150);
    p.del(K.ticketEvents(pid));
    p.rpush(K.ticketEvents(pid), ...merged.map((e) => JSON.stringify(e)));
  }
  await p.exec();
}

export function validateCommand(ticket: string, command: string, args?: string) {
  command = canonicalCommand(command);
  if (!isProjectId(ticket)) throw new Error("Pick a project first");
  if (!QUEUEABLE.has(command)) throw new Error(`/${command} can't be queued from the dashboard`);
  if (args && !ARGS_RE.test(args)) throw new Error("Extra arguments may only be lowercase words, like: postcard social");
  if (args && command !== "adapter" && !PIPELINE_RUNS.has(command)) throw new Error("Only /adapter, /pipeline and /full take extra arguments");
}

export async function enqueue(ticket: string, command: string, args?: string): Promise<QueueItem> {
  command = canonicalCommand(command);
  validateCommand(ticket, command, args);
  const pr = await getProject(ticket);
  if (!pr) throw new Error("Project not found");
  if (!pr.links.length) throw new Error("Add a Linear ticket or Figma link to this project first");
  const r = redis();
  const existing = await loadQueue();
  if (existing.some((q) => q.ticket === ticket && q.command === command && q.status === "queued")) {
    throw new Error(`/${command} for “${pr.name}” is already queued`);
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

/**
 * Open a session for a project now: /intake when it has links, a plain session when it doesn't
 * (or always a plain one with plain=true, for the project page's Open button).
 * It goes to the front of the line and starts even in Manual or Paused mode (Sophia just asked for it),
 * but still waits for a free slot.
 */
export async function startProjectSession(pid: string, plain = false): Promise<QueueItem> {
  const pr = await getProject(pid);
  if (!pr) throw new Error("Project not found");
  const command = pr.links.length && !plain ? "intake" : OPEN_COMMAND;
  const item: QueueItem = { id: crypto.randomUUID(), ticket: pid, command, status: "queued", createdAt: Date.now(), released: true, priority: true };
  const p = redis().pipeline();
  p.hset(K.queueItem(item.id), { ...item, args: "", released: 1, priority: 1 });
  p.lpush(K.queueList, item.id);
  p.zadd(K.queueAll, { score: item.createdAt, member: item.id });
  p.zadd(K.tickets, { score: item.createdAt, member: pid });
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

/** Launched by the runner but its session hasn't reported in yet: holds a slot for 10 minutes. */
function isLaunching(q: QueueItem) {
  return q.status === "launched" && !q.sessionId && !!q.launchedAt && Date.now() - q.launchedAt < 10 * 60 * 1000;
}

/** Queue slots in use: active queue-started sessions plus launches still opening. */
function slotsInUse(sessions: Session[], queue: QueueItem[]) {
  return sessions.filter((s) => isActive(s) && s.queueId).length + queue.filter(isLaunching).length;
}

export async function setQueueMode(mode: QueueMode) {
  await redis().set(K.queueMode, mode);
}

export async function setOpenIn(openIn: OpenIn) {
  await redis().set(K.openIn, openIn);
}

/** Pause or resume one queued step. It keeps its place in line either way. */
export async function holdQueued(id: string, held: boolean) {
  const r = redis();
  const item = parseQueue(await r.hgetall(K.queueItem(id)));
  if (!item || item.status !== "queued") throw new Error("Only queued steps can be paused");
  await r.hset(K.queueItem(id), { held: held ? 1 : 0, released: 0 });
}

/** Manual mode: let the next `count` queued steps start (the runner picks them up within seconds). */
export async function releaseNext(count: number): Promise<number> {
  const r = redis();
  const [order, queue] = await Promise.all([r.lrange<string>(K.queueList, 0, -1), loadQueue()]);
  const next = order
    .map((id) => queue.find((q) => q.id === String(id)))
    .filter((q): q is QueueItem => !!q && q.status === "queued" && !q.released && !q.held)
    .slice(0, Math.max(0, Math.min(count, 8)));
  if (!next.length) return 0;
  const p = r.pipeline();
  for (const q of next) p.hset(K.queueItem(q.id), { released: 1 });
  await p.exec();
  return next.length;
}

/** Reorder a queued step: "up", "down", "top", or "index" (drag and drop). Only queued steps move. */
export async function moveQueued(id: string, to: "up" | "down" | "top" | "index", index = 0) {
  const r = redis();
  const [order, queue] = await Promise.all([r.lrange<string>(K.queueList, 0, -1), loadQueue()]);
  const ids = order.map(String).filter((x) => queue.some((q) => q.id === x && q.status === "queued"));
  const i = ids.indexOf(id);
  if (i < 0) throw new Error("Only queued steps can be moved");
  const last = ids.length - 1;
  const j =
    to === "index"
      ? Math.max(0, Math.min(last, Math.floor(index)))
      : to === "top"
        ? 0
        : to === "up"
          ? Math.max(0, i - 1)
          : Math.min(last, i + 1);
  if (i === j) return;
  ids.splice(i, 1);
  ids.splice(j, 0, id);
  const p = r.multi();
  p.del(K.queueList);
  p.rpush(K.queueList, ...ids);
  await p.exec();
}

/**
 * Called by the local queue runner. Returns the next queued item it may launch, or null.
 * Rules:
 * - At most `max` queue-started runs at once. Sessions you start yourself don't count.
 * - Any number of read-only steps (intake, review, feedback, close) per project, side by side.
 * - Only one step that edits Figma (build, revise, adapt) per project at a time, whoever started it.
 */
export async function claim(max: number): Promise<QueueItem | null> {
  const r = redis();
  await r.set(K.maxParallel, max);
  const [sessions, queue, order, mode, openInRaw] = await Promise.all([
    loadSessions(STALE_MS + 60_000, 40),
    loadQueue(),
    r.lrange<string>(K.queueList, 0, -1),
    r.get<string>(K.queueMode),
    r.get<string>(K.openIn),
  ]);
  const openIn: OpenIn = openInRaw === "terminal" ? "terminal" : "cmux";
  const editing = new Set<string>();
  for (const s of sessions) {
    if (isActive(s) && s.command && EDITING_COMMANDS.has(s.command)) editing.add(s.ticket);
  }
  for (const q of queue) if (isLaunching(q) && EDITING_COMMANDS.has(q.command)) editing.add(q.ticket);
  const paused = mode === "paused";
  if (slotsInUse(sessions, queue) >= max) return null;
  const manual = mode === "manual";
  const now = Date.now();
  const byId = new Map(queue.map((q) => [q.id, q]));
  for (const id of order.map(String)) {
    const q = byId.get(id);
    if (!q || q.status !== "queued") continue;
    if (q.held) continue;
    if (paused && !q.priority) continue;
    if (manual && !q.released) continue;
    if (EDITING_COMMANDS.has(q.command) && editing.has(q.ticket)) continue;
    const p = r.pipeline();
    const pr = await getProject(q.ticket);
    if (!pr || (!pr.links.length && q.command !== OPEN_COMMAND)) {
      // Project deleted or emptied since it was queued: drop the item.
      await r.hset(K.queueItem(id), { status: "cancelled" });
      await r.lrem(K.queueList, 0, id);
      continue;
    }
    p.hset(K.queueItem(id), { status: "launched", launchedAt: now });
    p.lrem(K.queueList, 0, id);
    await p.exec();
    return {
      ...q,
      status: "launched",
      launchedAt: now,
      name: pr.name,
      links: pr.links.map((l) => describeLink(l).arg),
      workFile: describeWorkFile(pr.workFile).arg,
      runMode: pr.runMode,
      openIn,
    };
  }
  return null;
}
