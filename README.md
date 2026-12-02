# tht-design-agents

Claude Code design agents for Thrive client collateral. They audit what exists, turn Linear and Slack requests into briefs, rebuild outdated pieces in the v4 template system, check them against each client's rules, gather feedback, study references, and keep the Collateral Library in Notion current. The agents prepare; Sophia decides. Nothing is sent, posted, or changed in the official Marketing Collateral file without her approval.

The full plan lives in Notion: Design Agent Automation [SB]. Ground rules are in [CLAUDE.md](CLAUDE.md); permissions are in [.claude/settings.json](.claude/settings.json).

## Setup

Turn on the claude.ai connectors for **Linear, Notion, Figma and Slack** (claude.ai → Settings → Connectors). The agents use their tools as `mcp__claude_ai_<Name>__*`. `.mcp.json` is intentionally empty. Every agent runs on the latest Opus.

## Commands

| Command | What it does |
|---|---|
| `/audit [Figma page]` | Auditor inventories a Marketing Collateral page and flags what's outdated, ranked by impact. Read-only unless you add `write` |
| `/intake [ticket]` | Brief and missing info from a Linear ticket and its Slack thread; asks before posting |
| `/build [ticket]` | Redesigner builds in the [SB] file, then compliance-reviewer checks it |
| `/review [ticket]` | Compliance check only |
| `/feedback [ticket]` | One change list from Figma, Linear and Slack feedback, for you to approve |
| `/revise [ticket]` | Applies approved changes as the next version |
| `/adapt [ticket] [formats]` | Sibling formats from an approved piece |
| `/close [ticket]` | Updates the Collateral Library; drafts the hand-off ping |
| `/read [references + notes]` | Reader studies references (links or files in `references/inbox/`) for visual language or collateral, and saves a note to `references/notes/` |
| `/graphic [brief or ticket]` | 2–3 visual directions in the [SB] file |
| `/brand [topic]` | Design-system proposal with mockups |

## Dashboard

`dashboard/` is the live status board: https://tht-design-agents.vercel.app. It shows each agent's status by Linear ticket and lets you queue pipeline steps.

- **Reporting:** hooks in `.claude/settings.json` run `.claude/hooks/report-event.sh` and send a short status event for each session (session, agent, tool name, ticket; never prompts or tool inputs).
- **Queue:** `scripts/queue-runner.mjs` runs on your Mac as a login job (`com.tht.agent-queue-runner`) and opens each queued command as a cmux workspace (or Terminal), up to 3 at once and one per ticket. Log: `~/Library/Logs/tht-queue-runner.log`.
- **Secrets:** `~/.config/tht-agent-dashboard/env`, never committed.
- **Run it locally:** `npm run dev` from the repo root (first time: `npm run setup`), then open http://localhost:3000. It loads your secrets from `~/.config/tht-agent-dashboard/env`.
- **Deploys:** Vercel project `tht-design-agents` (THT team), Root Directory `dashboard`.

## Status

Phase 0. The auditor is written in full; the other agents are first drafts marked DRAFT in their descriptions.
