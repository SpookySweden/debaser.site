// The light and the sky of an hour at a place: the site's own sky (sky.cjs, ONE INK's copy), as numbers for the drawer (round/look.ts) and as the picture that lies behind the land.
const path = require('node:path'), makeSky = require('./sky.cjs'), { makeLoader, TERRAIN } = require('../terrain-bake2/loader.cjs'), K = makeLoader()(path.join(TERRAIN, 'round', 'look.ts'));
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
/** The sky behind the land for an eye (round.ts eyeAt), as cells, bottom row last. High up it thins to black with a rim of air along the ball. */
function behind(eye, q, H) {
  const [e, n, u] = frameAt(q), into = (v) => [v[0] * e[0] + v[1] * e[1] + v[2] * e[2], v[0] * n[0] + v[1] * n[1] + v[2] * n[2], v[0] * u[0] + v[1] * u[1] + v[2] * u[2]], right = into(eye.right), down = into(eye.down), ahead = into(eye.ahead), half = (eye.h / 2) * eye.cell, s = makeSky(H.local, { right, down, ahead, half }, H.heat, Math.max(0.02, H.thick)), px = new Uint8ClampedArray(eye.w * eye.h * 4), re = Math.hypot(...eye.at), up = (re - 6371000) / 1000, dip = Math.acos(Math.min(1, 6371000 / re)), eyeUp = eye.at.map((v) => v / re);
  const fade = H.thick > 0 ? Math.exp(-Math.max(0, up - 6) / 14) : 0;
  for (let y = 0; y < eye.h; y += 1) for (let x = 0; x < eye.w; x += 1) {
    const a = (x + 0.5 - eye.w / 2) * eye.cell, b = (y + 0.5 - eye.h / 2) * eye.cell, d = [0, 1, 2].map((c) => eye.ahead[c] + a * eye.right[c] + b * eye.down[c]), l = Math.hypot(...d), v = d.map((c) => c / l), t = Math.asin(Math.max(-1, Math.min(1, v[0] * eyeUp[0] + v[1] * eyeUp[1] + v[2] * eyeUp[2]))) + dip, w = into(v), k = (y * eye.w + x) * 4;
    if (t < -3 * eye.cell) { px[k + 3] = 255; continue; } // (The ball itself lies there.)
    const z = Math.max(0, Math.sin(Math.max(0, t))), f = Math.hypot(w[0], w[1]) || 1, m = Math.sqrt(1 - z * z), c = s.at((w[0] / f) * m, (w[1] / f) * m, z, s.screenBayer(x, y), NaN, NaN), e2 = t - dip, tang = (re * Math.cos(Math.min(0, e2))) / 6371000 - 1, rim = H.thick > 0 && fade < 1 ? Math.exp(-Math.max(0, tang * 6371) / 12) * (1 - fade) : 0;
    for (let q2 = 0; q2 < 3; q2 += 1) px[k + q2] = ((c >>> (q2 * 8)) & 255) * fade + (H.look.round[q2] * 255 * 0.9) * Math.min(1, rim); px[k + 3] = 255;
  }
  return px;
}
module.exports = { hour, behind, wayOf, frameAt };
