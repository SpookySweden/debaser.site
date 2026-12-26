/**
 * THE NEAR WAYS (docs/lanes/near-ways/BRIEF.md): parts 1 (one roll is one roll) and 3 (the dust of the worlds' plane). Each claim by the real engine; each has a planted fault that must turn it red.
 *   node Temp/check-omega-near-ways.cjs [--only 2,3]     node Temp/check-omega-near-ways.cjs --plants
 */
const { spawn } = require('node:child_process');
const args = process.argv.slice(2), opt = (name) => { const at = args.indexOf(name); return at < 0 ? null : args[at + 1]; };
const SP = 'starfieldplus/';
/** By claim: what it says; the plant, lines broken on purpose. */
const CLAIMS = {
  1: ['off: every picture as it was, cell for cell', [`${SP}draw-last.ts`, "if (nearly('dust')) drawSystemDust(", 'if (true) drawSystemDust(']],
  2: ['by the wheel no roll brings the world nearer by more than 1.61', [`${SP}hands-picks.ts`, 'if (ways && pointer !== null && meant >= 0', 'if (false && pointer !== null && meant >= 0']],
  3: ['rolled in and out again: the same zoom to a thousandth, the same sun followed', [`${SP}hands-picks.ts`, 'visit.way?.sun ?? sun.shown * outBy', 'sun.shown * outBy']],
  4: ['on a click the world never grows by more than a third in a tenth of a second, nor does the flight pass by its sun', [`${SP}step-visit.ts`, "nearly('way') && !state.rushing) flyToWorld", 'false) flyToWorld']],
  5: ['the dust from inside has no ring about the sun but at a lane: along a circle its light never steps by over a tenth', [`${SP}system-dust.ts`, 'if (qa >= 0) continue;', 'continue;']],
  6: ['one colour, near and far: a world\'s mean changes by less than 12 of 255 between 3 and 8 cells across its radius', [`${SP}draw-open.ts`, "(nearly('colour') || LAND.hand !== null) ? ownInk(state, k, p, far) : far", 'true ? far : far']],
  7: ['black stays black: out in the gulf, 60 degrees off the galaxy\'s plane, 95 of 100 cells are 0 but for the stars', [`${SP}sky-band.ts`, 'if (seen < 0.35) continue;', '', 'lit = Math.max(0, most * full * full - FAINT);', 'lit = most * 0.5;']],
  8: ['no sun, no light: a system whose sun is out has no dust to be seen', [`${SP}draw-last.ts`, 'if (shines <= 0) return;', '', 'coarse : sheet, share * shines, marks', 'coarse : sheet, share, marks', 'ink, share * shines, marks', 'ink, share, marks']],
  9: ['in the gulf a far dark cloud has no light of its own: a dark patch is black, not a brown one before the band', [`${SP}nebula/live.ts`, '* outs * stays(blackThere(near))', '', 'floor: v === round ? 0 : FAINTEST * (1 - blackThere(near))', 'floor: 0']],
  10: ['from one sun to another the band\'s light never falls under two thirds of what it was', [`${SP}sky-band.ts`, 'Object.assign(band, { field, x, y, z, work: null });', 'Object.assign(band, { field, x, y, z, work: null, now: null, shown: 0 });']],
  11: ['the band is there: rolled in at a hand\'s pace it is whole before the third roll of the gulf, and holds three times the light there was', [`${SP}band-helper.ts`, 'if (failed || (bandThread.start === null', 'if (true || (bandThread.start === null']],
  12: ['the dust has no holes in it: seen low, no row of dark beads runs along its band', [`${SP}system-dust.ts`, 'const STEEP = 16;', 'const STEEP = 0;', 'n < 3; n += 1', 'n < 1; n += 1']],
  15: ['no dark roll: from among the arms into the gulf no roll has less than nine tenths of the light of the darker end, the sun one goes to keeps seven tenths of its own, and a quarter of the band and more is there before the gulf begins', [`${SP}sky-band.ts`, 'export const seamAt = (off: number): number => ', 'export const seamAt = (off: number): number => 0 * ']],
  16: ['a hand rolling at the sun ahead, some cells off its middle, is not carried off to another; one pointing right at another, clear of it, goes there', ['cyclical/road.ts', '  if (keepsSun(galaxy, visit, values, x, y)) return;', '']],
  14: ['down to a world and up again by the wheel it stays day: no more than 3 rolls of 100 by night, and time does not jump where the ground\'s camera takes over', [`${SP}step-ground.ts`, "return nearly('way') ? Math.max(", 'return false ? Math.max(', "nearly('way') ? KEEP_CALM", 'false ? KEEP_CALM']],
  13: ['in the dust the sky off its plane is black, no haze all over; along the plane its band stands, and an eye that was shut opens to it', [`${SP}system-dust.ts`, 'const LEAST = { out: 0, within: 0.85 };', 'const LEAST = { out: 0, within: 0 };']],
  17: ['rolled in at empty places among the suns one never ends at a sun without light, nor stands still', ['cyclical/road.ts', 'sun.light * (1 - sun.dust) < UNSEEN', 'false', "|| (nearly('way') && visit.spot !== undefined && visit.heart === undefined)", '']],
  19: ['a hand that stops for a second and a half between two rolls, the pointer 20 cells beside the sun it goes to, comes to that sun: never carried off, on the way in, nor out and in again, nor back from a world', ['cyclical/road.ts', ' || stillMeant(galaxy, visit)', '']],
  20: ['on the way to a world and back, once its disc is over 2 cells in radius, it is never night: by a slow hand, a quick one and one that stops to look, both with true worlds and without', [`${SP}world-way.ts`, "if (!nearly('way')) return 1;", 'if (true) return 1;', "nearly('way') && visit.arrive >= 1", 'false', 'cells: 1.6, whole: 7, from: 16', 'cells: 3, whole: 7, from: 1.2']],
  18: ['the galaxy\'s heart is no mist: with one\'s back to it, inside its halo, nothing of it is in the sky', [`${SP}sky-band.ts`, 'const seen = (a[i] - ar) * through;', 'const seen = a[i] * through;']],
  21: ['the band\'s points are dealt as suns are: twice as bright, some two and a half times fewer, few bright and many faint; and off the plane they stand on black', [`${SP}band-make.ts`, 'Math.min(1, LAW.least * Math.max(1e-9, dealt(k, 4)) ** (-1 / LAW.steep))', '0.38 + 0.62 * dealt(k, 4) ** 3']],
  22: ['no upright columns: what is dark at one height of the band is not dark at the others too, and the dark goes on along the plane further than across it', [`${SP}band-make.ts`, 'foldsAt(folds, 0.36 * x + 0.48 * y - 0.8 * z, 0.6 * y - 0.8 * x, 0.48 * x + 0.64 * y + 0.6 * z)', 'foldsAt(folds, x, y, z)']],
  23: ['the heart from beside a world is no glow over a third of the sky, and nowhere greener than it is red', [`${SP}sky-band.ts`, 'seen * of ** (sooner - 1)', 'seen', 'red * Math.min(a[i + 1] / a[i], 0.57 + 0.29 * of)', '(a[i + 1] - a[all + 1]) * through']],
  24: ['before the galaxy\'s heart a cloud has no black crumbs about it: where its gas is thin the even light behind it is dimmed, never holed, and where it is thickest it is black', [`${SP}system-dust.ts`, 'const at = start + y * w + x, was = cells[at];', "const at = start + y * w + x, was = cells[at]; if (hidden !== null && (require('./nebula/live').dustStands(w, h)[at] & 0x01000000) !== 0) continue;", 'if (a + b1 + c + d < 4) {', 'if (false) {']],
  25: ['the disc of dust seen flat from the side is grains at every roll through it, in and out, no smooth pale plate, and its light steps by less than half from one to the next', [`${SP}system-dust.ts`, 'const GRAINED = { from: 4, low: 0.6, whole: 1 };', 'const GRAINED = { from: 1.1, low: 0, whole: 1 };']],
  26: ['a hand that points at a quick world and rolls a sixth or a third of a second later takes it up, by the third roll at the most; one that goes to the sun stays with the sun', [`${SP}hands-picks.ts`, 'const PASSED = { ago: 0.45,', 'const PASSED = { ago: 0,']],
  27: ['away from the heart the band is points on black: no even light lies there as grey clouds without an edge', [`${SP}sky-band.ts`, 'lightOfBand(light / sky.eye)', 'lightOfBand((light * band.open) / sky.eye)']],
};
const which = opt('--claim');
if (which !== null) one(which, args.includes('--plant'));
else {
  const plants = args.includes('--plants'), only = opt('--only')?.split(',') ?? Object.keys(CLAIMS);
  // Two at a time: each is an engine of its own.
  const queue = [...only]; let bad = 0;
  const next = () => new Promise((done) => {
    const c = queue.shift(); if (c === undefined) return done();
    const p = spawn(process.execPath, [__filename, '--claim', c, ...(plants ? ['--plant'] : [])]); let said = '';
    p.stdout.on('data', (d) => (said += d)); p.stderr.on('data', (d) => (said += d));
    p.on('close', (code) => {
      const good = plants ? code === 1 && !/\n\s+at .+:\d+:\d+/.test(said) : code === 0; if (!good) bad += 1; // (A crash is no fault caught.)
      console.log(`${good ? 'ok ' : 'RED'} ${c}. ${CLAIMS[c][0]}${plants ? (good ? ' (its planted fault is caught)' : ' (ITS PLANTED FAULT IS NOT CAUGHT)') : ''}\n      ${said.trim().split('\n').slice(-4).join('\n      ')}`);
      next().then(done);
    });
  });
  Promise.all([next(), next(), next()]).then(() => { console.log(bad === 0 ? 'near ways: all as they should be' : `near ways: ${bad} RED`); process.exit(bad === 0 ? 0 : 1); });
}
function one(c, planted) {
  const { stand } = require('./near-ways/kit.cjs');
  const plant = !planted ? null : CLAIMS[c][1];
  const small = { w: 300, h: 162, plant };
  const fail = (words) => { console.log(words); process.exitCode = 1; };
  const say = (good, words) => (good ? console.log(words) : fail(words));
  /** At this case's sun, the pointer on its world until it is taken up. */
  const takeUp = (T, gap = 16, see = null) => { const { g, who } = T; let worst = 0, last = T.away(who.sun, who.planet).d; for (let n = 0; n < 60 && g.visit.planet < 0; n += 1) { const p = T.spot(who.sun, who.planet), s = T.spot(who.sun, -1); T.point(p); if (p !== null && p.x > 2 && p.x < T.w - 2 && p.y > 2 && p.y < T.h - 2 && (s === null || Math.hypot(p.x - s.x, p.y - s.y) > 14 + g.sunR)) T.act('wheel-in'); else if (g.visit.zoom > 0.9) { T.point(null); T.act('wheel-in'); } T.go(gap, 8, see); while (g.visit.arrive < 1) T.go(10, 5, see); const d = T.away(who.sun, who.planet).d; worst = Math.max(worst, last / d); last = d; } return worst; };
  if (c === '1') {
    // The same ride by the newest `main` in this branch, and by this one switched off.
    const hash = (px) => { let h = 2166136261; for (let i = 0; i < px.length; i += 1) h = Math.imul(h ^ px[i], 16777619); return h >>> 0; };
    const ride = (opts) => { const T = stand('middle', opts), { who, g } = T, list = []; const see = () => list.push(hash(T.pixels)); T.atSun(who.sun); see(); for (let n = 0; n < 4; n += 1) { T.act('wheel-out'); T.go(12, 6); see(); } for (let n = 0; n < 5; n += 1) { T.point(null); T.act('wheel-in'); T.go(12, 6); see(); } T.St.goTo(g, who.sun, T.gv(), who.planet); for (let n = 0; n < 12; n += 1) { T.go(20, 10); see(); } for (let n = 0; n < 6; n += 1) { T.act('wheel-out'); T.go(30, 10); see(); } return list; };
    const before = beforeTree();
    const a = ride({ w: 300, h: 162, near: false, fixed: true, root: before }), b = ride({ ...small, near: false, fixed: true });
    const other = a.filter((v, i) => v !== b[i]).length;
    say(other === 0, `${other} of ${a.length} pictures other than on main, it switched off too (${new Set(a).size} different ones among them)`);
  }
  if (c === '2') {
    const T = stand('middle', small), { g, who } = T; T.N.dust = false;
    T.atSun(who.sun);
    let worst = takeUp(T), last = T.away(who.sun, who.planet).d, n = 0;
    for (; n < 60 && g.visit.zoom > (g.visit.first ?? 1) * 1.01; n += 1) { T.act('wheel-in'); T.go(16, 8); const d = T.away(who.sun, who.planet).d; worst = Math.max(worst, last / d); last = d; }
    say(g.visit.planet === who.planet && worst < 1.61, `a roll brings it ${worst.toFixed(2)} times nearer at the most; followed: ${g.visit.planet === who.planet ? 'the world' : 'something else'}`);
  }
  if (c === '3') {
    const T = stand('old', small), { g, who } = T; T.N.dust = false;
    T.atSun(who.sun); for (let n = 0; n < 40 && g.visit.planet < 0; n += 1) { T.go(1, 1); const p = T.spot(who.sun, who.planet), s = T.spot(who.sun, -1); if (Math.hypot(p.x - s.x, p.y - s.y) < 14 + g.sunR) { T.point(s); T.act('wheel-in'); T.go(40, 20); continue; } break; }
    const zoom = g.visit.zoom; let rolls = 0; T.point(T.spot(who.sun, who.planet));
    for (; rolls < 25; rolls += 1) { T.act('wheel-in'); T.go(14, 7); if (rolls === 0 && g.visit.planet !== who.planet) return fail('the world was not taken up'); }
    const deep = g.visit.zoom;
    // (And through the gulf before the sun: so many rolls out from its system, and in.)
    const gulf = () => { T.point(null); const z = g.visit.zoom; for (let n = 0; n < 24; n += 1) { T.act('wheel-out'); T.go(10, 5); } const far = g.visit.zoom; for (let n = 0; n < 24; n += 1) { T.act('wheel-in'); T.go(10, 5); } return [z, far, g.visit.zoom]; };
    for (let n = 0; n < rolls; n += 1) { T.act('wheel-out'); T.go(14, 7); }
    T.go(60, 20);
    const back = g.visit.zoom, [z0, far, z1] = gulf();
    say(Math.abs(z1 / z0 - 1) < 1e-3 && g.visit.system === who.sun && far > 50 && g.visit.planet === -1 && g.visit.system === who.sun && Math.abs(back / zoom - 1) < 1e-3, `${rolls} rolls in (to ${deep.toFixed(3)}) and out: zoom ${zoom.toFixed(5)} > ${back.toFixed(5)}; 24 rolls out to ${far.toFixed(0)} and in: ${z1.toFixed(5)}, on ${g.visit.planet < 0 ? 'the sun' : 'the world'}`);
  }
  if (c === '4') {
    const T = stand('middle', small), { g, who } = T; T.N.dust = false;
    T.atSun(who.sun);
    const past = []; let grew = 0, sun = Infinity; const wide = g.systems[who.sun].radius;
    T.St.goTo(g, who.sun, T.gv(), who.planet);
    for (let k = 0; k < 720 && g.visit.arrive < 1; k += 1) { T.go(1, 1e9); const d = T.away(who.sun, who.planet).d; past.push(d); if (k >= 6) grew = Math.max(grew, past[k - 6] / d); sun = Math.min(sun, T.away(who.sun, -1).d / wide); }
    say(g.visit.arrive >= 1 && grew < 4 / 3 && sun > 8, `there after ${(past.length / 60).toFixed(1)} s; ${grew.toFixed(3)} times nearer in a tenth of a second at the most; ${sun.toFixed(0)} of its sun's radii off it at the nearest`);
  }
  if (c === '5') {
    const T = stand('old', small), Du = T.K.at('starfieldplus/system-dust'), U = T.K.at('starfieldplus/universe'), system = T.g.systems[T.who.sun];
    // From inside, a little over the plane: circles about the sun on the picture. Its light may change along one (the band crosses it), never at once.
    const dust = Du.newDust(), camera = U.newCamera(), w = 600, h = 324; camera.focal = 330;
    const [nx, ny, nz] = planeOf(system.planets[0]), a = system.planets[1].a * 52, l = Math.hypot(nz, nx) || 1, ax = nz / l, az = -nx / l;
    camera.x = ax * a + nx * a * 0.05; camera.y = ny * a * 0.05; camera.z = az * a + nz * a * 0.05;
    const s = [-camera.x, -camera.y, -camera.z]; camera.yaw = Math.atan2(s[0], s[2]); camera.pitch = Math.atan2(s[1], Math.hypot(s[0], s[2])); U.aimCamera(camera);
    let fine, coarse; for (let k = 0; k < 40; k += 1) { fine = Du.faintSheet(null, w, h); coarse = Du.faintSheet(null, w, h, 8); Du.dustInto(fine, coarse, dust, system, 52, camera, w, h, ...s, 0.4, 0xffffffff); }
    const sheet = coarse.any ? coarse : fine; let step = 0, bright = 0; for (const v of sheet.r) bright = Math.max(bright, v);
    for (const r of [24, 40, 64, 100]) { const read = (t) => { const x = (w / 2 + r * Math.cos(t)) / sheet.tile, y = (h / 2 + r * Math.sin(t)) / sheet.tile, i = x | 0, j = y | 0, u = x - i, v = y - j, n = j * sheet.across + i; return (sheet.r[n] * (1 - u) + sheet.r[n + 1] * u) * (1 - v) + (sheet.r[n + sheet.across] * (1 - u) + sheet.r[n + sheet.across + 1] * u) * v; }; let last = read(0); const each = 2 / r; for (let t = each; t < Math.PI * 2; t += each) { const v = read(t); step = Math.max(step, Math.abs(v - last)); last = v; } }
    let lit = 0; for (const v of sheet.r) if (v > bright * 0.15) lit += 1;
    say(bright > 10 && step / bright < 0.1 && lit / sheet.r.length > 0.1, `the largest step between neighbours, two cells apart, on four circles: ${(100 * step / bright).toFixed(1)} of 100 of its brightest; ${(100 * lit / sheet.r.length).toFixed(0)} of 100 of the picture has dust in it`);
  }
  if (c === '14') {
    // Four quick worlds, where it was night most often (a fifth of the rolls before the mend): `near-ways/night.cjs`.
    const a = require('./near-ways/night.cjs').nights('middle', { many: 4, first: 63, plant, say: () => {} });
    say(a.worlds === 4 && a.rolls > 250 && a.night <= a.rolls * 0.03 && a.jump < 0.01 && a.slide < 5, `${a.worlds} worlds (${a.arrived} come to by night): ${a.night} of ${a.rolls} rolls by night; time's pace ${(100 * a.jump).toFixed(2)}% in a step at the hand-over; the ground slides by ${a.slide.toFixed(1)} heights a second at the most`);
  }
  /** At this case's sun, looking along the galaxy's plane past its heart, so far out in its gulf. */
  const inGulf = (T, zoom, pitch = -0.05, rest = 150) => { const { g, who } = T; T.atSun(who.sun); const s = g.systems[who.sun]; Object.assign(g.visit, { yaw: Math.atan2(-s.x, -s.z), pitch, zoom, shown: zoom }); T.go(rest, 1); };
  const most = (q) => Math.max(q & 255, (q >>> 8) & 255, (q >>> 16) & 255);
  if (c === '12') {
    // Each case's system from thirty low places in and out of it: a corner of the sheet far darker than both beside it, up and down and across and on both slants, is a hole.
    const T = stand('middle', small), Du = T.K.at('starfieldplus/system-dust'), U = T.K.at('starfieldplus/universe'), fs = require('node:fs'), path = require('node:path'); let holes = 0, looked = 0, worst = '';
    for (const which of ['young', 'middle', 'old']) {
      const system = which === 'middle' ? T.g.systems[T.who.sun] : T.g.systems.filter((s) => s.planets.length > 2)[which === 'old' ? 7 : 12], dust = Du.newDust(), camera = U.newCamera(), w = 600, h = 324; camera.focal = 330;
      const [nx, ny, nz] = planeOf(system.planets[0]), l = Math.hypot(nz, nx) || 1, far = system.planets[system.planets.length - 1].a * 52;
      for (const out of [0.4, 0.7, 1, 1.4, 2]) for (const slant of [0.03, 0.06, 0.1, 0.16, 0.25, 0.4]) {
        const a = far * out; camera.x = (nz / l + nx * slant) * a; camera.y = ny * slant * a; camera.z = (-nx / l + nz * slant) * a;
        const s = [-camera.x, -camera.y, -camera.z]; camera.yaw = Math.atan2(s[0], s[2]); camera.pitch = Math.atan2(s[1], Math.hypot(s[0], s[2])); U.aimCamera(camera);
        const fine = Du.faintSheet(null, w, h), coarse = Du.faintSheet(null, w, h, 8); Du.dustInto(fine, coarse, dust, system, 52, camera, w, h, ...s, 0.4, 0xffffffff);
        const { r, across, down } = coarse.any ? coarse : fine; let top = 0, here = 0; for (const v of r) top = Math.max(top, v);
        for (let y = 1; y < down - 1; y += 1) for (let x = 1; x < across - 1; x += 1) { const n = y * across + x, tile = coarse.any ? 8 : 4; if (Math.hypot(x * tile - w / 2, y * tile - h / 2) < ((system.planets[0].a * 0.65 * 52) / a) * 330 + tile) continue; /* (the bare place about its sun is meant) */ looked += 1; if ([1, across, across + 1, across - 1].every((d) => Math.min(r[n - d], r[n + d]) > top * 0.08 && r[n] < 0.45 * Math.min(r[n - d], r[n + d]))) here += 1; }
        if (here > 0) worst += ` ${which} ${out}/${slant}: ${here}`; holes += here;
      }
    }
    say(holes === 0, `${holes} holes in ${looked} places${worst}`);
  }
  if (c === '13') {
    // In the middle case's dust, a little over its plane, at three places: straight up from the plane, and along it with the sun to one side; the eye shut at first, then two seconds and more to open.
    const T = stand('middle', small), Du = T.K.at('starfieldplus/system-dust'), U = T.K.at('starfieldplus/universe'), system = T.g.systems[T.who.sun], n = planeOf(system.planets[T.who.planet]), w = 600, h = 324, told = [];
    const l = Math.hypot(n[2], n[0]) || 1, a = [n[2] / l, 0, -n[0] / l], b = [n[1] * a[2] - n[2] * a[1], n[2] * a[0] - n[0] * a[2], n[0] * a[1] - n[1] * a[0]]; let haze = 0, band = Infinity;
    for (const out of [0.2, 0.35, 0.6]) for (const way of ['up', 'along']) {
      const dust = Du.newDust(), camera = U.newCamera(), d = way === 'up' ? n : b; camera.focal = 330; let sheet = null, s = [0, 0, 0];
      const look = () => { const fine = Du.faintSheet(null, w, h), coarse = Du.faintSheet(null, w, h, 8); Du.dustInto(fine, coarse, dust, system, 52, camera, w, h, ...s, 0.03, 0xffffffff); sheet = coarse.any ? coarse : fine; };
      look(); const p = a.map((v, i) => (v + n[i] * 0.02) * dust.far * out); s = p.map((v) => -v); [camera.x, camera.y, camera.z] = p; camera.yaw = Math.atan2(d[0], d[2]); camera.pitch = Math.asin(d[1]); U.aimCamera(camera);
      dust.open = 1; for (let k = 0; k < 150; k += 1) look();
      // (Lit: one cell in four has a dot, and more.)
      const lit = sheet.r.filter((v) => v > 11 / 4).length / sheet.r.length, most = Math.max(...sheet.r);
      if (way === 'up') haze = Math.max(haze, lit); else band = Math.min(band, most);
      told.push(`${out} ${way}: ${(100 * lit).toFixed(0)} of 100 lit, ${(most / 11).toFixed(1)} steps`);
    }
    say(haze < 0.35 && band > 11 * 2, told.join('; '));
  }
  if (c === '7') {
    const T = stand('middle', small); inGulf(T, 60, -Math.PI / 3);
    // (Cell by cell where its line of sight goes: 60 degrees off and more; not round the sun one goes to. A star is a cell with four dark ones two off.)
    const c3 = T.St.galaxyCameraOf(T.g), sun = T.spot(T.who.sun, -1); let all = 0, lit = 0, stars = 0;
    for (let y = 2; y < T.h - 2; y += 1) for (let x = 2; x < T.w - 2; x += 1) {
      const a = (x - T.w / 2) / c3.focal, b = (T.h / 2 - y) / c3.focal, up = (c3.fy + c3.ry * a + c3.uy * b) / Math.sqrt(1 + a * a + b * b);
      if (Math.abs(up) < Math.sin(Math.PI / 3) || Math.hypot(x - sun.x, y - sun.y) < 45) continue;
      all += 1; const i = y * T.w + x; if (most(T.pixels[i]) === 0) continue;
      if ([-2, 2, -2 * T.w, 2 * T.w].filter((d) => most(T.pixels[i + d]) === 0).length >= 3) stars += 1; else lit += 1;
    }
    say(all > 5000 && lit / all < 0.05 && stars / all < 0.12, `of ${all} cells 60 degrees off the plane and more ${((100 * lit) / all).toFixed(1)} of 100 have light in them that is no star's, and ${((100 * stars) / all).toFixed(1)} a star's`);
  }
  if (c === '6') {
    // Each case's world, then others of its system: come to by a click, and rolled out over the size where one drawing of it takes over from the other.
    let worst = 0; const told = [];
    for (const which of ['middle', 'old']) {
      const T = stand(which, { ...small, w: 384, h: 216 }), { g, who } = T; T.N.dust = T.N.band = false; T.atSun(who.sun);
      const list = [who.planet, ...g.systems[who.sun].planets.keys()].filter((p, i, a) => a.indexOf(p) === i && T.K.at('starfieldplus/terrain/index').terrainWorld(g.terrain, g.systems, who.sun, p) !== null).slice(0, 2);
      for (const p of list) {
        T.St.goTo(g, who.sun, T.gv(), p); for (let q = 0; q < 700 && g.visit.arrive < 1; q += 20) T.go(20, 10);
        // (Near, far and near again: it turns meanwhile, and the far one is held against the two about it.)
        const mean = {}, again = {};
        for (const wide of [8, 3, 8.001]) {
          for (let n = 0; n < 60 && Math.abs((T.spot(who.sun, p)?.r ?? 99) / wide - 1) > 0.02; n += 1) { const by = (T.spot(who.sun, p)?.r ?? 99) / wide; g.visit.zoom = g.visit.shown = g.visit.zoom * Math.max(0.5, Math.min(2, by)); T.go(2, 2); }
          // (Over a dozen moments of its turning: one face against another differs by up to 50, whichever way it is drawn.)
          let n = 0; const s = [0, 0, 0];
          for (let at = 0; at < 12; at += 1) { T.go(at === 0 ? 60 : 240, at === 0 ? 2 : 120); const d = T.spot(who.sun, p);
          for (let y = Math.floor(d.y - wide); y <= d.y + wide; y += 1) for (let x = Math.floor(d.x - wide); x <= d.x + wide; x += 1) { if (Math.hypot(x + 0.5 - d.x, y + 0.5 - d.y) > wide * 0.85) continue; const q = T.pixels[y * T.w + x]; if (most(q) < 60) continue; n += 1; s[0] += q & 255; s[1] += (q >>> 8) & 255; s[2] += (q >>> 16) & 255; } }
          (wide === 8.001 ? again : mean)[Math.round(wide)] = s.map((v) => v / Math.max(1, n));
        }
        mean[8] = mean[8].map((v, i) => (v + again[8][i]) / 2);
        const off = Math.max(...mean[8].map((v, i) => Math.abs(v - mean[3][i]))); worst = Math.max(worst, off);
        told.push(`${which} ${p}: ${mean[8].map(Math.round)} > ${mean[3].map(Math.round)}`);
      }
    }
    say(worst < 12, `${worst.toFixed(0)} of 255 at the most; ${told.join('; ')}`);
  }
  if (c === '9') {
    // Asked of the engine cloud by cloud, not of the picture: each far cloud's own picture just as it is laid in the gulf, and once more with nothing taken from its light. What is faint in that has to be black in the first, and a dark cloud black altogether.
    // (Till 2026-12-25 every faint cell of the whole picture was counted, a tenth allowed. Those were the soft rims of BRIGHT gas, 9 to 13 in 100 by the moment, and its planted fault hid so much more sky that it had but 6.)
    // (Till 2026-12-26 only what is laid was counted, and a dark cloud that has given way altogether is laid no more: it judged none. So WHICH dark clouds there are to judge is asked of the same clouds with the band's part off for the length of one laying,
    // and two places are looked at. THE SEAM WHOLLY OVER: each of them leaves nothing, no light and no dark, laid or not. HALF WAY: each is laid, and has given way by the law: so much of its dark is left as of the seam, that much again of its light, and what is faint then is black.)
    let clouds = []; const T = stand('middle', { ...small, w: 600, h: 323, first: (K) => { const L = K.at('starfieldplus/nebula/live'), was = L.standNebulae; L.standNebulae = (sky, source) => was(sky, (helper) => { const s = source(helper); if (s !== null) clouds = s.clouds; return s; }); } });
    const V = T.K.at('starfieldplus/nebula/live'), Ke = T.K.at('starfieldplus/nebula/kept'), { bandNow } = T.K.at('starfieldplus/sky-band'), { farNow } = T.K.at('starfieldplus/faraway'), { w, h } = T, VEIL = 0x01000000;
    /** (From two and a half of its sizes on a dark cloud gives way altogether.) The far clouds laid in the next picture, each with what it was laid by. `gives` false: as they would be if none gave way to the band. */
    const laidNow = (gives) => {
      const { lay } = Ke, { drawNebulae } = V, laid = new Map(); let camera = null;
      V.drawNebulae = (...all) => { camera = { ...all[4] }; T.N.band = gives; const done = drawNebulae(...all); T.N.band = true; return done; };
      Ke.lay = (...all) => { const [, , , from, tiles, ex, ey, ez, least, most_, , , how] = all; laid.set([from.x, from.y, from.z, ex, ey, ez, least, most_].join(), { from: { ...from }, tiles, ex, ey, ez, least, most_, how: { ...how } }); return lay(...all); };
      T.go(1, 1); Ke.lay = lay; V.drawNebulae = drawNebulae;
      return [...laid.values()].flatMap((p) => {
        const at = clouds.find((s) => ['x', 'y', 'z'].every((k) => Math.abs((camera[k] - s[k]) / s.size - p.from[k]) < 1e-6)), off = Math.hypot(p.from.x, p.from.y, p.from.z);
        if (at === undefined || off < 1.05 || (at.guests ?? '') !== '') return [];
        const on = (how) => { const sheet = new Int32Array(w * h); lay(sheet, w, h, p.from, p.tiles, p.ex, p.ey, p.ez, p.least, p.most_, 0, 1, { ...how, big: 0 }); return sheet; };
        return [{ name: at.name, kind: at.name.split(' ')[0], off, real: on(p.how), bare: on({ ...p.how, light: 1, hides: 1, floor: 0 }) }];
      });
    };
    const judge = (place) => {
      // (Till every cloud in view has its picture, however long that takes.)
      for (let k = 0; k < 900 && (V.NEBULAE_SEEN.drawn === 0 || V.NEBULAE_SEEN.waited > 0); k += 1) T.go(1, 1);
      const laid = laidNow(true), part = Math.max(bandNow.seam, Math.min(1, farNow.along * 2.5)), sheet = V.dustStands(w, h)?.slice() ?? [], there = laidNow(false).filter((p) => p.kind === 'dark' && p.off >= 2.5);
      const sum = { dark: { faint: 0, lit: 0, over: 0 }, birth: { faint: 0, lit: 0 } }, names = (list, kind) => new Set(list.filter((p) => p.kind === kind).map((p) => p.name)); let [hid, hides, left] = [0, 0, 0];
      for (const { kind, off, real, bare } of laid) {
        const one = sum[kind], keeps = kind === 'dark' ? (1 - part) * (1 - part * Math.min(1, Math.max(0, off - 1.5))) : 1;
        for (let i = 0; i < bare.length; i += 1) {
          if (kind === 'dark' && off >= 2.5) { if ((bare[i] & VEIL) !== 0) hides += 1; if ((real[i] & VEIL) !== 0) hid += 1; }
          const l = most(bare[i]); if (l === 0) continue;
          if (kind === 'dark' && most(real[i]) > l * keeps + 1) one.over += 1;
          if (l * keeps > 36 * part) continue; one.faint += 1; if (most(real[i]) > 0) one.lit += 1;
        }
      }
      // What is on the picture's own sheet where a dark cloud would be, and no other is that may stay. (No sheet, no cells: red.)
      let own = 0; const stay = laid.filter((p) => p.kind !== 'dark' || p.off < 2.5);
      for (let i = 0; i < sheet.length; i += 1) if (there.some((p) => p.bare[i] !== 0) && !stay.some((p) => p.bare[i] !== 0)) { own += 1; if (sheet[i] !== 0) left += 1; }
      const would = names(there, 'dark'), dark = names(laid, 'dark'), birth = names(laid, 'birth'), { dark: d, birth: b } = sum;
      return { part, would: would.size, laid: [...would].filter((n) => dark.has(n)).length, birth: birth.size, d, b, own, left, hid, hides, words: `${place} (${part.toFixed(2)} over): ${would.size} dark clouds far off, ${dark.size} of them laid` };
    };
    inGulf(T, 60); const over = judge('the seam wholly over');
    // (So far out one is half way over it.)
    Object.assign(T.g.visit, { zoom: 1585, shown: 1585 }); T.go(150, 1); const half = judge('half way');
    const ofIt = half.hid / half.hides;
    say(over.part === 1 && over.would > 3 && over.own > 100 && over.left === 0 && over.d.lit === 0 && over.d.over === 0 && over.hid === 0 && over.b.faint > 100 && over.b.lit === 0
      && Math.abs(half.part - 0.5) < 0.05 && half.would > 3 && half.laid === half.would && half.left > 0 && half.d.faint > 100 && half.d.lit === 0 && half.d.over === 0 && Math.abs(ofIt - (1 - half.part)) < 0.03 && half.b.faint > 100 && half.b.lit === 0,
    `${over.words}; of ${over.own} cells they would stand at ${over.left} have anything of them, ${over.hid} are hidden and ${over.d.lit} lit by one that is laid; ${over.birth} of star birth: ${over.b.lit} of ${over.b.faint} of their faint cells are lit\n`
      + `${half.words}; ${half.d.lit} of ${half.d.faint} faint cells of their own light are lit, ${half.d.over} lighter than the law, and they hide ${ofIt.toFixed(3)} of what they would (${half.hides} cells); ${half.birth} of star birth: ${half.b.lit} of ${half.b.faint} of their faint cells are lit`);
  }
  if (c === '24') {
    const T = stand('middle', { ...small, w: 600, h: 323 }), { g, who, St, w, h } = T, V = T.K.at('starfieldplus/nebula/live'), Ke = T.K.at('starfieldplus/nebula/kept'), s = g.systems[who.sun], yaw = Math.atan2(-s.x, -s.z);
    St.goTo(g, who.sun, T.gv()); for (let q = 0; q < 700 && g.visit.arrive < 1; q += 60) T.go(60, 60); T.point(null);
    for (let k = 0; k < 150; k += 1) { Object.assign(g.visit, { zoom: 20, shown: 20, yaw, pitch: -0.05 }); T.go(1, 1); }
    // (What the light behind the clouds adds, by itself: the sun one is at stands before them, and so does its dust.)
    const D = T.K.at('starfieldplus/system-dust'), lay = D.layFaint, added = new Float32Array(w * h); D.layFaint = (px, ...rest) => { if ((rest[5] ?? null) === null) return lay(px, ...rest); const was = px.slice(); lay(px, ...rest); for (let i = 0; i < px.length; i += 1) added[i] = most(px[i]) - most(was[i]); };
    T.draw(); D.layFaint = lay;
    const sheet = V.dustStands(w, h); if (sheet === null) return fail('no cloud was laid');
    const hides = (at) => (sheet[at] & Ke.VEIL) !== 0; let thin = 0, crumbs = 0, thick = 0, light = 0;
    for (let y = 4; y < h - 4; y += 1) for (let x = 4; x < w - 4; x += 1) {
      const at = y * w + x; if (!hides(at) || (sheet[at] & 0xffffff) !== 0) continue;
      let n = 0; for (let j = -3; j <= 3; j += 1) for (let i = -3; i <= 3; i += 1) if (hides(at + j * w + i)) n += 1;
      if (n >= 47) { thick += 1; light += added[at]; }
      if (n > 12) continue;
      // (Thin gas, and every open cell beside it is lit: so is it, then.)
      let least = 255; for (let j = -1; j <= 1; j += 1) for (let i = -1; i <= 1; i += 1) if (!hides(at + j * w + i)) least = Math.min(least, most(T.pixels[at + j * w + i]));
      if (least < 30) continue;
      thin += 1; if (most(T.pixels[at]) < least / 3) crumbs += 1;
    }
    say(thin > 60 && crumbs / thin < 0.05 && thick > 20 && light / thick < 3 && added.some((v) => v > 30), `${crumbs} black of ${thin} cells of thin gas before the light; where it is thickest ${(light / Math.max(1, thick)).toFixed(1)} of 255 comes through, ${(added.reduce((p, q) => p + q, 0) / added.length).toFixed(1)} over the whole picture (${thick} cells)`);
  }
  if (c === '10') {
    const T = stand('middle', small), B = T.K.at('starfieldplus/sky-band'), H = T.K.at('starfieldplus/band-helper'), { g, who } = T; H.bandThread.start = null;
    const field = g.portrait.skyField(g.age), a = g.systems[who.sun], b = g.systems.find((s) => Math.hypot(s.x - a.x, s.y - a.y, s.z - a.z) > field.radius * 0.1), band = B.newBand(), U = T.K.at('starfieldplus/universe'), camera = U.newCamera(), px = new Uint32Array(300 * 162);
    camera.focal = 165; camera.yaw = Math.atan2(-a.x, -a.z); U.aimCamera(camera);
    const light = () => { px.fill(0); const by = B.bandComes(band, false); for (const [sky, part] of B.skiesOf(band)) B.bandGrains(px, 300, 162, band, sky, camera, part * by, 0xffffffff, 0xffffffff, null, null, 0); let s = 0; for (const q of px) s += q & 255; return s / px.length; };
    B.bandStep(band, field, a.x, a.y, a.z, true, g.age); let was = 0; for (let k = 0; k < 60; k += 1) was = light();
    let least = Infinity, last = 0; for (let k = 0; k < 420; k += 1) { B.bandStep(band, field, b.x, b.y, b.z, false, g.age); last = light(); least = Math.min(least, last); }
    say(band.wait === null && band.work === null && least > Math.min(was, last) * (2 / 3), `${was.toFixed(1)} before, ${last.toFixed(1)} after, never under ${least.toFixed(1)} (420 pictures; the page makes it by itself here, the slow way)`);
  }
  if (c === '11') {
    const light = [], whole = [];
    for (const near of [false, true]) {
      const T = stand('middle', { ...small, near }), { g, who, St, Wh } = T, far = T.K.at('starfieldplus/faraway').farNow; let share = null; try { share = T.K.at('starfieldplus/sky-band').bandNow; } catch { /* none */ }
      St.goTo(g, who.sun, T.gv()); for (let q = 0; q < 700 && g.visit.arrive < 1; q += 60) T.go(60, 60);
      const s = g.systems[who.sun], stars = Wh.starsOf(g) / Wh.sunIn(g), zoom = St.ZOOM_SYSTEM * (St.zoomMost(g, g.visit, T.gv()) / stars / St.ZOOM_SYSTEM) ** 0.42 * stars;
      for (let k = 0; k < 30; k += 1) { Object.assign(g.visit, { zoom, shown: zoom, yaw: Math.atan2(-s.x, -s.z), pitch: -0.5 }); T.go(1, 6); }
      T.point(null); let gulf = 0;
      for (let roll = 0; roll < 40 && gulf < 8; roll += 1) { T.act('wheel-in'); T.go(18, 2); if (far.along > 0.02) { gulf += 1; if (near) whole.push(share.share); } }
      // (Its area: a strip as high as a third of the picture, where the galaxy's plane crosses it: found by where the light is.)
      const rows = Array.from({ length: T.h }, (_, y) => { let q = 0; for (let x = 0; x < T.w; x += 1) q += most(T.pixels[y * T.w + x]); return q / T.w; }), third = Math.floor(T.h / 3); let best = 0;
      for (let y = 0; y + third < T.h; y += 1) best = Math.max(best, rows.slice(y, y + third).reduce((p, q) => p + q, 0) / third);
      light.push(best);
    }
    say(whole[2] > 0.95 && light[1] > light[0] * 3, `how much of it is there, by the gulf's rolls: ${whole.map((v) => v.toFixed(2)).join(' ')}; its strip has ${(light[1] / light[0]).toFixed(1)} times the light it had`);
  }
  if (c === '15') {
    // Every case, by the wheel from a fifth of the galaxy's radius off its sun to a two-hundredth.
    const told = []; let good = true;
    for (const which of (process.env.CASE || 'middle,old').split(',')) {
      const T = stand(which, small), { g, who, St, Wh } = T; St.goTo(g, who.sun, T.gv()); for (let q = 0; q < 700 && g.visit.arrive < 1; q += 60) T.go(60, 60);
      const s = g.systems[who.sun], R = g.portrait.radius, off = () => { const c3 = St.galaxyCameraOf(g); return Math.hypot(c3.x - s.x, c3.y - s.y, c3.z - s.z) / R; }, stars = Wh.starsOf(g) / Wh.sunIn(g);
      let zoom = St.ZOOM_SYSTEM * (St.zoomMost(g, g.visit, T.gv()) / stars / St.ZOOM_SYSTEM) ** 0.6 * stars; const lights = [], suns = [], far = T.K.at('starfieldplus/faraway').farNow, band = T.K.at('starfieldplus/sky-band').bandNow; let before = 0;
      for (let k = 0; k < 40; k += 1) { Object.assign(g.visit, { zoom, shown: zoom, yaw: Math.atan2(-s.x, -s.z), pitch: -0.3 }); T.go(1, 6); if (k < 30) zoom *= Math.min(2, Math.max(0.5, 0.2 / off())); }
      T.point(null);
      for (let roll = 0; roll < 30 && off() > 0.005; roll += 1) {
        if (roll > 0) T.act('wheel-in'); T.go(24, 2); let l = 0, a = 0; const p = T.spot(who.sun, -1);
        for (const q of T.pixels) l += most(q); lights.push(l / T.pixels.length); if (far.along < 0.02) before = Math.max(before, band.share);
        for (let y = -13; y <= 13; y += 1) for (let x = -13; x <= 13; x += 1) a += most(T.pixels[Math.round(p.y + y) * T.w + Math.round(p.x + x)] ?? 0); suns.push(a / 729);
      }
      const dark = Math.min(...lights) / Math.min(lights[0], lights[lights.length - 1]), sun = Math.min(...suns.map((v, i) => v / Math.max(...suns.slice(0, i + 1))));
      good = good && dark >= 0.895 && sun > 0.7 && before > 0.25;
      told.push(`${which}: ${lights.map((v) => v.toFixed(0)).join(' ')} (darkest ${dark.toFixed(2)}); its sun ${suns.map((v) => v.toFixed(0)).join(' ')} (${sun.toFixed(2)}); of the band ${before.toFixed(2)} there before the gulf`);
    }
    say(good, told.join('; '));
  }
  if (c === '16') {
    // At each of the places round the sun ahead: the first in the gulf at which another sun stands nearer the pointer than it does.
    const T = stand('old', small), { g, who } = T, V = T.K.at('starfieldplus/state'); let asked = 0, away = 0, others = 0, went = 0; T.atSun(who.sun);
    for (const zoom of [300, 200, 120, 60, 30]) for (let turn = 0; turn < 6; turn += 1) {
      Object.assign(g.visit, { zoom, shown: zoom, yaw: turn * 1.05, pitch: -0.1 }); T.go(26, 1);
      const p = T.spot(who.sun, -1), kept = { ...g.visit }; if (p === null) continue;
      let near = null, clear = null; for (let k = 0; k < g.systems.length; k += 1) { if (k === who.sun || Number.isNaN(g.lastX[k]) || g.sb.how[k] !== 0 || !V.sunOn(g, k, Number(T.gv().systems))) continue; const d = Math.hypot(g.lastX[k] - p.x, g.lastY[k] - p.y); if (d > 3.5 && d < 9) near = k; if (d > 14 && d < 60 && g.lastX[k] > 9 && g.lastX[k] < T.w - 9 && g.lastY[k] > 9 && g.lastY[k] < T.h - 9) clear = k; }
      const roll = (x, y) => { delete g.visit.pick; T.point({ x, y }); T.act('wheel-in'); const to = g.visit.system; g.visit = { ...kept }; T.go(2, 1); return to; };
      if (near !== null) { const by = 4 / Math.hypot(g.lastX[near] - p.x, g.lastY[near] - p.y); asked += 1; if (roll(p.x + (g.lastX[near] - p.x) * by, p.y + (g.lastY[near] - p.y) * by) !== who.sun) away += 1; }
      if (clear !== null) { others += 1; if (roll(g.lastX[clear], g.lastY[clear]) !== who.sun) went += 1; }
    }
    say(asked > 1 && away === 0 && others > 2 && went > others * 0.6, `with another sun close by, carried off ${away} of ${asked} times; pointing right at another, gone to it ${went} of ${others} times`);
  }
  if (c === '17') {
    const told = []; let bad = 0;
    for (const which of ['middle', 'old']) {
      let T = null;
      for (let ride = 0; ride < 6; ride += 1) {
        // (Once out of its galaxy an engine stays out: a new one then.)
        if (T === null || T.state.rung !== 'galaxy') T = stand(which, small);
        const { g, who } = T, Sn = T.K.at('starfieldplus/sun-now');
        T.atSun(who.sun); T.point({ x: 150, y: 81 }); for (let n = 0; n < 60 && g.visit.zoom < Math.min(9000, T.St.zoomMost(g, g.visit, T.gv()) * 0.45); n += 1) { T.act('wheel-out'); T.go(4, 4); }
        g.visit.yaw += ride * 1.05; T.go(30, 30); T.point({ x: 60 + ride * 40, y: 40 + (ride % 3) * 40 });
        for (let n = 0, last = 0, same = 0; n < 80 && g.visit.planet < 0 && same < 4 && (g.visit.spot !== undefined || g.visit.zoom >= 1.2); n += 1) { T.act('wheel-in'); T.go(40, 40); if (T.state.rung !== 'galaxy') break; same = g.visit.zoom === last ? same + 1 : 0; last = g.visit.zoom; }
        // (Pointed at another galaxy in the sky: it is gone to, and this one left.)
        if (T.state.rung !== 'galaxy') { told.push(`${which} away`); continue; }
        const v = g.visit, sun = Sn.sunHere(g, v.system), still = v.spot !== undefined, dark = sun !== null && sun.light * (1 - sun.dust) < 0.05;
        if (still || dark) bad += 1; told.push(`${which} ${v.system}${still ? ' STANDS STILL' : dark ? ' DARK' : ''}`);
      }
    }
    say(bad === 0 && told.filter((w) => !w.endsWith('away')).length > 8, `${bad} of ${told.length} rides: ${told.join(', ')}`);
  }
  if (c === '19') {
    const told = []; let off = 0, rides = 0, slow = 0;
    for (const which of ['young', 'middle', 'old']) {
      const T = stand(which, small), { g, who } = T;
      for (const [dx, dy] of [[20, 0], [-14, 14], [0, -20]]) {
        T.point(null); T.atSun(who.sun); Object.assign(g.visit, { zoom: 700, shown: 700, pitch: -0.3 }); T.go(20, 10);
        // (Chosen as `land` chooses, so far beside it; then only looked at, and rolled at.)
        const s = T.spot(who.sun, -1), at = { x: s.x + dx, y: s.y + dy }; T.point(at); g.visit.pick = { ...at, at: g.clock * 1000 }; rides += 1;
        const here = () => g.visit !== null && g.visit.system === who.sun && g.visit.spot === undefined && g.visit.heart === undefined; let kept = true;
        const roll = (way, n) => { for (let k = 0; k < n && kept; k += 1) { T.act(way); T.go(90, 45); kept = here(); if (way === 'wheel-in' && (g.visit.planet >= 0 || g.visit.zoom < 1)) break; } };
        roll('wheel-in', 40); const came = g.visit.zoom < 1 || g.visit.planet >= 0; roll('wheel-out', 14); const far = g.visit.zoom; roll('wheel-in', 20);
        if (!kept) off += 1; else if (!came || far < 5) slow += 1; told.push(`${which} ${kept ? `out to ${far.toFixed(0)}, in to ${g.visit.zoom.toFixed(1)}` : `CARRIED OFF to ${g.visit.system}${g.visit.spot !== undefined ? ', a place without a sun' : ''}`}`);
      }
      // (To its world, and out again past its sun, the pointer left where the world was taken up.)
      T.point(null); T.atSun(who.sun); takeUp(T, 40); if (g.visit.planet !== who.planet) { told.push(`${which}: its world not taken up`); slow += 1; continue; }
      for (let k = 0; k < 6; k += 1) { T.act('wheel-in'); T.go(40, 20); } for (let k = 0; k < 40 && g.visit.planet >= 0; k += 1) { T.act('wheel-out'); T.go(40, 20); }
      for (const way of ['wheel-out', 'wheel-in']) for (let k = 0; k < 12; k += 1) { T.act(way); T.go(90, 45); }
      rides += 1; const back = g.visit.system === who.sun && g.visit.spot === undefined; if (!back) off += 1; told.push(`${which} from its world ${back ? `in to ${g.visit.zoom.toFixed(1)}` : `CARRIED OFF to ${g.visit.system}`}`);
    }
    say(off === 0 && slow === 0, `carried off ${off} of ${rides} times: ${told.join('; ')}`);
  }
  if (c === '20') {
    // One world of each case that goes round quickly (29 to 70 degrees a second), and the middle case's without true worlds.
    const { daysOn } = require('./near-ways/day-way.cjs'), told = []; let good = true;
    for (const [which, worlds, only, hands] of [['middle', true, [[130, 0]], [0.7, 0.25, 1.5]], ['old', true, [[120, 0]], [0.7]], ['young', true, [[25, 3]], [0.7]], ['middle', false, [[130, 0]], [0.7, 0.25]]]) {
      const a = daysOn(which, { worlds, only, hands, many: 1, plant, say: () => {} });
      good = good && a.rides === hands.length && a.lost === 0 && a.night === 0 && a.over70 < a.steps * 0.03; told.push(`${which}${worlds ? '' : ', near ways alone'}: ${a.night} of ${a.steps} steps by night, ${a.over70} over 70 degrees, the worst ${a.worst.toFixed(0)}, the view turned ${a.turn.toFixed(1)} in a step`);
    }
    say(good, told.join('; '));
  }
  if (c === '18') {
    const T = stand('old', small), B = T.K.at('starfieldplus/sky-band'), M = T.K.at('starfieldplus/band-make'), Du = T.K.at('starfieldplus/system-dust'), He = T.K.at('starfieldplus/hearth'), U = T.K.at('starfieldplus/universe'), E = T.K.palette;
    const heart = He.heartTable(He.inksAt((name) => E[name], 1), 'disc'), many = 6 * M.SIDE * M.SIDE, sky = { veil: new Float32Array(many).fill(1) }, camera = U.newCamera(); camera.focal = 330; camera.x = 0.19; camera.y = -0.06; const light = {};
    for (const [name, yaw] of [['to it', -Math.PI / 2], ['away', Math.PI / 2]]) { camera.yaw = yaw; camera.pitch = 0; U.aimCamera(camera); const sheet = Du.faintSheet(null, 600, 324, 8); B.heartInto(sheet, sky, heart, camera, 1, 600, 324, 0.42); light[name] = Math.max(...sheet.r); }
    say(light['to it'] > 40 && light.away < 1, `its light at the most (of 255): ${light['to it'].toFixed(0)} toward it, ${light.away.toFixed(0)} with one's back to it`);
  }
  // One sun's sky by itself, as its helper makes it.
  const skyOf = (K, name) => { const M = K.at('starfieldplus/band-make'), o = require('./near-ways/band-of.json')[name], work = M.skySteps(K.at('cyclical/field').fieldFor(o.kind, o.seed, o.radius, o.stage), o.radius, o.x, o.y, o.z, o.age); let step = work.next(); while (step.done !== true) step = work.next(); return { M, o, sky: step.value }; };
  if (c === '21') {
    const K = require('./SPARKLE/kit.cjs').load(undefined, 'now', plant), told = []; let good = true;
    for (const name of ['young', 'middle', 'old']) {
      const { sky } = skyOf(K, name), B = K.at('starfieldplus/sky-band'), Du = K.at('starfieldplus/system-dust'), U = K.at('starfieldplus/universe'), over = [0, 0, 0, 0]; let all = 0;
      for (const one of sky.grains) for (let i = 3; i < one.length; i += 6) { all += 1; [0.2, 0.4, 0.8].forEach((b, n) => { if (one[i] > b) over[n] += 1; }); }
      const fewer = [over[0] / over[1], over[1] / over[2]], bright = over[2] / all;
      // (What is drawn of it, 60 degrees over the plane.)
      const camera = U.newCamera(), px = new Uint32Array(600 * 323), band = { ...B.newBand(), now: sky, shown: 1 }, sheet = Du.faintSheet(null, 600, 323, 8); camera.focal = 330; camera.pitch = Math.PI / 3; U.aimCamera(camera);
      B.bandInto(sheet, band, sky, camera, 600, 323, 1, 0xffffffff, 0xffffffff); Du.layFaint(px, 600, 323, sheet, 1, null); B.bandGrains(px, 600, 323, band, sky, camera, 1, 0xffffffff, 0xffffffff, null, null, 0);
      let black = 0; for (const q of px) if ((q & 0xffffff) === 0) black += 1; black /= px.length;
      good = good && fewer.every((f) => f > 2.1 && f < 2.9) && bright < 0.15 && black > 0.9; told.push(`${name}: twice as bright ${fewer.map((f) => f.toFixed(2)).join(' and ')} times fewer, ${(100 * bright).toFixed(0)} of 100 bright, off the plane ${(100 * black).toFixed(0)} of 100 cells black`);
    }
    say(good, told.join('; '));
  }
  if (c === '22') {
    // The grains by half a degree along the plane and two across it, each row against its own mean about there: how alike are two rows 4, 8 and 12 degrees apart?
    const K = require('./SPARKLE/kit.cjs').load(undefined, 'now', plant), { reader, lanes } = require('./near-ways/band-sky.cjs'), told = []; let good = true;
    for (const name of ['young', 'middle']) {
      const { sky, M, o } = skyOf(K, name), N = 720, R = 8, home = Math.atan2(-o.x, -o.z), rows = Array.from({ length: R }, () => new Float64Array(N));
      for (const one of sky.grains) for (let i = 0; i < one.length; i += 6) { const b = (Math.asin(one[i + 1]) * 180) / Math.PI; if (Math.abs(b) < 8 && one[i + 5] < 1.5) rows[Math.floor((b + 8) / 2)][Math.floor((((Math.atan2(one[i], one[i + 2]) - home) / (2 * Math.PI) + 2) % 1) * N)] += 1; }
      const dark = rows.map((r) => r.map((v, l) => { let q = 0; for (let k = -20; k <= 20; k += 1) q += r[(l + k + N) % N]; q /= 41; return q > 3 ? (v - q) / q : 0; }));
      const alike = [2, 4, 6].map((k) => { let ab = 0, aa = 0; for (let j = 0; j + k < R; j += 1) for (let l = 0; l < N; l += 1) { ab += dark[j][l] * dark[j + k][l]; aa += (dark[j][l] ** 2 + dark[j + k][l] ** 2) / 2; } return ab / aa; }), L = lanes(reader(sky, M.SIDE, o));
      good = good && alike.reduce((p, q) => p + q, 0) / 3 < 0.06 && L.along > L.across * 1.4; told.push(`${name}: 4, 8 and 12 degrees apart alike by ${alike.map((v) => v.toFixed(3)).join(' ')}; a dark place goes on ${L.along.toFixed(1)} degrees along the plane, ${L.across.toFixed(1)} across`);
    }
    say(good, told.join('; '));
  }
  if (c === '23') {
    // Beside each case's world with the heart before one: what the heart adds to the sheet of even light, and to the picture as suns.
    const told = []; let good = true;
    for (const name of ['old', 'middle']) {
      const T = stand(name, { ...small, w: 600, h: 323 }), { g, who } = T, B = T.K.at('starfieldplus/sky-band'), s = g.systems[who.sun], into = B.heartInto, suns = B.heartSuns; let wide = 0, green = 0, dots = 0, greenDots = 0, top = 0;
      T.atSun(who.sun); T.St.goTo(g, who.sun, T.gv(), who.planet); for (let q = 0; q < 900 && g.visit.arrive < 1; q += 20) T.go(20, 10); const near = g.visit.zoom;
      for (let k = 0; k < 40; k += 1) { Object.assign(g.visit, { zoom: near * 2.2, shown: near * 2.2, yaw: Math.atan2(-s.x, -s.z), pitch: -0.08 }); T.go(5, 5); }
      Object.defineProperty(B, 'heartInto', { value: (sheet, ...a) => { const was = [sheet.r.slice(), sheet.g.slice()]; into(sheet, ...a); wide = green = top = 0; for (let n = 0; n < sheet.r.length; n += 1) { const r = sheet.r[n] - was[0][n], gr = sheet.g[n] - was[1][n]; top = Math.max(top, r); if (r > 11) wide += 1 / sheet.r.length; if (gr > r * 0.88 && gr > 3) green += 1; } } });
      Object.defineProperty(B, 'heartSuns', { value: (px, ...a) => { const was = px.slice(); suns(px, ...a); dots = greenDots = 0; for (let n = 0; n < px.length; n += 1) if (px[n] !== was[n]) { dots += 1; if (((px[n] >>> 8) & 255) > (px[n] & 255) && ((was[n] >>> 8) & 255) <= (was[n] & 255)) greenDots += 1; } } });
      T.go(2, 1); good = good && wide < 0.2 && wide > 0.01 && green === 0 && dots > 500 && greenDots === 0 && top > 40;
      told.push(`${name}: its even light over ${(100 * wide).toFixed(0)} of 100 of the picture, ${top.toFixed(0)} of 255 at the most, ${green} places greener than gold; ${dots} suns, ${greenDots} green`);
    }
    say(good, told.join('; '));
  }
  if (c === '25') {
    // From low over the plane (an eighth, and a quarter of the way off up), nearer by a roll at a time and out again: the picture with the dust and without it, and what lies between. Where nine by nine cells have light of it on the
    // whole: by how much of that light a cell and the one beside it differ. (Even light in its few steps: a fifth and less; grains: as much as there is and more.)
    const told = []; let grain = Infinity, step = 1, least = Infinity;
    for (const [which, up] of [['middle', 0.25], ['middle', 0.12], ['young', 0.2]]) {
      const T = stand(which, { ...small, w: 450, h: 243 }), { g, who } = T, Du = T.K.at('starfieldplus/system-dust').DUST_TOLD; T.N.band = T.N.pass = false; T.atSun(who.sun);
      const n = planeOf(g.systems[who.sun].planets[1]), l = Math.hypot(n[2], n[0]) || 1, a = [n[2] / l, 0, -n[0] / l], d = a.map((v, i) => -v * Math.sqrt(1 - up * up) - n[i] * up), row = [];
      const at = (out) => { for (let k = 0; k < 12; k += 1) { const by = out / (Du.away / Du.far); Object.assign(g.visit, { yaw: Math.atan2(d[0], d[2]), pitch: Math.asin(d[1]) }); g.visit.zoom = g.visit.shown = g.visit.zoom * Math.max(0.8, Math.min(1.25, by ** 0.7)); T.go(3, 3); } T.go(30, 3); };
      for (const out of [2.2, 1.7, 1.3, 1.05, 0.85, 0.68, 0.85, 1.05, 1.3, 1.7, 2.2]) {
        at(out); T.draw(); T.draw(); const lit = Float32Array.from(T.pixels, most); T.N.dust = false; T.draw(); const dust = lit.map((v, i) => Math.max(0, v - most(T.pixels[i]))); T.N.dust = true; T.draw();
        let cells = 0, light = 0, differ = 0;
        for (let y = 5; y < T.h - 5; y += 1) for (let x = 5; x < T.w - 5; x += 1) { let mean = 0; for (let v = -4; v <= 4; v += 1) for (let u = -4; u <= 4; u += 1) mean += dust[(y + v) * T.w + x + u]; mean /= 81; if (mean < 20) continue; const i = y * T.w + x; cells += 1; light += dust[i]; differ += Math.abs(dust[i] - dust[i + 1]); }
        row.push({ out, cells, light: light / Math.max(1, cells), grain: differ / Math.max(1, light) });
      }
      for (const [k, one] of row.entries()) { grain = Math.min(grain, one.grain); least = Math.min(least, one.cells); if (k > 0) step = Math.max(step, Math.abs(Math.log(one.light / row[k - 1].light)) > Math.log(step) ? Math.max(one.light / row[k - 1].light, row[k - 1].light / one.light) : step); }
      told.push(`${which} ${up}: ${row.map((v) => `${v.out} ${v.grain.toFixed(2)}/${v.light.toFixed(0)}/${v.cells}`).join(', ')}`);
    }
    say(least > 300 && grain > 0.5 && step < 1.5, `the least grain ${grain.toFixed(2)}, the largest step of its light ${step.toFixed(2)} times (so far off, how much two neighbours differ / its light / cells): ${told.join('; ')}`);
  }
  if (c === '26') {
    // The suns the page's rides stayed at, no world taken up: their worlds go 12 to 40 cells on while a hand gets to its wheel.
    const told = []; let good = true;
    for (const [name, sun] of [['old', 144], ['young', 133], ['young', 126]]) for (const late of [9, 20]) {
      const T = stand(name, { ...small, w: 600, h: 323, worlds: true }), { g } = T; T.atSun(sun, 1.3); let rolls = 0;
      T.point({ x: 300, y: 300 }); T.go(6, 3); const s = T.spot(sun, -1); T.point(s); T.act('wheel-in'); T.go(20, 5); const stays = g.visit.system === sun && g.visit.planet < 0;
      for (let r = 0; r < 12 && rolls < 3 && g.visit.planet < 0; r += 1) {
        const at = T.spot(sun, -1), hit = g.systems[sun].planets.map((_, p) => T.spot(sun, p)).find((q) => q !== null && q.x > 4 && q.x < T.w - 4 && q.y > 4 && q.y < T.h - 4 && (at === null || Math.hypot(q.x - at.x, q.y - at.y) > 13 + g.sunR));
        if (hit === undefined) { T.go(10, 2); continue; }
        T.point(hit); T.go(late, 2); T.act('wheel-in'); rolls += 1; T.go(30, 3);
      }
      good = good && stays && g.visit.planet >= 0 && g.visit.system === sun; told.push(`${name} ${sun}, ${(late / 60).toFixed(2)} s late: ${g.visit.planet >= 0 ? `taken up at roll ${rolls}` : 'never'}${stays ? '' : ', the sun left'}`);
    }
    say(good, told.join('; '));
  }
  if (c === '27') {
    // The young and the middle sun's sky, a quarter round from the heart and right away from it, once the eye has opened: how much of the picture has the band's even light on it (4 of 255 and more).
    const told = []; let good = true;
    for (const name of ['young', 'middle']) {
      const { sky, o } = skyOf(require('./SPARKLE/kit.cjs').load(undefined, 'now', plant), name), K = require('./SPARKLE/kit.cjs').load(undefined, 'now', plant), B = K.at('starfieldplus/sky-band'), Du = K.at('starfieldplus/system-dust'), U = K.at('starfieldplus/universe'), home = Math.atan2(-o.x, -o.z);
      const share = [0, 3.1].map((off) => { const camera = U.newCamera(), band = { ...B.newBand(), now: sky, shown: 1 }; camera.focal = 330; camera.yaw = home + off; camera.pitch = 0; U.aimCamera(camera); let lit = 0, all = 0; for (let k = 0; k < 200; k += 1) { const sheet = Du.faintSheet(null, 600, 323, 8); B.bandInto(sheet, band, sky, camera, 600, 323, 1, 0xffffffff, 0xffffffff); if (k === 199) for (const v of sheet.r) { all += 1; if (v >= 4) lit += 1; } } return (100 * lit) / all; });
      good = good && share[0] > 30 && share[1] < 20; told.push(`${name}: ${share[0].toFixed(0)} of 100 toward the heart, ${share[1].toFixed(1)} away from it`);
    }
    say(good, told.join('; '));
  }
  if (c === '8') {
    const T = stand('middle', small), { g, who } = T, Sn = T.K.at('starfieldplus/sun-now'); T.N.band = T.N.pass = T.N.colour = false;
    T.atSun(who.sun);
    const light = () => { const l = {}; for (const on of [false, true]) { T.N.dust = on; T.draw(); let s = 0; if (!on) for (let n = 0; n < 40; n += 1) T.draw(); for (const q of T.pixels) s += (q & 255) + ((q >>> 8) & 255) + ((q >>> 16) & 255); l[on] = s / T.pixels.length; } return l.true - l.false; };
    const shining = light(); let out = 0, dark = -1;
    // (One whose sun is not lit yet, stood beside as one stands beside any.)
    for (let k = 0; k < g.systems.length && dark < 0; k += 1) if (Sn.sunHere(g, k)?.state === 'unborn' && g.sb.how[k] === 0 && g.systems[k].planets.length > 2 && T.K.at('starfieldplus/state').sunOn(g, k, Number(T.gv().systems))) dark = k;
    if (dark < 0) return fail('no system whose sun is out');
    T.atSun(dark); out = light();
    say(shining > 0.5 && Math.abs(out) < 0.3, `the dust adds ${shining.toFixed(2)} to a cell's light under a shining sun, ${out.toFixed(2)} under one that is out`);
  }
}
function planeOf(p) { const [x, y, z] = [p.py * p.qz - p.pz * p.qy, p.pz * p.qx - p.px * p.qz, p.px * p.qy - p.py * p.qx], l = Math.hypot(x, y, z); return [x / l, y / l, z / l]; }
/** The site's backdrops as the newest `main` in this branch has them, in a folder of its own. (It has the near ways too by now, switched off: that they stay without effect there is what is asked.) */
function beforeTree() {
  const { execFileSync } = require('node:child_process'), fs = require('node:fs'), os = require('node:os'), path = require('node:path'), root = path.join(__dirname, '..');
  const git = (...a) => execFileSync('git', a, { cwd: root, encoding: 'utf8', maxBuffer: 1e9 }).trim();
  const first = git('merge-base', 'HEAD', 'origin/main');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'near-before-')); process.on('exit', () => fs.rmSync(dir, { recursive: true, force: true }));
  const tar = path.join(dir, 'a.tar'); execFileSync('git', ['archive', '-o', tar, first, 'app'], { cwd: root }); execFileSync('tar', ['-xf', tar, '-C', dir]); fs.rmSync(tar);
  return dir;
}
