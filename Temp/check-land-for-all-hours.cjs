/**
 * LAND FOR EVERYBODY, THE WORLD OF THE HOUR (docs/lanes/land-for-all/BRIEF.md, step 1), held without a browser and without growing any land:
 *   body     in 48 universes of 48 (every chosen and every made one first, then the coming ones by dice) the body an entry names is the body in that universe's sky: found again by its patch from the dots of DETAIL low, medium and high, one galaxy seed, one system, one planet,
 *            one id and kind; and the World made of the entry's own numbers is the one the page itself makes there (globe.ts `terrainWorld`), number for number. Planted: the entry read one hour later; it must fail in all 48.
 *   landing  each landing that lies ready (`<n>.json` and its files): on the ball's ground as the files have it, a hand to three metres over the water of its river, which runs within its own width and some steps, not in the sea, and not in the dark for most of the time its sun shines.
 *   lengths  universe n is the same universe whether it lives 60 minutes or 10: the same galaxies, bodies and suns' lives by shares; only how far its worlds have turned differs.
 * node Temp/check-land-for-all-hours.cjs [--hours <folder with <n>.json in it>[,<folder>]] [--plants]
 */
const fs = require('node:fs'), path = require('node:path'), zlib = require('node:zlib'), LFA = path.join(__dirname, 'land-for-all'), K = require('./land-for-all/sky.cjs'), i0 = process.argv.indexOf('--hours');
const FOLDERS = (i0 > 0 ? process.argv[i0 + 1].split(',') : [60, 10].map((m) => path.join(LFA, 'out/hours', String(m)))).filter((d) => fs.existsSync(d)), CHOSEN = path.join(LFA, 'out/chosen'), t0 = Date.now(); let red = 0;
const say = (ok, what) => { if (!ok) red += 1; console.log(ok ? 'ok  ' : 'FAIL', what); };
const { terrainWorld, makeTerrainState } = K.of('starfieldplus/terrain/globe'), { makeWorld, worldBasics } = K.of('starfieldplus/terrain/planet');
/** Everything a World is, as text: arrays by their numbers. */
const print = (w) => JSON.stringify(w, (k, v) => (ArrayBuffer.isView(v) ? Array.from(v) : v instanceof Map ? [...v] : typeof v === 'function' ? String(v).length : v));
/** What is wrong with an entry in the universe `n`: '' if nothing is. */
function wrong(e, n, whole = true) {
  for (const detail of K.DETAILS) {
    const g = K.galaxyAt(n, e.patch, detail); if (g === null) return `${detail}: no dot in patch ${e.patch}`; if (g.seed !== e.galaxy) return `${detail}: another galaxy`;
    if (e.system >= K.shownOf(g)) return `${detail}: system ${e.system} isn't shown`; const s = K.of('starfieldplus/layers').bodiesOf(g.its.systems)[e.system], b = s?.bodies.find((v) => v.planet === e.planet && v.moon === -1); if (!b) return `${detail}: no such planet`;
    const w = worldBasics(b, s.suns[0]); if (w.seed !== e.id || w.kind !== e.kind) return `${detail}: another body (${w.kind})`; if (!whole || detail !== 'high') continue;
    const made = makeWorld(e.made.body, e.made.sun, e.made.seed, e.made.age), page = terrainWorld(Object.assign(makeTerrainState(), { whole: true }), g.its.systems, e.system, e.planet); if (made.seed !== e.id) return 'the entry makes another world'; if (print(made) !== print(page)) return 'its World is not the page\'s';
  }
  return '';
}
const read = (f) => { const b = fs.readFileSync(f), n = b.readUInt32LE(0); return { head: JSON.parse(b.subarray(4, 4 + n)), body: b.subarray(4 + n) }; };
const ready = FOLDERS.flatMap((dir) => fs.readdirSync(dir).filter((f) => /^\d+\.json$/.test(f)).map((f) => { const e = JSON.parse(fs.readFileSync(path.join(dir, f))); return { dir: path.join(dir, String(e.n)), minutes: e.minutes, e }; }));
{ // body
  const list = new Map(); for (const { dir, minutes, e } of ready) list.set(`${minutes}/${e.n}`, { ...e, made: read(path.join(dir, 'small.bin')).head.place.world }); if (fs.existsSync(CHOSEN)) for (const f of fs.readdirSync(CHOSEN)) { const c = JSON.parse(fs.readFileSync(path.join(CHOSEN, f))); if (!list.has(`${c.minutes}/${c.n}`)) list.set(`${c.minutes}/${c.n}`, c); }
  const known = list.size; for (let n = K.Y.cycleAt(Date.now(), 60).n; list.size < 48; n += 1) { if (list.has(`60/${n}`)) continue; const g = K.galaxiesOf(n, 1 + (n % 7)).at(-1), w = K.worldsOf(g, false), one = w[(n * 7919) % w.length]; list.set(`60/${n}`, { n, patch: g.patch, galaxy: g.seed, system: one.system, planet: one.planet, id: one.seed, kind: one.kind, made: K.madeOf(one) }); }
  const all = [...list.values()].slice(0, 48), bad = all.map((e) => [e.n, wrong(e, e.n)]).filter(([, w]) => w); say(bad.length === 0, `the body in the entry is the body in the sky, ${all.length - bad.length} of ${all.length} (${Math.min(known, 48)} chosen or made ones among them) ${bad.slice(0, 3).join(' | ')}`);
  const late = all.map((e) => wrong(e, e.n + 1, false)).filter(Boolean).length; say(late === all.length, `planted, one hour later: seen in ${late} of ${all.length}`); console.log('    ', Date.now() - t0, 'ms');
}
{ // landing
  const { frameAt } = require('./land-for-all/land.cjs'), { facePoint, FACES } = require('./round-ground/world.cjs').code(), RAD = 6371000, D = Math.PI / 180, dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; let sound = 0; const bad = [], dark = []; void facePoint; void frameAt;
  for (const { dir, minutes, e } of ready) {
    const { place, more } = read(path.join(dir, 'ball.bin')).head, q = place.at; const g = K.galaxyAt(e.n, e.patch), w = K.worldsOf(g).find((v) => v.system === e.system && v.planet === e.planet), [a, b] = w.day.map((f) => f * minutes * 60); let dim = 0; for (let k = 0; k < 600; k += 1) if (dot(K.sunAt(g, w, a + ((b - a) * (k + 0.5)) / 600), q) > Math.sin(-6 * D)) dim += 1; dark.push(dim / 600);
    let why = dim < 300 ? `in the dark ${100 - Math.round(dim / 6)} in 100` : ''; if (dot(place.sun, q) < 0) why ||= 'the hour told is a night';
    // (Its own square of level 8, as the page unpacks it.)
    if (more.length) { let f = 0, top = -1; FACES.forEach((F, k) => { const d = dot(q, F.slice(0, 3)); if (d > top) { top = d; f = k; } }); const F = FACES[f], u = ((dot(q, F.slice(3, 6)) / top + 1) / 2) * 65536, v = ((dot(q, F.slice(6, 9)) / top + 1) / 2) * 65536, name = `8/${f}/${Math.floor(u)}/${Math.floor(v)}`, from = more.find((m) => read(path.join(dir, m)).head.heads.some((h) => h[0] === name));
      if (!from) why ||= `the square of its landing, ${name}, is in no file`; else { const S = square(read(path.join(dir, from)), name), x = (u - Math.floor(u)) * 128, y = (v - Math.floor(v)) * 128, step = (2 / 65536) * RAD / 128, k = (Math.round(y) + 4) * 136 + Math.round(x) + 4; let near = 1e9, half = 0; for (const [x0, y0, x1, y1, h] of S.lines) { const dx = x1 - x0, dy = y1 - y0, t = Math.min(1, Math.max(0, ((x - x0) * dx + (y - y0) * dy) / Math.max(1e-9, dx * dx + dy * dy))), d = Math.hypot(x - x0 - t * dx, y - y0 - t * dy) * step; if (d - h < near - half) { near = d; half = h; } }
        if (S.kind[k] >= 13 && S.kind[k] <= 16) why ||= 'in the water'; if (Math.abs(S.h[k] - place.height) > 2.5) why ||= `the ground there is ${S.h[k].toFixed(1)}, told ${place.height.toFixed(1)}`; if (near > half + 12 || near < half) why ||= `its river is ${near.toFixed(1)} m off, half ${half.toFixed(1)}`; if (place.height < 1) why ||= 'at the level of the sea'; } }
    if (why) bad.push(`${minutes}/${e.n}: ${why}`); else sound += 1; }
  say(bad.length === 0, `each landing dry, by its river, not in the dark: ${sound} of ${ready.length}${dark.length ? ` (light ${Math.round(100 * Math.min(...dark))} to ${Math.round(100 * Math.max(...dark))} in 100 of the time its sun shines)` : ''} ${bad.join(' | ')}`); console.log('    ', Date.now() - t0, 'ms');
}
/** One square out of a file of them (Temp/round-ground/pack.cjs): its heights before beds are cut, kinds and rivers. */
function square({ head, body }, name) { const b = zlib.gunzipSync(body), N = 136 * 136, M = head.heads.length, m = head.heads.findIndex((h) => h[0] === name), q = ((2 / 65536) * 6371000) / 128 / 64, z = new Int32Array(N), h = new Float32Array(N); for (let k = 0; k < N; k += 1) { const x = k % 136, v = b[m * N + k] + b[(M + m) * N + k] * 256 + b[(2 * M + m) * N + k] * 65536; z[k] = (v & 1 ? -(v + 1) / 2 : v / 2) + (x ? z[k - 1] : 0) + (k >= 136 ? z[k - 136] : 0) - (x && k >= 136 ? z[k - 137] : 0); h[k] = z[k] * q; }
  let at = M * (N * 5 + 1156); for (let k = 0; k < m; k += 1) at += head.heads[k][1] * 8; const many = head.heads[m][1], r = (c, k) => b[at + c * many + k], lines = Array.from({ length: many }, (_, k) => { const x = r(0, k) + r(1, k) * 256, y = r(2, k) + r(3, k) * 256; return [x / 32 - 64, y / 32 - 64, (x + r(4, k) - 128) / 32 - 64, (y + r(5, k) - 128) / 32 - 64, 2 ** ((r(7, k) - 80) / 16)]; }); return { h, kind: b.subarray((3 * M + 2 * m) * N, (3 * M + 2 * m + 1) * N), lines }; }
{ // lengths
  const n = K.Y.cycleAt(Date.now(), 10).n, g = K.galaxiesOf(n, 1)[0], w = K.worldsOf(g)[0], src = ['rails', 'places', 'galaxies', 'fate', 'book-held', 'structure'].map((f) => fs.readFileSync(path.join(K.LIB, `cyclical/${f}.ts`), 'utf8').replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, '')), a = K.sunAt(g, w, 0.5 * 3600), b = K.sunAt(g, w, 0.5 * 600);
  say(src.every((t) => !/minutes/i.test(t)), `universe ${n} is one universe at 60 minutes and at 10: nothing that makes its web, galaxies, worlds or suns' lives is told how long it lasts`); say(a.some((v, k) => v !== b[k]), 'and in the middle of it its worlds are turned otherwise, for they turn by real seconds'); say(K.Y.cycleAt(Date.now(), 60).n !== n, `at one moment they are different ones: ${K.Y.cycleAt(Date.now(), 60).n} and ${n}`); }
console.log(red === 0 ? 'ALL GREEN' : `${red} RED`, Date.now() - t0, 'ms'); process.exit(red ? 1 : 0);
