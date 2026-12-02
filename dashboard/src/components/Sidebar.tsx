"use client";

import { Archive, CaretRight, FolderSimple, Plus, Question, Robot, SignOut, SquaresFour, Tray } from "@phosphor-icons/react";
import { NO_TICKET } from "@/lib/types";
import { AGENTS_VIEW, HELP_VIEW, NEW_PROJECT, STATUS_LABEL, ago, linkSummary, type DashboardState } from "./shared";

/** Left column: system views, then projects. */
export default function Sidebar({
  state,
  selected,
  onChoose,
}: {
  state: DashboardState | null;
  selected?: string;
  onChoose: (id?: string) => void;
}) {
  const all = (state?.tickets ?? []).filter((t) => t.id !== NO_TICKET);
  const projects = all.filter((t) => !t.archivedAt);
  const archived = all.filter((t) => t.archivedAt).sort((a, b) => (b.archivedAt ?? 0) - (a.archivedAt ?? 0));
  const unfiled = state?.tickets.find((t) => t.id === NO_TICKET);
  const now = state?.now ?? 0;
  const needs = state?.needsYou.length ?? 0;
  const working = (state?.recent ?? []).filter((s) => !s.stale && s.status === "running" && s.agents.some((a) => a.status === "running")).length;

  return (
    <aside className="sidebar" aria-label="Navigation">
      <div className="sideBrand">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/brand/thrive-symbol.svg" alt="Thrive Mobile" width={32} height={32} />
        <span className="brandWord t-tiny c-strong">Design agents</span>
      </div>

      <nav className="navGroup" aria-label="Views">
        <button className={`navItem t-small ${!selected ? "active" : ""}`} onClick={() => onChoose(undefined)}>
          <span className="navLabel"><SquaresFour size={18} weight="bold" aria-hidden="true" />Overview</span>
          {needs ? <span className="count t-upper">{needs}</span> : null}
        </button>
        <button className={`navItem t-small ${selected === AGENTS_VIEW ? "active" : ""}`} onClick={() => onChoose(AGENTS_VIEW)}>
          <span className="navLabel"><Robot size={18} weight="bold" aria-hidden="true" />Agents</span>
          {working ? <span className="t-tiny c-brand">{working} working</span> : null}
        </button>
        {unfiled ? (
          <button className={`navItem t-small ${selected === NO_TICKET ? "active" : ""}`} onClick={() => onChoose(NO_TICKET)}>
            <span className="navLabel"><Tray size={18} weight="bold" aria-hidden="true" />Unfiled sessions</span>
            {unfiled.waiting ? (
              <span className="count t-upper">{unfiled.waiting}</span>
            ) : unfiled.active ? (
              <span className="t-tiny c-weaker">{unfiled.active} active</span>
            ) : null}
          </button>
        ) : null}
        <button className={`navItem t-small ${selected === HELP_VIEW ? "active" : ""}`} onClick={() => onChoose(HELP_VIEW)}>
          <span className="navLabel"><Question size={18} weight="bold" aria-hidden="true" />How to use</span>
        </button>
      </nav>

      <div className="sideHead">
        <h2 className="t-h4">Projects</h2>
        <button className={`btn sm ${selected === NEW_PROJECT ? "primary" : ""}`} onClick={() => onChoose(NEW_PROJECT)}>
          <Plus size={14} weight="bold" />New
        </button>
      </div>

      <nav className="projectList scroll" aria-label="Projects">
        {projects.map((t) => {
          const detail = [linkSummary(t.links), STATUS_LABEL[t.status], t.lastCommand ? `/${t.lastCommand}` : null, ago(t.updatedAt, now)].filter(Boolean).join(" · ");
          return (
            <button key={t.id} className={`navItem t-small ${selected === t.id ? "active" : ""}`} onClick={() => onChoose(t.id)} title={`${t.name}\n${detail}`}>
              <span className="navLabel"><FolderSimple size={18} weight="bold" aria-hidden="true" /><span className="truncate">{t.name}</span></span>
              {t.waiting ? (
                <span className="count t-upper">{t.waiting}</span>
              ) : t.status === "failed" ? (
                <span className="t-tiny c-fail nowrap">Failed</span>
              ) : t.status === "running" || t.status === "starting" ? (
                <span className="t-tiny c-brand nowrap">Working</span>
              ) : t.status === "queued" ? (
                <span className="t-tiny c-weaker nowrap">Queued</span>
              ) : null}
            </button>
          );
        })}
        {archived.length ? (
          <details className="archivedGroup" open={archived.some((t) => t.id === selected) || undefined}>
            <summary className="navItem t-small">
              <span className="navLabel"><CaretRight size={14} weight="bold" className="caret" aria-hidden="true" />Archived</span>
              <span className="t-tiny c-weaker">{archived.length}</span>
            </summary>
            {archived.map((t) => (
              <button key={t.id} className={`navItem t-small ${selected === t.id ? "active" : ""}`} onClick={() => onChoose(t.id)} title={t.name}>
                <span className="navLabel c-weak"><Archive size={18} weight="bold" aria-hidden="true" /><span className="truncate">{t.name}</span></span>
              </button>
            ))}
          </details>
        ) : null}
        {state && !projects.length ? (
          <p className="t-tiny c-weaker sideEmpty">
            No projects yet. Create one, or run a command with a Linear ticket or Figma link in Claude Code.
          </p>
        ) : null}
      </nav>

      <form method="post" action="/api/logout" className="sideFoot">
        <button className="btn sm" type="submit"><SignOut size={14} weight="bold" />Sign out</button>
      </form>
    </aside>
  );
}
