/**
 * THE HOLE IS FAR (docs/lanes/hole-is-far/BRIEF.md): its claims, each with a planted fault that must be seen red.
 *   node Temp/check-omega-hole-far.cjs             every part, side by side, each in a process of its own (about a minute)
 *   node Temp/check-omega-hole-far.cjs --plants    each part with its faults planted: red is right
 *   node Temp/check-omega-hole-far.cjs --part suns [--plant 0]
 * The switch is as each part asks, whatever ships; that it ships ON, all of the way, is asked too (2026-12-24).
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawn } = require('node:child_process');
const K = require('./hole-far/kit.cjs');
const LY = 23;
const say = (...a) => console.log(' ', ...a);
const same = (a, b) => { let n = 0; for (let i = 0; i < a.length; i += 1) if (a[i] !== b[i]) n += 1; return n; };
/** True black near a cell. */
const blackBy = (p, c, r) => { let n = 0; for (let y = Math.max(0, Math.floor(c.y - r)); y < Math.min(p.h, c.y + r); y += 1) for (let x = Math.max(0, Math.floor(c.x - r)); x < Math.min(p.w, c.x + r); x += 1) if (p.px[y * p.w + x] === 0xff000000) n += 1; return n; };
/** The wheel, `n` rolls, where the pointer is, the picture having got there. */
const roll = (p, way, n = 1, settle = 40) => { for (let k = 0; k < n; k += 1) { p.act(way); p.step(4); } p.step(settle); };
/** Beside its nearest sun, the pointer on the heart. */
function atNearest(p) { K.stand(p, K.nearest(p)[0].k, { aside: 0.3 }); const c = K.heartCell(p); p.env.pointer = { x: Math.round(c.x), y: Math.round(c.y), down: false }; return c; }

const PARTS = {
  /** No dark cell, no disc and no ring of the hole, from any sun; the law: true size over true distance. */
  suns: { plants: [['starfieldplus/hole-far.ts', 'hole.truly === undefined ? grandRadius(hole.r) : drawnIn(', 'hole.truly !== undefined ? grandRadius(hole.r) : drawnIn('], ['cyclical/places.ts', '3.1215e-13', '3.1215e-6']], run(plant) {
    const L = K.open({ on: true, plant });
    const { grand } = L.of('starfieldplus/grand');
    let asked = 0;
    for (const [kind, nth] of [['spiral', 3], ['giant', 3]]) {
      const p = K.into(L, { kind, nth, hour: 20 });
      const list = K.nearest(p);
      assert.ok(p.heart().truly, 'a great hole with its true size');
      const suns = p.heart().truly.dark * LY / 3.1215e-13 / (Math.sqrt(27) / 2);
      assert.ok(suns > 1e5 && suns < 1e12, `weighs ${suns} suns`);
      for (const { k, d } of [...list.slice(0, 7), list[20], list[60], list[150]]) {
        K.stand(p, k);
        const c = K.heartCell(p);
        assert.ok(c.ahead, 'the heart is ahead');
        assert.equal(blackBy(p, c, 30), 0, `${kind}: a dark cell by the heart from sun ${k}, ${d.toFixed(0)} units off`);
        assert.equal(grand.drawn, false, `${kind}: the hole is drawn from sun ${k}`);
        assert.equal(grand.on, false, `${kind}: the sky is bent from sun ${k}`);
        asked += 1;
      }
      const cells = (p.heart().truly.dark * p.camera().focal) / list[0].d;
      assert.ok(cells < 1e-3, `from the nearest sun its dark is ${cells} cells`);
      say(kind, 'weighs', suns.toExponential(2), 'suns; from its nearest sun its dark is', cells.toExponential(1), 'cells');
    }
    say(asked, 'suns asked');
  } },
  /** In at the middle: 1.25 a roll, the heart under the pointer, the corner falling every roll, the rolls counted; then out, every cell given back. */
  way: { plants: [['starfieldplus/framing.ts', 'visit.heart.truly !== undefined || !grandly(state)) return null', '!grandly(state)) return null'], ['cyclical/dive.ts', 'if (visit.heart?.truly !== undefined) return Math.max', 'if (visit.heart?.truly === null) return Math.max'], ['starfieldplus/framing.ts', 'visit.heart !== undefined ? heartGear(visit.heart)', 'visit.heart !== undefined ? 1']], run(plant) {
    const L = K.open({ on: true, plant });
    const p = K.into(L, { nth: 3, hour: 20 });
    atNearest(p);
    // (Motion off: each picture is of the place alone, so in and out can be laid side by side.)
    p.env.still = true;
    // (Come to, the view goes slowly round by itself, as it always has: held.)
    // (...and the sky's own clocks stood at one moment, the view turned as it was: it goes slowly round by itself, as it always has.)
    const shot = () => { if (yaw !== null) { p.sky.visit.yaw = yaw; p.step(1); } Object.assign(p.sky, { t: 40, clock: 40, heldT: 0 }); return p.draw(); };
    p.step(2);
    const { x, y } = K.heartCell(p);
    let yaw = null;
    p.env.pointer = { x: Math.round(x), y: Math.round(y), down: false };
    assert.equal(p.said().split(' · ')[0], '5,520 LY TO THE HEART', 'the corner beside the nearest sun');
    // The hand-over from the sun's visit to the heart's: one roll in and out, and one stands where one stood, turned as one was.
    const before = { ...p.camera() };
    p.act('wheel-in'); p.step(1); assert.ok(p.sky.visit.heart !== undefined, 'the first roll goes to the heart');
    p.act('wheel-out'); p.step(1);
    { const c = p.camera(), h = K.heartCell(p); assert.ok(Math.hypot(c.x - before.x, c.y - before.y, c.z - before.z) < 2 && c.fx * before.fx + c.fy * before.fy + c.fz * before.fz > 1 - 1e-4 && Math.hypot(h.x - x, h.y - y) < 0.3, 'nothing jumps as the heart is taken up'); p.env.pointer = { x: Math.round(h.x), y: Math.round(h.y), down: false }; }
    const [x1, y1] = [K.heartCell(p).x, K.heartCell(p).y];
    yaw = p.sky.visit.yaw;
    const pics = [];
    const figure = () => { const m = /^([\d,.]+) (LY|AU) TO THE HEART/.exec(p.said() ?? ''); return m === null ? (/^AT THE HEART/.test(p.said() ?? '') ? 0 : NaN) : Number(m[1].replace(/,/g, '')) / (m[2] === 'AU' ? 63_241 : 1); };
    let was = [p.off(), figure()];
    assert.ok(Math.abs(was[1] - 5520) <= 20, `the corner goes on from there: ${p.said()}`); // (From the camera now, a little beside the sun.)
    let rolls = 0;
    pics.push(shot().slice());
    for (; rolls < 130 && figure() !== 0; rolls += 1) {
      p.act('wheel-in');
      if (yaw === null) yaw = p.sky.visit.yaw;
      p.sky.visit.yaw = yaw;
      p.step(1);
      const now = [p.off(), figure()];
      assert.ok(p.sky.visit.heart !== undefined, `roll ${rolls + 1} goes to the heart`);
      assert.ok(Math.abs(was[0] / now[0] - 1.25) < 1e-6, `roll ${rolls + 1} goes ${was[0] / now[0]} times nearer`);
      // (The figure is the true distance, to its own rounding, on every roll.)
      if (now[1] !== 0) assert.ok(Math.abs(now[1] / (now[0] * LY) - 1) < 0.06, `roll ${rolls + 1}: the corner says ${p.said()}, truly ${now[0] * LY} LY`);
      assert.ok(now[1] < was[1], `roll ${rolls + 1}: the corner says ${p.said()}, before it ${was[1]} LY`);
      if (p.sky.visit.shown > 4) { const c = K.heartCell(p); assert.ok(Math.hypot(c.x - x1, c.y - y1) < 0.01, `roll ${rolls + 1}: the heart stands ${Math.hypot(c.x - x1, c.y - y1)} cells off the pointer`); }
      if (rolls % 6 === 5) pics.push(shot().slice());
      was = now;
    }
    assert.equal(figure(), 0, 'AT THE HEART');
    assert.ok(rolls >= 80 && rolls <= 96, `${rolls} rolls`);
    say(rolls, 'rolls from the nearest sun to AT THE HEART');
    let back = rolls, worst = 0;
    while (back > 0) { p.act('wheel-out'); p.sky.visit.yaw = yaw; p.step(1); back -= 1; if (back % 6 === 0) { const n = same(shot(), pics[back / 6]); worst = Math.max(worst, n); assert.ok(n === 0, `back at roll ${back}, ${n} cells are not what they were`); } }
    say('out again: every cell of', pics.length, 'pictures given back');
  } },
  /** Straight in from the web, the pointer on the galaxy: one lands on a sun, as today, not on the long way to the hole. */
  dive: { plants: [['cyclical/road.ts', 'if (spot !== undefined && spot.x === 0 && spot.y === 0 && spot.z === 0) return false;', ''], ['cyclical/road.ts', 'if (visit.pick !== undefined && Math.hypot(at.x - visit.pick.x, at.y - visit.pick.y) <= ROAD.moved) return false;', ''], ['starfieldplus/flights.ts', 'was.planet === planet && was.heart?.truly === undefined', 'was.planet === planet'], ['cyclical/scene-live.ts', 'zoom: visit.heart?.truly === undefined ? visit.zoom : 1', 'zoom: visit.zoom']], run(plant) {
    for (const nth of [3, 6]) {
      const ends = [false, true].map((on) => {
        const p = K.into(K.open({ on, plant: on ? plant : null }), { nth, hour: 20 });
        const m = p.L.of('cyclical/road').middleCell(p.sky);
        p.env.pointer = { x: Math.round(m.x), y: Math.round(m.y), down: false };
        for (let n = 0; n < 120 && (p.sky.visit.spot !== undefined || p.sky.visit.shown > 1); n += 1) { p.act('wheel-in'); p.step(5); if (p.sky.visit.heart !== undefined) break; }
        // (A rest, and on: the pointer has not moved, so it is still the sun one means.)
        p.step(200); p.act('wheel-in'); p.step(5);
        return p;
      });
      const [a, b] = ends.map((p) => p.sky.visit);
      assert.ok(b.heart === undefined && b.spot === undefined && b.shown <= 1.01, `galaxy ${nth}: straight in, it goes to ${b.heart ? 'the hole' : 'a place'}`);
      assert.equal(b.system, a.system, `galaxy ${nth}: the same sun as today`);
      say('galaxy', nth, ': lands on', ends[1].sky.systems[b.system].name, 'as today');
    }
    // And off the way to the hole again, to the sun one set off from: its own arrival, not the hole's zoom.
    const p = K.into(K.open({ on: true, plant }), { nth: 3, hour: 20 });
    const c = atNearest(p), k = p.sky.visit.system;
    roll(p, 'wheel-in', 6);
    assert.ok(p.sky.visit.heart !== undefined, 'on the way to the hole');
    assert.equal(p.L.of('cyclical/scene-live').galaxyOut(p.sky, 0, null, null).visit.zoom, 1, 'a scene saved on the way opens beside the sun');
    p.L.of('starfieldplus/sim').goTo(p.sky, k, p.gv());
    let most = 0;
    for (let n = 0; n < 600; n += 1) { p.step(); most = Math.max(most, p.off()); }
    assert.ok(most < 300 && p.sky.visit.shown <= 1.01 && p.sky.visit.arrive >= 1, `to the sun beside it from the way in: as far off as ${most.toFixed(0)} units`);
    say('and back to its sun from the way in: never farther than', most.toFixed(0), 'units', c.ahead ? '' : '');
  } },
  /** On no way into a galaxy, at no roll, is more than half of the sky black (seen on the built page on 24 December: cycle 472, a giant, a click at 750, 450: all of it was). */
  black: { plants: [['cyclical/structure.ts', 'HOLE_FAR.on && spec.heart !== null ? lay.holes', 'HOLE_FAR.on && spec.heart === null ? lay.holes']], run(plant) {
    const L = K.open({ on: true, plant });
    for (const [cycle, kind, suns, nth, pointers] of [[472, 'giant', 172e6, 0, [[187, 112], [240, 135], [200, 140], [280, 120]]], [471, 'giant', 172e6, 0, [[240, 135], [280, 120]]], [144, 'giant', null, 3, [[240, 135], [187, 112]]], [144, 'spiral', null, 3, [[240, 135], [187, 112]]]]) for (const [x, y] of pointers) {
      const p = K.into(L, { cycle, kind, suns, nth, hour: 30, w: 480, h: 270 });
      p.env.pointer = { x, y, down: false };
      let worst = [0, 0];
      for (let r = 1; r <= 60; r += 1) {
        p.act('wheel-in');
        for (let k = 0; k < 3; k += 1) { p.step(2); const share = K.blacks(p.draw(), p.w).n / p.px.length; if (share > worst[0]) worst = [share, r]; }
        // (Once at a world or down at a sun the way into the galaxy is done.)
        if (p.sky.visit === null || (p.sky.visit.spot === undefined && p.sky.visit.shown < 1)) break;
      }
      say(`cycle ${cycle}, ${kind}, pointer ${x}, ${y}: at the most ${(worst[0] * 100).toFixed(1)}% of the sky black`);
      assert.ok(worst[0] <= 0.5, `cycle ${cycle}, ${kind}, pointer ${x}, ${y}: ${(worst[0] * 100).toFixed(1)}% of the sky black at roll ${worst[1]}`);
    }
  } },
  /** One number for how long the way is: half, a quarter; the corner starts and ends the same. */
  length: { plants: [['starfieldplus/hole-far.ts', '(drawn / gulf) ** (1 / HOLE_FAR.way)', '(drawn / gulf)']], run(plant) {
    const got = [0.5, 0.25].map((way) => {
      const L = K.open({ on: true, way, plant });
      const p = K.into(L, { nth: 3, hour: 20 });
      atNearest(p);
      p.env.still = true; p.step(2);
      assert.equal(p.said().split(' · ')[0], '5,520 LY TO THE HEART');
      const c = K.heartCell(p);
      p.draw();
      assert.equal(blackBy(p, c, 30), 0, `way ${way}: a dark cell from the nearest sun`);
      let rolls = 0, last = '';
      while (rolls < 130 && !/^AT THE HEART/.test(p.said())) { last = p.said(); p.act('wheel-in'); p.step(1); rolls += 1; }
      const au = /^([\d.]+) AU/.exec(last);
      assert.ok(au !== null && Number(au[1]) < 6, `way ${way}: the last figure before the heart is ${last}`);
      say('way', way, ':', rolls, 'rolls; the last figure', last);
      return rolls;
    });
    assert.ok(Math.abs(got[0] - 44) <= 3 && Math.abs(got[1] - 22) <= 3, `rolls ${got}`);
  } },
  /** Come to by the key: the same place before the hole as today, and the hole with all that is round it today's, cell for cell. */
  arrival: { plants: [['starfieldplus/draw-behind.ts', 'radiiOff(own * (hole.giant === true ? heartGear(hole) : 1), 1)', 'radiiOff(own, 1)'], ['starfieldplus/step-visit.ts', 'const off = visit.heart?.truly === undefined ? 0 :', 'const off = visit.heart?.truly !== undefined ? 0 :'], ['starfieldplus/draw-behind.ts', 'unit: 1 / heartGear(jetsOf)', 'unit: 1']], run(plant) {
    const seen = [false, true].map((on) => {
      const L = K.open({ on, plant: on ? plant : null });
      const DB = L.of('starfieldplus/grand'); DB.CARE.on = false;
      return ['spiral', 'giant'].map((kind) => {
        const p = K.into(L, { kind, nth: 3, hour: 20, values: { stars: 0, galaxy: 0, nebulae: 0, moments: 0 } });
        const g = p.sky, S = L.of('starfieldplus/sim');
        K.stand(p, K.nearest(p)[0].k);
        S.goToHeart(g, K.nearest(p)[0].k, p.gv());
        p.step(900);
        // (Today's hole draws near again picture by picture, once one has left the sun: `faraway.ts`.)
        for (let n = 0; n < 60; n += 1) { p.step(); p.draw(); }
        assert.ok(g.visit !== null && g.visit.heart !== undefined && g.visit.arrive >= 1, 'arrived');
        // (The hole alone, with its stars, streams and jets, laid on an empty sheet as it is drawn. What lies behind it is truly elsewhere now.)
        const A = L.of('starfieldplus/around'), J = L.of('starfieldplus/jets'), { drawAround } = A, { drawGrand } = DB, { drawJets } = J;
        const sheet = new Uint32Array(p.w * p.h), jet = new Uint32Array(p.w * p.h);
        DB.drawGrand = (px, w, h, look, ink) => { const own = { ...look }; drawAround(sheet, w, h, own, true); drawGrand(sheet, w, h, own); drawAround(sheet, w, h, own, false); return drawGrand(px, w, h, look, ink); };
        J.drawJets = (px, w, h, camera, look) => { drawJets(jet, w, h, camera, look); return drawJets(px, w, h, camera, look); };
        const pics = [], at = [];
        for (const [zoom, yaw, pitch] of [[1, 0.4, -0.3], [2.5, 2, -0.16], [0.5, 4, -0.5], [0.21, 1, 0.2]]) {
          const fix = () => Object.assign(g.visit, { zoom, shown: zoom, yaw, pitch, swing: 0, behind: false, arrive: 1 });
          for (let n = 0; n < 4; n += 1) { fix(); p.step(); }
          g.clock = 40; g.t = 40;
          sheet.fill(0); jet.fill(0);
          p.draw();
          pics.push(Uint32Array.from([...sheet, ...jet]));
          at.push([DB.grand.far, DB.grand.hx, DB.grand.hy]);
        }
        return { pics, at, p, kind };
      });
    });
    for (const n of [0, 1]) seen[0][n].pics.forEach((px, k) => {
      const [a, b] = [seen[0][n].at[k], seen[1][n].at[k]];
      a.forEach((v, i) => assert.ok(Math.abs(v - b[i]) < 1e-3, `${seen[0][n].kind} view ${k}: stands at ${b}, today ${a}`));
      const lit = px.filter((c) => c !== 0).length;
      assert.ok(lit > 2000, `there is a hole to see (${lit} cells)`);
      const differ = same(px, seen[1][n].pics[k]);
      if (process.env.SHOW) K.png(`${process.env.SHOW}/arrive-${n}-${k}.png`, seen[0][n].p, [px, seen[1][n].pics[k]], 2);
      say(seen[0][n].kind, 'view', k, ':', lit, 'cells,', differ, 'differ');
      assert.equal(differ, 0, `${seen[0][n].kind} view ${k}: ${differ} cells are not today's`);
    });
  } },
  /** No more grains on the screen than today, from the same places; the crowd thickens toward the heart; the middle is the thickest of the sky. */
  crowd: { plants: [['cyclical/grains.ts', "const CUSP = 2.5;", "const CUSP = 0.2;"], ['cyclical/grains.ts', 'if (out.far[i] === 0) crowd.push(i);\n            break;\n          }\n          continue;\n        }\n        out.far[i] = farOf(i, FAR_BULGE', 'crowd.push(i);\n            break;\n          }\n          continue;\n        }\n        out.far[i] = farOf(i, FAR_BULGE'], ['cyclical/grains.ts', '{ ...out, dust, thick }', '{ ...out, dust }']], run(plant) {
    const places = [];
    const seen = [false, true].map((on) => {
      const L = K.open({ on, plant: on ? plant : null });
      L.of('starfieldplus/grand').CARE.on = false;
      const B = L.of('starfieldplus/body');
      const real = B.drawBody;
      let drawn = 0, stars = 0;
      B.drawBody = (...a) => (drawn = real(...a));
      // (Today's hole has stars of its own round it, 3,600 and three streams of 1,000 at the most, by how much of it is drawn: they are gone from there now.)
      const A = L.of('starfieldplus/around'), { grand } = L.of('starfieldplus/grand'), around = A.drawAround;
      A.drawAround = (px, w, h, look, behind, ink) => { if (behind && grand.on) stars += 6600 * look.part * Math.min(1, 26 / grand.far); return around(px, w, h, look, behind, ink); };
      const got = [];
      for (const [kind, nth] of [['spiral', 3], ['giant', 3]]) {
        const p = K.into(L, { kind, nth, hour: 20 });
        const list = K.nearest(p);
        for (const { k } of [list[0], list[3], list[30], list[90]]) for (const aside of [0.3, Math.PI]) { K.stand(p, k, { aside }); stars = 0; p.draw(); got.push(Math.round(drawn + stars)); }
        K.stand(p, list[0].k, { aside: 0.3 });
        const c = p.camera(), seen = new Float64Array(Math.ceil(p.w / 24) * Math.ceil(p.h / 24)), at = K.heartCell(p), gr = p.sky.portrait.grains;
        let mid = 0;
        for (let i = 0; i < gr.n; i += 1) { const [dx, dy, dz] = [gr.x[i] - c.x, gr.y[i] - c.y, gr.z[i] - c.z], d = dx * c.fx + dy * c.fy + dz * c.fz; if (d < 60) continue; const sx = p.w / 2 + ((dx * c.rx + dy * c.ry + dz * c.rz) / d) * c.focal, sy = p.h / 2 - ((dx * c.ux + dy * c.uy + dz * c.uz) / d) * c.focal; if (sx < 0 || sx >= p.w || sy < 0 || sy >= p.h) continue; seen[Math.floor(sy / 24) * Math.ceil(p.w / 24) + Math.floor(sx / 24)] += 1; if (Math.abs(sx - at.x) < 12 && Math.abs(sy - at.y) < 12) mid += 1; }
        const near = [-12, 0, 12].flatMap((a) => [-12, 0, 12].map((b) => Math.floor((at.y + a) / 24) * Math.ceil(p.w / 24) + Math.floor((at.x + b) / 24)));
        if (on) { const next = Math.max(...[...seen].filter((_, i) => !near.includes(i))); say(kind, 'from the nearest sun', mid, 'stand in the 24 cells round the heart, the next thickest place', next); assert.ok(mid > 1.2 * next, `${kind}: the middle is the most crowded of the sky (${mid}, elsewhere ${next})`); }
        const { x, y, z, n } = p.sky.portrait.grains;
        const within = (r) => { let c = 0; for (let i = 0; i < n; i += 1) if (Math.hypot(x[i], y[i], z[i]) < r) c += 1; return c; };
        got.push([kind, n, [240, 120, 60, 30, 10, 1].map(within)]);
        places.push({ x: x.slice(), y: y.slice(), z: z.slice(), far: p.sky.portrait.grains.far, tilt: L.of('starfieldplus/portrait').endPitchOf(p.sky.portrait, 1, 1.35) });
      }
      return got;
    });
    const [today, now] = seen;
    // The rest of the galaxy is as it was dealt: only the heart's own crowd was moved, and none that is seen from outside.
    for (const n of [0, 1]) {
      const [a, b] = [places[n], places[n + 2]];
      let [moved, out] = [0, 0];
      a.x.forEach((v, i) => { if (v === b.x[i] && a.y[i] === b.y[i] && a.z[i] === b.z[i]) return; moved += 1; if (a.far[i] > 0) out += 1; });
      say(moved, 'of', a.x.length, 'grains stand elsewhere than today');
      assert.ok(moved > 500 && moved < a.x.length * 0.12, `${moved} grains moved`);
      assert.equal(out, 0, 'one seen from outside was moved');
      assert.equal(a.tilt, b.tilt, 'the far view stands as it stood');
    }
    say('grains drawn today', JSON.stringify(today)); say('grains drawn now  ', JSON.stringify(now));
    const count = (l) => l.filter((v) => typeof v === 'number');
    assert.ok(Math.max(...count(now)) <= Math.max(...count(today)), `at the most ${Math.max(...count(now))} on the screen, today ${Math.max(...count(today))}`);
    assert.ok(count(now).reduce((a, b) => a + b) <= count(today).reduce((a, b) => a + b), 'over all views no more');
    for (const [kind, n, c] of now.filter((v) => typeof v !== 'number')) {
      assert.ok(n === today.find((v) => v[0] === kind)[1], 'as many grains made');
      for (let i = 1; i < 5; i += 1) assert.ok(c[i] / c[i - 1] > 0.5 && c[i] > 100, `${kind}: the crowd thickens all the way: ${c}`);
    }
  } },
  /** What stands where the hole hung: the galaxy's own light, climbing to one point, a thin lane of dust before it, no ring and no spike. */
  glow: { plants: [['starfieldplus/body.ts', 'haze: 1, lane: 0.45', 'haze: 0, lane: 0.45'], ['starfieldplus/body.ts', 'high: 0.0035, through', 'high: 0, through'], ['starfieldplus/draw-behind.ts', 'light: jets.light * (1 - beside) * wave, foot', 'light: jets.light * (1 - beside), foot']], run(plant) {
    const L = K.open({ on: true, plant });
    const J = L.of('starfieldplus/jets'), { drawJets } = J;
    let jets = 0;
    J.drawJets = (...a) => { const n = drawJets(...a); jets += n; return n; };
    for (const [kind, nth] of [['spiral', 2], ['giant', 3]]) {
      const p = K.into(L, { kind, nth, hour: 20, w: 480, h: 270, ground: 'black' });
      K.stand(p, K.nearest(p)[0].k, { aside: 0.35, rise: 0.05 });
      p.step(5); jets = 0; p.draw();
      assert.equal(jets, 0, `${kind}: ${jets} dots of a jet`);
      const c = K.heartCell(p);
      const light = (from, to) => { let [n, sum] = [0, 0]; for (let y = 0; y < p.h; y += 1) for (let x = 0; x < p.w; x += 1) { const d = Math.hypot(x - c.x, y - c.y); if (d < from || d >= to) continue; const q = p.px[y * p.w + x] || p.env.ground; n += 1; sum += ((q & 255) + ((q >>> 8) & 255) + ((q >>> 16) & 255)) / 3; } return sum / n; };
      const rings = [[0, 3], [3, 8], [8, 18], [18, 40], [40, 70]].map(([a, b]) => light(a, b));
      say(kind, 'light by how far from the heart:', rings.map((v) => v.toFixed(1)).join(' > '));
      for (let i = 1; i < rings.length; i += 1) assert.ok(rings[i - 1] > rings[i] * 1.05, `${kind}: its light climbs all the way in: ${rings.map((v) => v.toFixed(1))}`);
      assert.ok(rings[2] > 12, `${kind}: a glow, not single stars (${rings[2].toFixed(1)})`);
      // The lane: cells of the page's own colour, laid on purpose, in a band wider than high.
      let [n, x0, x1, ys] = [0, 999, 0, new Set()];
      p.px.forEach((q, i) => { if (q === p.env.ground) { n += 1; x0 = Math.min(x0, i % p.w); x1 = Math.max(x1, i % p.w); ys.add(Math.floor(i / p.w)); } });
      assert.ok(n > 100 && x1 - x0 > 4 * ys.size, `${kind}: a thin lane of dust (${n} cells, ${x1 - x0} wide, ${ys.size} high)`);
      say(kind, 'the lane:', n, 'cells,', x1 - x0, 'wide,', ys.size, 'high');
    }
  } },
  /** The whole galaxy from outside: its heart is light and crowd, no dark cell; and what is not the heart is as it was. */
  whole: { plants: [['starfieldplus/draw-bodies.ts', 'undark: state.holes.some((hole) => hole.giant === true && hole.truly !== undefined)', 'undark: false'], ['starfieldplus/draw-holes.ts', '&& (hole.truly === undefined || wave <= 0)) continue;', ') continue;']], run(plant) {
    for (const kind of ['spiral', 'giant']) {
      const pics = [false, true].map((on) => {
        const L = K.open({ on, plant: on ? plant : null });
        const p = K.into(L, { kind, nth: 3, hour: 20 });
        K.stand(p, K.nearest(p)[40].k);
        roll(p, 'zoom-in', 0); p.env.pointer = null;
        const S = L.of('starfieldplus/sim');
        const got = [];
        for (const share of [0.3, 0.42, 0.55, 0.8, 1]) {
          const v = p.sky.visit, G = L.of('starfieldplus/whereabouts');
          const g = G.starsOf(p.sky) / G.sunIn(p.sky), most = S.zoomMost(p.sky, v, p.gv()) / g;
          const zoom = 6 * (most / 6) ** share * g;
          for (let n = 0; n < 30; n += 1) { Object.assign(v, { zoom, shown: zoom }); p.step(); }
          p.draw();
          // (Its bright middle comes up with the wave, a little each roll, not all at once at its end.)
          assert.ok(!on || Number.isFinite(L.of('starfieldplus/draw-lists').heartAt.x) || p.sky.outer.p >= 0.55, `${kind}: no bright middle, ${p.sky.outer.p.toFixed(2)} of the way out`);
          const c = K.heartCell(p);
          let light = 0;
          for (let y = -1; y <= 1; y += 1) for (let x = -1; x <= 1; x += 1) { const q = p.px[(Math.floor(c.y) + y) * p.w + Math.floor(c.x) + x]; light += (q & 255) + ((q >>> 8) & 255) + ((q >>> 16) & 255); }
          if (process.env.SHOW) say(kind, share, 'out', p.sky.outer.p.toFixed(2), 'knot', p.sky.heartKnot.toFixed(2));
          got.push({ px: p.px.slice(), c, black: blackBy(p, c, 14), light: light / 27, p });
        }
        return got;
      });
      pics[1].forEach((b, n) => {
        const a = pics[0][n];
        say(kind, 'view', n, `black by the heart: today ${a.black}, now ${b.black}; light there ${a.light.toFixed(0)}, now ${b.light.toFixed(0)}`);
        if (process.env.SHOW) K.png(`${process.env.SHOW}/whole-${kind}-${n}.png`, a.p, [a.px, b.px], 2);
        assert.equal(b.black, 0, `${kind} view ${n}: a dark cell in the middle`);
        assert.ok(b.light >= a.light - 1, `${kind} view ${n}: the middle is bright (${b.light})`);
      });
    }
  } },
};

const arg = (n) => { const i = process.argv.indexOf(n); return i < 0 ? undefined : process.argv[i + 1]; };
if (arg('--part')) {
  const part = PARTS[arg('--part')];
  const plant = arg('--plant') === undefined ? null : part.plants[Number(arg('--plant'))];
  part.run(plant);
} else {
  assert.match(fs.readFileSync(path.join(K.ROOT, 'app/lib/backdrops/starfieldplus/hole-far.ts'), 'utf8'), /\n {2}on: true,\n[\s\S]*?\n {2}way: 1,\n/, 'it ships switched on, all of the way in (Luke, 2026-12-24: "all of it")');
  const planted = process.argv.includes('--plants');
  const jobs = Object.entries(PARTS).flatMap(([name, part]) => (planted ? part.plants.map((_, n) => [name, n]) : [[name]]));
  let bad = 0;
  const go = ([name, n]) => new Promise((done) => {
    const c = spawn(process.execPath, [__filename, '--part', name, ...(n === undefined ? [] : ['--plant', String(n)])]);
    let out = ''; c.stdout.on('data', (d) => (out += d)); c.stderr.on('data', (d) => (out += d));
    const from = Date.now();
    c.on('close', (code) => {
      const why = /AssertionError[^\n]*: ([^\n]+)/.exec(out)?.[1];
      // (A planted fault is seen when a claim says so, not when something falls over.)
      const ok = n === undefined ? code === 0 : code !== 0 && why !== undefined;
      if (!ok) bad += 1;
      console.log(`${ok ? (n === undefined ? 'ok  ' : 'seen') : 'RED '} ${name}${n === undefined ? '' : ` with fault ${n}`} (${((Date.now() - from) / 1000).toFixed(0)} s)${why ? `: ${why.slice(0, 160)}` : ''}\n${ok && n !== undefined ? '' : out.split('\n').slice(0, ok ? 14 : 30).join('\n')}`);
      done();
    });
  });
  const lane = async () => { for (let j = jobs.shift(); j !== undefined; j = jobs.shift()) await go(j); };
  Promise.all(Array.from({ length: 4 }, lane)).then(() => { console.log(bad === 0 ? (planted ? 'EVERY PLANTED FAULT SEEN' : 'THE HOLE IS FAR: ALL HOLDS') : `${bad} RED`); process.exitCode = bad === 0 ? 0 : 1; });
}
