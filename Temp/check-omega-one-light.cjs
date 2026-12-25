/**
 * A GALAXY'S LIGHT IS ONE SUM on the map, and EACH GIANT ITS OWN (app/lib/backdrops/cyclical/one-light.ts, giants.ts), 2026-12-25:
 *   LAW    from its smudge to its own sky the light of a galaxy, over its half squared, leads evenly down: no roll of the wheel changes it by more than half as much again
 *   SUM    what the map draws has that light: dwarfs, spirals and giants, a dozen of each together, within a third of it at every roll; and nobody more than twice
 *   OUT    none goes out between a dot and a smudge
 *   ARMS   no spiral has fewer grains than its stamp was made with
 *   INK    a giant's suns are in its own inks and no other, and never fill more than a quarter of the cells it covers
 *   SHAPE  a giant is long the way its neighbours stand (told anew here); they are of every shape from round to 1 to 0.4; shells and a second heart come after a meeting, never before one, and go
 *   PLACES a giant's suns stand at places of their own: the same ones at any size, and no more on one place of the screen's four by four than on another
 *   DWARF  a dwarf lies as its own suns near by do, in the same heaps with the same ragged edge; and what shows its own warmth first goes by no place in the galaxy, in a dwarf or a giant
 *   SKY    while a galaxy's own sky comes in, the two together keep at least eight tenths of its light (an old giant a third: it stays its dull red, by choice)
 * Plants (--plants, or LIGHT_PLANT=name): each red at its own claim.   node Temp/check-omega-one-light.cjs [--only LAW,SUM]
 */
'use strict';
const { spawn } = require('node:child_process'), { load } = require('./SPARKLE/kit.cjs'), F = (n) => `cyclical/${n}.ts`;
const PLANTS = {
  steep: ['LAW', F('one-light'), '  full: 45,', '  full: 14,'],
  dim: ['SUM', F('giants'), 'const enough = want * part;', 'const enough = want * part * 0.4;'],
  goesout: ['OUT', F('sim'), 'if (!hit && part === 0', 'if (pixels.length < 0 && !hit && part === 0'],
  bare: ['ARMS', F('one-light'), 'gain = Math.max(1, Math.min(MOST', 'gain = Math.max(0.1, Math.min(MOST'],
  lamp: ['INK', F('giants'), 'pixels[at] = ink(tone, old);', 'pixels[at] = ink(tone, old) | 0x3f;'],
  full: ['INK', F('one-light'), 'export const LIES = 0.2;', 'export const LIES = 0.9;'],
  round: ['SHAPE', F('giants'), 'flat: Math.max(GIANT.flattest, 1 - lined)', 'flat: 1'],
  across: ['SHAPE', F('giants'), 'lean: 0.5 * Math.atan2(2 * xy, xx - yy)', 'lean: 0.5 * Math.atan2(2 * xy, yy - xx)'],
  forever: ['SHAPE', F('giants'), 'Math.max(0, 1 - since / GIANT.shells)', '1'],
  foreseen: ['SHAPE', F('giants'), '    if (since < 0) continue;\n', ''],
  grid: ['PLACES', F('giants'), 'const x = Math.floor(cx + spot[0] * cells);', 'const x = Math.floor((cx + spot[0] * cells) / 2) * 2;'],
  anew: ['PLACES', F('giants'), '    swarm.place(n, spot);', '    swarm.place(n + Math.round(cells), spot);'],
  mirrored: ['DWARF', F('giants'), 'into[1] = -(clumps[heap][1] / RADIUS.dwarf', 'into[1] = (clumps[heap][1] / RADIUS.dwarf'],
  blocks: ['DWARF', F('giants'), '  into[2] = out;\n  into[3] = luck();', '  into[2] = out;\n  into[3] = 1 - out;'],
  dips: ['SKY', F('dive'), 'left: ONE_LIGHT.on ? grainsLeft(state, stand.dot, share, palette, env) : 1 - share', 'left: 1 - share'],
};
const name = process.env.LIGHT_PLANT;
if (process.argv.includes('--plants')) {
  const left = Object.keys(PLANTS); let bad = 0;
  const one = () => new Promise((done) => { const n = left.shift(); if (n === undefined) return done(false); const c = spawn(process.execPath, [__filename, '--only', PLANTS[n][0]], { env: { ...process.env, LIGHT_PLANT: n } }); let out = ''; c.stdout.on('data', (d) => (out += d)); c.stderr.on('data', (d) => (out += d)); c.on('close', () => { const red = out.split('\n').find((l) => l.startsWith(`FAIL ${PLANTS[n][0]}`)); if (!red) bad += 1; console.log(`${red ? 'caught' : 'MISSED'} ${n}: ${(red ?? out.trim().split('\n').pop() ?? '').slice(0, 260)}`); done(true); }); });
  void Promise.all([0, 1, 2, 3].map(async () => { while (await one()); })).then(() => process.exit(bad === 0 ? 0 : 1));
} else {
  const only = process.argv.includes('--only') ? process.argv[process.argv.indexOf('--only') + 1].split(',') : null, wants = (n) => only === null || only.includes(n); let bad = 0;
  const claim = (n, good, said) => { if (!good) { bad += 1; console.error(`AssertionError: ${n}: ${said}`); } console.log(`${good ? 'ok  ' : 'FAIL'} ${n.padEnd(6)} ${said}`); };
  const K = load(undefined, 'now', name ? PLANTS[name].slice(1) : null), { S, D, C, P, R, palette } = K, O = K.at('cyclical/one-light'), G = K.at('cyclical/giants'), GX = K.at('cyclical/galaxies'), ground = 0xff000000, [w, h, LEN] = [600, 323, 600_000], KINDS = ['dwarf', 'spiral', 'giant'];
  const values = { ...K.at('cyclical/looks').OMEGA_DEFAULT, minutes: 10, detail: 'high', cell: 4, moments: 0, spin: 0, drift: 0, flybys: 0, twinkle: 0 }; let moment = 0; S.CYCLICAL_CLOCK.now = () => moment; S.CYCLICAL_CLOCK.perf = () => moment; K.at('cyclical/dwarfs').DWARFS.on = false; K.at('cyclical/pair-map').MEET.on = false; K.at('cyclical/drawing-in').DRAWN.on = false;
  const env = { w, h, pointer: null, solids: [], random: () => 0.5, ground, still: false }, e = D.omegaEngine, mean = (l) => l.reduce((a, b) => a + b, 0) / Math.max(1, l.length), wrap = (d, s) => d - s * Math.round(d / s);
  const open = (share) => { moment = C.CYCLE_EPOCH + (480 + share) * LEN; const s = e.init(env, values); for (let k = 0; k < 4; k += 1) { moment += 1; e.step(s, values, env); } e.render(s, values, new Uint32Array(w * h), palette, env); return s; };
  const s = open(0.35), { cycle, rails } = s.cosmos, m = cycle.matter, traits = S.traitsOf(cycle), alive = (kind) => { const l = []; for (let i = 0; i < m.n; i += 1) if (KINDS[traits[i] & 3] === kind && rails.matterIn[i] !== 1 && rails.friction[i] > 0.02) l.push(i); return l; }, some = (kind, n) => { const l = alive(kind); return Array.from({ length: n }, (_, k) => l[Math.floor(((k + 0.5) / n) * l.length)]); };
  const light = (px) => { let sum = 0; for (const p of px) if (p !== 0) sum += O.lightOf(p); return sum; };
  // One galaxy by itself, as the crowd draws it at a zoom, on nothing.
  const alone = (i, zoom, at = [300.37, 160.71]) => { const c = S.newCrowd(), px = new Uint32Array(w * h), ink = S.webInkOf(s.cosmos, i); S.crowdAdd(c, at[0], at[1], S.smudgeRadius(zoom, traits[i]), ink, traits[i], zoom, i, 1); S.crowdDraw(c, px, w, h, { state: s.cosmos, heat: null, floor: ground, whole: true }); return { px, ink, half: S.webOvalOf(s.cosmos, i, zoom).half, c }; };
  if (wants('LAW')) {
    let most = 0, off = 0; for (const kind of KINDS) for (const p of [0xffffffff, 0xff30a0ff, 0xff2030a0]) { const v = Array.from({ length: 12 }, (_, k) => O.lightAt(kind, p, 8 * 1.25 ** k)); for (let k = 1; k < v.length; k += 1) most = Math.max(most, v[k - 1] / v[k], v[k] / v[k - 1]); off = Math.max(off, Math.abs(v[0] / (O.lightOf(p) * Math.PI / 3) - 1), Math.abs(O.lightAt(kind, p, 45) / O.lightAt(kind, 0xff808080, 60) - 1)); }
    claim('LAW', most < 1.72 && off < 1e-6, `from a round smudge's light (off by ${off.toExponential(1)}) to its own sky's, whatever its ink there: a roll of the wheel changes it by ${most.toFixed(2)} times at the most (1.72)`);
  }
  if (wants('SUM')) {
    const said = []; let good = true, top = 0; for (const kind of KINDS) for (const zoom of [17, 21, 26, 33, 41]) { const l = some(kind, 12).map((i) => { const a = alone(i, zoom); return light(a.px) / (a.half ** 2 * O.lightAt(kind, a.ink, zoom)); }); const v = mean(l); top = Math.max(top, ...l); if (v < 0.67 || v > 1.4) good = false; said.push(`${kind} ${zoom}: ${v.toFixed(2)}`); }
    claim('SUM', good && top < 2.2, `drawn against the law, the mean of twelve: ${said.join('; ')} (0.67 to 1.4); one alone ${top.toFixed(2)} at the most (2.2)`);
  }
  if (wants('OUT')) {
    const px = new Uint32Array(w * h), sixty = KINDS.flatMap((kind) => some(kind, 20)); let out = 0, n = 0; const was = Uint8Array.from(rails.matterIn); for (const i of sixty) { rails.matterIn.fill(1); rails.matterIn[i] = 0; for (const z of [2.6, 3.1, 3.5, 3.9, 4.4, 4.9, 5.6]) { px.fill(0); S.renderNeighbours(s.cosmos, px, palette, env, { ...s.cosmos.root.cam, x: rails.matterX[i], y: rails.matterY[i], z }, -1); n += 1; if (!px.some((p) => p !== 0)) out += 1; } } rails.matterIn.set(was);
    claim('OUT', out === 0 && n === 420, `${n} looks at sixty galaxies by themselves, from a dot to a smudge (zoom 2.6 to 5.6): ${out} show nothing at all`);
  }
  if (wants('ARMS')) {
    let fewer = 0, n = 0; for (const i of some('spiral', 40)) for (const zoom of [16.5, 18, 21, 26]) { const count = (px) => px.reduce((c, p) => c + Number(p !== 0), 0); O.ONE_LIGHT.on = true; const now = count(alone(i, zoom).px); O.ONE_LIGHT.on = false; const made = count(alone(i, zoom).px); O.ONE_LIGHT.on = true; n += 1; if (now < made) fewer += 1; }
    claim('ARMS', fewer === 0 && n === 160, `${n} looks at forty spirals: ${fewer} have fewer grains than their stamp was made with`);
  }
  if (wants('INK') || wants('PLACES')) {
    const l = some('giant', 24); if (wants('INK')) { const l = alive('giant').sort((a, b) => rails.potential[a] - rails.potential[b] || a - b).slice(0, 24); /* (the oldest: whose light takes the most suns) */ let strange = 0, most = 0, cells = 0; for (const i of l) for (const zoom of [18, 30]) { const a = alone(i, zoom), inks = new Set([...S.STAMP_NOW.tones]); let n = 0; const g = G.giantOf(cycle, P.patchIndexOf(m.qx[i], m.qy[i]), rails.f, S.allMeetings(cycle)); for (let y = 0; y < h; y += 1) for (let x = 0; x < w; x += 1) { const p = a.px[y * w + x]; if (p === 0) continue; n += 1; if (Math.abs(x - 300) <= 2 && Math.abs(y - 160) <= 2) continue; if (!inks.has(p)) strange += 1; } cells += n; most = Math.max(most, n / (Math.PI * a.half ** 2 * g.flat)); }
      claim('INK', strange === 0 && most < 0.27 && cells > 2000, `48 looks at giants: ${strange} of ${cells} cells in an ink that is not its own; the fullest has ${most.toFixed(2)} of the cells it covers (0.27, its core with it)`); }
    if (wants('PLACES')) { const at = new Float64Array(16), spot = new Float64Array(4); let n = 0, moved = 0; for (const i of l) { const g = G.giantOf(cycle, P.patchIndexOf(m.qx[i], m.qy[i]), rails.f, null), seed = GX.galaxySeed(s.cosmos.u, s.cosmos.n, m, i); for (const cells of [30, 45]) { const px = new Uint32Array(w * h); G.swarmAt(px, w, h, 300.5, 160.5, cells, G.giantSwarm(g, seed), 1e9, 0.12, () => 1, [1, 1, 1, 1, 1, 1], 0); const where = new Set(); for (let q = 0; q < 200; q += 1) { G.sunAt(g, seed, q, spot); where.add(Math.floor(160.5 + spot[1] * cells) * w + Math.floor(300.5 + spot[0] * cells)); } let hit = 0, all = 0; for (let k = 0; k < px.length; k += 1) if (px[k] !== 0) { const [x, y] = [k % w, (k / w) | 0]; at[(y & 3) * 4 + (x & 3)] += 1; n += 1; } for (const k of where) { all += 1; if (px[k] !== 0) hit += 1; } if (hit < 0.9 * all) moved += 1; } }
      const [lo, hi] = [Math.min(...at), Math.max(...at)]; claim('PLACES', n > 4000 && hi < 1.35 * lo && moved === 0, `24 giants at two sizes: of their first two hundred suns each stands where it has its place (${moved} giants where not); on the sixteen places of the screen's own pattern ${lo} to ${hi} of ${n} cells (1.35 times at the most)`); }
  }
  if (wants('SHAPE')) {
    const all = alive('giant'), at = R.patchesAt(cycle, R.patchRailsOf(cycle), G.GIANT.asked), weight = K.at('cyclical/surroundings').SURROUND.weights, kinds = P.placesOf(cycle).kind, reach = (K.at('cyclical/surroundings').SURROUND.reach * R.W) / Math.sqrt((at.x.length * R.W) / R.H), list = S.allMeetings(cycle), flats = []; let wrong = 0, asked = 0;
    for (const [q, i] of all.entries()) { const patch = P.patchIndexOf(m.qx[i], m.qy[i]), g = G.giantOf(cycle, patch, rails.f, list); flats.push(g.flat); if (q % 7 !== 0 || g.flat > 0.93) continue; let best = [0, -1]; for (let t = 0; t < 36; t += 1) { const [c, n] = [Math.cos((t * Math.PI) / 36), Math.sin((t * Math.PI) / 36)]; let sum = 0; for (let k = 0; k < at.x.length; k += 1) { if (k === patch || at.gone[k] === 1) continue; const [dx, dy] = [wrap(at.x[k] - at.x[patch], R.W), wrap(at.y[k] - at.y[patch], R.H)], d2 = dx * dx + dy * dy; if (d2 > reach * reach || d2 === 0) continue; sum += (weight[P.KIND_IDS[kinds[k]]] * (1 - d2 / reach ** 2) * (dx * c + dy * n) ** 2) / d2; } if (sum > best[1]) best = [(t * Math.PI) / 36, sum]; } asked += 1; if (Math.abs(wrap(g.lean - best[0], Math.PI)) > 0.09) wrong += 1; }
    flats.sort((a, b) => a - b); const byKind = (big) => list.filter((x) => [x.i, x.j].some((p) => kinds[p] === 2) && (x.lighter === 2) === big).slice(0, 60); let early = 0, late = 0, none = 0, met = 0;
    for (const big of [false, true]) for (const x of byKind(big)) { const patch = kinds[x.i] === 2 ? x.i : x.j, alone_ = [x], end = x.start + x.len, has = (f) => { const g = G.giantOf(cycle, patch, f, alone_); return big ? g.second : g.shells; }; met += 1; if (has(x.start) > 0 || has(end - 0.001) > 0) early += 1; if (has(end + 0.02) <= 0.05) none += 1; if (has(end + 0.2) > 0) late += 1; }
    claim('SHAPE', wrong === 0 && asked > 60 && flats[0] < 0.5 && flats[flats.length - 1] > 0.95 && flats[flats.length >> 1] < 0.85 && early + late + none === 0 && met > 40, `${asked} giants asked anew for the way their neighbours stand: ${wrong} lie another way; short against long ${flats[0].toFixed(2)} to ${flats[flats.length - 1].toFixed(2)}, the middle ${flats[flats.length >> 1].toFixed(2)}; ${met} meetings: ${early} show before they are over, ${none} not after it, ${late} still a fifth of the hour later`);
  }
  if (wants('DWARF')) {
    const ST = K.at('cyclical/structure'), spot = new Float64Array(4); let off = 0, asked = 0, worst = 1, sides = 0;
    for (const i of some('dwarf', 12)) { const seed = GX.galaxySeed(s.cosmos.u, s.cosmos.n, m, i), g = ST.buildGalaxy(seed, GX.specOfDot(cycle, m, i, seed)), gr = g.portrait.grains, suns = Array.from({ length: gr.n }, (_, k) => [gr.x[k] / g.portrait.radius, -gr.z[k] / g.portrait.radius]), grid = (l) => { const o = new Float64Array(64); for (const [x, y] of l) { const [a, b] = [Math.floor((x + 1.6) * 2.5), Math.floor((y + 1.6) * 2.5)]; if (a >= 0 && a < 8 && b >= 0 && b < 8) o[b * 8 + a] += 1 / l.length; } return o; }, mine = [], sw = G.dwarfSwarm(seed); for (let n = 0; n < 5000; n += 1) { sw.place(n, spot); if (spot[2] >= 0) mine.push([spot[0], spot[1]]); } const [a, b] = [grid(suns), grid(mine)]; let [ab, aa, bb] = [0, 0, 0]; for (let k = 0; k < 64; k += 1) { ab += a[k] * b[k]; aa += a[k] ** 2; bb += b[k] ** 2; } const like = ab / Math.sqrt(aa * bb); worst = Math.min(worst, like); asked += 1; if (like < 0.7) off += 1; }
    for (const i of some('giant', 12)) { const g = G.giantOf(cycle, P.patchIndexOf(m.qx[i], m.qy[i]), rails.f, null), seed = GX.galaxySeed(s.cosmos.u, s.cosmos.n, m, i); let [early, late, a, b] = [0, 0, 0, 0]; for (let n = 0; n < 3000; n += 1) { G.sunAt(g, seed, n, spot); if (spot[3] < 0.4) { early += spot[2]; a += 1; } else { late += spot[2]; b += 1; } } sides = Math.max(sides, Math.abs(early / a / (late / b) - 1)); }
    claim('DWARF', off === 0 && asked === 12 && sides < 0.12, `twelve dwarfs against their own suns near by: ${off} lie otherwise (the least alike ${worst.toFixed(2)}, 0.7 asked); the suns of a giant that show their warmth first are at the most ${(sides * 100).toFixed(0)} in 100 nearer its middle or farther than the rest (12)`);
  }
  if (wants('SKY')) {
    const said = []; let good = true; for (const kind of ['dwarf', 'giant']) for (const share of [0.35, 0.55]) { const q = open(share), r = q.cosmos.rails, tr = S.traitsOf(q.cosmos.cycle), l = []; for (let i = 0; i < q.cosmos.cycle.matter.n; i += 1) if (KINDS[tr[i] & 3] === kind && r.matterIn[i] !== 1 && r.friction[i] > 0.01 && q.cosmos.cycle.swallow[i] > share + 0.05 && q.cosmos.cycle.holes.every((o, k) => o.born > share + 0.01 || Math.hypot(wrap(r.holeX[k] - r.matterX[i], 1), r.holeY[k] - r.matterY[i]) > 0.02)) l.push(i);
      let dot = l[l.length >> 1], from = 20; const seen = () => { const c = { ...q.cosmos.root.cam, x: r.matterX[dot], y: r.matterY[dot], z: 20 }, px = new Uint32Array(w * h), was = Uint8Array.from(q.cosmos.rails.matterIn); for (c.z = 2; S.dotZoom(q.cosmos, dot, c) < 13 && c.z < 40; c.z *= 1.05); /* (each stands at a depth of its own: from where it is so far off) */ from = c.z; q.cosmos.rails.matterIn.fill(1); q.cosmos.rails.matterIn[dot] = 0; S.renderNeighbours(q.cosmos, px, palette, env, c, -1); q.cosmos.rails.matterIn.set(was); return light(px) > 0; }; for (const at of [0.5, 0.31, 0.72, 0.13, 0.9]) { dot = l[Math.floor(at * l.length)]; if (seen()) break; const near = Math.min(...q.cosmos.cycle.holes.map((o, k) => (o.born > share ? 9 : Math.hypot(wrap(r.holeX[k] - r.matterX[dot], 1), wrap(r.holeY[k] - r.matterY[dot], 0.5))))); console.log(`NOT SEEN ${kind} ${dot} at ${share}: ink ${(S.webInkOf(q.cosmos, dot) >>> 0).toString(16)}, left ${r.potential[dot].toFixed(2)}, burn ${r.friction[dot].toFixed(2)}, the nearest hole ${near.toFixed(3)} off, in ${r.matterIn[dot]}`); }
      const hide = () => { q.cosmos.rails.matterIn.fill(1); q.cosmos.rails.matterIn[dot] = 0; q.sky = null; }, cam = { ...q.cosmos.root.cam, x: r.matterX[dot], y: r.matterY[dot], z: from }; Object.assign(q.cosmos.root, { cam: { ...cam }, camTo: { ...cam }, glide: null, roamed: true });
      for (let k = 0; k < 60; k += 1) { moment += 1; hide(); e.step(q, values, env); }
      for (const roll of [1, 2, 3, 4]) { hide(); e.action(q, 'zoom-in', values, env); for (let k = 0; k < 60; k += 1) { moment += 1; hide(); e.step(q, values, env); } const px = new Uint32Array(w * h), bare = new Uint32Array(w * h); hide(); e.render(q, values, px, palette, env); const zoom = S.dotZoom(q.cosmos, dot), part = D.standShare(q), stand = q.stand; q.cosmos.rails.matterIn.fill(1); q.stand = null; e.render(q, values, bare, palette, env); q.stand = stand; const v = (light(px) - light(bare)) / (S.webOvalOf(q.cosmos, dot, zoom).half ** 2 * O.lightAt(kind, S.webInkOf(q.cosmos, dot), zoom)); if (v < (kind === 'giant' ? 0.35 : 0.82) || (roll === 4 && part <= 0) || part >= 1) good = false; said.push(`${kind} at ${share}, zoom ${zoom.toFixed(0)}, ${(part * 100).toFixed(0)}% come: ${v.toFixed(2)}`); } }
    claim('SKY', good, `with its own sky so far in, what the two have together against the law: ${said.join('; ')} (0.82 at the least; a giant, dull red as it is, 0.35)`);
  }
  process.exit(bad === 0 ? 0 : 1);
}
