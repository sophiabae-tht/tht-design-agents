#!/usr/bin/env node
// flowLight: one rule, a ribbon of parallel strands that follow one seeded cubic curve.
// After reader note 261202-blue-light-glass #12 (a soft flowing stroke of light), rebuilt
// as crisp hairline strands so it prints without blur or banding (P8, print warning).
// The ribbon is thin at both ends and breathes wider in the middle; inner strands are the
// strongest print-safe tint, outer strands step down the ramp to the lightest tint on paper.
// It never fades to transparent, so it holds up in CMYK.
//
// Usage: node generative/flowLight.mjs [seed] [ramp] [W] [H] [sx] [sy] [ex] [ey] [strands] [name] [spread]
//   seed     integer, default 2612. Same seed + same args = same graphic.
//   ramp     "print" (Thrive Print-Safe Colors, default) or "web" (Design Library illo/* tokens).
//   W H      canvas size in pt (72 dpi frames: 1 px = 1 pt). Default 250 x 530.
//   sx sy    start point of the centre line. ex ey: end point. Points may sit off-canvas.
//   strands  number of strands, odd, default 15.
//   name     output label, default "flowLight".
//   spread   strand spacing multiplier, default 1. Larger = wider ribbon.
// Output: generative/out/<name>_<ramp>_<seed>.svg and a matching .json with the centre-line
//   anchors at t = 0.125, 0.375, 0.625, 0.875 (used to sit step markers on the path).
//
// Brand tokens in:
//   print: brandStrong #7682BC, brandMid #B4BBDF, brandWeak #D6DDF0 (Thrive Color/Print)
//   web:   illo/brandMid #6773EE, illo/brandMidWeak #B1BBEC, illo/brandWeak #D9E1F7

import { writeFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const a = process.argv.slice(2);
const seed = Number.parseInt(a[0] ?? "2612", 10);
const rampName = a[1] ?? "print";
const W = Number(a[2] ?? 250);
const H = Number(a[3] ?? 530);
const S = [Number(a[4] ?? 240), Number(a[5] ?? -20)];
const E = [Number(a[6] ?? 10), Number(a[7] ?? 550)];
const STRANDS = Number.parseInt(a[8] ?? "15", 10) | 1; // force odd so one strand is the centre
const name = a[9] ?? "flowLight";
const SPREAD = Number(a[10] ?? 1);

const RAMPS = {
  print: ["#7682BC", "#B4BBDF", "#D6DDF0"],
  web: ["#6773EE", "#B1BBEC", "#D9E1F7"],
};
const ramp = RAMPS[rampName];
if (!ramp) throw new Error(`Unknown ramp "${rampName}". Use print or web.`);

// mulberry32: small seeded PRNG, same as sunflowerField.
function mulberry32(x) {
  return function () {
    x |= 0;
    x = (x + 0x6d2b79f5) | 0;
    let t = Math.imul(x ^ (x >>> 15), 1 | x);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rand = mulberry32(seed);

// Seeded control points: pulled sideways off the straight line so the curve makes one S.
const dx = E[0] - S[0];
const dy = E[1] - S[1];
const len = Math.hypot(dx, dy);
const nx = -dy / len; // unit normal of the straight line
const ny = dx / len;
const bend = len * (0.28 + rand() * 0.14); // how far the S swings, seeded
const C1 = [S[0] + dx * 0.3 + nx * bend, S[1] + dy * 0.3 + ny * bend];
const C2 = [S[0] + dx * 0.7 - nx * bend * (0.8 + rand() * 0.4), S[1] + dy * 0.7 - ny * bend * (0.8 + rand() * 0.4)];

const bez = (t, p0, p1, p2, p3) =>
  (1 - t) ** 3 * p0 + 3 * (1 - t) ** 2 * t * p1 + 3 * (1 - t) * t ** 2 * p2 + t ** 3 * p3;
const dbez = (t, p0, p1, p2, p3) =>
  3 * (1 - t) ** 2 * (p1 - p0) + 6 * (1 - t) * t * (p2 - p1) + 3 * t ** 2 * (p3 - p2);
const point = (t) => [bez(t, S[0], C1[0], C2[0], E[0]), bez(t, S[1], C1[1], C2[1], E[1])];
function normal(t) {
  const tx = dbez(t, S[0], C1[0], C2[0], E[0]);
  const ty = dbez(t, S[1], C1[1], C2[1], E[1]);
  const l = Math.hypot(tx, ty) || 1;
  return [-ty / l, tx / l];
}

const phase = rand() * Math.PI * 2; // where the ribbon breathes widest, seeded
const GAP = Math.min(W, H) * 0.022 * SPREAD; // strand spacing at full width
const SAMPLES = 140;
const half = (STRANDS - 1) / 2;

const paths = [];
for (let k = -half; k <= half; k++) {
  const rel = Math.abs(k) / (half || 1); // 0 centre .. 1 edge
  const fill = rel < 0.34 ? ramp[0] : rel < 0.7 ? ramp[1] : ramp[2];
  const width = (1.6 - 0.9 * rel).toFixed(2); // centre strands a little heavier
  const pts = [];
  for (let i = 0; i <= SAMPLES; i++) {
    const t = i / SAMPLES;
    const taper = Math.sin(Math.PI * t) ** 0.7; // thin at both ends
    const breathe = 0.65 + 0.35 * Math.sin(2 * Math.PI * t + phase);
    const off = k * GAP * taper * breathe;
    const [px, py] = point(t);
    const [qx, qy] = normal(t);
    pts.push(`${(px + qx * off).toFixed(2)},${(py + qy * off).toFixed(2)}`);
  }
  paths.push(
    `<polyline points="${pts.join(" ")}" fill="none" stroke="${fill}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`
  );
}
// Draw edge strands first so the strong centre sits on top.
paths.sort((p, q) => (p.includes(ramp[2]) ? -1 : 0) - (q.includes(ramp[2]) ? -1 : 0));

const anchors = [0.125, 0.375, 0.625, 0.875].map((t) => {
  const [x, y] = point(t);
  return { t, x: +x.toFixed(2), y: +y.toFixed(2) };
});

const svg =
  `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">` +
  `<g id="${name}_${rampName}_seed${seed}">${paths.join("")}</g></svg>`;

const here = dirname(fileURLToPath(import.meta.url));
const outDir = join(here, "out");
mkdirSync(outDir, { recursive: true });
const base = join(outDir, `${name}_${rampName}_${seed}`);
writeFileSync(`${base}.svg`, svg);
writeFileSync(`${base}.json`, JSON.stringify({ seed, ramp: rampName, W, H, S, E, C1, C2, strands: STRANDS, spread: SPREAD, anchors }, null, 2));
console.log(`${base}.svg (${STRANDS} strands, ${svg.length} bytes)`);
console.log(JSON.stringify(anchors));
