"use client";

import { PageHeader, Panel, useOpenIn, windowWord} from "./shared";

const PIPELINE: { cmd: string; does: string; waits: string }[] = [
  { cmd: "/intake", does: "Turns the ticket, Figma frames and Slack threads into a brief and lists what's missing.", waits: "Posting the brief to Linear." },
  { cmd: "/build", does: "Redesigner builds a new version in the work file, then compliance-reviewer checks it.", waits: "Every Figma write. It names the file and frame first." },
  { cmd: "/compliance", does: "Compliance check only. Changes nothing.", waits: "Nothing." },
  { cmd: "/feedback", does: "One change list from Figma, Linear and Slack comments, with draft replies.", waits: "You mark each item apply, skip or ask." },
  { cmd: "/revise", does: "Applies only the approved items as the next version, then checks it.", waits: "Every Figma write." },
  { cmd: "/adapter", does: "Sibling formats from an approved piece. Add formats after it, e.g. postcard, social.", waits: "Choosing formats, then every Figma write." },
  { cmd: "/exporter", does: "Exporter checks size, bleed, resolution, color and build method, then exports the final files to exports/ with a manifest.", waits: "Adding export presets in Figma. Converting to CMYK is yours or the printer's." },
  { cmd: "/marketer", does: "Marketer's release check: Go or No-go with a numbered fix list.", waits: "Sending, printing or publishing. It never does them." },
  { cmd: "/librarian", does: "Updates the Collateral Library in Notion and drafts the hand-off ping.", waits: "The Notion write and the ping." },
];

/** Static guide: how projects, the pipeline, the queue and approvals work. */
export default function HelpView() {
  const app = useOpenIn();
  return (
    <div className="view">
      <PageHeader crumbs={["Design agents"]} title="How to use" meta="Start a project, run the pipeline, and know what waits for you." />
      <div className="helpGrid scroll">
        <Panel id="helpStart" title="1. Start a project" description="A project is a set of links: Linear tickets and Figma frames, up to 12.">
          <ol className="helpSteps t-tiny c-weak">
            <li><strong className="c-strong">New project</strong> in the sidebar. Add a name, the links, and the work file the agents build in. Leave the work file empty for [SB] Assets.</li>
            <li>Or run a command in Claude Code with a ticket or Figma link, e.g. <code className="tag">/intake DES-123</code>. A new link starts a project; a known link files the run under its project.</li>
            <li>Figma links need a <code className="tag">node-id</code> to point at a frame. Without one, the agent asks which frame.</li>
            <li>No ticket? The agent works from the frames and asks you for client, audience, due date and required language.</li>
          </ol>
        </Panel>

        <Panel id="helpPipeline" title="2. Run the pipeline" description="Queue a step from a project page, or type the command in Claude Code." className="helpWide">
          <ol className="helpPipeline">
            {PIPELINE.map((p) => (
              <li key={p.cmd} className="helpStep">
                <code className="tag t-tiny">{p.cmd}</code>
                <span className="t-tiny c-strong">{p.does}</span>
                <span className="t-tiny c-weaker"><span className="t-upper">Waits for you</span> {p.waits}</span>
              </li>
            ))}
          </ol>
          <p className="t-tiny c-weaker">Usual order: intake → build → feedback → revise (repeat) → adapt → export → preflight → close.</p>
          <p className="t-tiny c-weak">
            <strong className="c-strong">All at once:</strong> <code className="tag">/pipeline DES-123</code>, or <strong className="c-strong">Run pipeline</strong> on a project page, runs the project&apos;s chosen steps in one session. It only stops when you have something to decide: missing brief info, a failed compliance check, the change list, formats, the send, or no reviewer feedback yet. When it stops, the project shows <strong className="c-strong">Needs you</strong>; answer in its {app} {windowWord(app)} and it carries on. Approvals inside a step (every Figma edit, comments, messages) are still asked one by one. To resume a run you closed, use the command it gives you, e.g. <code className="tag">/pipeline DES-123 from feedback</code>. Add <code className="tag">to export</code> to stop early.
          </p>
          <p className="t-tiny c-weak">
            <strong className="c-strong">Choose the steps:</strong> on a project page, uncheck a step to leave it out of that project&apos;s <code className="tag">/pipeline</code>. <code className="tag">/full DES-123</code>, or <strong className="c-strong">Run all steps</strong>, runs every step regardless.
          </p>
        </Panel>

        <Panel id="helpQueue" title="3. The queue" description="Queued steps open on your Mac, so you answer approvals there.">
          <ul className="helpSteps t-tiny c-weak">
            <li>The queue runner opens each step in {app}, as set under <strong className="c-strong">Opens in</strong> on the Overview. Up to 3 run at once; the rest wait in order.</li>
            <li>Read-only steps run side by side. Build, revise and adapt wait for each other within a project.</li>
            <li><strong className="c-strong">Auto</strong> starts the next step when a slot frees. <strong className="c-strong">Manual</strong> waits for Start next. <strong className="c-strong">Paused</strong> holds everything.</li>
            <li>Drag or use Top / Up / Down to reorder. Pause a single step to hold it in line.</li>
          </ul>
        </Panel>

        <Panel id="helpStatus" title="4. Read the board" description="Every Claude Code session in this repo reports here.">
          <ul className="helpSteps t-tiny c-weak">
            <li><strong className="c-strong">Needs you</strong> counts sessions waiting on an approval or answer. Open the session&apos;s window to respond.</li>
            <li><strong className="c-strong">Agents</strong> shows what each agent is doing now and where.</li>
            <li><strong className="c-strong">Unfiled sessions</strong> haven&apos;t named a ticket or Figma link yet. They move to a project as soon as they do.</li>
            <li>On a run card, each working agent has one live line that the next tool call replaces: the call and how long it has run, Waiting on you, or Thinking between calls. Only the latest call is kept.</li>
            <li><strong className="c-strong">Activity</strong> on a project records only agents starting and finishing.</li>
            <li>Only status is sent: session, agent, model, tool name, ticket, and a short label per tool call (Figma file and node, the agent&apos;s own description of the call, a file name or Linear ID). Never prompts, commands or content, and nothing from Notion or Slack.</li>
          </ul>
        </Panel>

        <Panel id="helpRules" title="5. What always waits for you" description="The agents prepare; you decide.">
          <ul className="helpSteps t-tiny c-weak">
            <li>Any edit to the official Marketing Collateral file.</li>
            <li>Linear comments, Slack messages, Figma comment replies and Notion writes. They&apos;re drafted in chat first.</li>
            <li>Anything leaving Thrive needs a Go from /marketer and your yes.</li>
            <li>Revisions are new versions. The last round is never overwritten.</li>
          </ul>
        </Panel>
      </div>
    </div>
  );
}
