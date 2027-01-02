/*
 * WHOLE (SURVEY in the code: `cyclical/survey.ts`), run through OMEGA's own engine in plain node:
 *  1. the whole universe is on the screen, every place of it, at every window shape where no more than 12 in 100 is then there twice; at others it is as much nearer (NO BARS 2: `check-omega-no-bars-2.cjs`);
 *  2. in every act of the cycle, the picture inside the chart is the whole web's own, dot for dot, and round it, to the window's edges, it goes on in the same light;
 *  3. back is the same place: from inside a galaxy (its picture dot for dot), from the web zoomed in (the same camera), and with a
 *     galaxy picked (on the same cell though its thread has moved it);
 *  4. the chart does not move while you look, as the universe spreads and draws in;
 *  5. rolling out past the furthest zoom comes here; a roll in leaves it for that place; ESC goes back;
 *  6. rolled in or clicked, it goes to that very place; other galaxies by then (DETAIL, a new cycle) and SANDBOX leave you where you were;
 *  7. reduced motion: one press, one still picture; the page has the key and the engine.
 *   --plant <name>: a fault put in on purpose (each is caught): fill, touch, spread, round, edge, seen, bars, jump, sink, older, blank, gone, out, early
 */
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { REPO, engine, random } = require('./THE-VIEW/load.cjs');

const PLANTS = {
  // Come back to a galaxy of another age; and the way back into it without the picture that was left.
  older: [/  SURVEYS\.delete\(state\);\n  if \(same/, '  SURVEYS.delete(state);\n  if (state.galaxy !== null) state.galaxy.age = (state.galaxy.age ?? 1) * 0.8;\n  if (same'],
  // A sun put out on the way back that its book has living; and suns that go on ending while you look at the chart.
  out: [/  SURVEYS\.delete\(state\);\n  if \(same/, '  SURVEYS.delete(state);\n  if (state.galaxy !== null) state.galaxy.sb.how[state.galaxy.sb.how.indexOf(0)] = 2;\n  if (same'],
  early: [/  if \(survey\.mode === 'on'\) \{\n    settle\(survey, cosmos\);/, "  if (survey.mode === 'on') {\n    if (state.galaxy !== null) state.galaxy.sb.how[state.galaxy.sb.how.indexOf(0)] = 2;\n    settle(survey, cosmos);"],
  blank: [/\(survey\.mode === 'out' \|\| state\.rung === 'galaxy'\)\) drawShot/, "survey.mode === 'out') drawShot"],
  // The box filled, not fitted; the root you were on looked through; the zoom not following the spread; the strips not the map going round; what crosses the edge cut off there.
  sink: [/\* \(scale < 1 \? edgeAt\(laid, share\) : 1\)/, '* 1'],
  jump: [/y: fold\(cam\.y - off/, 'y: fold(cam.y + 0 * off'],
  bars: [/else if \(each\.y1 >= height/, 'else if (each.y1 > height'],
  fill: [/const tall = w \/ W <= h \/ H;/, 'const tall = w / W > h / H;'],
  touch: [/const own: Root = \{ \.\.\.newRoot\(\)/, 'const own: Root = Object.assign(left, newRoot()) && { ...newRoot()'],
  spread: [/const z = 1 \/ spreadNow\(cosmos\);/, 'const z = 1;'],
  round: [/const from = fold\(y - down\.from, down\.span\) \* across\.span;/, 'const from = Math.min(down.span - 1, Math.max(0, y - down.from)) * across.span;'],
  seen: [/  seen\(state, values, pixels, env, \(\) => \{/, '  ((_a: unknown, _b: unknown, _c: unknown, _d: unknown, run: () => void) => run())(state, values, pixels, env, () => {'],
  edge: [/x: HOME_CAM\.x \+ 1e-9/, 'x: HOME_CAM.x'],
  // (Its last picture grown back out of the chart, its universe gone.)
  gone: [/survey\.mode !== 'out' && goneNow\(state, values\) !== null/, 'false'],
};
/** `--only galaxy`: one part of it (each stands by itself). */
const only = process.argv.includes('--only') ? process.argv[process.argv.indexOf('--only') + 1] : null;
const part = (name, run) => {
  if (only === null || only === name) run();
};
const plant = process.argv.includes('--plant') ? process.argv[process.argv.indexOf('--plant') + 1] : null;
const e = engine(
  plant === null
    ? null
    : (file, source) => {
        if (path.basename(file) !== 'survey.ts') return source;
        const p = PLANTS[plant];
        for (let i = 0; i < p.length; i += 2) {
          assert.match(source, p[i], `the plant "${plant}" still has its line`);
          source = source.replace(p[i], p[i + 1]);
        }
        return source;
      },
);
const { S, O, V, C, clock, palette, spreadAt } = e;
const { H, W } = e.lib('cyclical/rails.ts');
const values = e.values({ detail: 'low' });
let claims = 0;
const ok = (told, words) => {
  assert.ok(told, words);
  claims += 1;
};
const DT = 1000 / 60;
const N = 40;

/** A sky at share `f`, on a grid. */
function sky(f, w = 240, h = 129, still = false) {
  clock.now = e.moment(N, f);
  const env = { w, h, pointer: null, solids: [], random: random(7), still, ground: 0 };
  const state = V.surveyEngine.init(env, values);
  const run = { env, state, pixels: new Uint32Array(w * h) };
  run.step = (n = 1, dt = DT) => {
    for (let k = 0; k < n; k += 1) {
      clock.now += dt;
      V.surveyEngine.step(state, values, env);
    }
  };
  run.draw = () => {
    run.pixels.fill(0);
    V.surveyEngine.render(state, values, run.pixels, palette, env);
    return run.pixels.slice();
  };
  run.act = (name) => V.surveyEngine.action(state, name, values, env);
  /** Steps and draws until the way is over (at most two seconds). */
  run.way = (want, dt = DT) => {
    for (let k = 0; k < 130; k += 1) {
      run.draw();
      if ((V.surveying(state) && k > 90) || (want === 'back' && state.cosmos.root !== run.own && k > 0)) return;
      run.step(1, dt);
    }
  };
  run.survey = () => {
    run.act('survey');
    run.step();
    run.own = state.cosmos.root;
    run.way('on');
  };
  run.back = () => {
    run.act('survey');
    run.way('back');
  };
  run.step(2);
  return run;
}
const same = (a, b) => {
  let off = 0;
  for (let i = 0; i < a.length; i += 1) if (a[i] !== b[i]) off += 1;
  return off;
};

/** The cells where a black hole stands, or would (it is there once, so its two places differ), or HOME's ring and word. */
function spare({ state, env }) {
  const { w, h } = env;
  const { x0, y0, bw, bh } = V.fitBox(w, h, env.solids);
  const out = new Uint8Array(w * h);
  const inside = { ...env, w: bw, h: bh };
  const home = S.dotAt(state.cosmos, S.homeDotOf(state.cosmos.cycle), inside);
  for (const t of [...S.holesWhole(state.cosmos, inside).map((t) => ({ ...t, tall: t.reach })), { ...home, reach: 50, tall: 16 }]) for (const i of [-1, 0, 1]) for (const j of [-1, 0, 1]) {
    const [cx, cy] = [t.x + x0 + i * bw, t.y + y0 + j * bh];
    for (let y = Math.max(0, Math.floor(cy - t.tall - 1)); y < Math.min(h, cy + t.tall + 1); y += 1) for (let x = Math.max(0, Math.floor(cx - t.reach - 1)); x < Math.min(w, cx + t.reach + 1); x += 1) out[y * w + x] = 1;
  }
  return out;
}

/* ---------------------------------------------------------------- 1. every shape of window */
part('shapes', () => {
for (const [w, h] of [[600, 323], [480, 270], [860, 360], [320, 320], [98, 211], [161, 90], [1000, 200], [301, 160]]) {
  const { x0, y0, bw, bh } = V.fitBox(w, h);
  // (Never less than fits, and where that leaves more than 12 in 100 of a side for the web to go round in, just so much bigger.)
  const [most, tall] = [Math.max(Math.min(w, 2 * h), 0.88 * w, 1.76 * h), w <= 2 * h];
  ok(Math.abs(bw - most) <= 2, `${w} by ${h}: as big as it goes, and as is asked (${x0}, ${y0}, ${bw} by ${bh})`);
  if (most === Math.min(w, 2 * h)) ok(x0 >= 0 && y0 >= 0 && x0 + bw <= w && y0 + bh <= h && (tall ? bw === w : bh === h), `${w} by ${h}: all of it is on the screen`);
  const view = S.viewAt(bw, bh, { x: W / 2, y: H / 2, z: 1 }, 1);
  ok(view.ws - bw <= 1.01 && view.hs - bh <= 1.01, `${w} by ${h}: all of it, within a cell (${view.ws.toFixed(1)} by ${view.hs.toFixed(1)} in ${bw} by ${bh})`);
}
});

part('bars', () => {
  // The page's bars: 1920 by 1080 and Luke's 2400 by 1290, in cells of 4, a bar along the foot (and a floating dock, not right across).
  for (const [w, h, bar] of [[480, 270, 23], [600, 323, 23], [320, 320, 30]]) {
    const solids = [{ x0: 0, y0: h - bar, x1: w, y1: h }, { x0: 180, y0: h - bar - 20, x1: 300, y1: h - bar }];
    const { y0, bw, bh } = V.fitBox(w, h, solids);
    // (A square window: nearer, past its two sides, but never behind the bar.)
    ok(y0 >= 0 && y0 + bh <= h - bar, `${w} by ${h}: the whole chart is above the bar (rows ${y0} to ${y0 + bh} of ${h - bar})`);
    ok(bw === w || bh === h - bar || (bw > w && Math.abs(bh - 0.88 * (h - bar)) <= 1), 'as big as that leaves room for');
  }
  const run = sky(0.5, 240, 135);
  run.env.solids = [{ x0: 0, y0: 123, x1: 240, y1: 135 }];
  run.survey();
  const { y0, bw, bh } = V.fitBox(240, 135, run.env.solids);
  const a = run.draw();
  let wrong = 0;
  const once = spare(run);
  for (let y = 0; y + bh < 135; y += 1) for (let x = 0; x < 240; x += 1) if (once[y * 240 + x] === 0 && a[y * 240 + x] !== a[(y + bh) * 240 + x]) wrong += 1;
  ok(wrong === 0 && y0 + bh <= 123, `drawn there, and it goes on behind the bar (${wrong} cells are not)`);
  // The crunch takes over from the chart with no jump: the last picture before it and the first of it.
  clock.now = e.moment(N, 0.9199);
  run.step(2);
  const last = run.draw();
  clock.now = e.moment(N, 0.9201);
  run.step(2);
  const first = run.draw();
  // (Which way up or down the one fits the other best, of all to 12 rows: the holes are all there is by now.)
  const fits = Array.from({ length: 25 }, (_, k) => {
    let n = 0;
    for (let y = 16; y < 105; y += 1) for (let x = 0; x < 240; x += 1) if (last[y * 240 + x] !== 0 && first[(y + k - 12) * 240 + x] !== 0) n += 1;
    return n;
  });
  const by = fits.indexOf(Math.max(...fits)) - 12;
  ok(Math.abs(by) <= 1, `the crunch begins where the chart was (${by} rows off)`);
  // In the crunch all of it is on the screen already: W moves nothing.
  const late = sky(0.96, 240, 135);
  late.env.solids = run.env.solids;
  late.step(1, 0);
  const web = late.draw();
  late.act('survey');
  let most = 0;
  for (let k = 0; k < 8; k += 1) {
    late.step(1, 0);
    most = Math.max(most, same(web, late.draw()));
  }
  ok(most < web.length / 100, `W in the crunch moves nothing (${most} of ${web.length} cells differ)`);
});

/* ---------------------------------------------------------------- 2. every act: the chart is the whole web, and goes round */
const ACTS = [0.002, 0.012, 0.03, 0.07, 0.15, 0.3, 0.6, 0.75, 0.88];
part('acts', () => {
for (const f of ACTS) {
  const run = sky(f, 240, 135);
  run.survey();
  const { x0, y0, bw, bh } = V.fitBox(240, 135);
  const shown = run.draw();
  const root = run.state.cosmos.root;
  const k = spreadAt(run.state.cosmos.rails.f);
  ok(Math.abs(root.cam.z * k - 1) < 1e-9, `f ${f}: at the whole universe (${root.cam.z} by ${k})`);
  ok(S.viewAt(bw, bh, root.cam, k).free, `f ${f}: what crosses an edge is drawn on both sides of it`);
  // Every galaxy still there is inside the box.
  const inside = { ...run.env, w: bw, h: bh };
  let out = 0;
  for (let i = 0; i < run.state.cosmos.cycle.matter.n; i += 1) {
    if (run.state.cosmos.rails.matterIn[i] === 1) continue;
    const at = S.dotAt(run.state.cosmos, i, inside);
    if (at.x < -1 || at.y < -1 || at.x > bw + 1 || at.y > bh + 1) out += 1;
  }
  ok(out === 0, `f ${f}: every galaxy is on the chart (${out} off it)`);
  // Round it: the box's far rows, in their own light (NO BARS 2; until 2026-12-24 dimmed, with a line), never something of their own.
  const once = spare(run);
  let wrong = 0;
  let lit = 0;
  for (let y = 0; y < y0; y += 1) {
    for (let x = 0; x < 240; x += 1) {
      const strip = shown[y * 240 + x];
      const there = shown[(y + bh) * 240 + x];
      if (strip !== 0) lit += 1;
      if (y + bh >= y0 && y + bh < y0 + bh && once[y * 240 + x] === 0 && strip !== there) wrong += 1;
    }
  }
  // (The opening's glowing places are there once too, till the pour is everywhere: `check-omega-no-bars-2.cjs`.)
  ok(f < 0.03 || wrong === 0, `f ${f}: the web goes round to the window's edges in one light (${wrong} cells are not)`);
  if (f > 0.02 && f < 0.7) ok(lit > 0, `f ${f}: and they show`);
}
});

/* ---------------------------------------------------------------- the crunch: whole without a box, and at the end the picture it always was */
part('shrink', () => {
for (const [w, h] of [[240, 129], [240, 135], [98, 211]]) {
  const { bw, bh } = V.fitBox(w, h);
  const share = Math.min(1, Math.max(bw / W, bh / H) / Math.max(w / W, h / H));
  for (let f = 0.92; f < 0.9999; f += 0.0007) {
    const scale = C.scaleAt(f);
    const size = scale * V.shrinkZoom(share, scale);
    assert.ok(size <= share + 1e-9 || share === 1, `f ${f.toFixed(4)}, ${w} by ${h}: the whole of it is on the screen`);
  }
  claims += 1;
  ok(Math.abs(V.shrinkZoom(share, 1) - share) < 1e-9, `${w} by ${h}: the crunch begins where the chart was`);
  ok(V.shrinkZoom(share, share * 0.99) === 1 && V.edgeAt(0.99, share) === 0, `${w} by ${h}: and goes on as it always did`);
}
});
part('crunch', () => {
  const run = sky(0.985);
  run.survey();
  const surveyed = run.draw();
  const { state, env } = run;
  state.cosmos.root = { ...S.newRoot(), sandbox: state.cosmos.root.sandbox };
  const plain = new Uint32Array(env.w * env.h);
  S.cyclicalEngine.render(state.cosmos, values, plain, palette, env);
  ok(same(surveyed, plain) === 0, `the crunch is the picture it always was (${same(surveyed, plain)} cells differ)`);
});

/* ---------------------------------------------------------------- 3. back is the same place */
// (Two galaxies. The first there is, as ever: with a heart, whose gas streams on in every picture, so that two pictures a moment apart that never left it differ
// by up to 23 in 100 cells: measured over 28 of them, Temp/red-glow/survey-back.cjs. And one with none, which holds still: there the picture is held, to 2 in 100.)
for (const calm of [false, true]) part('galaxy', () => {
  // From inside a galaxy, close to one of its suns.
  const run = sky(0.5);
  const { state, env } = run;
  // (Any galaxy: the first there is that isn't HOME.)
  const { cosmos } = state;
  const home = S.homeDotOf(cosmos.cycle);
  const P = e.lib('cyclical/places.ts');
  const { kind } = P.placesOf(cosmos.cycle);
  // (And one that isn't taken while the chart is looked at: the first there is has fifteen seconds left on the map that gathers gently.)
  const stays = (i) => cosmos.cycle.swallow[i] > cosmos.rails.f + 2 / 60;
  const still = (i) => kind[P.patchIndexOf(cosmos.cycle.matter.qx[i], cosmos.cycle.matter.qy[i])] === 0 && ['burning', 'fading'].includes(O.dotPlace(cosmos, i, values).stage);
  O.dive(state, Array.from({ length: cosmos.cycle.matter.n }, (_, i) => i).find((i) => i !== home && cosmos.rails.matterIn[i] !== 1 && stays(i) && (!calm || still(i))), values, env);
  for (let k = 0; k < 60 && state.rung !== 'galaxy'; k += 1) run.step();
  for (let k = 0; k < 14; k += 1) {
    run.act('zoom-in');
    run.step(6);
  }
  run.step(200);
  // (Its picture eases as it is drawn: the eye's opening.)
  for (let k = 0; k < 40; k += 1) {
    run.step();
    run.draw();
  }
  ok(state.rung === 'galaxy' && state.galaxy.visit !== null, 'inside a galaxy, at a sun');
  const galaxy = state.galaxy;
  const root = state.cosmos.root;
  const before = run.draw();
  const { system, planet, zoom, shown } = galaxy.visit;
  const { livedBy } = e.lib('starfieldplus/sun-now.ts');
  /** The step its suns' book is at (none: its suns go by its age alone). */
  const stepOf = () => Math.floor((livedBy(galaxy)?.f ?? Number.NaN) * 1200);
  const life = { stage: state.phase.place.stage, age: galaxy.age, dead: Array.from(galaxy.sb.how), step: stepOf() };
  run.survey();
  ok(V.surveying(state) && state.galaxy === galaxy, 'surveying, the galaxy kept');
  ok(V.surveyEngine.meters(state, values, env).some((m) => m.id === 'survey' && m.value === 1), 'the page is told');
  run.step(600);
  const drawn = galaxy.clock;
  ok(life.dead.every((how, k) => galaxy.sb.how[k] === how) && Object.is(stepOf(), life.step), 'while you look at the chart it stands still: no sun of it goes out');
  run.act('survey');
  // The last picture of the way back, before the galaxy goes on.
  let last = null;
  for (let k = 0; k < 130 && state.cosmos.root !== root; k += 1) {
    last = run.draw();
    if (galaxy.clock !== drawn) break;
    run.step();
  }
  ok(state.cosmos.root === root && state.rung === 'galaxy' && state.galaxy === galaxy, 'back in it, the web behind it as it was');
  const v = galaxy.visit;
  ok(v.system === system && v.planet === planet && v.zoom === zoom, 'at the same sun, at the same zoom');
  ok(Math.abs(v.shown / shown - 1) < 0.01, `the picture as near as it was (${shown} to ${v.shown})`);
  // (It stood still while you looked at the chart; it may be a step of its age on by the first picture back in it.)
  ok(state.phase.place.stage === life.stage && Math.abs((galaxy.age ?? 0) - (life.age ?? 0)) <= O.AGE_STEP, `the galaxy as old as it was left (${life.stage} ${life.age?.toFixed(3)}, ${state.phase.place.stage} ${galaxy.age?.toFixed(3)})`);
  // (The universe went on. SUNS LIVE AND DIE: a sun ends at its book's own step, for everyone alike, not with a step of its galaxy's age: those that did meanwhile are out, and no other. No book: by its age alone.)
  const others = life.dead.map((how, k) => k).filter((k) => galaxy.sb.how[k] !== life.dead[k]);
  const book = livedBy(galaxy)?.book, now = stepOf(), meanwhile = (step) => step > life.step && step <= now;
  const wrong = book === undefined ? (galaxy.age === life.age ? others : []) : others.filter((k) => !meanwhile(book.dies[k]) && !meanwhile(book.late[k]));
  const missed = book === undefined ? [] : life.dead.map((_, k) => k).filter((k) => life.dead[k] === 0 && meanwhile(book.dies[k]) && !others.includes(k)); // (One a crash had put out before cannot go out again.)
  ok(wrong.length === 0 && missed.length === 0, `the same suns out, and those that ended meanwhile: step ${life.step} to ${now}, ${others.length} more (${others.map((k) => `sun ${k} at ${book?.dies[k]}`).join(', ')}); not by their book: ${wrong.join(', ') || 'none'}; ended and not out: ${missed.join(', ') || 'none'}`);
  if (calm) ok(last !== null && before.filter((p) => p !== 0).length > 1000 && same(last, before) / before.length < 0.02, `the last of the way back is the picture left (${same(last, before)} of ${before.length} cells differ, ${((100 * same(last, before)) / before.length).toFixed(1)}%)`);
});
part('web', () => {
  // From the web, zoomed in, nothing picked: the camera, to the last digit.
  const run = sky(0.45);
  const { state } = run;
  Object.assign(state.cosmos.root, { roamed: true, cam: { x: 0.61, y: 0.33, z: 9, lift: 0 }, camTo: { x: 0.61, y: 0.33, z: 9, lift: 0 } });
  run.step(3);
  const root = state.cosmos.root;
  const cam = { ...root.cam };
  run.survey();
  run.step(1200);
  run.back();
  ok(state.cosmos.root === root, 'the web as it was left');
  assert.deepEqual({ x: root.cam.x, y: root.cam.y, z: root.cam.z }, { x: cam.x, y: cam.y, z: cam.z }, 'the same place and zoom, to the last digit');
  claims += 1;
});
part('picked', () => {
  // With a galaxy picked by a click: on the same cell, though it has moved and space has spread.
  const run = sky(0.35);
  const { state, env } = run;
  const dot = S.homeDotOf(state.cosmos.cycle);
  const go = e.lib('cyclical/click-go.ts').goOf(state.cosmos.root);
  const cam = S.camForDot(state.cosmos, dot, 18, 90, 60, env);
  Object.assign(state.cosmos.root, { roamed: true, cam: { ...cam }, camTo: { ...cam } });
  Object.assign(go, { to: dot, gliding: false });
  const at = S.dotAt(state.cosmos, dot, env);
  run.survey();
  // (Half a minute: this one is taken by a hole within two.)
  run.step(60, 500);
  ok(state.cosmos.rails.matterIn[dot] !== 1, 'it is still there');
  run.back();
  const now = S.dotAt(state.cosmos, dot, env);
  ok(e.lib('cyclical/click-go.ts').clickedTo(state.cosmos.root) === dot, 'the same galaxy picked');
  ok(Math.hypot(now.x - at.x, now.y - at.y) < 0.6, `on the same cell (${at.x.toFixed(2)}, ${at.y.toFixed(2)} to ${now.x.toFixed(2)}, ${now.y.toFixed(2)})`);
});

/* ---------------------------------------------------------------- 4. the chart holds still */
part('still', () => {
  const run = sky(0.3);
  run.survey();
  const { cosmos } = run.state;
  const { cam } = cosmos.root;
  const put = [];
  for (let f = 0.31; f < 0.84; f += 0.05) {
    clock.now = e.moment(N, f);
    run.step(2);
    const c = cosmos.root.cam;
    put.push([c.x === cam.x && c.y === cam.y, Math.abs(c.z * spreadAt(cosmos.rails.f) - 1) < 1e-9]);
  }
  ok(put.every(([still]) => still), 'the chart does not move by itself');
  ok(put.every(([, whole]) => whole), 'and stays the whole universe, however far it has spread');
});

/* ---------------------------------------------------------------- 5. rolling out to it, and off it */
part('rolls', () => {
  const run = sky(0.5);
  const { state } = run;
  for (let k = 0; k < 40 && !V.surveying(state); k += 1) {
    run.act('wheel-out');
    run.step(4);
  }
  ok(V.surveying(state), 'rolling out past the furthest zoom comes to it');
  run.way('on');
  run.env.pointer = { x: 60, y: 40, down: false };
  run.act('wheel-in');
  for (let k = 0; k < 60; k += 1) run.step();
  ok(!V.surveying(state) && state.rung === 'cosmos' && state.cosmos.root.cam.z > 1 / spreadAt(state.cosmos.rails.f), 'a roll in leaves it for that place');
  run.env.pointer = null;
  const root = state.cosmos.root;
  run.survey();
  run.act('wide');
  run.way('back');
  ok(!V.surveying(state) && state.cosmos.root === root, 'ESC goes back');
});

/* ---------------------------------------------------------------- 6. reduced motion, and the page */
part('place', () => {
  // Rolled in at a galaxy near the chart's side, with the page's bar there: that galaxy stays under the pointer.
  const run = sky(0.5, 480, 270);
  run.env.solids = [{ x0: 0, y0: 247, x1: 480, y1: 270 }];
  const { state, env } = run;
  run.survey();
  const { cosmos } = state;
  const { x0, y0, bw, bh } = V.fitBox(480, 270, env.solids);
  const inside = { ...env, w: bw, h: bh };
  const alone = (want) => {
    for (let i = 0; i < cosmos.cycle.matter.n; i += 1) {
      if (cosmos.rails.matterIn[i] === 1) continue;
      const at = S.dotAt(cosmos, i, inside);
      if (!want(at)) continue;
      let near = 0;
      for (let j = 0; j < cosmos.cycle.matter.n; j += 1) if (j !== i && cosmos.rails.matterIn[j] !== 1 && Math.hypot(S.dotAt(cosmos, j, inside).x - at.x, S.dotAt(cosmos, j, inside).y - at.y) < 3) near += 1;
      if (near === 0) return { dot: i, x: at.x + x0, y: at.y + y0 };
    }
    throw new Error('no galaxy alone there');
  };
  const far = alone((at) => at.x > bw * 0.88 && at.x < bw * 0.95 && at.y > 30 && at.y < 80);
  env.pointer = { x: far.x, y: far.y, down: false };
  for (let k = 0; k < 7; k += 1) {
    run.act('wheel-in');
    run.step(3);
  }
  run.step(50);
  const now = S.dotAt(cosmos, far.dot, env);
  ok(!V.surveying(state) && cosmos.root.cam.z * spreadAt(cosmos.rails.f) > 3, 'rolled in from the chart');
  ok(Math.hypot(now.x - far.x, now.y - far.y) < 3, `the galaxy pointed at is still under the pointer (${far.x.toFixed(0)}, ${far.y.toFixed(0)} to ${now.x.toFixed(0)}, ${now.y.toFixed(0)})`);
});
part('click', () => {
  // A galaxy clicked far from the chart's middle: no jump, and then to it.
  const run = sky(0.5, 480, 270);
  const { state, env } = run;
  run.survey();
  const { cosmos } = state;
  const { x0, y0, bw, bh } = V.fitBox(480, 270);
  const inside = { ...env, w: bw, h: bh };
  let dot = -1;
  for (let i = 0; i < cosmos.cycle.matter.n && dot < 0; i += 1) {
    const at = S.dotAt(cosmos, i, inside);
    if (cosmos.rails.matterIn[i] !== 1 && at.x > bw * 0.85 && at.x < bw * 0.95 && at.y > 40 && at.y < 90) dot = i;
  }
  const at = S.dotAt(cosmos, dot, inside);
  const { cam } = cosmos.root;
  env.pointer = { x: at.x + x0, y: at.y + y0, down: true };
  V.surveyEngine.press(state, env.pointer.x, env.pointer.y, values, env, false);
  run.step(3);
  env.pointer = { ...env.pointer, down: false };
  run.step(2);
  ok(!V.surveying(state), 'a click on a galaxy leaves the chart for it');
  ok(cosmos.root.cam.x === cam.x && cosmos.root.cam.y === cam.y, 'with no jump: the picture sets off from where the chart was');
  const to = e.lib('cyclical/click-go.ts').clickedTo(cosmos.root);
  run.step(120);
  const now = S.dotAt(cosmos, to, env);
  ok(to >= 0 && Math.hypot(now.x - 240, now.y - 135) < 2 && cosmos.root.cam.z > 10, `and goes to it (${now.x.toFixed(1)}, ${now.y.toFixed(1)})`);
});
part('others', () => {
  // Other galaxies by the time you go back: DETAIL changed, or the cycle turned over.
  const { goOf } = e.lib('cyclical/click-go.ts');
  const run = sky(0.35);
  const { state } = run;
  const { cosmos } = state;
  const last = cosmos.cycle.matter.n - 1;
  const cam = { x: 0.7, y: 0.31, z: 18, lift: 0 };
  Object.assign(cosmos.root, { roamed: true, cam: { ...cam }, camTo: { ...cam } });
  Object.assign(goOf(cosmos.root), { to: last });
  const few = { ...values, detail: 'high' };
  // (HIGH left for LOW: fewer galaxies than the picked one's number.)
  const go = (v, n) => {
    for (let k = 0; k < n; k += 1) {
      clock.now += DT;
      V.surveyEngine.step(state, v, run.env);
    }
  };
  go(few, 2);
  const picked = cosmos.cycle.matter.n - 1;
  Object.assign(cosmos.root, { cam: { ...cam }, camTo: { ...cam } });
  Object.assign(goOf(cosmos.root), { to: picked });
  V.surveyEngine.action(state, 'survey', few, run.env);
  go(few, 90);
  go(values, 30);
  ok(cosmos.cycle.matter.n < picked, 'DETAIL changed while surveying: fewer galaxies');
  V.surveyEngine.action(state, 'survey', values, run.env);
  go(values, 100);
  const back = cosmos.root.cam;
  ok(back.x === cam.x && back.y === cam.y && back.z === cam.z, `back is still the same place (${JSON.stringify(back)})`);
  ok(goOf(cosmos.root).to === -1, 'and no other galaxy is picked in its stead');
});
part('turn', () => {
  const run = sky(0.6);
  const { state, env } = run;
  const { cosmos } = state;
  O.dive(state, Array.from({ length: cosmos.cycle.matter.n }, (_, i) => i).find((i) => i !== S.homeDotOf(cosmos.cycle) && cosmos.rails.matterIn[i] !== 1), values, env);
  run.step(80);
  const { root } = cosmos;
  run.act('survey');
  run.step(100);
  clock.now = e.moment(N + 1, 0.1);
  run.step(3);
  // (OUT BEFORE THE END, 2026-12-22: until then its last picture grew back over the screen.)
  ok(state.rung === 'cosmos', 'the galaxy you were in is left with its universe, before the way back is drawn');
  ok(cosmos.n === N + 1 && V.surveying(state), 'the universe turned over while surveying');
  run.act('survey');
  run.step(200);
  ok(cosmos.root === root && state.galaxy === null && state.rung === 'cosmos', 'and back is the web: that galaxy is not there to go back into');
  ok(cosmos.root.cam.x === W / 2 && cosmos.root.cam.z < 1 && Math.abs(cosmos.root.cam.z * spreadAt(cosmos.rails.f) - 1) < 0.05 && !cosmos.root.roamed, 'the whole of the new one');
});
part('sandbox', () => {
  const { sandboxAction, CALM } = e.lib('cyclical/sandbox.ts');
  const run = sky(0.5);
  run.survey();
  run.act('right');
  run.step(60);
  const { cam } = run.state.cosmos.root;
  run.act('sandbox');
  run.act(sandboxAction({ ...CALM, on: true }));
  run.step(3);
  ok(V.surveying(run.state), 'SANDBOX opened: still on the chart');
  run.act(sandboxAction(CALM));
  run.step(60);
  const now = run.state.cosmos.root.cam;
  ok(V.surveying(run.state) && now.x === cam.x && now.y === cam.y, 'and closed: the chart where it was slid to');
});
part('seen', () => {
  // FOUR WAYS OF SEEING: the chart in HEAT is another picture than plain, and nothing is left seen through it after.
  const { SEEING } = e.lib('seeing/layers.ts');
  const run = sky(0.5);
  run.survey();
  const plain = run.draw();
  const heat = new Uint32Array(plain.length);
  V.surveyEngine.render(run.state, { ...values, layer: 'heat' }, heat, palette, run.env);
  ok(same(plain, heat) > plain.length / 50, `the chart is seen through the layer chosen (${same(plain, heat)} cells differ)`);
  ok(SEEING.layer === 'off', 'and the next picture through none');
});
part('calm', () => {
  const run = sky(0.5, 240, 129, true);
  const before = run.draw();
  run.act('survey');
  ok(V.surveying(run.state), 'reduced motion: there at once');
  const chart = run.draw();
  ok(same(before, chart) > 0, 'the still picture is the chart');
  run.act('survey');
  ok(!V.surveying(run.state) && same(run.draw(), before) === 0, 'and back is the picture it was');
  // Rolled in from the chart: there in the page's one still picture (`stillSteps`), never one of the way.
  run.act('survey');
  run.draw();
  const { z: chartZ } = run.state.cosmos.root.cam;
  Object.assign(run.env, { pointer: { x: 120, y: 60, down: false } });
  run.act('wheel-in');
  for (let n = 0; n < V.surveyEngine.stillSteps; n += 1) V.surveyEngine.step(run.state, values, run.env);
  const { z: thereZ } = run.state.cosmos.root.cam;
  ok(thereZ > chartZ * 1.2, `rolled in from the chart: a roll nearer at once, not part way (${chartZ.toFixed(3)} to ${thereZ.toFixed(3)})`);
});
const read = (file) => fs.readFileSync(path.join(REPO, file), 'utf8');
// (By way of the block's engine, `check-omega-block.cjs`: with its switch off, WHOLE's own.)
// (The way to it, door by door: the page and its thread open at throughDoor, and each door hands on what isn't its own.)
const DOOR = (name) => read(`app/lib/backdrops/cyclical/${name}.ts`), DOORS = [['through-door', 'wholeDoor'], ['whole-door', 'omegaDoor'], ['block-door', 'surveyEngine'], ['block', 'surveyEngine']];
ok(DOORS.every(([name, next]) => DOOR(name).includes(`  ...${next},\n`)), 'each door hands on to the next, and the last to it');
ok(/cyclical: throughDoor/.test(read('app/lib/backdrops/backdrop.worker.ts')), 'the thread runs it');
ok(!/omegaEngine/.test(read('app/components/backdrops/Backdrops.tsx')) && /engine=\{throughDoor\}/.test(read('app/components/backdrops/Backdrops.tsx')), 'and so does the page');
ok(/w: 'survey', W: 'survey'/.test(read('app/components/backdrops/CanvasBackdrop.tsx')), 'W is its key');
ok(e.lib('cyclical/def.ts').CYCLICAL_DEF.actions.some((a) => a.id === V.SURVEY_ACTION && a.label === 'WHOLE'), 'and it is in the settings window, by the name Luke gave it');

console.log(`check-omega-survey: ${claims} claims hold`);
