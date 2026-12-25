/*
 * SAME FOR ALL, what it costs: the map at rest, the code of a commit beside the code here, picture by picture in turns (so whatever else the machine does falls on both).
 *   node Temp/same-for-all/cost.cjs --old <commit> [--at 32] [--pictures 1200] [--minutes 10]      about a minute; the engine's own time in node
 * The first picture is told apart: there everything is made that a page needs to open.
 */
const kit = require('../no-hitch/kit.cjs');
const path = require('node:path');
const arg = (n, or) => (process.argv.includes(n) ? process.argv[process.argv.indexOf(n) + 1] : or);
const [at, many] = [Number(arg('--at', 32)), Number(arg('--pictures', 1200))];
const sides = [arg('--old'), path.join(__dirname, '..', '..')].map((root) => kit.side(root, { meet: true, f: at / 60, w: 600, h: 323 }));
const first = sides.map((me) => me.picture());
const times = [[], []];
for (let k = 0; k < many + 200; k += 1) {
  // (Whose turn is first goes round, too.)
  for (const n of k % 2 === 0 ? [0, 1] : [1, 0]) {
    const ms = sides[n].picture();
    if (k >= 200) times[n].push(ms);
  }
}
const say = (list) => { const s = [...list].sort((a, b) => a - b); const q = (p) => s[Math.min(s.length - 1, Math.floor(s.length * p))].toFixed(2); return `middle ${q(0.5)}  mean ${(s.reduce((a, b) => a + b, 0) / s.length).toFixed(2)}  95th ${q(0.95)}  99th ${q(0.99)}  worst ${q(1)}`; };
console.log(`${at}:00  first picture ${first.map((x) => x.toFixed(0)).join(' / ')} ms`);
console.log(`  before  ${say(times[0])}\n  now     ${say(times[1])}`);
