// CROWD's hook-up (OMEGA-STRUCTURE CROWD.md, C8) and the heart's pull (part 9), in a whole OMEGA galaxy visit: the engine
// itself stepped and drawn, with no browser. What each system in view is full of, what wakes it, what a crash leaves, that
// it keeps what was done to it, and that CROWD at 0 is the galaxy as it was. Plants: Temp/cyclical/mutate-crowd-hookup.cjs.
process.env.NEXT_PUBLIC_OMEGA_HOME = 'on'; // HOME is switched off on the site (home-switch.ts): held here as it is with the switch on
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const { loadTs } = require('./cyclical/ts-load.cjs');

const ROOT = path.join(__dirname, '..', 'app', 'lib', 'backdrops');
const load = (file) => loadTs(path.join(ROOT, file));
const O = load('cyclical/dive.ts');
const S = load('cyclical/sim.ts');
const C = load('cyclical/cycle.ts');
const K = load('knobs.ts');
const ST = load('starfieldplus/sim.ts');
const PW = load('starfieldplus/powers.ts');
const HOOK = load('cyclical/crowd/hookup.ts');
// (The comets' tails are dots of their own, held by check-omega-comet-tails.cjs: here each grain is one dot.)
load('cyclical/crowd/tail.ts').COMET_TAILS.on = false;
const HEARTS = load('cyclical/hearts.ts');
const AP = load('cyclical/aim-path.ts');
const LC = load('cyclical/live-cap.ts');
const { CYCLICAL_DEF } = load('cyclical/def.ts');
const { HOME_SEED } = load('cyclical/galaxies.ts');
const E = load('engine.ts');
const RW = load('cyclical/sandbox-rewind.ts');
const RD = load('cyclical/readout.ts');

const engine = O.omegaEngine;
S.AUTO.on = false;
const HOUR = 60 * 60_000;
S.CYCLICAL_CLOCK.now = () => C.CYCLE_EPOCH + 24 * HOUR + Math.round(0.3 * HOUR);
// No frame here is ever late: the rooms hold still, whatever else this machine is doing.
S.CYCLICAL_CLOCK.perf = () => 0;
// The detail savers' clock (CARE's holes and the governor read how long a frame took) pinned, so a picture is the same on every
// run and on any machine: with the star gulf on (G1) a frame is slow enough that they would step down by its timing.
load('starfieldplus/grand.ts').CARE.now = () => 0;

let claims = 0;
const ok = (yes, words) => {
  claims += 1;
  assert.ok(yes, words);
};

const W = 455;
const H = 256;
const palette = new Proxy({}, { get: (_, name) => E.pixelFromHex(`#${(([...String(name)].reduce((a, c) => a * 31 + c.charCodeAt(0), 7) >>> 0) & 0xffffff | 0x404040).toString(16).padStart(6, '0')}`) });
const values = (more = {}) => K.parseValues(CYCLICAL_DEF, { twinkle: 0, ...more });

/**
 * A visit to the HOME galaxy, at the system with the most planets near its middle (or `k`), settled in: flown to its end, then
 * `SETTLE` frames (a flight takes as long as the way is since 30a3593c, 4 s and up to 9; the 420 fixed frames this had were a
 * 3.8 s flight and 192 frames in, and read the crowd mid-flight once HOME's system was an 8.5 s flight away). `frames`: that many
 * frames from the start instead, arrived or not.
 */
const SETTLE = 200;
function visit(v, { still = false, frames = null, cosmos = null } = {}) {
  const env = { w: W, h: H, pointer: { x: W >> 1, y: H >> 1, down: false }, solids: [], random: Math.random, ground: 0, still };
  const state = engine.init(env, v);
  engine.step(state, v, env);
  state.galaxy = O.galaxyOf(cosmos ?? HOME_SEED, env);
  state.rung = 'galaxy';
  state.rewind = RW.newRewind();
  const galaxy = state.galaxy;
  let k = -1;
  for (let j = 0; j < galaxy.systems.length; j += 1) {
    const s = galaxy.systems[j];
    if (s.planets.length < 5) continue;
    if (k < 0 || Math.hypot(s.x, s.y, s.z) < Math.hypot(galaxy.systems[k].x, galaxy.systems[k].y, galaxy.systems[k].z)) k = j;
  }
  ST.goTo(galaxy, k, O.galaxyValues(state, v));
  const pixels = new Uint32Array(W * H);
  const it = {
    state,
    galaxy,
    env,
    k,
    v,
    system: galaxy.systems[k],
    pixels,
    crowd: HOOK.CROWD_OF.get(galaxy),
    step(n = 1) {
      for (let i = 0; i < n; i += 1) engine.step(state, v, env);
    },
    draw() {
      pixels.fill(0);
      engine.render(state, v, pixels, palette, env);
      return pixels;
    },
    home() {
      return it.crowd.light.homes.get(k);
    },
    throwSun(speed = 0.5, at = 1.6) {
      const s = it.system;
      return PW.addFree(galaxy.sb, PW.SUN, { x: s.x - s.reach * at, y: s.y, z: s.z + s.reach * 0.4 }, { x: s.reach * speed, y: 0, z: 0 }, 1.2, 0.8, 0.8, 0.4);
    },
  };
  if (frames !== null) it.step(frames);
  else {
    for (let n = 0; n < 900 && galaxy.visit !== null && galaxy.visit.arrive < 1; n += 1) it.step();
    it.step(SETTLE);
  }
  return it;
}
const differing = (a, b) => {
  let n = 0;
  for (let i = 0; i < a.length; i += 1) if (a[i] !== b[i]) n += 1;
  return n;
};
/**
 * How many cells the crowd itself changes: the picture with it, without it, and with it again. The sky is made afresh every few
 * pictures drawn, not by the clock (the same moment drawn twice can differ by 20,000 cells, the crowd or no crowd), so a count is
 * taken only where the two pictures WITH it are the same, dot for dot: nothing but the crowd came and went between them.
 */
function crowdCells(it, tag) {
  const { near } = it.crowd;
  for (let n = 0; n < 12; n += 1) {
    const full = it.draw().slice();
    it.crowd.near = new Map();
    const bare = it.draw().slice();
    it.crowd.near = near;
    if (differing(full, it.draw()) === 0) return differing(full, bare);
  }
  throw new assert.AssertionError({ message: `${tag}: one moment drawn over never comes out the same, so the crowd's cells cannot be told` });
}

// 1. An untouched visit: full, and moving; nothing awake. What is out of sight has no crowd.
{
  const it = visit(values());
  ok(it.state.rung === 'galaxy', 'a visit');
  ok(it.galaxy.visit !== null && it.galaxy.visit.arrive >= 1, `1: flown to its end (${it.galaxy.visit?.seconds?.toFixed(1)} s)`);
  ok(it.crowd !== undefined, 'a galaxy has a crowd');
  ok(it.crowd.shown >= 600 && it.crowd.shown <= 1300, `1: an untouched visit shows between 600 and 1,300 dots (${it.crowd.shown})`);
  ok(it.crowd.light.count === 0, '1: nothing awake in a galaxy nobody has touched');
  ok(!it.galaxy.sb.touched, '1: and the crowd has not touched it');
  ok(it.crowd.near.size < 40 && it.crowd.near.size < it.galaxy.systems.length / 4, `1: only what is near enough to see has one (${it.crowd.near.size})`);
  const seen = it.crowd.near.get(it.k).seen;
  const before = seen.at.slice(0, seen.count * 3);
  const rows = seen.rows.slice(0, seen.count);
  it.step(30);
  let moved = 0;
  for (let j = 0; j < Math.min(seen.count, rows.length); j += 1) if (seen.rows[j] === rows[j] && Math.hypot(seen.at[j * 3] - before[j * 3], seen.at[j * 3 + 1] - before[j * 3 + 1], seen.at[j * 3 + 2] - before[j * 3 + 2]) > 1e-4) moved += 1;
  ok(moved > seen.count * 0.8, `1: they go round (${moved} of ${seen.count} in half a second)`);
  // The picture: CROWD on and off are the same picture but for dots of it.
  it.draw();
  ok(it.galaxy.dots !== null && it.galaxy.dots.count === it.crowd.shown, `1: the galaxy is handed each of them once (${it.galaxy.dots?.count})`);
  const dots = crowdCells(it, '1');
  ok(dots > 250 && dots <= it.crowd.shown, `1: they are drawn, at most one cell each (${dots} cells of ${it.crowd.shown} dots)`);
  // Down in a planet's air there are none.
  const { visit: there } = it.galaxy;
  ok(there !== null && there.system === it.k, '1: the visit is that system\'s');
  // The knob.
  const half = visit(values({ crowd: 20 }));
  ok(half.crowd.shown > 100 && half.crowd.shown < it.crowd.shown * 0.8, `1: CROWD at 20 shows fewer (${half.crowd.shown})`);
  const most = visit(values({ crowd: 100 }));
  ok(most.crowd.shown > it.crowd.shown, `1: at 100 more (${most.crowd.shown})`);
}

// 2. CROWD at 0: the galaxy as it is with no crowd at all, dot for dot, also with things thrown about in it.
{
  const pictures = (bare) => {
    let seed = 9;
    const was = Math.random;
    Math.random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
    const it = visit(values({ crowd: 0 }), { frames: 30 });
    if (bare) {
      HOOK.CROWD_OF.delete(it.galaxy);
      it.galaxy.sb.crash = null;
    }
    it.throwSun();
    const out = [];
    for (let n = 0; n < 4; n += 1) {
      it.step(25);
      out.push(...it.draw());
    }
    Math.random = was;
    return out;
  };
  ok(differing(pictures(false), pictures(true)) === 0, '2: CROWD at 0 is the galaxy with no crowd, dot for dot');
}

// 3. A sun thrown through: GRAINS go up, then 0 again within ten seconds of its leaving; the belt has changed; it is kept
// when you leave and come back; CLEAR puts it back.
{
  const it = visit(values({ holes: 0 }));
  const made = it.home();
  const path0 = made.grains.a.slice(0, made.grains.count);
  const sun = it.throwSun();
  let most = 0;
  // (TRUE BODIES, SECTION 24: an awake grain is drawn through the same law as a sleeping one, so it is not drawn somewhere else the frame it wakes or falls asleep: each awake grain's dot is, in the
  // next picture, near where some dot of the last was, as far as it is from its sun.)
  let prevDots = null;
  let jump = 0;
  let awakeSeen = 0;
  for (let n = 0; n < 60 * 12 && sun.alive; n += 1) {
    it.step();
    HOOK.crowdDots(it.crowd, it.galaxy, O.galaxyValues(it.state, it.v));
    const dots = it.galaxy.dots;
    if (dots !== null && dots !== undefined) {
      const cur = [];
      for (let d = 0; d < dots.count; d += 1) cur.push([dots.x[d], dots.y[d], dots.z[d]]);
      const awake = Math.min(it.crowd.light.count, cur.length);
      if (prevDots !== null && prevDots.length > 0) {
        const [sx, sy, sz] = [it.system.x + it.galaxy.sb.off[it.k * 3], it.system.y + it.galaxy.sb.off[it.k * 3 + 1], it.system.z + it.galaxy.sb.off[it.k * 3 + 2]];
        for (let a = cur.length - awake; a < cur.length; a += 1) {
          let nearest = Infinity;
          for (const p of prevDots) nearest = Math.min(nearest, Math.hypot(cur[a][0] - p[0], cur[a][1] - p[1], cur[a][2] - p[2]));
          const away = Math.max(0.5, Math.hypot(cur[a][0] - sx, cur[a][1] - sy, cur[a][2] - sz));
          jump = Math.max(jump, nearest / away);
          awakeSeen += 1;
        }
      }
      prevDots = cur;
    }
    most = Math.max(most, it.crowd.light.count);
    if (Math.hypot(sun.x - it.system.x, sun.y - it.system.y, sun.z - it.system.z) > it.system.reach * 4) break;
  }
  ok(most > 20, `3: a sun thrown through a system wakes its crowd (${most})`);
  ok(awakeSeen > 100 && jump < 0.3, `3: an awake grain is drawn where the last picture had it, through the same law as a sleeping one (the biggest jump ${jump.toFixed(3)} of its distance from the sun, ${awakeSeen} looks)`);
  const grains = engine.meters(it.state, it.v, it.env).find((r) => r.id === 'galaxy-grains');
  ok(grains !== undefined && grains.value === it.crowd.light.count, '3: the reading is the grains awake');
  const says = (bodies, grains) => RD.galaxyLines([{ id: 'galaxy-live', value: bodies }, { id: 'galaxy-grains', value: grains }]).live;
  ok(says(37, 1240) === '[ LIVE ] 37 BODIES · 1,240 GRAINS' && says(1, 1) === '[ LIVE ] 1 BODY · 1 GRAIN' && says(2, 0) === '[ LIVE ] 2 BODIES' && says(0, 5) === '[ LIVE ] 5 GRAINS' && says(0, 0) === null, '3: the label says both, or the one there is');
  // It leaves altogether.
  it.galaxy.sb.free.length = 0;
  it.step(600);
  const mine = () => [...it.crowd.light.key.subarray(0, it.crowd.light.count)].filter((key) => key === it.k).length;
  ok(mine() <= Math.max(3, most * 0.15), `3: ten seconds after, they are asleep again (${mine()} of ${most})`);
  it.step(900);
  ok(mine() <= most * 0.05, `3: and soon all of them (${mine()})`);
  const home = it.home();
  let changed = 0;
  for (let i = 0; i < path0.length; i += 1) if (home.rank[i] === 2 || Math.abs(home.grains.a[i] - path0[i]) > 1e-6) changed += 1;
  ok(changed > 15, `3: the belt's shape has changed (${changed} of ${path0.length})`);
  // Away and back.
  const kept = home.grains.a.slice(0, home.grains.count);
  const other = it.galaxy.systems.findIndex((s, j) => j !== it.k && Math.hypot(s.x - it.system.x, s.y - it.system.y, s.z - it.system.z) > 700);
  ST.goTo(it.galaxy, other, O.galaxyValues(it.state, it.v));
  it.step(900);
  ok(!it.crowd.near.has(it.k), '3: out of sight, its crowd is put down');
  ST.goTo(it.galaxy, it.k, O.galaxyValues(it.state, it.v));
  it.step(700);
  ok(it.crowd.near.has(it.k) && it.home() === home, '3: come back, it is the one that was changed');
  ok(kept.every((a, i) => home.rank[i] === 2 || Math.abs(home.grains.a[i] - a) < 1e-9), '3: as it was left');
  engine.action(it.state, 'clear', it.v, it.env);
  it.step(5);
  const back = it.home();
  ok(back !== home && path0.every((a, i) => back.grains.a[i] === a), '3: CLEAR puts the crowd back as it was made');
}

// 4. A sun that grows: its crowd's paths are fitted again, from where each grain is.
{
  const it = visit(values());
  it.galaxy.sb.touched = true;
  it.step(2);
  const home = it.home();
  const m = home.m;
  const n0 = home.grains.n[0];
  it.galaxy.sb.grown[it.k] += 1;
  it.step(2);
  ok(home.m > m * 1.5 && home.fitted === home.m, `4: the sun's crowd knows it has grown (${m.toFixed(2)} to ${home.m.toFixed(2)})`);
  ok(it.home().grains.n[0] !== n0, '4: and goes round it accordingly');
  // Pushed, its crowd goes with it.
  it.galaxy.sb.off[it.k * 3] += 7;
  it.step(1);
  ok(Math.abs(it.home().x - (it.system.x + it.galaxy.sb.off[it.k * 3])) < 1e-9, '4: a system pushed takes its crowd along');
}

// 5. The grains move in the galaxy's own substeps: on screen only, and off the rails' clock they keep their orbits.
{
  const it = visit(values());
  it.galaxy.sb.touched = true;
  it.step(1);
  const frame0 = it.crowd.light.frame;
  const { seen } = it.crowd.near.get(it.k);
  const body = PW.addFree(it.galaxy.sb, PW.PLANET, { x: seen.at[30] + 0.05, y: seen.at[31], z: seen.at[32] }, { x: 0, y: 0, z: 0 }, 0.06, 0.02, 0.5, 0);
  it.step(3);
  ok(it.crowd.light.count > 0 || it.crowd.shown === 0, '5: a planet among them wakes some');
  ok(it.crowd.light.frame !== frame0 || it.crowd.light.count > 0, '5: they are stepped');
  const { owners, pullers } = it.crowd;
  const bodyAt = owners.indexOf(body);
  ok(bodyAt >= 0 && pullers.x[bodyAt] === body.x && pullers.z[bodyAt] === body.z, '5: what pulls them pulls from where it is after the step');
  body.alive = false;
  it.galaxy.sb.free.length = 0;
  // Out of view: nothing of it is stepped, though what stirred it is still there.
  const stirs = it.throwSun(0.02, 0.5);
  it.step(60);
  ok([...it.crowd.light.key.subarray(0, it.crowd.light.count)].filter((key) => key === it.k).length > 20, '5: a sun in among them stirs them');
  const other = it.galaxy.systems.findIndex((s, j) => j !== it.k && Math.hypot(s.x - it.system.x, s.y - it.system.y, s.z - it.system.z) > 700);
  ST.goTo(it.galaxy, other, O.galaxyValues(it.state, it.v));
  for (let n = 0; n < 900 && it.crowd.near.has(it.k); n += 1) it.step();
  ok(!it.crowd.near.has(it.k) && stirs.alive, '5: it goes off the screen');
  ok(![...it.crowd.light.key.subarray(0, it.crowd.light.count)].includes(it.k), '5: off the screen, no grain of it is awake');
}

// 6. The grains eat into what eats them: mass is kept.
{
  const it = visit(values());
  const hole = PW.addFree(it.galaxy.sb, PW.SUN, { x: it.system.x + it.system.reach * 0.55, y: it.system.y, z: it.system.z }, { x: 0, y: 0, z: 0 }, 3, 2.2, 0.8, 0.4);
  const m0 = hole.m;
  it.step(400);
  ok(it.crowd.light.eaten > 0, '6: some of the grains it wakes are eaten');
  ok(hole.m > m0 || it.galaxy.sb.grown[it.k] > 0, '6: and what ate them is that much heavier');
}

// 7. A fast crash leaves 12 bodies and about 120 grains; mass and momentum kept. A slow one is as it was; a lump struck
// again only sparks; none for which there is no room; none with CROWD at 0.
{
  const crash = (v, { speed = 30, m = 0.06, full = 0 } = {}) => {
    const it = visit(v);
    const s = it.system;
    const at = { x: s.x + s.reach * 0.3, y: s.y + s.reach * 0.5, z: s.z };
    const mine = [];
    for (let n = 0; n < full; n += 1) mine.push(PW.addFree(it.galaxy.sb, PW.PLANET, { x: at.x + 300 + n * 3, y: at.y + 300, z: at.z }, { x: 0, y: 0, z: 0 }, 0.001, 0.05, 0.5, 0));
    const a = PW.addFree(it.galaxy.sb, PW.PLANET, at, { x: 0, y: 0, z: 0 }, m, 0.4, 0.5, 0);
    const b = PW.addFree(it.galaxy.sb, PW.PLANET, { x: at.x + 0.9, y: at.y, z: at.z }, { x: -speed, y: 0, z: 0 }, m * 0.9, 0.35, 0.2, 0);
    const before = it.galaxy.sb.free.filter((f) => f.alive).length;
    it.step(6);
    return { it, a, b, before, mine, alive: it.galaxy.sb.free.filter((f) => f.alive) };
  };
  const fast = crash(values());
  ok(!fast.b.alive, '7: the lighter is gone');
  ok(fast.alive.length === fast.before - 1 + 12, `7: twelve lumps are left (${fast.alive.length} bodies)`);
  let thrown = 0;
  for (const home of fast.it.crowd.light.homes.values()) for (let i = 0; i < home.grains.count; i += 1) if (home.grains.kind[i] === 4) thrown += 1;
  ok(thrown === 120, `7: and 120 grains are thrown (${thrown})`);
  ok(fast.it.crowd.light.count >= 70 && fast.it.crowd.light.count <= 180, `7: most of which fly on (the lumps and what they left sweep up the nearest: ${fast.it.crowd.light.count} awake)`);
  const { light } = fast.it.crowd;
  let wreck = 0;
  for (let i = 0; i < light.count; i += 1) {
    const home = light.homes.get(light.key[i]);
    if (home.grains.kind[light.row[i]] === 4) wreck += home.grains.mass[light.row[i]];
  }
  const all = fast.alive.reduce((sum, f) => sum + f.m, 0) + wreck;
  ok(Math.abs(all - 0.06 * 1.9) < 2e-3, `7: no mass made or lost (${all.toFixed(5)} of ${(0.06 * 1.9).toFixed(5)})`);
  const slow = crash(values(), { speed: 5 });
  ok(slow.alive.length === slow.before - 1 && slow.alive.length < 4, `7: a slow crash merges (${slow.alive.length})`);
  const lump = crash(values(), { m: 0.01 });
  ok(lump.alive.length <= lump.before - 1, `7: a lump struck again leaves no more lumps (${lump.alive.length})`);
  const off = crash(values({ crowd: 0 }));
  ok(off.alive.length === off.before - 1, `7: with CROWD at 0 a crash is as it was (${off.alive.length})`);
  const full = crash(values(), { full: 95 });
  ok(full.it.galaxy.sb.free.length <= 100 && full.mine.every((f) => full.it.galaxy.sb.free.includes(f)), `7: where there is no room for lumps, nothing you made is thrown out for them (${full.alive.length} of ${full.before})`);
}

// 8. The rewind: the crowd goes back with the bodies.
{
  const it = visit(values());
  it.throwSun();
  it.step(60 * 6);
  const { light } = it.crowd;
  const awake = light.count;
  ok(awake > 20, `8: some awake (${awake})`);
  const mass = () => [...light.homes.values()].reduce((sum, home) => sum + home.grains.mass.subarray(0, home.grains.count).reduce((a, m, i) => (home.rank[i] === 2 ? a : a + m), 0), 0);
  const heavy = mass();
  const { copies } = it.crowd.ring;
  const was = copies[Math.max(0, copies.length - 6)].count;
  ok(was !== awake, '8: not as many were, five seconds before');
  engine.action(it.state, 'rewind', it.v, it.env);
  ok(light.count === was, `8: the rewind puts back those awake then (${light.count} of ${was}, ${awake} awake now)`);
  // A system come into view since the copy is let go, and made again.
  it.step(60 * 30);
  const late = it.galaxy.systems.findIndex((s, j) => j !== it.k && s.planets.length > 2 && Math.hypot(s.x - it.system.x, s.y - it.system.y, s.z - it.system.z) > 700);
  ST.goTo(it.galaxy, late, O.galaxyValues(it.state, it.v));
  for (let n = 0; n < 900 && !it.crowd.near.has(late); n += 1) it.step();
  ok(it.crowd.near.has(late), '8: another system comes into view');
  it.step(20);
  engine.action(it.state, 'rewind', it.v, it.env);
  ok(!it.crowd.near.has(late) || it.crowd.near.get(late).seen.home === it.crowd.light.homes.get(late), '8: one come into view since is made again');
  ST.goTo(it.galaxy, it.k, O.galaxyValues(it.state, it.v));
  it.step(60 * 10);
  ok(it.crowd.ring.copies.length > 0 && Number.isFinite(mass()) && mass() >= heavy * 0.5, '8: a crowd after a rewind');
  const back = it.crowd.light.count;
  it.step(1);
  ok(it.crowd.near.get(it.k) === undefined || it.crowd.near.get(it.k).seen.home === it.home(), '8: what is drawn is the crowd put back');
  ok(Math.abs(it.crowd.light.count - back) < 70, '8: and it goes on from there');
}

// 9. Motion off: one still, complete picture.
{
  const it = visit(values(), { still: true });
  it.crowd.near.clear();
  it.crowd.light.homes.clear();
  it.draw();
  const first = it.draw().slice();
  ok(it.crowd.shown >= 600, `9: with motion off the still has the whole crowd (${it.crowd.shown})`);
  ok(it.crowd.near.size < 40, `9: and only of what is near enough to see (${it.crowd.near.size})`);
  const again = it.draw().slice();
  ok(differing(first, again) === 0, '9: and it is still');
}

// 10. The two dials: the crowd's is not the bodies'. Frames that run over bring the crowd down, not HEAVY's room.
{
  const it = visit(values());
  ok(it.state.cap.room === 100 && it.state.cap.dots >= 900, '10: the bodies\' room is push 6\'s, the crowd\'s its own');
  const shown = it.crowd.shown;
  // Late frames: 40 ms each.
  let at = 0;
  S.CYCLICAL_CLOCK.perf = () => (at += 20);
  for (let n = 0; n < 200; n += 1) {
    it.step();
    it.draw();
  }
  S.CYCLICAL_CLOCK.perf = () => 0;
  ok(it.state.cap.dots < 900, `10: frames that run over bring the crowd's room down (${it.state.cap.dots})`);
  ok(it.state.cap.room === 100, `10: and never the bodies' (${it.state.cap.room})`);
  it.step(60);
  ok(it.crowd.shown < shown && it.crowd.shown <= it.state.cap.dots, `10: so fewer show (${it.crowd.shown} of ${shown})`);
  const low = LC.makeLiveRooms({ bodies: { least: 100, most: 2000, step: 50 }, dots: { least: 150, most: 3000, step: 150, from: 900 } });
  const first = low(1, { bodies: 0, dots: 0, light: 0 });
  ok(first.dots === 900, '10: a crowd\'s room starts where it is told');
}

// 11. Part 9, THE HEART PULLS: near HOME's heart a body falls in, at BLACK HOLES 0 too (it is still drawn); and the aim's line ends at its rim.
{
  const it = visit(values({ crowd: 0 }), { frames: 20 });
  const heart = it.galaxy.holes.find((h) => h.giant === true);
  ok(heart !== undefined, '11: HOME has a heart');
  const hearts = HEARTS.heartsOf(it.galaxy);
  ok(hearts.length === 1 && hearts[0].r === heart.r && hearts[0].m > 10, `11: and it is what pulls (${hearts[0]?.m})`);
  const at = { x: heart.x + heart.r * 4, y: heart.y, z: heart.z };
  const body = PW.addFree(it.galaxy.sb, PW.PLANET, at, { x: 0, y: 0, z: 0 }, 0.06, 0.3, 0.5, 0);
  it.step(30);
  const d = Math.hypot(body.x - heart.x, body.y - heart.y, body.z - heart.z);
  ok(d < heart.r * 4 - 0.01, `11: a body near it falls toward it (${d.toFixed(2)} from ${(heart.r * 4).toFixed(2)})`);
  it.step(1800);
  ok(!body.alive, '11: and in');
  // The same with BLACK HOLES at 0: nothing unseen pulls.
  const none = visit(values({ crowd: 0, holes: 0 }), { frames: 20 });
  ok(HEARTS.heartsOf(none.galaxy).length === 1, '11: with BLACK HOLES at 0 it still pulls, as it is still drawn');
  // The aim's line ends at the rim.
  const gv = O.galaxyValues(it.state, it.v);
  const { sb } = it.galaxy;
  const held = PW.addFree(sb, PW.PLANET, { x: heart.x + heart.r * 5, y: heart.y, z: heart.z }, { x: 0, y: 0, z: 0 }, 0.06, 0.3, 0.5, 0);
  ok(HEARTS.heartsOf(it.galaxy)[0].r === heart.r, '11: the heart is kept up');
  // (TRUE BODIES, 2026-12-22: `vx` is the hand's, on the screen; in a visited system's ruler a far body moves that share of it (`handShare`), so the hand goes that much faster.)
  const share = ST.handShare(it.galaxy, held);
  sb.grab = { what: 'free', index: -1, body: held, depth: 100, vx: (-heart.r * 0.6) / share, vy: 0, vz: 0, lastX: 0, lastY: 0, moved: 100 };
  const aim = it.state.aimPath;
  const now = AP.AIM_CLOCK.now;
  AP.AIM_CLOCK.now = () => 0;
  let points = 0;
  for (let n = 0; n < 1200 && (n === 0 || aim.building); n += 1) points = AP.stepAimPath(aim, it.galaxy, gv);
  AP.AIM_CLOCK.now = now;
  const last = Math.hypot(aim.path[aim.points * 3 - 3] - heart.x, aim.path[aim.points * 3 - 2] - heart.y, aim.path[aim.points * 3 - 1] - heart.z);
  ok(aim.points > 2 && last < heart.r * 1.6, `11: the aim's line ends at the heart's rim (${last.toFixed(1)} of ${heart.r.toFixed(1)}, ${aim.points} points, ${points})`);
  ok(hearts[0].r === heart.r && it.galaxy.sb.flashes.length < 8, '11: and lights nothing');
  sb.grab = null;
}

// 11b. C8 (STARFIELD, 2026-12-12): the heart pulls as much as it is grown (the phase layer's `heart`): none before it is born.
{
  const full = visit(values({ crowd: 0 }), { frames: 20 });
  const m = HEARTS.heartsOf(full.galaxy)[0].m;
  // Through the dive: a galaxy whose phase says heart 0 keeps a heart that pulls nothing, and a body beside it stays put.
  const unborn = visit({ ...values({ crowd: 0 }), heart: 0 }, { frames: 20 });
  const kept = HEARTS.heartsOf(unborn.galaxy);
  ok(kept.length === 1 && kept[0].m === 0, `11b: heart 0, no pull (${kept[0]?.m})`);
  const hole = unborn.galaxy.holes.find((h) => h.giant === true);
  const body = PW.addFree(unborn.galaxy.sb, PW.PLANET, { x: hole.x + hole.r * 4, y: hole.y, z: hole.z }, { x: 0, y: 0, z: 0 }, 0.06, 0.3, 0.5, 0);
  unborn.step(30);
  const d = Math.hypot(body.x - hole.x, body.y - hole.y, body.z - hole.z);
  ok(Math.abs(d - hole.r * 4) < 0.01, `11b: and a body beside it does not fall (${d.toFixed(3)} of ${(hole.r * 4).toFixed(3)})`);
  const half = visit({ ...values({ crowd: 0 }), heart: 0.5 }, { frames: 20 });
  ok(Math.abs(HEARTS.heartsOf(half.galaxy)[0].m / m - 0.5) < 1e-9, `11b: heart 0.5, half the pull (${HEARTS.heartsOf(half.galaxy)[0].m} of ${m})`);
}

// 13. G1 THE STAR GULF (gear on: each system drawn at today's size, STARS times as far apart; physics stays in today's space,
// SCALE-STRETCH 17.3 in starfieldplus/stretch.ts). The crowd's dots move with their sun, and a system is measured where the
// frame draws it. (2026-12-18, STARFIELD's gear-on probe: 95 cells of 819 dots, every dot thrown STARS times out as a point of
// the galaxy; and a system left 700 away kept its crowd, measured in the galaxy's numbers against the frame's camera.)
{
  const GEAR = load('starfieldplus/stretch.ts');
  GEAR.gearStars(true);
  try {
    const it = visit(values());
    ok(it.galaxy.ruler.of === it.k && it.galaxy.ruler.g > 1, `13: with the gear on the visit is in its system's ruler (${JSON.stringify(it.galaxy.ruler)})`);
    it.draw();
    const dots = it.galaxy.dots;
    let named = 0;
    for (let i = 0; dots !== null && i < dots.count; i += 1) if (it.crowd.near.has(dots.system?.[i] ?? -1)) named += 1;
    ok(dots !== null && dots.count > 0 && named === dots.count, `13: every dot names its system (${named} of ${dots?.count})`);
    const drawn = crowdCells(it, '13');
    ok(drawn > 250 && drawn <= it.crowd.shown, `13: with the gear on they are drawn round their sun as with it off (${drawn} cells of ${it.crowd.shown} dots)`);
    const other = it.galaxy.systems.findIndex((s, j) => j !== it.k && Math.hypot(s.x - it.system.x, s.y - it.system.y, s.z - it.system.z) > 700);
    ST.goTo(it.galaxy, other, O.galaxyValues(it.state, it.v));
    it.step(900);
    ok(!it.crowd.near.has(it.k), '13: with the gear on, out of sight its crowd is put down');
  } finally {
    GEAR.gearStars(false);
  }
}

// 12. What it leans on is there.
{
  const src = fs.readFileSync(path.join(ROOT, 'cyclical/crowd/hookup.ts'), 'utf8');
  ok(!/Math\.random|Date\.now|performance\./.test(src), '12: no clock and no random number of its own');
}

console.log(`check-cyclical-crowd-hookup: OK (${claims} claims: an untouched visit 600 to 1,300 dots moving; CROWD 0 dot for dot as before; a sun thrown through wakes them, they settle, the belt is changed and kept, CLEAR puts it back; a sun that grows; mass eaten; 12 lumps and about 120 grains; the rewind; motion off; the two dials; the heart)`);
