// EYE WORLDS: draws a world with the site's own renderer (terrain/globe.ts), for the check and the picture strip.
// A view: from out in space (`from`, a direction in the planet's own frame, `r` its disc in cells) or through the camera
// (`at` the place looked at, `heading`, `away` in radii). The sun is where a locked world has it, (-1, 0, 0), unless `sun` says.
const path = require('node:path');
const zlib = require('node:zlib');
const { makeLoader, ROOT } = require('./terrain-bake2/loader.cjs');
const load = makeLoader();
const SF = path.join(ROOT, 'app', 'lib', 'backdrops', 'starfieldplus');
const T = load(path.join(SF, 'terrain', 'index.ts'));
const TL = load(path.join(SF, 'terrain', 'tiles.ts'));
const P = load(path.join(SF, 'terrain', 'planet.ts'));
const C = load(path.join(SF, 'climate.ts'));
const L = load(path.join(SF, 'layers.ts'));
const U = load(path.join(SF, 'universe.ts'));
const TU = load(path.join(SF, 'turns.ts'));
const E = load(path.join(ROOT, 'app', 'lib', 'backdrops', 'engine.ts'));
const themes = load(path.join(ROOT, 'app', 'lib', 'ui', 'themes.ts'));
const palette = {};
// (The engine's own dyes, all a visitor's page hands the sky, CanvasBackdrop.tsx: a theme's new dye must not move a world here.)
for (const [name, hex] of Object.entries(themes.DYES)) if (E.DYES.includes(name.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`))) palette[name.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`)] = E.pixelFromHex(hex);
const PLANET_DYES = ['mint', 'light-blue', 'salmon', 'tangerine', 'ash', 'orchid', 'daffodil', 'coral'];
const SUN_HEAT = ['salmon', 'tangerine', 'daffodil', 'vellum', 'white', 'light-blue'];
const systems = U.makeUniverse();
const bodies = L.bodiesOf(systems);
const unit = (v) => { const l = Math.hypot(...v); return v.map((c) => c / l); };
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const FOV = 0.5;
function subject(k, p) {
  const body = bodies[k].bodies.find((b) => b.planet === p && b.moon === -1);
  const sun = bodies[k].suns[0];
  const tone = systems[k].planets[p].tone;
  const world = T.makeWorld(body, sun);
  return { k, p, body, world, ts: Object.assign(T.makeTerrainState(), { riversAtOnce: true }), colour: palette[PLANET_DYES[Math.floor(tone * 8) % 8]], sun: palette[SUN_HEAT[Math.min(5, Math.floor(sun.heat * 6))]] };
}
function weatherFor(s, clock) {
  const c = C.conditionsOf(systems, s.k, s.p);
  if (c === null) return null;
  const g = C.startClimate(c, C.tickAt(clock, 0), 0);
  for (let n = 0; n < 1000; n += 1) C.stepClimate(g, c, 0);
  return { cloud: g.cloud, storm: g.storm, rows: C.LAT, cols: C.LON, sunAt: g.sunAt };
}
function draw(s, view, W, H) {
  TL.bakeHand.start = null;
  const sun = view.sun ?? [-1, 0, 0];
  const px = new Uint32Array(W * H).fill(0xff000000);
  const clock = view.clock ?? 100;
  s.weather ??= weatherFor(s, clock);
  const base = { colour: s.colour, sun: s.sun, airHeight: s.body.air, palette, clock, manmade: false, weather: view.noCloud ? null : s.weather, bakeMs: 1e6, spin: 0, tilt: 0 };
  let v;
  if (view.from) {
    const F = unit(view.from).map((c) => -c);
    const up = [0, 1, 0];
    const Dn = unit(up.map((c, i) => -(c - F[i] * dot(up, F))));
    const R = unit(cross(Dn, F));
    v = { ...base, cx: W / 2, cy: H / 2, r: view.r ?? H * 0.44, away: view.away ?? 6, lx: dot(sun, R), ly: dot(sun, Dn), lz: dot(sun, F), frame: [R[0], Dn[0], F[0], R[1], Dn[1], F[1], R[2], Dn[2], F[2]] };
  } else {
    const at = unit(view.at);
    const h0 = view.heading;
    const n = unit(h0.map((c, i) => c - at[i] * dot(at, h0)));
    const back = 2 * (view.away - 1);
    const q = unit(at.map((c, i) => c - n[i] * back));
    const cam = T.makeCamera(q[0], q[1], q[2], n[0], n[1], n[2], view.away, 0.00005);
    cam.user = 0;
    for (let f = 0; f < 240; f += 1) T.cameraStep(cam, 1 / 60, FOV);
    cam.user = 0;
    const basis = T.cameraBasis(cam, { px: 0, py: 0, pz: 0, rx: 0, ry: 0, rz: 0, dx: 0, dy: 0, dz: 0, fx: 0, fy: 0, fz: 0 });
    v = { ...base, cx: W / 2, cy: H / 2, r: H / 2, away: Infinity, lx: sun[0], ly: sun[1], lz: sun[2], frame: [1, 0, 0, 0, 1, 0, 0, 0, 1], camera: basis, fovHalf: FOV, ...(view.nightLight ? { nightLight: view.nightLight, nightFrom: view.nightFrom } : {}) };
  }
  for (let n = 0; n < 150; n += 1) {
    px.fill(0xff000000);
    const d = T.terrainDraw(s.ts, s.world, px, W, H, v);
    if (d.wanted === 0 && d.baked === 0) break;
  }
  return px;
}
const CRC = new Uint32Array(256).map((_, n) => { let c = n; for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
const crc32 = (buf) => { let c = 0xffffffff; for (const b of buf) c = CRC[(c ^ b) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
function png(width, height, pixels) {
  const raw = Buffer.alloc((width * 3 + 1) * height);
  for (let y = 0; y < height; y += 1) for (let x = 0; x < width; x += 1) {
    const c = pixels[y * width + x];
    const o = y * (width * 3 + 1) + 1 + x * 3;
    raw[o] = c & 255; raw[o + 1] = (c >>> 8) & 255; raw[o + 2] = (c >>> 16) & 255;
  }
  const chunk = (type, data) => { const len = Buffer.alloc(4); len.writeUInt32BE(data.length); const b = Buffer.concat([Buffer.from(type, 'ascii'), data]); const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(b)); return Buffer.concat([len, b, crc]); };
  const head = Buffer.alloc(13); head.writeUInt32BE(width, 0); head.writeUInt32BE(height, 4); head[8] = 8; head[9] = 2;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
}
/** Pictures side by side in rows of `across`, each `scale` times bigger, 6 cells between. */
function sheet(pics, W, H, across, scale = 1) {
  const gap = 6;
  const w = across * (W + gap) * scale;
  const h = Math.ceil(pics.length / across) * (H + gap) * scale;
  const out = new Uint32Array(w * h).fill(0xff303030);
  pics.forEach((p, n) => {
    const x0 = (n % across) * (W + gap) * scale;
    const y0 = Math.floor(n / across) * (H + gap) * scale;
    for (let y = 0; y < H * scale; y += 1) for (let x = 0; x < W * scale; x += 1) out[(y0 + y) * w + x0 + x] = p[((y / scale) | 0) * W + ((x / scale) | 0)];
  });
  return { w, h, out };
}
module.exports = { T, TL, P, C, L, U, TU, E, palette, systems, bodies, subject, draw, png, sheet, unit, load, SF, ROOT };
