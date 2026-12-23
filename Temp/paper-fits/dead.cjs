// GREEN MEANS ALIVE: worlds without life are dealt no green and no blue; what they get instead goes by what they are. BEFORE beside NEW: one system's sky, and its worlds as balls.
//   node Temp/paper-fits/dead.cjs --count | [--system k] --out dir
const fs = require('node:fs'); const path = require('node:path'); const Module = require('node:module'); const ts = require('typescript'); const sharp = require('sharp');
const args = process.argv.slice(2); const opt = (n, d) => { const i = args.indexOf('--' + n); return i < 0 ? d : args[i + 1]; }; const OUT = path.resolve(opt('out', 'Temp/paper-fits/out'));
const { load, fly, paletteOf } = require('../terrain-readable/lib.cjs'); const { rgb } = require('../terrain-readable/film.cjs');
const DEAD = new Set(['metal', 'airless', 'volcanic']);
const L = load({ bare: true }); L.FIN.READ.on = true; L.PAPER.on = false; const DYES = L.dyes.PLANET_DYES; const { makeLoader, TERRAIN } = require('../terrain-bake2/loader.cjs'); const { hueAge } = makeLoader()(path.join(TERRAIN, 'hue.ts'));
/**
 * THE LAW. Only a world with no life, whose own dye is green or blue, turns; every other keeps the colour he knows. It turns by its matter:
 *   metal: bare iron, ash. Volcanic: sulphur, yellow while it is young and hot, orange later (Io). Airless rock: grey while it is young, and redder the longer its sun has burnt it (as real old rock does).
 */
function newDye(kind, dye, age) {
  if (!DEAD.has(kind) || (dye !== 'mint' && dye !== 'light-blue')) return dye;
  if (kind === 'metal') return 'ash'; if (kind === 'volcanic') return age < 0.5 ? 'daffodil' : 'tangerine'; return age < 0.35 ? 'ash' : age < 0.6 ? 'salmon' : 'coral';
}
const all = L.Bo.makeBodies(L.systems); const nth = {}, worlds = [];
for (let k = 0; k < all.length; k += 1) for (const b of all[k].bodies) { if (b.kind === 'gas' || b.kind === 'anomaly' || b.moon !== -1 || b.planet < 0) continue; const w = L.T.makeWorld(b, all[k].suns[0]); const n = (nth[w.kind] = (nth[w.kind] ?? -1) + 1); const dye = DYES[Math.floor(L.systems[k].planets[b.planet].tone * DYES.length) % DYES.length]; const age = hueAge(w); worlds.push({ k, p: b.planet, kind: w.kind, nth: n, dye, to: newDye(w.kind, dye, age), age }); }
const by = {}; for (const w of worlds) { const r = (by[w.kind] ??= { worlds: 0, green: 0, blue: 0, turned: 0 }); r.worlds += 1; if (w.dye === 'mint') r.green += 1; if (w.dye === 'light-blue') r.blue += 1; if (w.dye !== w.to) r.turned += 1; } console.table(by);
const marks = new Map(); for (const w of worlds) { const m = marks.get(w.k) ?? { kinds: new Set(), turned: 0, n: 0 }; m.kinds.add(w.kind); m.n += 1; if (w.dye !== w.to) m.turned += 1; marks.set(w.k, m); }
const live = (s) => ['temperate', 'ocean', 'eye', 'ice', 'desert'].filter((x) => s.has(x)).length; const best = [...marks].sort((a, b) => (b[1].turned * 3 + [...DEAD].filter((d) => b[1].kinds.has(d)).length * 2 + live(b[1].kinds) + (b[1].kinds.has('temperate') || b[1].kinds.has('ocean') ? 3 : 0)) - (a[1].turned * 3 + [...DEAD].filter((d) => a[1].kinds.has(d)).length * 2 + live(a[1].kinds) + (a[1].kinds.has('temperate') || a[1].kinds.has('ocean') ? 3 : 0)));
for (const [k, m] of best.slice(0, 8)) console.log('system', k, 'turned', m.turned, worlds.filter((w) => w.k === k).map((w) => `${w.kind}:${w.nth} ${w.dye}${w.dye !== w.to ? ' to ' + w.to : ''} (${w.age.toFixed(2)})`).join(', '));
if (args.includes('--count')) process.exit(0);

const S0 = Number(opt('system', best[0][0]));
/* ---- the sky of that system, as the site draws it */
const APP = path.join(__dirname, '..', '..', 'app', 'lib', 'backdrops', 'starfieldplus'); const cache = new Map();
const get = (file) => {
  if (cache.has(file)) return cache.get(file).exports; let src = fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
  if (file.endsWith('draw-open.ts')) { const a = '    const own = planetColour(planet.tone, k);'; if (!src.includes(a)) throw new Error('draw-open'); src = src.replace(a, "    const turned = (globalThis as any).TURNED?.get(k * 64 + p);\n    if (turned !== undefined) return turned;\n    const own = planetColour(planet.tone, k);"); }
  const js = ts.transpileModule(src, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020, esModuleInterop: true } }).outputText; const mod = { exports: {} }; cache.set(file, mod); const near = Module.createRequire(file);
  const req = (spec) => { if (!spec.startsWith('.')) return near(spec); const target = path.resolve(path.dirname(file), spec); for (const f of [`${target}.ts`, `${target}.tsx`, path.join(target, 'index.ts'), target]) if (fs.existsSync(f) && fs.statSync(f).isFile()) return f.endsWith('.json') ? near(f) : get(f); throw new Error(`cannot resolve ${spec} from ${file}`); };
  new Function('module', 'exports', 'require', js)(mod, mod.exports, req); return mod.exports;
};
const at = (f) => get(path.join(APP, f)); const ST = at('sim.ts'), D = at('def.ts'), KN = at('../knobs.ts'), E = at('../engine.ts'), U = at('universe.ts');
const W = 480, H = 200; at('../seeing/layers.ts').SEEING.layer = 'natural'; /* (OMEGA opens in TRUE.) */ const V = KN.parseValues(D.STARFIELD_PLUS_DEF, { colours: 'sky' }); const tokens = fs.readFileSync(path.join(APP, '..', '..', '..', 'theme', 'tokens.css'), 'utf8'); const palette = {}; for (const name of E.DYES) { const m = new RegExp(`--dye-${name}:\\s*(#[0-9a-fA-F]{6})`).exec(tokens); const px = m ? E.pixelFromHex(m[1]) : null; if (px !== null) palette[name] = px; }
const env = { w: W, h: H, pointer: null, solids: [], random: () => 0.5 };
function sky(turned) {
  globalThis.TURNED = turned; const state = ST.newStars(W, H, { atlas: null, features: { omega: true, terrain: true, skySound: false } }); const px = new Uint32Array(W * H); ST.goTo(state, S0, V, -1);
  for (let i = 0; i < 6000 && (i < 1 || state.visit.arrive < 1); i += 1) ST.starfieldplusEngine.step(state, V, env, 1 / 60); Object.assign(state.visit, { zoom: 0.6, shown: 0.6, swing: 0 });
  for (let i = 0; i < 120; i += 1) { ST.starfieldplusEngine.step(state, V, env, 1 / 60); ST.starfieldplusEngine.render(state, V, px, palette, env); }
  const cells = state.systems[S0].planets.map((_, p) => { const q = ST.planetPlace(state, S0, p, { x: 0, y: 0, z: 0 }); const c = U.project(state.camera, q.x, q.y, q.z, W, H, { sx: 0, sy: 0, depth: 0 }); return [Math.round(c.sx), Math.round(c.sy)]; }); return { px, cells };
}
(async () => {
  fs.mkdirSync(OUT, { recursive: true }); const here = worlds.filter((w) => w.k === S0); const turned = new Map(worlds.filter((w) => w.dye !== w.to).map((w) => [w.k * 64 + w.p, w.to]));
  // (One of each: from this system where it has one, else the first of its kind that turns, so that the law is seen on all three.)
  const picks = ['metal', 'airless', 'volcanic', 'living'].map((kind) => { const is = (w) => (kind === 'living' ? w.kind === 'temperate' || w.kind === 'ocean' : w.kind === kind); return here.find((w) => is(w) && (w.dye !== w.to || kind === 'living')) ?? here.find(is) ?? worlds.find((w) => is(w) && (kind === 'living' || w.dye !== w.to)) ?? worlds.find(is); });
  const ball = (w, dye) => { const pal = paletteOf(L); let px = null; const T = { ...L.T, terrainDraw: (s, wo, p, a, b, v) => L.T.terrainDraw(s, wo, p, a, b, { ...v, colour: pal[dye] ?? v.colour }) }; fly({ ...L, T }, { kind: w.kind, nth: w.nth, away: 2.4, path: 'still', frames: 1, clouds: false, sunHigh: 0.62 }, (f) => { px = f.px.slice(); }); for (let i = 0; i < px.length; i += 1) if (px[i] === 0) px[i] = 0xff000000; return px; };
  const parts = []; const put = async (px, w, h, scale, crop, x, y) => { let s = sharp(rgb(px, w, h, scale), { raw: { width: w * scale, height: h * scale, channels: 3 } }); if (crop) s = s.extract(crop); parts.push({ input: await s.png().toBuffer(), left: x, top: y }); };
  const label = (text, x, y, size = 34, w = 940) => parts.push({ input: Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="60"><text x="0" y="40" font-family="DejaVu Sans, Arial" font-weight="bold" font-size="${size}" fill="#fff">${text}</text></svg>`), left: x, top: y });
  // (A world without life is, from afar, the mean of its own lit face, at one lightness: the dot and the ball say the same.)
  const dotOf = (w) => { const px = ball(w, w.to); const m = [0, 0, 0]; let c = 0; for (const p of px) { const r = p & 255, g = (p >>> 8) & 255, b = (p >>> 16) & 255; if (r + g + b < 260) continue; m[0] += r; m[1] += g; m[2] += b; c += 1; } const top = Math.max(...m) / Math.max(1, c); return (255 << 24 | m.map((z) => Math.min(255, Math.round((z / Math.max(1, c)) * (232 / Math.max(1, top))))).reduce((a, z, i) => a | (z << (8 * i)), 0)) >>> 0; };
  const inks = new Map(here.filter((w) => DEAD.has(w.kind)).map((w) => [w.k * 64 + w.p, dotOf(w)])); void turned;
  const skies = [sky(new Map()), sky(inks)];
  // (And the sky's own dots, as numbers: what one cell of it says.)
  for (const w of here) for (let side = 0; side < 2; side += 1) { const [x, y] = skies[side].cells[w.p]; const c = skies[side].px[y * W + x]; console.log('dot', side === 0 ? 'before' : 'new', w.kind, c & 255, (c >>> 8) & 255, (c >>> 16) & 255); }
  for (let side = 0; side < 2; side += 1) {
    const X = side * 970 + 5; label(side === 0 ? 'BEFORE' : 'NEW', X, 0); const { px, cells } = skies[side]; await put(px, W, H, 2, null, X, 62);
    // (The worlds of that sky one by one, six times as large: a dot is what he sees from afar.)
    for (const [n, w] of here.slice(0, 6).entries()) { const [cx, cy] = cells[w.p]; const r = 3, c = new Uint32Array((r * 2) ** 2).fill(0xff000000); for (let b = 0; b < r * 2; b += 1) for (let a = 0; a < r * 2; a += 1) { const x = cx - r + a, y = cy - r + b; if (x >= 0 && y >= 0 && x < W && y < H) c[b * r * 2 + a] = px[y * W + x]; } await put(c, r * 2, r * 2, 24, null, X + n * 160, 480); label(w.kind.toUpperCase(), X + n * 160, 624, 19, 156); }
    for (const [n, w] of picks.entries()) { const col = X + (n % 2) * 482, top = 700 + ((n / 2) | 0) * 500; await put(ball(w, side === 0 ? w.dye : w.to), 480, 270, 2, { left: 240, top: 0, width: 480, height: 440 }, col, top + 52); label(`${w.kind === 'temperate' || w.kind === 'ocean' ? 'A LIVING WORLD' : w.kind.toUpperCase()}${w.k === S0 ? '' : ' (another star)'}`, col, top, 26, 470); }
  }
  await sharp({ create: { width: 1940, height: 1710, channels: 3, background: '#000' } }).composite(parts).png().toFile(path.join(OUT, 'green-means-alive.png'));
  console.log('sheet: system', S0, picks.map((w) => `${w.kind} ${w.dye} to ${w.to} (star ${w.k})`).join(', '));
})().catch((e) => { console.error(e); process.exit(1); });
