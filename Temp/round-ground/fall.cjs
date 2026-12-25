// The fall: from 2.4 radii off the world's middle to a river's bank, twenty seconds. `eyes(C, q, n)`: the eye at each of n even moments.
const D = Math.PI / 180, SECONDS = 20;
/** By the height's logarithm: how far down one looks. Between them a smooth line that never turns back. */
const LOOK = [[0.23, -5], [1.2, -9], [2.2, -20], [3.6, -33], [4.6, -48], [5.6, -58], [6.95, -80]];
const bend = (P, x) => { const n = P.length; if (x <= P[0][0]) return P[0][1]; if (x >= P[n - 1][0]) return P[n - 1][1]; const s = P.slice(1).map((p, k) => (p[1] - P[k][1]) / (p[0] - P[k][0])), m = P.map((_, k) => k === 0 ? s[0] : k === n - 1 ? s[n - 2] : s[k - 1] * s[k] <= 0 ? 0 : (2 * s[k - 1] * s[k]) / (s[k - 1] + s[k])); let k = 0; while (x > P[k + 1][0]) k += 1; const w = P[k + 1][0] - P[k][0], t = (x - P[k][0]) / w, a = t * t; return (1 + 2 * t) * (1 - t) ** 2 * P[k][1] + t * (1 - t) ** 2 * w * m[k] + a * (3 - 2 * t) * P[k + 1][1] + a * (t - 1) * w * m[k + 1]; };
const smooth = (t) => { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t); };
/** The height at a share of the way: even in its logarithm, begun and ended softly. */
const TOP = Math.log10(1.4 * 6371000), LOW = Math.log10(1.7);
const heightAt = (t) => { const e = 0.09, v = t < e ? (t * t) / (2 * e) : t > 1 - e ? 1 - e - ((1 - t) * (1 - t)) / (2 * e) : t - e / 2; return 10 ** (TOP + (LOW - TOP) * (v / (1 - e))); };
const eyeAt = (C, q, up, w = 600, h = 323) => { const x = Math.log10(up), pitch = bend(LOOK, x) * D, back = smooth((x - 2) / 1.6); return C.eyeAt(q.at, q.height, up, q.yaw, pitch, 74, w, h, (back * up) / Math.tan(-pitch)); };
const eyes = (C, q, n, from = 0, to = 1) => Array.from({ length: n }, (_, k) => eyeAt(C, q, heightAt(from + ((to - from) * k) / Math.max(1, n - 1))));
module.exports = { eyes, eyeAt, heightAt, SECONDS };
if (require.main === module) (async () => { const W = require('./world.cjs'), { need } = require('./need.cjs'), C = W.code(), q = W.river(), t = Date.now(), all = await need(C, eyes(C, q, 90), { say: console.log }); const by = {}; for (const n of all) by[n[0]] = (by[n[0]] ?? 0) + 1; console.log(all.length, 'squares', JSON.stringify(by), Date.now() - t, 'ms'); W.rest(); })();
