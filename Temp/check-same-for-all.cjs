/**
 * SAME FOR ALL (docs/lanes/same-for-all/BRIEF.md): two people at one moment see one map. The engine as the page's worker runs it, its clocks in hand
 * (`Temp/same-for-all/bench.cjs`), 300 x 162, DETAIL HIGH, NATURAL.
 *   map     the resting map at six moments, in a cycle of ten minutes and one of sixty: one who came 1.2 seconds ago, one who came a while ago and drew 30 pictures a
 *           second (another machine, other dice), and one whose page slept till 1.2 seconds ago: not one cell differs.
 *   view    whoever has not moved the map sees all of it, as wide as it is now; a view rolled in and dragged stays where it was put; rolled out again and let go (ESC), it is everybody's.
 * LEFT, known and not mended; each is held to its number, and red if it grows: `LEFT` below.
 * Broken on purpose at the end of every run (PLANTS): each must fail, at the part named. The first is a time counted from the page's opening.
 *   node Temp/check-same-for-all.cjs [--no-plants] [--only map:10:32]          about two minutes, four side by side
 */
'use strict';
const assert = require('node:assert/strict');
const os = require('node:os');
const { spawn } = require('node:child_process');
const arg = (n) => (process.argv.includes(n) ? process.argv[process.argv.indexOf(n) + 1] : null);
const D = 'cyclical/darkmatter.ts';
/** A second and a little: the time one has to come to where everybody is. */
const SOON = 1.2;
const MOMENTS = [4, 10, 20, 32.1, 44, 57];
const PLANTS = {
  'a time counted from the opening': ['map:10:32.1', D, "    const t = clock / SPARK.life + j * 0.6180339;", "    const t = (clock - ((globalThis as any).OPENED ??= clock)) / SPARK.life + j * 0.6180339;"],
  'a set in its place when it is made': ['map:10:32.1', D, 'if (waits && f >= due &&', 'if (waits &&'],
  'the field of the picture it was begun in': ['map:10:32.1', D, 'advance(alone, dots, bucket / MOMENTS, {', 'advance(alone, dots, ((globalThis as any).AT ?? 0) + bucket / MOMENTS + 0.0004 * Math.random(), {'],
  'the view of the opening kept': ['map:10:20', 'cyclical/sim.ts', 'export const RESTS = { on: true };', 'export const RESTS = { on: false };'],
  'a page that slept left behind': ['map:60:32.1', D, 'slept = follows(view)', 'slept = false && follows(view)'],
  'a moved view taken home': ['view', 'cyclical/sim.ts', 'was === k || to.z !== 1 / was', 'was === k'],
};
const PARTS = [...[10, 60].flatMap((minutes) => MOMENTS.map((at) => `map:${minutes}:${at}`)), 'view'];
const [only, plant] = [arg('--only'), arg('--plant')];

if (only === null) {
  const jobs = [...PARTS.map((part) => ({ part, fault: null })), ...(process.argv.includes('--no-plants') ? [] : Object.entries(PLANTS).map(([fault, [part]]) => ({ part, fault })))];
  let bad = 0;
  const lane = async () => {
    for (let job = jobs.shift(); job !== undefined; job = jobs.shift()) {
      const { part, fault } = job;
      const [code, said] = await new Promise((done) => {
        const child = spawn(process.execPath, [__filename, '--only', part, ...(fault === null ? [] : ['--plant', fault])]);
        let out = '';
        child.stdout.on('data', (d) => (out += d));
        child.stderr.on('data', (d) => (out += d));
        child.on('close', (c) => done([c, out]));
      });
      // (A fault is caught by a claim that says so, never by a crash.)
      const red = /AssertionError \[ERR[^\n]*/.exec(said)?.[0];
      const ok = fault === null ? code === 0 : code !== 0 && red !== undefined;
      if (!ok) bad += 1;
      console.log(`${ok ? 'ok ' : 'RED'} ${part}${fault === null ? '' : ` · fault: ${fault} · ${ok ? 'caught' : 'NOT CAUGHT'}`}\n      ${(fault === null && ok ? said.trimEnd() : (red ?? said)).slice(0, 400)}`);
    }
  };
  Promise.all(Array.from({ length: Math.min(4, os.cpus().length) }, lane)).then(() => {
    console.log(bad === 0 ? 'SAME FOR ALL: all hold, every fault caught' : `${bad} RED`);
    process.exit(bad === 0 ? 0 : 1);
  });
} else {
  const B = require('./same-for-all/bench.cjs');
  const plants = plant === null ? [] : [PLANTS[plant].slice(1)];
  const [w, h] = [300, 162];
  const see = (minutes, at, how) => {
    globalThis.OPENED = undefined;
    const t = B.moment(2484, at, minutes);
    const r = B.come({ t, minutes, w, h, plants: plants.map((p) => [...p]), ...how });
    assert.equal(r.at, t, "the bench's clock is true");
    return r;
  };
  const [part, a, b] = only.split(':');
  // (The list of the hour's meetings is made at once here, as in node: how long a page waits for it is `list`.)
  const listed = { list: true };
  if (part === 'map') {
    const [minutes, at] = [Number(a), Number(b)];
    const long = { before: minutes === 60 ? 30 : 12, fps: 30, seed: 9, tick: 0.1, ...listed };
    const one = see(minutes, at, { before: SOON, ...listed });
    for (const [name, how] of [['came a while ago, 30 pictures a second', long], ['slept till a second ago', { before: minutes === 60 ? 24 : 9, hidden: [minutes === 60 ? 22 : 7, SOON], ...listed }]]) {
      const other = see(minutes, at, how);
      const d = B.differ(one.px, other.px, w, h);
      assert.equal(d.cells, 0, `${at}:00 of ${minutes} minutes, ${name}: ${d.cells} of ${d.lit} lit cells differ from one who came ${SOON} s ago`);
      console.log(`${at}:00 of ${minutes} minutes, ${name}: 0 of ${d.lit} lit cells differ`);
    }
  } else {
    const rest = see(10, 20, { before: SOON, ...listed });
    const { root } = rest.state.cosmos;
    assert.ok(root.apart > 2 && root.cam.z === 1 / root.apart && root.camTo.z === 1 / root.apart, `at rest all of the web is seen: zoom ${root.cam.z}, the web ${root.apart} apart`);
    // Rolled in at a place, eight times; then either left there, or home by ESC.
    const go = (home) => (me) => {
      const k = Math.round(me.back * 60);
      if (k <= 700 && k > 600) { me.env.pointer = { x: 200, y: 60, down: false, shift: false }; if (k % 12 === 0) me.act('wheel-in'); }
      if (k === 600) me.env.pointer = null;
      if (k === 500) me.put = { ...me.state.cosmos.root.camTo };
      if (home && k === 480) me.act('wide');
    };
    const near = see(10, 20, { before: 13, ...listed, go: go(false) });
    const { put } = near.me;
    const at = near.state.cosmos.root.camTo;
    assert.ok(put.z > 1.5 * root.cam.z, `it was rolled in (${put.z})`);
    assert.deepEqual([at.x, at.y, at.z], [put.x, put.y, put.z], 'a view moved by hand stays where it was put');
    const back = see(10, 20, { before: 13, ...listed, go: go(true) });
    const d = B.differ(rest.px, back.px, w, h);
    assert.equal(d.cells, 0, `home again by ESC, ${d.cells} of ${d.lit} lit cells differ from one who never moved`);
    console.log(`at rest the zoom is ${root.cam.z.toFixed(4)}, one over how far apart the web is drawn; a view rolled in stayed; home again, not one cell of ${d.lit} differs`);
  }
}
