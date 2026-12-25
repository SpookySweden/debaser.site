// Where this lane looks from. TOWN and FIRST: the stands of docs/lanes/great-shadow/FEEDBACK.md (stand 1, the last hour; stand 5, a first hour; MORNING: the mist's), on their own world: ROUND_WORLD=temperate:8, which check and look set by themselves. The things in hand are
// still those of the one prepared landing, somewhere else on the ball. `sun`, `look`: degrees from north by east.
const S = require('../ground-shadows/stage.cjs'), W = require('../round-ground/world.cjs'), F = require('../round-ground/fall.cjs'), { hour, behind, frameAt } = require('../round-ground/hour.cjs'), { C, q } = S, D = Math.PI / 180, R = 6371000;
const TOWN = { world: 'temperate:8', at: [-0.8617846, -0.2550511, 0.4384932], height: 2031, up: 160, look: 135, pitch: -8, sun: 290, high: 8 }, MORNING = { world: 'temperate:8', at: [-0.8615809, -0.2556232, 0.4385604], height: 1931, up: 160, look: 150, pitch: -8, sun: 90, high: 9 }, FIRST = { ...TOWN, at: [-0.8617206, -0.2546412, 0.4388569], height: 2436, up: 25, look: 305, sun: 100 };
/** `az`: the way one looks, degrees from north by east. */
const eyeAt = (at, height, up, az, pitch, w = 600, h = 323, wide = 74) => C.eyeAt(at, height, up, (90 - az) * D, pitch * D, wide, w, h, 0);
const there = (at, east, north) => { const G = frameAt(at), p = [0, 1, 2].map((c) => at[c] + (east * G[0][c] + north * G[1][c]) / R), l = Math.hypot(...p); return p.map((v) => v / l); };
const heat = 0.4, light = (at, az, high, look) => hour(at, { az, high, heat, thick: 0.8, yaw: (90 - look) * D, overhead: !process.argv.includes('--old-sky') });
/** The board's view 7: the landing's valley from 160 m, as `fall.cjs` has it; and the same way up, for 3 and 15 km. */
const fallen = (up) => F.eyeAt(C, q, up);
/** A stand's own eye and light; `up`, `high`: another height, another sun. */
const eyeOn = (t, up = t.up, pitch = t.pitch) => eyeAt(unit(t.at), t.height, up, t.look, pitch), lightOn = (t, high = t.high, az = t.sun) => light(unit(t.at), az, high, t.look), unit = (v) => { const l = Math.hypot(...v); return v.map((c) => c / l); };
module.exports = { FIRST, MORNING, eyeOn, lightOn, unit, S, W, C, q, D, R, TOWN, eyeAt, there, light, fallen, hour, behind, frameAt, more: [require('node:path').join(__dirname, 'page.js')] };
