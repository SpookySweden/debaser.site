/*
 * TO SCALE: what TRUE does to the web's dots, and what tells the eye instead of size in TRUE BUT READABLE. Light only: points, dither, dotted marks.
 * `ways[place]` sets a flag before the place is reached (what the sky's own code asks); `after[place]` lays light over the finished picture.
 * One rule for TRUE: what shines and is under a cell is ONE FAINT CELL, as a star is to the eye; what does not shine and is under a cell is not drawn.
 */
const ways = {}, after = {}, says = {};
module.exports = { ways, after, says };

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((n) => (n + 0.5) / 16);
const mix = (a, b, k) => { let out = 0xff000000; for (const s of [0, 8, 16]) out |= Math.round(((a >>> s) & 255) + (((b >>> s) & 255) - ((a >>> s) & 255)) * k) << s; return out >>> 0; };
const rgb = (r, g, b) => (0xff000000 | (b << 16) | (g << 8) | r) >>> 0;
const seeded = (n) => { let s = n >>> 0; return () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296); };
const lum = (c) => 0.3 * (c & 255) + 0.59 * ((c >>> 8) & 255) + 0.11 * ((c >>> 16) & 255);
/** Lays light on a cell: `k` of the way from what is there (the page, if nothing) to `ink`; never darker than it was. */
function lay(p, x, y, ink, k) {
  if (x < 0 || y < 0 || x >= p.W || y >= p.H || k <= 0) return;
  const i = y * p.W + x, was = (p.px[i] & 0xffffff) === 0 ? p.ground : p.px[i], now = mix(was, ink, Math.min(1, k));
  if (lum(now) >= lum(was)) p.px[i] = now;
}
/** A mark: whatever is there. */
function put(p, x, y, ink) { if (x >= 0 && y >= 0 && x < p.W && y < p.H) p.px[y * p.W + x] = ink; }
/** A soft light in dither: `k` (0 to 1) of this cell's, in four steps, so it reads as light and not as a disc. */
function soft(p, x, y, ink, k, steps = 5) {
  if (k <= 0) return;
  const at = Math.min(steps, k * steps), low = Math.floor(at), step = low + (at - low > BAYER[((y & 3) << 2) + (x & 3)] ? 1 : 0);
  if (step > 0) lay(p, x, y, ink, (step / steps) * 0.85);
}
/** Four dotted corners round a place: what the site marks a followed thing with. */
function corners(p, x, y, r, ink, k = 0.8) {
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const [a, b] of [[0, 0], [2, 0], [0, 2]]) lay(p, Math.round(x) + sx * (r - a), Math.round(y) + sy * (r - b), ink, k);
}
/** A cross of light: a point too small to have a size, and bright. */
function glint(p, x, y, ink, arm, k = 1) {
  [x, y] = [Math.round(x), Math.round(y)];
  lay(p, x, y, rgb(255, 255, 255), k);
  for (let a = 1; a <= arm; a += 1) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) lay(p, x + dx * a, y + dy * a, ink, k * (1 - a / (arm + 1)));
}

/* ---- the web */
function webDots(TS, way) {
  const seen = (TS.seen = { cells: null, holes: [], dots: [] });
  TS.fresh = () => { seen.cells?.fill(0); seen.holes.length = 0; seen.dots.length = 0; };
  TS.webHoleAt = (pixels, w, h, x, y) => seen.holes.push([x, y]);
  TS.web = (pixels, w, h, fx, fy, zoom, colour, ground) => {
    const [x, y] = [Math.floor(fx), Math.floor(fy)];
    if (x < 0 || y < 0 || x >= w || y >= h) return;
    const i = y * w + x;
    if (way === 'true') pixels[i] = mix(ground, colour, 0.34);
    else seen.dots.push([fx, fy, colour, zoom]);
  };
}
ways.web = webDots;
ways.deep = webDots;
after.web = (p, way) => {
  if (way !== 'readable') return;
  // The light of all the galaxies in a cell added up, and a little of it spread: the threads glow because they are full, not because a galaxy is big.
  const { W, H } = p, sum = new Float32Array(W * H * 4), { dots, holes } = globalThis.__TS.seen;
  for (const [x, y, c] of dots) { const i = (Math.floor(y) * W + Math.floor(x)) * 4; sum[i] += c & 255; sum[i + 1] += (c >>> 8) & 255; sum[i + 2] += (c >>> 16) & 255; sum[i + 3] += 1; }
  const wide = new Float32Array(W * H * 4), R = 3;
  for (let y = 0; y < H; y += 1) for (let x = 0; x < W; x += 1) for (let dy = -R; dy <= R; dy += 1) for (let dx = -R; dx <= R; dx += 1) {
    const [u, v] = [(x + dx + W) % W, (y + dy + H) % H], k = Math.exp(-(dx * dx + dy * dy) / 5);
    for (let c = 0; c < 4; c += 1) wide[(y * W + x) * 4 + c] += sum[(v * W + u) * 4 + c] * k;
  }
  for (let y = 0; y < H; y += 1) for (let x = 0; x < W; x += 1) {
    const i = (y * W + x) * 4, n = wide[i + 3], own = sum[i + 3];
    if (n <= 0) continue;
    const ink = rgb(...[0, 1, 2].map((c) => Math.round(Math.min(255, 40 + (wide[i + c] / n) * 0.9))));
    soft(p, x, y, ink, 1 - Math.exp(-Math.max(0, n - 1.2) / 9), 6);
    if (own > 0) lay(p, x, y, rgb(...[0, 1, 2].map((c) => Math.round(sum[i + c] / own))), 1 - Math.exp(-own * 0.42));
  }
  for (const [x, y] of holes) glint(p, x, y, p.dye('tangerine'), 3, 1);
};
after.deep = (p, way) => {
  if (way !== 'readable') return;
  const { W, H } = p, { dots, holes } = globalThis.__TS.seen;
  const mid = dots.map((d) => [Math.hypot(d[0] - W / 2, d[1] - H / 2), d]).sort((a, b) => a[0] - b[0])[0][1];
  const near = Math.max(...dots.map((d) => d[3]));
  for (const d of dots) {
    const [x, y, c, z] = d;
    // The nearer, the brighter; and only the nearest have any glow at all.
    const k = Math.min(1, (z / mid[3]) ** 0.7);
    lay(p, Math.floor(x), Math.floor(y), c, d === mid ? 1 : 0.2 + 0.6 * k);
    if (d === mid) continue;
    if (z > mid[3] * 0.9) for (let dy = -2; dy <= 2; dy += 1) for (let dx = -2; dx <= 2; dx += 1) soft(p, Math.floor(x) + dx, Math.floor(y) + dy, c, 0.45 / (1 + dx * dx + dy * dy));
  }
  // The one you go to: a small soft light, its middle nearly white, alone in the dark; and the marks that say this one.
  const [cx, cy, ink] = mid;
  for (let dy = -7; dy <= 7; dy += 1) for (let dx = -9; dx <= 9; dx += 1) soft(p, Math.floor(cx) + dx, Math.floor(cy) + dy, mix(ink, rgb(255, 255, 255), 0.35), 0.98 * Math.exp(-((dx * 0.94 + dy * 0.34) ** 2 / 10 + (dy * 0.94 - dx * 0.34) ** 2 / 2.6)), 6);
  lay(p, Math.floor(cx), Math.floor(cy), rgb(255, 255, 255), 1);
  corners(p, Math.floor(cx), Math.floor(cy), 13, p.dye('white'), 0.75);
  void near; void holes;
};

/* ---- a galaxy and its heart */
/** The cells of a place of the galaxy. */
function eye(p) {
  const c = p.L.of('starfieldplus/sim.ts').galaxyCameraOf(p.sky);
  return (x, y, z) => { const [dx, dy, dz] = [x - c.x, y - c.y, z - c.z], d = dx * c.fx + dy * c.fy + dz * c.fz; return d <= 1e-6 ? null : { x: p.W / 2 + ((dx * c.rx + dy * c.ry + dz * c.rz) * c.focal) / d, y: p.H / 2 - ((dx * c.ux + dy * c.uy + dz * c.uz) * c.focal) / d, d }; };
}
const heartOf = (p) => p.sky.holes.find((h) => h.giant === true) ?? { x: 0, y: 0, z: 0 };
/** The crowd of suns that thickens to a point: how far from the middle they lie goes as a real bulge's do (as many again in each step of distance), so it has no edge and no size. */
function crowd(p, { n, reach, flat, light, seed = 5, thick = 5.2 }) {
  const see = eye(p), at = heartOf(p), random = seeded(seed), inks = ['vellum', 'salmon', 'white', 'candy', 'vellum'].map((d) => p.dye(d));
  for (let k = 0; k < n; k += 1) {
    const r = reach * Math.exp(-thick * random()), th = random() * Math.PI * 2, u = random() * 2 - 1, s = Math.sqrt(1 - u * u);
    const c = see(at.x + r * s * Math.cos(th), at.y + r * u * flat, at.z + r * s * Math.sin(th)), tone = random(), own = random();
    if (c !== null) lay(p, Math.floor(c.x), Math.floor(c.y), inks[Math.floor(tone * inks.length)], light * (0.25 + 0.75 * own * own));
  }
}
/** The clouds of the galaxy now, as the sky's own list has them (`told`: `bends.cjs`). */
const clouds = {};
ways.galaxy = ways.heart = (TS) => { TS.told = (stand) => { clouds.now = stand; }; };
const noise = (x, y) => { const n = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453; return n - Math.floor(n); };
/** Smooth noise along a line. */
const wave = (x, seed) => { const i = Math.floor(x), t = x - i, k = t * t * (3 - 2 * t); return noise(i, seed) * (1 - k) + noise(i + 1, seed) * k; };

after.galaxy = (p, way) => {
  if (way !== 'readable') return;
  const see = eye(p), c = see(...['x', 'y', 'z'].map((k) => heartOf(p)[k]));
  // Each cloud where suns are born is a spark of its own rose light, as such places are in a photograph of a whole galaxy: no wider than a cell or two.
  for (const { n } of clouds.now ?? []) {
    if (n.kind !== 'birth') continue;
    const at = see(n.x, n.y, n.z);
    if (at === null) continue;
    const [x, y] = [Math.floor(at.x), Math.floor(at.y)];
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) put(p, x + dx, y + dy, p.dye('brilliant-pink'));
    put(p, x, y, p.dye('white'));
  }
  crowd(p, { n: 1700, reach: 700, flat: 0.6, light: 0.6 });
  // The light of the crowd, climbing to a point with no edge anywhere.
  for (let dy = -30; dy <= 30; dy += 1) for (let dx = -40; dx <= 40; dx += 1) soft(p, Math.floor(c.x) + dx, Math.floor(c.y) + dy, p.dye('vellum'), 0.95 / (1 + (dx * dx * 0.75 + dy * dy * 1.3) / 10) - 0.05, 7);
  glint(p, c.x, c.y, p.dye('white'), 1, 1);
};
after.heart = (p, way) => {
  if (way !== 'readable') return;
  const see = eye(p), c = see(...['x', 'y', 'z'].map((k) => heartOf(p)[k])), out = see(...['x', 'y', 'z'].map((k, n) => heartOf(p)[k] + [60, 0, -60][n]));
  const [X, Y] = [Math.floor(c.x), Math.floor(c.y)];
  // The disc of the galaxy seen from inside: a river of light the whole width of the sky, that swells and brightens slowly toward one place.
  const lean = out === null ? 0 : Math.max(-0.4, Math.min(0.4, (out.y - c.y) / (out.x - c.x)));
  for (let y = 0; y < p.H; y += 1) for (let x = 0; x < p.W; x += 1) {
    const dx = x - c.x, dy = y - c.y - lean * dx, far = Math.abs(dx);
    const thick = 5 + 13 * Math.exp(-((far / 46) ** 2)) + 3 * wave(x / 17, 3);
    const river = (0.13 + 0.3 * Math.exp(-far / 62)) * Math.exp(-((dy / thick) ** 2));
    const swell = 0.4 / (1 + (dx * dx * 0.55 + dy * dy * 1.5) / 45), core = 0.6 / (1 + (dx * dx + dy * dy * 1.6) / 0.8);
    // The dust of all the arms between, in front of it: a ragged gap along the middle where the light does not come through.
    const lane = dy - 2.5 + 5 * (wave(x / 23, 9) - 0.5) + 2 * (wave(x / 7, 11) - 0.5), gap = Math.exp(-((lane / (1.3 + 1.6 * wave(x / 13, 5))) ** 2)) * (1 - 0.75 * Math.exp(-((far / 3) ** 2)));
    // (Redder the more dust it has come through, white only at the very middle.)
    const ink = mix(p.dye('salmon'), p.dye('vellum'), Math.min(1, swell * 1.6 + core + 0.25));
    soft(p, x, y, ink, (river + swell) * (1 - 0.92 * gap) + core, 8);
  }
  crowd(p, { n: 2600, reach: 190, flat: 0.5, light: 0.42, thick: 3 });
  lay(p, X, Y, rgb(255, 255, 255), 1);
  // The bending: a few suns right behind it drawn into threads round it, three cells off, no more.
  for (const [from, to, r] of [[0.5, 1.5, 3.2], [3.5, 4.7, 3.2], [2.2, 2.7, 4.6]]) for (let a = from; a <= to; a += 0.12) lay(p, Math.round(X + r * Math.cos(a)), Math.round(Y + r * Math.sin(a)), rgb(255, 255, 255), 0.75);
};

/* ---- a system and a world */
/** Where a system's world is drawn `back` of its way round behind where it is, in cells. */
function rail(p, k, n) {
  const { state } = { state: p.sky }, W = p.L.of('starfieldplus/whereabouts.ts'), U = p.L.of('starfieldplus/universe.ts'), T = p.L.of('starfieldplus/state.ts');
  const s = state.systems[k], q = s.planets[n], off = state.sb.off, at = { x: 0, y: 0, z: 0 }, put = { x: 0, y: 0, z: 0 }, c = state.camera;
  return (back) => {
    U.placeOnOrbit(q, T.simTime(state) - (back * 2 * Math.PI) / Math.abs(q.n), at);
    W.inFrameDrawn(state, s.x + off[k * 3] + at.x, s.y + off[k * 3 + 1] + at.y, s.z + off[k * 3 + 2] + at.z, k, put);
    const [dx, dy, dz] = [put.x - c.x, put.y - c.y, put.z - c.z], d = dx * c.fx + dy * c.fy + dz * c.fz;
    return d <= 1e-6 ? null : [p.W / 2 + ((dx * c.rx + dy * c.ry + dz * c.rz) * c.focal) / d, p.H / 2 - ((dx * c.ux + dy * c.uy + dz * c.uz) * c.focal) / d];
  };
}
/** A world's way round its sun in dots: strong where it has just been, fading back along the way it came. */
function wake(p, k, n, ink, k0 = 0.95) {
  const at = rail(p, k, n);
  let last = null, run = 0;
  for (let b = 0; b < 1; b += 0.0008) {
    const c = at(b);
    if (c === null) continue;
    if (last !== null && (run += Math.hypot(c[0] - last[0], c[1] - last[1])) < 2.4) { last = c; continue; }
    run = 0; last = c;
    lay(p, Math.floor(c[0]), Math.floor(c[1]), ink, k0 * (0.2 + 0.8 * (1 - b) ** 3));
  }
}
const inkOfWorld = (q, p) => p.dye(['light-blue', 'salmon', 'mint', 'candy', 'vellum', 'daffodil'][Math.floor(q.tone * 6) % 6]);
after.system = (p, way) => {
  const { visit, systems, pickX, pickY } = p.sky, s = systems[visit.system];
  if (way !== 'readable') return;
  s.planets.forEach((q, n) => { if (q.gone !== true && q.lost !== true) wake(p, visit.system, n, inkOfWorld(q, p)); });
  s.planets.forEach((q, n) => { if (Number.isFinite(pickX[n])) glint(p, Math.floor(pickX[n]), Math.floor(pickY[n]), inkOfWorld(q, p), q.radius > 0.36 ? 2 : 1, 1); });
  void s;
};
/** A place in the camera's own numbers, in cells. */
const cellOf = (p, x, y, z) => { const c = p.sky.camera, [dx, dy, dz] = [x - c.x, y - c.y, z - c.z], d = dx * c.fx + dy * c.fy + dz * c.fz; return d <= 1e-9 ? null : { x: p.W / 2 + ((dx * c.rx + dy * c.ry + dz * c.rz) * c.focal) / d, y: p.H / 2 - ((dx * c.ux + dy * c.uy + dz * c.uz) * c.focal) / d, d }; };
after.arrive = (p, way) => {
  if (way !== 'readable') return;
  const { visit, systems, pickX, pickY, pickR, camera: c, sb } = p.sky, k = visit.system, n = visit.planet, q = systems[k].planets[n];
  const W = p.L.of('starfieldplus/whereabouts.ts'), U = p.L.of('starfieldplus/universe.ts'), T = p.L.of('starfieldplus/state.ts');
  const [X, Y, R] = [pickX[n], pickY[n], pickR[n]], ink = p.px[Math.floor(Y) * p.W + Math.floor(X)], here = W.planetPlace(p.sky, k, n, { x: 0, y: 0, z: 0 }), at = { x: 0, y: 0, z: 0 };
  U.placeOnOrbit(q, T.simTime(p.sky), at);
  const l = Math.hypot(at.x, at.y, at.z), sun = [-at.x / l, -at.y / l, -at.z / l], dot = (a, b, d) => sun[0] * a + sun[1] * b + sun[2] * d;
  const [lx, ly, lz] = [dot(c.rx, c.ry, c.rz), -dot(c.ux, c.uy, c.uz), -dot(c.fx, c.fy, c.fz)];
  // Its moons' ways round, as far out from it as they are from a world its true size; and each moon a point of light.
  const { moonPick } = p.L.of('starfieldplus/draw-lists.ts');
  for (let m = 0; m < moonPick.n; m += 1) {
    const [mk, mp, no, mx, my, off] = moonPick.at.slice(m * 6, m * 6 + 6);
    if (mk !== k || mp !== n) continue;
    const moon = q.moons[no], v = { x: 0, y: 0, z: 0 };
    for (let a = 0; a < 1; a += 0.004) {
      U.placeOnOrbit(moon, (a * 2 * Math.PI) / Math.abs(moon.n), v);
      const s = off / Math.max(1e-9, Math.hypot(v.x, v.y, v.z)), o = cellOf(p, here.x + v.x * s, here.y + v.y * s, here.z + v.z * s);
      if (o !== null && (Math.round(a * 250) & 1) === 0) lay(p, Math.floor(o.x), Math.floor(o.y), ink, 0.55);
    }
    glint(p, Math.floor(mx), Math.floor(my), p.dye('white'), 1, 0.9);
  }
  // Small, but lit as hard as it is: a white day, a black night, and its air alight along the edge toward its sun.
  const r = Math.max(2, R);
  for (let y = Math.floor(Y - r - 3); y <= Y + r + 3; y += 1) for (let x = Math.floor(X - r - 3); x <= X + r + 3; x += 1) {
    const [dx, dy] = [(x + 0.5 - X) / r, (y + 0.5 - Y) / r], d2 = dx * dx + dy * dy;
    if (d2 <= 1) { const mu = dx * lx + dy * ly + Math.sqrt(1 - d2) * lz; put(p, x, y, mu > 0.25 ? mix(ink, rgb(255, 255, 255), Math.min(0.5, mu)) : mu > 0 ? mix(rgb(10, 12, 24), ink, 0.6) : rgb(10, 12, 24)); }
    else { const d = Math.sqrt(d2), side = (dx * lx + dy * ly) / d / Math.max(0.2, Math.hypot(lx, ly)); soft(p, x, y, p.dye('light-blue'), (0.35 + 0.65 * Math.max(0, side)) * Math.exp(-(d - 1) * r / 1.3)); }
  }
  corners(p, Math.floor(X), Math.floor(Y), Math.ceil(r) + 7, p.dye('white'), 0.8);
};
/** Low over a world: its clouds where they truly are, some ten kilometres up, told by the shadow each lays beside itself and by its lit and its dark edge. */
after.orbit = (p, way) => {
  if (way !== 'readable') return;
  const TS = globalThis.__TS, { W, H } = p, whole = Uint32Array.from(p.px), t = p.sky.visit.terrain, C = p.L.of('starfieldplus/terrain/camera.ts');
  TS.noCloud = true; p.draw(); const bare = Uint32Array.from(p.px); TS.noCloud = undefined;
  const sun = p.L.of('starfieldplus/step-ground.ts').sunOver(p.sky, t), b = C.cameraBasis(t.c, { px: 0, py: 0, pz: 0, rx: 1, ry: 0, rz: 0, dx: 0, dy: 1, dz: 0, fx: 0, fy: 0, fz: 1 }), f = p.sky.camera.focal;
  const cloud = new Float32Array(W * H);
  for (let y = 0; y < H; y += 1) for (let x = 0; x < W; x += 1) { let n = 0; for (let j = -1; j <= 1; j += 1) for (let i = -1; i <= 1; i += 1) { const at = Math.min(H - 1, Math.max(0, y + j)) * W + Math.min(W - 1, Math.max(0, x + i)); if (whole[at] !== bare[at]) n += 1; } cloud[y * W + x] = n / 9; }
  // (A few lone cells that differ are the sea's own glitter, moved on by a picture.)
  const lone = (x, y) => { let n = 0, of = 0; for (let j = -5; j <= 5; j += 1) for (let i = -5; i <= 5; i += 1) if (x + i >= 0 && y + j >= 0 && x + i < W && y + j < H) { of += 1; if (whole[(y + j) * W + x + i] !== bare[(y + j) * W + x + i]) n += 1; } return n / of < 0.14; };
  /** How much cloud stands `far` (radii along the ground, toward the sun) from what is seen at a cell; -1: that is sky. */
  const look = (x, y, high) => {
    const [u, v] = [(x + 0.5 - W / 2) / f, (y + 0.5 - H / 2) / f], d = [0, 1, 2].map((i) => b[['fx', 'fy', 'fz'][i]] + u * b[['rx', 'ry', 'rz'][i]] + v * b[['dx', 'dy', 'dz'][i]]), l = Math.hypot(...d), o = [b.px, b.py, b.pz];
    const e = d.map((c) => c / l), m = e[0] * o[0] + e[1] * o[1] + e[2] * o[2], q = m * m - (o[0] ** 2 + o[1] ** 2 + o[2] ** 2) + 1;
    if (q < 0 || m > 0) return -1;
    const s = -m - Math.sqrt(q), g = o.map((c, i) => c + e[i] * s), up = Math.max(0.12, g[0] * sun[0] + g[1] * sun[1] + g[2] * sun[2]);
    const to = g.map((c, i) => c + ((sun[i] - up * c) / up) * high - o[i]), z = to[0] * b.fx + to[1] * b.fy + to[2] * b.fz;
    if (z <= 0) return 0;
    const [sx, sy] = [Math.floor(W / 2 + ((to[0] * b.rx + to[1] * b.ry + to[2] * b.rz) * f) / z), Math.floor(H / 2 + ((to[0] * b.dx + to[1] * b.dy + to[2] * b.dz) * f) / z)];
    return sx < 0 || sy < 0 || sx >= W || sy >= H ? cloud[y * W + x] : cloud[sy * W + sx];
  };
  const high = 0.022 / 11;
  for (let y = 0; y < H; y += 1) for (let x = 0; x < W; x += 1) {
    const i = y * W + x, own = cloud[i], over = look(x, y, high);
    p.px[i] = whole[i];
    if (over < 0) continue;
    const isCloud = whole[i] !== bare[i];
    if (isCloud && lone(x, y)) { p.px[i] = bare[i]; continue; }
    if (!isCloud) { if (over > 0.45 && own < 0.75) p.px[i] = mix(whole[i], rgb(6, 10, 26), 0.6 * over); }
    else if (look(x, y, high * 0.8) < 0.3) p.px[i] = rgb(255, 255, 255);
    else if (look(x, y, -high * 0.8) < 0.3) p.px[i] = mix(whole[i], rgb(70, 88, 130), 0.55);
  }
};
ways.ground = (TS, way) => { if (way === 'readable') TS.lit = 5; };
