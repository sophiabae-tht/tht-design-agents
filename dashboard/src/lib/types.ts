export type SessionStatus =
  | "starting"
  | "running"
  | "waiting" // waiting on Sophia (permission prompt or a question)
  | "idle" // finished its turn
  | "ended"
  | "failed";

export interface AgentRun {
  id: string;
  type: string;
  status: "running" | "done" | "failed";
  startedAt: number;
  endedAt?: number;
  tool?: string;
  summary?: string;
}

export interface Session {
  id: string;
  ticket: string;
  workspace?: string;
  command?: string;
  status: SessionStatus;
  statusTs: number;
  tool?: string;
  agent?: string;
  waitingReason?: string;
  summary?: string;
  startedAt: number;
  updatedAt: number;
  queueId?: string;
  agents: AgentRun[];
  stale?: boolean;
}

export interface QueueItem {
  id: string;
  ticket: string;
  command: string;
  args?: string;
  status: "queued" | "launched" | "running" | "done" | "cancelled";
  createdAt: number;
  launchedAt?: number;
  sessionId?: string;
}

export interface TicketSummary {
  id: string;
  updatedAt: number;
  status: SessionStatus | "queued" | "none";
  active: number;
  waiting: number;
  lastCommand?: string;
}

export interface ActivityEvent {
  ts: number;
  sessionId: string;
  kind: string;
  text: string;
  agent?: string;
}

/** Normalized event sent by the reporting hook in tht-design-agents. */
export interface IncomingEvent {
  event: string;
  sessionId: string;
  ts: number;
  workspace?: string;
  agentId?: string;
  agentType?: string;
  tool?: string;
  notificationType?: string;
  message?: string;
  summary?: string;
  command?: string;
  ticket?: string;
  queueId?: string;
}

export const NO_TICKET = "NO-TICKET";

/** Commands the dashboard may queue. Each takes a ticket ID. */
export const PIPELINE = [
  { command: "intake", label: "Intake", agent: "intake" },
  { command: "build", label: "Build", agent: "redesigner" },
  { command: "review", label: "Review", agent: "compliance-reviewer" },
  { command: "feedback", label: "Feedback", agent: "feedback" },
  { command: "revise", label: "Revise", agent: "redesigner" },
  { command: "adapt", label: "Adapt", agent: "adapter" },
  { command: "close", label: "Close", agent: "librarian" },
] as const;

export const QUEUEABLE = new Set<string>(PIPELINE.map((p) => p.command));
export const TICKET_RE = /^[A-Z]{2,6}-\d{1,6}$/;
export const ARGS_RE = /^[a-z][a-z ,-]{0,60}$/; // e.g. "postcard social" for /adapt
export const ACTIVE_STATUSES: SessionStatus[] = ["starting", "running", "waiting"];
export const STALE_MS = 30 * 60 * 1000;
