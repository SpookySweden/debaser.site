// THE COUNTRY's eyes: two worlds, the fall's own and one with canyons (the place the bench drew its first picture from). ROUND_WORLD says which: temperate:3 or temperate:2.
const D = Math.PI / 180, fs = require('node:fs'), path = require('node:path'), W = require('../round-ground/world.cjs');
const SPOTS = { 'temperate:3': { key: 'fall', at: [-0.5178650759145166, -0.4261627081493106, -0.7417554242005227], height: 677.7251330841625, yaw: -2.0031972255323915, sun: { az: 330, high: 10 } }, 'temperate:2': { key: 'canyon', at: [-0.8800565373643425, -0.3509964617641739, 0.3198467990637306], yaw: 236 * D, sun: { az: 278, high: 11 } } };
/** The place, its height read once from VALE and kept. */
function spot() { const s = SPOTS[W.WORLD]; if (!s) throw new Error(`no place on ${W.WORLD}`); if (s.height === undefined) { const f = path.join(W.KEPT, 'country-height.json'); if (!fs.existsSync(f)) fs.writeFileSync(f, String(W.drawnAt(W.code(), s.at, 4))); s.height = Math.max(0, +fs.readFileSync(f, 'utf8')); } return s; }
/** ...or the fall's own way of looking (`fall: true`: as the board has its views): how far down goes by the height. */
/** An eye. up: metres over the ground there; turn: degrees left of the place's way; pitch, wide: degrees; back: metres it stands back. */
function eyeOf(C, { up = 5200, turn = 0, pitch = -10, wide = 60, back = 0, w = 600, h = 323, fall = false } = {}) { const s = spot(); if (fall) return require('../round-ground/fall.cjs').eyeAt(C, s, up, w, h); return C.eyeAt(s.at, s.height, up, s.yaw + turn * D, pitch * D, wide, w, h, back, W.restOf(s.at, up)); }
module.exports = { spot, eyeOf, SPOTS };
