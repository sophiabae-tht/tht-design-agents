#!/usr/bin/env node
// Picks up commands queued on the agent dashboard and opens each in its own cmux workspace
// (or a Terminal window), so approvals and connector access stay on this Mac.
// Limits (enforced by the dashboard): QUEUE_MAX runs at once, one active run per ticket.
//
//   node scripts/queue-runner.mjs          run forever (what launchd does)
//   node scripts/queue-runner.mjs --once   claim at most one item, then exit
//
// Config: ~/.config/tht-agent-dashboard/env
//   DASHBOARD_URL, INGEST_TOKEN, QUEUE_MAX, WORKSPACE_DIR
//   OPEN_IN=cmux|terminal (default: cmux if installed). If cmux refuses, the runner falls back to Terminal.
//   CMUX_SOCKET_PASSWORD: only needed if cmux Settings > Automation is set to password mode.
import { execFile } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ALLOWED = new Set(["intake", "build", "compliance", "feedback", "revise", "adapter", "exporter", "marketer", "librarian", "pipeline", "full", "open"]);
// Commands were renamed to their agent's name (2026-12-02). Items queued before that keep their old names.
const LEGACY_COMMANDS = { review: "compliance", adapt: "adapter", export: "exporter", preflight: "marketer", close: "librarian" };
// "open" is a plain Claude Code session for a new project with no links yet: no prompt, just the project's env.
const OPEN = "open";
const PROJECT_RE = /^P-[a-z0-9]{8}$/;
// Each link arrives as a ticket ID or a canonical Figma URL built by the dashboard.
const LINK_RE = /^(?:[A-Z]{2,6}-\d{1,6}|https:\/\/www\.figma\.com\/design\/[0-9A-Za-z]{22,128}\/(?:\?node-id=\d+-\d+)?)$/;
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

const CMUX = "/Applications/cmux.app/Contents/Resources/bin/cmux";
const OPEN_IN = env.OPEN_IN || (existsSync(CMUX) ? "cmux" : "terminal");

const run = (file, args, extraEnv = {}) =>
  new Promise((ok, fail) =>
    execFile(file, args, { env: { ...process.env, ...extraEnv }, timeout: 20_000 }, (err, stdout, stderr) =>
      err ? fail(new Error(`${err.message.split("\n")[0]} ${String(stderr).trim()}`)) : ok(stdout),
    ),
  );

// Everything passed below was validated against strict patterns, so no quoting tricks can get through.
const LEGACY_TICKET_RE = /^[A-Z]{2,6}-\d{1,6}$/;
// Older dashboards send just a ticket ID with no links: treat the ticket as the only link.
const normalize = (raw) => {
  const item = { ...raw, command: LEGACY_COMMANDS[raw.command] ?? raw.command };
  return !Array.isArray(item.links) && LEGACY_TICKET_RE.test(item.ticket || "") ? { ...item, links: [item.ticket], legacy: true } : item;
};
const envFor = (item) => (item.legacy ? `THT_TICKET=${item.ticket}` : `THT_PROJECT=${item.ticket}`);

const WORK_RE = /^https:\/\/www\.figma\.com\/design\/[0-9A-Za-z]{22,128}\/(?:\?node-id=\d+-\d+)?$/;
const promptFor = (item) =>
  item.command === OPEN
    ? ""
    : `/${item.command} ${item.links.join(" ")}${item.args ? ` ${item.args}` : ""}${item.workFile ? ` work-file=${item.workFile}` : ""}`;
// The project's run mode. Only these two are ever passed; anything else (older dashboards send none) is acceptEdits.
// acceptEdits: Claude asks before anything but file edits. auto: Claude Code's auto mode decides routine approvals.
// Never bypassPermissions. The agents' instructions still require Sophia's yes for Figma writes, Linear, Slack,
// Notion and anything sent out, whatever the mode.
const RUN_MODES = new Set(["acceptEdits", "auto"]);
const modeFor = (item) => (RUN_MODES.has(item.runMode) ? item.runMode : "acceptEdits");
// The claude command line: a plain session has no initial prompt.
const claudeFor = (item) =>
  `claude --permission-mode ${modeFor(item)}${item.command === OPEN ? "" : ` '${promptFor(item)}'`}`;
const titleFor = (item) => (item.command === OPEN ? nameFor(item) : `${nameFor(item)} /${item.command}`);
const nameFor = (item) => String(item.name || item.ticket || "Project").replace(/[^\p{L}\p{N} ._,&+:#/'()[\]-]/gu, "").slice(0, 60);

function openTerminal(item) {
  const shell = `cd '${WORKSPACE}' && ${envFor(item)} THT_QUEUE_ID=${item.id} ${claudeFor(item)}`;
  const script = `tell application "Terminal"\n  ${wantsFocus(item) ? "activate\n  " : ""}do script "${shell}"\nend tell`;
  return run("osascript", ["-e", script]);
}

// Sessions Sophia asked for just now (Open in cmux, "Open a session now") come to the front.
// Queued steps open in the background so they don't pull her out of what she's doing.
const wantsFocus = (item) => item.command === OPEN || item.priority === true;

/** The end of an error message, where cmux puts the actual reason. */
const tail = (e) => String(e).replace(/\s+/g, " ").slice(-220);

/** Poll cmux until its socket answers. A freshly launched cmux restores its workspaces first, which can take a while. */
async function waitForCmux(auth) {
  for (let i = 0; i < 30; i++) {
    await new Promise((r) => setTimeout(r, 1000));
    if (await run(CMUX, ["workspace", "list"], auth).then(() => true, () => false)) {
      await new Promise((r) => setTimeout(r, 1000));
      return true;
    }
  }
  return false;
}

async function openCmux(item) {
  const args = [
    "workspace", "create",
    "--name", titleFor(item),
    "--description", item.command === OPEN ? "New project session from the agent dashboard" : `Queued from the agent dashboard: ${promptFor(item)}`,
    "--cwd", WORKSPACE,
    "--env", envFor(item),
    "--env", `THT_QUEUE_ID=${item.id}`,
    "--command", claudeFor(item),
    "--focus", wantsFocus(item) ? "true" : "false",
  ];
  const auth = env.CMUX_SOCKET_PASSWORD ? { CMUX_SOCKET_PASSWORD: env.CMUX_SOCKET_PASSWORD } : {};
  try {
    await run(CMUX, args, auth);
  } catch (e) {
    // cmux may not be running: start it, wait until it answers (up to 30 s), then try once more.
    // Refused for auth (cmux Settings → socket password): waiting won't help, so fall back straight away.
    if (/denied|password|auth/i.test(String(e))) throw e;
    log(`cmux didn't answer (${tail(e)}); starting it`);
    await run("open", ["-a", "cmux"]).catch(() => {});
    if (!(await waitForCmux(auth))) throw new Error("cmux didn't start within 30 seconds");
    await run(CMUX, args, auth);
  }
  if (wantsFocus(item)) await run("open", ["-a", "cmux"]).catch(() => {});
}

/** Plain-words reason cmux turned us away, for the dashboard's system note. */
function cmuxReason(e) {
  const t = String(e);
  if (/password mode is enabled but no socket password/i.test(t)) return "cmux wants a socket password and none is set in its Settings";
  if (/password|auth/i.test(t)) return "cmux didn't accept the socket password; check CMUX_SOCKET_PASSWORD in ~/.config/tht-agent-dashboard/env";
  if (/didn't start|No live cmux socket/i.test(t)) return "cmux wasn't running and didn't start in time";
  if (/denied/i.test(t)) return "cmux denied access";
  return "cmux refused the request";
}

/** Opens the item and returns where it opened, plus a note for Sophia when it couldn't use her chosen app. */
async function openItem(item) {
  // The dashboard's "Opens in" choice wins; the env file is the fallback for older dashboards.
  const target = item.openIn === "terminal" || item.openIn === "cmux" ? item.openIn : OPEN_IN;
  let note = "";
  if (target === "cmux") {
    try {
      await openCmux(item);
      return { where: "cmux", note };
    } catch (e) {
      log(`cmux refused (${tail(e)}); opening Terminal instead`);
      const what = item.command === OPEN ? `the session for ${nameFor(item)}` : `/${item.command} for ${nameFor(item)}`;
      note = `${cmuxReason(e)}, so ${what} opened in Terminal instead.`;
    }
  }
  await openTerminal(item);
  return { where: "terminal", note };
}

/** Tell the dashboard where the item opened. Best effort: a failure here never stops the runner. */
async function reportOpened(item, where, note) {
  await fetch(`${URL_BASE}/api/queue/${item.id}/opened`, {
    method: "POST",
    headers: { "content-type": "application/json", authorization: `Bearer ${env.INGEST_TOKEN}` },
    body: JSON.stringify({ openedIn: where, note }),
    signal: AbortSignal.timeout(10_000),
  })
    .then((r) => (r.ok ? null : log(`couldn't report where ${item.id} opened: HTTP ${r.status}`)))
    .catch((e) => log(`couldn't report where ${item.id} opened: ${tail(e)}`));
}

async function tick() {
  const res = await fetch(`${URL_BASE}/api/queue/claim`, {
    method: "POST",
    headers: { "content-type": "application/json", authorization: `Bearer ${env.INGEST_TOKEN}` },
    body: JSON.stringify({ max: MAX }),
    signal: AbortSignal.timeout(10_000),
  });
  if (!res.ok) throw new Error(`claim failed: HTTP ${res.status}`);
  const { item: raw } = await res.json();
  if (!raw) return false;
  const item = normalize(raw);
  const valid =
    ALLOWED.has(item.command) &&
    (item.legacy ? LEGACY_TICKET_RE.test(item.ticket) : PROJECT_RE.test(item.ticket)) &&
    ID_RE.test(item.id) &&
    Array.isArray(item.links) &&
    (item.links.length > 0 || item.command === OPEN) &&
    item.links.length <= 12 &&
    item.links.every((l) => LINK_RE.test(l)) &&
    (!item.args || ARGS_RE.test(item.args)) &&
    (!item.workFile || WORK_RE.test(item.workFile));
  if (!valid) {
    log("refused an item that failed validation", JSON.stringify(item));
    return true;
  }
  const { where, note } = await openItem(item);
  log(`opened ${item.command === OPEN ? `a session for ${item.ticket}` : promptFor(item)} in ${where === "cmux" ? "cmux" : "Terminal"} (${modeFor(item)})`);
  await reportOpened(item, where, note);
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
  log(`queue runner started · max ${MAX} at once · opens in ${OPEN_IN} · workspace ${WORKSPACE}`);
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
