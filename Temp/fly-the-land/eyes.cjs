// The page's own eyes on the way down to the prepared landing: its camera (terrain/camera.ts) over the ground, looking as it looks at each height. For the list of squares that go into the files.
const path = require('node:path'), F = require('../round-ground/fall.cjs'), { makeLoader, TERRAIN } = require('../terrain-bake2/loader.cjs'); const CAM = makeLoader()(path.join(TERRAIN, 'camera.ts')), R = 6371000;
/** `turn`: radians to the left of the landing's own way; `aside`: metres walked that way. The page's screen is 16 by 9, its focal length 0.55 of the width. */
function eyeAt(C, q, up, turn = 0, aside = 0, w = 640, h = 360) {
  const l = Math.hypot(q.at[0], q.at[2]), e = [q.at[2] / l, 0, -q.at[0] / l], o = [q.at[1] * e[2], q.at[2] * e[0] - q.at[0] * e[2], -q.at[1] * e[0]], a = q.yaw + turn, t = e.map((v, k) => v * Math.cos(a) + o[k] * Math.sin(a)), g0 = q.at.map((v, k) => v + (t[k] * aside) / R), n = Math.hypot(...g0), g = g0.map((v) => v / n);
  const c = CAM.makeCamera(...g, ...t, 1 + up / R, 1e-9); c.fovHalf = Math.atan(h / 2 / (0.55 * w)); const b = CAM.cameraBasis(c, {}), rest = require('../round-ground/world.cjs').restOf(g, up) ?? 0, tall = C.COUNTRY_ON ? C.standAt(up) : C.tallAt(up), r = R + rest + (Math.max(0, q.height) - rest) * tall + up;
  return { at: g.map((v) => v * r), right: [b.rx, b.ry, b.rz], down: [b.dx, b.dy, b.dz], ahead: [b.fx, b.fy, b.fz], cell: Math.tan(c.fovHalf) / (h / 2), w, h, tall, rest, up };
}
/** Straight down in 60 pictures; from low down all round too; and some steps to either side. */
function all(C, q) {
  const list = Array.from({ length: 60 }, (_, k) => eyeAt(C, q, F.heightAt(k / 59)));
  for (const up of [400000, 60000, 12000, 3000, 600, 120, 20, 1.7]) for (let k = 1; k < 8; k += 1) list.push(eyeAt(C, q, up, (k * Math.PI) / 4));
  for (let k = 0; k < 8; k += 1) for (const far of [150]) list.push(eyeAt(C, q, 1.7, (k * Math.PI) / 4, far));
  return list;
}
module.exports = { eyeAt, all };
