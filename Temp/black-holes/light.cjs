/*
 * Makes `app/lib/backdrops/cyclical/one-hole-light.ts`: the true ways of light round a hole that does not turn (Schwarzschild), worked out once, so that the ring, the thin rim round the disc and whatever
 * stands behind are bent by one and the same sum, and everybody has the same numbers. Lengths are in discs: the disc is the hole's shadow, so its weight is 1 / sqrt(27).
 * One ray: u'' = 3 M u^2 - u over the angle from the line to us, u = 1 / distance, u = 0 and u' = 1 / b where it reaches us: `b` is how far off the hole's middle we see it.
 *   node Temp/black-holes/light.cjs
 */
'use strict';
const { writeFileSync } = require('node:fs');
const path = require('node:path');
const M = 1 / Math.sqrt(27);
const [TURNS, NEARS, FAST] = [24, 12, 32];
const MOST = 0.9;
/** u of the ray seen `b` off, `psi` round; Infinity once it is in the hole, -1 once it is out again. */
function ray(b, psi, steps = 400) {
  const d = psi / steps;
  const a = (q) => 3 * M * q * q - q;
  let [x, v] = [0, 1 / b];
  for (let k = 0; k < steps; k += 1) {
    const k1 = a(x), v2 = v + (d / 2) * k1, k2 = a(x + (d / 2) * v), v3 = v + (d / 2) * k2, k3 = a(x + (d / 2) * v2), v4 = v + d * k3, k4 = a(x + d * v3);
    x += (d / 6) * (v + 2 * v2 + 2 * v3 + v4);
    v += (d / 6) * (k1 + 2 * k2 + 2 * k3 + k4);
    if (x > 4) return Infinity;
    if (x < 0) return -1;
  }
  return x;
}
/** How far off we see what stands `1 / u` from the hole, `psi` round. */
function seenAt(u, psi) {
  let [lo, hi] = [1e-5, 400];
  for (let n = 0; n < 48; n += 1) {
    const mid = (lo + hi) / 2;
    if (ray(mid, psi) > u) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}
const way = [];
const other = [];
for (let n = 0; n <= NEARS; n += 1) for (let k = 0; k <= TURNS; k += 1) {
  const t = k / TURNS;
  const psi = Math.acos(1 - 2 * t);
  const u = Math.max(0.15, (n / NEARS) * MOST);
  const R = 1 / u;
  if (n === 0) way.push(1);
  else if (k === 0) way.push(-1);
  else {
    const b = seenAt(u, psi);
    way.push((b * (b - R * Math.sin(psi))) / (4 * M * R * t * t));
  }
  other.push(k === 0 ? seenAt(u, 2 * Math.PI - 1e-3) - 1 : seenAt(u, 2 * Math.PI - psi) - 1);
}
// (Right in front of it both sides of the sum are nothing: as just beside that.)
for (let n = 1; n <= NEARS; n += 1) way[n * (TURNS + 1)] = way[n * (TURNS + 1) + 1];
/** Where the light comes from that we see `b` off, in the plane `D` behind the hole: how far off in that plane, under 0: on the other side; null: from farther round than that. */
function from(b, D) {
  const steps = 1600;
  const d = (2 * Math.PI) / steps;
  const a = (q) => 3 * M * q * q - q;
  let [x, v, z0, y0] = [0, 1 / b, Infinity, 0];
  for (let k = 1; k <= steps; k += 1) {
    const k1 = a(x), v2 = v + (d / 2) * k1, k2 = a(x + (d / 2) * v), v3 = v + (d / 2) * k2, k3 = a(x + (d / 2) * v2), v4 = v + d * k3, k4 = a(x + d * v3);
    x += (d / 6) * (v + 2 * v2 + 2 * v3 + v4);
    v += (d / 6) * (k1 + 2 * k2 + 2 * k3 + k4);
    if (x > 4 || x <= 0) return null;
    const [z, y] = [Math.cos(k * d) / x, Math.sin(k * d) / x];
    if (k * d > Math.PI / 2 && z <= -D) { const s = (z0 + D) / (z0 - z); return y0 + (y - y0) * s; }
    if (k * d > 1.5 * Math.PI) return null;
    [z0, y0] = [z, y];
  }
  return null;
}
const RING = 2.2;
let [near, far] = [3, 7];
for (let n = 0; n < 40; n += 1) { const D = (near + far) / 2; if (from(RING, D) > 0) near = D; else far = D; }
const D = (near + far) / 2;
// (By q = (ring / b) squared, as far as light comes from that plane at all.)
let end = RING;
while (from(end - 0.002, D) !== null) end -= 0.002;
const most = Math.floor((RING / end) ** 2 * 50) / 50;
const behind = [];
for (let k = 0; k <= FAST; k += 1) {
  const q = (Math.max(k, 0.25) / FAST) * most;
  const b = RING / Math.sqrt(q);
  behind.push((1 - from(b, D) / b) / q);
}
// Where the light comes from that we see `b` off, in a plane ANY way behind the hole: for each galaxy by its own depth. (F = depth x u + cos is nothing where the ray goes through that plane, and is smooth there, however far it is.)
const [DEEPS, ACROSS, HALF, EDGE] = [8, 36, 3, 0.9];
/** One over: how many times as far it is moved as the plain sum says (M (R + depth)^2 / (R b), R from the hole to that place of the plane as seen); nothing: no light comes from there. */
function less(b, depth) {
  const steps = 4000;
  const d = (1.5 * Math.PI) / steps;
  const a = (q) => 3 * M * q * q - q;
  const over = (x, psi) => (depth === Infinity ? x : depth * x + Math.cos(psi));
  let [x, v] = [0, 1 / b];
  for (let k = 1; k <= steps; k += 1) {
    const [x0, v0] = [x, v];
    const k1 = a(x), v2 = v + (d / 2) * k1, k2 = a(x + (d / 2) * v), v3 = v + (d / 2) * k2, k3 = a(x + (d / 2) * v2), v4 = v + d * k3, k4 = a(x + d * v3);
    x += (d / 6) * (v + 2 * v2 + 2 * v3 + v4);
    v += (d / 6) * (k1 + 2 * k2 + 2 * k3 + k4);
    if (x > 4) return 0;
    const [from, to] = [over(x0, (k - 1) * d), over(x, k * d)];
    if (k * d < Math.PI / 2 - d / 2 || to > 0) continue;
    const s = from / (from - to);
    const psi = (k - 1 + s) * d;
    if (depth === Infinity) return psi - Math.PI >= Math.PI / 2 ? 0 : (4 * M) / (b * Math.tan(psi - Math.PI));
    const beta = Math.sin(psi) / (x0 + v0 * d * s);
    const R = Math.hypot(b, depth);
    return (M * (R + depth) ** 2) / (R * b) / (b - beta);
  }
  return 0;
}
const deep = [];
for (let n = 0; n <= DEEPS; n += 1) for (let k = 0; k <= ACROSS; k += 1) {
  const v = n / DEEPS;
  deep.push(Math.max(0, less(ACROSS / (Math.max(k, 0.25) * EDGE), v === 1 ? Infinity : (HALF * v) / (1 - v))));
}
const list = (a, by, wide = TURNS + 1) => { const s = a.map((v) => Math.round(v * by)); const out = []; for (let k = 0; k < s.length; k += wide) out.push(`  ${s.slice(k, k + wide).join(', ')},`); return out.join('\n'); };
writeFileSync(path.join(__dirname, '../../app/lib/backdrops/cyclical/one-hole-light.ts'), `/**
 * THE WAYS OF LIGHT round a black hole that does not turn, worked out once (\`Temp/black-holes/light.cjs\` makes this file; never edited by hand): the ring, the thin rim round the disc and whatever stands behind are
 * bent by these numbers alone. Lengths are in discs, for the disc is the hole's shadow. Of a thing \`R\` from the hole and so far round from the line to us (\`t\`: 0 before the hole, a half beside it, 1 right behind it):
 *  - \`DIRECT\`: it is seen \`b\` off the middle where it would stand \`beta\` off, b (b - beta) = 4 M R t t times this (1 far from any hole);
 *  - \`OTHER\`: and a second time on the other side, by light that went the long way round: 1 + this, close round the disc (in ten thousandths).
 * Rows by 1 / R from 0 to \`MOST\` (\`NEARS\` steps), in a row by \`t\` (\`TURNS\` steps). \`BEHIND\`: the picture behind, in a plane ${D.toFixed(2)} discs back, whose ring of light is ${RING} out: the cell \`b\` off has its light from
 * 1 - q times this as far off, q = (${RING} / b) squared, in \`STEPS\` steps to \`LAST\`; nearer to the disc none comes from there.
 * \`DEEP\`: the same of a plane any way behind: what is seen \`b\` off stands M (R + depth)^2 / (R b) nearer to the middle, divided by this (1 far from any hole; 0: no light comes from there). Rows by depth / (depth + \`HALF\`), in a row by 1 / b to \`EDGE\`.
 */
export const LIGHT = { m4: ${(4 * M).toPrecision(12)}, MOST: ${MOST}, NEARS: ${NEARS}, TURNS: ${TURNS}, STEPS: ${FAST}, LAST: ${most}, DEEPS: ${DEEPS}, ACROSS: ${ACROSS}, HALF: ${HALF}, EDGE: ${EDGE} };
const { TURNS } = LIGHT;
const DIRECT = Float64Array.from([
${list(way, 1e4)}
], (v) => v / 10000);
const OTHER = Float64Array.from([
${list(other, 1e4)}
], (v) => v / 10000);
const BEHIND = Float64Array.from([
${list(behind, 1e4)}
], (v) => v / 10000);
const DEEP = Float64Array.from([
${list(deep, 1e4, ACROSS + 1)}
], (v) => v / 10000);

/** (For the kernel that does the same sums: \`one-hole-fast.ts\`.) */
export const WAYS_OF_LIGHT = { direct: DIRECT, other: OTHER, behind: BEHIND };

/** The number at \`t\` and 1 / \`R\` in one of the two tables, evenly between its four neighbours. */
function at(table: Float64Array, t: number, u: number): number {
  const x = Math.min(TURNS - 1e-9, Math.max(0, t * TURNS));
  const y = Math.min(LIGHT.NEARS - 1e-9, Math.max(0, (u / LIGHT.MOST) * LIGHT.NEARS));
  const [k, n] = [Math.floor(x), Math.floor(y)];
  const [a, b] = [x - k, y - n];
  const i = n * (TURNS + 1) + k;
  return (table[i] * (1 - a) + table[i + 1] * a) * (1 - b) + (table[i + TURNS + 1] * (1 - a) + table[i + TURNS + 2] * a) * b;
}
/** What is added to a thing's way off the middle: b (b - beta), for one \`R\` from the hole. */
export const bendOf = (t: number, R: number): number => LIGHT.m4 * R * t * t * at(DIRECT, t, 1 / R);
/** How far off the middle it is seen the second time, on the other side. */
export const otherOf = (t: number, R: number): number => 1 + at(OTHER, t, 1 / R);
/** How many times as far off as the cell itself its light comes from, in the plane behind (under 0: from the other side); for q over \`LIGHT.LAST\`: from nowhere. */
export function behindOf(q: number): number {
  const x = Math.min(LIGHT.STEPS - 1e-9, (q / LIGHT.LAST) * LIGHT.STEPS);
  const k = Math.floor(x);
  return 1 - q * (BEHIND[k] + (BEHIND[k + 1] - BEHIND[k]) * (x - k));
}
/** How far off the middle a thing \`depth\` behind the hole stands that is seen \`b\` off (under 0: on the other side); -Infinity: nothing is seen there. */
export function fromOf(b: number, depth: number): number {
  const x = ((1 / b) * LIGHT.ACROSS) / LIGHT.EDGE;
  if (!(x < LIGHT.ACROSS)) return -Infinity;
  const y = Math.min(LIGHT.DEEPS - 1e-9, (depth / (depth + LIGHT.HALF)) * LIGHT.DEEPS);
  const [k, n] = [Math.floor(x), Math.floor(y)];
  const [a, c] = [x - k, y - n];
  const i = n * (LIGHT.ACROSS + 1) + k;
  const less = (DEEP[i] * (1 - a) + DEEP[i + 1] * a) * (1 - c) + (DEEP[i + LIGHT.ACROSS + 1] * (1 - a) + DEEP[i + LIGHT.ACROSS + 2] * a) * c;
  if (!(less > 0.02)) return -Infinity;
  const R = Math.sqrt(b * b + depth * depth);
  return b - ((LIGHT.m4 / 4) * (R + depth) * (R + depth)) / (R * b * less);
}
`);
console.log('deep, a row each:');
for (let n = 0; n <= DEEPS; n += 1) console.log(' ', deep.slice(n * (ACROSS + 1), (n + 1) * (ACROSS + 1)).filter((v, k) => k % 3 === 0).map((v) => v.toFixed(3)).join(' '));
console.log('plane', D.toFixed(3), 'last q', most, 'nearest b', end.toFixed(3), 'behind', behind.map((v) => v.toFixed(2)).join(' '));
console.log('direct, by t, at 1/R', (MOST / NEARS * 6).toFixed(2), way.slice(6 * (TURNS + 1), 7 * (TURNS + 1)).map((v) => v.toFixed(2)).join(' '));
console.log('other', other.slice(6 * (TURNS + 1), 7 * (TURNS + 1)).map((v) => v.toFixed(3)).join(' '));
