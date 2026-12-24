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
after.galaxy = (p, way) => {
  if (way !== 'readable') return;
  const c = eye(p)(...['x', 'y', 'z'].map((k) => heartOf(p)[k]));
  crowd(p, { n: 1500, reach: 520, flat: 0.6, light: 0.55 });
  // The light of the crowd, falling off with no edge.
  for (let dy = -26; dy <= 26; dy += 1) for (let dx = -34; dx <= 34; dx += 1) soft(p, Math.floor(c.x) + dx, Math.floor(c.y) + dy, p.dye('vellum'), 0.95 / (1 + (dx * dx * 0.75 + dy * dy * 1.3) / 14) - 0.05, 7);
  glint(p, c.x, c.y, p.dye('white'), 2, 1);
};
after.heart = (p, way) => {
  if (way !== 'readable') return;
  const c = eye(p)(...['x', 'y', 'z'].map((k) => heartOf(p)[k]));
  crowd(p, { n: 1900, reach: 150, flat: 0.55, light: 0.6 });
  const [X, Y] = [Math.floor(c.x), Math.floor(c.y)];
  for (let dy = -30; dy <= 30; dy += 1) for (let dx = -60; dx <= 60; dx += 1) soft(p, X + dx, Y + dy, p.dye('vellum'), 0.9 / (1 + (dx * dx * 0.5 + dy * dy * 1.6) / 9) - 0.045, 8);
  glint(p, X, Y, p.dye('white'), 1, 1);
};
