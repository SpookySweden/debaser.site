/*
 * SAME FOR ALL, what it costs: the map at rest, the code of a commit beside the code here, picture by picture in turns (so whatever else the machine does falls on both).
 *   node Temp/same-for-all/cost.cjs --old <commit> [--at 32] [--pictures 1200] [--minutes 60]      about a minute; the engine's own time in node
 * The first picture is told apart: there everything is made that a page needs to open.
 */
const kit = require('../no-hitch/kit.cjs');
const path = require('node:path');
const arg = (n, or) => (process.argv.includes(n) ? process.argv[process.argv.indexOf(n) + 1] : or);
const [at, many] = [Number(arg('--at', 32)), Number(arg('--pictures', 1200))];
const sides = [arg('--old'), path.join(__dirname, '..', '..')].map((root) => kit.side(root, { meet: true, f: at / 60, w: 600, h: 323 }));
// (The kit's cycle is ten minutes long, the shortest there is, where the work for each moment of the web comes six times as often as in the hour a page has unless told.)
const minutes = Number(arg('--minutes', 60));
for (const me of sides) { me.v.minutes = minutes; me.now = Date.UTC(2026, 11, 5) + (414 + at / 60) * minutes * 60_000; }
const cpu = () => { const { user, system } = process.cpuUsage(); return (user + system) / 1000; };
const work = [0, 0];
const first = sides.map((me) => me.picture());
const times = [[], []];
for (let k = 0; k < many + 200; k += 1) {
  // (Whose turn is first goes round, too.)
  for (const n of k % 2 === 0 ? [0, 1] : [1, 0]) {
    const from = cpu();
    const ms = sides[n].picture();
    if (k >= 200) [times[n][times[n].length], work[n]] = [ms, work[n] + cpu() - from];
  }
}
const say = (list) => { const s = [...list].sort((a, b) => a - b); const q = (p) => s[Math.min(s.length - 1, Math.floor(s.length * p))].toFixed(2); return `middle ${q(0.5)}  mean ${(s.reduce((a, b) => a + b, 0) / s.length).toFixed(2)}  95th ${q(0.95)}  99th ${q(0.99)}  worst ${q(1)}`; };
console.log(`${at}:00  first picture ${first.map((x) => x.toFixed(0)).join(' / ')} ms`);
console.log(`  the processor's own time a picture, mean: ${work.map((x) => (x / many).toFixed(2)).join(' before, ')} now (cycle of ${minutes} minutes)`);
console.log(`  before  ${say(times[0])}\n  now     ${say(times[1])}`);
