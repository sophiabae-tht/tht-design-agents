"use client";

import { useState } from "react";
import { Archive, ArrowClockwise, CheckCircle, FastForward, Footprints, ArrowCounterClockwise, Check, Play, TerminalWindow, Trash, FigmaLogo, PencilSimple, Plus, Queue as QueueIcon, Ticket, X } from "@phosphor-icons/react";
import { DEFAULT_RUN_MODE, FULL_COMMAND, cleanFormats, OPEN_COMMAND, PIPELINE, PIPELINE_COMMAND, PIPELINE_RUNS, type ProjectLink, type RunMode, type Session, type TicketSummary } from "@/lib/types";
import { QueueList } from "./Queue";
import SessionCard from "./SessionCard";
import {
  noDots,
  AGENT_TEAM,
  ActivityList,
  Empty,
  PageHeader,
  Pill,
  Progress,
  ago,
  appLabel,
  currentStep,
  linkSummary,
  pipelineSteps,
  type DashboardState,
  useOpenIn,
  windowWord,
} from "./shared";

type Detail = NonNullable<DashboardState["detail"]>;

const RUN_MODES: { mode: RunMode; label: string; icon: typeof Footprints; text: string }[] = [
  {
    mode: "acceptEdits",
    label: "Accept edits",
    icon: Footprints,
    text: "Step by step: one agent at a time, and it stops after each step for your go-ahead. You approve tool calls as they come up.",
  },
  {
    mode: "auto",
    label: "Auto",
    icon: FastForward,
    text: "Runs by itself from step to step. It still stops for Linear comments, Slack, the official file and anything sent out.",
  },
];

function ProjectCard({
  project,
  sessions,
  queued,
  onChangeWorkFile,
  onAddLinks,
  onRemoveLink,
}: {
  project: TicketSummary;
  sessions: Session[];
  queued: number;
  onChangeWorkFile: () => void;
  onAddLinks: (pid: string, links: string) => Promise<boolean>;
  onRemoveLink: (pid: string, link: ProjectLink) => void;
}) {
  const [text, setText] = useState("");
  const [adding, setAdding] = useState(false);
  const waiting = sessions.filter((s) => s.status === "waiting" && !s.stale).length;
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (text.trim() && (await onAddLinks(project.id, text))) {
      setText("");
      setAdding(false);
    }
  };
  return (
    <section className="projectBar stacked" aria-label="Project summary">
      <div className="barSection">
        <h3 className="t-small c-strong">Runs</h3>
        <div className="barStats">
          <span className="barStat"><b className="t-h4 c-strong">{sessions.length}</b><span className="t-tiny c-weaker">total</span></span>
          <span className={`barStat ${waiting ? "waiting" : ""}`}>
            <b className="t-h4 c-strong">{waiting}</b>
            <span className="t-tiny c-weaker">{waiting ? <span className="dot waiting" aria-hidden="true" /> : null}waiting</span>
          </span>
          <span className="barStat"><b className="t-h4 c-strong">{queued}</b><span className="t-tiny c-weaker">queued</span></span>
        </div>
      </div>

      <div className="barSection">
        <h3 className="t-small c-strong">Work file</h3>
        <div className={`workFile ${project.workFile?.isOfficial ? "official" : ""}`}>
          <span className="workFileIcon" aria-hidden="true"><FigmaLogo size={16} weight="bold" /></span>
          <span className="workFileText">
            {project.workFile ? (
              <a className="t-small c-strong truncate" href={project.workFile.url} target="_blank" rel="noreferrer" title={project.workFile.url}>
                {project.workFile.label}
              </a>
            ) : (
              <span className="t-small c-strong truncate">[SB] Assets</span>
            )}
            <span className={`t-tiny truncate ${project.workFile?.isOfficial ? "c-alert" : "c-weaker"}`}>
              {project.workFile?.isOfficial ? "Official file, edits ask first" : project.workFile?.isDefault ? "Default" : "Chosen for this project"}
            </span>
          </span>
          <button className="btn xs ghost" onClick={onChangeWorkFile}><PencilSimple size={12} weight="bold" />Change</button>
        </div>
      </div>

      <div className="barSection barLinks">
        <h3 className="t-small c-strong">Links <span className="t-tiny c-weaker num">{project.links.length}</span></h3>
        <div className="chipRow">
          {project.links.map((l) => (
            <span key={l.id} className="linkChip">
              <span className={`linkKind ${l.kind}`}>
                {l.kind === "linear" ? <Ticket size={16} weight="bold" aria-hidden="true" /> : <FigmaLogo size={16} weight="bold" aria-hidden="true" />}
              </span>
              <a className="t-tiny c-strong truncate" href={l.url} target="_blank" rel="noreferrer" title={l.url}>{l.label}</a>
              <button className="btn icon xs" aria-label={`Remove ${l.label}`} title="Remove link" onClick={() => onRemoveLink(project.id, l)}><X size={12} weight="bold" /></button>
            </span>
          ))}
          {adding ? (
            <form className="addRow inlineAdd" onSubmit={submit}>
              <input
                className="sm"
                type="text"
                autoFocus
                placeholder="Paste a ticket or Figma link"
                aria-label="Add a Linear ticket or Figma link"
                value={text}
                onChange={(e) => setText(e.target.value)}
                onKeyDown={(e) => e.key === "Escape" && (setAdding(false), setText(""))}
              />
              <button className="btn xs" type="submit">Add</button>
              <button className="btn icon xs" type="button" aria-label="Cancel" onClick={() => (setAdding(false), setText(""))}><X size={12} weight="bold" /></button>
            </form>
          ) : (
            <button className="btn xs ghost" onClick={() => setAdding(true)}><Plus size={12} weight="bold" />Add link</button>
          )}
        </div>
      </div>
    </section>
  );
}

/**
 * What the adapter makes for this project, e.g. "postcard social". Saved to the project when you press Enter or leave
 * the field, and used by every run that includes Adapt: its own Queue button, Run pipeline and Run all steps. The key
 * remounts it whenever the saved value changes, here or in another window, so the field always starts from what's saved.
 */
function FormatsField({ saved, onSave }: { saved: string; onSave: (formats: string) => Promise<boolean> }) {
  const [draft, setDraft] = useState(saved);
  const [state, setState] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const dirty = cleanFormats(draft) !== saved;
  const save = async () => {
    if (!dirty) return;
    setState("saving");
    const ok = await onSave(cleanFormats(draft));
    setState(ok ? "saved" : "error");
    if (ok) setDraft(cleanFormats(draft));
  };
  const status =
    state === "saving" ? "Saving…" : state === "error" ? "Didn't save. Try again." : dirty ? "Press Enter to save" : state === "saved" ? "Saved" : saved ? "Saved to this project" : "";
  return (
    <div className="formatsField">
      <label className="formatsHead" htmlFor="adaptFormats">
        <span className="t-tiny c-weak">Formats to make</span>
        {status ? (
          <span className={`formatsStatus t-tiny ${state === "error" ? "error" : dirty || state === "saving" ? "pending" : "saved"}`}>
            {!dirty && state !== "error" && state !== "saving" ? <CheckCircle size={12} weight="fill" /> : null}
            {status}
          </span>
        ) : null}
      </label>
      <input
        id="adaptFormats"
        className="sm"
        type="text"
        placeholder="postcard, social post"
        value={draft}
        onChange={(e) => (setDraft(e.target.value), setState("idle"))}
        onBlur={save}
        onKeyDown={(e) => e.key === "Enter" && (e.currentTarget as HTMLInputElement).blur()}
      />
      <p className="t-tiny c-weaker">Used whenever Adapt runs, on its own or in the pipeline. Leave it empty and the adapter recommends formats.</p>
    </div>
  );
}

function PipelinePane({
  project,
  detail,
  now,
  onQueue,
  onSetSteps,
  onSetRunMode,
  onSetFormats,
}: {
  project?: TicketSummary;
  detail?: Detail;
  now: number;
  onQueue: (command: string, args?: string) => void;
  onSetSteps: (steps: string[]) => void;
  onSetRunMode: (mode: RunMode) => void;
  onSetFormats: (formats: string) => Promise<boolean>;
}) {
  const runMode: RunMode = project?.runMode ?? DEFAULT_RUN_MODE;
  const sessions = detail?.sessions ?? [];
  const queue = detail?.queue ?? [];
  const canQueue = !!project?.links.length;
  const steps = pipelineSteps(sessions, queue);
  // Steps /pipeline runs for this project. /full ignores the choice and runs them all.
  const chosen = project?.steps?.length ? project.steps : PIPELINE.map((p) => p.command as string);
  const allChosen = chosen.length === PIPELINE.length;
  const toggle = (command: string, on: boolean) =>
    onSetSteps(on ? PIPELINE.map((p) => p.command as string).filter((c) => c === command || chosen.includes(c)) : chosen.filter((c) => c !== command));
  const doneCount = steps.filter((x) => x.st === "done" && chosen.includes(x.p.command)).length;
  // The adapter's formats are saved on the project; every run that includes Adapt takes them from there.
  const formats = project?.formats ?? "";
  // Each run starts at its first step that hasn't run yet.
  const argsFrom = (next: (typeof steps)[number] | undefined, first: string) =>
    [next && next.p.command !== first ? `from ${next.p.command}` : "", formats].filter(Boolean).join(" ") || undefined;
  const next = steps.find((x) => x.st === "none" && chosen.includes(x.p.command));
  const nextAll = steps.find((x) => x.st === "none");
  // A /pipeline or /full session that's still open (working, or paused at a gate for Sophia) owns the run.
  const app = useOpenIn();
  const openRun = sessions
    .filter((s) => s.command && PIPELINE_RUNS.has(s.command) && (s.status === "starting" || s.status === "running" || s.status === "waiting") && !s.stale)
    .sort((a, b) => b.updatedAt - a.updatedAt)[0];
  const runApp = openRun?.openedIn ? appLabel(openRun.openedIn) : app;
  const openRunStep = openRun ? PIPELINE.find((p) => p.command === currentStep(openRun))?.label : undefined;
  const runBusy = !!openRun || queue.some((q) => PIPELINE_RUNS.has(q.command) && (q.status === "queued" || q.status === "launched"));
  const queuedHere = queue.filter((q) => q.status === "queued");

  return (
    <section className="pane pipelinePane" aria-labelledby="pipelineTitle">
      <header className="paneHead">
        <div>
          <h2 id="pipelineTitle" className="t-h4">Pipeline</h2>
          <p className="t-tiny c-weaker">
            {doneCount} of {chosen.length} {allChosen ? "done" : "chosen steps done"}
          </p>
        </div>
        <div className="pipeRunButtons">
          {!allChosen && nextAll ? (
            <button
              className="btn sm"
              disabled={!canQueue || runBusy}
              onClick={() => onQueue(FULL_COMMAND, argsFrom(nextAll, "intake"))}
              title={`Queues /full${argsFrom(nextAll, "intake") ? ` ${argsFrom(nextAll, "intake")}` : ""}: every step, including the ones left out of this project's pipeline.`}
            >
              Run all steps
            </button>
          ) : null}
          {next ? (
            <button
              className="btn sm primary"
              disabled={!canQueue || runBusy}
              onClick={() => onQueue(PIPELINE_COMMAND, argsFrom(next, chosen[0]))}
              title={`Queues /pipeline${argsFrom(next, chosen[0]) ? ` ${argsFrom(next, chosen[0])}` : ""}: the checked steps in one session. It stops wherever you need to decide.`}
            >
              <Play size={14} weight="bold" />
              {openRun?.status === "waiting" ? "Waiting for you" : openRun ? "Pipeline running" : runBusy ? "Run queued" : next.p.command === chosen[0] ? "Run pipeline" : `Run from ${next.p.label}`}
            </button>
          ) : null}
        </div>
      </header>
      <div className="runModeBar">
        <div className="segmented sm" role="radiogroup" aria-label="How runs go for this project">
          {RUN_MODES.map((m) => (
            <button key={m.mode} role="radio" aria-checked={runMode === m.mode} className={runMode === m.mode ? "on" : ""} onClick={() => runMode !== m.mode && onSetRunMode(m.mode)}>
              <m.icon size={14} weight="bold" aria-hidden="true" />
              {m.label}
            </button>
          ))}
        </div>
        <p className="t-tiny c-weak">{RUN_MODES.find((m) => m.mode === runMode)?.text}</p>
      </div>
      <Progress value={chosen.length ? doneCount / chosen.length : 0} />
      {openRun?.status === "waiting" ? (
        <p className="callout t-tiny">
          {openRun.waitingReason && !openRun.waitingReason.startsWith("Pipeline paused")
            ? `/${openRun.command} is waiting for you: ${noDots(openRun.waitingReason).replace(/\.$/, "")}.${/^Approve .*\(/.test(openRun.waitingReason) ? " A background agent's prompt doesn't show in the main chat: in its workspace, press ↓ and open the agent to answer it." : ""}`
            : `/${openRun.command} paused${openRunStep ? ` after ${openRunStep}` : ""} for your go-ahead.`}{" "}
          Answer it in its {runApp} {windowWord(runApp)} (opened {new Date(openRun.startedAt).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}) and it carries on. Open in {app} starts a separate, empty session.
        </p>
      ) : null}

      <div className="paneScroll">
        <ol className="steps">
          {steps.map(({ p, st, latest, q }, i) => {
            const agent = AGENT_TEAM.find((a) => a.type === p.agent);
            const on = chosen.includes(p.command);
            // Who runs it and whether it edits Figma, on the same line as the name.
            const meta = [agent && agent.name !== p.label ? agent.name : null, p.edits ? "edits Figma" : null, latest ? ago(latest.updatedAt, now) : null]
              .filter(Boolean)
              .join(", ");
            return (
              <li key={p.command} className={`step ${st} ${on ? "" : "off"}`}>
                <span className="stepMarker" aria-hidden="true">{st === "done" ? <Check size={12} weight="bold" /> : st === "running" || st === "starting" || st === "waiting" ? "" : i + 1}</span>
                <div className="stepBody">
                  <span className="stepTitle">
                    <input
                      type="checkbox"
                      className="stepPick"
                      checked={on}
                      disabled={on && chosen.length === 1}
                      onChange={(e) => toggle(p.command, e.target.checked)}
                      aria-label={`Include ${p.label} in /pipeline`}
                      title={on ? "In this project's /pipeline. Uncheck to leave it out; /full still runs it." : "Left out of /pipeline. Check to add it."}
                    />
                    <span className="t-small c-strong">{p.label}</span>
                    {meta ? <span className="t-tiny c-weaker">{meta}</span> : null}
                  </span>
                  {st === "waiting" && latest?.waitingReason ? <span className="t-tiny callout">{noDots(latest.waitingReason)}</span> : null}
                  {p.command === "adapter" && st !== "queued" ? <FormatsField key={`${project?.id}:${formats}`} saved={formats} onSave={onSetFormats} /> : null}
                </div>
                <div className="stepSide">
                  {st === "none" || st === "done" ? (
                    <button className={`btn xs ${st === "done" ? "ghost" : ""}`} disabled={!canQueue} onClick={() => onQueue(p.command, p.command === "adapter" ? formats || undefined : undefined)}>
                      {st === "done" ? <ArrowClockwise size={12} weight="bold" /> : <QueueIcon size={12} weight="bold" />}
                      {st === "done" ? "Run again" : "Queue"}
                    </button>
                  ) : (
                    <Pill status={st === "done" ? "idle" : st} label={q?.held ? "Paused" : undefined} />
                  )}
                </div>
              </li>
            );
          })}
        </ol>
        {!canQueue ? <p className="t-tiny c-weaker">Add a link to queue steps.</p> : null}

        {queuedHere.length ? (
          <div className="paneSection">
            <span className="t-tiny c-weaker">Queued</span>
            <QueueList items={queuedHere} now={now} />
          </div>
        ) : null}
      </div>
    </section>
  );
}

/** Finished runs shown before "Show earlier runs". Open runs always show. */
/** Activity entries the project page shows before "Show earlier": enough to read at a glance without a long page. */
const PROJECT_ACTIVITY_VISIBLE = 12;
const RECENT_FINISHED = 2;

/** The project's runs as their own column, between Pipeline and Activity: newest first. */
function RunsPane({ detail, now }: { detail?: Detail; now: number }) {
  const sessions = [...(detail?.sessions ?? [])].sort((a, b) => b.updatedAt - a.updatedAt);
  const isOpen = (s: Session) => (s.status === "starting" || s.status === "running" || s.status === "waiting") && !s.stale;
  const live = sessions.filter(isOpen).length;
  // Open runs plus the latest finished ones; the rest wait behind a button so the column stays short.
  const [showAll, setShowAll] = useState(false);
  const finishedShown = sessions.filter((s) => !isOpen(s)).slice(0, RECENT_FINISHED).map((s) => s.id);
  const visible = showAll ? sessions : sessions.filter((s) => isOpen(s) || finishedShown.includes(s.id));
  const earlier = sessions.length - visible.length;
  return (
    <section className="pane runsPane" aria-labelledby="runsTitle">
      <header className="paneHead">
        <div>
          <h2 id="runsTitle" className="t-h4">Runs</h2>
          <p className="t-tiny c-weaker">
            {live ? `${live} open, ` : ""}
            {sessions.length} in total
          </p>
        </div>
      </header>
      <div className="paneScroll">
        {sessions.length ? (
          <div className="cards even">
            {visible.map((s) => <SessionCard key={s.id} s={s} now={now} />)}
          </div>
        ) : (
          <Empty>No runs yet.</Empty>
        )}
        {earlier > 0 || showAll ? (
          <button className="btn xs ghost moreButton" onClick={() => setShowAll((v) => !v)}>
            {showAll ? "Show fewer runs" : `Show ${earlier} earlier run${earlier === 1 ? "" : "s"}`}
          </button>
        ) : null}
      </div>
    </section>
  );
}

/**
 * Agents starting and finishing, oldest at the top with the newest at the bottom. It grows with the page instead of scrolling inside
 * its card; the latest entries show and "Show earlier" adds more above.
 */
function ActivityPane({ detail, actions }: { detail?: Detail; actions?: React.ReactNode }) {
  return (
    <section className="pane activityPane" aria-labelledby="activityTitle">
      <header className="paneHead">
        <div>
          <h2 id="activityTitle" className="t-h4">Activity</h2>
          <p className="t-tiny c-weaker"><span className="dot running" aria-hidden="true" /> Agents starting and finishing</p>
        </div>
        {actions}
      </header>
      <div className="paneScroll">
        <ActivityList key={detail?.id} events={detail?.events ?? []} visible={PROJECT_ACTIVITY_VISIBLE} />
      </div>
    </section>
  );
}

/** A project: its card and links, the pipeline steps, and live activity. */
export function ProjectView({
  project,
  detail,
  now,
  onSetFormats,
  onQueue,
  onRename,
  onArchive,
  onDelete,
  onChangeWorkFile,
  onAddLinks,
  onRemoveLink,
  onSetSteps,
  onSetRunMode,
  openIn,
  onOpenSession,
}: {
  project?: TicketSummary;
  detail?: Detail;
  now: number;
  onSetFormats: (pid: string, formats: string) => Promise<boolean>;
  onQueue: (command: string, args?: string) => void;
  openIn: string;
  onOpenSession: (pid: string) => void;
  onRename: (pid: string) => void;
  onArchive: (pid: string, archived: boolean) => void;
  onDelete: (pid: string) => void;
  onChangeWorkFile: (pid: string) => void;
  onAddLinks: (pid: string, links: string) => Promise<boolean>;
  onRemoveLink: (pid: string, link: ProjectLink) => void;
  onSetSteps: (pid: string, steps: string[]) => void;
  onSetRunMode: (pid: string, mode: RunMode) => void;
}) {
  if (!project) {
    return (
      <div className="view">
        <PageHeader crumbs={["Design agents", "Projects"]} title="Project" />
        <Empty>Loading project…</Empty>
      </div>
    );
  }
  const opening = (detail?.queue ?? []).some((q) => q.command === OPEN_COMMAND && (q.status === "queued" || (q.status === "launched" && !q.sessionId)));
  return (
    <div className="view projectView">
      <PageHeader
        crumbs={["Design agents", "Projects"]}
        title={noDots(project.name)}
        meta={
          <span className="metaLine">
            {project.archivedAt ? <span className="tag t-tiny">Archived</span> : null}
            <Pill status={project.status === "none" ? "none" : project.status} />
            <span>{linkSummary(project.links)}</span>
          </span>
        }
        actions={
          <span className="headActions">
            <button className="btn sm ghost" onClick={() => onRename(project.id)}><PencilSimple size={14} weight="bold" />Rename</button>
            {project.archivedAt ? (
              <>
                <button className="btn sm" onClick={() => onArchive(project.id, false)} title="Back to the project list">
                  <ArrowCounterClockwise size={14} weight="bold" />Restore
                </button>
                <button className="btn sm danger" onClick={() => onDelete(project.id)} title="Deletes the project, its sessions and activity for good">
                  <Trash size={14} weight="bold" />Delete
                </button>
              </>
            ) : (
              <button className="btn sm ghost" onClick={() => onArchive(project.id, true)} title="Hides it from the project list and cancels its queued steps. Everything is kept; restore it any time.">
                <Archive size={14} weight="bold" />Archive
              </button>
            )}
          </span>
        }
      />
      {/* Top row: the project overview (its sections stacked) beside the pipeline. Bottom row: Runs beside Activity. */}
      <div className="panes projectTop">
      <ProjectCard
        project={project}
        sessions={detail?.sessions ?? []}
        queued={(detail?.queue ?? []).filter((q) => q.status === "queued").length}
        onChangeWorkFile={() => onChangeWorkFile(project.id)}
        onAddLinks={onAddLinks}
        onRemoveLink={onRemoveLink}
      />
        <PipelinePane project={project} detail={detail} now={now} onSetFormats={(f) => onSetFormats(project.id, f)} onQueue={onQueue} onSetSteps={(steps) => onSetSteps(project.id, steps)} onSetRunMode={(mode) => onSetRunMode(project.id, mode)} />
      </div>
      <div className="panes projectBottom">
          <RunsPane detail={detail} now={now} />
          <ActivityPane
            detail={detail}
            actions={
              <button
                className="btn sm"
                disabled={opening}
                onClick={() => onOpenSession(project.id)}
                title={`Opens a new Claude Code session for ${project.name} in ${openIn}. It files under this project, and opens even when the queue is paused.`}
              >
                <TerminalWindow size={14} weight="bold" />
                {opening ? "Opening…" : `Open in ${openIn}`}
              </button>
            }
          />
      </div>
    </div>
  );
}

/** Sessions that never mentioned a ticket or Figma link. Each can be filed under a project by hand. */
export function UnfiledView({
  detail,
  now,
  projects,
  onMove,
}: {
  detail?: Detail;
  now: number;
  projects: TicketSummary[];
  onMove: (sessionId: string, target: string) => void;
}) {
  const sessions = [...(detail?.sessions ?? [])].sort((a, b) => b.updatedAt - a.updatedAt);
  return (
    <div className="view">
      <PageHeader
        crumbs={["Design agents"]}
        title="Unfiled sessions"
        meta="Sessions with no ticket or Figma link yet. Move one into a project, or start a new project from it."
      />
      <div className="panes two">
        <section className="pane" aria-labelledby="unfiledTitle">
          <header className="paneHead">
            <h2 id="unfiledTitle" className="t-h4">Sessions</h2>
            <span className="countBadge t-tiny">{sessions.length}</span>
          </header>
          <div className="scroll paneScroll">
            {sessions.length ? (
              <div className="cards even">
                {sessions.map((s) => (
                  <SessionCard key={s.id} s={s} now={now} actions={<MoveSession sessionId={s.id} projects={projects} onMove={onMove} />} />
                ))}
              </div>
            ) : (
              <Empty>None.</Empty>
            )}
          </div>
        </section>
        <ActivityPane detail={detail} />
      </div>
    </div>
  );
}

export const NEW_FROM_SESSION = "__newFromSession";

function MoveSession({ sessionId, projects, onMove }: { sessionId: string; projects: TicketSummary[]; onMove: (sessionId: string, target: string) => void }) {
  return (
    <label className="moveSession">
      <span className="t-tiny c-weak">Move to</span>
      <select
        className="select"
        value=""
        aria-label="Move this session to a project"
        onChange={(e) => e.target.value && onMove(sessionId, e.target.value)}
      >
        <option value="">Choose a project…</option>
        <option value={NEW_FROM_SESSION}>New project…</option>
        {projects.length ? (
          <optgroup label="Projects">
            {projects.map((p) => (
              <option key={p.id} value={p.id}>{p.name}</option>
            ))}
          </optgroup>
        ) : null}
      </select>
    </label>
  );
}
