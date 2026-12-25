/*
 * THE WAY TO THE LIGHT (docs/lanes/home-off/FEEDBACK.md, 2026-12-22; app/lib/backdrops/cyclical/light-way.ts): HOME switched off,
 * somebody rolled in on an empty part of OMEGA's web had a black screen and nothing to say where to go.
 *   1. rolled in with the wheel on a void at five moments, and slid on at the web's deepest zoom, a dotted line stands; it points within
 *      5 degrees of the nearest lit galaxy, worked out here from the web's own columns, and at it, not away;
 *   2. its words are beside it: the kind of that galaxy and how far it is; big enough to read; whole; clear of the line, of the screen's
 *      middle, of the pointer and its hover label, and of the bars;
 *   3. it goes when something lit is on the screen: on the whole web, and on that galaxy once you get there;
 *   4. before any galaxy is lit it points at the nearest thread instead, and says so; at the hour's end, with nothing left, it is gone;
 *   5. with HOME switched on there is none (HOME's own line has the edge);
 *   6. it never flashes up: in a slow drag where it is right for one to three pictures only, and then on into a void, every line drawn stands a second at least
 *      and comes only where it has been right for half a second; one step drawn twice is the same picture twice; and of two who come at different moments
 *      both see the same line a second after arriving, once the view rests.
 * Pictures are read, not the code's own answers: every cell the marks change, by colour.
 * Seen red: `--plants` turns, drops or misplaces it, one plant at a time, and each must fail. (The first red was the code before it was
 * written.)
 * Run: node Temp/check-omega-light-way.cjs
 */
const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
delete process.env.NEXT_PUBLIC_OMEGA_HOME;
const { loadTs } = require('./cyclical/ts-load.cjs');
const LIB = path.join(__dirname, '..', 'app', 'lib', 'backdrops');
const WAY = path.join(LIB, 'cyclical', 'light-way.ts');
const PLANTS = {
  'any galaxy, lit or not': ['const lit = cycle.ignite[i] <= f;', 'const lit = true;'],
  'the farthest': ['d < bestD', 'bestD === Infinity || d > bestD'],
  'the short way round forgotten': ['const dx = nearOn(matterX[i] - cam.x, W);', 'const dx = matterX[i] - cam.x;'],
  'ones the view has gone by': ['zoom <= 0 || zoom > GONE_BY', 'false'],
  'pointing away': ['x: w / 2 + ux * t, y: h / 2 + uy * t', 'x: w / 2 - ux * t, y: h / 2 - uy * t'],
  'never going': ['&& !env.solids.some((box) => within(box, x, y))) return null;', '&& false) return null;'],
  'words on the pointer': ['...(at === null ? [] :', '...(true ? [] :'],
  'words on a black hole': ['const holes = holesShown(state, env);', 'const holes = [];'],
  'under the corner\'s label': ['label: 232', 'label: 60'],
  'gone while it is hidden': ['&& !within(label, x, y)', ''],
  'little windows forgotten': ['if (best !== null) {', 'if (false) {'],
  'flashing up': ['const to = stays ? named(state, env, right) : right;', 'const to = right;'],
  'words where they were': [' STOOD.delete(state);', ';'],
  'gone too soon': ['now - own.came >= STAYS.least', 'true'],
  'each drawing by itself': ['if (own.tick !== tick) {', 'if (true) {'],
  'words small': ['WORDS.tall / (LETTER.h * cell)', '1 / (LETTER.h * cell)'],
};
const plantAt = process.argv.indexOf('--plant');
if (process.argv.includes('--plants')) {
  const { spawn } = require('node:child_process');
  let missed = 0;
  const names = Object.keys(PLANTS);
  const run = (name) =>
    new Promise((done) => {
      const child = spawn(process.execPath, [__filename, '--plant', name], { stdio: ['ignore', 'pipe', 'pipe'] });
      let said = '';
      child.stdout.on('data', (d) => (said += d));
      child.stderr.on('data', (d) => (said += d));
      child.on('close', (code) => {
        const caught = code === 1 && /^RED/m.test(said);
        if (!caught) missed += 1;
        console.log(`${caught ? 'caught' : 'MISSED'}: ${name}${caught ? ` (${said.match(/^RED[^\n]*/m)[0].slice(0, 170)})` : `\n${said.slice(-600)}`}`);
        done();
      });
    });
  (async () => {
    const lanes = Math.max(1, Math.min(3, os.cpus().length - 1));
    await Promise.all(Array.from({ length: lanes }, async () => { while (names.length > 0) await run(names.shift()); }));
    process.exit(missed === 0 ? 0 : 1);
  })();
  return;
}
if (plantAt > 0) {
  // The planted text in place of the file's own, read by the loader.
  const [from, to] = PLANTS[process.argv[plantAt + 1]];
  const real = fs.readFileSync;
  const text = real(WAY, 'utf8');
  if (!text.includes(from)) throw new Error(`no such text to plant: ${from}`);
  fs.readFileSync = (file, ...rest) => (path.resolve(String(file)) === WAY ? text.replace(from, to) : real(file, ...rest));
}
const mod = (name) => loadTs(path.join(LIB, ...`${name}.ts`.split('/')));
const [D, S, C, F, P, L, MM, MW, CO, WW] = ['dive', 'sim', 'cycle', 'fate', 'places', 'lift', 'map-marks', 'map-words', 'cosmology', 'width-words'].map((n) => mod(`cyclical/${n}`));
const { CYCLICAL_DEF } = mod('cyclical/def');
const K = mod('knobs');
const E = mod('engine');

let red = 0;
let green = 0;
/** The views with a black hole in them. */
let holed = 0;
const claim = (n, right, what) => {
  if (right) green += 1;
  else red += 1;
  if (!right || process.argv.includes('--say')) console.log(`${right ? 'ok ' : 'RED'} ${n}: ${what}`);
};
const CELL = 4;
const VALUES = K.parseValues(CYCLICAL_DEF, { detail: 'low', twinkle: 0, crowd: 0, cell: CELL });
const [w, h] = [480, 270];
// (The bars along the top and the foot, as the page sends them.)
const BARS = [{ x0: 0, y0: 0, x1: w, y1: 10 }, { x0: 0, y0: h - 14, x1: w, y1: h }];
const newEnv = (over = {}) => ({ w, h, pointer: null, solids: BARS, random: () => 0.5, ground: 0, ...over });
const PALETTE = Object.fromEntries(E.DYES.map((name, n) => [name, E.pixel((n * 97 + 20) % 256, (n * 57 + 140) % 256, (n * 151 + 60) % 256)]));
S.AUTO.on = false;
let now = 0;
S.CYCLICAL_CLOCK.now = () => now;
const engine = D.omegaEngine;
const CYCLE = 424;
function open(minute) {
  now = C.CYCLE_EPOCH + CYCLE * 3_600_000 + minute * 60_000;
  const state = engine.init(newEnv(), VALUES);
  engine.step(state, VALUES, newEnv());
  return state;
}
const round = (v, span) => v - span * Math.round(v / span);
const [W, H] = [1, 0.5];
/** Every galaxy still on the web, lit or not, by the stage its hover says. */
const lives = (cosmos) =>
  Array.from({ length: cosmos.cycle.matter.n }, (_, i) => i)
    .filter((i) => cosmos.rails.matterIn[i] !== 1)
    .map((i) => ({ i, lit: !['unlit', 'swallowed'].includes(F.stageOf(F.fateOf(F.fateAt(cosmos.cycle, i, F.newFate())), cosmos.rails.f).stage) }));
/** Whether the view, as high as it is, still has this galaxy to show (not gone by, nor half faded as it goes). */
function shows(cosmos, i) {
  const { cam } = cosmos.root;
  const zoom = L.zoomOf(L.heightOf(cam.z, cam.lift ?? 0), L.liftsOf(cosmos.cycle).lift[i]);
  return zoom > 0 && zoom <= (L.LIFT.fade + L.LIFT.gone) / 2;
}
/** The emptiest place of the web for these galaxies. */
function voidOf(cosmos, list) {
  let best = { d: 0, x: 0, y: 0 };
  for (let y = 0; y < H; y += 0.01) {
    for (let x = 0; x < W; x += 0.01) {
      let d = Infinity;
      for (const { i } of list) {
        d = Math.min(d, Math.hypot(round(cosmos.rails.matterX[i] - x, W), round(cosmos.rails.matterY[i] - y, H)));
        if (d < best.d) break;
      }
      if (d > best.d) best = { d, x, y };
    }
  }
  return best;
}
/** Rolled in with the wheel over the place, as far as the web goes. */
function rollIn(state, place) {
  const { cosmos } = state;
  const s = (cam) => Math.max(w / W, h / H) * cam.z * CO.spreadAt(cosmos.rails.f);
  let env = newEnv();
  for (let k = 0; k < 60 && cosmos.root.cam.z < S.ZOOM.most * 0.99; k += 1) {
    const { cam } = cosmos.root;
    const at = { x: w / 2 + round(place.x - cam.x, W) * s(cam), y: h / 2 + round(place.y - cam.y, H) * s(cam) };
    env = newEnv({ pointer: { x: Math.min(w - 1, Math.max(0, at.x)), y: Math.min(h - 1, Math.max(0, at.y)), down: false } });
    engine.action(state, 'wheel-in', VALUES, env);
    for (let n = 0; n < 12; n += 1) engine.step(state, VALUES, env);
  }
  if (state.rung !== 'cosmos') throw new Error('the roll went into a galaxy: no void');
  return env;
}
/** What the marks put on the picture: the line's cells and the words', by their colours. */
function marks(state, env) {
  // (A name comes once it has been right for half a second: so this moment is drawn as if in three pictures before it, the web standing still.)
  const { root } = state.cosmos;
  const [cam, moment] = [{ ...root.cam }, now];
  for (const before of [1200, 600, 0]) {
    engine.step(state, VALUES, env);
    [root.cam, root.camTo] = [{ ...cam }, { ...cam }];
    now = moment - before;
    engine.render(state, VALUES, new Uint32Array(w * h), PALETTE, env);
    now = moment;
  }
  const px = new Uint32Array(w * h);
  engine.render(state, VALUES, px, PALETTE, env);
  MM.MAP_MARKS.on = false;
  const bare = new Uint32Array(w * h);
  engine.render(state, VALUES, bare, PALETTE, env);
  MM.MAP_MARKS.on = true;
  const ground = state.cosmos.ground === 0 ? E.pixel(0, 0, 0) : state.cosmos.ground;
  const ink = E.dye(PALETTE, 'moon-ink');
  const [lineInk, wordInk] = [E.mix(ground, ink, MM.MARK_INK.edge), E.mix(ground, ink, MM.MARK_INK.home)];
  const line = [];
  const words = new Set();
  let all = 0;
  for (let c = 0; c < px.length; c += 1) {
    if (px[c] === bare[c]) continue;
    all += 1;
    if (px[c] === lineInk) line.push({ x: (c % w) + 0.5, y: Math.floor(c / w) + 0.5 });
    else if (px[c] === wordInk) words.add(c);
  }
  return { line, words, all, bare };
}
const degrees = (a, b) => (Math.abs(((((a - b) % (2 * Math.PI)) + 3 * Math.PI) % (2 * Math.PI)) - Math.PI) * 180) / Math.PI;
/** The words read back off the picture: `text` found, drawn some whole number of times its size; its box in cells. */
function findWords(words, text) {
  const base = [...MW.wordCells(text, 0, 0, 400, 5)].map((c) => ({ x: c % 400, y: Math.floor(c / 400) }));
  for (let size = 4; size >= 1; size -= 1) {
    for (const c of words) {
      const [x0, y0] = [(c % w) - base[0].x * size, Math.floor(c / w) - base[0].y * size];
      if (base.every((b) => { for (let k = 0; k < size * size; k += 1) if (!words.has((y0 + b.y * size + Math.floor(k / size)) * w + x0 + b.x * size + (k % size))) return false; return true; })) return { size, x0, y0, x1: x0 + MW.wordWidth(text) * size, y1: y0 + 5 * size };
    }
  }
  return null;
}
const lyOf = (cosmos, i) => Math.hypot(round(cosmos.rails.matterX[i] - cosmos.root.cam.x, W), round(cosmos.rails.matterY[i] - cosmos.root.cam.y, H)) * S.UNIVERSE_LY * CO.spreadAt(cosmos.rails.f) * WW.trueShare(cosmos.rails.f);
const lyText = (ly) => (ly >= 1e9 ? `${ly / 1e9 < 9.95 ? (ly / 1e9).toFixed(1) : Math.round(ly / 1e9)} BILLION LY` : `${ly / 1e6 < 9.95 ? (ly / 1e6).toFixed(1) : Math.round(ly / 1e6)} MILLION LY`);
const hits = (a, b) => a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1;

/** Claims 1 and 2 of one view: the line toward `target`, and its words. */
function holds(what, state, env, target, said) {
  const { cosmos } = state;
  const { line, words, bare } = marks(state, env);
  const to = { x: round(cosmos.rails.matterX[target] - cosmos.root.cam.x, W), y: round(cosmos.rails.matterY[target] - cosmos.root.cam.y, H) };
  const want = Math.atan2(to.y, to.x);
  if (line.length < 12) {
    claim(1, false, `${what}: a line stands (${line.length} cells of one)`);
    return;
  }
  // The line's own way: its two ends (the ones farthest apart), the outer one last.
  const out = (p) => Math.hypot(p.x - w / 2, p.y - h / 2);
  let ends = [line[0], line[0], 0];
  for (const a of line) for (const b of line) { const d = Math.hypot(a.x - b.x, a.y - b.y); if (d > ends[2]) ends = out(a) < out(b) ? [a, b, d] : [b, a, d]; }
  const mid = { x: line.reduce((t, p) => t + p.x, 0) / line.length, y: line.reduce((t, p) => t + p.y, 0) / line.length };
  const off = Math.max(degrees(Math.atan2(ends[1].y - ends[0].y, ends[1].x - ends[0].x), want), degrees(Math.atan2(mid.y - h / 2, mid.x - w / 2), want));
  claim(1, off <= 5, `${what}: a line of ${line.length} cells, ${off.toFixed(1)} degrees off the nearest (${said[0]}, ${said[1]})`);
  const boxes = said.map((text) => findWords(words, text));
  if (process.env.WAY_SAY && boxes.includes(null)) console.log(JSON.stringify({ env, holes: S.holesShown(cosmos, env), to }));
  claim(2, boxes.every((b) => b !== null && b.size * 5 * CELL >= 24), `${what}: it says ${said.join(' / ')}, letters ${boxes.map((b) => (b === null ? 'not found' : `${b.size * 5 * CELL} px tall`)).join(', ')}`);
  if (boxes.includes(null)) return;
  const box = { x0: Math.min(...boxes.map((b) => b.x0)), y0: Math.min(...boxes.map((b) => b.y0)), x1: Math.max(...boxes.map((b) => b.x1)), y1: Math.max(...boxes.map((b) => b.y1)) };
  const beside = Math.min(...line.map((p) => Math.hypot(Math.max(box.x0 - p.x, 0, p.x - box.x1), Math.max(box.y0 - p.y, 0, p.y - box.y1))));
  claim(2, beside >= 1 && beside <= 12, `${what}: the words are beside the line, ${beside.toFixed(1)} cells from it`);
  // (Closer in among black holes, but never on it.)
  const m = S.holesShown(cosmos, env).length > 0 ? h / 20 : h / 8;
  const middle = { x0: w / 2 - m, y0: h / 2 - m, x1: w / 2 + m, y1: h / 2 + m };
  const p = env.pointer;
  claim(2, !hits(box, middle) && BARS.every((b) => !hits(box, b)) && box.x0 >= 0 && box.x1 <= w - 160 / CELL && !hits(box, { x0: 0, y0: h - 14 - 220 / CELL, x1: 570 / CELL, y1: h }), `${what}: they are off the screen's middle, the bars, the ruler and the corner's label`);
  // (A black hole's disc is black through and through, `HOLE` in sim.ts; a lone black cell is a jet's or a mark's edge. An empty cell is 0.)
  const BLACK = E.pixel(0, 0, 0);
  const disc = (c) => [-w - 1, -w, -w + 1, -1, 0, 1, w - 1, w, w + 1].every((n) => bare[c + n] === BLACK);
  let on = 0;
  for (let y = Math.max(0, box.y0 - 2); y < box.y1 + 2; y += 1) for (let x = Math.max(0, box.x0 - 2); x < box.x1 + 2; x += 1) if (disc(y * w + x)) on += 1;
  if (bare.some((_, c) => disc(c))) holed += 1;
  claim(2, on === 0, `${what}: they are off every black hole (${on} cells of one under them)`);
  if (p !== null) claim(2, !hits(box, { x0: p.x - 8, y0: p.y - 8, x1: p.x + 60, y1: p.y + 12 }), `${what}: they are off the pointer and what it says`);
}
const nearestOf = (cosmos, list) => list.filter(({ i }) => shows(cosmos, i)).map(({ i }) => ({ i, d: Math.hypot(round(cosmos.rails.matterX[i] - cosmos.root.cam.x, W), round(cosmos.rails.matterY[i] - cosmos.root.cam.y, H)) })).sort((a, b) => a.d - b.d)[0]?.i ?? -1;
const kindOf = (cosmos, i) => P.KIND_IDS[P.placesOf(cosmos.cycle).kind[P.patchIndexOf(cosmos.cycle.matter.qx[i], cosmos.cycle.matter.qy[i])]].toUpperCase();
const inView = (cosmos, i) => { const p = S.dotAt(cosmos, i, newEnv()); return p.x >= 0 && p.x < w && p.y >= 0 && p.y < h; };
const saidOf = (cosmos, i) => [`${kindOf(cosmos, i)} GALAXY`, lyText(lyOf(cosmos, i))];

for (const minute of [15.5, 18, 30, 40, 45.25, 50]) {
  const state = open(minute);
  const { cosmos } = state;
  const all = lives(cosmos);
  const lit = all.filter((g) => g.lit);
  claim(3, marks(state, newEnv()).all === 0, `minute ${minute}: the whole web, with ${lit.length} lit: no line`);
  const place = voidOf(cosmos, lit);
  const env = rollIn(state, place);
  if (lit.some(({ i }) => shows(cosmos, i) && inView(cosmos, i))) throw new Error(`minute ${minute}: something lit is in view: no void`);
  const target = nearestOf(cosmos, lit);
  holds(`minute ${minute}, rolled in on a void (zoom ${cosmos.root.cam.z.toFixed(0)})`, state, env, target, saidOf(cosmos, target));
  // The pointer laid on the line and where its words were: they give way.
  const first = marks(state, env);
  if (first.words.size > 0) {
    const [some] = first.words;
    const over = newEnv({ pointer: { x: some % w, y: Math.floor(some / w), down: false } });
    holds(`minute ${minute}, the pointer on its words`, state, over, target, saidOf(cosmos, target));
  }
  // Slid about in it, eight ways round: the line follows.
  const at = { ...cosmos.root.cam };
  for (let k = 0; k < 8; k += 1) {
    const cam = { ...at, x: (at.x + Math.cos((k * Math.PI) / 4) * place.d * 0.5 + 1) % 1, y: (at.y + Math.sin((k * Math.PI) / 4) * place.d * 0.5 + 0.5) % 0.5 };
    cosmos.root.cam = { ...cam };
    cosmos.root.camTo = { ...cam };
    if (lit.some(({ i }) => shows(cosmos, i) && inView(cosmos, i))) continue;
    const to = nearestOf(cosmos, lit);
    holds(`minute ${minute}, slid ${k * 45} degrees`, state, newEnv(), to, saidOf(cosmos, to));
  }
  // There: the line has gone.
  S.centreOnDot(cosmos, target, S.ZOOM.most);
  // Hidden there under the corner's label (and in SANDBOX under its strip) it is not seen: the line stands.
  const hidden = (x, y) => {
    const cam = S.camForDot(cosmos, target, S.ZOOM.most, x, y, newEnv());
    cosmos.root.cam = { ...cam };
    cosmos.root.camTo = { ...cam };
    return !lit.some(({ i }) => i !== target && shows(cosmos, i) && inView(cosmos, i));
  };
  if (hidden(60, h - 30)) claim(3, marks(state, newEnv()).line.length >= 12, `minute ${minute}: that galaxy under the corner's label, the line stands`);
  if (hidden(w / 2, h - 20)) {
    claim(3, marks(state, newEnv()).line.length === 0, `minute ${minute}: at the foot of the sky, the line is gone`);
    const { sandbox } = cosmos.root;
    cosmos.root.sandbox = { ...sandbox, on: true };
    claim(3, marks(state, newEnv({ solids: [] })).line.length >= 12, `minute ${minute}: there in SANDBOX, under its strip, the line stands`);
    cosmos.root.sandbox = sandbox;
  }
  S.centreOnDot(cosmos, target, S.ZOOM.most);
  claim(3, marks(state, newEnv()).line.length === 0, `minute ${minute}: arrived at the galaxy it pointed to, the line is gone`);
}
// 4. Before any is lit.
for (const minute of [8, 14]) {
  const state = open(minute);
  const { cosmos } = state;
  const all = lives(cosmos);
  if (all.some((g) => g.lit)) throw new Error(`minute ${minute}: something is lit`);
  const threads = all.filter(({ i }) => P.placesOf(cosmos.cycle).place[P.patchIndexOf(cosmos.cycle.matter.qx[i], cosmos.cycle.matter.qy[i])] === 1);
  claim(3, marks(state, newEnv()).all === 0, `minute ${minute}: the whole web, before any is lit: no line`);
  const env = rollIn(state, voidOf(cosmos, threads));
  const target = nearestOf(cosmos, threads);
  if (inView(cosmos, target)) throw new Error(`minute ${minute}: a thread is in view: no void`);
  holds(`minute ${minute}, before any is lit`, state, env, target, ['NEAREST THREAD', lyText(lyOf(cosmos, target))]);
}
{
  const state = open(53.5);
  state.cosmos.root.cam = state.cosmos.root.camTo = { x: 0.3, y: 0.3, z: 40 };
  claim(4, lives(state.cosmos).length === 0 && marks(state, newEnv()).all === 0, 'POINT B: every galaxy is taken, and nothing is pointed at');
}
if (holed < 3) throw new Error(`2: only ${holed} views had a black hole in them: nothing was held`);
// 2 again, at the sizes people have: over the web at three zooms and four moments, wherever the line stands it is named, and nothing is under
// the words (the code's own answer here, held above to the picture).
{
  const LW = mod('cyclical/light-way');
  const [stood, bare, over] = [{}, {}, []];
  for (const minute of [14, 18, 30, 45]) {
    const state = open(minute);
    const { cosmos } = state;
    for (const [pw, ph] of [[1024, 768], [1280, 720], [1440, 900], [1920, 1080]]) {
      const [cw, ch] = [pw / CELL, ph / CELL];
      const size = `${pw}x${ph}`;
      const bars = [{ x0: 0, y0: ch - 14, x1: cw, y1: ch }];
      for (const z of [8, 24, 48]) {
        for (let k = 0; k < 40; k += 1) {
          const cam = { x: (k * 0.61803) % 1, y: ((k * 0.41421) % 1) * 0.5, z };
          cosmos.root.cam = { ...cam };
          const pointer = k % 2 === 0 ? null : { x: ((k * 0.7549) % 1) * cw, y: ((k * 0.5698) % 1) * (ch - 14), down: false };
          const way = LW.lightWay(cosmos, newEnv({ w: cw, h: ch, solids: bars, pointer }), CELL);
          if (way === null) continue;
          stood[size] = (stood[size] ?? 0) + 1;
          if (way.words.length === 0) { if (process.env.WAY_SAY) console.log(size, minute, z, way.ux.toFixed(2), way.uy.toFixed(2), pointer && `${pointer.x | 0},${pointer.y | 0}`); bare[size] = (bare[size] ?? 0) + 1; continue; }
          const box = { x0: way.words[0].x, y0: way.words[0].y, x1: Math.max(...way.words.map((t) => t.x + MW.wordWidth(t.text) * way.size)), y1: way.words[way.words.length - 1].y + 5 * way.size };
          const holes = S.holesShown(cosmos, newEnv({ w: cw, h: ch })).map((d) => ({ x0: d.x - d.r, y0: d.y - d.r, x1: d.x + d.r, y1: d.y + d.r }));
          if (hits(box, { x0: cw / 2 - 2, y0: ch / 2 - 2, x1: cw / 2 + 2, y1: ch / 2 + 2 }) || holes.some((d) => hits(box, d)) || (pointer !== null && hits(box, { x0: pointer.x - 8, y0: pointer.y - 8, x1: pointer.x + 8, y1: pointer.y + 8 })) || way.size * 5 * CELL < 24) over.push(`${size} ${minute} ${JSON.stringify(cam)}`);
        }
      }
    }
  }
  for (const size of Object.keys(stood)) claim(2, stood[size] > 40 && (bare[size] ?? 0) <= stood[size] * 0.05, `${size}: the line is named, ${stood[size] - (bare[size] ?? 0)} times of the ${stood[size]} it stands`);
  claim(2, over.length === 0, `at every size the words are big, and off the middle, the pointer and the holes (${over.slice(0, 2).join('; ')})`);
  // An open window over the lit galaxy: it is not seen, so the line stands, and no words are behind the window.
  const state = open(18);
  const box = { x0: 130, y0: 30, x1: 350, y1: 230 };
  // (The first that stands alone: with another lit one beside the window there would be nothing to point to.)
  const all = lives(state.cosmos).filter((g) => g.lit);
  const alone = all.find(({ i }) => {
    state.cosmos.root.cam = { ...S.camForDot(state.cosmos, i, 48, w / 2, h / 2, newEnv()) };
    return all.every((g) => {
      if (g.i === i || !shows(state.cosmos, g.i)) return true;
      const at = S.dotAt(state.cosmos, g.i, newEnv());
      return at === null || at.x < 0 || at.x >= w || at.y < 0 || at.y >= h || (at.x >= box.x0 && at.x < box.x1 && at.y >= box.y0 && at.y < box.y1);
    });
  });
  if (alone === undefined) throw new Error('2: no lit galaxy stands alone');
  if (LW.lightWay(state.cosmos, newEnv(), CELL) !== null) throw new Error('2: that galaxy is not in view');
  const way = LW.lightWay(state.cosmos, newEnv({ solids: [...BARS, box] }), CELL);
  claim(3, way !== null && way.words.every((t) => !hits(box, { x0: t.x, y0: t.y, x1: t.x + MW.wordWidth(t.text) * way.size, y1: t.y + 5 * way.size })), 'a lit galaxy under an open window: the line stands, and no words are behind the window');
}
// 6. Never for a moment only. The hand's place goes by the clock, so that everybody who comes has the same view at the same moment.
{
  const LW = mod('cyclical/light-way');
  // (Three cells every sixtieth of a second: two seconds in, nothing lit is on the screen for one picture. `INTO`: then on into a void, and at rest there from 4.5 s. `PAST`: then over a void that is passed in 1.3 s.)
  const INTO = { x: 0.6085, y: 0.3, z: 14, rests: 4.5 };
  const PAST = { x: 0.5506, y: 0.38, z: 10, rests: Infinity };
  const cam = ({ x, y, z, rests }, s) => ({ x: (x + ((Math.min(s, rests) - 2) * 180) / (w * z) + 1) % 1, y, z, lift: 0 });
  const env = newEnv({ solids: [] });
  const began = C.CYCLE_EPOCH + CYCLE * 3_600_000 + 31 * 60_000;
  const inkOf = (cosmos, how) => E.mix(cosmos.ground === 0 ? E.pixel(0, 0, 0) : cosmos.ground, E.dye(PALETTE, 'moon-ink'), how);
  const picture = (state) => { const px = new Uint32Array(w * h); engine.render(state, VALUES, px, PALETTE, env); return px; };
  /** Somebody who comes `from` seconds in and stays until `to`: at each picture whether the line is right just then, and the cells it and its words are drawn on. */
  const visit = (drag, from, to, fps, twice = false) => {
    now = began + from * 1000;
    const state = engine.init(env, VALUES);
    const { cosmos } = state;
    const seen = [];
    let others = 0;
    for (let k = 0; from + k / fps <= to + 1e-9; k += 1) {
      const s = from + k / fps;
      now = began + s * 1000;
      cosmos.root.cam = cam(drag, s);
      cosmos.root.camTo = cam(drag, s);
      engine.step(state, VALUES, env);
      cosmos.root.cam = cam(drag, s);
      const px = picture(state);
      const [ink, wordInk] = [inkOf(cosmos, MM.MARK_INK.edge), inkOf(cosmos, MM.MARK_INK.home)];
      const line = [];
      const words = [];
      for (let c = 0; c < px.length; c += 1) if (px[c] === ink) line.push(c); else if (px[c] === wordInk) words.push(c);
      seen.push({ s, dot: LW.lightWay(cosmos, env, CELL)?.dot ?? -1, line: line.length >= 12 ? `${line} ${words}` : '' });
      // (The same step a little later: only the line is asked, the rest of the sky has checks of its own.)
      if (twice) { now += 100; if (picture(state).some((p, c) => (p === ink) !== (px[c] === ink))) others += 1; }
    }
    return { seen, others };
  };
  const runsOf = (list, on) => { const out = []; let first = null; for (const one of list) { if (on(one)) first ??= one.s; else if (first !== null) { out.push({ from: first, long: one.s - first }); first = null; } } return out; };
  for (const [name, drag, fps] of [['into a void', INTO, 60], ['into a void', INTO, 24], ['past a void', PAST, 60]]) {
    const what = `dragged ${name}, ${fps} pictures a second`;
    const { seen, others } = visit(drag, 0, 7, fps, true);
    const right = runsOf(seen, (one) => one.dot >= 0);
    const drawn = runsOf(seen, (one) => one.line !== '');
    if (fps === 60) claim(6, right.some((r) => r.long < 0.06), `${what}: there is a place where it is right for a moment only (${right.map((r) => r.long.toFixed(2)).join(', ')} s)`);
    if (drag === PAST) claim(6, drawn.length > 0, `${what}: a line comes, and goes`);
    claim(6, drawn.every((r) => r.long >= 0.98), `${what}: every line stands a second at least (${drawn.map((r) => r.long.toFixed(2)).join(', ') || 'none went'})`);
    const early = seen.filter((one, k) => one.line !== '' && (k === 0 || seen[k - 1].line === '') && seen.some((was) => was.s <= one.s && was.s >= one.s - 0.45 && was.dot < 0));
    claim(6, early.length === 0, `${what}: none comes before it has been right for half a second (${early.map((one) => one.s.toFixed(2)).join(', ')})`);
    claim(6, others === 0, `${what}: one step drawn twice is the same line twice (${others} are not)`);
    if (drag !== INTO) continue;
    claim(6, seen.at(-1).line !== '', `${what}: at rest in the void the line stands`);
    // (Arriving at eight moments of the drag and after it, beside the one who was there all along: a second later, and never sooner than a second after the view came to rest.)
    const apart = [];
    for (const from of [0, 1.9, 2.5, 3.2, 3.7, 4.2, 4.6, 5.3]) {
      const at = Math.max(from + 1, drag.rests + 1);
      const mine = visit(drag, from, at, fps).seen.at(-1);
      const theirs = seen.reduce((a, b) => (Math.abs(b.s - at) < Math.abs(a.s - at) ? b : a));
      if (mine.line !== theirs.line) apart.push(`${from}: ${mine.line === '' ? 'none' : 'a line'} against ${theirs.line === '' ? 'none' : 'a line'}`);
    }
    claim(6, apart.length === 0, `${what}: a second after arriving everybody has the same line (${apart.join('; ')})`);
  }
}
// 5. HOME on: asked of the same code in a run of its own.
if (plantAt < 0 && red === 0) {
  const ask = `process.env.NEXT_PUBLIC_OMEGA_HOME = 'on'; const { loadTs } = require(${JSON.stringify(path.join(__dirname, 'cyclical', 'ts-load.cjs'))}); const m = (n) => loadTs(${JSON.stringify(LIB)} + '/' + n + '.ts'); const [D, S, C, MM] = ['dive', 'sim', 'cycle', 'map-marks'].map((n) => m('cyclical/' + n)); const E = m('engine'); const V = m('knobs').parseValues(m('cyclical/def').CYCLICAL_DEF, { detail: 'low', twinkle: 0, crowd: 0 }); S.CYCLICAL_CLOCK.now = () => C.CYCLE_EPOCH + 424 * 3600000 + 18 * 60000; const env = { w: 480, h: 270, pointer: null, solids: [], random: () => 0.5, ground: 0 }; const st = D.omegaEngine.init(env, V); D.omegaEngine.step(st, V, env); st.cosmos.root.cam = { x: 0.25, y: 0.43, z: 48 }; const P = Object.fromEntries(E.DYES.map((n, i) => [n, E.pixel(i * 7, 99, 200)])); const px = new Uint32Array(480 * 270); D.omegaEngine.render(st, V, px, P, env); const g = E.pixel(0, 0, 0); console.log(px.filter((v) => v === E.mix(g, E.dye(P, 'moon-ink'), MM.MARK_INK.home)).length, px.filter((v) => v === E.mix(g, E.dye(P, 'moon-ink'), MM.MARK_INK.edge)).length);`;
  const said = spawnSync(process.execPath, ['-e', ask], { encoding: 'utf8' });
  const [words, line] = said.stdout.trim().split(' ').map(Number);
  claim(5, said.status === 0 && words === 0 && line >= 12, `HOME on: its own line at the edge (${line} cells) and none of these words (${words}) ${said.stderr.slice(-300)}`);
}
if (red > 0) {
  console.log(`light-way: ${red} RED of ${red + green}`);
  process.exit(1);
}
console.log(`light-way checks passed: ${green} claims`);
