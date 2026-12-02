#!/usr/bin/env node
// Prints which pipeline steps /pipeline should run for a project, as one line of JSON:
//   {"project":"P-…","name":"…","steps":["intake","build",…],"all":true}
// or {"error":"…"} (and exit code 1) when the project or the dashboard can't be found.
// Finds the project by THT_PROJECT (set when the queue opened this session), else by the links in the arguments.
//
//   node scripts/project-steps.mjs DES-123 https://www.figma.com/design/…?node-id=695-83
//
// Config: ~/.config/tht-agent-dashboard/env (DASHBOARD_URL, INGEST_TOKEN), the same file the reporting hook reads.
import { readFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";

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

// Same link rules as .claude/hooks/report-event.mjs and dashboard/src/lib/projects.ts.
const FIGMA_IN_TEXT =
  /figma\.com\/(?:design|file|proto)\/([0-9A-Za-z]{22,128})(?:\/[^\s?#]*)?(?:\?[^\s#]*?node-id=(\d+)(?:-|:|%3A)(\d+))?/gi;
const LINEAR_TEAMS = ["DES", "BIZ"];
const LINEAR_IN_TEXT = new RegExp(`\\b((?:${LINEAR_TEAMS.join("|")})-\\d{1,6})\\b`, "gi");
function linkIdsFromText(input) {
  const text = input.replace(/work-file=\S+/g, " ");
  const out = [];
  const add = (id) => out.includes(id) || out.push(id);
  let rest = text;
  for (const m of text.matchAll(FIGMA_IN_TEXT)) {
    add(m[2] ? `FIG-${m[1]}-${m[2]}-${m[3]}` : `FIG-${m[1]}`);
    rest = rest.replace(m[0], " ");
  }
  rest = rest.replace(/https?:\/\/\S+/g, " ");
  for (const m of rest.matchAll(LINEAR_IN_TEXT)) add(m[1].toUpperCase());
  return out.slice(0, 12);
}

const fail = (error) => {
  console.log(JSON.stringify({ error }));
  process.exit(1);
};

const env = loadEnv();
if (!env.DASHBOARD_URL || !env.INGEST_TOKEN) fail("No dashboard config on this Mac");
const project = /^P-[a-z0-9]{8}$/.test(process.env.THT_PROJECT || "") ? process.env.THT_PROJECT : "";
const links = linkIdsFromText(process.argv.slice(2).join(" "));
if (!project && !links.length) fail("No project ID or links to look up");

const query = project ? `project=${project}` : `links=${links.map(encodeURIComponent).join(",")}`;
try {
  const res = await fetch(`${env.DASHBOARD_URL.replace(/\/$/, "")}/api/projects/steps?${query}`, {
    headers: { authorization: `Bearer ${env.INGEST_TOKEN}` },
    signal: AbortSignal.timeout(8000),
  });
  const data = await res.json().catch(() => ({}));
  if (res.status === 401) fail("The dashboard doesn't have the step lookup yet (deploy the latest dashboard), or the token is wrong");
  if (!res.ok) fail(data.error || `Dashboard answered HTTP ${res.status}`);
  console.log(JSON.stringify(data));
} catch (e) {
  fail(`Couldn't reach the dashboard (${String(e).slice(0, 80)})`);
}
