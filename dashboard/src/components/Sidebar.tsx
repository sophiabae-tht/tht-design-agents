"use client";

import { useEffect, useRef, useState } from "react";
import { Archive, DotsThree, FolderSimple, PencilSimple, Plus, Question, Robot, SignOut, SquaresFour, Tray } from "@phosphor-icons/react";
import { NO_TICKET, type TicketSummary } from "@/lib/types";
import { AGENTS_VIEW, ARCHIVE_VIEW, HELP_VIEW, NEW_PROJECT, STATUS_LABEL, ago, linkSummary, noDots, type DashboardState } from "./shared";

/** A project row: opens the project; the ⋯ button (shown on hover or focus) opens Rename and Archive. */
function ProjectRow({
  t,
  now,
  active,
  onChoose,
  onRename,
  onArchive,
}: {
  t: TicketSummary;
  now: number;
  active: boolean;
  onChoose: (id: string) => void;
  onRename: (id: string) => void;
  onArchive: (id: string) => void;
}) {
  const [menu, setMenu] = useState<{ top: number; left: number } | null>(null);
  const btnRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!menu) return;
    const close = (e: Event) => {
      if (e instanceof KeyboardEvent && e.key !== "Escape") return;
      if (e instanceof MouseEvent && (menuRef.current?.contains(e.target as Node) || btnRef.current?.contains(e.target as Node))) return;
      setMenu(null);
      if (e instanceof KeyboardEvent) btnRef.current?.focus();
    };
    const closeNow = () => setMenu(null);
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", close);
    window.addEventListener("resize", closeNow);
    document.addEventListener("scroll", closeNow, true);
    menuRef.current?.querySelector<HTMLButtonElement>("button")?.focus();
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", close);
      window.removeEventListener("resize", closeNow);
      document.removeEventListener("scroll", closeNow, true);
    };
  }, [menu]);

  const toggle = () => {
    if (menu) return setMenu(null);
    const r = btnRef.current?.getBoundingClientRect();
    if (r) setMenu({ top: r.bottom + 4, left: Math.max(8, r.right - 168) });
  };
  const pick = (fn: (id: string) => void) => {
    setMenu(null);
    fn(t.id);
  };
  const detail = [linkSummary(t.links), STATUS_LABEL[t.status], t.lastCommand ? `/${t.lastCommand}` : null, ago(t.updatedAt, now)].filter(Boolean).join(", ");

  return (
    <div className={`projectRow ${menu ? "menuOpen" : ""}`}>
      <button className={`navItem t-small ${active ? "active" : ""}`} onClick={() => onChoose(t.id)} title={`${t.name}\n${detail}`}>
        <span className="navLabel"><FolderSimple size={18} weight="bold" aria-hidden="true" /><span className="truncate">{noDots(t.name)}</span></span>
        <span className="navMeta">
          {t.waiting ? (
            <span className="count t-upper">{t.waiting}</span>
          ) : t.status === "failed" ? (
            <span className="t-tiny c-fail nowrap">Failed</span>
          ) : t.status === "running" || t.status === "starting" ? (
            <span className="t-tiny c-brand nowrap">Working</span>
          ) : t.status === "queued" ? (
            <span className="t-tiny c-weaker nowrap">Queued</span>
          ) : null}
        </span>
      </button>
      <button
        ref={btnRef}
        className="rowMenuBtn"
        aria-label={`More for ${t.name}`}
        aria-haspopup="menu"
        aria-expanded={!!menu}
        title="Rename or archive"
        onClick={toggle}
      >
        <DotsThree size={18} weight="bold" />
      </button>
      {menu ? (
        <div ref={menuRef} className="rowMenu" role="menu" aria-label={t.name} style={{ top: menu.top, left: menu.left }}>
          <button role="menuitem" className="menuItem t-tiny" onClick={() => pick(onRename)}>
            <PencilSimple size={16} weight="bold" aria-hidden="true" />Rename
          </button>
          <button role="menuitem" className="menuItem t-tiny" onClick={() => pick(onArchive)}>
            <Archive size={16} weight="bold" aria-hidden="true" />Archive
          </button>
        </div>
      ) : null}
    </div>
  );
}

/** Left column: system views, then projects. */
export default function Sidebar({
  state,
  selected,
  onChoose,
  onRename,
  onArchive,
}: {
  state: DashboardState | null;
  selected?: string;
  onChoose: (id?: string) => void;
  onRename: (id: string) => void;
  onArchive: (id: string) => void;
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
        <span className="brandWord t-small c-strong">Design agents</span>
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
        <button
          className={`navItem t-small ${selected === ARCHIVE_VIEW || archived.some((t) => t.id === selected) ? "active" : ""}`}
          onClick={() => onChoose(ARCHIVE_VIEW)}
        >
          <span className="navLabel"><Archive size={18} weight="bold" aria-hidden="true" />Archive</span>
          {archived.length ? <span className="t-tiny c-weaker">{archived.length}</span> : null}
        </button>
      </nav>

      <div className="sideHead">
        <h2 className="t-h4">Projects</h2>
        <button className={`btn sm ${selected === NEW_PROJECT ? "primary" : ""}`} onClick={() => onChoose(NEW_PROJECT)}>
          <Plus size={14} weight="bold" />New
        </button>
      </div>

      <nav className="projectList scroll" aria-label="Projects">
        {projects.map((t) => (
          <ProjectRow key={t.id} t={t} now={now} active={selected === t.id} onChoose={onChoose} onRename={onRename} onArchive={onArchive} />
        ))}
        {state && !projects.length ? (
          <p className="t-tiny c-weaker sideEmpty">
            No projects yet. Create one, or run a command with a Linear ticket or Figma link in Claude Code.
          </p>
        ) : null}
      </nav>

      <div className="sideFoot">
        <button className={`navItem t-small ${selected === HELP_VIEW ? "active" : ""}`} onClick={() => onChoose(HELP_VIEW)}>
          <span className="navLabel"><Question size={18} weight="bold" aria-hidden="true" />How to use</span>
        </button>
        <form method="post" action="/api/logout">
          <button className="btn sm ghost" type="submit"><SignOut size={14} weight="bold" />Sign out</button>
        </form>
      </div>
    </aside>
  );
}
