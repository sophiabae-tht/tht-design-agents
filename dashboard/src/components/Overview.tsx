"use client";

import type { OpenIn, QueueItem, QueueMode, Session } from "@/lib/types";
import { NO_TICKET, PIPELINE, PIPELINE_RUNS } from "@/lib/types";
import { ArrowRight, CheckCircle, Info, Play, Plus, Rows, TerminalWindow, Tray, WarningCircle } from "@phosphor-icons/react";
import { QueueList } from "./Queue";
import {
  Parts,
  noDots,
  AGENT_TEAM,
  Avatar,
  Empty,
  MODE_TEXT,
  NEW_PROJECT,
  Pill,
  AGENTS_VIEW,
  agentStatus,
  ago,
  clock,
  currentStep,
  pipelineSteps,
  statusOf,
  useName,
  type AgentInfo,
  type DashboardState,
  appLabel,
  useOpenIn,
  windowWord,
} from "./shared";

const MODES: { mode: QueueMode; label: string }[] = [
  { mode: "auto", label: "Auto" },
  { mode: "manual", label: "Manual" },
  { mode: "paused", label: "Paused" },
];

const DAY = 24 * 3600_000;

// ---------- helpers ----------

function greeting(now: number) {
  const h = new Date(now).getHours();
  return h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
}

function plural(n: number, one: string, many: string) {
  return `${n} ${n === 1 ? one : many}`;
}

function primaryAgent(s: Session): AgentInfo | undefined {
  const type = s.agent || s.agents.filter((a) => a.type && a.type !== "agent").at(-1)?.type;
  return AGENT_TEAM.find((a) => a.type === type);
}

// ---------- cards ----------

function BriefCard({ state, onOpen }: { state: DashboardState; onOpen: (id: string) => void }) {
  const now = state.now;
  const recent = state.recent ?? [];
  const needs = state.needsYou.length;
  const working = recent.filter((s) => !s.stale && (s.status === "running" || s.status === "starting")).length;
  const done = recent.filter((s) => (s.status === "idle" || s.status === "ended") && now - s.updatedAt < DAY).length;
  const queued = state.queued.length;
  const first = needs ? `${plural(needs, "thing needs", "things need")} you.` : "Nothing needs you.";
  const rest = [
    working ? `${plural(working, "agent is", "agents are")} working` : "no agents are working",
    queued ? `${plural(queued, "step is", "steps are")} queued` : null,
    done ? `${done} finished today` : null,
  ].filter(Boolean) as string[];
  const restText = rest.length > 1 ? `${rest.slice(0, -1).join(", ")} and ${rest.at(-1)}` : rest[0];
  const unfiled = state.tickets.find((t) => t.id === NO_TICKET);

  return (
    <section className="tile brief" aria-label="Today's brief">
      <p className="briefText t-h3">
        <span className={needs ? "c-alert" : ""}>{first}</span> {restText[0].toUpperCase() + restText.slice(1)}.
      </p>
      <div className="briefActions">
        <button className="btn sm" onClick={() => onOpen(NEW_PROJECT)}><Plus size={16} weight="bold" />New project</button>
        {unfiled?.active ? (
          <button className="btn sm" onClick={() => onOpen(NO_TICKET)}><Tray size={16} weight="bold" />Unfiled sessions <span className="count t-upper">{unfiled.active}</span></button>
        ) : null}
      </div>
    </section>
  );
}

function NeedsYouCard({ sessions, onOpen, now }: { sessions: Session[]; onOpen: (id: string) => void; now: number }) {
  const app = useOpenIn();
  const nameOf = useName();
  const [top, ...rest] = sessions;
  const agent = top ? primaryAgent(top) : undefined;
  return (
    <section className="tile needs" aria-labelledby="needsTitle">
      <header className="tileHead">
        <h2 id="needsTitle" className="t-h4 titleWithCount">
          {sessions.length ? <WarningCircle className="c-alert" size={20} weight="bold" aria-hidden="true" /> : null}
          Needs you {sessions.length ? <span className="count t-upper">{sessions.length}</span> : null}
        </h2>
      </header>
      {top ? (
        <>
          <div className="needsTop">
            <div className="needsWho">
              {agent ? <Avatar tone={agent.tone} icon={agent.icon} /> : <Avatar tone="amber" icon={WarningCircle} />}
              <div className="needsText">
                <span className="t-small c-strong truncate">{top.ticket === NO_TICKET ? "Unfiled session" : nameOf(top.ticket)}</span>
                <Parts className="t-tiny c-weak oneLine" items={[top.command ? `/${top.command}` : null, agent?.name, ago(top.updatedAt, now)]} />
              </div>
            </div>
            {top.waitingReason ? <p className="callout t-tiny">{noDots(top.waitingReason)}</p> : null}
            <div className="needsButtons">
              <button className="btn primary" onClick={() => onOpen(top.ticket)}>Open project<ArrowRight size={16} weight="bold" /></button>
              <span className="t-tiny c-weaker">Approve in its {top.openedIn ? appLabel(top.openedIn) : app} {windowWord(top.openedIn ? appLabel(top.openedIn) : app)}</span>
            </div>
          </div>
          {rest.length ? (
            <ul className="needsMore scroll">
              {rest.map((s) => (
                <li key={s.id}>
                  <button className="needsRow" onClick={() => onOpen(s.ticket)}>
                    <span className="t-tiny c-strong truncate">{s.ticket === NO_TICKET ? "Unfiled" : nameOf(s.ticket)}</span>
                    <span className="t-tiny c-weak truncate">{s.waitingReason ?? (s.command ? `/${s.command}` : "")}</span>
                    <span className="t-tiny c-weaker nowrap">{ago(s.updatedAt, now)}</span>
                  </button>
                </li>
              ))}
            </ul>
          ) : null}
        </>
      ) : (
        <div className="allClear">
          <span className="allClearMark" aria-hidden="true"><CheckCircle size={28} weight="bold" /></span>
          <span className="t-small c-strong">All clear</span>
          <span className="t-tiny c-weaker">Approvals and questions show up here.</span>
        </div>
      )}
    </section>
  );
}

function MetricTile({ label, value, chip, note, tone }: { label: string; value: number; chip: string; note: string; tone: "brand" | "sky" }) {
  return (
    <section className={`tile metric ${tone}`} aria-label={label}>
      <span className="metricLabel t-tiny">{label}</span>
      <span className="metricValue">{value}</span>
      <span className="metricFoot">
        <span className="metricChip t-tiny">{chip}</span>
        <span className="t-tiny">{note}</span>
      </span>
    </section>
  );
}

function duration(ms: number) {
  const m = Math.round(ms / 60_000);
  if (m < 1) return "<1m";
  if (m < 60) return `${m}m`;
  return `${Math.floor(m / 60)}h ${m % 60 ? `${m % 60}m` : ""}`.trim();
}

const RUN_META: Record<string, { label: string; tone: string }> = {
  waiting: { label: "Needs you", tone: "waiting" },
  running: { label: "Working", tone: "running" },
  starting: { label: "Starting", tone: "running" },
  failed: { label: "Failed", tone: "failed" },
  stale: { label: "Stalled", tone: "stale" },
  idle: { label: "Done", tone: "done" },
  ended: { label: "Done", tone: "done" },
};

// What to look at first: anything waiting on you, then live work, then problems, then finished runs.
const RUN_ORDER: Record<string, number> = { waiting: 0, running: 1, failed: 2, stale: 3, done: 4 };
const STEP_LABEL: Record<string, string> = {
  done: "done", running: "working", starting: "starting", waiting: "needs you", failed: "failed", stale: "stalled", queued: "queued", launched: "opening", none: "not started",
};

/** A project's pipeline as one dot per step, with this run's step ringed. */
function PipelineDots({ sessions, queue, current }: { sessions: Session[]; queue: QueueItem[]; current?: string }) {
  const steps = pipelineSteps(sessions, queue);
  const done = steps.filter((x) => x.st === "done").length;
  const label = `Pipeline ${done} of ${steps.length} done: ${steps.map((x) => `${x.p.label} ${STEP_LABEL[x.st] ?? x.st}`).join(", ")}`;
  return (
    <span className="runPipe" role="img" aria-label={label} title={label}>
      <span className="pipeDots" aria-hidden="true">
        {steps.map((x) => (
          <span key={x.p.command} className={`pipeDot ${x.st} ${x.p.command === current ? "current" : ""}`} />
        ))}
      </span>
      <span className="t-tiny c-weaker nowrap">{done}/{steps.length}</span>
    </span>
  );
}

/** Today's runs as a list: what each one is, where its project stands, its state and how long it took. */
function TodayCard({ sessions, queue, now, onOpen }: { sessions: Session[]; queue: QueueItem[]; now: number; onOpen: (id: string) => void }) {
  const nameOf = useName();
  const midnight = new Date(now).setHours(0, 0, 0, 0);
  const runs = sessions
    .filter((s) => s.updatedAt >= midnight)
    .filter((s) => primaryAgent(s) || s.command)
    .map((s) => ({ s, meta: RUN_META[statusOf(s)] ?? RUN_META.idle }))
    .sort((a, b) => (RUN_ORDER[a.meta.tone] ?? 9) - (RUN_ORDER[b.meta.tone] ?? 9) || b.s.updatedAt - a.s.updatedAt);

  const counts = runs.reduce<Record<string, number>>((acc, r) => ({ ...acc, [r.meta.tone]: (acc[r.meta.tone] ?? 0) + 1 }), {});
  // The counts double as the legend: each carries the dot its rows use.
  const summary: { tone: string; text: string }[] = [
    { tone: "waiting", text: `${counts.waiting ?? 0} need${counts.waiting === 1 ? "s" : ""} you` },
    { tone: "running", text: `${counts.running ?? 0} working` },
    { tone: "failed", text: `${counts.failed ?? 0} failed` },
    { tone: "stale", text: `${counts.stale ?? 0} stalled` },
    { tone: "done", text: `${counts.done ?? 0} done` },
  ].filter((c) => counts[c.tone]);

  return (
    <section className="tile today" aria-labelledby="todayTitle">
      <header className="todayHead">
        <h2 id="todayTitle" className="t-h4">Today</h2>
        <p className="todaySub t-tiny c-weaker">
          <span>{plural(runs.length, "run", "runs")}</span>
          {summary.map((c) => (
            <span key={c.tone} className="nowrap"><span className={`swatch ${c.tone}`} aria-hidden="true" />{c.text}</span>
          ))}
        </p>
      </header>

      {runs.length ? (
        <ol className="runRows scroll">
          {runs.map(({ s, meta }) => {
            const active = meta.tone === "running" || meta.tone === "waiting";
            const unfiled = s.ticket === NO_TICKET;
            const project = unfiled ? "Unfiled" : nameOf(s.ticket);
            const step = currentStep(s);
            const label = s.command ? `/${s.command}` : primaryAgent(s)?.name ?? "Session";
            // A pipeline run names the step it's on, as its own word beside the command.
            const stepLabel = s.command && PIPELINE_RUNS.has(s.command) && step ? PIPELINE.find((p) => p.command === step)?.label ?? step : undefined;
            const timing =
              meta.tone === "waiting"
                ? `since ${clock(s.updatedAt)}`
                : active
                  ? `${duration(now - s.startedAt)} so far`
                  : `${duration(s.updatedAt - s.startedAt)}, ended ${clock(s.updatedAt)}`;
            return (
              <li key={s.id}>
                <button className={`runItem ${meta.tone}`} onClick={() => onOpen(s.ticket)} title={`${[label, stepLabel, project].filter(Boolean).join(", ")}, started ${clock(s.startedAt)}`}>
                  <span className={`swatch ${meta.tone}`} aria-hidden="true" />
                  <span className="runLabel">
                    <span className="runTitle">
                      <span className="t-small c-strong nowrap">{label}</span>
                      {stepLabel ? <span className="t-tiny c-weak nowrap">{stepLabel}</span> : null}
                      <span className="t-tiny c-weaker truncate">{project}</span>
                    </span>
                    {unfiled ? null : (
                      <PipelineDots
                        sessions={sessions.filter((x) => x.ticket === s.ticket)}
                        queue={queue.filter((q) => q.ticket === s.ticket)}
                        current={step}
                      />
                    )}
                  </span>
                  <span className="runMeta">
                    <span className={`t-tiny runState ${meta.tone}`}>{meta.label}</span>
                    <span className="t-tiny c-weaker">{timing}</span>
                  </span>
                </button>
              </li>
            );
          })}
        </ol>
      ) : (
        <Empty>No runs yet today.</Empty>
      )}
    </section>
  );
}

function UpNextCard({
  state,
  onOpen,
  onSetMode,
  onStartNext,
  onSetOpenIn,
}: {
  state: DashboardState;
  onOpen: (id: string) => void;
  onSetMode: (mode: QueueMode) => void;
  onStartNext: (count: number) => void;
  onSetOpenIn: (openIn: OpenIn) => void;
}) {
  // cmux keeps several projects tidy in separate workspaces; recommend it once more than one is in play.
  const projectsInPlay = new Set([
    ...state.queued.map((q) => q.ticket),
    ...(state.recent ?? []).filter((s) => !s.stale && (s.status === "running" || s.status === "waiting" || s.status === "starting")).map((s) => s.ticket),
  ]).size;
  const recommendCmux = projectsInPlay > 1;
  const free = Math.max(0, state.maxParallel - state.queueRunningCount);
  const canStart = Math.min(free, state.queued.filter((q) => !q.released && !q.held).length);
  return (
    <section className="tile upnext" aria-labelledby="upNextTitle">
      <header className="tileHead">
        <div>
          <h2 id="upNextTitle" className="t-h4 titleWithCount">
            Up next {state.queued.length ? <span className="countBadge t-tiny">{state.queued.length}</span> : null}
          </h2>
          <p className="t-tiny c-weaker">{MODE_TEXT[state.queueMode]} {state.queueRunningCount} of {state.maxParallel} slots in use.</p>
        </div>
        {state.queueMode === "manual" ? (
          <div className="tileTools">
            <button className="btn sm primary" disabled={!canStart} onClick={() => onStartNext(canStart)}>
              <Play size={14} weight="bold" />{canStart ? `Start next ${canStart}` : "Start next"}
            </button>
          </div>
        ) : null}
      </header>
      {/* Settings: one label column, one control column, so the two switches line up. */}
      <dl className="queueSettings">
        <div className="queueSetting">
          <dt className="t-tiny c-weak">Starts</dt>
          <dd>
            <div className="segmented sm" role="radiogroup" aria-label="Queue mode">
              {MODES.map((m) => (
                <button key={m.mode} role="radio" aria-checked={state.queueMode === m.mode} className={state.queueMode === m.mode ? "on" : ""} onClick={() => onSetMode(m.mode)}>
                  {m.label}
                </button>
              ))}
            </div>
          </dd>
        </div>
        <div className="queueSetting">
          <dt className="t-tiny c-weak">Opens in</dt>
          <dd>
            <div className="segmented sm" role="radiogroup" aria-label="Open queued steps in">
              {(["cmux", "terminal"] as OpenIn[]).map((o) => (
                <button key={o} role="radio" aria-checked={state.openIn === o} className={state.openIn === o ? "on" : ""} onClick={() => onSetOpenIn(o)}>
                  {o === "cmux" ? <Rows size={14} weight="bold" /> : <TerminalWindow size={14} weight="bold" />}
                  {o === "cmux" ? "cmux" : "Terminal"}
                  {o === "cmux" && recommendCmux ? <span className="recommend t-upper">Recommended</span> : null}
                </button>
              ))}
            </div>
          </dd>
        </div>
      </dl>
      <p className="keepOpen t-tiny">
        <Info size={14} weight="bold" aria-hidden="true" />
        <span>
          Keep {state.openIn === "terminal" ? "Terminal" : "cmux"} open while agents work; closing it stops their runs.
          {recommendCmux && state.openIn === "terminal" ? ` ${projectsInPlay} projects in play: cmux keeps them in separate workspaces.` : ""}
        </span>
      </p>
      {state.queued.length ? (
        <div className="scroll tileScroll">
          <QueueList items={state.queued} now={state.now} onOpen={onOpen} />
        </div>
      ) : (
        <div className="queueEmpty">
          <span className="queueEmptyIcon" aria-hidden="true"><Tray size={20} weight="bold" /></span>
          <p className="t-small c-strong">Nothing queued</p>
          <p className="t-tiny c-weaker">Queue a step from a project&apos;s pipeline.</p>
        </div>
      )}
    </section>
  );
}

function TeamCard({ sessions, now, onOpen }: { sessions: Session[]; now: number; onOpen: (id: string) => void }) {
  const team = AGENT_TEAM.map((a) => ({ a, st: agentStatus(a, sessions, now) })).sort((x, y) => y.st.rank - x.st.rank);
  const working = team.filter((t) => t.st.state === "running").length;
  const waiting = team.filter((t) => t.st.state === "waiting").length;
  return (
    <section className="tile team" aria-labelledby="teamTitle">
      <header className="tileHead">
        <div>
          <h2 id="teamTitle" className="t-h4">Agent team</h2>
          <Parts className="t-tiny c-weaker" items={[`${working} of ${AGENT_TEAM.length} working`, waiting ? `${waiting} ${waiting === 1 ? "needs" : "need"} you` : null]} />
        </div>
        <button className="btn xs ghost" onClick={() => onOpen(AGENTS_VIEW)}>All agents<ArrowRight size={12} weight="bold" /></button>
      </header>
      <ul className="teamGrid scroll">
        {team.map(({ a, st }) => (
          <li key={a.type}>
            <button className={`teamMember ${st.state}`} disabled={!st.session} onClick={() => st.session && onOpen(st.session.ticket)} title={a.role}>
              <Avatar tone={a.tone} icon={a.icon} size="sm" />
              <span className="t-tiny c-strong truncate">
                {a.name}
                {st.mode && (st.state === "running" || st.state === "waiting") ? <span className="c-weaker"> {st.mode}</span> : null}
              </span>
              {st.state === "running" || st.state === "waiting" ? (
                <Pill status={st.state} compact />
              ) : (
                <span className="t-tiny c-weaker nowrap">{st.at ? ago(st.at, now) : "—"}</span>
              )}
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}

// ---------- page ----------

/** Today at a glance: a plain brief, what needs you, numbers, the day's runs, the queue and the team. */
export default function Overview({
  state,
  onOpen,
  onSetMode,
  onStartNext,
  onSetOpenIn,
}: {
  state: DashboardState;
  onOpen: (id: string) => void;
  onSetMode: (mode: QueueMode) => void;
  onStartNext: (count: number) => void;
  onSetOpenIn: (openIn: OpenIn) => void;
}) {
  const now = state.now;
  const recent = state.recent ?? [];
  const done = recent.filter((s) => (s.status === "idle" || s.status === "ended") && now - s.updatedAt < DAY).length;
  const runsToday = recent.filter((s) => now - s.updatedAt < DAY).length;
  const dateText = new Date(now).toLocaleDateString([], { weekday: "long", day: "numeric", month: "long" });

  return (
    <div className="view home">
      <header className="pageHeader">
        <div className="pageTitle">
          <p className="t-tiny c-weaker">{dateText}</p>
          <h1 className="t-h1">{greeting(now)}, Sophia</h1>
        </div>
      </header>

      <div className="bento">
        <BriefCard state={state} onOpen={onOpen} />
        <NeedsYouCard sessions={state.needsYou} onOpen={onOpen} now={now} />
        <MetricTile label="Done today" value={done} chip={done ? "On track" : "Quiet"} note={plural(runsToday, "run today", "runs today")} tone="brand" />
        <MetricTile
          label="Queued"
          value={state.queued.length}
          chip={state.queueMode === "paused" ? "Paused" : state.queueMode === "manual" ? "Manual" : "Auto"}
          note={`${state.queueRunningCount}/${state.maxParallel} slots in use`}
          tone="sky"
        />
        <TodayCard sessions={recent} queue={state.queued} now={now} onOpen={onOpen} />
        <UpNextCard state={state} onOpen={onOpen} onSetMode={onSetMode} onStartNext={onStartNext} onSetOpenIn={onSetOpenIn} />
        <TeamCard sessions={recent} now={now} onOpen={onOpen} />
      </div>
    </div>
  );
}
