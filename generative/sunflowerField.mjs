#!/usr/bin/env node
// sunflowerField: one rule, golden-angle phyllotaxis (sunflower dots).
// Dots spiral out from a centre at 137.508 degrees each, radius grows with sqrt(i).
// Dot size and colour step down the ramp as they move outward, so the field reads
// as soft light around the member hub and fades to paper at its edge.
//
// Usage: node generative/sunflowerField.mjs [seed] [ramp] [count]
//   seed   integer, default 2612. Same seed = same graphic.
//   ramp   "print" (Thrive Print-Safe Colors, default) or "web" (Design Library illo/* tokens).
//   count  number of dots, default 520. Fewer dots = bigger dots (size follows spacing),
//          so pick count by placed size: ~160 for a 240 pt field, ~520 for 480 pt.
// Output: generative/out/sunflowerField_<ramp>_<seed>_<count>.svg
//
// Brand tokens in:
//   print: brandStrong #7682BC, brandMid #B4BBDF, brandWeak #D6DDF0 (Thrive Color/Print)
//   web:   illo/brandMid #6773EE, illo/brandMidWeak #B1BBEC, illo/brandWeak #D9E1F7
// Never fades to transparent on print: outer dots are the lightest print-safe tint on paper.

import { writeFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const seed = Number.parseInt(process.argv[2] ?? "2612", 10);
const rampName = process.argv[3] ?? "print";
const COUNT = Number.parseInt(process.argv[4] ?? "520", 10);

const RAMPS = {
  print: ["#7682BC", "#B4BBDF", "#D6DDF0"],
  web: ["#6773EE", "#B1BBEC", "#D9E1F7"],
};
const ramp = RAMPS[rampName];
if (!ramp) throw new Error(`Unknown ramp "${rampName}". Use print or web.`);

// mulberry32: small seeded PRNG so the same seed always gives the same field.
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

const SIZE = 480; // square canvas, scaled on placement
const C = SIZE / 2;
const GOLDEN = Math.PI * (3 - Math.sqrt(5)); // 137.508 degrees
const SPREAD = (C - 6) / Math.sqrt(COUNT);
const startAngle = rand() * Math.PI * 2; // seed rotates the spiral

const dots = [];
for (let i = 1; i <= COUNT; i++) {
  const r = SPREAD * Math.sqrt(i);
  const t = r / (C - 6); // 0 centre .. 1 edge
  const a = startAngle + i * GOLDEN;
  const jitter = (rand() - 0.5) * SPREAD * 0.18; // tiny organic wobble, seeded
  const x = C + (r + jitter) * Math.cos(a);
  const y = C + (r + jitter) * Math.sin(a);
  const radius = SPREAD * (0.5 - 0.3 * t); // half the spacing near the hub, a fifth at the edge
  const fill = t < 0.38 ? ramp[0] : t < 0.7 ? ramp[1] : ramp[2];
  dots.push(
    `<circle cx="${x.toFixed(2)}" cy="${y.toFixed(2)}" r="${radius.toFixed(2)}" fill="${fill}"/>`
  );
}

const svg =
  `<svg xmlns="http://www.w3.org/2000/svg" width="${SIZE}" height="${SIZE}" viewBox="0 0 ${SIZE} ${SIZE}">` +
  `<g id="sunflowerField_${rampName}_seed${seed}">${dots.join("")}</g></svg>`;

const here = dirname(fileURLToPath(import.meta.url));
const outDir = join(here, "out");
mkdirSync(outDir, { recursive: true });
const outPath = join(outDir, `sunflowerField_${rampName}_${seed}_${COUNT}.svg`);
writeFileSync(outPath, svg);
console.log(`${outPath} (${COUNT} dots, ${svg.length} bytes)`);
