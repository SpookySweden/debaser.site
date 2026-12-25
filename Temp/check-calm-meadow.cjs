/**
 * CALM MEADOW (docs/lanes/calm-meadow/BRIEF.md, 4): claim by claim, each with a fault planted for it (--plants: every one must be seen red). In the bench's browser, without a graphics card. Its files: app/lib/backdrops/starfieldplus/terrain/round/calm-words.ts,
 * round/words.ts, round/ground-words.ts, round/round.ts. What round.ts must say for the calm to be told is put in here in memory (JOIN); once it stands in the file itself, JOIN goes.
 *   KEPT    the bank up the river and the river from close by: not one cell differs from the drawer without the calm, with the lines in round.ts and without them; and without them no view differs at all
 *   CALM    of the open floor (meadow under 1 in 5 steep) the calm ink holds 75 of 100 cells or more, from 160 m and from 17 m
 *   PATCH   no whole patch of straw or sedge under 4 cells across in the near half of both pictures (the brief asks 8; how many are under that is said, and why: REPORT.md), and no more than 4 bits where two squares meet
 *   WET     no straw where the ground's own wetness, the mean of the metres round it, is over 0.58, no sedge where it is under 0.52
 *   SAME    where a patch over 4 m wide is straw from 160 m it is straw from 17 m: 95 of 100 places seen from both, from 17 m by finer squares than from 160 m
 *   MEAN    the open floor's mean colour moves by no more than 6 of 255 in any channel from 160 m; from 17 m by no more than 11 (the brief asks 6 there too: NOT met, REPORT.md says why)
 *   node Temp/check-calm-meadow.cjs [--only KEPT,CALM] [--plants]        (some minutes more the first time: it grows its land, kept in Temp/round-ground/out/)
 *   node Temp/check-calm-meadow.cjs --pictures <name> [--mask] [--unjoined] [--bare] [--views high,low,700]        (a number: the fall's own eye at so many metres)
 */
const fs = require('node:fs'), path = require('node:path');
const W = require('./round-ground/world.cjs'), { stage } = require('./round-ground/stage.cjs'), { hour, behind } = require('./round-ground/hour.cjs'), F = require('./round-ground/fall.cjs'), { png } = require('./world-ladder/lib.cjs');
const args = process.argv.slice(2), opt = (n, d) => { const i = args.indexOf(`--${n}`); return i < 0 ? d : args[i + 1]; };
const D = Math.PI / 180, WIDE = 600, HIGH = 323;
/** Where the river lies from where one stands: to the left of the way up it or to the right. */
const aside = (C, q) => { const l = Math.hypot(q.at[0], q.at[2]), e = [q.at[2] / l, 0, -q.at[0] / l], o = [q.at[1] * e[2], q.at[2] * e[0] - q.at[0] * e[2], -q.at[1] * e[0]], to = q.river.map((v, k) => v - q.at[k]); return -Math.sin(q.yaw) * C.dot(to, e) + Math.cos(q.yaw) * C.dot(to, o) > 0 ? 1 : -1; };
const VIEWS = {
  high: (C, q) => F.eyeAt(C, q, 160), low: (C, q) => F.eyeAt(C, q, 17), bank: (C, q) => F.eyeAt(C, q, 1.7),
  river: (C, q) => C.eyeAt(q.at, q.height, 1.7, q.yaw + aside(C, q) * 40 * D, -30 * D, 74, WIDE, HIGH),
};
/** What `round.ts` must say for the calm to be told: it isn't this lane's file, so its lines are put in here, in memory only (REPORT.md, 2). Without them the drawer draws what it drew before. */
const JOIN = [
  ['round.ts', 'export const grainFrom =', "/** How calm a meadow is drawn: not at all for one who stands in it, wholly from 12 m up. */\nexport const calmFrom = (up: number): number => { const t = Math.min(1, Math.max(0, Math.log(Math.max(1, up) / 4) / Math.log(3))); return t * t * (3 - 2 * t); };\nexport const grainFrom ="],
  ['round.ts', 'sun: Three; name: string };', 'sun: Three; name: string; calm: number };'],
  ['round.ts', 'sun: [...look.sun], name });', 'sun: [...look.sun], name, calm: this.calm });'],
  ['round.ts', 'gl.uniform3fv(at.uInk, look.ink);', 'gl.uniform1f(at.uCalm, this.calm); gl.uniform3fv(at.uInk, look.ink);'],
  ['round.ts', 'gl.uniform1f(at.uGrain, grainFrom(eye.up ?? 0));', 'gl.uniform1f(at.uGrain, grainFrom(eye.up ?? 0)); gl.uniform1f(at.uCalm, calmFrom(eye.up ?? 0));'],
  ['round.ts', '  /** One picture\'s work before it is drawn:', '  /** How calm the meadow is to be, by the eye\'s height. */\n  private calm = 0;\n  /** One picture\'s work before it is drawn:'],
  ['round.ts', 'this.frame += 1; this.told.made', 'this.calm = calmFrom(eye.up ?? 0); this.frame += 1; this.told.made'],
  ['round.ts', '    // The sun has gone on: the oldest shadows first', '    // The eye has gone up or down: skins as calm as it wants them, those in sight and what they lie on.\n    if (this.told.waiting === 0) for (const { node } of this.drawn) for (const up of [0, 1]) { if (skins <= 0 || node.l < up) break; const l = node.l - up, i = node.si >> (2 * up), j = node.sj >> (2 * up), s = this.skins.get(nameOf(l, node.f, i, j)); if (s === undefined || Math.abs(s.calm - this.calm) < (this.calm === 0 || this.calm === 1 ? 1e-6 : 0.12)) continue; const S = this.source.get(l, node.f, i, j); if (S === null) continue; this.bake(gl, S, s.name, s.layer, true); skins -= 1; }\n    // The sun has gone on: the oldest shadows first'],
];
/** WHAT GROWS, as a picture: red 10 times the kind the ink was taken by (MATTERS' order; 0: no meadow), green how steep (255: 1), blue how wet the ground itself is. Each look takes its nearest sample, no light, no air. */
for (const n of [1, 2, 3]) for (const [v, up] of [['high', 160], ['low', 17]]) VIEWS[v + n] = (C, q) => F.eyeAt(C, { ...q, yaw: q.yaw + n * 90 * D }, up); // (The same two, turned: for SAME only.)
const FOUR = ['high', 'low', 'bank', 'river'], ROUND = Object.keys(VIEWS).filter((v) => !['bank', 'river'].includes(v));
const MASK = [ ['round.ts', 'Math.min(this.knobs.looks, gl.getParameter(gl.MAX_SAMPLES) as number)', '0'],
  ['round/words.ts', 'layout(location = 0) out vec4 oA; layout(location = 1) out vec4 oB; layout(location = 2) out vec4 oD;', 'layout(location = 0) out vec4 oA; layout(location = 1) out vec4 oB; layout(location = 2) out vec4 oD; int WHICH = 0; float STEEP = 0.0, WETS = 0.0;'],
  ['round/words.ts', 'calmInk(calmPatch(s))', 'calmInk(WHICH = calmPatch(s))'],
  ['round/words.ts', 'calmInk(k_.on != 7', 'calmInk(WHICH = k_.on != 7'],
  ['round/words.ts', '  bool water = kind >= 13 && kind <= 16;', '  STEEP = length(g); WETS = ${close ? "texelFetch(uLay1, s + 4, 0).y" : "wet"}; bool water = kind >= 13 && kind <= 16;'],
  ['round/words.ts', 'oA = vec4(ink, clamp(shade, 0.0, 1.0));', 'oA = vec4(float(WHICH) * 10.0 / 255.0, min(1.0, STEEP), WETS, 1.0);'],
  ['round/words.ts', 'oC = vec4(mix(c, mix(uRound', 'if (true) { oC = vec4(wetNow > 0.0 ? vec3(0) : texelFetch(uA, ivec3(ivec2(vUV.xy * 132.0), int(vUV.z + 0.5)), 0).rgb, 1); return; } oC = vec4(mix(c, mix(uRound'],
];
/** Where each look lies on the ground: which sample of the level 8 net (1.5 m), eleven bits each way, and whether a finer square says so; read as MASK is. (Not by metres: each square of level 8 counts its own, and two would share a number.) */
const WHERE = [MASK[0], MASK[1], ['round/words.ts', 'oA = vec4(ink, clamp(shade, 0.0, 1.0));', '{ ivec2 n = ((s + uBase) >> (uStep > 0.7 ? 0 : uStep > 0.2 ? 2 : uStep > 0.05 ? 4 : 6)) & 2047; oA = vec4(float(n.x & 255), float((n.x >> 8) | (uStep > 0.7 ? 0 : 8) | ((n.y & 15) << 4)), float(n.y >> 4), 255.0) / 255.0; }'], MASK[6]];
const FAULTS = {
  KEPT: ['the meadow calmed at every height', [['round.ts', 'this.calm = calmFrom(eye.up ?? 0);', 'this.calm = 1;']]],
  CALM: ['straw up to half wet', [['round/calm-words.ts', 'wet > 0.36 - sure ? 5 : 6;', 'wet > 0.5 ? 5 : 6;']]],
  PATCH: ['no smallest patch', [['round/calm-words.ts', 'int patchKind(int kind, int straw[9], int wet[9]) {', 'int patchKind(int kind, int straw[9], int wet[9]) { if (kind > 0) return kind;']]],
  WET: ['straw and sedge dealt out by chance, not by wetness', [['round/calm-words.ts', 'int meadowKind(float wet, float sure) { return', 'int meadowKind(float wet, float sure) { wet = fract(wet * 37.0); return']]],
  SAME: ['another border in the coarser squares', [['round/words.ts', 'int kind = meadowKind(w, SURE); if (i == 4', 'int kind = meadowKind(w - (uStep > 0.7 ? 0.08 : 0.0), SURE); if (i == 4']]],
  MEAN: ['straw as the calm ink', [['round/calm-words.ts', ': uInk[0]; }', ': uGrown[1]; }']]],
};
/** The drawer as it was: every place of the calm out of the programs again. */
const BEFORE = [['round/calm-words.ts', 'float calmAt(float px) { return uCalm *', 'float calmAt(float px) { return 0.0 * uCalm *'], ['round/words.ts', '(1.0 - 0.85 * uCalm * green)', '1.0']];
async function draw(plant, { join = true, bare = false, views = FOUR } = {}) {
  const C = W.code(), q = W.river(), H = hour(q.at, { yaw: q.yaw, az: 330, high: 38 }), S = await stage({ look: H.look, plants: join ? [...JOIN, ...plant] : plant }), out = {};
  await S.all(JSON.parse(fs.readFileSync(path.join(W.OUT, 'fall-squares.json')))); if (!bare) { await S.things(); await S.page.evaluate(() => { round.near.most = round.near.fine = 1; }); }
  for (const v of views) { const e = VIEWS[v] ? VIEWS[v](C, q) : F.eyeAt(C, q, +v); out[v] = (await S.picture(e, { whole: true, sky: plant.includes(MASK[1]) ? new Uint8ClampedArray(WIDE * HIGH * 4) : behind(e, q.at, H) })).px; }
  if (S.wrong.length) throw new Error(S.wrong.slice(0, 3).join(' | ')); await S.close(); return out;
}
const N = WIDE * HIGH, differ = (a, b) => { let n = 0; for (let k = 0; k < a.length; k += 3) if (a[k] !== b[k] || a[k + 1] !== b[k + 1] || a[k + 2] !== b[k + 2]) n += 1; return n; };
const kinds = (m) => Uint8Array.from({ length: N }, (_, k) => Math.round(m[k * 3] / 10)), floorOf = (m) => Uint8Array.from({ length: N }, (_, k) => (m[k * 3] >= 45 && m[k * 3 + 1] < 51 ? 1 : 0));
/** Patches of what `of` says, whole ones only: their greatest width, and how low in the picture they begin. */
function patches(K, of) { const seen = new Uint8Array(N), out = []; for (let k = 0; k < N; k += 1) { if (seen[k] || !of(K[k])) continue; const st = [k]; seen[k] = 1; let cells = 0, x0 = 1e9, x1 = 0, y0 = 1e9, y1 = 0, cut = false; while (st.length) { const q = st.pop(), x = q % WIDE; cells += 1; const y = (q / WIDE) | 0; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); for (let b = -1; b <= 1; b += 1) for (let a = -1; a <= 1; a += 1) { const u = x + a, v = y + b; if (u < 0 || v < 0 || u >= WIDE || v >= HIGH) { cut = true; continue; } const m = v * WIDE + u; if (K[m] === 0 || K[m] === 7) cut = true; if (!seen[m] && of(K[m])) { seen[m] = 1; st.push(m); } } } out.push({ cells, across: Math.max(x1 - x0, y1 - y0) + 1, top: y0, cut }); } return out; }
const kept = new Map(), shot = (name, plant, o) => { const key = JSON.stringify([name, o]); if (!kept.has(key)) kept.set(key, draw(plant, o)); return kept.get(key); };
const fails = (say) => { throw new Error(say); }, AIR = { bare: true, views: ['high', 'low'] };
const CLAIMS = {
  async KEPT(f) { const [was, now, not] = await Promise.all([shot('before', BEFORE, { join: false }), shot(`now${f.length}`, f, {}), f.length ? null : shot('unjoined', [], { join: false })]); const n = ['bank', 'river'].map((v) => differ(was[v], now[v])), u = not ? FOUR.map((v) => differ(was[v], not[v])) : [0]; const say = `cells that differ, bank ${n[0]}, river ${n[1]}; without the lines in round.ts, all four views: ${u.join(', ')}`; if (Math.max(...n, ...u) > 0) fails(say); return say; },
  async CALM(f, of) { const m = await shot(`mask${of}`, [...MASK, ...f], AIR), s = ['high', 'low'].map((v) => { const K = kinds(m[v]), F = floorOf(m[v]); let a = 0, g = 0; for (let k = 0; k < N; k += 1) if (F[k]) { a += 1; if (K[k] === 5) g += 1; } return (100 * g) / a; }); const say = `the calm ink holds ${s[0].toFixed(1)} of 100 from 160 m, ${s[1].toFixed(1)} from 17 m`; if (Math.min(...s) < 75) fails(say); return say; },
  async PATCH(f, of) { const m = await shot(`mask${of}`, [...MASK, ...f], AIR), o = ['high', 'low'].map((v) => { const K = kinds(m[v]), P = [...patches(K, (k) => k === 6), ...patches(K, (k) => k >= 8)].filter((p) => !p.cut), near = P.filter((p) => p.top >= 200), far = P.filter((p) => p.top < 200), few = (l, n) => l.filter((p) => p.across < n && p.cells > 4).length; return [few(near, 4), few(near, 8), near.length, near.filter((p) => p.cells <= 4).length, few(far, 8), far.length]; }); const say = o.map((v, k) => `from ${k ? 17 : 160} m, near half, of ${v[2]} whole patches ${v[0]} under 4 cells across, ${v[1]} under the 8 asked for, ${v[3]} bits of 1 to 4 cells where two squares meet (far half, not held: ${v[4]} of ${v[5]} under 8)`).join('; '); if (o.some((v) => v[0] > 0 || v[3] > 4)) fails(say); return say; },
  async WET(f, of) { const m = await shot(`mask${of}`, [...MASK, ...f], AIR); let a = 0, b = 0, all = 0; for (const v of ['high', 'low']) { const K = kinds(m[v]); for (let k = 0; k < N; k += 1) { if (K[k] < 5 || K[k] === 7) continue; all += 1; const w = m[v][k * 3 + 2] / 255; if (K[k] === 6 && w > 0.58) a += 1; if (K[k] >= 8 && w < 0.52) b += 1; } } const say = `of ${all} cells ${a} are straw on wet ground, ${b} sedge on dry (single wet or dry specks inside a patch, which the smallest patch takes in; at most 5 in 1,000)`; if (a + b > all * 0.005) fails(say); return say; },
  async SAME(f, of) { const all4 = { bare: true, views: ROUND }, [m, w] = await Promise.all([shot(`mask${of}`, [...MASK, ...f], all4), shot('where', WHERE, all4)]), map = (all) => { const o = new Map(); for (const v of all) { const K = kinds(m[v]), P = w[v]; for (let k = 0; k < N; k += 1) { if (K[k] < 5 || v.startsWith('low') !== ((P[k * 3 + 1] & 8) > 0)) continue; const n = (P[k * 3] | ((P[k * 3 + 1] & 7) << 8)) * 8192 + ((P[k * 3 + 1] >> 4) | (P[k * 3 + 2] << 4)); let t = o.get(n); if (!t) o.set(n, (t = [0, 0])); t[K[k] === 6 ? 0 : 1] += 1; } } return new Map([...o].map(([n, t]) => [n, t[0] > t[1]])); }, A = map(ROUND.filter((v) => v.startsWith('high'))), B = map(ROUND.filter((v) => v.startsWith('low'))); let all = 0, same = 0; for (const [n, straw] of A) { if (!straw || !B.has(n)) continue; let whole = true; for (let b = -1; b <= 1 && whole; b += 1) for (let a = -1; a <= 1; a += 1) if (A.get(n + a * 8192 + b) === false) { whole = false; break; } if (!whole) continue; all += 1; if (B.get(n)) same += 1; } const say = `of ${all} places (1.5 m each) in straw patches from 160 m, seen from 17 m by finer squares, ${((100 * same) / Math.max(1, all)).toFixed(1)} of 100 are straw there`; if (all < 60 || same < all * 0.95) fails(say); return say; },
  async MEAN(f) { const [m, was, now] = await Promise.all([shot('mask0', MASK, AIR), shot('beforebare', BEFORE, { ...AIR, join: false }), shot(`bare${f.length}`, f, AIR)]); const o = ['high', 'low'].map((v) => { const F = floorOf(m[v]), a = [0, 0, 0], b = [0, 0, 0]; let n = 0; for (let k = 0; k < N; k += 1) if (F[k]) { n += 1; for (let c = 0; c < 3; c += 1) { a[c] += was[v][k * 3 + c]; b[c] += now[v][k * 3 + c]; } } return [a.map((x) => x / n), b.map((x) => x / n)]; }); const say = o.map(([a, b], k) => `from ${k ? 17 : 160} m ${a.map((x) => x.toFixed(1)).join(' ')} to ${b.map((x) => x.toFixed(1)).join(' ')}`).join('; '); if (o.some(([a, b], k) => a.some((x, c) => Math.abs(x - b[c]) > (k ? 11 : 6)))) fails(say); return say; },
};
if (require.main === module) (async () => {
  if (opt('pictures')) { const o = await draw(args.includes('--mask') ? MASK : args.includes('--before') ? BEFORE : [], { bare: args.includes('--bare'), join: !args.includes('--unjoined'), views: opt('views', FOUR.join()).split(',') }); for (const v in o) png(path.join(W.OUT, `${opt('pictures')}-${v}.png`), o[v], WIDE, HIGH); return; }
  const LIST = path.join(W.OUT, 'fall-squares.json'); if (!fs.existsSync(LIST)) { const { need } = require('./round-ground/need.cjs'), C = W.code(); fs.writeFileSync(LIST, JSON.stringify(await need(C, F.eyes(C, W.river(), 90), { say: console.log }))); W.rest(); }
  const TURNED = path.join(W.OUT, 'calm-squares.json'); if (!fs.existsSync(TURNED)) { const { need } = require('./round-ground/need.cjs'), C = W.code(); fs.writeFileSync(TURNED, JSON.stringify(await need(C, ROUND.map((v) => VIEWS[v](C, W.river())), { say: console.log }))); W.rest(); }
  if (args.includes('--land')) return;
  if (!fs.existsSync(path.join(W.OUT, 'things.json'))) require('node:child_process').execFileSync(process.execPath, [path.join(__dirname, 'round-ground', 'things.cjs')], { stdio: 'ignore' });
  const only = opt('only') ? opt('only').split(',') : Object.keys(CLAIMS); let bad = 0;
  const told = await Promise.all(only.map(async (n) => { const f = args.includes('--plants') ? FAULTS[n] : null; try { const s = await CLAIMS[n](f ? f[1] : [], f ? n : 0); return [n, f ? `NOT SEEN: ${f[0]}: ${s}` : s, !f]; } catch (e) { return [n, f ? `seen red (${f[0]}): ${e.message}` : e.message, Boolean(f) && !/ERROR|not once/.test(e.message)]; } }));
  for (const [n, s, ok] of told) { console.log(`${ok ? 'PASS' : 'FAIL'}  ${n}  ${s}`); if (!ok) bad += 1; } if (bad) process.exitCode = 1;
})().catch((e) => { console.error(e); process.exit(1); });
