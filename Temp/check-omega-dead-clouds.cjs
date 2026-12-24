/**
 * DEAD SUNS' CLOUDS (app/lib/backdrops/cyclical/nebula-deal.ts FROM_AFAR, nebula-hookup.ts DEAD): what a dying sun leaves, as seen from across the galaxy; close by it is its shell (`check-omega-suns-live`).
 *   1. by the book: each sun that sheds a lit shell or blows up leaves ONE cloud, of its kind, where it stood, from the very step it ends; one that fades, goes dark or outlives the cycle leaves none; and an ember
 *      its partner fed leaves a second, when that flashes;
 *   2. it comes little by little after its sun's end, is all there from outside, thins away as you come into it, and from within there is nothing of it, at any age; every other kind is as it was;
 *   3. on the page, in a real galaxy: at the dead sun its shell is drawn and its cloud is not handed over; from outside it is, as far off as it truly is; the camera of the picture is left as it was; and the cloud is
 *      in the picture, where without it (DEAD off) there is none; and it has the order of its sun's own ring: blue by the ember, warm round it.
 *      And it is only ever looked at from outside: never one of the clouds round you as you come close, nor in the sky made ready for the star you go to.
 * Plants (DEAD_PLANT=name, or --plants): each must fail at the claim named.
 * Run: node Temp/check-omega-dead-clouds.cjs [--plants]
 */
const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const os = require('node:os');
const { load } = require('./SPARKLE/kit.cjs');
const DEAL = 'cyclical/nebula-deal.ts', HOOK = 'cyclical/nebula-hookup.ts';
const PLANTS = {
  'before-its-end': ['1', DEAL, '...(heavy ? plain : waistOf(s)), from: life.dies,', '...(heavy ? plain : waistOf(s)), from: life.dies - 0.01,'],
  'no-second-one': ['1', DEAL, 'if (!heavy && Number.isFinite(again))', 'if (heavy && Number.isFinite(again))'],
  'dark-ones-leave-one': ['1', DEAL, ' || ends === END.dark) return;', ') return;'],
  'seen-from-within': ['2', DEAL, ' * ease(how.thins[0], how.thins[1], off)', ''],
  'at-a-stroke': ['2', DEAL, 'planetary: { comes: [3, 12]', 'planetary: { comes: [3, 3.01]'],
  'twice-to-the-galaxy': ['3', HOOK, '    const { how } = sky.sb;\n', '    const { how } = sky.sb;\n    const mid = sky.systems[sky.ruler.of];\n    if (mid !== undefined) Object.assign(eye, { x: mid.x + (eye.x - mid.x) / sky.ruler.g, y: mid.y + (eye.y - mid.y) / sky.ruler.g, z: mid.z + (eye.z - mid.z) / sky.ruler.g });\n'],
  'burnt-through': ['3', HOOK, 'EMBER = { power: 0.7, from: 0.12, to: 0.66 }', 'EMBER = { power: 5.57, from: 0.03, to: 0.95 }'],
  'in-the-sky-round-you': ['3', 'starfieldplus/nebula/live.ts', 'c.stood.shown !== undefined;', 'false;'],
  'never-handed': ['3', HOOK, 'DEAD.on && LEFT.includes(s.kind)', 'DEAD.on && LEFT.includes(`${s.kind}?`)'],
};
if (process.argv.includes('--plants')) {
  const left = Object.keys(PLANTS);
  const next = () => {
    const name = left.shift();
    if (name === undefined) return;
    const run = spawn(process.execPath, [__filename], { env: { ...process.env, DEAD_PLANT: name } });
    let err = '';
    run.stderr.on('data', (d) => (err += d));
    run.on('close', (code) => {
      const said = (err.match(/AssertionError[^\n]*/) || [err.slice(-300)])[0];
      const caught = code !== 0 && said.includes(`: ${PLANTS[name][0]}: `);
      console.log(`${caught ? 'caught' : 'MISSED'}: ${name} (${said.slice(0, 220)})`);
      if (!caught) process.exitCode = 1;
      next();
    });
  };
  for (let k = 0; k < Math.max(1, Math.min(4, os.cpus().length - 1)); k += 1) next();
  return;
}
const plant = process.env.DEAD_PLANT;
const K = load(undefined, 'now', plant ? PLANTS[plant].slice(1) : null);
const on = (part) => !plant || PLANTS[plant][0] === part;
let claims = 0;
const ok = (cond, what) => { assert.ok(cond, what); claims += 1; };
const DL = K.at('cyclical/nebula-deal'), B = K.at('cyclical/book'), { END } = K.at('cyclical/sun-fate');

if (on('1')) {
  const { galaxiesOf } = require('./SUNS/galaxies.cjs'), { gasByBook } = K.at('cyclical/purse'), { fieldFor } = K.at('cyclical/field');
  const met = { planetary: 0, remnant: 0, late: 0, none: 0 };
  for (const g of galaxiesOf(K, [648, 37, 1259, 3703, 5536, 4314, 6147, 11677, 1783])) {
    const { systems } = g.sky, map = g.sky.portrait.field, field = fieldFor(map.kind, map.seed, map.radius, 'young');
    const all = DL.allOf(systems, gasByBook(g.book, systems, g.fate, field), map.seed, B.livesOf(g.book));
    systems.forEach((s, k) => {
      const mine = all.filter((m) => m.sun === k && (m.kind === 'planetary' || m.kind === 'remnant')).sort((a, b) => a.from - b.from);
      const end = g.book.end[k], dies = g.book.dies[k], lit = g.book.born[k] >= 0 && dies < B.STEPS, sheds = lit && ![END.outlives, END.fades, END.dark].includes(end), blows = end === END.blast || end === END.bare;
      const late = sheds && !blows && g.book.late[k] < B.STEPS;
      const who = `1: ${g.patch}: sun ${k} (end ${end}, step ${dies}, late ${g.book.late[k]})`;
      ok(mine.length === (sheds ? 1 : 0) + (late ? 1 : 0), `${who} leaves ${mine.length} clouds`);
      if (!sheds) { met.none += 1; return; }
      ok(mine[0].kind === (blows ? 'remnant' : 'planetary') && Math.abs(mine[0].from * B.STEPS - dies) < 1e-6, `${who} leaves a ${mine[0].kind} from step ${(mine[0].from * B.STEPS).toFixed(2)}`);
      if (late) ok(mine[1].kind === 'remnant' && Math.abs(mine[1].from * B.STEPS - g.book.late[k]) < 1e-6, `${who} leaves a second, a ${mine[1].kind} from step ${(mine[1].from * B.STEPS).toFixed(2)}`);
      ok(mine.every((m) => m.x === s.x && m.y === s.y && m.z === s.z && m.size > 0), `${who}: where it stood`);
      met[mine[0].kind] += 1;
      if (late) met.late += 1;
      for (const m of mine) { const t = m.from + 20 / B.STEPS, in_ = all.some((q) => q.kind === 'birth' && q.from <= t && t < q.to && Math.hypot(q.x - m.x, q.y - m.y, q.z - m.z) < q.size); met[`${m.kind} in a birth cloud`] = (met[`${m.kind} in a birth cloud`] ?? 0) + Number(in_); if (in_ && m.kind === 'remnant') console.log(`IN ${g.patch} sun ${k} end ${end} dies ${dies}`); }
    });
  }
  ok(met.planetary > 50 && met.remnant > 5 && met.late >= 1 && met.none > 50, `1: enough of each: ${JSON.stringify(met)}`);
  console.log(`1: ${JSON.stringify(met)}`);
}
if (on('2')) {
  for (const kind of ['planetary', 'remnant']) {
    let was = 0;
    for (let since = 0; since <= 60; since += 0.05) {
      const now = DL.seenOf(kind, since, 5);
      ok(now >= was && now - was < 0.03, `2: a ${kind} comes little by little: at step ${since.toFixed(2)} from ${was.toFixed(3)} to ${now.toFixed(3)}`);
      was = now;
      ok([0, 0.3, 0.8, 1, 1.15].every((off) => DL.seenOf(kind, since, off) === 0), `2: a ${kind} at step ${since.toFixed(2)}: from within there is nothing of it`);
    }
    ok(DL.seenOf(kind, 0, 5) === 0 && was === 1, `2: a ${kind}: nothing at its sun's end, all of it in the end`);
    was = 0;
    for (let off = 0; off < 4; off += 0.005) {
      const now = DL.seenOf(kind, 40, off);
      ok(now >= was && now - was < 0.03, `2: a ${kind} thins little by little as you come in (${off.toFixed(3)} of its sizes)`);
      was = now;
    }
    ok(was === 1, `2: a ${kind} from outside is all there`);
  }
  ok(['birth', 'dark', 'reflection'].every((kind) => [0, 1, 50].every((since) => [0, 1, 9].every((off) => DL.seenOf(kind, since, off) === 1))), '2: every other kind is as it was');
}
if (on('3')) {
  // A sun like ours (the one filmed: Temp/SUNS-LIVES/cast/cast-ring.json), 45 steps after its end; when that is, its own book says.
  const { dot, sun } = require('./SUNS-LIVES/cast/cast-ring.json');
  const { S, C, D, palette, ground } = K, St = K.at('starfieldplus/sim'), W = K.at('starfieldplus/whereabouts'), L = K.at('starfieldplus/nebula/live'), HK = K.at(HOOK.replace('.ts', '')), HP = K.at('starfieldplus/nebula/helper'), NOW = K.at('starfieldplus/sun-now'), { endsDrawn } = K.at('starfieldplus/draw-ends');
  // (The page's own seconds go by with the pictures; its helper answers between two.)
  let page = 100_000;
  performance.now = () => page;
  let line = [], hand = null, it = null;
  const out = [], looks = [];
  HP.nebulaThread.start = () => { hand = HP.makeHelper((m) => out.push(m), () => 0); return (it = { onmessage: null, onerror: null, onmessageerror: null, postMessage: (m) => { if (m.type === 'look') looks.push({ sky: m.frames.length > 1, dead: m.parts.some((p) => /^(planetary|remnant) /.test(p.block.name)) }); line.push(structuredClone(m)); }, terminate: () => { line = []; it = null; } }); };
  const pump = () => { while (line.length > 0) hand.take(line.shift()); while (hand !== null && hand.more()) hand.goOn(); while (out.length > 0 && it !== null) it.onmessage?.({ data: out.shift() }); };
  const stand = L.standNebulae, met = { last: null, touched: 0, asked: 0 };
  L.standNebulae = (sky, source) => stand(sky, (helper, camera) => { const before = JSON.stringify(camera), got = source(helper, camera); met.asked += 1; if (JSON.stringify(camera) !== before) met.touched += 1; met.last = got; return got; });
  const [w, h, N, CYCLE] = [160, 90, 2520, 10];
  let moment = C.CYCLE_EPOCH + (N + 0.5) * CYCLE * 60_000;
  S.CYCLICAL_CLOCK.now = () => moment;
  NOW.SUNS_LIVE.on = true;
  L.NEBULAE.on = true;
  let g0 = null;
  const stops = (dead, zooms) => {
    HK.DEAD.on = dead;
    const values = { ...K.at('cyclical/looks').OMEGA_DEFAULT, minutes: CYCLE, detail: 'high', cell: 4, pointer: 'ignore', moments: 0, spin: 0, drift: 0, flybys: 0 };
    let seed = 7;
    const env = { w, h, pointer: null, solids: [], random: () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296), ground, still: false };
    const state = D.omegaEngine.init(env, values), go = (k) => { for (let j = 0; j < k; j += 1) D.omegaEngine.step(state, values, env); };
    go(1); D.dive(state, dot, values, env);
    for (let k = 0; k < 400 && state.rung !== 'galaxy'; k += 1) go(1);
    for (let k = 0; k < 400 && NOW.livedBy(state.galaxy) === null; k += 1) go(1);
    const { book } = NOW.livedBy(state.galaxy);
    ok(book.end[sun] === END.ring && book.dies[sun] + 60 < B.STEPS, `3: the sun filmed ends as one like ours does (end ${book.end[sun]}, step ${book.dies[sun]})`);
    moment = C.CYCLE_EPOCH + (N + (book.dies[sun] + 45) / 1200) * CYCLE * 60_000;
    const g = state.galaxy, s = (g0 = g.systems[sun]);
    St.goTo(g, sun, D.galaxyValues(state, values), -1);
    return zooms.map((zoom) => {
      const hold = () => { if (g.visit !== null) Object.assign(g.visit, { zoom, shown: zoom, yaw: Math.atan2(-s.x, -s.z) + 0.5, pitch: -0.42 }); };
      for (let k = 0; k < 300 && (k < 10 || g.visit === null || g.visit.arrive < 1); k += 1) { hold(); go(4); }
      ok(g.visit !== null && g.visit.arrive >= 1, `3: the camera has come to the dead sun (${g.visit?.arrive})`);
      const pixels = new Uint32Array(w * h);
      Object.assign(met, { touched: 0, asked: 0 });
      // (Time stands. It comes up over two seconds.)
      Object.assign(g, { clock: 1000, t: 1000 });
      for (let k = 0; k < 160; k += 1) { page += 1000 / 60; pixels.fill(0); D.omegaEngine.render(state, values, pixels, palette, env); pump(); }
      const eye = W.galaxyCameraOf(g), far = Math.hypot(s.x - eye.x, s.y - eye.y, s.z - eye.z);
      const mine = (met.last?.clouds ?? []).filter((c) => (c.making.kind === 'planetary' || c.making.kind === 'remnant') && c.x === s.x && c.y === s.y && c.z === s.z);
      return { zoom, far, mine, clouds: met.last?.clouds ?? null, touched: met.touched, asked: met.asked, shells: endsDrawn.shells, within: L.NEBULAE_SEEN.within, pixels };
    });
  };
  const seen = stops(true, [1.25, 420, 1500, 311]);
  for (const q of seen) {
    const at = `3: ${q.far.toFixed(1)} units off`;
    ok(q.asked > 100 && q.clouds !== null, `${at}: the clouds are known (asked ${q.asked} times)`);
    ok(q.touched === 0, `${at}: the picture's own camera is left as it was (touched in ${q.touched} of ${q.asked})`);
  }
  const near = seen.pop(), [by, ...away] = seen, own = near.mine[0];
  ok(own !== undefined && near.far / own.size > 1.15 && near.far / own.size < 1.32 && own.shown < 0.3, `3: ${near.far.toFixed(1)} units off, all but in it, there is a breath of it (${own?.shown.toFixed(2)})`);
  ok(near.within === near.clouds.filter((c) => c.shown === undefined && Math.hypot(c.x - g0.x, c.y - g0.y, c.z - g0.z) < c.size).length, `3: and it is not one of the clouds round you (${near.within} are)`);
  const [outside, sky] = [looks.filter((q) => q.dead && !q.sky).length, looks.filter((q) => q.dead && q.sky).length];
  ok(outside > 0 && sky === 0, `3: a dead sun's cloud was looked at ${outside} times from outside, and ${sky} times as a sky round you`);
  ok(by.far < 1 && by.shells === 1 && by.mine.length === 0, `3: at the dead sun (${by.far.toFixed(2)} units off): its shell is drawn (${by.shells}), its cloud is not handed over (${by.mine.length})`);
  for (const q of away) {
    ok(q.far > 40 && q.mine.length === 1, `3: ${q.far.toFixed(1)} units off, its cloud is handed over (${q.mine.length})`);
    const [c] = q.mine, want = DL.seenOf('planetary', 45, q.far / c.size);
    ok(Math.abs(c.shown - want) < 0.01 && want > 0.5, `3: ${q.far.toFixed(1)} units off, ${(q.far / c.size).toFixed(2)} of its sizes: ${c.shown.toFixed(3)} of it is there, and ${want.toFixed(3)} is right`);
  }
  const without = stops(false, [420]);
  ok(without[0].clouds.every((c) => c.making.kind !== 'planetary' && c.making.kind !== 'remnant'), '3: switched off, no dead sun has a cloud');
  // (Round where the sun is, the middle of the picture, a cloud's width each way.)
  const wide = Math.round((away[0].mine[0].size / away[0].far) * 88 * 0.7);
  let [other, all] = [0, 0];
  for (let y = Math.max(0, h / 2 - wide); y < Math.min(h, h / 2 + wide); y += 1) for (let x = w / 2 - wide; x < w / 2 + wide; x += 1) { all += 1; if (away[0].pixels[y * w + x] !== without[0].pixels[y * w + x]) other += 1; }
  console.log(`3: ${seen.map((q) => `${q.far.toFixed(1)} units off: ${q.mine.length} (${q.mine[0]?.shown.toFixed(2) ?? '-'}), ${q.shells} shells`).join('; ')}; its size ${away[0].mine[0].size.toFixed(1)}; ${other} of the ${all} cells round it are other than without it`);
  // (Its light, red and blue, by how far out: less what is there without it.)
  const lightAt = (from, to) => { let [red, blue] = [0, 0]; const size = (away[0].mine[0].size / away[0].far) * 88; for (let y = 0; y < h; y += 1) for (let x = 0; x < w; x += 1) { const r = Math.hypot(x + 0.5 - w / 2, y + 0.5 - h / 2) / size; if (r < from || r >= to) continue; const [a, b] = [away[0].pixels[y * w + x], without[0].pixels[y * w + x]]; red += (a & 255) - (b & 255); blue += ((a >>> 16) & 255) - ((b >>> 16) & 255); } return blue / Math.max(1, red); };
  // (How many of the cells there are bluer than red.)
  const blueIn = (from, to) => { let [n, blue] = [0, 0]; const size = (away[0].mine[0].size / away[0].far) * 88; for (let y = 0; y < h; y += 1) for (let x = 0; x < w; x += 1) { const r = Math.hypot(x + 0.5 - w / 2, y + 0.5 - h / 2) / size; if (r < from || r >= to) continue; const a = away[0].pixels[y * w + x]; if (a === without[0].pixels[y * w + x]) continue; n += 1; if (((a >>> 16) & 255) > (a & 255)) blue += 1; } return blue / Math.max(1, n); };
  const rims = [[0.06, 0.2], [0.2, 0.3], [0.3, 0.45], [0.45, 0.6], [0.6, 0.8]].map(([from, to]) => blueIn(from, to));
  console.log(`3: blue cells, from its ember out: ${rims.map((q) => q.toFixed(2)).join(" ")}; blue to red ${[[0.06, 0.2], [0.2, 0.3], [0.3, 0.45], [0.45, 0.6], [0.6, 0.8]].map(([from, to]) => lightAt(from, to).toFixed(2)).join(" ")}`);
  // (Measured 2026-12-23: 0.59 by the ember, 0.01 and 0.03 farther out; burnt through, by a lamp eight times as strong, 0.26 there.)
  ok(rims[0] > 0.42 && rims[2] < 0.12 && rims[3] < 0.12, `3: the ring's own order, blue by the ember and warm round it: ${rims.map((q) => q.toFixed(2)).join(' ')} of its cells are bluer than red`);
  ok(other > all * 0.15, `3: and it is in the picture: ${other} of the ${all} cells round it are other than without it`);
}
console.log(`ok: ${claims} claims`);
