"use client";

/**
 * Shared pieces for every dashboard view: the state shape, formatting helpers,
 * contexts, and small UI building blocks (Panel, Pill, Dot, Empty, SummaryCard).
 * Text uses the Design Library type scale through the t-* classes in globals.css.
 */
import { createContext, useContext, useState } from "react";
import {
  CheckCircle,
  CircleNotch,
  ArrowRight,
  BookOpenText,
  Books,
  ChatCircleDots,
  Check,
  ClipboardText,
  ListMagnifyingGlass,
  Megaphone,
  Export,
  PencilRuler,
  ShieldCheck,
  Swap,
  WarningCircle,
  X,
  Circle,
  CircleDashed,
  Clock,
  Hourglass,
  Lightning,
  XCircle,
  type Icon,
} from "@phosphor-icons/react";
import type { ActivityEvent, AgentRun, OpenIn, RunnerNotice, ProjectLink, QueueItem, QueueMode, Session, TicketSummary } from "@/lib/types";
import { DESIGNER_MODES, PIPELINE, PIPELINE_RUNS } from "@/lib/types";

// ---------- pipeline ----------

// Which pipeline step each agent stands for inside a /pipeline or /full run. The designer is build the first time, revise after.
const AGENT_STEP: Record<string, string> = {
  intake: "intake",
  "compliance-reviewer": "compliance",
  feedback: "feedback",
  adapter: "adapter",
  exporter: "exporter",
  marketer: "marketer",
  librarian: "librarian",
};

interface StepEvent {
  command: string;
  st: string;
  at: number;
  /** When the agent (or the single-step session) started. Agents started together belong to one batch. */
  start: number;
  session: Session;
}

const finished = (st: string) => (st === "idle" || st === "ended" ? "done" : st);

/** Every step a project has run, oldest first: single-step sessions, plus the steps inside /pipeline sessions. */
function stepEvents(sessions: Session[]): StepEvent[] {
  const out: StepEvent[] = [];
  for (const s of [...sessions].sort((a, b) => a.startedAt - b.startedAt)) {
    if (s.command && PIPELINE_RUNS.has(s.command)) {
      for (const a of [...s.agents].sort((x, y) => x.startedAt - y.startedAt)) {
        const command = a.type === "designer" ? (out.some((e) => e.command === "build") ? "revise" : "build") : AGENT_STEP[a.type];
        if (!command) continue;
        // A running agent takes the session's live state (working, needs you, stalled).
        const st = a.status === "failed" ? "failed" : a.status === "running" ? finished(statusOf(s)) : "done";
        out.push({ command, st, at: a.endedAt ?? a.startedAt, start: a.startedAt, session: s });
      }
    } else if (s.command && PIPELINE.some((p) => p.command === s.command)) {
      out.push({ command: s.command, st: finished(statusOf(s)), at: s.updatedAt, start: s.startedAt, session: s });
    }
  }
  return out;
}

/** One pipeline step's state for a project: queued/launched, its latest run's status, done, or none. */
// Compliance runs one reviewer per direction (or per format) at the same time. A step with several agents shows
// the state that matters most: one still working or waiting beats one that failed, which beats done.
const STEP_RANK: Record<string, number> = { waiting: 5, running: 4, starting: 4, stale: 3, failed: 2, done: 1 };
const BATCH_MS = 2 * 60 * 1000;

function stepState(command: string, events: StepEvent[], queue: QueueItem[]) {
  const mine = events.filter((e) => e.command === command);
  const last = [...mine].sort((a, b) => b.at - a.at)[0];
  const latest = last?.session;
  const q = queue.find((x) => x.command === command && (x.status === "queued" || x.status === "launched"));
  if (q) return { st: q.status === "queued" ? "queued" : "launched", latest, q };
  if (!last) return { st: "none", latest, q };
  // Agents in the same session that are still live, or started alongside the latest one.
  const batch = mine.filter(
    (e) => e.session === last.session && ((STEP_RANK[e.st] ?? 0) >= STEP_RANK.stale || Math.abs(e.start - last.start) < BATCH_MS),
  );
  const shown = batch.sort((a, b) => (STEP_RANK[b.st] ?? 0) - (STEP_RANK[a.st] ?? 0) || b.at - a.at)[0] ?? last;
  return { st: shown.st, latest, q };
}

/** Every pipeline step for one project's sessions and queue. */
export function pipelineSteps(sessions: Session[], queue: QueueItem[]) {
  const events = stepEvents(sessions);
  return PIPELINE.map((p) => ({ p, ...stepState(p.command, events, queue) }));
}

/**
 * The designer's mode for one of its runs: from the command (/build, /revise, /graphic, /brand), or inside a
 * /pipeline or /full run, redesign the first time and revise after. Undefined for every other agent.
 */
export function agentMode(type: string, s: Session, run?: AgentRun): string | undefined {
  if (type !== "designer" || !s.command) return undefined;
  if (DESIGNER_MODES[s.command]) return DESIGNER_MODES[s.command];
  if (!PIPELINE_RUNS.has(s.command)) return undefined;
  const designers = s.agents.filter((a) => a.type === "designer");
  const i = run ? designers.findIndex((a) => a.id === run.id) : designers.length - 1;
  return i <= 0 ? "redesign" : "revise";
}

/** The step a /pipeline or /full run is on now (its latest agent), or the session's own command. */
export function currentStep(s: Session): string | undefined {
  if (!s.command || !PIPELINE_RUNS.has(s.command)) return s.command;
  return stepEvents([s]).at(-1)?.command;
}

// ---------- state ----------

export interface DashboardState {
  now: number;
  tickets: TicketSummary[];
  needsYou: Session[];
  recent: Session[];
  runningCount: number;
  queueRunningCount: number;
  maxParallel: number;
  queueMode: QueueMode;
  openIn: OpenIn;
  queued: QueueItem[];
  detail?: { id: string; sessions: Session[]; events: ActivityEvent[]; queue: QueueItem[] };
  /** Recent messages from the queue runner, e.g. cmux refused and a session opened in Terminal. */
  notices?: RunnerNotice[];
}

/** Pseudo-selections for views that aren't projects. */
export const NEW_PROJECT = "__new";
export const AGENTS_VIEW = "__agents";
export const HELP_VIEW = "__help";
export const ARCHIVE_VIEW = "__archive";

// ---------- the agent team ----------

export interface AgentInfo {
  type: string;
  name: string;
  role: string;
  /** Avatar tint, from the periwinkle family plus a few support hues. */
  /** Agent tones are identity only. System tones (brand, amber, rose, mint, slate) stay for status and activity icons. */
  tone:
    | "brand" | "sky" | "mint" | "amber" | "violet" | "rose" | "slate"
    | "agAzure" | "agCobalt" | "agNavy" | "agDusty" | "agTurquoise" | "agCyan"
    | "agTide" | "agViolet" | "agLavender" | "agMauve" | "agPlum" | "agGray";
  /** Phosphor icon, rendered bold. */
  icon: Icon;
  /** One plain sentence on what the agent does. */
  does: string;
  /** Commands that call it. */
  commands: string[];
}

export const AGENT_TEAM: AgentInfo[] = [
  {
    type: "intake", name: "Intake", role: "Turns requests into briefs", tone: "agAzure", icon: ClipboardText,
    does: "Reads the ticket, Slack thread and frames, then writes a brief and flags what's missing.", commands: ["/intake"],
  },
  {
    type: "designer", name: "Designer", role: "Redesigns, revises, explores and proposes", tone: "agCobalt", icon: PencilRuler,
    does: "Redesigns pieces in two directions, applies approved revisions, explores new visuals and proposes system changes. Always a new version; never edits the library.",
    commands: ["/build", "/revise", "/graphic", "/brand"],
  },
  {
    type: "compliance-reviewer", name: "Compliance", role: "Checks client rules", tone: "agViolet", icon: ShieldCheck,
    does: "Checks a frame against client rules, accessibility and print specs. Never edits.", commands: ["/compliance", "/build"],
  },
  {
    type: "feedback", name: "Feedback", role: "Gathers comments into one list", tone: "agCyan", icon: ChatCircleDots,
    does: "Collects Figma, Linear and Slack comments into one change list for you to approve.", commands: ["/feedback"],
  },
  {
    type: "adapter", name: "Adapter", role: "Makes sibling formats", tone: "agTurquoise", icon: Swap,
    does: "Turns an approved piece into other formats, like flyer to postcard or social.", commands: ["/adapter"],
  },
  {
    type: "exporter", name: "Exporter", role: "Gets files ready for print and digital", tone: "agPlum", icon: Export,
    does: "Checks size, bleed, resolution, color and build, then exports the final files with a manifest.", commands: ["/exporter"],
  },
  {
    type: "marketer", name: "Marketer", role: "Final check before release", tone: "agMauve", icon: Megaphone,
    does: "Checks sign-offs, specs, links and copy, then says Go or No-go. Never sends or publishes.", commands: ["/marketer"],
  },
  {
    type: "librarian", name: "Librarian", role: "Keeps the Collateral Library", tone: "agNavy", icon: Books,
    does: "Updates the Collateral Library in Notion when a project is done and flags duplicates.", commands: ["/librarian"],
  },
  {
    type: "auditor", name: "Auditor", role: "Inventories Figma pages", tone: "agGray", icon: ListMagnifyingGlass,
    does: "Lists every piece on a Marketing Collateral page and ranks what's outdated.", commands: ["/auditor"],
  },
  {
    type: "reader", name: "Reader", role: "Studies references", tone: "agDusty", icon: BookOpenText,
    does: "Studies references and writes down what works and how to use it at Thrive.", commands: ["/reader"],
  },
];

const ICON_SIZE = { sm: 16, md: 22, lg: 28 } as const;

/** Rounded tile with a bold Phosphor icon, or short text (project initials). */
export function Avatar({
  tone,
  icon: IconCmp,
  glyph,
  size = "md",
}: {
  tone: AgentInfo["tone"];
  icon?: Icon;
  glyph?: string;
  size?: "sm" | "md" | "lg";
}) {
  return (
    <span className={`avatar ${tone} ${size}`} aria-hidden="true">
      {IconCmp ? <IconCmp size={ICON_SIZE[size]} weight="bold" /> : glyph}
    </span>
  );
}

export function Progress({ value, tone = "brand" }: { value: number; tone?: "brand" | "amber" | "mint" }) {
  const pct = Math.max(0, Math.min(100, Math.round(value * 100)));
  return (
    <div className="progress" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
      <span className={tone} style={{ width: `${pct}%` }} />
    </div>
  );
}

export function StatTile({ value, label, dot }: { value: number | string; label: string; dot?: string }) {
  return (
    <div className={`statTile ${dot ?? ""}`}>
      <span className="t-h3">{value}</span>
      <span className="t-tiny c-weaker">
        {dot ? <span className={`dot ${dot}`} aria-hidden="true" /> : null}
        {label}
      </span>
    </div>
  );
}

export interface AgentState {
  state: "none" | "idle" | "running" | "waiting";
  rank: number;
  runsToday: number;
  session?: Session;
  at?: number;
  tool?: string;
  /** The designer's mode in its latest run (redesign, revise, explore, system). */
  mode?: string;
  summary?: string;
}

/** Where an agent is right now, from the sessions it appears in. */
export function agentStatus(agent: AgentInfo, sessions: Session[], now: number): AgentState {
  let latest: { session: Session; at: number; running: boolean; tool?: string; summary?: string; run: AgentRun } | null = null;
  let runsToday = 0;
  const midnight = new Date(now).setHours(0, 0, 0, 0);
  for (const s of sessions) {
    for (const a of s.agents) {
      if (a.type !== agent.type) continue;
      if ((a.endedAt ?? s.updatedAt) >= midnight) runsToday++;
      const running = a.status === "running" && !s.stale && (s.status === "running" || s.status === "waiting");
      const at = a.endedAt ?? s.updatedAt;
      if (!latest || running || (!latest.running && at > latest.at)) latest = { session: s, at, running, tool: a.tool, summary: a.summary, run: a };
    }
  }
  if (!latest) return { state: "none", rank: 0, runsToday };
  const base = { session: latest.session, at: latest.at, tool: latest.tool, summary: latest.summary, runsToday, mode: agentMode(agent.type, latest.session, latest.run) };
  if (latest.running && latest.session.status === "waiting") return { ...base, state: "waiting", rank: 3 };
  if (latest.running) return { ...base, state: "running", rank: 2 };
  return { ...base, state: "idle", rank: 1 };
}

// ---------- formatting ----------

export const STATUS_LABEL: Record<string, string> = {
  starting: "Starting",
  running: "Working",
  waiting: "Needs you",
  idle: "Done",
  done: "Done",
  ended: "Done",
  failed: "Failed",
  queued: "Queued",
  launched: "Starting",
  stale: "Stalled",
  none: "Not started",
};

export const MODE_TEXT: Record<QueueMode, string> = {
  auto: "Starts when a slot frees.",
  manual: "Waits for Start next.",
  paused: "Nothing new starts.",
};

export function ago(ts: number, now: number) {
  const s = Math.max(0, Math.round((now - ts) / 1000));
  if (s < 60) return `${s}s ago`;
  const m = Math.round(s / 60);
  if (m < 60) return `${m}m ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h}h ago`;
  return `${Math.round(h / 24)}d ago`;
}

export function clock(ts: number) {
  return new Date(ts).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
}

/** "10:42:05 AM": for single actions, where minutes alone don't tell them apart. */
export function clockSec(ts: number) {
  return new Date(ts).toLocaleTimeString([], { hour: "numeric", minute: "2-digit", second: "2-digit" });
}

/** "10:42 – 10:54" (or with seconds). */
export function span(from: number, to: number, seconds = false) {
  const f = seconds ? clockSec : clock;
  return `${f(from)} – ${f(to)}`;
}

export function statusOf(s: Session) {
  return s.stale ? "stale" : s.status;
}

/** Older stored text (link labels, wait reasons, project names) joined its parts with midpoints; show commas instead. */
export const noDots = (s?: string) => (s ?? "").replace(/\s+·\s+/g, ", ");

/**
 * A session's or agent's final message as plain text. Messages are written in Markdown: links keep their text, code,
 * bold and headings lose their marks, and lines run together so a clamped preview reads as one paragraph.
 */
export const plainText = (md?: string) =>
  noDots(
    (md ?? "")
      .replace(/!?\[([^\]]*)\]\([^)]*\)/g, "$1")
      .replace(/`([^`]*)`/g, "$1")
      .replace(/(\*\*|__)(.*?)\1/g, "$2")
      .replace(/^\s{0,3}(#{1,6}\s+|[-*+]\s+|\d+\.\s+|>\s?)/gm, "")
      .replace(/\s+/g, " ")
      .trim(),
  );

/** Parts of a meta line side by side with space between them: a horizontal stack, no divider characters. */
export function Parts({ items, className = "" }: { items: React.ReactNode[]; className?: string }) {
  const shown = items.filter((x) => x !== null && x !== undefined && x !== false && x !== "");
  return (
    <span className={`parts ${className}`}>
      {shown.map((x, i) => (
        <span key={i}>{x}</span>
      ))}
    </span>
  );
}

export function linkSummary(links: ProjectLink[]) {
  if (!links.length) return "No links yet";
  const tickets = links.filter((l) => l.kind === "linear").map((l) => l.label);
  const figma = links.filter((l) => l.kind === "figma").length;
  const ticketText = tickets.slice(0, 2).join(", ") + (tickets.length > 2 ? ` +${tickets.length - 2}` : "");
  const figmaText = figma ? `${figma} Figma ${figma === 1 ? "link" : "links"}` : "";
  return [ticketText, figmaText].filter(Boolean).join(", ");
}

// ---------- contexts ----------

/** Project ID → display name, so every component shows the same names. */
export const NamesContext = createContext<(id: string) => string>((id) => id);
export const useName = () => useContext(NamesContext);

/** Where sessions open (the "Opens in" setting on the Overview), as a display name: "cmux" or "Terminal". */
export const OpenInContext = createContext<OpenIn>("cmux");
export const appLabel = (o?: OpenIn) => (o === "terminal" ? "Terminal" : "cmux");
export const useOpenIn = () => appLabel(useContext(OpenInContext));
/** What Sophia calls one session's place in that app. */
export const windowWord = (app: string) => (app === "cmux" ? "workspace" : "window");

export interface QueueControls {
  order: string[];
  mode: QueueMode;
  onMove: (id: string, to: "up" | "down" | "top" | "index", index?: number) => void;
  onHold: (id: string, held: boolean) => void;
  onCancel: (id: string) => void;
}
export const QueueContext = createContext<QueueControls>({
  order: [],
  mode: "auto",
  onMove: () => {},
  onHold: () => {},
  onCancel: () => {},
});
export const useQueue = () => useContext(QueueContext);

// ---------- UI building blocks ----------

/** One icon per status, so state reads at a glance (and not by color alone). */
export const STATUS_ICON: Record<string, Icon> = {
  waiting: WarningCircle,
  failed: XCircle,
  running: Lightning,
  starting: Lightning,
  queued: Clock,
  launched: Clock,
  idle: Check,
  done: Check,
  ended: Check,
  stale: Hourglass,
  none: CircleDashed,
};

export function Pill({ status, label, compact }: { status: string; label?: string; compact?: boolean }) {
  const StatusIcon = STATUS_ICON[status] ?? Circle;
  const text = label ?? STATUS_LABEL[status] ?? status;
  return (
    <span className={`pill ${status} ${compact ? "compact" : ""}`} title={compact ? text : undefined}>
      <StatusIcon size={14} weight="bold" aria-hidden="true" />
      {compact ? <span className="srOnly">{text}</span> : text}
    </span>
  );
}

export function Dot({ status }: { status: string }) {
  return <span className={`dot ${status}`} aria-hidden="true" />;
}

/** A titled section. Title is Heading 4; the description sits under it in Tiny. */
export function Panel({
  id,
  title,
  description,
  actions,
  children,
  className = "",
}: {
  id: string;
  title: string;
  description?: React.ReactNode;
  actions?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section className={`panel ${className}`} aria-labelledby={id}>
      <header className="panelHead">
        <div className="panelTitle">
          <h2 id={id} className="t-h4">{title}</h2>
          {description ? <p className="t-tiny c-weaker">{description}</p> : null}
        </div>
        {actions ? <div className="panelActions">{actions}</div> : null}
      </header>
      {children}
    </section>
  );
}

export function Empty({ children }: { children: React.ReactNode }) {
  return <p className="empty t-tiny c-weaker">{children}</p>;
}

export function SummaryCard({
  label,
  value,
  hint,
  tone,
}: {
  label: string;
  value: number;
  hint: string;
  tone?: "alert" | "brand";
}) {
  return (
    <div className={`summaryCard ${tone ?? ""}`}>
      <span className="t-upper c-weaker">{label}</span>
      <span className="t-h2 summaryValue">{value}</span>
      <span className="t-tiny c-weak">{hint}</span>
    </div>
  );
}

export function PageHeader({
  crumbs,
  title,
  meta,
  actions,
}: {
  crumbs: string[];
  title: string;
  meta?: React.ReactNode;
  actions?: React.ReactNode;
}) {
  return (
    <header className="pageHeader">
      <div className="pageTitle">
        <p className="crumbs t-tiny c-weaker">{crumbs.join("  ›  ")}</p>
        <h1 className="t-h1">{title}</h1>
        {meta ? <div className="pageMeta t-tiny c-weak">{meta}</div> : null}
      </div>
      {actions ? <div className="pageActions">{actions}</div> : null}
    </header>
  );
}

function eventIcon(e: ActivityEvent): { tone: AgentInfo["tone"]; icon: Icon } {
  if (e.text.startsWith("Waiting on you")) return { tone: "amber", icon: WarningCircle };
  if (e.text.startsWith("Working in the background")) return { tone: "brand", icon: CircleNotch };
  if (e.text.startsWith("Approved") || e.text.startsWith("Back to work")) return { tone: "mint", icon: CheckCircle };
  if (e.kind === "SubagentStart" || e.kind === "SubagentStop") {
    const a = AGENT_TEAM.find((x) => x.type === e.agent);
    if (a) return { tone: a.tone, icon: a.icon };
  }
  if (e.kind === "UserPromptSubmit") return { tone: "brand", icon: ArrowRight };
  if (e.kind === "StopFailure") return { tone: "rose", icon: X };
  if (e.kind === "Stop" || e.kind === "SessionEnd") return { tone: "mint", icon: Check };
  return { tone: "slate", icon: Circle };
}

/** Activity rows shown before "Show earlier". */
const ACTIVITY_VISIBLE = 30;

export function ActivityList({ events, visible = ACTIVITY_VISIBLE }: { events: ActivityEvent[]; visible?: number }) {
  const [limit, setLimit] = useState(visible);
  if (!events.length) return <Empty>No activity yet.</Empty>;
  // Collapse back-to-back repeats ("New instruction" ×6) into one row.
  const rows: { e: ActivityEvent; count: number; oldest: number }[] = [];
  for (const e of events) {
    const last = rows.at(-1);
    if (last && last.e.text === e.text) {
      last.count++;
      last.oldest = e.ts;
    } else rows.push({ e, count: 1, oldest: e.ts });
  }
  // Oldest first, so the newest sits at the bottom. Only the latest few until asked.
  const shown = rows.slice(0, limit).reverse();
  const earlier = rows.length - shown.length;
  return (
    <div className="activityWrap">
      {earlier > 0 ? (
        <button className="btn xs ghost moreButton" onClick={() => setLimit((n) => n + ACTIVITY_VISIBLE)}>
          Show {Math.min(ACTIVITY_VISIBLE, earlier)} earlier
        </button>
      ) : null}
      <ul className="activity">
        {shown.map(({ e, count, oldest }, i) => {
          const icon = eventIcon(e);
          return (
            <li key={`${e.ts}-${i}`} className={i === shown.length - 1 ? "latest" : ""}>
              <Avatar tone={icon.tone} icon={icon.icon} size="sm" />
              <span className="activityText">
                <span className="t-tiny c-strong">
                  {e.text}
                  {count > 1 ? <span className="c-weaker"> ×{count}</span> : null}
                </span>
                <time className="t-tiny c-weaker" dateTime={new Date(e.ts).toISOString()}>
                  {count > 1 ? `${clock(oldest)} – ${clock(e.ts)}` : clock(e.ts)}
                </time>
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/** "claude-opus-5-5" → "Opus 5.5", "sonnet" → "Sonnet", "claude-sonnet-5-5[1m]" → "Sonnet 5.5 (1M)". */
export function modelLabel(m?: string): string | undefined {
  if (!m) return undefined;
  const long = /\[1m\]$/i.test(m) ? " (1M)" : "";
  const id = m.replace(/\[1m\]$/i, "");
  const cap = (w: string) => w.charAt(0).toUpperCase() + w.slice(1);
  const full = id.match(/^claude-([a-z]+)-(\d{1,2})(?:-(\d{1,2}))?(?:-\d{8})?$/);
  if (full) return `${cap(full[1])} ${full[2]}${full[3] ? `.${full[3]}` : ""}${long}`;
  if (id === "inherit") return "Session's model";
  if (/^[a-z]+$/.test(id)) return cap(id) + long;
  return m;
}

/** "4.2s", "1m 05s". */
export function duration(ms: number) {
  if (ms < 1000) return `${Math.max(0, Math.round(ms))}ms`;
  if (ms < 60_000) return `${(ms / 1000).toFixed(ms < 10_000 ? 1 : 0)}s`;
  const m = Math.floor(ms / 60_000);
  return `${m}m ${String(Math.round((ms % 60_000) / 1000)).padStart(2, "0")}s`;
}
