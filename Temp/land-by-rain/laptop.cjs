// FOR THE LAPTOP, alone: a fall to a world's ground in 2 and in 3 seconds with the page drawing every picture and the two helpers at work, land growing beside the tiles,
// against `main`:   node Temp/land-by-rain/laptop.cjs [origin/main, or a folder] [--rounds 2] [--seconds 2,3]     (--dot 4 or 5: his dot size; about 50 s a dot size, a fall and a round)
// Every fall is a process of its own, turn about, never two at once, three kinds: as it really works; the same with the helpers growing nothing (silent); and `main`: his picture's size (480 x 270 cells), sixty pictures a second, the site's own drawing (terrainDraw), its
// tiles and two helper threads. It tells when REGION and COUNTRY are whole (seconds from touching the ground: under 0 is before it), when the last tile is in, and what a
// picture took: the middle one, the slow ones (one in twenty is slower) and the slowest. No browser: what the browser adds is the same on both sides.
const fs = require('node:fs'); const os = require('node:os'); const path = require('node:path'); const { execFileSync, spawnSync } = require('node:child_process');
const ROOT = path.join(__dirname, '..', '..'); const value = (n, or) => (process.argv.includes(n) ? process.argv[process.argv.indexOf(n) + 1] : or);
const FROM = 4, TO = 1.014, BEFORE = 4, AFTER = 10, DRAG = 5; const [W, H] = value('--dot', '4') === '5' ? [384, 216] : [480, 270];

async function one(tree, grown, seconds, silent) {
  const D = require(path.join(tree, 'Temp', 'terrain-bake2', 'drive.cjs')); const { T, TL, B } = D; D.FIN.READ.on = true; const [w] = D.worldsOf(['temperate'], 1); const g = D.SPOTS.range;
  // (The camera's whole way down, worked out before the clock starts: over the place it comes down to, and a little back from it at the last, as the tilt has it.)
  const STEPS = 160; const n = g.heading, nl = Math.hypot(...n); const way = Array.from({ length: STEPS + 1 }, (_, k) => {
    const away = 1 + (FROM - 1) * ((TO - 1) / (FROM - 1)) ** (k / STEPS); const back = Math.min(0.06, 2 * (away - 1)); const q = g.p.map((v, i) => v - (n[i] / nl) * back), ql = Math.hypot(...q);
    const cam = T.makeCamera(q[0] / ql, q[1] / ql, q[2] / ql, n[0] / nl, n[1] / nl, n[2] / nl, away, 0.00005); cam.user = 0; for (let f = 0; f < 120; f += 1) T.cameraStep(cam, 1 / 60, 0.5); cam.user = 0;
    return T.cameraBasis(cam, { px: 0, py: 0, pz: 0, rx: 0, ry: 0, rz: 0, dx: 0, dy: 0, dz: 0, fx: 0, fy: 0, fz: 0 });
  });
  // (Then, from `DRAG` seconds after landing, slowly ahead over the ground, as a hand drags it.)
  const last = way[STEPS]; const ahead = (() => { const p = [last.px, last.py, last.pz], l = Math.hypot(...p), u = p.map((v) => v / l); const d = n.map((v, i) => v / nl - u[i] * (n[0] * u[0] + n[1] * u[1] + n[2] * u[2]) / nl), dl = Math.hypot(...d); return { u, d: d.map((v) => v / dl) }; })();
  const dragged = (far) => { const { u, d } = ahead, c = Math.cos(far), s = Math.sin(far); const turn = (x, y, z) => { const a = x * u[0] + y * u[1] + z * u[2], b = x * d[0] + y * d[1] + z * d[2]; const a2 = a * c - b * s, b2 = a * s + b * c; return [0, 1, 2].map((i) => [x, y, z][i] + (a2 - a) * u[i] + (b2 - b) * d[i]); }; const o = {}; for (const k of ['p', 'r', 'd', 'f']) { const v = turn(last[`${k}x`], last[`${k}y`], last[`${k}z`]); [o[`${k}x`], o[`${k}y`], o[`${k}z`]] = v; } return o; };
  const own = []; let hand = null, Live = null, Ball = null; const Shim = grown ? require('./shim.cjs').makeShim() : require(path.join(tree, 'Temp', 'terrain-bake2', 'shim.cjs')).makeShim();
  if (grown) { const of = (f) => D.load(path.join(tree, 'app/lib/backdrops/starfieldplus/terrain/grown', `${f}.ts`)); Live = of('live'); Ball = of('ball'); hand = Live.makeLandHand(); const S = of('switch'); S.GROWN.rain = true; S.landHand.see = (...a) => { const f = performance.now(); hand.see(...a); own.push(performance.now() - f); }; }
  // (SILENT: all of it but the growing: what is asked of a helper never comes to it, once the whole world's land is in.)
  const quiet = (worker) => { const post = worker.postMessage.bind(worker); worker.postMessage = (m, x) => { if (m.type !== 'land-grow' || m.name < 0) post(m, x); }; return worker; };
  const pool = B.createBakePool(() => (hand === null ? new Shim() : hand.tap(silent ? quiet(new Shim()) : new Shim())), { idleMs: 60_000 }); TL.bakeHand.start = () => pool;
  const ts = T.makeTerrainState(); const px = new Uint32Array(W * H); const took = { far: [], fall: [], down: [], settled: [], drag: [] }; let worldIn = null, tilesIn = null; const whole = [null, null, null, null]; let end = null;
  // (--why: what the slow pictures were busy with.)
  const why = process.argv.includes('--why') ? {} : null; if (why !== null) { for (const [m, names] of [[TL, ['bakeSome', 'sendMore', 'landCame', 'finest']], [D.load(path.join(tree, 'app/lib/backdrops/starfieldplus/terrain/heights.ts')), ['heightAt']]]) for (const k of names) { const f = m[k]; if (f === undefined || k === 'finest' || k === 'heightAt') continue; m[k] = (...a) => { const s = performance.now(); try { return f(...a); } finally { why[k] = (why[k] ?? 0) + performance.now() - s; } }; } const { PerformanceObserver } = require('node:perf_hooks'); new PerformanceObserver((l) => { for (const e of l.getEntries()) if (e.duration > 4) console.log(`gc ${e.duration.toFixed(0)} ms at ${((e.startTime - t0) / 1000 - BEFORE).toFixed(2)}`); }).observe({ entryTypes: ['gc'] }); }
  const t0 = performance.now(); let next = t0;
  for (;;) {
    const t = (performance.now() - t0) / 1000 - BEFORE; if (t > seconds + AFTER) break; const s = Math.max(0, Math.min(1, t / seconds)); const basis = t > seconds + DRAG ? dragged((t - seconds - DRAG) * 0.012) : way[Math.round(s * STEPS)]; const clock = 100 + t;
    const from = performance.now(); const st = T.terrainDraw(ts, w, px, W, H, { cx: W / 2, cy: H / 2, r: H / 2, away: Infinity, lx: -0.6, ly: -0.7, lz: -0.38, spin: 0.9, tilt: 0.2, colour: D.palette['light-blue'], sun: D.palette.flavine, airHeight: 0.04, palette: D.palette, clock, fovHalf: 0.5, camera: basis, manmade: false, weather: null, bakeMs: T.BAKE_MS });
    took[t < 0 ? 'far' : s < 1 ? 'fall' : t < seconds + 2 ? 'down' : t < seconds + DRAG ? 'settled' : 'drag'].push(performance.now() - from); if (why !== null) { const ms0 = performance.now() - from; if (ms0 > 18 && t > -2) console.log(`slow ${ms0.toFixed(0)} ms at ${t.toFixed(2)}: ${Object.entries(why).map(([k, v]) => `${k} ${v.toFixed(1)}`).join(', ')}, see ${own.at(-1)?.toFixed(1)}, baked ${st.baked}, batch ${[...ts.seen.values()][0].tiles.batch?.length}, easing ${[...ts.seen.values()][0].tiles.easing?.length}`); for (const k of Object.keys(why)) why[k] = 0; } const wt = [...ts.seen.values()][0].tiles;
    if (s === 1 && t < seconds + DRAG) { if (st.wanted === 0 && wt.stale.length === 0 && wt.rivers.baked) tilesIn ??= t - seconds; else tilesIn = null; }
    if (hand !== null) { const land = hand.landOf(w); if (land?.world) { worldIn ??= t + BEFORE; const p = way[STEPS], l = Math.hypot(p.px, p.py, p.pz); end ??= Live.wantedAt([p.px / l, p.py / l, p.pz / l], TO - 1); for (const v of [1, 2]) if (whole[v] === null && end.filter((x) => Ball.whereIs(x).l === v).every((x) => land.kept.has(x))) whole[v] = t - seconds; } }
    next = Math.max(next + 1000 / 60, performance.now()); await D.sleep(Math.max(0, next - performance.now()));
  }
  const at = (v, q) => [...v].sort((a, b) => a - b)[Math.min(v.length - 1, Math.floor(v.length * q))]; const told = (v) => ({ middle: at(v, 0.5), slow: at(v, 0.95), slowest: at(v, 1), over33: v.filter((x) => x > 33).length, many: v.length });
  pool.end(); console.log(`GOT ${JSON.stringify({ worldIn, whole: whole.slice(1), tilesIn, far: told(took.far), fall: told(took.fall), down: told(took.down), settled: told(took.settled), drag: told(took.drag), own: told(own.length > 0 ? own : [0]), land: hand?.told ?? null })}`); process.exit(0);
}

if (process.argv.includes('--one')) one(value('--one'), process.argv.includes('--grown'), +value('--seconds'), process.argv.includes('--silent')).catch((e) => { console.error(e); process.exit(1); });
else {
  const main = process.argv[2] && !process.argv[2].startsWith('--') ? process.argv[2] : 'origin/main'; const rounds = +value('--rounds', 2); let tree = main, tmp = null;
  if (!fs.existsSync(path.join(main, 'app', 'lib'))) { tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'land-main-')); execFileSync('git', ['archive', '-o', path.join(tmp, 'a.tar'), main, 'app/lib', 'Temp/terrain-bake2'], { cwd: ROOT }); execFileSync('tar', ['-xf', 'a.tar'], { cwd: tmp }); tree = tmp; }
  const run = (where, grown, seconds, silent = false) => { const r = spawnSync(process.execPath, [__filename, '--one', path.resolve(where), '--seconds', String(seconds), '--dot', value('--dot', '4'), ...(grown ? ['--grown'] : []), ...(silent ? ['--silent'] : [])], { encoding: 'utf8', env: { ...process.env, NODE_PATH: path.join(ROOT, 'node_modules') } }); const line = r.stdout.split('\n').find((l) => l.startsWith('GOT ')); if (!line) throw new Error(r.stderr || r.stdout); return JSON.parse(line.slice(4)); };
  const med = (v) => (v.some((x) => x === null) ? null : [...v].sort((a, b) => a - b)[v.length >> 1]); const s = (v) => (v === null ? 'not in time' : `${v.toFixed(2)} s`); const ms = (v) => v.toFixed(1).padStart(5);
  for (const seconds of value('--seconds', '2,3').split(',').map(Number)) {
    const land = [], was = [], still = []; const kinds = [() => was.push(run(tree, false, seconds)), () => land.push(run(ROOT, true, seconds)), () => still.push(run(ROOT, true, seconds, true))];
    for (let k = 0; k < rounds; k += 1) for (const go of k % 2 === 0 ? kinds : [...kinds].reverse()) go();
    console.log(`\nDOWN IN ${seconds} s (${rounds} falls each). WORLD in ${s(med(land.map((r) => r.worldIn)))} from the first picture; from touching the ground: ${['REGION', 'COUNTRY'].map((n, l) => `${n} whole ${s(med(land.map((r) => r.whole[l])))}`).join(', ')}; the last tile ${s(med(land.map((r) => r.tilesIn)))} (main ${s(med(was.map((r) => r.tilesIn)))}); ${med(land.map((r) => r.land.ms / Math.max(1, r.land.grown))).toFixed(0)} ms a piece, ${med(land.map((r) => r.land.dropped))} let go; its own share of a picture: the middle ${med(land.map((r) => r.own.middle)).toFixed(2)} ms, the slowest ${med(land.map((r) => r.own.slowest)).toFixed(1)}`);
    for (const [part, name] of [['far', 'before it, from orbit'], ['fall', 'coming down'], ['down', 'the first 2 s down'], ['settled', 'then, at rest'], ['drag', 'a slow drag']]) { const of = (v) => ['middle', 'slow', 'slowest'].map((q) => ms(med(v.map((r) => r[part][q])))).join(' ') + ` (${v.reduce((n, r) => n + r[part].over33, 0)} over 33)`; console.log(`  a picture ${name.padEnd(22)} middle, slow, slowest (ms):  as it works ${of(land)}   helpers silent ${of(still)}   main ${of(was)}`); }
  }
  if (tmp !== null) fs.rmSync(tmp, { recursive: true, force: true });
}
