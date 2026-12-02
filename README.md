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

## Status

Phase 0. The auditor is written in full; the other agents are first drafts marked DRAFT in their descriptions.
