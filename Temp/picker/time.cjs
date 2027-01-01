// @serial: a stopwatch. What WORLDS costs while it is on: the same sun, the same way to one of its worlds, beside it, out again and on to another, by turns with it on and off, each ride a process of its own, at the size of a large window (600 x 323).
//   node Temp/picker/time.cjs [--pairs 2]        one line a pair: for each stage the middle picture and the one in twenty, off and on, in ms        node Temp/picker/time.cjs --sum <log> ...   all of them together
'use strict';
const { spawnSync } = require('node:child_process'), fs = require('node:fs'), os = require('node:os');
const argv = process.argv.slice(2), at = (l, f) => { const s = [...l].sort((a, b) => a - b); return s[Math.min(s.length - 1, Math.floor(s.length * f))]; }, now = () => Number(process.hrtime.bigint()) / 1e6;
if (argv[0] === '--one') {
  const { open, suns } = require('./kit.cjs'), me = open({ w: 600, h: 323, over: { worlds: 'on', cell: 4 } }), g = me.g; let to = null;
  // (The same sun on both sides, looked for with it on: the first that is in the sky and has four worlds.)
  for (const k of suns(me, 60, 4)) { me.sun(k); if (Number.isFinite(g.lastX[k])) { to = k; break; } }
  me.v = { ...me.v, worlds: argv[1] }; me.rest(120);
  const said = {}, ride = (name, n) => { const into = (said[name] = []); for (let q = 0; q < n; q += 1) { const from = now(); me.step(); me.draw(); me.O.omegaEngine.marks(me.state, me.v, me.env); into.push(now() - from); } };
  const F = me.L('starfieldplus/flights.ts'), fly = (p) => F.goTo(g, to, me.values(), p);
  ride('warm', 200); delete said.warm; ride('family', 400); fly(1); ride('way in', 240); me.rest(60); ride('beside', 400); fly(2); ride('across', 240); fly(-1); ride('way out', 240);
  process.stdout.write(JSON.stringify(Object.fromEntries(Object.entries(said).map(([k, l]) => [k, [at(l, 0.5), at(l, 0.95)]]))));
} else if (argv[0] === '--sum') {
  const pairs = argv.slice(1).flatMap((f) => fs.readFileSync(f, 'utf8').split('\n').filter((l) => l.includes('PAIR {')).map((l) => JSON.parse(l.slice(l.indexOf('{')))));
  for (const stage of Object.keys(pairs[0].off)) { const say = (i) => { const d = pairs.map((p) => p.on[stage][i] - p.off[stage][i]); return `${at(pairs.map((p) => p.off[stage][i]), 0.5).toFixed(2)} ms, on ${at(d, 0.5) >= 0 ? '+' : ''}${at(d, 0.5).toFixed(2)} (from ${Math.min(...d).toFixed(2)} to ${Math.max(...d).toFixed(2)})`; }; console.log(`${stage.padEnd(8)} middle ${say(0)} | one in twenty ${say(1)}`); }
  console.log(`${pairs.length} pairs`);
} else {
  const n = Number(argv[argv.indexOf('--pairs') + 1]) || 2; console.log(os.cpus()[0].model.trim());
  for (let q = 0; q < n; q += 1) { const pair = {}; for (const side of q % 2 === 0 ? ['off', 'on'] : ['on', 'off']) { const c = spawnSync(process.execPath, [__filename, '--one', side], { encoding: 'utf8', maxBuffer: 1e8, timeout: 300_000 }); if (c.status !== 0) { console.error(c.stderr); process.exit(1); } pair[side] = JSON.parse(c.stdout); } console.log(`PAIR ${JSON.stringify(pair)}`); }
}
