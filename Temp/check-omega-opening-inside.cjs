/**
 * OPENING FROM INSIDE (Luke, 2026-12-23: "It rushes out past you, and you stay inside to watch the first galaxy near you light."), on OMEGA's own
 * code with its switch on, one stay lived through a galaxy's end and the turn (`Temp/OPENING-INSIDE/bench.cjs`). The claims are the brief's ten
 * (docs/lanes/opening-inside/BRIEF.md), each with the fault that must turn it red; and an eleventh, MOMENTUM (Luke: "they just stop, i think they should carry a little more momentum").
 *   node Temp/check-omega-opening-inside.cjs [--only 3,4] [--cycle 41] [--plants]
 */
'use strict';
const { spawn } = require('node:child_process');
const os = require('node:os');
const { bench } = require('./OPENING-INSIDE/bench.cjs');
const [DIVE, IN, MAP] = ['cyclical/dive.ts', 'cyclical/opening-inside.ts', 'cyclical/darkmatter.ts'];
/** What is broken: which claim must see it, the file, the line, the line instead (and again, where two lines guard it). */
const PLANTS = {
  'the mark not cleared by a touch': [1, DIVE, 'readSandboxAction(action) === null) state.parked = state.stay = null;', 'readSandboxAction(action) === null) state.parked = null;'],
  'a press is no touch': [1, DIVE, '    state.due = null;\n    state.parked = state.stay = null;', '    state.due = null;\n    state.parked = null;'],
  'the last to light, not the first': [1, IN, 'lights > first || rails', 'rails'],
  'a tab asleep taken in too': [1, DIVE, 'real - stay.at < STAY_ASLEEP', 'true'],
  'the galaxy picked for another DETAIL': [1, DIVE, 'stay.of !== next.cycle', 'stay.of === null', DIVE, 'stay.of === cycle && stay.dot >= 0 ? stay.dot', 'stay.dot >= 0 ? stay.dot'],
  'the place lost with the DETAIL': [1, DIVE, '  if (kept !== undefined) return kept;\n', ''],
  'who the edge took, sent where some hole stood': [1, DIVE, "why !== 'edge' && life.fate[SWALLOW_AT] <= 1 ? life.hole", 'life.fate[SWALLOW_AT] <= 1 ? life.hole'],
  'only who a hole put out': [1, DIVE, '  if (!OPENING_INSIDE.on) return;\n  // (Its hole', "  if (!OPENING_INSIDE.on || why !== 'hole') return;\n  // (Its hole"],
  'a map picture between': [2, DIVE, '  state.stay = null;\n  // (Any other cycle', '  if (rails.f < 0.0002) return;\n  state.stay = null;\n  // (Any other cycle'],
  'the pale flash kept': [2, IN, 'mix(black, dusk, ease(flight))', "mix(mix(black, dusk, ease(flight)), dye(palette, 'white'), 0.25 * (1 - flight))"],
  'the streaks run inward': [3, IN, 'const q = wayOn(u);', 'const q = wayOn(1 - u);'],
  'directions dealt by chance': [4, IN, 'const [atX, atY] = [(x / W) * PW + PW * 4,', 'const [atX, atY] = [(x / W) * PW + PW * (4 + dealt(Math.round(x * 1e6), 1, 1)),'],
  'the nearest a white patch': [4, IN, '0.85 : 1.6', '-5 : 1.6'],
  'the colours cut to the soup': [5, IN, "(SOUP.on && SEEING.layer !== 'weight' ? soupNeedsOpening(f)", "(SOUP.on && SEEING.layer !== 'weight' ? f < SOUP.from"],
  'the far galaxies left on': [6, DIVE, ' * (1 - (state.wait?.left ?? 0));', ';'],
  'seen from the far end': [6, DIVE, 'standNear(wait.galaxy, env);', 'void 0;'],
  'the galaxy shows through the opening': [6, DIVE, 'bareSky(pixels, bare, env.w, env.h, there);', 'void 0;'],
  'WEIGHT without it': [6, DIVE, '  else if (place !== null) opening(place, pixels, env.w, env.h, galaxyCameraOf(galaxy));\n', ''],
  'a clock of its own': [7, DIVE, 'momentOf(state.cosmos) / Math.max(1, speed), env.still', 'momentOf(state.cosmos) / Math.max(1, speed) + (state.liveS ?? 0) * 1000, env.still'],
  'rolls that show nothing': [8, DIVE, 'shareNow(state.cosmos, values) >= opensTill()', 'true'],
  'its gas in the fog': [12, IN, 'clamp01(((f - opensTill()) *', 'clamp01(((f - SOUP.from) *'],
  'the gas there at a stroke': [12, IN, 'rises: 7,', 'rises: 0.05,'],
  'only for who was carried in': [12, DIVE, 'if (bare !== null) bareSky(', 'if (bare !== null && state.wait) bareSky('],
  'crashes marked before there are suns': [13, DIVE, " || state.phase?.place.stage === 'unlit') {", ') {'],
  'no mark ever': [13, DIVE, " || state.phase?.place.stage === 'unlit') {", ' || true) {'],
  'the box': [14, 'starfieldplus/draw-gas.ts', 'UNLIT_NEAR = 150', 'UNLIT_NEAR = 1'],
  'as thick at its edge as in its middle': [14, 'starfieldplus/draw-gas.ts', 'Math.min(1, (0.9 * half) / SAMPLES) * (1 - out) ** 0.8', '3'],
  'the camera left at the hole': [8, DIVE, '      root.cam = camForDot(cosmos, state.dot, z, at.x, at.y, env);\n      root.camTo = camForDot(cosmos, state.dot, Math.max(1, ZOOM.most / Math.max(1, far)), at.x, at.y, env);\n', ''],
  'its cells dealt afresh every picture': [9, IN, '  let since = SINCE.get(cycle) ?? (pour === null ? 0 : OPENING.handover);', '  let since = OPENING.handover * (0.5 + 0.4 * Math.random());'],
  'a rush with motion off': [9, IN, 'const flight = calm ? 1 :', 'const flight = calm ? clamp01(f / OPENING.flight) :'],
  'aimed every picture': [10, IN, '  if (aimed.key === key) return aimed.at;\n', ''],
  'the dead stop there was': [11, MAP, 'return (1 + m) ** -3 *', 'return Math.max(0, 1 - m) ** 3 *'],
  'the areas stand still while their knots coast': [11, MAP, 'const turned = coastF < 1 ? coastSquares(view, w, h, f) : null;', 'const turned = null;'],
  'the pour stops before the soup': [11, MAP, 'COAST.on && !calm ? (1 - t) ** 2.6 :', 'false ? 0 :'],
  'what is handed on moved': [11, MAP, '  if (f >= COAST.out[1]) return 0;\n  const m', '  const m', MAP, ' * (1 - ease((f - COAST.out[0]) / (COAST.out[1] - COAST.out[0])));', ';', IN, '(COASTS * coastLeft(f, 0))', '(COASTS * coastLeft(f, 0) + 0.02)'],
  'its pour creeps with motion off': [11, MAP, 'COAST.on && !calm ? (1 - t)', 'COAST.on ? (1 - t)'],
  'it coasts with motion off': [11, MAP, 'COAST.on && !calm ? f : 1;', 'COAST.on ? f : 1;'],
  'the view turns by itself': [10, DIVE, '  Object.assign(galaxy, { waits: true, turns: 0 });\n', '', DIVE, 'wait.galaxy.waits = !wait.over;', 'wait.galaxy.waits = false;'],
};
const arg = (name) => (process.argv.includes(name) ? process.argv[process.argv.indexOf(name) + 1] : undefined);
if (process.argv.includes('--plants')) {
  const only = arg('--only')?.split(',').map(Number);
  const todo = Object.keys(PLANTS).filter((name) => only === undefined || only.includes(PLANTS[name][0]));
  const all = todo.length;
  let caught = 0;
  const one = async () => {
    for (let name = todo.shift(); name !== undefined; name = todo.shift()) {
      const claim = String(PLANTS[name][0]);
      const said = await new Promise((done) => {
        const run = spawn(process.execPath, [__filename, '--only', claim, ...(name.includes('the edge') ? ['--cycle', '2660'] : [])], { env: { ...process.env, OPENING_PLANT: name } });
        let text = '';
        for (const s of [run.stdout, run.stderr]) s.on('data', (d) => (text += d));
        run.on('exit', (code) => done({ code, text }));
      });
      const red = said.text.split('\n').find((line) => line.startsWith(`FAIL ${claim}.`));
      if (said.code === 1 && red !== undefined) caught += 1;
      console.log(`${said.code === 1 && red !== undefined ? 'seen red' : 'NOT SEEN'}: ${name} | ${red ?? said.text.slice(-300)}`);
    }
  };
  Promise.all(Array.from({ length: Math.max(1, Math.min(4, os.cpus().length)) }, one)).then(() => {
    console.log(`the opening from inside: ${caught} of ${all} faults seen`);
    process.exit(caught === all ? 0 : 1);
  });
  return;
}

const only = arg('--only')?.split(',').map(Number);
const plant = process.env.OPENING_PLANT === undefined ? null : PLANTS[process.env.OPENING_PLANT].slice(1).reduce((all, part, n) => { if (n % 3 === 0) all.push([]); all[all.length - 1].push(part); return all; }, []);
let [bad, claims] = [0, 0];
let claim = 0;
const ok = (yes, what) => { claims += 1; if (!yes) bad += 1; console.log(`${yes ? 'ok  ' : 'FAIL'} ${claim}. ${what}`); };
const asked = (n) => { claim = n; return only === undefined || only.includes(n); };
const [w, h] = [320, 180];
const N = Number(arg('--cycle') ?? 40);
const FRAME = 1 / 36_000; // a sixtieth of a second of a ten-minute cycle
const luma = (c) => 0.3 * (c & 255) + 0.59 * ((c >>> 8) & 255) + 0.11 * ((c >>> 16) & 255);
/** The cells that are not the sky's floor (the ink most of the picture has). */
const litOf = (px) => {
  const count = new Map();
  for (const c of px) count.set(c, (count.get(c) ?? 0) + 1);
  const floor = [...count].sort((a, b) => b[1] - a[1])[0][0];
  return Uint8Array.from(px, (c) => (c === floor || c === 0 ? 0 : 1));
};
const differ = (a, b) => a.reduce((n, c, i) => n + (c !== b[i] ? 1 : 0), 0);
const b = bench({ plant, w, h, N });
const { E, values, env, clock, moment, step, draw, go, S, O, I } = b;
/** The rule in the brief's 2, worked out here by itself, over every patch there is. */
const ruled = (cycle, x, y) => {
  const rails = b.Rails.patchRailsOf(cycle);
  const near = (d, size) => Math.abs(d - size * Math.round(d / size));
  for (let reach = 0.02; ; reach *= 2) {
    const there = [];
    for (let p = 0; p < rails.n; p += 1) {
      const off = Math.hypot(near(((p % rails.cols) + 0.5) / rails.cols - x, 1), near((Math.floor(p / rails.cols) + 0.5) / rails.rows / 2 - y, 0.5));
      if (off <= reach && rails.ignite[p] < Infinity) there.push([rails.ignite[p], off, p]);
    }
    if (there.length > 0) return there.sort((a, c) => a[0] - c[0] || a[1] - c[1])[0][2];
  }
};
const patchOf = (state) => { const m = state.cosmos.cycle.matter; return b.Places.patchIndexOf(m.qx[state.dot], m.qy[state.dot]); };

if (asked(1)) {
  // Its hole took it.
  const state = b.inside();
  const { hole, edge } = state.phase.life;
  go(state, N, 0.84);
  step(state, 400);
  ok(state.rung === 'cosmos' && !state.dark, `${edge ? 'the edge of the dark' : 'its hole'} has taken the galaxy: out on the map`);
  const { x: cx, y: cy } = state.cosmos.root.cam;
  go(state, N, 0.9999);
  const k = state.cosmos.cycle.holes.findIndex((one) => one.id === hole);
  // (By the edge: the place the map put you over.)
  const [x, y] = edge ? [cx, cy] : [state.cosmos.rails.holeX[k], state.cosmos.rails.holeY[k]];
  go(state, N + 1, 0.0005);
  const want = ruled(state.cosmos.cycle, x, y);
  ok(state.rung === 'galaxy' && patchOf(state) === want, `untouched to the turn: inside, in the galaxy that lights first there (patch ${state.rung === 'galaxy' ? patchOf(state) : '-'}, the rule says ${want})`);
  // Put out by the hour, come upon at a stroke; and by the turn.
  const late = b.inside(0.7, 0.75);
  clock.now = moment(N, 0.9);
  step(late, 400);
  go(late, N + 1, 0.0005);
  ok(late.rung === 'galaxy', 'put out by the end of the hour: inside');
  const old = b.inside(0.7, 0.75, N - 1);
  clock.now = moment(N, 0.7);
  step(old, 400);
  ok(old.rung === 'cosmos', '(out: its cycle was over)');
  go(old, N + 1, 0.0005, 400);
  ok(old.rung === 'galaxy', "put out because its cycle was over, and untouched to the next turn: inside");
  // A touch.
  for (const [what, touch] of [['a roll', (s) => E.action(s, 'wheel-out', values, env)], ['a key', (s) => E.action(s, 'left', values, env)], ['a press', (s) => E.press(s, 40, 40, values, env, false)]]) {
    const s = b.stay();
    clock.now = moment(N, 0.93);
    touch(s);
    go(s, N + 1, 0.0005);
    ok(s.rung === 'cosmos', `${what} on the map since: still on the map`);
  }
  const slept = b.stay(N, 0.99);
  clock.now = moment(N + 1, 0.002);
  step(slept, 5);
  ok(slept.rung === 'cosmos', 'a tab asleep over the turn: the map');
  // Another DETAIL (AUTO's own step may do it, no touch) after the galaxy was picked.
  for (const [was, is] of [['high', 'low'], ['low', 'high']]) {
    const one = bench({ plant, w, h, N, over: { detail: was } });
    const s = one.stay(N, 0.95);
    one.values.detail = is;
    one.go(s, N + 1, 0.0005);
    const at = s.rung === 'galaxy' ? s.dot : -1;
    const fresh = one.I.dotToWatch(s.cosmos.cycle, ...(() => { if (one.heldAt !== null) return [one.heldAt.x, one.heldAt.y]; const old = one.Rails.makeCycle(0, N, { detail: is }); const j = old.holes.findIndex((q) => q.id === one.heldBy); const r = one.Rails.stateAt(old, 0.9999, one.Rails.newState(old)); return [r.holeX[j], r.holeY[j]]; })());
    one.draw(s);
    ok(at === fresh && at < s.cosmos.cycle.matter.n, `DETAIL from ${was} to ${is} at 57:00: the galaxy its new map has first (${at}, ${fresh})`);
    if (at < 0) continue;
    one.D.pourOf(s.cosmos.cycle, Infinity);
    one.go(s, N + 1, 0.01);
    const there = one.draw(s);
    one.values.detail = was;
    one.step(s, 130, 0);
    one.D.pourOf(s.cosmos.cycle, Infinity);
    for (let k = 0; k < 40; k += 1) one.draw(s);
    // (Its threads are other dots' then, on the map too: but every area is where it was.)
    const then = one.draw(s);
    const blocks = (px) => { const sum = new Float64Array(20 * 12); px.forEach((c, i) => { sum[Math.floor(Math.floor(i / w) / 15) * 20 + Math.floor((i % w) / 16)] += luma(c); }); const mean = sum.reduce((t, c) => t + c, 0) / sum.length; return sum.map((c) => c - mean); };
    const [p, q] = [blocks(there), blocks(then)];
    const dot = (x, y) => x.reduce((t, c, i) => t + c * y[i], 0);
    const alike = dot(p, q) / Math.sqrt(dot(p, p) * dot(q, q));
    ok(s.rung === 'galaxy' && alike > 0.6 && litOf(there).some((c) => c === 1), `and changed again inside, the opening is where it was (alike by blocks: ${alike.toFixed(2)})`);
  }
  // THE DRAWING IN's cycles: no hole took it, the edge of the dark did. Where it stood, not where its hole is.
  const drawn = bench({ plant, w, h, N: 460 });
  let edged = null;
  for (let from = 0.8; edged === null && from < 0.836; from += 0.002) {
    const one = drawn.inside(from, from + 0.002, 460);
    if (one.phase.life.edge !== undefined) edged = one;
  }
  ok(edged !== null, '(a galaxy the edge of the dark takes)');
  if (edged !== null) {
    const { cycle } = edged.cosmos;
    const stood = [edged.cosmos.rails.matterX[edged.dot], edged.cosmos.rails.matterY[edged.dot]];
    const apart = (x, y) => { const near = (d, size) => Math.abs(d - size * Math.round(d / size)); return Math.hypot(near(x - stood[0], 1), near(y - stood[1], 0.5)); };
    const own = cycle.holes.findIndex((one) => one.id === edged.phase.life.hole);
    drawn.go(edged, 460, 0.84);
    drawn.step(edged, 400);
    const { stay } = edged;
    ok(edged.rung === 'cosmos' && stay !== null && apart(stay.x, stay.y) < 0.02, `the edge of the dark took it: kept is where it stood (${stay ? apart(stay.x, stay.y).toFixed(3) : '-'} off; its hole is ${apart(edged.cosmos.rails.holeX[own], edged.cosmos.rails.holeY[own]).toFixed(3)} off)`);
    drawn.go(edged, 460, 0.93);
    const [x, y] = [edged.stay?.x, edged.stay?.y];
    drawn.go(edged, 461, 0.0005);
    ok(edged.rung === 'galaxy' && x !== undefined && patchOf(edged) === ruled(edged.cosmos.cycle, x, y), 'through the black ending and the turn, untouched: inside, in the galaxy that lights first there');
  }
  // By nobody's hand, whatever the map is drawn with.
  const low = bench({ plant, w, h, N, over: { detail: 'low' } });
  const other = low.stay();
  low.go(other, N + 1, 0.0005);
  const m = other.cosmos.cycle.matter;
  ok(other.rung === 'galaxy' && low.Rails.patchRailsOf(other.cosmos.cycle).ignite[low.Places.patchIndexOf(m.qx[other.dot], m.qy[other.dot])] < Infinity, 'DETAIL LOW: inside, in one of those its map has');
}

/** One stay the claims after it share, each going on from where the last left it. */
let shared = null;
const carried = (f) => { if (shared === null || clock.now > moment(N + 1, f)) shared = b.stay(); go(shared, N + 1, f); return shared; };
/** Where the opening's point is on the picture. */
const pointOn = (state, f) => {
  const g = state.galaxy;
  const c = g.camera;
  const v = O.TO_MIDDLE.get(g);
  const d = I.pointAt(v, f / 0.004);
  const depth = d.x * c.fx + d.y * c.fy + d.z * c.fz;
  return [w / 2 + ((d.x * c.rx + d.y * c.ry + d.z * c.rz) / depth) * c.focal, h / 2 - ((d.x * c.ux + d.y * c.uy + d.z * c.uz) / depth) * c.focal];
};

if (asked(2)) {
  const state = b.stay();
  clock.now = moment(N + 1, 0) - 1000 / 120;
  E.step(state, values, env);
  const last = draw(state);
  step(state);
  const first = draw(state);
  const brightest = (px) => { let at = 0; for (let i = 0; i < px.length; i += 1) if (luma(px[i]) > luma(px[at])) at = i; return [at % w, Math.floor(at / w)]; };
  const [p, q] = [brightest(last), brightest(first)];
  const sum = (px) => px.reduce((n, c) => n + luma(c), 0);
  ok(state.rung === 'galaxy', 'the picture after the last of the crunch is from inside');
  ok(Math.hypot(p[0] - q[0], p[1] - q[1]) <= 2, `its brightest cell is where the crunch's point was (${p}, then ${q})`);
  ok(sum(first) > 0.5 * sum(last) && sum(first) < 3 * sum(last), `as bright as it was: no black, no flash (${sum(last).toFixed(0)}, then ${sum(first).toFixed(0)})`);
  // And no picture of the first four seconds is much brighter all over than the one before it.
  let [was, worst] = [sum(first), 0];
  for (let k = 0; k < 140; k += 1) { step(state); const is = sum(draw(state)); worst = Math.max(worst, (is - was) / (w * h)); was = is; }
  ok(worst < 6, `nor does any after it flash (at most ${worst.toFixed(1)} of 255 lighter all over, in one picture)`);
}
if (asked(3)) {
  // Each streak drawn by itself, by the picture's own code, and its cells followed: whole pictures of them cross and hide each other.
  const state = carried(0.00192);
  const place = O.placeInSoup(state.cosmos.cycle, state.dot);
  const way = O.TO_MIDDLE.get(state.galaxy);
  const near = I.nearOf(state.cosmos.cycle, place.x, place.y, way);
  const every = near.streaks.slice();
  const [cx, cy] = pointOn(state, 0.002);
  let tick = 0;
  const cellsOf = (f) => {
    const sky = new Uint32Array(w * h);
    I.openingSky(sky, w, h, { ...state.galaxy.camera }, state.cosmos.cycle, f, place.x, place.y, b.palette, b.ground, (tick += 1), false, way);
    const lit = litOf(sky);
    let [n, sum] = [0, 0];
    // (The point itself, five cells, is in both.)
    const [ox, oy] = pointOn(state, f);
    for (let i = 0; i < lit.length; i += 1) if (lit[i] === 1 && Math.hypot((i % w) + 0.5 - ox, Math.floor(i / w) + 0.5 - oy) > 2.5) { n += 1; sum += Math.hypot((i % w) + 0.5 - cx, Math.floor(i / w) + 0.5 - cy); }
    return { n, off: n === 0 ? 0 : sum / n };
  };
  let [away, all, seen] = [0, 0, 0];
  for (const one of every) {
    near.streaks.splice(0, near.streaks.length, one);
    const [was, is] = [cellsOf(0.00196), cellsOf(0.002)];
    if (was.n < 3 || is.n < 3) continue;
    seen += 1;
    all += is.n;
    if (is.off > was.off) away += is.n;
  }
  near.streaks.splice(0, near.streaks.length, ...every);
  ok(all > 200 && away / all >= 0.9, `the rush goes outward: ${away} of the ${all} lit cells of ${seen} streaks went away from the point`);
}
if (asked(4)) {
  const state = carried(0.03);
  const { cycle, n } = state.cosmos;
  const at = O.placeInSoup(cycle, state.dot);
  const { places } = b.D.placesOf(cycle);
  const near = (d, size) => d - size * Math.round(d / size);
  const k = places.map((p, i) => [Math.hypot(near(p.x - at.x, 1), near(p.y - at.y, 0.5)), i]).sort((p, q) => p[0] - q[0])[0][1];
  // Where the soup's own reading of the map (`soup-grid.ts`) has that place: a spot put there, and looked for all round.
  const spot = new Float32Array(b.Grid.SIZE);
  for (let y = 0; y < b.Grid.SH; y += 1) for (let x = 0; x < b.Grid.SW; x += 1) spot[y * b.Grid.SW + x] = Math.exp(-(near(x + 0.5 - places[k].x * b.Grid.SW, b.Grid.SW) ** 2 + near(y + 0.5 - places[k].y * b.Grid.SW, b.Grid.SH) ** 2) / 18);
  const eyeOf = (yaw, pitch) => { const [s, c, t, u] = [Math.sin(yaw), Math.cos(yaw), Math.sin(pitch), Math.cos(pitch)]; return { focal: 180, fx: s * u, fy: t, fz: c * u, rx: c, ry: 0, rz: -s, ux: -s * t, uy: u, uz: -c * t }; };
  const row = new Float32Array(w);
  let [best, eye] = [0, null];
  for (let p = -1; p <= 1; p += 1) for (let y = 0; y < 8; y += 1) {
    const one = eyeOf((y * Math.PI) / 4, p * 0.6);
    b.Grid.aimRound(b.Grid.SHARP, { cx: at.x, cy: at.y, eye: one }, w, h);
    b.Grid.readRound(b.Grid.SHARP, 0, spot);
    let mid = 0;
    for (let v = h / 2 - 12; v < h / 2 + 12; v += 1) { b.Grid.rowRound(b.Grid.SHARP, 0, v, row); for (let u = w / 2 - 60; u < w / 2 + 60; u += 1) mid = Math.max(mid, row[u]); }
    if (mid > best) [best, eye] = [mid, one];
  }
  b.Grid.aimRound(b.Grid.SHARP, { cx: at.x, cy: at.y, eye }, w, h);
  b.Grid.readRound(b.Grid.SHARP, 0, spot);
  let [is, wx, wy] = [0, 0, 0];
  for (let v = 0; v < h; v += 1) { b.Grid.rowRound(b.Grid.SHARP, 0, v, row); for (let u = 0; u < w; u += 1) if (row[u] > is) [is, wx, wy] = [row[u], u, v]; }
  // The opening the same way: its own light by its own steps (a yellow's is brighter to the eye than a blue's), a hand's breadth together.
  const sky = new Uint32Array(w * h);
  I.openingSky(sky, w, h, eye, cycle, 0.03, at.x, at.y, b.palette, b.ground, clock.now, false, O.TO_MIDDLE.get(state.galaxy));
  const steps = new Map([...b.D.openingRamp(b.D.placesOf(cycle).inks, b.palette, b.palette.nigrosine)].map((ink, i) => [ink, i % 5]));
  const light = Float32Array.from(sky, (c) => (steps.get(c) ?? 0) / 4);
  let [most, sx, sy] = [0, 0, 0];
  const sums = [];
  for (let v = 8; v < h - 8; v += 2) for (let u = 8; u < w - 8; u += 2) {
    let sum = 0;
    for (let j = -8; j <= 8; j += 1) for (let i = -8; i <= 8; i += 1) sum += light[(v + j) * w + u + i];
    sums.push([sum, u, v]);
    if (sum > most) [most, sx, sy] = [sum, u, v];
  }
  // (Broad and all as bright: its middle, of what is within a fortieth of the most and about it.)
  const flat = sums.filter(([sum, u, v]) => sum > most * 0.975 && Math.hypot(u - sx, v - sy) < 40);
  sx = flat.reduce((t, c) => t + c[1], 0) / flat.length;
  sy = flat.reduce((t, c) => t + c[2], 0) / flat.length;
  const ray = (x, y) => { const v = [x + 0.5 - w / 2, h / 2 - y - 0.5, eye.focal]; const l = Math.hypot(...v); return v.map((c) => c / l); };
  const [p, q] = [ray(wx, wy), ray(sx, sy)];
  const off = (Math.acos(Math.min(1, p[0] * q[0] + p[1] * q[1] + p[2] * q[2])) * 180) / Math.PI;
  // Looked straight at, the nearest and largest: its colour, not a flat white (Luke's eyes).
  const pale = [0.0045, 0.01, 0.02, 0.03].map((f) => { const px = new Uint32Array(w * h); I.openingSky(px, w, h, eye, cycle, f, at.x, at.y, b.palette, b.ground, clock.now, false, O.TO_MIDDLE.get(state.galaxy)); return px.reduce((t, c) => t + (steps.get(c) === 4 ? 1 : 0), 0) / px.length; });
  ok(Math.max(...pale) < 0.06, `looked straight at, it is no white patch: the palest ink on ${pale.map((v) => (100 * v).toFixed(0)).join(', ')} in a hundred cells`);
  ok(is > 0.5 && off <= 10, `the brightest colour is where the map has the nearest area: ${off.toFixed(1)} degrees off (cycle ${n}, ${is.toFixed(2)})`);
}
if (asked(5)) {
  const state = carried(0.048);
  b.makeSoup(state);
  const both = [0.05 - FRAME / 2, 0.05 + FRAME / 2].map((f) => { clock.now = moment(N + 1, f); return draw(state); });
  const lit = litOf(both[0]);
  const all = lit.reduce((a, c) => a + c, 0);
  const other = both[0].reduce((a, c, i) => a + (lit[i] === 1 && both[1][i] !== c ? 1 : 0), 0);
  ok(all > w * h * 0.2 && other / all <= 0.12, `as the soup begins ${((100 * other) / all).toFixed(1)} of a hundred lit cells differ from the picture before (${all} lit)`);
  clock.now = moment(N + 1, 0.0512);
  const later = draw(state);
  ok(differ(later, both[1]) > 0, 'and the soup does come');
}
if (asked(6)) {
  const f = 0.01;
  const state = carried(0.052);
  const { ignite } = b.Rails.patchRailsOf(state.cosmos.cycle);
  const lights = ignite[patchOf(state)];
  // Through the opening, its picture is the opening's and nothing else's.
  for (const at of [0.001, f, 0.03, 0.0499]) {
    clock.now = moment(N + 1, at);
    const px = draw(state);
    const sky = new Uint32Array(w * h);
    const place = O.placeInSoup(state.cosmos.cycle, state.dot);
    I.openingSky(sky, w, h, { ...state.galaxy.camera }, state.cosmos.cycle, state.cosmos.n === N + 1 ? (clock.now - moment(N + 1, 0)) / 600_000 : 0, place.x, place.y, b.palette, b.ground, clock.now, false, O.TO_MIDDLE.get(state.galaxy));
    // (The moment in milliseconds is a hair off the share: a cell's ink may go by it, a star would not.)
    ok(differ(px, sky) < w * h * 0.001, `at ${at} nothing but the opening is on the sky (${differ(px, sky)} cells of anything else)`);
  }
  // The other ways of seeing have it too (WEIGHT draws no sky, and had none of it).
  for (const layer of ['gases', 'heat', 'weight']) {
    const other = bench({ plant, w, h, N, over: { layer } });
    const one = other.stay();
    other.go(one, N + 1, 0.03);
    // (One way passes into another over 0.7 s.)
    for (let k = 0; k < 60; k += 1) { other.step(one); other.draw(one); }
    // (By how many inks there are away from the middle, where WEIGHT has its chart.)
    const inks = new Set();
    other.draw(one).forEach((c, i) => { if (Math.hypot((i % w) - w / 2, Math.floor(i / w) - h / 2) > 88) inks.add(c); });
    ok(inks.size > 8, `seen in ${layer.toUpperCase()} the opening is all round too (${inks.size} inks out there)`);
  }
  // In the dark: its own gas about its middle, no sun, and nothing beyond.
  const dark = (at) => {
    go(state, N + 1, at, 500);
    step(state, 61);
    const px = draw(state);
    let [gas, beyond] = [0, 0];
    for (let i = 0; i < px.length; i += 1) if (px[i] !== 0 && luma(px[i]) > luma(b.ground) + 12) { if (Math.hypot(i % w - w / 2, Math.floor(i / w) - h / 2) < h * 0.32) gas += 1; else beyond += 1; }
    return { gas, beyond, px };
  };
  const seen = [0.1, 0.2, lights - 0.004].map(dark);
  ok(seen.every((s) => s.gas > 20 && s.beyond === 0), `until it lights at ${lights.toFixed(4)}: its own gas and nothing beyond it (${seen.map((s) => `${s.gas}, ${s.beyond}`).join('; ')} cells)`);
  ok(state.rung === 'galaxy' && state.phase.place.stage === 'unlit' && state.wait?.left === 1, 'you are there still, waiting');
  {
    const px = draw(state);
    const rows = Array.from({ length: h }, (_, y) => { let n = 0; for (let x = 0; x < w; x += 1) if (luma(px[y * w + x]) > luma(b.ground) + 12) n += 1; return n; });
    const tall = (rows.findLastIndex((n) => n > 1) - rows.findIndex((n) => n > 1)) / h;
    ok(tall > 0.22 && tall < 0.5, `with the whole cloud in sight, about a third of the picture's height (${(100 * tall).toFixed(0)} in a hundred)`);
  }
  step(state, 0);
  go(state, N + 1, lights + 0.002);
  step(state, 100);
  const lit = dark(lights + 0.02);
  // (Blue gas, then warm suns.)
  const warm = (px) => { let [red, all] = [0, 0]; for (const c of px) if (luma(c) > luma(b.ground) + 12) { all += 1; if ((c & 255) > ((c >>> 16) & 255)) red += 1; } return red / Math.max(1, all); };
  ok(state.phase.place.stage === 'young' && warm(seen[2].px) < 0.1 && warm(lit.px) > 0.25 && !state.wait, `then it lights round you (${state.phase.place.stage}: ${(100 * warm(seen[2].px)).toFixed(0)} in a hundred of its cells warm before, ${(100 * warm(lit.px)).toFixed(0)} after)`);
}
if (asked(12)) {
  // BEFORE THE FOG HAS CLEARED THERE IS NO GALAXY: the picture is the bare sky, for who stayed and for who rolled in.
  const state = b.stay();
  go(state, N + 1, 0.0001);
  b.makeSoup(state);
  const { cycle } = state.cosmos;
  const rolled = b.rolled(state.dot, N + 1, 0.0533);
  for (const [who, one] of [['who stayed', state], ['who rolled in', rolled]]) for (const at of [0.0533, 0.0733]) {
    clock.now = moment(N + 1, at) - 1000 / 60;
    step(one);
    draw(one);
    const px = draw(one);
    const sky = new Uint32Array(w * h);
    // (The opening lies under the soup until its own light is all there.)
    const place = O.placeInSoup(cycle, one.dot);
    I.openingSky(sky, w, h, { ...one.galaxy.camera }, cycle, at, place.x, place.y, b.palette, b.ground, clock.now, false, O.TO_MIDDLE.get(one.galaxy));
    b.D.soupSky(sky, w, h, { ...one.galaxy.camera }, false, false, cycle, at, one.cosmos.rails.matterX[one.dot], one.cosmos.rails.matterY[one.dot], b.palette, b.ground);
    const off = differ(px, sky);
    ok(litOf(sky).some((c) => c === 1) && off < w * h * 0.002, `${who} at ${at}: nothing on the sky but the soup (${off} cells of anything else)`);
    let names = 0;
    for (let y = 1; y < h; y += 4) for (let x = 1; x < w; x += 4) if (E.probe(one, x, y, values, env) !== null) names += 1;
    ok(names === 0, `${who} at ${at}: no name wherever you point (${names})`);
  }
  // Then its gas comes up out of the dark, in some seconds, few of it first and none of it going again.
  const till = I.opensTill();
  const count = (after) => { clock.now = moment(N + 1, till) + after * 1000; step(state, 1, 0); const px = draw(state); return px.reduce((n, c) => n + (c !== 0 && luma(c) > luma(b.ground) + 12 ? 1 : 0), 0); };
  const up = [0.02, 1, 2, 3, 4, 5, 6, 7.1, 9].map(count);
  const all = up[7];
  ok(all > 100 && up[0] <= all * 0.01 && up[2] < all * 0.2 && up[4] > all * 0.15 && up[4] < all * 0.7 && up.every((n, k) => k === 0 || n >= up[k - 1] * 0.98), `as the fog has cleared its gas comes up over some seconds, thin first: ${up.join(', ')} cells`);
}
if (asked(13)) {
  // No mark of any body in a galaxy with no suns; they begin when it lights.
  // (Of three hours, one at least whose galaxy has a crash to mark at one of these moments: whether it has goes by how long it lives, so by the map.)
  let marked = 0;
  let last = null;
  for (const hour of [2672, 2674, 2676]) {
  if (marked > 0) break;
  const other = bench({ plant, w, h, N: hour });
  const state = last = other.stay(hour);
  const most = (at, frames) => { other.go(state, hour + 1, at, 400); let n = 0; for (let k = 0; k < frames; k += 1) { other.step(state); const said = other.E.marks(state, other.values, other.env); if (said?.marks) n = Math.max(n, said.marks.length); } return n; };
  const dark = [0.03, 0.0733, 0.1, 0.2].map((at) => most(at, 90));
  ok(state.phase.place.stage === 'unlit' && dark.every((n) => n === 0), `until it lights no crash is marked in it (${dark.join(', ')})`);
  const lights = other.Rails.patchRailsOf(state.cosmos.cycle).ignite[other.Places.patchIndexOf(state.cosmos.cycle.matter.qx[state.dot], state.cosmos.cycle.matter.qy[state.dot])];
  let after = 0;
  for (const on of [0.01, 0.03, 0.06, 0.1, 0.15, 0.2]) after = Math.max(after, most(lights + on, 90));
  marked = after;
  }
  ok(last.rung === 'galaxy' && last.phase.place.stage !== 'unlit' && marked > 0, `and after that they are (${marked} at once, ${last.phase.place.stage})`);
}
if (asked(14)) {
  // THE BOX: the gas thins out on every side. From where you wait, turned 24 ways: out from its middle its bright cells stand apart, none of it a solid block to the edge.
  const other = bench({ plant, w, h, N: 2672 });
  const state = other.stay(2672);
  other.go(state, 2673, 0.12, 400);
  other.step(state, 60);
  const { yaw, pitch } = state.galaxy.visit;
  let [worst, where, least] = [0, 0, Infinity];
  for (let k = 0; k < 24; k += 1) {
    Object.assign(state.galaxy.visit, { yaw: yaw + (k % 8) * 0.79, pitch: Math.max(-1.35, Math.min(1.35, pitch + Math.floor(k / 8) * 0.7)) });
    other.step(state, 2);
    const px = other.draw(state);
    // (Its bright gas, not the faint halo of grains it lies in.)
    const lit = Uint8Array.from(px, (c) => (luma(c) > luma(b.ground) + 60 ? 1 : 0));
    const at = [];
    lit.forEach((c, i) => { if (c === 1) at.push([i % w, Math.floor(i / w), i]); });
    const [mx, my] = [0, 1].map((n) => at.reduce((sum, p) => sum + p[n], 0) / at.length);
    const off = at.map((p) => Math.hypot(p[0] - mx, p[1] - my));
    const inner = [...off].sort((p, q) => p - q)[Math.floor(at.length * 0.6)];
    // (Of the outer four in ten: how many have six or more of the eight about them lit too.)
    const outer = at.filter((_, n) => off[n] >= inner);
    const hemmed = outer.filter(([, , i]) => [-w - 1, -w, -w + 1, -1, 1, w - 1, w, w + 1].reduce((sum, d) => sum + (lit[i + d] ?? 0), 0) >= 6).length / outer.length;
    least = Math.min(least, at.length);
    if (hemmed > worst) [worst, where] = [hemmed, k];
  }
  ok(least > 200 && worst < 0.2, `its gas is no solid block from any of 24 sides (at most ${(100 * worst).toFixed(0)} in a hundred of its outer cells hemmed in, view ${where}; at least ${least} cells of it)`);
}
if (asked(7)) {
  const state = carried(0.0295);
  const twin = (() => { const was = clock.now; const s = b.rolled(state.dot, N + 1, 0.0295); clock.now = was; return s; })();
  Object.assign(twin.galaxy, { waits: true, turns: 0 });
  const [v, t] = [state.galaxy.visit, twin.galaxy.visit];
  Object.assign(t, { yaw: v.yaw, pitch: v.pitch, zoom: v.zoom, shown: v.shown, off: { ...v.off } });
  const to = moment(N + 1, 0.03);
  while (clock.now < to) { clock.now = Math.min(to, clock.now + 100); E.step(state, values, env); E.step(twin, values, env); }
  const [p, q] = [draw(state), draw(twin)];
  ok(litOf(p).reduce((a, c) => a + c, 0) > 1000 && differ(p, q) === 0, `rolled in from the map at 0.03 you see what who stayed sees (${differ(p, q)} cells differ)`);
}
if (asked(8)) {
  for (const key of ['wheel-out', 'wide']) for (const at of [0.002, 0.03, 0.2]) {
    const state = b.stay();
    go(state, N + 1, at, at > 0.1 ? 500 : 200);
    const { dot } = state;
    // (Where the galaxy's own last picture has its middle: there the map takes it over. Near the screen's middle for today's galaxy, 14 cells off for the one the map that gathers gently has there.)
    let mid = [w / 2, h / 2];
    const { middleCell } = b.lib('cyclical/road.ts');
    let [depth, jump, slide, n] = [O.depthOf(state, O.galaxyValues(state, values)), 0, 0, 0];
    E.action(state, key, values, env);
    // (ESC lets go of what is followed first, as in any galaxy: the second is the way out.)
    if (key === 'wide') { step(state, 2); E.action(state, key, values, env); depth = O.depthOf(state, O.galaxyValues(state, values)); }
    let rolls = 1;
    for (; n < 400 && (state.rung !== 'cosmos' || n < 60); n += 1) {
      // (It stands some three rolls in from the galaxy's far end: rolled on out.)
      if (key === 'wheel-out' && state.rung !== 'cosmos' && n % 12 === 11) { E.action(state, key, values, env); rolls += 1; }
      if (state.rung === 'galaxy') { const at = middleCell(state.galaxy); mid = [at.x, at.y]; }
      step(state);
      draw(state);
      const is = O.depthOf(state, state.rung === 'cosmos' ? values : O.galaxyValues(state, values));
      jump = Math.max(jump, is / depth, depth / is);
      depth = is;
      if (state.rung === 'cosmos' && depth > 8) { const p = S.dotAt(state.cosmos, dot, env); slide = Math.max(slide, Math.hypot(p.x - mid[0], p.y - mid[1])); }
    }
    ok(state.rung === 'cosmos' && jump <= 1.26 && slide < 12 && (at > 0.05 || rolls === 1), `${key} at ${at}: out on the map at that dot${key === 'wheel-out' ? ` in ${rolls} rolls` : ''}, nothing by more than a roll${at < 0.05 && key === 'wheel-out' && rolls > 1 ? ' BUT IN MORE THAN ONE' : ''} (${jump.toFixed(2)} times at most in one picture, the dot ${slide.toFixed(1)} cells off the middle)`);
    ok(Math.abs(state.cosmos.rails.f - at) < 0.02 && state.cosmos.n === N + 1 && !state.stay && !state.wait, 'and it is the same moment there');
  }
}
if (asked(9)) {
  const state = carried(0.0015);
  for (const at of [0.0015, 0.002, 0.02, 0.0502]) {
    go(state, N + 1, at);
    if (at > 0.05) b.makeSoup(state);
    const [one, ...more] = [0, 1, 2, 3].map(() => { E.step(state, values, env); return draw(state); });
    ok(litOf(one).some((c) => c === 1) && more.every((px) => differ(px, one) === 0), `time stopped at ${at}: not a cell changes`);
  }
  // Back inside the opening, the same picture.
  clock.now = moment(N + 1, 0.03);
  const there = draw(state);
  clock.now = moment(N + 1, 0.0025);
  draw(state);
  clock.now = moment(N + 1, 0.03);
  ok(differ(there, draw(state)) === 0, 'gone back and come again: the same picture');
  // Motion off.
  const off = bench({ plant, w, h, N, still: true });
  const s = off.stay();
  off.go(s, N + 1, 0.0002, 60_000);
  Object.assign(I.OPENING_WORK, { streaks: 0 });
  Object.assign(off.I.OPENING_WORK, { streaks: 0 });
  const still = off.draw(s);
  ok(s.rung === 'galaxy' && off.I.OPENING_WORK.streaks === 0 && litOf(still).reduce((a, c) => a + c, 0) > 200, 'motion off: no rush, the opening whole');
  ok(differ(still, off.draw(s)) === 0, 'one still a step');
}
if (asked(10)) {
  const state = carried(0.0012);
  const W = I.OPENING_WORK;
  const looks = () => { const c = state.galaxy.camera; return [c.fx, c.fy, c.fz].join(' '); };
  const from = looks();
  const count = (n = 1) => { Object.assign(W, { aimed: 0, inked: 0, streaks: 0 }); for (let k = 0; k < n; k += 1) { step(state); draw(state); } return { aimed: W.aimed / n / (w * h), inked: W.inked / n / (w * h), streaks: W.streaks / n }; };
  count();
  const rush = count(10);
  ok(rush.aimed === 0 && rush.streaks > 20 && rush.streaks <= 400, `the rush, looking still: no cell aimed, ${rush.streaks.toFixed(0)} streaks a picture (never over 400)`);
  // (MOMENTUM: while the areas glide each cell's look is worked out again, a quarter of a cell at a time, so less and less often.)
  const glide = [0.003, 0.006, 0.012, 0.03].map((f) => { go(state, N + 1, f); count(); return count(30).aimed; });
  ok(glide.every((v, k) => v <= 1 && (k === 0 || v <= glide[k - 1])) && glide[3] < 0.1, `looking still while they glide, each is aimed ${glide.map((v) => v.toFixed(2)).join(', ')} times a picture at 0:11, 0:22, 0:43 and 1:48`);
  go(state, N + 1, 0.0312);
  count();
  const colour = count(10);
  ok(looks() === from, 'nobody turning it, the view has not turned by a hair');
  ok(colour.aimed === 0 && colour.inked === 1 && colour.streaks === 0, 'in the colour, looking still: none aimed, each cell inked once');
  state.galaxy.visit.yaw += 0.05;
  const turning = count(3);
  ok(turning.aimed > 0 && turning.aimed <= 1, `turning: each aimed once a picture at most (${turning.aimed.toFixed(2)})`);
  draw(state);
  Object.assign(W, { aimed: 0, inked: 0, streaks: 0 });
  for (let k = 0; k < 3; k += 1) { E.step(state, values, env); draw(state); }
  ok(W.aimed + W.inked + W.streaks === 0, 'time stopped: nothing at all');
}
if (asked(11)) {
  const [near, FALLS] = [(d, size) => d - size * Math.round(d / size), 0.05];
  const { COAST, coastLeft, coastKnot, openingFront, placesOf } = b.D;
  const state = carried(0.0001);
  const { cycle } = state.cosmos;
  const { places } = placesOf(cycle);
  const [mx, my, s] = [w / 2, h / 2, Math.max(w, h * 2)];
  const spots = places.map((p) => [near(p.x - 0.5, 1) * s, near(p.y - 0.25, 0.5) * s]).filter(([x, y]) => Math.abs(x) < mx - 12 && Math.abs(y) < my - 12 && Math.hypot(x, y) > 20);
  const lead = ([x, y]) => Math.min(1, Math.hypot(x, y) / mx);
  const on = (spot, f) => coastKnot(...spot, mx, my, coastLeft(f, lead(spot)));
  /** The most of its speed anything loses from one picture to the next, once it moves at all (a hundredth of a cell a picture). */
  const brakes = (at) => {
    let [worst, was, last] = [0, null, at(0.0009)];
    for (let f = 0.0009 + FRAME; f < 0.03; f += FRAME) {
      const is = at(f);
      const speed = Math.hypot(...is.map((v, k) => v - last[k]));
      if (was !== null && was > 0.01) worst = Math.max(worst, 1 - speed / was);
      [was, last] = [speed, is];
    }
    return worst;
  };
  const map = Math.max(...spots.map((spot) => brakes((f) => on(spot, f))));
  ok(spots.length > 5 && map < FALLS, `on the map nothing stops dead: of its speed no knot loses more than ${(100 * map).toFixed(1)} in a hundred from one picture to the next (${spots.length} followed)`);
  const way = O.TO_MIDDLE.get(state.galaxy);
  const place = O.placeInSoup(cycle, state.dot);
  const ways = places.flatMap((p) => I.waysTo(p.x - place.x, p.y - place.y));
  const inside = Math.max(...ways.map((d) => brakes((f) => { const c = I.comingTo(d, way, 0.9 * coastLeft(f, 0)); return [c.x * 180, c.y * 180, c.z * 180]; })));
  ok(inside < FALLS, `nor from inside does an area (${(100 * inside).toFixed(1)} in a hundred, ${ways.length} followed)`);
  // And the picture does it: each area's own heart found on the map, at 0:15 and as the pour begins.
  const hand = bench({ plant, w, h, N, on: false });
  const web = hand.stay();
  const heart = (px, [x, y]) => {
    let [sum, ax, ay] = [0, 0, 0];
    for (let v = Math.max(0, Math.round(y) - 9); v <= Math.min(h - 1, Math.round(y) + 9); v += 1) for (let u = Math.max(0, Math.round(x) - 9); u <= Math.min(w - 1, Math.round(x) + 9); u += 1) { const l = Math.max(0, luma(px[v * w + u]) - 90) ** 2; sum += l; ax += l * (u + 0.5); ay += l * (v + 0.5); }
    return sum === 0 ? null : [ax / sum, ay / sum];
  };
  hand.go(web, N + 1, 0.0041);
  const [early, alone] = [hand.draw(web), spots.filter((a) => spots.every((c) => c === a || Math.hypot(a[0] - c[0], a[1] - c[1]) > 24))];
  hand.go(web, N + 1, 0.0195);
  const late = hand.draw(web);
  const goes = alone.map((spot) => { const [a, z] = [heart(early, on(spot, 0.0041)), heart(late, on(spot, 0.0195))]; const [p, q] = [on(spot, 0.0041), on(spot, 0.0195)]; return a === null || z === null ? null : { went: Math.hypot(a[0] - z[0], a[1] - z[1]), should: Math.hypot(p[0] - q[0], p[1] - q[1]) }; }).filter(Boolean);
  const mid = (list) => [...list].sort((x, y) => x - y)[list.length >> 1];
  ok(goes.length > 2 && mid(goes.map((g) => Math.abs(g.went - g.should))) < 1.5 && mid(goes.map((g) => g.went)) > 3, `and the areas are seen to: from 0:15 to 1:10 they go on ${mid(goes.map((g) => g.went)).toFixed(1)} cells (their law says ${mid(goes.map((g) => g.should)).toFixed(1)}; ${goes.length} by themselves)`);
  let creeps = true;
  for (let t = 0.02; t < 0.97; t += 0.01) creeps &&= openingFront(t + 0.01, false) > openingFront(t, false);
  ok(creeps, 'the pour creeps on until the soup');
  // What it hands on is what it always was; and none of it with motion off.
  const plain = bench({ plant, w, h, N, on: false, coast: false });
  const then = plain.stay();
  let [other, first] = [0, 0];
  for (const f of [0.0045, 0.0499999, 0.0501, 0.06]) {
    hand.clock.now = plain.clock.now = moment(N + 1, f);
    if (f > 0.05) { hand.makeSoup(web); plain.makeSoup(then); }
    for (const [e, one] of [[hand, web], [plain, then]]) e.E.step(one, e.values, e.env);
    const cells = differ(hand.draw(web), plain.draw(then));
    if (f < 0.01) first = cells; else other += cells;
  }
  ok(first > 100 && other === 0, `at 3:00 and after not a cell of the map is moved by it (${other}; at 0:16 ${first} are)`);
  const eye = { ...state.galaxy.camera };
  const from3 = [true, false].map((yes) => { COAST.on = yes; const sky = new Uint32Array(w * h); b.D.pourOf(cycle, Infinity); I.openingSky(sky, w, h, eye, cycle, 0.05, place.x, place.y, b.palette, b.ground, yes ? 7 : 7.0001, false, way); return sky; });
  COAST.on = true;
  ok(differ(...from3) === 0, `nor of the sky from inside (${differ(...from3)})`);
  for (const f of [0.0045, 0.03, 0.045]) {
    const quiet = [true, false].map((yes) => { const one = bench({ plant, w, h, N, on: false, coast: yes, still: true }); one.clock.now = moment(N + 1, f); const t = one.E.init(one.env, one.values); one.D.OPENING.late = Infinity; one.E.step(t, one.values, one.env); return one.draw(t); });
    ok(differ(...quiet) === 0 && litOf(quiet[0]).some((c) => c === 1), `motion off at ${f}: as it was`);
  }
}
console.log(`OPENING FROM INSIDE: ${claims - bad} of ${claims} claims hold`);
process.exitCode = bad > 0 ? 1 : 0;
