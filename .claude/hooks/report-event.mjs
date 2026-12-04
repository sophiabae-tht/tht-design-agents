// Reads one Claude Code hook event from stdin and POSTs a trimmed version to the dashboard.
// Sends labels only (session, agent, model, tool name, a short safe label per tool call, ticket, short summaries),
// never raw tool inputs, commands or prompt text. See actionDetail for what a tool call's label may contain.
// Config: ~/.config/tht-agent-dashboard/env (DASHBOARD_URL, INGEST_TOKEN). Missing config = do nothing.
import { closeSync, fstatSync, openSync, readFileSync, readSync } from "node:fs";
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

// ---------- actions ----------

const FIGMA_FILES = { "6VodVZKdmJr5Q8kmJ7RKeO": "[SB] Assets", "2dFbNm21bGRwSmNunVKZAu": "Marketing Collateral (official)", "2qInscNwKFev5GvfLGyI0d": "Design Library" };
const ISSUE_ID = new RegExp(`^(?:${LINEAR_TEAMS.join("|")})-\\d{1,6}$`, "i");

/**
 * A short, safe label for what one tool call works on. Only labels the agent wrote about its own call (Figma and
 * Bash descriptions), file names, Figma file and node IDs, Linear ticket IDs, skill and agent names, and web hosts.
 * Never commands, file contents, search text, prompts, or anything from Notion or Slack.
 */
function actionDetail(tool, input) {
  if (!tool || !input || typeof input !== "object") return undefined;
  const parts = [];
  const name = tool.startsWith("mcp__") ? tool.split("__").slice(2).join("__") : tool;
  if (/Figma|58fa6569/.test(tool)) {
    if (input.fileKey) parts.push(FIGMA_FILES[input.fileKey] ?? `Figma file ${String(input.fileKey).slice(0, 30)}`);
    if (input.nodeId) parts.push(`node ${String(input.nodeId).slice(0, 20)}`);
    if (input.description) parts.push(clip(input.description, 90));
  } else if (/Linear|f43bea29/.test(tool)) {
    const id = [input.id, input.issueId, input.issue].find((v) => typeof v === "string" && ISSUE_ID.test(v));
    if (id) parts.push(id.toUpperCase());
  } else if (tool === "Bash") {
    if (input.description) parts.push(clip(input.description, 90));
  } else if (["Read", "Edit", "Write", "NotebookEdit"].includes(tool)) {
    const p = input.file_path ?? input.notebook_path;
    if (typeof p === "string") parts.push(basename(p));
  } else if (tool === "Agent" || tool === "Task") {
    parts.push([input.subagent_type, clip(input.description, 70)].filter(Boolean).join(": "));
  } else if (tool === "Skill") {
    if (input.skill) parts.push(`/${clip(input.skill, 40)}`);
  } else if (tool === "WebFetch" && typeof input.url === "string") {
    try { parts.push(new URL(input.url).hostname); } catch {}
  } else if (name === "create_session" && input.fileKey) {
    parts.push(FIGMA_FILES[input.fileKey] ?? "Figma file");
  }
  const s = parts.filter(Boolean).join(" · ");
  return s ? s.slice(0, 160) : undefined;
}

// ---------- models ----------

const modelName = (m) => {
  const id = typeof m === "string" ? m : m && typeof m === "object" ? m.id ?? m.display_name : undefined;
  return typeof id === "string" && /^[\w.:\[\]-]{2,60}$/.test(id) ? id : undefined;
};

/** The model of the last assistant message in a transcript (reads only its last 256 KB). */
function lastModel(path) {
  if (typeof path !== "string" || !path) return undefined;
  try {
    const fd = openSync(path, "r");
    try {
      const size = fstatSync(fd).size;
      const len = Math.min(size, 256 * 1024);
      const buf = Buffer.alloc(len);
      readSync(fd, buf, 0, len, size - len);
      const hits = [...buf.toString("utf8").matchAll(/"model"\s*:\s*"([\w.:\[\]-]{2,60})"/g)];
      return hits.length ? hits.at(-1)[1] : undefined;
    } finally {
      closeSync(fd);
    }
  } catch {
    return undefined;
  }
}

/** The model an agent is set to in .claude/agents/<type>.md, e.g. "opus" or "sonnet". */
function agentModel(type) {
  if (typeof type !== "string" || !/^[a-z][a-z-]{0,40}$/.test(type)) return undefined;
  try {
    const dir = process.env.CLAUDE_PROJECT_DIR || process.cwd();
    const text = readFileSync(join(dir, ".claude/agents", `${type}.md`), "utf8");
    const front = text.match(/^---\n([\s\S]*?)\n---/)?.[1] ?? "";
    return modelName(front.match(/^model:\s*([^\s#]+)/m)?.[1]);
  } catch {
    return undefined;
  }
}

const ASK =/\?\s*$|waiting on you|waiting for you|your (approval|go-ahead|call|decision|answer|ok)\b|\b(reply|answer) with\b|\bsay (so|whether|which|yes|go)\b|\blet me know\b|\bwant me to\b|\bshould i\b|\bonce you'?ve approved\b|\bpick (one|a direction)\b|\bwhich (one|direction|option)\b/i;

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

  // Each tool call is one action on the dashboard: its id ties the start to its outcome.
  if (["PreToolUse", "PostToolUse", "PostToolUseFailure", "PermissionRequest"].includes(h.hook_event_name)) {
    if (typeof h.tool_use_id === "string") e.toolUseId = h.tool_use_id.slice(0, 100);
    const detail = actionDetail(h.tool_name, h.tool_input);
    if (detail) e.detail = detail;
  }
  if (h.hook_event_name === "PostToolUseFailure") e.error = clip(typeof h.error === "string" ? h.error : undefined, 140);

  // Which model the session and each agent run on.
  if (h.hook_event_name === "SessionStart") e.model = modelName(h.model);
  if (h.hook_event_name === "Stop") e.model = lastModel(h.transcript_path);
  if (h.hook_event_name === "SubagentStart") e.model = agentModel(h.agent_type);
  if (h.hook_event_name === "SubagentStop") e.model = lastModel(h.agent_transcript_path) ?? agentModel(h.agent_type);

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
