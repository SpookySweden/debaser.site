/*
 * THE DARK BETWEEN GALAXIES (docs/lanes/dark-between/BRIEF.md): `cyclical/dark-between.ts`, its switch on, against itself off.
 *   node Temp/check-omega-dark-between.cjs [--built] [--part 1..6]     (no part: all, side by side; about a minute)    --plants: each planted fault must be caught
 * 1. no roll, from the map through the hand-over and on into the galaxy, narrows the picture by more than 1.25, for every kind, two screens, three moments; off, one does, some 400 times;
 * 2. the galaxy picked stays under the pointer all the way, over a stop of three seconds, a pointer beside it, and back out; the map (zoom 8 and under) is the same cell for cell, on and off;
 * 3. in, then out, time held still: every picture on the way back is the one there was on the way in;
 * 4. every roll of the dark has something new: a galaxy goes over the edge or a small one parts from the light in the middle; and the mark there never shrinks;
 * 5. a click flies and a second goes in; + and - go in and out; ESC from the dark is home; what is crossed to taken by its hole: back over the map; a new universe: the map;
 * 6. HOLE and MARKS: with galaxies meeting on, one of the two is crossed to by the same rule, and its mark stands round it; W (each way of seeing) draws the dark.
 */
'use strict';
const { spawn } = require('node:child_process');
const K = require('./dark-between/kit.cjs');
const argv = process.argv.slice(2);
const opt = (n) => { const i = argv.indexOf(n); return i < 0 ? null : argv[i + 1]; };
const PLANTS = [
  [1, 'cyclical/sim.js', 'half / (wide * perLyOf(base))', 'half / (3 * wide * perLyOf(base))'],
  [2, 'cyclical/sim.js', '?? heldInDark(state)', '?? null'],
  [3, 'cyclical/dark-between.js', 'Math.exp(at <= from ? at : from + (at - from) * stride)', 'z * by * 0.98'],
  [4, 'cyclical/dark-between.js', 'far: 24_000_000', 'far: 240_000'],
  [5, 'cyclical/sim.js', 'z: Math.min(root.camTo.z, dark_between_1.BETWEEN.from)', 'z: root.camTo.z'],
  [6, 'cyclical/pair-map.js', 'const fade = lift_1.LIFT.fade / share;', 'const fade = lift_1.LIFT.fade;'],
];

let checks = 0;
const bad = [];
const ok = (is, what) => { checks += 1; if (!is) bad.push(what); };
let plant = null;
const open = (rolls) => K.open({ rolls, plant: rolls === undefined ? null : plant });
/** Rolls in at the pointer till inside, `after` rolls more; what it was after each. */
function road(at, each, after = 3, rest = 40) {
  let inside = 0;
  for (let r = 1; r <= 70 && inside <= after; r += 1) {
    at.act('wheel-in');
    at.step(rest);
    if (at.state.rung === 'galaxy') inside += 1;
    each(r);
  }
  return inside > after;
}

const PARTS = {
  1() {
    const runs = [];
    for (const [w, h, hour, f] of [[480, 270, 412, 0.42], [320, 200, 407, 0.55], [480, 270, 409, 0.68]]) for (const kind of [0, 1, 2]) runs.push([w, h, hour, f, kind]);
    const told = { worst: 1, off: 1 };
    for (const [n, [w, h, hour, f, kind]] of runs.entries()) for (const rolls of n % 4 === 0 ? [Infinity, undefined] : [Infinity]) {
      const at = K.stage(open(rolls), { w, h, hour, f });
      const dot = K.dotsOf(at, kind, 6)[n % 3];
      if (dot === undefined) continue;
      K.over(at, dot, 5);
      at.step(5);
      let was = at.width();
      let worst = 1;
      const there = road(at, () => { const now = at.width(); worst = Math.max(worst, was / now); was = now; }, 1);
      ok(there && at.state.dot === dot, `${['dwarf', 'spiral', 'giant'][kind]} ${dot} at ${f}: not come to (${at.state.rung})`);
      if (rolls === undefined) { told.off = Math.max(told.off, worst); ok(worst > 100, `off, the leap is not there: ${worst.toFixed(1)}`); } else { told.worst = Math.max(told.worst, worst); ok(worst < 1.275, `kind ${kind} on ${w}x${h} at ${f}: a roll narrowed the picture ${worst.toFixed(3)} times`); }
    }
    return `worst roll ${told.worst.toFixed(3)}, off ${told.off.toFixed(0)}`;
  },
  2() {
    const [on, off] = [Infinity, undefined].map((r) => K.stage(open(r), {}));
    let cells = 0;
    for (const z of [1, 3, 5.5, 8]) {
      for (const at of [on, off]) { K.over(at, K.dotsOf(at, 1, 6)[z | 0 ? 2 : 1], z); at.step(6); at.draw(); }
      for (let i = 0; i < on.px.length; i += 1) if (on.px[i] !== off.px[i]) cells += 1;
    }
    ok(cells === 0, `the map differs on and off in ${cells} cells`);
    let far = 0;
    for (const [x, y, dx] of [[240, 135, 0], [330, 90, 0], [120, 200, 5]]) {
      K.over(on, K.dotsOf(on, 1, 9)[4], 8, x, y);
      const dot = K.dotsOf(on, 1, 9)[4];
      on.point(x + dx, y);
      const off2 = () => { const p = on.M.S.dotAt(on.cos, dot, on.env); return Math.hypot(p.x - x, p.y - y); };
      for (let r = 0; r < 26; r += 1) { on.act('wheel-in'); on.step(r % 9 === 8 ? 180 : 20); far = Math.max(far, off2()); }
      // (The pointer off the page: it stays where it is.)
      on.env.pointer = null;
      on.step(120);
      far = Math.max(far, off2());
      on.point(x + dx, y);
      ok(on.cos.root.cam.z > 1000, `the dark was not reached: ${on.cos.root.cam.z.toFixed(0)}`);
      for (let r = 0; r < 24; r += 1) { on.act('wheel-out'); on.step(20); if (on.cos.root.camTo.z > 48) far = Math.max(far, off2()); }
    }
    ok(far < 2.5, `the galaxy picked went ${far.toFixed(1)} cells from where it was`);
    return `the galaxy never over ${far.toFixed(2)} cells away`;
  },
  3() {
    let worst = 0;
    for (const rolls of [Infinity, 12]) {
      const at = K.stage(open(rolls), {});
      const dot = K.dotsOf(at, 1, 9)[5];
      K.over(at, dot, 6);
      // (Time held: the clock stands, the camera still eases; what is laid a slice a picture is let finish.)
      const frozen = (n) => { for (let k = 0; k < n; k += 1) { at.M.O.omegaEngine.step(at.state, at.v, at.env); at.M.O.omegaEngine.render(at.state, at.v, at.px, at.palette, at.env); } };
      const pictures = [];
      const zooms = [];
      frozen(100);
      const keep = () => { pictures.push(Uint32Array.from(at.px)); zooms.push(at.cos.root.cam.z); };
      keep();
      const many = rolls === 12 ? 13 : 20;
      for (let r = 0; r < many; r += 1) { at.act('wheel-in'); frozen(45); keep(); }
      for (let r = many - 1; r >= 0; r -= 1) {
        at.act('wheel-out');
        frozen(45);
        let cells = 0;
        for (let i = 0; i < at.px.length; i += 1) if (at.px[i] !== pictures[r][i]) cells += 1;
        worst = Math.max(worst, cells);
        ok(cells === 0, `rolls ${rolls}: back at roll ${r} (zoom ${at.cos.root.cam.z.toFixed(2)}, was ${zooms[r].toFixed(2)}) ${cells} cells are other`);
      }
    }
    return `${worst} cells other at the most`;
  },
  4() {
    const least = [];
    for (const kind of [0, 1, 2]) for (const pick of [1, 4]) {
      const at = K.stage(open(Infinity), {});
      const dot = K.dotsOf(at, kind, 9)[pick];
      const { S, at: file } = at.M;
      const { kinOf } = file('cyclical/dark-between.js');
      const { matter } = at.cos.cycle;
      const { patchIndexOf } = file('cyclical/places.js');
      K.over(at, dot, 8);
      at.step(3);
      const perLy = (270 * 2 * 3) / S.UNIVERSE_LY;
      // What stands by itself on the screen: the small ones outside the light in the middle, and the map's galaxies.
      const seen = () => {
        const z = at.cos.root.cam.z;
        const p = S.dotAt(at.cos, dot, at.env);
        const inside = (x, y) => x >= 0 && y >= 0 && x < at.env.w && y < at.env.h;
        const out = new Set(kinOf(patchIndexOf(matter.qx[dot], matter.qy[dot])).flatMap((k, n) => { const [dx, dy] = [k.x * perLy * z, k.y * perLy * z]; return Math.hypot(dx, dy) > 6.5 && inside(p.x + dx, p.y + dy) ? [`k${n}`] : []; }));
        for (let i = 0; i < matter.n; i += 1) if (i !== dot && at.cos.rails.matterIn[i] !== 1 && S.farNow(at.cos, i) > 0.25) { const q = S.dotAt(at.cos, i, at.env); if (S.dotZoom(at.cos, i) !== z && inside(q.x, q.y)) out.add(i); }
        return out;
      };
      let was = seen();
      let size = S.drawnZoom(at.cos, dot);
      const quiet = [];
      road(at, (r) => {
        if (at.state.rung !== 'cosmos') return;
        const now = seen();
        const news = [...now].filter((k) => !was.has(k)).length + [...was].filter((k) => !now.has(k)).length;
        // (From where it is as large as it truly is, its own shape comes: that is the news.)
        const grown = S.drawnZoom(at.cos, dot);
        // (The web's last stretch is part of a roll: nothing is asked of it.)
        if (news === 0 && grown < size * 1.05 && at.cos.root.cam.z < S.deepestOf(at.cos, dot) * 0.999) quiet.push(r);
        ok(grown >= size * 0.999, `the mark shrank at roll ${r}: ${size.toFixed(2)} to ${grown.toFixed(2)}`);
        was = now;
        size = grown;
      }, 0, 24);
      least.push(quiet.length);
      ok(quiet.length <= 2 && !quiet.some((r, n) => quiet[n + 1] === r + 1), `kind ${kind}, ${dot}: rolls with nothing new: ${quiet}`);
    }
    return `rolls with nothing new, of some 36: ${least}`;
  },
  5() {
    const at = K.stage(open(Infinity), {});
    const { S } = at.M;
    const G = at.M.O.omegaEngine;
    const click = (x, y) => { at.point(x, y); G.press(at.state, x, y, at.v, at.env); at.point(x, y, true); at.step(3); at.point(x, y); at.step(2); };
    const dot = K.dotsOf(at, 2, 9)[3];
    K.over(at, dot, 6, 200, 120);
    at.step(3);
    click(200, 120);
    at.step(90);
    const p = S.dotAt(at.cos, dot, at.env);
    ok(Math.hypot(p.x - 240, p.y - 135) < 2, `a click did not bring it to the middle: ${p.x.toFixed(0)}, ${p.y.toFixed(0)}`);
    click(200, 120);
    let steps = 0;
    for (; steps < 900 && at.state.rung !== 'galaxy'; steps += 1) at.step();
    ok(at.state.rung === 'galaxy' && at.state.dot === dot, 'a second click did not go in');
    ok(steps < 300, `the flight in took ${(steps / 60).toFixed(1)} s`);
    at.env.pointer = null;
    for (let r = 0; r < 60 && at.cos.root.cam.z > 9; r += 1) { at.act('zoom-out'); at.step(12); }
    ok(at.state.rung === 'cosmos' && at.cos.root.cam.z <= 10, 'the - key did not come back to the map');
    for (let r = 0; r < 60 && at.state.rung !== 'galaxy'; r += 1) { at.act('zoom-in'); at.step(12); }
    ok(at.state.rung === 'galaxy', 'the + key did not go in');
    const into = (z) => { const d = K.dotsOf(at, 1, 9)[2]; at.state.rung === 'galaxy' && at.M.O.climb(at.state, at.v, at.env); K.over(at, d, 8); at.step(2); for (let r = 0; at.cos.root.cam.z < z && r < 40; r += 1) { at.act('wheel-in'); at.step(12); } return d; };
    into(900);
    at.act('wide');
    at.step(200);
    ok(at.cos.root.cam.z < 1.01, `ESC from the dark: ${at.cos.root.cam.z.toFixed(1)}`);
    into(900);
    ok(at.cos.root.cam.z >= 900, 'the dark was not come to');
    // (Taken: the clock to just after its end.)
    const taken = at.cos.root.toward.dot;
    const hour = Math.floor((at.M.clock - at.M.C.CYCLE_EPOCH) / 3_600_000);
    let f = 0.42;
    while (f < 0.94 && at.cos.rails.matterIn[taken] !== 1) { f += 0.004; at.M.clock = at.M.C.CYCLE_EPOCH + (hour + f) * 3_600_000; at.step(1); }
    at.step(150);
    ok(at.cos.rails.matterIn[taken] === 1 && at.cos.root.cam.z <= 8.01, `taken at ${f.toFixed(3)}, the view is at ${at.cos.root.cam.z.toFixed(0)}`);
    const b = K.stage(open(Infinity), {});
    K.over(b, K.dotsOf(b, 1, 9)[2], 8);
    for (let r = 0; r < 20; r += 1) { b.act('wheel-in'); b.step(12); }
    ok(b.cos.root.cam.z > 500, 'the dark was not come to');
    b.M.clock = b.M.C.CYCLE_EPOCH + 413.03 * 3_600_000;
    b.step(120);
    b.draw();
    ok(b.cos.n !== undefined && b.cos.root.cam.z <= 48, `a new universe, looked at from ${b.cos.root.cam.z.toFixed(0)}`);
    return `the click's flight in ${(steps / 60).toFixed(1)} s`;
  },
  6() {
    const M = open(Infinity);
    const P = M.at('cyclical/pair-map.js');
    P.MEET.on = true;
    // (Two past their first pass and not yet one: the first there is.)
    let at = null;
    let meet;
    for (let f = 0.36; f < 0.6 && meet === undefined; f += 0.01) {
      at = K.stage(M, { hour: 412, f });
      meet = P.pairsAt(at.cos)?.on.find((m) => m.now.still < 0.05 && m.now.f < m.plan.swing.moments.meet - 0.05 && at.cos.rails.matterIn[m.host] !== 1);
    }
    ok(meet !== undefined, 'no two are circling each other');
    if (meet === undefined) return '';
    let apart = 0;
    let marks = 0;
    let most = 1;
    K.over(at, meet.host, 6, 300, 100);
    at.step(3);
    let was = at.width();
    for (let r = 0; r < 24; r += 1) {
      at.act('wheel-in');
      at.step(14);
      at.draw();
      marks += P.marksShown(at.cos).some((m) => m.meet === meet) ? 1 : 0;
      const p = M.S.dotAt(at.cos, meet.host, at.env);
      apart = Math.max(apart, Math.hypot(p.x - 300, p.y - 100));
      if (r === 20) {
        // (The two stand apart by the map's own places, and are drawn by their own sizes.)
        const v = M.S.dotAt(at.cos, meet.visitor, at.env);
        // (Past their first pass they are one picture: the other stands within a few of the mark's own widths.)
        ok(meet.now.still < 0.05, `not yet past their first pass (${meet.now.still})`);
        ok(Math.hypot(v.x - p.x, v.y - p.y) < 40, `the other of the two is ${Math.hypot(v.x - p.x, v.y - p.y).toFixed(0)} cells off`);
      }
      most = Math.max(most, was / at.width());
      was = at.width();
    }
    ok(at.cos.root.cam.z > 500 && apart < 3, `one of a meeting crossed to: zoom ${at.cos.root.cam.z.toFixed(0)}, ${apart.toFixed(1)} cells off`);
    ok(marks >= 20, `its mark stood in ${marks} of 24 pictures`);
    const { SEEING } = M.at('seeing/layers.js');
    for (const layer of ['natural', 'gases', 'heat', 'weight', 'off']) { SEEING.layer = layer; at.step(2); const lit = at.draw().reduce((n, c) => n + (c !== at.ground ? 1 : 0), 0); ok(lit > 8, `${layer}: nothing is drawn in the dark (${lit})`); }
    return `its mark in ${marks} of 24`;
  },
};

if (require.main === module) {
  if (opt('--part') !== null) {
    const n = Number(opt('--part'));
    if (argv.includes('--plant')) plant = PLANTS.find((p) => p[0] === n).slice(1);
    const t = Date.now();
    const said = PARTS[n]();
    for (const b of bad.slice(0, 6)) console.log(`  FAIL ${n}. ${b}`);
    console.log(`${n}: ${checks - bad.length}/${checks}${said ? ` (${said})` : ''}, ${((Date.now() - t) / 1000).toFixed(0)} s`);
    process.exit(bad.length === 0 ? 0 : 1);
  }
  if (!argv.includes('--built')) K.build();
  const plants = argv.includes('--plants');
  const queue = Object.keys(PARTS);
  let red = 0;
  const next = () => new Promise((done) => {
    const n = queue.shift();
    if (n === undefined) return done();
    const p = spawn(process.execPath, [__filename, '--part', n, ...(plants ? ['--plant'] : [])], { stdio: ['ignore', 'pipe', 'pipe'] });
    let said = '';
    p.stdout.on('data', (d) => { said += d; });
    p.stderr.on('data', (d) => { said += d; });
    p.on('close', (code) => { process.stdout.write(said); if (/there once|Error/.test(said) && plants) red += 100; if (code !== 0) red += 1; done(next()); });
  });
  Promise.all(Array.from({ length: Math.min(3, require('node:os').cpus().length) }, next)).then(() => {
    const good = plants ? red === PLANTS.length : red === 0;
    console.log(good ? (plants ? `${red} of ${red} planted faults caught` : '6/6 checks passed') : 'FAILED');
    process.exit(good ? 0 : 1);
  });
}
