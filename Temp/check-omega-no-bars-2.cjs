/*
 * NO BARS 2 (docs/lanes/no-bars-2): WHOLE's web goes on to all four edges of the window, run through OMEGA's own engine in plain node:
 *  light   what goes round is the same cells as the web it is, in one light, at every window shape, hour and way of seeing; the seam cannot be told from the middle;
 *  line    and no line is drawn anywhere;
 *  once    a black hole, and a glowing place of the opening, is there once, where more of it stands, wherever the web is dragged to;
 *  seen    how much of the universe each window shows, and that no more than 12 in 100 of it is there twice;
 *  hands   hover and click in the strips mean the one true galaxy; a drag goes round without an edge;
 *  rest    nothing of it is left on the resting web, and closer in.
 *   --only <part>; --plant <name>: a fault put in on purpose, each caught by the part it is named with below.
 */
'use strict';
const assert = require('node:assert/strict');
const path = require('node:path');
const { engine, random } = require('./THE-VIEW/load.cjs');
const arg = (name) => (process.argv.includes(name) ? process.argv[process.argv.indexOf(name) + 1] : null);
const PLANTS = {
  // light: the strips dimmed again; the glow of the opening cut at the seam.
  dim: ['survey.ts', '  // The marks go over all of it,', '  for (let i = 0; i < pixels.length; i += 1) if (Math.floor(i / w) < y0 || Math.floor(i / w) >= y0 + bh || i % w < x0 || i % w >= x0 + bw) pixels[i] = (pixels[i] >>> 1) & 0x7f7f7f7f;\n  // The marks go over all of it,'],
  cut: ['darkmatter.ts', 'const beside = view.round !== undefined ? ROUND : ONCE;\n  for', 'const beside = ONCE;\n  for'],
  // line: the dotted line back.
  line: ['survey.ts', '  // The marks go over all of it,', '  for (let y = 0; y < h; y += 1) for (let x = 0; x < w; x += 1) if (((y === y0 - 1 || y === y0 + bh) && x % 2 === 0) || ((x === x0 - 1 || x === x0 + bw) && y % 2 === 0)) pixels[y * w + x] = 0xff808080;\n  // The marks go over all of it,'],
  // once: every hole at both sides; the lesser piece kept.
  twice: ['survey.ts', 'const to = n === best ? 1 : 1 - hold;', 'const to = 1;'],
  lesser: ['survey.ts', 'if (there > most)', 'if (-there > most)'],
  // seen: the oblong fitted whatever goes round; and too near.
  wide: ['survey.ts', 'export const REPEATS = 0.12;', 'export const REPEATS = 0.9;'],
  near: ['survey.ts', 'export const REPEATS = 0.12;', 'export const REPEATS = 0.02;'],
  // hands: a click read without where the chart begins.
  off: ['survey.ts', 'cyclicalEngine.press?.(state.cosmos, x - x0, y - y0, values', 'cyclicalEngine.press?.(state.cosmos, x, y, values'],
  // rest: the web's own picture goes round too.
  leak: ['survey.ts', '    own.round = undefined;', '    survey.left.round = round;'],
};
const plant = arg('--plant');
const e = engine(plant === null ? null : (file, source) => {
  const [where, from, to] = PLANTS[plant];
  if (path.basename(file) !== where) return source;
  assert.equal(source.split(from).length, 2, `the plant "${plant}" still has its line`);
  return source.replace(from, () => to);
});
const { S, V, clock, palette } = e;
const { H, W } = e.lib('cyclical/rails.ts');
const BROWN = e.E.pixelFromHex('#2f1405');
const only = arg('--only');
let claims = 0;
const ok = (told, words) => { assert.ok(told, words); claims += 1; };
const part = (name, run) => { if (only === null || only === name) run(); };
const fold = (v, span) => v - span * Math.floor(v / span);

/** WHOLE at share `f`, at rest. */
function whole(f, w, h, { bar = 0, layer = 'off', detail = 'high' } = {}) {
  const values = { ...e.values({ detail, minutes: 60 }), ...(layer === 'off' ? {} : { layer }) };
  clock.now = e.moment(460, f, 60);
  const env = { w, h, pointer: null, solids: bar ? [{ x0: 0, y0: h - bar, x1: w, y1: h }] : [], random: random(7), still: false, ground: BROWN };
  const state = V.surveyEngine.init(env, values);
  const px = new Uint32Array(w * h);
  const run = { env, state, values, box: V.fitBox(w, h, env.solids) };
  run.step = (n = 1) => { for (let k = 0; k < n; k += 1) { clock.now += 1000 / 60; V.surveyEngine.step(state, values, env); } };
  run.draw = () => { px.fill(0); V.surveyEngine.render(state, values, px, palette, env); return px.slice(); };
  run.act = (name) => V.surveyEngine.action(state, name, values, env);
  run.step(2);
  run.act('survey');
  for (let k = 0; k < 60 && !V.charted(state); k += 1) run.step(2);
  assert.ok(V.charted(state), 'on the chart');
  // (Its glides and swaps have come to rest; the sheet WEIGHT lays is laid.)
  for (let k = 0; k < (layer === 'weight' ? 40 : 3); k += 1) { run.step(6); run.draw(); }
  /** The things that are there once, in the window's cells (the first place of each). */
  run.things = () => {
    const own = state.cosmos.root;
    return S.holesWhole(state.cosmos, { ...env, w: run.box.bw, h: run.box.bh }, own).map((t) => ({ ...t, x: t.x + run.box.x0, y: t.y + run.box.y0 }));
  };
  run.slide = (dx, dy) => { const own = state.cosmos.root; own.cam = own.camTo = { ...own.cam, x: fold(own.cam.x + dx, W), y: fold(own.cam.y + dy, H) }; };
  return run;
}
const WINDOWS = [[480, 270, 0], [600, 323, 0], [600, 323, 23], [860, 360, 0], [250, 350, 0]];
const HOURS = [0.0025, 0.012, 0.03, 0.055, 0.15, 0.3, 0.5, 0.65, 0.78];

/** Every pair of cells of the window that are the same place of the universe. */
function pairs({ env: { w, h }, box: { bw, bh } }, each) {
  for (let y = 0; y < h; y += 1) for (let x = 0; x < w; x += 1) {
    if (x + bw < w) each(y * w + x, y * w + x + bw, x, y);
    if (y + bh < h) each(y * w + x, (y + bh) * w + x, x, y);
  }
}
/** The cells of the window a black hole reaches, at every place of it. */
function spare(run) {
  const { env: { w, h }, box: { bw, bh } } = run;
  const spared = new Uint8Array(w * h);
  for (const t of run.things()) {
    const reach = t.reach + 1;
    for (let y = fold(t.y + reach, bh) - reach; y - reach < h; y += bh) for (let x = fold(t.x + reach, bw) - reach; x - reach < w; x += bw) for (let q = Math.max(0, Math.floor(y - reach)); q < Math.min(h, y + reach); q += 1) for (let p = Math.max(0, Math.floor(x - reach)); p < Math.min(w, x + reach); p += 1) spared[q * w + p] = 1;
  }
  return spared;
}
part('light', () => {
  const look = (f, [w, h, bar], layer) => {
    const run = whole(f, w, h, { bar, layer });
    let a = run.draw();
    // (Where the greatest hole lies over the window's edge there may be nothing left to ask, as at 0.78 on the map that gathers gently: then the universe is slid until it is in the middle.)
    let asks = 0;
    { const spared = spare(run); pairs(run, (i) => { if (!spared[i]) asks += 1; }); }
    if (asks <= 1000) {
      const great = run.things().reduce((q, t) => (t.reach > q.reach ? t : q));
      run.slide(((great.x - w / 2) / run.box.bw) * W, ((great.y - h / 2) / run.box.bh) * H);
      for (let k = 0; k < 3; k += 1) { run.step(6); a = run.draw(); }
    }
    // (Where a hole is left out at one of two sides, or an opening's place, they are not the same: `once`.)
    const { bw, bh } = run.box;
    const spared = spare(run);
    let [wrong, all] = [0, 0];
    // (HOME's ring and its word are there once.)
    const home = S.dotAt(run.state.cosmos, S.homeDotOf(run.state.cosmos.cycle), { ...run.env, w: bw, h: bh });
    const isHome = (x, y) => Math.abs(nearOn(x - home.x - run.box.x0, bw)) < 50 && Math.abs(nearOn(y - home.y - run.box.y0, bh)) < 16;
    pairs(run, (i, j, x, y) => {
      if (spared[i] || isHome(x, y)) return;
      all += 1;
      if (a[i] !== a[j]) wrong += 1;
    });
    return { wrong, all };
  };
  const nearOn = (d, span) => d - span * Math.round(d / span);
  for (const f of HOURS.filter((v) => v >= 0.03)) for (const win of f === 0.5 || f === 0.15 ? WINDOWS : WINDOWS.slice(0, 1).concat(WINDOWS.slice(3))) {
    const { wrong, all } = look(f, win, 'off');
    ok(wrong === 0 && all > 1000, `f ${f}, ${win}: what goes round is the web's own cells, in its own light (${wrong} of ${all} are not)`);
  }
  for (const layer of ['heat', 'gases', 'weight']) {
    const { wrong, all } = look(0.5, WINDOWS[0], layer);
    ok(wrong === 0 && all > 1000, `${layer}: the same (${wrong} of ${all} are not)`);
  }
  // The seam cannot be told: the same picture slid by half the universe, its seam now across the middle, has the same rows where the old seam was.
  for (const f of HOURS) {
    const run = whole(f, 400, 216);
    const { y0, bw, bh } = run.box;
    // (Flying out of the middle, it is another picture slid: there the glowing places are asked, below.)
    // (At 0.012 too: of eight hours of today's map seven differ so there, 460 by luck had not, and on the map that gathers gently it does.)
    if (f <= 0.012) continue;
    run.env.still = true;
    const a = run.draw();
    const spared = f < 0.1 ? new Uint8Array(400 * 216) : spare(run);
    run.slide(0, H / 2);
    const b = run.draw();
    // (Holes aside: `once`. By the light of each row: a dither's grain, or a jet's flicker, says nothing.)
    const luma = (c) => (c === 0 ? 0 : Math.abs((c & 255) - (BROWN & 255)) + Math.abs(((c >>> 8) & 255) - ((BROWN >>> 8) & 255)) + Math.abs(((c >>> 16) & 255) - ((BROWN >>> 16) & 255)));
    // (Three rows together: slid, a dot may be rounded into the row beside, and where a knot lies on the seam three bright ones were, in two hours of eight on the map that gathers gently.)
    const rows = Array.from({ length: bh }, (_, y) => { let n = 0; for (let x = 0; x < bw; x += 1) if (spared[(y + y0) * 400 + x] === 0) n += luma(a[(y + y0) * 400 + x]) - luma(b[(((y + bh / 2) % bh) + y0) * 400 + x]); return n / bw; });
    const sums = rows.map((n, y) => Math.abs(n + rows[(y + 1) % bh] + rows[(y + bh - 1) % bh]) / 3);
    const at = Math.max(...sums.slice(0, 8), ...sums.slice(-8));
    // (Two pictures' grain differs a little everywhere: the seam may not stand out of that.)
    const else_ = Math.max(...sums.slice(16, bh / 2 - 8), ...sums.slice(bh / 2 + 8, -16));
    ok(at < 1.5 + 1.5 * else_, `f ${f}: the seam has the light it has in the middle of the picture (three rows there are ${at.toFixed(1)} off, of 255; elsewhere at most ${else_.toFixed(1)})`);
  }
});

/** The longest run of cells along a row or column in which every other one is of one colour (not the ground's): a dotted or solid line. */
function longest(a, w, h) {
  let most = 0;
  const along = (n, m, at) => {
    for (let j = 0; j < m; j += 1) for (const odd of [0, 1]) {
      let [run, was] = [0, 0];
      for (let i = odd; i < n; i += 2) {
        const c = a[at(i, j)];
        run = c !== 0 && c !== BROWN && c === was ? run + 1 : 1;
        was = c;
        if (run > most) most = run;
      }
    }
  };
  along(w, h, (i, j) => j * w + i);
  along(h, w, (i, j) => i * w + j);
  return most;
}
part('line', () => {
  for (const f of [0.15, 0.5, 0.65, 0.78]) for (const [w, h, bar] of WINDOWS) {
    const n = longest(whole(f, w, h, { bar, detail: 'low' }).draw(), w, h);
    ok(n < 16, `f ${f}, ${w} by ${h}: no line (at most ${n} dots of one colour in a row)`);
  }
});

part('once', () => {
  const black = 0xff000000;
  let both = 0;
  for (const [w, h, bar] of WINDOWS) for (const f of [0.5, 0.78]) {
    const run = whole(f, w, h, { bar });
    const { bw, bh } = run.box;
    let [seen, wrong, most, two] = [0, [], 0, 0];
    // (Dragged all over; motion off, so that each picture is one at rest.)
    run.env.still = true;
    for (let k = 0; k < 24; k += 1) {
      run.slide(0.037, 0.0213);
      const a = run.draw();
      for (const t of run.things()) {
        if (t.r < 1.6) continue;
        most = Math.max(most, t.r);
        const places = [];
        for (let y = fold(t.y + t.ring, bh) - t.ring; y - t.ring < h; y += bh) for (let x = fold(t.x + t.ring, bw) - t.ring; x - t.ring < w; x += bw) {
          let [dark, all, disc] = [0, 0, 0];
          for (let q = Math.floor(y - t.r); q <= y + t.r; q += 1) for (let p = Math.floor(x - t.r); p <= x + t.r; p += 1) {
            if ((p + 0.5 - x) ** 2 + (q + 0.5 - y) ** 2 > (t.r - 0.8) ** 2) continue;
            disc += 1;
            if (p < 0 || q < 0 || p >= w || q >= h) continue;
            all += 1;
            if (a[q * w + p] === black) dark += 1;
          }
          const part = (Math.min(w, x + t.ring) - Math.max(0, x - t.ring)) * (Math.min(h, y + t.ring) - Math.max(0, y - t.ring));
          if (part > 0) places.push({ there: all > 0 && dark / all > 0.5, part, all, disc });
        }
        if (places.length > 1) two += 1;
        if (places.every((p) => p.all === 0)) continue;
        seen += 1;
        const there = places.filter((p) => p.there);
        const best = Math.max(...places.map((p) => p.part));
        if (there.length > 1 || (there.length === 1 && there[0].part < best * 0.98)) wrong.push([t.id, k, places]);
      }
    }
    ok(wrong.length === 0 && seen > 20, `f ${f}, ${w} by ${h}: each hole is there once, where most of it is (${seen} asked, ${two} of them with two places to stand, the greatest ${most.toFixed(1)} cells; wrong: ${JSON.stringify(wrong[0] ?? null)})`);
    both += two;
  }
  ok(both > 20, `and some had two places to stand (${both})`);
  // The opening's glowing places: as many great lights on the window as there are places.
  for (const [w, h, bar] of WINDOWS.slice(0, 4)) for (const f of [0.0012, 0.0035, 0.012]) {
    const run = whole(f, w, h, { bar });
    run.env.still = true;
    run.step(1);
    run.env.still = false;
    for (let k = 0; k < 4; k += 1) { run.step(6); run.draw(); }
    const a = run.draw();
    // (The palest ink is a place's heart alone: its cells, gathered into lumps.)
    const pale = (c) => Math.min(c & 255, (c >>> 8) & 255, (c >>> 16) & 255) + Math.max(c & 255, (c >>> 8) & 255, (c >>> 16) & 255) > 330;
    const lumps = [];
    for (let y = 0; y < h; y += 1) for (let x = 0; x < w; x += 1) {
      if (!pale(a[y * w + x])) continue;
      const near = lumps.find((l) => Math.hypot(l.x - x, l.y - y) < 9);
      if (near === undefined) lumps.push({ x, y, n: 1 });
      else near.n += 1;
    }
    const { bw, bh } = run.box;
    const twice = lumps.filter((l) => l.n > 2 && lumps.some((m) => m !== l && m.n > 2 && ((Math.abs(m.x - l.x) < 3 && Math.abs(Math.abs(m.y - l.y) - bh) < 3) || (Math.abs(m.y - l.y) < 3 && Math.abs(Math.abs(m.x - l.x) - bw) < 3))));
    ok(lumps.length > 8 && twice.length === 0, `f ${f}, ${w} by ${h}: no glowing place is there twice (${lumps.length} hearts, ${twice.length} of them twice)`);
  }
});

part('seen', () => {
  const share = (w, h, bar = 0) => {
    const { bw, bh } = V.fitBox(w, h, bar ? [{ x0: 0, y0: h - bar, x1: w, y1: h }] : []);
    return { seen: (Math.min(w, bw) / bw) * (Math.min(h, bh) / bh), twice: Math.max(1 - bw / w, 1 - bh / (h - bar)), nearer: Math.max(bw / Math.min(w, 2 * (h - bar))) };
  };
  for (const [name, w, h, least, most] of [['1920x1080', 480, 270, 1, 1], ['2400x1290', 600, 323, 1, 1], ['3440x1440', 860, 360, 0.945, 0.955], ['1000x1400', 250, 350, 0.4, 0.41]]) {
    const { seen, twice } = share(w, h);
    ok(seen >= least - 1e-9 && seen <= most + 1e-9, `${name}: ${(seen * 100).toFixed(1)} in 100 of the universe is seen`);
    ok(twice <= 0.12 + 1e-9, `${name}: ${(twice * 100).toFixed(1)} in 100 of the picture is there twice`);
  }
  const mine = share(600, 323, 23);
  ok(mine.seen === 1 && mine.twice < 0.01, `2400x1290 with the page's strip at its foot: all of it, and ${(mine.twice * 100).toFixed(1)} in 100 of what is over the strip is there twice`);
  for (let w = 200; w <= 1000; w += 37) for (let h = 120; h <= 500; h += 29) {
    const { bw, bh, x0, y0 } = V.fitBox(w, h);
    assert.ok(Math.abs(bw - 2 * bh) <= 2 && bw >= Math.floor(w * 0.88) && bh >= Math.floor(h * 0.88), `${w} by ${h}: its own shape, and no more than 12 in 100 twice (${bw} by ${bh})`);
    assert.ok(Math.abs(x0 + bw / 2 - w / 2) <= 1 && Math.abs(y0 + bh / 2 - h / 2) <= 1, `${w} by ${h}: in the middle`);
  }
  claims += 1;
});

part('hands', () => {
  for (const [w, h, bar] of WINDOWS) {
    const run = whole(0.5, w, h, { bar, detail: 'low' });
    const { state, env, values, box } = run;
    const { x0, y0, bw, bh } = box;
    const inside = { ...env, w: bw, h: bh };
    const { cosmos } = state;
    // A galaxy alone, in a strip where there is one (the window's own outermost cells where there is none).
    const at = (i) => { const p = S.dotAt(cosmos, i, inside); return { x: p.x + x0, y: p.y + y0 }; };
    const spots = [];
    for (let i = 0; i < cosmos.cycle.matter.n; i += 1) if (cosmos.rails.matterIn[i] !== 1) {
      const p = at(i);
      for (const x of [p.x - bw, p.x, p.x + bw]) for (const y of [p.y - bh, p.y, p.y + bh]) if ((x !== p.x || y !== p.y) && x > 1 && y > 1 && x < w - 1 && y < h - 1) spots.push({ i, x, y });
    }
    if (bar === 0) ok(spots.length > 10, `${w} by ${h}: there are galaxies that stand in what goes round (${spots.length})`);
    if (spots.length === 0) continue;
    const alone = spots.filter((s) => S.dotUnder(cosmos, s.x - x0, s.y - y0, inside, 2) === s.i);
    ok(alone.length > spots.length / 3, `${w} by ${h}: pointed at, they are themselves (${alone.length} of ${spots.length}; the rest have another within a cell or two)`);
    // Its hover is the hover at its own place.
    const s = alone[Math.floor(alone.length / 2)];
    const own = at(s.i);
    if (own.x > 0 && own.y > 0 && own.x < w && own.y < h) ok(V.surveyEngine.probe(state, s.x, s.y, values, env) === V.surveyEngine.probe(state, own.x, own.y, values, env), `${w} by ${h}: named alike at both`);
    // A click there goes to that galaxy.
    env.pointer = { x: s.x, y: s.y, down: true };
    V.surveyEngine.press(state, s.x, s.y, values, env, false);
    run.step(3);
    env.pointer = { ...env.pointer, down: false };
    run.step(2);
    const to = e.lib('cyclical/click-go.ts').clickedTo(cosmos.root);
    ok(to >= 0 && !V.surveying(state), `${w} by ${h}: a click in what goes round goes there`);
    const p = S.dotAt(cosmos, to, { ...inside }, { ...cosmos.root.cam });
    ok(to === s.i || Math.hypot(at(to).x - at(s.i).x, at(to).y - at(s.i).y) < 5 || p === null, `${w} by ${h}: and to that one (${s.i}, ${to})`);
  }
  // A drag round the whole universe, and more: the camera follows the hand all the way, and no picture has an edge.
  const run = whole(0.5, 480, 270, { detail: 'low' });
  const { state, env, values, box } = run;
  const from = state.cosmos.root.cam;
  env.pointer = { x: 100, y: 5, down: true };
  V.surveyEngine.press(state, 100, 5, { ...values, pointer: 'ignore' }, env, false);
  run.step(2);
  let gone = 0;
  let edges = 0;
  for (let k = 0; k < 70; k += 1) {
    env.pointer = { x: 100, y: 5 + (gone += 4), down: true };
    run.step(1);
    const a = k % 14 === 0 ? run.draw() : null;
    if (a !== null) edges = Math.max(edges, longest(a, 480, 270));
  }
  const by = fold(from.y - state.cosmos.root.cam.y, H);
  ok(Math.abs(by - fold((gone / box.bh) * H, H)) < 0.01, `dragged ${gone} cells down, past the whole height of it: the web came with the hand (${by.toFixed(3)} of ${H})`);
  ok(edges < 16, 'and there was no edge');
});

part('rest', () => {
  // The web at rest and closer in, never having been WHOLE, and after it: one and the same picture.
  for (const z of [1, 6]) {
    const shot = (visit) => {
      const values = e.values({ detail: 'low', minutes: 60 });
      clock.now = e.moment(460, 0.02, 60);
      const env = { w: 300, h: 161, pointer: null, solids: [], random: random(7), still: true, ground: 0 };
      const state = V.surveyEngine.init(env, values);
      V.surveyEngine.step(state, values, env);
      const px = new Uint32Array(300 * 161);
      const { root } = state.cosmos;
      root.cam = { x: 0.31, y: 0.02, z, lift: 0 };
      root.camTo = { ...root.cam };
      if (visit) {
        V.surveyEngine.action(state, 'survey', values, env);
        V.surveyEngine.render(state, values, px, palette, env);
        V.surveyEngine.action(state, 'survey', values, env);
        ok(state.cosmos.root === root && root.round === undefined, 'WHOLE has left nothing on the web');
      }
      px.fill(0);
      V.surveyEngine.render(state, values, px, palette, env);
      return px;
    };
    const [a, b] = [shot(false), shot(true)];
    ok(a.every((c, i) => c === b[i]), `zoom ${z}: the web is the picture it was`);
  }
});
console.log(`check-omega-no-bars-2: ${claims} claims hold`);
