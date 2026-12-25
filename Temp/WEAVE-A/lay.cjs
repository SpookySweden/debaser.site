// The cloth of a depth, seen from a side, laid into slices. lay(k, { turn, half, aside, ... }) -> { w, h, bins, vol, gal, ms }. What was laid is kept beside (Temp/WEB-DEPTH/kept).
"use strict";
const fs = require("fs"), os = require("os"), path = require("path"), v8 = require("v8"), { execFileSync } = require("child_process"), crypto = require("crypto");
const { lib } = require("../WEB-DEPTH/kit.cjs"), L = (n) => lib(`cyclical/${n}`), KEPT = path.join(__dirname, "../WEB-DEPTH/kept");
const SRC = path.join(__dirname, "over.c"), WASM = path.join(os.tmpdir(), `weave-a-${crypto.createHash("sha1").update(fs.readFileSync(SRC)).digest("hex").slice(0, 10)}.wasm`);
if (!fs.existsSync(WASM)) execFileSync("clang", ["--target=wasm32", "-msimd128", "-mbulk-memory", "-mnontrapping-fptoint", "-O3", "-ffp-contract=off", "-nostdlib", "-fvisibility=hidden", "-Wl,--no-entry", "-Wl,--export-dynamic", "-Wl,--import-memory", "-Wl,--max-memory=4294967296", "-Wl,-z,stack-size=8192", "-Wl,--global-base=16384", "-Wl,--strip-all", "-Wl,--export=__heap_base", "-o", WASM, SRC], { stdio: "inherit" });
function newRoom() {
  const memory = new WebAssembly.Memory({ initial: 2048, maximum: 65536 }), its = new WebAssembly.Instance(new WebAssembly.Module(fs.readFileSync(WASM)), { env: { memory } }).exports; let top = Math.ceil(its.__heap_base.value / 16) * 16;
  return { memory, run: its, take: (n) => { const at = top; top += Math.ceil(n / 16) * 16; const more = Math.ceil((top - memory.buffer.byteLength) / 65536); if (more > 0) memory.grow(more); return at; }, mark: () => top, back: (t) => { top = t; } };
}
// (five.cjs makes a folder of its first word as it is read: it is told one.)
const word = process.argv[2]; process.argv[2] = os.tmpdir(); const F = require("../WEB-FIDELITY/five.cjs"); process.argv[2] = word; const { N, E, S } = F, H = L("web-hairs.ts"), WHERE = JSON.parse(fs.readFileSync(path.join(__dirname, "where.json"), "utf8"));
let room = null, net = 0, seen = null; const patches = new Map();
const patchOf = (k) => { if (!patches.has(k)) patches.set(k, F.chainOf(WHERE[k].places)[k - 1]); return patches.get(k); };
function viewOf(k, { turn = 0, tip = 0, size = N.sizeAt(k), w = 384, h = Math.round((w * 9) / 16), where = WHERE[k], ahead = null }) {
  const s0 = { at: [0, 0, 0], turn: ((where.seen + turn) * Math.PI) / 180, tip: ((where.tip ?? 0) + (tip * Math.PI) / 180), size }, e = E.eyeOf(s0, w, h), e0 = E.eyeOf({ ...s0, turn: (where.seen * Math.PI) / 180, tip: where.tip ?? 0 }, w, h), wide = 2 * e.lens * N.sizeAt(k);
  const look = where.look.map((v, c) => v + wide * (where.aside[0] * e0.right[c] + where.aside[1] * e0.down[c])), at = look.map((v, c) => v - e.ahead[c] * size); void ahead;
  return { at, right: e.right, down: e.down, ahead: e.ahead, lens: e.lens, size, w, h, depth: k, runs: 0 };
}
function lay(k, how = {}) {
  const { half = 0.1, bins = 64, fine = 1 } = how, key = crypto.createHash("sha1").update(JSON.stringify([k, how, how.where ?? WHERE[k]])).update(fs.readFileSync(SRC)).update(fs.readFileSync(__filename)).digest("hex").slice(0, 12), file = path.join(KEPT, `slices-${key}`);
  if (how.keep !== false && fs.existsSync(file)) return v8.deserialize(fs.readFileSync(file));
  const patch = patchOf(k), its = patch.cloth;
  if (room === null) { room = newRoom(); const Z = L("web-zoom.ts"), f = path.join(KEPT, "net-a"); const n = fs.existsSync(f) ? v8.deserialize(fs.readFileSync(f)) : L("web-net.ts").netOf(Z.newRoom(), L("rails.ts").CYCLICAL_SEED); if (!fs.existsSync(f)) fs.writeFileSync(f, v8.serialize(n)); net = room.take(n.at.byteLength); new Float32Array(room.memory.buffer, net, n.at.length).set(n.at); }
  const t0 = performance.now(), mark = room.mark(), { run, memory } = room, v = viewOf(k, how), view = { ...v, at: v.at.map((c, i) => c - patch.middle[i]) };
  const laid = L("web-net.ts").laidOut(room, net, its, H.wideOf(k), 0), told = S.toldOf(view, its.d * its.r), width = 2 * view.lens * view.size, own = S.LAYER.half * width;
  // (The layer as deep as asked; even matter in it weighs 1 in a cell, summed evenly.)
  const mass = (its.d * its.r) ** 3, focal = view.w / 2 / view.lens; told[14] = view.size - half * width; told[15] = 1 / (2 * half * width); told[17] *= how.stars ?? (k === 4 ? 9 : 1); told[16] = (mass * focal * focal) / (1.5 * own); void own;
  const e = room.take(96); new Float32Array(memory.buffer, e, 21).set(told);
  const side = 64, cell = (1.6 * width) / side, mesh = room.take(32), thick = room.take(side ** 3 * 4), cut = room.take(laid.parents), dots = room.take(its.dots.byteLength);
  new Int32Array(memory.buffer, mesh, 4).set([side, side, side, 0]); new Float32Array(memory.buffer, mesh + 16, 4).set([...[0, 1, 2].map((c) => view.at[c] + view.ahead[c] * view.size - (cell * side) / 2), 1 / cell]); new Float32Array(memory.buffer, dots, its.dots.length).set(its.dots);
  const f = (its.d * its.r * S.LAYER.finest * fine) / width, cells = view.w * view.h; run.laid(mesh, dots, its.dots.length / 4, (its.d / cell) ** 3, thick); run.sought(laid.carrier, laid.q, laid.parents, e, view.w, view.h, mesh, thick, f, S.LAYER.less, S.LAYER.top, cut);
  const many = 400000, vol = room.take(cells * bins * 8), gal = room.take(many * 16); new Float32Array(memory.buffer, vol, cells * bins * 2).fill(0);
  const stars = run.deep(laid.carrier, laid.q, cut, laid.parents, e, view.w, view.h, bins, vol, gal, many, S.LAYER.most, f);
  const out = { w: view.w, h: view.h, bins, half, vol: new Float32Array(memory.buffer, vol, cells * bins * 2).slice(), gal: new Float32Array(memory.buffer, gal, stars * 4).slice(), ms: performance.now() - t0 }; room.back(mark);
  if (how.keep !== false) fs.writeFileSync(file, v8.serialize(out)); return out;
}
module.exports = { lay, patchOf, viewOf, WHERE, N, E, S };
