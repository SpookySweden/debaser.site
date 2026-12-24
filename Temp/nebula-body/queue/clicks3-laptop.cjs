/*
 * THE CLICK INTO A GALAXY AS IT IS LIVE: 3fc94a8e (GALAXIES MEET on) beside 08c818fb (the site before it, the switch off), each with the switch as it shipped.
 *   node Temp/galaxy-clicks/laptop.cjs [--galaxies 4] [--long 33]
 * Engine alone (a browser adds to it), 384 x 216, CYCLE 10, hour 414, flown by NO HITCH's own kit. A picture is one step and one drawing.
 * An ordinary galaxy: one that is in no meeting. First click (the glide, 130 pictures), a second click on it where it then stands (till the view is inside), and the 200 pictures after.
 * A meeting: a click on its mark, a second click on its larger galaxy, and, if that did not lead inside, a third.
 * Every place is a process of its own, the two sides taking turns, 30 pictures each. ms: middle / one in twenty / the longest single picture (how many over 33).
 */
'use strict';
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const kit = require('../no-hitch/kit.cjs');
const argv = process.argv.slice(2);
const opt = (name, or) => { const i = argv.indexOf(name); return i < 0 ? or : argv[i + 1]; };
const NEW = path.join(__dirname, '..', '..');
const OLD = path.join(__dirname, '..', 'galaxy-clicks-old');
const LONG = Number(opt('--long', 33));
const REST = 420;
/** An engine with the switch as that code ships it. */
// (`--hole-off`: THE HOLE IS FAR switched off, to see what its lines outside the switch cost.)
const live = (root) => { const meet = kit.loader(root)('cyclical/pair-map.ts').MEET.on; const before = (L) => { if (root === NEW && argv.includes('--hole-off')) L('starfieldplus/hole-far.ts').HOLE_FAR.on = false; }; return Object.assign(kit.side(root, { meet, before }), { meet }); };
const go = (me) => me.L('cyclical/click-go.ts').goOf(me.cosmos.root);
const inside = (me) => me.state.rung === 'galaxy';
/** A cell where a click means this galaxy: where it stands, else the nearest one round it that does. */
function cellOf(me, dot) {
  const at = me.S.dotAt(me.cosmos, dot, me.env);
  for (let r = 0; r <= 30; r += 1) for (let n = 0; n < Math.max(1, r * 6); n += 1) {
    const a = (n / Math.max(1, r * 6)) * Math.PI * 2;
    const [x, y] = [at.x + r * Math.cos(a), at.y + r * Math.sin(a)];
    if (x >= 0 && y >= 0 && x < me.env.w && y < me.env.h && me.S.goDotAt(me.cosmos, x, y, me.env) === dot) return { x, y };
  }
  return null;
}
function* fly(me, place, took, notes) {
  const leg = function* (name, most, over = () => false) {
    for (let k = 0; k < most && !(k > 0 && over()); k += 1) {
      if (k === 2) me.up();
      took(name, me.picture(), k);
      yield;
    }
  };
  me.click(place.x, place.y);
  // (`--glide 12`: the second click so soon that the galaxy is not made yet.)
  yield* leg('1st click', place.mark ? 360 : Number(opt('--glide', 130)));
  notes.push(`after the 1st click: ${me.M.riding(me.cosmos) ? 'riding with the meeting' : `gone to galaxy ${go(me).to}`}`);
  for (const [n, name] of [[2, '2nd click'], [3, '3rd click']]) {
    if (inside(me)) break;
    const dot = place.mark ? place.dot : go(me).to;
    const cell = cellOf(me, dot);
    if (cell === null) { notes.push(`no cell for click ${n}`); break; }
    me.click(cell.x, cell.y);
    yield* leg(name, n === 2 && place.mark && me.meet ? 200 : 400, () => inside(me));
    notes.push(`after click ${n}: ${inside(me) ? 'inside' : 'not inside'}, galaxy ${go(me).to}`);
  }
  if (inside(me)) yield* leg('inside, coming to its star', 200);
}
function places(count) {
  const [n, o] = [live(NEW), live(OLD)];
  for (let k = 0; k < REST; k += 1) { n.picture(); o.picture(); }
  const { w, h } = n.env;
  const got = [];
  for (const [ax, ay] of [[0.5, 0.5], [0.3, 0.35], [0.7, 0.65], [0.3, 0.7], [0.7, 0.3]]) {
    if (got.length >= count) break;
    let best = null;
    for (let y = Math.round(h * 0.12); y < h * 0.88; y += 1) for (let x = Math.round(w * 0.1); x < w * 0.9; x += 1) {
      const d = Math.hypot(x - ax * w, y - ay * h);
      if (best !== null && d >= best.d) continue;
      const dot = n.S.goDotAt(n.cosmos, x, y, n.env);
      if (dot < 0 || got.some((g) => g.dot === dot) || n.M.inMeeting(n.cosmos, dot) || n.M.markUnder(n.cosmos, x, y, n.env) !== null || o.S.goDotAt(o.cosmos, x, y, o.env) !== dot) continue;
      best = { d, x, y, dot, mark: false };
    }
    if (best !== null) got.push(best);
  }
  if (!argv.includes('--no-meetings')) for (const m of n.M.marksShown(n.cosmos)) got.push({ x: m.x, y: m.y, dot: m.meet.host, mark: true });
  return got;
}
if (argv[0] === '--one') {
  const place = JSON.parse(argv[1]);
  const sides = [OLD, NEW].map((root) => {
    const me = live(root);
    for (let k = 0; k < REST; k += 1) me.picture();
    const [legs, notes, long] = [{}, [], []];
    return { me, legs, notes, long, run: fly(me, place, (leg, ms, k) => { (legs[leg] ??= []).push(ms); if (ms > LONG) long.push(`${leg}, picture ${k}: ${ms.toFixed(0)}`); }, notes) };
  });
  const going = new Set(sides);
  while (going.size > 0) for (const s of [...going]) for (let k = 0; k < 30; k += 1) if (s.run['next']().done) { going.delete(s); break; }
  console.log(`GOT ${JSON.stringify(sides.map(({ me, legs, notes, long }) => ({ meet: me.meet, legs, notes, long })))}`);
} else {
  const said = (l) => (l.length === 0 ? '-' : `${kit.said(l).map((x) => x.toFixed(1)).join(' / ')} (${l.filter((x) => x > 33).length} of ${l.length})`);
  const all = { galaxy: [{}, {}], meeting: [{}, {}] };
  for (const place of places(Number(opt('--galaxies', 4)))) {
    const kind = place.mark ? 'meeting' : 'galaxy';
    const r = spawnSync(process.execPath, [__filename, '--one', JSON.stringify(place), '--long', String(LONG), '--glide', opt('--glide', '130'), ...(argv.includes('--hole-off') ? ['--hole-off'] : [])], { encoding: 'utf8', maxBuffer: 1 << 28 });
    const line = r.stdout.split('\n').find((l) => l.startsWith('GOT '));
    if (line === undefined) { console.log(`${kind} ${place.dot}: failed\n${r.stderr.slice(-900)}`); process.exitCode = 1; continue; }
    const got = JSON.parse(line.slice(4));
    console.log(`PLACE ${kind} ${place.dot} at ${place.x.toFixed(0)}, ${place.y.toFixed(0)}`);
    got.forEach((g, n) => {
      console.log(`   ${n === 0 ? 'before' : 'now   '} (MEET.on ${g.meet}): ${g.notes.join('; ')}${g.long.length > 0 ? `; over ${LONG}: ${g.long.join(', ')}` : ''}`);
      for (const [leg, list] of Object.entries(g.legs)) (all[kind][n][leg] ??= []).push(...list);
    });
    for (const leg of new Set(got.flatMap((g) => Object.keys(g.legs)))) console.log(`   ${leg.padEnd(28)} before ${said(got[0].legs[leg] ?? []).padEnd(34)} now ${said(got[1].legs[leg] ?? [])}`);
  }
  for (const [kind, [b, n]] of Object.entries(all)) for (const leg of new Set([...Object.keys(b), ...Object.keys(n)])) console.log(`LINE ${kind} | ${leg} | before ${said(b[leg] ?? [])} | now ${said(n[leg] ?? [])}`);
}
