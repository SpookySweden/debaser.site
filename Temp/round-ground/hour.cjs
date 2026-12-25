// The light and the sky of an hour at a place: the site's own sky (sky.cjs, ONE INK's copy), as numbers for the drawer (round/look.ts) and as the picture that lies behind the land.
const path = require('node:path'), makeSky = require('./sky.cjs'), { makeLoader, TERRAIN } = require('../terrain-bake2/loader.cjs'), LOAD = makeLoader(), K = LOAD(path.join(TERRAIN, 'round', 'look.ts')), SHELL = LOAD(path.join(TERRAIN, 'round', 'shell.ts'));
const D = Math.PI / 180, wayOf = (az, high) => [Math.sin(az * D) * Math.cos(high * D), Math.cos(az * D) * Math.cos(high * D), Math.sin(high * D)], clamp = (v) => Math.min(1, Math.max(0, v)), lerp = (a, b, t) => a + (b - a) * t;
const frameAt = (q) => { const l = Math.hypot(q[0], q[2]), e = [q[2] / l, 0, -q[0] / l]; return [e, [q[1] * e[2], q[2] * e[0] - q[0] * e[2], -q[1] * e[0]], q]; };
const light = (sun, heat, thick) => { const s = makeSky(sun, { right: [0, -1, 0], down: [0, 0, -1], ahead: [1, 0, 0], half: 0.4 }, heat, Math.max(0.02, thick)), day = clamp(sun[2] / 0.35), ink = [0, 8, 16].map((b) => lerp((s.top >>> b) & 255, (s.low >>> b) & 255, 0.5) / 255), top = Math.max(...ink); return { s, light: { sun: 0.9 * s.sunK, sky: lerp(0.44, 0.45, day) * (thick > 0 ? 1 : 0.35), sunInk: thick > 0 ? s.sunInk : [1, 1, 1], skyInk: ink.map((v) => lerp(1, v / top, 0.55)) } }; };
/** `az`: the sun's way, degrees from north by east; `high` over the ground at `q`. `yaw` (from east by north): which way one looks. */
function hour(q, { az = 215, high = 34, heat = 0.4, thick = 0.8, yaw = 0 } = {}) {
  const local = wayOf(az, high), [e, n, u] = frameAt(q), sun = [0, 1, 2].map((c) => local[0] * e[c] + local[1] * n[c] + local[2] * u[c]), now = light(local, heat, thick), noon = light(wayOf(215, 34), heat, thick).light;
  const low = (w) => { const o = [0, 0, 0]; for (let m = 0; m < 16; m += 1) { const px = now.s.at(Math.cos(w) * 0.9995, Math.sin(w) * 0.9995, 0.03, (m + 0.5) / 16); for (let c = 0; c < 3; c += 1) o[c] += ((px >>> (c * 8)) & 255) / 255 / 16; } return o; }, round = [0, 0, 0]; for (let k = 0; k < 24; k += 1) low((k / 24) * 2 * Math.PI).forEach((v, c) => { round[c] += v / 24; });
  const none = [0, 0, 0]; // (No air: no sky to veil anything with, nor for water to mirror.)
  return { look: K.lookOf({ heat, sun, light: now.light, noon, there: thick > 0 ? low(yaw) : none, round: thick > 0 ? round : none, air: { thick } }), local, heat, thick };
}
/** The sky behind the land for an eye (round.ts eyeAt), as cells, bottom row last. The air is a shell (round/shell.ts): a line on the rim from outside, a band that grows, and last the black overhead goes; stars stand where there is little of it. */
const STARS = (() => { let seed = 77; const next = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }; return Array.from({ length: 1500 }, () => { const z = next() * 2 - 1, a = next() * 6.2831853, m = Math.sqrt(1 - z * z); return [m * Math.cos(a), m * Math.sin(a), z, 0.25 + 0.75 * next() ** 3]; }); })();
function behind(eye, q, H) {
  const [e, n, u] = frameAt(q), into = (v) => [v[0] * e[0] + v[1] * e[1] + v[2] * e[2], v[0] * n[0] + v[1] * n[1] + v[2] * n[2], v[0] * u[0] + v[1] * u[1] + v[2] * u[2]], right = into(eye.right), down = into(eye.down), ahead = into(eye.ahead), half = (eye.h / 2) * eye.cell, s = makeSky(H.local, { right, down, ahead, half }, H.heat, Math.max(0.02, H.thick)), px = new Uint8ClampedArray(eye.w * eye.h * 4), re = Math.hypot(...eye.at), up = (re - 6371000) / 1000, dip = Math.acos(Math.min(1, 6371000 / re)), eyeUp = eye.at.map((v) => v / re);
  const N = 2048, lowest = -dip - 15 * eye.cell, table = Array.from({ length: N + 1 }, (_, k) => SHELL.skyFor(up * 1000, lowest + (Math.PI / 2 - lowest) * (k / N) ** 2)), empty = new Float32Array(eye.w * eye.h).fill(1);
  for (let y = 0; y < eye.h; y += 1) for (let x = 0; x < eye.w; x += 1) {
    const a = (x + 0.5 - eye.w / 2) * eye.cell, b = (y + 0.5 - eye.h / 2) * eye.cell, d = [0, 1, 2].map((c) => eye.ahead[c] + a * eye.right[c] + b * eye.down[c]), l = Math.hypot(...d), v = d.map((c) => c / l), rise = Math.asin(Math.max(-1, Math.min(1, v[0] * eyeUp[0] + v[1] * eyeUp[1] + v[2] * eyeUp[2]))), w = into(v), k = (y * eye.w + x) * 4; px[k + 3] = 255;
    if (rise + dip < -14 * eye.cell) { empty[k / 4] = 0; continue; } // (The ball itself lies there.)
    if (!(H.thick > 0)) continue; const { z, left } = table[Math.round(Math.sqrt(Math.max(0, (rise - lowest) / (Math.PI / 2 - lowest))) * N)], f = Math.hypot(w[0], w[1]) || 1, m = Math.sqrt(1 - z * z), c = s.at((w[0] / f) * m, (w[1] / f) * m, z, s.screenBayer(x, y), NaN, NaN);
    for (let q2 = 0; q2 < 3; q2 += 1) px[k + q2] = ((c >>> (q2 * 8)) & 255) * left; empty[k / 4] = Math.max(0, 1 - left * 1.6);
  }
  for (const [sx, sy, sz, bright] of STARS) { const v = [sx, sy, sz], z = v[0] * eye.ahead[0] + v[1] * eye.ahead[1] + v[2] * eye.ahead[2]; if (z <= 0) continue; const x = Math.floor((v[0] * eye.right[0] + v[1] * eye.right[1] + v[2] * eye.right[2]) / z / eye.cell + eye.w / 2), y = Math.floor((v[0] * eye.down[0] + v[1] * eye.down[1] + v[2] * eye.down[2]) / z / eye.cell + eye.h / 2); if (x < 0 || y < 0 || x >= eye.w || y >= eye.h) continue; const k = y * eye.w + x, much = 255 * bright * empty[k]; for (let c = 0; c < 3; c += 1) px[k * 4 + c] = Math.max(px[k * 4 + c], much); }
  return px;
}
module.exports = { hour, behind, wayOf, frameAt };
