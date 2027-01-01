/**
 * OZONE FROM LIFE (app/lib/backdrops/starfieldplus/terrain/ozone.ts), as the coordinator set it, 2026-12-24: the oxygen a world has is how much of it lives, times how far its age has come; it keeps the dusk overhead blue.
 *   LIVES   mild and ocean worlds live, ocean ones without land too; ice, volcanic, metal and airless ones do not; a dry one a little
 *   AGE     none at the beginning, more with every step of its galaxy's age, never less, never more than a 32nd at a step of 0.004; whole from half way on
 *   SAME    the same however often and in whatever order the worlds are asked: everybody has the same
 *   PALE    with the sun 1 degree up and 4 under the sky overhead has more blue to its red over an old living world than over a dead one (1.15 and 1.25 times as much at the least; measured 1.30 and 1.46); by day not one cell is another
 *   GOES    as a world grows old the sky overhead goes over by less than one step of 255 at each of its own steps
 *   HANDED  the drawing hands a galaxy's age on to the ground
 * Plants (--plants, or OZONE_PLANT=number): each red at its own claim.
 */
const fs = require('node:fs'), path = require('node:path'), { spawn } = require('node:child_process');
const { load, fly, worldOf, ROOT } = require('./terrain-readable/lib.cjs');
const [Z, G] = ['ozone.ts', 'globe.ts'];
const PLANTS = [
  ['an ocean world without land is dead', 'LIVES', [[Z, 'land < NO_LAND * all ? 1 : green / land', 'land < NO_LAND * all ? 0 : 0.2 * green / land']]],
  ['ice lives', 'LIVES', [[Z, 'if (GREENS.has(kind)) green += count[kind];', 'green += count[kind];']]],
  ['old from the beginning', 'AGE', [[Z, 'Math.max(0, lived ?? GROWN_UP) / GROWN_UP', '1']]],
  ['it comes in three leaps', 'AGE', [[Z, 'const STEPS = 64;', 'const STEPS = 3;']]],
  ['no two askings alike', 'SAME', [[Z, 'const age = Math.min(1,', 'const age = Math.random() * Math.min(1,']]],
  ['every world has ours', 'PALE', [[G, 'const ozone = warming ? 1 : ozoneOf(w, v.lived);', 'const ozone = 1;']]],
  ['the sky keeps the first ozone it had', 'GOES', [[G, '|| HIGH.ozone !== ozone)', '|| Math.abs(HIGH.ozone - ozone) > 0.4)']]],
];
if (process.argv.includes('--plants')) {
  let [next, bad] = [0, 0];
  const one = (n) => new Promise((done) => { const c = spawn(process.execPath, [__filename], { env: { ...process.env, OZONE_PLANT: String(n + 1) } }); let out = ''; c.stdout.on('data', (d) => (out += d)); c.stderr.on('data', (d) => (out += d)); c.on('close', () => { const [what, want] = PLANTS[n], red = out.split('\n').find((l) => l.startsWith(`FAIL ${want}`)); console.log(`${red ? 'seen red' : 'NOT SEEN'}: ${n + 1} ${what} (${red ?? out.slice(-400)})`); if (!red) bad += 1; done(); }); });
  Promise.all(Array.from({ length: 4 }, async () => { while (next < PLANTS.length) await one(next++); })).then(() => process.exit(bad === 0 ? 0 : 1));
} else {
  const plant = Number(process.env.OZONE_PLANT ?? 0), want = plant > 0 ? PLANTS[plant - 1][1] : null, wants = (name) => want === null || want === name;
  let red = 0; const claim = (name, ok, said) => { if (!ok) { red += 1; console.error(`AssertionError: ${name}: ${said}`); } console.log(`${ok ? 'ok  ' : 'FAIL'} ${name.padEnd(6)} ${said}`); };
  const L = load({ plants: plant > 0 ? PLANTS[plant - 1][2] : [] }), { livingOf, ozoneOf } = L.Ozone;
  const some = (kind, many = 4) => { const out = []; for (let n = 0; n < many; n += 1) { try { out.push(worldOf(L, kind, n).w); } catch { break; } } return out; };
  const [mild, ocean, dead, dry] = [some('temperate'), some('ocean'), ['ice', 'volcanic', 'metal', 'airless'].flatMap((k) => some(k)), some('desert')];
  if (wants('LIVES')) {
    const of = (list) => list.map((w) => livingOf(w)), least = (l) => Math.min(...l), most = (l) => Math.max(...l);
    // (An ocean world with no land at all, as its kinds would be counted: all thawed sea.)
    const bare = { ...ocean[0], hasSea: true, water: 1, contAmp: 0, rangeAmp: 0, hillAmp: 0, sea: 1e6 };
    claim('LIVES', least(of(mild)) > 0.3 && least(of(ocean)) > 0.3 && most(of(dead)) === 0 && most(of(dry)) < 0.25 && livingOf(bare) > 0.5, `mild worlds ${of(mild).map((v) => v.toFixed(2)).join(' ')}, ocean ones ${of(ocean).map((v) => v.toFixed(2)).join(' ')} (over 0.3), one of nothing but sea ${livingOf(bare).toFixed(2)} (over 0.5); ice, volcanic, metal and airless ones ${most(of(dead)).toFixed(2)} at most (0); dry ones ${of(dry).map((v) => v.toFixed(2)).join(' ')} (under 0.25)`);
  }
  if (wants('AGE')) {
    let [back, leap] = [0, 0]; for (const w of [...mild, ...ocean]) { let was = ozoneOf(w, 0); for (let age = 0.004; age <= 1; age += 0.004) { const now = ozoneOf(w, age); back = Math.max(back, was - now); leap = Math.max(leap, now - was); was = now; } }
    const [first, half, last] = [ozoneOf(mild[1], 0), ozoneOf(mild[1], 0.5), ozoneOf(mild[1], 1)];
    claim('AGE', first === 0 && back === 0 && leap <= 1 / 32 && half === last && last > 0.6 && ozoneOf(mild[1], undefined) === half, `at the beginning ${first}, half way ${half.toFixed(2)}, at the end ${last.toFixed(2)}; from one step of its galaxy's age to the next ${leap.toFixed(3)} more at most (${(1 / 32).toFixed(3)}), never less (${back})`);
  }
  if (wants('SAME')) { const all = [...mild, ...ocean, ...dry], once = all.map((w) => ozoneOf(w, 0.31)), again = [...all].reverse().map((w) => ozoneOf(w, 0.31)).reverse(), M = load(), other = ['temperate', 'ocean', 'desert'].flatMap((k) => [0, 1, 2, 3].map((n) => { try { return M.Ozone.ozoneOf(worldOf(M, k, n).w, 0.31); } catch { return null; } })).filter((v) => v !== null); claim('SAME', once.every((v, n) => v === again[n] && v === other[n]), `${once.length} worlds asked twice and in another visitor's page: ${once.filter((v, n) => v !== again[n] || v !== other[n]).length} differ`); }
  if (wants('PALE') || wants('GOES')) {
    const [W, H, PITCH] = [160, 120, (62 * Math.PI) / 180], un = (v) => { const l = Math.hypot(...v); return v.map((c) => c / l); }, dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; let lived = 1;
    const drawn = L.T.terrainDraw; L.T = Object.create(L.T, { terrainDraw: { value: (ts, w, px, ww, hh, v) => { const c = v.camera, up = un([c.px, c.py, c.pz]), f = un([c.fx, c.fy, c.fz]), d = dot(f, up), ahead = un(f.map((q, i) => q - up[i] * d)), F = ahead.map((q, i) => q * Math.cos(PITCH) + up[i] * Math.sin(PITCH)), D = ahead.map((q, i) => q * Math.sin(PITCH) - up[i] * Math.cos(PITCH)); return drawn(ts, w, px, ww, hh, { ...v, lived, fovHalf: 0.49, camera: { ...c, fx: F[0], fy: F[1], fz: F[2], dx: D[0], dy: D[1], dz: D[2] } }); } } });
    const look = (high, age) => { lived = age; L.Air.EVENING.on = true; L.FIN.READ.on = false; L.T.SKYCOVER.depth = 1; let px = null; fly(L, { kind: 'temperate', nth: 1, path: 'still', away: 1.01, frames: 5, W, H, clouds: false, user: 0, suns: (_n, at) => { const e = (high * Math.PI) / 180; return { first: at.g.map((v, i) => v * Math.sin(e) - at.t[i] * Math.cos(e)) }; } }, (f) => { px = f.px.slice(); }); const s = [0, 0, 0]; for (const c of px) for (let k = 0; k < 3; k += 1) s[k] += (c >>> (8 * k)) & 255; return { px, rgb: s.map((v) => v / px.length) }; };
    if (wants('PALE')) { const by = (up) => { const [a, b] = [look(up, 1).rgb, look(up, 0).rgb]; return (a[2] / a[0]) / (b[2] / b[0]); }, [one, four] = [by(1), by(-4)], day = [60, 30].map((up) => { const [a, b] = [look(up, 1), look(up, 0)]; return a.px.reduce((n, c, i) => n + Number(c !== b.px[i]), 0); }); claim('PALE', one > 1.15 && four > 1.25 && day.every((n) => n === 0), `an old living world has ${one.toFixed(2)} times as much blue to its red overhead as a dead one with the sun 1 degree up (1.15), ${four.toFixed(2)} at 4 under (1.25); by day ${day.join(' and ')} cells are others`); }
    if (wants('GOES')) { let [step, was] = [0, look(1, 0).rgb]; const first = was; for (let age = 1 / 128; age <= 0.5; age += 1 / 128) { const now = look(1, age).rgb; step = Math.max(step, ...now.map((v, k) => Math.abs(v - was[k]))); was = now; } const all = Math.max(...was.map((v, k) => Math.abs(v - first[k]))); claim('GOES', step < 1 && all > 2, `from the beginning to half way it changes by ${all.toFixed(1)} of 255 (over 2), in 64 steps of ${step.toFixed(2)} at most (1)`); }
  }
  if (wants('HANDED')) { const text = fs.readFileSync(path.join(ROOT, 'app/lib/backdrops/starfieldplus/draw-bodies.ts'), 'utf8'); claim('HANDED', /airHeight: s\.air\[n\],\s*lived: state\.age,/.test(text), 'the ground is drawn with its galaxy\'s age (read in the text: no picture proves it here)'); }
  process.exit(red === 0 ? 0 : 1);
}
