// Where on the worlds grass and bare ground are nearly as good as each other, how steep it is there (broadly), how wide the belt is in waves. Numbers only.
const { load, worldOf } = require('../terrain-readable/lib.cjs');
const L = load(); L.LIFE.GROWN.on = true;
const { KINDS, groundOf, smooth } = L.LIFE;
const need = (x, n) => (x <= n[0] || x >= n[3] ? 0 : smooth(n[0], n[1], x) * (1 - smooth(n[2], n[3], x)));
const worth = (k, heat, wet, soil, s) => { const K = KINDS[k]; return need(heat, K.heat) * need(wet, K.wet) * need(soil, K.soil) * (1 - smooth(K.steep * 0.75, K.steep * 1.25, s)) * (0.55 + 0.45 * K.height); };
const pts = L.T.fibonacci(16000); const DRY = { stream: 0, lake: 0, sea: 0, up: 1, run: () => 1, fp: 0.001 };
const q = (a, f) => a.length ? [...a].sort((x, y) => x - y)[Math.floor(f * (a.length - 1))] : NaN;
for (const [kind, nth] of [['temperate', 0], ['temperate', 1], ['temperate', 2], ['temperate', 4], ['temperate', 9], ['temperate', 14], ['ocean', 0], ['desert', 0], ['eye', 0], ['ice', 0]]) {
  let w; try { w = worldOf(L, kind, nth).w; } catch { continue; }
  let land = 0, belt = 0, hot = 0; const S = [], S8 = [], turn = []; const O = L.PL ?? require('module');
  for (let n = 0; n < 16000; n += 1) {
    const p = [pts[n * 3], pts[n * 3 + 1], pts[n * 3 + 2]]; const h = L.T.sample(w, ...p, L.T.BIOME_FOOTPRINT, true); if (h < 0) continue; land += 1;
    const slope = L.T.slopeOfOut(); const b = L.T.biomeAt(w, ...p, h, slope * 3, 0.5, DRY); const B = L.T.BIOME; if (![B.GRASS, B.SAVANNA, B.HOT_DESERT, B.COLD_DESERT].includes(b)) continue;
    const s = slope * 2.35e-4 / 0.0012; const { wet, soil } = groundOf(L.T.CLIMATE[1] * 1.25, s, DRY); const g = worth(2, L.T.CLIMATE[0], wet, soil, s), c = Math.max(0.16, worth(0, L.T.CLIMATE[0], wet, soil, s));
    if (Math.abs((g - c) / (g + c)) > 0.35) continue; belt += 1; if (L.T.CLIMATE[0] >= 20) hot += 1; S.push(slope); L.T.sample(w, ...p, 0.01, true); S8.push(L.T.slopeOfOut());
  }
  console.log(kind, nth, `land ${land}, belt ${(100 * belt / land).toFixed(1)}% of it, hot ${(100 * hot / belt).toFixed(0)}%, slope at 0.004: ${[0.1, 0.25, 0.5, 0.75, 0.9].map((f) => q(S, f).toFixed(4)).join(' ')} | at 0.01: ${[0.1, 0.25, 0.5, 0.75, 0.9].map((f) => q(S8, f).toFixed(4)).join(' ')}`);
}
