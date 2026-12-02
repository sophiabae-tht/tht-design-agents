"use client";

import { ArrowCounterClockwise, ArrowRight, Archive, Trash } from "@phosphor-icons/react";
import { NO_TICKET, type TicketSummary } from "@/lib/types";
import { Empty, PageHeader, ago, linkSummary } from "./shared";

/** Archived projects: kept in full, hidden from the project list. Open, restore or delete each one. */
export default function ArchiveView({
  tickets,
  now,
  onOpen,
  onRestore,
  onDelete,
}: {
  tickets: TicketSummary[];
  now: number;
  onOpen: (id: string) => void;
  onRestore: (id: string) => void;
  onDelete: (id: string) => void;
}) {
  const archived = tickets
    .filter((t) => t.id !== NO_TICKET && t.archivedAt)
    .sort((a, b) => (b.archivedAt ?? 0) - (a.archivedAt ?? 0));

  return (
    <div className="view">
      <PageHeader
        crumbs={["Design agents"]}
        title="Archive"
        meta="Archived projects keep their links, runs and activity. Restore one to put it back in Projects."
      />
      <section className="pane archivePane" aria-label="Archived projects">
        {archived.length ? (
          <ul className="archiveList scroll">
            {archived.map((t) => (
              <li key={t.id} className="archiveRow">
                <span className="archiveIcon" aria-hidden="true"><Archive size={18} weight="bold" /></span>
                <button className="archiveName" onClick={() => onOpen(t.id)}>
                  <span className="t-small c-strong truncate">{t.name}</span>
                  <span className="t-tiny c-weaker truncate">
                    {[linkSummary(t.links), `archived ${ago(t.archivedAt ?? now, now)}`].filter(Boolean).join(" · ")}
                  </span>
                </button>
                <span className="archiveActions">
                  <button className="btn sm ghost" onClick={() => onOpen(t.id)}>Open<ArrowRight size={14} weight="bold" /></button>
                  <button className="btn sm" onClick={() => onRestore(t.id)}><ArrowCounterClockwise size={14} weight="bold" />Restore</button>
                  <button className="btn sm icon danger" onClick={() => onDelete(t.id)} aria-label={`Delete ${t.name} for good`} title="Delete for good">
                    <Trash size={14} weight="bold" />
                  </button>
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <Empty>Nothing archived. Archive a project from its ⋯ menu in the sidebar.</Empty>
        )}
      </section>
    </div>
  );
}
