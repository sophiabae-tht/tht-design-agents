"use client";

import { useState } from "react";
import { Plus } from "@phosphor-icons/react";
import { PageHeader, Panel, useOpenIn, windowWord} from "./shared";

/** Create a project from a name and any mix of Linear tickets and Figma links. */
export default function NewProject({
  onCreate,
  onCancel,
}: {
  onCreate: (name: string, links: string, workFile: string, open: boolean) => Promise<boolean>;
  onCancel: () => void;
}) {
  const [name, setName] = useState("");
  const [links, setLinks] = useState("");
  const [workFile, setWorkFile] = useState("");
  const [open, setOpen] = useState(true);
  const [busy, setBusy] = useState(false);
  const app = useOpenIn();

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    const ok = await onCreate(name, links, workFile, open);
    setBusy(false);
    if (ok) {
      setName("");
      setLinks("");
      setWorkFile("");
    }
  };

  return (
    <div className="view">
      <PageHeader crumbs={["Design agents", "Projects"]} title="New project" />
      <div className="viewBody single">
        <Panel
          id="newProject"
          title="Details"
          description="DES or BIZ tickets and Figma links, up to 12."
          className="formPanel"
        >
          <form className="form" onSubmit={submit}>
            <label className="field">
              <span className="t-tiny c-weak">Name</span>
              <input type="text" placeholder="Optional" value={name} onChange={(e) => setName(e.target.value)} autoFocus />
            </label>
            <label className="field">
              <span className="t-tiny c-weak">Links, one per line</span>
              <textarea
                rows={6}
                placeholder={"DES-123\nhttps://www.figma.com/design/…?node-id=695-83\nhttps://www.figma.com/design/…?node-id=2740-6475"}
                value={links}
                onChange={(e) => setLinks(e.target.value)}
              />
            </label>
            <label className="field">
              <span className="t-tiny c-weak">Work file: where the redesigner and adapter build</span>
              <input type="text" placeholder="Figma file or page link. Empty = [SB] Assets / Experimentations" value={workFile} onChange={(e) => setWorkFile(e.target.value)} />
              {/2dFbNm21bGRwSmNunVKZAu/.test(workFile) ? (
                <span className="t-tiny c-alert">This is the official Marketing Collateral file. Every edit will still ask you first.</span>
              ) : null}
            </label>
            <label className="checkField">
              <input type="checkbox" checked={open} onChange={(e) => setOpen(e.target.checked)} />
              <span className="t-tiny">
                <span className="c-strong">Open a session now</span>
                <span className="c-weaker"> · {links.trim() ? "starts /intake" : "a plain session; add links to start with /intake"}, in a new {app} {windowWord(app)}. Keep {app} open while the agents work.</span>
              </span>
            </label>
            <div className="formActions">
              <button className="btn primary" type="submit" disabled={busy}>
                <Plus size={16} weight="bold" />{busy ? "Creating…" : "Create project"}
              </button>
              <button className="btn ghost" type="button" onClick={onCancel}>Cancel</button>
            </div>
          </form>
        </Panel>
      </div>
    </div>
  );
}
