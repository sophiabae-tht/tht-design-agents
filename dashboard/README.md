# Agent dashboard

Live status of the tht-design-agents agents by project (Linear tickets and/or Figma links), plus a queue your Mac opens in cmux or Terminal. Lives in `tht-design-agents/dashboard`; Vercel builds it with Root Directory `dashboard`.

- **Events:** hooks in `../.claude/settings.json` POST to `/api/events` (bearer `INGEST_TOKEN`).
- **Queue:** `../scripts/queue-runner.mjs` claims commands from `/api/queue/claim` and opens each one with all the project's links, up to `QUEUE_MAX` at once. Modes: auto, manual (Start next) and paused; steps can be reordered and paused. Only one Figma-editing step (build, revise, adapt) per project at a time.
- **Projects:** `src/lib/projects.ts` holds the link rules (Linear teams, Figma URL parsing); the hook and runner copy them.
- **Access:** password sign-in (`DASHBOARD_PASSWORD`). Vercel Authentication covers preview URLs only.
- **Storage:** Upstash Redis via the Vercel Marketplace (`KV_REST_API_*`).
- **Type:** General Sans Variable on the Design Library desktop scale (Typography page `467:384`).

Local secrets live in `~/.config/tht-agent-dashboard/env` (never committed). Run locally with `npm run dev` (here or from the repo root); it loads the secrets file automatically.
