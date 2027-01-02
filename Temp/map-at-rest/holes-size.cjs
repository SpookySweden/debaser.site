/*
 * THE MAP AT REST: what the new black holes cost at two sizes of dots, by function, and what of it does not shrink with them. Four rides, each in a process of its own, there and back (so a computer that grows slower is halved out): holes off and on, at 600 x 323 and at 480 x 259 cells.
 * The sampler is on from picture 900 on, when all is warm; the helper thread is there, as in a browser. For each function: its ms in a picture with the holes less its ms without, at both sizes.
 *   node Temp/map-at-rest/holes-size.cjs <universe> <minute> [--pictures 480]
 */
'use strict';
process.env.WATCH ??= 'real';
const { spawnSync } = require('node:child_process'), inspector = require('node:inspector'), os = require('node:os'), path = require('node:path');
const args = process.argv.slice(2), [N, M] = args.slice(0, 2).map(Number), opt = (n, or) => (args.includes(`--${n}`) ? args[args.indexOf(`--${n}`) + 1] : or);
const PICTURES = Number(opt('pictures', 480)), WARM = 900, mean = (v) => v.reduce((a, b) => a + b, 0) / Math.max(1, v.length), at = (v, u) => [...v].sort((a, b) => a - b)[Math.min(v.length - 1, Math.floor(u * v.length))];
async function ride(on, w, h) {
  const L = require('../THE-VIEW/load.cjs'), own = L.engine(), help = require('./thread.cjs').start(own.lib), now = () => performance.now();
  own.lib('cyclical/one-hole.ts').ONE_HOLE.on = on;
  const env = { w, h, pointer: null, solids: [], random: L.random(7), ground: own.lib('theme.ts').themeGround('signal', true) }, values = own.values({ minutes: 10 }), px = new Uint32Array(w * h), E = own.V.surveyEngine;
  own.clock.now = own.moment(N, M / 60, 10);
  const state = E.init(env, values), { root } = state.cosmos;
  root.cam = { x: 0.5, y: 0.25, z: 1 / own.spreadAt(M / 60), lift: 0 }; root.camTo = { ...root.cam };
  const session = new inspector.Session(); session.connect();
  const post = (m, p) => new Promise((ok, no) => session.post(m, p, (e, r) => (e ? no(e) : ok(r)))), took = [];
  let next = now();
  for (let q = 0; q < WARM + PICTURES; q += 1) {
    if (q === WARM) { await post('Profiler.enable'); await post('Profiler.setSamplingInterval', { interval: 300 }); await post('Profiler.start'); next = now(); }
    next = Math.max(next + 1000 / 60, now());
    while (now() < next) { if (next - now() > 3) await new Promise((go) => setTimeout(go, 1)); else await new Promise((go) => setImmediate(go)); }
    // (The hour stands nearly still: the same minute in all four rides, whatever a picture takes.)
    own.clock.now = own.moment(N, (M + q / 600) / 60, 10);
    const from = now(); E.step(state, values, env); px.fill(0); E.render(state, values, px, own.palette, env); if (q >= WARM) took.push(now() - from);
  }
  const { profile } = await post('Profiler.stop'), nodes = new Map(profile.nodes.map((n) => [n.id, n])), up = new Map(), all = {}, self = {};
  for (const n of profile.nodes) for (const c of n.children ?? []) up.set(c, n.id);
  const name = (n) => `${n.callFrame.functionName || '(nameless)'}${n.callFrame.url.startsWith('file') ? '' : ''}`;
  const roads = new Map(), road = (id) => { if (!roads.has(id)) { const names = new Set(); for (let k = id; k !== undefined; k = up.get(k)) names.add(name(nodes.get(k))); roads.set(id, [...names]); } return roads.get(id); };
  profile.samples.forEach((id, k) => { const ms = profile.timeDeltas[k] / 1000 / PICTURES, names = road(id); if (!names.includes('render') && !names.includes('step')) return; for (const f of names) all[f] = (all[f] ?? 0) + ms; const f = name(nodes.get(id)); self[f] = (self[f] ?? 0) + ms; });
  console.log(`RIDE ${JSON.stringify({ middle: at(took, 0.5), late: at(took, 0.95), all, self })}`);
  help.end?.(); process.exit(0);
}
if (args.includes('--ride')) ride(opt('holes', 'off') === 'on', ...opt('ride', '').split('x').map(Number)).catch((e) => { console.error(e); process.exit(1); });
else {
  const SIDES = ['off 600x323', 'on 600x323', 'off 480x259', 'on 480x259'], got = Object.fromEntries(SIDES.map((s) => [s, []]));
  for (const side of [...SIDES, ...[...SIDES].reverse()]) {
    const [holes, size] = side.split(' '), run = spawnSync(process.execPath, [__filename, String(N), String(M), '--ride', size, '--holes', holes, '--pictures', String(PICTURES)], { encoding: 'utf8', maxBuffer: 1 << 26 }), line = run.stdout.match(/^RIDE (.*)$/m);
    if (line === null) { console.log(`NOT RIDDEN ${side}: ${run.stderr.slice(-600)}`); process.exit(1); }
    got[side].push(JSON.parse(line[1]));
  }
  const tag = `SIZE ${N}:${M}`, of = (side, kind, f) => mean(got[side].map((r) => r[kind][f] ?? 0));
  console.log(`${tag} on ${os.cpus()[0].model}, node ${process.version} (the sampler on; ${PICTURES} pictures a ride, two rides each)`);
  for (const side of SIDES) console.log(`${tag} holes ${side.padEnd(12)} middle ${got[side].map((r) => r.middle.toFixed(2)).join(' and ')} ms, one in twenty over ${got[side].map((r) => r.late.toFixed(1)).join(' and ')}`);
  for (const [kind, title, n] of [['all', 'with what it calls', 46], ['self', 'by itself', 26]]) {
    const names = new Set(SIDES.flatMap((s) => got[s].flatMap((r) => Object.keys(r[kind]))));
    const rows = [...names].map((f) => { const v = SIDES.map((s) => of(s, kind, f)); return [f, v[1] - v[0], v[3] - v[2], ...v]; }).sort((a, b) => Math.max(b[1], b[2]) - Math.max(a[1], a[2])).slice(0, n);
    console.log(`${tag} ${title}: what the holes add, ms a picture at 600 / at 480 | off 600, on 600, off 480, on 480`);
    for (const [f, big, small, ...v] of rows) console.log(`   ${big.toFixed(2).padStart(6)} ${small.toFixed(2).padStart(6)} | ${v.map((x) => x.toFixed(2).padStart(6)).join(' ')}  ${f}`);
  }
}
module.exports = { path };
