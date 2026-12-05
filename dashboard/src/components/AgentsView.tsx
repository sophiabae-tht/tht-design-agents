"use client";

import { ArrowRight } from "@phosphor-icons/react";
import { NO_TICKET, PIPELINE } from "@/lib/types";
import { AGENT_TEAM, Avatar, PageHeader, Parts, Pill, ago, agentStatus, noDots, plainText, useName, type DashboardState } from "./shared";

/** Every agent: what it does, what it's doing now, where, and how much it ran today. */
export default function AgentsView({ state, onOpen }: { state: DashboardState; onOpen: (id: string) => void }) {
  const nameOf = useName();
  const now = state.now;
  const recent = state.recent ?? [];
  const team = AGENT_TEAM.map((a) => ({ a, st: agentStatus(a, recent, now) }));
  // Pipeline agents in the order the pipeline runs them (the designer builds at step 2 and revises at step 5),
  // then the agents that run on demand.
  const stepsOf = (type: string) => PIPELINE.flatMap((p, i) => (p.agent === type ? [i + 1] : []));
  const pipelineTeam = team
    .filter((t) => stepsOf(t.a.type).length)
    .sort((x, y) => stepsOf(x.a.type)[0] - stepsOf(y.a.type)[0]);
  const onDemand = team.filter((t) => !stepsOf(t.a.type).length);
  const working = team.filter((t) => t.st.state === "running").length;
  const waiting = team.filter((t) => t.st.state === "waiting").length;

  return (
    <div className="view">
      <PageHeader
        crumbs={["Design agents"]}
        title="Agents"
        meta={
          <span className="metaLine">
            {waiting ? <span className="metaAlert">{waiting} {waiting === 1 ? "needs" : "need"} you</span> : null}
            <span>{working} working</span>
            <span>{AGENT_TEAM.length - working - waiting} idle</span>
          </span>
        }
      />
      <div className="agentScroll scroll">
        {([
          ["Pipeline, in order", pipelineTeam],
          ["On demand", onDemand],
        ] as const).map(([title, group]) => (
          <section key={title} className="agentSection" aria-label={title}>
            <h2 className="t-upper c-weaker">{title}</h2>
            <div className="agentGrid">
    {group.map(({ a, st }) => {
              const where = st.session ? (st.session.ticket === NO_TICKET ? "Unfiled session" : nameOf(st.session.ticket)) : null;
              const doing =
                st.state === "waiting"
                  ? noDots(st.session?.waitingReason) || "Waiting on you"
                  : st.state === "running"
                    ? st.tool ?? "Working"
                    : st.state === "idle"
                      ? plainText(st.summary) || "Finished its last run"
                      : "Not used yet";
              return (
                <article key={a.type} className={`agentPanel ${st.state}`}>
                  {/* Who: avatar, name and pipeline step, status. What it does: two lines, the rest in the tooltip. */}
                  <header className="agentPanelHead">
                    <Avatar tone={a.tone} icon={a.icon} size="sm" />
                    <div className="agentPanelTitle">
                      <h2 className="t-small c-strong">{a.name}</h2>
                      {stepsOf(a.type).length ? <span className="tag">Step {stepsOf(a.type).join(", ")}</span> : null}
                    </div>
                    <Pill status={st.state === "none" ? "none" : st.state === "idle" ? "idle" : st.state} label={st.state === "idle" ? "Idle" : st.state === "none" ? "Not used" : undefined} />
                  </header>

                  <p className="t-tiny c-weak clamp2" title={a.does}>{a.does}</p>

                  {/* Now (or last): a heading row with the mode and where, then what it's doing. */}
                  <div className={`agentNow ${st.state}`}>
                    <div className="agentNowHead">
                      <span className="t-upper c-weaker">{st.state === "running" || st.state === "waiting" ? "Now" : "Last"}</span>
                      {st.mode ? <span className="tag">{st.mode}</span> : null}
                      {where ? (
                        <button className="btn xs truncate agentWhere" onClick={() => st.session && onOpen(st.session.ticket)} title={`Open ${where}`}>
                          <span className="truncate">{where}</span>
                          <ArrowRight size={12} weight="bold" />
                        </button>
                      ) : null}
                    </div>
                    <span className="t-tiny c-strong clamp2">{doing}</span>
                  </div>

                  <footer className="agentPanelFoot">
                    <span className="commandChips">
                      {a.commands.map((c) => (
                        <code key={c} className="tag t-tiny">{c}</code>
                      ))}
                    </span>
                    <Parts className="t-tiny c-weaker oneLine" items={[`${st.runsToday} today`, st.at ? ago(st.at, now) : null]} />
                  </footer>
                </article>
              );
            })}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
