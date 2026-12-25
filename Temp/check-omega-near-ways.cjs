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
  2: ['by the wheel no roll brings the world nearer by more than 1.61', [`${SP}hands-picks.ts`, 'if (ways && pointer !== null && picked >= 0', 'if (false && pointer !== null && picked >= 0']],
  3: ['rolled in and out again: the same zoom to a thousandth, the same sun followed', [`${SP}hands-picks.ts`, 'visit.way?.sun ?? sun.shown * outBy', 'sun.shown * outBy']],
  4: ['on a click the world never grows by more than a third in a tenth of a second, nor does the flight pass by its sun', [`${SP}step-visit.ts`, "nearly('way') && !state.rushing) flyToWorld", 'false) flyToWorld']],
  5: ['the dust from inside has no ring about the sun but at a lane: along a circle its light never steps by over a tenth', [`${SP}system-dust.ts`, 'if (qa < 0) light = along(dx, dy, dz, near, b, begin, end);', 'if (qa < 0) light = 0;']],
  8: ['no sun, no light: a system whose sun is out has no dust to be seen', [`${SP}draw-last.ts`, 'if (shines <= 0) return;', '', 'sheet, share * shines, kept', 'sheet, share, kept', 'ink, share * shines, kept', 'ink, share, kept']],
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
      const good = plants ? code === 1 && !/\n\s+at .+:\d+:\d+/.test(said) : code === 0; // (A crash is not a fault caught.) if (!good) bad += 1;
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
    const before = beforeTree(); if (before === null) return console.log('not compared: main has the near ways already');
    const a = ride({ w: 300, h: 162, near: false, fixed: true, root: before }), b = ride({ ...small, near: false, fixed: true });
    const other = a.filter((v, i) => v !== b[i]).length;
    say(other === 0, `${other} of ${a.length} pictures other than before the near ways (${new Set(a).size} different ones among them)`);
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
    for (let n = 0; n < rolls; n += 1) { T.act('wheel-out'); T.go(14, 7); }
    T.go(60, 20);
    say(g.visit.planet === -1 && g.visit.system === who.sun && Math.abs(g.visit.zoom / zoom - 1) < 1e-3, `${rolls} rolls in (to ${deep.toFixed(3)}) and out: zoom ${zoom.toFixed(5)} > ${g.visit.zoom.toFixed(5)}, on ${g.visit.planet < 0 ? 'the sun' : 'the world'}`);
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
  if (c === '8') {
    const T = stand('middle', small), { g, who } = T, Sn = T.K.at('starfieldplus/sun-now');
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
/** The site's backdrops without the near ways (the newest `main` in this branch), in a folder of its own; null once `main` has them. */
function beforeTree() {
  const { execFileSync } = require('node:child_process'), fs = require('node:fs'), os = require('node:os'), path = require('node:path'), root = path.join(__dirname, '..');
  const git = (...a) => execFileSync('git', a, { cwd: root, encoding: 'utf8', maxBuffer: 1e9 }).trim();
  const first = git('merge-base', 'HEAD', 'origin/main');
  if (git('ls-tree', '--name-only', first, 'app/lib/backdrops/starfieldplus/near-ways.ts') !== '') return null;
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'near-before-')); process.on('exit', () => fs.rmSync(dir, { recursive: true, force: true }));
  const tar = path.join(dir, 'a.tar'); execFileSync('git', ['archive', '-o', tar, first, 'app/lib', 'app/theme/tokens.css'], { cwd: root }); execFileSync('tar', ['-xf', tar, '-C', dir]); fs.rmSync(tar);
  return dir;
}
