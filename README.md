# tht-design-agents

Claude Code design agents for Thrive client collateral. They audit what exists, turn Linear and Slack requests into briefs, rebuild outdated pieces in the v4 template system, check them against each client's rules, gather feedback, study references, and keep the Collateral Library in Notion current. The agents prepare; Sophia decides. Nothing is sent, posted, or changed in the official Marketing Collateral file without her approval.

The full plan lives in Notion: Design Agent Automation [SB]. Ground rules are in [CLAUDE.md](CLAUDE.md); permissions are in [.claude/settings.json](.claude/settings.json).

## Setup

Turn on the claude.ai connectors for **Linear, Notion, Figma and Slack** (claude.ai → Settings → Connectors). The agents use their tools as `mcp__claude_ai_<Name>__*`. `.mcp.json` is intentionally empty. Every agent runs on the latest Opus.

## Commands

| Command | What it does |
|---|---|
| `/auditor [Figma page]` | Auditor inventories a Marketing Collateral page and flags what's outdated, ranked by impact. Read-only unless you add `write` |
| `/intake [project links]` | Brief and missing info from the project's Linear ticket(s), Figma frames and Slack threads; asks before posting |
| `/build [project links]` | Redesigner builds in the [SB] file, then compliance-reviewer checks it |
| `/compliance [project links]` | Compliance check only |
| `/feedback [project links]` | One change list from Figma, Linear and Slack feedback, for you to approve |
| `/revise [project links]` | Applies approved changes as the next version |
| `/adapter [project links] [formats]` | Sibling formats from an approved piece |
| `/exporter [project links]` | Exporter checks size, bleed, resolution, color and build method, then exports print and digital files to `exports/` with a manifest. Sends nothing |
| `/marketer [project links]` | Marketer's final release check: Go or No-go with a fix list. Sends nothing |
| `/librarian [project links]` | Updates the Collateral Library; drafts the hand-off ping |
| `/pipeline [project links] [from <step>] [to <step>] [formats]` | Runs the steps chosen for the project (checkboxes on its dashboard page; all of them by default) in one session, in order. Stops wherever you need to decide, and when reviewers haven't given feedback yet, then gives the command to resume. Every approval inside a step is still asked for |
| `/full [project links] [from <step>] [to <step>] [formats]` | Same as `/pipeline`, but runs every step whatever is chosen for the project |
| `/reader [references + notes]` | Reader studies references (links or files in `references/inbox/`) for visual language or collateral, and saves a note to `references/notes/` |
| `/graphic [brief or ticket]` | 2–3 visual directions in the [SB] file |
| `/brand [topic]` | Design-system proposal with mockups |

## Dashboard

`dashboard/` is the live status board: https://tht-design-agents.vercel.app. It shows each agent's status by project and lets you queue pipeline steps.

- **Projects:** a name plus any mix of Linear tickets (DES, BIZ) and Figma links, up to 12. Create one with **New project**, or just run a command that mentions a ticket or Figma link and it's filed (or a new project starts) automatically. "Project links" in the commands above means all of them, e.g. `/build DES-123 https://www.figma.com/design/…?node-id=695-83`.
- **Queue:** up to 3 queued runs at once (`QUEUE_MAX`); the rest wait in order and the next ones start as slots free. Drag or use Top/Up/Down to reorder, Pause/Resume a step, and switch the whole queue between **Auto**, **Manual** (waits for **Start next**) and **Paused**. Read-only steps run side by side; build, revise and adapt wait for each other within a project but run in parallel across projects.

- **Reporting:** hooks in `.claude/settings.json` run `.claude/hooks/report-event.sh` and send a short status event for each session (session, agent, tool name, ticket; never prompts or tool inputs).
- **Queue:** `scripts/queue-runner.mjs` runs on your Mac as a login job (`com.tht.agent-queue-runner`) and opens each queued command as a cmux workspace (or Terminal), up to 3 at once and one per ticket. Log: `~/Library/Logs/tht-queue-runner.log`.
- **Secrets:** `~/.config/tht-agent-dashboard/env`, never committed.
- **Run it locally:** `npm run dev` from the repo root (first time: `npm run setup`), then open http://localhost:3000. It loads your secrets from `~/.config/tht-agent-dashboard/env`.
- **Deploys:** Vercel project `tht-design-agents` (THT team), Root Directory `dashboard`.

## Status

Phase 0. The auditor is written in full; the other agents are first drafts marked DRAFT in their descriptions.
