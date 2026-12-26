/**
 * SAME FOR ALL (docs/lanes/same-for-all/BRIEF.md): two people at one moment see one map. The engine as the page's worker runs it, its clocks in hand
 * (`Temp/same-for-all/bench.cjs`), 300 x 162, DETAIL HIGH, NATURAL.
 *   map     the resting map at six moments, in a cycle of ten minutes and one of sixty: one who came 2.5 seconds ago, one who came a while ago and drew 30 pictures a
 *           second (another machine, other dice), and one whose page slept till 2.5 seconds ago: not one cell differs.
 *   view    whoever has not moved the map sees all of it, as wide as it is now; a view rolled in and dragged stays where it was put; rolled out again and let go (ESC), it is everybody's.
 *   slow    one picture a second for eleven minutes, then a machine's usual pace: twelve seconds later, 600 x 323, not one cell differs.
 *   back    dived into a galaxy and home again: not one cell but the ticks round the galaxy you have been in, which are yours alone.
 *   list    LEFT, known and not mended: the list of the hour's meetings takes a page some nine seconds to make (1 to 2 s of work, in bites between the pictures), and till then its map
 *           has no meetings: no marks, the two of a meeting where they would be alone. Held to its number, and red if that grows (`LIST`).
 *   depth   in a galaxy, at a sun with its worlds, by a world's ground, all looking from one place: one who came a minute ago (30 pictures a second) beside one who came 20 s ago.
 *           In the galaxy not one cell; the others are LEFT too, each held to its number (`DEPTHS`): what glows on behind a thing that moves, and the clouds' samples, a quarter a picture.
 *   share   no picture does more than its SHARE of the making of the web's fields and threads, counted in work (`DREW.work`, of a set's `DREW.set`), not in milliseconds: after the first picture of whoever
 *           has just come (at eight moments between two sets, 60 and 30 pictures a second), and on the way back from a galaxy.
 *   pace    AT REST the making of the next set is cut to the time there is till that set's own moment: with N pictures left none does more than its N-th part of what is left (and a crumb,
 *           `crumbOf`), but in the last quarter of that time; counted in work (`DREW.work`, of a set's `DREW.set`), not in milliseconds.
 * Broken on purpose at the end of every run (PLANTS): each must fail, at the part named. The first is a time counted from the page's opening.
 *   node Temp/check-same-for-all.cjs [--no-plants] [--only map:10:32]          about five minutes, four side by side
 */
'use strict';
const assert = require('node:assert/strict');
const os = require('node:os');
const { spawn } = require('node:child_process');
const arg = (n) => (process.argv.includes(n) ? process.argv[process.argv.indexOf(n) + 1] : null);
const D = 'cyclical/darkmatter.ts';
/** The time one has to come to where everybody is. (1.2 at first, 2 since the work of it was no longer heaped, 2.5 since SAME FOR ALL 3 lays it half as fast.) */
const SOON = 2.5;
const MOMENTS = [4, 10, 20, 32.1, 44, 57];
/** Two and a half seconds after the web took a step apart (at 19.95): who opened his page in that very step kept the zoom of before it for good. */
const STEPS = 20.2;
const PLANTS = {
  'a time counted from the opening': ['map:10:32.1', D, "    const t = clock / SPARK.life + j * 0.6180339;", "    const t = (clock - ((globalThis as any).OPENED ??= clock)) / SPARK.life + j * 0.6180339;"],
  /* (And made at once: laid evenly it is ready at one time for everybody, and then early for all alike.) */
  'a set in its place when it is made': ['map:10:32.1', D, 'if (waits && f >= due &&', 'if (waits &&', D, 'Math.max(now, Math.max(least, lack + next - ofField - ofSet) / till((bucket + 1 - PACE.early) / MOMENTS))', 'most'],
  'the field of the picture it was begun in': ['map:10:32.1', D, 'advance(alone, dots, bucket / MOMENTS, {', 'advance(alone, dots, ((globalThis as any).AT ?? 0) + bucket / MOMENTS + 0.0004 * Math.random(), {'],
  'the far specks from when their field was ready': ['map:10:20', D, 'field.was.bucket < field.bucket ? shownTurn(field, field.since, f) : 256;', 'field.was.bucket < field.bucket ? turned(Math.max(field.ready + 0.003, field.since), f) : 256;'],
  'a hole as it was when first looked at': ['map:60:32.1', 'cyclical/hole-look.ts', 'const t = SAME_FOR_ALL.on ? begun : now;', 'const t = now;'],
  'the threads behind after a galaxy': ['back', D, '  const away = follows(view) && (f - kept.at) * MOMENTS > 0.5;', '  const away = slept;'],
  'a slow page a moment behind for good': ['slow', D, 'own.next.bucket < field.bucket && !own.missed', 'own.next.bucket < field.bucket && false', D, 'const PACE = { early: 0.04, most: 45, lacks: 1900, settles: 100, slow: 20, few: 8, sandbox: 24 };', 'const PACE = { early: 0.04, most: 600, lacks: 1900, settles: 100, slow: 20, few: 2, sandbox: 24 };'],
  'a galaxy by its own time': ['depth:galaxy', 'starfieldplus/same-for-all.ts', '{ on: true as boolean }', '{ on: false as boolean }'],
  'worlds by their own time': ['depth:system', 'starfieldplus/same-for-all.ts', '{ on: true as boolean }', '{ on: false as boolean }'],
  'the view of the opening kept': ['map:10:20', 'cyclical/sim.ts', 'export const RESTS = { on: true };', 'export const RESTS = { on: false };'],
  'a page that slept left behind': ['map:60:20', D, 'slept = follows(view)', 'slept = false && follows(view)', D, '    kept.late = true;', '    kept.late = false;'],
  'three pieces a picture for whoever has just come': ['share:60:come', D, 'const now = lack === 0 ? 0 : ', 'const now = lack === 0 ? 0 : 3 * most + ', D, 'return Math.min(many * most, ', 'return Math.min(3 * most, '],
  'a set laid as fast as it goes': ['pace:60', D, 'Math.max(now, Math.max(least, lack + next - ofField - ofSet) / till((bucket + 1 - PACE.early) / MOMENTS))', 'most'],
  'a set laid too late': ['map:10:32.1', D, 'Math.max(now, Math.max(least, lack + next - ofField - ofSet) / till((bucket + 1 - PACE.early) / MOMENTS))', '(lack + next) / 400'],
  'a whole field at once on the way back from a galaxy': ['share:60:back', D, 'slept || (!away && !kept.late && Math.abs(bucket - kept.shown.bucket) > 4)', 'away'],
  'opened as the web takes a step': [`map:10:${STEPS}`, 'cyclical/sim.ts', 'aim: null, lag: 0, apart: k };', 'aim: null, lag: 0 };'],
  'a moved view taken home': ['view', 'cyclical/sim.ts', 'was === k || to.z !== 1 / was', 'was === k'],
};
/** Cells (of 300 x 162, at 20:00) that a page without the list has otherwise. */
const LIST = 620;
/** Cells of 300 x 162 (22,317, 5,322 and 48,600 of them lit): on 25 December 0, 51 and 1,943. */
const DEPTHS = { galaxy: 0, system: 60, ground: 2000 };
/** What a picture did of a set's making (1: all of it). Before SAME FOR ALL 3 it was told in pieces alone: 45 a set. */
const didOf = (DREW) => (DREW.set > 0 ? DREW.work / DREW.set : DREW.pieces / 45);
/** One piece of the work, the least that can be done: 450 thousandths of a millisecond of a set's at the most (before: let be a 150th). */
const crumbOf = (DREW) => (DREW.set > 0 ? 450 / DREW.set : 1 / 150);
/** Work a picture, by how many pictures a second there are, of a set's: a 45th a sixtieth of a second, and a crumb. */
const SHARE = { 60: 1 / 45, 30: 2 / 45 };
const SHARES = [10, 60].flatMap((minutes) => ['come', 'back'].map((way) => `share:${minutes}:${way}`));
const PARTS = [...SHARES, 'pace:10', 'pace:60', ...[10, 60].flatMap((minutes) => MOMENTS.map((at) => `map:${minutes}:${at}`)), `map:10:${STEPS}`, 'view', 'slow', 'back', 'list', ...Object.keys(DEPTHS).map((place) => `depth:${place}`)];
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
  const [, ...put] = plant === null ? [''] : PLANTS[plant];
  const plants = Array.from({ length: put.length / 3 }, (_, k) => put.slice(3 * k, 3 * k + 3));
  const [w, h] = [300, 162];
  const see = (minutes, at, how) => {
    globalThis.OPENED = undefined;
    const t = B.moment(2484, at, minutes);
    const r = B.come({ t, minutes, w, h, plants: plants.map((p) => [...p]), ...how });
    assert.equal(r.at, t, "the bench's clock is true");
    return r;
  };
  /** Into the lit galaxy nearest the middle 36 seconds before the moment, and from 7.8 on home by ESC. */
  const homeAgain = () => {
    let [k, dot] = [0, -1];
    const go = (me) => {
      k += 1;
      const { rails, cycle } = me.state.cosmos;
      if (me.back <= 36 && dot < 0) {
        let best = 9;
        for (let i = 0; i < cycle.matter.n; i += 1) {
          const off = Math.hypot(rails.matterX[i] - 0.5, rails.matterY[i] - 0.25);
          if (rails.matterIn[i] === 0 && cycle.ignite[i] <= rails.f && off < best) [best, dot] = [off, i];
        }
        me.L('cyclical/dive.ts').dive(me.state, dot, me.v, me.env);
        me.dot = dot;
      }
      if (me.back <= 7.8 && k % 30 === 0 && !me.home) {
        me.act('wide');
        me.home = me.state.rung === 'cosmos';
      }
    };
    return go;
  };
  const [part, a, b] = only.split(':');
  // (The list of the hour's meetings is made at once here, as in node: how long a page waits for it is `list`.)
  const listed = { list: true };
  if (part === 'map') {
    const [minutes, at] = [Number(a), Number(b)];
    const long = { before: minutes === 60 ? 30 : 12, fps: 30, seed: 9, tick: 0.1, ...listed };
    const one = see(minutes, at, { before: SOON, ...listed });
    for (const [name, how] of [['came a while ago, 30 pictures a second', long], [`slept till ${SOON} seconds ago`, { before: minutes === 60 ? 24 : 9, hidden: [minutes === 60 ? 22 : 7, SOON], ...listed }]]) {
      const other = see(minutes, at, how);
      const d = B.differ(one.px, other.px, w, h);
      assert.equal(d.cells, 0, `${at}:00 of ${minutes} minutes, ${name}: ${d.cells} of ${d.lit} lit cells differ from one who came ${SOON} s ago`);
      console.log(`${at}:00 of ${minutes} minutes, ${name}: 0 of ${d.lit} lit cells differ`);
    }
  } else if (part === 'share') {
    const minutes = Number(a);
    const heaps = [];
    const all = (name, fps, at, how, from) => {
      let [most, sum, n, last, crumb] = [0, 0, 0, null, 0];
      const count = (me) => {
        const { DREW } = me.L('cyclical/darkmatter.ts');
        // (What the picture before did: the first of all, which makes what stands, is let be.)
        const did = didOf(DREW);
        crumb = crumbOf(DREW);
        if (last !== null && from(last)) [most, sum, n] = [Math.max(most, did), sum + did, n + 1];
        DREW.work = DREW.pieces = 0;
        last = { k: last === null ? 0 : last.k + 1, back: me.back };
      };
      see(minutes, at, { ...listed, fps, ...how, go: (me) => { count(me); how.go?.(me); } });
      assert.ok(sum > 0.4, `${name}: work was seen (${sum.toFixed(2)} of a set in ${n} pictures)`);
      heaps.push([most, SHARE[fps] + crumb, `${name}, ${fps} pictures a second: ${(most * 1000).toFixed(1)} thousandths of a set in one picture, ${((SHARE[fps] + crumb) * 1000).toFixed(1)} at the most`]);
    };
    if (b === 'come') {
      // (Three seconds from its opening, at eight places between two sets' moments: 400 of them a cycle.)
      for (let eighth = 0; eighth < 8; eighth += 1) for (const fps of eighth % 4 === 0 ? [60, 30] : [60]) all(`just come, ${eighth} eighths on`, fps, ((133 + eighth / 8) * 60) / 400, { before: 3 }, ({ k }) => k > 0);
    } else for (const fps of [60, 30]) all('back from a galaxy', fps, 20, { before: 40, far: 10, farFps: 4, go: homeAgain() }, ({ back }) => back <= 7.8);
    const worst = heaps.sort((x, y) => y[0] / y[1] - x[0] / x[1])[0];
    assert.ok(worst[0] <= worst[1], worst[2]);
    console.log(`the most in ${heaps.length} rides: ${worst[2]}`);
  } else if (part === 'pace') {
    const minutes = Number(a);
    const moment = (minutes * 60) / 400;
    const did = [];
    let crumb = 0;
    // (From 32:00 back: a moment of the universe's own begins there. The first two of them, while a newcomer's work goes on, are let be.)
    see(minutes, ((213 + 1) * 60) / 400, { ...listed, before: moment * 4, go: (me) => {
      const { DREW } = me.L('cyclical/darkmatter.ts');
      did.push({ left: me.back, did: didOf(DREW) });
      crumb = crumbOf(DREW);
      DREW.work = DREW.pieces = 0;
    } });
    // (What is read at a picture is what the one before it did.)
    const rides = did.map((one, k) => ({ left: one.left, did: did[k + 1]?.did ?? 0 })).filter(({ left }) => left < moment * 2 && left > 0.02);
    let [worst, sets] = [null, []];
    for (const from of [moment, 0]) {
      const set = rides.filter(({ left }) => left > from && left <= from + moment);
      let rest = set.reduce((sum, one) => sum + one.did, 0);
      sets.push(rest);
      set.forEach((one, k) => {
        const part = rest / (set.length - k);
        rest -= one.did;
        if (k > set.length * 0.75) return;
        const over = one.did - 1.25 * part - crumb;
        if (worst === null || over > worst.over) worst = { over, k, of: set.length, did: one.did, part };
      });
    }
    assert.ok(Math.min(...sets) > 0.5, `in each of the two moments a set was made (${sets.map((n) => n.toFixed(2))})`);
    const said = `picture ${worst.k} of the ${worst.of} till the set's moment did ${(worst.did * 1000).toFixed(1)} thousandths of a set, its part is ${(worst.part * 1000).toFixed(1)} (a quarter more and ${(crumb * 1000).toFixed(1)} are let be)`;
    assert.ok(worst.over <= 0, said);
    console.log(said);
  } else if (part === 'depth') {
    const [cells, lit] = require('./same-for-all/depths.cjs').depth(a, { plants: plants.map((p) => [...p]) });
    assert.ok(cells <= DEPTHS[a], `${a}: ${cells} of ${lit} lit cells differ, ${DEPTHS[a]} at the most till now`);
    console.log(`${DEPTHS[a] === 0 ? '' : 'LEFT: '}${a}: ${cells} of ${lit} lit cells differ (${DEPTHS[a]} at the most)`);
  } else if (part === 'slow') {
    const big = { w: 600, h: 323, ...listed };
    const d = B.differ(see(60, 32, { before: SOON, ...big }).px, see(60, 32, { before: 700, far: 12, farFps: 1, ...big }).px, 600, 323);
    assert.equal(d.cells, 0, `a page that was slow: ${d.cells} of ${d.lit} lit cells differ`);
    console.log(`a page that was slow is where everybody is: 0 of ${d.lit} lit cells differ`);
  } else if (part === 'list') {
    // (`tick`: a look at the clock is 3 ms, about what one stretch of that work takes.)
    const d = B.differ(see(60, 20, { before: SOON, list: true }).px, see(60, 20, { before: SOON, tick: 3 }).px, w, h);
    assert.ok(d.cells <= LIST, `without the list of meetings ${d.cells} of ${d.lit} lit cells differ, ${LIST} at the most till now`);
    console.log(`LEFT: in a page's first nine seconds, without the list of meetings, ${d.cells} of ${d.lit} lit cells differ (${LIST} at the most)`);
  } else if (part === 'back') {
    const go = homeAgain();
    const one = see(60, 20, { before: SOON, ...listed });
    const other = see(60, 20, { before: 40, far: 10, farFps: 4, ...listed, go });
    const { root, rails } = other.state.cosmos;
    const { dot } = other.me;
    assert.ok(other.me.home && root.cam.z === 1 / root.apart, 'he has been in a galaxy and is home');
    const per = Math.max(w, 2 * h);
    const [x, y] = [w / 2 + (rails.matterX[dot] - 0.5) * per, h / 2 + (rails.matterY[dot] - 0.25) * per];
    let far = 0;
    for (let i = 0; i < one.px.length; i += 1) if (one.px[i] !== other.px[i] && Math.max(Math.abs((i % w) - x), Math.abs(Math.floor(i / w) - y)) > 20) far += 1;
    assert.equal(far, 0, `home from a galaxy ${far} cells differ away from the ticks round it`);
    console.log('home from a galaxy only the ticks round it differ');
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
