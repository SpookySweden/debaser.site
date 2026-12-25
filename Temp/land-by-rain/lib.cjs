// LAND GROWN BY RAIN: what its check, its pictures and its stopwatches share: the site's own terrain code loaded in Node, its worlds, and reading the grown land.
const path = require('node:path');
const fs = require('node:fs');
const crypto = require('node:crypto');
const ts = require('typescript');

const ROOT = path.join(__dirname, '..', '..');
const SF = path.join(ROOT, 'app', 'lib', 'backdrops', 'starfieldplus');
const TERRAIN = path.join(SF, 'terrain');
const GROWN = path.join(TERRAIN, 'grown');

/** A loader of the site's TypeScript. `plants`: [file under terrain/, find, put] each found exactly once: a fault planted in memory. `math`: another machine's Math. */
function load({ plants = [], math = Math } = {}) {
  const cache = new Map();
  const left = plants.map(([file, find, put]) => ({ file: path.join(TERRAIN, file), find, put }));
  const of = (file) => {
    if (cache.has(file)) return cache.get(file).exports;
    let text = fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
    for (const p of left) if (p.file === file) { if (text.split(p.find).length !== 2) throw new Error(`plant: found ${text.split(p.find).length - 1} times in ${path.basename(file)}: ${p.find}`); text = text.replace(p.find, () => p.put); p.done = true; }
    const js = ts.transpileModule(text, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
    const mod = { exports: {} };
    cache.set(file, mod);
    const need = (spec) => { if (!spec.startsWith('.')) return require(spec); const base = path.resolve(path.dirname(file), spec); for (const f of [`${base}.ts`, path.join(base, 'index.ts')]) if (fs.existsSync(f)) return of(f); throw new Error(`no ${spec} from ${file}`); };
    new Function('module', 'exports', 'require', 'Math', `${js}\n//# sourceURL=${file}`)(mod, mod.exports, need, math);
    return mod.exports;
  };
  const L = { of, T: { ...of(path.join(TERRAIN, 'planet.ts')), ...of(path.join(TERRAIN, 'tiles.ts')), ...of(path.join(TERRAIN, 'biome.ts')) } };
  for (const n of ['switch', 'ball', 'grid', 'way', 'rain', 'rough', 'coarse', 'beds', 'doors', 'lines', 'pieces', 'ask', 'helper', 'live']) { const f = path.join(GROWN, `${n}.ts`); if (fs.existsSync(f)) L[n] = of(f); }
  // (SEAS=1: with THE SEAS THAT SHRINK on, for the same claims over that land.)
  { const f = path.join(GROWN, 'seas.ts'); if (process.env.SEAS === '1' && fs.existsSync(f)) of(f).GROWN.seas = true; }
  for (const p of left) of(p.file);
  for (const p of left) if (!p.done) throw new Error(`plant: ${p.file} was never loaded`);
  return L;
}

/** The site's own worlds of a kind, in its own order; `nth` one of them. */
let bodies = null;
function worldOf(L, kind, nth) {
  const list = (bodies ??= load().of(path.join(SF, 'bodies.ts')).makeBodies(load().of(path.join(SF, 'universe.ts')).makeUniverse()));
  let left = nth;
  for (const s of list) for (const b of s.bodies) {
    if (b.kind === 'gas' || b.kind === 'anomaly' || b.moon !== -1 || b.planet < 0) continue;
    if (L.T.worldBasics(b, s.suns[0]).kind === kind && left-- === 0) return L.T.makeWorld(b, s.suns[0]);
  }
  throw new Error(`no ${kind} ${nth}`);
}
/** A piece, grown if it is not there; the piece at a place. */
const grow = (L, land, name) => L.pieces.whole(L.pieces.pieceSteps(land, name));
const growAt = (L, land, l, q) => grow(L, land, L.ball.pieceAt(l, q[0], q[1], q[2]));
const point = (L, f, a, b) => { const P = new Float64Array(3); L.T.facePoint(f, a, b, P); return [...P]; };
/** Where a place lies in a kept piece (samples). */
const within = (L, name, q) => { const p = L.ball.whereIs(name); L.ball.onFace(p.f, q[0], q[1], q[2]); return [((L.ball.ON[0] - p.a0) / p.side) * L.ball.CORE + L.ball.EDGE, ((L.ball.ON[1] - p.b0) / p.side) * L.ball.CORE + L.ball.EDGE]; };
/** The place of a sample of a kept piece. */
const placeOf = (L, name, x, y) => { const p = L.ball.whereIs(name); return point(L, p.f, p.a0 + ((x - L.ball.EDGE) / L.ball.CORE) * p.side, p.b0 + ((y - L.ball.EDGE) / L.ball.CORE) * p.side); };
/** The grown height at a place at one fineness, its pieces grown as needed. */
function heightAt(L, land, l, q) {
  if (l === 0) { L.ball.netAt(q[0], q[1], q[2]); return L.ball.onNet(land.world.h); }
  const n = L.ball.whoAt(l, q[0], q[1], q[2]);
  const list = Array.from({ length: n }, (_, k) => [L.ball.WHO.name[k], L.ball.WHO.x[k], L.ball.WHO.y[k], L.ball.WHO.k[k]]);
  let s = 0; for (const [name, x, y, k] of list) s += k * L.grid.read(grow(L, land, name).h, L.ball.KEEPS, x, y);
  return s;
}
/** A place so far off another (radians, along its own right and up). */
const near = (q, u, v) => { const l = Math.hypot(q[2], q[0]); const e = [q[2] / l, 0, -q[0] / l], n = [q[1] * e[2], q[2] * e[0] - q[0] * e[2], -q[1] * e[0]]; const p = q.map((c, i) => c + u * e[i] + v * n[i]); const m = Math.hypot(...p); return p.map((c) => c / m); };
const print = (...arrays) => { const h = crypto.createHash('sha1'); for (const a of arrays) h.update(Buffer.from(a.buffer, a.byteOffset, a.byteLength)); return h.digest('hex').slice(0, 12); };
const printPiece = (p) => print(p.h, p.area, p.up, p.rec, p.line, p.great, p.heat, p.wet);
const printWorld = (w) => print(w.h, w.area, w.rec, w.up, w.wet, w.heat);
/** Good places to come down to: a river of some size below higher ground, by the coarse land's own numbers; the best `many`, well apart. */
function spots(L, land, many = 1) {
  const { h, area, at } = land.world; const list = [];
  for (let c = 0; c < h.length; c += 1) {
    const q = [at[c * 3], at[c * 3 + 1], at[c * 3 + 2]];
    if (h[c] < 0.03 || h[c] > 0.35 || Math.abs(q[1]) > 0.65 || area[c] < 2e-4) continue;
    let high = 0; for (let k = 0; k < 8; k += 1) { const a = k * 0.785398; const e = [q[2], 0, -q[0]], n = [q[1] * e[2], q[2] * e[0] - q[0] * e[2], -q[1] * e[0]]; high = Math.max(high, heightAt(L, land, 0, q.map((v, i) => v + 0.07 * (Math.cos(a) * e[i] + Math.sin(a) * n[i])))); }
    list.push([Math.log(area[c] / 4e-4) * 0.25 + Math.min(0.6, high - h[c]) * 4, q]);
  }
  list.sort((a, b) => b[0] - a[0]);
  const out = [];
  for (const [, q] of list) { if (out.every((o) => o[0] * q[0] + o[1] * q[1] + o[2] * q[2] < 0.8)) out.push(q); if (out.length === many) break; }
  return out;
}
module.exports = { ROOT, TERRAIN, GROWN, load, worldOf, grow, growAt, point, within, placeOf, heightAt, near, print, printPiece, printWorld, spots };
