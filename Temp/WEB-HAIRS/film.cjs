/* The way in, 25 seconds: frames into a folder, dealt among so many hands. node Temp/WEB-HAIRS/film.cjs <folder> [--hand 0 --hands 4] [--fps 20] [--only 100,110] [--which 1] [--w 480]; then film.sh */
'use strict';
const K = require('./kit.cjs'), { Z, opt } = K, { chain, look } = require('./chain.cjs'), fs = require('node:fs'), out = process.argv[2], hand = Number(opt('hand', 0)), hands = Number(opt('hands', 1)), fps = Number(opt('fps', 20)), w = Number(opt('w', 480)); fs.mkdirSync(out, { recursive: true });
const { whole, runs, place } = chain({ which: Number(opt('which', 1)), budget: Number(opt('budget', 1.8e6)) }), room = Z.newRoom(), all = [whole, ...runs], ease = (t) => { const v = Math.max(0, Math.min(1, t)); return v * v * (3 - 2 * v); }, along = (t, a, b) => ease((t - a) / (b - a));
/** How deep (1 to 5) and how far turned at a second. */
const at = (t) => ({ deep: 1 + 3 * along(t, 1, 12.5) + 1 * along(t, 18.5, 24.2), turn: 75 * along(t, 12, 19.5) * Math.PI / 180, tip: 14 * along(t, 13, 20) * Math.PI / 180 });
/** A finer run comes in from a third of the way to its own depth on, and has taken over a little before it. */
const comes = (deep, k) => ease((deep - (k - 0.8)) / 0.6);
const frames = opt('only', '') ? opt('only', '').split(',').map(Number) : Array.from({ length: 25 * fps }, (_, i) => i).filter((i) => i % hands === hand);
for (const f of frames) {
  const file = `${out}/${String(f).padStart(4, '0')}.png`; if (fs.existsSync(file) && !opt('only', '')) continue; const { deep, turn, tip } = at(f / fps), list = [];
  for (let k = 1; k <= 5; k += 1) { const there = k === 5 ? 0 : comes(deep, k + 1), much = (k === 1 ? 1 : comes(deep, k)) * (1 - ease((deep - k - 1.1) / 0.7)); if (much > 0) list.push({ run: all[k - 1], much, finer: k < 5 ? all[k] : null, there, bright: look(deep, all[k - 1]).bright, many: k === 1 ? 1 : 3 }); }
  // (A coarse run's dots are heavy: were each to have all its galaxies, they would lie there in crowds.)
  for (const l of list) l.bright = Math.min(0.006 * l.run.count > 9000 ? 9000 / l.run.count / l.many : 0.006, l.bright * 4 / l.many) * (l.run === whole ? 0 : 1);
  const p = K.paint(room, list, file, { ...look(deep, runs[0]), wide: 4 ** (1 - deep), place, turn, tip, w, by: Number(opt('by', 3)), many: 3 }); if (opt('only', '')) console.log(`${f}: ${deep.toFixed(2)} ${list.map((l) => `${all.indexOf(l.run) + 1} ${l.much.toFixed(2)}/${l.there.toFixed(2)}`).join('  ')}, half ${p.half.toFixed(2)}`);
}
