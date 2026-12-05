"use client";

import { CheckCircle, CircleNotch, DotsThree, Hourglass, XCircle } from "@phosphor-icons/react";
import type { AgentRun, LiveAction, Session } from "@/lib/types";
import { Pill, agentMode, appLabel, clock, duration, modelLabel, plainText, statusOf, useName, useOpenIn, windowWord } from "./shared";

const AGENTS_SHOWN = 3;

const AGENT_ICON = {
  running: { icon: CircleNotch, cls: "running", label: "Working" },
  done: { icon: CheckCircle, cls: "done", label: "Done" },
  failed: { icon: XCircle, cls: "failed", label: "Failed" },
} as const;

/**
 * One Claude Code session, in sections. Header: what it is and its status. Stats: model, time, start or finish.
 * Then what it's waiting on, if anything. Agents: each agent with its model, mode and time, and one live line for what
 * it's doing now. Only the latest tool call is kept; each new one replaces it.
 */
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
  // Where this session really opened when the runner reported it; otherwise the Opens in setting.
  const configured = useOpenIn();
  const app = s.openedIn ? appLabel(s.openedIn) : configured;
  const st = statusOf(s);
  const active = st === "running" || st === "waiting";
  // While it works, time counts up from the start. Once finished, a turn ends at its last status change.
  const live = active || st === "starting";
  const end = live ? now : s.statusTs || s.updatedAt;
  // Only named agents (auditor, designer…). Unnamed helpers the app runs in the background are noise.
  const agents = s.agents.filter((a) => a.type && a.type !== "agent");
  const shown = agents.slice(-AGENTS_SHOWN);
  const hidden = agents.length - shown.length;
  // The main session's own work only matters when no agent is doing it.
  const mainLive = active && !agents.some((a) => a.status === "running");
  const showLive = mainLive && !!(s.act || s.tool);
  // Between turns and once done: the session's latest final message, as plain text.
  const final = !active ? plainText(s.summary) : "";
  const mainIcon = showLive ? AGENT_ICON.running : st === "failed" ? AGENT_ICON.failed : AGENT_ICON.done;

  return (
    <article className={`card runCard ${st === "waiting" ? "waiting" : ""}`}>
      <header className="cardHead">
        <div className="cardTitle">
          {showProject ? (
            <button className="btn xs truncate" onClick={() => onOpen?.(s.ticket)}>{nameOf(s.ticket)}</button>
          ) : null}
          <h3 className="t-small c-strong">{s.command ? `/${s.command}` : "Session"}</h3>
        </div>
        <Pill status={st} />
      </header>

      <dl className="runStats">
        {s.model ? (
          <div>
            <dt className="t-upper c-weaker">Model</dt>
            <dd className="t-tiny c-strong" title={s.model}>{modelLabel(s.model)}</dd>
          </div>
        ) : null}
        <div>
          <dt className="t-upper c-weaker">Time</dt>
          <dd className="t-tiny c-strong num">{duration(end - s.startedAt)}</dd>
        </div>
        <div>
          <dt className="t-upper c-weaker">{live ? "Started" : "Finished"}</dt>
          <dd className="t-tiny c-strong num">{clock(live ? s.startedAt : end)}</dd>
        </div>
      </dl>

      {s.waitingReason && st === "waiting" ? <WaitingCallout reason={s.waitingReason} where={`${app} ${windowWord(app)}`} /> : null}

      {/* The main session, labeled like an agent row: what it's doing while it works, its final message once a turn ends.
          Each turn's final message replaces the last one. */}
      {showLive || final ? (
        <div className="runAgent runMain">
          <span className={`actionIcon ${mainIcon.cls}`} title={mainIcon.label} aria-label={mainIcon.label}>
            <mainIcon.icon size={14} weight={showLive ? "bold" : "fill"} />
          </span>
          <div className="runAgentBody">
            <div className="runAgentHead">
              <span className="runAgentName">
                <span className="t-tiny c-strong">Main session</span>
                {s.model ? <span className="t-tiny c-weak" title={s.model}>{modelLabel(s.model)}</span> : null}
              </span>
            </div>
            {showLive ? <LiveLine act={s.act} tool={s.tool} now={now} /> : <p className="finalNote t-tiny clamp3" title={final}>{final}</p>}
          </div>
        </div>
      ) : null}

      {shown.length ? (
        <section className="runSection" aria-label="Agents">
          <header className="runSectionHead">
            <h4 className="t-small c-strong">Agents</h4>
            <span className="t-tiny c-weaker num">{agents.length}</span>
          </header>
          <ul className="runAgents">
            {hidden > 0 ? <li className="t-tiny c-weaker">{hidden} earlier agent{hidden > 1 ? "s" : ""}</li> : null}
            {shown.map((a) => (
              <AgentRow key={a.id} a={a} s={s} now={now} />
            ))}
          </ul>
        </section>
      ) : null}

      {actions ? <div className="cardActions">{actions}</div> : null}
    </article>
  );
}

/**
 * What the session waits on. Stored reasons read "Approve <tool> (<agent>) · <what>": the ask goes on the first line,
 * what it touches on the second. The agent already shows in its own row below.
 */
function WaitingCallout({ reason, where }: { reason: string; where: string }) {
  const [ask, ...rest] = reason.replace(/\.?\s*Answer in its session\.?$/, "").split(/\s+·\s+/);
  return (
    <div className="callout waitingCallout">
      <p className="t-tiny c-strong">{ask.replace(/\s*\([a-z-]+\)$/, "")}</p>
      {rest.length ? <p className="t-tiny">{rest.join(", ")}</p> : null}
      <p className="t-tiny">Answer in its {where}.</p>
    </div>
  );
}

/** One agent: status icon, name and model, mode, time; under it what it's doing now, or its summary once done. */
function AgentRow({ a, s, now }: { a: AgentRun; s: Session; now: number }) {
  const meta = AGENT_ICON[a.status] ?? AGENT_ICON.done;
  const I = meta.icon;
  const mode = agentMode(a.type, s, a);
  // A running agent only knows its alias ("opus"). When that's the session's family, it runs the session's exact model.
  const sameFamily = !!a.model && /^[a-z]+$/.test(a.model) && modelLabel(a.model) === modelLabel(s.model)?.split(" ")[0];
  const model = sameFamily ? s.model : a.model;
  const time = a.status === "running" ? now - a.startedAt : a.endedAt ? a.endedAt - a.startedAt : undefined;
  return (
    <li className="runAgent">
      <span className={`actionIcon ${meta.cls}`} title={meta.label} aria-label={meta.label}>
        <I size={14} weight={a.status === "running" ? "bold" : "fill"} />
      </span>
      <div className="runAgentBody">
        <div className="runAgentHead">
          <span className="runAgentName">
            <span className="t-tiny c-strong">{a.type}</span>
            {model ? <span className="t-tiny c-weak" title={model}>{modelLabel(model)}</span> : null}
            {mode ? <span className="tag">{mode}</span> : null}
          </span>
          {time !== undefined ? <span className="runAgentTime t-tiny c-weak num">{duration(time)}</span> : null}
        </div>
        {a.status === "running" && (a.act || a.tool) ? <LiveLine act={a.act} tool={a.tool} now={now} /> : null}
        {/* Its final message, like the main session's: two lines, the full text in the tooltip. */}
        {a.summary && a.status !== "running" ? <p className="finalNote t-tiny clamp2" title={plainText(a.summary)}>{plainText(a.summary)}</p> : null}
      </div>
    </li>
  );
}

/**
 * What an agent or the main session is doing right now, in one line that each tool call replaces: the call and how long
 * it has run, the call waiting on Sophia (amber; the callout above says what to do), or "Thinking" with the time since
 * its last call ended.
 */
function LiveLine({ act, tool, now }: { act?: LiveAction; tool?: string; now: number }) {
  // Sessions from before live actions only know the tool name.
  if (!act) {
    return (
      <div className="liveLine">
        <span className="actionIcon running" aria-label="Working"><CircleNotch size={14} weight="bold" /></span>
        <span className="t-tiny c-weak">{tool}</span>
      </div>
    );
  }
  const between = act.status === "done";
  const failed = act.status === "failed";
  const meta = between
    ? { icon: DotsThree, cls: "thinking", label: "Thinking" }
    : failed
      ? { icon: XCircle, cls: "failed", label: "Failed" }
      : act.status === "waiting"
        ? { icon: Hourglass, cls: "waiting", label: "Waiting on you" }
        : { icon: CircleNotch, cls: "running", label: "Running" };
  const I = meta.icon;
  // Running or waiting: time so far. Thinking: time since the last call ended. Failed: how long the call took.
  const end = act.endedAt ?? act.ts;
  const time = between ? now - end : failed ? end - act.ts : now - act.ts;
  return (
    <div className={`liveLine ${meta.cls}`} aria-live="polite" title={between ? `Last: ${act.tool}${act.detail ? `, ${act.detail}` : ""}` : undefined}>
      <span className={`actionIcon ${meta.cls}`} aria-label={meta.label}>
        <I size={14} weight={failed ? "fill" : "bold"} />
      </span>
      <span className="liveText">
        {between ? (
          <span className="t-tiny c-weak">Thinking</span>
        ) : (
          <>
            <span className="t-tiny c-strong">{act.tool}</span>
            {act.detail ? <span className="t-tiny c-weak clamp2">{act.detail.replace(/\s+·\s+/g, ", ")}</span> : null}
            {failed && act.error ? <span className="t-tiny actionError clamp1" title={act.error}>{act.error}</span> : null}
          </>
        )}
      </span>
      <span className="t-tiny c-weak num">{duration(Math.max(0, time))}</span>
    </div>
  );
}
