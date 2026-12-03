#!/usr/bin/env node
// flowBundle: one rule, a bundle of soft S-curves fanned along their normal (flow lines).
// A seeded base S-curve (one cubic Bezier) crosses the canvas. Each line in the bundle is
// that curve pushed out along its normal by i * gap, with a seeded bend that grows the
// further a line sits from the core, so the bundle opens like light spreading from a source.
// Colour and stroke weight step down the ramp from the core outward, ending in the lightest
// tint on paper. No transparency, so it prints as flat CMYK tints (after reader note
// 261202-blue-light-glass, ref #12 "blurred S-shaped light stroke").
//
// Written for the Mercy Care trifold cover test (AGENT TEST 261203). It was first saved as
// flowLight.mjs; that name now holds a different strand-ribbon rule from another session,
// so this rule lives here under its own name.
//
// Usage: node generative/flowBundle.mjs [seed] [ramp] [width] [height] [lines]
//   seed    integer, default 2612. Same seed = same graphic.
//   ramp    "print" (Thrive Print-Safe Colors, default) or "web" (Design Library illo/* tokens).
//   width   canvas width in pt, default 266 (trifold panel 265.5 rounded up).
//   height  canvas height, default 300 (lower half of the trifold cover body).
//   lines   number of lines in the bundle, default 11 (odd keeps one core line).
// Output: generative/out/flowBundle_<ramp>_<seed>_<width>x<height>.svg
//
// Brand tokens in:
//   print: brandStrong #7682BC, brandMid #B4BBDF, brandWeak #D6DDF0 (Thrive Color/Print)
//   web:   illo/brandMid #6773EE, illo/brandMidWeak #B1BBEC, illo/brandWeak #D9E1F7

import { writeFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const seed = Number.parseInt(process.argv[2] ?? "2612", 10);
const rampName = process.argv[3] ?? "print";
const W = Number.parseFloat(process.argv[4] ?? "266");
const H = Number.parseFloat(process.argv[5] ?? "300");
const LINES = Number.parseInt(process.argv[6] ?? "11", 10);

const RAMPS = {
  print: ["#7682BC", "#B4BBDF", "#D6DDF0"],
  web: ["#6773EE", "#B1BBEC", "#D9E1F7"],
};
const ramp = RAMPS[rampName];
if (!ramp) throw new Error(`Unknown ramp "${rampName}". Use print or web.`);

// mulberry32: small seeded PRNG so the same seed always gives the same bundle.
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
const lerp = (a, b, t) => a + (b - a) * t;

// Base S-curve: enters low on the left edge, leaves high on the right edge (off-canvas both ends).
const P0 = { x: -0.1 * W, y: lerp(0.78, 0.9, rand()) * H };
const P3 = { x: 1.1 * W, y: lerp(0.12, 0.26, rand()) * H };
const P1 = { x: lerp(0.35, 0.55, rand()) * W, y: lerp(0.95, 1.1, rand()) * H }; // dips low first
const P2 = { x: lerp(0.45, 0.65, rand()) * W, y: lerp(-0.05, 0.1, rand()) * H }; // then rises: the S
const gap = lerp(0.028, 0.036, rand()) * W; // spacing between neighbouring lines
const spread = lerp(0.6, 1.0, rand()); // how much the outer lines open up

// Unit normal of the chord, used to push each line off the core.
const dx = P3.x - P0.x;
const dy = P3.y - P0.y;
const len = Math.hypot(dx, dy);
const N = { x: -dy / len, y: dx / len };

const half = (LINES - 1) / 2;
const paths = [];
// Draw outermost first so the darker core sits on top.
const order = [...Array(LINES).keys()].sort((a, b) => Math.abs(b - half) - Math.abs(a - half));
for (const i of order) {
  const k = i - half; // signed distance from the core, in lines
  const t = half === 0 ? 0 : Math.abs(k) / half; // 0 core .. 1 outermost
  const off = k * gap;
  // Control points open further than the ends, so the bundle fans in the middle.
  const bend = off * (1 + spread * t) + (rand() - 0.5) * gap * 0.35;
  const p = (pt, o) => ({ x: pt.x + N.x * o, y: pt.y + N.y * o });
  const a = p(P0, off * 0.6);
  const b = p(P1, bend);
  const c = p(P2, bend);
  const d = p(P3, off * 0.6);
  const stroke = t < 0.25 ? ramp[0] : t < 0.6 ? ramp[1] : ramp[2];
  const width = lerp(2.2, 0.8, t);
  const f = (v) => v.toFixed(2);
  paths.push(
    `<path d="M${f(a.x)} ${f(a.y)} C${f(b.x)} ${f(b.y)} ${f(c.x)} ${f(c.y)} ${f(d.x)} ${f(d.y)}" ` +
      `fill="none" stroke="${stroke}" stroke-width="${width.toFixed(2)}" stroke-linecap="round"/>`
  );
}

const svg =
  `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">` +
  `<g id="flowBundle_${rampName}_seed${seed}">${paths.join("")}</g></svg>`;

const here = dirname(fileURLToPath(import.meta.url));
const outDir = join(here, "out");
mkdirSync(outDir, { recursive: true });
const outPath = join(outDir, `flowBundle_${rampName}_${seed}_${W}x${H}.svg`);
writeFileSync(outPath, svg);
console.log(`${outPath} (${LINES} lines, ${svg.length} bytes)`);
