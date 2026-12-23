/* THE PICTURE: each column of the screen walks the land once from near to far and lays paper sheets, cut walls, water and shade. No graphics card is asked. */
function makeEye(N) {
  const SHEET = 2, TALL = 1.9, BASE = -4; // unit sheets to one drawn sheet; cells a unit sheet is tall; how deep the block goes, in unit sheets
  const E = { W: 0, Hh: 0, turn: 4.05, dist: 1130, tip: 0.7, tx: N / 2, ty: N / 2, tz: 4, px: null };
  // Inks: rock, soil, sand, wet earth, dry grass, grass, wood, needle wood, reed, ice, lava, crusted lava, new stone, ash, fire, wet sand, glass
  const INK = [[176, 140, 124], [150, 106, 78], [222, 186, 128], [104, 72, 58], [170, 176, 84], [122, 170, 62], [54, 122, 48], [44, 98, 78], [64, 146, 104], [222, 236, 248], [255, 150, 20], [196, 52, 20], [74, 62, 76], [70, 62, 62], [255, 206, 40], [186, 146, 96], [150, 214, 196], [184, 196, 206]];
  const KIN = INK.length, QS = 40;
  const pack = (r, g, b) => (255 << 24) | (Math.max(0, Math.min(255, b)) << 16) | (Math.max(0, Math.min(255, g)) << 8) | Math.max(0, Math.min(255, r));
  const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  const VIOLET = [58, 44, 104], WHITE = [255, 248, 232];
  // state: 0 top, 1 top in shade, 2 lit wall, 3 dark wall, 4 lit wall in shade, 5 lip
  const TONE = new Int32Array(KIN * QS * 6);
  for (let k = 0; k < KIN; k += 1) for (let q = 0; q < QS; q += 1) {
    const hot = k === 10 || k === 14;
    let c = INK[k];
    if (!hot) { c = mix(c, WHITE, Math.min(0.26, q * 0.022)); if (q & 1) c = c.map((v) => v * 0.955); }
    const shade = hot ? c.map((v) => v * 0.94) : mix(c.map((v) => v * 0.6), VIOLET, 0.34);
    const lit = mix(c, WHITE, hot ? 0.3 : 0.5), dark = hot ? c.map((v) => v * 0.8) : mix(c.map((v) => v * 0.6), VIOLET, 0.26);
    [c, shade, lit, dark, mix(dark, shade, 0.5), mix(c, WHITE, 0.34)].forEach((v, s) => { TONE[(k * QS + q) * 6 + s] = pack(...v); });
  }
  const SEA = [[128, 190, 192], [92, 158, 178], [62, 122, 160], [42, 88, 138], [32, 62, 112]];
  const SEAT = new Int32Array(SEA.length * 3);
  SEA.forEach((c, i) => { SEAT[i * 3] = pack(...c); SEAT[i * 3 + 1] = pack(...mix(c.map((v) => v * 0.66), VIOLET, 0.3)); SEAT[i * 3 + 2] = pack(...mix(c, WHITE, 0.45)); });
  const CUT = [[122, 92, 92], [150, 214, 196], [112, 76, 58], [214, 178, 120], [230, 110, 20], [210, 228, 244], [62, 122, 160]];
  const CUTT = new Int32Array(CUT.length * 4);
  CUT.forEach((c, i) => { for (let s = 0; s < 4; s += 1) CUTT[i * 4 + s] = pack(...c.map((v) => v * (s & 2 ? 0.72 : 1) * (s & 1 && i === 0 ? 0.88 : 1))); });
  const RINGC = pack(255, 240, 0), RINGD = pack(26, 21, 37);

  E.size = (W, H) => { E.W = W; E.Hh = H; E.img = new ImageData(W, H); E.px = new Int32Array(E.img.data.buffer); E.f = Math.min(W * 1.9, H * 3.35); };
  const frame = () => {
    const c = Math.cos(E.turn), s = Math.sin(E.turn), away = E.dist * Math.cos(E.tip), up = E.dist * Math.sin(E.tip);
    E.fx = c; E.fy = s; E.cx = E.tx - c * away; E.cy = E.ty - s * away; E.cz = E.tz * TALL + up; E.away = away;
    E.yh = E.Hh * 0.45 - (up * E.f) / away;
  };
  /** Where a place stands on the screen: [x, y, how far]. h in unit sheets. */
  E.at = (x, y, h) => { const a = x - E.cx, b = y - E.cy, t = a * E.fx + b * E.fy, r = -a * E.fy + b * E.fx; return [E.W / 2 + (r * E.f) / t, E.yh + ((E.cz - h * TALL) * E.f) / t, t]; };
  const span = (dx, dy) => {
    // Where the ray comes in over the block and where it leaves.
    let a = 1, b = 1e9; const lo = 0.02, hi = N - 1.02;
    if (Math.abs(dx) > 1e-9) { const p = (lo - E.cx) / dx, q = (hi - E.cx) / dx; a = Math.max(a, Math.min(p, q)); b = Math.min(b, Math.max(p, q)); } else if (E.cx < lo || E.cx > hi) return null;
    if (Math.abs(dy) > 1e-9) { const p = (lo - E.cy) / dy, q = (hi - E.cy) / dy; a = Math.max(a, Math.min(p, q)); b = Math.min(b, Math.max(p, q)); } else if (E.cy < lo || E.cy > hi) return null;
    return b > a ? [a, b] : null;
  };
  const THIN = 0.045;

  /** One column. With `want` >= 0 nothing is drawn: it returns the place seen at that height of the screen. */
  function column(sx, H, W, K, D, F, rim, want) {
    const px = E.px, SW = E.W, SH = E.Hh, f = E.f, yh = E.yh, cz = E.cz;
    const u = (sx + 0.5 - SW / 2) / f, dx = E.fx - E.fy * u, dy = E.fy + E.fx * u;
    const s = span(dx, dy);
    if (s === null) return -1;
    let t = s[0]; const end = s[1];
    let X = E.cx + dx * t, Y = E.cy + dy * t;
    const read = (g) => { const i = X | 0, j = Y | 0, a = X - i, b = Y - j, k = j * N + i; return (g[k] * (1 - a) + g[k + 1] * a) * (1 - b) + (g[k + N] * (1 - a) + g[k + N + 1] * a) * b; };
    let low = Math.min(SH, Math.floor(yh + ((cz - BASE * TALL) * f) / t));
    if (low <= 0) return -1;
    // The cut side, its layers as they lie.
    {
      const side = X < 0.6 ? 2 : X > N - 1.6 ? 3 : Y < 0.6 ? 0 : 1;
      const p = Math.max(0, Math.min(N - 1, Math.round(side < 2 ? X : Y))), o = (side * N + p) * 7;
      const w = read(W), wet = w > THIN;
      const h = read(H), top = wet ? h + w : Math.ceil(h / SHEET) * SHEET;
      const y0 = Math.max(0, Math.floor(yh + ((cz - top * TALL) * f) / t));
      if (want >= 0) { if (want >= y0 && want < low) return (Y | 0) * N + (X | 0); }
      else {
        const lift = (wet ? 0 : top - h), dim = side < 2 ? 0 : 2;
        for (let y = y0; y < low; y += 1) {
          const z = (cz - ((y - yh) * t) / f) / TALL - lift;
          let m = 0; while (m < 6 && z > rim[o + m]) m += 1;
          if (m === 6 && !wet) m = 3;
          if (m === 6 && rim[o + 6] - rim[o + 5] < 0.001) m = 5;
          while (m > 0 && rim[o + m] - rim[o + m - 1] < 0.02) m -= 1;
          px[y * SW + sx] = CUTT[m * 4 + dim + (m === 0 ? (Math.floor(z / SHEET) & 1) : 0)];
        }
      }
      low = Math.min(low, y0);
    }
    let was = -99, wasWet = false, wasTone = 0, drew = false;
    { const h = read(H), w = read(W); was = w > THIN ? h + w : Math.ceil(h / SHEET) * SHEET; }
    let from = t;
    /** What stands at `at` along this column: the sheet's number, or -9 for water. */
    const levelAt = (at) => { X = E.cx + dx * at; Y = E.cy + dy * at; return read(W) > THIN ? -9 : Math.ceil(read(H) / SHEET); };
    let level = levelAt(t);
    while (t < end) {
      // A step is as long as the picture can show.
      const step = Math.max(0.4, Math.min(1, (t * t * 0.9) / (cz * f)));
      from = t; t += step; if (t > end) t = end;
      // An edge is found where it is, not where the step happened to fall: else it jumps to and fro as the view turns.
      let k = 0, a = 0, b = 0, h = 0, w = 0;
      for (let go = 0; go < 2; go += 1) {
        X = E.cx + dx * t; Y = E.cy + dy * t;
        const i = X | 0, j = Y | 0; a = X - i; b = Y - j; k = j * N + i;
        h = (H[k] * (1 - a) + H[k + 1] * a) * (1 - b) + (H[k + N] * (1 - a) + H[k + N + 1] * a) * b;
        const w0 = W[k], w1 = W[k + 1], w2 = W[k + N], w3 = W[k + N + 1];
        w = w0 + w1 + w2 + w3 === 0 ? 0 : (w0 * (1 - a) + w1 * a) * (1 - b) + (w2 * (1 - a) + w3 * a) * b;
        const now = w > THIN ? -9 : Math.ceil(h / SHEET);
        if (now === level || go === 1) { level = now; break; }
        let lo = from, hi = t;
        for (let m = 0; m < 4; m += 1) { const mid = (lo + hi) / 2; if (levelAt(mid) === level) lo = mid; else hi = mid; }
        // The ground so far is seen right up to its edge.
        if (want < 0 && drew) { let y1 = Math.floor(yh + ((cz - was * TALL) * f) / lo); if (y1 < 0) y1 = 0; for (let y = y1; y < low; y += 1) px[y * SW + sx] = wasTone; if (y1 < low) low = y1; }
        t = hi;
      }
      const near = (b > 0.5 ? k + N : k) + (a > 0.5 ? 1 : 0);
      const wet = w > THIN, lv = wet ? h + w : Math.ceil(h / SHEET) * SHEET;
      const y0f = yh + ((cz - lv * TALL) * f) / t;
      let y0 = Math.floor(y0f); if (y0 < 0) y0 = 0;
      const shade = D[near] > 40;
      let tone, wall = 0;
      const q = Math.max(0, Math.min(QS - 1, Math.round(lv / SHEET)));
      if (wet) { const d = w < 0.5 ? 0 : w < 1.3 ? 1 : w < 2.6 ? 2 : w < 4.4 ? 3 : 4; tone = SEAT[d * 3 + (shade ? 1 : 0)]; }
      else tone = TONE[(K[near] * QS + q) * 6 + (shade ? 1 : 0)];
      if (y0 < low) {
        if (want >= 0) { if (want >= y0) return near; low = y0; }
        else {
          if (lv > was + 0.3) {
            const v = F[near]; // (its kind and whether it is lit, read broad: see `walls` in land.js)
            wall = wet ? SEAT[2] : TONE[((v >> 1) * QS + q) * 6 + (v & 1 ? (shade ? 4 : 2) : 3)];
            let y1 = Math.ceil(yh + ((cz - was * TALL) * f) / t); if (y1 > low) y1 = low;
            for (let y = y0; y < y1; y += 1) px[y * SW + sx] = wall;
            for (let y = Math.max(y0, y1); y < low; y += 1) px[y * SW + sx] = drew ? wasTone : tone;
          } else for (let y = y0; y < low; y += 1) px[y * SW + sx] = tone;
          low = y0; drew = true;
        }
      } else if (want < 0 && lv < was - 0.3 && !wasWet && drew && !shade && low < SH) {
        // An edge that turns its wall away shows its lip.
        px[low * SW + sx] = TONE[(K[near] * QS + Math.min(QS - 1, q + 1)) * 6 + 5];
      }
      was = lv; wasWet = wet; wasTone = tone;
      if (low <= 0) break;
    }
    return -1;
  }
  E.draw = (L, ground) => { frame(); E.px.fill(ground); for (let x = 0; x < E.W; x += 1) column(x, L.H, L.W, L.K, L.D, L.F, L.rim, -1); };
  E.pick = (L, x, y) => { x |= 0; y |= 0; if (x < 0 || y < 0 || x >= E.W || y >= E.Hh) return -1; return column(x, L.H, L.W, L.K, L.D, L.F, L.rim, y); };
  E.topAt = (L, x, y) => { const i = Math.max(0, Math.min(N - 1, y | 0)) * N + Math.max(0, Math.min(N - 1, x | 0)); return L.W[i] > THIN ? L.H[i] + L.W[i] : Math.ceil(L.H[i] / SHEET) * SHEET; };
  E.dot = (x, y, c, s) => { x |= 0; y |= 0; for (let b = 0; b < s; b += 1) for (let a = 0; a < s; a += 1) { const X = x + a, Y = y + b; if (X >= 0 && Y >= 0 && X < E.W && Y < E.Hh) E.px[Y * E.W + X] = c; } };
  /** The rim of the hand, laid on the land. */
  E.ring = (L, cx, cy, r) => {
    const m = Math.max(28, Math.min(200, Math.round(r * 7)));
    for (let p = 0; p < m; p += 1) {
      const a = (p / m) * 6.2831853, x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r;
      if (x < 0 || y < 0 || x > N - 1 || y > N - 1) continue;
      const s = E.at(x, y, E.topAt(L, x, y));
      E.dot(s[0], s[1] + 1, RINGD, 2); E.dot(s[0], s[1], RINGC, p & 1 ? 1 : 2);
    }
  };
  E.pack = pack;
  return E;
}
if (typeof module !== 'undefined') module.exports = { makeEye };
