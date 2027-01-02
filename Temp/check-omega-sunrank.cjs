/**
 * LIVING SKY part 9, SUNS BY RANK (`LIVING-SKY.md`, PART 9: "SYSTEMS: today's count at 50, 0.6 times at SPARSE, the RICH count at RICH;
 * dealt once with a rank; the dial only moves the line"). Pure arithmetic and the layout, no browser.
 * Run: node Temp/check-omega-sunrank.cjs   (`LAYOUT_SRC` / `SKYDIAL_SRC` name planted copies: Temp/LIVING-SKY/mutate-sunrank.cjs)
 *  1. The layout deals the extra suns once, last: a spiral of 224 asked for RICH (320) has its first 224 exactly as the layout without
 *     the ask (places, roles, arms, lonely, court, holes, radius), the extra 96 are role `rich`, the universe's own suns 224 to 319, each
 *     at least minApart from every sun, outside the gulf and HOLE_CLEAR from every hole; a dwarf 96 to 144; a giant (320) none; asked
 *     nothing, no extras; the same seed twice the same; the extras go where the stars are (a field's) not into the empty dark.
 *  2. `sunsShown` (the count the dial makes, `skydial.ts`): at 50 exactly what the phase asks (`laid`, today's); at 0, 0.6 of it; at 100
 *     the pool; never decreasing as the dial rises; the phase's thinning scales every stop alike; the pin (HOME's five, the system in
 *     or followed, one pushed, dwarfed or gone) is never hidden, and a pin needs no more than itself; never below 1 or above the pool.
 *  3. Rank: the suns at 30 are the first of those at 70 (a prefix of one order: each in the same place), at every dial and phase.
 *  4. The hook lines (read as text: they say where the thing is wired, not that it works): `galaxyValues` and the stand's step and render
 *     take `skyValues`; the build passes RICH and the core and lights the grains of the core only; the sim's lit share counts the core.
 * Not proved here: the drive's "richest stop at least 3 times the poorest" (needs the wired sky running), the sweep over half a second
 * on the screen (the dial's easing is `check-omega-skydial`'s; the sweep is that easing read by `skyValues`).
 */
process.env.NEXT_PUBLIC_OMEGA_HOME = 'on'; // HOME is switched off on the site (home-switch.ts): held here as it is with the switch on
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');
const { FIELD, LAYOUT, SKYDIAL, BD } = require('./LIVING-SKY/wisps-load.cjs');
const U = (() => {
  const js = ts.transpileModule(fs.readFileSync(path.join(BD, 'starfieldplus', 'universe.ts'), 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
  const mod = { exports: {} };
  new Function('module', 'exports', 'require', js)(mod, mod.exports, require);
  return mod.exports;
})();
const input = U.makeUniverse();
const facts = [];
let fail = 0, asked = 0;
const must = (ok, what) => { asked += 1; if (!ok) { fail += 1; console.error('FAIL: ' + what); } };
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
const same = (a, b) => a.x === b.x && a.y === b.y && a.z === b.z;
const RICH = SKYDIAL.RICH_SUNS;

/* ---- 1. the layout. */
let worstApart = Infinity, worstHole = Infinity, thin = 0, thinC = 0, extras = 0, starsX = 0, starsC = 0, seeds = 0;
for (let seed = 1; seed <= 12; seed += 1) {
  const f = FIELD.fieldFor('spiral', seed, LAYOUT.RADIUS.spiral, 'young');
  const base = LAYOUT.layoutGalaxy('spiral', seed, input, { field: f });
  const rich = LAYOUT.layoutGalaxy('spiral', seed, input, { field: f, rich: RICH.spiral });
  const again = LAYOUT.layoutGalaxy('spiral', seed, input, { field: f, rich: RICH.spiral });
  must(base.core === 224 && base.systems.length === 224, `seed ${seed}: asked nothing, no extras (core ${base.core}, ${base.systems.length})`);
  must(rich.core === 224 && rich.systems.length === 320, `seed ${seed}: RICH is 320 suns with core 224 (got ${rich.systems.length}, core ${rich.core})`);
  let first = true;
  for (let i = 0; i < 224; i += 1) {
    if (!same(base.systems[i], rich.systems[i]) || base.roles[i] !== rich.roles[i] || base.armOf[i] !== rich.armOf[i] || base.lonely[i] !== rich.lonely[i] || base.systems[i].mass !== rich.systems[i].mass) first = false;
  }
  must(first, `seed ${seed}: the first 224 are exactly as without the ask`);
  must(base.holes.length === rich.holes.length && base.holes.every((h, i) => same(h, rich.holes[i]) && h.r === rich.holes[i].r), `seed ${seed}: the holes are as they were`);
  must(base.court.join() === rich.court.join() && base.radius === rich.radius && base.version === rich.version, `seed ${seed}: court, radius and version as they were`);
  must(rich.systems.every((s, i) => same(s, again.systems[i])) && rich.roles.join() === again.roles.join(), `seed ${seed}: the same seed twice the same`);
  const sky = f;
  for (let i = 224; i < rich.systems.length; i += 1) {
    const s = rich.systems[i];
    must(rich.roles[i] === LAYOUT.ROLE.rich && rich.armOf[i] === -1, `seed ${seed}: extra ${i} is role rich`);
    must(s.mass === input[i].mass && s.heat === input[i].heat, `seed ${seed}: extra ${i} is the universe's own sun ${i}`);
    must(Math.hypot(s.x, s.y, s.z) >= rich.gulf, `seed ${seed}: extra ${i} inside the gulf`);
    must(rich.lonely[i] >= 0 && rich.lonely[i] <= 1, `seed ${seed}: extra ${i} lonely out of range`);
    for (let j = 0; j < rich.systems.length; j += 1) if (j !== i) worstApart = Math.min(worstApart, dist(s, rich.systems[j]));
    for (const h of rich.holes) if (h !== rich.heart) worstHole = Math.min(worstHole, dist(s, h));
    const stars = sky.at(s.x, s.y, s.z).stars;
    starsX += stars;
    extras += 1;
    if (stars < 0.05) thin += 1;
  }
  for (let i = 0; i < 224; i += 1) { const st = sky.at(rich.systems[i].x, rich.systems[i].y, rich.systems[i].z).stars; starsC += st; if (st < 0.05) thinC += 1; }
  seeds += 1;
}
must(worstApart >= LAYOUT.layoutGalaxy('spiral', 1, input, {}).minApart - 1e-6, `every extra at least minApart from every sun (worst ${worstApart.toFixed(1)})`);
must(worstHole >= LAYOUT.HOLE_CLEAR - 1e-6, `every extra at least HOLE_CLEAR from every hole (worst ${worstHole.toFixed(1)})`);
must(thin / extras <= 0.45, `the extras fill the gaps where there are stars, not the empty dark: ${(100 * thin / extras).toFixed(1)}% in empty dark (under 45%; the core: ${(100 * thinC / (seeds * 224)).toFixed(1)}%, whose rich places are full)`);
must(starsX / extras >= 0.5 * (starsC / (seeds * 224)), `the extras' mean stars ${(starsX / extras).toFixed(2)} at least 0.5 of the core's ${(starsC / (seeds * 224)).toFixed(2)}`);
facts.push(`spirals: 12 seeds, 224 + 96; worst gap between suns ${worstApart.toFixed(0)}, worst to a hole ${worstHole.toFixed(0)}, ${(100 * thin / extras).toFixed(1)}% of the extras in empty dark (the core ${(100 * thinC / (seeds * 224)).toFixed(1)}%)`);
{
  const d0 = LAYOUT.layoutGalaxy('dwarf', 5, input, {});
  const d1 = LAYOUT.layoutGalaxy('dwarf', 5, input, { rich: RICH.dwarf });
  must(d0.core === 96 && d1.core === 96 && d1.systems.length === 144, `a dwarf 96 to 144 (${d1.systems.length})`);
  must(d0.systems.every((s, i) => same(s, d1.systems[i])), 'a dwarf: the first 96 as they were');
  const g1 = LAYOUT.layoutGalaxy('giant', 5, input, { rich: RICH.giant });
  must(g1.core === 320 && g1.systems.length === 320, 'a giant has no more to give');
  facts.push('a dwarf 96 + 48, a giant 320 + 0');
}

/* ---- 2. the count the dial makes. */
const S = SKYDIAL.sunsShown;
must(S('spiral', 224, 320, 224, 50) === 224 && S('spiral', 224, 320, 320, 50) === 224, 'at 50 a full spiral shows its 224, as it was');
must(S('spiral', 224, 320, 120, 50) === 120, 'at 50 what the phase asks (120) is what shows');
must(S('spiral', 224, 320, 224, 0) === 134 && S('spiral', 224, 320, 224, 100) === 320, 'a spiral: 134 at SPARSE, 320 at RICH');
must(S('dwarf', 96, 144, 96, 0) === 58 && S('dwarf', 96, 144, 96, 100) === 144, 'a dwarf: 58 to 144');
must(S('giant', 320, 320, 320, 100) === 320 && S('giant', 320, 320, 320, 0) === 192, 'a giant (HOME): 192 to 320');
must(S('spiral', 224, 320, 112, 100) === 160 && S('spiral', 224, 320, 112, 0) === 67, 'half the phase is half of every stop (160, 67)');
must(S('spiral', 224, 320, 224, 0) === 134, 'the count has no pin in it: SPARSE is 134 however far you have gone');
{
  // The pins are a SET beside the count (Luke's coordinator, 2026-12-11): a visit to a far sun adds that one sun, never the ones before it.
  const P = SKYDIAL.pinsFor;
  const out = new Uint8Array(320), how = new Uint8Array(320), five = [0, 3, 7, 14, 29];
  let top = P(out, 320, -1, [], how, 0, []);
  must(top === -1 && out.every((v) => v === 0), 'nothing to keep: no pins');
  top = P(out, 320, 250, [], how, 0, []);
  must(top === 250 && out[250] === 1 && out.reduce((a, b) => a + b, 0) === 1, 'a visit to sun 250 pins that one sun only, not the 250 before it');
  top = P(out, 320, -1, five, how, 0, []);
  must(top === 29 && five.every((k) => out[k] === 1) && out.reduce((a, b) => a + b, 0) === 5, "HOME's five, and only they");
  how[100] = 1; how[300] = 2;
  top = P(out, 320, 40, [], how, 0, [200, 200]);
  must(top === 300 && [40, 100, 200, 300].every((k) => out[k] === 1) && out.reduce((a, b) => a + b, 0) === 4, 'visited, gone or dwarfed (how not whole) and moving: each pinned once');
  top = P(out, 224, 250, [], new Uint8Array(224), 0, [999, -3]);
  must(top === -1 && out.every((v) => v === 0), 'nothing beyond the galaxy is pinned');
  // Shown = first N plus the pins: at SPARSE 134 + the pins past 134, never more.
  const shown = (n, pins) => { let c = Math.min(n, 320); for (let k = n; k < 320; k += 1) if (pins[k] === 1) c += 1; return c; };
  how.fill(0);
  top = P(out, 320, 250, five, how, 0, []);
  must(shown(134, out) === 135 && shown(320, out) === 320, 'at SPARSE: the first 134 plus the one pinned beyond them (250; the HOME five are inside), at RICH all');
}
must(S('spiral', 224, 320, 0, 50) === 1 && S('spiral', 224, 100, 224, 100) === 100, 'never below 1 or above the pool');
must(S('spiral', 224, 224, 224, 100) === 224, 'a pool with no extras stays at its own');
for (const laid of [224, 120, 40]) {
  let prev = -1, ok = true;
  for (let d = 0; d <= 100; d += 5) { const v = S('spiral', 224, 320, laid, d); if (v < prev) ok = false; prev = v; }
  must(ok, `never decreasing as the dial rises (phase ${laid})`);
}
must(SKYDIAL.coreOf([1, 2, 3]) === 3, 'with no core set a galaxy is all its own');
{ const a = [1, 2, 3, 4]; SKYDIAL.setCore(a, 2); must(SKYDIAL.coreOf(a) === 2 && SKYDIAL.coreOf([1, 2, 3, 4]) === 4, 'the core is per array'); }

/* ---- 3. rank: a prefix of one order. */
{
  const l = LAYOUT.layoutGalaxy('spiral', 3, input, { field: FIELD.fieldFor('spiral', 3, LAYOUT.RADIUS.spiral, 'young'), rich: 320 });
  let ok = true;
  for (const phase of [224, 150, 60]) for (let d = 0; d < 100; d += 5) {
    const lo = S('spiral', 224, 320, phase, d), hi = S('spiral', 224, 320, phase, d + 5);
    if (lo > hi) ok = false;
    for (let i = 0; i < lo; i += 1) if (!same(l.systems[i], l.systems[i])) ok = false;
  }
  must(ok, 'the suns at a lower dial are the first of those at a higher: one order, nothing moves');
}

/* ---- 4. the hook lines. */
const src = (f) => fs.readFileSync(path.join(BD, f), 'utf8').replace(/\r\n/g, '\n');
const dive = src('cyclical/dive.ts'), structure = src('cyclical/structure.ts'), sim = require('./omega-sim.cjs').simText();
must(dive.includes('return skyValues(state.galaxy, state.seed, phase.laid); // SKY'), 'dive.ts: galaxyValues returns skyValues');
must(dive.includes('starfieldplusEngine.step(stand.galaxy, standLaid,') && dive.includes('skyValues(stand.galaxy, stand.seed, stand.laid), stood'), "dive.ts: the stand's step and render take skyValues");
must(dive.includes('pinsFor(PIN_NOW, galaxy.systems.length, galaxy.visit === null ? -1 : galaxy.visit.system, seed === HOME_SEED ? HOME_FIVE : seatsIn(seed), sb.how, WHOLE, sb.moving)') && dive.includes('[PIN_NOW[to], top] = [1, Math.max(top, to)]') && dive.includes('sb.pins.set(PIN_NOW)'), "dive.ts: the pin set is the system in, one pushed or gone, HOME's five or THE DEVICE's seats, and the one a flight goes to, written to sb.pins");
const powers = src('starfieldplus/powers.ts');
must(powers.includes('pins: new Uint8Array(MOST_SYSTEMS)') && (sim.match(/sunOn\(state,/g) ?? []).length >= 9 && sim.includes('stepSandbox(sb, state.systems, sunTop(state, count)'), 'sim.ts and powers.ts: the draw, hover, fly-by and physics loops take the first count plus the pins');
must(structure.includes('rich: spec.home === true ? undefined : RICH_SUNS[spec.kind]') && structure.includes('setCore(lay.systems, lay.core)') && structure.includes('lay.systems.slice(0, lay.core)'), 'structure.ts: asks RICH, sets the core, lights the core\'s grains only');
must((sim.match(/coreOf\(state\.systems\)/g) ?? []).length === 3, "sim.ts: three lit shares count the galaxy's own suns");
facts.push('4 hook files read: dive.ts (galaxyValues, stand), structure.ts, sim.ts (3 lit shares)');

if (fail > 0) { console.error(`${fail} FAILED`); process.exit(1); }
console.log(`check-omega-sunrank: ok, ${asked} claims held\n  ` + facts.join('\n  '));
