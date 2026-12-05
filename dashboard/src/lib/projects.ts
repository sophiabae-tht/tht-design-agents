/**
 * Projects and their links.
 *
 * A project has a name and any number of links: Linear tickets (DES-123) and Figma
 * frames or files. Sessions are filed under a project when their command mentions
 * any of its links. Each link has a stable ID so the same link always resolves the same way:
 *   DES-123                                                     → DES-123
 *   https://www.figma.com/design/<fileKey>/Name?node-id=695-83   → FIG-<fileKey>-695-83
 *   https://www.figma.com/design/<fileKey>/Name                  → FIG-<fileKey>
 * Keep the parsing in sync with ../../.claude/hooks/report-event.mjs and ../../scripts/queue-runner.mjs.
 */

export type LinkKind = "linear" | "figma";

export interface ProjectLink {
  id: string;
  kind: LinkKind;
  label: string;
  url: string;
  /** What a pipeline command receives for this link. */
  arg: string;
}

export const PROJECT_ID_RE = /^P-[a-z0-9]{8}$/;
/** Linear teams whose tickets count as project links. Add a team key here (and in the hook) to allow it. */
export const LINEAR_TEAMS = ["DES", "BIZ"];
export const LINEAR_RE = new RegExp(`^(?:${LINEAR_TEAMS.join("|")})-\\d{1,6}$`);
export const FIGMA_ID_RE = /^FIG-[0-9A-Za-z]{22,128}(?:-\d+-\d+)?$/;
export const MAX_LINKS = 12;

const LINEAR_IN_TEXT = new RegExp(`\\b((?:${LINEAR_TEAMS.join("|")})-\\d{1,6})\\b`, "gi");
const FIGMA_IN_TEXT =
  /figma\.com\/(?:design|file|proto)\/([0-9A-Za-z]{22,128})(?:\/[^\s?#]*)?(?:\?[^\s#]*?node-id=(\d+)(?:-|:|%3A)(\d+))?/gi;

const KNOWN_FILES: Record<string, string> = {
  "2dFbNm21bGRwSmNunVKZAu": "Marketing Collateral",
  "6VodVZKdmJr5Q8kmJ7RKeO": "[SB] Assets",
  "2qInscNwKFev5GvfLGyI0d": "Design Library",
};

export function isProjectId(id: string): boolean {
  return PROJECT_ID_RE.test(id);
}

export function isLinkId(id: string): boolean {
  return LINEAR_RE.test(id) || FIGMA_ID_RE.test(id);
}

export function newProjectId(): string {
  const alphabet = "abcdefghijkmnpqrstuvwxyz23456789";
  const bytes = crypto.getRandomValues(new Uint8Array(8));
  return `P-${[...bytes].map((b) => alphabet[b % alphabet.length]).join("")}`;
}

/** Commands carry the project's work file as "work-file=<link>"; it is not a project link. */
export const WORK_FILE_MARKER = /work-file=\S+/g;
export const SB_FILE_KEY = "6VodVZKdmJr5Q8kmJ7RKeO";
export const OFFICIAL_FILE_KEY = "2dFbNm21bGRwSmNunVKZAu";

/** Every Linear ticket and Figma link in a piece of text, as link IDs, in order, without duplicates. */
export function linkIdsFromText(input: string): string[] {
  const text = input.replace(WORK_FILE_MARKER, " ");
  const out: string[] = [];
  const add = (id: string) => {
    if (!out.includes(id)) out.push(id);
  };
  // Figma first, so ticket-looking fragments inside URLs aren't picked up.
  let rest = text;
  for (const m of text.matchAll(FIGMA_IN_TEXT)) {
    add(m[2] ? `FIG-${m[1]}-${m[2]}-${m[3]}` : `FIG-${m[1]}`);
    rest = rest.replace(m[0], " ");
  }
  // Ignore other URLs and file paths, so "/tmp/claude-501/x.png" or a URL slug never reads as a ticket.
  rest = rest.replace(/https?:\/\/\S+/g, " ").replace(/(?:~|\.{0,2})?\/[^\s]*/g, " ");
  for (const m of rest.matchAll(LINEAR_IN_TEXT)) {
    const id = m[1].toUpperCase();
    if (LINEAR_RE.test(id)) add(id);
  }
  return out;
}

/** One link typed or pasted by Sophia → link ID. Throws with a readable message. */
export function parseLinkInput(input: string): string {
  const raw = input.trim();
  if (FIGMA_ID_RE.test(raw)) return raw;
  const ids = linkIdsFromText(raw);
  if (ids.length === 1) return ids[0];
  if (ids.length > 1) throw new Error("Add one link at a time, or put each on its own line");
  throw new Error(`"${raw.slice(0, 40)}" isn't a ${LINEAR_TEAMS.join(" or ")} ticket (like DES-123) or a Figma design link`);
}

function figmaParts(id: string) {
  const [, key, a, b] = id.match(/^FIG-([0-9A-Za-z]+)(?:-(\d+)-(\d+))?$/) ?? [];
  return { key, node: a && b ? `${a}:${b}` : undefined, nodeParam: a && b ? `${a}-${b}` : undefined };
}

export function describeLink(id: string): ProjectLink {
  if (LINEAR_RE.test(id)) {
    return { id, kind: "linear", label: id, url: `https://linear.app/thrivemobile/issue/${id}`, arg: id };
  }
  const { key, node, nodeParam } = figmaParts(id);
  const url = `https://www.figma.com/design/${key}/${nodeParam ? `?node-id=${nodeParam}` : ""}`;
  const file = KNOWN_FILES[key] ?? "Figma file";
  return { id, kind: "figma", label: node ? `${file}, node ${node}` : file, url, arg: url };
}

/** A Figma file or page link chosen as a project's work file → its link ID. Throws if it isn't Figma. */
export function parseWorkFile(input: string): string {
  const ids = linkIdsFromText(input.trim()).filter((id) => FIGMA_ID_RE.test(id));
  if (ids.length !== 1) throw new Error("The work file must be one Figma design link");
  return ids[0];
}

/** Name for a project nobody named yet, from its first link. */
export function defaultProjectName(linkIds: string[]): string {
  return linkIds.length ? describeLink(linkIds[0]).label : "Untitled project";
}
