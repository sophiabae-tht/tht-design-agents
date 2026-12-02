"use client";

import { useState } from "react";
import { ArrowClockwise, Check, FigmaLogo, PencilRuler, PencilSimple, Plus, Queue as QueueIcon, Ticket, X } from "@phosphor-icons/react";
import { PIPELINE, type ProjectLink, type Session, type TicketSummary } from "@/lib/types";
import { QueueList } from "./Queue";
import SessionCard from "./SessionCard";
import {
  AGENT_TEAM,
  ActivityList,
  Empty,
  PageHeader,
  Pill,
  Progress,
  StatTile,
  ago,
  linkSummary,
  pipelineSteps,
  type DashboardState,
} from "./shared";

type Detail = NonNullable<DashboardState["detail"]>;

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
  const waiting = sessions.filter((s) => s.status === "waiting" && !s.stale).length;
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (text.trim() && (await onAddLinks(project.id, text))) setText("");
  };
  return (
    <section className="projectBar" aria-label="Project summary">
      <div className="barStats">
        <StatTile value={sessions.length} label="Runs" />
        <StatTile value={waiting} label="Waiting" dot={waiting ? "waiting" : undefined} />
        <StatTile value={queued} label="Queued" />
      </div>

      <div className="barSection">
        <span className="t-tiny c-weaker">Work file</span>
        <div className={`workFile ${project.workFile?.isOfficial ? "official" : ""}`}>
          <span className="workFileIcon" aria-hidden="true"><PencilRuler size={16} weight="bold" /></span>
          <span className="workFileText">
            {project.workFile ? (
              <a className="t-tiny c-strong truncate" href={project.workFile.url} target="_blank" rel="noreferrer" title={project.workFile.url}>
                {project.workFile.label}
              </a>
            ) : (
              <span className="t-tiny c-strong">[SB] Assets</span>
            )}
            <span className={`t-tiny ${project.workFile?.isOfficial ? "c-alert" : "c-weaker"}`}>
              {project.workFile?.isOfficial ? "Official file · edits ask first" : project.workFile?.isDefault ? "Default" : "Chosen for this project"}
            </span>
          </span>
          <button className="btn sm" onClick={onChangeWorkFile}><PencilSimple size={14} weight="bold" />Change</button>
        </div>
      </div>

      <div className="barSection barLinks">
        <span className="t-tiny c-weaker">Links · {project.links.length}</span>
        <div className="chipRow">
          {project.links.map((l) => (
            <span key={l.id} className="linkChip">
              <span className={`linkKind ${l.kind}`}>
                {l.kind === "linear" ? <Ticket size={14} weight="bold" aria-hidden="true" /> : <FigmaLogo size={14} weight="bold" aria-hidden="true" />}
              </span>
              <a className="t-tiny c-strong truncate" href={l.url} target="_blank" rel="noreferrer" title={l.url}>{l.label}</a>
              <button className="btn icon xs" aria-label={`Remove ${l.label}`} title="Remove link" onClick={() => onRemoveLink(project.id, l)}><X size={12} weight="bold" /></button>
            </span>
          ))}
          <form className="addRow inlineAdd" onSubmit={submit}>
            <input className="sm" type="text" placeholder="Add ticket or Figma link" aria-label="Add a Linear ticket or Figma link" value={text} onChange={(e) => setText(e.target.value)} />
            <button className="btn sm" type="submit"><Plus size={14} weight="bold" />Add</button>
          </form>
        </div>
      </div>
    </section>
  );
}

function PipelinePane({
  project,
  detail,
  now,
  adaptArgs,
  setAdaptArgs,
  onQueue,
}: {
  project?: TicketSummary;
  detail?: Detail;
  now: number;
  adaptArgs: string;
  setAdaptArgs: (v: string) => void;
  onQueue: (command: string) => void;
}) {
  const sessions = detail?.sessions ?? [];
  const queue = detail?.queue ?? [];
  const canQueue = !!project?.links.length;
  const steps = pipelineSteps(sessions, queue);
  const doneCount = steps.filter((x) => x.st === "done").length;
  const queuedHere = queue.filter((q) => q.status === "queued");
  const other = sessions.filter((s) => !PIPELINE.some((p) => p.command === s.command)).sort((a, b) => b.updatedAt - a.updatedAt);

  return (
    <section className="pane pipelinePane" aria-labelledby="pipelineTitle">
      <header className="paneHead">
        <div>
          <h2 id="pipelineTitle" className="t-h4">Pipeline</h2>
          <p className="t-tiny c-weaker">{doneCount} of {PIPELINE.length} done</p>
        </div>
      </header>
      <Progress value={doneCount / PIPELINE.length} />

      <div className="scroll paneScroll">
        <ol className="steps">
          {steps.map(({ p, st, latest, q }, i) => {
            const agent = AGENT_TEAM.find((a) => a.type === p.agent);
            return (
              <li key={p.command} className={`step ${st}`}>
                <span className="stepMarker" aria-hidden="true">{st === "done" ? <Check size={16} weight="bold" /> : st === "running" || st === "starting" || st === "waiting" ? "" : i + 1}</span>
                <div className="stepBody">
                  <span className="t-small c-strong">{p.label}</span>
                  <span className="t-tiny c-weaker">
                    {[agent && agent.name !== p.label ? agent.name : null, p.edits ? "Edits Figma" : null, latest ? ago(latest.updatedAt, now) : null]
                      .filter(Boolean)
                      .join(" · ") || "\u00a0"}
                  </span>
                  {st === "waiting" && latest?.waitingReason ? <span className="t-tiny callout">{latest.waitingReason}</span> : null}
                  {p.command === "adapt" && st !== "queued" ? (
                    <input className="sm" type="text" placeholder="Formats: postcard social" aria-label="Formats for /adapt" value={adaptArgs} onChange={(e) => setAdaptArgs(e.target.value)} />
                  ) : null}
                </div>
                <div className="stepSide">
                  {st === "none" || st === "done" ? (
                    <button className={`btn sm ${st === "done" ? "ghost" : ""}`} disabled={!canQueue} onClick={() => onQueue(p.command)}>
                      {st === "done" ? <ArrowClockwise size={14} weight="bold" /> : <QueueIcon size={14} weight="bold" />}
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

        <div className="paneSection">
          <span className="t-tiny c-weaker">Runs</span>
          {sessions.length ? (
            <div className="cards">
              {[...sessions].sort((a, b) => b.updatedAt - a.updatedAt).slice(0, 6).map((s) => <SessionCard key={s.id} s={s} now={now} />)}
            </div>
          ) : (
            <Empty>No runs yet.</Empty>
          )}
          {other.length ? <p className="t-tiny c-weaker">{other.length} other run{other.length > 1 ? "s" : ""} (/audit, /read…)</p> : null}
        </div>
      </div>
    </section>
  );
}

function ActivityPane({ detail }: { detail?: Detail }) {
  return (
    <section className="pane activityPane" aria-labelledby="activityTitle">
      <header className="paneHead">
        <div>
          <h2 id="activityTitle" className="t-h4">Activity</h2>
          <p className="t-tiny c-weaker"><span className="dot running" aria-hidden="true" /> Live</p>
        </div>
      </header>
      <div className="scroll paneScroll">
        <ActivityList events={detail?.events ?? []} />
      </div>
    </section>
  );
}

/** A project: its card and links, the pipeline steps, and live activity. */
export function ProjectView({
  project,
  detail,
  now,
  adaptArgs,
  setAdaptArgs,
  onQueue,
  onRename,
  onChangeWorkFile,
  onAddLinks,
  onRemoveLink,
}: {
  project?: TicketSummary;
  detail?: Detail;
  now: number;
  adaptArgs: string;
  setAdaptArgs: (v: string) => void;
  onQueue: (command: string) => void;
  onRename: (pid: string) => void;
  onChangeWorkFile: (pid: string) => void;
  onAddLinks: (pid: string, links: string) => Promise<boolean>;
  onRemoveLink: (pid: string, link: ProjectLink) => void;
}) {
  if (!project) {
    return (
      <div className="view">
        <PageHeader crumbs={["Design agents", "Projects"]} title="Project" />
        <Empty>Loading project…</Empty>
      </div>
    );
  }
  return (
    <div className="view">
      <PageHeader
        crumbs={["Design agents", "Projects"]}
        title={project.name}
        meta={
          <span className="metaLine">
            <Pill status={project.status === "none" ? "none" : project.status} />
            <span>{linkSummary(project.links)}</span>
          </span>
        }
        actions={<button className="btn sm" onClick={() => onRename(project.id)}><PencilSimple size={14} weight="bold" />Rename</button>}
      />
      <ProjectCard
        project={project}
        sessions={detail?.sessions ?? []}
        queued={(detail?.queue ?? []).filter((q) => q.status === "queued").length}
        onChangeWorkFile={() => onChangeWorkFile(project.id)}
        onAddLinks={onAddLinks}
        onRemoveLink={onRemoveLink}
      />
      <div className="panes two wideLeft">
        <PipelinePane project={project} detail={detail} now={now} adaptArgs={adaptArgs} setAdaptArgs={setAdaptArgs} onQueue={onQueue} />
        <ActivityPane detail={detail} />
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
              <div className="cards">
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
      <span className="t-upper c-weaker">Move to</span>
      <select
        className="btn xs"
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
