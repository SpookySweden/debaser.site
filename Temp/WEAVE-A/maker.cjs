// THE MAKER: lane C's gathering (Temp/WEAVE-C/cloth.py, nested.py) by the kernel scripts/web-kernel/cloth.c, step for step, each part timed.
"use strict";
const fs = require("fs"), os = require("os"), path = require("path"), crypto = require("crypto"), { execFileSync } = require("child_process"), DIR = path.join(__dirname, "../../scripts/web-kernel");
const text = ["cloth.c", "zoom.c"].map((f) => fs.readFileSync(path.join(DIR, f))), WASM = path.join(os.tmpdir(), `cloth-${text.reduce((h, t) => h.update(t), crypto.createHash("sha1")).digest("hex").slice(0, 12)}.wasm`);
if (!fs.existsSync(WASM)) { const t = `${WASM}.${process.pid}`; execFileSync("clang", ["--target=wasm32", "-msimd128", "-mbulk-memory", "-mnontrapping-fptoint", "-O3", "-ffp-contract=off", "-nostdlib", "-fvisibility=hidden", "-Wl,--no-entry", "-Wl,--export-dynamic", "-Wl,--import-memory", "-Wl,-z,stack-size=65536", "-Wl,--global-base=16384", "-Wl,--strip-all", "-Wl,--export=__heap_base", "-o", t, path.join(DIR, "cloth.c")], { stdio: "inherit" }); fs.renameSync(t, WASM); }
function newRoom(pages = 512) {
  const memory = new WebAssembly.Memory({ initial: pages }), run = new WebAssembly.Instance(new WebAssembly.Module(fs.readFileSync(WASM)), { env: { memory } }).exports; let top = Math.ceil(run.__heap_base.value / 16) * 16, most = top;
  return { memory, run, F: () => new Float32Array(memory.buffer), take: (n) => { const at = top; top += Math.ceil(n / 16) * 16; most = Math.max(most, top); const more = Math.ceil((top - memory.buffer.byteLength) / 65536); if (more > 0) memory.grow(more); return at; }, mark: () => top, back: (t) => { top = t; }, most: () => most };
}
const f32 = (f) => { const b = fs.readFileSync(f); return new Float32Array(b.buffer, b.byteOffset, b.length >> 2); };
/** The coarse web as web.cjs writes it: runs' hills and flows at every step, tiles of ripples. */
function webOf(dir) { const j = JSON.parse(fs.readFileSync(`${dir}/web.json`)), had = new Map(), get = (f) => { if (!had.has(f)) had.set(f, f32(`${dir}/${f}`)); return had.get(f); }; return { j, low: (r, s) => get(`low-${r.k}-${s}.f32`), flow: (r, s) => (fs.existsSync(`${dir}/flow-${r.k}-${s}.f32`) ? get(`flow-${r.k}-${s}.f32`) : null), tile: (k) => get(`tile-${k}.f32`), mid: j.runs[j.runs.length - 1].middle }; }
const SOFT = 1.25, STICK = 4, COOL = 0.5, tables = new Map(), tableOf = (n) => { if (!tables.has(n)) tables.set(n, Float32Array.from({ length: n * 2 }, (_, i) => (i < n ? Math.cos((2 * Math.PI * i) / n) : Math.sin((2 * Math.PI * (i - n)) / n)))); return tables.get(n); };
/** One cloth. `q0`: where its middle began (picture widths from the web's middle), `es`, `et`: along the rope and across. `steps`: which of the web's steps are taken (all). `each`: every step's own push of its strips is made anew so often. */
function gather(room, web, { P, q0, es, et, wide: [ws, wt], gap = 1 / 500, mesh = 0.0014, strip = 0.5, calm = 0, tame = 1.5, fine = 1.15, weight = null, onto = null }) {
  const t0 = performance.now(), T = {}, time = (n, f) => { const t = performance.now(), r = f(); T[n] = (T[n] ?? 0) + performance.now() - t; return r; }, { run, F } = room, mark0 = room.mark(), put = (list) => { const at = room.take(list.length * 4 + 16); F().set(list, at / 4); return at; };
  const ns = Math.round(ws / gap), nt = Math.round(wt / gap), n = ns * nt, en = [es[1] * et[2] - es[2] * et[1], es[2] * et[0] - es[0] * et[2], es[0] * et[1] - es[1] * et[0]], [E1, E2, E3] = [es, et, en].map((v) => put([...v, 0]));
  const [at, go, push, slow] = [0, 1, 2, 3].map(() => room.take(n * 16)); F().fill(0, slow / 4, slow / 4 + n * 4);
  run.even(put(q0.map((v, c) => v + (0.5 - ns / 2) * gap * es[c] + (0.5 - nt / 2) * gap * et[c])), put(es.map((v) => v * gap)), put(et.map((v) => v * gap)), ns, nt, put(weight ?? new Float32Array(nt).fill(1)), at, go);
  time("ripples", () => { const mid = room.take(24); web.j.tiles.forEach(({ dim, cell }, k) => { if (k > 0 && cell / P < 0.72 * gap) return; const m = room.mark(), it = put(web.tile(k)); new Float64Array(room.memory.buffer, mid, 3).set(web.mid); run.rippled(it, ...dim, cell, mid, P, at, go, n, ((web.j.amp / P) * fine ** k) * (k > 0 ? Math.exp(-0.5 * ((calm * P) / cell) ** 2 * 4) : 1)); room.back(m); }); });
  const gs = web.j.gs, runs = web.j.runs, near = runs[runs.length - 1], far = runs[0], boxOf = (r, s) => { const l = r.low[s], c = l.cell / P, b = room.take(32); new Int32Array(room.memory.buffer, b, 4).set([...r.dim, r.round ? 1 : 0]); F().set([...l.from.map((v, i) => (v + r.middle[i] - web.mid[i]) / P + (r.round ? c / 2 : 0)), 1 / c], b / 4 + 4); return [b, c]; };
  const scaled = (a, by) => { const p = room.take(a.length * 4), f = F(); for (let i = 0, o = p / 4; i < a.length; i++, o++) f[o] = a[i] * by; return p; };
  // The strips: each two steps wide, weighed by a cosine, so that their squares sum to one everywhere.
  const many = Math.max(1, Math.round(wt / strip)), step = nt / many, strips = []; for (let j = 0; j <= many; j++) { const r0 = Math.max(0, Math.floor((j - 1) * step)), r1 = Math.min(nt, Math.ceil((j + 1) * step)); strips.push({ r0, rows: r1 - r0, w: put(Float32Array.from({ length: r1 - r0 }, (_, i) => Math.cos((Math.PI / 2) * Math.min(1, Math.abs((r0 + i + 0.5) / step - j))))) }); }
  { const f = F(), g = gs[0]; for (let o = 0; o < n * 4; o += 4) for (let c = 0; c < 3; c++) f[at / 4 + o + c] += g * f[go / 4 + o + c]; }
  let squares = 0; const hold = (over) => put(Float32Array.from({ length: 64 }, (_, i) => Math.exp((-STICK * over * i) / 63))), lies = room.take(16);
  for (let i = 0; i < gs.length - 1; i++) {
    const m0 = room.mark(), g = gs[i], to = gs[i + 1], mid = Math.sqrt(g * to), keep = (g / to) ** 1.5, by = (1 - keep) / mid, over = Math.log(to / g), H = hold(over), [B, c] = boxOf(near, i), [B2] = boxOf(far, i);
    const [p, p2, fl] = time("web read in", () => { const a = web.flow(near, i), v = [scaled(web.low(near, i), 1 / P ** 2), scaled(web.low(far, i), 1 / P ** 2), a ? room.take(a.length * 4) : 0]; if (a) { const f = F(); for (let k = 0, o = v[2] / 4; k < a.length; k += 4, o += 4) { f[o] = a[k] / P; f[o + 1] = a[k + 1] / P; f[o + 2] = a[k + 2] / P; f[o + 3] = a[k + 3]; } } return v; });
    time("the web's push and flow", () => run.coarse(at, go, push, n, mid - g, B, p, B2, p2, fl, H, 1.8, 5.8, Math.exp(-COOL * over)));
    const soft = (SOFT * c) ** 2 / 2, pad = 5 * SOFT * c;
    for (const { r0, rows, w } of strips) {
      const m1 = room.mark(), a = at + r0 * ns * 16, v = go + r0 * ns * 16; time("where a strip lies", () => run.spans(a, rows * ns, 31, E1, E2, 0.003, lies)); const [s0, s1, t1, t2] = F().slice(lies / 4, lies / 4 + 4), ls = s1 - s0 + 2 * pad, lt = t2 - t1 + 2 * pad, cell = Math.max(mesh, ls / 1024, lt / 1024), nx = 2 ** Math.max(3, Math.ceil(Math.log2(ls / cell - 1e-6))), ny = 2 ** Math.max(3, Math.ceil(Math.log2(lt / cell - 1e-6))), q = nx * ny; squares += q;
      const [m, re, im] = [0, 1, 2].map(() => room.take(q * 4)), f = room.take(q * 16), k = (N) => Float32Array.from({ length: N }, (_, x) => (x === N / 2 ? 0 : (2 * Math.PI * (x < N / 2 ? x : x - N)) / (N * cell))), full = (N) => Float32Array.from({ length: N }, (_, x) => Math.exp(-(((2 * Math.PI * (x <= N / 2 ? x : x - N)) / (N * cell)) ** 2) * soft));
      time("strips laid", () => run.strip(a, v, ns, rows, w, E1, E2, E3, s0 - pad, t1 - pad, 1 / cell, nx, ny, (gap / cell) ** 2, m, f));
      time("strips' waves", () => { run.eased(m, re, im, q, tame); const tx = put(tableOf(nx)), ty = put(tableOf(ny)); run.waves(re, im, nx, ny, 1, tx, ty, ty); run.weighs(re, im, nx, ny, put(k(nx)), put(k(ny)), put(full(nx)), put(full(ny)), 1 / q); run.waves(im, re, nx, ny, 1, tx, ty, ty); });
      time("strips told", () => run.told(a, v, push + r0 * ns * 16, slow + r0 * ns * 16, ns, rows, w, E1, E2, E3, s0 - pad, t1 - pad, 1 / cell, nx, ny, m, f, re, im, H, 1.5, 4.5, 2 * c, 0.4 / (to - g) / by)); room.back(m1);
    }
    time("moved", () => run.moved(at, go, push, slow, n, keep, by, to - mid)); room.back(m0);
  }
  const out = { ns, nt, gap, P: F().slice(at / 4, at / 4 + n * 4), V: F().slice(go / 4, go / 4 + n * 4), T, ms: performance.now() - t0, squares, most: room.most() }; void onto; room.back(mark0); return out;
}
module.exports = { newRoom, webOf, gather };
