/**
 * LIVING SKY part 4's check (`LIVING-SKY.md`, "Proof" of PART 4): the near wisps (`starfieldplus/wisps.ts`) on the real field
 * (`cyclical/field.ts`). Pure arithmetic, no browser. `WISPS_SRC` / `FIELD_SRC` point it at a planted copy (see
 * `Temp/LIVING-SKY/mutate-wisps.cjs`, which must see this go red on every plant).
 *
 *  1. Counts. Places holding a wisp: a gap (gas-poor all across the box) under 4; an arm: the middle of the real arms' good stretches
 *     15 to 40; inside a great cloud (gas + 0.5) over 55.
 *  2. Parallax. Flying 300 sideways, a lit wisp about 150 away crosses at least 6 times the cells of a great cloud 2,000 away.
 *  3. Never a wall, never a pop. Along a flight from a gap into an arm and a cloud: no wisp is lit with the camera nearer than 0.5 of
 *     its size; none appears or goes (to or from 0) with a light over 0.03; none jumps across the box's wrap with a light over 0.03;
 *     no light is over 0.3; no wisp's presence rises or falls faster than the fade says.
 *  4. The lane. Fly straight through at speed, stop: wisps within 100 of the path are fewer than half what the same hour holds with
 *     no stirring, and back to nine tenths of it 15 seconds on.
 *  5. No repeat in step. Flying a closed loop of the box's width in an arm, the places that hold a wisp are not the same ones; in a
 *     field that is the same everywhere they are the same (so the test can tell).
 *  6. The most: the samples a picture works out never pass 14,000 (and in a rich place the cap does bite); `most` and the
 *     governor's `share` are kept (share 0: none).
 *  7. Motion off: nothing moves or is pushed. Drift: never over 6 units a second, and no sink (the flow's divergence is nothing).
 *  8. Presence comes in no faster than 1 in 1.2 seconds, even when the gas under a place jumps.
 */
const { WISPS: W, FIELD, LAYOUT } = require('./LIVING-SKY/wisps-load.cjs');

let fail = 0;
const must = (ok, what) => { if (!ok) { fail += 1; console.error('FAIL: ' + what); } };
const facts = [];

const R = LAYOUT.RADIUS.spiral;
const SCREEN = { width: 480, height: 270 };
const cam = (x, y, z, fx = 0, fz = 1) => ({ x, y, z, yaw: 0, pitch: 0, focal: 300, fx, fy: 0, fz, rx: fz, ry: 0, rz: -fx, ux: 0, uy: 1, uz: 0 });
const galaxy = (seed) => {
  const arms = LAYOUT.armsOf('spiral', seed);
  const field = FIELD.fieldOf('spiral', seed, R, arms, 'young');
  const o = { stars: 0, gas: 0, dust: 0, young: 0, arm: 0 };
  return { field, o, gas: (x, y, z) => field.at(x, y, z, o).gas };
};

/* ---- 1. counts, on the real arms of several galaxies. */
{
  const gaps = [], arms = [], clouds = [];
  for (const seed of [1998, 7, 21, 5, 33, 48]) {
    const g = galaxy(seed);
    const near = W.nearGas(g.gas);
    for (const rr of [0.35, 0.5, 0.65, 0.8, 0.95]) {
      let best = 9, worst = 9, bp = null, wp = null;
      for (let q = 0; q < 360; q += 1) {
        const a = (q / 360) * Math.PI * 2;
        const x = Math.cos(a) * rr * R, z = Math.sin(a) * rr * R;
        const gas = g.gas(x, 0, z);
        if (Math.abs(gas - 0.45) < best) { best = Math.abs(gas - 0.45); bp = [x, z]; }
        let wide = 0;
        for (let ox = -600; ox <= 600; ox += 300) for (let oz = -600; oz <= 600; oz += 300) wide = Math.max(wide, near(x + ox, 0, z + oz));
        if (wide < worst) { worst = wide; wp = [x, z]; }
      }
      const held = (at, plus) => {
        const w = W.makeWisps(seed);
        const gasAt = W.nearGas((x, y, z) => g.gas(x, y, z) + plus);
        for (let k = 0; k < 5; k += 1) W.stepWisps(w, { camera: cam(at[0], 0, at[1]), dt: 0.1, ...SCREEN, motion: true, gasAt });
        return w.held;
      };
      if (worst <= 0.15) gaps.push(held(wp, 0));
      arms.push(held(bp, 0));
      clouds.push(held(bp, 0.5));
    }
  }
  const median = (l) => [...l].sort((a, b) => a - b)[l.length >> 1];
  must(gaps.length >= 8, `found only ${gaps.length} real gaps to count in`);
  must(Math.max(...gaps) < 4, `a gap holds ${Math.max(...gaps)} wisps (counts ${gaps.join(' ')}); the design says under 4`);
  must(median(arms) >= 15 && median(arms) <= 40, `an arm's middle holds ${median(arms)} wisps (median); the design says 20 to 40 (15 to 40 allowed)`);
  must(Math.max(...arms) <= 60, `an arm holds ${Math.max(...arms)}: too many for an arm`);
  must(Math.min(...clouds) > 55, `inside a cloud the least is ${Math.min(...clouds)}; the design says over 55`);
  facts.push(`gaps 0..${Math.max(...gaps)} (${gaps.length} scenes), arms median ${median(arms)} (${Math.min(...arms)}..${Math.max(...arms)}), clouds ${Math.min(...clouds)}..${Math.max(...clouds)}`);
}

/* ---- 2. parallax: a wisp about 150 away against a cloud 2,000 away, flying 300 sideways. */
{
  const w = W.makeWisps(1998);
  const all = () => 1;
  const at = cam(0, 0, 0, 0, 1);
  for (let k = 0; k < 5; k += 1) W.stepWisps(w, { camera: at, dt: 0.1, ...SCREEN, motion: false, gasAt: all });
  // The nearest to 150 away of those within 100 to 250 and lit.
  let pick = null;
  for (const p of w.list) {
    const d = Math.hypot(p.x, p.y, p.z);
    if (d < 100 || d > 250 || p.light <= 0) continue;
    if (pick === null || Math.abs(d - 150) < Math.abs(Math.hypot(pick.x, pick.y, pick.z) - 150)) pick = p;
  }
  must(pick !== null, 'no lit wisp 100 to 250 away from the camera in a rich place (the box is too wide for 96 places)');
  if (pick !== null) {
    // The cells it crosses: the angle to it before and after the flight, times the lens.
    const cross = (x, z) => Math.abs(Math.atan2(x - 300, z) - Math.atan2(x, z)) * at.focal;
    const mine = cross(pick.x, pick.z);
    const cloud = cross(0, 2000);
    must(mine >= 6 * cloud, `a wisp ${Math.round(Math.hypot(pick.x, pick.z))} away crosses ${mine.toFixed(1)} cells, a cloud 2,000 away ${cloud.toFixed(1)}: under 6 times`);
    facts.push(`a wisp ${Math.round(Math.hypot(pick.x, pick.z))} away crosses ${(mine / cloud).toFixed(0)}x the cells of a cloud 2,000 away`);
  }
}

/* ---- 3 and 8. a flight from a gap into an arm and a cloud: never a wall, never a pop. */
{
  let wall = 0, pops = 0, wraps = 0, over = 0, slews = 0, steps = 0, litMost = 0;
  for (const seed of [1998, 7]) {
    const g = galaxy(seed);
    // From the outside inwards along a ray, through the arms; where the gas is over 0.3 it counts as a great cloud (+0.5).
    const a0 = seed === 1998 ? 0.4 : 2.0;
    const from = 0.95 * R, to = 0.3 * R;
    const w = W.makeWisps(seed);
    const dt = 1 / 60;
    const speed = 140;
    const length = from - to;
    const total = Math.round(length / speed / dt);
    const gasAt = W.nearGas((x, y, z) => g.gas(x, y, z) + (g.gas(x, y, z) > 0.3 ? 0.5 : 0));
    const prev = w.list.map(() => null);
    const prevPresence = new Float32Array(w.count);
    for (let s = 0; s <= total; s += 1) {
      const r = from - (s / total) * length;
      const camera = cam(Math.cos(a0) * r, 0, Math.sin(a0) * r, -Math.cos(a0), -Math.sin(a0));
      W.stepWisps(w, { camera, dt, ...SCREEN, motion: true, gasAt });
      steps += 1;
      litMost = Math.max(litMost, w.lit);
      w.list.forEach((p, i) => {
        const d = Math.hypot(p.x - camera.x, p.y - camera.y, p.z - camera.z);
        if (p.light > 1e-9 && d < W.WISPS.nearTo * p.size - 1e-6) wall += 1;
        if (p.light > W.WISPS.light + 1e-6) over += 1;
        const q = prev[i];
        if (q !== null) {
          const jumped = Math.hypot(p.x - q.x - 0, p.z - q.z) > 300 && Math.abs(p.x - q.x) + Math.abs(p.z - q.z) > W.WISPS.box * 0.5;
          if (jumped) { wraps += 1; if (Math.max(p.light, q.light) > 0.03) pops += 1; }
          else if ((p.light === 0) !== (q.light === 0) && Math.max(p.light, q.light) > 0.03) pops += 1;
        }
        if (s > 0) {
          const change = w.presence[i] - prevPresence[i];
          if (change > dt / W.WISPS.fadeSeconds + 1e-6 || -change > dt / W.WISPS.shedSeconds + 1e-6) slews += 1;
        }
        prevPresence[i] = w.presence[i];
        prev[i] = { x: p.x, z: p.z, light: p.light };
      });
    }
  }
  must(steps > 1000, 'the flight was too short to prove anything');
  must(wall === 0, `${wall} times a wisp was lit with the camera nearer than 0.5 of its size (a wall)`);
  must(pops === 0, `${pops} times a wisp appeared or went, or crossed the wrap, with a light over 0.03`);
  must(over === 0, `${over} times a wisp was lit over ${W.WISPS.light}`);
  must(slews === 0, `${slews} times a wisp's presence changed faster than the fade says`);
  must(wraps > 0, 'no wisp crossed the box\'s wrap in the flight: the wrap was not tried');
  facts.push(`flight: ${steps} steps, ${wraps} wraps all dark, most lit ${litMost}`);
}

/* ---- 3b. no wall even when nothing pushes them aside: straight through rich gas, no stirring (the lane's stir keeps most clear of the path). */
{
  let wall = 0, pops = 0, closest = Infinity;
  for (const seed of [1, 2, 3, 4]) {
    const w = W.makeWisps(seed * 31);
    const dt = 1 / 60;
    const total = Math.round(1500 / 200 / dt);
    let prev = null;
    for (let s = 0; s <= total; s += 1) {
      const camera = cam(0, 0, (s / total) * 1500, 0, 1);
      W.stepWisps(w, { camera, dt, ...SCREEN, motion: true, gasAt: () => 1, stir: false });
      const now = w.list.map((p) => ({ light: p.light }));
      w.list.forEach((p, i) => {
        const d = Math.hypot(p.x - camera.x, p.y - camera.y, p.z - camera.z);
        if (s > 30) closest = Math.min(closest, d / p.size);
        if (s > 30 && p.light > 1e-9 && d < W.WISPS.nearTo * p.size - 1e-6) wall += 1;
        if (prev !== null && s > 30 && (p.light === 0) !== (prev[i].light === 0) && Math.max(p.light, prev[i].light) > 0.03) pops += 1;
      });
      prev = now;
    }
  }
  must(closest < W.WISPS.nearTo, `no wisp came within ${W.WISPS.nearTo} of its size of the camera (closest ${closest.toFixed(2)}): the near fade was not tried`);
  must(wall === 0, `${wall} times, unstirred, a wisp was lit with the camera nearer than 0.5 of its size`);
  must(pops === 0, `${pops} pops flying unstirred through rich gas`);
  facts.push(`unstirred pass: closest ${closest.toFixed(2)} of a wisp's size, none lit within 0.5`);
}

/* ---- 3b2. the near fade itself (the cap would shed a wall for us, so read the fade directly): dark inside 0.5 of its size, whole past 1.5, never rising towards the camera. */
{
  const w = W.makeWisps(77);
  const wisp = { ...w.list[0], x: 0, y: 0, z: 0 };
  const camera = (d) => cam(wisp.size * d, 0, 0, 0, 1);
  must(W.fadeOf(wisp, camera(0.4)) < 1e-6, `a wisp with the camera at 0.4 of its size still shows ${W.fadeOf(wisp, camera(0.4))}: a wall at the lens`);
  must(Math.abs(W.fadeOf(wisp, camera(1.6)) - 1) < 1e-6, `a wisp with the camera at 1.6 of its size shows ${W.fadeOf(wisp, camera(1.6))}, not whole`);
  let last = -1;
  for (let d = 0; d <= 2; d += 0.05) {
    const f = W.fadeOf(wisp, camera(d));
    must(f >= last - 1e-9, `the near fade falls as the camera moves away (at ${d.toFixed(2)})`);
    last = f;
  }
  facts.push('near fade: dark inside 0.5, whole from 1.5');
}

/* ---- 3c. the ranks are dealt in strata: a flat gas that is half enough holds the same share in every galaxy, not by luck. */
{
  const gas = 0.06 + 0.5 / W.WISPS.gain;
  const counts = [];
  for (let seed = 1; seed <= 20; seed += 1) {
    const w = W.makeWisps(seed * 101);
    W.stepWisps(w, { camera: cam(0, 0, 0, 0, 1), dt: 0.1, ...SCREEN, motion: false, gasAt: () => gas });
    counts.push(w.held);
  }
  const expected = 0.45 * W.WISPS.places;
  must(counts.every((c) => Math.abs(c - expected) <= 1.5), `a half-enough flat gas held ${counts.join(' ')} wisps; in strata every galaxy holds about ${expected.toFixed(1)}`);
}

/* ---- 4. the lane: stir, with a control of the same hour with none. */
{
  const count = (w, camera) => {
    let n = 0;
    for (const p of w.list) if (p.light > -1) { const inZ = p.z >= -100 && p.z <= 600; if (inZ && Math.hypot(p.x, p.y) <= 100) n += 1; }
    return n;
  };
  let flown = 0, control = 0, healed = 0, healedControl = 0;
  for (let seed = 1; seed <= 12; seed += 1) {
    const run = (stir) => {
      const w = W.makeWisps(seed * 977);
      const dt = 1 / 30;
      const all = () => 1;
      const fixed = cam(0, 0, 0, 0, 1);
      for (let k = 0; k < 10; k += 1) W.stepWisps(w, { camera: fixed, dt, ...SCREEN, motion: true, gasAt: all, stir });
      // At speed through: 500 units at 300 a second.
      const steps = Math.round(500 / 300 / dt);
      for (let s = 1; s <= steps; s += 1) W.stepWisps(w, { camera: cam(0, 0, (s / steps) * 500, 0, 1), dt, ...SCREEN, motion: true, gasAt: all, stir });
      const stop = cam(0, 0, 500, 0, 1);
      const after = count(w, stop);
      // And round: turned round, standing still, 15 seconds.
      const turned = cam(0, 0, 500, 0, -1);
      for (let k = 0; k < 15 * 30; k += 1) W.stepWisps(w, { camera: turned, dt, ...SCREEN, motion: true, gasAt: all, stir });
      return [after, count(w, turned)];
    };
    const [a, h] = run(true);
    const [c, hc] = run(false);
    flown += a; control += c; healed += h; healedControl += hc;
  }
  must(control >= 20, `the lane's corridor held only ${control} wisps in all (too few to tell)`);
  must(flown < 0.5 * control, `right after the flight ${flown} wisps are within 100 of the path, against ${control} with no stirring: not under half`);
  must(healed >= 0.9 * healedControl, `15 s later ${healed} are back, against ${healedControl}: under nine tenths`);
  facts.push(`lane: ${flown} of ${control} just after, ${healed} of ${healedControl} fifteen seconds on`);
}

/* ---- 5. no repeat in step: a closed loop of the box's width. */
{
  const same = (gasOf, label) => {
    const w = W.makeWisps(1998);
    const dt = 1 / 20;
    const speed = 140;
    const length = W.WISPS.box;
    const total = Math.round(length / speed / dt);
    const g = galaxy(1998);
    const heldAt = (camera) => {
      const gasAt = W.nearGas(gasOf(g));
      return w.list.map((p, i) => (Math.max(0, Math.min(1, (gasAt(p.x, p.y, p.z) - W.WISPS.floor) * W.WISPS.gain)) > w.rank[i] ? 1 : 0));
    };
    // Along a line through the arms (an arm at its start), a loop of the box's width.
    const x0 = -0.55 * R, z0 = 0.1 * R;
    const first = cam(x0, 0, z0, 1, 0);
    const gasAt = W.nearGas(gasOf(g));
    for (let k = 0; k < 5; k += 1) W.stepWisps(w, { camera: first, dt: 0.1, ...SCREEN, motion: false, gasAt });
    const a = heldAt(first);
    for (let s = 1; s <= total; s += 1) W.stepWisps(w, { camera: cam(x0 + (s / total) * length, 0, z0, 1, 0), dt, ...SCREEN, motion: false, gasAt });
    const b = heldAt(null);
    let differ = 0;
    for (let i = 0; i < a.length; i += 1) if (a[i] !== b[i]) differ += 1;
    return differ;
  };
  const real = same((g) => g.gas, 'real');
  const flat = same(() => () => 0.4, 'flat');
  must(flat === 0, `in the same field everywhere the sets differ (${flat}): the test cannot tell a repeat`);
  must(real >= 8, `round a loop of the box's width only ${real} places changed hands in the real field (a repeat in step)`);
  facts.push(`loop: ${real} places changed hands in the real field, ${flat} in a flat one`);
}

/* ---- 6. the most. */
{
  const g = galaxy(1998);
  const w = W.makeWisps(1998);
  const rich = () => 1;
  let most = 0, bit = false;
  for (let s = 0; s < 120; s += 1) {
    const camera = cam(100 + s * 3, 0, 40, 1, 0);
    // A big picture, a wide lens: a rich place costs more than the cap allows.
    camera.focal = 700;
    W.stepWisps(w, { camera, dt: 1 / 30, width: 960, height: 540, motion: true, gasAt: rich });
    most = Math.max(most, w.samples);
    if (s > 30 && w.lit < w.held) bit = true;
  }
  must(most <= W.WISPS.mostSamples, `a picture worked out ${Math.round(most)} samples, over the cap ${W.WISPS.mostSamples}`);
  must(bit, 'in a rich place with a wide lens the cap never bit (lit never fell below held): the cap was not tried');
  // `most` and the governor's share.
  const camera = cam(0, 0, 0, 0, 1);
  const a = W.makeWisps(1998);
  for (let k = 0; k < 40; k += 1) W.stepWisps(a, { camera, dt: 0.1, ...SCREEN, motion: true, gasAt: rich, most: 24 });
  must(a.lit <= 24, `with most 24 ${a.lit} are lit`);
  const b = W.makeWisps(1998);
  for (let k = 0; k < 40; k += 1) W.stepWisps(b, { camera, dt: 0.1, ...SCREEN, motion: true, gasAt: rich, share: 0 });
  must(b.lit === 0, `with the governor's share 0, ${b.lit} are still lit`);
  facts.push(`most ${Math.round(most)} samples of ${W.WISPS.mostSamples}`);
}

/* ---- 7. motion off, drift speed, no sink. */
{
  const rich = () => 1;
  const off = W.makeWisps(1998);
  const on = W.makeWisps(1998);
  for (let s = 0; s < 200; s += 1) {
    const camera = cam(s * 3, 0, 0, 1, 0);
    W.stepWisps(off, { camera, dt: 1 / 30, ...SCREEN, motion: false, gasAt: rich });
    W.stepWisps(on, { camera, dt: 1 / 30, ...SCREEN, motion: true, gasAt: rich });
  }
  const moved = (w) => w.drift.reduce((s, v) => s + Math.abs(v), 0) + w.stir.reduce((s, v) => s + Math.abs(v), 0);
  must(moved(off) === 0, `with motion off the wisps drifted or were pushed (${moved(off).toFixed(2)})`);
  must(moved(on) > 10, 'with motion on they did not move at all');
  // Speed: the camera still, a minute, every step at most the drift (no stir: the camera is not moving).
  const w = W.makeWisps(7);
  const still = cam(0, 0, 0, 0, 1);
  W.stepWisps(w, { camera: still, dt: 1 / 30, ...SCREEN, motion: true, gasAt: rich });
  let fastest = 0;
  const last = w.list.map((p) => ({ x: p.x, y: p.y, z: p.z }));
  for (let s = 0; s < 1800; s += 1) {
    W.stepWisps(w, { camera: still, dt: 1 / 30, ...SCREEN, motion: true, gasAt: rich });
    w.list.forEach((p, i) => {
      const d = Math.hypot(p.x - last[i].x, p.y - last[i].y, p.z - last[i].z);
      if (d < 300) fastest = Math.max(fastest, d * 30);
      last[i] = { x: p.x, y: p.y, z: p.z };
    });
  }
  must(fastest <= W.WISPS.drift * 1.02, `a wisp drifted at ${fastest.toFixed(2)} units a second, over ${W.WISPS.drift}`);
  must(fastest >= W.WISPS.drift * 0.5, `no wisp drifted faster than ${fastest.toFixed(2)}: the drift is too weak to be seen`);
  // No sink: the divergence of the flow, by differences, against the flow's own change.
  const v = new Float64Array(3);
  const flow = (x, y, z) => { W.curlAt(w.lattice, x, y, z, v); return [v[0], v[1], v[2]]; };
  const h = 20;
  let div = 0, grad = 0, n = 0;
  for (let q = 0; q < 300; q += 1) {
    const x = ((q * 37) % 1400) - 700, y = ((q * 53) % 700) - 350, z = ((q * 71) % 1400) - 700;
    const dx = (flow(x + h, y, z)[0] - flow(x - h, y, z)[0]) / (2 * h);
    const dy = (flow(x, y + h, z)[1] - flow(x, y - h, z)[1]) / (2 * h);
    const dz = (flow(x, y, z + h)[2] - flow(x, y, z - h)[2]) / (2 * h);
    div += Math.abs(dx + dy + dz);
    grad += Math.abs(dx) + Math.abs(dy) + Math.abs(dz);
    n += 1;
  }
  must(div < 0.1 * grad, `the drift flow has sinks: its divergence is ${(div / grad).toFixed(2)} of its own change (a curl has none)`);
  facts.push(`drift fastest ${fastest.toFixed(2)} u/s, divergence ${(div / grad).toFixed(3)} of its change`);
}

/* ---- 8. presence comes in slowly even when the gas under a place jumps. */
{
  const w = W.makeWisps(3);
  const camera = cam(0, 0, 0, 0, 1);
  for (let k = 0; k < 5; k += 1) W.stepWisps(w, { camera, dt: 0.1, ...SCREEN, motion: false, gasAt: () => 0 });
  const before = Float32Array.from(w.presence);
  W.stepWisps(w, { camera, dt: 0.1, ...SCREEN, motion: false, gasAt: () => 1 });
  let rose = 0, fastest = 0;
  for (let i = 0; i < w.count; i += 1) { fastest = Math.max(fastest, w.presence[i] - before[i]); if (w.presence[i] > before[i]) rose += 1; }
  must(rose > 20, `the gas jumped and only ${rose} places began to fill`);
  must(fastest <= 0.1 / W.WISPS.fadeSeconds + 1e-6, `a place's wisp came in ${fastest.toFixed(3)} in 0.1 s: faster than the fade`);
}

// The ink hook is read for lit wisps.
{
  const w = W.makeWisps(1998);
  let asked = 0;
  for (let k = 0; k < 5; k += 1) W.stepWisps(w, { camera: cam(0, 0, 0, 0, 1), dt: 0.1, ...SCREEN, motion: true, gasAt: () => 1, inkAt: () => { asked += 1; return 7; } });
  must(asked > 0 && w.list.some((p) => p.light > 0 && p.ink === 7), 'the ink was not asked for, or not kept on the wisp');
}

/* ---- 9. a nova's shell (`shells`, LIVING SKY part 6): a wisp it crosses is brighter and carried outward; one it is not near is as it
   was; none handed in is the same as an empty list. Two of the same seed, side by side, the camera still. */
{
  const camera = cam(0, 0, 0, 0, 1);
  const settle = (w) => { for (let k = 0; k < 10; k += 1) W.stepWisps(w, { camera, dt: 0.1, ...SCREEN, motion: true, gasAt: () => 1 }); return w; };
  const [a, b, c] = [settle(W.makeWisps(1998)), settle(W.makeWisps(1998)), settle(W.makeWisps(1998))];
  const i = a.list.findIndex((p) => p.light > 0.05);
  const p = a.list[i];
  const shells = [{ x: p.x - 300, y: p.y, z: p.z, radius: 300, thick: 180 }];
  const [x0b, x0a] = [b.list[i].x, a.list[i].x];
  for (let k = 0; k < 5; k += 1) {
    W.stepWisps(a, { camera, dt: 0.1, ...SCREEN, motion: true, gasAt: () => 1 });
    W.stepWisps(b, { camera, dt: 0.1, ...SCREEN, motion: true, gasAt: () => 1, shells });
    W.stepWisps(c, { camera, dt: 0.1, ...SCREEN, motion: true, gasAt: () => 1, shells: [] });
  }
  const off = (q) => Math.abs(Math.hypot(q.x - shells[0].x, q.y - shells[0].y, q.z - shells[0].z) - 300);
  const brighter = b.list[i].light / Math.max(1e-9, a.list[i].light);
  const carried = (b.list[i].x - x0b) - (a.list[i].x - x0a);
  must(i >= 0 && brighter > 1.6 && brighter <= W.WISPS.shellBoost + 1e-6, `a shell crossing a wisp brightens it: ${brighter.toFixed(2)} times`);
  must(carried > 5, `and carries it outward: ${carried.toFixed(1)} units further from the star in 0.5 s`);
  let far = 0, same = 0;
  for (let n = 0; n < a.count; n += 1) if (a.list[n].light > 0.01 && off(a.list[n]) > 200) { far += 1; if (Math.abs(b.list[n].light - a.list[n].light) < 1e-9 && b.list[n].x === a.list[n].x) same += 1; }
  must(far > 10 && same === far, `a wisp no shell is near is as it was: ${same} of ${far}`);
  must(c.list.every((q, n) => q.light === a.list[n].light && q.x === a.list[n].x), 'no shells handed in is the same as an empty list');
  facts.push(`a shell brightens a wisp ${brighter.toFixed(2)} times and carries it ${carried.toFixed(1)} out in 0.5 s`);
}

if (fail > 0) { console.error(`check-omega-wisps: ${fail} failed`); process.exit(1); }
console.log('check-omega-wisps: held (' + facts.join('; ') + ')');
