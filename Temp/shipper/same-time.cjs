// SHIPPER, throwaway: how long a picture takes, one side a process: just come (the first picture, then the first two seconds), at rest, and rolled in by the wheel to a galaxy and its star.
//   node Temp/shipper/same-time.cjs <folder of the code> <name> [minutes of the cycle]
const path = require('node:path'), kit = require('../no-hitch/kit.cjs');
const [root, name, minutes = '60'] = process.argv.slice(2), at = 32;
const me = kit.side(path.resolve(root), { meet: true, f: at / 60, w: 600, h: 323 });
me.v.minutes = Number(minutes); me.now = Date.UTC(2026, 11, 5) + (414 + at / 60) * Number(minutes) * 60_000;
const say = (what, list) => { const s = [...list].sort((a, b) => a - b), q = (p) => s[Math.min(s.length - 1, Math.floor(s.length * p))].toFixed(2); return `${what} ${q(0.5)} ${q(0.95)} over35 ${list.filter((ms) => ms > 35).length} most ${q(1)}`; };
const first = me.picture(), take = (n, each = () => {}) => Array.from({ length: n }, (_, k) => { each(k); return me.picture(); });
const come = take(120); take(300);
const rest = take(900);
me.point(me.env.w / 2, me.env.h / 2);
const roll = take(420, (k) => { if (k % 7 === 0) me.act('wheel-in'); });
const out = take(420, (k) => { if (k % 6 === 0) me.act('wheel-out'); });
console.log(`TIME ${name} ${minutes}min first ${first.toFixed(0)} | ${say('come', come)} | ${say('rest', rest)} | ${say('in', roll)} | ${say('out', out)}`);
