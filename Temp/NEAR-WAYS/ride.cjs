/**
 * THE NEAR WAYS, ridden by the real engine: among the suns of a galaxy > one sun > its system > a world and its moons > the world > its first thin air. One still for each roll.
 *   node Temp/NEAR-WAYS/ride.cjs <out folder> <case: young | middle | old> <way: in | out | click | follow> [plain]
 * in: by the wheel, the pointer kept on what one goes to. out: the same way back. click: flights, a click on the sun, then on the world (stills through the flight).
 * follow: with the world, from its card, rolled in and out again. Pictures 600 x 323 on true black, and a JSON of what each still is of. On GitHub's computers, never on SERVER.
 */
const fs = require('node:fs'), path = require('node:path');
const { load } = require('../SPARKLE/kit.cjs');
const [folder, which, way] = process.argv.slice(2);
const [W, H] = [Number(process.env.PW || 600), Number(process.env.PH || 323)];
const CASES = {
  // (Stage of the galaxy, what sun, what world.)
  young: { minute: 21, stage: ['young', 'burning'], sun: (s) => s.heat * 3, world: (p) => (p.radius > 0.5 ? 2 : 0) + (p.ring ? 2 : 0) + Math.min(3, p.moons.length) },
  middle: { minute: 28, stage: ['burning'], sun: (s) => 2 - Math.abs(s.heat - 0.42) * 8, world: (p, kind) => (kind === 'temperate' ? 5 : 0) + (p.moons.length > 0 ? 2 : 0) },
  old: { minute: 42, stage: ['fading', 'spent'], sun: (s) => 2 - s.heat * 4, world: (p, kind) => (['ice', 'barren', 'rock', 'desert'].includes(kind) ? 3 : 0) + (p.moons.length > 0 ? 1 : 0) },
};
const CYCLE = Number(process.env.CYCLE || 420), MINUTES = 60;
const K = load(undefined, 'now');
const { S, C, D, E, R, P } = K;
const St = K.at('starfieldplus/sim'), Wh = K.at('starfieldplus/whereabouts'), U = K.at('starfieldplus/universe'), T = K.at('starfieldplus/terrain/index'), M = K.at('cyclical/edit-model');
const ground = E.pixel(0, 0, 0);
// NEBULAE's helper in this same thread, answering between two pictures.
const pump = (() => {
  const HL = K.at('starfieldplus/nebula/helper'), line = [], out = []; let it = null, hand = null;
  HL.nebulaThread.start = () => { hand = HL.makeHelper((m) => out.push(m), () => Number(process.hrtime.bigint()) / 1e6); return (it = { onmessage: null, onerror: null, onmessageerror: null, postMessage: (m) => line.push(structuredClone(m)), terminate: () => { line.length = 0; it = null; } }); };
  return () => { while (line.length > 0) hand.take(line.shift()); while (hand !== null && hand.more()) hand.goOn(); while (out.length > 0 && it !== null) it.onmessage?.({ data: out.shift() }); };
})();
globalThis.__debaserDriveSeen = {};
if (process.env.NEAR) { const N = K.at("starfieldplus/near-ways").NEAR_WAYS; N.on = true; for (const off of (process.env.OFF || "").split(",").filter(Boolean)) if (off === "clouds") K.at("starfieldplus/nebula/live").NEBULAE.on = false; else N[off] = false; }
let now = 0;
S.CYCLICAL_CLOCK.now = () => now;

const { OMEGA_DEFAULT } = K.at('cyclical/looks');
const values = { ...OMEGA_DEFAULT, minutes: MINUTES, detail: 'high', cell: 4 };
const c = CASES[which];
now = C.CYCLE_EPOCH + (CYCLE + c.minute / 60) * MINUTES * 60_000;
let seed = 7;
const env = { w: W, h: H, pointer: null, solids: [], random: () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296), ground, still: false };
const pixels = new Uint32Array(W * H);

function enter(dot) {
  const state = D.omegaEngine.init(env, values);
  D.omegaEngine.step(state, values, env);
  D.dive(state, dot, values, env);
  for (let k = 0; k < 2000 && state.rung !== 'galaxy'; k += 1) D.omegaEngine.step(state, values, env);
  if (state.rung !== 'galaxy') throw new Error('never in');
  return state;
}
/** The galaxy, the sun and the world of this case: looked for by the rules above, the same every time. */
function cast() {
  const cycle = R.makeCycle(0, CYCLE, { detail: 'high' }), places = P.placesOf(cycle), F = K.at('cyclical/fate'), fit = [];
  for (let i = 0; i < cycle.matter.n; i += 1) {
    if (places.home[i] !== 0 || places.kind[i] !== 1) continue;
    const life = F.stageOf(F.fateOf(F.fateAt(cycle, i, F.newFate())), c.minute / 60);
    if (c.stage.includes(life.stage) && cycle.swallow[i] > c.minute / 60 + 0.12) fit.push(i);
  }
  let best = null;
  for (let n = 0; n < 3 && n < fit.length; n += 1) {
    const dot = fit[(n * 7919) % fit.length], state = enter(dot), g = state.galaxy;
    g.systems.slice(0, 320).forEach((s, k) => {
      if (s.planets.length < 3 || g.sb.how[k] !== 0) return;
      // (Only one that is drawn now: so many of a galaxy's suns are lit at its age.)
      const many = Number(D.galaxyValues(state, values).systems);
      if (!K.at('starfieldplus/state').sunOn(g, k, Math.min(many, g.systems.length))) return;
      const clear = Math.min(1e9, ...g.holesBorn.map((o) => Math.hypot(o.x - s.x, o.y - s.y, o.z - s.z) / Math.max(1, o.r)));
      if (clear < 60) return;
      const sun = K.at('starfieldplus/sun-now').sunHere(g, k);
      if (sun !== null && sun.state !== 'shining') return;
      s.planets.forEach((p, m) => {
        const kind = T.terrainWorld(g.terrain, g.systems, k, m)?.kind ?? 'gas';
        const score = c.sun(s) + c.world(p, kind) + Math.min(4, s.planets.length) * 0.3 - (s.companions ? 1 : 0);
        if (best === null || score > best.score) best = { score, dot, sun: k, planet: m, kind, name: s.name, heat: s.heat, radius: p.radius, ring: p.ring === true, moons: p.moons.length, planets: s.planets.length, a: p.a };
      });
    });
  }
  return best;
}
const castFile = path.join(__dirname, 'cast', `${which}.json`);
const who = fs.existsSync(castFile) ? JSON.parse(fs.readFileSync(castFile, 'utf8')) : cast();
fs.mkdirSync(path.join(folder, 'cast'), { recursive: true });
fs.writeFileSync(path.join(folder, 'cast', `${which}.json`), JSON.stringify(who));
console.log('CAST', which, JSON.stringify(who));

const state = enter(who.dot), g = state.galaxy, gv = () => D.galaxyValues(state, values);
const seenLast = { g: null };
/** How far the band's sky is made, for the log: it stood unmade for three versions and nobody was told. */
const bandTold = () => { const last = K.at('starfieldplus/draw-last'); return last.nearBand?.(g) ?? '-'; };
/** `n` steps of a sixtieth, a picture at every second one (what follows a picture is made only when one is drawn). */
function go(n, each = 2) {
  for (let k = 0; k < n; k += 1) {
    now += 1000 / 60;
    D.omegaEngine.step(state, values, env);
    if (k % each === each - 1 || k === n - 1) { pixels.fill(0); D.omegaEngine.render(state, values, pixels, K.palette, env); pump(); }
  }
}
const at = { sx: 0, sy: 0, depth: 0 };
/** Where the sun, or the world, is on the screen, by what the last picture listed. */
function spot(planet) {
  const L = K.at('starfieldplus/draw-lists'), s = L.scratch, n = L.drawnLast.is;
  for (let k = 0; k < n; k += 1) if (s.system[k] === who.sun && ((planet < 0 && s.kind[k] === 0) || (planet >= 0 && s.kind[k] === 1 && (s.which[k] - 1) % 16 === planet))) return { x: s.sx[k], y: s.sy[k], r: s.rad[k], depth: s.depth[k] };
  const q = g.systems[who.sun];
  if (planet >= 0) return null;
  U.project(St.galaxyCameraOf(g), q.x, q.y, q.z, W, H, at);
  return { x: at.sx, y: at.sy, r: 0, depth: at.depth };
}
const words = [];
let count = 0;
const AU_KM = 149_597_870;
function told(name) {
  const v = g.visit, away = St.terrainAway(g), p = v !== null && v.planet >= 0 ? g.systems[v.system].planets[v.planet] : null;
  const sun = spot(-1), world = spot(who.planet);
  let lit = 0, light = 0, bright = 0; const inks = new Set();
  for (let i = 0; i < pixels.length; i += 1) { const q = pixels[i], l = Math.max(q & 255, (q >>> 8) & 255, (q >>> 16) & 255); if (l > 14) lit += 1; if (l > 90) bright += 1; light += l; inks.add(q); }
  // How far: in the ruler the camera is in; a world in its own radii and in kilometres, a sun in the distance of the earth from ours, or in light-years by the galaxy.
  let far = null;
  if (p !== null) {
    const radii = away ?? (v.deck ?? (world === null ? null : (world.depth / (p.radius * (world.r > 0 ? (world.r * world.depth) / g.camera.focal / p.radius : 1)))));
    far = radii === null || radii === undefined ? null : { radii: +radii.toFixed(3), km: Math.round((radii - 1) * p.radius * M.UNITS.earthsPerRadius * 6371) };
  }
  return { n: count, name, zoom: v?.zoom ?? null, shown: v?.shown ?? null, on: v === null ? null : v.planet < 0 ? 'sun' : 'world', arrive: v?.arrive ?? null, gear: g.gear?.[who.sun] ?? null, ruler: g.ruler.g, sun, world, far, terrain: away !== null, lit: +((100 * lit) / pixels.length).toFixed(1), bright: +((100 * bright) / pixels.length).toFixed(2), light: +(light / pixels.length).toFixed(1), inks: inks.size };
}
const shots = [];
function still(name) {
  const t = told(name);
  const buf = Buffer.alloc(W * H * 3);
  for (let i = 0; i < pixels.length; i += 1) { const q = pixels[i] || ground; buf[i * 3] = q & 255; buf[i * 3 + 1] = (q >>> 8) & 255; buf[i * 3 + 2] = (q >>> 16) & 255; }
  const file = `${which}-${way}-${String(count).padStart(3, '0')}.png`;
  shots.push(require('sharp')(buf, { raw: { width: W, height: H, channels: 3 } }).png({ compressionLevel: 9 }).toFile(path.join(folder, file)));
  words.push({ ...t, file });
  console.log(`${file} ${name} | on ${t.on} zoom ${t.zoom?.toExponential(3)} gear ${t.gear?.toFixed(2)} | sun ${t.sun ? `${t.sun.r.toFixed(2)} cells wide half` : '-'} | world ${t.world ? `${t.world.r.toFixed(2)}` : '-'} | ${t.far ? `${t.far.radii} radii, ${t.far.km} km` : ''} | band ${bandTold()} light ${t.light} lit ${t.lit}% bright ${t.bright}% inks ${t.inks}`);
  count += 1;
  return t;
}
const REST = Number(process.env.REST || 48);
const act = (name) => D.omegaEngine.action(state, name, values, env);
/** One roll, the pointer on what one goes to; if it sets off a flight, stills through it. */
function roll(inward, planet) {
  // (On the way to a sun the pointer rests nowhere: a roll goes nearer to what is followed. On to a world it is on the world.)
  const p = planet < 0 ? null : spot(planet);
  env.pointer = p === null ? null : { x: Math.max(2, Math.min(W - 3, p.x)), y: Math.max(2, Math.min(H - 3, p.y)), down: false };
  act(inward ? 'wheel-in' : 'wheel-out');
  let q = 0;
  while (g.visit !== null && g.visit.arrive < 1 && q < 40) { go(12); q += 1; if (q % 2 === 0) still(`flight, ${(q * 0.2).toFixed(1)} s after the roll`); }
  go(REST);
}
/** Seen from among the suns: the camera beside this sun's crowd, as somebody has it who has rolled in from the galaxy seen whole. */
function among() {
  St.goTo(g, who.sun, gv());
  go(700, 100);
  const s = g.systems[who.sun], stars = Wh.starsOf(g) / Wh.sunIn(g);
  const zoom = St.ZOOM_SYSTEM * (St.zoomMost(g, g.visit, gv()) / stars / St.ZOOM_SYSTEM) ** Number(process.env.FROM || 0.42) * stars;
  for (let k = 0; k < 240; k += 1) { Object.assign(g.visit, { zoom, shown: zoom, yaw: Math.atan2(-s.x, -s.z), pitch: -0.5 }); go(1); }
}
const down = () => { const away = St.terrainAway(g), p = g.systems[who.sun].planets[who.planet]; return away !== null && (away - 1) * p.radius * M.UNITS.earthsPerRadius * 6371 < 400; };
/** From the sun's side on to the world: rolls until the world is wide enough to point at, then at it. */
function wayIn(stills) {
  let last = null, same = 0;
  for (let n = 0; n < 160 && !down() && state.rung === 'galaxy'; n += 1) {
    const w = spot(who.planet), on = g.visit?.planet ?? -1;
    // (The hand goes over to the world once the whole system is before one: its picture about as wide as the view.)
    const to = on >= 0 || (w !== null && g.visit !== null && g.visit.zoom <= 1.05 && w.x > 4 && w.x < W - 4 && w.y > 4 && w.y < H - 4) ? who.planet : -1;
    roll(true, to);
    const z = g.visit?.zoom ?? 0;
    if (z === last) { same += 1; if (same > 3) break; } else same = 0;
    last = z;
    if (stills) still(`roll ${n + 1} in`);
  }
}
function wayOut(stills, rolls = 200) {
  const far = St.zoomMost(g, g.visit, gv());
  void far;
  for (let n = 0; n < rolls; n += 1) {
    roll(false, g.visit?.planet >= 0 ? who.planet : -1);
    if (stills) still(`roll ${n + 1} out`);
    if (state.rung !== 'galaxy' || g.visit === null || g.outer.p > 0.42) break;
  }
}
(async () => {
  const t0 = Date.now();
  if (way === 'cast') return;
  if (way === 'which') {
    // Which suns a hand reaches, from among them: the pointer at 600 even places; by today's rule (the nearest on the screen) and by the light that comes. Then all the galaxy's suns, for how many there are of each.
    const N = K.at('starfieldplus/near-ways').NEAR_WAYS, V = K.at('cyclical/variety'), SN = K.at('starfieldplus/sun-now'), road = K.at('cyclical/road');
    const kindOf = (k) => { const kelvin = V.kelvinOf(SN.heatSeen(g, k, g.systems[k].heat)); return kelvin < 3900 ? 'red' : kelvin < 5300 ? 'orange' : kelvin < 6200 ? 'yellow' : kelvin < 8000 ? 'white' : 'blue'; };
    const tell = (list) => ['red', 'orange', 'yellow', 'white', 'blue'].map((c) => `${c} ${Math.round((100 * list.filter((x) => x === c).length) / Math.max(1, list.length))}`).join(', ');
    const many = Number(gv().systems), all = [];
    for (let k = 0; k < Math.min(many, g.systems.length); k += 1) if ((SN.sunHere(g, k)?.light ?? 1) > 0) all.push(kindOf(k));
    console.log(`WHICH ${which}: of its ${all.length} suns, in 100: ${tell(all)}`);
    for (const from of [0.34, 0.26, 0.18]) {
      process.env.FROM = String(from);
      for (const on of [false, true]) {
        N.on = on; among();
        const taken = [], home = JSON.stringify({ zoom: g.visit.zoom, shown: g.visit.shown, yaw: g.visit.yaw, pitch: g.visit.pitch, system: g.visit.system });
        for (let q = 0; q < 600; q += 1) {
          const x = 30 + ((q * 0.754877) % 1) * (W - 60), y = 20 + ((q * 0.569840) % 1) * (H - 40);
          const saved = g.visit; g.visit = { ...saved }; const outer = { ...g.outer }, visited = [...g.visited];
          delete g.visit.pick;
          road.roadIn(g, gv(), { x, y }, 1e9 + q * 1e6);
          if (g.visit.spot === undefined && g.visit.heart === undefined) taken.push(kindOf(g.visit.system));
          g.visit = saved; Object.assign(g.outer, outer); g.visited = visited;
        }
        void home;
        console.log(`WHICH ${which}, from ${from} of the way out, ${on ? 'by the light that comes' : 'today'}: a sun taken at ${taken.length} of 600 places, in 100: ${tell(taken)}`);
      }
    }
    return;
  }
  if (way === 'night') {
    // Down to the ground and up again by the wheel, a roll every 0.35 s (WAIT: seconds), over a dozen worlds: how high the sun stands over the place below at each roll (90: right over it; under 0: night), and how long a day is there.
    const G2 = K.at('starfieldplus/step-ground'), wait = Math.round(Number(process.env.WAIT || 0.35) * 60), N = K.at('starfieldplus/near-ways').NEAR_WAYS;
    N.on = process.env.NEAR !== undefined;
    let done = 0; const all = [];
    for (let k = 0; k < g.systems.length && done < Number(process.env.WORLDS || 12); k += 7) {
      if (!K.at('starfieldplus/state').sunOn(g, k, Number(gv().systems))) continue;
      const m = g.systems[k].planets.findIndex((q, i) => { const t = T.terrainWorld(g.terrain, g.systems, k, i); return t !== null && t !== undefined && t.kind !== 'gas'; });
      if (m < 0) continue;
      St.goTo(g, k, gv(), m); go(900, 300);
      if (g.visit === null || g.visit.planet !== m) continue;
      done += 1;
      const said = [], seen = [];
      const look = (way2) => { const t = g.visit?.terrain, a = St.terrainAway(g); if (!t || a === null) return; const sun = 90 - (G2.angleOf(t.c.g, G2.sunOver(g, t)) * 180) / Math.PI, high = Math.round((a - 1) * g.systems[k].planets[m].radius * M.UNITS.earthsPerRadius * 6371); seen.push(sun); let l = 0; if (process.env.LIGHT) { pixels.fill(0); D.omegaEngine.render(state, values, pixels, K.palette, env); for (let i = 0; i < pixels.length; i += 5) l += Math.max(pixels[i] & 255, (pixels[i] >>> 8) & 255); l /= pixels.length / 5; } said.push(`${way2}${high}km ${sun.toFixed(0)}${process.env.LIGHT ? '/' + l.toFixed(0) : ''} x${g.ease.toFixed(3)}`); };
      env.pointer = { x: W / 2, y: H / 2, down: false };
      for (const way2 of ['wheel-in', 'wheel-out']) for (let n = 0; n < 46; n += 1) { act(way2); for (let q = 0; q < wait; q += 1) { now += 1000 / 60; D.omegaEngine.step(state, values, env); } look(way2 === 'wheel-in' ? '' : '^'); if (way2 === 'wheel-out' && St.terrainAway(g) === null) break; }
      const nights = seen.filter((q) => q < 0).length, most = seen.slice(1).reduce((q, v, i) => Math.max(q, Math.abs(v - seen[i])), 0);
      all.push([seen.length, nights, most]);
      console.log(`NIGHT world ${k}/${m} slowing ${g.visit?.terrain?.slowing?.toFixed(2) ?? '-'}: ${nights} of ${seen.length} rolls by night, the sun moved ${most.toFixed(0)} degrees in one roll at the most | ${said.filter((_, i) => i % 3 === 0).join(', ')}`);
      while (g.visit !== null && g.visit.planet >= 0 && St.terrainAway(g) !== null) { act('wheel-out'); go(20, 20); }
    }
    const sum = (i) => all.reduce((q, r) => q + r[i], 0);
    console.log(`NIGHT in all ${process.env.NEAR ? 'new' : 'today'}: ${all.length} worlds, ${sum(1)} of ${sum(0)} rolls by night, the largest step of the sun ${Math.max(...all.map((r) => r[2])).toFixed(0)} degrees, middle world's ${[...all].map((r) => r[2]).sort((p, q) => p - q)[all.length >> 1]?.toFixed(0)}`);
    return;
  }
  if (way === 'time') {
    // What the new parts cost: a picture with them and one without in turns, at five places of the way (one process, one machine: only the two beside each other mean anything).
    const N = K.at('starfieldplus/near-ways').NEAR_WAYS;
    const middle = (list, q) => [...list].sort((p, r) => p - r)[Math.floor(list.length * q)];
    const place = (name) => {
      const took = { off: [], on: [] };
      for (let k = 0; k < 280; k += 1) {
        N.on = process.env.ALWAYS !== undefined || k % 2 === 1;
        now += 1000 / 60; D.omegaEngine.step(state, values, env);
        pixels.fill(0);
        const from = process.hrtime.bigint();
        D.omegaEngine.render(state, values, pixels, K.palette, env);
        if (k >= 80) took[N.on ? 'on' : 'off'].push(Number(process.hrtime.bigint() - from) / 1e6);
        pump();
      }
      N.on = true;
      console.log(`TIME ${which} ${name}: today ${middle(took.off, 0.5).toFixed(2)} ms (one in twenty over ${middle(took.off, 0.95).toFixed(2)}), new ${middle(took.on, 0.5).toFixed(2)} (${middle(took.on, 0.95).toFixed(2)})`);
    };
    N.on = true;
    among(); for (let n = 0; n < 14; n += 1) roll(true, -1);
    place('in the gulf');
    for (let n = 0; n < 60 && g.visit.zoom > 1.01; n += 1) roll(true, -1);
    place('the system whole');
    roll(true, who.planet); for (let n = 0; n < 5; n += 1) roll(true, who.planet);
    place('in the dust, on the way');
    for (let n = 0; n < 30 && g.visit.zoom > 1.2; n += 1) roll(true, who.planet);
    place('at the world');
    return;
  }
  if (way === 'film') {
    // node Temp/NEAR-WAYS/ride.cjs <folder> <case> film: ten seconds over the seam from a sun's system to its world, thirty pictures a second, the wheel turned as a hand turns it (FIRST: rolls gone before; EVERY: seconds between two).
    const secs = Number(process.env.SECS || 10), every = Math.round(Number(process.env.EVERY || 0.32) * 60), first = Number(process.env.FIRST || 34);
    among();
    for (let n = 0; n < first; n += 1) roll(true, -1);
    go(60);
    const { spawn } = require('node:child_process');
    const out = path.join(folder, `${which}-film${process.env.NEAR ? '-new' : '-today'}.mp4`);
    const ff = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', `${W}x${H}`, '-r', '30', '-i', '-', '-vf', 'scale=1200:646:flags=neighbor', '-c:v', 'libx264', '-crf', '17', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', out], { stdio: ['pipe', 'inherit', 'inherit'] });
    const took = [], moves = [];
    // How far the camera goes in each step, as a share of how far off the world is, and how far it turns: a leap shows here and nowhere else.
    const q3 = { x: 0, y: 0, z: 0 }, world = () => { const s = g.systems[who.sun], v = { ...g.visit, system: who.sun, planet: who.planet }; delete v.spot; delete v.heart; return Wh.visitTarget(g, v, q3); };
    let lastCam = null;
    for (let k = 0; k < secs * 60; k += 1) {
      if (k % every === 0 && !down()) {
        const on = g.visit?.planet ?? -1, w = spot(who.planet);
        const p = on >= 0 || (g.visit.zoom <= 1.05 && w !== null) ? w : null;
        env.pointer = p === null ? null : { x: Math.max(2, Math.min(W - 3, p.x)), y: Math.max(2, Math.min(H - 3, p.y)), down: false };
        act('wheel-in');
      }
      now += 1000 / 60;
      D.omegaEngine.step(state, values, env);
      { const c3 = g.camera, p3 = world(), off = Math.hypot(c3.x - p3.x, c3.y - p3.y, c3.z - p3.z), rel = [c3.x - p3.x, c3.y - p3.y, c3.z - p3.z]; if (lastCam !== null) moves.push([k / 60, Math.hypot(rel[0] - lastCam.rel[0], rel[1] - lastCam.rel[1], rel[2] - lastCam.rel[2]) / lastCam.off, (Math.acos(Math.min(1, c3.fx * lastCam.f[0] + c3.fy * lastCam.f[1] + c3.fz * lastCam.f[2])) * 180) / Math.PI, g.visit?.planet ?? -9]); lastCam = { rel, off, f: [c3.fx, c3.fy, c3.fz] }; }
      if (process.env.NEAR && k % 60 === 0) { const q = K.at('starfieldplus/near-ways').SUN_TOLD, o = spot(-1); console.log(`SUN ${(k / 60).toFixed(0)}s ${q.light.toFixed(3)} Suns, ${(q.au / 63241).toExponential(2)} light-years, rays ${q.rays.toFixed(1)}, at ${o ? `${o.x.toFixed(0)} ${o.y.toFixed(0)} wide ${o.r.toFixed(2)}` : '-'}, zoom ${g.visit?.zoom.toExponential(2)}, along ${K.at('starfieldplus/faraway').farNow.along.toFixed(2)}, pitch ${g.visit?.pitch.toFixed(2)}, band ${bandTold()}`); }
      if (k % 2 === 0) {
        pixels.fill(0);
        const t1 = process.hrtime.bigint();
        D.omegaEngine.render(state, values, pixels, K.palette, env);
        took.push(Number(process.hrtime.bigint() - t1) / 1e6);
        pump();
        if (process.env.NEAR && k / 60 > 6.2 && k / 60 < 7.6) { const d = K.at('starfieldplus/near-ways').DUST_TOLD, v = g.visit; let m = 0; for (let i = 0; i < pixels.length; i += 7) m += pixels[i] & 255; console.log(`DUST ${(k / 60).toFixed(2)}s asked ${d.asked} away/far ${(d.away / d.far).toFixed(3)} high/away ${(d.high / d.away).toFixed(3)} gear ${d.gear.toFixed(2)} much ${d.much.toFixed(4)} sum ${d.sum.toFixed(0)} ${d.fine ? 'fine' : 'coarse'} on ${v.planet} zoom ${v.zoom.toFixed(2)} shown ${v.shown.toFixed(2)} ruler ${g.ruler.of} along ${K.at('starfieldplus/faraway').farNow.along.toFixed(3)} red ${(m / (pixels.length / 7)).toFixed(1)}`); }
        const buf = Buffer.alloc(W * H * 3);
        for (let i = 0; i < pixels.length; i += 1) { const q = pixels[i] || ground; buf[i * 3] = q & 255; buf[i * 3 + 1] = (q >>> 8) & 255; buf[i * 3 + 2] = (q >>> 16) & 255; }
        if (!ff.stdin.write(buf)) await new Promise((q) => ff.stdin.once('drain', q));
      }
    }
    console.log(`BAND at the film's end: ${bandTold()}`);
    ff.stdin.end();
    await new Promise((q) => ff.on('close', q));
    console.log('LEAPS (second, share of the way to the world in one step, degrees turned, on):', [...moves].sort((p, q) => q[1] - p[1]).slice(0, 6).map((m) => `${m[0].toFixed(2)}s ${m[1].toFixed(3)} ${m[2].toFixed(1)} ${m[3]}`).join(' | '), '; most turned:', [...moves].sort((p, q) => q[2] - p[2]).slice(0, 3).map((m) => `${m[0].toFixed(2)}s ${m[2].toFixed(1)}`).join(' | '));
    took.sort((p, q) => p - q);
    console.log(`FILM ${out}: the middle picture ${took[took.length >> 1].toFixed(1)} ms, one in twenty over ${took[Math.floor(took.length * 0.95)].toFixed(1)} ms (GitHub's computer: only new beside today)`);
    await Promise.all(shots);
    return;
  }
  if (way === 'in') { among(); still('among the suns'); wayIn(true); }
  else if (way === 'out') { among(); wayIn(false); still('where the land begins'); wayOut(true); }
  else if (way === 'click') {
    among(); still('among the suns');
    // A click on the sun: from another sun's side, as the hand does it.
    const other = g.systems.map((s, k) => [Math.hypot(s.x - g.systems[who.sun].x, s.y - g.systems[who.sun].y, s.z - g.systems[who.sun].z), k]).filter(([, k]) => k !== who.sun && g.systems[k].planets.length > 0).sort((a, b) => a[0] - b[0])[12][1];
    St.goTo(g, other, gv()); go(700, 20); still('at another sun, before the click');
    const fly = (planet, name) => { St.goTo(g, who.sun, gv(), planet); for (let q = 0; q < 60 && g.visit.arrive < 1; q += 1) { go(15); still(`${name}, ${((q + 1) / 4).toFixed(2)} s, ${(g.visit.arrive * 100).toFixed(0)}% there`); } go(120); still(`${name}: arrived`); };
    fly(-1, 'the click on the sun');
    fly(who.planet, 'the click on the world');
  } else if (way === 'follow') {
    St.goTo(g, who.sun, gv(), who.planet); go(900, 20); still('following the world');
    for (let n = 0; n < 60 && !down(); n += 1) { roll(true, who.planet); if (n % 2 === 1) still(`with the world, roll ${n + 1} in`); }
    still('where the land begins');
    wayOut(true, 90);
  }
  await Promise.all(shots);
  fs.writeFileSync(path.join(folder, `${which}-${way}.json`), JSON.stringify({ who, words }, null, 1));
  console.log(`${words.length} stills in ${((Date.now() - t0) / 1000).toFixed(0)} s`);
})().catch((e) => { console.error(e); process.exitCode = 1; });
void seenLast;
