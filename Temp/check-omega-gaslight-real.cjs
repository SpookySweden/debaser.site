/**
 * LIVING SKY part 6 wired (`LIVING-SKY.md` PART 6, "Proof"): `nebulae.ts` lights its clouds by `gaslight.ts`, drawn for real
 * (HOME's biggest lit cloud, seen from 2,400 away; `Temp/LIVING-SKY/gaslight-scene.cjs`).
 *
 *  1. Two suns in a cloud 500 apart, gold and blue (COLOURS WHITE, so the colour is the suns'): the gas within 160 of each is within
 *     30 degrees of that sun's hue, and midway it is neither's.
 *  2. A nova at the cloud's middle lights it in rings: at 0.5 to 3 s the brightened gas is a ring at the shell (its middle within it,
 *     none past it), running outward; at 6 s, past the cloud, nothing brightened; after the shell, the gas round it keeps the nova's
 *     colour, less at 40 s than at 14 s, and at 70 s the picture is dot for dot as with no nova.
 *  3. A nova in a gap changes no cell till its shell reaches gas, nor by its afterglow; one in the cloud nothing past its shell or afterglow.
 *  4. Motion off: no shell (none brightened past the afterglow's 600), the afterglow only.
 *  5. A cloud a shell is in is worked afresh each picture (`keep` on): never the picture before drawn again; with none, it is.
 *  6. With no novas and no suns, the clouds are as before part 6 (`NEBULAE_SRC`'s copy from git at 5d9ed77d, when git can say,
 *     with the budget and the far stain's ink since laid on: `LIVING-SKY/since-before.cjs`).
 *  7. The sim: a NOVA in a galaxy with gas starts one in the gas at its sun, in a colour, at the next picture, and steps it.
 * Planted bugs: node Temp/LIVING-SKY/mutate-gaslight-real.cjs. Run: npm run checks -- --only check-omega-gaslight-real
 */
const assert = require('node:assert');
const path = require('node:path');
const os = require('node:os');
const fs = require('node:fs');
const { spawnSync } = require('node:child_process');
setTimeout(() => process.exit(3), 4 * 60_000).unref();
const S = require('./LIVING-SKY/gaslight-scene.cjs');
const { kit, N, G, cloud, W, H, FOCAL, D, picture, novasAt, onScreen, lum } = S;
const facts = [];

const none = picture();
const [cx, cy] = onScreen(cloud.x, cloud.y, cloud.z);
const gassy = none.filter((c) => c !== 0).length;
assert.ok(gassy > 3000, `the cloud is on the screen: ${gassy} cells of gas`);
/**
 * The cells a picture has brightened (by a fifth and more) over the one with no nova, each with its distance from the star on the
 * screen in galaxy units at the star's depth. (Seen flat, a sample's distance there is never more than its true distance.)
 */
function brightened(pixels) {
  const out = [];
  for (let n = 0; n < pixels.length; n += 1) {
    if (pixels[n] === none[n] || !(lum(pixels[n]) > lum(none[n]) * 1.2 + 6)) continue;
    out.push({ rho: (Math.hypot((n % W) - cx, Math.floor(n / W) - cy) * D) / FOCAL });
  }
  return out;
}
const quantile = (list, f) => list.map((b) => b.rho).sort((a, b) => a - b)[Math.floor(f * (list.length - 1))];
const WHITE = 0xffffffff;
const nova = (age, more = {}) => novasAt([{ x: cloud.x, y: cloud.y, z: cloud.z, age, colour: kit.palette['brilliant-pink'], ...more }]);
const { speed, thick } = G.GASLIGHT;

/* ---- 2. rings, then an afterglow */
{
  // The cloud is 847 across from its middle: the shell runs through it in its first 3 s or so.
  let lastMid = 0;
  for (const age of [0.5, 1, 1.5, 2, 3]) {
    const ring = brightened(picture({ novas: nova(age) }));
    const [inner, outer] = [speed * age - thick / 2, speed * age + thick / 2];
    const [low, mid, high, most] = [quantile(ring, 0.05), quantile(ring, 0.5), quantile(ring, 0.95), quantile(ring, 1)];
    facts.push(`${age} s: ${ring.length} cells brightened, from ${Math.round(low)} (5%) through ${Math.round(mid)} to ${Math.round(high)} (95%), at most ${Math.round(most)}; the shell ${inner}-${outer}`);
    assert.ok(ring.length > 100, `at ${age} s the shell brightens the gas (${ring.length} cells)`);
    // (Gas nearer the camera than the star looks further out: within the shell, by at most D / (D - outer).)
    assert.ok(most <= (outer * D) / (D - outer) + 20, `at ${age} s nothing brightened past the shell (${Math.round(most)} past ${outer})`);
    assert.ok(mid >= inner - 60 && mid <= outer, `at ${age} s the brightened gas is a ring at the shell, not round the star (middle ${Math.round(mid)}, shell ${inner}-${outer})`);
    assert.ok(mid > lastMid, `the ring runs outward (${Math.round(mid)} after ${Math.round(lastMid)})`);
    lastMid = mid;
  }
  const six = brightened(picture({ novas: nova(6) }));
  facts.push(`6 s: ${six.length} cells brightened (the shell, at ${speed * 6 - thick / 2}, is past the cloud)`);
  assert.equal(six.length, 0, 'at 6 s the ring has gone out past the cloud: nothing brightened');
  // The afterglow: cells changed (the nova's colour), fewer and less as it fades; at 70 s nothing.
  const changed = (pixels) => {
    let [cells, by] = [0, 0];
    for (let n = 0; n < pixels.length; n += 1) if (pixels[n] !== none[n]) [cells, by] = [cells + 1, by + Math.abs(S.lum(pixels[n]) - S.lum(none[n])) + 1];
    return { cells, by };
  };
  const [g14, g40, g70] = [changed(picture({ novas: nova(14) })), changed(picture({ novas: nova(40) })), changed(picture({ novas: nova(70) }))];
  facts.push(`afterglow: ${g14.cells} cells changed at 14 s, ${g40.cells} at 40 s, ${g70.cells} at 70 s`);
  assert.ok(g14.cells > 100, `after the shell, the gas round the star keeps the nova's colour: ${g14.cells} cells`);
  assert.ok(g40.by < g14.by, `fading: ${g40.by} at 40 s, ${g14.by} at 14 s`);
  const n70 = nova(0);
  G.stepNovas(n70, 70);
  assert.equal(n70.list.length, 0, 'at 70 s the nova has gone');
  assert.equal(changed(picture({ novas: n70 })).cells, 0, 'at 70 s the picture is dot for dot as with no nova');
}

/* ---- 3. a nova in a gap */
{
  // A point well between clouds: the farthest from every cloud's reach within the disc's middle.
  let best = null;
  for (let a = 0; a < 64; a += 1) for (const r of [600, 1000, 1400, 1800]) {
    const [x, z] = [Math.cos((a / 64) * Math.PI * 2) * r, Math.sin((a / 64) * Math.PI * 2) * r];
    const clear = Math.min(...S.clouds.map((c) => Math.hypot(c.x - x, c.y, c.z - z) - c.reach));
    if (best === null || clear > best.clear) best = { x, z, clear };
  }
  const reaches = (best.clear - G.GASLIGHT.thick / 2) / G.GASLIGHT.speed;
  facts.push(`a gap: ${Math.round(best.clear)} from any cloud's reach; its shell reaches gas at ${reaches.toFixed(1)} s`);
  assert.ok(reaches > 0.3, 'a gap the shell takes a while to cross');
  const early = picture({ novas: novasAt([{ x: best.x, y: 0, z: best.z, age: reaches * 0.8, colour: WHITE }]) });
  assert.ok(early.every((c, n) => c === none[n]), 'a nova in a gap changes no cell before its shell reaches gas');
  if (best.clear > G.GASLIGHT.range) {
    const after = picture({ novas: novasAt([{ x: best.x, y: 0, z: best.z, age: 20, colour: WHITE }]) });
    assert.ok(after.every((c, n) => c === none[n]), "a nova in a gap: its afterglow, further from any gas than its reach, changes no cell");
  }
  // And the cloud's own: nothing changes further from the star than the shell or the afterglow reaches (a faint cell of gas may
  // show where it was too faint to draw; seen flat, gas nearer the camera looks further out, by at most D / (D - reach)).
  for (const [age, reach] of [[2, speed * 2 + thick / 2], [20, G.GASLIGHT.range]]) {
    const p = picture({ novas: novasAt([{ x: cloud.x, y: cloud.y, z: cloud.z, age, colour: WHITE }]) });
    let [stray, changed] = [0, 0];
    for (let n = 0; n < p.length; n += 1) {
      if (p[n] === none[n]) continue;
      changed += 1;
      if ((Math.hypot((n % W) - cx, Math.floor(n / W) - cy) * D) / FOCAL > (reach * D) / (D - reach) + 20) stray += 1;
    }
    assert.ok(changed > 100, `at ${age} s the nova changes its cloud (${changed} cells)`);
    assert.equal(stray, 0, `at ${age} s nothing changes past ${reach} of the star (${stray} cells)`);
  }
}

/* ---- 4. motion off */
{
  const still = nova(0, { motion: false });
  assert.equal(G.shellsOf(still).length, 0, 'motion off: no shell');
  const lit = brightened(picture({ novas: still }));
  const far = lit.filter((b) => b.rho > (G.GASLIGHT.range * D) / (D - G.GASLIGHT.range) + 20).length;
  assert.equal(far, 0, `motion off: nothing past the afterglow's ${G.GASLIGHT.range} changes (${far} blocks)`);
}

/* ---- 5. worked afresh while a shell passes */
{
  picture({ keep: true });
  picture({ keep: true });
  const quiet = N.CLOUDS_DREW.kept;
  const shell = nova(3);
  // (The whole of it worked out, as a picture with nothing kept does: not kept, and not a part shared over pictures either.)
  picture({ novas: shell });
  const whole = N.CLOUDS_DREW.samples;
  picture({ novas: shell, keep: true });
  let [reused, least] = [false, Infinity];
  for (let n = 0; n < 4; n += 1) {
    G.stepNovas(shell, 1 / 30);
    picture({ novas: shell, keep: true });
    if (N.CLOUDS_DREW.kept) reused = true;
    least = Math.min(least, N.CLOUDS_DREW.samples);
  }
  assert.ok(quiet, 'with no shell, the gas is drawn again as it was while the view stands');
  assert.ok(!reused, 'with a shell in the cloud, it is worked afresh each picture');
  assert.ok(least >= whole * 0.9, `and all of it each picture, not shared out: ${least} samples at the least of ${whole}`);
  facts.push(`a shell passing: each picture works ${least} samples at the least, of ${whole} for the whole`);
}

/* ---- 1. two suns */
{
  const off = 250;
  const suns = [
    { x: cloud.x - off, y: cloud.y, z: cloud.z, radius: 6, heat: 0.5 },
    { x: cloud.x + off, y: cloud.y, z: cloud.z, radius: 6, heat: 0.5 },
  ];
  const inks = [kit.palette.daffodil, kit.palette['royal-blue']];
  // (On a black ground: the default's pink would tint the thin gas.)
  const p = picture({ suns, colours: 'white', sunColour: (k) => inks[k], ground: kit.E.pixel(0, 0, 0) });
  const hueOf = (r, g, b) => {
    const [mx, mn] = [Math.max(r, g, b), Math.min(r, g, b)];
    if (mx - mn < 1e-6) return NaN;
    const h = mx === r ? ((g - b) / (mx - mn)) % 6 : mx === g ? (b - r) / (mx - mn) + 2 : (r - g) / (mx - mn) + 4;
    return ((h * 60) + 360) % 360;
  };
  const rgb = (c) => [c & 255, (c >>> 8) & 255, (c >>> 16) & 255];
  const apart = (a, b) => Math.abs(((a - b + 540) % 360) - 180);
  const hueNear = (gx, gy, gz, within, from = 0) => {
    const [sx, sy] = onScreen(gx, gy, gz);
    let [r, g, b, n] = [0, 0, 0, 0];
    const cells = (within * FOCAL) / D;
    for (let y = Math.max(0, Math.floor(sy - cells)); y < Math.min(H, sy + cells); y += 1) for (let x = Math.max(0, Math.floor(sx - cells)); x < Math.min(W, sx + cells); x += 1) {
      const d = Math.hypot(x - sx, y - sy);
      const c = p[y * W + x];
      if (d > cells || d < (from * FOCAL) / D || c === 0) continue;
      const [cr, cg, cb] = rgb(c);
      [r, g, b, n] = [r + cr, g + cg, b + cb, n + 1];
    }
    const [ar, ag, ab] = [r / n, g / n, b / n];
    return { hue: hueOf(ar, ag, ab), n, sat: (Math.max(ar, ag, ab) - Math.min(ar, ag, ab)) / Math.max(1, ar, ag, ab) };
  };
  const [gold, blue] = inks.map((c) => hueOf(...rgb(c)));
  const nearGold = hueNear(suns[0].x, suns[0].y, suns[0].z, 160, 40);
  const nearBlue = hueNear(suns[1].x, suns[1].y, suns[1].z, 160, 40);
  const mid = hueNear(cloud.x, cloud.y, cloud.z, 50);
  facts.push(`two suns: by the gold ${nearGold.hue.toFixed(0)} (its ${gold.toFixed(0)}, ${nearGold.n} cells, ${nearGold.sat.toFixed(2)} of full colour), by the blue ${nearBlue.hue.toFixed(0)} (its ${blue.toFixed(0)}, ${nearBlue.n} cells, ${nearBlue.sat.toFixed(2)}), midway ${mid.hue.toFixed(0)} (${mid.sat.toFixed(2)})`);
  assert.ok(nearGold.n > 20 && nearBlue.n > 20 && mid.n > 5, 'gas round both suns and midway');
  assert.ok(apart(nearGold.hue, gold) <= 30, `by the gold sun, its hue: ${nearGold.hue.toFixed(0)} against ${gold.toFixed(0)}`);
  assert.ok(apart(nearBlue.hue, blue) <= 30, `by the blue sun, its hue: ${nearBlue.hue.toFixed(0)} against ${blue.toFixed(0)}`);
  // (Since 2026-12-23 no sun blows a hollow with its colour on the edge, so midway the two lights cancel to grey: the hue of a grey says nothing.)
  const grey = mid.sat < Math.min(nearGold.sat, nearBlue.sat) / 4;
  assert.ok(grey || (!(apart(mid.hue, gold) <= 10) && !(apart(mid.hue, blue) <= 10)), `midway neither's: ${mid.hue.toFixed(0)}, ${mid.sat.toFixed(2)} of full colour`);
  // And more of each sun's colour by it than midway, where neither is near (the light's amount is by place, not only its hue).
  assert.ok(nearGold.sat > mid.sat && nearBlue.sat > mid.sat, `more colour by each sun than midway: ${nearGold.sat.toFixed(2)}, ${nearBlue.sat.toFixed(2)} against ${mid.sat.toFixed(2)}`);
}

/* ---- 6. no novas, no suns: as before part 6 */
{
  const got = spawnSync('git', ['show', '5d9ed77d:app/lib/backdrops/starfieldplus/nebulae.ts'], { cwd: path.join(__dirname, '..'), encoding: 'utf8', maxBuffer: 64 << 20 });
  if (got.status === 0 && !process.env.NEBULAE_SRC) {
    const to = path.join(os.tmpdir(), 'gaslight-real-before-nebulae.ts');
    // (With what nebulae.ts changed since on purpose laid on: `LIVING-SKY/since-before.cjs`.)
    fs.writeFileSync(to, require('./LIVING-SKY/since-before.cjs')(got.stdout));
    const run = spawnSync(process.execPath, ['-e', "const S=require(process.argv[1]);const p=S.picture();console.log(require('node:crypto').createHash('sha1').update(Buffer.from(p.buffer)).digest('hex'))", path.join(__dirname, 'LIVING-SKY', 'gaslight-scene.cjs')], { env: { ...process.env, NEBULAE_SRC: to }, encoding: 'utf8', timeout: 120_000 });
    const now = require('node:crypto').createHash('sha1').update(Buffer.from(none.buffer)).digest('hex');
    assert.equal(run.stdout.trim(), now, 'with no novas and no suns the clouds are as before part 6');
    facts.push(`no novas, no suns: as at 5d9ed77d (${now.slice(0, 8)})`);
  } else facts.push('no novas, no suns: NOT compared with before part 6 (no git here, or a planted copy)');
}

/* ---- 7. the sim: a NOVA blown in OMEGA starts one in the gas, at its sun, and steps it */
{
  const { world } = S;
  const values = kit.VALUES({ orbits: 0 });
  const k = 40;
  const { state, e } = kit.stateAt(world, W, H, values, k, 0);
  const held = kit.ST.NOVAS_IN_GAS;
  kit.picture(state, values, W, H, e);
  const before = held.novas.list.length;
  kit.ST.starfieldplusEngine.action(state, 'nova', values, e);
  assert.equal(held.blown.length, 1, 'a NOVA in a galaxy with gas is set to start in the gas');
  const blew = held.blown[0];
  kit.picture(state, values, W, H, e);
  assert.equal(held.blown.length, 0, 'the next picture starts it');
  assert.equal(held.novas.list.length, before + 1, 'one nova in the gas');
  const v = held.novas.list[held.novas.list.length - 1];
  assert.ok(Math.hypot(v.x - blew.x, v.y - blew.y, v.z - blew.z) < 1e-6 && v.colour !== 0, "at its sun's place, in a colour");
  const age = v.age;
  for (let n = 0; n < 30; n += 1) kit.ST.starfieldplusEngine.step(state, values, e);
  kit.picture(state, values, W, H, e);
  facts.push(`the sim: a NOVA at sun ${blew.k} starts one in the gas; ${(v.age - age).toFixed(2)} s on after 30 steps`);
  assert.ok(v.age > age, `stepped once a picture (${age} then ${v.age})`);
}

for (const fact of facts) console.log('  ' + fact);
console.log('check-omega-gaslight-real: ok');
