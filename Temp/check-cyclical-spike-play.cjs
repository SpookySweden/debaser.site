/**
 * V4c THE SPIKE, played (app/lib/backdrops/cyclical/spike-play.ts and its lines in fated-live.ts, fated-hookup.ts,
 * crowd/hookup.ts; OMEGA-STRUCTURE SCALE-STRETCH.md section 22.4 and 22.5's proof 4):
 *   S1. the lumps are `shed`'s, to the bit (sizes and masses), and the crash keeps its mass to rounding;
 *   S2. a spike's rails are the same for two readers;
 *   S3. the world's moon count, through the whole span, is `spikeMoons` from the list: on a galaxy's aimed spike it rises to
 *       ten or more, falls back inside the span and ends 0 to 2 above where it began;
 *   S4. each end has its shape: a falling lump's rail closes to the surface, a thrown one's opens out, the ring one sinks to
 *       1.6 radii (and the ring is there from its end, exactly where one is left), a merging one closes on its partner; no
 *       other lump comes inside 1.6 radii, and no lump jumps from one picture to the next;
 *   S5. live, on a sandbox of this check's own: the spike's comet flies at the struck MOON and strikes at its moment; the
 *       grains go to the wreckage hook once; the lumps not kept fly clear as loose bodies; the moons then follow the list;
 *       a reader who never saw the comet has the same moons; the clock dragged back gives the moon back; a falling lump sparks;
 *   S6. held off (its comet pushed away): the moon is never struck, and stays unstruck after a reload with the same store;
 *   S7. the words: `N OF THEM WRECKAGE · M MIN LEFT`, N the lumps among the world's moons.
 * Plants (SPIKE_PLANT=name, or --plants): each must fail.
 * Run: node Temp/check-cyclical-spike-play.cjs [--plants]
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const ts = require('typescript');

const OUT = path.join(__dirname, '..', 'app', 'lib', 'backdrops');
const PLAY_TS = path.join(OUT, 'cyclical/spike-play.ts');
const LIVE_TS = path.join(OUT, 'cyclical/fated-live.ts');
const PLANTS = {
  'lumps-never-end': [PLAY_TS, "(rail.lump.how === 'stays' || rail.lump.end > u)", '(true || rail.lump.end > u)'],
  'rails-differ-between-readers': [PLAY_TS, 'theta: SPIKE_SPREAD * Math.sin(2.4 * i + 0.7)', 'theta: SPIKE_SPREAD * Math.random()'],
  'count-not-from-list': [PLAY_TS, 'const moons = planet.moons.filter((m) => m !== struck);', 'const moons = planet.moons.slice();'],
  'lumps-not-shed': [PLAY_TS, 'm: f?.m ?? 0,', 'm: 0,'],
  'wreckage-full-size': [PLAY_TS, '  return Math.min(fragment ?? most, most);', '  return fragment ?? moon.radius;'],
  'wreckage-all-alike': [PLAY_TS, '(0.85 + 0.15 * Math.sin(3.7 * i + 1.1))', '1'],
  'fall-never-closes': [PLAY_TS, "if (how === 'falls') a = mix(rail.a, worldRadius, w);", "if (how === 'falls') a = rail.a;"],
  'merge-jumps': [PLAY_TS, '      phase = mix(phase, p.phase, w);', '      phase = p.phase;'],
  'ring-never-left': [PLAY_TS, "  if (e.ringLeft === true && sp.rails.some((r) => r.lump.how === 'ring' && u >= r.lump.end)) planet.ring = true;", ''],
  'stopped-still-strikes': [LIVE_TS, "if (e.kind !== 'spike' || e.at > s || live.stopped.has(e.id)) continue;", "if (e.kind !== 'spike' || e.at > s) continue;"],
  'comet-not-flown': [LIVE_TS, "if ((e.kind !== 'comet' && e.kind !== 'spike') || live.flown", "if (e.kind !== 'comet' || live.flown"],
  'aimed-at-the-planet': [LIVE_TS, "const moon = e.kind === 'spike' ? planet.moons[e.moon] : undefined;", 'const moon = undefined;'],
  'no-grains': [LIVE_TS, '  opts.wreck?.(left);', '  void left;'],
  'no-spark': [LIVE_TS, '      flash(sky.sb, ground, planet.radius * 1.5 + 0.5, 0.5);', ''],
  'drag-back-keeps-lumps': [LIVE_TS, 'live.met, live.flown, live.struck, live.spikes]', 'live.met, live.flown, live.struck]'],
  'halo-count-not-from-list': [LIVE_TS, 'return spikeMoons(e, (live.moons.get(planet) ?? planet.moons).length, sp.u);', 'return (live.moons.get(planet) ?? planet.moons).length;'],
  'rails-not-one-function': [PLAY_TS, 'return { a: spikeRailA(planet, moon, i, most), n: moon.n,', 'return { a: moon.a, n: moon.n,'],
};
const plant = process.env.SPIKE_PLANT;

if (process.argv.includes('--plants')) {
  let bad = 0;
  for (const name of Object.keys(PLANTS)) {
    const run = spawnSync(process.execPath, [__filename], { env: { ...process.env, SPIKE_PLANT: name }, encoding: 'utf8' });
    const caught = run.status !== 0;
    console.log(`${caught ? 'caught' : 'MISSED'}: ${name}${caught ? ` (${(run.stderr.match(/AssertionError[^\n]*\n?[^\n]*/) || [''])[0].replace(/\s+/g, ' ').slice(0, 160)})` : ''}`);
    if (!caught) bad += 1;
  }
  process.exit(bad === 0 ? 0 : 1);
}

const cache = new Map();
function resolveTs(from, spec) {
  const base = path.resolve(path.dirname(from), spec);
  for (const f of [base + '.ts', path.join(base, 'index.ts'), base]) if (fs.existsSync(f) && fs.statSync(f).isFile()) return f;
  throw new Error(`cannot resolve ${spec} from ${from}`);
}
function loadTs(file) {
  if (cache.has(file)) return cache.get(file).exports;
  let code = fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
  if (plant !== undefined && PLANTS[plant][0] === file) {
    const [, from, to] = PLANTS[plant];
    assert.ok(code.includes(from), `plant text found: ${plant}`);
    code = code.replace(from, to);
  }
  const js = ts.transpileModule(code, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 } }).outputText;
  const mod = { exports: {} };
  cache.set(file, mod);
  const req = (spec) => (spec.startsWith('.') ? loadTs(resolveTs(file, spec)) : require(spec));
  new Function('module', 'exports', 'require', js)(mod, mod.exports, req);
  return mod.exports;
}
const P = loadTs(path.join(OUT, 'starfieldplus/powers.ts'));
const U = loadTs(path.join(OUT, 'starfieldplus/universe.ts'));
const F = loadTs(path.join(OUT, 'cyclical/fated.ts'));
const S = loadTs(PLAY_TS);
const L = loadTs(LIVE_TS);

let claims = 0;
const ok = (cond, what) => {
  assert.ok(cond, what);
  claims += 1;
};
const near = (a, b, e = 1e-9) => Math.abs(a - b) <= e * Math.max(1, Math.abs(a), Math.abs(b));
const COMET = { m: L.COMET.m, r: L.COMET.r, speed: L.STRIKE.fast };

// ---- The galaxies' own spikes, as V4a deals them (BRIEF on here only) ----
const BURNING = { ignite: -3, tau: 10, swallow: Infinity };
const briefWas = { ...F.BRIEF };
Object.assign(F.BRIEF, { pass: false, caught: false, spike: true });
const dealt = [];
for (let g = 0; g < 12; g += 1) {
  const systems = U.makeUniverse(1998 + g * 7).slice(0, 224);
  const events = F.fatedOf(777 + g, g % 5, 'spiral', systems, BURNING);
  const spikes = events.filter((e) => e.kind === 'spike');
  dealt.push({ systems, spikes });
}
Object.assign(F.BRIEF, briefWas);
ok(dealt.every((d) => d.spikes.length >= 1), `dealt: every galaxy has a spike (${dealt.map((d) => d.spikes.length).join(' ')})`);

/** A world's moons through a spike's span with no galaxy around it: the count, and every lump's place, picture by picture. */
function play(systems, e, steps = 1200, t0 = 0) {
  const planet = systems[e.system].planets[e.planet];
  const made = planet.moons;
  const struck = made[e.moon];
  const before = made.length;
  const sp = S.newSpikeLive(e, planet, struck, COMET, t0);
  const out = { before, counts: [], most: 0, last: 0, ring: false, jumps: 0, inside: 0, rails: sp.rails, sp, planet, struck };
  const prev = new Map();
  for (let j = 0; j <= steps; j += 1) {
    const u = -0.05 + (1.15 * j) / steps;
    planet.moons = made;
    planet.ring = false;
    const t = t0 + u * (e.minutes ?? 0) * 60;
    S.spikeWrite(planet, struck, e, sp, u, t);
    const count = planet.moons.length;
    out.counts.push([u, count, F.spikeMoons(e, before, u)]);
    if (u >= 0 && u < 1) out.most = Math.max(out.most, count);
    out.last = count;
    if (u >= 1) out.ring = planet.ring;
    // No jump: a lump's place from one picture to the next (100 pictures across the span: about 5 s each) moves less than a
    // rail's own width would in a whole turn, and every lump not falling or sinking stays outside 1.6 radii.
    sp.rails.forEach((rail, i) => {
      const moon = sp.moons[i];
      if (!planet.moons.includes(moon)) return prev.delete(i);
      const p = U.placeOnOrbit(moon, t, { x: 0, y: 0, z: 0 });
      const at = prev.get(i);
      // (Against where it would be by its own turning: only the rail's change counts.)
      if (at !== undefined) {
        const own = U.placeOnOrbit({ ...moon, a: at.a, m0: at.m0 }, t, { x: 0, y: 0, z: 0 });
        if (Math.hypot(p.x - own.x, p.y - own.y, p.z - own.z) > 0.25 * rail.a) [out.jumps, out.jump] = [out.jumps + 1, out.jump ?? `lump ${i} ${rail.lump.how} end ${rail.lump.end.toFixed(3)} at u ${u.toFixed(4)}: ${Math.hypot(p.x - own.x, p.y - own.y, p.z - own.z).toFixed(3)}`];
      }
      prev.set(i, { a: moon.a, m0: moon.m0 });
      const r = Math.hypot(p.x, p.y, p.z);
      const ending = rail.lump.how !== 'stays' && u > rail.lump.end - S.SPIKE_END_U;
      if (!ending && r < planet.radius * S.SPIKE_RING_AT) out.inside += 1;
    });
  }
  planet.moons = made;
  return out;
}

// S1: the lumps are shed's.
{
  const { systems, spikes } = dealt[0];
  const e = spikes[0];
  const moon = systems[e.system].planets[e.planet].moons[e.moon];
  const left = S.spikeShed(e, moon, COMET);
  const rails = S.spikeRails(e, systems[e.system].planets[e.planet], moon, COMET);
  ok(left.fast && left.fragments.length === 12, `S1: the strike is a fast crash with shed's twelve lumps (${left.fast}, ${left.fragments.length})`);
  ok(rails.every((r, i) => r.radius === S.spikePieceR(moon, left.fragments[i].r, i) && r.m === left.fragments[i].m), 'S1: each lump on a rail is shed\'s fragment, its mass to the bit, its size spikePieceR\'s');
  const total = left.remnant.m + left.fragments.reduce((s, f) => s + f.m, 0);
  ok(near(total, S.SPIKE_MOON_M + COMET.m, 1e-12), `S1: the crash keeps its mass to rounding (${total} against ${S.SPIKE_MOON_M + COMET.m})`);
  ok(S.SPIKE_MOON_M < COMET.m && left.remnant.m >= COMET.m * (1 - 1e-12) && total - left.remnant.m <= S.SPIKE_MOON_M * (1 + 1e-12), 'S1: the moon is the lighter, so it is the one that breaks (the lumps are its mass, none of the comet\'s)');
  // The rails' widths come from one function (today's spacing; G3's places replace it): 0.8 to 1.3 of the old moon's, clear of the world.
  const R0 = systems[e.system].planets[e.planet].radius;
  const widths = dealt.flatMap((d) => d.spikes.flatMap((x) => {
    const p = d.systems[x.system].planets[x.planet];
    const m = p.moons[x.moon];
    return S.spikeRails(x, p, m, COMET).map((r, i, all) => ({ r, i, n: all.length, p, m }));
  }));
  ok(widths.every(({ r, i, n, p, m }) => r.a === S.spikeRailA(p, m, i, n - 1) && r.a >= p.radius * S.SPIKE_CLEAR && r.a <= Math.max(p.radius * S.SPIKE_CLEAR, m.a * S.SPIKE_WIDE[1]) * (1 + 1e-12)), `S1: every rail's width is spikeRailA's, 0.8 to 1.3 of the old moon's and clear of the world (${widths.length} rails)`);
  // Wreckage reads as pieces of one moon: every lump at most half the struck moon's radius, and not all the same size.
  const pieces = widths.map(({ r, m }) => r.radius / m.radius);
  ok(pieces.every((q) => q > 0 && q <= S.SPIKE_PIECE + 1e-12) && Math.max(...pieces) - Math.min(...pieces) > 0.05, `S1: every lump is smaller than the moon it broke from, at most half its radius, and varied (${Math.min(...pieces).toFixed(3)} to ${Math.max(...pieces).toFixed(3)} of it, ${pieces.length} lumps)`);
  ok(rails[rails.length - 1].a > rails[0].a && R0 > 0, `S1: the swarm's rails spread out from the old moon's (${rails[0].a.toFixed(3)} to ${rails[rails.length - 1].a.toFixed(3)})`);
}

// S2: the same for two readers.
{
  const { systems, spikes } = dealt[1];
  const e = spikes[0];
  const planet = systems[e.system].planets[e.planet];
  const a = S.spikeRails(e, planet, planet.moons[e.moon], COMET);
  const b = S.spikeRails({ ...e }, { radius: planet.radius }, { ...planet.moons[e.moon] }, { ...COMET });
  ok(JSON.stringify(a) === JSON.stringify(b), 'S2: a spike\'s rails are the same for two readers');
}

// S3 and S4 over every dealt spike.
let aimedTen = 0;
let ends = { falls: 0, thrown: 0, ring: 0, merges: 0 };
for (const { systems, spikes } of dealt) {
  spikes.forEach((e, n) => {
    const run = play(systems, e);
    const off = run.counts.filter(([, got, want]) => got !== want);
    ok(off.length === 0, `S3 ${e.id}: the moons through the span are spikeMoons from the list at every picture (${off.length} off; first ${JSON.stringify(off[0])})`);
    if (n === 0 && run.most >= F.SPIKE_TEN) aimedTen += 1;
    ok(run.last - run.before >= 0 && run.last - run.before <= 2 && run.last < run.most, `S3 ${e.id}: it falls back inside its span and ends 0 to 2 above where it began (${run.before} to ${run.most} to ${run.last})`);
    ok(run.ring === (e.ringLeft === true), `S4 ${e.id}: a ring is left exactly when the list says (${run.ring}, ${e.ringLeft})`);
    ok(run.jumps === 0, `S4 ${e.id}: no lump jumps from one picture to the next (${run.jumps}; ${run.jump})`);
    ok(run.inside === 0, `S4 ${e.id}: no lump comes inside 1.6 radii but in its end (${run.inside})`);
    // Each end's shape, just before its end.
    run.rails.forEach((rail, i) => {
      if (rail.lump.how === 'stays') return;
      const u = rail.lump.end - 1e-6;
      const now = S.lumpNow(run.rails, i, u, 0, 0, run.planet.radius);
      const partner = S.partnerOf(run.rails, i);
      const how = rail.lump.how === 'merges' && partner < 0 ? 'falls' : rail.lump.how;
      ends[how] += 1;
      if (how === 'falls') ok(now.a < run.planet.radius * 1.01, `S4 ${e.id} lump ${i}: a falling lump's rail closes to the surface (${(now.a / run.planet.radius).toFixed(3)} radii)`);
      if (how === 'thrown') ok(now.a > rail.a * (S.SPIKE_THROWN - 0.01), `S4 ${e.id} lump ${i}: a thrown lump's rail opens out (${(now.a / rail.a).toFixed(2)} times)`);
      if (how === 'ring') ok(Math.abs(now.a - run.planet.radius * S.SPIKE_RING_AT) < 1e-3 * run.planet.radius, `S4 ${e.id} lump ${i}: the ring lump sinks to 1.6 radii (${(now.a / run.planet.radius).toFixed(3)})`);
      if (how === 'merges') {
        const p = S.lumpNow(run.rails, partner, u, 0, 0, run.planet.radius);
        ok(Math.abs(now.a - p.a) < 1e-3 * p.a && Math.abs(now.phase - p.phase) < 1e-3, `S4 ${e.id} lump ${i}: a merging lump meets its partner (${(now.a - p.a).toFixed(5)}, ${(now.phase - p.phase).toFixed(5)})`);
      }
    });
  });
}
ok(aimedTen === dealt.length, `S3: every galaxy's aimed spike leaves a world of ten or more moons (${aimedTen} of ${dealt.length})`);
ok(Object.values(ends).every((v) => v > 0), `S4: every end was seen (${JSON.stringify(ends)})`);

// ---- S5, S6: live, on a sandbox of this check's own ----
const MINUTES = 60;
const FRAME = 1 / 60;
const DS = FRAME / (MINUTES * 60);
const W = 320;
const H = 200;
const memoryStore = (list = []) => ({ list, load: (done) => done([...list]), save: (more) => list.push(...more) });
function world() {
  const systems = U.makeUniverse(1998).slice(0, 40);
  const sb = P.newSandbox();
  const w = { systems, sb, t: 0, crashes: [], wrecks: 0, sparks: 0 };
  w.sky = { systems, sb, time: () => w.t };
  sb.onCrash = (c) => w.crashes.push(c);
  return w;
}
function liveOf(w, events, store = memoryStore()) {
  w.live = L.newFatedLive(5, 0, events, w.systems, store);
  w.store = store;
  w.sb.stepper = (sb, systems, count, h, strength) => {
    L.fatedGuard(w.live, w.sky);
    P.ownStep(sb, systems, count, h, strength);
    L.fatedGuide(w.live, w.sky);
  };
}
const random = U.seeded(9);
function frame(w, s, { near = () => true, step = true, before } = {}) {
  const flashes = w.sb.flashes.length;
  L.fatedStep(w.live, w.sky, s, MINUTES, { near, pointer: null, camera: U.newCamera(), w: W, h: H, random, wreck: () => (w.wrecks += 1) });
  if (w.sb.flashes.length > flashes) w.sparks += 1;
  before?.(w);
  if (step) P.stepSandbox(w.sb, w.systems, w.systems.length, 7, w.t, FRAME, 50, random);
  w.t += FRAME;
}
// A planet with two or more moons and no ring, and a spike on it whose lumps end every way.
const PICK = (() => {
  const sys = U.makeUniverse(1998).slice(0, 40);
  for (let k = 0; k < sys.length; k += 1) for (let p = 0; p < sys[k].planets.length; p += 1) if (sys[k].planets[p].moons.length >= 2 && !sys[k].planets[p].ring) return [k, p];
  return null;
})();
ok(PICK !== null, 'S5: a world with two moons to strike');
const AT = 0.5;
const spikeEvent = (() => {
  for (let i = 0; i < 400; i += 1) {
    const e = { id: `5.0.${i}`, at: AT, kind: 'spike', system: PICK[0], planet: PICK[1], moon: 1, from: [0.6, 0.48, 0.64], fast: true, floor: 0, minutes: 8, lumps: 9, kept: 2, ringLeft: true };
    const hows = new Set(F.spikeLumps(e).map((l) => l.how));
    if (['falls', 'thrown', 'merges', 'ring', 'stays'].every((h) => hows.has(h))) return e;
  }
  return null;
})();
ok(spikeEvent !== null, 'S5: a spike whose lumps end every way');
const SPAN = spikeEvent.minutes / MINUTES;
const S0 = AT - 50 / (MINUTES * 60);

/** A reader's run: the comet's last 50 s with the sandbox stepping, then the span a second of the clock at a time. */
function run({ near = () => true, during, store, upTo = AT + SPAN * 1.1 } = {}) {
  const w = world();
  liveOf(w, [spikeEvent], store);
  const planet = w.systems[PICK[0]].planets[PICK[1]];
  const made = planet.moons.slice();
  const struck = made[spikeEvent.moon];
  const out = { w, planet, made, struck, before: made.length, flown: 0, closest: Infinity, struckAt: null, loose: 0, counts: [] };
  for (let s = S0; s < AT + 3 / (MINUTES * 60); s += DS) {
    const free = w.sb.free.length;
    frame(w, s, { near, before: during });
    if (w.sb.free.length > free && out.flown === 0 && w.live.guided !== null) out.flown = 1;
    const g = w.live.guided;
    if (g !== null && s < AT) {
      const c = P.centreOf(w.sb, w.systems[PICK[0]], PICK[0], { x: 0, y: 0, z: 0 });
      const pp = U.placeOnOrbit(planet, w.t - FRAME, { x: 0, y: 0, z: 0 });
      const mp = U.placeOnOrbit(struck, w.t - FRAME, { x: 0, y: 0, z: 0 });
      out.closest = Math.min(out.closest, Math.hypot(g.body.x - c.x - pp.x - mp.x, g.body.y - c.y - pp.y - mp.y, g.body.z - c.z - pp.z - mp.z));
    }
    if (out.struckAt === null && w.crashes.some((c) => c.a.system === PICK[0] && c.outcome === 'shattered')) {
      out.struckAt = s;
      out.loose = w.crashes.at(-1).lumps.length;
    }
  }
  for (let s = AT + 3 / (MINUTES * 60); s <= upTo; s += 1 / (MINUTES * 60)) {
    frame(w, s, { step: false });
    out.counts.push([s, planet.moons.length, F.spikeMoons(spikeEvent, out.before, S.spikeU(spikeEvent, s, MINUTES)), planet.moons.includes(struck), L.spikeMoonsOf(w.live, planet, spikeEvent.system, spikeEvent.planet)]);
  }
  return out;
}

{
  const one = run();
  ok(one.flown === 1, 'S5: the spike\'s comet is a body in the sandbox');
  ok(one.struckAt !== null && Math.abs(one.struckAt - AT) <= DS * 1.01, `S5: it strikes at its moment, to the picture (${one.struckAt === null ? 'never' : ((one.struckAt - AT) / DS).toFixed(2)})`);
  ok(one.closest < one.struck.radius + 2 * L.COMET.r, `S5: it flies at the struck moon, not the world (${one.closest.toFixed(3)} from the moon at its nearest)`);
  ok(one.w.wrecks === 1, `S5: the crash's grains go to the wreckage hook once (${one.w.wrecks})`);
  ok(one.loose === 12 - spikeEvent.lumps, `S5: the lumps not kept fly clear as loose bodies (${one.loose})`);
  const off = one.counts.filter(([, got, want, has]) => got !== want || has);
  ok(off.length === 0, `S5: from the strike the moons follow the list, the struck moon gone (${off.length} off)`);
  const halo = one.counts.filter(([, got, , , now]) => now !== got);
  ok(halo.length === 0, `S5: spikeMoonsNow (L1's MOON HALO) says the world's moons at every picture of the span (${halo.length} off)`);
  ok(one.w.sparks >= F.spikeLumps(spikeEvent).filter((l) => l.how === 'falls').length, `S5: a falling lump sparks where it meets the world (${one.w.sparks} flashes)`);
  const words = L.newFatedLive && one.w.live.spikes.get(spikeEvent.id);
  const mid = S.spikeU(spikeEvent, AT + SPAN * 0.3, MINUTES);
  const said = S.spikeWords(words, spikeEvent, mid);
  const lumps = words.rails.filter((r) => S.lumpAlive(r, mid)).length;
  ok(new RegExp(`^${lumps} OF THEM WRECKAGE · \\d+ MIN LEFT$`).test(said) && lumps === F.spikeMoons(spikeEvent, one.before, mid) - one.before + 1, `S7: the words (${said})`);
  ok(S.spikeWords(words, spikeEvent, 1.01) === '' && S.spikeWords(words, spikeEvent, -0.1) === '', 'S7: no words before the strike or after the end');

  // Another reader who never saw the comet: the same moons.
  const other = run({ near: () => false });
  ok(other.flown === 0 && other.struckAt === null, 'S5: a reader out of sight sees no comet');
  ok(JSON.stringify(other.counts.map((c) => c[1])) === JSON.stringify(one.counts.map((c) => c[1])), 'S5: a reader who never saw the comet has the same moons through the span');

  // The clock dragged back before the strike: the moon is back on its rail.
  frame(one.w, AT - 0.001, { step: false });
  ok(one.planet.moons.length === one.before && one.planet.moons.includes(one.struck) && !one.planet.ring, `S5: the clock dragged back, the struck moon is back (${one.planet.moons.length} moons)`);
  const again = one.w.t;
  frame(one.w, AT + SPAN * 0.2, { step: false });
  ok(one.planet.moons.length === F.spikeMoons(spikeEvent, one.before, 0.2), 'S5: and forward again, the lumps as the list has them');
  ok(one.w.live.spikes.get(spikeEvent.id)?.t0 === again, 'S5: struck again, its swarm starts from where the moon is then (not where it was the first time)');
}

// S6: held off (its comet pushed off its path 20 s out): never struck, and still not after a reload.
{
  const store = memoryStore();
  const held = run({
    store,
    during: (w) => {
      const g = w.live.guided;
      if (g !== null && !g.ended && w.t > 30) [g.body.vx, g.body.vy, g.body.vz] = [g.body.vx + 6, g.body.vy, g.body.vz];
    },
  });
  ok(held.struckAt === null, 'S6: its comet pushed away, the moon is not struck');
  ok(held.w.live.stopped.has(spikeEvent.id), 'S6: the spike is stopped');
  ok(held.counts.every(([, got, , has]) => got === held.before && has), 'S6: through its span the world keeps its moons as made');
  const again = world();
  liveOf(again, [spikeEvent], memoryStore([...store.list]));
  frame(again, AT + SPAN * 0.3, { step: false });
  const planet = again.systems[PICK[0]].planets[PICK[1]];
  ok(planet.moons.length === held.before, `S6: after a reload with the same store, still not struck (${planet.moons.length})`);
  const fresh = world();
  liveOf(fresh, [spikeEvent], memoryStore());
  frame(fresh, AT + SPAN * 0.3, { step: false });
  ok(fresh.systems[PICK[0]].planets[PICK[1]].moons.length === F.spikeMoons(spikeEvent, held.before, 0.3), 'S6: a reader with an empty store sees it struck');
}

console.log(`check-cyclical-spike-play: ${claims} claims hold`);
