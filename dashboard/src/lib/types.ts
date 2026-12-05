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
  /** Model the agent runs on: an alias from its definition ("opus") until it finishes, then the exact model ID. */
  model?: string;
  /** Its latest tool call. Each new call replaces it. */
  act?: LiveAction;
}

/** What one tool call is doing now. */
export type ActionStatus = "running" | "waiting" | "done" | "failed";

/** The latest tool call of the main session or one agent. Only this one is kept; each new call replaces it. */
export interface LiveAction {
  id?: string;
  ts: number;
  /** Readable tool name, e.g. "Figma: get screenshot". */
  tool: string;
  /** Short safe label for what the call works on, e.g. "[SB] Assets, node 12:34". */
  detail?: string;
  status: ActionStatus;
  endedAt?: number;
  error?: string;
}

export interface Session {
  /** Where this session opened, when the queue runner opened it (from its queue item). */
  openedIn?: OpenIn;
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
  /** Model the main session runs on, e.g. "claude-opus-5-5". */
  model?: string;
  /** The main session's own latest tool call (agents keep theirs on their run). */
  act?: LiveAction;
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
  /** Filled in when claimed: the project's run mode, so the runner starts Claude Code in that mode. */
  runMode?: RunMode;
  launchedAt?: number;
  sessionId?: string;
  /** Reported by the runner after opening: where the session really opened (cmux can refuse, then it's Terminal). */
  openedIn?: OpenIn;
  /** Reported by the runner when it couldn't use the chosen app: why. */
  openNote?: string;
}

/** A one-off message for Sophia from the queue runner, e.g. cmux refused and the session opened in Terminal. */
export interface RunnerNotice {
  id: string;
  at: number;
  text: string;
}

/**
 * How a project's runs go. acceptEdits: one agent and one step at a time, stopping for Sophia between steps and
 * asking before tool calls as usual. auto: the run carries on by itself from step to step. In both modes the
 * hard approvals in CLAUDE.md (Linear comments, Slack, the official file, anything sent out) still stop and ask.
 */
export type RunMode = "acceptEdits" | "auto";
export const DEFAULT_RUN_MODE: RunMode = "acceptEdits";

export interface TicketSummary {
  /** Steps /pipeline runs for this project, in pipeline order (every step unless Sophia narrowed it). */
  steps?: string[];
  /** Project ID (P-xxxxxxxx), or NO_TICKET for sessions that never named a project. */
  id: string;
  name: string;
  links: ProjectLink[];
  /** Where the designer and adapter build. isDefault = the [SB] file. */
  workFile?: ProjectLink & { isDefault: boolean; isOfficial: boolean };
  updatedAt: number;
  status: SessionStatus | "queued" | "none";
  active: number;
  waiting: number;
  lastCommand?: string;
  /** Set when the project is archived: hidden from the main list, kept in full, restorable. */
  archivedAt?: number;
  /** Accept edits (step by step, the default) or Auto. */
  runMode?: RunMode;
  /** Formats the adapter makes, as plain words. Empty = the adapter recommends them. */
  formats?: string;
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
  /** On Stop: the line where the turn asks Sophia for something (a question, a decision, an approval). */
  asks?: string;
  /** For tool calls and approval prompts: a short safe label for what the call works on. */
  detail?: string;
  /** Ties a tool call's start to its outcome. */
  toolUseId?: string;
  /** On PostToolUseFailure: the error, clipped. */
  error?: string;
  /** On SessionStart and Stop: the session's model. On SubagentStart and SubagentStop: the agent's. */
  model?: string;
  command?: string;
  /** Project ID from THT_PROJECT when the queue runner started the session. */
  project?: string;
  /** Linear tickets and Figma links found in the prompt, as link IDs. */
  links?: string[];
  /** Older hook versions sent a single ticket. Treated as a link. */
  ticket?: string;
  queueId?: string;
}

/**
 * Commands were renamed to their agent's name on 2026-12-02 (single-command agents only; the designer keeps
 * /build, /revise, /graphic and /brand, one per mode). Old names still in Redis (sessions, queued steps, project steps) or typed out of habit
 * map to the new ones here.
 */
export const LEGACY_COMMANDS: Record<string, string> = {
  review: "compliance",
  adapt: "adapter",
  export: "exporter",
  preflight: "marketer",
  close: "librarian",
  audit: "auditor",
  read: "reader",
};
export const canonicalCommand = (c: string) => LEGACY_COMMANDS[c] ?? c;

/**
 * The redesigner, graphic designer and brand designer were merged into one designer agent on 2026-12-03.
 * Agent runs still in Redis under the old names count as the designer.
 */
export const LEGACY_AGENTS: Record<string, string> = {
  redesigner: "designer",
  "graphic-designer": "designer",
  "brand-designer": "designer",
};
export const canonicalAgent = (t: string) => LEGACY_AGENTS[t] ?? t;

/** The designer's mode for each command that calls it. */
export const DESIGNER_MODES: Record<string, string> = {
  build: "redesign",
  revise: "revise",
  graphic: "explore",
  brand: "system",
};

export const NO_TICKET = "NO-TICKET";

/** Commands the dashboard may queue. Each takes a ticket ID. */
/** `edits`: the step changes frames in the [SB] file, so only one such step runs per project at a time. */
export const PIPELINE = [
  { command: "intake", label: "Intake", agent: "intake", edits: false },
  { command: "build", label: "Build", agent: "designer", edits: true },
  { command: "compliance", label: "Review", agent: "compliance-reviewer", edits: false },
  { command: "feedback", label: "Feedback", agent: "feedback", edits: false },
  { command: "revise", label: "Revise", agent: "designer", edits: true },
  { command: "adapter", label: "Adapt", agent: "adapter", edits: true },
  { command: "exporter", label: "Export", agent: "exporter", edits: true },
  { command: "marketer", label: "Preflight", agent: "marketer", edits: false },
  { command: "librarian", label: "Close", agent: "librarian", edits: false },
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
export const ARGS_RE = /^[a-z][a-z ,-]{0,60}$/; // e.g. "postcard social" for /adapter
export const ACTIVE_STATUSES: SessionStatus[] = ["starting", "running", "waiting"];
export const STALE_MS = 30 * 60 * 1000;

/**
 * The formats the adapter makes for a project, kept as plain lowercase words so they pass straight into /adapter and
 * /pipeline. "from" and "to" are dropped: /pipeline reads them as step bounds.
 */
export const cleanFormats = (v: unknown) =>
  String(v ?? "")
    .toLowerCase()
    .replace(/[^a-z0-9 ,-]/g, " ")
    .split(/[\s,]+/)
    .filter((w) => w && w !== "from" && w !== "to")
    .slice(0, 12)
    .join(" ")
    .slice(0, 120);
