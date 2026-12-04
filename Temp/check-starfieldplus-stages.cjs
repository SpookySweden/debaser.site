/*
 * THE FAR STAGES (R1201-11), section 5j of check-starfieldplus.cjs, kept in its own file so its mutation proofs can run it
 * alone. The main check requires it in its place with its own helpers; alone (`node Temp/check-starfieldplus-stages.cjs`,
 * after the main check's compile) it makes the same helpers from the same compiled copy.
 * Run by run-checks it compiles that copy itself first (the same step as the main check's), because it sorts ahead of it
 * and a fresh copy of the repo (a worker, verify:clean, a new worktree) has no Temp/starfieldplus-out yet:
 *   npx tsc app/lib/backdrops/starfieldplus/sim.ts app/lib/backdrops/starfieldplus/def.ts app/lib/backdrops/starfieldplus/universe.ts app/lib/backdrops/starfieldplus/powers.ts app/lib/backdrops/starfieldplus/galaxy.ts app/lib/backdrops/starfieldplus/moments.ts app/lib/backdrops/starfieldplus/closeup.ts app/lib/backdrops/starfieldplus/atlas.ts app/lib/backdrops/starfieldplus/music.ts app/lib/backdrops/starfieldplus/photo.ts app/lib/backdrops/engine.ts app/lib/backdrops/knobs.ts --outDir Temp/starfieldplus-out --rootDir app/lib --module commonjs --target es2020 --moduleResolution node --skipLibCheck --esModuleInterop
 */
const path = require('node:path');
module.exports = (h) => {
  const { assert, ST, U, SG, engine, palette, W, H, envOf, fresh, picture, vals, lit, close, timed } = h;
  /* ------------------------------------------------------------------ 5j. THE FAR STAGES (R1201-11) */
  // Luke, 2026-12-01: "give starfield much more impressive render distance using creative multi stage lods that look good and
  // unique at every distance as they sttle into distant colourful stars". A system recedes WHOLE -> HALO -> SPARK -> DISTANT STAR
  // (`stages.ts`), drawn to 4000 where it stopped at 1100, with no pop between, kept out of AFTERGLOW, still in a still frame.
  {
    assert.equal(SG.STAGES.on, true, 'the far stages are on for everyone');
    const bare = { stars: 0, galaxy: 0, nebulae: 0, moments: 0, dust: 0, holes: 0, flybys: 0, drift: 0, spin: 0, twinkle: 0, afterglow: 0 };
    const ring = 14;
    // One system alone, straight ahead at `depth` (its sun in the middle of the screen).
    const lone = (values, k) => {
      const st = fresh(values);
      st.systems = [{ ...st.systems[k] }];
      return st;
    };
    const place = (st, depth) => {
      const c = st.camera;
      Object.assign(st.systems[0], { x: c.x + c.fx * depth, y: c.y + c.fy * depth, z: c.z + c.fz * depth });
    };
    const middle = Math.round(W / 2 - 0.5) + Math.round(H / 2 - 0.5) * W;
    const lightNear = (pixels) => {
      let sum = 0;
      let cells = 0;
      for (let y = Math.floor(H / 2) - ring; y <= Math.floor(H / 2) + ring; y += 1)
        for (let x = Math.floor(W / 2) - ring; x <= Math.floor(W / 2) + ring; x += 1) {
          const p = pixels[y * W + x];
          if (p !== 0) [sum, cells] = [sum + SG.lightOf(p), cells + 1];
        }
      return { sum, cells };
    };
    // A big system, a middling one and a small one (reach, in the universe's units).
    const all = U.makeUniverse();
    const pick = (lo, hi) => all.findIndex((s) => s.reach >= lo && s.reach <= hi && s.planets.length >= 3);
    const kinds = [pick(18, 40), pick(7, 10), all.findIndex((s) => s.reach < 5)];
    assert.ok(kinds.every((k) => k >= 0), 'a big, a middling and a small system to try');
    const v = vals(bare);
    const steps = [];
    for (let d = 200; d <= 3990; d *= 1.05) steps.push(d);
    const walk = (on) => {
      SG.STAGES.on = on;
      try {
        return kinds.map((k) => {
          const st = lone(v, k);
          return steps.map((d) => {
            place(st, d);
            return lightNear(picture(st, v));
          });
        });
      } finally {
        SG.STAGES.on = true;
      }
    };
    const before = walk(false);
    const after = walk(true);
    kinds.forEach((k, n) => {
      const lastBefore = steps[before[n].findLastIndex((l) => l.cells > 0)];
      const lastAfter = steps[after[n].findLastIndex((l) => l.cells > 0)];
      console.log(`  far stages: a system of reach ${all[k].reach.toFixed(1)} last drawn at ${lastBefore.toFixed(0)} before, ${lastAfter.toFixed(0)} now`);
      assert.ok(lastBefore < 1150, `before, it was gone past 1100 (${lastBefore.toFixed(0)})`);
      steps.forEach((d, i) => {
        if (d < 3650) assert.ok(after[n][i].cells > 0, `reach ${all[k].reach.toFixed(1)}: lit at ${d.toFixed(0)}`);
      });
      // No pop: from one step (5% farther) to the next, its light never drops below half or more than doubles, from where the
      // old drawing began to fade (550) out to the edge: the stages' range. (Nearer, a small sun shrinking from a disc to one dot
      // is a step of its own, older than the stages and not theirs: logged, not judged here.)
      let worst = 1;
      let nearWorst = 1;
      for (let i = 1; i < steps.length; i += 1) {
        if (steps[i] > 3650) break;
        const [a, b] = [after[n][i - 1].sum, after[n][i].sum];
        if (steps[i - 1] < SG.NEAR_FAR / 2) {
          nearWorst = Math.min(nearWorst, Math.min(a, b) / Math.max(a, b));
          continue;
        }
        const ratio = Math.min(a, b) / Math.max(a, b);
        worst = Math.min(worst, ratio);
        assert.ok(ratio >= 0.5, `reach ${all[k].reach.toFixed(1)}: no pop between ${steps[i - 1].toFixed(0)} and ${steps[i].toFixed(0)} (${a} -> ${b})`);
      }
      console.log(`    its light from step to step, from 550 out, never below ${(worst * 100).toFixed(0)}% of the step before or after (nearer: ${(nearWorst * 100).toFixed(0)}%)`);
    });
    // Before, the same walk popped: a system's light fell to nothing between two steps at 1100.
    assert.ok(before.some((walk1) => walk1.some((l, i) => i > 0 && walk1[i - 1].sum > 0 && l.sum === 0)), 'before, it popped out');
    // WHOLE is as it was: a big system close enough that every orbit is 5 cells across or more is the same picture, dot for dot,
    // with the stages on or off. Farther (300), only the orbits under 5 cells across differ: the same dots, dimmer, none added.
    {
      const st = lone(v, kinds[0]);
      const both = (depth) => {
        place(st, depth);
        const on = Array.from(picture(st, v));
        SG.STAGES.on = false;
        const offPic = Array.from(picture(st, v));
        SG.STAGES.on = true;
        return [on, offPic];
      };
      const smallest = Math.min(...all[kinds[0]].planets.map((p) => p.a));
      const whole = (smallest * st.camera.focal) / (3 + SG.ORBIT_FADE + 0.5);
      const [on, offPic] = both(whole);
      assert.deepEqual(on, offPic, `WHOLE (a big system at ${whole.toFixed(0)}, every orbit 5 cells or more) is the same picture, dot for dot`);
      const [on3, off3] = both(300);
      let dimmer = 0;
      for (let i = 0; i < on3.length; i += 1) {
        if (on3[i] === off3[i]) continue;
        assert.ok(off3[i] !== 0, `WHOLE at 300: no cell lit that was dark before (${i})`);
        assert.ok(SG.lightOf(on3[i]) < SG.lightOf(off3[i]), `WHOLE at 300: a changed cell is a dimmer orbit dot (${i})`);
        dimmer += 1;
      }
      console.log(`  far stages: WHOLE at ${whole.toFixed(0)} dot for dot; at 300, ${dimmer} orbit dots dimmer (orbits 3-5 cells across fading in)`);
    }
    // The outer orbit of a receding system fades out over 5 to 3 cells across, where it used to vanish in one step.
    assert.equal(SG.orbitFade(3, true, 1), 0, 'an orbit 3 cells across is not drawn');
    assert.equal(SG.orbitFade(5, true, 1), 1, 'an orbit 5 cells across is drawn whole');
    assert.ok(SG.orbitFade(4, false, SG.farFade(2000)) < SG.orbitFade(4, true, 1), 'past the old reach an orbit dims with its system');
    // Each look in turn, by its size on the screen: the HALO's planets one cell each round the sun, the SPARK's cross, the
    // DISTANT STAR one cell, its colour the system's own (its sun's with a little of its biggest planet's).
    {
      const k = kinds[1];
      const st = lone(v, k);
      const focal = st.camera.focal;
      const at = (r) => (all[k].reach * focal) / r;
      place(st, at(1.9));
      const halo = picture(st, v);
      const haloCells = lightNear(halo).cells;
      // Just past where it becomes all SPARK (its glint arms whole there, gone by half that size).
      place(st, at(SG.SPARK_AT * (1 + SG.offsetOf(0)) * 0.8 * 0.9));
      const spark = picture(st, v);
      const arms = [middle - 1, middle + 1, middle - W, middle + W].filter((i) => spark[i] !== 0).length;
      place(st, 3000);
      const far = picture(st, v);
      console.log(`  far stages (reach ${all[k].reach.toFixed(1)}): HALO ${haloCells} cells, SPARK ${arms} arms lit, DISTANT STAR ${lightNear(far).cells} cell(s)`);
      assert.ok(haloCells >= 3, `a HALO: the sun and its planets' cells round it (${haloCells})`);
      assert.equal(arms, 4, 'a SPARK: four arms round its middle');
      assert.equal(lightNear(far).cells, 1, 'a DISTANT STAR: one cell');
      assert.ok(far[middle] !== 0, 'in the middle, where its sun is');
      assert.ok(SG.lightOf(far[middle]) < SG.lightOf(halo[middle]), 'fainter far off than near');
      // On a theme's tinted ground (CanvasBackdrop passes it, `env.ground`) the far stages fade toward the ground, not toward
      // black, so the faintest stays in sight on it (toward black it sank into SHERBET's plum ground: Temp/r1201-11-look.cjs).
      place(st, 3600);
      const ground = 0x2e0f2a; // a dark plum, as SHERBET's ground is (0xBBGGRR in a pixel)
      const onGround = new Uint32Array(W * H);
      engine.render(st, v, onGround, palette, { ...envOf(), ground });
      const onBlack = picture(st, v);
      const off = (p) => Math.hypot((p & 255) - (ground & 255), ((p >>> 8) & 255) - ((ground >>> 8) & 255), ((p >>> 16) & 255) - ((ground >>> 16) & 255));
      console.log(`  far stages: a distant star at 3600 on a plum ground (light ${SG.lightOf(ground)}): light ${SG.lightOf(onGround[middle])}, ${off(onGround[middle]).toFixed(0)} off it (faded toward black: light ${SG.lightOf(onBlack[middle])}, darker than the sky)`);
      assert.ok(off(onGround[middle]) >= 20 && SG.lightOf(onGround[middle]) > SG.lightOf(ground), 'a distant star is lighter than a tinted ground and stands off it');
      assert.ok(SG.lightOf(onBlack[middle]) < SG.lightOf(ground), 'faded toward black instead, it would be darker than the sky round it');
    }
    // TWINKLE: a distant star twinkles in motion; in the still frame (reduced motion) it shows its whole light, whatever the time.
    {
      const tv = vals({ ...bare, twinkle: 100 });
      const st = lone(tv, kinds[2]);
      place(st, 2600);
      const seen = new Set();
      const stillSeen = new Set();
      for (let n = 0; n < 40; n += 1) {
        engine.step(st, tv, envOf());
        place(st, 2600);
        const moving = new Uint32Array(W * H);
        engine.render(st, tv, moving, palette, envOf());
        seen.add(moving[middle]);
        const held = new Uint32Array(W * H);
        engine.render(st, tv, held, palette, { ...envOf(), still: true });
        stillSeen.add(held[middle]);
      }
      console.log(`  far stages: a distant star over 40 steps shows ${seen.size} brightnesses running, ${stillSeen.size} in the still frame`);
      assert.ok(seen.size >= 5, 'a distant star twinkles while the sky runs');
      assert.equal(stillSeen.size, 1, 'and never in the still frame: one light, whatever the time');
    }
    // AFTERGLOW 30 leaves nothing of a twinkle, nor of a hand-over: every cell of the far stages is drawn as it is at AFTERGLOW 0,
    // (a) a distant star twinkling where it is, (b) a system going away through HALO and SPARK into a DISTANT STAR.
    {
      const seq = (glow, k, depthAt, frames) => {
        const sv = vals({ ...bare, twinkle: 100, afterglow: glow });
        const st = lone(sv, k);
        const out = [];
        for (let n = 0; n < frames; n += 1) {
          engine.step(st, sv, envOf());
          place(st, depthAt(n));
          const px = picture(st, sv);
          px[middle] = 0; // inside the old reach the sun is a body, which glows as it always did
          out.push(Array.from(px));
        }
        return out;
      };
      const twinkled = [seq(0, kinds[2], () => 2600, 60), seq(30, kinds[2], () => 2600, 60)];
      let same = 0;
      for (let n = 0; n < 60; n += 1) if (twinkled[0][n].every((p, i) => p === twinkled[1][n][i])) same += 1;
      assert.equal(same, 60, `a twinkle leaves no glow at AFTERGLOW 30 (${same} of 60 drawings the same as at 0)`);
      const k = kinds[1];
      const st0 = lone(vals(bare), k);
      const r = (depth) => (all[k].reach * st0.camera.focal) / depth;
      const from = (all[k].reach * st0.camera.focal) / 2.4, to = 2200;
      const going = (n) => from * Math.pow(to / from, n / 119);
      const handed = [seq(0, k, going, 120), seq(30, k, going, 120)];
      let sameH = 0;
      for (let n = 0; n < 120; n += 1) if (handed[0][n].every((p, i) => p === handed[1][n][i])) sameH += 1;
      console.log(`  far stages: going away from ${from.toFixed(0)} (r ${r(from).toFixed(1)}) to ${to} (r ${r(to).toFixed(2)}): ${sameH} of 120 drawings at AFTERGLOW 30 the same as at 0`);
      assert.equal(sameH, 120, 'a hand-over leaves no glow at AFTERGLOW 30');
    }
    // What it costs: a step and a picture at 1920 x 1080 at the defaults, the stages on and off.
    {
      // R1201-11 push (b): in RUSH every repeat of a system out to 1800 is a distant star too, where only the nearest repeat
      // was drawn, out to half a repeat (450). Each extra cell is a far stage's cell (no AFTERGLOW), and nothing is lit past
      // 1800: so with the stages on a rush sky has more lit cells than with them off, all of them far cells.
      const rv = vals({ mode: 'rush', stars: 0, galaxy: 0, nebulae: 0, moments: 0, dust: 0, holes: 0, flybys: 0 });
      const st = fresh(rv, 90);
      const count = (on) => {
        SG.STAGES.on = on;
        try {
          return lit(picture(st, rv));
        } finally {
          SG.STAGES.on = true;
        }
      };
      const [off, on] = [count(false), count(true)];
      console.log(`  far stages (RUSH): ${off} cells lit with the stages off, ${on} with them on (the repeats out to 1800 as distant stars)`);
      assert.ok(st.rushing && on > off * 1.5 && on - off > 40, `in RUSH the repeats past half a repeat are drawn as distant stars (${off} -> ${on} lit cells)`);
    }
    {
      const bw = 640, bh = 360;
      const env = envOf(bw, bh);
      const cost = (on) => {
        SG.STAGES.on = on;
        try {
          const st = ST.newStars(bw, bh);
          const px = new Uint32Array(bw * bh);
          for (let n = 0; n < 120; n += 1) {
            ST.stepStars(st, vals(), env);
            ST.renderStars(st, vals(), px, palette, env);
          }
          const t = process.hrtime.bigint();
          for (let n = 0; n < 240; n += 1) {
            ST.stepStars(st, vals(), env);
            ST.renderStars(st, vals(), px, palette, env);
          }
          return Number(process.hrtime.bigint() - t) / 1e6 / 240;
        } finally {
          SG.STAGES.on = true;
        }
      };
      cost(true);
      const [offMs, onMs] = [cost(false), cost(true)];
      console.log(`  far stages: a step and a picture at 1920 x 1080 at the defaults ${offMs.toFixed(2)} ms without, ${onMs.toFixed(2)} ms with`);
      timed(onMs < 8 && onMs - offMs < 1.5, `the far stages keep the defaults under the 8 ms budget and add under 1.5 ms (${offMs.toFixed(2)} -> ${onMs.toFixed(2)})`);
    }
  }
};
if (require.main === module) {
  const assert = require('node:assert/strict');
  const OUT = path.join(__dirname, 'starfieldplus-out', 'backdrops');
  if (!require('node:fs').existsSync(path.join(OUT, 'starfieldplus/sim.js')))
    throw new Error('Temp/starfieldplus-out is not compiled: run `npm run checks -- --only check-starfieldplus` first (it compiles it), or the npx tsc line in this header');
  const ST = require(path.join(OUT, 'starfieldplus/sim.js'));
  const U = require(path.join(OUT, 'starfieldplus/universe.js'));
  const SG = require(path.join(OUT, 'starfieldplus/stages.js'));
  const K = require(path.join(OUT, 'knobs.js'));
  const E = require(path.join(OUT, 'engine.js'));
  const { STARFIELD_PLUS_DEF, STARFIELD_PLUS_OLD_DEFAULTS } = require(path.join(OUT, 'starfieldplus/def.js'));
  const palette = Object.fromEntries(E.DYES.map((name, n) => [name, E.pixel((n * 97 + 20) % 256, (n * 57 + 140) % 256, (n * 151 + 60) % 256)]));
  const [W, H] = [320, 180];
  const envOf = (w = W, h = H) => ({ w, h, pointer: null, solids: [], random: Math.random });
  // Updated on purpose 2026-12-02 (R1201-34): drawn from what STARFIELDPLUS came as before POP on GRID 3 became its start.
  const vals = (changes = {}) => K.parseValues(STARFIELD_PLUS_DEF, { ...STARFIELD_PLUS_OLD_DEFAULTS, twinkle: 0, ...changes });
  const engine = ST.starfieldplusEngine;
  const picture = (state, values) => {
    const pixels = new Uint32Array(state.w * state.h);
    engine.render(state, values, pixels, palette, envOf(state.w, state.h));
    return pixels;
  };
  const fresh = (values = vals(), steps = 1, env = envOf()) => {
    const state = engine.init(env, values);
    for (let n = 0; n < steps; n += 1) engine.step(state, values, env);
    return state;
  };
  const lit = (pixels) => pixels.reduce((sum, p) => sum + (p !== 0 ? 1 : 0), 0);
  const close = (a, b, eps, what) => assert.ok(Math.abs(a - b) <= eps, `${what}: ${a} against ${b}`);
  // Alone (the mutation proofs), the speed rule is printed, never judged: the judged run is the main check's.
  const timed = (ok, message) => ok || console.log(`  (not judged alone) ${message}`);
  module.exports({ assert, ST, U, SG, engine, palette, W, H, envOf, fresh, picture, vals, lit, close, timed });
  console.log('far stages: ok');
}
