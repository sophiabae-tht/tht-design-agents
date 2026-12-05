#!/usr/bin/env node
// ringField: one rule, evenly stepped concentric rings around one light (Inspos board R2).
// Rings step out from an orb at a fixed interval; their opacity falls with radius so the
// field fades into the paper. Two "lens" circles, offset either side of the orb along a
// seeded axis, cross the rings; small sparkle dots sit only where a lens crosses a ring.
//
// Usage: node generative/ringField.mjs [seed] [ramp] [w] [h] [cx] [cy] [orbR] [lensSteps] [axisMin] [axisMax] [calmX]
//   seed  integer (use date + counter, e.g. 26120401). Same seed = same graphic.
//   ramp  "print" (Thrive Print-Safe Colors, default) or "web".
//   w h   canvas size in the units of the target frame (default 630 810: letter at 72 dpi with bleed).
//   cx cy orb centre in canvas units (default 539 119).
//   orbR  orb radius; the first ring starts just outside it (default 56).
//   lensSteps  lens radius in ring steps from the orb (default 3: lenses stay close to the light).
//   axisMin axisMax  seeded lens axis range in degrees (default 80..100 = near vertical, so both
//              lenses sit on the orb's side of the page and leave the text side calm).
//   calmX  sparkles only where x > calmX, so none land in the text column (default 0 = anywhere).
// Output: generative/out/ringField_<ramp>_<seed>_<w>x<h>.svg
//
// Brand tokens in:
//   print: rings in white over the print-safe ramp; sparkles white; lens rings brandStrong #7682BC
//   web:   rings in white; lens rings illo/brandMid #6773EE
// Strokes are 1 unit (1 pt on a 72 dpi frame), above the 0.5 pt print minimum.

import { writeFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const seed = Number.parseInt(process.argv[2] ?? "26120401", 10);
const rampName = process.argv[3] ?? "print";
const W = Number(process.argv[4] ?? 630);
const H = Number(process.argv[5] ?? 810);
const CX = Number(process.argv[6] ?? 539);
const CY = Number(process.argv[7] ?? 119);
const ORB_R = Number(process.argv[8] ?? 56);
const LENS_STEPS = Number(process.argv[9] ?? 3);
const AXIS_MIN = Number(process.argv[10] ?? 80);
const AXIS_MAX = Number(process.argv[11] ?? 100);
const CALM_X = Number(process.argv[12] ?? 0);

const RAMPS = { print: { lens: "#7682BC" }, web: { lens: "#6773EE" } };
const ramp = RAMPS[rampName];
if (!ramp) throw new Error(`Unknown ramp "${rampName}". Use print or web.`);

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

// Rings: even step, seed nudges the step a little so each piece in a set differs.
const STEP = 30 + Math.round(rand() * 8); // 30..38
const COUNT = 12;
const rings = [];
for (let i = 0; i < COUNT; i++) {
  const r = ORB_R + 16 + i * STEP;
  const t = i / (COUNT - 1);
  const op = (0.75 - 0.6 * t).toFixed(2); // 0.75 near the orb .. 0.15 at the edge
  rings.push({ r, op });
}

// Lens circles: same radius, centred either side of the orb on a seeded axis.
const axis = (AXIS_MIN + rand() * (AXIS_MAX - AXIS_MIN)) * (Math.PI / 180);
const LENS_R = ORB_R + 16 + LENS_STEPS * STEP;
const OFF = LENS_R * 0.6;
const lenses = [1, -1].map((s) => ({
  x: CX + s * OFF * Math.cos(axis),
  y: CY + s * OFF * Math.sin(axis),
  r: LENS_R,
}));

// Sparkles: intersections of each lens with each ring, inside the canvas, outside the orb.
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
const candidates = [];
for (const L of lenses) {
  for (const R of rings.slice(1)) {
    for (const p of intersect(L, { x: CX, y: CY, r: R.r })) {
      if (p.x > Math.max(8, CALM_X) && p.x < W - 8 && p.y > 8 && p.y < H - 8) candidates.push(p);
    }
  }
}
// Seeded shuffle, keep 6.
for (let i = candidates.length - 1; i > 0; i--) {
  const j = Math.floor(rand() * (i + 1));
  [candidates[i], candidates[j]] = [candidates[j], candidates[i]];
}
// Keep 6, never two within 16 units of each other (two lenses can cross a ring at nearly one point).
const sparkles = [];
for (const p of candidates) {
  if (sparkles.length === 6) break;
  if (sparkles.every((q) => Math.hypot(p.x - q.x, p.y - q.y) >= 16)) sparkles.push(p);
}

const f = (n) => n.toFixed(2);
const parts = [];
parts.push(`<g id="rings">`);
for (const R of rings)
  parts.push(`<circle cx="${f(CX)}" cy="${f(CY)}" r="${f(R.r)}" fill="none" stroke="#FFFFFF" stroke-opacity="${R.op}" stroke-width="1"/>`);
parts.push(`</g><g id="lenses">`);
for (const L of lenses)
  parts.push(`<circle cx="${f(L.x)}" cy="${f(L.y)}" r="${f(L.r)}" fill="none" stroke="${ramp.lens}" stroke-opacity="0.45" stroke-width="1"/>`);
parts.push(`</g><g id="sparkles">`);
for (const p of sparkles)
  parts.push(`<circle cx="${f(p.x)}" cy="${f(p.y)}" r="2.5" fill="#FFFFFF"/>`);
parts.push(`</g>`);

const svg =
  `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">` +
  `<g id="ringField_${rampName}_seed${seed}">${parts.join("")}</g></svg>`;

const here = dirname(fileURLToPath(import.meta.url));
const outDir = join(here, "out");
mkdirSync(outDir, { recursive: true });
const outPath = join(outDir, `ringField_${rampName}_${seed}_${W}x${H}.svg`);
writeFileSync(outPath, svg);
console.log(`${outPath} (step ${STEP}, ${rings.length} rings, ${sparkles.length} sparkles, ${svg.length} bytes)`);
