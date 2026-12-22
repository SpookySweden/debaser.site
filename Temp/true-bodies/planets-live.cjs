/**
 * TRUE BODIES, the pictures of the day it went live (2026-12-22): one star with its worlds, 640 x 360 cells at 3 pixels a cell, in the real dyes:
 * at its own view as OMEGA draws it now, five notches out, and at its own view as it was before (the orbits 52 times tighter). It prints how
 * many cells each world is from the sun's middle and how big the sun's disc is.
 *   node Temp/true-bodies/planets-live.cjs [folder]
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
const ST = at('sim.ts'), SR = at('stretch.ts'), D = at('def.ts'), K = at('../knobs.ts'), E = at('../engine.ts');
const [W, H, S] = [640, 360, 3];
const V = K.parseValues(D.STARFIELD_PLUS_DEF, {});
const tokens = fs.readFileSync(path.join(ROOT, 'app', 'theme', 'tokens.css'), 'utf8');
const palette = {};
for (const name of E.DYES) { const m = new RegExp(`--dye-${name}:\\s*(#[0-9a-fA-F]{6})`).exec(tokens); const px = m ? E.pixelFromHex(m[1]) : null; if (px !== null) palette[name] = px; }
const env = { w: W, h: H, pointer: null, solids: [], random: () => 0.5 };
const engine = ST.starfieldplusEngine;
const newState = () => ST.newStars(W, H, { atlas: null, features: { omega: true, terrain: false, skySound: false } });
const crcTable = new Uint32Array(256).map((_, n) => { let c = n; for (let i = 0; i < 8; i += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
const crc = (buf) => { let c = 0xffffffff; for (const b of buf) c = crcTable[(c ^ b) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
const png = (width, height, data) => { const raw = Buffer.alloc((width * 3 + 1) * height); for (let y = 0; y < height; y += 1) Buffer.from(data.buffer, y * width * 3, width * 3).copy(raw, y * (width * 3 + 1) + 1); const chunk = (type, body) => { const len = Buffer.alloc(4); len.writeUInt32BE(body.length); const c = Buffer.alloc(4); c.writeUInt32BE(crc(Buffer.concat([Buffer.from(type), body]))); return Buffer.concat([len, Buffer.from(type), body, c]); }; const head = Buffer.alloc(13); head.writeUInt32BE(width, 0); head.writeUInt32BE(height, 4); head[8] = 8; head[9] = 2; return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]); };

const U = at('universe.ts');
const probe = newState();
// A star whose worlds go round nearly in circles, four or more of them.
let k = 0;
while (k < probe.systems.length && (probe.systems[k].planets.length < 5 || probe.systems[k].planets.some((p) => p.e > 0.3))) k += 1;
const dir = process.argv[2] || path.join(__dirname, 'live');
fs.mkdirSync(dir, { recursive: true });
const shot = (name, on, n) => {
  SR.trueSun(on);
  SR.trueMoons(on);
  const state = newState();
  const px = new Uint32Array(W * H);
  ST.goTo(state, k, V, -1);
  const frame = () => { engine.step(state, V, env, 1 / 60); engine.render(state, V, px, palette, env); };
  for (let i = 0; i < 6000 && (i < 1 || state.visit.arrive < 1); i += 1) engine.step(state, V, env, 1 / 60);
  Object.assign(state.visit, { zoom: 1.25 ** n, shown: 1.25 ** n, swing: 0 });
  for (let i = 0; i < 120; i += 1) frame();
  const sun = { x: state.systems[k].x, y: state.systems[k].y, z: state.systems[k].z };
  const cell = (p) => U.project(state.camera, p.x, p.y, p.z, W, H, { sx: 0, sy: 0, depth: 0 });
  const s = cell(sun);
  const disc = (state.systems[k].radius * state.drawnSize * state.camera.focal) / s.depth;
  const worlds = state.systems[k].planets.map((_, p) => { const c = cell(ST.planetPlace(state, k, p, { x: 0, y: 0, z: 0 })); return Math.hypot(c.sx - s.sx, c.sy - s.sy).toFixed(1); });
  console.log(`${name}: star ${k}, ${n} notches out, width x${on ? state.gear[k].toFixed(1) : 1}: the sun's disc ${disc.toFixed(1)} cells from its middle to its edge; the worlds ${worlds.join(', ')} cells from its middle`);
  const rgb = new Uint8Array(W * S * H * S * 3);
  for (let y = 0; y < H * S; y += 1) for (let x = 0; x < W * S; x += 1) { const v = px[Math.floor(y / S) * W + Math.floor(x / S)]; const o = (y * W * S + x) * 3; rgb[o] = v & 255; rgb[o + 1] = (v >>> 8) & 255; rgb[o + 2] = (v >>> 16) & 255; }
  fs.writeFileSync(path.join(dir, `${name}.png`), png(W * S, H * S, rgb));
};
shot('1-at-the-star-now', true, 0);
shot('2-five-notches-out-now', true, 5);
shot('3-at-the-star-before', false, 0);
