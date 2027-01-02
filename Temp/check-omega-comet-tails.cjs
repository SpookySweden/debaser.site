/*
 * COMET TAILS (app/lib/backdrops/cyclical/crowd/tail.ts), in plain node, the engine itself stepped and drawn:
 *  1 law:   a comet colder than ice needs to smoke has no tail; a warmer one a longer and brighter; it points from the sun, and is never longer than it may be;
 *  2 sky:   in real visits every comet warm enough has its tail and no other dot has one; switched off, every picture is the one without tails;
 *  3 past:  followed past its sun, one comet's tail comes, points away all the way round, and goes again.
 *   node Temp/check-omega-comet-tails.cjs [--stills]     --plants: each planted fault must be caught.      --stills: Temp/shots/comet-*.png, without and with
 */
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const PLANTS = { cold: ['(kelvin / SMOKES_AT) ** 4 - 1', '(kelvin / SMOKES_AT) ** 4'], sunward: ['const dx = x - sx, dy = y - sy, dz = z - sz;', 'const dx = sx - x, dy = sy - y, dz = sz - z;'], endless: ['const LONGEST = 0.6;', 'const LONGEST = 3;'], ahead: ['at ** 1.7 * far;', '-(at ** 1.7) * far;'], straight: ['at ** 1.7 * far;', 'at * far;'] };
const args = process.argv.slice(2);
const plant = args.includes('--plant') ? args[args.indexOf('--plant') + 1] : null;
if (args.includes('--plants')) {
  let blind = 0;
  for (const name of Object.keys(PLANTS)) { const got = spawnSync(process.execPath, [__filename, '--plant', name], { encoding: 'utf8' }); const seen = got.status === 1 && /RED/.test(got.stdout); console.log(`${seen ? 'ok   seen' : 'FAIL NOT SEEN'}: ${name}  ${(got.stdout.match(/RED.*/) ?? [got.stderr.slice(0, 200)])[0].slice(0, 160)}`); blind += !seen; }
  process.exit(blind ? 1 : 0);
}
const read = fs.readFileSync;
if (plant) fs.readFileSync = function (file, ...rest) { const text = read.call(this, file, ...rest); if (typeof file !== 'string' || !/crowd[\\/]tail\.ts$/.test(file) || typeof text !== 'string') return text; const [a, b] = PLANTS[plant]; assert.equal(text.split(a).length, 2, 'the plant no longer fits'); return text.replace(a, () => b); };
const { loadTs } = require('./cyclical/ts-load.cjs');
const ROOT = path.join(__dirname, '..', 'app', 'lib', 'backdrops');
const load = (file) => loadTs(path.join(ROOT, file));
const T = load('cyclical/crowd/tail.ts');
const say = (name, run) => { try { console.log(`ok   ${name}: ${run()}`); } catch (e) { console.log(`RED  ${name}: ${String(e.message).split('\n')[0]}`); process.exit(1); } };

say('1 law', () => {
  assert.equal(T.smokes(149), 0); assert.ok(T.smokes(160) > 0 && T.smokes(400) > T.smokes(260) && T.smokes(260) > 2 * T.smokes(165) && T.smokes(5000) <= 1);
  const dots = []; T.tailOf(3, 4, 0, 0, 0, 0, [0.8, -0.6, 0], 90, 1, 2, (...d) => dots.push(d)); assert.equal(dots.length, 0, 'a cold comet has a tail');
  for (const kelvin of [170, 260, 600]) { const d = []; T.tailOf(3, 4, 0, 0, 0, 0, [0.8, -0.6, 0], kelvin, 7, 2.5, (...q) => d.push(q)); assert.equal(d.length, T.TAIL_DOTS);
    { const dust = d.filter((q) => q[4] === T.DUST); const late = dust.map(([x, y]) => [((x - 3) * 3 + (y - 4) * 4) / 25, ((x - 3) * 0.8 - (y - 4) * 0.6) / 5]).sort((p, q) => p[0] - q[0]); assert.ok(dust.length > 10 && late.every(([out, behind]) => out > -0.02 && behind > -0.03), `dust ahead of its comet, or towards the sun, at ${kelvin} K`); const lean = (part) => part.reduce((s, q) => s + q[1], 0) / part.reduce((s, q) => s + q[0], 0); const [near, end] = [lean(late.slice(0, late.length >> 1)), lean(late.slice(-(late.length / 3 | 0)))]; assert.ok(end > 0.5, `dust that is not left behind, at ${kelvin} K (${end.toFixed(2)})`); assert.ok(end > 1.3 * near, `the dust's tail is straight at ${kelvin} K (${near.toFixed(2)} by the head, ${end.toFixed(2)} at its end)`); }
    for (const [x, y, z, light] of d.filter((q) => q[4] === T.GAS && Math.hypot(q[0] - 3, q[1] - 4, q[2]) > 0.05)) { const along = ((x - 3) * 3 + (y - 4) * 4) / 25; const aside = Math.hypot(x - 3 * (1 + along), y - 4 * (1 + along), z) / 5; assert.ok(along >= -1e-9, `a tail towards the sun, at ${kelvin} K`); assert.ok(along <= 0.6 * T.smokes(kelvin) + 1e-9 && aside < 0.1, `a tail ${along.toFixed(2)} of its way long and ${aside.toFixed(2)} wide at ${kelvin} K`); assert.ok(light >= 0 && light <= 1); } }
  return `gives off ${[160, 200, 255, 400].map((k) => `${(100 * T.smokes(k)).toFixed(0)} in 100 at ${k} K`).join(', ')}`;
});
if (plant) { console.log('the fault was not seen by the law'); process.exit(0); }

const O = load('cyclical/dive.ts'), S = load('cyclical/sim.ts'), C = load('cyclical/cycle.ts'), K = load('knobs.ts'), ST = load('starfieldplus/sim.ts'), HOOK = load('cyclical/crowd/hookup.ts'), E = load('engine.ts'), RW = load('cyclical/sandbox-rewind.ts'), SEED = load('cyclical/crowd/seed.ts'), V = load('cyclical/variety.ts');
const { CYCLICAL_DEF } = load('cyclical/def.ts'); const { HOME_SEED } = load('cyclical/galaxies.ts');
S.AUTO.on = false; const HOUR = 3600_000; S.CYCLICAL_CLOCK.now = () => C.CYCLE_EPOCH + 24 * HOUR + Math.round(0.3 * HOUR); S.CYCLICAL_CLOCK.perf = () => 0; load('starfieldplus/grand.ts').CARE.now = () => 0;
const W = 600, H = 323; const { png, dyes } = require('./NEBULAE/png.cjs'); const dye = dyes();
const palette = new Proxy({}, { get: (_, name) => { try { const [r, g, b] = dye(String(name)).map((v) => Math.round(v * 255)); return E.pixelFromHex(`#${((r << 16) | (g << 8) | b).toString(16).padStart(6, '0')}`); } catch { return E.pixelFromHex('#888888'); } } });
const GROUND = E.pixelFromHex('#04060e'); const v = K.parseValues(CYCLICAL_DEF, { twinkle: 0, crowd: 100 }); const engine = O.omegaEngine;
function visit(k) {
  const env = { w: W, h: H, pointer: null, solids: [], random: () => 0.5, ground: GROUND, still: false }; const state = engine.init(env, v); engine.step(state, v, env);
  state.galaxy = O.galaxyOf(HOME_SEED, env); state.rung = 'galaxy'; state.rewind = RW.newRewind(); const g = state.galaxy; ST.goTo(g, k, O.galaxyValues(state, v));
  for (let n = 0; n < 900 && g.visit !== null && g.visit.arrive < 1; n += 1) engine.step(state, v, env); for (let n = 0; n < 200; n += 1) engine.step(state, v, env);
  return { state, g, env, k, crowd: HOOK.CROWD_OF.get(g), step: (n = 1) => { for (let i = 0; i < n; i += 1) engine.step(state, v, env); }, draw: () => { const px = new Uint32Array(W * H).fill(GROUND); engine.render(state, v, px, palette, env); return px; } };
}
/** The comets shown of every system at hand: how warm, and how far off. */
const comets = (it) => { const out = []; for (const { k, seen } of it.crowd.near.values()) for (let j = 0; j < seen.count; j += 1) if (seen.home.grains.kind[seen.rows[j]] === SEED.COMET) { const far = Math.hypot(seen.at[j * 3] - seen.home.x, seen.at[j * 3 + 1] - seen.home.y, seen.at[j * 3 + 2] - seen.home.z); const s = it.g.systems[k]; out.push({ k, row: seen.rows[j], far, kelvin: V.warmthAt(s.heat, s.radius, far) }); } return out; };
const env0 = { w: W, h: H, pointer: null, solids: [], random: () => 0.5, ground: 0, still: false }; const first = O.galaxyOf(HOME_SEED, env0);
const order = first.systems.map((s, k) => [k, s.planets.length, Math.hypot(s.x, s.y, s.z)]).filter(([, n]) => n >= 4).sort((a, b) => a[2] - b[2]).slice(0, 4).map(([k]) => k);
let best = null;
say('2 sky', () => {
  let warm = 0, all = 0;
  for (const k of order) { const it = visit(k); const list = comets(it); all += list.length; const smoking = list.filter((c) => T.smokes(c.kelvin) > 0); warm += smoking.length;
    HOOK.crowdDots(it.crowd, it.g, v); const withThem = it.g.dots.count; T.COMET_TAILS.on = false; HOOK.crowdDots(it.crowd, it.g, v); const without = it.g.dots.count; T.COMET_TAILS.on = true;
    assert.equal(without, it.crowd.shown + it.crowd.light.count, `system ${k}: switched off it has ${without} dots`); assert.equal(withThem - without, smoking.length * T.TAIL_DOTS, `system ${k}: ${withThem - without} dots of tails for ${smoking.length} warm comets`);
    const own = list.filter((c) => c.k === k); for (const c of own) if (best === null || c.kelvin > best.kelvin) best = { ...c, it }; }
  assert.ok(all > 8, `only ${all} comets`); return `${all} comets in ${order.length} visits, ${warm} of them warm enough to smoke`;
});
say('3 past', () => {
  const { it, row, k } = best; const seenAt = []; let least = Infinity; const find = () => comets(it).find((c) => c.k === k && c.row === row);
  for (let n = 0; n < 1500; n += 1) { it.step(4); const c = find(); if (!c) continue; seenAt.push(T.smokes(c.kelvin)); if (c.far < least) { least = c.far; if (T.smokes(c.kelvin) > 0.3) { T.COMET_TAILS.on = false; HOOK.crowdDots(it.crowd, it.g, v); const a = it.draw(); T.COMET_TAILS.on = true; HOOK.crowdDots(it.crowd, it.g, v); const b = it.draw(); best.pair = [a, b, c]; } } }
  const most = Math.max(...seenAt), low = Math.min(...seenAt); assert.ok(seenAt.length > 100); assert.ok(best.pair, 'no comet came near enough to its sun');
  // (Seen: in the cells it lies on, the sky is clearly brighter than without it.)
  { const [a, b] = best.pair; const bright = (p) => (p & 255) + ((p >>> 8) & 255) + ((p >>> 16) & 255); let n = 0, up = 0; for (let i = 0; i < a.length; i += 1) if (a[i] !== b[i]) { n += 1; up += bright(b[i]) - bright(a[i]); } assert.ok(n >= 8 && up / n > 90, `a tail nobody sees: ${n} cells, ${(up / n).toFixed(0)} of 765 brighter in the middle`); console.log(`     ${n} cells, ${(up / n).toFixed(0)} of 765 brighter in the middle`); }
  if (best.pair && args.includes('--stills')) { const [a, b, c] = best.pair; let n = 0; for (let i = 0; i < a.length; i += 1) if (a[i] !== b[i]) n += 1; const where = []; for (let i = 0; i < a.length; i += 1) if (a[i] !== b[i]) where.push([i % W, Math.floor(i / W)]); const [CW, CH] = [200, 110]; const x0 = Math.max(0, Math.min(W - CW, Math.round(where[where.length >> 1][0] - CW / 2))), y0 = Math.max(0, Math.min(H - CH, Math.round(where[where.length >> 1][1] - CH / 2))); const cut = (q) => { const o = new Uint32Array(CW * CH); for (let y = 0; y < CH; y += 1) for (let x = 0; x < CW; x += 1) o[y * CW + x] = q[(y + y0) * W + x + x0]; return o; };
    png(path.join(__dirname, 'shots/comet-without-with.png'), [a, b], 1, W, H, 2, GROUND); png(path.join(__dirname, 'shots/comet-near.png'), [cut(a), cut(b)], 1, CW, CH, 6, GROUND); console.log(`     still: ${n} cells differ, the comet ${c.kelvin.toFixed(0)} K warm`); }
  return `the warmest comet of them, followed for ${seenAt.length * 4} pictures, gives off between ${(100 * low).toFixed(0)} and ${(100 * most).toFixed(0)} in 100`;
});
