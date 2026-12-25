/**
 * THE SKY STRAIGHT OVERHEAD AS A SUN GOES DOWN (app/lib/backdrops/starfieldplus/terrain/overhead.ts; the working: Temp/SECOND-SUNS/overhead-air.cjs), as the coordinator asked for it, 2026-12-24. A mild world, READ off as visitors have it:
 *   DAY     with the sun 25 degrees up or more not one cell is another
 *   LAW     the table is the working's own: every layer of the air over one's head by the sunlight that still reaches it (to 0.02 of the light, 0.03 of its colours, over 22 heights of the sun in thin, usual and deep air)
 *   BLUE    overhead stays blue from there till the sun is 5 degrees under: never less than 1.35 times as much blue as red
 *   LASTS   with the sun 1 degree up it has over half of the light it had at 25, 4 under a sixth to a half; never darker than the old sky; and 12.5 under it is the night there was, cell for cell
 *   EVEN    it only ever grows darker, and by no more than 6 of 255 from one degree to the next, 25 degrees among them (no flash, as check-starfield-terrain has it, is 3 in a third of a degree)
 *   GRAIN   no wide arcs: for the light there is its cells differ from those beside them by less than three quarters of what they did (measured 0.68 of it in thin air, 0.15 and 0.24 in the others; 0.78 with the five tones), and its grain comes in over degrees, not in one picture
 *   TWO     each sun lights the high air for itself: with a second one still up it is the lighter by that one, and under a low red one alone as dark as with it alone
 *   CLOUDS  a cloud up there gains no more blue by it than the open sky behind it does (it is seen through, and lit from there): one sun as visitors have it, and a low yellow one with a red one 22 up
 * Plants (--plants, or HIGH_PLANT=number): each red at its own claim.
 */
const { spawn } = require('node:child_process');
const { load, fly } = require('./terrain-readable/lib.cjs'), { overhead } = require('./SECOND-SUNS/overhead-air.cjs');
const [O, G] = ['overhead.ts', 'globe.ts'];
const PLANTS = [
  ['the day too', 'DAY', [[O, 'Math.sin((24.95 * Math.PI) / 180)', 'Math.sin((80 * Math.PI) / 180)']]],
  ['the high air loses the sun with the ground', 'LAW', [[O, 'if (s < 0 && r * c < GROUND) {', 'if (s < 0) {']]],
  ['no ozone, and dusk in its place', 'BLUE', [[G, 'const day = topOf(HIGH_FROM);', 'const day = topOf(mu);']]],
  ['gone with the sun', 'LASTS', [[O, 'if (at <= 0) {', 'if (at <= 11.5) {']]],
  ['all at once', 'EVEN', [[G, 'dayAt(HIGH_FROM) * highEye(mu));', '1.6 * dayAt(HIGH_FROM) * highEye(mu));']]],
  ['the five tones', 'GRAIN', [[G, 'const fine = highOn && muCam < HIGH_FROM ?', 'const fine = highOn && muCam < -9 ?']]],
  ['its grain changed in one picture', 'GRAIN', [[G, 'Math.min(1, (HIGH_FROM - muCam) / 0.07, (muCam', 'Math.min(1, (muCam']]],
  ['the first sun alone', 'TWO', [[G, 'Math.max(highDay(mu1) * second.lit1, highDay(mu2) * second.lit2)', 'highDay(mu1) * second.lit1']]],
  ['its clouds are dyed blue', 'CLOUDS', [[G, 'const cloudLit = mix(v.colour, white, 0.8);', 'const cloudLit = mix(v.colour, HIGH_AIR.on ? pixel(110, 150, 255) : white, 0.8);']]],
];
if (process.argv.includes('--plants')) {
  let [next, bad] = [0, 0];
  const one = (n) => new Promise((done) => { const c = spawn(process.execPath, [__filename], { env: { ...process.env, HIGH_PLANT: String(n + 1) } }); let out = ''; c.stdout.on('data', (d) => (out += d)); c.stderr.on('data', (d) => (out += d)); c.on('close', () => { const [what, want] = PLANTS[n], red = out.split('\n').find((l) => l.startsWith(`FAIL ${want}`)); console.log(`${red ? 'seen red' : 'NOT SEEN'}: ${n + 1} ${what} (${red ?? out.slice(-400)})`); if (!red) bad += 1; done(); }); });
  Promise.all(Array.from({ length: 4 }, async () => { while (next < PLANTS.length) await one(next++); })).then(() => process.exit(bad === 0 ? 0 : 1));
} else {
  const plant = Number(process.env.HIGH_PLANT ?? 0), want = plant > 0 ? PLANTS[plant - 1][1] : null, wants = (name) => want === null || want === name;
  let red = 0; const claim = (name, ok, said) => { if (!ok) { red += 1; console.error(`AssertionError: ${name}: ${said}`); } console.log(`${ok ? 'ok  ' : 'FAIL'} ${name.padEnd(6)} ${said}`); };
  const now = load({ plants: plant > 0 ? PLANTS[plant - 1][2] : [] }), was = load({ plants: [[O, 'HIGH_AIR = { on: true', 'HIGH_AIR = { on: false']] });
  const [W, H, PITCH] = [160, 120, (62 * Math.PI) / 180], un = (v) => { const l = Math.hypot(...v); return v.map((c) => c / l); }, dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  for (const L of [now, was]) { const drawn = L.T.terrainDraw; L.T = Object.create(L.T, { terrainDraw: { value: (ts, w, px, ww, hh, v) => {
    // (Looking up: from 34 degrees to straight overhead.)
    const c = v.camera, up = un([c.px, c.py, c.pz]), f = un([c.fx, c.fy, c.fz]), d = dot(f, up), ahead = un(f.map((q, i) => q - up[i] * d)), F = ahead.map((q, i) => q * Math.cos(PITCH) + up[i] * Math.sin(PITCH)), D = ahead.map((q, i) => q * Math.sin(PITCH) - up[i] * Math.cos(PITCH));
    return drawn(ts, w, px, ww, hh, { ...v, fovHalf: 0.49, camera: { ...c, fx: F[0], fy: F[1], fz: F[2], dx: D[0], dy: D[1], dz: D[2] } });
  } } }); }
  const RED = now.E.pixel(255, 110, 70), WHITE = now.E.pixel(255, 250, 240);
  /** The sky up there, the sun `high` degrees up behind you (and a second one `other`): its picture, its mean red, green and blue, and how far its cells differ from the one beside each. */
  const look = (L, high, { depth = 0.7, other = null, read = false, ink = null, clouds = false, ink2 = WHITE, heats } = {}) => {
    L.Air.EVENING.on = true; L.FIN.READ.on = read; L.T.SKYCOVER.depth = depth; let px = null;
    const way = (at, up, round) => { const [e, a] = [(up * Math.PI) / 180, (round * Math.PI) / 180]; return at.g.map((v, i) => v * Math.sin(e) + (at.t[i] * Math.cos(a) + at.right[i] * Math.sin(a)) * Math.cos(e)); };
    fly(L, { kind: 'temperate', path: 'still', away: 1.01, frames: 5, W, H, clouds, user: 0, ...(clouds ? { sky: (g) => ({ ...g, cloud: g.cloud.map((c) => Math.min(1, c * 0.6 + 0.45)) }) } : {}), ...(ink === null ? {} : { sunInk: ink }), suns: (_n, at) => { const o = { first: way(at, high, 180) }; if (other !== null) { const [x, y, z] = way(at, other, 60); o.second = { x, y, z, lit1: 1, lit2: 1, ink: ink2, ...(heats === undefined ? {} : { heats }) }; } return o; } }, (f) => { px = f.px.slice(); });
    const s = [0, 0, 0]; let rough = 0; for (let y = 0; y < H; y += 1) for (let x = 0; x < W; x += 1) { const c = px[y * W + x]; for (let k = 0; k < 3; k += 1) s[k] += (c >>> (8 * k)) & 255; if (x > 0) rough += Math.abs(((c >>> 16) & 255) - ((px[y * W + x - 1] >>> 16) & 255)); }
    const rgb = s.map((v) => v / (W * H)); return { px, rgb, light: 0.3 * rgb[0] + 0.59 * rgb[1] + 0.11 * rgb[2], rough: rough / ((W - 1) * H) };
  };
  const other = (a, b) => a.px.reduce((n, c, i) => n + Number(c !== b.px[i]), 0);
  if (wants('DAY')) { const said = [80, 60, 40, 30, 25].map((up) => [up, other(look(now, up), look(was, up))]); claim('DAY', said.every(([, n]) => n === 0), `cells that are others with it: ${said.map(([up, n]) => `${n} at ${up}`).join(', ')}`); }
  if (wants('LAW')) {
    const M = now.High ?? null; if (M === null) throw new Error('the bench does not hand out overhead.ts');
    let [light, ink, where] = [0, 0, ''];
    for (const depth of [0.4, 0.7, 1]) { const mine = M.highAirOf(depth, 1), out = new Float64Array(4), top = overhead(25, depth); for (let up = 24; up >= -8; up -= 1.5) { M.highAt(mine, Math.sin((up * Math.PI) / 180), out); const it = overhead(up, depth), eye = Math.cbrt(it.sum / top.sum), d = Math.abs(out[0] - eye); if (d > light) [light, where] = [d, `${up} degrees, air ${depth}`]; if (eye > 0.06) for (let i = 0; i < 3; i += 1) ink = Math.max(ink, Math.abs(out[1 + i] - ((it.light[i] / it.sum) / (top.light[i] / top.sum)) ** (1 / 2.2))); } }
    claim('LAW', light < 0.02 && ink < 0.03, `its light is ${light.toFixed(3)} from the working's at most (0.02; ${where}), its colours ${ink.toFixed(3)} (0.03)`);
  }
  if (wants('BLUE') || wants('LASTS') || wants('EVEN') || wants('GRAIN')) for (const depth of plant > 0 ? [0.7] : [0.4, 0.7, 1]) {
    const run = []; for (let up = 28; up >= -13; up -= 1) run.push([up, look(now, up, { depth })]); const at = (up) => run.find(([u]) => u === up)[1];
    const blue = run.filter(([up]) => up <= 25 && up >= -5).map(([up, l]) => [l.rgb[2] / l.rgb[0], up]).sort((a, b) => a[0] - b[0])[0];
    if (wants('BLUE')) claim('BLUE', blue[0] >= 1.35, `air ${depth}: ${blue[0].toFixed(2)} times as much blue as red at the least, the sun at ${blue[1]} degrees (1.35)`);
    const [one, four, end] = [at(1).light / at(25).light, at(-4).light / at(25).light, other(at(-13), look(was, -13, { depth }))], darker = Math.max(...[10, 2, -4, -7, -9, -11].map((up) => look(was, up, { depth }).light - at(up).light));
    if (wants('LASTS')) claim('LASTS', one > 0.5 && four > 1 / 6 && four < 0.5 && end === 0 && darker < 0.5, `air ${depth}: with the sun 1 degree up ${one.toFixed(2)} of the light at 25 (over 0.5), 4 under ${four.toFixed(2)} (0.17 to 0.5); darker than the old sky by ${darker.toFixed(2)} of 255 at most (0.5); 13 under ${end} cells are not the night's there was`);
    let [rise, step, where] = [0, 0, 0]; run.slice(1).forEach(([up, l], k) => { const d = run[k][1].light - l.light; rise = Math.max(rise, -d); if (d > step) [step, where] = [d, up]; });
    if (wants('EVEN')) claim('EVEN', rise < 0.3 && step < 6, `air ${depth}: from one degree to the next lighter by ${rise.toFixed(2)} of 255 at most (0.3), darker by ${step.toFixed(2)} (6), at ${where}`);
    if (wants('GRAIN')) { const old = look(was, 15, { depth }), [a, b] = [at(15).rough / at(15).light, old.rough / old.light]; let jump = 0; for (let up = 25.4; up > 20; up -= 0.2) { const d = Math.abs(((l, m) => l.rough / l.light - m.rough / m.light)(look(now, up, { depth }), look(now, up - 0.2, { depth }))); jump = Math.max(jump, d); } claim('GRAIN', a < 0.73 * b && jump < 0.25 * b, `air ${depth}: a cell differs from the one beside it by ${a.toFixed(2)} of its light, it was ${b.toFixed(2)} (0.73 of it); its grain changes by ${jump.toFixed(2)} at most from a fifth of a degree to the next (a quarter of that)`); }
  }
  if (wants('TWO')) {
    const [alone, both, white] = [look(now, 2, { read: true, ink: RED }), look(now, 2, { read: true, ink: RED, other: 20 }), look(now, 20, { read: true, ink: RED })], gone = look(now, 2, { read: true, ink: RED, other: -20 });
    claim('TWO', both.light > alone.light + 5 && both.light > 0.8 * white.light && Math.abs(gone.light - alone.light) < 2, `a red sun 2 degrees up: ${alone.light.toFixed(1)} of 255 overhead; with a white one 20 up ${both.light.toFixed(1)} (a sun 20 up alone ${white.light.toFixed(1)}); with that one gone ${gone.light.toFixed(1)}`);
  }
  if (wants('CLOUDS')) for (const [what, up, how] of [['one sun 5 up', 5, {}], ['one 2 under', -2, {}], ['a yellow one 5 up and a red one 22', 5, { read: true, ink: now.E.pixel(255, 214, 150), ink2: RED, other: 22, heats: [0.42, 0.03] }]]) {
    const [c1, s1, c0, s0] = [look(now, up, { ...how, clouds: true }), look(now, up, how), look(was, up, { ...how, clouds: true }), look(was, up, how)], blue = (c) => ((c >>> 16) & 255) - (c & 255); let [n, cloud, sky] = [0, 0, 0];
    for (let i = 0; i < W * H; i += 1) if (c0.px[i] !== s0.px[i]) { n += 1; cloud += blue(c1.px[i]) - blue(c0.px[i]); sky += blue(s1.px[i]) - blue(s0.px[i]); }
    claim('CLOUDS', n > 150 && cloud / n <= Math.max(0, sky / n) + 1, `${what}: over ${n} cells a cloud covers it gains ${(cloud / n).toFixed(1)} of 255 of blue over red, the open sky there ${(sky / n).toFixed(1)}`);
  }
  process.exit(red === 0 ? 0 : 1);
}
