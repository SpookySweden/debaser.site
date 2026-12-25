#!/usr/bin/env node
/*
 * DOTS AND GLOW, timed: the code before it (HEARTH on) beside a galaxy of single suns, and beside one with a middling glow, in turns, in three windows. About a minute; nothing is fetched or written.
 *   node Temp/glow/cost.cjs    [--old 71b1833a] [--windows 384x216,480x258,600x323] [--kinds spiral,dwarf] [--rounds 5] [--glow 0.05] [--same: the old beside itself, which is how far to trust it] [--together: the windows side by side, for a computer with cores to spare]
 * Plain node. ms a picture (its step and its drawing), each picture by the least of its tries: the middle one / one in twenty is slower / the worst. The bar: the middle and the one in twenty no more than a
 * twentieth over what was, and no picture over 16.7 that wasn't.
 */
'use strict';
const os = require('node:os'), { spawn } = require('node:child_process'), { side, dotOf, into, ROOT, BASE } = require('./kit.cjs');
const opt = (n, or) => { const i = process.argv.indexOf(`--${n}`); return i < 0 ? or : process.argv[i + 1]; }, OLD = opt('old', BASE), GLOW = Number(opt('glow', 0.05)), ROUNDS = Number(opt('rounds', 5));
if (opt('one')) {
  const [w, h] = opt('one').split('x').map(Number), kind = opt('kind'), legs = ['whole', 'rolling'];
  const mist = (glow) => ({ gas: glow / 2, dust: glow / 3, glow }), sides = [[OLD, null], process.argv.includes('--same') ? [OLD, null] : [ROOT, mist(GLOW)]].map(([root, m]) => { const me = side(root, { glow: m !== null, mist: m, real: true, w, h, f: 0.3 }), g = into(me, dotOf(me, kind, kind === 'spiral' ? 6 : 0)); for (let j = 0; j < 120; j += 1) { me.step(); me.draw(); } return { me, g, best: legs.map(() => []) }; });
  const turn = (s, leg, j, act) => { if (act) s.me.act(act); const t = performance.now(); s.me.step(); s.me.draw(); const ms = performance.now() - t, a = s.best[leg]; if (a !== null) a[j] = Math.min(a[j] ?? Infinity, ms); };
  // (All the way in, out to the whole of it, a while there: the same rolls every round. The first round warms and doesn't count.)
  for (let round = 0; round <= ROUNDS; round += 1) {
    if (round === 1) for (const s of sides) s.best = legs.map(() => []);
    for (let j = 0; j < 300; j += 10) for (const s of round % 2 ? sides : [...sides].reverse()) for (let k = j; k < j + 10; k += 1) turn(s, 1, k, k % 9 === 0 ? (k < 150 ? (s.g.outer.p > 0.1 ? 'wheel-in' : null) : s.g.outer.p < 0.72 ? 'wheel-out' : null) : null);
    for (let j = 0; j < 60; j += 10) for (const s of round % 2 ? sides : [...sides].reverse()) for (let k = j; k < j + 10; k += 1) turn(s, 0, k, null);
  }
  const of = (a) => { const s = [...a].sort((p, q) => p - q); return [s[s.length >> 1], s[Math.floor(s.length * 0.95)], s[s.length - 1]]; };
  legs.forEach((leg, k) => { const [a, b] = sides.map((s) => of(s.best[k])), more = [0, 1].map((i) => (b[i] / a[i] - 1) * 100), over = sides.map((s) => s.best[k].filter((v) => v > 16.7).length), say = (v) => v.map((q) => q.toFixed(2).padStart(6)).join(' /'); console.log(`${`${w} x ${h}, ${kind}, ${leg}`.padEnd(32)}${say(a).padEnd(26)}${say(b).padEnd(26)}${more.map((m) => `${m >= 0 ? '+' : ''}${m.toFixed(0)}%`.padStart(6)).join(' ')}${more.some((m) => m > 5) || over[1] > over[0] ? '   OVER' : ''}`); });
} else {
  console.log(`${os.cpus()[0].model.trim()}, ${process.platform}, node ${process.version}; glow ${GLOW}\n${''.padEnd(32)}${'before'.padEnd(26)}${'single suns'.padEnd(26)}middle, 1 in 20`);
  const jobs = opt('kinds', 'spiral,dwarf').split(',').flatMap((kind) => opt('windows', '384x216,480x258,600x323').split(',').map((one) => [kind, one])), run = ([kind, one]) => new Promise((r) => { const p = spawn(process.execPath, [__filename, '--one', one, '--kind', kind, '--old', OLD, '--glow', String(GLOW), '--rounds', String(ROUNDS), ...(process.argv.includes('--same') ? ['--same'] : [])], { stdio: ['ignore', 'pipe', 'inherit'] }); let s = ''; p.stdout.on('data', (d) => (s += d)); p.on('close', () => { process.stdout.write(s || `${kind} ${one}: failed\n`); r(); }); });
  (async () => { await Promise.all(Array.from({ length: process.argv.includes('--together') ? 3 : 1 }, async () => { while (jobs.length) await run(jobs.shift()); })); })();
}
