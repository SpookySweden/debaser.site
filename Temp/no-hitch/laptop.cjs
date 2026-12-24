#!/usr/bin/env node
/*
 * NO HITCH, for the laptop: every flight over the map, the code before this lane beside it now, each picture timed. Engine alone (a browser adds to it), 384 x 216, CYCLE 10, hour 414.
 *   node Temp/no-hitch/laptop.cjs                 about two minutes
 *       --old <commit or folder>  (the last main before this lane, e6fb2f761: read out of this repository, nothing fetched)   --roads meeting,galaxy,wheel (and whole: the W key)
 *       --meet on,off  (without it: both for the meeting, off for the others: a click there would ride the meeting)     --screen 384x216     --long 33 (names each picture over it)
 * For each road and each MEET.on: a process of its own, the two versions taking turns, 30 pictures each. ms: the middle picture / one in twenty is slower / the worst (how many over 33).
 * It judges nothing. All it needs is in its own folder.
 */
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const kit = require('./kit.cjs');
const argv = process.argv.slice(2);
const opt = (name, or) => { const i = argv.indexOf(name); return i < 0 ? or : argv[i + 1]; };
const ROOT = path.join(__dirname, '..', '..');
const OLD = opt('--old', 'e6fb2f761');
const [w, h] = opt('--screen', '384x216').split('x').map(Number);
const f = Number(opt('--f', 0.43));

if (argv[0] === '--one') {
  const [, road, meet] = argv;
  const mark = JSON.parse(opt('--mark'));
  const sides = [OLD, ROOT].map((root) => {
    const me = kit.side(root, { meet: meet === 'on', f, w, h });
    const legs = new Map();
    const long = [];
    // (The page has been open a while: its lists are made, its code has run.)
    for (let k = 0; k < 420; k += 1) me.picture();
    return { me, legs, long, run: kit.fly(me, road, mark, (leg, ms, k) => { if (!legs.has(leg)) legs.set(leg, []); legs.get(leg).push(ms); if (ms > Number(opt('--long', Infinity))) long.push(`${leg}, picture ${k}: ${ms.toFixed(0)}`); }) };
  });
  const going = new Set(sides);
  while (going.size > 0) for (const s of [...going]) for (let k = 0; k < 30; k += 1) if (s.run.next().done) { going.delete(s); break; }
  const say = (list) => `${kit.said(list).map((x) => x.toFixed(1).padStart(6)).join(' /')} (${list.filter((x) => x > 33).length})`;
  console.log(`\n${road}, MEET.on ${meet}`.padEnd(44), 'before'.padStart(26), 'now'.padStart(28));
  for (const [leg, list] of sides[1].legs) console.log(`  ${leg.padEnd(40)} ${say(sides[0].legs.get(leg) ?? [0]).padStart(28)} ${say(list).padStart(28)}`);
  sides.forEach((s, n) => s.long.forEach((line) => console.log(`    ${n === 0 ? 'before' : 'now'}: ${line}`)));
} else {
  const mark = kit.markAt(ROOT, f, { w, h });
  for (const road of opt('--roads', 'meeting,galaxy,wheel').split(',')) for (const meet of opt('--meet', road === 'meeting' ? 'on,off' : 'off').split(',')) {
    const r = spawnSync(process.execPath, [__filename, '--one', road, meet, '--mark', JSON.stringify(mark), ...argv], { encoding: 'utf8' });
    process.stdout.write(r.status === 0 ? r.stdout : `${road}, MEET.on ${meet}: failed\n${r.stderr.slice(-900)}\n`);
  }
}
