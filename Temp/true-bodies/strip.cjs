/**
 * TRUE BODIES: the strip for Luke ("Recall me", SCALE-STRETCH 20): six places, TODAY (the STARS gear on, SUN and MOONS off) on the top row against TRUE
 * SUN + TRUE MOONS on (`trueSun(true)`, `trueMoons(true)`) below, the same visit and the same framing in each pair (arrived by the visit's own flight, then 120 steps at rest). Run on the live tree (the code as it stands, however the turn-on set the gear):
 *   node Temp/true-bodies/strip.cjs [out.png]      writes the PNG and Temp/true-bodies/strip.txt (what each column is, the cells that changed)
 * Places, left to right: 1 a system opening (the sun's view) · 2 the system rolled out · 3 a world (the arrival's framing) · 4 a world and its moons
 * (rolled out) · 5 a giant and its moons (rolled out) · 6 a world let loose lying on its sun (a falling body).
 */
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const zlib = require('node:zlib');
const Module = require('node:module');
const ts = require('typescript');

const ROOT = path.join(__dirname, '..', '..');
const APP = path.join(ROOT, 'app', 'lib', 'backdrops', 'starfieldplus');
const cache = new Map();
const load = (file) => {
  if (cache.has(file)) return cache.get(file).exports;
  const js = ts.transpileModule(fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020, esModuleInterop: true } }).outputText;
  const mod = { exports: {} };
  cache.set(file, mod);
  const near = Module.createRequire(file);
  const req = (spec) => {
    if (!spec.startsWith('.')) return near(spec);
    const target = path.resolve(path.dirname(file), spec);
    for (const f of [`${target}.ts`, `${target}.tsx`, path.join(target, 'index.ts'), target]) if (fs.existsSync(f) && fs.statSync(f).isFile()) return f.endsWith('.json') ? near(f) : load(f);
    throw new Error(`cannot resolve ${spec} from ${file}`);
  };
  new Function('module', 'exports', 'require', js)(mod, mod.exports, req);
  return mod.exports;
};
const at = (f) => load(path.join(APP, f));
const ST = at('sim.ts');
const SR = at('stretch.ts');
const POW = at('powers.ts');
const D = at('def.ts');
const K = at('../knobs.ts');
const E = at('../engine.ts');

const [W, H, S, GAP] = [240, 150, 2, 4];
// STRIP_SIZE: the SIZE knob (1 to 5). Default 5 as the page comes (bodies drawn 3 times the true size); 1 is true proportions.
const V = K.parseValues(D.STARFIELD_PLUS_DEF, process.env.STRIP_SIZE ? { size: Number(process.env.STRIP_SIZE) } : {});
const palette = Object.fromEntries(E.DYES.map((name, n) => [name, E.pixel(60 + ((n * 97) % 180), 60 + ((n * 57) % 180), 60 + ((n * 151) % 180))]));
const env = { w: W, h: H, pointer: null, solids: [], random: () => 0.5 };
const engine = ST.starfieldplusEngine;

const probe = ST.newStars(W, H, { atlas: null, features: { omega: true, terrain: false, skySound: false } });
const worldWith = (giant) => {
  for (let k = 0; k < probe.systems.length; k += 1) {
    for (let p = 0; p < probe.systems[k].planets.length; p += 1) {
      const planet = probe.systems[k].planets[p];
      if (planet.moons.length >= 2 && planet.radius > 0.34 && giant === planet.radius > 0.6) return [k, p];
    }
  }
  throw new Error('no world found');
};
let SUN_K = 0;
while (SUN_K < probe.systems.length && (probe.systems[SUN_K].planets.length < 4 || probe.systems[SUN_K].planets.some((p) => p.e > 0.5))) SUN_K += 1;
const SMALL = worldWith(false);
const GIANT = worldWith(true);
const PLACES = [
  { name: 'a system opening', at: [SUN_K, -1], zoom: null },
  { name: 'the system rolled out', at: [SUN_K, -1], zoom: 'most' },
  { name: 'a world (the arrival framing)', at: SMALL, zoom: null },
  { name: 'a world and its moons (rolled out)', at: SMALL, zoom: 'most' },
  { name: 'a giant and its moons (rolled out)', at: GIANT, zoom: 'most' },
  { name: 'a world let loose lying on its sun (the camera near the sun)', at: [SUN_K, -1], zoom: null, loose: true, close: true },
];

const scene = (place, after) => {
  SR.gearStars(true);
  SR.trueSun(after && process.env.STRIP_SWITCH !== 'moons');
  SR.trueMoons(after && process.env.STRIP_SWITCH !== 'sun');
  try {
    const state = ST.newStars(W, H, { atlas: null, features: { omega: true, terrain: false, skySound: false } });
    const [k, p] = place.at;
    ST.goTo(state, k, V, p);
    // (Arrived by the visit's own flight, as in life: a camera put at the end of a flight 52 times as long is not yet at its world after a fixed number of steps.)
    // (A picture every step, as the app draws: the sizes the stretch reads are the drawn ones, set by the picture.)
    const px0 = new Uint32Array(W * H);
    const frame = () => { engine.step(state, V, env, 1 / 60); engine.render(state, V, px0, palette, env); };
    for (let n = 0; n < 6000 && (n < 1 || state.visit.arrive < 1); n += 1) frame();
    for (let n = 0; n < 120; n += 1) frame();
    if (place.zoom === 'most') {
      const z = ST.zoomMost(state, state.visit, V);
      Object.assign(state.visit, { zoom: z, shown: z, swing: 0 });
      for (let n = 0; n < 240; n += 1) frame();
    }
    if (place.close) {
      // (Near the sun: the same camera distance in each pair. With SUN on the system is 52 times as wide, so its default framing is 52 times as far.)
      const z = state.visit.zoom / (after ? 52 : 1) / 6;
      Object.assign(state.visit, { zoom: z, shown: z, swing: 0 });
      for (let n = 0; n < 200; n += 1) frame();
    }
    if (place.loose) {
      const system = state.systems[k];
      const off = state.sb.off;
      const size = after ? 1 : 0.5 + 0.5 * Number(V.size); // (SUN on: bodies true size)
      const r = 0.3;
      const body = POW.addFree(state.sb, POW.PLANET, { x: system.x + off[k * 3] + system.radius * size + r * size, y: system.y + off[k * 3 + 1], z: system.z + off[k * 3 + 2] }, { x: 0, y: 0, z: 0 }, 0.0001, r, 0.5, 0.5);
      body.of = k * 16;
      frame();
    }
    const px = new Uint32Array(W * H);
    engine.render(state, V, px, palette, env);
    if (process.env.STRIP_PROBE) console.log('probe', place.name, after ? 'AFTER' : 'before', JSON.stringify({ o: [state.visit.ox, state.visit.oy, state.visit.oz].map((v) => +v.toFixed(2)), sun: [state.systems[k].x + state.sb.off[k * 3], state.systems[k].y + state.sb.off[k * 3 + 1], state.systems[k].z + state.sb.off[k * 3 + 2]].map((v) => +v.toFixed(2)), a: p >= 0 ? state.systems[k].planets[p].a : 0, arrive: state.visit.arrive, zoom: state.visit.zoom, pick: p >= 0 ? [state.pickX[p], state.pickY[p], state.pickR[p]] : null, cam: [state.camera.x, state.camera.y, state.camera.z].map((v) => +v.toFixed(2)) }));
    return px;
  } finally {
    SR.gearStars(false);
    SR.trueSun(false);
    SR.trueMoons(false);
  }
};
if (process.env.STRIP_ONLY) { const pl = PLACES[Number(process.env.STRIP_ONLY) - 1]; scene(pl, false); scene(pl, true); process.exit(0); }
const rows = [PLACES.map((pl) => scene(pl, false)), PLACES.map((pl) => scene(pl, true))];

const SW = (W * S + GAP) * PLACES.length - GAP;
const SH = (H * S + GAP) * 2 - GAP;
const rgb = new Uint8Array(SW * SH * 3).fill(40);
rows.forEach((row, r) => row.forEach((px, c) => {
  for (let y = 0; y < H * S; y += 1) {
    for (let x = 0; x < W * S; x += 1) {
      const p = px[Math.floor(y / S) * W + Math.floor(x / S)];
      const o = ((r * (H * S + GAP) + y) * SW + c * (W * S + GAP) + x) * 3;
      rgb[o] = p & 255;
      rgb[o + 1] = (p >>> 8) & 255;
      rgb[o + 2] = (p >>> 16) & 255;
    }
  }
}));
const crcTable = new Uint32Array(256).map((_, n) => {
  let c = n;
  for (let i = 0; i < 8; i += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
const crc = (buf) => {
  let c = 0xffffffff;
  for (const b of buf) c = crcTable[(c ^ b) & 255] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
};
const png = (width, height, data) => {
  const raw = Buffer.alloc((width * 3 + 1) * height);
  for (let y = 0; y < height; y += 1) Buffer.from(data.buffer, y * width * 3, width * 3).copy(raw, y * (width * 3 + 1) + 1);
  const chunk = (type, body) => {
    const len = Buffer.alloc(4);
    len.writeUInt32BE(body.length);
    const c = Buffer.alloc(4);
    c.writeUInt32BE(crc(Buffer.concat([Buffer.from(type), body])));
    return Buffer.concat([len, Buffer.from(type), body, c]);
  };
  const head = Buffer.alloc(13);
  head.writeUInt32BE(width, 0);
  head.writeUInt32BE(height, 4);
  head[8] = 8;
  head[9] = 2;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
};
const out = process.argv[2] || path.join(__dirname, 'strip.png');
fs.writeFileSync(out, png(SW, SH, rgb));
const changed = rows[0].map((a, c) => a.reduce((n, p, i) => n + (p !== rows[1][c][i] ? 1 : 0), 0));
const text = PLACES.map((pl, c) => `${c + 1}. ${pl.name}: ${changed[c]} cells differ of ${W * H}`).join('\n');
fs.writeFileSync(path.join(__dirname, 'strip.txt'), `top row: today (gear on, SUN and MOONS off); bottom row: trueSun(true) + trueMoons(true); ${W}x${H} at x${S}\n${text}\n`);
console.log(`wrote ${out} (${SW}x${SH})\n${text}`);
