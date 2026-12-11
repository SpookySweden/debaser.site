/*
 * R1201-40 push 4: BOUNCE, RIPPLE and EYE ADJUSTING (SPEC-backgrounds.md; Luke, 2026-12-01: "make it so that zooming with lods
 * is much cooler with a slighly rippling or bouncing affect and an eye adjusting affect", and 2026-12-02, to "how much should the
 * zoom bounce when you roll the wheel?": "Gentle (Recommended)"). Called from Temp/check-starfieldplus.cjs (5l) with its helpers.
 * Alone (`node Temp/check-starfieldplus-zoomfx.cjs`, the mutation proofs) it makes the same helpers from the same compiled copy
 * (R1204-13: alone it named no compile step, so `npm run checks` ran it on whatever Temp/starfieldplus-out held, and it read
 * `starfieldplus/` at that folder's top where the compile puts it under `backdrops/`: "not compiled" on a clean copy).
 *
 * Compiled fresh on every run (the same line as Temp/check-starfieldplus-skyline.cjs):
 *   npx tsc app/lib/backdrops/starfieldplus/sim.ts app/lib/backdrops/starfieldplus/def.ts app/lib/backdrops/starfieldplus/universe.ts app/lib/backdrops/starfieldplus/powers.ts app/lib/backdrops/starfieldplus/galaxy.ts app/lib/backdrops/starfieldplus/moments.ts app/lib/backdrops/starfieldplus/closeup.ts app/lib/backdrops/starfieldplus/atlas.ts app/lib/backdrops/starfieldplus/music.ts app/lib/backdrops/starfieldplus/photo.ts app/lib/backdrops/engine.ts app/lib/backdrops/knobs.ts --outDir Temp/starfieldplus-out --rootDir app/lib --module commonjs --target es2020 --moduleResolution node --skipLibCheck --esModuleInterop
 */
const path = require('node:path');

module.exports = ({ assert, ST, U, engine, palette, envOf, fresh, vals, OUT }) => {
  const Z = require(path.join(OUT, 'starfieldplus/zoomfx.js'));
  const C = require(path.join(OUT, 'starfieldplus/closeup.js'));
  const E = require(path.join(OUT, 'engine.js'));
  const [CW, CH] = [640, 360];
  const env = envOf(CW, CH);
  const still = { ...env, still: true };
  const values = vals({ moments: 0, afterglow: 0, dust: 0 });
  const size = 0.5 + 0.5 * values.size;
  const px = new Uint32Array(CW * CH);
  const draw = (s, e = env) => {
    px.fill(0);
    engine.render(s, values, px, palette, e);
    return px;
  };
  const follow = (pick) => {
    const s = fresh(values, 30, env);
    for (let n = 0; n < 250; n += 1) {
      engine.action(s, n === 0 ? 'nearest' : 'next', values, env);
      const p = s.systems[s.visit.system].planets.findIndex((pl, i) => pick(pl) && i < Math.round(values.planets));
      if (p < 0) continue;
      for (let m = 0; m < 300; m += 1) engine.step(s, values, env);
      for (let m = 0; m <= p; m += 1) engine.action(s, 'follow', values, env);
      for (let m = 0; m < 200; m += 1) engine.step(s, values, env);
      if (s.visit.planet === p) return { s, p, planet: s.systems[s.visit.system].planets[p] };
    }
    return null;
  };
  const at = { x: 0, y: 0, z: 0 };
  const away = (s, planet) => {
    const k = s.visit.system;
    const sys = s.systems[k];
    U.placeOnOrbit(planet, s.t, at);
    const x = sys.x + s.sb.off[k * 3] + s.visit.ox + at.x;
    const y = sys.y + s.sb.off[k * 3 + 1] + s.visit.oy + at.y;
    const z = sys.z + s.sb.off[k * 3 + 2] + s.visit.oz + at.z;
    return Math.hypot(x - s.camera.x, y - s.camera.y, z - s.camera.z) / (planet.radius * size);
  };
  const setZoom = (s, z) => Object.assign(s.visit, { zoom: z, shown: z, swing: 0 });

  /* ---------------- BOUNCE */
  {
    // One roll in (x0.82): it lags, overshoots about 4% and settles in about 0.6 s.
    const v = { zoom: 0.82, shown: 1, swing: 0 };
    let least = Infinity;
    const trace = [];
    for (let n = 1; n <= 60; n += 1) {
      Z.springStep(v, false);
      least = Math.min(least, v.shown / v.zoom);
      trace.push(Math.log(v.shown / v.zoom));
      if (n === 1) assert.ok(v.shown > v.zoom * 1.1, `a roll: the zoom drawn follows, not there at once (${(v.shown / v.zoom).toFixed(3)})`);
    }
    assert.ok(least > 0.952 && least < 0.97, `one roll overshoots about 4% (${((1 - least) * 100).toFixed(1)}%)`);
    assert.ok(Math.abs(trace[35]) < 0.01, `and has settled within 1% by 0.6 s (${(trace[35] * 100).toFixed(2)}%)`);
    assert.ok(Math.abs(trace[59]) < 0.002, 'and is still by 1 s');
    console.log(`  bounce: one roll overshoots ${((1 - least) * 100).toFixed(1)}%, off ${(Math.abs(trace[35]) * 100).toFixed(2)}% at 0.6 s`);
    // A big jump overshoots no more than 4%.
    const big = { zoom: 60, shown: 1, swing: 0 };
    let most = -Infinity;
    for (let n = 0; n < 120; n += 1) {
      Z.springStep(big, false);
      most = Math.max(most, Math.log(big.shown / big.zoom));
    }
    assert.ok(most <= Math.log(1.04) + 1e-9 && most > Math.log(1.03), `a big jump overshoots, but never more than 4% (${((Math.exp(most) - 1) * 100).toFixed(2)}%)`);
    assert.ok(Math.abs(big.shown / big.zoom - 1) < 0.002, 'and settles');
    // Reduced motion: there at once.
    const calm = { zoom: 0.82, shown: 1, swing: 0 };
    Z.springStep(calm, true);
    assert.equal(calm.shown, calm.zoom, 'under reduced motion the zoom is where it is going at once');

    // In the engine: a roll sets where it goes at once, the camera follows on the spring.
    const f = follow((pl) => pl.radius > 0.3 && pl.radius < 0.5);
    assert.ok(f !== null, 'a middling planet to follow');
    const { s, planet } = f;
    setZoom(s, 1);
    for (let n = 0; n < 120; n += 1) engine.step(s, values, env);
    const before = away(s, planet);
    engine.action(s, 'zoom-in', values, env);
    assert.ok(Math.abs(s.visit.zoom - 0.82) < 1e-9 && s.visit.shown === 1, 'ZOOM IN: where it is going changes at once, the zoom drawn not yet');
    const near = [];
    for (let n = 0; n < 60; n += 1) {
      engine.step(s, values, env);
      near.push(away(s, planet) / before);
    }
    assert.ok(near[0] > 0.9, `the camera comes in over time, not in one jump (${near[0].toFixed(3)} after a step)`);
    assert.ok(Math.min(...near) < 0.81 && Math.min(...near) > 0.77, `it comes a little nearer than the roll, the bounce (${Math.min(...near).toFixed(3)})`);
    assert.ok(Math.abs(near[59] - 0.82) < 0.01, `and rests where the roll set it (${near[59].toFixed(3)})`);
    engine.action(s, 'zoom-out', values, env);
    engine.step(s, values, still);
    assert.equal(s.visit.shown, s.visit.zoom, 'reduced motion: the camera is where the roll set it at the next step');
  }

  /* ---------------- RIPPLE */
  {
    // The ring by itself: old outside, new inside, one lighter cell at its front where the new look drew something. (A screen
    // of 200 x 200, so the body's box is under TWICE_MOST of it.)
    const N = 200;
    const disc = (out, colour, r, cx = 100, cy = 100) => {
      for (let y = 0; y < N; y += 1) for (let x = 0; x < N; x += 1) if (Math.hypot(x + 0.5 - cx, y + 0.5 - cy) < r) out[y * N + x] = colour;
    };
    const A = E.pixel(200, 40, 40);
    const B = E.pixel(40, 40, 200);
    const seam = E.mix(B, E.pixel(255, 255, 255), Z.SEAM);
    const pic = new Uint32Array(N * N);
    Z.rippleDraw(pic, N, N, 100, 100, 40, 0.5, () => disc(pic, A, 30), () => disc(pic, B, 30));
    let wrong = 0;
    for (let y = 0; y < N; y += 1) {
      for (let x = 0; x < N; x += 1) {
        const d = Math.hypot(x + 0.5 - 100, y + 0.5 - 100);
        const want = d < 19 ? B : d < 20 ? seam : d < 30 ? A : 0;
        if (Math.abs(d - 19) < 1e-6 || Math.abs(d - 20) < 1e-6) continue;
        if (pic[y * N + x] !== want) wrong += 1;
      }
    }
    assert.equal(wrong, 0, 'a ripple half way: the new look inside the ring, one cell of seam at its front, the old look outside');
    const same = new Uint32Array(N * N);
    Z.rippleDraw(same, N, N, 100, 100, 40, 0.5, null, () => disc(same, B, 30));
    assert.ok(same[100 * N + 100] === B && same[100 * N + 125] === B && same.filter((c) => c === seam).length > 60, 'the same look: only the seam ring shows');
    const done = new Uint32Array(N * N);
    Z.rippleDraw(done, N, N, 100, 100, 40, 1, () => disc(done, A, 30), () => disc(done, B, 30));
    assert.ok(done.every((c) => c === 0 || c === B), 'a ripple done: the new look alone');
    // A planet at SKYLINE: its middle far under the screen, the screen all its disc. Half way, the seam is half way up what is
    // seen, not long gone past it (a ring grown from the middle would cross the screen in a frame or two).
    const sky = new Uint32Array(N * N);
    const [scy, sr] = [N + 600, 850];
    Z.rippleDraw(sky, N, N, 100, scy, sr * 1.15, 0.5, () => disc(sky, A, sr, 100, scy), () => disc(sky, B, sr, 100, scy));
    const seamRows = [];
    for (let y = 0; y < N; y += 1) if (sky[y * N + 100] === seam) seamRows.push(y);
    assert.ok(seamRows.length > 0 && seamRows.every((y) => y > 70 && y < 130), `at SKYLINE the ripple crosses what is seen (half way, its seam on rows ${seamRows.join(',')})`);
    // A body over a quarter of the screen: drawn once, its ripple the seam alone.
    const big = new Uint32Array(N * N);
    let oldDrawn = false;
    Z.rippleDraw(big, N, N, 100, 100, 90, 0.5, () => { oldDrawn = true; disc(big, A, 80); }, () => disc(big, B, 80));
    assert.ok(!oldDrawn && big[100 * N + 100] === B && big[100 * N + 175] === B && big.includes(seam), 'a body over a quarter of the screen ripples by its seam alone');

    // In the engine: a planet near CLOSE (bands), rolled toward its edge. Its size on the screen goes as 1 / zoom.
    const f = follow((pl) => pl.radius > 0.3 && pl.radius < 0.5);
    const { s, p } = f;
    const key = (s.visit.system * 16 + p + 1) * 2 + 1;
    setZoom(s, 1);
    for (let n = 0; n < 60; n += 1) engine.step(s, values, env);
    draw(s);
    const unit = s.pickR[p] * s.visit.zoom;
    const zoomFor = (rad) => unit / rad;
    const watch = (seconds, e = env) => {
      const starts = new Set();
      let most = 0;
      let first = Number.NaN;
      const from = s.clock;
      for (let n = 0; n < seconds * 60; n += 1) {
        engine.step(s, values, e);
        draw(s, e);
        const entry = s.rungs.get(key);
        if (entry && entry.at > from) {
          if (!starts.has(entry.at) && Number.isNaN(first)) first = n;
          starts.add(entry.at);
        }
        most = Math.max(most, s.pickR[p]);
      }
      return { starts: [...starts], most, first, rung: s.rungs.get(key).rung };
    };
    setZoom(s, zoomFor(4.1));
    const settle = watch(1);
    assert.equal(settle.rung, 0, 'at 4.1 cells a planet is plain');
    // Rolled to just short of the edge: the bounce carries it over 5 for a moment, and nothing ripples.
    s.visit.zoom = zoomFor(4.95);
    const short = watch(1.2);
    assert.ok(short.most > C.CLOSE.planet, `the bounce carries it past the edge for a moment (${short.most.toFixed(2)} cells)`);
    assert.equal(short.starts.length, 0, 'rolled to just short of the edge, the bounce over it ripples nothing (the rung is where it is going)');
    // Rolled well over: one ripple, starting at once (where it is going), not when the zoom drawn gets there.
    s.visit.zoom = zoomFor(6);
    const over = watch(1.2);
    assert.equal(over.starts.length, 1, `rolled over the edge, one ripple (${over.starts.length})`);
    assert.equal(over.first, 0, `starting with the roll (${over.first} steps after)`);
    assert.equal(over.rung, 1, 'and banded after');
    // Back out to just under the edge: within the slack, it stays.
    s.visit.zoom = zoomFor(4.9);
    const slack = watch(1.2);
    assert.equal(slack.starts.length, 0, 'out to just under the edge, within 5%, it stays banded: no ripple');
    // Half way through a ripple the outer part of the disc is still the old look; with the ripple taken away, the new.
    s.visit.zoom = zoomFor(4);
    engine.step(s, values, env);
    draw(s);
    for (let n = 0; n < 11; n += 1) {
      engine.step(s, values, env);
      draw(s);
    }
    const entry = s.rungs.get(key);
    assert.ok(Z.rippleOf(entry, s.clock) > 0.3 && Z.rippleOf(entry, s.clock) < 0.8, `mid-ripple (${Z.rippleOf(entry, s.clock).toFixed(2)})`);
    const mid = Uint32Array.from(draw(s));
    const keep = entry.at;
    entry.at = -Infinity;
    const plain = Uint32Array.from(draw(s));
    entry.at = keep;
    const [cx, cy, r] = [s.pickX[p], s.pickY[p], s.pickR[p]];
    let inner = 0;
    let outer = 0;
    for (let y = Math.floor(cy - r); y <= cy + r; y += 1) {
      for (let x = Math.floor(cx - r); x <= cx + r; x += 1) {
        if (x < 0 || y < 0 || x >= CW || y >= CH) continue;
        const d = Math.hypot(x + 0.5 - cx, y + 0.5 - cy);
        const i = y * CW + x;
        if (d < r * 0.15 && mid[i] !== plain[i]) inner += 1;
        if (d > r * 0.85 && d < r && mid[i] !== plain[i]) outer += 1;
      }
    }
    assert.ok(inner === 0 && outer > 4, `mid-ripple, the middle is already the new look (${inner} cells differ), the edge still the old (${outer})`);
    // Reduced motion: the rung changes, nothing ripples.
    for (let n = 0; n < 60; n += 1) {
      engine.step(s, values, still);
      draw(s, still);
    }
    s.visit.zoom = zoomFor(6);
    const calm = watch(1, still);
    assert.ok(calm.starts.length === 0 && calm.rung === 1, 'under reduced motion the rung changes at once, with no ripple');
  }

  /* ---------------- THE FAR STAGES' RIPPLE */
  {
    // stageSize alone: a far system's look catches up with its size from the middle of the screen out; at once off a visit,
    // under reduced motion, after a pause, or the first time it is drawn.
    const one = (out, watching = true, dt = 1 / 60, was = 10) => Z.stageSize(Float32Array.of(was), 0, 20, out, dt, watching);
    const [mid, edge] = [one(0), one(1)];
    assert.ok(mid > 10 && mid < 20 && edge > 10 && edge < 20 && Math.log(mid / 10) > 4 * Math.log(edge / 10), `the far stages ripple from the middle out (a frame after a roll: middle ${mid.toFixed(2)}, edge ${edge.toFixed(2)} of 10 -> 20)`);
    assert.ok([one(0.5, false), one(0.5, true, 0.5), one(0.5, true, 0), one(0.5, true, 1 / 60, Number.NaN)].every((r) => r === 20), 'off a visit, after a pause, at the same moment or fresh: a far stage is as it is at once');
    const settle = Float32Array.of(10);
    for (let n = 0; n < 90; n += 1) Z.stageSize(settle, 0, 20, 1, 1 / 60, true);
    assert.ok(Math.abs(Math.log(settle[0] / 20)) < 0.01, `even at the edge the far stages have caught up within 1.5 s (${settle[0].toFixed(3)} of 20)`);

    // In the engine: out in the PULL-BACK a roll in changes the far systems' sizes; a frame later those near the middle of the
    // screen have caught up much further than those at the edge. Under reduced motion they are as they are at once.
    const s = fresh(values, 30, env);
    engine.action(s, 'nearest', values, env);
    for (let n = 0; n < 400; n += 1) engine.step(s, values, env);
    setZoom(s, ST.zoomMost(s, s.visit, values));
    for (let n = 0; n < 120; n += 1) {
      engine.step(s, values, env);
      draw(s);
    }
    const caughtUp = (e) => {
      const before = Float32Array.from(s.stageShown);
      setZoom(s, s.visit.zoom * 0.6);
      engine.step(s, values, e);
      draw(s, e);
      const lag = Float32Array.from(s.stageShown);
      const seen = ST.farStarsDrawn();
      draw(s, e); // the same moment again: no time has passed, so each is as it truly is
      const half = Math.hypot(CW / 2, CH / 2);
      return seen.flatMap(([k, x, y]) => {
        const [b, l, t] = [before[k], lag[k], s.stageShown[k]];
        if (!(b > 0 && l > 0 && t > 0) || Math.abs(Math.log(t / b)) < 0.01) return [];
        return [{ out: Math.hypot(x - CW / 2, y - CH / 2) / half, part: Math.log(l / b) / Math.log(t / b) }];
      });
    };
    // (The pull-back holds the whole cloud near the middle of the screen, so: the quarter of them nearest the middle against the
    // quarter farthest out, and each where its own distance from the middle puts it.)
    const moved = caughtUp(env).sort((a, b) => a.out - b.out);
    const mean = (list) => list.reduce((sum, m) => sum + m.part, 0) / Math.max(1, list.length);
    const quarter = Math.floor(moved.length / 4);
    const [inner, outer] = [moved.slice(0, quarter), moved.slice(moved.length - quarter)];
    assert.ok(quarter >= 5 && mean(outer.map((m) => ({ part: m.out }))) > 3 * mean(inner.map((m) => ({ part: m.out }))), `a roll in the pull-back changes far systems nearer and farther from the middle (${moved.length}; the nearest quarter out to ${quarter ? inner[quarter - 1].out.toFixed(3) : '-'}, the farthest from ${quarter ? outer[0].out.toFixed(3) : '-'} to ${moved.length ? moved[moved.length - 1].out.toFixed(3) : '-'} of the half diagonal)`);
    assert.ok(moved.every((m) => m.part > 0 && m.part < 1), 'a frame after the roll every far stage is on its way, none there yet');
    const wrong = moved.filter((m) => Math.abs(m.part - Math.min(1, 1 / 60 / (Z.STAGE_MIDDLE + Z.STAGE_RIPPLE * m.out))) > 0.03);
    assert.equal(wrong.length, 0, `each far stage catches up at the pace its place on the screen gives it (${wrong.length} not)`);
    assert.ok(mean(inner) > 1.5 * mean(outer), `the far stages catch up from the middle out (a frame on: the nearest quarter ${mean(inner).toFixed(2)}, the farthest ${mean(outer).toFixed(2)} of the way)`);
    // (Drawn as it goes: a gap of a quarter second would make it as it is at once anyway, and prove nothing.)
    for (let n = 0; n < 120; n += 1) {
      engine.step(s, values, still);
      draw(s, still);
    }
    const stilled = caughtUp(still);
    assert.ok(stilled.length >= 3 && stilled.every((m) => Math.abs(m.part - 1) < 1e-6), `under reduced motion the far stages change at once (${stilled.length} far systems)`);
    console.log(`  far stages: ${moved.length} moved by a roll; a frame on, the middle ${mean(inner).toFixed(2)} and the edge ${mean(outer).toFixed(2)} of the way`);
  }

  /* ---------------- EYE ADJUSTING IN OMEGA (Luke, 2026-12-11: "make it smoother and faster") */
  {
    const run = (eye, lights, from, watching = true) => lights.map((light, n) => Z.eyeEase(eye, light, from + n / 60, false, 0.5, watching));
    const eye = Z.newEye();
    run(eye, Array(60).fill(0.1), 0);
    const got = run(eye, Array(60).fill(0.6), 1);
    const least = Math.min(...got);
    assert.ok(least >= 0.739 && least < 0.8, `OMEGA's eye: a glare dims it, never under 0.74 (${least.toFixed(3)})`);
    const began = got.findIndex((v) => v < 0.999);
    const back = got.findIndex((v, n) => n > began && v >= 0.999);
    assert.ok(began >= 0 && began <= 2 && back > began && (back - began) / 60 <= 0.44, `... and is as drawn again in 0.4 s (${((back - began) / 60).toFixed(2)})`);
    for (let n = 1; n < got.length; n += 1) assert.ok(Math.abs(got[n] - got[n - 1]) < 0.09, `... with no steps (${got[n - 1].toFixed(3)} to ${got[n].toFixed(3)})`);
    assert.ok(new Set(got.map((v) => v.toFixed(3))).size > 15, '... at many strengths, not a few levels');
    const dark = Z.newEye();
    run(dark, Array(60).fill(0.6), 0);
    assert.ok(Math.min(...run(dark, Array(60).fill(0.05), 1)) < 0.9, '... and so does a sudden dark');
    const slow = run(Z.newEye(), Array.from({ length: 120 }, (_, n) => 0.05 * 4 ** (n / 60)), 0);
    assert.ok(slow.every((v) => v === 1), '... a screen four times as bright every second never does');
    assert.ok(run(Z.newEye(), [...Array(30).fill(0.1), 0.6, ...Array(30).fill(0.1)], 0).every((v) => v === 1), '... nor one bright frame');
    assert.ok(run(Z.newEye(), [...Array(30).fill(0.1), ...Array(30).fill(0.6)], 0, false).every((v) => v === 1), '... nor out of a visit');
    const still = Z.newEye();
    assert.ok([0.1, 0.1, 0.6, 0.6, 0.6].every((l, n) => Z.eyeEase(still, l, n / 60, true, 0.5) === 1), '... nor under reduced motion');
    // Never near three flashes a second, whatever the light does.
    const wild = Z.newEye();
    const dips = run(wild, Array.from({ length: 600 }, (_, n) => (Math.floor(n / 7) % 2 === 0 ? 0.05 : 0.7)), 0);
    let starts = 0;
    for (let n = 1; n < dips.length; n += 1) if (dips[n] < 0.999 && dips[n - 1] >= 0.999) starts += 1;
    assert.ok(starts > 3 && starts <= 18, `... nor more than twice a second (${starts} in ten seconds)`);
    const px = Uint32Array.from([0, 0xff804020, 0xffffffff]);
    Z.exposeBy(px, 0.74);
    assert.deepEqual([...px], [0, 0xff5f2f18, 0xffbdbdbd], '... and every colour by as much');
  }
  /* ---------------- EYE ADJUSTING */
  {
    const run = (eye, lights, from) => {
      const levels = [];
      lights.forEach((light, n) => levels.push(Z.eyeStep(eye, light, from + n / 60, false, 0.5)));
      return levels;
    };
    const changes = (levels) => levels.flatMap((l, n) => (n > 0 && l !== levels[n - 1] ? [n] : []));
    // Steady, and a slow change (1.4 times brighter a second, for 6 s; and darker): never adjusting.
    const eye = Z.newEye();
    const calm = run(eye, Array.from({ length: 360 }, (_, n) => 0.05 * 1.4 ** (n / 60)), 0);
    assert.ok(calm.every((l) => l === 0), 'a screen brightening slowly never adjusts the eye');
    const calmDown = run(eye, Array.from({ length: 360 }, (_, n) => 0.38 / 1.4 ** (n / 60)), 6);
    assert.ok(calmDown.every((l) => l === 0), 'nor one darkening slowly');
    // One bright frame (a flash) is not a glare.
    const flash = run(Z.newEye(), [...Array(30).fill(0.1), 0.6, ...Array(30).fill(0.1)], 12);
    assert.ok(flash.every((l) => l === 0), 'one bright frame never adjusts the eye');
    // The real zooms, as measured (Temp/p4-eye-trace.cjs): into a giant the screen goes from 0.17 to 0.37 in 0.6 s; pulled back
    // out, from 0.23 to 0.09 in 1 s. Both adjust it.
    const eyeR = Z.newEye();
    run(eyeR, Array(30).fill(0.17), 0);
    const intoGiant = run(eyeR, Array.from({ length: 36 }, (_, n) => 0.17 * (0.37 / 0.17) ** (n / 36)), 0.5);
    assert.ok(Math.max(...intoGiant) >= 2, `zooming into a giant dims the eye (${Math.max(...intoGiant)} levels)`);
    run(eyeR, Array(120).fill(0.23), 2);
    const outOfIt = run(eyeR, Array.from({ length: 60 }, (_, n) => 0.23 * (0.09 / 0.23) ** (n / 60)), 4);
    assert.ok(Math.max(...outOfIt) >= 2, `pulled back out, the stars start dim (${Math.max(...outOfIt)} levels)`);
    // Suddenly bright: dims at once, comes back a level at a time over about 1.2 s.
    const eye2 = Z.newEye();
    run(eye2, Array(60).fill(0.05), 0);
    const bright = run(eye2, Array(120).fill(0.6), 1);
    const steps = changes(bright);
    const glare = Math.max(...bright.slice(0, 3));
    assert.ok(glare >= 2, `suddenly bright, it dims at once (${glare} levels)`);
    const back = bright.findIndex((l, n) => n > 2 && l === 0);
    assert.ok(back > 60 && back < 84, `and comes back over about 1.2 s (${(back / 60).toFixed(2)} s)`);
    assert.ok(steps.every((n, i) => i === 0 || n - steps[i - 1] >= 12), 'never more than a level a 0.2 s');
    // Suddenly dark, pulled back from something bright: starts dimmer and brightens in over about 1.5 s.
    const dark = run(eye2, Array(150).fill(0.02), 3);
    const darkSteps = changes(dark);
    const dimLevels = Math.max(...dark.slice(0, 3));
    assert.ok(dimLevels >= 3, `suddenly dark, the stars start dim (${dimLevels} levels)`);
    const up = dark.findIndex((l, n) => n > 2 && l === 0);
    assert.ok(up > 80 && up < 100, `and brighten in over about 1.5 s (${(up / 60).toFixed(2)} s)`);
    assert.ok(darkSteps.every((n, i) => i === 0 || n - darkSteps[i - 1] >= 12), 'a level a 0.2 s at most');
    // A gap between drawings (the tab asleep, the still sky): no adjusting.
    const eye3 = Z.newEye();
    Z.eyeStep(eye3, 0.05, 0, false, 0.5);
    assert.equal(Z.eyeStep(eye3, 0.6, 2, false, 0.5), 0, 'after a gap the eye is used to what it sees');
    // (Two dark drawings in a row: one alone is not a change.)
    assert.ok([1, 2, 3].every((m) => Z.eyeStep(eye3, 0.02, 2 + m / 60, true, 0.5) === 0), 'under reduced motion the eye never adjusts');
    // Not zoomed onto a system: no change adjusts it (a RUSH's light swings between suns), and a dimming begun goes on back up.
    const eye4 = Z.newEye();
    const swings = Array.from({ length: 300 }, (_, m) => (Math.floor(m / 20) % 2 ? 0.19 : 0.03));
    assert.ok(swings.every((l, m) => Z.eyeStep(eye4, l, m / 60, false, 0.5, false) === 0), 'not zoomed onto a system, light swinging 6 times over never adjusts the eye');
    // Never two changes within 0.2 s, either way (so never near three flashes a second), however hostile the light: flicker
    // every 1, 2 or 3 drawings, big jumps both ways, and seeded noise, 50 s of each while zoomed onto a system.
    {
      let seed = 7;
      const noise = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648);
      const kinds = [
        (m) => (m % 2 ? 0.4 : 0.02),
        (m) => (Math.floor(m / 2) % 2 ? 0.35 : 0.03),
        (m) => (Math.floor(m / 3) % 2 ? 0.5 : 0.02),
        (m) => (Math.floor(m / 7) % 3 === 0 ? 0.9 : Math.floor(m / 7) % 3 === 1 ? 0.01 : 0.2),
        () => 0.01 + noise() * 0.6,
      ];
      let changesSeen = 0;
      kinds.forEach((lightAt, k) => {
        const e = Z.newEye();
        let [last, lastAt] = [0, -Infinity];
        for (let m = 0; m < 3000; m += 1) {
          const l = Z.eyeStep(e, lightAt(m), m / 60, false, 0.5);
          if (l === last) continue;
          assert.ok(m - lastAt >= 12, `the eye never changes twice within 0.2 s (light ${k + 1}: ${last} at drawing ${lastAt}, ${l} at ${m})`);
          [last, lastAt] = [l, m];
          changesSeen += 1;
        }
      });
      assert.ok(changesSeen > 100, `and the hostile light does move it (${changesSeen} changes)`);
    }
    const eye5 = Z.newEye();
    for (let m = 0; m < 30; m += 1) Z.eyeStep(eye5, 0.1, m / 60, false, 0.5);
    for (let m = 30; m < 33; m += 1) Z.eyeStep(eye5, 0.3, m / 60, false, 0.5);
    const left = eye5.level;
    const after = Array.from({ length: 120 }, (_, m) => Z.eyeStep(eye5, 0.3, (33 + m) / 60, false, 0.5, false));
    assert.ok(left >= 2 && after[0] === left && after.every((l, m) => m === 0 || l >= after[m - 1] - 1) && after[after.length - 1] === 0, `leaving a system dimmed, the eye comes back up a step at a time, never at once (${left}, then ${after.filter((l, m) => m === 0 || l !== after[m - 1]).join(',')})`);
    console.log(`  eye: into a giant ${Math.max(...intoGiant)}, out of it ${Math.max(...outOfIt)}; bright dims ${glare} levels, back in ${(back / 60).toFixed(2)} s; dark ${dimLevels} levels, in ${(up / 60).toFixed(2)} s`);

    // In the engine: out in the PULL-BACK, dimmed, the far stages' cells are as drawn and the rest dimmer.
    const s = fresh(values, 30, env);
    engine.action(s, 'nearest', values, env);
    for (let n = 0; n < 400; n += 1) engine.step(s, values, env);
    setZoom(s, ST.zoomMost(s, s.visit, values));
    for (let n = 0; n < 120; n += 1) engine.step(s, values, env);
    const plain = Uint32Array.from(draw(s));
    assert.equal(s.eye.level, 0, 'a still view: the eye at rest');
    Object.assign(s.eye, { level: 3, changed: s.clock, step: 10 });
    const dim = Uint32Array.from(draw(s));
    let kept = 0;
    let dimmer = 0;
    const light = (c) => (c & 255) + ((c >>> 8) & 255) + ((c >>> 16) & 255);
    for (let i = 0; i < plain.length; i += 1) {
      if (light(plain[i]) < 60) continue;
      if (dim[i] === plain[i]) kept += 1;
      else if (light(dim[i]) < light(plain[i])) dimmer += 1;
    }
    assert.ok(kept > 20 && dimmer > 20, `dimmed, the far stages' stars keep their light (${kept} cells) and the rest is dimmer (${dimmer})`);
    console.log(`  eye: dimmed pull-back keeps ${kept} far cells, dims ${dimmer}`);
    // OMEGA dims by its own smooth way and not by the steps; STARFIELDPLUS, frozen, by the steps and not by it.
    const total = (cells) => cells.reduce((sum, c) => sum + light(c), 0);
    for (const omega of [true, false]) {
      const was = s.features.omega;
      s.features.omega = omega;
      const dimmed = (eye) => {
        Object.assign(s.eye, { level: 0, dip: 0, changed: -Infinity });
        const rest = total(draw(s));
        Object.assign(s.eye, eye);
        const ratio = total(draw(s)) / rest;
        Object.assign(s.eye, { level: 0, dip: 0, changed: -Infinity });
        return ratio;
      };
      const smooth = dimmed({ dip: 0.26, changed: s.clock - 0.1 });
      const stepped = dimmed({ level: 3, changed: s.clock, step: 10 });
      s.features.omega = was;
      assert.ok(omega ? smooth < 0.9 && stepped === 1 : smooth === 1 && stepped < 0.9, `${omega ? 'OMEGA' : 'STARFIELDPLUS'}: the eye adjusts its own way (${smooth.toFixed(2)} smooth, ${stepped.toFixed(2)} in steps)`);
    }
    // In the engine: a full RUSH (suns, nebulae and streaks streaming past) leaves the eye at rest every drawing.
    const rush = vals({ mode: 'rush', speed: 100, dust: 100, nebulae: 100, warp: 100, galaxy: 100 });
    const r = fresh(rush, 60, env);
    let dimmedRush = 0;
    for (let n = 0; n < 600; n += 1) {
      engine.step(r, rush, env);
      px.fill(0);
      engine.render(r, rush, px, palette, env);
      if (r.eye.level > 0) dimmedRush += 1;
    }
    assert.equal(dimmedRush, 0, `a full rush never adjusts the eye (${dimmedRush} of 600 drawings dimmed)`);
  }
};
if (require.main === module) {
  const assert = require('node:assert/strict');
  // Another compiled copy (Temp/prove-p4.cjs's broken ones): node Temp/check-starfieldplus-zoomfx.cjs <folder>.
  // The compile (header) puts the backdrops under `backdrops/` (--rootDir app/lib); a folder given that holds them at its top
  // (an older copy) is read as it is.
  const given = path.resolve(process.argv[2] ?? path.join(__dirname, 'starfieldplus-out'));
  const OUT = require('node:fs').existsSync(path.join(given, 'backdrops', 'starfieldplus/zoomfx.js')) ? path.join(given, 'backdrops') : given;
  if (!require('node:fs').existsSync(path.join(OUT, 'starfieldplus/zoomfx.js'))) throw new Error(`${given} is not compiled: run the npx tsc line in this header first`);
  const ST = require(path.join(OUT, 'starfieldplus/sim.js'));
  const U = require(path.join(OUT, 'starfieldplus/universe.js'));
  const K = require(path.join(OUT, 'knobs.js'));
  const E = require(path.join(OUT, 'engine.js'));
  const { STARFIELD_PLUS_DEF, STARFIELD_PLUS_OLD_DEFAULTS } = require(path.join(OUT, 'starfieldplus/def.js'));
  const palette = Object.fromEntries(E.DYES.map((name, n) => [name, E.pixel((n * 97 + 20) % 256, (n * 57 + 140) % 256, (n * 151 + 60) % 256)]));
  const envOf = (w = 320, h = 180) => ({ w, h, pointer: null, solids: [], random: Math.random });
  const vals = (changes = {}) => K.parseValues(STARFIELD_PLUS_DEF, { ...STARFIELD_PLUS_OLD_DEFAULTS, twinkle: 0, ...changes });
  const engine = ST.starfieldplusEngine;
  const fresh = (values = vals(), steps = 1, env = envOf()) => {
    const state = engine.init(env, values);
    for (let n = 0; n < steps; n += 1) engine.step(state, values, env);
    return state;
  };
  module.exports({ assert, ST, U, engine, palette, envOf, fresh, vals, OUT });
  console.log('zoomfx: ok');
}
