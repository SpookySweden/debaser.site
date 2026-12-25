/* What the benches of INTO THE ROPE share: a cycle's map at a minute, and the runs of the web about one of its galaxies, kept beside. */
'use strict';
const HK = require('../WEB-HAIRS/kit.cjs'), { lib, opt, Z, L, R, lawFor, keep } = HK, { ripples } = require('../WEB-DEPTH/kit.cjs'), Co = lib('cyclical/web-cloth.ts'), Ga = lib('cyclical/web-galaxies.ts');
const n = Number(opt('n', 480)), minute = Number(opt('minute', 27)), grow = Number(opt('grow', 1)), W = 600, H = 323;
let room = null, law = null; const roomOf = () => (room ??= Z.newRoom(1024)), lawOf = () => (law ??= lawFor(n, roomOf()));
const gs = () => Z.growths(Co.movesAt(minute, grow));
const cycle = R.makeCycle(0, n), rails = R.stateAt(cycle, minute / 60);
const whole = () => keep(['whole', n, minute, grow, 128], () => Z.wholeRun(lawOf(), gs(), 128, [128, 64, 64]));
/** One run after another about a place, down to a depth. */
function chain(place, to, key = '') { const runs = [whole()]; for (let k = 2; k <= to; k += 1) { const above = runs[runs.length - 1]; runs.push(keep([key, n, minute, grow, place, k], () => Z.nearer(lawOf(), above, place, 0.68 * L.pow(4, 1 - k), gs(), 900000, [128, 128, 128], k < to || k < 5))); } return runs; }
module.exports = { ...HK, HK, Co, Ga, n, minute, grow, W, H, cycle, rails, whole, chain, lawOf, roomOf, gs, ripples };
