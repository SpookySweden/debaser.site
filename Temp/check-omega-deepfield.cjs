/**
 * OMEGA GRAND part 4's deep field and companions (app/lib/backdrops/cyclical/deepfield.ts), its proofs (1) to (4) and (8):
 *   1. the deep field is the same every visit (same web, same place, the same cells), and a different view or web is not;
 *   2. about 1,400 single cells on screen: 890 to 1,800, and 1,150 or more on average, at zooms 4, 16, 64 and 160, at several places and moments of a real
 *      cycle's web (a 1920 x 1080 desktop at GRID 4: 480 x 270 cells);
 *   3. drag the view 100 cells: the two sheets move 85 and 70 (the galaxies, drawn by the view's own cells-a-unit, move 100);
 *   4. three times more of it on a thread than in a void (a made web of the two; on the real one, thick squares against thin, 2.5 or more);
 *   8. a click on a deep-field cell or a companion picks nothing: on the hooked-up engine (`Temp/DEEPFIELD/hook.cjs`, the call
 *      CYCLICAL makes) the hover names no galaxy from a cell that only the deep field or a companion lit.
 * Also: companions from zoom 24 only (all there by 30), 2 to 7 a galaxy, 2 to 4 cells each, 3 to 8 oval lengths off; the
 * far field fades in from zoom 2, is faint, and draws nothing with no web; nothing the module is handed is written to.
 * The modules are transpiled in memory (no files written). DEEPFIELD_SRC names another deepfield.ts, SIM_SRC another sim.ts
 * (the plants' copies). Run: node Temp/check-omega-deepfield.cjs [--plants]
 *
 * THE BOUNDS OF 2 AND 4 (ONE LIFE, 2026-12-22): they were 1,000 and 3 to 1, true of the one cycle looked at (24) and of few others: of cycles 24 to 39 the code they
 * were set by broke them in 14. Which galaxies a hole has had by a moment moved with ONE LIFE, so cycle 24 is now one of the many. Counted on both, 16 cycles
 * each (Temp/red-glow/deepfield-cycles.cjs): the fewest cells 899 to 1,129 then and 899 to 1,090 now, on average 1,151 up and 1,165 up, thick against thin 2.6
 * to 3.7 and 2.6 to 3.6. So the bounds stand just under what the skies give.
 */
const fs = require('node:fs');
const { inTime } = require('./speed.cjs');
const path = require('node:path');
const ts = require('typescript');
const { apply } = require('./DEEPFIELD/hook.cjs');

const BD = path.join(__dirname, '..', 'app', 'lib', 'backdrops');
const CY = path.join(BD, 'cyclical');
const DEEPFIELD = path.join(CY, 'deepfield.ts');
const SIM = path.join(CY, 'sim.ts');
const cache = new Map();
function load(file) {
  if (cache.has(file)) return cache.get(file);
  const source = file === DEEPFIELD && process.env.DEEPFIELD_SRC ? fs.readFileSync(process.env.DEEPFIELD_SRC, 'utf8') : file === SIM ? apply(fs.readFileSync(process.env.SIM_SRC || SIM, 'utf8')) : fs.readFileSync(file, 'utf8');
  const js = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020, esModuleInterop: true } }).outputText;
  const mod = { exports: {} };
  cache.set(file, mod.exports);
  const req = (spec) => {
    if (!spec.startsWith('.')) return require(spec);
    const at = path.resolve(path.dirname(file), spec);
    return load(fs.existsSync(at + '.ts') ? at + '.ts' : path.join(at, 'index.ts'));
  };
  new Function('module', 'exports', 'require', js)(mod, mod.exports, req);
  cache.set(file, mod.exports);
  return mod.exports;
}
if (process.argv.includes('--plants')) {
  // The far field an eighth thinner; and nearly as thick in the voids as on the threads. Each must fail at its claim.
  const plants = { thinner: ['count: 1400', 'count: 1225', '2. at zoom'], flatter: ['least: 0.3, more: 1.4', 'least: 0.42, more: 1.4', '4. on the real web too'] };
  const source = fs.readFileSync(DEEPFIELD, 'utf8');
  let missed = 0;
  for (const [name, [from, to, claim]] of Object.entries(plants)) {
    if (!source.includes(from)) throw new Error(`plant text found: ${name}`);
    const file = path.join(require('node:os').tmpdir(), `deepfield-${name}-${process.pid}.ts`);
    fs.writeFileSync(file, source.replace(from, to));
    const run = require('node:child_process').spawnSync(process.execPath, [__filename], { env: { ...process.env, DEEPFIELD_SRC: file }, encoding: 'utf8' });
    fs.rmSync(file);
    const said = (run.stderr || '').split('\n').find((l) => l.includes(claim)) ?? '';
    if (run.status === 0 || said === '') missed += 1;
    console.log(`${run.status !== 0 && said !== '' ? 'caught' : 'MISSED'}: ${name} (${said.slice(0, 170)})`);
  }
  process.exit(missed);
}
const D = load(DEEPFIELD);
const S = load(SIM);
const E = load(path.join(BD, 'engine.ts'));
const C = load(path.join(CY, 'cycle.ts'));
const L = load(path.join(CY, 'lift.ts'));
// GL6b: the picture spreads by k (cosmology.ts), so a check placing the galaxies itself places them as the engine does.
const Y = load(path.join(CY, 'cosmology.ts'));

let fail = 0;
const must = (ok, what) => {
  if (!ok) {
    fail += 1;
    console.error('FAIL: ' + what);
  }
};

/* ---- a real cycle's web, through the engine. */
const [w, h] = [480, 270];
const hex = (v) => E.pixelFromHex(v);
const palette = { 'light-blue': hex('#8ecae6'), white: hex('#ffffff'), daffodil: hex('#ffe135'), tangerine: hex('#f28500'), salmon: hex('#fa8072'), 'deep-red': hex('#8b0000'), ash: hex('#9a9a9a'), black: hex('#000000') };
for (const name of ['pink', 'lime', 'violet', 'cyan', 'navy', 'brown', 'teal', 'mauve', 'rose', 'mint', 'gold', 'indigo']) palette[name] = palette.ash;
const env = { w, h, pointer: null, solids: [], random: () => 0.5, ground: 0 };
const values = { minutes: 60, detail: 'high', cell: 3, parallel: 'off', spread: 'spread' };
const start = C.CYCLE_EPOCH + 24 * 3_600_000;
let tick = 0;
let at = start + 1_800_000;
S.CYCLICAL_CLOCK.now = () => at + (tick += 1) * 33;
const state = S.cyclicalEngine.init(env, values);
const pixels = new Uint32Array(w * h);
const draw = () => {
  for (let k = 0; k < 2; k += 1) {
    S.cyclicalEngine.step(state, values, env);
    S.cyclicalEngine.render(state, values, pixels, palette, env);
  }
};
const webNow = (share) => {
  at = start + Math.round(share * 3_600_000);
  draw();
  const web = D.newWeb();
  const { rails, cycle } = state;
  D.readWeb(web, 'k' + share, { n: cycle.matter.n, x: rails.matterX, y: rails.matterY, gone: rails.matterIn, colour: () => palette.white });
  return web;
};
const webs = [0.3, 0.5, 0.7].map(webNow);
const view = (z, cx, cy) => ({ s: Math.max(w / 1, h / 0.5) * z, z, cx, cy });
const far = (v, web) => {
  const px = new Uint32Array(w * h);
  D.drawDeepField(px, w, h, v, web, 0);
  return px;
};
const lit = (px) => px.reduce((n, p) => n + (p !== 0 ? 1 : 0), 0);
const places = [[0.21, 0.13], [0.5, 0.25], [0.77, 0.41], [0.02, 0.47]];

/* ---- 1. the same every visit. */
{
  const v = view(16, 0.31, 0.22);
  const one = far(v, webs[1]);
  const moved = far(view(16, 0.34, 0.22), webs[1]);
  far(view(64, 0.8, 0.4), webs[2]);
  const two = far(v, webs[1]);
  must(lit(one) > 0 && one.every((p, i) => p === two[i]), '1. the same place visited again, after others, is the same far field to the cell');
  // And the web read again a moment later (its galaxies have crept): all but a few cells where they were.
  const later = far(v, webNow(0.5));
  const kept = one.reduce((n, p, i) => n + (p !== 0 && later[i] !== 0 ? 1 : 0), 0) / Math.max(1, lit(one));
  must(kept > 0.97, `1. a moment later, the same far field (${(kept * 100).toFixed(1)}% of its cells still there)`);
  must(one.some((p, i) => p !== moved[i]), '1. another place is another field');
  must(lit(far(v, D.newWeb())) === 0, '1. with no web read, nothing');
  // The far ones' squares are worked out once and reused. After a long way round (more squares than are kept), this module's
  // picture must be the one a module that has drawn nothing else makes (a reader coming back another day).
  for (const [k, z] of [8, 16, 64, 160, 16, 64].entries()) for (let n = 0; n < 12; n += 1) far(view(z, 0.07 + n * 0.083, 0.03 + k * 0.071), webs[1]);
  const used = far(v, webs[1]);
  cache.delete(DEEPFIELD);
  const fresh = load(DEEPFIELD);
  cache.set(DEEPFIELD, D);
  const again = new Uint32Array(w * h);
  fresh.drawDeepField(again, w, h, v, webs[1], 0);
  const off = used.reduce((n, p, i) => n + (p !== again[i] ? 1 : 0), 0);
  must(off === 0, `1. after a long way round, the same far field as a first visit (${off} cells differ)`);
  far(v, webs[1]);
  must(D.DEEP_DREW.made === 0, `1. a picture of the same place works nothing out again (${D.DEEP_DREW.made} squares)`);
  far(view(16, v.cx + 2 / v.s, v.cy), webs[1]);
  must(D.DEEP_DREW.made <= 30, `1. a small drag works out only the new edge (${D.DEEP_DREW.made} squares)`);
}

/* ---- 2. how many. */
{
  const counts = {};
  for (const z of [4, 16, 64, 160]) {
    const all = [];
    for (const web of webs) {
      for (const [cx, cy] of places) {
        far(view(z, cx, cy), web);
        all.push(D.DEEP_DREW.cells);
      }
    }
    counts[z] = [Math.min(...all), Math.round(all.reduce((a, b) => a + b, 0) / all.length), Math.max(...all)];
    must(counts[z][0] >= 890 && counts[z][1] >= 1150 && counts[z][2] <= 1800, `2. at zoom ${z}: 890 to 1,800 cells, 1,150 or more on average, on screen (${counts[z].join(' / ')} least, mean, most)`);
  }
  console.log('  cells at zooms (least / mean / most):', JSON.stringify(counts));
  far(view(2, 0.3, 0.2), webs[1]);
  must(D.DEEP_DREW.cells === 0, '2. none at zoom 2 (it fades in from there)');
  far(view(2.5, 0.3, 0.2), webs[1]);
  const some = D.DEEP_DREW.cells;
  far(view(4, 0.3, 0.2), webs[1]);
  must(some > 0 && some < D.DEEP_DREW.cells, `2. fading in between 2 and 4 (${some} then ${D.DEEP_DREW.cells})`);
}

/* ---- 3. the drag: the sheets at 0.85 and 0.7. */
{
  const flat = D.newWeb();
  flat.key = 'flat';
  flat.rich.fill(0.5);
  flat.ink.fill(palette.white);
  flat.light = 1;
  const paces = D.DEEP.paces;
  const moved = (pace, by) => {
    D.DEEP.paces = [pace];
    const v = view(16, 0.4, 0.21);
    const a = far(v, flat);
    const b = far({ ...v, cx: v.cx + 100 / v.s }, flat);
    D.DEEP.paces = paces;
    let [n, found] = [0, 0];
    for (let y = 1; y < h - 1; y += 1) {
      for (let x = 101; x < w - 1; x += 1) {
        if (a[y * w + x] === 0) continue;
        n += 1;
        if ([-1, 0, 1].some((d) => b[y * w + x - by + d] !== 0)) found += 1;
      }
    }
    return { n, share: found / Math.max(1, n) };
  };
  for (const pace of [0.85, 0.7]) {
    const right = moved(pace, Math.round(100 * pace));
    const whole = moved(pace, 100);
    must(right.n > 200 && right.share > 0.95, `3. drag 100: the sheet at ${pace} moves ${Math.round(100 * pace)} (${(right.share * 100).toFixed(0)}% of ${right.n} cells found there)`);
    must(whole.share < 0.5, `3. and not 100 (${(whole.share * 100).toFixed(0)}% found at 100)`);
  }
  must(paces.length === 2 && paces[0] === 0.85 && paces[1] === 0.7, `3. two sheets, at 0.85 and 0.7 (${paces.join(', ')})`);
}

/* ---- 4. thick on threads, thin in voids. */
{
  const half = D.newWeb();
  half.key = 'half';
  for (let y = 0; y < half.down; y += 1) for (let x = 0; x < half.across; x += 1) half.rich[y * half.across + x] = x < half.across / 2 ? 1 : 0;
  half.ink.fill(palette.white);
  half.light = 1;
  let [thread, empty] = [0, 0];
  for (const z of [4, 16, 64]) {
    const v = view(z, 0.5, 0.25);
    const px = far(v, half);
    for (let y = 0; y < h; y += 1) {
      for (let x = 0; x < w; x += 1) {
        if (px[y * w + x] === 0) continue;
        const ux = v.cx + (x - w / 2) / v.s;
        const off = (ux - 0.5) * half.across;
        if (off < -1) thread += 1;
        else if (off > 1) empty += 1;
      }
    }
  }
  must(thread >= 3 * empty && empty > 0, `4. three times more on a thread than in a void, and some in a void (${thread} against ${empty})`);
  // And on the real web: its thick squares against its thin ones, each picture by itself (a picture of the thick of the web is
  // evened down, so pictures are not added together), over the pictures that show enough of both.
  const ratios = [];
  for (const web of webs) {
    for (const [cx, cy] of places) {
      const v = view(4, cx, cy);
      const px = far(v, web);
      let [rich, poor, richArea, poorArea] = [0, 0, 0, 0];
      for (let y = 0; y < h; y += 1) {
        for (let x = 0; x < w; x += 1) {
          const ux = v.cx + (x - w / 2) / v.s;
          const uy = v.cy + (y - h / 2) / v.s;
          const sq = Math.floor((uy / 0.5 - Math.floor(uy / 0.5)) * web.down) * web.across + Math.floor((ux - Math.floor(ux)) * web.across);
          const r = web.rich[sq];
          if (r > 0.8) {
            richArea += 1;
            rich += px[y * w + x] !== 0 ? 1 : 0;
          } else if (r < 0.2) {
            poorArea += 1;
            poor += px[y * w + x] !== 0 ? 1 : 0;
          }
        }
      }
      if (richArea > 4000 && poorArea > 4000) ratios.push(rich / richArea / Math.max(1e-9, poor / poorArea));
    }
  }
  ratios.sort((a, b) => a - b);
  const ratio = ratios[ratios.length >> 1];
  must(ratios.length >= 4 && ratio >= 2.5, `4. on the real web too, thick squares against thin, 2.5 to 1 (${ratio?.toFixed(1)} to 1, the middle of ${ratios.length} pictures, from ${ratios[0]?.toFixed(1)})`);
  console.log(`  thread against void: made web ${thread} to ${empty}; real web ${ratio?.toFixed(1)} to 1 (${ratios.length} pictures)`);
}

/* ---- companions: from 24, 2 to 7, small, round their galaxy. */
{
  const px = new Uint32Array(w * h);
  must(D.drawCompanions(px, w, h, 24, 240, 135, 8, 5, palette.white, 0) === 0, 'none at zoom 24 itself');
  let [least, most] = [99, 0];
  let strays = 0;
  for (let own = 0; own < 200; own += 1) {
    px.fill(0);
    D.drawCompanions(px, w, h, 40, 240, 135, 8, own, palette.white, 0);
    // Clumps: lit cells that touch.
    const seen = new Set();
    let clumps = 0;
    for (let i = 0; i < px.length; i += 1) {
      if (px[i] === 0) continue;
      const [x, y] = [i % w, Math.floor(i / w)];
      const off = Math.hypot(x - 240, (y - 135) / 0.8);
      if (off < 8 * 3 - 3 || off > 8 * 8 + 3) strays += 1;
      if (seen.has(i)) continue;
      clumps += 1;
      const queue = [i];
      let size = 0;
      seen.add(i);
      while (queue.length > 0) {
        const c = queue.pop();
        size += 1;
        for (const d of [1, -1, w, -w, w + 1, w - 1, -w + 1, -w - 1]) {
          if (px[c + d] !== 0 && !seen.has(c + d)) {
            seen.add(c + d);
            queue.push(c + d);
          }
        }
      }
      if (size > 9) strays += 1;
    }
    [least, most] = [Math.min(least, clumps), Math.max(most, clumps)];
  }
  must(least >= 1 && most <= 7 && most >= 6 && strays === 0, `2 to 7 small companions, 3 to 8 lengths off (${least} to ${most} clumps over 200 galaxies; two may touch; ${strays} cells astray)`);
  const tones = new Set();
  px.fill(0);
  D.drawCompanions(px, w, h, 40, 240, 135, 8, 3, palette.white, 0);
  for (const p of px) if (p !== 0) tones.add(p);
  must(tones.size === 2 && !tones.has(palette.white), 'faint: two tones, never the galaxy\'s full colour');
  const stand = { n: 2, dot: [7, 8], x: [240, 240], y: [135, 135], zoom: [40, 20], light: [1, 1] };
  px.fill(0);
  const both = D.drawAllCompanions(px, w, h, stand, () => 8, () => palette.white, 0);
  px.fill(0);
  const one = D.drawAllCompanions(px, w, h, stand, () => 8, () => palette.white, 0, 7);
  must(both > 0 && one === 0, `placed galaxies: by each one's own zoom, the skipped one without (${both} cells, ${one} skipping the near one)`);
  must(D.drawAllCompanions(px, w, h, { ...stand, light: [0, 0] }, () => 8, () => palette.white, 0) === 0, 'a galaxy gone by has none');
  must(stand.x[0] === 240 && stand.dot[1] === 8, 'what it is handed it does not write');
}

/* ---- 8. on the hooked-up engine: a cell only the far field or a companion lit picks nothing. */
{
  at = start + 1_800_000;
  const { rails, cycle } = state;
  // A galaxy to stand over: the first alive with others near, then whatever stands about it at zoom 40.
  const stoodAt = [];
  for (let i = 0; i < cycle.matter.n && stoodAt.length < 6; i += 137) if (rails.matterIn[i] !== 1) stoodAt.push(i);
  const marked = [];
  const real = { field: D.drawDeepField, companions: D.drawAllCompanions };
  const mark = (name) => (px, ...rest) => {
    const before = px.slice();
    const out = real[name](px, ...rest);
    for (let i = 0; i < px.length; i += 1) if (px[i] !== before[i]) marked.push({ name, i });
    return out;
  };
  D.drawDeepField = mark('field');
  D.drawAllCompanions = mark('companions');
  const tally = { field: 0, companions: 0 };
  const picked = { field: 0, companions: 0 };
  const traits = S.traitsOf(cycle);
  const standing = L.newLifted();
  for (const dot of stoodAt) {
    for (const z of [8, 32, 48]) {
      state.root.cam = { x: rails.matterX[dot] + 0.6 / z, y: rails.matterY[dot], z, lift: 0 };
      state.root.camTo = { ...state.root.cam };
      marked.length = 0;
      draw();
      // Every galaxy standing now, where it is and how big it is drawn: a cell on one may name it, no other cell may name any.
      const cam = state.root.cam;
      L.placeDots(standing, cycle, rails, { w, h, x: cam.x, y: cam.y, height: L.heightOf(cam.z, cam.lift ?? 0), seen: cam.z, k: Y.spreadAt(rails.f) }, 1200);
      const stood = [];
      for (let n = 0; n < standing.n; n += 1) {
        const half = S.smudgeRadius(standing.zoom[n], traits[standing.dot[n]]) * (1 + S.SMUDGE.longer);
        stood.push({ x: standing.x[n], y: standing.y[n], near: half + 10 });
      }
      for (let k = 0; k < marked.length; k += 1) {
        const { name, i } = marked[k];
        if (name === 'field' && k % 7 !== 0) continue;
        const [x, y] = [i % w, Math.floor(i / w)];
        if (stood.some((p) => Math.hypot(p.x - x, p.y - y) <= p.near)) continue;
        tally[name] += 1;
        if (S.hoverDot(state, x, y, env) >= 0) picked[name] += 1;
      }
    }
  }
  D.drawDeepField = real.field;
  D.drawAllCompanions = real.companions;

  // The listed dots (placeStand) draw what a placing of every dot draws: a long drag, a roll in and out, a jump elsewhere.
  const full = L.newLifted();
  const listed = L.newLifted();
  const lit = (stand) => {
    const px = new Uint32Array(w * h);
    D.drawAllCompanions(px, w, h, stand, (i, zoom) => S.smudgeRadius(zoom, traits[i]) * S.longOf(zoom), () => palette.white, 0);
    return px;
  };
  let [compared, cellsLit, unlike] = [0, 0, 0];
  let [x, y] = [rails.matterX[stoodAt[0]], rails.matterY[stoodAt[0]]];
  for (let n = 0; n < 240; n += 1) {
    if (n === 180) [x, y] = [rails.matterX[stoodAt[3]], rails.matterY[stoodAt[3]]];
    const z = n < 90 ? 40 : n < 130 ? 40 - (n - 90) * 0.6 : 16 + (n - 130) * 0.4;
    x += n < 90 ? 6 / z : 1 / z;
    const view = { w, h, x, y, height: L.heightOf(z, 0), seen: z };
    D.placeStand(listed, cycle, rails, view);
    L.placeDots(full, cycle, rails, view, D.COMPANIONS.margin);
    const [a, b] = [lit(listed), lit(full)];
    for (let i = 0; i < a.length; i += 1) {
      if (b[i] !== 0) cellsLit += 1;
      if (a[i] !== b[i]) unlike += 1;
    }
    compared += 1;
  }
  must(cellsLit > 500 && unlike === 0, `4. the listed dots draw the same companions as every dot placed (${compared} pictures, ${cellsLit} cells, ${unlike} unlike)`);
  // GL6c: and as the picture spreads (`k`, GL6b): a pan at k 3, then the spread stepping back to 1, as a scrub back in time does.
  // (Over 150 cells to compare: 201 to 468 in the cycles counted above where it is fewest. What is held is that none is unlike.)
  [compared, cellsLit, unlike] = [0, 0, 0];
  // And the list itself: the galaxies listed are every one a whole placing finds at the same margin and zoom, frame by frame.
  const direct = L.newLifted();
  let [listedAll, listMissed] = [0, 0];
  // (At claim 4's zoom 40, so the height never moves, over the crowd claim 4 jumps to: a slow drag at k 3, then k back to 1 with
  // the camera still.)
  [x, y] = [rails.matterX[stoodAt[3]], rails.matterY[stoodAt[3]]];
  for (let n = 0; n < 240; n += 1) {
    const z = 40;
    const k = n < 90 ? 3 : Math.max(1, 3 - (n - 90) / 45);
    x += n < 90 ? 0.3 / z : 0;
    const view = { w, h, x, y, height: L.heightOf(z, 0), seen: z, k };
    D.placeStand(listed, cycle, rails, view);
    L.placeDots(full, cycle, rails, view, D.COMPANIONS.margin);
    L.placeDots(direct, cycle, rails, view, D.COMPANIONS.margin, D.COMPANIONS.from);
    const have = new Set(Array.from(listed.dot.subarray(0, listed.n)));
    for (let i = 0; i < direct.n; i += 1) if (!have.has(direct.dot[i])) listMissed += 1;
    listedAll += direct.n;
    const [a, b] = [lit(listed), lit(full)];
    for (let i = 0; i < a.length; i += 1) {
      if (b[i] !== 0) cellsLit += 1;
      if (a[i] !== b[i]) unlike += 1;
    }
    compared += 1;
  }
  must(cellsLit > 150 && unlike === 0, `4. with the spread too: a pan at k 3, then k back to 1 (${compared} pictures, ${cellsLit} cells, ${unlike} unlike)`);
  must(listedAll > 1000 && listMissed === 0, `4. and with the spread no galaxy that stands is left off the list (${listedAll} stood, ${listMissed} missed)`);
  must(tally.field > 100 && tally.companions > 5, `8. the hooked-up engine draws both (${tally.field} field cells and ${tally.companions} companion cells tried, clear of every galaxy)`);
  must(picked.field === 0 && picked.companions === 0, `8. none of them picks anything (${picked.field} field, ${picked.companions} companion cells named a galaxy)`);
  console.log(`  tried ${tally.field} field and ${tally.companions} companion cells; ${picked.field + picked.companions} picked`);
}

/* ---- 9. the web read again a slice a picture: nothing of it changes until the last, then it is what a whole reading gives. */
{
  const n = 9000;
  const dots = (shift) => ({ n, x: Float32Array.from({ length: n }, (_, i) => (((i * 0.6180339887) % 1) ** 2 + shift) % 1), y: Float32Array.from({ length: n }, (_, i) => ((i * 0.3819660113) % 1) * 0.5), gone: new Uint8Array(n), colour: (i) => (i % 3 === 0 ? palette.white : palette['deep-red']) });
  const same = (a, b) => a.every((v, i) => v === b[i]);
  const whole = (key, of) => {
    const web = D.newWeb();
    D.readWeb(web, key, of);
    return web;
  };
  const web = D.newWeb();
  D.readWeb(web, 'a', dots(0));
  must(web.key === 'a', '9. the first reading is whole');
  for (const [key, shift] of [['b', 0.3], ['c', 0.55]]) {
    const [was, rich, ink] = [web.key, web.rich.slice(), web.ink.slice()];
    const next = dots(shift);
    let asked = 0;
    const counting = { ...next, colour: (i) => ((asked += 1), next.colour(i)) };
    let [calls, most, early] = [0, 0, 0];
    while (web.key === was && calls < 100) {
      const before = asked;
      D.readWeb(web, key, counting);
      calls += 1;
      most = Math.max(most, asked - before);
      if (web.key === was && !(same(web.rich, rich) && same(web.ink, ink))) early += 1;
    }
    const full = whole(key, next);
    must(calls > 3 && most <= D.READ.galaxies, `9. a slice a picture (${calls} pictures, at most ${most} galaxies in one)`);
    must(early === 0, `9. the web is as it was until the last slice (${early} pictures changed it)`);
    must(web.key === key && same(web.rich, full.rich) && same(web.ink, full.ink) && web.light === full.light, '9. then it is what a whole reading gives');
    must(!same(full.rich, rich), '9. (and that is not what it was)');
  }
}

/* ---- cost. */
{
  const t0 = process.hrtime.bigint();
  for (let k = 0; k < 200; k += 1) far(view(4 + (k % 40), 0.3, 0.2), webs[1]);
  const ms = Number(process.hrtime.bigint() - t0) / 1e6 / 200;
  console.log(`  a far field: ${ms.toFixed(3)} ms a picture`);
  must(inTime(ms < 3), `the far field is cheap (${ms.toFixed(2)} ms)`);
}

if (fail > 0) {
  console.error(`${fail} FAILED`);
  process.exit(1);
}
console.log('check-omega-deepfield: ok');
