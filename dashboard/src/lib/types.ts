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
  /** Manual queue mode: Sophia pressed Start next for this item. */
  released?: boolean;
  /** Paused: keeps its place but is skipped until resumed. */
  held?: boolean;
  /** Opened from New project: starts next even in Manual or Paused mode, but still waits for a free slot. */
  priority?: boolean;
  /** Filled in when the runner claims the item: the project's links as command arguments. */
  links?: string[];
  name?: string;
  /** Filled in when claimed: where the runner should open it. */
  openIn?: OpenIn;
  /** Filled in when claimed: the project's work file as a canonical Figma link. */
  workFile?: string;
  launchedAt?: number;
  sessionId?: string;
}

export interface TicketSummary {
  /** Steps /pipeline runs for this project, in pipeline order (every step unless Sophia narrowed it). */
  steps?: string[];
  /** Project ID (P-xxxxxxxx), or NO_TICKET for sessions that never named a project. */
  id: string;
  name: string;
  links: ProjectLink[];
  /** Where the redesigner and adapter build. isDefault = the [SB] file. */
  workFile?: ProjectLink & { isDefault: boolean; isOfficial: boolean };
  updatedAt: number;
  status: SessionStatus | "queued" | "none";
  active: number;
  waiting: number;
  lastCommand?: string;
  /** Set when the project is archived: hidden from the main list, kept in full, restorable. */
  archivedAt?: number;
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
  /** Project ID from THT_PROJECT when the queue runner started the session. */
  project?: string;
  /** Linear tickets and Figma links found in the prompt, as link IDs. */
  links?: string[];
  /** Older hook versions sent a single ticket. Treated as a link. */
  ticket?: string;
  queueId?: string;
}

export const NO_TICKET = "NO-TICKET";

/** Commands the dashboard may queue. Each takes a ticket ID. */
/** `edits`: the step changes frames in the [SB] file, so only one such step runs per project at a time. */
export const PIPELINE = [
  { command: "intake", label: "Intake", agent: "intake", edits: false },
  { command: "build", label: "Build", agent: "redesigner", edits: true },
  { command: "review", label: "Review", agent: "compliance-reviewer", edits: false },
  { command: "feedback", label: "Feedback", agent: "feedback", edits: false },
  { command: "revise", label: "Revise", agent: "redesigner", edits: true },
  { command: "adapt", label: "Adapt", agent: "adapter", edits: true },
  { command: "export", label: "Export", agent: "exporter", edits: true },
  { command: "preflight", label: "Preflight", agent: "marketer", edits: false },
  { command: "close", label: "Close", agent: "librarian", edits: false },
] as const;

/** One command that runs a project's chosen steps in a single session, stopping at each decision. */
export const PIPELINE_COMMAND = "pipeline";
/** Same as /pipeline, but runs every step whatever is chosen for the project. */
export const FULL_COMMAND = "full";
/** Commands that run several pipeline steps in one session. */
export const PIPELINE_RUNS = new Set<string>([PIPELINE_COMMAND, FULL_COMMAND]);
export const EDITING_COMMANDS = new Set<string>([...PIPELINE.filter((p) => p.edits).map((p) => p.command), ...PIPELINE_RUNS]);
export const DEFAULT_MAX_PARALLEL = 3;
/** auto: start when a slot frees. manual: only after Start next. paused: start nothing. */
export type QueueMode = "auto" | "manual" | "paused";
/** Where the queue runner opens each queued step on Sophia's Mac. */
export type OpenIn = "cmux" | "terminal";

export const QUEUEABLE = new Set<string>([...PIPELINE.map((p) => p.command), ...PIPELINE_RUNS]);
/** Queue command for a plain Claude Code session on a project that has no links yet. Only New project uses it. */
export const OPEN_COMMAND = "open";
export { isProjectId } from "./projects";
import type { ProjectLink } from "./projects";
export type { ProjectLink };
export const ARGS_RE = /^[a-z][a-z ,-]{0,60}$/; // e.g. "postcard social" for /adapt
export const ACTIVE_STATUSES: SessionStatus[] = ["starting", "running", "waiting"];
export const STALE_MS = 30 * 60 * 1000;
