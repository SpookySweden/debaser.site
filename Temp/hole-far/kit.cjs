/*
 * THE HOLE IS FAR, the kit: OMEGA from the real code in plain node, one tree loaded with the switch as asked. Everything it needs is here
 * (only `typescript` from the repo). `open({ on, way, plant })`: a tree of its own; `plant`: [file, from, to], a line broken on purpose.
 */
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const zlib = require('node:zlib');
const { createHash } = require('node:crypto');
const ts = require('typescript');
const ROOT = path.join(__dirname, '..', '..');
const STORE = path.join(os.tmpdir(), 'hole-far-ts');
fs.mkdirSync(STORE, { recursive: true });
function compiled(text) {
  const kept = path.join(STORE, createHash('sha1').update(ts.version + text).digest('hex') + '.js');
  if (fs.existsSync(kept)) return fs.readFileSync(kept, 'utf8');
  const js = ts.transpileModule(text, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
  const part = `${kept}.${process.pid}`;
  fs.writeFileSync(part, js);
  fs.renameSync(part, kept);
  return js;
}
function open({ on = false, way = 1, plant = null, root = process.env.HOLE_FAR_TREE ?? ROOT } = {}) {
  const lib = path.join(root, 'app', 'lib');
  let t = 1000;
  const performance = { now: () => (t += 0.001), mark() {}, measure() {} };
  const RealDate = Date;
  const NOW = RealDate.UTC(2026, 11, 22, 8);
  class FakeDate extends RealDate { constructor(...a) { if (a.length) super(...a); else super(NOW + t); } static now() { return NOW + t; } }
  let seed = 7;
  const math = Object.create(Math, Object.getOwnPropertyDescriptors(Math));
  math.random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
  const cache = new Map();
  let planted = plant === null;
  const load = (file) => {
    if (cache.has(file)) return cache.get(file).exports;
    let code = fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
    if (plant !== null && file.endsWith(plant[0])) {
      if (code.split(plant[1]).length !== 2) throw new Error(`plant: found ${code.split(plant[1]).length - 1} times in ${plant[0]}: ${plant[1]}`);
      code = code.replace(plant[1], () => plant[2]);
      planted = true;
    }
    const mod = { exports: {} };
    cache.set(file, mod);
    const req = (spec) => { if (!spec.startsWith('.')) return require(spec); const base = path.resolve(path.dirname(file), spec); for (const f of [base + '.ts', base + '.tsx', path.join(base, 'index.ts'), base]) if (fs.existsSync(f) && fs.statSync(f).isFile()) return load(f); throw new Error(`cannot resolve ${spec} from ${file}`); };
    new Function('module', 'exports', 'require', 'performance', 'Date', 'Math', `${compiled(code)}\n//# sourceURL=${file}`)(mod, mod.exports, req, performance, FakeDate, math);
    return mod.exports;
  };
  const of = (rel) => load(path.join(lib, 'backdrops', ...`${rel}.ts`.split('/')));
  const themes = load(path.join(lib, 'ui', 'themes.ts'));
  if (fs.existsSync(path.join(lib, 'backdrops/starfieldplus/hole-far.ts'))) Object.assign(of('starfieldplus/hole-far').HOLE_FAR, { on, way });
  else if (on) throw new Error('this tree has no hole-far.ts');
  const E = of('engine');
  const rgb = (h) => E.pixel(parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16));
  const palette = Object.fromEntries(E.DYES.map((name) => [name, rgb(themes.DYES[name.replace(/-(\w)/g, (_, c) => c.toUpperCase())])]));
  const grounds = { brown: rgb(themes.FALLBACK_THEME.tokens.desktop), black: rgb(themes.DYES.signalGround) };
  const L = { of, tick: (ms) => { t += ms; }, palette, grounds, planted: () => planted, on };
  return L;
}

/** OMEGA in a galaxy: the nth of a kind at an hour of the cycle (0 to 60). `values`: the page's own knobs over the defaults. */
function into(L, { hour = 24, kind = 'spiral', nth = 0, w = 384, h = 216, ground = 'brown', values = {}, still = false, cycle = 144, suns = null } = {}) {
  const C = L.of('cyclical/cycle'), S = L.of('cyclical/sim'), O = L.of('cyclical/dive'), G = L.of('cyclical/galaxies');
  S.AUTO.on = false;
  const v = L.of('knobs').parseValues(L.of('cyclical/def').CYCLICAL_DEF, { minutes: 10, detail: 'high', cell: 4, ...values });
  S.CYCLICAL_CLOCK.now = () => C.CYCLE_EPOCH + cycle * 600_000 + Math.round((hour / 60) * 600_000);
  const env = { w, h, pointer: null, solids: [], random: () => 0.5, ground: L.grounds[ground] };
  const st = O.omegaEngine.init(env, v);
  const p = {
    L, st, v, env, w, h, px: new Uint32Array(w * h),
    step: (n = 1) => { for (let k = 0; k < n; k += 1) { L.tick(16); O.omegaEngine.step(st, v, env); } },
    act: (a) => O.omegaEngine.action(st, a, v, env),
    gv: () => O.galaxyValues(st, v),
    draw: () => { p.px.fill(0); O.omegaEngine.render(st, v, p.px, L.palette, env); return p.px; },
    said: () => L.of('cyclical/readout').whereLine(O.omegaEngine.meters(st, v, env)),
  };
  p.step();
  const m = st.cosmos.cycle.matter;
  let left = nth, dot = -1;
  for (let i = 0; i < m.n && dot < 0; i += 1) {
    if (st.cosmos.rails.matterIn[i] === 1) continue;
    if (G.specOfDot(st.cosmos.cycle, m, i, G.galaxySeed(st.cosmos.u, st.cosmos.n, m, i)).kind === kind && (suns === null || Math.abs(S.heartNow(st.cosmos, i).suns / suns - 1) < 0.02) && left-- === 0) dot = i;
  }
  if (dot < 0) throw new Error('no ' + kind);
  O.dive(st, dot, v, env);
  for (let k = 0; k < 600 && st.rung !== 'galaxy'; k += 1) p.step();
  if (st.rung !== 'galaxy') throw new Error('never reached the galaxy');
  p.sky = st.galaxy;
  p.dot = dot;
  p.heart = () => p.sky.holes.find((q) => q.giant);
  p.camera = () => L.of('starfieldplus/sim').galaxyCameraOf(p.sky);
  p.off = () => { const c = p.camera(), q = p.heart(); return Math.hypot(c.x - q.x, c.y - q.y, c.z - q.z); };
  env.still = still;
  return p;
}
/** The suns by how far from the heart. */
const nearest = (p) => p.sky.systems.map((s, k) => ({ k, d: Math.hypot(s.x, s.y, s.z) })).sort((a, b) => a.d - b.d);
/** Beside sun k, its whole system in view, looking past it to the heart, `aside` radians off. */
function stand(p, k, { aside = 0.22, rise = 0.1, zoom = 1 } = {}) {
  const g = p.sky, s = g.systems[k];
  p.L.of('starfieldplus/sim').goTo(g, k, p.gv());
  g.visit.arrive = 1;
  const face = () => Object.assign(g.visit, { yaw: Math.atan2(-s.x, -s.z) + aside, pitch: Math.atan2(-s.y, Math.hypot(s.x, s.z)) + rise, zoom, shown: zoom, behind: false });
  for (let n = 0; n < 12; n += 1) { face(); p.step(5); }
  face(); p.step(); p.draw();
}
/** Where the heart is on the screen, unbent. */
function heartCell(p) {
  const c = p.camera(), q = p.heart(), [x, y, z] = [q.x - c.x, q.y - c.y, q.z - c.z];
  const d = x * c.fx + y * c.fy + z * c.fz;
  return { x: p.w / 2 + ((x * c.rx + y * c.ry + z * c.rz) / d) * c.focal, y: p.h / 2 - ((x * c.ux + y * c.uy + z * c.uz) / d) * c.focal, ahead: d > 0 };
}
/** A PNG of pictures side by side, `big` dots a cell, an empty cell the page's ground. */
function png(file, p, pictures, big = 3, cols = pictures.length, gap = 12) {
  const crcOf = png.t ??= new Uint32Array(256).map((_, n) => { let c = n; for (let i = 0; i < 8; i += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
  const crc = (b) => { let c = 0xffffffff; for (const x of b) c = crcOf[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
  const { w, h } = p, rows = Math.ceil(pictures.length / cols);
  const [pw, ph] = [cols * w * big + (cols - 1) * gap, rows * h * big + (rows - 1) * gap];
  const raw = Buffer.alloc((pw * 3 + 1) * ph, 255);
  for (let y = 0; y < ph; y += 1) raw[y * (pw * 3 + 1)] = 0;
  pictures.forEach((px, n) => { const [ox, oy] = [(n % cols) * (w * big + gap), Math.floor(n / cols) * (h * big + gap)]; for (let y = 0; y < h * big; y += 1) for (let x = 0; x < w * big; x += 1) { const c = px[Math.floor(y / big) * w + Math.floor(x / big)] || p.env.ground; const o = (oy + y) * (pw * 3 + 1) + 1 + (ox + x) * 3; raw[o] = c & 255; raw[o + 1] = (c >>> 8) & 255; raw[o + 2] = (c >>> 16) & 255; } });
  const chunk = (type, body) => { const len = Buffer.alloc(4); len.writeUInt32BE(body.length); const c = Buffer.alloc(4); c.writeUInt32BE(crc(Buffer.concat([Buffer.from(type), body]))); return Buffer.concat([len, Buffer.from(type), body, c]); };
  const head = Buffer.alloc(13); head.writeUInt32BE(pw, 0); head.writeUInt32BE(ph, 4); head[8] = 8; head[9] = 2;
  fs.writeFileSync(file, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]));
}
/** Cells of true black, and the longest run of them in a row. */
function blacks(px, w) { let [n, run, most] = [0, 0, 0]; px.forEach((c, i) => { if (i % w === 0) run = 0; if (c === 0xff000000) { n += 1; run += 1; most = Math.max(most, run); } else run = 0; }); return { n, most }; }
module.exports = { open, into, nearest, stand, heartCell, png, blacks, ROOT };
