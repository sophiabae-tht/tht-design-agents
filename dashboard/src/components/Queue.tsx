"use client";

import { useState } from "react";
import { ArrowLineUp, ArrowUp, ArrowDown, DotsSixVertical, Pause, Play, X } from "@phosphor-icons/react";
import { OPEN_COMMAND, type QueueItem, type QueueMode } from "@/lib/types";
import { Empty, MODE_TEXT, Panel, Pill, ago, useName, useQueue } from "./shared";

const MODES: { mode: QueueMode; label: string }[] = [
  { mode: "auto", label: "Auto" },
  { mode: "manual", label: "Manual" },
  { mode: "paused", label: "Paused" },
];

function positionLabel(q: QueueItem, index: number, mode: QueueMode) {
  if (q.held) return "Paused";
  if (mode === "manual" && q.released) return "Starting";
  if (mode !== "paused" && index === 0) return "Next";
  return `#${index + 1}`;
}

/** Queued steps in start order. Drag by the handle, or use the buttons, to reorder. */
export function QueueList({ items, now, onOpen }: { items: QueueItem[]; now: number; onOpen?: (id: string) => void }) {
  const nameOf = useName();
  const { order, mode, onMove, onHold, onCancel } = useQueue();
  const [dragId, setDragId] = useState<string | null>(null);
  const [overId, setOverId] = useState<string | null>(null);
  const reset = () => {
    setDragId(null);
    setOverId(null);
  };

  if (!items.length) return <Empty>Nothing queued.</Empty>;

  return (
    <ul className="queue">
      {items.map((q) => {
        const index = order.indexOf(q.id);
        const queued = q.status === "queued";
        return (
          <li
            key={q.id}
            className={`queueRow ${dragId === q.id ? "dragging" : ""} ${overId === q.id && dragId !== q.id ? "dropTarget" : ""}`}
            draggable={queued}
            onDragStart={(e) => {
              setDragId(q.id);
              e.dataTransfer.effectAllowed = "move";
            }}
            onDragOver={(e) => {
              if (!dragId || !queued) return;
              e.preventDefault();
              setOverId(q.id);
            }}
            onDragLeave={() => setOverId((o) => (o === q.id ? null : o))}
            onDrop={(e) => {
              e.preventDefault();
              if (dragId && dragId !== q.id) onMove(dragId, "index", index);
              reset();
            }}
            onDragEnd={reset}
          >
            <div className="queueTop">
              <span className={`grip ${queued ? "" : "hidden"}`} aria-hidden="true" title="Drag to reorder"><DotsSixVertical size={16} weight="bold" /></span>
              <span className="t-small c-strong truncate">{q.command === OPEN_COMMAND ? "New session" : `/${q.command}`}{q.args ? ` ${q.args}` : ""}</span>
              {queued ? (
                <span className={`position t-upper ${q.held ? "held" : ""}`}>{positionLabel(q, index, mode)}</span>
              ) : (
                <Pill status={q.status === "launched" ? "launched" : q.status === "running" ? "running" : "ended"} />
              )}
            </div>
            <span className="t-tiny c-weaker queueSub">
              {onOpen ? (
                <button className="btn xs truncate" onClick={() => onOpen(q.ticket)}>{nameOf(q.ticket)}</button>
              ) : null}
              <span className="nowrap">{ago(q.createdAt, now)}</span>
            </span>
            {queued ? (
              <div className="queueActions">
                <button className="btn icon xs" disabled={index <= 0} onClick={() => onMove(q.id, "top")} aria-label="Move to top" title="Move to top"><ArrowLineUp size={14} weight="bold" /></button>
                <button className="btn icon xs" disabled={index <= 0} onClick={() => onMove(q.id, "up")} aria-label="Move up" title="Move up"><ArrowUp size={14} weight="bold" /></button>
                <button className="btn icon xs" disabled={index === order.length - 1} onClick={() => onMove(q.id, "down")} aria-label="Move down" title="Move down"><ArrowDown size={14} weight="bold" /></button>
                <span className="grow" />
                <button className="btn icon xs" onClick={() => onHold(q.id, !q.held)} aria-label={q.held ? "Resume" : "Pause"} title={q.held ? "Resume" : "Pause"}>
                  {q.held ? <Play size={14} weight="bold" /> : <Pause size={14} weight="bold" />}
                </button>
                <button className="btn icon xs" onClick={() => onCancel(q.id)} aria-label="Cancel" title="Remove from queue"><X size={14} weight="bold" /></button>
              </div>
            ) : null}
          </li>
        );
      })}
    </ul>
  );
}

/** Queue with its mode switch and Start next. */
export function QueuePanel({
  items,
  now,
  mode,
  slotsInUse,
  maxSlots,
  onSetMode,
  onStartNext,
  onOpen,
  className,
}: {
  items: QueueItem[];
  now: number;
  mode: QueueMode;
  slotsInUse: number;
  maxSlots: number;
  onSetMode: (mode: QueueMode) => void;
  onStartNext: (count: number) => void;
  onOpen?: (id: string) => void;
  className?: string;
}) {
  const free = Math.max(0, maxSlots - slotsInUse);
  const canStart = Math.min(free, items.filter((q) => !q.released && !q.held).length);
  return (
    <Panel
      id="queue"
      title="Queue"
      className={className}
      description={`${slotsInUse} of ${maxSlots} slots in use`}
    >
      <div className="queueBar">
        <div className="segmented" role="radiogroup" aria-label="Queue mode">
          {MODES.map((m) => (
            <button key={m.mode} role="radio" aria-checked={mode === m.mode} className={mode === m.mode ? "on" : ""} onClick={() => onSetMode(m.mode)}>
              {m.label}
            </button>
          ))}
        </div>
        {mode === "manual" ? (
          <button className="btn sm primary" disabled={!canStart} onClick={() => onStartNext(canStart)}>
            {canStart ? `Start next ${canStart}` : free ? "Nothing waiting" : "All slots busy"}
          </button>
        ) : null}
      </div>
      <p className="t-tiny c-weaker">{MODE_TEXT[mode]}</p>
      <div className="scroll">
        <QueueList items={items} now={now} onOpen={onOpen} />
      </div>
    </Panel>
  );
}
