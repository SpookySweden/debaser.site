/*
 * THE KEY TO THE HEART (check-omega-key-to-heart flies by this): the flight, picture by picture, in the site's own engine: how much of the screen is one ink, how much the light jumps, and (--who) which drawer lays it.
 *   node Temp/KEY-HEART/flight.cjs [--root <a folder holding app/lib>] [--kind spiral] [--from outside|sun|world] [--f 0.485] [--cycle 253] [--minutes 60] [--w 600] [--h 323] [--layer heat] [--nth 0] [--who] [--strip <name>]
 */
const path = require('node:path');
const fs = require('node:fs');
const { loader } = require('../SPLIT-OMEGA/same-sky.cjs');
const { png } = require('../THE-VIEW/load.cjs');
const arg = (name, or) => (process.argv.includes(name) ? process.argv[process.argv.indexOf(name) + 1] : or);
const root = path.resolve(arg('--root', path.join(__dirname, '..', '..')));
const [kind, from, layer] = [arg('--kind', 'spiral'), arg('--from', 'outside'), arg('--layer', null)];
const [f, cycle, minutes, w, h, nth] = [['--f', 0.485], ['--cycle', 253], ['--minutes', 60], ['--w', 600], ['--h', 323], ['--nth', 0]].map(([n, or]) => Number(arg(n, or)));
const L = loader(root);
const E = L.of('engine.ts'), K = L.of('knobs.ts'), C = L.of('cyclical/cycle.ts'), S = L.of('cyclical/sim.ts'), O = L.of('cyclical/dive.ts'), G = L.of('cyclical/galaxies.ts'), F = L.of('cyclical/fate.ts');
const { CYCLICAL_DEF } = L.of('cyclical/def.ts');
S.AUTO.on = false;
let t = 0;
S.CYCLICAL_CLOCK.now = () => C.CYCLE_EPOCH + (cycle + f) * minutes * 60_000 + t;
const css = fs.readFileSync(path.join(__dirname, '../../app/theme/tokens.css'), 'utf8');
const palette = Object.fromEntries(E.DYES.map((dye) => [dye, E.pixelFromHex(new RegExp(`--dye-${dye}:\\s*(#[0-9a-fA-F]{6})`).exec(css)[1])]));
const v = K.parseValues(CYCLICAL_DEF, { minutes, detail: 'high', cell: 4, colours: 'true' });
if (layer !== null) v.layer = layer;
const env = { w, h, pointer: { x: w >> 1, y: h >> 1, down: false }, solids: [], random: Math.random, ground: 0, still: false };
const state = O.omegaEngine.init(env, v);
const pixels = new Uint32Array(w * h);
const step = (n = 1) => { for (let k = 0; k < n; k += 1) { t += 1000 / 60; L.tick(1000 / 60); O.omegaEngine.step(state, v, env); } };
const draw = () => { pixels.fill(0); O.omegaEngine.render(state, v, pixels, palette, env); return pixels; };
const act = (a) => O.omegaEngine.action(state, a, v, env);
step(); draw();
const cos = state.cosmos, { matter } = cos.cycle;
let [dot, left] = [-1, nth];
for (let i = Math.floor(matter.n / 5); i < matter.n && dot < 0; i += 1) {
  if (cos.rails.matterIn[i] === 1 || G.specOfDot(cos.cycle, matter, i, G.galaxySeed(cos.u, cos.n, matter, i)).kind !== kind) continue;
  const fate = F.fateAt(cos.cycle, i, F.newFate());
  if (fate[F.IGNITE_AT] > f - 0.02 || fate[F.SWALLOW_AT] < f + 0.2) continue;
  if ((left -= 1) < 0) dot = i;
}
if (dot < 0) { console.log('PROBE no such galaxy'); process.exit(1); }
S.centreOnDot(cos, dot, S.ZOOM.most);
act('wheel-in');
for (let k = 0; k < 600 && state.rung !== 'galaxy'; k += 1) step();
if (state.rung !== 'galaxy') { console.log('PROBE never went in'); process.exit(1); }
// (Seen for some seconds, as a visitor has: what arrives a piece a picture is there.)
for (let k = 0; k < 40; k += 1) { step(5); draw(); }
if (from !== 'outside') { act('next'); for (let k = 0; k < 160; k += 1) { step(5); draw(); } if (from === 'world') { act('follow'); for (let k = 0; k < 140; k += 1) { step(5); draw(); } } }
const lum = (c) => 0.3 * (c & 255) + 0.59 * ((c >>> 8) & 255) + 0.11 * ((c >>> 16) & 255);
/** The ink most of the lit cells have, and its share of the whole screen; the mean light; how much of it is black. */
function look() {
  const many = new Map();
  let [sum, black] = [0, 0];
  for (const c0 of pixels) { const c = c0 & 0xffffff; const l = lum(c); sum += l; if (l < 8) { black += 1; continue; } many.set(c, (many.get(c) ?? 0) + 1); }
  let [ink, n] = [0, 0];
  for (const [c, m] of many) if (m > n) [ink, n] = [c, m];
  return { one: n / pixels.length, ink: [ink & 255, (ink >>> 8) & 255, (ink >>> 16) & 255].join(','), mean: sum / pixels.length, black: black / pixels.length };
}
const sky = () => state.galaxy;
act('toheart');
if (sky()?.visit?.heart === undefined) { console.log(`PROBE ${kind}: no heart to fly to`); process.exit(0); }
const said = [];
let was = draw() && look();
let view = { ...L.of('starfieldplus/whereabouts.ts').galaxyCameraOf(sky(), {}) };
const apart = (a, b, k) => (Math.acos(Math.max(-1, Math.min(1, a[`${k}x`] * b[`${k}x`] + a[`${k}y`] * b[`${k}y`] + a[`${k}z`] * b[`${k}z`]))) * 180) / Math.PI;
const off = () => { const g = sky(); const q = g.holes.find((one) => one.giant === true); const c = L.of('starfieldplus/whereabouts.ts').galaxyCameraOf(g, {}); return Math.hypot(q.x - c.x, q.y - c.y, q.z - c.z); };
const who = process.argv.includes('--who'), asked = [];
/** Every drawer left out in turn, at this one moment. */
function suspects(what) {
  const dirs = ['starfieldplus', 'starfieldplus/nebula', 'cyclical', 'seeing'];
  const base = look();
  const out = [];
  for (const d of dirs) for (const file of fs.readdirSync(path.join(root, 'app/lib/backdrops', d)).filter((n) => /\.ts$/.test(n) && !/worker|boot|kernel/.test(n))) {
    let mod;
    try { mod = L.of(`${d}/${file}`); } catch { continue; }
    for (const [name, fn] of Object.entries(mod)) {
      if (typeof fn !== 'function' || !/^(draw|lay|paint|haze|glow|bloom|light|spread|round|shine|strike|fill)/i.test(name)) continue;
      const steps = fn.constructor.name === 'GeneratorFunction';
      let hit = 0;
      try { mod[name] = steps ? function* () { hit += 1; } : () => { hit += 1; return undefined; }; if (mod[name] === fn) continue; } catch { continue; }
      let now = null;
      try { draw(); now = look(); } catch (e) { now = { broke: String(e.message).slice(0, 60) }; }
      mod[name] = fn;
      if (hit > 0 && (now.broke !== undefined || Math.abs(now.mean - base.mean) > 3)) out.push(`${d}/${file} ${name}: ${now.broke ?? `light ${base.mean.toFixed(0)} to ${now.mean.toFixed(0)}, one ink ${(base.one * 100).toFixed(0)}% to ${(now.one * 100).toFixed(0)}%`}`);
    }
  }
  draw();
  console.log(`WHO ${what}:`);
  for (const line of out) console.log(`WHO   ${line}`);
}
const strip = arg('--strip', null);
const FR = L.of('starfieldplus/framing.ts');
let stood = off();
const [stopAt, how] = [Number(arg('--stop', 0)), arg('--by', 'wheel-in')];
for (let n = 1; n <= 1000 && sky() !== null && (stopAt > 0 || sky().visit?.heart !== undefined); n += 1) {
  if (n === stopAt) act(how);
  step(); draw();
  const now = look();
  const g = sky();
  const c = L.of('starfieldplus/whereabouts.ts').galaxyCameraOf(g, {});
  said.push({ n, arrive: g.visit?.arrive ?? 0, off: off(), ...now, jump: Math.abs(now.mean - was.mean), p: g.outer.p, turn: apart(view, c, 'f'), roll: apart(view, c, 'u') });
  view = { ...c };
  if (g.visit?.heart?.truly !== undefined && g.visit.arrive < 1) {
    // (As far out as the wheel has it from where one stood in the picture before: the step goes by that.)
    const values = O.galaxyValues(state, v), room = Number.isNaN(g.aim.r) ? Math.min(w, h) / 2 : g.aim.r;
    said.at(-1).over = g.outer.p - FR.outOf(g, g.visit, stood / FR.visitDistance(g, g.visit, values, room, 1), FR.zoomMost(g, g.visit, values));
  }
  stood = off();
  if (who && now.one > 0.35 && asked.length < 1) { asked.push(n); suspects(`picture ${n}, ${off().toExponential(2)} off, one ink over ${(now.one * 100).toFixed(0)}%`); }
  if (who && asked.length === 1 && now.one > 0.35 && g.visit?.arrive > 0.42) { asked.push(n); suspects(`picture ${n}, ${off().toExponential(2)} off, one ink over ${(now.one * 100).toFixed(0)}%`); }
  if (strip !== null && n % 20 === 0) png(path.join(__dirname, '../shots', strip, `${String(n).padStart(4, '0')}.png`), pixels, w, h, 1);
  was = now;
  if (stopAt > 0 ? n > stopAt + 300 : g.visit.arrive >= 1 && n > 60) break;
}
const top = said.reduce((a, s) => (s.one > a.one ? s : a)), leap = said.reduce((a, s) => (s.jump > a.jump ? s : a));
const name = `${kind} from ${from}${stopAt > 0 ? `, ${how} at picture ${stopAt}` : ''}, ${minutes} min, f ${f}, ${w}x${h}${layer ? `, ${layer}` : ''}, galaxy ${dot}`;
console.log(`PROBE ${name}: ${said.length} pictures; one ink at most ${(top.one * 100).toFixed(0)}% (${top.ink}) at picture ${top.n}, ${top.off.toExponential(2)} off; pictures over 20%: ${said.filter((s) => s.one > 0.2).length}; greatest leap of the light ${leap.jump.toFixed(1)} at picture ${leap.n}, ${leap.off.toExponential(2)} off; brightest ${Math.max(...said.map((s) => s.mean)).toFixed(0)}; the view turns at most ${Math.max(...said.map((s) => s.turn)).toFixed(2)}, rolls ${Math.max(...said.map((s) => s.roll)).toFixed(2)} degrees a picture`);
if (process.argv.includes('--json')) console.log(`JSON ${JSON.stringify({ name, pictures: said.length, arrived: said.at(-1).arrive, one: top.one, oneAt: top.n, leap: leap.jump, leapAt: leap.n, turn: Math.max(...said.map((s) => s.turn)), roll: Math.max(...said.map((s) => s.roll)), over: Math.max(...said.map((s) => s.over ?? -1)) })}`);
if (process.argv.includes('--all')) for (const s of said.filter((x, i) => i % 6 === 0 || x.jump > 8)) console.log(`ALL ${s.n} arrive ${s.arrive.toFixed(3)} off ${s.off.toExponential(2)} one ${(s.one * 100).toFixed(1)} ink ${s.ink} light ${s.mean.toFixed(1)} jump ${s.jump.toFixed(1)} black ${(s.black * 100).toFixed(0)} p ${s.p.toFixed(3)} turn ${s.turn.toFixed(2)} roll ${s.roll.toFixed(2)}`);
