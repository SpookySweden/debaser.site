#!/usr/bin/env node
/**
 * GALAXIES MEET, for Luke's eyes (docs/lanes/galaxies-meet/BRIEF.md): two films and a sheet of two galaxies becoming one, as
 * app/lib/backdrops/cyclical/pair-draw.ts and app/lib/backdrops/cyclical/pair-make.ts draw it. Window 1920 x 1080, DOT SIZE 4, DETAIL
 * HIGH, the site's own dyes on its own dark. No artwork: simulated dots and words.
 *   node scripts/omega-pair-film.cjs near [out.mp4]   two large spirals seen near, 40 seconds
 *   node scripts/omega-pair-film.cjs map [out.mp4]    a true meeting of a true hour, in the map itself (scripts/omega-pair-hook.cjs), 40 seconds
 *   node scripts/omega-pair-film.cjs sheet [out.jpg]  five stages by four kinds of pair
 *   --strong  faint grains one step stronger     --stills  a sheet of twelve frames instead of a film     --seed N, N   near's two galaxies
 */
const path = require('node:path');
const fs = require('node:fs');
const K = require('./omega-pair-kit.cjs');
const { hooked } = require('./omega-pair-hook.cjs');

const argv = process.argv.slice(2);
const mode = argv[0] || 'near';
const has = (n) => argv.includes(`--${n}`);
const opt = (n, d) => { const i = argv.indexOf(`--${n}`); return i < 0 ? d : argv[i + 1]; };
const OUT = path.join(K.ROOT, 'docs', 'lanes', 'galaxies-meet');
const out = argv[1] && !argv[1].startsWith('--') ? argv[1] : path.join(OUT, mode === 'sheet' ? 'sheet.jpg' : `film-${mode === 'near' ? '1-near' : '2-map'}.${has('stills') ? 'jpg' : 'mp4'}`);
const L = K.loader(hooked);
const E = L('engine.ts');
const S = L('cyclical/sim.ts');
const M = L('cyclical/pair-make.ts');
const D = L('cyclical/pair-draw.ts');
const ST = L('cyclical/stamps.ts');
const palette = K.paletteOf(E);
const ground = palette.nigrosine;
const WORDS = palette['moon-ink'];
const [W, H] = [480, 270];
const FPS = 30;
const SECONDS = 40;
const fresh = E.mix(K.inkOf(E, S, palette, 1, 1), palette.white, 0.3);
const stage = (f, m, short) => (f < m.pass1 - 0.04 ? 'APPROACH' : f < m.pass1 + 0.04 ? 'FIRST PASS' : short ? 'FALLING TOGETHER' : f < m.pass2 - 0.03 ? 'TAILS' : f < m.fold ? 'SECOND PASS' : f < 0.79 ? 'FALLING TOGETHER' : 'ONE GALAXY');
/** The film's clock: the approach quickly, the rest evenly, the tails' fall home quickly; `t` 0 to 1. */
const momentOf = (t) => { const s = t * SECONDS; return s < 1 ? 0 : s < 5 ? 0.17 * M.ease((s - 1) / 8) * 2 : s < 35 ? 0.17 + ((s - 5) / 30) * 0.83 : 1 + 0.3 * Math.min(1, (s - 35) / 4); };
const clock = (f, minutes) => { const s = Math.round(f * minutes * 60); return `MINUTE ${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
const shape = (kind) => (kind === 'spiral' ? 0.35 : 1);
const body = (kind, seed, cells, tilt, size = 1) => ({ kind, seed, cells, flat: shape(kind), tilt: kind === 'spiral' ? tilt : 0, size });
const stampOf = (b) => ST.makeStamp(ST.lookOf(b.kind), b.kind, b.seed, b.cells, b.flat, b.tilt);
const TRAIT = { dwarf: 0, spiral: 5, giant: 6 };

/** One picture of a pair standing alone, with the map's own bright cores. */
function picture(px, w, h, pair, f, ask, stamps, inks, mid, strong) {
  const rails = [{ x: mid.x - ask.dx * mid.s, y: mid.y - ask.dy * mid.s }, { x: mid.x + ask.dx * (1 - mid.s), y: mid.y + ask.dy * (1 - mid.s) }];
  const cells = [ask.a.cells, ask.b.cells];
  const at = D.heartsOf(pair, f, rails[0], rails[1], cells[pair.swapped ? 1 : 0]);
  const drawn = D.drawPair(px, w, h, pair, { f, at, cells, stamps, inks, young: [0.55, 0.75], fresh, floor: ground, strong });
  const host = pair.swapped ? 1 : 0;
  for (const g of f >= pair.swing.moments.meet ? [host] : [0, 1]) S.coreAt(px, w, h, at[g].x, at[g].y, inks[g][3], TRAIT[[ask.a, ask.b][g].kind], 48, cells[g], 1);
  return { at, drawn };
}

async function film(draw, w, h) {
  if (has('stills')) {
    const [cols, rows] = [3, 4];
    const big = new Uint32Array(w * cols * h * rows);
    for (let i = 0; i < Math.round(FPS * SECONDS); i += 1) {
      const px = draw(i / (FPS * SECONDS));
      const q = (i / (FPS * SECONDS)) * 12;
      if (Math.abs(q - Math.round(q)) > 1e-9 || q >= 12) continue;
      for (let y = 0; y < h; y += 1) for (let x = 0; x < w; x += 1) big[(Math.floor(q / cols) * h + y) * w * cols + (q % cols) * w + x] = x < 1 || y < 1 ? palette.ash : px[y * w + x];
    }
    const o = K.writer(out, w * cols, h * rows, 2);
    await o.frame(K.rgb(big, ground));
    await o.end();
    return;
  }
  const o = K.writer(out, w, h, 4, FPS, ['-crf', opt('crf', '20')]);
  for (let i = 0; i < FPS * SECONDS; i += 1) await o.frame(K.rgb(draw(i / (FPS * SECONDS)), ground));
  await o.end();
}

async function near() {
  const [sa, sb] = opt('seed', '11,23').split(',').map(Number);
  const c = Number(opt('cells', 40));
  const ask = { a: body('spiral', sa, c, Number(opt('ta', 0.45))), b: body('spiral', sb, c * 0.92, Number(opt('tb', 2.5)), 0.92), dx: 2.7 * c, dy: 0.7 * c, short: false, gas: 0.85, age: 0.25 };
  const pair = M.runPair(ask);
  const stamps = [stampOf(ask.a), stampOf(ask.b)];
  const inks = [K.twelve(E, S, palette, 0.6, 0.8), K.twelve(E, S, palette, 0.9, 0.8)];
  console.log(`near: kept ${pair.kept.toFixed(2)}, ${(pair.bytes / 1048576).toFixed(1)} MB, what is left is ${pair.left.grown.toFixed(2)} times as long, flat ${pair.left.stamp.flat.toFixed(2)}`);
  await film((t) => {
    const f = momentOf(t);
    const px = new Uint32Array(W * H);
    picture(px, W, H, pair, f, ask, stamps, inks, { x: W / 2, y: H / 2 + 6, s: 0.15 }, has('strong'));
    K.text(px, W, H, f >= 1 ? 'ONE GALAXY' : stage(f, pair.swing.moments, false), 10, 10, WORDS, 3);
    K.text(px, W, H, clock(f, 8), 10, 30, E.mix(ground, WORDS, 0.6), 2);
    return px;
  }, W, H);
}

async function map() {
  const { CYCLICAL_DEF } = L('cyclical/def.ts');
  const { parseValues } = L('knobs.ts');
  const C = L('cyclical/cycle.ts');
  const G = L('cyclical/great.ts');
  const P = L('cyclical/places.ts');
  S.AUTO.on = false;
  const minute = 60_000;
  const start = C.CYCLE_EPOCH + Number(opt('hour', 412)) * 60 * minute;
  let now = start + 15 * minute;
  S.CYCLICAL_CLOCK.now = () => now;
  let tick = 0;
  S.CYCLICAL_CLOCK.perf = () => (tick += 0.01);
  const values = parseValues(CYCLICAL_DEF, { detail: 'high', cell: 4, readout: 'off' });
  const env = { w: W, h: H, pointer: { x: -1, y: -1, down: false }, solids: [], random: () => 0.5, ground };
  const engine = S.cyclicalEngine;
  const state = engine.init(env, values);
  const kept = G.keptOf(G.meetingsOf(state.cycle));
  const places = P.placesOf(state.cycle);
  const m = state.cycle.matter;
  const dotOf = new Map();
  for (let i = 0; i < m.n; i += 1) dotOf.set(P.patchIndexOf(m.qx[i], m.qy[i]), i);
  const size = (i) => S.smudgeRadius(20, S.traitsOf(state.cycle)[i]);
  const asked = opt('patch', '11721');
  const list = kept.filter((q) => asked === '' || String(q.i) === asked).filter((q) => places.kind[q.i] === 1 && places.kind[q.j] === 1 && q.start < 0.45 && dotOf.has(q.i) && dotOf.has(q.j)).sort((p, q) => size(dotOf.get(q.i)) + size(dotOf.get(q.j)) - size(dotOf.get(p.i)) - size(dotOf.get(p.j)));
  const meet = list[Number(opt('pick', 0))];
  const [a, b] = [dotOf.get(meet.i), dotOf.get(meet.j)];
  const kindOf = (i) => ({ kind: P.KIND_IDS[S.traitsOf(state.cycle)[i] & 3], size: S.sizeOf(S.traitsOf(state.cycle)[i]) });
  const host = [a, b][M.hostOf(kindOf(a), kindOf(b))];
  console.log(`map: hour ${opt('hour', 412)}, ${kept.length} kept meetings, ${list.length} of two spirals before minute 27; this one: patches ${meet.i} and ${meet.j}, minute ${(meet.start * 60).toFixed(1)}`);
  Object.assign(S.PAIRS, { a, b, f: 0, gas: 0.85, age: 0.25, short: meet.len < 0.1, strong: has('strong'), build: 1e9 });
  const deep = Number(opt('zoom', 28));
  let said = 0;
  const px = new Uint32Array(W * H);
  await film((t) => {
    const s = t * SECONDS;
    const f = momentOf(t);
    now = start + (meet.start + f * meet.len) * 60 * minute;
    // The whole map for a moment, then a roll in to the two.
    const z = Math.exp(Math.log(1) + (Math.log(deep) - Math.log(1)) * M.ease((s - 1) / 4));
    engine.step(state, values, env);
    const mid = { x: W / 2, y: H / 2 };
    const cam = S.camForDot(state, host, Math.max(1, z), mid.x, mid.y, env);
    state.root.cam = { ...cam };
    state.root.camTo = { ...cam };
    S.PAIRS.f = f;
    S.PAIRS.dots = z >= 20 ? new Set([a, b]) : new Set();
    engine.render(state, values, px, palette, env);
    const o = px.slice();
    const name = f >= 1 ? 'ONE GALAXY' : stage(f, { pass1: 0.25, pass2: 0.53125, fold: 0.5625 }, false);
    // (On a plain strip: the web is behind.)
    for (let y = 6; y < 44; y += 1) for (let x = 6; x < 26 + Math.max(name.length * 12, 96); x += 1) o[y * W + x] = ground;
    K.text(o, W, H, name, 10, 10, WORDS, 3);
    K.text(o, W, H, clock(f, 8), 10, 30, E.mix(ground, WORDS, 0.6), 2);
    if (z < 3) {
      const [cx, cy] = [W / 2, H / 2];
      K.text(o, W, H, 'THESE TWO', cx + 14, cy - 5, WORDS, 2);
      for (let x = 5; x < 12; x += 1) o[Math.floor(cy) * W + Math.floor(cx) + x] = WORDS;
    }
    if (s > 7 && said === 0) { said = 1; console.log('drawn', JSON.stringify(S.PAIRS.last)); }
    return o;
  }, W, H);
}

async function sheet() {
  const c = 30;
  const kinds = [
    ['TWO SPIRALS', body('spiral', 11, c, 0.45), body('spiral', 23, c * 0.92, 2.5, 0.92), [0.6, 0.9]],
    ['BIG AND SMALL', body('spiral', 5, c * 1.15, 0.3, 1.15), body('spiral', 6, c * 0.6, 1.9, 0.6), [0.85, 0.62]],
    ['ROUND, SPIRAL', body('giant', 9, c * 0.95, 0), body('spiral', 31, c * 0.8, 2.2, 0.9), [0.42, 0.88]],
    ['DWARF, SPIRAL', body('spiral', 23, c, 0.5), body('dwarf', 31, c * 0.42, 0, 1), [0.65, 0.95]],
  ];
  const five = [[0, 'FIRST TOUCH'], [0.265, 'FIRST PASS'], [0.34, 'TAILS'], [0.6, 'FALLING TOGETHER'], [1.3, 'ONE GALAXY']];
  const [w, h, top, side] = [190, 150, 22, 0];
  const [bw, bh] = [side + w * 5, top + h * 4];
  const big = new Uint32Array(bw * bh);
  kinds.forEach(([name, a, b, p], row) => {
    const long = Math.max(a.cells, b.cells);
    const ask = { a, b, dx: 2.2 * long, dy: 0.7 * long, short: false, gas: 0.85, age: 0.25 };
    const pair = M.runPair(ask);
    const stamps = [stampOf(a), stampOf(b)];
    const inks = p.map((q) => K.twelve(E, S, palette, q, 0.8));
    five.forEach(([f], col) => {
      const px = new Uint32Array(w * h);
      picture(px, w, h, pair, f, ask, stamps, inks, { x: w / 2, y: h / 2 + 5, s: 0.25 }, has('strong'));
      if (col === 0) K.text(px, w, h, name, 6, 6, WORDS, 2);
      for (let y = 0; y < h; y += 1) for (let x = 0; x < w; x += 1) big[(top + row * h + y) * bw + side + col * w + x] = x === 0 || y === 0 ? palette.ash : px[y * w + x];
    });
    console.log(`${name}: kept ${pair.kept.toFixed(2)}, grown ${pair.left.grown.toFixed(2)}, flat ${pair.left.stamp.flat.toFixed(2)}`);
  });
  five.forEach(([, name], col) => K.text(big, bw, bh, name, side + col * w + 6, 6, WORDS, 2));
  const o = K.writer(out, bw, bh, 3);
  await o.frame(K.rgb(big, ground));
  await o.end();
}

fs.mkdirSync(path.dirname(path.resolve(out)), { recursive: true });
({ near, map, sheet })[mode]().then(() => console.log(`wrote ${out} (${(fs.statSync(out).size / 1048576).toFixed(1)} MB)`));
