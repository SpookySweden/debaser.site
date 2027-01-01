/**
 * THE PICKER (docs/lanes/picker/REPORT.md), its names, its list and its glide, asked of OMEGA itself in plain node (`check-omega-picker.cjs` has its lines). WORLDS is put on as the settings put it on.
 *   listed  at 70 suns the list holds just the worlds that are drawn, and says of each what the EDIT card says
 *   names   at 24 suns, by three windows: no name on a window, a ball or another name, each nearer its own world than any other; and a click on it goes to that world
 *   glide   to a world, from world to world and back out to the sun: never more than 3.6 in 100 nearer or farther in one picture, never by the sun, and there just where it always arrived
 *   said    at rest the page is told nothing new; put away it is told so, and has it back; down at a world's ground there is no list; a world that falls out of the sky leaves it
 *   still   with less motion asked for, all of it at once
 * node Temp/check-omega-worlds.cjs [--only names,glide]        --plants        each planted fault must be seen by its claim
 */
'use strict';
const assert = require('node:assert/strict'), { spawn } = require('node:child_process');
const { open, suns } = require('./picker/kit.cjs');
const argv = process.argv.slice(2), opt = (n) => { const i = argv.indexOf(n); return i < 0 ? null : argv[i + 1]; };
const SAYS = 'cyclical/system-says.ts', NAMES = 'cyclical/system-names.ts', WAY = 'starfieldplus/world-way.ts', STEP = 'starfieldplus/step-visit.ts';
const PLANTS = {
  dead: [SAYS, 'planet.gone !== true && planet.lost !== true', 'planet.gone !== true', 'listed'],
  words: [SAYS, "readOff(card, 'distance', 'AU')", "readOff(card, 'distance', 'MILLION KM')", 'listed'],
  shifted: [NAMES, 'named(it.p, box.x0, box.y0, box.x1, box.y1);\n      letters', 'named((it.p + 1) % 3, box.x0, box.y0, box.x1, box.y1);\n      letters', 'names'],
  onwindow: [NAMES, 'for (const s of env.solids) if', 'for (const s of env.solids) if (false) if', 'names'],
  anybody: [NAMES, 'if (off < 1 || (off <= own', 'if (off < 0 || (false', 'names'],
  lags: [WAY, 'if (left === undefined) return visit.from;', 'if (left === undefined || visit.planet >= 0) return visit.from;', 'glide'],
  ease: [STEP, "(nearly('way') || pickerHas('glide'))", "(nearly('way'))", 'glide'],
  outward: [STEP, "visit.spot === undefined && pickerHas('glide')", "visit.spot === undefined && false", 'glide'],
  bysun: [WAY, 'const push = keep *', 'const push = 0 * keep *', 'glide'],
  flash: ['cyclical/survey.ts', 'if (pageTells(name))', 'if (false)', 'said'],
  ghosts: ['starfieldplus/picker.ts', "|| !pickerHas('names')", '', 'said'],
  starved: ['starfieldplus/hands-picks.ts', 'if (best < 0 || s.system[best] !== NAMED.k) {', 'if (best < 0) {', 'names'],
  mute: [NAMES, 'it.big && it.p >= SUN) {', 'it.big && it.p >= 0) {', 'names'],
  chases: [NAMES, 'if (grown && it.p >= SUN)', 'if (false)', 'names'],
  chatter: [SAYS, 'if (sign !== it.sign)', 'if (true)', 'said'],
  waits: [SAYS, 'if (still) it.shown = wanted ? 1 : -1;\n  else if', 'if', 'still'],
};
const plant = opt('--plant'), plants = plant === null ? [] : [PLANTS[plant].slice(0, 3)], say = (t) => process.stdout.write(`${t}\n`);
const start0 = (more = {}) => open({ plants, w: 384, h: 216, over: { worlds: 'on' }, ...more });
/** What the page holds, as it holds it: kept till another is said. */
const told = (me) => { const m = me.O.omegaEngine.marks(me.state, me.v, me.env); if (m?.system !== undefined) me.system = m.system; return m?.system; };
const rest = (me, n) => { for (let q = 0; q < n; q += 1) { me.step(); me.draw(); told(me); } };
const at = (me, k, p, n = 2) => { const F = me.L('starfieldplus/flights.ts'), g = me.g; g.visit = null; F.goTo(g, k, me.values(), p); g.visit.arrive = 1; rest(me, n); };
/** The first sun that is truly in the sky, come to. */
const come = (me, least) => { for (const k of suns(me, 60, least)) { at(me, k, -1, 3); if (!Number.isNaN(me.g.lastX[k])) return k; } throw new Error('no sun in the sky'); };
const test = {
  listed() {
    const me = start0(), M = me.L('cyclical/edit-model.ts'), Y = me.L('starfieldplus/layers.ts'), g = me.g; let n = 0, worlds = 0, gone = 0;
    let none = 0; for (const k of suns(me, 130)) {
      // (Some with a world that has fallen in, and one burnt out of the count.)
      const { planets } = g.systems[k]; if (n % 3 === 0 && planets.length > 1) { planets[n % planets.length].lost = true; gone += 1; }
      at(me, k, -1, 3);
      const drawn = []; g.pickX.forEach((x, p) => { if (Number.isFinite(x)) drawn.push(p); }); const says = me.system;
      // (Some suns are not in the sky at all just now, though their place is: nothing is drawn there, and nothing is to be read.)
      if (Number.isNaN(g.lastX[k])) { assert.ok(says === undefined || !says.up, `listed: nothing is drawn at sun ${k}, and there is a list`); none += 1; continue; }
      assert.equal(says.k, k, `listed: at sun ${k} the page is told of ${says.k}`);
      // (A world off the picture or behind is not drawn there: all that are drawn are listed, and none that has gone.)
      const list = says.worlds.map((x) => x.p); for (const p of drawn) assert.ok(list.includes(p), `listed: world ${p} of sun ${k} is drawn and not listed`);
      for (const p of list) assert.ok(planets[p].lost !== true && planets[p].gone !== true, `listed: world ${p} of sun ${k} has gone and is listed`);
      assert.ok(list.length - drawn.length <= 1, `listed: ${list.length} listed at sun ${k}, ${drawn.length} drawn`);
      const es = M.makeEditState(g.systems, Y.bodiesOf(g.systems), k, 0, { m: 1, r: 1 });
      for (const w of says.worlds) { const card = M.cardOf(es, `s${k}p${w.p}`); worlds += 1; assert.equal(w.name, card.name); for (const part of w.line.split(' · ')) assert.ok(/^[\d.,]+ AU OUT$/.test(part) || (card.line.split(' · ').includes(part) && !/WORLD|ROCKY|^ICE$/.test(part)), `listed: ${w.name} is ${w.line}, its card says ${card.line}`); const t = (/[\d.,]+ AU/.exec(w.line) ?? [''])[0], out = card.rows.find((r) => r.key === 'distance'); assert.ok(w.facts.length === 2 && t === `${out.text} AU` && Math.abs(parseFloat(t) - out.value) < 0.01 * out.value + 0.006, `listed: ${w.name} is ${t} out, its card says ${out.value} AU`); }
      n += 1;
    }
    assert.ok(n >= 40 && worlds > 120 && gone > 10, `listed: enough to ask (${n} suns, ${worlds} worlds, ${gone} gone)`);
    say(`ok listed  ${n} suns (and ${none} places where none is drawn, with no list), ${worlds} worlds, ${gone} of them fallen in: listed = drawn, in the EDIT card's words`);
  },
  names() {
    const me = start0({ w: 600, h: 323 }), P = me.L('starfieldplus/picker.ts'), H = me.L('starfieldplus/hands-picks.ts'), g = me.g; let all = 0, had = 0, clicks = 0, rests = 0, passed = 0; const rooms = [[0, 0], [0, 0], [0, 0]];
    const windows = [[], [{ x0: 0, y0: 40, x1: 110, y1: 250 }], [{ x0: 180, y0: 10, x1: 600, y1: 300 }]];
    for (const k of suns(me, 50)) for (const solids of windows) {
      me.env.solids = solids; at(me, k, -1, 2); if (Number.isNaN(g.lastX[k])) break; rest(me, 60);
      const N = P.NAMED, boxes = Array.from({ length: N.n }, (_, n) => ({ p: N.p[n], b: [...N.at.slice(n * 4, n * 4 + 4)] })); had += boxes.length; let here = 1; g.pickX.forEach((x) => { if (Number.isFinite(x)) here += 1; }); all += here; const room = rooms[windows.indexOf(solids)]; room[0] += boxes.length; room[1] += here;
      const off = (b, x, y) => Math.hypot(Math.max(b[0] - x, 0, x - b[2]), Math.max(b[1] - y, 0, y - b[3])), body = (p) => (p < 0 ? [g.lastX[k], g.lastY[k], g.sunR] : [g.pickX[p], g.pickY[p], g.pickR[p]]);
      const bodies = [-1, ...[...g.pickX.keys()].filter((p) => Number.isFinite(g.pickX[p]))];
      boxes.forEach(({ p, b }, i) => {
        for (const s of solids) assert.ok(b[0] >= s.x1 || b[2] <= s.x0 || b[1] >= s.y1 || b[3] <= s.y0, `names: a name at sun ${k} lies on a window`);
        boxes.forEach((o, j) => { if (j > i) assert.ok(b[0] >= o.b[2] || b[2] <= o.b[0] || b[1] >= o.b[3] || b[3] <= o.b[1], `names: two names at sun ${k} lie on each other`); });
        const [x, y, r] = body(p), own = off(b, x, y) - r; for (const q of bodies) if (q !== p) { const [a, c, d] = body(q); assert.ok(off(b, a, c) - d > (p < 0 ? 0 : own - 1), `names: the name of ${p} at sun ${k} stands nearer ${q}`); }
      });
      // (Pointed at, the sun keeps a name, large or as it was.)
      if (boxes.some(({ p }) => p === -1)) { me.env.pointer = { x: g.lastX[k], y: g.lastY[k], down: false }; me.step(); me.draw(); me.step(); me.draw(); assert.ok(Array.from({ length: N.n }, (_, n) => N.p[n]).includes(-1), `names: pointed at, sun ${k} loses its name`); me.env.pointer = null; rest(me, 2); }
      // (A hand that stays on a name as its world goes round: it is that world's in every picture, however its name grows.)
      const held = Array.from({ length: N.n }, (_, n) => ({ p: N.p[n], b: [...N.at.slice(n * 4, n * 4 + 4)] })).find(({ p }) => p >= 0); // (As they stand now: some pictures have gone by.)
      if (held !== undefined) { const [x, y] = [(held.b[0] + held.b[2]) / 2, (held.b[1] + held.b[3]) / 2]; const [x1, y1] = [g.pickX[held.p], g.pickY[held.p]], k0 = P.nameUnder(g, x, y), hand = () => { const q = [x + g.pickX[held.p] - x1, y + g.pickY[held.p] - y1]; me.env.pointer = { x: q[0], y: q[1], down: false }; return q; }; hand(); for (let n = 0; n < 20; n += 1) { me.step(); me.draw(); const now = P.nameUnder(g, ...hand()); const q0 = me.env.pointer, near2 = [-1, ...g.pickX.keys()].some((q) => { const [a, c, d] = body(q); return q !== held.p && (Math.hypot(a - q0.x, c - q0.y) < Math.max(5, d + 3) || Math.hypot(a - g.pickX[held.p], c - g.pickY[held.p]) < d + 2); }); if (near2 || !Number.isFinite(g.pickX[held.p]) || g.pickX[held.p] < 0 || g.pickX[held.p] >= 600 || g.pickY[held.p] < 0 || g.pickY[held.p] >= 323) break; // (It has gone behind something, or something else has come under the hand.)
        assert.equal(now, k0, `names: a hand at rest on the name of ${k0} at sun ${k} is on ${now} ${n} pictures on (there: ${JSON.stringify(H.bodyUnder(g, me.env.pointer.x, me.env.pointer.y))}, of system ${k})`); rests += 1; } me.env.pointer = null; rest(me, 2); }
      // (A star of another system that passes behind a name doesn't take the hand from it.)
      const named1 = Array.from({ length: N.n }, (_, n) => ({ p: N.p[n], b: [...N.at.slice(n * 4, n * 4 + 4)] })).find(({ p }) => p >= 0), Q = me.L('starfieldplus/draw-lists.ts'), at1 = Q.drawnLast.is;
      if (named1 !== undefined) { const [x, y] = [(named1.b[0] + named1.b[2]) / 2, (named1.b[1] + named1.b[3]) / 2], before = H.bodyUnder(g, x, y); if (before !== null && before[0] === k && before[1] === named1.p) { Object.assign(Q.scratch.kind, { [at1]: 0 }); Q.scratch.system[at1] = k + 1; Q.scratch.sx[at1] = x; Q.scratch.sy[at1] = y; Q.scratch.rad[at1] = 0.1; Q.scratch.depth[at1] = 1; Q.drawnLast.is = at1 + 1; const behind = H.bodyUnder(g, x, y); Q.drawnLast.is = at1; assert.deepEqual([...behind], [k, named1.p], `names: a star behind the name of ${named1.p} at sun ${k} takes the hand`); passed += 1; } }
      // (A click in the middle of a name, as a hand makes it.)
      const one = Array.from({ length: N.n }, (_, n) => ({ p: N.p[n], b: [...N.at.slice(n * 4, n * 4 + 4)] })).find(({ p }) => p >= 0);
      if (one !== undefined && solids.length === 0) { const [x, y] = [(one.b[0] + one.b[2]) / 2, (one.b[1] + one.b[3]) / 2]; H.clickSky(g, x, y, me.values()); assert.equal(g.visit.planet, one.p, `names: a click on the name of ${one.p} went to ${g.visit.planet}`); clicks += 1; }
    }
    assert.ok(rooms[0][0] / rooms[0][1] > 0.97 && rooms[1][0] / rooms[1][1] > 0.9 && rooms[2][0] / rooms[2][1] > 0.6, `names: of those on a bare sky, beside the list, and beside a window that leaves a strip, ${rooms.map((r) => r.join(' of ')).join(', ')} have room`); assert.ok(clicks > 15, 'names: clicks made'); assert.ok(passed > 15, `names: stars put behind names (${passed})`);
    say(`ok names   ${had} of ${all} names have room, each beside its own; ${clicks} clicks on one went there; ${rests} pictures with a hand at rest on one`);
  },
  glide() {
    const me = start0(), G = me.L('starfieldplus/whereabouts.ts'), g = me.g, o = { x: 0, y: 0, z: 0 }; let worst = 0, flights = 0, close = Infinity, by = '', lost = 0, lostBy = '';
    const V = me.L('starfieldplus/universe.ts'), S = me.L('starfieldplus/state.ts');
    const place = (k, p) => { const s = { ...G.rulerAt(g, k) }, a = { x: 0, y: 0, z: 0 }; if (p < 0) return s; V.placeOnOrbit(g.systems[k].planets[p], S.simTime(g), a); return { ...G.stretched(g, g.systems[k], g.systems[k].planets[p], s.x, s.y, s.z, a, G.NO_MOON, o) }; };
    const far = (v) => Math.hypot(g.camera.x - v.x, g.camera.y - v.y, g.camera.z - v.z);
    for (const k of suns(me, 30, 3)) {
      if (flights >= 24) break; at(me, k, -1, 40); if (Number.isNaN(g.lastX[k])) continue; const { planets } = g.systems[k], live = planets.map((q, p) => [q, p]).filter(([q]) => q.gone !== true && q.lost !== true && !q.ring).map(([, p]) => p); if (live.length < 3) continue;
      for (const to of [live[1], live[2], live[0], -1]) {
        const from = g.visit.planet, asked = to < 0 ? from : to, behind = from >= 0 && to >= 0 ? from : -1; let stood = behind < 0 ? null : place(k, behind), left = behind < 0 ? 0 : far(stood); me.act(`world-pick:${to}`); assert.equal(g.visit.planet, to, `glide: pressed ${to} and went to ${g.visit.planet}`); let was = far(place(k, asked)), n = 0; const size = g.systems[k].radius * g.drawnSize;
        for (; n < 1500 && g.visit.arrive < 1; n += 1) { me.step(); me.draw(); told(me); const now = far(place(k, asked)), by1 = Math.abs(Math.log(now / was)); if (by1 > worst) [worst, by] = [by1, `sun ${k}, ${from} to ${to}, picture ${n}`]; was = now; // (The one left behind goes round its sun, in some ten seconds, and runs off by itself: that much is its own, but for the first pictures, in which the view goes along with it.)
          if (behind >= 0) { const on = place(k, behind), gone = far(on), own = n < 10 ? 0 : Math.hypot(on.x - stood.x, on.y - stood.y, on.z - stood.z), by2 = Math.max(0, Math.abs(gone - left) - own) / left; stood = on; if (by2 > lost) [lost, lostBy] = [by2, `sun ${k}, ${from} to ${to}, picture ${n}`]; left = gone; } close = Math.min(close, far(place(k, -1)) / size); }
        assert.ok(n < 1500, 'glide: it arrives'); const from1 = () => { const v = place(k, to); return [g.camera.x - v.x, g.camera.y - v.y, g.camera.z - v.z]; }, end = from1(); me.step(); const next = from1(), jump = Math.hypot(...next.map((x, i) => x - end[i])) / Math.hypot(...end); // (From what it has come to: that goes round its sun, and the view with it.)
        assert.ok(jump < 0.05, `glide: ${jump.toFixed(3)} of the way off as it arrives`); rest(me, 30); flights += 1;
      }
    }
    // (And from a world to one across the sun from it, waited for: the straight way goes right by it.)
    let crossed = 0, nearest = Infinity;
    for (const k of suns(me, 90, 3)) {
      if (crossed >= 4) break; at(me, k, -1, 3); if (Number.isNaN(g.lastX[k])) continue; const live = g.systems[k].planets.flatMap((q, p) => (q.gone !== true && q.lost !== true ? [p] : [])); if (live.length < 2) continue; const [a, b] = live.slice(-2); at(me, k, a, 2);
      const across = () => { const s = { ...place(k, -1) }, u = { ...place(k, a) }, v = { ...place(k, b) }, x = [u.x - s.x, u.y - s.y, u.z - s.z], y = [v.x - s.x, v.y - s.y, v.z - s.z]; return (x[0] * y[0] + x[1] * y[1] + x[2] * y[2]) / Math.hypot(...x) / Math.hypot(...y); };
      let n = 0; for (; n < 2400 && across() > -0.95; n += 1) me.step(); if (n >= 2400) continue; me.draw(); me.act(`world-pick:${b}`); const s0 = place(k, -1), wide = Math.min(far(s0), Math.hypot(place(k, b).x - s0.x, place(k, b).y - s0.y, place(k, b).z - s0.z));
      for (let m = 0; m < 1500 && g.visit.arrive < 1; m += 1) { me.step(); nearest = Math.min(nearest, far(place(k, -1)) / wide); } crossed += 1;
    }
    assert.ok(crossed >= 1, `glide: ${crossed} flights across a sun`); assert.ok(nearest > 0.5, `glide: across the sun it comes to ${nearest.toFixed(3)} of the way from it to the nearer world`);
    assert.ok(flights >= 16, `glide: enough flights (${flights})`); assert.ok(Math.exp(worst) - 1 <= 0.0385, `glide: ${(100 * (Math.exp(worst) - 1)).toFixed(1)} in 100 nearer or farther in one picture (${by})`); assert.ok(lost <= 0.0385, `glide: the world left behind is ${(100 * lost).toFixed(1)} in 100 farther in one picture (${lostBy})`); assert.ok(close > 1.6, `glide: ${close.toFixed(2)} of its radii from the sun's middle`);
    say(`ok glide   ${flights} flights: at most ${(100 * (Math.exp(worst) - 1)).toFixed(2)} in 100 a picture (the one left behind ${(100 * lost).toFixed(2)}, its own way taken off), never nearer the sun than ${close.toFixed(1)} of its radii; ${crossed} across it, no nearer than ${nearest.toFixed(2)} of the way out`);
  },
  said() {
    const me = start0(), g = me.g, k = come(me, 3); rest(me, 60); assert.ok(me.system.up, 'said: it is up'); let new1 = 0; for (let n = 0; n < 400; n += 1) { me.step(); me.draw(); if (told(me) !== undefined) new1 += 1; } assert.equal(new1, 0, `said: ${new1} times something new in 400 pictures at rest`);
    me.act('world-hush:1'); rest(me, 40); assert.equal(me.system.k, -1, 'said: put away, it is told so'); assert.equal(me.L('starfieldplus/picker.ts').NAMED.n, 0, 'said: and no name is left'); me.act('world-hush:0'); rest(me, 60); assert.ok(me.system.k === k && me.system.up, 'said: and back');
    const p = g.systems[k].planets.findIndex((q) => q.gone !== true && q.lost !== true); g.systems[k].planets[p].lost = true; rest(me, 2); assert.ok(!me.system.worlds.some((w) => w.p === p), 'said: a world that is lost leaves the list'); g.systems[k].planets[p].lost = false; rest(me, 2);
    me.act(`world-pick:${p}`); rest(me, 700); assert.equal(me.system.picked, p, 'said: what is picked'); for (let n = 0; n < 26; n += 1) { me.act('wheel-in'); rest(me, 14); } assert.ok((g.visit.terrain ?? null) !== null || g.visit.deck < 2.4, 'said: come down to it'); assert.equal(me.system.k, -1, 'said: by the ground there is no list');
    // (W: the whole universe comes, and stays, though the page then says that its list is hidden.)
    const V = me.L('cyclical/survey.ts'), W = V.surveyEngine; W.action(me.state, 'survey', me.v, me.env); for (let n = 0; n < 200; n += 1) { me.now += 1000 / 60; W.step(me.state, me.v, me.env); if (n === 40) W.action(me.state, 'world-hush:1', me.v, me.env); } assert.ok(V.surveying(me.state), 'said: the whole universe stays though the list says it is hidden'); W.action(me.state, 'world-hush:0', me.v, me.env); W.action(me.state, 'survey', me.v, me.env); for (let n = 0; n < 500; n += 1) { me.now += 1000 / 60; W.step(me.state, me.v, me.env); } assert.equal(me.state.rung, 'galaxy', 'said: back in the galaxy one was in'); assert.ok(me.state.galaxy === g, 'said: and it is the same one');
    at(me, k, -1, 60); const P = me.L('starfieldplus/picker.ts'), [x0, y0, x1, y1] = P.NAMED.at, [nx, ny] = [(x0 + x1) / 2, (y0 + y1) / 2]; assert.ok(P.NAMED.n > 0 && P.nameUnder(g, nx, ny) > -2, 'said: a name is there');
    me.v = { ...me.v, worlds: 'off' }; rest(me, 3); assert.equal(P.nameUnder(g, nx, ny), -2, 'said: switched off no name is left to click'); assert.equal(me.L('starfieldplus/picker.ts').pickerHas('list'), false, 'said: switched off it is off at once'); say('ok said    nothing new at rest; away and back; a lost world goes; none by the ground; off at once');
  },
  still() {
    const me = start0(), k = come(me, 3); me.env.still = true; at(me, k, -1, 1); rest(me, 1); assert.ok(me.system.up && me.L('cyclical/system-says.ts').pickerOf(me.g).shown === 1, 'still: all there in the first picture'); const p = me.system.worlds[1].p; me.act(`world-pick:${p}`); rest(me, 1); assert.ok(me.g.visit.planet === p && me.g.visit.arrive >= 1, 'still: a pick is there at once'); say('ok still   with less motion: there in the first picture');
  },
};
const start = (args) => new Promise((done) => { let text = ''; const c = spawn(process.execPath, [__filename, ...args]); for (const s of [c.stdout, c.stderr]) s.on('data', (d) => { text += d; }); c.on('close', (code) => done({ code, text })); });
async function spread(jobs, each) { const left = [...jobs]; await Promise.all(Array.from({ length: 4 }, async () => { while (left.length > 0) await each(left.shift()); })); }
(async () => {
  if (opt('--one') !== null) { test[opt('--one')](); return; }
  let bad = 0;
  if (argv.includes('--plants')) await spread((opt('--plants') ?? '').split(',').filter((n) => n in PLANTS).concat(opt('--plants') ? [] : Object.keys(PLANTS)), async (name) => { const { code, text } = await start(['--one', PLANTS[name][3], '--plant', name]), line = (/AssertionError.*?: (.*)/.exec(text) ?? [])[1] ?? '', seen = code !== 0 && line.startsWith(PLANTS[name][3]); if (!seen) bad += 1; say(`${seen ? 'seen' : 'NOT SEEN'}  ${name}: ${seen ? line : text.slice(-600)}`); });
  else await spread((opt('--only') ?? Object.keys(test).join(',')).split(','), async (name) => { const { code, text } = await start(['--one', name]); if (code !== 0) bad += 1; say(code === 0 ? text.trim() : `FAILED ${name}\n${text.slice(-1800)}`); });
  if (bad > 0) { say(`${bad} failed`); process.exit(1); }
  say('all passed');
})();
