/**
 * EDGES, a bench: one border between wood and dry grass, seen straight from above at five heights (a cell is 120 m, 24 m, 5 m, 1 m, 0.2 m),
 * drawn four ways side by side, the same land, light and inks in all. Nothing on the site reads it.
 *   NOW     the wood's share mixed into the ink; bends down to 6 km, then none until patches of another field from 24 m down (as the code does today, imitated)
 *   CUT     one field, a noise at every size, cut where it passes nought; a wave comes in from four cells long
 *   GRAIN   the share as a dither laid on the land: each square of the ground is one or the other
 *   CAUSES  what decides is water, shade and soil at every size; near by, trees that stand or don't
 * It also measures: cells that are neither one nor the other, crumbs, how well a picture agrees with the next nearer one, what flips in a step of the way down.
 * Run: node Temp/edges/bench.cjs <folder for the pictures>
 */
const fs = require('node:fs');
const path = require('node:path');
const OUT = process.argv[2] || 'Temp/edges/out';
const W = 380;
const H = 250;
const CELLS = [120, 24, 5, 1, 0.2];
const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
const ease = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const hash = (i, j, s) => { let x = Math.imul(i, 0x9e3779b1) ^ Math.imul(j, 0x85ebca6b) ^ Math.imul(s, 0xc2b2ae35); x = Math.imul(x ^ (x >>> 15), 0x2c1b3c6d); x = Math.imul(x ^ (x >>> 12), 0x297a2d39); return ((x ^ (x >>> 15)) >>> 0) / 4294967296; };
/** A smooth noise, about -1 to 1. */
const noise = (x, y, s) => {
  const i = Math.floor(x); const j = Math.floor(y); const u = x - i; const v = y - j;
  const g = (a, b) => { const t = hash(i + a, j + b, s) * Math.PI * 2; return Math.cos(t) * (u - a) + Math.sin(t) * (v - b); };
  const p = u * u * u * (u * (u * 6 - 15) + 10); const q = v * v * v * (v * (v * 6 - 15) + 10);
  const a = g(0, 0); const b = g(1, 0); const c = g(0, 1); const d = g(1, 1);
  return 1.5 * (a + (b - a) * p + (c + (d - c) * p - a - (b - a) * p) * q);
};
/** How much of a thing `size` long is told where a cell is `cell` wide: none under four cells, all from eight. */
const told = (size, cell) => ease(4, 8, size / cell);

// THE LAND: hills with valleys in them at every size from 14 km down to 60 m, all from one sum.
// (size, how much its water counts, seed: the smaller a reason the less it counts, or the border would be all crumbs.)
const VALLEYS = [[14000, 0.15, 11], [4100, 0.1, 12], [1150, 0.066, 13], [330, 0.044, 14], [95, 0.026, 15]];
const line = (x, y, size, s) => noise(x / size + 0.35 * noise(x / size / 0.6, y / size / 0.6, s + 50), y / size + 0.35 * noise(x / size / 0.6 + 9, y / size / 0.6, s + 51), s);
/** A valley's floor is where the noise passes nought: 1 on its line, 0 on the ridge. `low` is its mean, kept where it is too small to be seen. */
const LOW = 0.3;
const floorOf = (n) => Math.exp(-((n / 0.17) ** 2));
/** Plates of soil: each corner of the ground belongs to the nearest seed; its worth is one for the whole plate, so its rim is crisp. */
function plate(x, y, size, s) {
  const X = x / size + 0.18 * noise(x / size / 0.3, y / size / 0.3, s + 60); const Y = y / size + 0.18 * noise(x / size / 0.3 + 5, y / size / 0.3, s + 61);
  const i = Math.floor(X); const j = Math.floor(Y); let best = 9; let worth = 0;
  for (let b = -1; b <= 1; b += 1) for (let a = -1; a <= 1; a += 1) { const d = (i + a + hash(i + a, j + b, s) - X) ** 2 + (j + b + hash(i + a, j + b, s + 1) - Y) ** 2; if (d < best) { best = d; worth = hash(i + a, j + b, s + 2) * 2 - 1; } }
  return worth;
}
/** How far the climate is on the wood's side: wetter to the west, by a slow way of some 30 km. */
const trend = (x, y) => -x / 60000 + 0.1 * noise(x / 21000, y / 21000, 3) + 0.05 * noise(x / 9000, y / 9000, 4);
/** What a place offers a wood, by its causes; each as far as a cell of `cell` can tell it, else its mean. */
function offer(x, y, cell) {
  let m = trend(x, y);
  for (const [size, much, s] of VALLEYS) {
    // (By how WIDE the floor is, a fifth of the valley, and not by the valley's own size: else it comes in as a hair.)
    const k = told(size * 0.22, cell); if (k <= 0) continue;
    const n = line(x, y, size, s); const e = size * 0.06;
    const north = (line(x, y + e, size, s) ** 2 - n * n) / 0.12; // (The slope away from the sun keeps its water.)
    m += k * much * ((floorOf(n) - LOW) * 1.25 + 0.55 * clamp(north, -1, 1));
  }
  for (const [size, much, s] of [[1700, 0.05, 21], [260, 0.04, 22], [48, 0.036, 23]]) { const k = told(size * 0.5, cell); if (k > 0) m += k * much * plate(x, y, size, s); }
  return m;
}
/** The same share, told by a noise with no cause: five sizes between. */
function rag(x, y, cell, from, to) { let m = 0; for (let size = from, much = 0.17, s = 31; size >= to; size /= 2.6, much *= 0.8, s += 1) { const k = told(size, cell); if (k > 0) m += k * much * noise(x / size, y / size, s); } return m; }

// LIGHT: a low sun from the north-west, the same for all four.
function light(x, y, cell) { let l = 0; for (const [size, , s] of VALLEYS) { const k = told(size * 0.5, cell); if (k <= 0) continue; const e = Math.max(size * 0.03, cell); l += k * (Math.abs(line(x + e, y + e, size, s)) - Math.abs(line(x - e, y - e, size, s))) * 1.15; } return clamp(1 - l, 0.62, 1.2); }
const INK = { wood: [44, 84, 60], floor: [70, 84, 52], crown: [58, 106, 62], bush: [104, 126, 66], grass: [173, 172, 98], dry: [203, 178, 118], stone: [168, 152, 130] };
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

/** Trees, bushes and tufts, for every way alike once they can be seen: a site to each square; it stands where the place offers enough. `where(x, y)` says what it offers. */
const SORTS = [{ every: 6.4, wide: [1.5, 4.1], need: -0.012, slack: 0.15, ink: 'crown', high: 9, s: 41 }, { every: 3.1, wide: [0.55, 1.15], need: -0.06, slack: 0.14, ink: 'bush', high: 1.6, s: 45 }, { every: 0.75, wide: [0.1, 0.27], need: -0.2, slack: 0.3, ink: 'grass', high: 0.3, s: 49 }, { every: 1.3, wide: [0.07, 0.3], need: 0.02, slack: -0.35, ink: 'stone', high: 0.15, s: 53 }];
function things(x, y, cell, where) {
  let top = null; let shade = false;
  for (const T of SORTS) {
    if ((T.wide[1] * 2) / cell < 2.5) continue;
    const grown = ease(2.5, 5, (T.wide[1] * 2) / cell);
    const reach = Math.ceil((T.wide[1] + T.high * 1.7) / T.every);
    const i = Math.floor(x / T.every); const j = Math.floor(y / T.every);
    for (let b = -reach; b <= 1; b += 1) for (let a = -reach; a <= 1; a += 1) {
      const I = i + a; const J = j + b; const X = (I + hash(I, J, T.s)) * T.every; const Y = (J + hash(I, J, T.s + 1)) * T.every; const r0 = T.wide[0] + (T.wide[1] - T.wide[0]) * hash(I, J, T.s + 2);
      const dx = x - X; const dy = y - Y; const far = T.high * 1.7 + r0; if (dx < -r0 || dy < -r0 || dx > far || dy > far) continue;
      const along = (dx + dy) * 0.7071; const across = Math.abs(dx - dy) * 0.7071; const r = r0 * grown;
      const on = Math.hypot(dx, dy) < r * (1 + 0.16 * noise(Math.atan2(dy, dx) * 1.6 + I, J, 9)); const under = along > 0 && along < T.high * 1.7 && across < r * 0.85;
      if (!on && !under) continue;
      const o = where(X, Y, I, J, T.s) - T.need; if (T.slack > 0 ? o + (hash(I, J, T.s + 3) - 0.5) * T.slack < 0 : -o < hash(I, J, T.s + 3) * 0.5) continue;
      if (on) { const lit = 1 - 0.34 * clamp((dx + dy) / (1.6 * r), -1, 1); if (top === null || T.high > top.high) top = { ink: mix(INK[T.ink], T.ink === 'crown' ? INK.wood : INK.crown, hash(I, J, 7) * (T.ink === 'crown' ? 0.75 : 0.3)), lit, high: T.high }; } else if (top === null || T.high > top.high) shade = true;
    }
    if (top !== null) break;
  }
  return { top, shade };
}

const WAYS = {
  NOW(x, y, cell) {
    const m = trend(x, y) + rag(x, y, Math.max(cell, 1), 40000, 6000) + (cell <= 6 ? 0.2 * (told(24, cell) * noise(x / 24, y / 24, 71) + 0.6 * told(6, cell) * noise(x / 6, y / 6, 72)) + 0.12 * noise(x / 900, y / 900, 73) : 0);
    return { share: ease(-0.16, 0.16, m), m };
  },
  CUT(x, y, cell) { const m = trend(x, y) + rag(x, y, cell, 14000, 12); return { share: m > 0 ? 1 : 0, m }; },
  GRAIN(x, y, cell) { const m = trend(x, y); const side = 2.4 * 2 ** Math.max(0, Math.ceil(Math.log2((3 * cell) / 2.4))); const i = Math.floor(x / side); const j = Math.floor(y / side); return { share: m + 0.26 * (hash(i, j, 81) * 2 - 1) > 0 ? 1 : 0, m }; },
  CAUSES(x, y, cell) { const m = offer(x, y, cell); return { share: m > 0 ? 1 : 0, m }; },
};
const names = Object.keys(WAYS);
const kept = (f) => { const all = new Map(); return (x, y, I, J, s) => { const k = `${I},${J},${s}`; let v = all.get(k); if (v === undefined) { v = f(x, y); all.set(k, v); } return v; }; };
const near = { NOW: kept((x, y) => WAYS.NOW(x, y, 0.2).m), CUT: kept((x, y) => WAYS.CUT(x, y, 0.2).m), GRAIN: kept((x, y) => { const g = WAYS.GRAIN(x, y, 0.2); return g.share > 0.5 ? 0.06 : g.m - 0.12; }), CAUSES: kept((x, y) => offer(x, y, 0.2)) };

/** The middle of every picture: where, along the way east, the causes' own border lies at the finest. */
const MID = {}; for (const [way, f] of [['CUT', (x) => WAYS.CUT(x, 0, 1).m], ['CAUSES', (x) => offer(x, 0, 1)]]) { let best = 0; let bend = 9; for (let x = -8000; x < 16000; x += 20) { const a = f(x - 160); const b = f(x + 160); const m = f(x); if (a > 0.02 && b < -0.02 && Math.abs(m) < bend) { bend = Math.abs(m); best = x; } } MID[way] = best; } MID.NOW = MID.CUT; MID.GRAIN = MID.CUT; let CX = 0;
const share = {}; const pictures = {};
for (const way of names) CELLS.forEach((cell, c) => {
  CX = MID[way];
  const px = Buffer.alloc(W * H * 3); const kind = new Float32Array(W * H); const close = cell <= 1.2;
  for (let j = 0; j < H; j += 1) for (let i = 0; i < W; i += 1) {
    const x = CX + (i + 0.5 - W / 2) * cell; const y = (j + 0.5 - H / 2) * cell; const s = WAYS[way](x, y, cell); kind[j * W + i] = s.share;
    const open = mix(INK.dry, INK.grass, ease(-0.3, -0.02, s.m)); const belt = way === 'CAUSES' && s.m > -0.07 && s.m <= 0 && !close ? 0.55 : 0;
    let ink = mix(mix(open, INK.bush, belt), close ? INK.floor : INK.wood, way === 'NOW' ? s.share : s.share);
    let l = light(x, y, cell);
    if (!close && cell <= 24 && way !== 'NOW' && s.share < 0.5) for (let d = 1; d * cell < 24; d += 1) if (WAYS[way](x - d * cell * 0.7, y - d * cell * 0.7, cell).share > 0.5) { l *= 0.66; break; }
    if (close) { const t = things(x, y, cell, near[way]); if (t.top) { ink = t.top.ink; l = t.top.lit; } else if (t.shade) { ink = mix(ink, [38, 48, 66], 0.42); } }
    for (let k = 0; k < 3; k += 1) px[(j * W + i) * 3 + k] = clamp(ink[k] * l, 0, 255);
  }
  share[`${way}:${c}`] = kind; pictures[`${way}:${c}`] = px;
});

// THE MEASURES.
const said = [];
for (const way of names) {
  CX = MID[way]; const row = { way, middle: CX };
  row.neither = CELLS.map((_, c) => { let n = 0; for (const v of share[`${way}:${c}`]) if (v > 0.1 && v < 0.9) n += 1; return Math.round((100 * n) / (W * H)); });
  row.crumbs = CELLS.map((_, c) => { const k = share[`${way}:${c}`]; const seen = new Uint8Array(W * H); let small = 0; for (let p = 0; p < W * H; p += 1) { if (seen[p]) continue; const me = k[p] > 0.5; const todo = [p]; seen[p] = 1; let n = 0; let rim = false; while (todo.length) { const q = todo.pop(); n += 1; const i = q % W; const j = (q - i) / W; if (i === 0 || j === 0 || i === W - 1 || j === H - 1) rim = true; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const I = i + a; const J = j + b; if (I < 0 || J < 0 || I >= W || J >= H) continue; const r = J * W + I; if (!seen[r] && k[r] > 0.5 === me) { seen[r] = 1; todo.push(r); } } } if (n < 9 && !rim) small += 1; } return small; });
  // A picture against the mean of the next nearer one, over the ground both show.
  row.agree = CELLS.slice(1).map((cell, c) => { const big = share[`${way}:${c}`]; const f = CELLS[c] / cell; let same = 0; let all = 0; for (let j = 0; j < H; j += 1) for (let i = 0; i < W; i += 1) { const x = (i + 0.5 - W / 2) * CELLS[c]; const y = (j + 0.5 - H / 2) * CELLS[c]; if (Math.abs(x) > (W / 2 - f) * cell || Math.abs(y) > (H / 2 - f) * cell) continue; let sum = 0; let n = 0; for (let b = 0; b < 5; b += 1) for (let a = 0; a < 5; a += 1) { const I = Math.floor((x + ((a - 2) * CELLS[c]) / 5) / cell + W / 2); const J = Math.floor((y + ((b - 2) * CELLS[c]) / 5) / cell + H / 2); sum += share[`${way}:${c + 1}`][J * W + I] ?? 0; n += 1; } same += 1 - Math.abs(big[j * W + i] - (way === 'NOW' ? sum / n : sum / n > 0.5 ? 1 : 0)); all += 1; } return Math.round((100 * same) / all); });
  // One step of the way down, a fiftieth nearer: how many places of the ground change their kind (a border may, a patch may not).
  row.flips = CELLS.map((cell) => { let n = 0; const all = 6000; for (let k = 0; k < all; k += 1) { const x = CX + (hash(k, 1, 91) - 0.5) * W * cell; const y = (hash(k, 2, 91) - 0.5) * H * cell; if (Math.abs(WAYS[way](x, y, cell).share - WAYS[way](x, y, cell * 0.98).share) > 0.5) n += 1; } return +((1000 * n) / all).toFixed(1); });
  said.push(row); console.log(JSON.stringify(row));
}

const sharp = require('sharp');
(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const gap = 10; const cap = 30; const top = 34; const SW = gap + CELLS.length * (W + gap); const SH = top + names.length * (H + cap) + gap; const parts = [];
  let svg = `<svg width="${SW}" height="${SH}" xmlns="http://www.w3.org/2000/svg"><style>text{font-family:monospace;fill:#e8e2d0}</style>`;
  CELLS.forEach((cell, c) => { svg += `<text x="${gap + c * (W + gap)}" y="22" font-size="15">a cell is ${cell} m, the picture ${cell * W >= 1000 ? `${Math.round((cell * W) / 1000)} km` : `${Math.round(cell * W)} m`}</text>`; });
  for (let n = 0; n < names.length; n += 1) { const y = top + n * (H + cap); const r = said[n]; svg += `<text x="${gap}" y="${y + 18}" font-size="15" font-weight="bold">${n} ${names[n]}</text>`; CELLS.forEach((_, c) => { svg += `<text x="${gap + c * (W + gap) + (c ? 0 : 90)}" y="${y + 18}" font-size="12">neither ${r.neither[c]}% crumbs ${r.crumbs[c]} flips ${r.flips[c]}${c ? ` agrees ${r.agree[c - 1]}%` : ''}</text>`; }); for (let c = 0; c < CELLS.length; c += 1) parts.push({ input: pictures[`${names[n]}:${c}`], raw: { width: W, height: H, channels: 3 }, left: gap + c * (W + gap), top: y + 24 }); }
  await sharp({ create: { width: SW, height: SH, channels: 3, background: '#0b0d10' } }).composite([...parts, { input: Buffer.from(`${svg}</svg>`), left: 0, top: 0 }]).png().toFile(path.join(OUT, 'ways.png'));
  fs.writeFileSync(path.join(OUT, 'measures.json'), JSON.stringify(said, null, 1));
})();
