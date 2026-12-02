#!/usr/bin/env node
// Picks up commands queued on the agent dashboard and opens each in its own Terminal window,
// so approvals and connector access stay on this Mac.
// Limits (enforced by the dashboard): QUEUE_MAX runs at once, one active run per ticket.
//
//   node scripts/queue-runner.mjs          run forever (what launchd does)
//   node scripts/queue-runner.mjs --once   claim at most one item, then exit
//
// Config: ~/.config/tht-agent-dashboard/env (DASHBOARD_URL, INGEST_TOKEN, QUEUE_MAX, WORKSPACE_DIR)
import { execFile } from "node:child_process";
import { readFileSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ALLOWED = new Set(["intake", "build", "review", "feedback", "revise", "adapt", "close"]);
const TICKET_RE = /^[A-Z]{2,6}-\d{1,6}$/;
const ARGS_RE = /^[a-z][a-z ,-]{0,60}$/;
const ID_RE = /^[0-9a-f-]{36}$/;
const POLL_MS = 15_000;

function loadEnv() {
  const out = {};
  for (const line of readFileSync(join(homedir(), ".config/tht-agent-dashboard/env"), "utf8").split("\n")) {
    const m = line.match(/^([A-Z_]+)=(.*)$/);
    if (m) out[m[1]] = m[2];
  }
  return out;
}

const env = loadEnv();
const URL_BASE = (env.DASHBOARD_URL || "").replace(/\/$/, "");
const MAX = Number(env.QUEUE_MAX) || 3;
const WORKSPACE = env.WORKSPACE_DIR || resolve(dirname(fileURLToPath(import.meta.url)), "..");
if (!URL_BASE || !env.INGEST_TOKEN) {
  console.error("Missing DASHBOARD_URL or INGEST_TOKEN in ~/.config/tht-agent-dashboard/env");
  process.exit(1);
}
if (!/^[A-Za-z0-9 ._/-]+$/.test(WORKSPACE)) {
  console.error(`Workspace path has characters this runner won't pass to Terminal: ${WORKSPACE}`);
  process.exit(1);
}

const log = (...a) => console.log(new Date().toISOString(), ...a);

function openTerminal(item) {
  // Everything below was validated against strict patterns, so no quoting tricks can get through.
  const prompt = `/${item.command} ${item.ticket}${item.args ? ` ${item.args}` : ""}`;
  const shell = `cd '${WORKSPACE}' && THT_TICKET=${item.ticket} THT_QUEUE_ID=${item.id} claude '${prompt}'`;
  const script = `tell application "Terminal"\n  activate\n  do script "${shell}"\nend tell`;
  return new Promise((ok, fail) => execFile("osascript", ["-e", script], (err) => (err ? fail(err) : ok())));
}

async function tick() {
  const res = await fetch(`${URL_BASE}/api/queue/claim`, {
    method: "POST",
    headers: { "content-type": "application/json", authorization: `Bearer ${env.INGEST_TOKEN}` },
    body: JSON.stringify({ max: MAX }),
    signal: AbortSignal.timeout(10_000),
  });
  if (!res.ok) throw new Error(`claim failed: HTTP ${res.status}`);
  const { item } = await res.json();
  if (!item) return false;
  const valid =
    ALLOWED.has(item.command) && TICKET_RE.test(item.ticket) && ID_RE.test(item.id) && (!item.args || ARGS_RE.test(item.args));
  if (!valid) {
    log("refused an item that failed validation", JSON.stringify(item));
    return true;
  }
  await openTerminal(item);
  log(`opened /${item.command} ${item.ticket}${item.args ? ` ${item.args}` : ""}`);
  return true;
}

if (process.argv.includes("--once")) {
  tick()
    .then((did) => log(did ? "claimed one item" : "nothing to run"))
    .catch((e) => {
      log(String(e));
      process.exitCode = 1;
    });
} else {
  log(`queue runner started · max ${MAX} at once · workspace ${WORKSPACE}`);
  for (;;) {
    try {
      // Drain what's eligible now, then wait.
      while (await tick()) await new Promise((r) => setTimeout(r, 2000));
    } catch (e) {
      log(String(e));
    }
    await new Promise((r) => setTimeout(r, POLL_MS));
  }
}
