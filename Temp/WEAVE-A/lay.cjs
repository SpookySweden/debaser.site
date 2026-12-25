// A PATCH OF THE WEB AS IT STANDS IN SPACE, and what one sees of it from a side, in slices one behind another (over.cjs reads them from the front to the back).
// scene(k, places): its cloth, laid down in parts and brought together by the nearest pull (over.c); once for every side, by four hands, kept beside (Temp/WEB-DEPTH/kept). lay(k, { turn, tip, size, half, ... }): the slices.
"use strict";
const fs = require("fs"), os = require("os"), path = require("path"), v8 = require("v8"), { execFileSync } = require("child_process"), crypto = require("crypto"), { Worker, isMainThread, workerData } = require("worker_threads");
const { lib } = require("../WEB-DEPTH/kit.cjs"), L = (n) => lib(`cyclical/${n}`), KEPT = path.join(__dirname, "../WEB-DEPTH/kept"), SRC = path.join(__dirname, "over.c"), sha = (...a) => a.reduce((h, v) => h.update(v), crypto.createHash("sha1")).digest("hex").slice(0, 12);
const WASM = path.join(os.tmpdir(), `weave-a-${sha(fs.readFileSync(SRC))}.wasm`);
if (!fs.existsSync(WASM)) { const t = `${WASM}.${process.pid}`; execFileSync("clang", ["--target=wasm32", "-msimd128", "-mbulk-memory", "-mnontrapping-fptoint", "-O3", "-ffp-contract=off", "-nostdlib", "-fvisibility=hidden", "-Wl,--no-entry", "-Wl,--export-dynamic", "-Wl,--import-memory", "-Wl,--max-memory=4294967296", "-Wl,-z,stack-size=8192", "-Wl,--global-base=16384", "-Wl,--strip-all", "-Wl,--export=__heap_base", "-o", t, SRC], { stdio: "inherit" }); fs.renameSync(t, WASM); }
function newRoom() {
  const memory = new WebAssembly.Memory({ initial: 2048, maximum: 65536 }), its = new WebAssembly.Instance(new WebAssembly.Module(fs.readFileSync(WASM)), { env: { memory } }).exports; let top = Math.ceil(its.__heap_base.value / 16) * 16;
  return { memory, run: its, take: (n) => { const at = top; top += Math.ceil(n / 16) * 16 + 16; const more = Math.ceil((top - memory.buffer.byteLength) / 65536); if (more > 0) memory.grow(more); return at; }, mark: () => top, back: (t) => { top = t; } };
}
const S = L("web-still.ts"), H = L("web-hairs.ts"), HANDS = 4;
/** `times`, `by`: how often and how strongly the nearest pull is given; `n` squares each way over `reach` picture widths; `own`, `about`: near, and round about (squares); `least`: from so many times even on; `deal`: galaxies to so much matter as one of LAYER.gap's. */
const PULL = { times: 3, by: 1.2, n: 320, reach: 1.32, own: 1, about: 5, least: 12, settled: 0.5, deal: 9 };
if (isMainThread || !workerData?.weave) {
  // (five.cjs makes a folder of its first word as it is read: it is told one.)
  const word = process.argv[2]; process.argv[2] = os.tmpdir(); const F = require("../WEB-FIDELITY/five.cjs"); process.argv[2] = word; const { N, E } = F, WHERE = JSON.parse(fs.readFileSync(path.join(__dirname, "where.json"), "utf8"));
  const net = () => { const f = path.join(KEPT, "net-a"); if (fs.existsSync(f)) return v8.deserialize(fs.readFileSync(f)); const n = L("web-net.ts").netOf(L("web-zoom.ts").newRoom(), L("rails.ts").CYCLICAL_SEED); fs.writeFileSync(f, v8.serialize(n)); return n; };
  /** Makes a patch's scene if there is none; hands { name, k, middle, counts }. */
  const known = new Map();
  function scene(k, places = WHERE[k].places, pull = {}) {
    const how = { ...PULL, ...pull }, name = sha(JSON.stringify([k, places, how]), fs.readFileSync(SRC), "3"), told = path.join(KEPT, `scene-${name}.json`); if (known.has(name)) return known.get(name);
    if (!fs.existsSync(told)) {
      const t0 = performance.now(), patch = F.chainOf(places)[k - 1], cells = how.n ** 3, weave = { how, k, name, flags: new SharedArrayBuffer(64), sums: Array.from({ length: HANDS }, () => new SharedArrayBuffer(cells * 4)), hills: Array.from({ length: how.times }, () => new SharedArrayBuffer(cells * 4)), its: patch.cloth, wide: H.wideOf(k), net: net(), counts: new SharedArrayBuffer(HANDS * 8) }, it = new Int32Array(weave.flags), t1 = performance.now();
      for (let hand = 0; hand < HANDS; hand++) new Worker(__filename, { workerData: { weave: { ...weave, hand } } }); while (Atomics.load(it, 1) < 1) { const r = Atomics.wait(it, 1, 0, 280000); if (r === "timed-out" || Atomics.load(it, 2)) throw new Error("no scene"); }
      const c = new Int32Array(weave.counts), counts = Array.from({ length: HANDS }, (_, i) => [c[i * 2], c[i * 2 + 1]]); fs.writeFileSync(told, JSON.stringify({ name, k, middle: patch.middle, how, counts })); console.log(`  scene of depth ${k}: ${(counts.reduce((a, b) => a + b[0], 0) / 1e6).toFixed(1)} million parts, ${counts.reduce((a, b) => a + b[1], 0)} galaxies; ${((t1 - t0) / 1000).toFixed(1)} s to gather or read, ${((performance.now() - t1) / 1000).toFixed(1)} s on four to weave`);
    }
    const got = JSON.parse(fs.readFileSync(told, "utf8")); known.set(name, got); return got;
  }
  /** The scenes this room holds, the last two. */
  let room = null, base = 0, held = [];
  function hold(sc) {
    let it = held.find((h) => h.name === sc.name); if (it) return it; if (!room) { room = newRoom(); base = room.mark(); } if (held.length >= 2) { held = []; room.back(base); }
    const read = (kind, j, each) => { const all = sc.counts.reduce((a, c) => a + c[j], 0), at = room.take(all * each + 16); let o = at; for (let i = 0; i < HANDS; i++) { const size = sc.counts[i][j] * each; if (size === 0) continue; const fd = fs.openSync(path.join(KEPT, `scene-${sc.name}-${kind}-${i}`)), b = Buffer.from(room.memory.buffer, o, size); for (let g = 0; g < size;) g += fs.readSync(fd, b, g, Math.min(size - g, 1 << 30), g); fs.closeSync(fd); o += size; } return [at, all]; };
    const [parts, many] = read("parts", 0, 10), [gal, stars] = read("stars", 1, 20); it = { ...sc, parts, many, gal, stars }; held.push(it); return it;
  }
  function viewOf(k, { turn = 0, tip = 0, size = N.sizeAt(k), w = 384, h = Math.round((w * 9) / 16), where = WHERE[k] }) {
    const s0 = { at: [0, 0, 0], turn: ((where.seen + turn) * Math.PI) / 180, tip: (where.tip ?? 0) + (tip * Math.PI) / 180, size }, e = E.eyeOf(s0, w, h), e0 = E.eyeOf({ ...s0, turn: (where.seen * Math.PI) / 180, tip: where.tip ?? 0 }, w, h), wide = 2 * e.lens * N.sizeAt(k);
    const look = where.look.map((v, c) => v + wide * ((where.aside?.[0] ?? 0) * e0.right[c] + (where.aside?.[1] ?? 0) * e0.down[c])); return { at: look.map((v, c) => v - e.ahead[c] * size), right: e.right, down: e.down, ahead: e.ahead, lens: e.lens, size, w, h, depth: k, runs: 0 };
  }
  /** `list`: [{ scene, share?, comes? }]; two where one patch goes over into the next, `share` of the finer. */
  function see(view, list, { half = 0.1, bins = 64, some = 1 } = {}) {
    const its = list.map((l) => hold(l.scene)), it = list.length > 1 && !held.includes(its[0]) ? [hold(list[0].scene), hold(list[1].scene)] : its, t0 = performance.now(), mark = room.mark(), { run, memory } = room, cells = view.w * view.h, width = 2 * view.lens * view.size, e = room.take(96), vol = room.take(cells * bins * 8), gal = room.take(it.reduce((a, s) => a + s.stars, 0) * 20 + 20), sh = room.take(32); let stars = 0; new Float32Array(memory.buffer, vol, cells * bins * 2).fill(0);
    it.forEach((sc, i) => {
      const wide = H.wideOf(sc.k), across = sc.how.reach * wide, per = sc.how.n / across, told = S.toldOf({ ...view, at: view.at.map((v, c) => v - sc.middle[c]) }, 1); told[14] = view.size - half * width; told[15] = 1 / (2 * half * width); told[16] = (told[12] * told[12]) / (1.5 * S.LAYER.half * width) / per ** 3; new Float32Array(memory.buffer, e, 21).set(told); run.nearest(sc.how.n, -across / 2, -across / 2, -across / 2, per, 1);
      const share = new Float32Array(memory.buffer, sh, 7); share.fill(0); if (it.length > 1) { const fine = it[1], r = 0.5 * fine.how.reach * H.wideOf(fine.k) * per, c = fine.middle.map((v, q) => (v - sc.middle[q] + across / 2) * per); share.set([list[1].share, ...c, r * 0.6, r * 0.97, i]); }
      run.shown_(sc.parts, sc.many, e, view.w, view.h, bins, sh, vol); if (some > 0) stars += run.lights_(sc.gal, sc.stars, e, view.w, view.h, bins, sh, typeof some === "number" ? some : some[i], gal + stars * 20);
    });
    run.smooth(vol, cells, bins); const out = { w: view.w, h: view.h, bins, half, vol: new Float32Array(memory.buffer, vol, cells * bins * 2).slice(), gal: new Float32Array(memory.buffer, gal, stars * 5).slice(), ms: performance.now() - t0 }; room.back(mark); return out;
  }
  const lay = (k, how = {}) => see(viewOf(k, how), [{ scene: scene(k, (how.where ?? WHERE[k]).places ?? WHERE[k].places, how.pull) }], { some: k === 4 ? 1 : k === 5 ? 0.12 : 0, ...how });
  module.exports = { F, lay, see, scene, viewOf, WHERE, N, E, S, patchOf: (k) => F.chainOf(WHERE[k].places)[k - 1] };
} else {
  const { hand: me, how, name, flags, sums, hills, its, wide, net: told, counts, k } = workerData.weave, it = new Int32Array(flags); void k;
  try {
    const { times, by, n, own, about, least, settled, reach, deal } = how, across = reach * wide, cells = n ** 3, per = n / across, room = newRoom(), { run, memory } = room, F32 = (at, m) => new Float32Array(memory.buffer, at, m), net = room.take(told.at.byteLength); F32(net, told.at.length).set(told.at);
    const meet = () => { const was = Atomics.load(it, 5); if (Atomics.add(it, 4, 1) === HANDS - 1) { Atomics.store(it, 4, 0); Atomics.add(it, 5, 1); Atomics.notify(it, 5); } else while (Atomics.load(it, 5) === was) Atomics.wait(it, 5, was, 1000); };
    const laid = L("web-net.ts").laidOut(room, net, its, wide, 0), side = 64, cell = (1.6 * wide) / side, mesh = room.take(32), thick = room.take(side ** 3 * 4), dots = room.take(its.dots.byteLength), hold = Array.from({ length: times }, () => room.take(cells * 4)), mark = room.mark(), g = room.take(cells * 4), g2 = me === 0 ? room.take(cells * 4) : 0, row = room.take((n * n + n) * 4), parent = its.d * its.r, fine = (parent * S.LAYER.finest) / wide;
    run.nearest(n, -across / 2, -across / 2, -across / 2, per, by); new Int32Array(memory.buffer, mesh, 4).set([side, side, side, 0]); F32(mesh + 16, 4).set([-(cell * side) / 2, -(cell * side) / 2, -(cell * side) / 2, 1 / cell]); F32(dots, its.dots.length).set(its.dots); run.laid(mesh, dots, its.dots.length / 4, (its.d / cell) ** 3, thick);
    for (let s = 0; s < times; s++) {
      run.settle(laid.carrier, laid.q, laid.parents, mesh, thick, fine * settled, S.LAYER.less, S.LAYER.top, (parent * per) ** 3, g, me, HANDS); new Float32Array(sums[me]).set(F32(g, cells)); meet();
      if (me === 0) fs.writeSync(2, `   settled ${s + 1} at ${(performance.now() / 1000).toFixed(1)} s\n`);
      if (me === 0) { const all = F32(g, cells); for (let j = 1; j < HANDS; j++) { const b = new Float32Array(sums[j]); for (let i = 0; i < cells; i++) all[i] += b[i]; } F32(g2, cells).set(all); run.soften(g2, n, about, 2, row); run.hills(g, g2, cells, least); run.soften(g, n, own, 2, row); new Float32Array(hills[s]).set(F32(g, cells)); } meet();
      F32(hold[s], cells).set(new Float32Array(hills[s])); run.more(hold[s]);
    }
    const t9 = performance.now(), say = (w) => me === 0 && fs.writeSync(2, `   ${w} ${((performance.now() - t9) / 1000).toFixed(1)} s\n`); room.back(mark); const most = 60e6, seats = 2e6, found = room.take(4), stars = room.take(seats * 20), parts = room.take(most * 10), gap = S.LAYER.gap, many = run.strewn_(laid.carrier, laid.q, laid.parents, mesh, thick, fine, S.LAYER.less, S.LAYER.top, (parent * per) ** 3, k >= 4 ? (deal * parent ** 3) / gap ** 3 : 0, parts, most, stars, seats, found, me, HANDS), lights = new Int32Array(memory.buffer, found, 1)[0];
    say(`strewn, ${(many / 1e6).toFixed(1)} million parts by the first hand,`); if (many >= most) console.error("  (more parts than there is room for)"); fs.writeFileSync(path.join(KEPT, `scene-${name}-parts-${me}`), new Uint8Array(memory.buffer, parts, many * 10)); fs.writeFileSync(path.join(KEPT, `scene-${name}-stars-${me}`), new Uint8Array(memory.buffer, stars, lights * 20)); new Int32Array(counts).set([many, lights], me * 2);
    meet(); if (me === 0) { Atomics.store(it, 1, 1); Atomics.notify(it, 1); }
  } catch (e) { fs.writeSync(2, `${e.stack}\n`); Atomics.store(it, 2, 1); Atomics.store(it, 1, 1); Atomics.notify(it, 1); }
}
