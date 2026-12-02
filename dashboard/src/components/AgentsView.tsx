"use client";

import { ArrowRight } from "@phosphor-icons/react";
import { NO_TICKET } from "@/lib/types";
import { AGENT_TEAM, Avatar, PageHeader, Pill, ago, agentStatus, useName, type DashboardState } from "./shared";

/** Every agent: what it does, what it's doing now, where, and how much it ran today. */
export default function AgentsView({ state, onOpen }: { state: DashboardState; onOpen: (id: string) => void }) {
  const nameOf = useName();
  const now = state.now;
  const recent = state.recent ?? [];
  const team = AGENT_TEAM.map((a) => ({ a, st: agentStatus(a, recent, now) })).sort((x, y) => y.st.rank - x.st.rank);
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
      <div className="agentGrid scroll">
        {team.map(({ a, st }) => {
          const where = st.session ? (st.session.ticket === NO_TICKET ? "Unfiled session" : nameOf(st.session.ticket)) : null;
          const doing =
            st.state === "waiting"
              ? st.session?.waitingReason ?? "Waiting on you"
              : st.state === "running"
                ? st.tool ?? "Working"
                : st.state === "idle"
                  ? st.summary ?? "Finished its last run"
                  : "Not used yet";
          return (
            <article key={a.type} className={`agentPanel ${st.state}`}>
              <header className="agentPanelHead">
                <Avatar tone={a.tone} icon={a.icon} />
                <div className="agentPanelTitle">
                  <h2 className="t-small c-strong">{a.name}</h2>
                  <span className="t-tiny c-weaker">{a.role}</span>
                </div>
                <Pill status={st.state === "none" ? "none" : st.state === "idle" ? "idle" : st.state} label={st.state === "idle" ? "Idle" : st.state === "none" ? "Not used" : undefined} />
              </header>

              <p className="t-tiny c-weak">{a.does}</p>

              <div className={`agentNow ${st.state}`}>
                <span className="t-upper c-weaker">{st.state === "running" || st.state === "waiting" ? "Now" : "Last"}</span>
                <span className="t-tiny c-strong clamp2">{doing}</span>
                {where ? (
                  <button className="btn xs truncate" onClick={() => st.session && onOpen(st.session.ticket)}>
                    {where}
                    <ArrowRight size={12} weight="bold" />
                  </button>
                ) : null}
              </div>

              <footer className="agentPanelFoot">
                <span className="commandChips">
                  {a.commands.map((c) => (
                    <code key={c} className="tag t-tiny">{c}</code>
                  ))}
                </span>
                <span className="t-tiny c-weaker nowrap">
                  {st.runsToday} today{st.at ? ` · ${ago(st.at, now)}` : ""}
                </span>
              </footer>
            </article>
          );
        })}
      </div>
    </div>
  );
}
