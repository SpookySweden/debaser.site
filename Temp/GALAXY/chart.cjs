/*
 * THE MAP OVER THE LIGHT, from what the site already works out for every galaxy (`skeleton.ts`, `chart.ts`): its anchor suns, its trunks along the arms, its lanes, the part nobody has charted.
 *   `built`  : faint, part of the galaxy itself: the anchors stand out as suns, the road is a thread in the dark lane, the uncharted part lies in the dark.
 *   `layer`  : a map laid over it by a key.
 */
'use strict';
const { lib } = require('../THE-VIEW/load.cjs'), { D, mix, clamp } = require('./looks.cjs');
function mapOf(g, built) {
  const K = lib('cyclical/skeleton.ts'), L = lib('cyclical/layout.ts'), sk = K.skeletonOf(g.kind, g.seed, L.RADIUS[g.kind], g.spec.heart?.r ?? L.heartRadius(g.kind, g.seed)), chart = built.structure.chart, suns = built.systems, R = L.RADIUS[g.kind];
  // The trunks go along the arms as the arms do, a little inside their line: in the dark lane.
  const roads = sk.trunks.flatMap((t) => t.runs.map((run) => { const pts = []; for (let i = 0; i + 1 < run.length; i += 1) { const a = sk.seats[run[i]], b = sk.seats[run[i + 1]], ra = Math.hypot(a.x, a.z), rb = Math.hypot(b.x, b.z); for (let k = 0; k <= 24; k += 1) { const r = ra + ((rb - ra) * k) / 24, th = L.armAngle(sk.arms, t.arm, Math.max(r, 1), 1) + 0.075; pts.push([(r * Math.cos(th)) / R, 0, (r * Math.sin(th)) / R]); } } return { arm: t.arm, lead: t.arm === sk.lead, pts }; }));
  const lanes = []; for (let i = 0; i < chart.a.length; i += 1) if (chart.kind[i] !== 2 && chart.a[i] < chart.core && chart.b[i] < chart.core) lanes.push([chart.a[i], chart.b[i], chart.kind[i]]);
  return { sk, chart, suns, roads, lanes, R, anchors: chart.anchors.filter((k) => !chart.hidden.includes(k)), rough: (x, y, z) => sk.roughAt(x * R, y * R, z * R) };
}
const RED = D.lightRed, GOLD = D.gold;
/** `how`: { built: 0 to 1, layer: 0 to 1 }. Gives the marks a sheet writes beside (names are text on the page, never dots). */
function lay({ rgb, w, h, put, s, built, g }, how, eye = 0) {
  const m = mapOf(g, built), { built: B = 0, layer: A = 0 } = how, cam = s.cam, names = [], at = (x, y, z) => { const p = s.at(x, y, z); return p && p.x >= 0 && p.y >= 0 && p.x < w && p.y < h ? p : null; };
  // Where a dot's line meets the disc.
  const place = (x, y) => { const a = (x + 0.5 - w / 2) / cam.focal, b = (h / 2 - y - 0.5) / cam.focal, d = [0, 1, 2].map((k) => cam.f[k] + a * cam.r[k] + b * cam.u[k]), t = -cam.from[1] / d[1]; return t > 0 ? [cam.from[0] + d[0] * t, cam.from[2] + d[2] * t] : null; };
  if (m.sk.uncharted || A > 0) for (let y = 0; y < h; y += 1) for (let x = 0; x < w; x += 1) {
    const q = place(x, y), i = (y * w + x) * 3; if (!q) continue; const r = Math.hypot(q[0], q[1]); if (r > 1.12) { if (A && !eye) for (let k = 0; k < 3; k += 1) rgb[i + k] *= 1 - 0.35 * A; continue; }
    const far = Math.hypot(q[0] - cam.from[0], q[1] - cam.from[2], cam.from[1]), low = eye ? clamp((cam.from[1] / far - 0.07) / 0.1) : 1, u = r > 0.2 && low > 0 ? m.rough(q[0], 0, q[1]) * low : 0;
    if (A > 0) { for (let k = 0; k < 3; k += 1) rgb[i + k] *= 1 - 0.42 * A * low; if (u > 0.5 && r < 1.02) { for (let k = 0; k < 3; k += 1) rgb[i + k] *= 0.45; if ((x + y) % 4 === 0) for (let k = 0; k < 3; k += 1) rgb[i + k] = Math.max(rgb[i + k], [0.2, 0.06, 0.09][k] * A); } }
    if (B > 0 && u > 0) for (let k = 0; k < 3; k += 1) rgb[i + k] *= 1 - 0.38 * B * u;
    if (A > 0 && r < 1.02 && u > 0.5) { const q2 = place(x + 1, y), q3 = place(x, y + 1); if ((q2 && m.rough(q2[0], 0, q2[1]) <= 0.5) || (q3 && m.rough(q3[0], 0, q3[1]) <= 0.5)) if ((x + 2 * y) % 3 === 0) put(x, y, RED, 0.9 * A); }
  }
  for (const road of m.roads) { let last = -9, gone = 0; for (let i = 0; i + 1 < road.pts.length; i += 1) { const a = s.at(...road.pts[i]), b = s.at(...road.pts[i + 1]); if (!a || !b) continue; const n = Math.max(1, Math.ceil(Math.hypot(a.x - b.x, a.y - b.y))); for (let k = 0; k < n; k += 1) { gone += 1; const x = a.x + ((b.x - a.x) * k) / n, y = a.y + ((b.y - a.y) * k) / n, dim = m.rough(...road.pts[i]) > 0.5 ? 0 : 1; if (gone - last >= (A > 0 ? 2 : 3)) { last = gone; if (A > 0) put(x, y, road.lead ? GOLD : D.amber, 0.95 * A * dim); else put(x, y, D.nectar, (road.lead ? 0.5 : 0.36) * B * dim); } } } }
  if (A > 0 && how.net !== false) for (const [p, q, kind] of m.lanes) if (kind !== 0) { const a = m.suns[p], b = m.suns[q], u = s.at(a.x / m.R, a.y / m.R, a.z / m.R), v = s.at(b.x / m.R, b.y / m.R, b.z / m.R); if (!u || !v) continue; const n = Math.ceil(Math.hypot(u.x - v.x, u.y - v.y)); if (n > (eye ? 60 : 90)) continue; for (let k = 0; k <= n; k += 1) if (k % 3 === 0) put(u.x + ((v.x - u.x) * k) / n, u.y + ((v.y - u.y) * k) / n, D.observatoryQuiet, 0.42 * A); }
  m.anchors.forEach((k, n) => { const v = m.suns[k], p = at(v.x / m.R, v.y / m.R, v.z / m.R); if (!p) return; const c = mix(D.vellum, v.heat > 0.6 ? D.lightBlue : D.amber, 0.35), glow = Math.max(B, A);
    put(p.x, p.y, D.white, glow); for (let j = -3; j <= 3; j += 1) for (let i = -3; i <= 3; i += 1) { const d = Math.hypot(i, j); if (d > 0 && d < 3.3) put(p.x + i, p.y + j, c, glow * (i === 0 || j === 0 ? 0.85 : 0.5) * Math.exp(-d * 0.62)); }
    if (A > 0) for (const r of [5, 7]) for (let q = 0; q < 40; q += 1) if (q % 3 === 0) put(p.x + r * Math.cos((q / 40) * 6.283), p.y + r * Math.sin((q / 40) * 6.283), GOLD, 0.85 * A); names.push({ name: v.name, x: p.x, y: p.y, anchor: true, n, away: Math.hypot(v.x / m.R - cam.from[0], v.y / m.R - cam.from[1], v.z / m.R - cam.from[2]) * 50600 }); });
  const ly = 101200 / 2, mark = (text, x, y, z, extra = {}) => { const p = at(x, y, z); if (p) names.push({ name: text, x: p.x, y: p.y, ...extra }); };
  if (A > 0) { const heart = at(0, 0, 0); if (heart) names.push({ name: 'THE HEART', x: heart.x, y: heart.y }); const L = lib('cyclical/layout.ts'), words = ['LEAD ARM', 'SECOND ARM', 'THIRD ARM']; let n = 1; m.sk.arms.each.forEach((e, k) => { const r = 0.8 * e.reach, th = L.armAngle(m.sk.arms, k, r * m.R, 1); mark(k === m.sk.lead ? words[0] : words[n++], r * Math.cos(th), 0, r * Math.sin(th), { arm: true }); });
    if (m.sk.uncharted) { let sx = 0, sz = 0, c = 0; for (let a = 0; a < 200; a += 1) for (let r = 0.3; r < 1; r += 0.05) { const X = r * Math.cos(a * 0.0314), Z = r * Math.sin(a * 0.0314); if (m.rough(X, 0, Z) > 0.6) { sx += X; sz += Z; c += 1; } } if (c) mark(m.sk.words, sx / c, 0, sz / c, { red: true }); } }
  return { names, words: m.sk.words, anchors: m.anchors.length, bar: ly };
}
module.exports = { mapOf, lay };
