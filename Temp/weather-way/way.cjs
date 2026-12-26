// THE FALL THROUGH THE WEATHER: straight down over the landing from 40 km to 500 m in 12 seconds, at an even share of the height a second. `eyes(C, q, n)`; the eye looks as the fall does (Temp/round-ground/fall.cjs), but stands over one place.
const F = require('../round-ground/fall.cjs'), SECONDS = 12, TOP = Math.log10(40000), LOW = Math.log10(500), heightAt = (t) => { const e = 0.06, v = t < e ? (t * t) / (2 * e) : t > 1 - e ? 1 - e - ((1 - t) * (1 - t)) / (2 * e) : t - e / 2; return 10 ** (TOP + (LOW - TOP) * (v / (1 - e))); };
// (How far down it looks: from 24 degrees at the top to 14 at the foot.)
const eyeAt = (C, q, up) => { const x = (Math.log10(up) - LOW) / (TOP - LOW), pitch = -(14 + 14 * x) * Math.PI / 180, e = F.eyeAt(C, q, up); return C.eyeAt(q.at, q.height, up, q.yaw, pitch, 74, e.w, e.h, q.back ?? 6000); };
const eyes = (C, q, n, from = 0, to = 1) => Array.from({ length: n }, (_, k) => eyeAt(C, q, heightAt(from + ((to - from) * k) / Math.max(1, n - 1))));
module.exports = { eyes, eyeAt, heightAt, SECONDS };
