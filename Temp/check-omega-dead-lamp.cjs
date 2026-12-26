/**
 * A DEAD SUN'S LIGHT ON THE CLOUDS NEAR IT (app/lib/backdrops/cyclical/dead-lamps.ts; nebula/volume.ts guests), 2026-12-25:
 *   BOOK   how bright and when, from the book alone: nothing before it dies and after its shell has gone, nothing of a sun that ends another way, never more than a sixth of its height from one tick to the next, the heavier the
 *          ember the brighter, and on the scale of the clouds' own lamps (a sun like ours 0.076, one of 1,700 Suns 1.14)
 *   BIT    with no guest a cloud is lit to the last bit as by the code before it
 *   LIT    a dark cloud's side to it has the light, its far side hardly any
 *   SOFT   its hard light comes up out of nothing: next to no guest is next to no change, and no place leaps on the way up
 *   GOES   on the page: it comes and goes, and after it the cloud is as dark as before
 *   WAITS  a guest that comes while the helper is silent changes nothing in the picture that is up (NEBULA LOOK's find)
 *   NEAR   on the way in, from six of the cloud's sizes to within it, its light stays: never less of it than half of what it is from afar, and none is made up where there is no guest
 *   PAST   one you fly past or through on the way to a star beyond it has no more of its own light for a guest than without one (NEBULA LOOK's find)
 *   FAR    on the way in from outside, from five of its sizes to one and a half, the side the guest does not shine on is as it is without one
 *   FORE   one look tells of its light at a later hour too, and that is the light of a look made then (from outside and from within)
 *   TIMELY while the helper is silent its light goes on fading as it would by a look at each hour; and a picture kept ready, taken twice at one hour, is the same both times (NEBULA LOOK's find)
 *   SIDES  the same on the way out on four sides of the cloud, an unlit one beside it: no turn of the wheel takes it all, and outside nothing is left of the sky you stood in
 *   TRUE   in and out the glow is as red as it is from there, the sky painted anew from that very place: in all, in every field of the picture, and turning round on the way
 *   STILL  come to rest there, the red of the picture goes one way only and then stands: nothing dips or flares
 *   CLICKS the red glow stays from one turn of the wheel to the next, on the way in to the star and out again, in the real cloud with a weak lamp and a helper too slow to help (NEBULA LOOK's find: it went out in one click, 2026-12-25)
 *   BENT   one seen from aside of where it was looked at, and so laid as a piece of its own, fades with its lamp all the same (SHIPPER's question)
 *   SPREAD the ones kept ready go along with their lamp unseen, a little every picture, and are not brought to their hour in one go as they come up (NEBULA BODY's find)
 *   RESTS  after long at rest outside a cloud its sky for within is there as you come in, and not of an hour long gone (NEBULA LOOK's question)
 *   ENDS   a dark cloud that comes to its end while you stand in it goes with the sky round you: its light does not flare up once more
 *   EVEN   one light goes over into the other in small steps, evenly over the picture: no dot and no line of dots far from the hour it is, and at the end all of it is there (stripes, seen 2026-12-25)
 * Plants (--plants, or LAMP_PLANT=name): each red at its own claim.   node Temp/check-omega-dead-lamp.cjs [--only LIT,SOFT]
 */
'use strict';
const fs = require('node:fs'), os = require('node:os'), path = require('node:path'), { spawn, spawnSync } = require('node:child_process'), { loader } = require('./SPLIT-OMEGA/same-sky.cjs');
const LIB = 'app/lib/backdrops/', V = `${LIB}starfieldplus/nebula/volume.ts`, LIVE = `${LIB}starfieldplus/nebula/live.ts`, H = `${LIB}starfieldplus/nebula/helper.ts`, M = `${LIB}starfieldplus/nebula/march.ts`, KEPT = `${LIB}starfieldplus/nebula/kept.ts`, D = `${LIB}cyclical/dead-lamps.ts`;
const PLANTS = {
  strips: ['STRIPES', 'app/lib/backdrops/starfieldplus/nebula/kept.ts', 'export const COARSE = { finer: 1 };', 'export const COARSE = { finer: 0 };'],
  grey: ['STRIPES', 'app/lib/backdrops/starfieldplus/nebula/kept.ts', 'const fair = (k * 40503 + does * 25717) & 0xffff;', 'const fair = 32768;'],
  everyend: ['BOOK', D, 'if (end !== END.ring && end !== END.bared) return 0;', 'if (end === 99) return 0;'],
  atonce: ['BOOK', D, '* rises *', '* 1 *'],
  eats: ['BIT', V, '  const lamps = guests.length === 0 ? v.lamps : [...v.lamps, ...guests];', '  const lamps = [...v.lamps, { x: 0.9, y: 0, z: 0, heat: 1, power: 1e-6 }];'],
  everywhere: ['LIT', V, '* Math.exp(-sum * dust);', '* (l < own_ ? Math.exp(-sum * dust) : 1 + r2);'],
  leaps: ['SOFT', V, 'const [low, lowPale] = l < own_ ?', 'const [low, lowPale] = l < 99 ?'],
  stayslit: ['GOES', LIVE, "${stood.guests ?? ''}", ''],
  notasked: ['GOES', H, "${(guests ?? []).map((g) => `/${g.x},${g.y},${g.z},${g.heat},${g.power}`).join('')}", ''],
  pales: ['NEAR', LIVE, '** strengthOf(lent)', '** 2.6'],
  passes: ['PAST', LIVE, 'passedBy(near) ** OWN * paleBy(near) **', '(passedBy(near) * paleBy(near)) **'],
  asmade: ['FAR', KEPT, 'paleAt(off) ** ((OWN - 1) * lent * own)', '1'],
  palesround: ['NEAR', KEPT, 'OWN - (OWN - 1) * lent * (1 - own)', 'OWN * 4'],
  farside: ['GOES', KEPT, 'paleAt(off) ** ((OWN - 1) * lent * own)', '1'],
  allown: ['NEAR', M, 'sSky / (sLit + sGlow)', '1'],
  ofnow: ['WAITS', LIVE, 'guestsAt?.(tick / TICKS))', 'guestsAt?.(now.tick / TICKS))'],
  foretoldasnow: ['FORE', KEPT, 'if (c.later !== undefined) relit(told, c.later);', ''],
  skytoo: ['FORE', M, 'const sum = t.stays[k] + times * (1 - t.stays[k]);', 'const sum = times;'],
  lentasnow: ['FORE', KEPT, 'lentBy(c.v.guests, c.later)', 'lentBy(c.v.guests)'],
  ownsuns: ['FORE', M, 'sStays += own * stops * all * LOOK.light;', ''],
  allatonce: ['EVEN', KEPT, '    if (does <= did) continue;\n    const by = Math.round((65536 * (does - did)) / (rounds - did));', '    if (does <= did) continue;\n    const by = 65536;'],
  coarseatonce: ['EVEN', KEPT, '|| does <= did) continue;\n    const by = Math.round((65536 * (does - did)) / (rounds - did));', '|| does <= did) continue;\n    const by = 65536;'],
  inlines: ['EVEN', KEPT, 'for (let turn = 0; turn < SPREAD / RUN_OF; turn += 1) for (const y of shuffled(SPREAD)) out.push(', 'for (let y = 0; y < SPREAD; y += 1) for (let turn = 0; turn < SPREAD / RUN_OF; turn += 1) out.push('],
  forgets: ['SPREAD', LIVE, 'const gone = a.gone ?? 0;', 'const gone = p.turned; p.turned = p.part;'],
  unlikes: ['TIMELY', LIVE, 'lentAt(p.a.tick) * (1 - gone) + lentAt(to_.tick) * gone', 'lentAt(p.a.tick)'],
  fromthestar: ['CLICKS', LIVE, 'before.members = litByGuest(home) ? home.members : [];', 'before.members = [];'],
  fog: ['SIDES', LIVE, '(showsLeft(round) ? 0 : ', '('],
  atyourback: ['SIDES', LIVE, '!c.ahead || (c.view.shown', '(c.view.shown'],
  oneturn: ['SIDES', LIVE, 'const TURNS = 0.6;', 'const TURNS = 0;'],
  asitwas: ['TRUE', LIVE, 'const BEFORE_STAR = 0.25;', 'const BEFORE_STAR = 0.18;'],
  late: ['TRUE', LIVE, 'export const EDGE = { from: 0.72, to: 1.1 };', 'export const EDGE = { from: 0.95, to: 1.16 };'],
  lateflare: ['TRUE', LIVE, 'if (!near) v.waits = null;', 'if (false) v.waits = null;'],
  onesky: ['TRUE', LIVE, 'up === here ? there : byStar ? here : null', 'null'],
  edgebyclock: ['CLICKS', LIVE, '  if (!litNow(c)) return 1;\n', '  if (!litNow(c)) return 1;\n  if (c.off < 2) return c.off < 0.9 ? 1 : 0;\n'],
  starbyclock: ['CLICKS', LIVE, 'v.old === null || v.shown === null || before === undefined ||', 'v !== null ||'],
  atthestar: ['CLICKS', LIVE, 'const BEFORE_STAR = 0.25;', 'const BEFORE_STAR = 0.02;'],
  breathes: ['STILL', LIVE, 'const goal = up ? most : 0;', 'const goal = up ? (v.shown.a.round && !rolling(now) && now.now % 6 < 3 ? 0.4 * most : most) : 0;'],
  bentstays: ['BENT', KEPT, 'this.under = t.under; this.over = t.over;', 'this.under = t.under.slice(); this.over = t.over.slice();'],
  inonego: ['SPREAD', LIVE, 'const part = Math.min(want, gone + dt / SWAP);', 'const part = want - gone > 0.6 ? want : gone;'],
  keptforgood: ['RESTS', LIVE, '(ageOf(a, now) <= OLD || (any && home', '(ageOf(a, now) <= OLD || (home'],
  notthere: ['RESTS', LIVE, '[homeReady(now, true), homeReady(now, true, before)]', '[homeReady(now), homeReady(now, false, before)]'],
  flares: ['ENDS', LIVE, 'if (within_) v.risen = 0;', ''],
  stands: ['TIMELY', LIVE, 'if (v.shown.b === null && v.shown.a.later !== undefined', 'if (v.shown.b === undefined && v.shown.a.later !== undefined'],
  notold: ['TIMELY', LIVE, 'const then = now.still || now.pace < 0 ? null : laterFor(v.members, tick);', 'const then = null as ReturnType<typeof laterFor>;'],
  oldair: ['GOES', M, '/${v.lightings ?? 0}`', '`'],
};
let ROOT = path.join(__dirname, '..'); const name = process.env.LAMP_PLANT;
if (process.argv.includes('--plants')) {
  const left = Object.keys(PLANTS); let bad = 0; const one = () => new Promise((done) => { const n = left.shift(); if (n === undefined) return done(false); const c = spawn(process.execPath, [__filename, '--only', PLANTS[n][0]], { env: { ...process.env, LAMP_PLANT: n } }); let out = ''; c.stdout.on('data', (d) => (out += d)); c.stderr.on('data', (d) => (out += d)); c.on('close', () => { const red = out.split('\n').find((l) => l.startsWith(`FAIL ${PLANTS[n][0]}`)); if (!red) bad += 1; console.log(`${red ? 'caught' : 'MISSED'} ${n}: ${(red ?? out.slice(-300)).slice(0, 260)}`); done(true); }); });
  void Promise.all([0, 1, 2, 3].map(async () => { while (await one()); })).then(() => process.exit(bad === 0 ? 0 : 1));
} else {
  if (name) { const [, file, from, to] = PLANTS[name], copy = fs.mkdtempSync(path.join(os.tmpdir(), 'dead-lamp-')); fs.cpSync(path.join(ROOT, 'app', 'lib'), path.join(copy, 'app', 'lib'), { recursive: true }); const s = fs.readFileSync(path.join(copy, file), 'utf8').replace(/\r\n/g, '\n'); if (s.split(from).length !== 2) throw new Error(`the plant finds no place: ${name}`); fs.writeFileSync(path.join(copy, file), s.replace(from, () => to)); ROOT = copy; process.on('exit', () => fs.rmSync(copy, { recursive: true, force: true })); }
  const FORE_MOST = 0.02;
  const only = process.argv.includes('--only') ? process.argv[process.argv.indexOf('--only') + 1].split(',') : null, wants = (n) => only === null || only.includes(n); let bad = 0;
  const claim = (n, good, said) => { if (!good) { bad += 1; console.error(`AssertionError: ${n}: ${said}`); } console.log(`${good ? 'ok  ' : 'FAIL'} ${n.padEnd(5)} ${said}`); };
  const L = loader(ROOT), VO = L.of('starfieldplus/nebula/volume.ts'), MK = L.of('starfieldplus/nebula/makers.ts'), DL = L.of('cyclical/dead-lamps.ts'), { END } = L.of('cyclical/sun-fate.ts'), TICK = 1 / 512, side = 48;
  const DARK = { kind: 'dark', seed: 1167491264, along: 0.6, long: 1.6, thick: 0.6, dusty: 1, lamps: [], sky: [0.4, 0.1, 0.2, 5200, 1] }, BIRTH = { kind: 'birth', seed: 3, along: 0.5, long: 1.5, thick: 0.5, dusty: 1, lamps: [{ x: 0.1, y: 0.25, z: 0, heat: 0.95, power: 1 }] };
  const GUEST = (power) => ({ x: 0.72, y: 0.05, z: -0.35, heat: 1, power }), block = (LL, m) => { const k = LL.of('starfieldplus/nebula/volume.ts'); return k.finish(LL.of('starfieldplus/nebula/makers.ts').makeNebula({ ...m, side })); }, lit = (v, age, guests) => { VO.finish(VO.lightVolume(v, age, () => true, guests)); return v; };
  if (wants('BOOK')) {
    const ends = [END.ring, END.bared, END.blast, END.fades, END.dark, END.ring], book = { end: Uint8Array.from(ends), dies: Int32Array.from(ends, () => 500), mass: Int32Array.from([1400, 1400, 9000, 900, 14000, 2400]) }, at = (k, step) => DL.heartNow(book, k, step / 1200), run = (k) => Array.from({ length: 60 }, (_, n) => at(k, 490 + (n * 1200) / 512));
    const [ring, heavy] = [run(0), run(5)], top = Math.max(...ring), step = Math.max(...ring.slice(1).map((v, n) => Math.abs(v - ring[n]))) / top, others = Math.max(...[2, 3, 4].flatMap(run)), out = [at(0, 499), at(0, 500), at(0, 500 + DL.SHINES + 1)];
    claim('BOOK', out.every((v) => v === 0) && others === 0 && step < 1 / 6 && Math.max(...heavy) > 1.3 * top && Math.abs(DL.lampOfLight(1) - 0.076) < 1e-9 && Math.abs(DL.lampOfLight(1700) - 1.14) < 0.03, `a ring's heart of 1.4 gives ${top.toFixed(2)} at its height, one of 2.4 ${Math.max(...heavy).toFixed(2)} (the hottest lamp 1.14); before, at and after ${out}; others ${others}; from a tick to the next ${step.toFixed(3)} of its height at most (0.167)`);
  }
  if (wants('BIT')) {
    const base = '601fe174d', git = (...a) => spawnSync('git', a, { cwd: path.join(__dirname, '..'), maxBuffer: 1e9 }); if (git('cat-file', '-e', `${base}^{commit}`).status !== 0) git('fetch', '-q', '--depth', '1', 'origin', 'claude/dots-glow-edge-held');
    const from = git('cat-file', '-e', `${base}^{commit}`).status === 0 ? base : 'FETCH_HEAD', old = fs.mkdtempSync(path.join(os.tmpdir(), 'dead-lamp-base-')), tar = git('archive', from, 'app/lib'); fs.writeFileSync(path.join(old, 'a.tar'), tar.stdout); spawnSync('tar', ['-xf', 'a.tar'], { cwd: old });
    const B = loader(old), VB = B.of('starfieldplus/nebula/volume.ts'); let other = 0, all = 0; for (const m of [DARK, BIRTH]) for (const age of [0.03, 0.4]) { const [a, b] = [block(L, m), block(B, m)]; VO.finish(VO.lightVolume(a, age)); VB.finish(VB.lightVolume(b, age)); for (const k of ['lit', 'hard', 'ways', 'falls', 'torn']) for (let i = 0; i < a[k].length; i += 1) { all += 1; other += Number(!Object.is(a[k][i], b[k][i])); } }
    fs.rmSync(old, { recursive: true, force: true }); claim('BIT', other === 0 && all > 5e5, `two clouds at two ages, ${all} numbers of their light: ${other} others than by the code before it`);
  }
  if (wants('LIT')) {
    const [v, w] = [lit(block(L, DARK), 0.03, [GUEST(1)]), lit(block(L, DARK), 0.03, [])], { m } = v, got = [[0, 0], [0, 0]]; let none = 0;
    for (let k = 0, at = 0; k < m; k += 1) for (let j = 0; j < m; j += 1) for (let i = 0; i < m; i += 1, at += 1) { const x = ((i + 0.5) / m) * 2 - 1; none = Math.max(none, w.lit[at * 2]); if (Math.abs(x) < 0.3 || Math.abs(x) > 0.8) continue; const h = got[x > 0 ? 0 : 1]; h[0] += v.lit[at * 2]; h[1] += 1; }
    const [near, far] = got.map(([s, n]) => s / n); claim('LIT', none === 0 && near > 0.3 && far < 0.2 * near, `with its heart on one side of a dark cloud that side has ${near.toFixed(2)}, the far one ${far.toFixed(3)} (a fifth); with none ${none}`);
  }
  if (wants('SOFT')) {
    const v = block(L, BIRTH), hard = (p) => { lit(v, 0.4, p > 0 ? [GUEST(p)] : []); return v.hard.slice(); }, off = (a, b) => a.reduce((s, x, i) => (i % 3 === 2 ? s : Math.max(s, Math.abs(Math.max(-1, Math.min(1, x)) - Math.max(-1, Math.min(1, b[i]))))), 0);
    const none = hard(0), first = off(hard(1e-4), none); const many = (a, b) => { let n = 0; for (let i = 0; i < a.length; i += 3) n += Number(Math.abs(Math.max(-1, Math.min(1, a[i])) - Math.max(-1, Math.min(1, b[i]))) > 0.5); return n / (a.length / 3); };
    // (By the ticks of its rise, eleven of them.)
    let [was, most] = [none, 0]; for (let k = 1; k <= 11; k += 1) { const t = k / 11, now = hard(1.2 * t * t * (3 - 2 * t)); most = Math.max(most, many(now, was)); was = now; }
    claim('SOFT', first < 0.01 && most < 0.1, `a guest of a ten-thousandth changes how stripped the gas is by ${first.toFixed(4)} at most (0.01); as it rises, from a tick to the next no more than ${(100 * most).toFixed(1)} in 100 places change by a quarter of the way or more (10)`);
  }
  if (wants('FORE')) {
    const KP = L.of('starfieldplus/nebula/kept.ts'), E = L.of('engine.ts'), inks = { eye: L.of('seeing/layers.ts').eyeOf('natural', Object.fromEntries(E.DYES.map((n, k) => [n, E.pixel(120 + ((k * 97) % 136), 60 + ((k * 57) % 196), 60 + ((k * 151) % 196))]))), ground: 0, expose: 1 }, of = (c) => (c & 255) + ((c >>> 8) & 255) + ((c >>> 16) & 255), said = []; let good = true;
    for (const [where, at, frames] of [['from outside', [0.6, 0.4, -2.2], [KP.outside(0.6, 0.4, -2.2, 110)]], ['from within', [0.3, 0.05, -0.3], KP.within(() => 24)]]) for (const [a, b, suns] of [[1, 0.5, 0], [0.6, 0.15, 0], [0.6, 0.15, 1]]) {
      const v = block(L, suns ? { ...DARK, lamps: [{ x: -0.35, y: 0.1, z: -0.3, heat: 0.4, power: 0.25 }] } : DARK);
      const look = (power, later) => { lit(v, 0.03, [GUEST(power)]); return frames.map((q) => VO.finish(KP.paint([{ v, on: [true], x: at[0], y: at[1], z: at[2], later }], q, inks))); }, now = look(a, b / a), then = look(b); let [all, off, stale] = [0, 0, 0];
      then.forEach((q, n) => q.over.forEach((c, k) => { all += of(c); off += Math.abs(of(c) - of(now[n].later.over[k])); stale += Math.abs(of(c) - of(now[n].over[k])); })); good &&= off < 0.5 * stale && off < FORE_MOST * all; said.push(`${where} ${a} to ${b}${suns ? ', a sun of its own burning' : ''}: off by ${((100 * off) / all).toFixed(1)} in 100, left as it was ${((100 * stale) / all).toFixed(1)}`); }
    claim('FORE', good, `what a look tells of a later hour against one made then: ${said.join('; ')} (half of that, and ${100 * FORE_MOST}, at most)`);
  }
  if (wants('EVEN')) {
    const KP = L.of('starfieldplus/nebula/kept.ts'), ink = (n) => (0xff << 24) | (n << 16) | (n << 8) | n, said = []; let good = true;
    for (const [w, h] of [[110, 110], [333, 333], [47, 47], [152, 152]]) { const tile = (n) => ({ w, h, under: new Int32Array(w * h).fill(ink(n)), over: new Int32Array(w * h).fill(ink(n)) }), a = tile(240), b = tile(48); let [at, far, lines] = [0, 0, 0];
      for (const to of [0.03, 0.05, 0.11, 0.2, 0.21, 0.5, 0.62, 0.97, 1]) { KP.turnSlowly(a, b, 8, at, to, 0); at = to; const want = 240 - 192 * to; let sum = 0; const slant = new Map(); a.over.forEach((c, o) => { const v = c & 255; sum += v; far = Math.max(far, Math.abs(v - want)); const q = ((o % w) * 7 + Math.floor(o / w) * 3) >> 3; for (const line of [q, `r${Math.floor(o / w)}`, `c${o % w}`]) { const s = slant.get(line) ?? [0, 0]; s[0] += v; s[1] += 1; slant.set(line, s); } }); for (const [, [s, n]] of slant) if (n > 40) lines = Math.max(lines, Math.abs(s / n - sum / (w * h))); }
      const done = a.under.every((c, o) => c === b.under[o]) && a.over.every((c, o) => c === b.over[o]); good &&= done && far < 192 / 8 + 3 && lines < 10; said.push(`${w} by ${h}: a dot ${far.toFixed(0)} from where it should be at most, a line ${lines.toFixed(1)}${done ? '' : ', NOT THERE AT THE END'}`); }
    claim('EVEN', good, `from 240 to 48 in eight rounds, unevenly told: ${said.join('; ')} (27 and 10 at most, and all of it there at the end)`);
  }
  if (wants('STRIPES')) {
    // (A coarse picture's dots are some five cells wide: turned in runs side by side they were level bars, and in small steps rounded one way the gas went grey: NEBULA LOOK, 2026-12-25.)
    const KP = L.of('starfieldplus/nebula/kept.ts'), [w, h] = [40, 40], ink = ([r, g, b]) => (0xff << 24) | (b << 16) | (g << 8) | r, [A, B] = [[40, 12, 20], [16, 9, 17]], tile = (c) => ({ w, h, under: new Int32Array(w * h).fill(ink(c)), over: new Int32Array(w * h).fill(ink(c)) }), a = tile(A), b = tile(B), said = []; let [at, good] = [0, true];
    // (A little in every picture, as the page does it: told in one go no step is small.)
    for (const to of [0.19, 0.45, 0.7]) { while (at < to) { const next = Math.min(to, at + 1 / 400); KP.turnSlowly(a, b, 8, at, next, 0); at = next; } const v = Array.from(a.over, (c) => c & 255), mean = [0, 8, 16].map((q) => a.over.reduce((z, c) => z + ((c >>> q) & 255), 0) / (w * h)), off = Math.max(...mean.map((m, k) => Math.abs(m - (A[k] + (B[k] - A[k]) * to)))); let [side, down] = [0, 0];
      for (let y = 0; y < h - 1; y += 1) for (let x = 0; x < w - 1; x += 1) { side += Math.abs(v[y * w + x + 1] - v[y * w + x]); down += Math.abs(v[(y + 1) * w + x] - v[y * w + x]); }
      const like = down > 0 ? side / down : 0; good &&= off < 0.25 && like > 0.7 && like < 1.4; said.push(`at ${to}: ${off.toFixed(2)} from its colour, ${like.toFixed(2)} times as unlike sideways as downward`); }
    claim('STRIPES', good, `a coarse picture on its way from one light to another: ${said.join('; ')} (0.25 at most; 0.7 to 1.4)`);
  }
  let SIDES_REAL = null;
  if (['GOES', 'NEAR', 'WAITS', 'PAST', 'FAR', 'TIMELY', 'ENDS', 'RESTS', 'SPREAD', 'BENT', 'CLICKS', 'SIDES', 'TRUE', 'STILL'].some(wants)) {
    // (`star`: the guest stands there, and the cloud's own suns are out.)
    const page = (making, star = null) => {
      const LL = loader(ROOT), Y = LL.of('starfieldplus/nebula/live.ts'), HP = LL.of('starfieldplus/nebula/helper.ts'), E = LL.of('engine.ts'), LY = LL.of('seeing/layers.ts'), line = []; Y.NEBULAE.on = true;
      HP.nebulaThread.start = () => { const answers = [], helper = HP.makeHelper((m) => answers.push(m), () => 0), it = { onmessage: null, onerror: null, terminate() {}, postMessage: (m) => line.push(() => { helper.take(structuredClone(m)); while (helper.more()) helper.goOn(); while (answers.length > 0) it.onmessage?.({ data: answers.shift() }); }) }; return it; };
      const own = star === null ? null : require('./NEBULAE/png.cjs').dyes(); // (By the site's own dyes there: what glows is red by those.)
      const [WW, HH] = [160, 90], palette = Object.fromEntries(E.DYES.map((n, k) => [n, own !== null ? E.pixel(...own(n).map((q) => Math.round(q * 255))) : E.pixel(120 + ((k * 97) % 136), 60 + ((k * 57) % 196), 60 + ((k * 151) % 196))])), sky = {}, p = { Y, LL, f: 0.4, now: 100, power: () => 0, px: null, camera: { x: 0, y: 0, z: -600, fx: 0, fy: 0, fz: 1, rx: 1, ry: 0, rz: 0, ux: 0, uy: 1, uz: 0, focal: 88 } };
      Y.standNebulae(sky, () => { const has = p.power(p.f) > 0; return { f: p.f, clouds: p.gone ? [] : [{ name: 'a', made: '8', making, x: 0, y: 0, z: 0, size: 150, ageAt: () => 0.03, changes: has, on: making.lamps.map(() => star === null), guests: has ? '+7' : '', guestsAt: (f) => (p.power(f) > 0 ? [star === null ? GUEST(p.power(f)) : { ...star, heat: 1, power: p.power(f) }] : []) }, ...(p.beside ?? [])] }; });
      p.draw = (dt = 1 / 60) => { p.now += dt; p.px = new Uint32Array(WW * HH); Y.drawNebulae(sky, p.px, WW, HH, p.camera, { eye: LY.eyeOf('natural', palette), inks: 'natural', ground: E.pixel(3, 7, 5), expose: 1, still: false, now: p.now, to: p.to ?? { x: 0, y: 0, z: 0 } }); let s = 0; for (const c of p.px) s += (c & 255) + ((c >>> 8) & 255) + ((c >>> 16) & 255); p.sides = [0, 0]; for (let i = 0; i < p.px.length; i += 1) p.sides[i % WW < WW * 0.42 ? 0 : i % WW > WW * 0.58 ? 1 : 0] += i % WW >= WW * 0.42 && i % WW <= WW * 0.58 ? 0 : (p.px[i] & 255) + ((p.px[i] >>> 8) & 255) + ((p.px[i] >>> 16) & 255); return s / (3 * WW * HH); };
      p.settle = (n = 420) => { let l = 0; for (let k = 0; k < n; k += 1) { l = p.draw(); while (!p.silent && line.length > 0) line.shift()(); } return l; }; return p;
    };
    if (wants('GOES')) {
      const p = page(DARK); p.camera.z = -330; const before = p.settle(), bare = p.sides; p.power = (f) => Math.max(0, 1 - Math.abs(f - (0.4 + 13 * TICK)) / (12 * TICK)); let top = 0, jump = 0, last = before;
      for (let k = 0; k <= 26 * 40; k += 1) { p.f = 0.4 + (k / 40) * TICK; const l = p.settle(1); top = Math.max(top, l); jump = Math.max(jump, Math.abs(l - last)); last = l; } const after = p.settle();
      // (And past its end at one go, as a hand on the time does.)
      p.f = 0.4 + 13 * TICK; const high = p.settle(), lit2 = p.sides; p.f = 0.6; const leapt = p.settle();
      claim('GOES', lit2[1] > 1.3 * bare[1] && Math.abs(lit2[0] - bare[0]) < 0.12 * bare[0] && Math.abs(leapt - before) < 0.01 * before && Math.abs(after - before) < 0.01 * before && jump < 0.12 * (top - before), `a dark cloud's picture is ${before.toFixed(2)} of 255 before, ${top.toFixed(2)} at its height (the side it stands on ${(lit2[1] / bare[1]).toFixed(2)} times as bright, over 1.3; the far one ${(lit2[0] / bare[0]).toFixed(2)}, within 0.12 of what it was), ${after.toFixed(2)} after it has gone (as before); ${high.toFixed(2)} and then past its end at one go ${leapt.toFixed(2)}; from a picture to the next ${jump.toFixed(3)} at most (${(0.12 * (top - before)).toFixed(3)})`);
    }
    if (wants('TIMELY')) {
      const fades = (f) => 10 ** (-(f - 0.4) / (13 * TICK)), none = page(DARK), p = page(DARK); for (const q of [none, p]) q.camera.z = -330; p.power = fades; const bare = none.settle(), first = p.settle(); p.silent = true; let worst = 0; const said = [];
      for (let on = 1; on <= 6; on += 1) { for (let k = 1; k <= 40; k += 1) { p.f = 0.4 + (on - 1 + k / 40) * TICK; p.settle(1); } if (on % 2) continue; const q = page(DARK); q.camera.z = -330; q.power = fades; q.f = 0.4 + on * TICK; const l = p.settle(1), true_ = q.settle(); said.push(`${on}: ${(l - bare).toFixed(2)} (${(true_ - bare).toFixed(2)})`); worst = Math.max(worst, Math.abs(l - true_) / (true_ - bare)); if (on === 6) worst = first - bare < 1.5 * (true_ - bare) ? 9 : worst; }
      // (Out to where the other of the two kept ready is up, and back, at one and the same hour.)
      const was = p.settle(90); for (let k = 1; k <= 240; k += 1) { p.camera.z = -330 - 570 * Math.sin((Math.PI * k) / 240); p.settle(1); } p.camera.z = -330; const again = p.settle(150);
      // (30: what is left of it is told by next to no light, a twentieth of a tone; gone over by the clock and not the lamp it was 44, as it was at first 253.)
      claim('TIMELY', worst < 0.3 && Math.abs(again - was) < 0.15 * (was - bare), `its helper silent, what a dying lamp adds to the picture, so many ticks on (and looked at anew then): at first ${(first - bare).toFixed(2)}; ${said.join('; ')}: ${(100 * worst).toFixed(0)} in 100 off at most (30); gone away from and come back to at the same hour ${(again - bare).toFixed(2)}, before ${(was - bare).toFixed(2)}`);
    }
    if (wants('CLICKS') || wants('SIDES') || wants('TRUE') || wants('STILL')) {
      // (The real cloud of galaxy 2, sun 20, with the hollow that sun ate in it while it burned; its lamp as weak as it is by then. Nothing new is painted on the way: a slow helper never gets one done between two turns of the wheel.)
      const REAL = (SIDES_REAL = { kind: 'dark', seed: 1167491264, along: 1.1780972450961724, long: 3.25, thick: 0.37083497659772247, dusty: 1, lamps: [{ x: 0.4757892130686323, y: -0.15351510210527392, z: -0.42112123292371567, heat: 0.9734889497796753, power: 1.04284455039518 }, { x: -0.30963441170288364, y: -0.016724790050926384, z: 0.23309466945563023, heat: 0.06094958032947033, power: 0.03979239677792132 }], sky: [0.341361326471332, -0.09333189919215971, -0.2314487365457131, 11342.35025112533, 1.1440531691253244] });
      const S = REAL.lamps[0], unit = (q) => { const l = Math.hypot(...q); return q.map((c) => c / l); }, yaw = Math.atan2(-S.x, -S.z) + 0.9, back = unit([-Math.sin(yaw) * Math.cos(0.35), Math.sin(0.35), -Math.cos(yaw) * Math.cos(0.35)]), [fx, fy, fz] = back.map((c) => -c), l = Math.hypot(fx, fz), p = page(REAL, { x: S.x, y: S.y, z: S.z }); p.power = () => 0.5; p.to = { x: 150 * S.x, y: 150 * S.y, z: 150 * S.z };
      const stand = (d) => Object.assign(p.camera, { x: 150 * (S.x + back[0] * d), y: 150 * (S.y + back[1] * d), z: 150 * (S.z + back[2] * d), fx, fy, fz, rx: fz / l, ry: 0, rz: -fx / l, ux: (-fx * fy) / l, uy: l, uz: (-fz * fy) / l }), red = () => { let s = 0; for (const c of p.px) s += Math.max(0, (c & 255) - ((c >>> 8) & 255)); return s / p.px.length; };
      /* (In twelve fields: the average hid that the glow came back as another patch, elsewhere on the picture; the coordinator's eye did not.) */
      const fields = () => { const s = new Array(12).fill(0), H = p.px.length / 160; for (let o = 0; o < p.px.length; o += 1) { const c = p.px[o]; s[Math.floor((Math.floor(o / 160) * 3) / H) * 4 + Math.floor((o % 160) / 40)] += Math.max(0, (c & 255) - ((c >>> 8) & 255)); } return s; }, seen = []; let trip = null;
      const stops = [1.3, 1.05, 0.85, 0.69, 0.55, 0.44, 0.36, 0.29, 0.23, 0.18, 0.15, 0.12], roll = (list) => { const out = []; let was = list[0]; for (const d of list) { for (let k = 1; k <= 24; k += 1) { stand(was + ((d - was) * k) / 24); p.settle(1); } p.settle(80); out.push(red()); trip.push(fields()); was = d; } return out; };
      stand(3.4); p.settle(1500); for (let k = 0; k <= 60; k += 1) { stand(3.4 - (2.1 * k) / 60); p.settle(1); } p.settle(500); p.silent = true; seen.push((trip = [])); const inward = roll(stops); p.silent = false; p.settle(900); p.silent = true; seen.push((trip = [])); const outward = roll([...stops].reverse());
      const [into, outOf] = seen.map((way) => Math.max(...way.slice(1).map((now, k) => Math.max(...now.map((v, n) => Math.abs(v - way[k][n]))) / Math.max(1, ...now, ...way[k]))));
      const drop = Math.min(...inward.slice(1).map((v, k) => v / inward[k])), jump = Math.max(...outward.slice(1).map((v, k) => v / Math.max(0.01, outward[k]))), say = (list) => list.map((v) => v.toFixed(1)).join(' ');
      claim('CLICKS', drop > 0.6 && jump < 1.8 && into < 0.4 && outOf < 0.4 && inward[0] > 2, `by single turns of the wheel in to a dead sun in its cloud, with no new look on the way, the red of the picture ${say(inward)}: from one stop to the next never under ${drop.toFixed(2)} of it (0.6); and out again ${say(outward)}: never over ${jump.toFixed(2)} times (1.8); of twelve fields of the picture none gains or loses more than ${into.toFixed(2)} of the reddest one's, in, and ${outOf.toFixed(2)}, out (0.4; a third while the glow was as it had been painted from one place, and it was 0.29 and 0.29 then: by the truth it grows and fades itself from turn to turn, see TRUE; 0.43 and 0.81 by the clock, till 2026-12-26)`);
    }
    if (wants('TRUE')) {
      // (A lamp that never fades, so what is unlike is not its age. The truth: that sky alone, with none of the picture from outside in it.)
      const REAL = SIDES_REAL, S = REAL.lamps[0], unit = (q) => { const l = Math.hypot(...q); return q.map((c) => c / l); }, yaw = Math.atan2(-S.x, -S.z) + 0.9, back = unit([-Math.sin(yaw) * Math.cos(0.35), Math.sin(0.35), -Math.cos(yaw) * Math.cos(0.35)]), [fx, fy, fz] = back.map((c) => -c), l = Math.hypot(fx, fz);
      const at = (d) => ({ x: 150 * (S.x + back[0] * d), y: 150 * (S.y + back[1] * d), z: 150 * (S.z + back[2] * d), fx, fy, fz, rx: fz / l, ry: 0, rz: -fx / l, ux: (-fx * fy) / l, uy: l, uz: (-fz * fy) / l }), made = () => { const p = page(REAL, { x: S.x, y: S.y, z: S.z }); p.power = () => 0.5; p.to = { x: 150 * S.x, y: 150 * S.y, z: 150 * S.z }; return p; };
      const reds = (q) => { const s = new Array(12).fill(0), H = q.px.length / 160; for (let o = 0; o < q.px.length; o += 1) { const c = q.px[o]; s[Math.floor((Math.floor(o / 160) * 3) / H) * 4 + Math.floor((o % 160) / 40)] += Math.max(0, (c & 255) - ((c >>> 8) & 255)); } return s; }, sum = (s) => s.reduce((a, v) => a + v, 0) / (160 * 90);
      const stops = [0.55, 0.44, 0.36, 0.29, 0.23, 0.18, 0.15, 0.12], truth = stops.map((d) => { const q = made(); for (const k of ['EDGE', 'RIM', 'ROUND_STAR']) Object.assign(q.Y[k], { from: 5, to: 6 }); Object.assign(q.camera, at(d)); q.settle(900); return reds(q); });
      const p = made(), roll = (list, was) => list.map((d) => { for (let k = 1; k <= 24; k += 1) { Object.assign(p.camera, at(was + ((d - was) * k) / 24)); p.settle(1); } p.settle(80); was = d; return reds(p); });
      Object.assign(p.camera, at(3.4)); p.settle(1500); for (let k = 1; k <= 60; k += 1) { Object.assign(p.camera, at(3.4 - (2.1 * k) / 60)); p.settle(1); } p.settle(500); p.silent = true; const inward = roll(stops, 1.3); p.silent = false;
      /* (At rest there, by half seconds: it was right as you came, went out in five seconds and flared up, and no claim saw it, for all looked at the stops.) */
      const rest = []; for (let k = 0; k < 30; k += 1) { rest.push(sum(reds(p))); p.settle(30); } p.settle(300); p.silent = true; const [dull, bright] = [Math.min(...rest), Math.max(...rest)].map((v) => v / sum(truth[7]));
      const outward = roll([...stops].reverse(), 0.12).reverse(); roll([0.23], 0.55); const there = roll([0.18, 0.15], 0.23), again = roll([0.18, 0.23], 0.15);
      const off = (way) => way.map((s, k) => sum(s) / sum(truth[k]) - 1), bad = (way) => way.map((s, k) => Math.max(...s.map((v, n) => Math.abs(v - truth[k][n]))) / Math.max(...truth[k])), [i, o, fi, fo] = [off(inward), off(outward), bad(inward), bad(outward)], near = (list, many) => Math.max(...list.slice(3).map(Math.abs)) <= many;
      const turned = Math.abs(sum(again[0]) / sum(there[0]) - 1), pc = (list) => list.map((v) => Math.round(100 * v)).join(' '), far = Math.max(...[...i.slice(0, 3), ...o.slice(0, 3)].map(Math.abs)), fields = Math.max(...fi, ...fo), own = truth.slice(1).map((s, k) => Math.max(...s.map((v, n) => Math.abs(v - truth[k][n]))) / Math.max(...s, ...truth[k]));
      claim('TRUE', near(i, 0.11) && near(o, 0.11) && far <= 0.16 && turned < 0.1 && fields < 0.3 && dull > 0.85 && bright < 1.15, `by a lamp that never fades, at ${stops.join(' ')} of the cloud's size from its star the red truly is ${truth.map((s) => sum(s).toFixed(1)).join(' ')}; coming in it is off by ${pc(i)} in 100, going out by ${pc(o)} (11 from 0.29 inward, 16 farther out; the site till 2026-12-26: 77 too much at the star, 32 too little on the way out); a field of twelve by ${pc(fi)} and ${pc(fo)} of the reddest (30), where from one stop to the next the truth itself changes by ${pc(own)}; turned round at 0.15, at 0.18 it is ${(100 * turned).toFixed(0)} in 100 other than on the way in (10); at rest at 0.12 for fifteen seconds it stays between ${dull.toFixed(2)} and ${bright.toFixed(2)} of what it truly is (0.85 to 1.15)`);
    }
    if (wants('STILL')) {
      // (By half seconds after coming to rest, with all the helper was asked on the way coming late, at once: every claim but this one looks at the stops, and a glow that goes out as one stands there is seen by none of them.)
      const REAL = SIDES_REAL, S = REAL.lamps[0], unit = (q) => { const l = Math.hypot(...q); return q.map((c) => c / l); }, yaw = Math.atan2(-S.x, -S.z) + 0.9, back = unit([-Math.sin(yaw) * Math.cos(0.35), Math.sin(0.35), -Math.cos(yaw) * Math.cos(0.35)]), [fx, fy, fz] = back.map((c) => -c), l = Math.hypot(fx, fz);
      const at = (d) => ({ x: 150 * (S.x + back[0] * d), y: 150 * (S.y + back[1] * d), z: 150 * (S.z + back[2] * d), fx, fy, fz, rx: fz / l, ry: 0, rz: -fx / l, ux: (-fx * fy) / l, uy: l, uz: (-fz * fy) / l }), red = () => { let s = 0; for (const c of p.px) s += Math.max(0, (c & 255) - ((c >>> 8) & 255)); return s / p.px.length; };
      const p = page(REAL, { x: S.x, y: S.y, z: S.z }); p.power = () => 0.5; p.to = { x: 150 * S.x, y: 150 * S.y, z: 150 * S.z }; Object.assign(p.camera, at(3.4)); p.settle(1500); let was = 3.4, good = true; const said = [];
      for (const [name, stops, rests] of [['by the star', [2, 1.3, 1.05, 0.85, 0.69, 0.55, 0.44, 0.36, 0.29, 0.23, 0.18, 0.15, 0.12], 30], ['0.18 from it, going out', [0.15, 0.18], 24], ['0.29', [0.23, 0.29], 24], ['0.44', [0.36, 0.44], 24]]) {
        p.silent = true; for (const d of stops) { for (let k = 1; k <= 24; k += 1) { Object.assign(p.camera, at(was + ((d - was) * k) / 24)); p.settle(1); } p.settle(40); was = d; } p.silent = false;
        const row = [red()]; for (let k = 0; k < rests; k += 1) { p.settle(30); row.push(red()); }
        let way = 0; for (let k = 1; k < row.length; k += 1) way += Math.abs(row[k] - row[k - 1]); const more = (way - Math.abs(row[row.length - 1] - row[0])) / Math.max(...row); good &&= more < 0.08; said.push(`${name} ${row.slice(0, 12).map((v) => v.toFixed(1)).join(' ')} ... ${row[row.length - 1].toFixed(1)}: ${(100 * more).toFixed(0)} in 100 there and back`);
      }
      claim('STILL', good, `come to rest, the red by half seconds: ${said.join('; ')} (8)`);
    }
    if (wants('SIDES')) {
      // (Out on four sides of it, once right through the cloud, where one turn of the wheel is a quarter of its size; a second, unlit one stands out there: with only that left round you the sky you had stood in rose again.)
      const REAL = SIDES_REAL, S = REAL.lamps[0], unit = (q) => { const l = Math.hypot(...q); return q.map((c) => c / l); }, said = []; let good = true;
      for (const [name, turn, up] of [['towards you', 0, 0.35], ['across', Math.PI / 2, 0.35], ['the far side', Math.PI, 0.35], ['up', 0, 1.3]]) {
        const yaw = Math.atan2(-S.x, -S.z) + 0.9 + turn, back = unit([-Math.sin(yaw) * Math.cos(up), Math.sin(up), -Math.cos(yaw) * Math.cos(up)]), [fx, fy, fz] = back.map((c) => -c), l = Math.hypot(fx, fz), aside = [fz / l, 0, -fx / l];
        const at = (d) => ({ x: 150 * (S.x + back[0] * d), y: 150 * (S.y + back[1] * d), z: 150 * (S.z + back[2] * d), fx, fy, fz, rx: fz / l, ry: 0, rz: -fx / l, ux: (-fx * fy) / l, uy: l, uz: (-fz * fy) / l }), offOf = (d) => Math.hypot(S.x + back[0] * d, S.y + back[1] * d, S.z + back[2] * d);
        const made = () => { const p = page(REAL, { x: S.x, y: S.y, z: S.z }); p.power = () => 0.5; p.to = { x: 150 * S.x, y: 150 * S.y, z: 150 * S.z }; const q = at(1.7 + (turn > 0 ? 1 : 0)); p.beside = [{ name: 'b', made: '8', making: { ...DARK, lamps: [], seed: 5 }, x: q.x + 130 * aside[0], y: q.y, z: q.z + 130 * aside[2], size: 150, ageAt: () => 0.03, changes: false, on: [], guests: '', guestsAt: () => [] }]; return p; };
        const p = made(), reds = (q) => { const s = new Array(12).fill(0), H = q.px.length / 160; for (let o = 0; o < q.px.length; o += 1) { const c = q.px[o]; s[Math.floor((Math.floor(o / 160) * 3) / H) * 4 + Math.floor((o % 160) / 40)] += Math.max(0, (c & 255) - ((c >>> 8) & 255)); } return s; }, sum = (s) => s.reduce((a, v) => a + v, 0) / (160 * 90);
        Object.assign(p.camera, at(4)); p.settle(1500); for (let k = 1; k <= 240; k += 1) { Object.assign(p.camera, at(4 * (0.12 / 4) ** (k / 240))); p.settle(1); } p.settle(1200); p.silent = true;
        const stops = []; let was = 0.12; for (let d = 0.12; d < 3.2 && offOf(d) < 2; d *= 1.25) { for (let k = 1; k <= 24; k += 1) { Object.assign(p.camera, at(was + ((d - was) * k) / 24)); p.settle(1); } p.settle(60); was = d; stops.push({ off: offOf(d), d, f: reds(p) }); }
        const step = stops.slice(1).map((s, k) => (stops[k].off < 1.16 ? Math.max(...s.f.map((v, n) => Math.abs(v - stops[k].f[n]))) / Math.max(1, ...s.f, ...stops[k].f) : 0)), outside = stops.filter((s) => s.off > 1.2 && s.d > 0.5), worst = Math.max(...step);
        const over = outside.map((s) => { const q = made(); Object.assign(q.camera, at(s.d)); q.settle(900); return sum(s.f) / Math.max(0.05, sum(reds(q))); });
        const all = stops.map((s) => sum(s.f)), lost = Math.max(...all.slice(1).map((v, k) => (all[k] - v) / Math.max(...all.slice(Math.max(0, k - 3), k + 1))));
        /* (Right through the cloud more than a third of a field goes in a turn, as it does farther out, with nothing going over: the glow itself is that much farther off.) */
        const [least, most] = [turn > 0 ? 0.68 : 0.5, 0.52], ok = worst < least && lost < most && Math.max(...over) < 1.5; good &&= ok; said.push(`${name}: ${stops.map((s) => `${sum(s.f).toFixed(1)}`).join(' ')} at ${stops.map((s) => s.off.toFixed(2)).join(' ')}; a field changes by ${worst.toFixed(2)} at most (${least}; before the glow went by the truth ${turn > 0 ? '0.65, and it was 0.59' : '0.42, and it was 0.37'}), a turn takes ${lost.toFixed(2)} of the red there was just before (${most}), and outside there is ${over.map((v) => v.toFixed(2)).join(' ')} times the red there is from there (1.5)`);
      }
      claim('SIDES', good, `out of it on four sides, the red by single turns of the wheel: ${said.join('; ')}`);
    }
    if (wants('BENT')) {
      // (Seen from aside of where it was looked at its depths are smoothed, and the page lays a piece of its own with the same dots, `kept.ts` `steady`: the light must go on in that one too.)
      const way = (q, k) => { const a = (0.75 * k) / 30; Object.assign(q.camera, { x: 330 * Math.sin(a), z: -330 * Math.cos(a), fx: -Math.sin(a), fz: Math.cos(a), rx: Math.cos(a), rz: Math.sin(a) }); }, fades = (f) => 10 ** (-(f - 0.4) / (13 * TICK));
      const fly = (power, from) => { const q = page(DARK); q.power = power; q.f = from; way(q, 0); q.settle(700); q.silent = true; for (let k = 1; k <= 30; k += 1) { way(q, k); q.settle(1); } q.settle(60); for (let k = 1; k <= 240; k += 1) { if (from === 0.4) q.f = 0.4 + (k / 40) * TICK; q.settle(1); } return q.settle(60); }, end = 0.4 + 6 * TICK;
      const [l, alike, none, stood] = [fly(fades, 0.4), fly(fades, end), fly(() => 0, end), fly(() => 1, end)], part = (l - none) / (alike - none);
      claim('BENT', Math.abs(part - 1) < 0.35 && stood - none > 1.8 * (alike - none), `a picture seen from aside while its lamp dies: after six ticks it adds ${part.toFixed(2)} of what it does in one that stood at that hour all along (within 0.35); with the lamp as at first it would be ${((stood - none) / (alike - none)).toFixed(2)}`);
    }
    if (wants('SPREAD')) {
      // (At rest far off while the lamp falls for six ticks, then in and out again: the ones kept ready come up.)
      const p = page(DARK), KP = p.LL.of('starfieldplus/nebula/kept.ts'); p.power = (f) => 10 ** (-(f - 0.4) / (13 * TICK)); p.camera.z = -900; p.settle(900); p.silent = true; let [most, all, dots] = [0, 0, 0]; const one = () => { const was = KP.PAINTED.turned; p.settle(1); most = Math.max(most, KP.PAINTED.turned - was); all += KP.PAINTED.turned - was; };
      for (let k = 1; k <= 3 * 140; k += 1) { p.f = 0.4 + (k / 140) * TICK; one(); } for (let k = 1; k <= 120; k += 1) { p.camera.z = -900 + (820 * k) / 120; one(); } for (let k = 1; k <= 120; k += 1) { p.camera.z = -80 - (400 * k) / 120; one(); }
      // (Beside one that has stood at the later hour all along, by the same way and with as little help, and one with no lamp: so only what was gone over is told apart.)
      const last = p.settle(120), alike = [page(DARK), page(DARK)].map((q, n) => { q.power = n === 0 ? p.power : () => 0; q.f = p.f; q.camera.z = -900; q.settle(900); q.silent = true; q.settle(420); for (let k = 1; k <= 120; k += 1) { q.camera.z = -900 + (820 * k) / 120; q.settle(1); } for (let k = 1; k <= 120; k += 1) { q.camera.z = -80 - (400 * k) / 120; q.settle(1); } return q.settle(120); }), part = (last - alike[1]) / (alike[0] - alike[1]);
      claim('SPREAD', all > 20_000 && most < 0.03 * all && Math.abs(part - 1) < 0.2, `what is kept ready goes along with its lamp: ${all} steps of its dots in ${6 * 70 + 240} pictures, ${most} in one at the most (3 in 100 of them); in and out again its lamp adds ${part.toFixed(2)} of what it does in one that stood at that hour all along (within 0.2)`); void dots;
    }
    if (wants('RESTS')) {
      const slow = (f) => 10 ** (-(f - 0.4) / (45 * TICK)), said = []; let good = true;
      /* (A look tells of eight ticks to come: silent for twelve, the light is that of four ago, 1.23 times as bright by this lamp; and a tenth, or two, for how it is measured.) */ for (const [name, on, answers, most] of [['30 ticks at rest outside', 30, 30, 1.2], ['the helper silent for the last 12 of them', 30, 18, 1.35]]) { const p = page(DARK), q = page(DARK), none = page(DARK), star = { x: 108, y: 7.5, z: -52 }, [cx, cy, cz] = [108, 7.5, -79]; /* (where the sky before the star was looked at, and all you see is that) */ p.power = q.power = slow; for (const k of [p, q, none]) k.to = star; p.camera.z = -420; p.settle(900);
        for (let k = 1; k <= on * 20; k += 1) { p.f = 0.4 + (k / 20) * TICK; p.silent = k > answers * 20; p.settle(1); } p.silent = true; for (let k = 1; k <= 90; k += 1) { Object.assign(p.camera, { x: (cx * k) / 90, y: (cy * k) / 90, z: -420 + ((420 + cz) * k) / 90 }); p.settle(1); } const l = p.settle(60), up = p.Y.NEBULAE_SEEN.sky;
        for (const k of [q, none]) { k.f = p.f; Object.assign(k.camera, { x: cx, y: cy, z: cz }); } const [there, bare] = [q.settle(900), none.settle(900)]; good &&= up && l - bare > 0.4 * (there - bare) && l - bare < most * (there - bare); said.push(`${name}: ${up ? '' : 'NO SKY ROUND YOU, '}${l.toFixed(2)} of 255, looked at anew there ${there.toFixed(2)}, with no lamp ${bare.toFixed(2)}: ${((l - bare) / (there - bare)).toFixed(2)} times (${most})`); }
      claim('RESTS', good, `then in, with no new look: ${said.join('; ')} (what the lamp adds, at least 0.4 times as much, and the sky round you up)`);
    }
    if (wants('ENDS')) {
      // (Seen from outside while the lamp is bright, then from within till it is next to out: its picture from outside has the light of then.)
      const p = page(DARK); p.power = (f) => 0.6 * 10 ** (-Math.max(0, (f - 0.4) / TICK - 10) / 1.5); p.camera.x = 108; p.camera.y = 7.5; p.camera.z = -330; let top = 0; p.settle(500); p.camera.z = -90; /* (right before the star, and near the cloud's skin: deeper in its own picture is not up) */ p.settle(500); for (let k = 1; k <= 17 * 40; k += 1) { p.f = 0.4 + (k / 40) * TICK; p.settle(1); } const before = p.settle(40); p.gone = true;
      let soon = 0; for (let k = 0; k < 240; k += 1) { const l = p.settle(1); top = Math.max(top, l); if (k === 45) soon = l; } const after = p.settle(60); claim('ENDS', top < 1.1 * before && soon < 0.1 * before && after < 0.05 * before, `standing in a dark cloud that comes to its end, a dead sun's lamp by it long out: ${before.toFixed(2)} of 255 before, ${top.toFixed(2)} at the most as it goes (a tenth more), ${soon.toFixed(2)} three quarters of a second on (a tenth: its own picture from outside took two seconds to go), ${after.toFixed(2)} after`);
    }
    if (wants('WAITS')) {
      const p = page(DARK); p.camera.z = -330; p.power = (f) => (f > 0.4 + 2 * TICK ? 1 : 0); const before = p.settle(); p.silent = true; p.f = 0.4 + 6 * TICK; /* (it comes after the hour the picture that is up was painted for) */ const waits = p.settle(60); p.silent = false; const then = p.settle();
      claim('WAITS', Math.abs(waits - before) < 0.005 * before && then > 1.05 * before, `a dark cloud's picture is ${before.toFixed(2)} of 255, ${waits.toFixed(2)} a second after a guest has come while the helper is silent (as before), and ${then.toFixed(2)} once it has answered`);
    }
    if (wants('PAST')) {
      const [a, b] = [page(DARK), page(DARK)]; b.power = () => 1; const said = []; for (const q of [a, b]) { q.to = { x: 0, y: 0, z: 4000 }; q.camera.z = -400; q.settle(); q.silent = true; } /* (in one flight, with only its picture from outside: where you stop, the sky round you is painted anew) */
      for (const off of [1.6, 1.2, 1, 0.8, 0.6]) { for (const q of [a, b]) { q.camera.z = -150 * off; q.draw(); } said.push([off, b.sides[0] / Math.max(0.01, a.sides[0]), a.sides[0]]); }
      claim('PAST', said.every(([, r]) => r < 1.25) && said.every(([, , own]) => own > 1000), `flown at toward a star beyond it, the side the guest does not shine on against the same without one: ${said.map(([o, r, own]) => `${o}: ${r.toFixed(2)} (of ${own.toFixed(2)})`).join('; ')} (1.25 at most)`);
    }
    if (wants('FAR')) {
      const [a, b] = [page(DARK), page(DARK)]; b.power = () => 1; const said = []; for (const off of [5, 4, 3.4, 3, 2.6, 2.3, 2, 1.7, 1.5]) { for (const q of [a, b]) { q.camera.z = -150 * off; q.settle(); } said.push([off, b.sides[0] / Math.max(0.01, a.sides[0])]); }
      claim('FAR', said.every(([, r]) => r < 1.2 && r > 0.85), `the side the guest does not shine on against the same without one, on the way in: ${said.map(([o, r]) => `${o}: ${r.toFixed(2)}`).join('; ')} (0.85 to 1.2)`);
    }
    if (wants('NEAR')) {
      const [a, b] = [page(DARK), page(DARK)]; b.power = () => 1; const said = []; let bright = null;
      for (const off of [6, 4, 3, 2, 1.6, 1.3, 1.1, 0.9, 0.6, 0.3]) { for (const q of [a, b]) { const back = [0.5, 0.15, -0.853], g = GUEST(1), [fx, fy, fz] = back.map((c) => -c), l = Math.hypot(fx, fz); Object.assign(q.camera, { x: 150 * (g.x + back[0] * off), y: 150 * (g.y + back[1] * off), z: 150 * (g.z + back[2] * off), fx, fy, fz, rx: fz / l, ry: 0, rz: -fx / l, ux: (-fx * fy) / l, uy: l, uz: (-fz * fy) / l }); q.to = { x: 150 * g.x, y: 150 * g.y, z: 150 * g.z }; } a.settle(260); b.settle(260); let [x, y, n] = [0, 0, 0]; const by = (c) => (c & 255) + ((c >>> 8) & 255) + ((c >>> 16) & 255); for (let i = 0; i < a.px.length; i += 1) { if (a.px[i] === 0 && b.px[i] === 0) continue; n += 1; x += by(a.px[i]); y += by(b.px[i]); } const more = (y - x) / (3 * Math.max(1, n)); bright ??= more; said.push([off, more, x / (3 * Math.max(1, n))]); }
      claim('NEAR', bright > 2 && said.every(([, more]) => more > 0.5 * bright), `what it adds to a cell of the cloud, on the way in to it: ${said.map(([o, more, own]) => `${o}: ${more.toFixed(1)} (its own ${own.toFixed(1)})`).join('; ')} (never under half of the first)`);
    }
  }
  process.exit(bad === 0 ? 0 : 1);
}
