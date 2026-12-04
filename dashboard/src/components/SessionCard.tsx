"use client";

import { useState } from "react";
import { CaretDown, CaretRight } from "@phosphor-icons/react";
import type { Session } from "@/lib/types";
import ActionLog from "./ActionLog";
import { Dot, Pill, agentMode, ago, appLabel, clock, modelLabel, statusOf, useName, useOpenIn, windowWord } from "./shared";

const AGENTS_SHOWN = 3;

/** One Claude Code session: what it's doing, which agents ran, and what it's waiting on. */
export default function SessionCard({
  s,
  now,
  showProject,
  onOpen,
  actions,
}: {
  s: Session;
  now: number;
  showProject?: boolean;
  onOpen?: (id: string) => void;
  /** Extra controls under the card, e.g. moving an unfiled session into a project. */
  actions?: React.ReactNode;
}) {
  const nameOf = useName();
  const [showActions, setShowActions] = useState(false);
  // Where this session really opened when the runner reported it; otherwise the Opens in setting.
  const configured = useOpenIn();
  const app = s.openedIn ? appLabel(s.openedIn) : configured;
  const st = statusOf(s);
  const active = st === "running" || st === "waiting";
  // Only named agents (auditor, designer…). Unnamed helpers the app runs in the background are noise.
  const agents = s.agents.filter((a) => a.type && a.type !== "agent");
  const shown = agents.slice(-AGENTS_SHOWN);
  const hidden = agents.length - shown.length;

  return (
    <article className={`card ${st === "waiting" ? "waiting" : ""}`}>
      <header className="cardHead">
        <div className="cardTitle">
          {showProject ? (
            <button className="btn xs truncate" onClick={() => onOpen?.(s.ticket)}>{nameOf(s.ticket)}</button>
          ) : null}
          <h3 className="t-small c-strong">
            {s.command ? `/${s.command}` : "Session"}
            {s.model ? <span className="tag modelTag" title={s.model}>{modelLabel(s.model)}</span> : null}
          </h3>
        </div>
        <Pill status={st} />
      </header>

      {s.waitingReason && st === "waiting" ? (
        <p className="callout t-tiny">{s.waitingReason.replace(/\.?\s*Answer in its session\.?$/, "")} · answer in its {app} {windowWord(app)}</p>
      ) : null}

      {s.tool && active ? (
        <p className="t-tiny c-weak">
          {s.agent ? `${s.agent} · ` : ""}using <code className="tag">{s.tool}</code>
        </p>
      ) : null}

      {s.summary && !active ? <p className="t-tiny c-weak clamp2">{s.summary}</p> : null}

      {shown.length ? (
        <ul className="agents">
          {hidden > 0 ? <li className="t-tiny c-weaker">+{hidden} earlier</li> : null}
          {shown.map((a) => (
            <li key={a.id}>
              <div className="runRow">
                <Dot status={a.status === "running" ? "running" : a.status === "failed" ? "failed" : "idle"} />
                <span className="t-tiny c-strong">{a.type}{agentMode(a.type, s, a) ? ` · ${agentMode(a.type, s, a)}` : ""}</span>
                {a.model ? <span className="tag modelTag" title={a.model}>{modelLabel(a.model)}</span> : null}
                <span className="t-tiny c-weaker">
                  {a.status === "running" ? (a.tool ? `using ${a.tool}` : "working") : `finished ${a.endedAt ? ago(a.endedAt, now) : ""}`}
                  {a.actions ? ` · ${a.actions} action${a.actions === 1 ? "" : "s"}` : ""}
                </span>
              </div>
              {a.summary && a.status !== "running" ? <p className="agentSummary t-tiny c-weak clamp2">{a.summary}</p> : null}
            </li>
          ))}
        </ul>
      ) : null}

      <button
        className="btn xs actionToggle"
        aria-expanded={showActions}
        onClick={() => setShowActions((v) => !v)}
        title="Every tool call in this run, with its live status"
      >
        {showActions ? <CaretDown size={12} weight="bold" /> : <CaretRight size={12} weight="bold" />}
        {showActions ? "Hide actions" : `Actions${s.actionCount ? ` (${s.actionCount})` : ""}`}
      </button>
      {showActions ? <ActionLog s={s} now={now} /> : null}

      <footer className="t-tiny c-weaker">
        Started {clock(s.startedAt)} · updated {ago(s.updatedAt, now)}
      </footer>
      {actions ? <div className="cardActions">{actions}</div> : null}
    </article>
  );
}
