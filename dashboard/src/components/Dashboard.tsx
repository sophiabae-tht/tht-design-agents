"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { NO_TICKET, type OpenIn, type ProjectLink, type QueueMode } from "@/lib/types";
import AgentsView from "./AgentsView";
import ArchiveView from "./ArchiveView";
import HelpView from "./HelpView";
import NewProject from "./NewProject";
import Overview from "./Overview";
import { NEW_FROM_SESSION, ProjectView, UnfiledView } from "./ProjectView";
import { AGENTS_VIEW, ARCHIVE_VIEW, HELP_VIEW, MODE_TEXT, NEW_PROJECT, NamesContext, noDots,
  OpenInContext, QueueContext, type DashboardState } from "./shared";
import Sidebar from "./Sidebar";

/** App shell: owns state, polling and actions; views below only render. */
export default function Dashboard({ initialTicket }: { initialTicket?: string }) {
  const [state, setState] = useState<DashboardState | null>(null);
  const [selected, setSelected] = useState<string | undefined>(initialTicket);
  /** note: a system note from the queue runner. It stays up longer and has a close button. */
  const [toast, setToast] = useState<{ text: string; err?: boolean; note?: boolean } | null>(null);
  const seenNotices = useRef<Set<string> | null>(null);
  const [loadError, setLoadError] = useState(false);

  const detailId = selected && selected !== NEW_PROJECT && selected !== AGENTS_VIEW && selected !== HELP_VIEW && selected !== ARCHIVE_VIEW ? selected : undefined;

  const load = useCallback(async (force = false) => {
    if (!force && typeof document !== "undefined" && document.hidden) return; // don't poll a background tab
    try {
      const res = await fetch(`/api/state${detailId ? `?ticket=${encodeURIComponent(detailId)}` : ""}`, { cache: "no-store" });
      if (res.status === 401) {
        window.location.assign("/login");
        return;
      }
      setState(await res.json());
      setLoadError(false);
    } catch {
      setLoadError(true);
    }
  }, [detailId]);

  useEffect(() => {
    const first = setTimeout(() => load(true), 0);
    const id = setInterval(() => !document.hidden && load(), 2000);
    const onShow = () => !document.hidden && load(true);
    document.addEventListener("visibilitychange", onShow);
    return () => {
      clearTimeout(first);
      clearInterval(id);
      document.removeEventListener("visibilitychange", onShow);
    };
  }, [load]);

  useEffect(() => {
    if (!toast) return;
    const id = setTimeout(() => setToast(null), toast.note ? 15000 : 3500);
    return () => clearTimeout(id);
  }, [toast]);

  // Runner notices (cmux refused, so a session opened in Terminal): toast each new one once.
  // On first load, only ones from the last 2 minutes, so a reload doesn't replay old news.
  useEffect(() => {
    const notices = state?.notices;
    if (!notices) return;
    const first = seenNotices.current === null;
    const seen = (seenNotices.current ??= new Set());
    const fresh = notices.filter((n) => !seen.has(n.id) && (!first || Date.now() - n.at < 2 * 60 * 1000));
    for (const n of notices) seen.add(n.id);
    const latest = fresh.sort((a, b) => b.at - a.at)[0];
    if (latest) setToast({ text: latest.text, note: true });
  }, [state?.notices]);

  const choose = (id?: string) => {
    setSelected(id);
    const url = new URL(window.location.href);
    if (id && id !== NEW_PROJECT && id !== AGENTS_VIEW && id !== HELP_VIEW && id !== ARCHIVE_VIEW) url.searchParams.set("t", id);
    else url.searchParams.delete("t");
    window.history.replaceState(null, "", url);
  };

  const send = async (method: string, url: string, body?: unknown) => {
    const res = await fetch(url, {
      method,
      headers: body ? { "content-type": "application/json" } : undefined,
      body: body ? JSON.stringify(body) : undefined,
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) setToast({ text: data.error ?? "Something went wrong", err: true });
    load(true);
    return res.ok ? data : null;
  };

  function nameOf(id: string) {
    if (id === NO_TICKET) return "Unfiled sessions";
    return noDots(state?.tickets.find((t) => t.id === id)?.name) || "Project";
  }

  // ---------- actions ----------
  const queue = async (command: string, extra?: string) => {
    if (!detailId) return;
    const args = extra;
    if (await send("POST", "/api/queue", { ticket: detailId, command, args }))
      setToast({ text: `Queued /${command}${args ? ` ${args}` : ""} for ${nameOf(detailId)}. Keep ${openInLabel} open while it runs.` });
  };
  const cancelItem = async (id: string) => {
    if (await send("DELETE", `/api/queue/${id}`)) setToast({ text: "Removed from the queue" });
  };
  const moveItem = async (id: string, to: "up" | "down" | "top" | "index", index?: number) => {
    await send("POST", `/api/queue/${id}/move`, { to, index });
  };
  const holdItem = async (id: string, held: boolean) => {
    if (await send("POST", `/api/queue/${id}/hold`, { held })) setToast({ text: held ? "Step paused" : "Step back in line" });
  };
  const setMode = async (mode: QueueMode) => {
    if (await send("POST", "/api/queue/mode", { mode })) setToast({ text: MODE_TEXT[mode] });
  };
  const setOpenIn = async (openIn: OpenIn) => {
    if (await send("POST", "/api/queue/open-in", { openIn }))
      setToast({ text: openIn === "cmux" ? "Queued steps open in cmux" : "Queued steps open in Terminal" });
  };
  const startNext = async (count: number) => {
    const data = await send("POST", "/api/queue/release", { count });
    if (data) setToast({ text: data.released ? `Starting ${data.released} step${data.released > 1 ? "s" : ""}` : "Nothing to start" });
  };
  const openInLabel = state?.openIn === "terminal" ? "Terminal" : "cmux";
  const createProject = async (name: string, links: string, workFile: string, open: boolean) => {
    const data = await send("POST", "/api/projects", { name, links, workFile, open });
    if (!data) return false;
    const where = state?.openIn === "terminal" ? "Terminal" : "cmux";
    setToast({
      text: data.started
        ? `Project created. Opening ${data.started === "intake" ? "/intake" : "a session"} in ${where}${(state?.queueRunningCount ?? 0) >= (state?.maxParallel ?? 3) ? " when a slot frees up" : ""}`
        : "Project created",
    });
    choose(data.id);
    return true;
  };
  const addLinks = async (pid: string, links: string) => {
    const ok = !!(await send("POST", `/api/projects/${pid}/links`, { links }));
    if (ok) setToast({ text: "Link added" });
    return ok;
  };
  const removeLink = async (pid: string, link: ProjectLink) => {
    if (!window.confirm(`Remove ${link.label} from this project? Its run history stays.`)) return;
    if (await send("DELETE", `/api/projects/${pid}/links?link=${encodeURIComponent(link.id)}`)) setToast({ text: "Link removed" });
  };
  const changeWorkFile = async (pid: string) => {
    const current = state?.tickets.find((t) => t.id === pid)?.workFile;
    const input = window.prompt(
      "Figma file or page link the designer and adapter build in. Leave empty for [SB] Assets.",
      current && !current.isDefault ? current.url : "",
    );
    if (input === null) return;
    if (await send("PATCH", `/api/projects/${pid}`, { workFile: input })) setToast({ text: input.trim() ? "Work file updated" : "Work file reset to [SB] Assets" });
  };
  const moveSession = async (sessionId: string, target: string) => {
    let body: { project?: string; newName?: string };
    if (target === NEW_FROM_SESSION) {
      const name = window.prompt("Name the new project. You can add Linear tickets and Figma links from its page.");
      if (name === null || !name.trim()) return;
      body = { newName: name };
    } else body = { project: target };
    const data = await send("POST", `/api/sessions/${encodeURIComponent(sessionId)}/move`, body);
    if (data) setToast({ text: `Moved to ${body.newName?.trim() ?? nameOf(data.project)}` });
  };
  const openSession = async (pid: string) => {
    const data = await send("POST", `/api/projects/${pid}/open`);
    if (data) setToast({ text: `Opening a session in ${openInLabel}${(state?.queueRunningCount ?? 0) >= (state?.maxParallel ?? 3) ? " when a slot frees up" : ""}. ${openInLabel} comes to the front when it's ready. Keep it open while the agents work.` });
  };
  const setRunMode = async (pid: string, runMode: "auto" | "acceptEdits") => {
    if (await send("PATCH", `/api/projects/${pid}`, { runMode }))
      setToast({ text: runMode === "auto" ? `${nameOf(pid)} runs on Auto from its next run` : `${nameOf(pid)} runs step by step from its next run` });
  };
  // Formats save quietly: the field itself shows Saving, Saved or Didn't save.
  const setFormats = async (pid: string, formats: string) => !!(await send("PATCH", `/api/projects/${pid}`, { formats }));
  const setSteps = async (pid: string, steps: string[]) => {
    if (await send("PATCH", `/api/projects/${pid}`, { steps })) setToast({ text: `/pipeline runs ${steps.length} step${steps.length === 1 ? "" : "s"} for this project` });
  };
  const archive = async (pid: string, archived: boolean) => {
    if (await send("POST", `/api/projects/${pid}/archive`, { archived }))
      setToast({ text: archived ? `${nameOf(pid)} archived. Find it under Archive in the sidebar.` : `${nameOf(pid)} restored` });
  };
  const deleteProject = async (pid: string) => {
    const name = nameOf(pid);
    if (!window.confirm(`Delete "${name}" for good? Its sessions and activity are deleted too. This can't be undone.`)) return;
    if (await send("DELETE", `/api/projects/${pid}`)) {
      setToast({ text: `${name} deleted` });
      choose(undefined);
    }
  };
  const rename = async (pid: string) => {
    const name = window.prompt("Project name", nameOf(pid));
    if (name === null || !name.trim()) return;
    if (await send("PATCH", `/api/projects/${pid}`, { name })) setToast({ text: "Renamed" });
  };

  const detail = state?.detail?.id === detailId ? state?.detail : undefined;
  const project = detailId && detailId !== NO_TICKET ? state?.tickets.find((t) => t.id === detailId) : undefined;

  let view: React.ReactNode;
  if (!state) view = <div className="view"><p className="loading t-tiny c-weaker">Loading…</p></div>;
  else if (selected === AGENTS_VIEW) view = <AgentsView state={state} onOpen={choose} />;
  else if (selected === HELP_VIEW) view = <HelpView />;
  else if (selected === ARCHIVE_VIEW)
    view = <ArchiveView tickets={state.tickets} now={state.now} onOpen={choose} onRestore={(id) => archive(id, false)} onDelete={deleteProject} />;
  else if (selected === NEW_PROJECT) view = <NewProject onCreate={createProject} onCancel={() => choose(undefined)} />;
  else if (selected === NO_TICKET)
    view = <UnfiledView detail={detail} now={state.now} projects={state.tickets.filter((t) => t.id !== NO_TICKET && !t.archivedAt)} onMove={moveSession} />;
  else if (selected)
    view = (
      <ProjectView
        project={project}
        detail={detail}
        now={state.now}
        onSetFormats={setFormats}
        onQueue={queue}
        onRename={rename}
        onArchive={archive}
        onDelete={deleteProject}
        onChangeWorkFile={changeWorkFile}
        onAddLinks={addLinks}
        onRemoveLink={removeLink}
        onSetSteps={setSteps}
        onSetRunMode={setRunMode}
        openIn={openInLabel}
        onOpenSession={openSession}
      />
    );
  else view = <Overview state={state} onOpen={choose} onSetMode={setMode} onStartNext={startNext} onSetOpenIn={setOpenIn} />;

  return (
    <NamesContext.Provider value={nameOf}>
      <OpenInContext.Provider value={state?.openIn ?? "cmux"}>
      <QueueContext.Provider
        value={{
          order: (state?.queued ?? []).map((q) => q.id),
          mode: state?.queueMode ?? "auto",
          onMove: moveItem,
          onHold: holdItem,
          onCancel: cancelItem,
        }}
      >
        <div className="canvas">
          <div className="app">
            <Sidebar state={state} selected={selected} onChoose={choose} onRename={rename} onArchive={(id) => archive(id, true)} />
            <main className="main">
              {loadError ? <p className="banner t-tiny">Can&apos;t reach the dashboard. Retrying…</p> : null}
              {view}
            </main>
          </div>
        </div>
        {toast ? (
          <div className={`toast t-tiny ${toast.err ? "err" : ""} ${toast.note ? "note" : ""}`} role={toast.note ? "alert" : "status"}>
            {toast.note ? <span className="t-upper toastLabel">System note</span> : null}
            <span>{toast.text}</span>
            {toast.note ? (
              <button className="toastClose" onClick={() => setToast(null)} aria-label="Dismiss">×</button>
            ) : null}
          </div>
        ) : null}
      </QueueContext.Provider>
      </OpenInContext.Provider>
    </NamesContext.Provider>
  );
}
