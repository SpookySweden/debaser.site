// THE JOURNEY's film: the way in and, since ride 5, out again, as a hand rolls it, at real pace (docs/lanes/journey/FEEDBACK.md, 20:42Z).
//   node Temp/JOURNEY/ride.cjs --build && node Temp/JOURNEY/film.cjs <folder> [--most 999]        makes <folder>/film-in.mp4 and film-out.mp4 (1,920 x 1,080; two, for one file would be too large to keep), film.mkv (every cell as it was), film.json (where each roll, rest and wait is)
// EACH PICTURE HAS ITS OWN MOMENT: the page's clocks go on by a thirtieth of a second a picture, however long this machine takes over it, so the film runs at the pace of a page that keeps up. Two rolls a second, three seconds' rest at the places in `RESTS`.
// WAITS ARE CUT OUT, AND NOTHING ELSE: where the page's helpers still owe something for this place, the moment stands (the page goes on drawing it with no time gone) till they have answered, `CAP` seconds at the most. Each such wait is told in film.json with the film's second.
const { spawn } = require('node:child_process');
const fs = require('node:fs'), path = require('node:path');
const { COPY, NEXT, env, WAY, SEARCH } = require('./ride.cjs');
const arg = (name, or) => (process.argv.includes(name) ? process.argv[process.argv.indexOf(name) + 1] : or);
const out = path.resolve(process.argv[2]), most = Number(arg('--most', 999)), way = JSON.parse(fs.readFileSync(WAY, 'utf8')); way.minute = Number(arg('--minute', way.film?.minute ?? way.minute)); const SCOUT = process.argv.includes('--scout'); /* (`--scout --minute 25.35`: the same way with nothing filmed and hardly a wait, to read how the sun stands over the landing: scout.txt) */ // (another minute than the ride's: this way takes less of the hour, and the sun is to stand as high at the bank)
const [CELL, W, H, FPS, PORT, A_ROLL] = [4, 480, 270, 30, 4597 + Number(arg('--port', 0)), 15], CAP = { plain: 6, galaxy: 40, rest: 60 }, LONG = { 'the land of the hour': 90, 'the way to one galaxy': 300 }, sleep = (ms) => new Promise((go) => setTimeout(go, ms));
/** Pictures a roll on the web, by the zoom one is at: where it grows empty before the galaxy (rolls 30 to 33) three rolls a second, coming on and going off gently (FEEDBACK.md, 26 December, 03:13Z). */
const THIN = [[63, 15], [80, 13], [100, 11], [215, 10], [270, 12], [340, 14], [Infinity, 15]];
/** Where one rests, in this order: the first roll at which it is true. */
const RESTS = [
  ['the opening view, the whole map', (s) => !s.outside && !s.inside && s.z >= 1],
  ['a rope', (s) => !s.inside && s.z >= 8],
  ['the galaxy whole', (s) => s.inside && s.shown <= 115],
  ['among its arms', (s) => s.inside && s.shown > 5000 && s.shown <= 42000],
  ['at its sun', (s) => s.inside && s.planet < 0 && s.shown <= 14],
  ['at the world', (s) => s.inside && s.planet >= 0 && s.radii <= 4],
];
(async () => {
  fs.mkdirSync(out, { recursive: true });
  const started = Date.now(), log = (...w) => console.log(`${((Date.now() - started) / 1000).toFixed(0)}s`, ...w), errors = [], told = { rolls: [], rests: [], waits: [] };
  const site = spawn(process.execPath, [NEXT, 'start', '-p', String(PORT)], { cwd: COPY, env, stdio: 'ignore' });
  for (let n = 0; n < 60 && !(await fetch(`http://localhost:${PORT}/forum`).then((r) => r.ok, () => false)); n += 1) await sleep(500);
  const browser = await require('playwright-core').chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--hide-scrollbars', '--mute-audio'] });
  let n = 0, turn = 0, tape = null;
  try {
    const context = await browser.newContext({ viewport: { width: W * CELL, height: H * CELL } });
    await context.addInitScript(({ at, minutes }) => {
      window.__at = at; Date.now = () => window.__at;
      localStorage.setItem('debaser.site.theme.v3', 'signal');
      localStorage.setItem('debaser.site.backdrop.v3', 'cyclical');
      localStorage.setItem('debaser.site.backdrop.cyclical.v1', JSON.stringify({ _d: 4, minutes, detail: 'high', cell: 4, colours: 'true' }));
      let gated = false, moment = 0, waiting = [], sky = null, drawn = null, pointer = null;
      const real = window.requestAnimationFrame.bind(window), Real = window.Worker;
      window.requestAnimationFrame = (cb) => (gated ? waiting.push(cb) : real(cb));
      window.Worker = class extends Real {
        constructor(...a) { super(...a); this.addEventListener('message', (e) => { if (e.data?.type === 'failed') window.__failed = String(e.data.message); if (this === sky && (e.data?.type === 'drawn' || e.data?.type === 'failed')) { drawn?.(); drawn = null; } }); }
        postMessage(m, ...rest) {
          if (m?.type === 'init' && m.engine === 'cyclical') { sky = this; super.postMessage({ type: '__clock', at: Date.now() }); }
          if (this === sky && gated && m?.type === 'action' && m.at !== undefined) m = { ...m, at: moment }; // (EVEN WHEEL: a roll's own time, by the film's clock as the pictures')
          if (this === sky && m?.type === 'step') { pointer = m.pointer; if (gated && m.film === undefined) m = { ...m, film: { at: window.__at, dt: 1 / 30 } }; }
          super.postMessage(m, ...rest);
        }
      };
      const answered = () => Promise.race([new Promise((go) => { drawn = go; }), new Promise((go) => setTimeout(go, 60_000))]);
      window.__gate = () => { gated = true; moment = performance.now(); };
      /** One picture on: a thirtieth of a second for all the page's clocks. */
      window.__frame = async () => { const its = waiting; waiting = []; moment += 1000 / 30 + 0.001; window.__at += 1000 / 30; const done = answered(); its.forEach((cb) => cb(moment)); await done; };
      /** The same moment drawn once more, so that what the helpers have sent is taken in. */
      window.__same = async () => { const done = answered(); sky.postMessage({ type: 'step', steps: 0, pointer, meters: false, film: { at: window.__at, dt: 0 } }); await done; };
    }, { at: Date.UTC(2026, 11, 5) + (way.cycle * way.minutes + (way.minute * way.minutes) / 60) * 60_000, minutes: way.minutes });
    await context.route(/supabase\.co|api\.debaser\.site/, (route) => route.abort());
    const page = await context.newPage();
    page.on('pageerror', (e) => errors.push(String(e).slice(0, 300)));
    page.on('crash', () => errors.push('THE PAGE CRASHED'));
    await page.goto(`http://localhost:${PORT}/forum${SEARCH(way, '?journey=1&land=soft')}${process.argv.includes('--beats') ? '' : '&wheel=1'}`, { waitUntil: 'load', timeout: 120_000 });
    await page.waitForSelector('.backdrop-canvas', { timeout: 40_000 });
    let thread = null;
    for (let k = 0; k < 200 && thread === null; k += 1) { for (const w of page.workers()) if (await w.evaluate(() => self.__isSky === true && self.__map !== undefined).catch(() => false)) thread = w; if (thread === null) await sleep(300); }
    if (thread === null) throw new Error("the sky's thread was not found");
    const hide = () => page.evaluate(() => document.documentElement.setAttribute('data-site-hidden', 'on'));
    await hide();
    const inside = (fn, given) => thread.evaluate(fn, given);
    const look = async () => {
      const now = await inside(() => ({ map: self.__map ?? null, sky: self.__sky ?? null, out: self.__out ?? null, sent: self.__landSent === true, opened: self.__opened === true, under: self.__underSays?.() ?? null, toward: self.__towardSays?.() ?? null, land: self.__land ?? null, hour: self.__hour ?? null, helpers: (self.__helpers ?? []).filter((it) => !it.ended).map((it) => ({ kind: it.kind, got: it.got, owed: it.owed, quiet: performance.now() - it.last })) }));
      now.inside = await page.evaluate(() => document.querySelector('[data-cyclical-galaxy]') !== null);
      now.outside = now.out !== null && (now.out.k > 0 || now.out.to > 0);
      return now;
    };
    /** What is still being made for this place, in the ride's own words (`makes` in ride.cjs). */
    const needs = ({ map, out: o, under, toward, land, hour, sky, helpers, inside: galaxy, outside }) => {
      const left = [], owes = helpers.filter((it) => it.kind !== 'hush' && ((it.got > 0 && it.owed > 0 && it.quiet < 20_000) || it.quiet < 250));
      if (outside) { if (o.waits || owes.length > 0) left.push('the web outside'); }
      else if (galaxy) { if (owes.length > 0) left.push(`helpers: ${[...new Set(owes.map((it) => it.kind))].join(' + ')}`); if (land !== null && land.waiting > 0) left.push('squares of land'); if (hour !== null && hour.followed && !hour.dead && hour.high && sky?.size > 40 && !hour.ready) left.push('the land of the hour'); }
      else {
        if (under !== null && !under.failed && (under.first || under.asked || under.came > 0)) left.push('the web under the map');
        /* (Not by `fresh`: that asks whether the film's own moment has gone on, and while one waits it stands. By it the film, ride 5's too, never waited here, and outran the galaxy's web: a leap that no page that keeps up has.) */ if (toward !== null && !toward.failed && 2e9 / map.z < 2e7) { const wide = 2000 / map.z, [, row, list] = /row (\d): ([\d. ]*)/.exec(toward.says) ?? [, '2', ''], has = (a, b) => list.trim().split(' ').filter(Boolean).map(Number).some((v) => v >= a && v <= b); if (!toward.done && !(row === '2' && (wide >= 16 ? has(15, 17) : has(wide * 0.98, wide * 1.45)))) left.push('the way to one galaxy'); }
      }
      return left.join(', ');
    };
    await inside((i) => { self.__want = i; }, way.went.galaxy);
    await inside(([k, p]) => { self.__wantSun = k; self.__wantWorld = p; }, [way.went.sun, way.went.world]);
    // Out to the whole in the dark first, unfilmed.
    await page.mouse.move((W / 2) * CELL, (H / 2) * CELL);
    await sleep(45_000);
    for (let k = 0; k < 40; k += 1) { const { out: o } = await look(); if (o !== null && o.k >= o.far * 0.995) break; await page.mouse.wheel(0, 100); for (let t = 0; t < 60; t += 1) { await sleep(300); const l = await look(); if (l.out !== null && Math.abs(l.out.to - l.out.k) < 0.003 && !l.out.waits) break; } }
    const { map: at } = await look();
    if (at.u !== way.went.u || at.n !== way.went.n) throw new Error(`another universe: ${at.u} ${at.n}`);
    log('at the whole');
    tape = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb0', '-s', `${W}x${H}`, '-r', String(FPS), '-i', '-', '-c:v', 'ffv1', '-level', '3', path.join(out, 'film.mkv')], { stdio: ['pipe', 'inherit', 'inherit'] });
    await page.evaluate(() => window.__gate());
    await sleep(500);
    /** IN THE WEB each picture waits till the helper that draws the web's pictures owes none (three seconds at the most): here one takes it so long that ten of the film's went by meanwhile, the old one was drawn out into blocks, and the new one had to hurry. On a page that keeps up it is there within a few. */
    let owing = 0, slowest = 0; const asked = {};
    const drawnOut = async () => {
      const from = Date.now(), galaxy = await page.evaluate(() => document.querySelector('[data-cyclical-galaxy]') !== null); if (galaxy) return;
      for (;;) {
        // (`still`: a picture; `leaf`, `under`: the threads it is drawn of, longer in the making.)
        const owes = await inside(() => (self.__helpers ?? []).filter((it) => !it.ended && it.owed > 0 && it.got > 0).map((it) => it.kind.split(',').pop())), long = Date.now() - from;
        for (const o of owes) asked[o] = (asked[o] ?? 0) + 1;
        if (!((owes.includes('still') && long < 3000) || (owes.some((o) => o === 'leaf' || o === 'under') && long < 20_000))) break;
        await sleep(25);
      }
      const ms = Date.now() - from; if (ms > 80) { owing += 1; slowest = Math.max(slowest, ms); }
    };
    const frames = async (many) => { for (let k = 0; k < many; k += 1) { if (!SCOUT && !process.argv.includes('--late')) await drawnOut(); await page.evaluate(() => window.__frame()); if (SCOUT) { n += 1; continue; } const px = Buffer.from(await inside(() => self.__grab()), 'base64'); if (!tape.stdin.write(px)) await new Promise((go) => tape.stdin.once('drain', go)); n += 1; } };
    const hold = async (cap, more = () => false) => {
      const from = Date.now(); let quiet = 0, left = '';
      while (Date.now() - from < (SCOUT ? (left.includes('the land of the hour') ? 60 : 0.1) : Object.entries(LONG).find(([what]) => left.includes(what))?.[1] ?? cap) * 1000) { // (the world of the hour: till the card has drawn its ball once, or today's ground is filmed)
        const l = await look(); left = needs(l) || (more(l) ? "the land's files" : ''); if (left === '') { if ((quiet += 1) >= 2) break; } else quiet = 0; await page.evaluate(() => window.__same()); }
      const s = (Date.now() - from) / 1000;
      if (s > 0.8) told.waits.push({ at: Number((n / FPS).toFixed(1)), s: Number(s.toFixed(1)), still: left });
    };
    const says = async () => { const l = await look(), v = l.sky?.visit; return { ...l, z: l.map.z, shown: v?.shown ?? Infinity, planet: v?.planet ?? -1, radii: v && v.planet >= 0 && l.sky.size > 0 ? l.sky.focal / l.sky.size : Infinity }; };
    const point = async (p) => { if (p && Number.isFinite(p.x) && Number.isFinite(p.y) && (p.ahead === undefined || p.ahead > 0) && p.x > 3 && p.x < W - 3 && p.y > 3 && p.y < H - 3) await page.mouse.move(p.x * CELL + 2, p.y * CELL + 2); };
    const rest = async (name, seconds) => { told.rests.push({ at: Number((n / FPS).toFixed(1)), name }); log('rest:', name, `${(n / FPS).toFixed(1)} s`, JSON.stringify(((l) => ({ hour: l.hour, away: l.sky?.away }))(await look())).slice(0, 260)); await frames(12); await hold(CAP.rest); await frames(Math.round(seconds * FPS)); fs.writeFileSync(path.join(out, 'film.json'), JSON.stringify({ frames: n, errors, ...told }, null, 1)); };
    /** (The world of the hour: how high the sun stands over its landing, as a sine, and how much of its land is over today's.) */
    const sunOf = ({ hour }) => (way.went.landing instanceof Array && hour?.sun ? { sun: Number(hour.sun.reduce((a, v, k) => a + v * way.went.landing[k], 0).toFixed(2)), share: hour.share } : {});
    await rest('the whole, in the dark', 3);
    let next = 0, same = 0, was = null, opened = false, since = 0;
    for (let roll = 1; roll <= most && same < 2; roll += 1) {
      // (A world that passed under the pointer in the last half second is the one that is meant, and none is taken up that isn't clear of its sun. So the hand rolls at the sun till its worlds stand apart, waits there till its own stands alone, as anyone's would, eight seconds at the most, and lays the
      // pointer on it twice, with the same moment drawn again between.)
      const atSun = ({ sky }) => { const its = sky?.visit; return !opened && its && its.system === way.went.sun && its.planet < 0 ? its.shown : null; };
      const from = atSun(await says());
      if (from !== null && from <= 1.8) {
        const apart = ({ sky: { xs, ys, world, sun } }) => Math.hypot(world.x - sun.x, world.y - sun.y) > 14 && world.x > 12 && world.x < W - 12 && world.y > 12 && world.y < H - 12 && xs.every((x, k) => k === way.went.world || x === null || Number.isNaN(x) || Math.hypot(x - world.x, ys[k] - world.y) > 9);
        let k = 0; for (let alone = 0; k < 240 && alone < 10; k += 1) { alone = apart(await says()) ? alone + 1 : 0; await frames(1); }
        { const { sky: { xs, ys, world, sun } } = await says(); log(`its world stood alone after ${k} pictures, ${from.toFixed(2)} off`, JSON.stringify({ world, sun: [sun.x, sun.y].map(Math.round), ahead: sun.ahead > 0, others: xs.map((x, i) => (x === null || Number.isNaN(x) ? null : [Math.round(x), Math.round(ys[i])])) })); }
        for (let n_ = 0; n_ < 2; n_ += 1) { await point((await says()).sky?.world); await sleep(30); await frames(1); } // (a real picture: the page hears of the pointer's place with it, and a roll before that counts where the pointer was)
      }
      if ((atSun(await says()) ?? 1) < 0.5) throw new Error('its world never stood clear of its sun: set out at another second (film.minute)');
      const l = await says(), v = l.sky?.visit;
      if (v && v.planet >= 0 && v.system === way.went.sun && v.planet !== way.went.world) throw new Error(`on the way to another world: ${v.planet}`);
      if (l.outside) await page.mouse.move((W / 2) * CELL, (H / 2) * CELL);
      else if (!l.inside) await point(l.map);
      else if (!opened) { if (!v || v.system !== way.went.sun || (v.planet < 0 && v.shown > 12)) await point(l.sky?.sun); else if (v.planet < 0 && v.shown > 1.8) await page.mouse.move(24 * CELL, 24 * CELL); /* (at the sun the pointer lies aside, where no world goes by under it: the wheel goes on to the sun) */ else if (v.planet === way.went.world) await page.mouse.move((W / 2) * CELL, (H / 2) * CELL); }
      await hide();
      told.rolls.push({ roll, at: Number((n / FPS).toFixed(1)), away: l.sky?.away ?? undefined, ...sunOf(l) });
      await page.mouse.wheel(0, -100);
      await sleep(40);
      const cap = !l.inside && !l.outside && l.z > 75 ? CAP.galaxy : CAP.plain;
      // (From among its arms to its sun it is long and dark: three rolls a second there. FEEDBACK.md, 26 December, 02:05Z.)
      // (From one pace to the other over a second or two: a picture fewer with each roll, and before the sun, by how near it is, one more with each.)
      const dark = next > 0 && next < RESTS.length && RESTS[next][0] === 'at its sun', off = l.sky?.visit?.shown ?? Infinity;
      since = dark ? since + 1 : 0;
      if (SCOUT && v?.planet >= 0) fs.appendFileSync(path.join(out, 'scout.txt'), `${roll}\t${(n / FPS).toFixed(1)}\t${l.sky?.away ?? ''}\t${sunOf(l).sun ?? ''}\n`);
      const pace = dark ? Math.max(10, A_ROLL - since, off > 100 ? 10 : off > 63 ? 11 : off > 39 ? 12 : off > 24 ? 13 : 14) : l.inside || l.outside ? A_ROLL : THIN.find(([z]) => l.z < z)[1];
      await frames(4); await hold(cap); await frames(pace - 4);
      const now = await says();
      if (now.sent && !opened) { await hold(90, (it) => !it.opened); opened = true; told.rests.push({ at: Number((n / FPS).toFixed(1)), name: 'CUT: the land has opened' }); }
      if (next < RESTS.length && RESTS[next][1](now)) {
        await rest(RESTS[next][0], 3);
        // (`way.film.sun`: one goes on looking at the ball till the sun stands so high over the landing (its sine), ten seconds more at the most. The page keeps the world one follows on its day side, so the second one sets out at says nothing of it; and down on the ground the day all but stands.)
        if (RESTS[next][0] === 'at the world' && way.film?.sun !== undefined) { let k = 0; for (; k < 300 && !((sunOf(await look()).sun ?? 1) >= way.film.sun); k += 1) await frames(1); log(`looked ${(k / FPS).toFixed(1)} s longer at the ball`); }
        next += 1;
      }
      if (roll % 10 === 0) log(`roll ${roll}`, `${(n / FPS).toFixed(1)} s of film`, `z ${now.z.toFixed(1)}`, `shown ${now.shown.toFixed(1)}`, `radii ${now.radii.toFixed(1)}`, `away ${now.sky?.away}`);
      const a = now.sky?.away; same = now.sky?.away != null && was !== null && a > was * 0.9999999 ? same + 1 : 0; was = a ?? null;
    }
    log(`${owing} pictures waited for the web's own, ${slowest} ms at the most`); told.owing = { pictures: owing, most: slowest, asked }; log(JSON.stringify(told.owing));
    if (process.argv.includes('--short')) throw new Error('as many rolls as asked');
    await rest('the bank', 6);
    if (process.argv.includes('--in')) throw new Error('the way in alone, as asked');
    // OUT AGAIN, without a stop but at the galaxy whole and at the end.
    turn = told.turn = n;
    await page.mouse.move((W / 2) * CELL, (H / 2) * CELL);
    let whole = false;
    for (let roll = 1, land = true; roll <= Math.min(most, 220); roll += 1) {
      const l = await says();
      await hide();
      told.rolls.push({ roll: -roll, at: Number((n / FPS).toFixed(1)) });
      await page.mouse.wheel(0, 100);
      await sleep(40);
      await frames(4); await hold(!l.inside && !l.outside && l.z > 75 ? CAP.galaxy : CAP.plain); await frames(A_ROLL - 4);
      const now = await says(), on = now.sky?.away != null && now.inside;
      if (land && !on) told.rests.push({ at: Number((n / FPS).toFixed(1)), name: 'out: the land is left' });
      land = on;
      if (!whole && !now.inside) { whole = true; told.rests.push({ at: Number((n / FPS).toFixed(1)), name: 'out: out of the galaxy' }); }
      if (roll % 10 === 0) log(`out, roll ${roll}`, `${(n / FPS).toFixed(1)} s of film`, `z ${now.z.toFixed(1)}`, `shown ${now.shown.toFixed(1)}`, `away ${now.sky?.away}`);
      if (now.out !== null && now.out.k >= now.out.far * 0.995) break;
    }
    await rest('out: the whole, in the dark', 3);
  } catch (e) { errors.push(e.stack.slice(0, 600)); }
  const failed = await Promise.race([browser.contexts()[0]?.pages()[0]?.evaluate(() => window.__failed ?? null).catch(() => null), sleep(4000)]);
  if (failed) errors.push(`the sky's thread failed: ${failed}`);
  if (tape !== null) { tape.stdin.end(); await new Promise((go) => tape.on('close', go)); }
  await Promise.race([browser.close(), sleep(5000)]);
  site.kill();
  fs.writeFileSync(path.join(out, 'film.json'), JSON.stringify({ frames: n, errors, ...told }, null, 1));
  log(`${n} pictures, ${(n / FPS).toFixed(1)} s; ${errors.length} errors`, errors[0] ?? '');
  // (The page's cells, four of the screen's to each, as the page lays them.)
  const cut = (name, from, many) => new Promise((go) => spawn('ffmpeg', ['-y', '-loglevel', 'error', '-ss', String(from / FPS), '-i', path.join(out, 'film.mkv'), '-frames:v', String(many), '-vf', 'scale=1920:1080:flags=neighbor', '-c:v', 'libx264', '-preset', 'medium', '-crf', '22', '-maxrate', '5M', '-bufsize', '10M', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', path.join(out, name)], { stdio: 'inherit' }).on('close', go));
  if (n > 0) await cut('film-in.mp4', 0, turn || n);
  if (turn > 0) await cut('film-out.mp4', turn, n - turn);
  process.exit(errors.length > 0 ? 1 : 0);
})();
