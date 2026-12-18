/**
 * CYCLICAL OMEGA's opening, THE BOUNCE's motion (Luke, 2026-12-13, to "Put the BOUNCE on the site?": "yes but make sure they
 * arent moving backwards after overshooting that would look odd"), run with no browser on `drawOpening` and its three curves
 * (`openingHead`, `openingFlash`, `openingSwell` in darkmatter.ts).
 *
 * Held here:
 *   1. every knot, at Luke's real pace (60 frames a second over the flight, f 0 to 0.004 of a 60-minute cycle) and at 4x slower:
 *      its place along its own path never decreases (1e-9), and so its distance from the middle never does (the path is a
 *      monotone fall of that distance); it ends exactly in its place (head 1);
 *   2. the near knots lead, the far ones follow by about a fifth of the flight; at every frame a nearer knot is no further
 *      behind than a farther one;
 *   3. speed falls: from its first moving frame a knot never speeds up (1e-9);
 *   4. the pulsing area's width grows from 6 to 13 squares and never shrinks, never passes 13;
 *   5. the floor's flash: never rises, never steps (no frame changes it by more than 0.01 of the white), still alive as the
 *      flight ends and gone as the infant minute does, and the floor drawn really shows it;
 *   6. in the picture (the real engine): the farthest lit cell from the middle never comes in by more than 3 cells (a head breathes with the rings' beat) from one
 *      frame sampled to the next over the flight; and a knot has really left the point by a tenth of the flight (the near ones
 *      lead, at speed), which today's slow start did not.
 * Compiled fresh (OPENINGMOTION_OUT names another compile: Temp/cyclical/mutate-opening-motion.cjs's plants):
 *   npx tsc app/lib/backdrops/cyclical/sim.ts app/lib/backdrops/cyclical/def.ts --outDir Temp/omega-opening-motion-out --module commonjs --target es2020 --moduleResolution node --skipLibCheck --esModuleInterop
 * Run through heavy-step: node Temp/check-omega-opening-motion.cjs
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

let OUT = process.env.OPENINGMOTION_OUT;
if (!OUT) {
  OUT = path.join(__dirname, 'omega-opening-motion-out');
  const tsc = path.join(__dirname, '..', 'node_modules', 'typescript', 'bin', 'tsc');
  const r = spawnSync(process.execPath, [tsc, 'app/lib/backdrops/cyclical/sim.ts', 'app/lib/backdrops/cyclical/def.ts', '--outDir', OUT, '--module', 'commonjs', '--target', 'es2020', '--moduleResolution', 'node', '--skipLibCheck', '--esModuleInterop'], { cwd: path.join(__dirname, '..'), encoding: 'utf8' });
  assert.ok(fs.existsSync(path.join(OUT, 'cyclical', 'darkmatter.js')), `the compile made nothing: ${(r.stdout || '') + (r.stderr || '')}`.slice(0, 600));
}
const S = require(path.join(OUT, 'cyclical/sim.js'));
const C = require(path.join(OUT, 'cyclical/cycle.js'));
const E = require(path.join(OUT, 'engine.js'));
const D = require(path.join(OUT, 'cyclical/darkmatter.js'));
S.AUTO.on = false;

const TINY = 1e-9;
const FLIGHT = D.OPENING.flight; // the flight's share of the cycle
const HOUR = 3_600_000;
const FRAMES = Math.round((FLIGHT * HOUR) / (1000 / 60)); // at real pace: 60 a second
const LEADS = Array.from({ length: 21 }, (_, k) => k / 20);
const PACES = [FRAMES, FRAMES * 4];

// 1. Never backwards, and home.
for (const n of PACES) {
  for (const lead of LEADS) {
    let last = -1;
    for (let i = 0; i <= n; i += 1) {
      const head = D.openingHead(i / n, lead);
      assert.ok(Number.isFinite(head) && head >= -TINY && head <= 1 + TINY, `head ${head} out of 0..1 (lead ${lead}, frame ${i} of ${n})`);
      assert.ok(head >= last - TINY, `a knot went backwards: ${last} to ${head} (lead ${lead}, frame ${i} of ${n})`);
      last = head;
    }
    assert.equal(D.openingHead(1, lead), 1, `at the flight's end the knot sits in its place exactly (lead ${lead}, ${n} frames)`);
    assert.equal(D.openingHead(0, lead), 0, `the flight starts at the point (lead ${lead})`);
  }
  console.log(`1. never backwards, ends home: ${LEADS.length} leads x ${n} frames`);
}

// 2. Near leads, far follows by about a fifth.
for (const n of PACES) {
  for (let i = 0; i <= n; i += 1) {
    let was = Infinity;
    for (const lead of LEADS) {
      const head = D.openingHead(i / n, lead);
      assert.ok(head <= was + TINY, `a far knot is ahead of a nearer one (lead ${lead}, frame ${i} of ${n})`);
      was = head;
    }
  }
}
{
  const reach = (lead, share) => {
    for (let i = 0; i <= 100000; i += 1) if (D.openingHead(i / 100000, lead) >= share) return i / 100000;
    return NaN;
  };
  for (const share of [0.3, 0.5, 0.8]) {
    const late = reach(1, share) - reach(0, share);
    assert.ok(late >= 0.15 && late <= 0.22, `the far knots follow the near by about a fifth of the flight (${late.toFixed(3)} at ${share} of the way)`);
  }
  console.log('2. the near lead; the far follow by', (reach(1, 0.5) - reach(0, 0.5)).toFixed(3), 'of the flight');
}

// 3. Speed falls from the first moving frame.
for (const n of PACES) {
  for (const lead of LEADS) {
    let moving = false;
    let speed = Infinity;
    for (let i = 1; i <= n; i += 1) {
      const v = D.openingHead(i / n, lead) - D.openingHead((i - 1) / n, lead);
      // The frame it leaves in is a partial one (it set off part way through): speed is judged from the next.
      if (!moving) {
        if (v > TINY) moving = true;
        continue;
      }
      assert.ok(v <= speed + TINY, `a knot sped up: ${speed} to ${v} (lead ${lead}, frame ${i} of ${n})`);
      speed = v;
    }
  }
}
console.log('3. speed only ever falls after the knot leaves');

// 4. The area's swell.
{
  assert.ok(Math.abs(D.openingSwell(0) - 6) < TINY && Math.abs(D.openingSwell(1) - 13) < TINY, 'the area swells from 6 to 13 squares');
  let last = 0;
  for (let i = 0; i <= 5000; i += 1) {
    const sw = D.openingSwell(i / 5000);
    assert.ok(sw >= last - TINY && sw <= 13 + TINY, `the area shrank or passed its size at ${i / 5000}: ${last} to ${sw}`);
    last = sw;
  }
  console.log('4. the area grows 6 to 13 and never shrinks');
}

// 5. The flash.
{
  const total = (FLIGHT + (D.OPENING.pour - FLIGHT)) * HOUR;
  const frames = Math.round(total / (1000 / 60));
  let last = Infinity;
  let at = [];
  for (let i = 0; i <= frames; i += 1) {
    const f = (i / frames) * D.OPENING.pour;
    const flash = D.openingFlash(Math.min(1, f / FLIGHT), Math.max(0, Math.min(1, (f - FLIGHT) / (D.OPENING.pour - FLIGHT))));
    assert.ok(flash >= -TINY && flash <= 0.25 + TINY, `flash out of range ${flash}`);
    assert.ok(flash <= last + TINY, `the flash rose at frame ${i}`);
    if (last !== Infinity) assert.ok(last - flash <= 0.01, `the flash stepped by ${(last - flash).toFixed(4)} at frame ${i}`);
    last = flash;
    at.push(flash);
  }
  assert.ok(D.openingFlash(1, 0) > 0.05, 'the flash is still alive as the flight ends');
  assert.ok(D.openingFlash(1, 0.5) > 0.005, 'and half way through the infant minute');
  assert.ok(D.openingFlash(1, 1) < TINY, 'and gone as the infant minute ends');
  assert.ok(Math.abs(D.openingFlash(0, 0) - 0.25) < TINY, 'it starts at a quarter');
  console.log('5. the flash fades without a step over', frames, 'frames: first', at[0].toFixed(3), 'flight end', D.openingFlash(1, 0).toFixed(3));
}

// 6. In the picture.
{
  const css = fs.readFileSync(path.join(__dirname, '..', 'app', 'theme', 'tokens.css'), 'utf8');
  const palette = {};
  for (const m of css.matchAll(/--dye-([a-z-]+):\s*(#[0-9a-fA-F]{6})/g)) palette[m[1]] = E.pixelFromHex(m[2]);
  const [w, h] = [640, 360];
  const values = { minutes: 60, detail: 'high', cell: 3, parallel: 'off', spread: 'spread', pbh: 'middle', pointer: 'ignore' };
  D.OPENING.late = Infinity;
  const env = { w, h, pointer: null, solids: [], random: Math.random, ground: palette.nigrosine, still: false };
  const pixels = new Uint32Array(w * h);
  const state = S.cyclicalEngine.init(env, values);
  let now = 0;
  S.CYCLICAL_CLOCK.now = () => now;
  const draw = (g) => {
    now = C.CYCLE_EPOCH + (158 + g) * HOUR;
    S.cyclicalEngine.step(state, values, env);
    pixels.fill(0);
    S.cyclicalEngine.render(state, values, pixels, palette, env);
  };
  const luma = (p) => 54 * (p & 255) + 183 * ((p >>> 8) & 255) + 19 * ((p >>> 16) & 255);
  const [mx, my] = [w / 2, h / 2];
  const DISC = h / 2 - 8;
  const reach = () => {
    const floor = pixels[0];
    let far = 0;
    for (let y = 0; y < h; y += 1) {
      for (let x = 0; x < w; x += 1) {
        if (pixels[y * w + x] === floor) continue;
        const d = Math.hypot(x + 0.5 - mx, y + 0.5 - my);
        // Inside the disc the screen's short side holds: a knot's turning path crosses the screen's edge, where the lit cells leave.
        if (d <= DISC) far = Math.max(far, d);
      }
    }
    return far;
  };
  const SAMPLES = 80;
  draw(0.0001 * FLIGHT);
  let last = -1;
  let early = 0;
  let floors = [];
  for (let i = 1; i < SAMPLES; i += 1) {
    const g = (i / SAMPLES) * FLIGHT;
    draw(g);
    const r = reach();
    // Not once a knot is at the disc's edge: there it leaves the disc, and the lit cells inside it with it.
    assert.ok(last > DISC - 14 || r >= last - 3, `the farthest lit cell came in: ${last.toFixed(1)} to ${r.toFixed(1)} at ${(i / SAMPLES).toFixed(3)} of the flight`);
    last = Math.max(last, r);
    if (i === Math.round(SAMPLES / 10)) early = r;
    floors.push(luma(pixels[0]));
  }
  const half = DISC;
  assert.ok(early > 10, `a tenth into the flight a knot has left the point (${early.toFixed(1)} cells)`);
  for (let i = 1; i < floors.length; i += 1) assert.ok(floors[i] <= floors[i - 1], `the floor brightened at sample ${i}`);
  assert.ok(floors[0] > floors[floors.length - 1], 'the drawn floor is paler at the burst than as the flight ends (the flash is in the picture)');
  console.log(`6. in the picture: reach ${last.toFixed(0)} cells, ${early.toFixed(0)} at a tenth; floor luma ${floors[0]} to ${floors[floors.length - 1]}`);
}
console.log('check-omega-opening-motion: all held');
