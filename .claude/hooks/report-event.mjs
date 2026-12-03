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

// Same link rules as dashboard/src/lib/projects.ts.
const FIGMA_IN_TEXT =
  /figma\.com\/(?:design|file|proto)\/([0-9A-Za-z]{22,128})(?:\/[^\s?#]*)?(?:\?[^\s#]*?node-id=(\d+)(?:-|:|%3A)(\d+))?/gi;
const LINEAR_TEAMS = ["DES", "BIZ"]; // keep in sync with dashboard/src/lib/projects.ts
const LINEAR_IN_TEXT = new RegExp(`\\b((?:${LINEAR_TEAMS.join("|")})-\\d{1,6})\\b`, "gi");
function linkIdsFromText(input) {
  const text = input.replace(/work-file=\S+/g, " "); // the project's work file is not a project link
  const out = [];
  const add = (id) => out.includes(id) || out.push(id);
  let rest = text;
  for (const m of text.matchAll(FIGMA_IN_TEXT)) {
    add(m[2] ? `FIG-${m[1]}-${m[2]}-${m[3]}` : `FIG-${m[1]}`);
    rest = rest.replace(m[0], " ");
  }
  rest = rest.replace(/https?:\/\/\S+/g, " ").replace(/(?:~|\.{0,2})?\/[^\s]*/g, " ");
  for (const m of rest.matchAll(LINEAR_IN_TEXT)) {
    const id = m[1].toUpperCase();
    add(id);
  }
  return out.slice(0, 12);
}

const clip = (s, n) => (typeof s === "string" && s ? s.replace(/\s+/g, " ").trim().slice(0, n) : undefined);

const ASK = /\?\s*$|waiting on you|waiting for you|your (approval|go-ahead|call|decision|answer|ok)\b|\b(reply|answer) with\b|\bsay (so|whether|which|yes|go)\b|\blet me know\b|\bwant me to\b|\bshould i\b|\bonce you'?ve approved\b|\bpick (one|a direction)\b|\bwhich (one|direction|option)\b/i;

/** The line where the message asks Sophia for something, from its last ~1200 characters, or undefined. */
function askFrom(text) {
  const tail = text.slice(-1200).split(/\n+/).map((l) => l.replace(/^[\s>*#-]+/, "").replace(/\*\*/g, "").trim()).filter(Boolean);
  for (let i = tail.length - 1; i >= 0; i--) {
    if (ASK.test(tail[i])) return clip(tail[i], 160);
  }
  return undefined;
}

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
    project: process.env.THT_PROJECT || undefined,
    ticket: process.env.THT_TICKET || undefined,
    queueId: process.env.THT_QUEUE_ID || undefined,
  };

  // For approval prompts, say what is being asked: which Figma file, and the agent's own description of the call.
  if (h.hook_event_name === "PermissionRequest" && h.tool_input && typeof h.tool_input === "object") {
    const FILES = { "6VodVZKdmJr5Q8kmJ7RKeO": "[SB] Assets", "2dFbNm21bGRwSmNunVKZAu": "Marketing Collateral (official)", "2qInscNwKFev5GvfLGyI0d": "Design Library" };
    const key = h.tool_input.fileKey;
    const file = key ? FILES[key] ?? `Figma file ${key}` : undefined;
    const what = clip(h.tool_input.description, 90);
    const detail = [file, what].filter(Boolean).join(": ");
    if (detail) e.detail = detail;
  }

  // A turn that ends by asking Sophia something leaves the session waiting on her, whatever the command.
  // Look at the end of the last message for a question or a request for her decision.
  if (h.hook_event_name === "Stop" && typeof h.last_assistant_message === "string") {
    const q = askFrom(h.last_assistant_message);
    if (q) e.asks = q;
  }

  if (h.hook_event_name === "UserPromptSubmit" && typeof h.prompt === "string") {
    const cmd = h.prompt.match(/^\s*\/([a-z][a-z-]*)/);
    if (cmd) e.command = cmd[1];
    const links = linkIdsFromText(h.prompt);
    if (links.length) e.links = links;
    // Older dashboards only read one ticket. Newer ones treat it as one more link.
    const ticket = links.find((l) => !l.startsWith("FIG-"));
    if (ticket) e.ticket = ticket;
  }

  await fetch(`${env.DASHBOARD_URL.replace(/\/$/, "")}/api/events`, {
    method: "POST",
    headers: { "content-type": "application/json", authorization: `Bearer ${env.INGEST_TOKEN}` },
    body: JSON.stringify(e),
    signal: AbortSignal.timeout(5000),
  });
}

main().catch(() => {}).finally(() => process.exit(0));
