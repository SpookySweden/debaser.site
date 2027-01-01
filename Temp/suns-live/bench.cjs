// @serial: a stopwatch.
/**
 * SEVERAL KERNELS OVER ONE RECORDED RIDE, by turns in one process. bash Temp/suns-live/bench.sh <young | middle | old> "<name>=<flags of clang>" ...      (GitHub, never SERVER)
 * The ride's numbers (eye, moment, light) are written down picture by picture as the page hands them over; then each kernel is given all 720 again and again. Each kernel's list and picture are set beside the first one's.
 */
const fs = require('node:fs'), { stand, W, H } = require('../every-speck/kit.cjs'), { way, N } = require('../every-speck/road.cjs'), [which, ...names] = process.argv.slice(2), ROUNDS = 5;
const rides = []; let made = null;
const Instance = WebAssembly.Instance; { WebAssembly.Instance = function (m, more) { const i = new Instance(m, more), e = i.exports, lay = e.lay; if (e.deal === undefined || e.sky === undefined) return i; made = e; return { exports: { ...e, memory: e.memory, lay(w, h) { rides.push([new Uint8Array(e.memory.buffer, e.at(0), 256).slice(), new Uint8Array(e.memory.buffer, e.at(1), 256).slice()]); lay(w, h); } } }; }; }
const T = stand(which, { on: true }), to = T.far();
T.off(6000, 60); for (let n = 0; n < N; n += 1) { T.hold(way(n, to)); T.step(); T.draw(); }
const part = (k, size) => new Uint8Array(made.memory.buffer, made.at(k), size).slice(), tables = [[2, part(2, 2048)], [3, part(3, 1024)], [4, part(4, (65536 + 16384 + 4096) * 4)], [5, part(5, 65536)]], at = (l, f) => [...l].sort((a, b) => a - b)[Math.floor(l.length * f)], ms = globalThis.__ms;
const K = names.map((n) => { const e = new Instance(new WebAssembly.Module(fs.readFileSync(`Temp/suns-live/out/${n}.wasm`))).exports; e.open(); e.window(W * H); const k = e.exports ?? e; for (const [w, b] of tables) new Uint8Array(k.memory.buffer, k.at(w), b.length).set(b); k.galaxy(); return { n, k, t: [[], [], [], []], diff: 0, sums: null }; });
/* (Between two crowds the page draws the rest of its picture: the kernel's memory is cold again.) */
const OTHER = new Float64Array(3 << 18); let heat = 0; const cold = () => { for (let i = 0; i < OTHER.length; i += 8) heat += OTHER[i]; };
const ground = new Uint32Array(W * H).fill(0xff050703), ride = rides.slice(-N), first = [];
for (let r = 0; r <= ROUNDS; r += 1) for (const v of r % 2 ? [...K].reverse() : K) { const { k } = v, buf = k.memory.buffer, p = new Uint8Array(buf, k.at(0), 256), d = new Uint8Array(buf, k.at(1), 256), px = new Uint32Array(buf, k.at(6), W * H), sums = []; ride.forEach(([a, b], n) => { p.set(a); d.set(b); px.set(ground); cold(); const t0 = ms(); k.begin(); k.sky(W, H); const t1 = ms(); for (let q = 0; q < 7; q += 1) k.deal(q, W, H); const t2 = ms(); k.lay(W, H); const t3 = ms();
  if (r > 0) { v.t[0].push(t1 - t0); v.t[1].push(t2 - t1); v.t[2].push(t3 - t2); v.t[3].push(t3 - t0); } else { if (v === K[0]) first.push(px.slice()); else { let x = 0; for (let i = 0; i < px.length; i += 1) if (px[i] !== first[n][i]) x += 1; v.diff += x; } for (let q = 0; q < 12; q += 1) sums[q] = (sums[q] ?? 0) + k.told(q); } }); if (r === 0) v.sums = sums.map((s) => Math.round(s / N)); }
for (const v of K) console.log(`BENCH ${which} ${v.n}: middle ${at(v.t[3], 0.5).toFixed(2)}, one in twenty ${at(v.t[3], 0.95).toFixed(2)} ms; dust ${at(v.t[0], 0.5).toFixed(2)}, dealing ${at(v.t[1], 0.5).toFixed(2)}, laying ${at(v.t[2], 0.5).toFixed(2)}; cells unlike the first's ${(v.diff / N).toFixed(1)} a picture; counts ${v.sums.join(' ')}`);
console.log(`BENCH on ${require('node:os').cpus()[0].model}`);
