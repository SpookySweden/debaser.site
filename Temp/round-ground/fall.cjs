// The fall: from 2.4 radii off the world's middle to a river's bank, twenty seconds. `eyes(C, q, n)`: the eye at each of n even moments.
const D = Math.PI / 180, SECONDS = 20;
/** By the height's logarithm: how far down one looks. Between them a smooth line that never turns back. */
const LOOK = [[0.23, -5], [1.2, -9], [2.2, -16], [3.6, -21], [5, -24], [5.6, -33], [6.18, -49], [6.95, -80]]; // (From 1,500 km down the ball's rim stays in the picture, and some eight degrees of the air over it.)
const bend = (P, x) => { const n = P.length; if (x <= P[0][0]) return P[0][1]; if (x >= P[n - 1][0]) return P[n - 1][1]; const s = P.slice(1).map((p, k) => (p[1] - P[k][1]) / (p[0] - P[k][0])), m = P.map((_, k) => k === 0 ? s[0] : k === n - 1 ? s[n - 2] : s[k - 1] * s[k] <= 0 ? 0 : (2 * s[k - 1] * s[k]) / (s[k - 1] + s[k])); let k = 0; while (x > P[k + 1][0]) k += 1; const w = P[k + 1][0] - P[k][0], t = (x - P[k][0]) / w, a = t * t; return (1 + 2 * t) * (1 - t) ** 2 * P[k][1] + t * (1 - t) ** 2 * w * m[k] + a * (3 - 2 * t) * P[k + 1][1] + a * (t - 1) * w * m[k + 1]; };
const smooth = (t) => { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t); };
/** The height at a share of the way: even in its logarithm, begun and ended softly. */
const TOP = Math.log10(1.4 * 6371000), LOW = Math.log10(1.7);
const heightAt = (t) => { const e = 0.09, v = t < e ? (t * t) / (2 * e) : t > 1 - e ? 1 - e - ((1 - t) * (1 - t)) / (2 * e) : t - e / 2; return 10 ** (TOP + (LOW - TOP) * (v / (1 - e))); };
const eyeAt = (C, q, up, w = 600, h = 323) => { const x = Math.log10(up), pitch = bend(LOOK, x) * D, back = smooth((x - 2) / 1.6); return C.eyeAt(q.at, q.height, up, q.yaw, pitch, 74, w, h, (back * up) / Math.tan(-pitch), require('./world.cjs').restOf(q.at, up)); };
const eyes = (C, q, n, from = 0, to = 1) => Array.from({ length: n }, (_, k) => eyeAt(C, q, heightAt(from + ((to - from) * k) / Math.max(1, n - 1))));
/** ON FOOT along the river from where one landed: n even moments of ten seconds, at a stroll; the head goes with the ground and a little with the steps, and turns slowly from the water to the valley and back. */
function walk(C, W, q, n, from = 0, to = 1) {
  const R = 6371000, l = Math.hypot(q.at[0], q.at[2]), e = [q.at[2] / l, 0, -q.at[0] / l], o = [q.at[1] * e[2], q.at[2] * e[0] - q.at[0] * e[2], -q.at[1] * e[0]], away = q.at.map((v, k) => v - q.river[k]), s = C.dot(away, e) * -Math.sin(q.yaw) + C.dot(away, o) * Math.cos(q.yaw) > 0 ? 1 : -1, way = q.yaw + s * 0.3;
  const at = (m) => { const v = q.at.map((c, k) => c + (m * (Math.cos(way) * e[k] + Math.sin(way) * o[k])) / R), g = Math.hypot(...v); return v.map((c) => c / g); }, high = (m) => { let h = 0; for (let k = -4; k <= 4; k += 1) h += W.drawnAt(C, at(m + k * 0.2)); return h / 9; };
  return Array.from({ length: n }, (_, k) => { const t = (from + ((to - from) * k) / Math.max(1, n - 1)) * 10, m = 1.35 * (t < 1 ? (t * t) / 2 : t - 0.5), step = m / 0.72; return C.eyeAt(at(m), high(m), 1.68 + 0.018 * Math.cos(step * Math.PI * 2) * Math.min(1, t), q.yaw - s * 0.22 * Math.sin((t / 10) * Math.PI) + 0.006 * Math.sin(step * Math.PI), (-5 - 5 * Math.sin((t / 10) * Math.PI)) * D, 74, 600, 323, 0, W.restOf(q.at, 1.7)); });
}
module.exports = { eyes, eyeAt, heightAt, walk, SECONDS };
if (require.main === module) (async () => { const W = require('./world.cjs'), { need } = require('./need.cjs'), C = W.code(), q = W.river(), t = Date.now(), all = await need(C, eyes(C, q, 90), { say: console.log }); const by = {}; for (const n of all) by[n[0]] = (by[n[0]] ?? 0) + 1; console.log(all.length, 'squares', JSON.stringify(by), Date.now() - t, 'ms'); W.rest(); })();
