#!/usr/bin/env node
/*
 * HEARTH, timed on a machine of your own: main before this lane beside HEARTH switched on, in turns, on the same rolls out of a galaxy and back. About a minute; nothing is fetched or written.
 *   node Temp/hearth/laptop.cjs        [--old 481d8d64] [--screen 384x216] [--kinds spiral,dwarf,giant]
 * Plain node (a browser adds to it). ms a picture, its step and its drawing: the middle one / one in twenty is slower / the worst (how many over 16.7). It judges nothing.
 */
'use strict';
const os = require('node:os'), { spawnSync } = require('node:child_process'), { side, dotOf, into, ROOT } = require('./kit.cjs');
const opt = (n, or) => { const i = process.argv.indexOf(`--${n}`); return i < 0 ? or : process.argv[i + 1]; }, OLD = opt('old', 'Temp/hearth-old'), [w, h] = opt('screen', '384x216').split('x').map(Number);
if (opt('gas')) {
  // THE GAS ARRIVES: a spiral nobody has seen, its gas held back; rolled out till it is whole, then the gas let in (its making is a helper's work and not timed) and 150 pictures timed.
  const nth = Number(opt('gas')), plant = [['starfieldplus/hearth-live.ts', '      arriving(look.was as Dress, look.comes.dress, since, look.dress);\n', '      (globalThis as any).ARRIVES = ((globalThis as any).ARRIVES ?? 0) + 1;\n      arriving(look.was as Dress, look.comes.dress, since, look.dress);\n']];
  const sides = [false, true].map((hearth) => {
    const me = side(ROOT, { hearth, real: true, w, h, plants: hearth ? plant : [] }); me.gas.late = 1e9;
    const g = into(me, dotOf(me, 'spiral', nth)); for (let j = 0; j < 60; j += 1) { me.step(); me.draw(); }
    for (let f = 0; f < 260 && g.outer.p < 0.75; f += 1) { if (f % 9 === 0) me.act('wheel-out'); me.step(); me.draw(); }
    for (let f = 0; f < 60; f += 1) { me.step(); me.draw(); }
    return { me, before: [], took: [] };
  });
  const turns = (n, to) => { for (let k = 0; k < n; k += 1) for (const q of k % 2 ? sides : [...sides].reverse()) { const t = performance.now(); q.me.step(); q.me.draw(); q[to].push(performance.now() - t); } };
  turns(90, 'before'); if ((globalThis.ARRIVES ?? 0) > 0) throw new Error('the gas came too soon');
  const waits = sides[1].me.gas.waits.splice(0); if (waits.length === 0) throw new Error('nobody asked for the gas'); for (const q of waits) q.go();
  turns(150, 'took'); if ((globalThis.ARRIVES ?? 0) < 60) throw new Error(`the gas did not arrive (${globalThis.ARRIVES ?? 0} pictures)`);
  console.log(`GAS ${JSON.stringify({ nth, arrives: globalThis.ARRIVES, off: sides[0].took, on: sides[1].took, offBefore: sides[0].before, onBefore: sides[1].before })}`);
} else if (opt('one')) {
  const kind = opt('one'), legs = ['rolling out', 'whole, at rest', 'rolling in'], sides = [[ROOT, false], [ROOT, true]].map(([root, hearth]) => {
    const me = side(root, { hearth, real: true, w, h }); me.by = 0; if (hearth) { const HL = me.L('starfieldplus/hearth-live.ts'), was = HL.hearthNow; HL.hearthNow = (...a) => { const r = was(...a); me.by = r.by; return r; }; } const g = into(me, dotOf(me, kind, kind === 'spiral' ? 6 : 0)); for (let k = 0; k < 60 && g.outer.p > 0; k += 1) { me.act('wheel-in'); for (let j = 0; j < 4; j += 1) me.step(); } for (let j = 0; j < 120; j += 1) { me.step(); me.draw(); }
    return { me, g, took: legs.map(() => []), bys: legs.map(() => []) };
  });
  // (Thirty pictures of one, thirty of the other; out and in, a spiral twice.)
  const go = function* ({ me, g, took, bys }) { const pic = (leg) => { me.by = 0; const t = performance.now(); me.step(); me.draw(); took[leg].push(performance.now() - t); bys[leg].push(me.by); }; for (let round = 0; round < (kind === 'spiral' ? 2 : 1); round += 1) { for (let f = 0; f < 200 && g.outer.p < 0.75; f += 1) { if (f % 9 === 0) me.act('wheel-out'); pic(0); yield; } for (let f = 0; f < 90; f += 1) { pic(1); yield; } for (let f = 0; f < 200 && g.outer.p > 0.05; f += 1) { if (f % 9 === 0) me.act('wheel-in'); pic(2); yield; } } };
  const going = sides.map(go), open = new Set(going); while (open.size) for (const it of [...open]) for (let k = 0; k < 30; k += 1) if (it['next']().done) { open.delete(it); break; }
  const say = (a) => { const s = [...a].sort((p, q) => p - q); return `${[s[s.length >> 1], s[Math.floor(s.length * 0.95)], s[s.length - 1]].map((v) => v.toFixed(1).padStart(5)).join(' /')} (${s.filter((v) => v > 16.7).length} of ${s.length})`; };
  // (THE HAND-OVER: the pictures in which HEARTH has between a tenth and nine tenths of the galaxy; main's at the same moments of the same roll.)
  const at = [0, 2].flatMap((leg) => sides[1].bys[leg].map((by, i) => [leg, i, by]).filter(([, , by]) => by > 0.1 && by < 0.9));
  if (at.length === 0) throw new Error('no picture of the hand-over');
  legs.push('in the hand-over'); for (const q of sides) q.took.push(at.map(([leg, i]) => q.took[leg][i]).filter((v) => v !== undefined));
  if (!sides[1].bys[1].some((by) => by > 0.99)) throw new Error('never whole');
  legs.forEach((leg, k) => console.log(`${`${kind}, ${leg}`.padEnd(26)} ${say(sides[0].took[k]).padEnd(36)} ${say(sides[1].took[k])}`));
} else {
  console.log(`${os.cpus()[0].model.trim()}, ${process.platform}, node ${process.version}, ${w} x ${h}\n${''.padEnd(26)} ${'before'.padEnd(36)} HEARTH`);
  const say = (a) => { const s = [...a].sort((p, q) => p - q); return `${[s[s.length >> 1], s[Math.floor(s.length * 0.95)], s[s.length - 1]].map((v) => v.toFixed(1).padStart(5)).join(' /')} (${s.filter((v) => v > 16.7).length} of ${s.length})`; };
  const got = [8, 9, 10].map((nth) => { const r = spawnSync(process.execPath, [__filename, '--gas', String(nth), '--screen', `${w}x${h}`], { encoding: 'utf8', maxBuffer: 1 << 26 }); const l = r.stdout.split('\n').find((x) => x.startsWith('GAS ')); if (!l) { console.log(`spiral, gas ${nth}: failed ${r.stderr.slice(-500)}`); return null; } return JSON.parse(l.slice(4)); }).filter(Boolean);
  if (got.length > 0) { console.log(`${'spiral, before its gas'.padEnd(26)} ${say(got.flatMap((q) => q.offBefore)).padEnd(36)} ${say(got.flatMap((q) => q.onBefore))}`); console.log(`${'spiral, its gas arriving'.padEnd(26)} ${say(got.flatMap((q) => q.off)).padEnd(36)} ${say(got.flatMap((q) => q.on))}   (arriving in ${got.map((q) => q.arrives).join(', ')} pictures of 150)`); }
  for (const kind of opt('kinds', 'spiral,dwarf,giant').split(',')) { const r = spawnSync(process.execPath, [__filename, '--one', kind, '--old', OLD, '--screen', `${w}x${h}`], { encoding: 'utf8' }); process.stdout.write(r.status === 0 ? r.stdout : `${kind}: failed\n${r.stderr.slice(-900)}\n`); }
}
