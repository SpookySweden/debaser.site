// PAPER FITS: what somebody left on the land. PEOPLE: fields and a path (the only straight edges on a world are made by somebody). HAND: rock dropped across a river, and the
// lake that fills behind it: just now (NEW edges), or a while ago (green on the rock, marsh round the water).
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; const norm = (v) => { const l = Math.hypot(...v); return v.map((x) => x / l); };
const hash = (a, b) => { let h = Math.imul(a | 0, 374761393) ^ Math.imul(b | 0, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
function marks(land, spot, ahead, id, which) {
  const A = ahead, B = [spot[1] * A[2] - spot[2] * A[1], spot[2] * A[0] - spot[0] * A[2], spot[0] * A[1] - spot[1] * A[0]];
  const at = (a, b) => norm(spot.map((v, i) => v + A[i] * a + B[i] * b)); const F = 8e-5; const ground = land.h, NAME = {};
  let best = null, dam = null, level = 0, lake = null; const D = 0.0024, TOP = 0.17, STEP = 1.3e-4, S = 190;
  if (which.includes('people')) {
    let top = -Infinity;
    for (let a = -0.004; a < 0.008; a += 0.0007) for (let b = -0.014; b < 0.002; b += 0.0007) {
      let score = 0, wet = 0; for (let k = 0; k < 19; k += 1) { const r = k === 0 ? 0 : k < 7 ? 0.0014 : 0.0028, an = k * 1.0472; const q = at(a + r * Math.cos(an), b + r * Math.sin(an)); const h = ground(q, F); if (h <= 0) { score -= 3; continue; } if (land.line(q, F) > -2e-4) wet += 1; const m = land.kind(q, F); score += (m === 3 || m === 5 ? 1 : m === 1 ? 0.3 : -0.4) - Math.min(2, land.slope(q, 8e-4) / 12); }
      score += (wet > 0 && wet < 5 ? 3 : wet === 0 ? 0 : -4) - Math.hypot(a - 0.001, b + 0.0095) * 420; if (score > top) { top = score; best = [a, b]; }
    }
    NAME.village = best;
  }
  const raised = (a, b, h) => { const d = Math.hypot((a - dam[0]) * 1.25, b - dam[1]) / D; return d < 1 ? Math.max(h, h + (dam[2] + TOP - h) * Math.min(1, (1 - d) * 2.2) * (d < 1 ? 1 : 0)) : h; };
  if (which.includes('hand')) {
    let low = Infinity; for (let b = -0.005; b < 0.005; b += 0.0002) { const h = ground(at(0.0065, b), F); if (h < low) { low = h; dam = [0.0065, b, h]; } }
    // The lake: all the ground joined to the river's bed above the rock that lies under its level; the highest level at which none runs out past the rock.
    const H = new Float32Array(S * S); for (let j = 0; j < S; j += 1) for (let i = 0; i < S; i += 1) { const a = dam[0] + (i - 40) * STEP, b = dam[1] + (j - S / 2) * STEP; H[j * S + i] = raised(a, b, ground(at(a, b), F)); }
    let start = -1, l = Infinity; for (let j = S / 2 - 30; j < S / 2 + 30; j += 1) { const i = 40 + Math.round((D * 1.15) / STEP); if (H[j * S + i] < l) { l = H[j * S + i]; start = j * S + i; } }
    for (level = dam[2] + 0.12; level > l + 0.01; level -= 0.008) {
      const seen = new Uint8Array(S * S), st = [start]; seen[start] = 1; let out = false, count = 0; while (st.length && !out) { const c = st.pop(), x = c % S, y = (c / S) | 0; count += 1; if (x < 34 || x > S - 3 || y < 2 || y > S - 3) { out = x < 34 || count > 9000; if (out) break; continue; } for (const e of [c + 1, c - 1, c + S, c - S]) if (!seen[e] && H[e] < level) { seen[e] = 1; st.push(e); } } if (!out) { lake = seen; NAME.lake = count; break; }
    }
    NAME.dam = dam; NAME.level = level;
  }
  const old = which.includes('later'); const turn = 0.5, ct = Math.cos(turn), st = Math.sin(turn);
  const inLake = (a, b) => { const i = Math.round((a - dam[0]) / STEP) + 40, j = Math.round((b - dam[1]) / STEP) + S / 2; if (i < 2 || j < 2 || i > S - 3 || j > S - 3) return 0; let n = 0; for (let y = -2; y < 3; y += 1) for (let x = -2; x < 3; x += 1) n += lake[(j + y) * S + i + x]; return n; };
  const U = 1.35e-3, V = 1e-3, RX = 0.0042, RY = 0.0034;
  return {
    NAME, level: () => level,
    h: (q, h) => { if (dam === null || dot(q, spot) < 0.9) return h; return raised(dot(q, A), dot(q, B), h); },
    kind: (q, h, slope, fp, slant, was, river) => {
      if (dot(q, spot) < 0.9) return -1; const a = dot(q, A), b = dot(q, B), two = 2.2 * fp * slant;
      if (dam !== null) {
        const near = lake === null ? 0 : inLake(a, b); if (near > 0 && h < level) return id.WATER;
        const d = Math.hypot((a - dam[0]) * 1.25, b - dam[1]); if (d < D) return old ? (d < D * 0.45 ? id.ROCK : id.GRASS) : id.ROCK;
        if (!old && lake !== null) for (let k = 0; k < 8; k += 1) { const u = a + two * Math.cos(k * 0.7854), v = b + two * Math.sin(k * 0.7854); if (inLake(u, v) > 12) { const p = at(u, v); if (raised(u, v, ground(p, F)) < level) return id.NEW; } } if (near > 0 && old && h < level + 0.012) return id.MARSH;
        if (!old && d < D + two) return id.NEW;
      }
      if (best !== null && !river && was !== id.ROCK && was !== id.SNOW && h > 0) {
        const x = (a - best[0]) * ct + (b - best[1]) * st, y = -(a - best[0]) * st + (b - best[1]) * ct;
        const reach = [[-0.009, 0.0032], [-0.0048, 0.0009], [0, 0], [0.0042, 0.0004], [0.0085, 0.0027], [0.014, 0.0019]]; let way = Infinity; for (let i = 0; i + 1 < reach.length; i += 1) { const [x0, y0] = reach[i], [x1, y1] = reach[i + 1]; const lx = x1 - x0, ly = y1 - y0; const t = Math.max(0, Math.min(1, ((x - x0) * lx + (y - y0) * ly) / (lx * lx + ly * ly))); way = Math.min(way, Math.hypot(x - x0 - lx * t, y - y0 - ly * t)); }
        if (Math.hypot(x / RX, y / RY) < 1.12 && way < Math.max(1.05 * fp * slant ** 0.8, 2e-5)) return id.PATH;
        const i = Math.floor(x / U), j = Math.floor(y / V), cx = (i + 0.5) * U, cy = (j + 0.5) * V, r = hash(i + 50, j + 50);
        if (slope < 60 && Math.hypot(cx / RX, cy / RY) < 0.75 + 0.35 * r) { const edge = Math.min(x - i * U, (i + 1) * U - x, y - j * V, (j + 1) * V - y); if (edge < Math.max(0.6 * fp * slant ** 0.5, 1.5e-5)) return id.GRASS; if (i === 0 && j === -1) return id.CRUST; return r < 0.45 ? id.FIELD : r < 0.78 ? id.FIELD2 : id.SOIL; }
      }
      return -1;
    },
    /** Lamps by night, on the empty place where houses would stand. */
    lamps: best === null ? [] : [[0.25, -0.3], [0.7, -0.35], [0.4, -0.7], [0.8, -0.75], [0.15, -0.8]].map(([a, b]) => { const x = a * U, y = b * V; return at(best[0] + x * ct - y * st, best[1] + x * st + y * ct); }),
  };
}
module.exports = { marks };
