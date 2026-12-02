// Reads one Claude Code hook event from stdin and POSTs a trimmed version to the dashboard.
// Sends labels only (session, agent, tool name, ticket, short summaries), never tool inputs or prompt text.
// Config: ~/.config/tht-agent-dashboard/env (DASHBOARD_URL, INGEST_TOKEN). Missing config = do nothing.
import { readFileSync } from "node:fs";
import { homedir } from "node:os";
import { basename, join } from "node:path";

function loadEnv() {
  try {
    const out = {};
    for (const line of readFileSync(join(homedir(), ".config/tht-agent-dashboard/env"), "utf8").split("\n")) {
      const m = line.match(/^([A-Z_]+)=(.*)$/);
      if (m) out[m[1]] = m[2];
    }
    return out;
  } catch {
    return {};
  }
}

const clip = (s, n) => (typeof s === "string" && s ? s.replace(/\s+/g, " ").trim().slice(0, n) : undefined);

async function main() {
  const env = loadEnv();
  if (!env.DASHBOARD_URL || !env.INGEST_TOKEN) return;

  let raw = "";
  for await (const chunk of process.stdin) raw += chunk;
  const h = JSON.parse(raw || "{}");
  if (!h.session_id || !h.hook_event_name) return;

  const e = {
    event: h.hook_event_name,
    sessionId: h.session_id,
    ts: Date.now(),
    workspace: basename(process.env.CLAUDE_PROJECT_DIR || h.cwd || ""),
    agentId: h.agent_id,
    agentType: h.agent_type,
    tool: h.tool_name,
    notificationType: h.notification_type,
    message: h.hook_event_name === "Notification" ? clip(h.message, 200) : h.hook_event_name === "StopFailure" ? clip(h.error ?? h.message, 200) : undefined,
    summary: ["SubagentStop", "Stop"].includes(h.hook_event_name) ? clip(h.last_assistant_message, 400) : undefined,
    ticket: process.env.THT_TICKET || undefined,
    queueId: process.env.THT_QUEUE_ID || undefined,
  };

  if (h.hook_event_name === "UserPromptSubmit" && typeof h.prompt === "string") {
    const cmd = h.prompt.match(/^\s*\/([a-z][a-z-]*)/);
    if (cmd) e.command = cmd[1];
    const t = h.prompt.match(/\b([A-Za-z]{2,6}-\d{1,6})\b/);
    if (t) e.ticket = t[1].toUpperCase();
  }

  await fetch(`${env.DASHBOARD_URL.replace(/\/$/, "")}/api/events`, {
    method: "POST",
    headers: { "content-type": "application/json", authorization: `Bearer ${env.INGEST_TOKEN}` },
    body: JSON.stringify(e),
    signal: AbortSignal.timeout(5000),
  });
}

main().catch(() => {}).finally(() => process.exit(0));
