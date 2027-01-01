// @serial: a stopwatch. What WORLDS costs while it is on: the same sun, the same way to one of its worlds, beside it, out again and on to another, by turns with it on, with it off, and as it is without any of this (`--main <commit>`), each ride a process of its own, at the size of a large window (600 x 323).
//   node Temp/picker/time.cjs [--pairs 2] [--main origin/main]        one line a round: for each stage the middle picture and the one in twenty, in ms        node Temp/picker/time.cjs --sum <log> ...   all of them together
'use strict';
const { spawnSync } = require('node:child_process'), fs = require('node:fs'), os = require('node:os');
const argv = process.argv.slice(2), at = (l, f) => { const s = [...l].sort((a, b) => a - b); return s[Math.min(s.length - 1, Math.floor(s.length * f))]; }, now = () => Number(process.hrtime.bigint()) / 1e6;
if (argv[0] === '--one') {
  const { open, suns, ROOT } = require('./kit.cjs'), main = argv[1].startsWith('main:'), me = open({ root: main ? argv[1].slice(5) : ROOT, w: 600, h: 323, over: { worlds: 'on', cell: 4 } }), g = me.g; let to = null;
  // (The same sun on both sides, looked for with it on: the first that is in the sky and has four worlds.)
  for (const k of suns(me, 60, 4)) { me.sun(k); if (Number.isFinite(g.lastX[k])) { to = k; break; } }
  me.v = { ...me.v, worlds: main ? 'off' : argv[1] }; me.rest(120);
  const said = {}, ride = (name, n) => { const into = (said[name] = []); for (let q = 0; q < n; q += 1) { const from = now(); me.step(); me.draw(); me.O.omegaEngine.marks(me.state, me.v, me.env); into.push(now() - from); } };
  const F = me.L('starfieldplus/flights.ts'), fly = (p) => F.goTo(g, to, me.values(), p);
  ride('warm', 200); delete said.warm; ride('family', 400); fly(1); ride('way in', 240); me.rest(60); ride('beside', 400); fly(2); ride('across', 240); fly(-1); ride('way out', 240);
  process.stdout.write(JSON.stringify(Object.fromEntries(Object.entries(said).map(([k, l]) => [k, [at(l, 0.5), at(l, 0.95)]]))));
} else if (argv[0] === '--sum') {
  const pairs = argv.slice(1).flatMap((f) => fs.readFileSync(f, 'utf8').split('\n').filter((l) => l.includes('PAIR {')).map((l) => JSON.parse(l.slice(l.indexOf('{')))));
  const mid = (l) => { const s = [...l].sort((a, b) => a - b), n = s.length >> 1; return s.length % 2 ? s[n] : (s[n - 1] + s[n]) / 2; }, more = (x) => `${x >= 0 ? '+' : ''}${x.toFixed(2)}`;
  for (const stage of Object.keys(pairs[0].off)) { const say = (i) => { const d = (a, b) => pairs.filter((p) => p[a] && p[b]).map((p) => p[a][stage][i] - p[b][stage][i]), tell = (l) => (l.length === 0 ? '-' : `${more(mid(l))} (${more(Math.min(...l))} to ${more(Math.max(...l))})`); return `off ${mid(pairs.map((p) => p.off[stage][i])).toFixed(2)} ms, against main ${tell(d('off', 'main'))}, on ${tell(d('on', 'off'))}`; }; console.log(`${stage.padEnd(8)} middle ${say(0)} | one in twenty ${say(1)}`); }
  console.log(`${pairs.length} pairs`);
} else {
  const n = Number(argv[argv.indexOf('--pairs') + 1]) || 2, commit = argv.includes('--main') ? argv[argv.indexOf('--main') + 1] : null; console.log(os.cpus()[0].model.trim());
  for (let q = 0; q < n; q += 1) { const pair = {}; const sides = commit === null ? ['off', 'on'] : ['off', 'on', 'main'], round = sides.map((_, i) => sides[(i + q) % sides.length]); if (q % 2 === 1) round.reverse(); for (const side of round) { const c = spawnSync(process.execPath, [__filename, '--one', side === 'main' ? `main:${commit}` : side], { encoding: 'utf8', maxBuffer: 1e8, timeout: 300_000 }); if (c.status !== 0) { console.error(c.stderr); process.exit(1); } pair[side] = JSON.parse(c.stdout); } console.log(`PAIR ${JSON.stringify(pair)}`); }
}
