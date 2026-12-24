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
  for (let dy = -7; dy <= 7; dy += 1) for (let dx = -9; dx <= 9; dx += 1) soft(p, Math.floor(cx) + dx, Math.floor(cy) + dy, ink, 0.95 * Math.exp(-((dx * 0.94 + dy * 0.34) ** 2 / 10 + (dy * 0.94 - dx * 0.34) ** 2 / 2.6)), 6);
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
function crowd(p, { n, reach, flat, light, seed = 5 }) {
  const see = eye(p), at = heartOf(p), random = seeded(seed), inks = ['vellum', 'salmon', 'white', 'candy', 'vellum'].map((d) => p.dye(d));
  for (let k = 0; k < n; k += 1) {
    const r = reach * Math.exp(-5.2 * random()), th = random() * Math.PI * 2, u = random() * 2 - 1, s = Math.sqrt(1 - u * u);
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
    lay(p, x, y, p.dye('candy'), 1);
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) lay(p, x + dx, y + dy, p.dye('brilliant-pink'), 0.6);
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
    const swell = 0.42 / (1 + (dx * dx * 0.55 + dy * dy * 1.5) / 60), core = 0.75 / (1 + (dx * dx + dy * dy * 1.6) / 2.2);
    // The dust of all the arms between, in front of it: a ragged gap along the middle where the light does not come through.
    const lane = dy - 2.5 + 5 * (wave(x / 23, 9) - 0.5) + 2 * (wave(x / 7, 11) - 0.5), gap = Math.exp(-((lane / (1.3 + 1.6 * wave(x / 13, 5))) ** 2)) * (1 - 0.75 * Math.exp(-((far / 3) ** 2)));
    // (Redder the more dust it has come through, white only at the very middle.)
    const ink = mix(p.dye('salmon'), p.dye('vellum'), Math.min(1, swell * 1.6 + core + 0.25));
    soft(p, x, y, ink, (river + swell) * (1 - 0.92 * gap) + core, 8);
  }
  crowd(p, { n: 2600, reach: 190, flat: 0.5, light: 0.5 });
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
after.arrive = (p, way) => {
  if (way !== 'readable') return;
  const { visit, systems, pickX, pickY, pickR } = p.sky, n = visit.planet, q = systems[visit.system].planets[n];
  wake(p, visit.system, n, inkOfWorld(q, p), 0.8);
  corners(p, Math.floor(pickX[n]), Math.floor(pickY[n]), Math.ceil(pickR[n]) + 5, p.dye('white'), 0.8);
};
ways.orbit = (TS, way) => { if (way === 'readable') TS.shadow = 1; };
ways.ground = (TS, way) => { if (way === 'readable') TS.lit = 5; };
