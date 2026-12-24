// TERRAIN READABLE's bench: one world, one path, drawn frame by frame by the site's own ground code (terrainDraw) with its own weather, at
// the size of Luke's canvas (1920 x 1080 at DOT SIZE 4: 480 x 270; at 5: 384 x 216). Used by flicker.cjs (how many ground cells change though
// the same ground is under them), film.cjs (films and stills) and Temp/check-terrain-readable.cjs.
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const crypto = require('node:crypto');
const { execFileSync } = require('node:child_process');
const { makeLoader, ROOT, TERRAIN } = require('../terrain-bake2/loader.cjs');

const SF = path.join(ROOT, 'app', 'lib', 'backdrops', 'starfieldplus');
const REL = 'app/lib/backdrops/starfieldplus';
/** Main as it was when this lane began: what "before" means. */
const BEFORE = '416c2726'.slice(0, 7);
/** GROUND STYLES' looks were put into the engine by a file that was never pushed: whoever asks for them is told so; nothing else needs it. */
const HOOK = path.join(__dirname, '..', 'ground-styles', 'hook.cjs');
const hook = () => { if (!fs.existsSync(HOOK)) throw new Error('styles: Temp/ground-styles/hook.cjs was never pushed; only ground-styles/ needs it'); return require(HOOK); };
const text = (f) => fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n');

/** The files that only draw: a world's list is not made from them. */
const DRAWS = /^(globe|paper|paper-sheet|paper-shadow|ground-net|ground-great|ground-inks|ground-hour|sun-hue|ground-on|ground-switch|camera|index|raycast|palette|hue|sunair|atmosphere|nightlight|seaglass|skycover|two|rest|read|bake-thread|bake-boot|bake-thread\.worker|dither|time|heights)\.ts$/;
const LISTING = 'l.steps = listSteps(wt.world, wt.rivers);';
let loads = 0;
globalThis.KEPT_LIST = function* (from, world, steps) {
  const file = path.join(os.tmpdir(), 'new-ground-lists', `${crypto.createHash('sha1').update(from + JSON.stringify([world.key, world.kind, world.seed, world.spin, world.axis, ...(world.hollows ? ['hollows'] : [])])).digest('hex')}.bin`);
  if (fs.existsSync(file)) {
    const b = fs.readFileSync(file);
    const read = (from) => { const maps = []; for (let l = 0, at = from; at < from + b.length / 2; l += 1) { const n = (16 * 2 ** l + 1) ** 2; maps.push(Array.from({ length: 6 }, () => { const A = new Uint8Array(b.subarray(at, at + n)); at += n; return A; })); } return maps; };
    return { maps: read(0), shown: read(b.length / 2) };
  }
  const list = yield* steps();
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const part = `${file}.${process.pid}.${Math.random()}`;
  fs.writeFileSync(part, Buffer.concat([...list.maps, ...list.shown].flat().map((A) => Buffer.from(A))));
  fs.renameSync(part, file);
  return list;
};

/** What the bench needs told about a frame's samples: added to globe.ts in memory only. */
const PROBE = '\nexport const probe = () => ({ sHit, sQx, sQy, sQz, sH, sBiome, sCloud, sMu, sTv, sSteep, sShade: typeof sShade === "undefined" ? undefined : sShade, CE, M, PROBE_AT });\nconst PROBE_AT = { GW: 0, SN: 0, k: 0, lift: 0 };\n';
const PROBE_FROM = '  let drawn = 0;\n  const perSN = 1 / SN;';

/**
 * The ground's code, loaded: `rev` a commit to read terrain/ from (undefined: the files as they are), `plants` [[file, from, to], ...] put in
 * in memory (each must be found). `bare`: without paper.ts's own notes for its checks, which cost it a few tenths of a millisecond (for timing). `styles`: with GROUND STYLES' looks (Temp/ground-styles/hook.cjs).
 */
function load({ rev, plants = [], bare = false, styles = false } = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'readable-'));
  const over = {};
  // (THE NEW GROUND's list of a world takes seconds: kept between runs, under everything it is made from. In memory and in the system's temporary folder only.)
  const from = crypto.createHash('sha1');
  // (A commit's own files, which may not be here any more; and the folder beside them: WHO LIVES WHERE's law, terrain/grown/.)
  const names = new Set(['', 'grown/'].flatMap((d) => fs.readdirSync(path.join(TERRAIN, d)).filter((n) => n.endsWith('.ts')).map((n) => d + n)));
  if (rev !== undefined) for (const n of execFileSync('git', ['ls-tree', '-r', '--name-only', `${rev}:${REL}/terrain`], { cwd: ROOT, encoding: 'utf8' }).split('\n')) names.add(n);
  fs.mkdirSync(path.join(dir, 'grown'));
  for (const f of [...names].filter((n) => n.endsWith('.ts'))) {
    let t;
    try {
      t = rev === undefined ? text(path.join(TERRAIN, f)) : execFileSync('git', ['show', `${rev}:${REL}/terrain/${f}`], { cwd: ROOT, encoding: 'utf8', maxBuffer: 1e8, stdio: ['ignore', 'pipe', 'ignore'] }).replace(/\r\n/g, '\n');
    } catch {
      continue;
    }
    for (const [file, from, to] of plants) {
      if (file !== f) continue;
      if (!t.includes(from)) throw new Error(`plant not found in ${f}: ${from.slice(0, 70)}`);
      t = t.split(from).join(to);
    }
    // (PAPER LAND: which cells are an edge, for its checks: noted as they are painted, in memory only.)
    if (!bare && f === 'paper.ts' && t.includes('const MEMO_AT')) {
      // (PAPER FAST: its sheets' own painter, and the water's.)
      const swap = (from, to) => { if (!t.includes('function sheetsBlock')) return; if (t.split(from).length !== 2) throw new Error(`paper.ts: the probe: ${from.slice(0, 60)}`); t = t.replace(from, () => to); };
      swap("        pixels[i] = MEMO_AT[bed & 15] ===", "        EDGE[i] = bed % 3;\n        SHADED[i] = K.dark > 0 ? shaded : 0;\n        pixels[i] = MEMO_AT[bed & 15] ===");
      swap("(k % PARTS), mine);\n      pixels[i] = c;", "(k % PARTS), mine);\n      EDGE[i] = k % 3;\n      SHADED[i] = K.dark > 0 ? shaded : 0;\n      pixels[i] = c; //");
      swap("      pixels[i] = MEMO_AT[m] ===", "      EDGE[i] = at % 3;\n      SHADED[i] = K.dark > 0 ? ((at % PARTS) / 3) | 0 : 0;\n      pixels[i] = MEMO_AT[m] ===");
      swap("        const at = (B[ys * width + xs] * TINTS + tintOf(low)) * PARTS;", "        if (dark > 0) for (let y = ys; y <= ye; y += 1) SHADED.fill(shade, y * width + xs, y * width + xe + 1);\n        const at = (B[ys * width + xs] * TINTS + tintOf(low)) * PARTS;");
      t = t.replace(/      pixels\[i\] = c;\n(      if \(standing\) cEdge[^\n]*\n)?    \}\n  \}/g, '      EDGE[i] = at % 3;\n      SHADED[i] = dark > 0 ? ((at % PARTS) / 3) | 0 : 0;\n      pixels[i] = c;\n$1    }\n  }').replace('  INK.fill(0);\n', '  INK.fill(0);\n  EDGE.fill(0);\n  SHADED.fill(0);\n');
      // (...and set down with their sheets, where walls stand: `paperStand` moves the picture's cells, so these go with them.)
      if (t.includes('export function paperStand')) {
        const was = t;
        t = t.replace('      pixels[to * width + x] = c;\n      bottom[x] = to;', '      EDGE[to * width + x] = EDGE[i];\n      SHADED[to * width + x] = SHADED[i];\n      pixels[to * width + x] = c;\n      bottom[x] = to;')
          .replace('r < end; r += 1, k += width) pixels[k] = c;', 'r < end; r += 1, k += width) { pixels[k] = c; EDGE[k] = EDGE[i]; SHADED[k] = SHADED[i]; }')
          .replace(/( +)cWall\[k\] = STOOD;/, '$1cWall[k] = STOOD;\n      EDGE[k] = 1;\n      SHADED[k] = 0;');
        if (t.split('EDGE[').length < was.split('EDGE[').length + 5) throw new Error('paper.ts: the walls\' probe');
      }
      // (PAPER FAST: each wall as it is drawn: the cell its edge lies on, its ink, its rows.)
      if (t.includes('export function paperStand')) {
        const own = '  const low = beds < end ? shade(ink, 0.86) : ink;\n';
        const at = t.includes(own) ? [own] : t.match(/\n    const ink = wInk\[n\] === 0 \?[^\n]*\n/);
        if (at === null) throw new Error('paper.ts: the walls\' inks');
        t = t.replace(at[0], () => `${at[0]}    DRAWN_WALLS.push(i, ink, to, end);\n`).replace('  WALLS = 0;\n', '  WALLS = 0;\n  DRAWN_WALLS.length = 0;\n') + '\nconst DRAWN_WALLS: number[] = [];\nexport const drawnWalls = (): number[] => DRAWN_WALLS;\n';
      }
      t += '\nconst EDGE = new Uint8Array(1 << 18);\nconst SHADED = new Uint8Array(1 << 18);\nexport const edgeCells = () => EDGE;\nexport const shadeCells = () => SHADED;\n/** The heights of the edges between two heights, for a step whose logarithm is l. */\nexport const cutsAt = (l: number, from: number, to: number) => { const w = Math.floor(l); const thin = POWER[w + 20]; const t = split(l - w); const out: number[] = []; for (let n = 0; n * 2 * thin < to; n += 1) { for (const h of t > 0 ? [n * 2 * thin, n * 2 * thin + t * thin] : [n * 2 * thin]) if (h >= from && h < to) out.push(+h.toFixed(6)); } return out; };\n';
    }
    if (f === 'globe.ts') {
      if (styles) t = hook().hooked(t);
      if (!t.includes(PROBE_FROM)) throw new Error('globe.ts: nowhere for the probe');
      t = t.replace(PROBE_FROM, `  if (!warming) Object.assign(PROBE_AT, { GW, SN, k: camK, lift: rayLift, cx, cy, r });\n${PROBE_FROM}`) + PROBE;
      // (The site draws small pictures out of sight on a world's first frames, to warm its code up; they would be in the samples when the probe reads them.)
      if (!t.includes('let warmed = 0;')) throw new Error('globe.ts: the warm-up');
      t = t.replace('let warmed = 0;', 'let warmed = 1e9;');
    }
    if (!DRAWS.test(f)) from.update(f + t);
    if (f === 'ground-kinds.ts' && t.includes(LISTING)) t = t.replace(LISTING, 'l.steps = (globalThis as any).KEPT_LIST((globalThis as any).LIST_FROM_@, wt.world, () => listSteps(wt.world, wt.rivers));'.replace('@', String(++loads)));
    const at = path.join(dir, f);
    fs.writeFileSync(at, t);
    over[path.join(TERRAIN, f)] = at;
  }
  if (styles) for (const [f, t] of hook().files()) {
    fs.writeFileSync(path.join(dir, f), t);
    over[path.join(TERRAIN, f)] = path.join(dir, f);
  }
  globalThis[`LIST_FROM_${loads}`] = from.digest('hex');
  const get = makeLoader(over);
  const G = get(path.join(TERRAIN, 'globe.ts'));
  const L = {
    PAPERS: fs.existsSync(path.join(dir, 'paper.ts')) ? get(path.join(TERRAIN, 'paper.ts')) : null,
    SHADOW: fs.existsSync(path.join(dir, 'paper-shadow.ts')) ? get(path.join(TERRAIN, 'paper-shadow.ts')) : null,
    PAPER: fs.existsSync(path.join(dir, 'paper.ts')) ? get(path.join(TERRAIN, 'paper.ts')).PAPER : { on: false },
    GROUND: over[path.join(TERRAIN, 'ground-on.ts')] !== undefined ? get(path.join(TERRAIN, 'ground-on.ts')).GROUND : { on: false },
    NET: over[path.join(TERRAIN, 'ground-net.ts')] !== undefined ? get(path.join(TERRAIN, 'ground-net.ts')) : null,
    T: get(path.join(TERRAIN, 'index.ts')), G, TL: get(path.join(TERRAIN, 'tiles.ts')), FIN: get(path.join(TERRAIN, 'finish.ts')),
    Bo: get(path.join(SF, 'bodies.ts')), U: get(path.join(SF, 'universe.ts')), C: get(path.join(SF, 'climate.ts')),
    LIFE: get(path.join(TERRAIN, 'grown', 'life.ts')), WATER: get(path.join(TERRAIN, 'grown', 'water.ts')), R: get(path.join(TERRAIN, 'rivers.ts')), BAKE: get(path.join(TERRAIN, 'bake-thread.ts')),
    E: get(path.join(ROOT, 'app', 'lib', 'backdrops', 'engine.ts')), themes: get(path.join(ROOT, 'app', 'lib', 'ui', 'themes.ts')),
    G_BIOME: get(path.join(TERRAIN, 'biome.ts')).BIOME, dyes: get(path.join(SF, 'draw-marks.ts')),
    style: styles ? get(path.join(TERRAIN, 'ground-style.ts')) : null,
    looks: styles ? get(path.join(TERRAIN, 'ground-looks.ts')).LOOKS : null,
  };
  // (The light of two suns; not in the ground as it was before them.)
  if (over[path.join(TERRAIN, 'two.ts')] !== undefined) L.Two = get(path.join(TERRAIN, 'two.ts'));
  // (What air does to a sun, the same.)
  if (over[path.join(TERRAIN, 'sunair.ts')] !== undefined) L.Air = get(path.join(TERRAIN, 'sunair.ts'));
  // (The light that is left, the same.)
  if (over[path.join(TERRAIN, 'nightlight.ts')] !== undefined) L.Night = get(path.join(TERRAIN, 'nightlight.ts'));
  // (THE NEW GROUND, piece E: the hour, and what a sun's heat does to all one sees.)
  if (over[path.join(TERRAIN, 'ground-hour.ts')] !== undefined) { L.HOUR = get(path.join(TERRAIN, 'ground-hour.ts')); L.HUE_SUN = get(path.join(TERRAIN, 'sun-hue.ts')); L.INKS = get(path.join(TERRAIN, 'ground-inks.ts')); }
  // (The sea at dusk, the same.)
  if (over[path.join(TERRAIN, 'seaglass.ts')] !== undefined) L.Glass = get(path.join(TERRAIN, 'seaglass.ts'));
  fs.rmSync(dir, { recursive: true, force: true });
  // (The readable ground is switched off for visitors since 2026-12-23: this bench is of it.)
  if (L.FIN.READ !== undefined) L.FIN.READ.on = true;
  // (And of the evening sky that goes with it, which waits for Luke: EVENING in sunair.ts.)
  if (L.Air?.EVENING !== undefined) L.Air.EVENING.on = true;
  L.TL.bakeHand.start = null;
  L.systems = L.U.makeUniverse();
  return L;
}
/** Only the dyes a background is handed (engine.ts DYES), white among them (`white: false`: as the live site has it, the known fault). */
function paletteOf(L, white = true) {
  const p = {};
  for (const [name, hex] of Object.entries(L.themes.DYES)) {
    const n = name.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`);
    if (L.E.DYES.includes(n) && (white || (n !== 'white' && n !== 'black'))) p[n] = L.E.pixelFromHex(hex);
  }
  return p;
}

/** The nth world of a kind with its system and planet, round its own sun, as the sky makes it. */
function worldOf(L, kind, nth = 0) {
  let left = nth;
  const all = L.Bo.makeBodies(L.systems);
  for (let k = 0; k < all.length; k += 1) {
    for (const b of all[k].bodies) {
      if (b.kind === 'gas' || b.kind === 'anomaly' || b.moon !== -1 || b.planet < 0) continue;
      const w = L.T.makeWorld(b, all[k].suns[0]);
      if (w.kind !== kind || left-- > 0) continue;
      return { w, body: b, system: k, planet: b.planet, sun: all[k].suns[0] };
    }
  }
  throw new Error(`no ${kind} world ${nth}`);
}

const fine = (v) => { const l = Math.hypot(...v); return v.map((x) => x / l); };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

/** A place to fly over: where land and water meet in front of high ground, by the world's own heights (the best of 3000 points). */
function placeOf(L, w) {
  const pts = L.T.fibonacci(3000);
  let best = null;
  let top = -Infinity;
  for (let n = 0; n < 3000; n += 1) {
    const g = [pts[n * 3], pts[n * 3 + 1], pts[n * 3 + 2]];
    if (Math.abs(g[1]) > 0.75) continue;
    const h = L.T.sample(w, ...g, 0.01, false);
    if (h < 0.02 || h > 0.3) continue;
    const east = fine(cross([0, 1, 0], g));
    const north = cross(g, east);
    for (let a = 0; a < 8; a += 1) {
      const t = east.map((v, i) => v * Math.cos((a * Math.PI) / 4) + north[i] * Math.sin((a * Math.PI) / 4));
      let sea = 0;
      let high = 0;
      for (let s = 1; s <= 8; s += 1) {
        const p = fine(g.map((v, i) => v + t[i] * s * 0.02));
        const q = L.T.sample(w, ...p, 0.01, false);
        if (q < 0) sea += 1;
        if (q > high) high = q;
      }
      const mark = Math.min(high, 0.9) + (w.hasSea ? Math.min(sea, 2) * 0.12 : 0) - (sea > 4 ? 1 : 0);
      if (mark > top) { top = mark; best = { g, t }; }
    }
  }
  return best;
}

/**
 * A flight over a world: `path` 'down' (from orbit to the ground), 'drag' (slowly, low over the land), 'still' (nothing moves but the clouds
 * and the sun), 'orbit' (from out in space, the world turning). `each(frame)` is handed every picture.
 */
function fly(L, { kind = 'ice', nth = 0, path: way = 'drag', frames = 60, W = 480, H = 270, away = 1.012, skip = 0, white = true, clouds = true, sunHigh = 0.62, air = true, pace = 1, step = 0, every = 1, speed = 1, upto = Infinity, over = null, noon = false, sky = null, turn = null, lights = false, airs = null, suns = null, user = 0, sunInk = null, turned = null }, each) {
  const { w: made, system, planet, body } = worldOf(L, kind, nth);
  // (`turn`: the world as an EDIT of its SPIN or AXIS leaves it, from this picture on: [picture, { spin, axis }].)
  let w = made;
  let shown = -1;
  const palette = paletteOf(L, white);
  const place = over ?? placeOf(L, w);
  const focal = Math.max(W, H) * 0.55;
  const fov = Math.atan(H / 2 / focal);
  const top = 2.35;
  const cam = L.T.makeCamera(...place.g, ...place.t, way === 'down' || way === 'trip' ? top : away, 0.003);
  cam.idle = -1e9;
  // (`user`: the view tilted up by so much, as a hand on it does.)
  cam.user = cam.userAim = user;
  const right = cross(place.t, place.g);
  // The sun to the left and a little behind, `sunHigh` its sine over the place: slopes read by it.
  const flat = Math.sqrt(1 - sunHigh * sunHigh);
  const sun = fine(place.g.map((v, i) => v * sunHigh + (-right[i] * 0.8 - place.t[i] * 0.6) * flat));
  // (`noon`: the sun goes along with the view, so a long flight never comes into night; for timing.)
  const keepSun = () => { const c = L.T.cameraBasis(cam, basis); const g = fine([c.px, c.py, c.pz]); const e = fine(cross([0, 1, 0], g)); const n = cross(g, e); for (let i = 0; i < 3; i += 1) sun[i] = g[i] * sunHigh + (e[i] * 0.8 + n[i] * 0.6) * flat; };
  const ts = Object.assign(L.T.makeTerrainState(), { riversAtOnce: true });
  let clock = 1000;
  const weather = L.C.makeWeather();
  const px = new Uint32Array(W * H);
  const basis = { px: 0, py: 0, pz: 0, rx: 0, ry: 0, rz: 0, dx: 0, dy: 0, dz: 0, fx: 0, fy: 0, fz: 0 };
  const pick = (list, at) => palette[list[Math.min(list.length - 1, Math.floor(at * list.length))]] ?? 0xffffffff;
  const tone = L.systems[system].planets[planet].tone;
  const heat = L.systems[system].heat;
  const cloudy = clouds && w.thick > 0;
  const view = () => {
    let grid = null;
    if (cloudy) {
      L.C.stepWeather(weather, L.systems, system, planet, clock, 4000);
      grid = weather.grids.get(system * 16 + planet) ?? null;
    }
    // (`sky`: the weather as the check wants it at this picture.)
    if (sky !== null && grid !== null) grid = sky(grid, shown);
    L.T.cameraBasis(cam, basis);
    // (`suns`: where its first sun stands at this picture and its second (terrain/two.ts), by the place, the way ahead and the way right; the picture so far, for a disc in it.)
    const both = suns === null ? null : suns(shown, { g: place.g, t: place.t, right, px, W, H, basis, fov });
    if (both !== null) [sun[0], sun[1], sun[2]] = both.first;
    return {
      ...(both?.second === undefined ? {} : { second: both.second }), ...(both?.sun === undefined ? {} : { sunDisc: both.sun }), ...(both?.nights === undefined ? {} : { nightLights: both.nights }),
      cx: W / 2, cy: H / 2, r: H / 2, away: Infinity, lx: sun[0], ly: sun[1], lz: sun[2], spin: 0, tilt: 0, frame: turned === null ? [1, 0, 0, 0, 1, 0, 0, 0, 1] : turned(shown), colour: pick(L.dyes.PLANET_DYES, tone % 1), sun: sunInk ?? pick(L.dyes.SUN_HEAT, heat),
      airHeight: air ? body.air : 0, palette, clock, ...(airs === null ? {} : { airClock: airs(shown) }), manmade: lights, fovHalf: fov, camera: { ...basis }, bakeMs: 1e6, now: () => 0, crispStep: step,
      weather: grid === null ? null : { cloud: grid.cloud, storm: grid.storm, rows: L.C.LAT, cols: L.C.LON, sunAt: grid.sunAt },
    };
  };
  for (let n = 0; n < 60; n += 1) L.T.cameraStep(cam, 1 / 60, fov);
  // (Everything baked before the first picture; what the way itself asks for comes in as it goes.)
  for (let n = 0; n < 40; n += 1) {
    clock += 0.5;
    const s = L.T.terrainDraw(ts, w, px, W, H, view());
    if (s.wanted === 0 && n > 17) break; // (The clouds’ own map is made over the first sixteen.)
  }
  clock = 1030; // (However many pictures the baking took: the same weather every time.)
  for (let n = 0; n < frames + skip; n += 1) {
    if (n - skip >= upto) break;
    clock += (1 / 60) * speed;
    if (way === 'down') {
      const f = Math.min(1, n / (frames + skip - 1));
      cam.lhAim = Math.log(top - 1) + (Math.log(away - 1) - Math.log(top - 1)) * f;
    } else if (way === 'trip') {
      // (Down from orbit, a slow slide low over the land, and up again: PAPER LAND's film.)
      const f = n / (frames + skip - 1);
      const ease = (x) => { const k = Math.min(1, Math.max(0, x)); return k * k * (3 - 2 * k); };
      const down = ease(f / 0.42) - ease((f - 0.6) / 0.4);
      cam.lhAim = Math.log(top - 1) + (Math.log(away - 1) - Math.log(top - 1)) * down;
      if (f > 0.36 && f < 0.66) L.T.cameraPan(cam, 0, 0.0022 * pace);
    } else if (way === 'drag') L.T.cameraPan(cam, 0, 0.0022 * pace);
    L.T.cameraStep(cam, 1 / 60, fov);
    cam.idle = -1e9;
    if (noon) keepSun();
    if (n < skip) { if (n % 10 !== 0 && n < skip - 30) continue; }
    if (n >= skip && (n - skip) % every !== 0) continue;
    px.fill(0);
    shown = n - skip;
    if (turn !== null && shown === turn[0]) w = { ...made, ...turn[1] };
    const stats = L.T.terrainDraw(ts, w, px, W, H, view());
    if (n >= skip) each({ n: n - skip, px, W, H, stats, w, ts, probe: L.G.probe(), clock });
  }
  return w;
}

module.exports = { load, fly, worldOf, paletteOf, placeOf, ROOT, TERRAIN, BEFORE, text };
