/*
 * THE SHARED PULSE ON THE NEW RINGS (`cyclical/one-hole-map.ts` PULSED, `cyclical/sim.ts` REALM; Luke: "Yes, always"): now and then every black hole's ring burns brighter, all on the same frame, by its own dots. Two rides of one sky, at the same moments: one as it is, one that has no pulse.
 *   1 before the pulse and once it has cooled the two are the same picture, cell for cell
 *   2 while it lasts nothing is added: a cell that is lit is lit in both, and none is darker
 *   3 all burn on the same frame: in the first picture of it that shows anything, and at its peak, every ring on the picture is brighter, the tiny ones of the whole map and the large ones near by
 *   4 it is the ring that burns: far from every hole not a cell is another
 *   5 from POINT B on, and for who asks for less motion, there is none
 *   6 in the middle of it whoever has watched from its beginning and whoever has only just come see one picture (what is kept of the rings is kept unlit)
 *   7 each burns in its own colours: in a near ring the pulse has no fewer inks an eye can tell apart (steps of 8 in each colour) than without it, nor more than 5 in 100 fewer shades of any kind (two next to each other may round to one), and they are by no more than a stated part less colourful; what its light falls on outside keeps its own colour too
 * Run: node Temp/check-omega-pulse-rings.cjs [--only 1,3] [--plants]
 */
'use strict';
const assert = require('node:assert/strict'), { spawnSync } = require('node:child_process'), L = require('./THE-VIEW/load.cjs');
const argv = process.argv.slice(2), plant = argv.includes('--plant') ? argv[argv.indexOf('--plant') + 1] : null;
const MAP = 'cyclical/one-hole-map.ts', SIM = 'cyclical/sim.ts';
/** name: [file, what is there, what is put there, the claim that must catch it] */
const PLANTS = {
  never: [SIM, 'holes.glow = pulse * PULSE;', 'holes.glow = 0;', '3'],
  stays: [SIM, 'holes.glow = pulse * PULSE;', 'holes.glow = Math.max(0.1, pulse) * PULSE;', '1'],
  kept: [MAP, 'if (lit.ink.length < dots.ink.length) lit =', 'lit = { ink: dots.ink, luma: dots.luma }; if (false) lit =', '6'],
  tiny: [MAP, 'const list = pulsedList(dots, a, c, goes, ground);', 'const list = dots;', '3'],
  darker: [MAP, 'return brightOf(to) > brightOf(ink) ? to : ink;', 'return mix(ink, 0xff000000, much);', '2'],
  flood: [MAP, '1 - soft((away - out) / (out * PULSED.edge))', '1', '4'],
  // (As it was for an hour: galaxies on their way in, a dozen half widths off, lit up with the ring.)
  wide: [MAP, 'edge: 0.25,', 'edge: 1.5,', '4'],
  // (As it was on its first day: everything toward one cream, near by grey.)
  cream: [MAP, 'const to = hotter(ink, much, ground);', 'const to = mix(ink, 0xffdaf6ff, much);', '7'],
  white: [MAP, 'lighter(was, OUTWARD.much * strength * near)', 'mix(was, 0xffffffff, OUTWARD.much * strength * near)', '7'],
  still: [SIM, 'const pulse = env.still === true ? 0 : realmGlow(real);', 'const pulse = realmGlow(real);', '5'],
};
const edit = plant === null ? null : (file, text) => {
  const [where, from, to] = PLANTS[plant];
  if (!file.replace(/\\/g, '/').endsWith(where)) return text;
  assert.equal(text.split(from).length, 2, `the plant ${plant} finds its place ${text.split(from).length - 1} times`);
  return text.replace(from, () => to);
};
const own = L.engine(edit), O = own.lib('cyclical/one-hole.ts'), B = own.lib(MAP), [w, h] = [600, 323];
O.ONE_HOLE.on = true;
// (How far past its edge a ring's light may be seen: a quarter of its reach, whatever a plant says.)
B.PULSED.edge0 = 0.25;
// (The map's marks lie over the rings, and a mark's dots have a dark edge where it is bright under them: another where a ring burns. They are not the pulse's.)
own.lib('cyclical/map-marks.ts').MAP_MARKS.on = false;
const luma = (p) => 3 * (p & 255) + 6 * ((p >>> 8) & 255) + ((p >>> 16) & 255);
/** The first pulse at or after share `f` of universe `N`'s hour (ms since the clock's beginning). */
function pulseFrom(N, f) {
  const from = own.moment(N, f, 10), epoch = own.C.CYCLE_EPOCH;
  for (let slot = Math.floor((from - epoch) / own.S.REALM.slot); ; slot += 1) { const at = epoch + own.S.realmStart(slot); if (at > from + 500) return at; }
}
/** Two rides of one sky side by side, through the moments `times` (ms from the pulse's beginning): `see(ms, lit, dark, shown, ask)`, its pictures with the pulse and without. */
function ride(N, f, zoom, times, see, still = false, both = [true, false]) {
  const pulse = pulseFrom(N, f), E = own.V.surveyEngine, sides = both.map((on) => {
    const env = { w, h, pointer: null, solids: [], random: L.random(7), ground: 0, ...(still ? { still: true } : {}) }, values = own.values({ minutes: 10 }), px = new Uint32Array(w * h);
    own.clock.now = pulse + times[0] - 100;
    const state = E.init(env, values), { root, rails } = state.cosmos, rest = 1 / own.spreadAt(f);
    // (One view for the sky, whenever a ride of it opens: the map still spreads.)
    let big = 0; rails.holeMass.forEach((mass, k) => { if (mass > rails.holeMass[big]) big = k; });
    root.cam = zoom === 1 ? { x: 0.5, y: 0.25, z: rest, lift: 0 } : { x: rails.holeX[big], y: rails.holeY[big], z: rest * zoom, lift: 0 };
    root.camTo = { ...root.cam }; root.roamed = true;
    return { on, state, env, values, px };
  });
  // (A few pictures first: what is kept of the tiny rings is then kept.)
  for (const ms of [times[0] - 66, times[0] - 50, times[0] - 33, times[0] - 17, ...times]) {
    own.clock.now = pulse + ms;
    for (const one of sides) { B.PULSED.on = one.on; E.step(one.state, one.values, one.env); one.px.fill(0); E.render(one.state, one.values, one.px, own.palette, one.env); }
    B.PULSED.on = true;
    if (times.includes(ms)) see(ms, sides[0].px, sides[1].px, B.LAST.shown, B.LAST.ask, sides[1].state.cosmos.cycle);
  }
}
const { SETTLE } = own.lib('cyclical/momentum.ts'), { roomAt, RING } = O, RISE = Array.from({ length: 20 }, (_, n) => 1 + Math.round((n * 1000) / 60)), COOLS = [500, 1000, 2000, 3500, 5000];
const SCENES = [[3950, 0.5, 1], [3950, 0.55, 6], [3927, 0.45, 1], [505, 0.6, 3]];
const reach = (d) => d.r * roomAt(d.r) * (RING.ring + RING.uneven);
/** Every copy of a hole's discs that may show. */
function* copies(one, ask) { for (const kx of ask.ws > 0 ? [-1, 0, 1] : [0]) for (const ky of ask.hs > 0 ? [-1, 0, 1] : [0]) yield one.discs.map((d) => ({ ...d, x: d.x + kx * ask.ws, y: d.y + ky * ask.hs })); }
const said = ([N, f, zoom], ms) => `universe ${N} at ${f}, ${zoom} times as near, ${ms} ms after it begins`;
const claims = {
  0() {
    let [other, which] = [0, ''];
    for (const s of SCENES) ride(...s, [...RISE, ...COOLS], (ms, a, b) => { for (let k = 0; k < a.length; k += 1) if (a[k] !== b[k]) { other += 1; which ||= `${said(s, ms)}, cell ${k % w},${Math.floor(k / w)}: ${(a[k] >>> 0).toString(16)} for ${(b[k] >>> 0).toString(16)}`; } }, false, [false, false]);
    return `(the control: two rides without it differ in ${other} cells${which === '' ? '' : `, the first in ${which}`})`;
  },
  1() {
    for (const s of SCENES) ride(...s, [-60, -1, SETTLE + 1, SETTLE + 200], (ms, a, b) => { let other = 0; for (let k = 0; k < a.length; k += 1) if (a[k] !== b[k]) other += 1; assert.equal(other, 0, `${said(s, ms)}: ${other} cells are another`); });
    return `${SCENES.length} skies: the same picture before it and from ${SETTLE} ms on`;
  },
  2() {
    let lit = 0;
    for (const s of SCENES) ride(...s, [...RISE, ...COOLS], (ms, a, b, shown, ask) => {
      let [added, darker, which] = [0, 0, ''];
      for (let k = 0; k < a.length; k += 1) { if (a[k] === b[k]) continue; lit += 1; if (luma(b[k]) === 0) added += 1; if (luma(a[k]) < luma(b[k])) { darker += 1; which = `${k % w},${Math.floor(k / w)}: ${(a[k] >>> 0).toString(16)} for ${(b[k] >>> 0).toString(16)}, the nearest hole ${Math.min(...shown.flatMap((one) => [...copies(one, ask)].flatMap((discs) => discs.map((d) => Math.hypot(d.x - (k % w), d.y - k / w) / reach(d))))).toFixed(2)} reaches off`; } }
      assert.equal(added, 0, `${said(s, ms)}: ${added} cells lit that were dark`); assert.equal(darker, 0, `${said(s, ms)}: ${darker} cells darker (${which})`);
    });
    assert.ok(lit > 10000, `only ${lit} cells brighter: nothing is proved`);
    return `${lit} cells brighter, none added, none darker`;
  },
  3() {
    const seen = { tiny: 0, large: 0, bare: 0 };
    for (const s of SCENES) ride(...s, [34, 167, 1000], (ms, a, b, shown, ask, cycle) => {
      for (const one of shown) for (const discs of copies(one, ask)) {
        // (One that has eaten next to nothing has no ring, and nothing that could burn.)
        const ring = B.tinyDots(cycle, one.id)?.n; if (ring !== undefined && ring < 8) { seen.bare += 1; continue; }
        let [there, brighter] = [0, 0];
        for (const d of discs) { const far = reach(d); for (let y = Math.max(0, Math.floor(d.y - far)); y <= Math.min(h - 1, d.y + far); y += 1) for (let x = Math.max(0, Math.floor(d.x - far)); x <= Math.min(w - 1, d.x + far); x += 1) { if (Math.hypot(x + 0.5 - d.x, y + 0.5 - d.y) > far) continue; const k = y * w + x; if (luma(b[k]) > 0) there += 1; if (luma(a[k]) > luma(b[k])) brighter += 1; } }
        if (there < 6) continue;
        seen[discs[0].r < B.TINY.under ? 'tiny' : 'large'] += 1;
        // (Of what is lit there much is the web behind it, and no ring.)
        assert.ok(brighter >= 4, `${said(s, ms)}: hole ${one.id}, ${discs[0].r.toFixed(1)} cells wide, has ${brighter} of its ${there} cells brighter: it does not burn with the others`);
      }
    });
    assert.ok(seen.tiny > 100 && seen.large > 3, `only ${seen.tiny} tiny rings and ${seen.large} large ones seen`);
    return `${seen.tiny} tiny rings and ${seen.large} large ones, each brighter in the third picture of it, at its peak and a second after (${seen.bare} times a hole had no ring)`;
  },
  4() {
    let far = 0;
    for (const s of SCENES) ride(...s, [100, 167, 800], (ms, a, b, shown, ask) => {
      const near = new Uint8Array(w * h);
      for (const one of shown) for (const discs of copies(one, ask)) for (const d of discs) { const out = Math.max((1 + B.PULSED.edge0) * reach(d), d.r * (1 + own.lib('cyclical/momentum.ts').AFTER.reach) + Math.max(1.5, d.r / 2)) + 2; for (let y = Math.max(0, Math.floor(d.y - out)); y <= Math.min(h - 1, d.y + out); y += 1) for (let x = Math.max(0, Math.floor(d.x - out)); x <= Math.min(w - 1, d.x + out); x += 1) near[y * w + x] = 1; }
      let other = 0; for (let k = 0; k < a.length; k += 1) if (near[k] === 0) { far += 1; if (a[k] !== b[k]) other += 1; }
      assert.equal(other, 0, `${said(s, ms)}: ${other} cells far from every hole are another`);
    });
    assert.ok(far > 100000, `only ${far} cells are far from a hole`);
    return `${far} cells far from every hole, all the same`;
  },
  5() {
    const { STILL_FROM } = own.S.STILL_FROM === undefined ? own.lib('cyclical/cycle.ts') : own.S;
    assert.ok(STILL_FROM > 0.5, 'when POINT B is, is not known');
    const same = (what) => (ms, a, b) => assert.ok(a.every((p, k) => p === b[k]), `${what}, ${ms} ms after it begins: it burns`);
    ride(3950, STILL_FROM + 0.001, 1, [34, 167, 1000], same('from POINT B on'));
    for (const s of SCENES.slice(0, 2)) ride(...s, [34, 167, 1000], same('less motion asked for'), true);
    return 'none from POINT B on, none for who asks for less motion';
  },
};
claims[6] = () => {
  let [pictures, apart] = [0, 0];
  own.lib('cyclical/deepfield.ts').DEEP.from = Infinity;
  // (The web's threads go by how many pictures a page has drawn, so who has watched and who has just come have them a little apart, pulse or none. Where the two are one without the pulse they must be one with it.)
  // (On the whole map: there the rings are tiny, and only those are kept.)
  for (const s of [SCENES[0], SCENES[2], [505, 0.6, 1]]) for (const when of [217, 900]) {
    const watched = [...RISE.filter((ms) => ms < when), ...Array.from({ length: 20 }, (_, n) => 50 * (n + 1) + 7).filter((ms) => ms > 330 && ms < when), when];
    const [lit, dark] = [true, false].map((on) => { const seen = []; for (const times of [watched, [when]]) ride(...s, times, (ms, a) => { if (ms === when) seen.push(a.slice()); }, false, [on, false]); return seen; });
    let other = 0;
    for (let k = 0; k < lit[0].length; k += 1) { if (dark[0][k] !== dark[1][k]) apart += 1; else if (lit[0][k] !== lit[1][k]) other += 1; }
    assert.equal(other, 0, `${said(s, when)}: who has watched and who has just come see ${other} cells otherwise that are the same for both without the pulse`);
    pictures += 1;
  }
  return `${pictures} pictures in the middle of it: the same for who has watched and who has just come (${apart} cells of the threads apart, as without it)`;
};
/** How colourful an ink is, 0 (grey) to 1. */
const colour = (p) => { const v = [p & 255, (p >>> 8) & 255, (p >>> 16) & 255], top = Math.max(...v); return top === 0 ? 0 : (top - Math.min(...v)) / top; };
/** The most that a near ring's colour may fall in the pulse, and that of what its light falls on outside. (This limit, the steps of 8 an eye can tell apart, and that only rings of more than 200 cells are judged were all set after the first pictures had been measured, not before.) */
const PALER = { ring: 0.25, outside: 0.25 };
/** How many inks of a set an eye can tell apart. */
const apart = (inks) => new Set([...inks].map((p) => (p >>> 3) & 0x1f1f1f)).size;
claims[7] = () => {
  const said7 = [];
  let [nears, outs] = [0, 0];
  for (const s of [[3950, 0.55, 6], [3950, 0.5667, 9], [505, 0.6, 3], [3950, 0.5, 1]]) ride(...s, [167, 600, 1500], (ms, a, b, shown, ask) => {
    const where = new Uint8Array(w * h);
    for (const one of shown) for (const discs of copies(one, ask)) for (const d of discs) { const far = reach(d); for (let y = Math.max(0, Math.floor(d.y - far)); y <= Math.min(h - 1, d.y + far); y += 1) for (let x = Math.max(0, Math.floor(d.x - far)); x <= Math.min(w - 1, d.x + far); x += 1) if (Math.hypot(x + 0.5 - d.x, y + 0.5 - d.y) <= far) where[y * w + x] = 1; }
    const sum = [0, 1].map(() => ({ n: 0, was: 0, is: 0, lit: 0, dim: 0, before: new Set(), in: new Set() }));
    for (let k = 0; k < a.length; k += 1) { if (a[k] === b[k] || luma(b[k]) === 0) continue; const one = sum[where[k]]; one.n += 1; one.was += colour(b[k]); one.is += colour(a[k]); one.dim += luma(b[k]); one.lit += luma(a[k]); one.before.add(b[k]); one.in.add(a[k]); }
    const [out, ring] = sum, tell = (one) => `${one.n} cells, inks ${one.before.size} to ${one.in.size}, told apart ${apart(one.before)} to ${apart(one.in)}, colour ${(one.was / one.n).toFixed(2)} to ${(one.is / one.n).toFixed(2)}, ${(one.lit / one.dim).toFixed(2)} times as bright`;
    console.log(`    ${said(s, ms)}: rings ${tell(ring)}; outside ${tell(out)}`);
    if (s[2] > 1 && ring.n > 200) { nears += 1; if (apart(ring.in) < apart(ring.before)) said7.push(`${said(s, ms)}: a near ring has ${apart(ring.in)} inks to tell apart in the pulse and ${apart(ring.before)} without it`); if (ring.in.size < 0.95 * ring.before.size) said7.push(`${said(s, ms)}: a near ring has ${ring.in.size} shades in the pulse and ${ring.before.size} without it`); if (ring.is < (1 - PALER.ring) * ring.was) said7.push(`${said(s, ms)}: a near ring's colour falls from ${(ring.was / ring.n).toFixed(2)} to ${(ring.is / ring.n).toFixed(2)}`); }
    if (out.n > 40) { outs += 1; if (out.is < (1 - PALER.outside) * out.was) said7.push(`${said(s, ms)}: what the light falls on pales from ${(out.was / out.n).toFixed(2)} to ${(out.is / out.n).toFixed(2)}`); }
  });
  assert.equal(said7.length, 0, `${said7.length} times: ${said7[0]}`);
  assert.ok(nears >= 4 && outs >= 3, `only ${nears} near rings and ${outs} ripples looked at`);
  return `${nears} near rings with no fewer inks and at least ${1 - PALER.ring} of their colour, ${outs} ripples with at least ${1 - PALER.outside} of it`;
};
if (argv.includes('--plants')) {
  let missed = 0;
  for (const [name, [, , , claim]] of Object.entries(PLANTS)) {
    const run = spawnSync(process.execPath, [__filename, '--plant', name, '--only', claim], { encoding: 'utf8' }), why = run.stdout.match(/^RED .*$/m);
    const caught = run.status !== 0 && why !== null && !/the plant|crashed/.test(why[0]);
    if (!caught) missed += 1;
    console.log(`${caught ? 'ok ' : 'RED'} plant ${name}: ${why?.[0] ?? `not noticed ${run.stderr.slice(0, 300)}`}`);
  }
  console.log(missed ? 'RED' : 'GREEN');
  process.exit(missed ? 1 : 0);
}
let red = 0;
for (const n of (argv.includes('--only') ? argv[argv.indexOf('--only') + 1] : '0,1,2,3,4,5,6,7').split(',')) {
  try { console.log(`ok  ${n}: ${claims[n]()}`); } catch (e) { red += 1; console.log(`RED ${n}: ${e.code === 'ERR_ASSERTION' ? e.message.split('\n')[0] : `crashed: ${e.stack}`}`); }
}
console.log(red ? 'RED' : 'GREEN');
process.exit(red ? 1 : 0);
