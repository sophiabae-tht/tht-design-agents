#!/usr/bin/env node
// ringLens: one rule, evenly stepped concentric rings around one light, crossed by two lens
// circles, with sparkle dots only where a lens crosses a ring (Inspos board R2, refs 20 and 28).
// Same rule as ringField.mjs, plus a text-safe area: sparkles never land inside the listed
// rectangles, so the graphic can sit behind type (for example a headline split around the orb).
// Written 2026-12-04 for thriveFlyer_v6/ringsLens. ringField.mjs is left unchanged.
//
// Usage: node generative/ringLens.mjs --seed 26120402 [--ramp print|web] [--w 630] [--h 437]
//          [--cx 315] [--cy 245] [--orbR 36] [--count 12] [--lensSteps 3] [--axisMin -6] [--axisMax 6]
//          [--sparkles 6] [--safe "x1,y1,x2,y2;x1,y1,x2,y2"]
//   seed       integer (date + counter). Same seed and params = same graphic.
//   ramp       "print" (Thrive Print-Safe Colors, default) or "web".
//   w h        canvas size in the target frame's units (72 dpi print: 1 unit = 1 pt).
//   cx cy      orb centre. orbR: orb radius; the first ring starts 16 outside it.
//   lensSteps  lens radius in ring steps from the orb. axisMin/axisMax: seeded lens axis, degrees.
//   safe       text-safe rectangles (canvas units). Sparkles keep 6 units clear of each.
// Output: generative/out/ringLens_<ramp>_<seed>_<w>x<h>.svg
//
// Brand tokens in:
//   print: rings white (for a print/brandDark #3B458F field); lens rings print/brandStrong #7682BC; sparkles white
//   web:   rings white (for background/inverse); lens rings illo/brandMid #6773EE; sparkles white
// Strokes are 1 unit (1 pt at 72 dpi), above the 0.5 pt print minimum.

import { writeFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const args = Object.fromEntries(
  process.argv.slice(2).reduce((acc, a, i, arr) => {
    if (a.startsWith("--")) acc.push([a.slice(2), arr[i + 1]]);
    return acc;
  }, [])
);
const num = (k, d) => (args[k] === undefined ? d : Number(args[k]));
const seed = Number.parseInt(args.seed ?? "26120402", 10);
const rampName = args.ramp ?? "print";
const W = num("w", 630), H = num("h", 437);
const CX = num("cx", 315), CY = num("cy", 245);
const ORB_R = num("orbR", 36);
const COUNT = num("count", 12);
const LENS_STEPS = num("lensSteps", 3);
const AXIS_MIN = num("axisMin", -6), AXIS_MAX = num("axisMax", 6);
const N_SPARK = num("sparkles", 6);
const SAFE = (args.safe ?? "")
  .split(";")
  .filter(Boolean)
  .map((r) => r.split(",").map(Number));

const RAMPS = { print: { lens: "#7682BC" }, web: { lens: "#6773EE" } };
const ramp = RAMPS[rampName];
if (!ramp) throw new Error(`Unknown ramp "${rampName}". Use print or web.`);
if (!Number.isFinite(seed)) throw new Error("Seed must be an integer, e.g. 26120402");

function mulberry32(a) {
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rand = mulberry32(seed);

// Rings: even step; the seed nudges the step so pieces in a set differ.
const STEP = 30 + Math.round(rand() * 8); // 30..38
const rings = [];
for (let i = 0; i < COUNT; i++) {
  const t = COUNT === 1 ? 0 : i / (COUNT - 1);
  rings.push({ r: ORB_R + 16 + i * STEP, op: (0.75 - 0.6 * t).toFixed(2) }); // fades into the field
}

// Two lens circles of equal radius, either side of the orb on a seeded axis.
const axis = (AXIS_MIN + rand() * (AXIS_MAX - AXIS_MIN)) * (Math.PI / 180);
const LENS_R = ORB_R + 16 + LENS_STEPS * STEP;
const OFF = LENS_R * 0.6;
const lenses = [1, -1].map((s) => ({ x: CX + s * OFF * Math.cos(axis), y: CY + s * OFF * Math.sin(axis), r: LENS_R }));

function intersect(c1, c2) {
  const dx = c2.x - c1.x, dy = c2.y - c1.y;
  const d = Math.hypot(dx, dy);
  if (d > c1.r + c2.r || d < Math.abs(c1.r - c2.r) || d === 0) return [];
  const a = (c1.r * c1.r - c2.r * c2.r + d * d) / (2 * d);
  const h = Math.sqrt(Math.max(0, c1.r * c1.r - a * a));
  const mx = c1.x + (a * dx) / d, my = c1.y + (a * dy) / d;
  return [
    { x: mx + (h * dy) / d, y: my - (h * dx) / d },
    { x: mx - (h * dy) / d, y: my + (h * dx) / d },
  ];
}
const PAD = 6;
const inSafe = (p) => SAFE.some(([x1, y1, x2, y2]) => p.x >= x1 - PAD && p.x <= x2 + PAD && p.y >= y1 - PAD && p.y <= y2 + PAD);

const candidates = [];
for (const L of lenses)
  for (const R of rings.slice(1))
    for (const p of intersect(L, { x: CX, y: CY, r: R.r }))
      if (p.x > 8 && p.x < W - 8 && p.y > 8 && p.y < H - 8 && !inSafe(p)) candidates.push(p);

for (let i = candidates.length - 1; i > 0; i--) {
  const j = Math.floor(rand() * (i + 1));
  [candidates[i], candidates[j]] = [candidates[j], candidates[i]];
}
const sparkles = [];
for (const p of candidates) {
  if (sparkles.length === N_SPARK) break;
  if (sparkles.every((q) => Math.hypot(p.x - q.x, p.y - q.y) >= 16)) sparkles.push(p);
}

const f = (n) => n.toFixed(2);
const parts = [`<g id="rings">`];
for (const R of rings)
  parts.push(`<circle cx="${f(CX)}" cy="${f(CY)}" r="${f(R.r)}" fill="none" stroke="#FFFFFF" stroke-opacity="${R.op}" stroke-width="1"/>`);
parts.push(`</g><g id="lenses">`);
for (const L of lenses)
  parts.push(`<circle cx="${f(L.x)}" cy="${f(L.y)}" r="${f(L.r)}" fill="none" stroke="${ramp.lens}" stroke-opacity="0.6" stroke-width="1"/>`);
parts.push(`</g><g id="sparkles">`);
for (const p of sparkles) parts.push(`<circle cx="${f(p.x)}" cy="${f(p.y)}" r="2.5" fill="#FFFFFF"/>`);
parts.push(`</g>`);

const svg =
  `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">` +
  `<g id="ringLens_${rampName}_seed${seed}">${parts.join("")}</g></svg>`;

const here = dirname(fileURLToPath(import.meta.url));
const outDir = join(here, "out");
mkdirSync(outDir, { recursive: true });
const outPath = join(outDir, `ringLens_${rampName}_${seed}_${W}x${H}.svg`);
writeFileSync(outPath, svg);
console.log(`${outPath} (step ${STEP}, ${rings.length} rings, ${sparkles.length} sparkles of ${candidates.length} clear candidates)`);
