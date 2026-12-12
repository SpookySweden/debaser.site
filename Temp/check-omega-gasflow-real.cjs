/**
 * LIVING SKY part 7 wired (`LIVING-SKY.md` PART 7, "Proof"): `nebulae.ts` streams the cloud you are in or nearest and keeps your
 * wake, by `gasflow.ts`, drawn for real (HOME's biggest lit cloud; `Temp/LIVING-SKY/gaslight-scene.cjs`).
 *
 *  1. It streams slowly and evenly: seen from 2,400 away, 5 s on, the picture has changed, and is more like the one before slid
 *     along the arm (half the cells 5 s at 0.02 of its size a second make) than slid against it (blurred: the parts that do not
 *     move, its outline and the light, pull the best match to none); from one picture to the next (1/30 s), every 2 s over a turn
 *     (40 s), the change on the whole stands out nowhere (no snap) and is little more than the slow stir's alone (no boiling).
 *  2. The wake: a flight of 600 through its middle, then a look at it from 700 off: the gas on the path is under half its light;
 *     8 s after the flight stops (the wake stepped with the camera standing off), back within 10%.
 *  3. Motion off: the picture is dot for dot as with no flow at all, and the wake is emptied.
 *  4. Only the one cloud (the one you are in or nearest) moves: every cell the flow changes is within that cloud on the screen.
 *  5. With no flow, the clouds are as before part 7 (`NEBULAE_SRC`'s copy from git at 113f9029, when git can say, with the
 *     budget and the far stain's ink since laid on: `LIVING-SKY/since-before.cjs`).
 *  6. The sim: in a galaxy with gas, the wake is stepped with the camera once a picture (it holds the camera's place), and the flow
 *     handed to the clouds moves (the nearest cloud's samples are streamed).
 * Planted bugs: node Temp/LIVING-SKY/mutate-gasflow-real.cjs. Run: npm run checks -- --only check-omega-gasflow-real
 */
const assert = require('node:assert');
const path = require('node:path');
const os = require('node:os');
const fs = require('node:fs');
const { spawnSync } = require('node:child_process');
setTimeout(() => process.exit(3), 5 * 60_000).unref();
const S = require('./LIVING-SKY/gaslight-scene.cjs');
const { kit, cloud, W, H, FOCAL, D, picture, cameraAt, onScreen, lum } = S;
const F = kit.of('starfieldplus', 'gasflow.ts');
const facts = [];
const only = [cloud];
const moving = () => ({ wake: F.newWake(), moving: true });
const lit = (p) => p.reduce((n, c) => n + (c !== 0 ? 1 : 0), 0);
const differ = (a, b) => a.reduce((n, c, i) => n + (c !== b[i] ? 1 : 0), 0);

/* ---- 1. streams slowly and evenly, along the arm */
{
  const flow = moving();
  const at = (t) => picture({ only, flow, clock: t });
  // Brightness, blurred over 13 cells (the dither and the tones out of it).
  const blur = (p) => {
    const l = Float32Array.from(p, (c) => (c === 0 ? 0 : lum(c)));
    const o = new Float32Array(l.length);
    for (let y = 6; y < H - 6; y += 1) for (let x = 6; x < W - 6; x += 1) {
      let s = 0;
      for (let dy = -6; dy <= 6; dy += 3) for (let dx = -6; dx <= 6; dx += 3) s += l[(y + dy) * W + x + dx];
      o[y * W + x] = s / 25;
    }
    return o;
  };
  // How unlike b is a slid `sx` cells across, where both have gas.
  const unlike = (a, b, sx) => {
    let [sum, n] = [0, 0];
    for (let y = 40; y < H - 40; y += 1) for (let x = 40; x < W - 40; x += 1) {
      const [u, v] = [a[y * W + x - sx], b[y * W + x]];
      if (u === 0 || v === 0) continue;
      sum += Math.abs(u - v);
      n += 1;
    }
    return sum / Math.max(1, n);
  };
  // The arm's way, across the screen (the camera looks along +z, x to the right): 5 s make `cells` of it.
  const round = Math.hypot(cloud.x, cloud.z);
  const across = -cloud.z / round;
  const cells = (5 * F.GASFLOW.speed * cloud.r * FOCAL) / D;
  const by = Math.sign(across) * Math.max(2, Math.round(Math.abs(across) * cells * 0.5));
  let [toward, against, moved, all] = [0, 0, 0, 0];
  for (const t of [100, 110, 120, 130]) {
    const [p, q] = [at(t), at(t + 5)];
    const [a, b] = [blur(p), blur(q)];
    toward += unlike(a, b, by);
    against += unlike(a, b, -by);
    moved += differ(p, q);
    all += lit(p);
  }
  facts.push(`5 s on (4 times): ${((moved / all) * 100).toFixed(0)}% of its cells changed; slid ${by} cells along the arm it is ${(toward / 4).toFixed(1)} unlike, ${-by} against it ${(against / 4).toFixed(1)}`);
  assert.ok(moved > all * 0.05, `in 5 s the cloud has moved (${moved} of ${all})`);
  assert.ok(toward < against, `it moves along the arm, not against it (${toward.toFixed(0)} against ${against.toFixed(0)})`);
  // From one picture to the next (1/30 s), every 2 s over a whole turn: how much brighter or darker its cells are, on the whole.
  // (A cell's tone is dithered: the least slide turns a share of its cells a tone up or down, as the slow stir alone does, so
  // the share of cells changed is no measure; a snap or a boil is the change standing out from the rest of the turn.)
  const change = (p, q) => {
    let [sum, n] = [0, 0];
    for (let i = 0; i < p.length; i += 1) {
      if (p[i] === 0 && q[i] === 0) continue;
      sum += Math.abs((p[i] === 0 ? 0 : lum(p[i])) - (q[i] === 0 ? 0 : lum(q[i])));
      n += 1;
    }
    return sum / Math.max(1, n);
  };
  const turn = [];
  for (let t = 0; t < F.GASFLOW.turn; t += 2) turn.push({ t, by: change(at(t), at(t + 1 / 30)) });
  const stir = [0, 10, 20, 30].map((t) => change(picture({ only, clock: t }), picture({ only, clock: t + 1 / 30 })));
  const middle = turn.map((x) => x.by).sort((a, b) => a - b)[Math.floor(turn.length / 2)];
  const worst = turn.reduce((a, b) => (b.by > a.by ? b : a));
  const stirred = stir.reduce((a, b) => a + b, 0) / stir.length;
  facts.push(`a picture to the next (1/30 s), every 2 s over a turn: ${middle.toFixed(1)} a cell in the middle, ${worst.by.toFixed(1)} at the most (${worst.t} s); the stir alone ${stirred.toFixed(1)}`);
  assert.ok(worst.by <= middle * 1.4, `no snap: no picture-to-picture change stands out over the turn (${worst.by.toFixed(1)} at ${worst.t} s, ${middle.toFixed(1)} in the middle)`);
  assert.ok(middle <= stirred * 4 + 2, `slow: a picture to the next changes little more than the stir alone does (${middle.toFixed(1)}, the stir ${stirred.toFixed(1)})`);
}

/* ---- 2. the wake */
{
  const flow = moving();
  const from = [cloud.x - 300, cloud.y, cloud.z];
  // Flown in 6 s at 100 a second, a place kept each second; then the look from 700 off, the camera standing there.
  for (let t = 0; t <= 6; t += 1 / 30) F.stepWake(flow.wake, from[0] + 100 * t, from[1], from[2], 1 / 30, true);
  const camera = cameraAt(cloud.x, cloud.y, cloud.z - 700);
  const band = (p) => {
    let [sum, n] = [0, 0];
    for (let x = -250; x <= 250; x += 10) {
      const [sx, sy] = onScreen(cloud.x + x, cloud.y, cloud.z, camera);
      for (let dy = -4; dy <= 4; dy += 1) for (let dx = -4; dx <= 4; dx += 1) {
        const c = p[Math.round(sy + dy) * W + Math.round(sx + dx)];
        sum += c === 0 ? 0 : lum(c);
        n += 1;
      }
    }
    return sum / n;
  };
  const none = band(picture({ only, camera, clock: 50, flow: { wake: F.newWake(), moving: true } }));
  const after = band(picture({ only, camera, clock: 50, flow }));
  facts.push(`the wake: on the path ${after.toFixed(0)} against ${none.toFixed(0)} with none (${((after / none) * 100).toFixed(0)}%), ${flow.wake.n} places`);
  assert.ok(none > 20, `gas on the path to clear (${none.toFixed(0)})`);
  assert.ok(after < none * 0.5, `the gas on the path flown is under half its light (${((after / none) * 100).toFixed(0)}%)`);
  for (let t = 0; t < 8; t += 1 / 30) F.stepWake(flow.wake, camera.x, camera.y, camera.z, 1 / 30, true);
  const later = band(picture({ only, camera, clock: 50, flow }));
  facts.push(`8 s on: ${later.toFixed(0)} (${((later / none) * 100).toFixed(0)}%)`);
  assert.ok(Math.abs(later - none) <= none * 0.1, `8 s after, back within 10% (${((later / none) * 100).toFixed(0)}%)`);
}

/* ---- 3. motion off */
{
  const flow = moving();
  F.stepWake(flow.wake, cloud.x, cloud.y, cloud.z - 700, 1, true);
  const off = { wake: flow.wake, moving: false };
  const camera = cameraAt(cloud.x, cloud.y, cloud.z - 700);
  const p = picture({ only, camera, clock: 0, flow: off });
  const q = picture({ only, camera, clock: 0 });
  assert.equal(differ(p, q), 0, 'motion off: as with no flow at all');
  F.stepWake(flow.wake, 0, 0, 0, 1 / 30, false);
  assert.equal(flow.wake.n, 0, 'motion off: the wake emptied');
}

/* ---- 4. only the one cloud */
{
  const p = picture({ clock: 30, flow: moving() });
  const q = picture({ clock: 30 });
  // The one you are nearest (to its reach), of those ahead; as the gas has it, and its circle on the screen.
  const { CAMERA } = S;
  const ahead = S.clouds.filter((c) => c.z - CAMERA.z > c.reach);
  const nearest = ahead.reduce((a, c) => (Math.hypot(c.x - CAMERA.x, c.y - CAMERA.y, c.z - CAMERA.z) - c.reach < Math.hypot(a.x - CAMERA.x, a.y - CAMERA.y, a.z - CAMERA.z) - a.reach ? c : a));
  const [sx, sy] = onScreen(nearest.x, nearest.y, nearest.z);
  const deep = nearest.z - CAMERA.z;
  const reach = (nearest.reach * FOCAL) / (deep - nearest.reach) + 4;
  let [changed, stray] = [0, 0];
  for (let n = 0; n < p.length; n += 1) {
    if (p[n] === q[n]) continue;
    changed += 1;
    if (Math.hypot((n % W) - sx, Math.floor(n / W) - sy) > reach) stray += 1;
  }
  facts.push(`all clouds drawn: ${changed} cells move, ${stray} outside the nearest cloud (${nearest === cloud ? "the one looked at" : "another"}, ${Math.round(deep)} ahead)`);
  assert.ok(changed > 100, 'the nearest cloud moves');
  assert.equal(stray, 0, 'no other cloud moves');
}

/* ---- 5. no flow: as before part 7 */
{
  const none = picture({ clock: 30 });
  const got = spawnSync('git', ['show', '113f9029:app/lib/backdrops/starfieldplus/nebulae.ts'], { cwd: path.join(__dirname, '..'), encoding: 'utf8', maxBuffer: 64 << 20 });
  if (got.status === 0 && !process.env.NEBULAE_SRC) {
    const to = path.join(os.tmpdir(), 'gasflow-real-before-nebulae.ts');
    // (With what nebulae.ts changed since on purpose laid on: `LIVING-SKY/since-before.cjs`.)
    fs.writeFileSync(to, require('./LIVING-SKY/since-before.cjs')(got.stdout));
    const run = spawnSync(process.execPath, ['-e', "const S=require(process.argv[1]);const p=S.picture({clock:30});console.log(require('node:crypto').createHash('sha1').update(Buffer.from(p.buffer)).digest('hex'))", path.join(__dirname, 'LIVING-SKY', 'gaslight-scene.cjs')], { env: { ...process.env, NEBULAE_SRC: to }, encoding: 'utf8', timeout: 120_000 });
    const now = require('node:crypto').createHash('sha1').update(Buffer.from(none.buffer)).digest('hex');
    assert.equal(run.stdout.trim(), now, 'with no flow the clouds are as before part 7');
    facts.push(`no flow: as at 113f9029 (${now.slice(0, 8)})`);
  } else facts.push('no flow: NOT compared with before part 7 (no git here, or a planted copy)');
}

/* ---- 6. the sim */
{
  const { world } = S;
  const values = kit.VALUES({ orbits: 0 });
  const { state, e } = kit.stateAt(world, W, H, values, 40, 0);
  const held = kit.ST.NOVAS_IN_GAS;
  kit.picture(state, values, W, H, e);
  let flowed = 0;
  for (let n = 0; n < 40; n += 1) {
    kit.ST.starfieldplusEngine.step(state, values, e);
    kit.picture(state, values, W, H, e);
    flowed = Math.max(flowed, S.N.CLOUDS_DREW.flowed);
  }
  const { wake } = held.flow;
  assert.ok(held.flow.moving, 'motion on: the flow moves');
  assert.ok(wake.n >= 1, `the wake holds the camera's places (${wake.n})`);
  assert.ok(flowed > 0, `the flow reaches the clouds: the nearest streams (${flowed} samples at the most in a picture)`);
  facts.push(`the sim: after 40 pictures the wake holds ${wake.n} places, the newest ${wake.age[wake.n - 1].toFixed(2)} s old; up to ${flowed} samples a picture streamed`);
}

for (const fact of facts) console.log('  ' + fact);
console.log('check-omega-gasflow-real: ok');
