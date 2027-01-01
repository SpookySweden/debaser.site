// WHERE ONE STANDS: the land board's own landing (never moved), so every still can be laid beside its rows; and a place over the wood.
const D = Math.PI / 180, LANDING = { at: [-0.5178650759145166, -0.4261627081493106, -0.7417554242005227], height: 677.7251330841625, yaw: -2.0031972255323915 };
const HOUR = { az: 330, high: 38 }, LOW = { az: 330, high: 14 };
/** A place so many metres along a way (radians from east by north) from another. */
const way = (p, yaw) => { const l = Math.hypot(p[0], p[2]), e = [p[2] / l, 0, -p[0] / l], n = [p[1] * e[2], p[2] * e[0] - p[0] * e[2], -p[1] * e[0]]; return (m) => { const v = p.map((c, k) => c + (m * (Math.cos(yaw) * e[k] + Math.sin(yaw) * n[k])) / 6371000), g = Math.hypot(...v); return v.map((c) => c / g); }; };
/** The square of a level a place lies in. */
const nameAt = (C, v, l = 8) => { let f = 0, top = -1; C.FACES.forEach((F, k) => { const d = C.dot(v, F.slice(0, 3)); if (d > top) { top = d; f = k; } }); const F = C.FACES[f], t = 4 ** l; return `${l}/${f}/${Math.floor(((C.dot(v, F.slice(3, 6)) / top + 1) / 2) * t)}/${Math.floor(((C.dot(v, F.slice(6, 9)) / top + 1) / 2) * t)}`; };
/** An eye. up: metres over the ground at the landing; turn: degrees left of the fall's way; pitch: degrees, the fall's own if not told; at: another place, its ground `height`. */
function eyeOf(C, { up, turn = 0, pitch, at = LANDING.at, height = LANDING.height, wide = 74, back, w = 600, h = 323 }) { const F = require('../round-ground/fall.cjs'), W = require('../round-ground/world.cjs'); if (pitch === undefined && turn === 0) return F.eyeAt(C, { at, height, yaw: LANDING.yaw }, up, w, h); return C.eyeAt(at, height, up, LANDING.yaw + turn * D, (pitch ?? -16) * D, wide, w, h, back ?? 0, W.restOf(at, up)); }
/** Squares of level 8: all within `near` metres of the landing, and ahead of the fall's eyes as far as `far`; the nearest first. */
function squares(C, near = 1000, far = 2400, turn = 0) { const out = new Set(); for (let d = 0; d <= far; d += 60) for (let a = d <= near ? -180 : turn - 44; a < (d <= near ? 180 : turn + 44); a += d === 0 ? 400 : (60 / d) * 57) out.add(nameAt(C, way(LANDING.at, LANDING.yaw + a * D)(d))); return [...out]; }
module.exports = { LANDING, HOUR, LOW, way, nameAt, eyeOf, squares };
