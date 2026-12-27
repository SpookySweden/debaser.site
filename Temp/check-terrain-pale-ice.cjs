// PALE WORLDS, clean from orbit (docs/lanes/world-pasts and climate-first are about what is on them; this is only how the frozen sea is toned). Drawn by the site's own ground code and read back.
// Files it reads and plants on: app/lib/backdrops/starfieldplus/terrain/globe.ts (PALE, iceTorn, iceTone, stepIce, the block under broken cloud).
//   READY   under broken cloud no cell of ground is given a tone its block has not made ready (2 to 10 in 100 were: a colour left over from another patch of ground). Switches off and on
//   OTHERS  where there is no frozen sea a world is the same with PALE.ice on, cell for cell
//   DOTS    with it on, the frozen sea has no dots
//   ONE     nor by ONE LIGHT (terrain/one-light.ts), whose steps have a checker along their edges everywhere else: not on this ice
// (All but ONE are asked with ONE LIGHT off: they are about how this ice is toned by itself, which that light goes over.)
//   STEP    between its light and its shade lies one ink half way, and it never goes from one to the other without it
//   TORN    the borders between its tones wander: longer than they were untorn
//   CHEAP   from afar a sample of the frozen sea hardly asks the noise any more, once the ground has been looked at; the picture is as it would be with every patch asked for
//   CLOSE   and close over the ground neither, where the sun stands so that a whole plain lies near a border between two tones (it was three to five looks a sample there); the picture nearly as with every patch asked for
//   GROUND  the patches go with the ground: the ball turned, sun and all, the same place has the same tone
//   STORM   with PALE.storm on, a storm's cloud isn't two inks dotted into one another
//   NEAR    coming nearer a little, the borders stay where they are on the ground
// Then each planted fault, in a copy in memory, turns its claim red. Run: npm run checks -- --names check-terrain-pale-ice.cjs
const { spawn } = require('node:child_process');
const G = 'globe.ts';
const PLANTS = [
  { n: 1, red: 'READY', what: 'flat ground dotted again under broken cloud', from: 'const tv = t + UP_AT[own + (x & 3) + by];', to: 'const tv = t + bayer;' },
  { n: 2, red: 'OTHERS', what: 'the shade asked for beside the place on land and water too', from: 'if (ICE_TEAR !== null && isSeaIce(biome)) tv =', to: 'if (ICE_TEAR !== null) tv =' },
  { n: 3, red: 'DOTS', what: 'the frozen sea dithered as water is', from: '(SEA_OF[b00] === 1 && (ICE_TEAR === null || !isSeaIce(b00)))', to: 'SEA_OF[b00] === 1', more: [['const own = ICE_TEAR !== null && isSeaIce(b00) ? STILL_AT : ', 'const own = ']] },
  { n: 4, red: 'STEP', what: 'no ink between', from: 'pal[k + 2] = mix(pal[k + 1], pal[k + 2], 0.5);', to: 'pal[k + 2] = pal[k + 1];' },
  { n: 5, red: 'TORN', what: 'the borders not torn', from: 'const ICE_TORN = 0.72;', to: 'const ICE_TORN = 0;' },
  { n: 6, red: 'GROUND', what: 'the patches tied to the picture', from: 'iceTorn(tv, ICE_TEAR, face, a, b, qx, qy, qz, fp, t)', to: '(faceOf(hx, hy, hz), iceTorn(tv, ICE_TEAR, FA[0], FA[1], FA[2], hx, hy, hz, fp, t))' },
  { n: 7, red: 'NEAR', what: 'the patches as large on the screen from every height', from: 'const u = (a + 1) * (ICE_NET / 2);', to: 'const u = (((a + 1) * fp * 90) % 2) * (ICE_NET / 2);' },
  { n: 9, red: 'CHEAP', what: 'every patch asked for everywhere', from: 'if (off > left || off < -left) break;', to: 'if (off > 99) break;' },
  { n: 10, red: 'CHEAP', what: 'the finer patches never asked for', from: 'if (off > left || off < -left) break;', to: 'break;' },
  { n: 11, red: 'CLOSE', what: 'no tile keeps the finer patches', from: 'if (ICE_MANY[tile.level] > 0) {', to: 'if (ICE_MANY[tile.level] > 99) {' },
  { n: 12, red: 'CLOSE', what: 'what a tile keeps read at the wrong place on it', from: 'iceHeld(t, tile, net, i + 1, j) * fu) * (1 - fv)', to: 'iceHeld(t, tile, net, ICE_CELLS - i, j) * fu) * (1 - fv)' },
  { n: 13, red: 'ONE', what: "the light's checker on this ice too", from: 'ICE_TEAR !== null && b < BIOMES && isSeaIce(b) ? STILL : ', to: '' , more: [['const own = ICE_TEAR !== null && isSeaIce(b00) ? STILL_AT : ', 'const own = '], ['DOTS_AT[torn ? STILL_AT : calmAt', 'DOTS_AT[calmAt']] },
  { n: 8, red: 'STORM', what: 'a storm dotted as before', from: 'PALE.storm ? fury > STORM_DARK :', to: 'PALE.storm && fury > 9 ? true :' },
];
if (process.env.PALE_PLANT === undefined) {
  const todo = [{ n: 0 }, ...PLANTS]; let bad = 0;
  const one = async () => {
    for (let p = todo.shift(); p !== undefined; p = todo.shift()) {
      const text = await new Promise((done) => { let out = ''; const c = spawn(process.execPath, [__filename], { env: { ...process.env, PALE_PLANT: String(p.n) } }); c.stdout.on('data', (d) => (out += d)); c.stderr.on('data', (d) => (out += d)); c.on('close', (code) => done({ out, code })); });
      if (p.n === 0) { if (text.code !== 0) bad += 1; console.log(text.out.trimEnd()); continue; }
      const red = text.out.split('\n').filter((l) => l.startsWith('FAIL')).map((l) => l.split(/\s+/)[1]); const ok = red.includes(p.red); if (!ok) bad += 1;
      const why = text.out.split('\n').find((l) => l.startsWith(`FAIL ${p.red}`)) ?? '';
      console.log(`${ok ? 'ok  ' : 'FAIL'} PLANT ${p.n}, ${p.what}: ${ok ? `red as wanted: ${why.slice(5)}` : 'NOT RED'} [${red}]${ok ? '' : `\n${text.out.slice(-900)}`}`);
    }
  };
  Promise.all([one(), one(), one(), one()]).then(() => process.exit(bad === 0 ? 0 : 1));
  return;
}
const { load, paletteOf } = require('./terrain-readable/lib.cjs');
const plant = PLANTS.find((p) => p.n === Number(process.env.PALE_PLANT));
// (Counts, in memory only: cells of ground under broken cloud, and those whose tone their block had not made ready.)
const LINE = 'pixels[i + x] = TONE_INK[tv < 0 ? 0 : tv >= most ? most : tv | 0];';
const COUNT = [G, LINE, `{ const q = tv < 0 ? 0 : tv >= most ? most : tv | 0; const S = (globalThis.READY ??= [0, 0]); S[0] += 1; if (q < toneLow || q > toneHigh) S[1] += 1; }\n                ${LINE}`];
/** (And which cells of a storm's cloud were made dark, 1, or light, 0.) */
const DARK = [G, 'bayer < fury * 1.2)) c = next !== step && bayer >= 0.5 ? darkNext : dark;', 'bayer < fury * 1.2)) c = dark;\n                  if (globalThis.DARK !== undefined && fury > 0.05) globalThis.DARK[i + x] = c === dark ? 1 : 0;'];
const make = (more = []) => { const L = load({ plants: [...(plant === undefined ? [] : [[G, plant.from, plant.to], ...(plant.more ?? []).map(([a, b]) => [G, a, b])]), COUNT, DARK, ...more] }); L.FIN.READ.on = false; L.get('one-light.ts').ONE_LIGHT.on = false; if (L.Air?.EVENING !== undefined) L.Air.EVENING.on = false; return L; };
const L = make(); const S = 200;
let failed = 0; const claim = (name, ok, text) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${name.padEnd(7)} ${text}`); if (!ok) failed += 1; };
const worlds = new Map();
/** A world by its body's own name (never by its kind and number: those change when kinds do). */
const worldOf = (T, id) => { const key = `${id}`; const m = worlds.get(T) ?? new Map(); worlds.set(T, m); if (m.has(key)) return m.get(key); const all = T.Bo.makeBodies(T.systems); for (let k = 0; k < all.length; k += 1) for (const b of all[k].bodies) if (b.id === id) { const made = { w: T.T.makeWorld(b, all[k].suns[0]), system: k, planet: b.planet, body: b }; m.set(key, made); return made; } throw new Error(`no world ${id}`); };
const unit = (v) => { const l = Math.hypot(...v); return v.map((x) => x / l); };
/** One picture of the ball. `turn`: how far it is turned about its axis; the sun stands at `sun` over the GROUND, so it turns with it. */
function draw(T, id, { ice = true, storm = false, turn = 0, r = 0.42, clouds = false, sun = [-0.5, 0.3, -0.8] } = {}) {
  T.G.PALE.ice = ice; T.G.PALE.storm = storm; const { w, system, planet, body } = worldOf(T, id); const p = paletteOf(T, true); const ts = Object.assign(T.T.makeTerrainState(), { riversAtOnce: true }); const px = new Uint32Array(S * S);
  let grid = null; if (clouds) { const we = T.C.makeWeather(); T.C.stepWeather(we, T.systems, system, planet, 1000, 4000); grid = we.grids.get(system * 16 + planet) ?? null; }
  const c = Math.cos(turn), s = Math.sin(turn); const frame = [c, 0, s, 0, -1, 0, -s, 0, c]; const g = unit(sun);
  const [lx, ly, lz] = [0, 1, 2].map((k) => frame[k] * g[0] + frame[3 + k] * g[1] + frame[6 + k] * g[2]);
  const pick = (list, at) => p[list[Math.min(list.length - 1, Math.floor(at * list.length))]] ?? 0xffffffff;
  const view = () => ({ cx: S / 2, cy: S / 2, r: S * r, away: 6, lx, ly, lz, spin: 0, tilt: 0, frame, colour: pick(T.dyes.PLANET_DYES, T.systems[system].planets[planet].tone % 1), sun: pick(T.dyes.SUN_HEAT, T.systems[system].heat), airHeight: body.air, palette: p, clock: 1000, manmade: false, bakeMs: 1e6, now: () => 0, crispStep: 0, weather: grid === null ? null : { cloud: grid.cloud, storm: grid.storm, rows: T.C.LAT, cols: T.C.LON, sunAt: grid.sunAt } });
  let rounds = 0; for (let n = 0; n < 40; n += 1) { px.fill(0); rounds += 1; const st = T.T.terrainDraw(ts, w, px, S, S, view()); if (st.wanted === 0 && n > 17) break; }
  const q = T.G.probe(); const GW = q.PROBE_AT.GW; const many = GW * Math.floor(q.sBiome.length / GW); const got = [];
  for (let k = 0; k < many; k += 1) got.push(q.sBiome[k] === T.G_BIOME.SEA_ICE && q.sMu[k] > 0.05 ? Math.min(3, Math.max(0, Math.floor(q.sTv[k]))) : -1);
  return { px, rounds, tone: got, GW, at: (k) => [q.sQx[k], q.sQy[k], q.sQz[k]], keep: () => ({ tone: got, GW, x: q.sQx.slice(0, many), y: q.sQy.slice(0, many), z: q.sQz.slice(0, many) }), pal: ts.seen.get(w.key).pal };
}
const ICES = ['s69p3', 's236p3']; const light = (c) => 0.3 * (c & 255) + 0.59 * ((c >>> 8) & 255) + 0.11 * ((c >>> 16) & 255);
// READY
for (const ice of [false, true]) { globalThis.READY = [0, 0]; for (const id of ['s69p3', 's206p4', 's9p0', 's5p0']) draw(L, id, { ice, clouds: true }); const [all, bad] = globalThis.READY; claim('READY', all > 5000 && bad === 0, `ice ${ice ? 'on' : 'off'}: of ${all} cells of ground under broken cloud ${bad} have a tone that was not made ready (0; until 2026-12-25 it was 2 to 10 in 100, by the view)`); }
// OTHERS
for (const id of ['s5p0', 's3p4', 's9p0']) { const a = draw(L, id, { ice: false }).px.slice(); const b = draw(L, id).px; const q = L.G.probe(); const by = new Uint8Array(S * S); for (let k = 0; k < q.sBiome.length; k += 1) if (q.sBiome[k] === L.G_BIOME.SEA_ICE) for (let y = -5; y <= 5; y += 1) for (let x = -5; x <= 5; x += 1) { const i = Math.round(S / 2 - q.sQy[k] * S * 0.42 + y) * S + Math.round(S / 2 + q.sQx[k] * S * 0.42 + x); if (i >= 0 && i < by.length) by[i] = 1; }
  let off = 0, near = 0; for (let k = 0; k < a.length; k += 1) if (a[k] !== b[k]) { if (by[k] === 1) near += 1; else off += 1; } claim('OTHERS', off === 0, `${id} (${worldOf(L, id).w.kind}): ${off} cells differ with PALE.ice on (0)${near > 0 ? `, but for ${near} at the ice of its poles` : ''}`); }
// DOTS: a cell standing 25 of 255 off both its neighbours along the row, those two alike, where the ground about it is all frozen sea.
const dotted = (id, ice) => { const { px, tone, GW } = draw(L, id, { ice }); const q = L.G.probe(); const place = new Int8Array(S * S).fill(0); const half = S / 2; const R = S * 0.42; for (let k = 0; k < tone.length; k += 1) { if (tone[k] < 0 || q.sMu[k] < 0.16) continue; const [x, y] = [q.sQx[k] * R + half, -q.sQy[k] * R + half]; for (let b = -1; b <= 1; b += 1) for (let a = -1; a <= 1; a += 1) { const i = Math.round(y + b) * S + Math.round(x + a); if (i >= 0 && i < place.length) place[i] = 1; } } for (let k = 0; k < tone.length; k += 1) { if ((tone[k] >= 0 && q.sMu[k] >= 0.16) || q.sBiome[k] === 255) continue; const [x, y] = [q.sQx[k] * R + half, -q.sQy[k] * R + half]; for (let b = -4; b <= 4; b += 1) for (let a = -4; a <= 4; a += 1) { const i = Math.round(y + b) * S + Math.round(x + a); if (i >= 0 && i < place.length) place[i] = 0; } }
  let on = 0, n = 0; for (let i = 1; i < px.length - 1; i += 1) { if (place[i - 1] + place[i] + place[i + 1] < 3) continue; n += 1; const [a, b, c] = [light(px[i - 1]), light(px[i]), light(px[i + 1])]; if (Math.abs(a - c) < 8 && Math.abs(b - (a + c) / 2) > 25) on += 1; } return { on, n, GW }; };
for (const id of ICES) { const was = dotted(id, false), now = dotted(id, true); claim('DOTS', now.n > 1500 && now.on <= now.n * 0.01 && was.on > was.n * 0.05, `${id}: ${now.on} dots in ${now.n} cells of frozen sea (10 in 1000 at the most; off: ${was.on})`); }
// ONE
{ const ONE = L.get('one-light.ts').ONE_LIGHT; ONE.on = true; for (const id of ICES) { const plain = dotted(id, false), now = dotted(id, true); claim('ONE', now.n > 1500 && now.on <= now.n * 0.01, `${id}, one light: ${now.on} dots in ${now.n} cells of frozen sea (10 in 1000 at the most; with PALE.ice off, along the light's edges: ${plain.on})`); } ONE.on = false; }
// STEP and TORN
const across = ({ tone, GW }) => { let all = 0, jumps = 0, borders = 0; const share = [0, 0, 0, 0]; for (let k = 0; k < tone.length - GW; k += 1) { if (tone[k] < 0) continue; share[tone[k]] += 1; for (const o of [k + 1, k + GW]) { if (tone[o] < 0 || (o === k + 1 && o % GW === 0)) continue; all += 1; const d = Math.abs(tone[o] - tone[k]); if (d > 0) borders += 1; if (d > 1) jumps += 1; } } const n = share.reduce((a, b) => a + b, 0); return { all, jumps, borders, share: share.map((v) => v / n) }; };
const plainL = make(plant?.n === 5 ? [] : [[G, 'const ICE_TORN = 0.72;', 'const ICE_TORN = 0;']]);
for (const id of ICES) {
  const d = draw(L, id); const a = across(d); const k = L.G_BIOME.SEA_ICE * 5; const [one, two, three] = [1, 2, 3].map((n) => light(d.pal[k + n])); const mid = (two - one) / Math.max(1, three - one);
  claim('STEP', a.jumps <= a.all * 0.001 && a.share[2] > 0.06 && mid > 0.35 && mid < 0.65, `${id}: the step between is ${(mid * 100).toFixed(0)}% of the way from shade to light (35 to 65), lies on ${(a.share[2] * 100).toFixed(0)}% of the frozen sea, and ${a.jumps} of ${a.all} neighbours go past it`);
  const b = across(draw(plainL, id)); claim('TORN', a.borders > b.borders * 1.15, `${id}: its borders are ${(a.borders / b.borders).toFixed(2)} times as long as untorn (over 1.15)`);
}
// GROUND and NEAR: each sample of one picture beside the nearest of the other (within half a sample).
const agree = (A, B) => { const cell = 0.02; const key = (x, y, z) => `${Math.floor(x / cell)},${Math.floor(y / cell)},${Math.floor(z / cell)}`; const box = new Map(); for (let k = 0; k < B.tone.length; k += 1) if (B.tone[k] >= 0) { const q = key(B.x[k], B.y[k], B.z[k]); if (!box.has(q)) box.set(q, []); box.get(q).push(k); }
  let n = 0, off = 0; for (let k = 0; k < A.tone.length; k += 1) { if (A.tone[k] < 0) continue; let best = 0.006, at = -1; for (let a = -1; a <= 1; a += 1) for (let b = -1; b <= 1; b += 1) for (let c = -1; c <= 1; c += 1) for (const o of box.get(key(A.x[k] + a * cell, A.y[k] + b * cell, A.z[k] + c * cell)) ?? []) { const d = Math.hypot(A.x[k] - B.x[o], A.y[k] - B.y[o], A.z[k] - B.z[o]); if (d < best) { best = d; at = o; } } if (at < 0) continue; n += 1; if (B.tone[at] !== A.tone[k]) off += 1; } return { n, off }; };
for (const id of ICES) {
  const A = draw(L, id).keep(); const T = agree(A, draw(L, id, { turn: 0.25 }).keep()); claim('GROUND', T.n > 400 && T.off <= T.n * 0.03, `${id}: the ball turned by 14 degrees, ${T.off} of ${T.n} places on the frozen sea have another tone (3 in 100 at the most)`);
  const N = agree(A, draw(L, id, { r: 0.45 }).keep()); claim('NEAR', N.n > 400 && N.off <= N.n * 0.03, `${id}: 7 in 100 nearer, ${N.off} of ${N.n} places have another tone (3 in 100 at the most)`);
}
// CHEAP: the noise counted while one picture is drawn the second time; and beside it the same picture with no patch left out.
const CALLS = [G, 'at += amp * part * snoise(', 'globalThis.ICE_ASKED = (globalThis.ICE_ASKED ?? 0) + 1; at += amp * part * snoise('];
{ const counted = make(plant === undefined || plant.n > 8 ? [CALLS] : []); const whole = make(plant?.n === 9 || plant?.n === 10 ? [[G, plant.to, 'if (off > 99) break;']] : [[G, 'if (off > left || off < -left) break;', 'if (off > 99) break;']]);
  for (const id of ICES) { draw(counted, id); globalThis.ICE_ASKED = 0; const d = draw(counted, id); const asked = globalThis.ICE_ASKED; const sea = d.tone.filter((t) => t >= 0).length; const e = draw(whole, id); let off = 0; for (let k = 0; k < d.px.length; k += 1) if (d.px[k] !== e.px[k]) off += 1;
    claim('CHEAP', asked <= sea * d.rounds * 0.15 && off <= d.px.length * 0.001, `${id}: ${(asked / d.rounds / Math.max(1, sea)).toFixed(2)} looks into the noise for a sample of frozen sea (0.15 at the most; it was 2 to 4); ${off} of ${d.px.length} cells other than with every patch asked for (1 in 1000)`); } }
// CLOSE: standing over a frozen plain, a second picture's looks into the noise; and beside it the picture with every patch asked for at every sample, none kept.
{ const { fly } = require('./terrain-readable/lib.cjs'); const unit = (v) => { const l = Math.hypot(...v); return v.map((x) => x / l); }; const counted = make([CALLS]); const all = make([[G, 'if (off > left || off < -left) break;', 'if (off > 99) break;'], ...(plant?.n === 11 ? [] : [[G, 'if (ICE_MANY[tile.level] > 0) {', 'if (ICE_MANY[tile.level] > 99) {']])].filter(([, a]) => a !== plant?.from)); let [asked, sea, off, cells] = [0, 0, 0, 0];
  for (const [p, sunHigh] of [[[-0.55, -0.2, 0.81], 0.62], [[-0.55, -0.2, 0.81], 0.417], [[0.62, 0.34, 0.71], 0.667]]) { const g = unit(p), t = unit([g[2], 0, -g[0]]); const see = (T) => { let last = null; T.G.PALE.ice = true; fly(T, { id: 's69p3', path: 'still', away: 1.004, frames: 2, W: 480, H: 270, sunHigh, over: { g, t } }, (one) => { if (one.n === 0) globalThis.ICE_ASKED = 0; last = one; }); return last; }; const a = see(counted); asked += globalThis.ICE_ASKED; sea += a.probe.sBiome.reduce((n, b) => n + (b === counted.G_BIOME.SEA_ICE ? 1 : 0), 0); const px = a.px.slice(), e = see(all); cells += px.length; for (let k = 0; k < px.length; k += 1) if (px[k] !== e.px[k]) off += 1; }
  claim('CLOSE', sea > 3000 && asked <= sea * 0.3 && off <= cells * 0.003, `three times close over s69p3: ${(asked / Math.max(1, sea)).toFixed(2)} looks into the noise for a sample of frozen sea (0.3 at the most), ${((off * 1000) / cells).toFixed(1)} of 1000 cells other than with every patch asked for (3)`); }
// STORM: along the rows of a storm's cloud, the cells standing off both their neighbours, those two alike: a dot.
const stormy = (id, storm) => { draw(L, id, { clouds: true, storm }); const D = (globalThis.DARK = new Int8Array(S * S).fill(-1)); draw(L, id, { clouds: true, storm }); globalThis.DARK = undefined; let n = 0, on = 0, dark = 0; for (let i = 1; i < D.length - 1; i += 1) { if (D[i - 1] < 0 || D[i] < 0 || D[i + 1] < 0) continue; n += 1; dark += D[i]; if (D[i - 1] === D[i + 1] && D[i] !== D[i - 1]) on += 1; } return { n, on, dark }; };
{ const [was, now] = [false, true].map((storm) => ['s206p4', 's236p3', 's9p0', 's16p0', 's8p1', 's10p0', 's24p0', 's30p0', 's64p0'].map((id) => stormy(id, storm)).reduce((a, b) => ({ n: a.n + b.n, on: a.on + b.on, dark: a.dark + b.dark }))); claim('STORM', was.n > 300 && was.on > was.n * 0.05 && now.on <= now.n * 0.02, `nine worlds: ${now.on} dots in ${now.n} cells of storm cloud (2 in 100 at the most; off: ${was.on}); ${now.dark} of them dark (off: ${was.dark})`); }
process.exit(failed === 0 ? 0 : 1);
