// PAPER FITS: what somebody left on the land. PEOPLE: fields, a path (the only straight edges on a world are made by somebody). HAND: a valley filled with water and a
// heap of sand poured, just now (a fresh edge) or a while ago (the edge gone, reed come to the water).
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; const norm = (v) => { const l = Math.hypot(...v); return v.map((x) => x / l); };
const hash = (a, b) => { let h = Math.imul(a | 0, 374761393) ^ Math.imul(b | 0, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
function marks(land, spot, ahead, id, which) {
  const A = ahead, B = [spot[1] * A[2] - spot[2] * A[1], spot[2] * A[0] - spot[0] * A[2], spot[0] * A[1] - spot[1] * A[0]];
  const at = (a, b) => norm(spot.map((v, i) => v + A[i] * a + B[i] * b)); const F = 6e-5;
  // The village: the gentlest open ground beside the river that the camera looks at.
  let best = null, top = -Infinity;
  if (which.includes('people')) for (let a = -0.002; a < 0.011; a += 0.0004) for (let b = -0.007; b < 0.007; b += 0.0004) {
    let score = 0, wet = 0; for (let k = 0; k < 13; k += 1) { const r = k === 0 ? 0 : k < 7 ? 0.0007 : 0.0014, an = k * 1.0472; const q = at(a + r * Math.cos(an), b + r * Math.sin(an)); const h = land.h(q, F); const line = land.line(q, F); if (h <= 0) { score -= 3; continue; } if (line > -1e-4) wet += 1; const m = land.kind(q, F); score += (m === 3 ? 1 : m === 5 ? 0.7 : m === 1 ? 0.4 : m === 6 ? 0.2 : -0.6) - Math.min(1.5, land.slope(q, F) / 16); }
    score += wet > 0 && wet < 4 ? 2 : wet === 0 ? -1 : -3; score -= Math.hypot(a - 0.003, b) * 220; if (score > top) { top = score; best = [a, b]; }
  }
  // The hand: the lowest ground of the valley ahead, filled to a level; a heap beside it.
  let pool = null, heap = null;
  if (which.includes('hand')) { let low = Infinity; for (let a = 0.002; a < 0.01; a += 0.0003) for (let b = -0.004; b < 0.004; b += 0.0003) { const h = land.h(at(a, b), F); if (h < low) { low = h; pool = [a, b, h]; } } let d = -Infinity; for (let a = pool[0] - 0.001; a < pool[0] + 0.004; a += 0.0003) for (let b = -0.006; b < 0.006; b += 0.0003) { const e = Math.abs(Math.hypot(a - pool[0], b - pool[1]) - 0.0042); const v = -land.slope(at(a, b), F) / 12 - e * 900 - Math.abs(b) * 60; if (v > d) { d = v; heap = [a, b]; } } }
  const old = which.includes('later');
  const NAME = { best, pool, heap }; const turn = 0.5, ct = Math.cos(turn), st = Math.sin(turn);
  return {
    NAME,
    /** The land as the hand left it. */
    h: (q, h) => { if (heap === null) return h; const a = dot(q, A) - heap[0], b = dot(q, B) - heap[1]; const d = Math.hypot(a, b) / (old ? 0.0021 : 0.0017); return d < 1 ? h + (old ? 0.055 : 0.1) * (old ? (1 - d * d) ** 2 : (1 - d) * 1.35) : h; },
    kind: (q, h, slope, fp, slant, was, river) => {
      const a = dot(q, A), b = dot(q, B); if (dot(q, spot) < 0.9) return -1; const two = 2.1 * fp * slant;
      if (pool !== null) {
        const d = Math.hypot(a - pool[0], b - pool[1]); const level = pool[2] + 0.05; if (d < 0.0042 && h < level) return id.WATER;
        if (d < 0.0044 && !old && h < level + Math.max(0.0015, slope * two)) return id.NEW; if (d < 0.0048 && old && h < level + 0.006 && slope < 40) return id.MARSH;
        const e = Math.hypot(a - heap[0], b - heap[1]), R = old ? 0.0021 : 0.0017; if (e < R) return old && e > R * 0.72 ? id.CRUST : id.SAND; if (!old && e < R + two) return id.NEW;
      }
      if (best !== null && !river && was !== id.ROCK && was !== id.SNOW && h > 0) {
        const x = (a - best[0]) * ct + (b - best[1]) * st, y = -(a - best[0]) * st + (b - best[1]) * ct;
        // (The path: out of the village both ways along the valley, in straight reaches.)
        const reach = [[-0.006, 0.0022], [-0.0032, 0.0006], [0, 0], [0.0026, 0.0003], [0.0052, 0.0017], [0.0085, 0.0012]]; let path = Infinity; for (let i = 0; i + 1 < reach.length; i += 1) { const [x0, y0] = reach[i], [x1, y1] = reach[i + 1]; const lx = x1 - x0, ly = y1 - y0; const t = Math.max(0, Math.min(1, ((x - x0) * lx + (y - y0) * ly) / (lx * lx + ly * ly))); path = Math.min(path, Math.hypot(x - x0 - lx * t, y - y0 - ly * t)); }
        if (path < Math.max(1.05 * fp * slant, 1.6e-5)) return id.PATH;
        const U = 5.2e-4, V = 3.4e-4; const i = Math.floor(x / U), j = Math.floor(y / V); const far = Math.hypot(x / 0.0021, y / 0.0015);
        if (far < 1.25 && slope < 24) { const r = hash(i + 50, j + 50); const edge = Math.min(x - i * U, (i + 1) * U - x, y - j * V, (j + 1) * V - y); const cx = (i + 0.5) * U, cy = (j + 0.5) * V; if (Math.hypot(cx / 0.0021, cy / 0.0015) < 0.72 + 0.4 * r && edge > Math.max(0.55 * fp * slant, 1e-5)) return r < 0.42 ? id.FIELD : r < 0.75 ? id.FIELD2 : id.SOIL; if (Math.hypot(cx / 0.0021, cy / 0.0015) < 0.72 + 0.4 * r) return id.GRASS; }
      }
      return -1;
    },
    /** Lamps by night: where the village's houses would stand. */
    lamps: best === null ? [] : [[0.2, 0.3], [-0.5, 0.15], [0.7, -0.2], [-0.15, -0.55], [1.3, 0.35], [-1.2, 0.6]].map(([a, b]) => { const x = a * 5e-4, y = b * 3.4e-4; return at(best[0] + x * ct - y * st, best[1] + x * st + y * ct); }),
  };
}
module.exports = { marks };
