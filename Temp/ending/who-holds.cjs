/*
 * WHO HOLDS THE OLD UNIVERSE, asked of V8 itself (THINK DRAWING IN 2 and SHIPPER, 2026-12-26; measures only). At 50:00 the cycle on show gets a mark; at `at` (64:00) a snapshot of the whole heap is taken after a clearing, and from the mark the way is
 * walked back to a root, the shortest first; then that way's first own edge is cut and the next is looked for, till nothing holds it. Weak hands are not counted.
 *   node --expose-gc --max-old-space-size=6000 Temp/ending/who-holds.cjs <off|holes|one> [at=64] [empty=INKS,LAST,NOW,ASIDE,RINGS]      (empty: those places are emptied just before)
 */
'use strict';
// (The word --opening, or OPENING=1: the view the page opens with. Without it these skies show WHOLE, the entire universe at once.)
if (process.argv.includes('--opening')) process.env.OPENING = '1';
const v8 = require('node:v8'), fs = require('node:fs'), os = require('node:os'), path = require('node:path'), { engine, random } = require('../THE-VIEW/load.cjs'), [kind, ...rest] = process.argv.slice(2), at = Number(rest.find((a) => a.startsWith('at='))?.slice(3) ?? 64);
globalThis.letGo = {}; const G = '(globalThis as any).letGo', empty = (rest.find((a) => a.startsWith('empty='))?.slice(6) ?? '').split(',').filter(Boolean);
const more = (file, t) => (/one-hole-map\.ts$/.test(file) ? `${t}\n${G}.LAST = () => { LAST.ask = null; LAST.shown = []; };\n${G}.INKS = () => { INKS.of = null; INKS.is.clear(); };\n${G}.NOW = () => { NOW.cycle = null; NOW.f = -1; };\n${G}.ASIDE = () => { ASIDE.cycle = null; ASIDE.f = -1; };\n` : /mass-draw\.ts$/.test(file) && /const RINGS = \{ of: null/.test(t) ? `${t}\n${G}.RINGS = () => { RINGS.of = null; };\n` : t);
const e = engine((file, t) => `${more(file, t)}\n;/* */\n//# sourceURL=${path.basename(file)}`), law = e.lib('cyclical/drawing-in.ts'); law.DRAWN.from = 0; law.MASS.on = kind === 'one'; e.lib('cyclical/one-hole.ts').ONE_HOLE.on = kind !== 'off';
class MarkOfTheOld { constructor() { this.a = 1; } }
const env = { w: 600, h: 323, pointer: null, solids: [], random: random(7), ground: e.lib('theme.ts').themeGround('signal', true) }, values = e.values({ minutes: 10 }), px = new Uint32Array(600 * 323); e.clock.now = e.moment(456, 28 / 60, 10); const state = e.V.surveyEngine.init(env, values); if (process.env.OPENING !== '1') e.V.surveyEngine.action(state, 'survey', values, { ...env, still: true });
const go = async (many) => { for (let k = 0; k < many; k += 1) { e.clock.now += 1000 / 60; e.V.surveyEngine.step(state, values, env); px.fill(0); e.V.surveyEngine.render(state, values, px, e.palette, env); if (k % 60 === 0) await new Promise((r) => setImmediate(r)); } };
const mark = () => { state.cosmos.cycle.markOfTheOld = new MarkOfTheOld(); };
(async () => {
  await go(22 * 600); mark(); await go((at - 50) * 600); for (const one of empty) globalThis.letGo[one](); for (let k = 0; k < 3; k += 1) { global.gc(); await new Promise((r) => setTimeout(r, 5)); }
  const mb = (process.memoryUsage().arrayBuffers / 1e6).toFixed(0), file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'heap-')), 'x.heapsnapshot'); v8.writeHeapSnapshot(file); const s = JSON.parse(fs.readFileSync(file, 'utf8')); fs.rmSync(file);
  const { node_fields: nf, node_types: nt, edge_fields: ef, edge_types: et } = s.snapshot.meta, N = nf.length, E = ef.length, [nT, nN, nC] = ['type', 'name', 'edge_count'].map((f) => nf.indexOf(f)), [eT, eN, eTo] = ['type', 'name_or_index', 'to_node'].map((f) => ef.indexOf(f)), { nodes, edges, strings } = s, count = nodes.length / N;
  const from = new Uint32Array(count + 1); for (let i = 0; i < count; i += 1) from[i + 1] = from[i] + nodes[i * N + nC]; const owner = new Uint32Array(edges.length / E); for (let i = 0; i < count; i += 1) owner.fill(i, from[i], from[i + 1]);
  const into = new Uint32Array(count + 2); for (let k = 0; k < owner.length; k += 1) into[edges[k * E + eTo] / N + 2] += 1; for (let i = 2; i < into.length; i += 1) into[i] += into[i - 1]; const back = new Uint32Array(owner.length); for (let k = 0; k < owner.length; k += 1) back[into[edges[k * E + eTo] / N + 1]++] = k;
  const name = (i) => strings[nodes[i * N + nN]].slice(0, 60), type = (i) => nt[nT][nodes[i * N + nT]], edgeType = (k) => et[eT][edges[k * E + eT]], edge = (k) => (edgeType(k) === 'element' || edgeType(k) === 'hidden' ? `[${edges[k * E + eN]}]` : strings[edges[k * E + eN]].slice(0, 70)), cut = new Set();
  let target = -1; for (let i = 0; i < count; i += 1) if (name(i) === 'MarkOfTheOld' && type(i) === 'object') target = i; if (target < 0) { console.log(`HOLDS ${kind}${empty.length ? ` without ${empty.join('+')}` : ''} at ${at}:00, ${mb} MB: NOBODY, the old universe is gone`); process.exit(0); }
  let cycle = -1; for (let q = into[target]; q < into[target + 1]; q += 1) if (edge(back[q]) === 'markOfTheOld') cycle = owner[back[q]];
  for (let turn = 1; turn <= 14; turn += 1) {
    const via = new Int32Array(count).fill(-1), seen = new Uint8Array(count), list = [cycle]; seen[cycle] = 1; let root = -1;
    for (let q = 0; q < list.length && root < 0; q += 1) { const i = list[q]; for (let r = into[i]; r < into[i + 1]; r += 1) { const k = back[r], o = owner[k]; if (seen[o] || cut.has(k) || edgeType(k) === 'weak' || /WeakMap|part of key|ephemeron/i.test(edge(k)) || (type(o) === 'hidden' && /weak/i.test(name(o)))) continue; seen[o] = 1; via[o] = k; if (o === 0 || type(o) === 'synthetic') { root = o; break; } list.push(o); } }
    if (root < 0) { console.log(`HOLDS ${kind}${empty.length ? ` without ${empty.join('+')}` : ''} at ${at}:00: with these ${turn - 1} cut nobody holds it any more`); break; }
    const steps = []; for (let i = root; i !== cycle;) { const k = via[i]; steps.push({ i, k }); i = edges[k * E + eTo] / N; } const said = steps.map(({ i, k }) => `${type(i) === 'closure' ? `${name(i) || 'nameless'}()` : name(i)} .${edge(k)}`), tail = said.slice(-9);
    // Cut is the module's own name on the way (a context's variable that isn't the `cycle` a function keeps: others may hold that same function), else the one next to the cycle.
    const own = [...steps].reverse().find(({ k }) => edgeType(k) === 'context' && edge(k) !== 'cycle') ?? steps.at(-1); cut.add(own.k); console.log(`HOLDS ${kind}${empty.length ? ` without ${empty.join('+')}` : ''} at ${at}:00, ${mb} MB, way ${turn} (${steps.length} steps), cut at "${edge(own.k)}": ... ${tail.join(' -> ')} -> THE OLD CYCLE`);
  }
  process.exit(0);
})().catch((x) => { console.log(`HOLDS ${kind} failed: ${x.stack}`); process.exit(1); });
