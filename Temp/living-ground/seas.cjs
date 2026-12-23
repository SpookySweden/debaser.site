// THE SEAS THAT SHRINK: which seas of the site's own worlds lose more to the sun than their rivers bring, how high each once stood, and what it laid bare.
//   node Temp/living-ground/seas.cjs <a checkout of claude/land-by-rain-3> [--out folder]
// Each sea is judged by its own book: what falls on the land that drains to it against what the sun takes off it. A sea that is paid too little is shrinking, and once stood
// where its surface was as much larger as it is underpaid, but never over the lowest pass out of its basin.
const path = require('node:path'), fs = require('node:fs'); const ROOT = path.resolve(process.argv[2]); const at = process.argv.indexOf('--out'); const OUT = path.resolve(at < 0 ? 'Temp/living-ground/out/pan' : process.argv[at + 1]); fs.mkdirSync(OUT, { recursive: true });
const lib = require(path.join(ROOT, 'Temp/land-by-rain/lib.cjs')); const L = lib.load(); L.switch.GROWN.rain = true; const { T, ball, pieces } = L; const lines = []; const say = (t) => { console.log(t); lines.push(t); fs.writeFileSync(path.join(OUT, 'seas.txt'), lines.join('\n')); };
const clamp = (x, a, b) => (x < a ? a : x > b ? b : x), smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const NET = ball.NET, cells = 6 * NET * NET, size = new Float32Array(cells), nbr = new Int32Array(cells * 8); { const V = new Float64Array(3); for (let c = 0; c < cells; c += 1) { const i = c % NET, j = Math.floor(c / NET) % NET, f = Math.floor(c / (NET * NET)); const a = ((i + 0.5) / NET) * 2 - 1, b = ((j + 0.5) / NET) * 2 - 1, m = 1 + a * a + b * b; size[c] = (4 / (NET * NET)) / (m * Math.sqrt(m)); let k = 0; for (let y = -1; y <= 1; y += 1) for (let x = -1; x <= 1; x += 1) if (x || y) { T.facePoint(f, ((i + x + 0.5) / NET) * 2 - 1, ((j + y + 0.5) / NET) * 2 - 1, V); nbr[c * 8 + k++] = ball.cellAt(V[0], V[1], V[2]); } } }
/** What the sun takes off open water in a year, in the measure of rain (1: as much as falls on a rainforest). */
const thirst = (heat) => clamp(0.12 + 0.021 * heat, 0.04, 1.1);
const MOST = 4;

function seasOf(world) {
  const { h, own, rec, heat, wet } = world; const sea = new Int32Array(cells).fill(-1), list = [];
  for (let c = 0; c < cells; c += 1) { if (h[c] > 0 || sea[c] >= 0) continue; const s = { n: list.length, at: [c], area: 0, takes: 0, rain: 0, gets: 0, drains: 0, shore: 0, shoreWet: 0, pass: Infinity, basin: [], water: 0 }; sea[c] = s.n; for (let k = 0; k < s.at.length; k += 1) for (let d = 0; d < 8; d += 1) { const j = nbr[s.at[k] * 8 + d]; if (h[j] <= 0 && sea[j] < 0) { sea[j] = s.n; s.at.push(j); } } list.push(s); }
  const to = new Int32Array(cells).fill(-1); const root = (c) => { const way = []; let k = c; while (k >= 0 && to[k] < 0 && h[k] > 0) { way.push(k); k = rec[k]; if (way.length > 9000) return -1; } const r = k < 0 ? -1 : h[k] <= 0 ? sea[k] : to[k]; for (const w of way) to[w] = r; return r; };
  for (let c = 0; c < cells; c += 1) { if (h[c] <= 0) { const s = list[sea[c]]; to[c] = sea[c]; s.area += size[c]; s.takes += size[c] * thirst(heat[c]); s.water += size[c] * -Math.min(0, own[c]); continue; } const r = root(c); if (r < 0) continue; const s = list[r]; s.gets += size[c] * wet[c] * wet[c]; s.drains += size[c]; s.basin.push(c); }
  for (let c = 0; c < cells; c += 1) for (let d = 0; d < 8; d += 1) { const j = nbr[c * 8 + d]; if (to[j] === to[c]) { if (h[c] <= 0 && h[j] > 0) { list[to[c]].shore += Math.sqrt(size[c]) / 2.4; list[to[c]].shoreWet += wet[j]; list[to[c]].shoreN = (list[to[c]].shoreN ?? 0) + 1; } continue; } if (to[c] < 0) continue; list[to[c]].pass = Math.min(list[to[c]].pass, Math.max(h[c], h[j])); }
  for (const s of list) {
    // (What falls on the sea itself: as much as on its shores.)
    s.sky = s.area * (s.shoreWet / Math.max(1, s.shoreN ?? 0)); s.under = s.takes / Math.max(1e-9, s.gets + s.sky); s.grew = clamp(s.under, 1, MOST); s.stood = 0; if (s.grew < 1.15 || s.at.length < 2) continue;
    s.basin.sort((a, b) => h[a] - h[b]); let a = s.area, water = s.water; for (const c of s.basin) { if (a >= s.area * s.grew || h[c] >= s.pass) break; a += size[c]; s.stood = h[c]; } s.stood = Math.min(s.stood, s.pass); s.old = a; for (const c of s.basin) { if (h[c] >= s.stood) break; water += size[c] * (s.stood - h[c]); } water += s.area * s.stood; s.less = water / Math.max(1e-9, s.water); s.wide = (s.old - s.area) / Math.max(1e-6, s.shore);
  }
  return { list, to, sea };
}
const picks = [];
for (const [kind, many] of [['desert', 24], ['temperate', 16]]) {
  let some = 0, n = 0, bare = 0, land = 0; const wides = [], unders = [], stands = [];
  for (let k = 0; k < many; k += 1) { let w; try { w = lib.worldOf(L, kind, k); } catch { break; } if (!pieces.isGrown(w)) continue; n += 1; const world = pieces.whole(pieces.worldSteps(w)); const S = seasOf(world); const dry = S.list.filter((s) => s.stood > 0.004 && s.wide > 0.012);
    const seen = dry.filter((s) => s.wide > 0.03); if (seen.length) some += 1; for (const s of dry) { bare += s.old - s.area; wides.push(s.wide); unders.push(s.under); stands.push(s.stood); } for (let c = 0; c < cells; c += 1) if (world.h[c] > 0) land += size[c];
    const top = dry.sort((a, b) => (b.old - b.area) * Math.min(1, b.wide / 0.05) - (a.old - a.area) * Math.min(1, a.wide / 0.05))[0]; if (k < 10) say(`${kind} ${k}: ${S.list.length} seas, ${dry.length} have shrunk (${seen.length} to be seen from orbit)${top ? `; the greatest: now ${top.area.toFixed(3)} square radians, once ${(top.old / top.area).toFixed(1)} times as wide, stood ${top.stood.toFixed(3)} up (its pass ${top.pass.toFixed(3)}), laid bare ${top.wide.toFixed(3)} radians of shore, ${top.less.toFixed(1)} times less water; paid 1 of ${top.under.toFixed(1)}` : ''}`);
    if (top && top.wide > 0.03) picks.push({ kind, k, w, world, S, top, score: Math.min(top.wide, 0.12) * Math.min(1, top.area / 0.02) }); }
  const mid = (a, q = 0.5) => { const s = [...a].sort((x, y) => x - y); return s[Math.floor(s.length * q)] ?? 0; };
  say(`${kind.toUpperCase()}: ${some} of ${n} worlds have a dried shore to be seen from orbit; laid bare in all ${(100 * bare / land).toFixed(1)}% of their land; a shore's width, the middle ${mid(wides).toFixed(3)}, one in ten over ${mid(wides, 0.9).toFixed(3)} radians; stood up to ${mid(stands).toFixed(3)} (middle), ${mid(stands, 0.9).toFixed(3)}\n`);
}
(async () => {
  // A plan of four: the grown land, coarse and one step finer, with what the sea left, by one number: how far down from the old shore a place lies.
  const { makePan, square } = require('./pan.cjs'); const sharp = require('sharp'); T.snoise = L.of(path.join(lib.TERRAIN, 'noise.ts')).snoise; picks.sort((a, b) => b.score - a.score); const four = [...picks.filter((p) => p.kind === 'desert').slice(0, 2), ...picks.filter((p) => p.kind === 'temperate').slice(0, 1)]; const M = 640, rows = [];
  for (const [row, p] of four.entries()) {
    const { w, world, S, top } = p; const land = pieces.makeLand(w); land.world = world; const h1 = (q) => lib.heightAt(L, land, 1, q);
    const seaAt = (q) => { const c = ball.cellAt(q[0], q[1], q[2]); return S.to[c]; };
    const place = (q) => { const n = seaAt(q); const h = h1(q); if (h <= 0) return { zone: 'POOL', out: -1, mud: 0, toSalt: -1, water: -h }; const s = n >= 0 ? S.list[n] : null; if (!s || !(s.stood > 0)) return { zone: 'SHORE', out: 1, h, over: h, mud: 0, water: 0 };
      const f = 1 - h / s.stood; if (f <= 0) return { zone: 'SHORE', out: -f, h, over: h - s.stood, mud: 0, water: 0 };
      const e = f + 0.05 * T.snoise(w.hillNoise, q[0] * 34, q[1] * 34, q[2] * 34), strong = s.less; // (the ground near the last water is wet with brine: salt creeps up there and stays)
      const zone = e > 0.94 && strong > 1.6 ? 'PINK' : e > 0.8 ? 'SALT' : 'MUD'; return { zone, out: -f, h, mud: clamp((f - 0.12) / 0.6, 0, 1) ** 1.3, toSalt: 0.8 - e, water: 0, f, s }; };
    const P = makePan(T, w, { place }); const c0 = top.at.reduce((v, c) => [v[0] + world.at[c * 3], v[1] + world.at[c * 3 + 1], v[2] + world.at[c * 3 + 2]], [0, 0, 0]); const l0 = Math.hypot(...c0); const c = c0.map((v) => v / l0);
    // (Near: a place on the old floor.)
    let near = c, best = -1; for (const j of top.basin) { if (world.h[j] > top.stood) break; const v = 1 - Math.abs(1 - world.h[j] / top.stood - 0.6); const lat = Math.abs(world.at[j * 3 + 1]); if (lat < 0.8 && v > best) { best = v; near = [world.at[j * 3], world.at[j * 3 + 1], world.at[j * 3 + 2]]; } }
    for (const [col, [mid, half]] of [[c, 1.02], [c, Math.min(0.5, 0.12 + 1.4 * Math.sqrt(top.old))], [near, 0.09]].entries()) { const px = Buffer.alloc(M * M * 3), Q = square(mid, half, M), fp = 2 * half / M; for (let y = 0; y < M; y += 1) for (let x = 0; x < M; x += 1) { let q; const i = (y * M + x) * 3; if (col === 0) { const a = ((x + 0.5) / M * 2 - 1) * half, b = ((y + 0.5) / M * 2 - 1) * half, z = 1 - a * a - b * b; if (z <= 0) { px.set([8, 8, 12], i); continue; } q = mid.map((o, m) => o * Math.sqrt(z) + Q.e[m] * a + Q.n[m] * b); } else q = Q.q(x, y);
      const o = place(q); let k; if (o.zone === 'POOL') k = o.water > 0.25 ? [40, 74, 100] : o.water > 0.07 ? [58, 104, 118] : [110, 146, 146]; else if (o.zone === 'SHORE') { T.climateAt(w, q[0], q[1], q[2], o.h); const wet = T.CLIMATE[1]; k = wet > 0.42 ? [64, 104, 62] : wet > 0.26 ? [138, 146, 84] : [190, 148, 100]; } else if (o.zone === 'MUD') { const s = o.f * 5, t = s - Math.floor(s); k = [214 - 10 * (Math.floor(s) % 2), 184 - 10 * (Math.floor(s) % 2), 152 - 10 * (Math.floor(s) % 2)]; if (t < 0.1 && o.f < 0.7) k = [140, 98, 72]; if (P.crackAt(q, o, fp).v > -0.6 * fp) k = [112, 82, 66]; } else { k = o.zone === 'PINK' ? [214, 150, 156] : [240, 230, 218]; }
      const lit = col < 2 || o.zone === 'SHORE' ? (h1([q[0] + Q.e[0] * fp * 2, q[1] + Q.e[1] * fp * 2, q[2] + Q.e[2] * fp * 2].map((v) => v)) - (o.h ?? 0)) / (fp * 2) : 0; const sh = o.zone === 'POOL' ? 1 : clamp(1 + lit * (col === 0 ? 0.5 : 0.35), 0.62, 1.2); px.set(k.map((v) => clamp(Math.round(v * sh), 0, 255)), i); }
      rows.push({ input: await sharp(px, { raw: { width: M, height: M, channels: 3 } }).png().toBuffer(), left: col * (M + 8), top: row * (M + 8) }); }
    say(`drawn: ${p.kind} ${p.k}`);
  }
  await sharp({ create: { width: 3 * M + 16, height: four.length * (M + 8) - 8, channels: 3, background: '#000' } }).composite(rows).png().toFile(path.join(OUT, 'seas.png'));
})();
