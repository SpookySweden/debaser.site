/*
 * THE DARK FROM ONE SIDE (docs/lanes/great-horizon-film/BRIEF.md, Proof). Each part is also seen red with its own planted fault.
 *   npm run checks -- --names check-omega-great-horizon.cjs     or: node Temp/check-omega-great-horizon.cjs [--part map|faults|faults-2|faults-3|same] [--main <a checkout of main>: every picture with the switch off is main's]
 */
'use strict';
const { side, HERE, SKY, clock } = require('./GREAT-HORIZON/side.cjs');
const { dived } = require('./GREAT-HORIZON/inside.cjs');
const arg = (name) => (process.argv.includes(`--${name}`) ? process.argv[process.argv.indexOf(`--${name}`) + 1] : null);
const [PART, MAIN] = [arg('part'), arg('main')];
let bad = 0;
let count = 0;
const claim = (ok, text) => { count += 1; if (!ok) bad += 1; console.log(`${ok ? 'ok  ' : 'FAIL'} ${text}`); };
const [w, h] = [SKY.w, SKY.h];
const differ = (a, b) => a.reduce((k, p, i) => k + (p !== b[i] ? 1 : 0), 0);
const swap = (name, from, to) => (file, source) => {
  if (!file.replace(/\\/g, '/').endsWith(name)) return source;
  if (source.split(from).length !== 2) throw new Error(`the plant has no place in ${name}: ${from}`);
  return source.replace(from, to);
};

/** The law and the slide on the map: what is wrong with it, by name (nothing: an empty list). */
function map(n, { great = {}, planted = null } = {}) {
  const faults = {};
  const fault = (name, text) => { faults[name] ??= text; };
  const s = side(HERE, { n, view: 'whole', from: 0.59, great, planted });
  const { D, state, e } = s;
  const cycle = state.cosmos.cycle;
  const { coast, joins } = D.drawnIn(cycle);
  const [LAST, TURN] = [e.lib('cyclical/rails.ts').LAST_SWALLOW, 0.6];
  const way = D.greatWay(cycle);
  const at = (x, y) => D.edgeDateAt(coast, x, y);
  // Dates: the least on the near side, at `from`; the most on the far; nowhere else does it begin.
  let [least, where, most] = [9, 0, 0];
  for (let y = 0; y <= 32; y += 1) for (let x = 0; x <= 64; x += 1) { const d = at(x / 64, y / 64); if (d < least) [least, where] = [d, x / 64]; most = Math.max(most, d); }
  const farX = way[0] < 0 ? 1 - 1e-6 : 0;
  if (Math.abs(least - D.GREAT.from) > 0.004 || Math.abs(where - (way[0] < 0 ? 0 : 1)) > 0.05 || most > LAST + 1e-9 || LAST - most > 0.006) fault('dates', `least ${clock(least)} at x ${where}, most ${clock(most)}`);
  for (let y = 0; y <= 16; y += 1) if (at(farX, y / 32) < 0.78) fault('dates', `the dark starts on the far side too: ${clock(at(farX, y / 32))}`);
  // Square to the way, no more than the bow and the reach.
  const room = D.farOf() * 0.05 + D.GREAT.reach * coast.spacing;
  for (let u = -0.4; u <= 0.4; u += 0.1) {
    let [a, b] = [Infinity, -Infinity];
    for (let v = -0.24; v <= 0.24; v += 0.02) { const [x, y] = [0.5 + u * way[0] - v * way[1], 0.25 + u * way[1] + v * way[0]]; if (x < 0 || x > 1 || y < 0 || y > 0.5) continue; const q = D.edgeWay(coast, x, y); a = Math.min(a, q); b = Math.max(b, q); }
    if (b - a > room) fault('straight', `at ${u.toFixed(1)} along, ${(b - a).toFixed(3)} of ${room.toFixed(3)}`);
  }
  // Every hole joins, and goes from the picture.
  const Rim = e.lib('cyclical/rim-look.ts');
  if ([...joins].some((j) => !(j <= LAST)) || [...Rim.goesOf(cycle)].some((g) => !(g <= LAST))) fault('holes', 'a hole is spared');
  const band = Rim.bandAt(cycle, 0.7);
  for (let i = 0; i < cycle.matter.n; i += 1) if (cycle.by[i] === D.BY_EDGE && (band.from[i] < TURN || band.until[i] > cycle.swallow[i] + Rim.BAND.after + 1e-6)) fault('band', `galaxy ${i}`);
  // The slide: no speed at the turn, and only faster (to 50:00).
  if (typeof D.driftAt === 'function') {
    const speed = (f) => (D.driftAt(f + 1e-3) - D.driftAt(f)) / 1e-3;
    let was = speed(TURN);
    if (was > 0.12) fault('speed', `at the turn ${was.toFixed(3)} maps a cycle`);
    for (let f = TURN; f < 50 / 60; f += 0.005) { const now = speed(f); if (now < was - 1e-6) fault('speed', `slower at ${clock(f)}`); was = now; }
  }
  // The pictures: slid by whole cells against the same map unmoved; the emptied side; its end.
  const still = side(HERE, { n, view: 'whole', from: 0.59, great: { ...great, drift: 0 }, planted });
  for (const m of [38, 40.4, 42, 44, 46, 48]) {
    const f = m / 60;
    for (const one of [s, still]) for (let k = 14; k >= 0; k -= 1) one.at(f - k / 9000, null, k === 14 ? 4 : 2);
    const by = D.slideOf(cycle, f);
    const [nx, ny] = by.map((v) => Math.round(v * w));
    let [lit, added, beyond] = [0, 0, 0];
    const [from, to] = [SKY.top + 20, SKY.top + SKY.tall - 20];
    for (let y = from; y < to; y += 1) for (let x = 0; x < w; x += 1) {
      if (s.px[y * w + x] === 0) continue;
      lit += 1;
      const [ox, oy] = [x - nx, y - ny];
      if (ox < 0 || ox >= w) { beyond += 1; continue; }
      // (The dither stands on the screen, so a dotted ring's dots may sit a cell off.)
      let near = false;
      for (let dy = -1; dy <= 1 && !near; dy += 1) for (let dx = -1; dx <= 1 && !near; dx += 1) if (still.px[(oy + dy) * w + Math.min(w - 1, Math.max(0, ox + dx))] !== 0) near = true;
      if (!near) added += 1;
    }
    if (beyond > 0) fault('far side', `${beyond} cells lit at ${clock(f)} where the map has left`);
    // (The faint specks behind the web are bent anew as the holes go over them: a few in a hundred. The galaxies and the holes alone, below: none at all.)
    if (added > lit * 0.03) fault('slide', `${added} of ${lit} lit cells at ${clock(f)} are not the unmoved picture's`);
    for (let x = 0; x < w; x += 1) for (let y = from, run = 0; y < to; y += 1) {
      run = s.px[y * w + x] !== 0 && y > from && s.px[y * w + x] === s.px[(y - 1) * w + x] ? run + 1 : 0;
      if (run >= 12) fault('ruled', `a straight run at x ${x}, ${clock(f)}`);
    }
    // (A ruled end: just within the last lit column the web is as thick as farther in. A soft one is thin there.)
    const lits = Array.from({ length: w }, (_, q) => { const x = nx < 0 ? w - 1 - q : q; let k = 0; for (let y = from; y < to; y += 1) if (s.px[y * w + x] !== 0) k += 1; return k; });
    const end = lits.findIndex((k) => k > 0);
    const mean = (a, b) => lits.slice(end + a, end + b).reduce((p, q) => p + q, 0) / (b - a);
    if (m > 38 && m < 47 && mean(0, 8) > 0.5 * mean(50, 90)) fault('ruled', `the far end stops at once at ${clock(f)}: ${mean(0, 8).toFixed(1)} lit cells a column at its rim, ${mean(50, 90).toFixed(1)} farther in`);
  }
  // The galaxies and the holes alone (no light from behind the web): not one cell more than the unmoved picture's.
  const alone = (file, source) => {
    const kept = planted === null ? source : planted(file, source);
    if (!file.replace(/\\/g, '/').endsWith('cyclical/sim.ts')) return kept;
    const told = kept.replace("  if (DARK.look !== 'goo') drawUnseen(", '  if (false) drawUnseen(').replace("  if (state.detail !== 'low') drawBent(", '  if (false) drawBent(');
    if (told.split('if (false) draw').length < 3) throw new Error('sim.ts: the light behind the web is drawn elsewhere now');
    return told;
  };
  const [one, two] = [great, { ...great, drift: 0 }].map((g) => side(HERE, { n, view: 'whole', from: 0.6, great: g, planted: alone }));
  for (const m of [39, 43, 46, 48]) {
    const f = m / 60;
    one.at(f); two.at(f);
    const [nx, ny] = D.slideOf(cycle, f).map((v) => Math.round(v * w));
    let added = 0;
    for (let y = SKY.top + 20; y < SKY.top + SKY.tall - 20; y += 1) for (let x = 0; x < w; x += 1) {
      const [ox, oy] = [x - nx, y - ny];
      if (one.px[y * w + x] === 0 || ox < 2 || ox >= w - 2) continue;
      let near = false;
      for (let dy = -2; dy <= 2 && !near; dy += 1) for (let dx = -2; dx <= 2 && !near; dx += 1) if (two.px[(oy + dy) * w + ox + dx] !== 0) near = true;
      if (!near) added += 1;
    }
    if (added > 0) fault('slide', `${added} cells of galaxies and holes at ${clock(f)} are not the unmoved picture's`);
  }
  return faults;
}
/** Pictures of the map with the switch on against off (or main): how many differ. */
function same(n, view, minutes, left, great = {}) {
  const a = left === null ? side(HERE, { n, view, from: minutes[0] / 60, great: { on: false } }) : side(left, { n, view, from: minutes[0] / 60 });
  const b = side(HERE, { n, view, from: minutes[0] / 60, great });
  let out = 0;
  for (const m of minutes) { for (let k = 3; k >= 0; k -= 1) for (const s of [a, b]) s.at(m / 60 - k / 9000, null); out += differ(a.px, b.px) > 0 ? 1 : 0; }
  return out;
}
/** The sky inside: the patch, its width, and that nothing has moved before the turn. */
function sky({ planted = null } = {}) {
  const faults = {};
  const s = dived(HERE, { n: 420, minutes: 10, from: 0.5, seat: { dot: 474 }, planted });
  const { e, state } = s;
  const G = e.lib('cyclical/great-sky.ts');
  const far = e.lib('starfieldplus/nightsky.ts').SMALL;
  const way = state.skyWay;
  const all = [];
  for (let k = 0; k < 4000; k += 1) { const y = 1 - (2 * (k + 0.5)) / 4000; const t = k * 2.399963; const r = Math.sqrt(1 - y * y); all.push({ x: r * Math.cos(t), y, z: r * Math.sin(t) }); }
  let was = Infinity;
  for (const f of [0.3, 0.55, 0.599, 0.62, 0.66, 0.7, 0.74, way.date, 0.8, 0.83, 0.844]) {
    const now = G.greatSky(state.cosmos.cycle, way, way.date, f, e.palette);
    if (now.half > 42 + 1e-9) faults.wide ??= `${(2 * now.half).toFixed(1)} degrees at ${clock(f)}`;
    let left = 0;
    all.forEach((g, k) => {
      const to = now.move(g, ((k * 0.618) % 1));
      if (to === null) return;
      left += 1;
      const a = (Math.acos(Math.min(1, to.x * way.x + to.y * way.y + to.z * way.z)) * 180) / Math.PI;
      if (f > 0.6 && a < Math.min(42, now.half) - 1e-6) faults.patch ??= `one ${a.toFixed(1)} degrees from the way at ${clock(f)}`;
      if (f <= 0.6 && (to.x !== g.x || to.y !== g.y || to.z !== g.z)) faults.before ??= `moved at ${clock(f)}`;
      if (Math.abs(Math.hypot(to.x, to.y, to.z) - 1) > 1e-6) faults.patch ??= 'a direction that is not one long';
    });
    if (f >= way.date && left > was) faults.after ??= `more of them at ${clock(f)}`;
    was = f >= way.date ? left : Infinity;
    if (f > 0.8449 && left > 0) faults.after ??= 'some left at the end';
  }
  // On the picture itself, in the way of seeing the site shows: the side the dark will come from is warmer, before anything moves.
  const [warm, plain] = [{}, { on: false }].map((great) => { const one = require('./GREAT-HORIZON/inside.cjs').inside(HERE, { n: 420, from: 0.41, great, planted }); one.at(25 / 60); return Uint32Array.from(one.px); });
  if (differ(warm, plain) === 0) faults.warm ??= 'no cell is warmer at 25:00';
  if (far.cells > 3) faults.big ??= 'one may be longer than the night sky allows';
  // The galaxy itself is not ended by the edge.
  s.at(way.date + 0.02, null);
  if (state.rung !== 'galaxy' || (state.dark ?? 0) > 0) faults.stays ??= `put out at ${clock(way.date + 0.02)}`;
  return faults;
}
const none = (faults, what) => claim(Object.keys(faults).length === 0, `${what}${Object.keys(faults).length ? `: ${JSON.stringify(faults)}` : ''}`);
const red = (faults, name, what) => claim(name in faults, `a planted fault is seen: ${what}${name in faults ? ` (${faults[name]})` : `, not seen (${JSON.stringify(faults)})`}`);

if (PART === null || PART === 'map') for (const n of [420, 460]) none(map(n), `universe ${n}: the dates, the straight edge, the holes, the slide and the far side hold`);
if (PART === null || PART === 'faults-3') {
  red(map(420, { planted: swap('drawing-in.ts', "const [dx, dy] = [px - W / 2, py - H / 2];", "const [dx, dy] = [px - W / 2 - (way[0] < 0 && px > 0.8 ? W : way[0] > 0 && px < 0.2 ? -W : 0), py - H / 2];") }), 'dates', 'the shortest way round left in the depth');
}
if (PART === null || PART === 'faults') {
  red(map(420, { planted: swap('cyclical/sim.ts', '  if (slid !== null) layFarEnd(', '  if (false) layFarEnd(') }), 'far side', 'the slide wrapped');
  red(map(420, { great: { driftPower: 0.8 } }), 'speed', 'speed at the turn');
  red(map(420, { planted: swap('drawing-in.ts', '(h === heaviest && !from ? Infinity', '(h === heaviest ? Infinity') }), 'holes', 'a hole spared as the heaviest');
}
if (PART === null || PART === 'faults-2') {
  red(map(420, { planted: swap('cyclical/sim.ts', 'const FAR_END = { soft: 0.1, grows: 4, wave: 0.35 };', 'const FAR_END = { soft: 0.002, grows: 4, wave: 0 };') }), 'ruled', 'a ruled end on the far side');
  red(sky({ planted: swap('great-sky.ts', 'half: 42,', 'half: 50,') }), 'wide', 'the patch grown past 84 degrees');
  red(sky({ planted: swap('great-sky.ts', "SEEING.layer !== 'natural'", 'true') }), 'warm', 'the warmer side never drawn');
  none(sky(), 'inside: none in the patch, never wider than 84 degrees, nothing moved before the turn, all thinned out by the end, and the galaxy stays');
}
if (PART === null || PART === 'same') for (const n of [420, 460]) for (const view of ['whole', 'rest']) {
  const moments = [15, 26, 33, 35.5, 35.98, 51.01, 54, 55.9, 57, 58.7, 60.4, 61, 63.5];
  const [early, late] = [moments.slice(0, 5), moments.slice(5)];
  const off = same(n, view, early, MAIN) + same(n, view, late, MAIN);
  claim(off === 0, `universe ${n}, ${view}: before 36:00 and from 51:00 to the end of the opening every picture is ${MAIN === null ? "the switch off's" : "main's"} (${off} of ${moments.length} differ)`);
  if (MAIN !== null) { const k = same(n, view, [25, 37, 42, 46, 49.5, 52, 57], MAIN, { on: false }); claim(k === 0, `universe ${n}, ${view}: with the switch off, every picture at every minute is main's (${k} differ)`); }
}
console.log(bad === 0 ? `ALL ${count} CLAIMS HOLD` : `${bad} of ${count} CLAIMS FAIL`);
process.exit(bad === 0 ? 0 : 1);
