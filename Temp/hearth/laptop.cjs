#!/usr/bin/env node
/*
 * HEARTH, timed on a machine of your own: main before this lane beside HEARTH switched on, in turns, on the same rolls out of a galaxy and back. About a minute; nothing is fetched or written.
 *   node Temp/hearth/laptop.cjs        [--old 4f38e859] [--screen 384x216] [--kinds spiral,dwarf,giant]
 * Plain node (a browser adds to it). ms a picture, its step and its drawing: the middle one / one in twenty is slower / the worst (how many over 16.7). It judges nothing.
 */
'use strict';
const os = require('node:os'), { spawnSync } = require('node:child_process'), { side, dotOf, into, ROOT } = require('./kit.cjs');
const opt = (n, or) => { const i = process.argv.indexOf(`--${n}`); return i < 0 ? or : process.argv[i + 1]; }, OLD = opt('old', '4f38e859'), [w, h] = opt('screen', '384x216').split('x').map(Number);
if (opt('one')) {
  const kind = opt('one'), legs = ['rolling out', 'whole, at rest', 'rolling in'], sides = [[OLD, null], [ROOT, true]].map(([root, hearth]) => {
    const me = side(root, { hearth, real: true, w, h }), g = into(me, dotOf(me, kind, kind === 'spiral' ? 6 : 0)); for (let k = 0; k < 60 && g.outer.p > 0; k += 1) { me.act('wheel-in'); for (let j = 0; j < 4; j += 1) me.step(); } for (let j = 0; j < 120; j += 1) { me.step(); me.draw(); }
    return { me, g, took: legs.map(() => []) };
  });
  // (Thirty pictures of one, thirty of the other; out and in, a spiral twice.)
  const go = function* ({ me, g, took }) { const pic = (leg) => { const t = performance.now(); me.step(); me.draw(); took[leg].push(performance.now() - t); }; for (let round = 0; round < (kind === 'spiral' ? 2 : 1); round += 1) { for (let f = 0; f < 200 && g.outer.p < 0.75; f += 1) { if (f % 9 === 0) me.act('wheel-out'); pic(0); yield; } for (let f = 0; f < 90; f += 1) { pic(1); yield; } for (let f = 0; f < 200 && g.outer.p > 0.05; f += 1) { if (f % 9 === 0) me.act('wheel-in'); pic(2); yield; } } };
  const going = sides.map(go), open = new Set(going); while (open.size) for (const it of [...open]) for (let k = 0; k < 30; k += 1) if (it.next().done) { open.delete(it); break; }
  const say = (a) => { const s = [...a].sort((p, q) => p - q); return `${[s[s.length >> 1], s[Math.floor(s.length * 0.95)], s[s.length - 1]].map((v) => v.toFixed(1).padStart(5)).join(' /')} (${s.filter((v) => v > 16.7).length} of ${s.length})`; };
  legs.forEach((leg, k) => console.log(`${`${kind}, ${leg}`.padEnd(26)} ${say(sides[0].took[k]).padEnd(36)} ${say(sides[1].took[k])}`));
} else {
  console.log(`${os.cpus()[0].model.trim()}, ${process.platform}, node ${process.version}, ${w} x ${h}\n${''.padEnd(26)} ${'before'.padEnd(36)} HEARTH`);
  for (const kind of opt('kinds', 'spiral,dwarf,giant').split(',')) { const r = spawnSync(process.execPath, [__filename, '--one', kind, '--old', OLD, '--screen', `${w}x${h}`], { encoding: 'utf8' }); process.stdout.write(r.status === 0 ? r.stdout : `${kind}: failed\n${r.stderr.slice(-900)}\n`); }
}
