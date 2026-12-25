// The bench's two drawers (Temp/valley/draw.cjs, Temp/whole-world/look.cjs), told to write down what every look MET instead of only its colour:
// which matter or kind, how much sun and sky lies on it, how far, how high. From that any ink, any light and any air can be laid on in a second (compose.cjs).
//   BENCH=../bench node --max-old-space-size=12000 Temp/one-ink/look-dump.cjs [--spot x/y/z --river x,y] [--name home] [--shots four-noon,four-low,...]
// Lines are changed as the files are read, each found exactly once; the bench itself is not touched.
const fs = require('node:fs'), path = require('node:path'), Module = require('node:module');
const BENCH = path.resolve(process.env.BENCH ?? path.join(__dirname, '..', '..', '..', 'bench')), T = path.join(BENCH, 'Temp');
const OUT = path.join(__dirname, 'out'); fs.mkdirSync(OUT, { recursive: true });
const args = process.argv.slice(2), opt = (n, d) => { const i = args.indexOf(`--${n}`); return i < 0 ? d : args[i + 1]; };
const name = opt('name', 'home'), shots = opt('shots', 'four-noon,four-low').split(',');
function patched(file, puts, tail = '') {
  let text = fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
  for (const [a, b] of puts) { if (text.split(a).length !== 2) throw new Error(`not once in ${path.basename(file)}: ${a}`); text = text.replace(a, () => b); }
  const m = new Module(file, module); m.filename = file; m.paths = Module._nodeModulePaths(path.dirname(file)); m._compile(text + tail, file); return m.exports;
}
const COLS = 12; // what, kr, kg, kb (its ink times what), sky, sun (how much of each light), fixed r g b (water: what is not its own body), far, high, way round
const draw = patched(path.join(T, 'valley', 'draw.cjs'), [
  ['  function inked(ink, sunOn, open, s, steps = 5) {', '  const REC = new Float64Array(12), BODY = [0, 0, 0]; let DUMP = null;\n  function inked(ink, sunOn, open, s, steps = 5) {'],
  ['    RGB[0] = ink[0] * (a * light.skyInk[0]', '    REC[4] = open * (1 + 0.16 * sh); REC[5] = Math.max(0, st) * (1 + 0.1 * sh);\n    RGB[0] = ink[0] * (a * light.skyInk[0]'],
  ["    ZB.fill(0); KB.fill(0); WB.fill(0); WU.fill(0);", "    ZB.fill(0); KB.fill(0); WB.fill(0); WU.fill(0); DUMP = new Float32Array(N * 12).fill(-1);"],
  ['let r = 0', 'let r = 0'],
].slice(0, 3).concat([
  ['        } else { RGB[0] = RGB[1] = RGB[2] = 0; }\n', '        } else { RGB[0] = RGB[1] = RGB[2] = 0; }\n        { const w0 = kind === K.GROUND ? onTop : kind === K.STONE ? (IB[i] ? ON.GRAVEL : ON.SCREE) : kind === K.LEAF ? IB[i] : 0; REC[0] = w0; for (let c = 0; c < 3; c += 1) { REC[1 + c] = mixInk[c] / INK[w0][c]; REC[6 + c] = 0; } }\n'],
  ['          // (Its face: small waves', '          BODY[0] = li * (1 - kr); BODY[1] = li * (1 - kg); BODY[2] = li * (1 - kb);\n          // (Its face: small waves'],
  ['cb += (RGB[2] - cb) * F0; }', 'cb += (RGB[2] - cb) * F0; for (let c = 0; c < 3; c += 1) BODY[c] *= 1 - F0; }'],
  ['cb += (FOAM[2] * lf - cb) * k; }', 'cb += (FOAM[2] * lf - cb) * k; for (let c = 0; c < 3; c += 1) BODY[c] *= 1 - k; }'],
  ['          RGB[0] = cr; RGB[1] = cg; RGB[2] = cb; haze(D2, wx, wy);\n        } else haze(d, wx, wy);', '          RGB[0] = cr; RGB[1] = cg; RGB[2] = cb; REC[0] = 12; REC[4] = 1; REC[5] = 0; for (let c = 0; c < 3; c += 1) { REC[1 + c] = BODY[c]; REC[6 + c] = RGB[c] - DEEP[c] * BODY[c]; } REC[9] = D2; REC[10] = pz; REC[11] = Math.atan2(wy, wx); DUMP.set(REC, i * 12); haze(D2, wx, wy);\n        } else { REC[9] = d; REC[10] = Z; REC[11] = Math.atan2(wy, wx); DUMP.set(REC, i * 12); haze(d, wx, wy); }'],
  ['    return { px: out, took,', '    return { dump: DUMP, light: { ...light }, HZ: HZ.slice(), px: out, took,'],
]));
// The map: what, facing (0 in shadow), up (nz), flat (the level ground's own facing), far, high, way round, -, then the shares of what grows there (WHAT; -1: not told so fine, the kind's own mean).
const look = patched(path.join(T, 'whole-world', 'look.cjs'), [
  ['deep = new Float64Array(SW * SH), out', 'MAP = new Float32Array(SW * SH * 14).fill(-1), deep = new Float64Array(SW * SH), out'],
  ['if (z <= 0) { const far', 'const MQ = k * 14, rr2 = d[0] * e[0] + d[1] * e[1] + d[2] * e[2], nn2 = d[0] * n[0] + d[1] * n[1] + d[2] * n[2]; MAP[MQ + 4] = t; MAP[MQ + 5] = z / tall; MAP[MQ + 6] = Math.atan2(nn2, rr2); MAP[MQ + 3] = flat; MAP[MQ + 1] = Math.max(0, flat); MAP[MQ + 2] = 1; if (z <= 0) { MAP[MQ] = -height(x, y, f) / tall / 1500 > 0.4 ? 22 : 21; const far'],
  ['const kind = kindAt(x, y, f, sl / tall);', 'const kind = kindAt(x, y, f, sl / tall); MAP[MQ] = kind; if (levels.shares) levels.shares(x, y, f, MAP, MQ + 8); MAP[MQ + 1] = by > 0 || li <= 0 ? Math.max(0, li) : clamp((li / Math.max(0.05, flat) - 0.45) / 0.45, 0, 2) > 0 ? 0 : Math.max(0, li); MAP[MQ + 2] = m[0] * up[0] + m[1] * up[1] + m[2] * up[2];'],
  ['out[k * 3 + i] = lerp(LIT.WATER[1][i], AIR[i], air); drawn += 1;', 'out[k * 3 + i] = lerp(LIT.WATER[1][i], AIR[i], air); { MAP[k * 14] = 20; MAP[k * 14 + 1] = Math.max(0, up[0] * S[0] + up[1] * S[1] + up[2] * S[2]); MAP[k * 14 + 2] = 1; MAP[k * 14 + 4] = dd; if (MAP[k * 14 + 5] < 0) MAP[k * 14 + 5] = z / tall; } drawn += 1;'],
  ['  return { px, deep, ang, E,', '  return { map: MAP, px, deep, ang, E,'],
]);
const file = path.join(T, 'whole-world', 'journey.cjs');
let text = fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
const cut = text.indexOf("  const shot = (tag, x, y, up, turn"), end = text.indexOf('  const at = (q, side)');
if (cut < 0 || end < 0) throw new Error('journey.cjs is not as it was');
text = text.slice(0, cut) + "  const shot = () => {};\n" + text.slice(end).replace(/const \[gx, gy\] = at\(mid \+ 40[\s\S]*$/, 'const [gx, gy] = at(mid + 40, river.half + 5), [hx, hy] = at(mid + 260, river.half + 10), back = 4000 / Math.tan(33 * rad);\n  globalThis.ONE_INK({ land, draw, look, levels, kindAt, G, T, inD, W, H, ss, rad, yaw, places: { ground: [gx, gy], over: [hx, hy], four: [-Math.cos(yaw) * back, -Math.sin(yaw) * back] } });\n}\n');
for (const [a, b] of [["look = require('./look.cjs')", 'look = globalThis.ONE_LOOK'], ["require('../valley/draw.cjs')", 'globalThis.ONE_DRAW'], ["name = opt('name', 'j')", "name = 'one-ink'"]]) { if (text.split(a).length !== 2) throw new Error(`not once in journey.cjs: ${a}`); text = text.replace(a, () => b); }
globalThis.ONE_LOOK = look; globalThis.ONE_DRAW = draw;
const way = (az, up) => { const [a, b] = [az, up].map((v) => (v * Math.PI) / 180); return [Math.sin(a) * Math.cos(b), Math.cos(a) * Math.cos(b), Math.sin(b)]; };
const SUNS = { noon: way(215, 34), low: way(250, 9), high: way(180, 62) };
// One look at the same place from each height (north of it the river's valley): the ground's page up to 4 km, the map from there up.
const VIEWS = { eye: ['ground', 1.75, -5], over: ['over', 160, -20], four: ['four', 4000, -33] };
const HIGH = { four: [4000, -33], forty: [40000, -48], far: [400000, -58] };
/**
 * WHAT GROWS WHERE, told to the map by the cause the ground itself goes by (make.cjs, the wide land): how wet a place is, by the water that drains through it, how steep it is and how much sun it gets.
 * The ground's page is asked what it truly lays at each wetness (`measure`); then every 12 m of land has its shares, and a look reads the mean of them over all it covers, so far off it is the kind's own mean.
 */
const WHAT = [5, 6, 7, 8, 9, 4], BINS = 21;
function wetness(D) { const n = D.n, w = new Float32Array(n * n); for (let j = 1; j < n - 1; j += 1) for (let i = 1; i < n - 1; i += 1) { const k = j * n + i, dx = (D.Z[k + 1] - D.Z[k - 1]) / (2 * D.cell), dy = (D.Z[k + n] - D.Z[k - n]) / (2 * D.cell), s = Math.hypot(dx, dy), su = Math.min(1, Math.max(0, ((1 + dy * 1.15) / Math.sqrt(1 + s * s)) * 0.5)); w[k] = Math.min(1, Math.max(0, Math.min(1, (Math.sqrt(D.area[k]) / (12 + 500 * s)) * 1.1) * 0.6 + 0.34 - (su - 0.42) * 1.15)); } return w; }
function measure(land, D, G, wet) {
  const S = Array.from({ length: BINS }, () => new Float64Array(8)), n = D.n, g = {}, m = {}; let seed = 1; const r = () => { seed = (Math.imul(seed, 1103515245) + 12345) & 0x7fffffff; return seed / 0x7fffffff; };
  for (let t = 0; t < 400000; t += 1) { const i = 20 + Math.floor(r() * (n - 40)), j = 20 + Math.floor(r() * (n - 40)), k = j * n + i, x = D.x0 + (i + r() - 0.5) * D.cell - G.x, y = D.y0 + (j + r() - 0.5) * D.cell - G.y; if (D.Z[k] <= 0) continue; const z = land.ground(x, y, g).z, cut = g.cut, sx = (land.ground(x + 0.6, y, g).z - z) / 0.6, sy = (land.ground(x, y + 0.6, g).z - z) / 0.6; if (land.wetAt(x, y) > 0) continue; land.matter(x, y, m); const on = land.top(m, x, y, cut, Math.hypot(sx, sy), 0.05), b = S[Math.round(wet[k] * (BINS - 1))]; b[7] += 1; const q = WHAT.indexOf(on); b[q < 0 ? 6 : q] += 1; }
  return S.map((b) => Array.from(b));
}
function sharing(D, wet, S) {
  const table = S.map((b) => { const s = b.slice(0, 6).reduce((p, v) => p + v, 0); return s > 0 ? b.slice(0, 6).map((v) => v / s) : null; }); for (let b = 0; b < BINS; b += 1) if (!table[b]) table[b] = table.slice(0, b).reverse().find(Boolean) ?? table.slice(b).find(Boolean);
  const steps = [{ n: D.n, a: new Float32Array(D.n * D.n * 6) }]; for (let k = 0; k < D.n * D.n; k += 1) { const t = wet[k] * (BINS - 1), i = Math.min(BINS - 2, t | 0), f = t - i; for (let c = 0; c < 6; c += 1) steps[0].a[k * 6 + c] = table[i][c] * (1 - f) + table[i + 1][c] * f; }
  while (steps.at(-1).n > 8) { const p = steps.at(-1), n = p.n >> 1, a = new Float32Array(n * n * 6); for (let j = 0; j < n; j += 1) for (let i = 0; i < n; i += 1) for (let c = 0; c < 6; c += 1) { const q = (j * 2 * p.n + i * 2) * 6 + c; a[(j * n + i) * 6 + c] = (p.a[q] + p.a[q + 6] + p.a[q + p.n * 6] + p.a[q + p.n * 6 + 6]) / 4; } steps.push({ n, a }); }
  const one = (p, u, v, c) => { const x = Math.min(p.n - 1.001, Math.max(0, u * p.n - 0.5)), y = Math.min(p.n - 1.001, Math.max(0, v * p.n - 0.5)), i = x | 0, j = y | 0, a = x - i, b = y - j, q = (j * p.n + i) * 6 + c; return (p.a[q] * (1 - a) + p.a[q + 6] * a) * (1 - b) + (p.a[q + p.n * 6] * (1 - a) + p.a[q + p.n * 6 + 6] * a) * b; };
  return (x, y, f, out, at) => { const u = (x - D.x0 + D.cell / 2) / (D.n * D.cell), v = (y - D.y0 + D.cell / 2) / (D.n * D.cell); if (u < 0.01 || v < 0.01 || u > 0.99 || v > 0.99) return; const l = Math.min(steps.length - 1.001, Math.max(0, Math.log2(f / D.cell))), i = l | 0, t = l - i; for (let c = 0; c < 6; c += 1) out[at + c] = one(steps[i], u, v, c) * (1 - t) + one(steps[i + 1], u, v, c) * t; };
}
globalThis.ONE_INK = (o) => {
  const { land, draw: D, levels, kindAt, G, T: L, W, H, ss, rad, yaw, inD } = o;
  { const X = levels.at(-1), wet = wetness(X), S = measure(land, X, G, wet); fs.writeFileSync(path.join(OUT, `${name}-shares.json`), JSON.stringify({ what: ['GRASS', 'DRY', 'HEATH', 'SEDGE', 'REED', 'SOIL', 'else', 'all'], bins: S })); levels.shares = sharing(X, wet, S); }
  for (const s of shots) {
    const t0 = performance.now(), [v, light] = s.split('-'), sun = SUNS[light], info = { name, shot: s, W, H, ss, sun, yaw };
    if (VIEWS[v]) {
      const [p, up, pitch] = VIEWS[v], [x, y] = o.places[p], z = Math.max(land.ground(x, y).z, 0), c = { x, y, z: z + up, yaw, pitch: pitch * rad, wide: 74 }, f = D.draw(c, sun, 0, { calm: true, far: 40000 });
      const eye = z + up + G.down; for (let i = 10; i < f.dump.length; i += 12) if (f.dump[i - 10] >= 0) f.dump[i] += G.down; // (Heights over the sea.)
      fs.writeFileSync(path.join(OUT, `${name}-${s}.ground`), Buffer.from(f.dump.buffer)); fs.writeFileSync(path.join(OUT, `${name}-${s}.ground.px`), Buffer.from(f.px.buffer)); info.ground = { eye, light: f.light, HZ: Array.from(f.HZ) };
      const F = look(levels, kindAt, { at: [G.x + x, G.y + y], up: z + up + G.down - Math.max(0, L.readZ(levels.at(-1), G.x + x, G.y + y)), yaw, pitch: pitch * rad, wide: 74, stand: true }, sun, { W, H, ss, tall: 1 });
      fs.writeFileSync(path.join(OUT, `${name}-${s}.map`), Buffer.from(F.map.buffer)); fs.writeFileSync(path.join(OUT, `${name}-${s}.map.px`), Buffer.from(F.px.buffer)); info.map = { eye: F.eyeZ };
    } else { const [up, pitch] = HIGH[v], F = look(levels, kindAt, { at: [inD.x, inD.y], up, yaw, pitch: pitch * rad, wide: 74 }, sun, { W, H, ss, tall: 1 }); fs.writeFileSync(path.join(OUT, `${name}-${s}.map`), Buffer.from(F.map.buffer)); fs.writeFileSync(path.join(OUT, `${name}-${s}.map.px`), Buffer.from(F.px.buffer)); info.map = { eye: F.eyeZ }; }
    fs.writeFileSync(path.join(OUT, `${name}-${s}.json`), JSON.stringify(info)); console.log(s, Math.round(performance.now() - t0), 'ms');
  }
};
process.argv = [process.argv[0], file, '--spot', opt('spot', '-0.6487/-0.2061/0.7326'), '--river', opt('river', '57600,69888'), '--only', 'ground', '--ss', opt('ss', '2')];
{ const m = new Module(file, module); m.filename = file; m.paths = Module._nodeModulePaths(path.dirname(file)); m._compile(text, file); }
