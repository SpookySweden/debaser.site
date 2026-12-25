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

// typescript: this tree's own node_modules, else the main checkout's (a worktree has none)
const TSC = [path.join(__dirname, '..', 'node_modules'), 'C:/DRIVES/G/debaser.site/node_modules'].map((d) => path.join(d, 'typescript', 'bin', 'tsc')).find((f) => fs.existsSync(f));
let OUT = process.env.OPENINGMOTION_OUT;
if (!OUT) {
  OUT = path.join(__dirname, 'omega-opening-motion-out');
  const r = spawnSync(process.execPath, [TSC, 'app/lib/backdrops/cyclical/sim.ts', 'app/lib/backdrops/cyclical/def.ts', '--outDir', OUT, '--module', 'commonjs', '--target', 'es2020', '--moduleResolution', 'node', '--skipLibCheck', '--esModuleInterop'], { cwd: path.join(__dirname, '..'), encoding: 'utf8' });
  OUT = require('./cyclical/out-dir.cjs').outDir(OUT);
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

// 0. Its momentum (`coastLeft`: how much of its way a knot has still to go): never backwards, never past its place, home by the soup.
for (const lead of LEADS) {
  let last = 1 + TINY;
  for (let f = 0; f <= 0.052; f += FLIGHT / 400) {
    const left = D.coastLeft(f, lead);
    assert.ok(left >= 0 && left <= last + TINY, `a coasting knot went back or past its place: ${last} to ${left} (lead ${lead}, at ${f})`);
    last = left;
  }
  assert.equal(D.coastLeft(D.OPENING.full, lead), 0, 'it is in its place as the soup begins');
}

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

// 4. The area's swell: today's own clock (6 to 13 squares by `ease`), never back, never past 13.
{
  assert.ok(Math.abs(D.openingSwell(0) - 6) < TINY && Math.abs(D.openingSwell(1) - 13) < TINY, 'the area swells from 6 to 13 squares');
  let last = 0;
  for (let i = 0; i <= 5000; i += 1) {
    const sw = D.openingSwell(i / 5000);
    assert.ok(sw >= last - TINY && sw <= 13 + TINY, `the area shrank or passed its size at ${i / 5000}: ${last} to ${sw}`);
    assert.ok(Math.abs(sw - (6 + 7 * C.ease(i / 5000))) < TINY, `the swell is not today's clock at ${i / 5000}`);
    last = sw;
  }
  console.log('4. the area grows 6 to 13 on today\'s clock and never shrinks');
}

// 5. The flash: gone by a named time, no floor, no step, today's own curve.
{
  const frames = FRAMES;
  assert.ok(D.OPENING_FLASH_END > 0 && D.OPENING_FLASH_END <= 1, `the flash is gone by a named time inside the flight (${D.OPENING_FLASH_END})`);
  let last = Infinity;
  let first = NaN;
  for (let i = 0; i <= frames; i += 1) {
    const flight = i / frames;
    const flash = D.openingFlash(flight);
    if (i === 0) first = flash;
    assert.ok(flash >= -TINY && flash <= 0.25 + TINY, `flash out of range ${flash}`);
    assert.ok(flash <= last + TINY, `the flash rose at frame ${i}`);
    if (last !== Infinity) assert.ok(last - flash <= 0.01, `the flash stepped by ${(last - flash).toFixed(4)} at frame ${i}`);
    assert.ok(Math.abs(flash - 0.25 * (1 - C.ease(Math.min(1, flight / D.OPENING_FLASH_END)))) < TINY, `the flash is not today's curve at frame ${i}`);
    last = flash;
  }
  assert.ok(Math.abs(first - 0.25) < TINY, 'it starts at a quarter');
  assert.equal(D.openingFlash(D.OPENING_FLASH_END), 0, 'the flash reaches 0 by its named time, with no floor');
  for (const f of [D.OPENING_FLASH_END, (D.OPENING_FLASH_END + 1) / 2, 1]) assert.equal(D.openingFlash(f), 0, `no flash left at ${f} of the flight`);
  console.log('5. the flash fades without a step over', frames, 'frames: first', first.toFixed(3), 'and exactly 0 from', D.OPENING_FLASH_END, 'of the flight');
}

// 6. The light of an arriving knot, the faint matter, the edge: pure curves.
{
  assert.equal(D.openingGlow(0), 0, 'no glow at the point');
  assert.equal(D.openingGlow(0.8), 0, 'no glow until 0.8 of the way');
  assert.equal(D.openingGlow(1), 1, 'all its glow as it arrives');
  assert.equal(D.openingMatter(0.6), 0, 'no faint matter until 0.6 of the flight');
  assert.equal(D.openingMatter(1), 1, 'all of it as the flight ends');
  let lg = 0;
  let lm = 0;
  for (let i = 0; i <= 4000; i += 1) {
    const g = D.openingGlow(i / 4000);
    const m = D.openingMatter(i / 4000);
    assert.ok(g >= lg - TINY && g <= 1 + TINY, `the glow went back or past 1 at ${i / 4000}`);
    assert.ok(m >= lm - TINY && m <= 1 + TINY, `the matter went back or past 1 at ${i / 4000}`);
    // No step: at 4000 samples a smooth S moves by well under 0.01.
    assert.ok(g - lg < 0.01 && m - lm < 0.01, `the glow or matter stepped at ${i / 4000}`);
    lg = g;
    lm = m;
  }
  assert.equal(D.openingEdge(0), 0, 'a knot at the edge itself shows nothing');
  assert.equal(D.openingEdge(D.OPENING_EDGE), 1, 'one well inside shows all of itself');
  assert.equal(D.openingEdge(-5), 0, 'and none outside');
  let le = 0;
  for (let i = 0; i <= 2000; i += 1) {
    const e = D.openingEdge((i / 2000) * D.OPENING_EDGE);
    assert.ok(e >= le - TINY, 'the fade went back');
    le = e;
  }
  console.log('6. glow, matter and edge fade: 0 to 1, monotone, no step');
}

// 7. The knots at the edge, in the real geometry (openingKnot, openingFade): a knot whose place is off the picture is never sliced
// off at full size, and its farthest reach (distance + size) never comes in by more than a cell until it has gone.
{
  const [w, h] = [640, 360];
  const [mx, my] = [w / 2, h / 2];
  const rings = [];
  for (let a = 0; a < 48; a += 1) for (const r of [0.6, 0.9, 1.05, 1.2, 1.6, 2.4]) rings.push([mx + Math.cos((a / 48) * Math.PI * 2) * mx * r * 1.15, my + Math.sin((a / 48) * Math.PI * 2) * my * r * 1.15]);
  let off = 0;
  let sliced = 0;
  let worst = 0;
  for (const [px, py] of rings) {
    const [dx, dy] = [px - mx, py - my];
    const isOff = px < 0 || py < 0 || px >= w || py >= h;
    if (isOff) off += 1;
    let last = -1;
    let gone = false;
    for (let i = 0; i <= FRAMES; i += 1) {
      const flight = i / FRAMES;
      const head = D.openingHead(flight, Math.min(1, Math.hypot(dx, dy) / mx));
      const fade = D.openingFade(px, py, w, h, head);
      if (!isOff) assert.equal(fade, 1, 'a knot whose place is on the picture shows all of itself');
      if (fade <= 0) {
        gone = true;
        continue;
      }
      const [x, y] = D.openingKnot(dx, dy, mx, my, head);
      const size = fade * (1.2 + 1.6 * head) * 1.2;
      if (isOff) {
        const room = Math.min(x, y, w - 1 - x, h - 1 - y);
        if (room < size - 1) sliced += 1;
      }
      const reach = Math.hypot(x - mx, y - my) + size;
      if (last >= 0 && !gone) worst = Math.max(worst, last - reach);
      last = reach;
    }
    if (isOff) assert.ok(gone || D.openingFade(px, py, w, h, 1) >= 0, 'an off-picture knot either goes or stays shown');
  }
  assert.ok(off > 20, `the grid has off-picture places (${off})`);
  assert.equal(sliced, 0, `${sliced} frames had a knot sliced by the picture's edge at more than a cell`);
  assert.ok(worst <= 1, `a knot's reach came in by ${worst.toFixed(2)} cells`);
  console.log(`7. edge: ${rings.length} places (${off} off the picture) x ${FRAMES + 1} frames: none sliced at full size, reach never in by more than ${worst.toFixed(2)} cells`);
}

// Today's code (the commit before the bounce, Temp/fixtures/darkmatter-today-8300559c.ts) compiled once, to hold the later stages to its clock.
const TODAY = path.join(__dirname, 'omega-opening-today-out');
if (!fs.existsSync(path.join(TODAY, 'cyclical', 'darkmatter.js'))) {
  const lib = path.join(__dirname, 'omega-opening-today-lib');
  fs.rmSync(lib, { recursive: true, force: true });
  fs.cpSync(path.join(__dirname, '..', 'app', 'lib'), lib, { recursive: true });
  fs.copyFileSync(path.join(__dirname, 'fixtures', 'darkmatter-today-8300559c.ts'), path.join(lib, 'backdrops', 'cyclical', 'darkmatter.ts'));
  // (A name `sim.ts` asks this file for since 2026-12-22, for the far galaxies bent round the web: there are none before the first suns.)
  fs.appendFileSync(path.join(lib, 'backdrops', 'cyclical', 'darkmatter.ts'), '\nexport const behindLight = (): number => 0;\n');
  const r = spawnSync(process.execPath, [TSC, path.join(lib, 'backdrops/cyclical/sim.ts'), path.join(lib, 'backdrops/cyclical/def.ts'), '--outDir', TODAY, '--rootDir', lib, '--module', 'commonjs', '--target', 'es2020', '--moduleResolution', 'node', '--skipLibCheck', '--esModuleInterop'], { encoding: 'utf8' });
  fs.rmSync(lib, { recursive: true, force: true });
  assert.ok(fs.existsSync(path.join(TODAY, 'backdrops', 'cyclical', 'darkmatter.js')), `today's compile made nothing: ${(r.stdout || '') + (r.stderr || '')}`.slice(0, 600));
}

// 8 and 9. In the picture (the real engine, 640 by 360, 60 frames a second over the flight and a little past): later stages on today's
// clock, no brightness jump, the floor really flashing, the lit reach.
{
  const css = fs.readFileSync(path.join(__dirname, '..', 'app', 'theme', 'tokens.css'), 'utf8');
  const palette = {};
  for (const m of css.matchAll(/--dye-([a-z-]+):\s*(#[0-9a-fA-F]{6})/g)) palette[m[1]] = E.pixelFromHex(m[2]);
  const [w, h] = [640, 360];
  const values = { minutes: 60, detail: 'high', cell: 3, parallel: 'off', spread: 'spread', pbh: 'middle', pointer: 'ignore' };
  const make = (dir) => {
    const SS = require(path.join(dir, 'cyclical/sim.js'));
    const CC = require(path.join(dir, 'cyclical/cycle.js'));
    const DD = require(path.join(dir, 'cyclical/darkmatter.js'));
    SS.AUTO.on = false;
    DD.OPENING.late = Infinity;
    let seed = 12345;
    const random = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
    const env = { w, h, pointer: null, solids: [], random, ground: palette.nigrosine, still: false };
    const pixels = new Uint32Array(w * h);
    const state = SS.cyclicalEngine.init(env, values);
    let now = 0;
    SS.CYCLICAL_CLOCK.now = () => now;
    return {
      pixels,
      draw(g, ms = 0) {
        now = CC.CYCLE_EPOCH + (158 + g) * HOUR + ms;
        SS.cyclicalEngine.step(state, values, env);
        pixels.fill(0);
        SS.cyclicalEngine.render(state, values, pixels, palette, env);
      },
    };
  };
  const mine = make(OUT);
  const theirs = make(path.join(TODAY, 'backdrops'));
  const lumaOf = (px) => { let t = 0; for (let i = 0; i < px.length; i += 1) t += 54 * (px[i] & 255) + 183 * ((px[i] >>> 8) & 255) + 19 * ((px[i] >>> 16) & 255); return t / px.length / 256; };

  // 8. After the flight, every frame is today's, to the pixel (the infant minute, the pour, the thinning): but for its momentum (`COAST`, 2026-12-23,
  // Luke: "they should carry a little more momentum"), left out here and held by check-omega-opening-inside.cjs; all else here has it.
  {
    const coasts = D.COAST.on;
    D.COAST.on = false;
    const stops = [];
    for (let i = 1; i <= 12; i += 1) stops.push(FLIGHT + (D.OPENING.pour - FLIGHT) * (i / 12));
    for (let i = 1; i <= 24; i += 1) stops.push(D.OPENING.pour + (D.OPENING.gone - D.OPENING.pour) * (i / 24));
    let same = 0;
    // (With the hot soup its colours do not thin: from 3:00 of the hour they turn into it, Temp/SOUP-2's to hold.)
    const { SOUP } = require(path.join(OUT, 'cyclical/soup.js'));
    for (const g of stops) {
      if (SOUP.on && g > SOUP.from - 1e-6) continue;
      mine.draw(g);
      theirs.draw(g);
      let diff = 0;
      for (let i = 0; i < mine.pixels.length; i += 1) if (mine.pixels[i] !== theirs.pixels[i]) diff += 1;
      assert.equal(diff, 0, `after the flight, at ${(g / D.OPENING.gone).toFixed(3)} of the opening, ${diff} cells differ from today's`);
      same += 1;
    }
    D.COAST.on = coasts;
    console.log(`8. the stages after the flight are today's, to the pixel, their momentum left out: ${same} frames identical`);
  }

  // 9. No frame-to-frame jump of brightness, over every frame of the flight at 60 a second and the first after it.
  {
    const LIMIT = 1.5; // of 255: the mean luma of the whole picture, one frame to the next (the floor's own 8-bit step is up to 1.0; a pop of matter or light is 2.7 and more)
    let last = null;
    let worst = 0;
    let at = 0;
    let first = null;
    let end = null;
    // Before the faint matter comes in (0.6 of the flight): the lit cells (not the floor) grow a little a frame, never in a burst (the areas light each as its knot arrives).
    let litLast = -1;
    let litWorst = 0;
    const LITSTEP = 250;
    for (let i = 0; i <= FRAMES + 3; i += 1) {
      mine.draw(0.0001 * FLIGHT + (i / FRAMES) * FLIGHT * 0.9999);
      const l = lumaOf(mine.pixels);
      if (i / FRAMES <= 0.58) {
        const seen = new Map();
        for (let q = 0; q < mine.pixels.length; q += 97) seen.set(mine.pixels[q], (seen.get(mine.pixels[q]) || 0) + 1);
        let best = 0;
        let fl = mine.pixels[0];
        for (const [p, n] of seen) if (n > best) { best = n; fl = p; }
        let lit = 0;
        for (let q = 0; q < mine.pixels.length; q += 1) if (mine.pixels[q] !== fl) lit += 1;
        if (litLast >= 0) litWorst = Math.max(litWorst, lit - litLast);
        litLast = lit;
      }
      if (i === 0) first = l;
      end = l;
      if (last !== null && Math.abs(l - last) > worst) { worst = Math.abs(l - last); at = i; }
      last = l;
    }
    assert.ok(worst <= LIMIT, `the picture's brightness jumped by ${worst.toFixed(3)} at frame ${at} of ${FRAMES} (limit ${LIMIT})`);
    assert.ok(litWorst <= LITSTEP, `lit cells grew by ${litWorst} in one frame (limit ${LITSTEP}): a burst of light, not each area as its knot arrives`);
    console.log(`9b. lit cells grow by at most ${litWorst} a frame while the knots arrive (limit ${LITSTEP})`);
    console.log(`9. no brightness jump: worst frame step ${worst.toFixed(3)} (limit ${LIMIT}) over ${FRAMES + 4} frames; mean luma ${first.toFixed(1)} to ${end.toFixed(1)}`);
  }

  // 10. The picture of the flight: the floor flashes pale and cools, and the farthest lit cell does not come in.
  {
    const luma = (p) => 54 * (p & 255) + 183 * ((p >>> 8) & 255) + 19 * ((p >>> 16) & 255);
    const floorOf = () => {
      const seen = new Map();
      for (let i = 0; i < mine.pixels.length; i += 97) seen.set(mine.pixels[i], (seen.get(mine.pixels[i]) || 0) + 1);
      let best = 0;
      let floor = mine.pixels[0];
      for (const [p, n] of seen) if (n > best) { best = n; floor = p; }
      return floor;
    };
    const [mx, my] = [w / 2, h / 2];
    const DISC = h / 2 - 8;
    const reachOf = (floor) => {
      let far = 0;
      for (let y = 0; y < h; y += 1) for (let x = 0; x < w; x += 1) {
        if (mine.pixels[y * w + x] === floor) continue;
        const d = Math.hypot(x + 0.5 - mx, y + 0.5 - my);
        if (d <= DISC) far = Math.max(far, d);
      }
      return far;
    };
    const SAMPLES = 80;
    mine.draw(0.0001 * FLIGHT);
    let last = -1;
    let early = 0;
    const floors = [];
    for (let i = 1; i < SAMPLES; i += 1) {
      mine.draw((i / SAMPLES) * FLIGHT);
      const floor = floorOf();
      floors.push(luma(floor));
      // The faint matter comes in speck by speck from 0.6 of the flight: before it, the lit reach is the knots'.
      if (i / SAMPLES <= 0.58) {
        const r = reachOf(floor);
        // Not once a knot is at the disc's edge: there it leaves the disc, and the lit cells inside it with it.
        assert.ok(last > DISC - 14 || r >= last - 3, `the farthest lit cell came in: ${last.toFixed(1)} to ${r.toFixed(1)} at ${(i / SAMPLES).toFixed(3)} of the flight`);
        last = Math.max(last, r);
        if (i === Math.round(SAMPLES / 10)) early = r;
      }
    }
    assert.ok(early > 10, `a tenth into the flight a knot has left the point (${early.toFixed(1)} cells)`);
    for (let i = 1; i < floors.length; i += 1) assert.ok(floors[i] <= floors[i - 1], `the floor brightened at sample ${i}`);
    assert.ok(floors[0] > floors[floors.length - 1], 'the drawn floor is paler at the burst than as the flight ends (the flash is in the picture)');
    console.log(`10. in the picture: reach ${last.toFixed(0)} cells, ${early.toFixed(0)} at a tenth; floor luma ${floors[0]} to ${floors[floors.length - 1]}`);
  }
}
console.log('check-omega-opening-motion: all held');
