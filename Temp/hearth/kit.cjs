/*
 * HEARTH (docs/lanes/hearth/BRIEF.md): OMEGA in plain node, one tree of the code or two side by side, in the site's own dyes and the owner's own screen (384 x 216).
 *   side(root, { hearth, plants, f })   the engine of a folder or of a commit; `hearth`: HEARTH.on (a tree with no HEARTH in it: nothing)
 *   dotOf(me, kind, n)                  the nth galaxy of a kind that shines now      into(me, dot)   flown into, its star reached
 */
'use strict';
const fs = require('node:fs'), path = require('node:path'), zlib = require('node:zlib');
const { loader, HOUR } = require('../no-hitch/kit.cjs');
const ROOT = path.join(__dirname, '..', '..'), MINUTES = 10;

function side(root, { hearth = null, plants = [], f = 0.3, hour = HOUR, w = 384, h = 216, detail = 'high', over = {}, real = false, before = () => {} } = {}) {
  const L = loader(root, plants), [E, S, O, C] = ['engine.ts', 'cyclical/sim.ts', 'cyclical/dive.ts', 'cyclical/cycle.ts'].map(L);
  S.AUTO.on = false;
  let H = null; try { H = L('starfieldplus/hearth.ts'); } catch (e) { if (hearth) throw e; }
  if (H && hearth !== null) H.HEARTH.on = hearth;
  // (Its helper by hand: the gas a galaxy asks for runs here, at once or when `late` pictures have gone by.)
  const gas = { late: 0, waits: [] };
  if (hearth) { const T = L('starfieldplus/hearth-helper.ts'), KEEP = path.join(require('node:os').tmpdir(), 'hearth-gas'); T.hearthThread.start = () => { const it = { onmessage: null, onerror: null, terminate() {}, postMessage({ seed, young, fine, quick }) { gas.waits.push({ left: gas.late, go: () => { if (young !== undefined) { const w = L('cyclical/hearth-gas.ts').youngSteps(seed, young, quick === true); let q; do q = w['next'](); while (!q.done); it.onmessage?.({ data: { seed, young, ...(quick ? { quick } : {}), ...q.value } }); return; } const code = require('node:crypto').createHash('sha1').update(['cyclical/hearth-gas.ts', 'cyclical/hearth-map.ts', 'cyclical/hearth-kernel.ts', 'cyclical/hearth-sums.ts'].map((f) => fs.readFileSync(path.join(ROOT, 'app/lib/backdrops', f))).join('')).digest('hex').slice(0, 12), file = path.join(KEEP, `${code}-${seed}${fine ? `-${fine}` : ''}`); let map; if (plants.length === 0 && fs.existsSync(file)) { const b = fs.readFileSync(file); map = new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)); } else { const w = L('cyclical/hearth-gas.ts').gasSteps(seed, fine ?? null); let q; do q = w['next'](); while (!q.done); map = q.value; if (plants.length === 0) { fs.mkdirSync(KEEP, { recursive: true }); fs.writeFileSync(file, Buffer.from(map.buffer)); } } it.onmessage?.({ data: { seed, map } }); } }); } }; return it; }; }
  let now = C.CYCLE_EPOCH + (hour + f) * MINUTES * 60_000, tick = 0;
  S.CYCLICAL_CLOCK.now = () => now; if (!real) S.CYCLICAL_CLOCK.perf = () => (tick += 0.02); // (`real`: work made in slices reads the true clock, as on the page.)
  const css = fs.readFileSync(path.join(ROOT, 'app/theme/tokens.css'), 'utf8');
  const palette = Object.fromEntries(E.DYES.map((n) => [n, E.pixelFromHex(new RegExp(`--dye-${n}:\\s*(#[0-9a-fA-F]{6})`).exec(css)[1])]));
  const { CYCLICAL_DEF } = L('cyclical/def.ts'), v = L('knobs.ts').parseValues(CYCLICAL_DEF, { ...CYCLICAL_DEF.defaults, cell: 5, detail, readout: 'off', minutes: MINUTES, ...over });
  // (Near black: what the page is in OBSERVATORY.)
  const ground = E.pixel(3, 7, 5), env = { w, h, pointer: null, solids: [], random: () => 0.5, ground }, px = new Uint32Array(w * h);
  before(L);
  // (DOTS AND GLOW: `GLOW=law` or `GLOW=0.1`, and a check made for HEARTH alone runs with the glow on, by the law or by so much of it.)
  if (process.env.GLOW && hearth) { const G = L('cyclical/glow.ts'), n = Number(process.env.GLOW); G.GLOW.on = true; if (n >= 0) G.glowIn = () => ({ gas: n / 2, dust: n / 2, glow: n }); }
  const me = { gas, L, E, S, O, C, H, env, v, px, palette, ground, state: O.omegaEngine.init(env, v),
    get now() { return now; }, set now(t) { now = t; },
    step() { now += 1000 / 60; for (let k = gas.waits.length - 1; k >= 0; k -= 1) if ((gas.waits[k].left -= 1) < 0) gas.waits.splice(k, 1)[0].go(); O.omegaEngine.step(me.state, me.v, env); },
    draw() { O.omegaEngine.render(me.state, me.v, px, palette, env); return px; },
    act(a) { O.omegaEngine.action(me.state, a, me.v, env); } };
  return me;
}
/** Lit galaxies of a kind, as the cycle has them now. */
function dotOf(me, kind, nth = 0, stages = ['young', 'burning']) {
  const { cycle, rails } = me.state.cosmos, m = cycle.matter, G = me.L('cyclical/galaxies.ts'); let left = nth;
  for (let i = Math.floor(m.n / 5); i < m.n; i += 1) { if (rails.matterIn[i] === 1) continue; const p = me.O.dotPlace(me.state.cosmos, i, me.v); if (!stages.includes(p.stage)) continue; const seed = G.galaxySeed(me.state.cosmos.u, me.state.cosmos.n, m, i), spec = G.specOfDot(cycle, m, i, seed); if (spec.kind === kind && (left -= 1) < 0) return i; }
  throw new Error(`no ${kind}`);
}
function into(me, dot, rest = 0) {
  for (let k = 0; k < 5; k += 1) { me.step(); me.draw(); }
  me.S.centreOnDot(me.state.cosmos, dot, me.S.ZOOM.most); me.O.dive(me.state, dot, me.v, me.env);
  for (let k = 0; k < 900 && me.state.rung !== 'galaxy'; k += 1) { me.step(); me.draw(); }
  if (me.state.rung !== 'galaxy') throw new Error('never in');
  for (let k = 0; k < rest; k += 1) me.step();
  return me.state.galaxy;
}
const CRC = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
function chunk(type, data) { const body = Buffer.concat([Buffer.from(type), data]); let c = 0xffffffff; for (const b of body) c = CRC[(c ^ b) & 255] ^ (c >>> 8); const out = Buffer.alloc(body.length + 8); out.writeUInt32BE(data.length, 0); body.copy(out, 4); out.writeUInt32BE((c ^ 0xffffffff) >>> 0, body.length + 4); return out; }
/** Cells as a PNG, `by` dots each. */
function png(file, px, w, h, by = 1, ground = 0xff050703) {
  const raw = Buffer.alloc((w * by * 3 + 1) * h * by); let at = 0;
  for (let y = 0; y < h * by; y += 1) { raw[at++] = 0; for (let x = 0; x < w * by; x += 1) { const p = px[Math.floor(y / by) * w + Math.floor(x / by)] || ground; raw[at++] = p & 255; raw[at++] = (p >>> 8) & 255; raw[at++] = (p >>> 16) & 255; } }
  const head = Buffer.alloc(13); head.writeUInt32BE(w * by, 0); head.writeUInt32BE(h * by, 4); head.set([8, 2, 0, 0, 0], 8);
  fs.mkdirSync(path.dirname(path.resolve(file)), { recursive: true }); fs.writeFileSync(file, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', zlib.deflateSync(raw, { level: 6 })), chunk('IEND', Buffer.alloc(0))]));
}
module.exports = { ROOT, side, dotOf, into, png };
