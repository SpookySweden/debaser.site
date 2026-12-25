// How the drawn water of a level 11 ground cuts the land into pieces a fire could run in (a first look, before the law): node Temp/fire-and-time/water-look.cjs
const { load, worldOf } = require('../terrain-readable/lib.cjs');
const { grower } = require('../who-lives-where/measure.cjs');
const path = require('node:path');
const L = load(); L.LIFE.GROWN.on = true;
const B = L.T.BIOME, W = 128; const OUT = process.argv[2];
const green = new Set([B.GRASS, B.SAVANNA, B.FOREST, B.BOREAL, B.JUNGLE, B.WETLAND]);
(async () => { for (const nth of [0, 1, 2, 4]) {
  const { w } = worldOf(L, 'temperate', nth); const net = L.T.makeRivers(w); L.T.bakeRiversSome(net, Infinity); const g = grower(L, w, net);
  const pts = L.T.fibonacci(700); let got = 0;
  for (let k = 0; k < 700 && got < 1; k += 1) { const m = (k * 263) % 700, q = [pts[m * 3], pts[m * 3 + 1], pts[m * 3 + 2]]; if (Math.abs(q[1]) > 0.7 || L.T.sample(w, ...q, 0.02, false) < 0.05) continue; L.T.climateAt(w, ...q, 0.1); if (L.T.CLIMATE[1] < 0.3 || L.T.CLIMATE[0] < 2 || L.T.CLIMATE[0] > 36) continue;
    L.TL.faceOf(...q); const [f, a, b] = L.TL.FA; const ci = Math.floor((a + 1) * 32), cj = Math.floor((b + 1) * 32); const kind = new Uint8Array(W * W), wet = new Uint8Array(W * W), n4 = W * 4, places = new Uint8Array(n4 * n4); const t0 = performance.now();
    for (let tj = 0; tj < 32; tj += 1) for (let ti = 0; ti < 32; ti += 1) { const t = g.tile(f, 11, ci * 32 + ti, cj * 32 + tj); for (let y = 0; y < 16; y += 1) for (let x = 0; x < 16; x += 1) places[(tj * 16 + y) * n4 + ti * 16 + x] = t.biome[y * 17 + x]; }
    const ms = performance.now() - t0; let wood = 0;
    for (let y = 0; y < W; y += 1) for (let x = 0; x < W; x += 1) { const seen = new Uint8Array(16); const at = (u, v) => places[(y * 4 + v) * n4 + x * 4 + u]; kind[y * W + x] = at(2, 2);
      for (let s = 0; s < 16; s += 1) { if (seen[s] || !L.T.isSea(at(s % 4, s >> 2))) continue; const st = [s]; seen[s] = 1; let sides = 0; while (st.length) { const c = st.pop(), u = c % 4, v = c >> 2; if (u === 0) sides |= 1; if (u === 3) sides |= 2; if (v === 0) sides |= 4; if (v === 3) sides |= 8; for (let dv = -1; dv <= 1; dv += 1) for (let du = -1; du <= 1; du += 1) { const nu = u + du, nv = v + dv; if (nu < 0 || nv < 0 || nu > 3 || nv > 3) continue; const e = nv * 4 + nu; if (!seen[e] && L.T.isSea(at(nu, nv))) { seen[e] = 1; st.push(e); } } } if (sides & (sides - 1)) wet[y * W + x] = 1; }
      if (!wet[y * W + x] && green.has(kind[y * W + x])) wood += 1; }
    if (wood < 0.5 * W * W) continue; got += 1;
    const seen = new Uint8Array(W * W), sizes = []; for (let s = 0; s < W * W; s += 1) { if (seen[s] || wet[s] || !green.has(kind[s])) continue; const st = [s]; seen[s] = 1; let n = 0; while (st.length) { const c = st.pop(); n += 1; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const x = c % W + dx, y = ((c / W) | 0) + dy; if (x < 0 || y < 0 || x >= W || y >= W) continue; const e = y * W + x; if (!seen[e] && !wet[e] && green.has(kind[e])) { seen[e] = 1; st.push(e); } } } sizes.push(n); }
    sizes.sort((p, q) => q - p); console.log(`world ${nth} face ${f} ${ci},${cj}: green ${(100 * wood / W / W).toFixed(0)}%, water cells ${(100 * wet.reduce((s, v) => s + v, 0) / W / W).toFixed(1)}%, pieces ${sizes.slice(0, 12).join(' ')} (${sizes.length}); baked in ${ms.toFixed(0)} ms`);
    if (OUT) { const px = Buffer.alloc(n4 * n4 * 3); for (let i = 0; i < n4 * n4; i += 1) { const v = places[i], c = L.T.isSea(v) ? [60, 120, 190] : wet[(((i / n4) | 0) >> 2) * W + ((i % n4) >> 2)] ? [90, 90, 130] : v === B.GRASS || v === B.SAVANNA ? [120, 160, 70] : v === B.BOREAL ? [26, 68, 64] : green.has(v) ? [44, 98, 48] : [176, 152, 120]; px.set(c, i * 3); } await require('sharp')(px, { raw: { width: n4, height: n4, channels: 3 } }).png().toFile(path.join(OUT, `water-${nth}.png`)); } } } })();
