/*
 * THE WHOLE WAY IN, roll by roll, from a galaxy whole to one sun, the pointer kept on that sun: what light and colour each roll has, which fall by more than a fifth, what a picture takes, and the five places as pictures.
 * Run: node Temp/galaxies-alive/way.cjs <out folder> --f 0.6 [--sides on,bare,suns,twice] [--kind spiral] [--nth 3] [--w 600 --h 323 --by 4] [--most 52]
 * `--stays 23`: what the suns that stay are handed at a roll.
 * `--red`: roll 23 with each thing that reddens taken away alone.
 * `--gives 0.62:0.23:1,0.7:0.25:1.4`: the ride once for each (the disc gives way from:to, the march so many times as bright), and what falls in each.
 * `--scale`: at rolls 14 to 20, the same eye with the flat disc alone and with the march alone, in both of its looks. `--back 18`: the hour held still, in past roll 18 and out again to it, and the two side by side.
 * `--parts`: is every part joined? The same ride with one part taken away at a time, dot for dot, and a line for each.
 * `on`: the way in (GALAXY ARMS and NEAR WAYS). `bare`: GALAXIES THAT LIVE without them. `suns`: `on` with every speck a sun. `back`: the same with all that is painted giving way.
 */
'use strict';
const path = require('node:path'), fs = require('node:fs'), { side, into, png } = require('../hearth/kit.cjs'), { dotBy } = require('./stills.cjs');
const ROOT = path.join(__dirname, '..', '..'), argv = process.argv.slice(2), opt = (n, or) => { const i = argv.indexOf(n); return i < 0 ? or : argv[i + 1]; };
const out = argv[0], f = Number(opt('--f', 0.45)), kind = opt('--kind', 'spiral'), nth = Number(opt('--nth', 3)), [w, h, by, most] = [Number(opt('--w', 600)), Number(opt('--h', 323)), Number(opt('--by', 4)), Number(opt('--most', 52))];
/** (The five places, by how far off the sun gone to is, in light-years; `whole`: where the galaxy is seven tenths of the picture wide.) */
const PLACES = [['1-whole', null], ['2-coast', 40000], ['3-between', 12000], ['4-neighbourhood', 4000], ['5-one-sun', 900]];
fs.mkdirSync(out, { recursive: true });

/** A part, and how it alone is taken away: by its own flag where it has one, else its one call is not made. */
const HL = 'starfieldplus/hearth-live.ts';
const PARTS = {
  'arms-clouds': { plant: [HL, '  drawClouds(pixels, w, h, camera,', '  if (w < 0) drawClouds(pixels, w, h, camera,'] },
  'arms-march': { plant: [HL, '      hazeNow(pixels, w, h, seen,', '      if (w < 0) hazeNow(pixels, w, h, seen,'] },
  'suns': { plant: [HL, 'if (own > 0) ARM_SUNS.in(', 'if (own < 0) ARM_SUNS.in('] },
  'band': { flag: 'band' },
  'disc': { plant: [HL, '        drawDisc(pixels, w, h, seen, own, look.dress', '        if (w < 0) drawDisc(pixels, w, h, seen, own, look.dress'] },
  'hearth-suns': { plant: [HL, 'if (share > 0) drawSuns(pixels,', 'if (w < 0) drawSuns(pixels,'] },
  'passing': { flag: 'pass' },
  'one-light': { plant: ['starfieldplus/draw-behind.ts', 'if (ask !== null) drawAmong(', 'if (w < 0) drawAmong('] },
  'light-ahead': { flag: 'light' },
  'dust': { flag: 'dust' },
};
const PARTS_RUN = argv.includes('--parts'), SCALE = argv.includes('--scale'), BACK = Number(opt('--back', 0));
const SCALES = [
  [HL, 'const deep = way.there * way.deep;', 'const deep = globalThis.__deep ?? way.there * way.deep;\n      globalThis.__seen = { there: way.there, deep, share, high: seen.y / own, far: Math.hypot(seen.x, seen.y, seen.z) / own };'],
  ['starfieldplus/posts-haze.ts', 'if (!ARMS.on) return { ...LOOK, white: 1 };', 'if (!ARMS.on || globalThis.__plain) return { ...LOOK, white: 1 };'],
];
// (By a told clock, so that two rides are the same to the dot and only the part taken away is other.)
// (The page's own clock by the told time, 16.7 ms a step, or a quick computer saw the clouds half up; what a picture takes is timed by the computer's.)
let tick = 1000;
const REAL = () => Number(process.hrtime.bigint()) / 1e6;
performance.now = () => (tick += 0.001);

/** What reddens a picture, each taken away alone. */
const REDS = {
  'as-it-is': [],
  'no-age-on-the-disc-inks-of-the-suns-that-stay': [[HL, 'const inks = inksAt((n) => dye(ask.palette, n), age, look.kind', 'const inks = inksAt((n) => dye(ask.palette, n), 0, look.kind']],
  'no-age-on-their-heat': [[HL, '64 * (1 - 0.5 * Math.min(1, ask.age)), 0.25', '64, 0.25']],
  'their-own-ink-alone': [[HL, '0.25 + 0.65 * grown, share', '1, share']],
  'no-age-on-the-grains': [['starfieldplus/draw-behind.ts', 'const ARMS = { cool: 0.5, fade: 0.55,', 'const ARMS = { cool: 0, fade: 0,']],
};
// (`--rise`: how the suns that stay end, and what the band gives for each share of it, roll by roll; is the sun gone to in the middle; and is a hand free.)
const RISE = argv.includes('--rise'), FORCED = [0, 0.05, 0.1, 0.25, 0.5, 1];
const RISES = [
  ['starfieldplus/draw-last.ts', 'const banded = stepSkyBand(f) * (1 - bandNow.stays ** RISES);', 'const own = stepSkyBand(f) * (1 - bandNow.stays ** RISES), banded = globalThis.__band !== undefined && f.state.visit && !f.state.visit.heart && f.state.portrait?.skyField && f.state.age !== undefined ? globalThis.__band : own;\n  globalThis.__banded = own; globalThis.__airy = f.airy;'],
  [HL, '  const { grown } = look;\n', '  const { grown } = look;\n  globalThis.__stays = { share, keeps: look.keeps };\n'],
];
const COLD = [['starfieldplus/posts-haze.ts', 'P.set([COLD_NEAR.from, 1 / (COLD_NEAR.full - COLD_NEAR.from), COLD_NEAR.floor], 51);', 'const c = globalThis.__cold ?? [COLD_NEAR.from, COLD_NEAR.full, COLD_NEAR.floor];\n  P.set([c[0], 1 / (c[1] - c[0]), c[2]], 51);']];
const NOSTAYS = ['starfieldplus/draw-behind.ts', 'if (ask !== null) drawAmong(', 'if (w < 0) drawAmong('];
let TREE = ROOT;
const MARCHES = argv.includes('--march');
function ride(which, sunAt, tried = null) {
  tick = 1000;
  const part = PARTS[which];
  const me = side(TREE, { f, hour: 900, w, h, hearth: true, plants: MARCHES ? (which === 'nomarch' ? [...RISES, ...COLD, PARTS['arms-march'].plant] : [...RISES, ...COLD]) : RISE ? (which === 'nostays' ? [...RISES, NOSTAYS] : RISES) : REDS[which] ? REDS[which] : SCALE ? SCALES : part?.plant ? [part.plant] : opt('--stays', '') ? [[HL, '  const { grown } = look;\n', '  const { grown } = look;\n  globalThis.__stays = { share, grown, keeps: look.keeps, tells: look.tells, young: ask.young, age: ask.age, gas: ask.gas, own: look.suns?.length };\n']] : [] });
  let hour = null;
  // (`back`: all that is painted standing back, to set beside what is kept.)
  if (which === 'back') Object.assign(me.L('starfieldplus/sky-band.ts').GIVES_WAY, { armSuns: true, bandPoints: true, passing: true });
  if (part?.flag) me.L('starfieldplus/near-ways.ts').NEAR_WAYS[part.flag] = false;
  if (tried) { Object.assign(me.L(HL).GIVES, { from: tried[0], to: tried[1] }); me.L('starfieldplus/posts-haze.ts').MARCH.lift = tried[2]; }
  me.L('cyclical/galaxies-switch.ts').GALAXIES_LIVE.on = true;
  if (which === 'bare') { me.L('starfieldplus/arms.ts').ARMS.way = false; me.L('starfieldplus/near-ways.ts').NEAR_WAYS.on = false; }
  if (which === 'suns' || which === 'back') me.L('cyclical/suns-switch.ts').SUNS.on = true;
  // (The band's sky is made on a thread of its own on the page: here in this one, and it answers as late as a real one would.)
  const late = [];
  const BH = me.L('starfieldplus/band-helper.ts'), make = me.L('starfieldplus/band-make.ts').skySteps, field = me.L('cyclical/field.ts').fieldFor;
  BH.bandThread.start = () => { const it = { onmessage: null, onerror: null, terminate: () => { late.length = 0; }, postMessage: (m) => { late.length = 0; late.push({ left: 45, done: () => { const { of } = m, work = make(field(of.kind, of.seed, of.radius, of.stage), of.radius, of.x, of.y, of.z, of.age); let s = work.next(); while (s.done !== true) s = work.next(); it.onmessage?.({ data: { id: m.id, sky: s.value } }); } }); } }; return it; };
  // (The clouds' thread, answered by hand between two pictures, as `Temp/near-ways/kit.cjs` does: without it node showed no cloud at all.)
  const HLN = me.L('starfieldplus/nebula/helper.ts'), said = [], heard = []; let thread = null, hand = null;
  HLN.nebulaThread.start = () => { hand = HLN.makeHelper((m) => heard.push(m), () => tick); return (thread = { onmessage: null, onerror: null, onmessageerror: null, postMessage: (m) => said.push(structuredClone(m)), terminate: () => { said.length = 0; thread = null; } }); };
  const pump = () => { while (said.length > 0) hand.take(said.shift()); while (hand !== null && hand.more()) hand.goOn(); while (heard.length > 0 && thread !== null) thread.onmessage?.({ data: heard.shift() }); };
  const step = () => { tick += 1000 / 60; if (hour !== null) me.now = hour; me.step(); };
  const draw = () => { me.draw(); pump(); for (const one of late.slice()) if ((one.left -= 1) <= 0) { late.splice(late.indexOf(one), 1); one.done(); } };
  for (let k = 0; k < 4; k += 1) { me.step(); draw(); }
  const g = into(me, dotBy(me, kind, nth)), R = g.portrait.radius, W = me.L('starfieldplus/whereabouts.ts'), H = me.L('cyclical/hearth-map.ts');
  // (One sun of the disc, some half way out: the same in every side, for the galaxy is the same.)
  let sun = sunAt;
  if (sun === null) { const l = g.systems.map((s, k) => [k, s]).filter(([, s]) => { const r = Math.hypot(s.x, s.z) / R; return r > 0.35 && r < 0.6 && Math.abs(s.y) / R < 0.012 && s.planets.length > 1; }); sun = l[Math.floor(l.length * 0.7)]?.[0] ?? 0; }
  const lum = (p) => 0.3 * (p & 255) + 0.5 * ((p >>> 8) & 255) + 0.2 * ((p >>> 16) & 255);
  const see = () => { let light = 0, colour = 0; for (const q of me.px) { const p = q || me.ground, r = p & 255, gr = (p >>> 8) & 255, b = (p >>> 16) & 255; light += lum(p) - lum(me.ground); colour += Math.max(r, gr, b) - Math.min(r, gr, b) - 4; } return [light / me.px.length, colour / me.px.length]; };
  const dist = () => { const c = W.galaxyCameraOf(g), s = g.systems[sun]; return [(Math.hypot(s.x - c.x, s.y - c.y, s.z - c.z) / R) * 50000, Math.round((2 * H.unitOf(kind, R) * c.focal) / Math.hypot(c.x, c.y, c.z))]; };
  const middle = () => { const c = W.galaxyCameraOf(g), s = g.systems[sun], d = [s.x - c.x, s.y - c.y, s.z - c.z], q = d[0] * c.fx + d[1] * c.fy + d[2] * c.fz; return q <= 0 ? 999 : Math.hypot(((d[0] * c.rx + d[1] * c.ry + d[2] * c.rz) * c.focal) / q, ((d[0] * c.ux + d[1] * c.uy + d[2] * c.uz) * c.focal) / q); };
  const aim = () => { const c = W.galaxyCameraOf(g), s = g.systems[sun], d = [s.x - c.x, s.y - c.y, s.z - c.z], q = d[0] * c.fx + d[1] * c.fy + d[2] * c.fz; if (q <= 0) return; const x = w / 2 + ((d[0] * c.rx + d[1] * c.ry + d[2] * c.rz) * c.focal) / q, y = h / 2 - ((d[0] * c.ux + d[1] * c.uy + d[2] * c.uz) * c.focal) / q; me.env.pointer = { x: Math.max(2, Math.min(w - 3, x)), y: Math.max(2, Math.min(h - 3, y)), down: false }; };
  const rolls = [];
  if (BACK) hour = me.now;
  for (let roll = 0; roll <= most; roll += 1) {
    if (roll > 0) { aim(); me.act('wheel-in'); }
    delete globalThis.__stays; delete globalThis.__banded;
    for (let j = 0; j < 90; j += 1) { step(); if (j % 3 === 2) draw(); }
    const took = []; for (let j = 0; j < 30; j += 1) { step(); const t = REAL(); draw(); took.push(REAL() - t); }
    took.sort((a, b) => a - b);
    const [ly, wide] = dist(), [light, colour] = see();
    if (String(roll) === opt('--stays', '')) { console.log(`STAYS at roll ${roll}: ${JSON.stringify(globalThis.__stays)}`); }
    rolls.push({ roll, ly, wide, light, colour, mid: took[15], long: took[29], px: me.px.slice(), eye: { ...W.galaxyCameraOf(g) }, keeps: globalThis.__stays?.keeps, stays: globalThis.__stays?.share, banded: globalThis.__banded, airy: globalThis.__airy, off: middle() });
    if (SCALE && roll >= 14 && roll <= 20) {
      const as = { ...globalThis.__seen }, say = [];
      for (const [name, deep, plain] of [['as it is', null, false], ['disc alone', 0, false], ['march alone', 1, false], ['march, plain look', 1, true], ['as it is again', null, false]]) {
        if (deep === null) delete globalThis.__deep; else globalThis.__deep = deep;
        globalThis.__plain = plain;
        for (let j = 0; j < 6; j += 1) draw();
        const [l, c] = see();
        say.push(`${name} ${l.toFixed(1)}/${c.toFixed(1)}`);
      }
      delete globalThis.__deep;
      globalThis.__plain = false;
      console.log(`SCALE roll ${roll}: ${ly.toFixed(0)} light-years, disc's share ${as.share?.toFixed(2)}, march's ${as.deep?.toFixed(2)}, eye ${as.high?.toFixed(3)} over the disc and ${as.far?.toFixed(3)} from its middle | light/colour: ${say.join(' | ')}`);
    }
    if (me.state.rung !== 'galaxy' || ly < (RISE ? 9 : PARTS_RUN ? 0.001 : 120)) break;
  }
  if (RISE && which === 'on') {
    const ahead = () => { const c = W.galaxyCameraOf(g); return [c.fx, c.fy, c.fz]; }, angle = (a, b) => Math.acos(Math.min(1, a[0] * b[0] + a[1] * b[1] + a[2] * b[2]));
    png(path.join(out, `f${Math.round(f * 100)}-arrived.png`), me.px, w, h, by);
    const was = ahead();
    me.env.pointer = { x: w / 2, y: h / 2, down: false };
    me.act('left'); me.act('left'); me.act('left');
    step(); draw(); const first = angle(was, ahead());
    for (let j = 0; j < 60; j += 1) { step(); if (j % 3 === 2) draw(); } const second = angle(was, ahead());
    for (let j = 0; j < 600; j += 1) { step(); if (j % 3 === 2) draw(); } const late = angle(was, ahead());
    png(path.join(out, `f${Math.round(f * 100)}-arrived-hand-turned.png`), me.px, w, h, by);
    console.log(`f${Math.round(f * 100)} hand, three turns left on arriving: the eye turned ${first.toFixed(3)} at the first step, ${second.toFixed(3)} a second later, ${late.toFixed(3)} eleven seconds later (radians)`);
  }
  if (BACK && rolls[BACK]) {
    const inn = rolls[BACK], last = rolls.length - 1;
    for (let roll = last - 1; roll >= BACK; roll -= 1) { me.act('wheel-out'); for (let j = 0; j < 90; j += 1) { step(); if (j % 3 === 2) draw(); } }
    for (let j = 0; j < 30; j += 1) { step(); draw(); }
    const eye = W.galaxyCameraOf(g), off = Math.hypot(eye.x - inn.eye.x, eye.y - inn.eye.y, eye.z - inn.eye.z) / R, turned = Math.max(Math.abs(eye.fx - inn.eye.fx), Math.abs(eye.fy - inn.eye.fy), Math.abs(eye.fz - inn.eye.fz));
    let dots = 0; for (let i = 0; i < me.px.length; i += 1) if (me.px[i] !== inn.px[i]) dots += 1;
    console.log(`BACK roll ${BACK}: from outside and from inside (${last} rolls in, ${last - BACK} out): the eye ${off.toFixed(5)} radii apart, turned ${turned.toFixed(5)}, ${dots} of ${w * h} dots differ, light ${inn.light.toFixed(1)} and ${see()[0].toFixed(1)}`);
    const two = new Uint32Array((2 * w + 4) * h).fill(0xff808080);
    for (let j = 0; j < h; j += 1) for (let i = 0; i < w; i += 1) { two[j * (2 * w + 4) + i] = inn.px[j * w + i] || 0xff050703; two[j * (2 * w + 4) + w + 4 + i] = me.px[j * w + i] || 0xff050703; }
    png(path.join(out, `f${Math.round(f * 100)}-roll-${BACK}-outside-left-inside-right.png`), two, 2 * w + 4, h, 2);
  }
  return { rolls, sun };
}

/** Every roll on one sheet, six across. */
function sheet(file, rolls) {
  const across = 6, down = Math.ceil(rolls.length / across), W = across * (w + 4), Hh = down * (h + 4), px = new Uint32Array(W * Hh).fill(0xff606060);
  rolls.forEach((r, n) => { const [x, y] = [(n % across) * (w + 4), Math.floor(n / across) * (h + 4)]; for (let j = 0; j < h; j += 1) for (let i = 0; i < w; i += 1) px[(y + j) * W + x + i] = r.px[j * w + i] || 0xff050703; });
  png(file, px, W, Hh, 1);
}

let picks = null, sun = null;
const age = `f${Math.round(f * 100)}`;
if (MARCHES) {
  // (The cold glow as it was, faded near by in three ways, and no march at all; and the band held at more than all of itself.)
  const VARIANTS = [['as-it-was', [0.08, 0.42, 1], null], ['cold-04-20', [0.04, 0.2, 0.12], null], ['cold-08-42', [0.08, 0.42, 0.12], null], ['cold-08-42-none', [0.08, 0.42, 0], null], ['band-1.5', [0.08, 0.42, 0.12], 1.5], ['band-2.5', [0.08, 0.42, 0.12], 2.5], ['band-4', [0.08, 0.42, 0.12], 4], ['no-march', [0.08, 0.42, 0.12], null]];
  let sunOf = null;
  for (const [name, cold, band] of VARIANTS) {
    globalThis.__cold = cold;
    if (band === null) delete globalThis.__band; else globalThis.__band = band;
    const got = ride(name === 'no-march' ? 'nomarch' : 'told', sunOf);
    sunOf = got.sun;
    const rolls = got.rolls.filter((r) => r.roll >= 19);
    console.log(`f${Math.round(f * 100)} ${name}: light from roll 19: ${rolls.map((r) => r.light.toFixed(2)).join(' ')}`);
    console.log(`f${Math.round(f * 100)} ${name}: colour from roll 19: ${rolls.map((r) => r.colour.toFixed(2)).join(' ')}`);
    for (const n of [21, 25, 28, 31]) if (got.rolls[n]) png(path.join(out, `f${Math.round(f * 100)}-march-${name}-roll-${n}.png`), got.rolls[n].px, w, h, by);
  }
  process.exit(0);
}
if (opt('--speed', '')) {
  // (Two trees by turns in one process on one computer: each roll's quicker of two rides. The pictures of the two set beside one another dot for dot.)
  const after = opt('--tree', ROOT), got = [], trees = [opt('--speed'), after, opt('--speed'), after];
  let sunOf = null;
  for (const tree of trees) { TREE = tree; const one = ride('on', sunOf); sunOf = one.sun; got.push(one.rolls); }
  const STRETCH = [['over 40,000', 4e4], ['40,000 to 12,000', 12e3], ['12,000 to 4,000', 4e3], ['4,000 to 1,000', 1e3], ['under 1,000', 0]];
  let above = Infinity;
  for (const [name, from] of STRETCH) {
    const at = got[0].map((r, n) => n).filter((n) => n > 12 && got[0][n].ly >= from && got[0][n].ly < above && got.every((g) => g[n]));
    above = from;
    if (!at.length) continue;
    const mean = (a, b) => at.reduce((s, n) => s + Math.min(got[a][n].mid, got[b][n].mid), 0) / at.length;
    const worst = (a, b) => Math.max(...at.map((n) => Math.min(got[a][n].mid, got[b][n].mid)));
    const differ = (a, b, n) => got[a][n].px.reduce((d, q, i) => d + (q !== got[b][n].px[i] ? 1 : 0), 0);
    const dots = Math.max(...at.map((n) => differ(0, 1, n))), control = Math.max(...at.map((n) => differ(0, 2, n))), top = at.find((n) => differ(0, 1, n) === dots);
    const two = new Uint32Array((2 * w + 4) * h).fill(0xff808080);
    for (let j = 0; j < h; j += 1) for (let i = 0; i < w; i += 1) { two[j * (2 * w + 4) + i] = got[0][top].px[j * w + i] || 0xff050703; two[j * (2 * w + 4) + w + 4 + i] = got[1][top].px[j * w + i] || 0xff050703; }
    png(path.join(out, `speed-f${Math.round(f * 100)}-under-${from}-roll-${top}-before-left-after-right.png`), two, 2 * w + 4, h, 2);
    console.log(`f${Math.round(f * 100)} speed, ${name}: the same tree twice differs in ${control} dots at the most; most differing roll ${top}`);
    console.log(`f${Math.round(f * 100)} speed, ${name} light-years (${at.length} rolls): ms a picture before ${mean(0, 2).toFixed(1)} (worst roll ${worst(0, 2).toFixed(1)}), after ${mean(1, 3).toFixed(1)} (worst ${worst(1, 3).toFixed(1)}); dots that differ, at the most ${dots} of ${w * h}`);
  }
  process.exit(0);
}
if (RISE) {
  const key = `f${Math.round(f * 100)}`, all = ride('on', null), none = ride('nostays', all.sun), at = {};
  for (const b of FORCED) { globalThis.__band = b; at[b] = ride('forced', all.sun).rolls; }
  delete globalThis.__band;
  console.log(`${key} roll ly | light: as it is, without the suns that stay, with the band's share held at ${FORCED.join(' ')} | keeps | the band's own share | sun off the middle (cells)`);
  for (const r of all.rolls) if (r.roll >= 20) console.log(`${key} ${r.roll} ${r.ly.toFixed(0)} | ${r.light.toFixed(2)} ${none.rolls[r.roll]?.light.toFixed(2)} ${FORCED.map((b) => at[b][r.roll]?.light.toFixed(2)).join(' ')} | ${r.keeps?.toFixed(3) ?? '-'} | ${r.banded?.toFixed(3) ?? '-'} ${r.airy?.toFixed(2) ?? '-'} | ${r.off.toFixed(1)}`);
  process.exit(0);
}
if (argv.includes('--red')) {
  let sunOf = null;
  for (const name of Object.keys(REDS)) {
    const got = ride(name, sunOf);
    sunOf = got.sun;
    const r = got.rolls[Math.min(23, got.rolls.length - 1)];
    png(path.join(out, `${age}-roll-23-${name}.png`), r.px, w, h, by);
    console.log(`${age} roll ${r.roll}, ${name}: light ${r.light.toFixed(1)}, colour ${r.colour.toFixed(1)}`);
  }
  process.exit(0);
}
if (opt('--gives', '')) {
  let sunOf = null;
  for (const text of opt('--gives').split(',')) {
    const got = ride('on', sunOf, text.split(':').map(Number));
    sunOf = got.sun;
    const falls = (key) => got.rolls.filter((r, n) => n > 12 && got.rolls[n - 1][key] > 2 && r[key] < 0.8 * got.rolls[n - 1][key]).map((r) => `${r.roll}(${(r[key] / got.rolls[r.roll - 1][key]).toFixed(2)})`).join(' ') || 'none';
    console.log(`${age} gives ${text}: light 13 on: ${got.rolls.slice(13).map((r) => r.light.toFixed(0)).join(' ')} | light falls ${falls('light')} | colour falls ${falls('colour')}`);
  }
  process.exit(0);
}
if (PARTS_RUN) {
  const all = ride('on', null), again = ride('on', all.sun);
  const differ = (a, b) => a.rolls.map((r, n) => { let d = 0; const o = b.rolls[n]; if (o) for (let i = 0; i < r.px.length; i += 1) if (r.px[i] !== o.px[i]) d += 1; return d; });
  console.log(`${age} control: the same ride twice differs in ${Math.max(...differ(all, again))} dots at the most (${all.rolls.length - 1} rolls)`);
  let dead = 0;
  const gone = {};
  for (const name of Object.keys(PARTS)) {
    const without = ride(name, all.sun);
    gone[name] = without.rolls;
    for (const n of opt('--stills', '').split(',').filter(Boolean).map(Number)) if (without.rolls[n]) png(path.join(out, `${age}-roll-${n}-without-${name}.png`), without.rolls[n].px, w, h, by);
    const d = differ(all, without), most = Math.max(...d), at = d.indexOf(most), seen = d.map((v, n) => [v, n]).filter(([v]) => v > 20).map(([, n]) => n);
    if (most === 0) dead += 1;
    console.log(most === 0 ? `${age} ${name}: CHANGES NOTHING at any roll` : `${age} ${name}: ${most} dots of ${w * h} differ at roll ${at} (${all.rolls[at].ly.toFixed(0)} light-years); more than 20 dots at rolls ${seen[0]} to ${seen[seen.length - 1]}, ${seen.length} of them`);
  }
  // (Whose the light is: how much less of it there is with a part taken away alone, roll by roll.)
  console.log(`${age} roll  light-years   all    ${Object.keys(PARTS).join('  ')}`);
  for (const key of ['light', 'colour']) for (let n = 13; n <= 34 && all.rolls[n]; n += 1) console.log(`${age} ${key.padEnd(6)} ${String(n).padStart(4)}  ${all.rolls[n].ly.toFixed(0).padStart(11)}  ${all.rolls[n][key].toFixed(1).padStart(5)}  ${Object.keys(PARTS).map((p) => (gone[p][n] ? (all.rolls[n][key] - gone[p][n][key]).toFixed(1) : '-').padStart(p.length)).join('  ')}`);
  process.exit(dead ? 1 : 0);
}
for (const which of opt('--sides', 'on,bare').split(',')) {
  const got = ride(which, sun);
  sun = got.sun;
  const near = (key, want) => got.rolls.reduce((best, r, n) => (Math.abs(Math.log(r[key] / want)) < Math.abs(Math.log(got.rolls[best][key] / want)) ? n : best), 0);
  picks ??= PLACES.map(([name, ly]) => [name, ly === null ? near('wide', 0.7 * w) : near('ly', ly)]);
  console.log(`\n== ${age} ${which}: sun ${sun}, ${got.rolls.length - 1} rolls`);
  console.log('roll  light-years   wide   light  colour    ms middle longest');
  got.rolls.forEach((r) => console.log(`${String(r.roll).padStart(4)}  ${r.ly.toFixed(0).padStart(11)}  ${String(r.wide).padStart(5)}  ${r.light.toFixed(1).padStart(6)}  ${r.colour.toFixed(1).padStart(6)}  ${r.mid.toFixed(1).padStart(8)} ${r.long.toFixed(1).padStart(7)}`));
  for (const key of ['light', 'colour']) {
    const falls = got.rolls.filter((r, n) => n > 0 && got.rolls[n - 1][key] > 2 && r[key] < 0.8 * got.rolls[n - 1][key]).map((r) => `${r.roll} (${got.rolls[r.roll - 1][key].toFixed(1)} to ${r[key].toFixed(1)}, ${r.ly.toFixed(0)} light-years)`);
    console.log(`${key} falls by more than a fifth at: ${falls.length ? falls.join('; ') : 'no roll'}`);
  }
  for (const [name, n] of picks) { const r = got.rolls[Math.min(n, got.rolls.length - 1)]; png(path.join(out, `${age}-${name}-${which}.png`), r.px, w, h, by); console.log(`  ${name}: roll ${r.roll}, ${r.ly.toFixed(0)} light-years`); }
  sheet(path.join(out, `${age}-all-rolls-${which}.png`), got.rolls);
  for (const n of opt('--stills', '').split(',').filter(Boolean).map(Number)) if (got.rolls[n]) png(path.join(out, `${age}-roll-${n}-${which}.png`), got.rolls[n].px, w, h, by);
}
