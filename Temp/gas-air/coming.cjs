// @serial: measures speed. THE AIR COMES, BY THE WHEEL: a steady ruler. OMEGA's engine in Node, rolled from a gas world's own sun, its threads by the sky's clock (the air 4 s after arriving, as on the laptop), so every
// ride is the same picture by picture. Each ride in a process of its own (the FIRST near clouds of a page's life are what is asked), copies by turns; each picture by its quickest over the rides.
//   node Temp/gas-air/coming.cjs [k p] [--root <other copies' folders, a comma between: beside this one>] [--rides 3] [--off: today's ball instead] [--click: flown to] [--names] [--over 14] [--late 4: seconds after arriving that the air comes] [--to 0.02] [--every 12: pictures from roll to roll] [--from -0.5 --till 2: seconds round the air's coming that are listed]
'use strict';
const path = require('node:path'), { spawnSync } = require('node:child_process'), args = process.argv.slice(2), take = (name, or) => { const at = args.indexOf(name); return at < 0 ? or : args.splice(at, 2)[1]; }, flag = (name) => { const at = args.indexOf(name); if (at >= 0) args.splice(at, 1); return at >= 0; };
const one = take('--one', null), root = take('--root', null), rides = +take('--rides', '3'), over = +take('--over', '14'), late = +take('--late', '4'), to = +take('--to', '0.02'), every = +take('--every', '12'), after = +take('--after', '7'), off = flag('--off'), click = flag('--click'), names = flag('--names'), [k = '7', p = '3'] = args, HERE = path.join(__dirname, '../..');
if (one !== null) {
  const P = require(path.join(one, 'Temp/gas-way/page.cjs')), { K, kit, world, ST, engine, WAY, HELP } = P, of = (f) => kit.of('starfieldplus', 'gas', f), SEE = kit.of('seeing', 'looking.ts'), HAND = of('hand.ts'), stand = require(path.join(one, 'Temp/gas-way/stand.cjs'))(kit), [W, H, SECOND] = [600, 323, 60];
  WAY.GAS_WAY.on = !off;
  let clock = 0, kitMade = null, told = false; const said = [];
  const made = (asked) => { const air = K.air(asked.seed, asked.turn), whole = K.S.wholeOf(air, K.curlsOf()); return { key: asked.key, air, whole, copies: [0, 1].map(() => ({ cells: air.cells.slice(), whole: whole.slice() })) }; };
  { const hand = HAND.gasHand(() => {}, (m) => (kitMade = m)); hand.take({ key: 'x', seed: 1, turn: 1, goes: true }); while (kitMade === null && hand.goOn()); }
  HELP.gasThread.start = () => { const it = { onmessage: null, terminate() {}, postMessage(asked) {
    if (!told) { told = true; said.push({ due: clock + SECOND, made: kitMade }); }
    if (asked === null) { job = null; return; } if (asked.key !== 'practice') job = { asked, made: made(asked) }; } }; it.say = (m) => it.onmessage?.({ data: m }); helper = it; return it; };
  let helper = null, job = null, aside = 0;
  // (What the stand-ins do is no work of the page's: taken off.)
  const apart = (it) => { const post = it.postMessage; it.postMessage = (...a) => { const t = performance.now(); post(...a); aside += performance.now() - t; }; return it; }, ring = of('rings.ts').ringThread, begin = ring.start, grower = HELP.gasThread.start; ring.start = () => apart(begin()); HELP.gasThread.start = () => apart(grower());
  const w = P.open(W, H), px = new Uint32Array(W * H), state = w.make(), list = [];
  let there = null, t00 = 0;
  const pic = () => { clock += 1; stand(state); aside = 0; const t = performance.now(); while (said.length > 0 && said[0].due <= clock) helper.say(said.shift().made); if (job !== null && there !== null && clock >= there + (click ? -2 : late) * SECOND) { const m = job.made; job = null; helper.say(m); list.air = clock; }
    world.run(w, state, 1); SEE.seeThrough(w.values); px.fill(0); engine.render(state, w.values, px, kit.palette, w.env); SEE.seeThrough(null); const end = performance.now(); if (there !== null || rec) list.push([clock, +(end - t - aside).toFixed(2), state.visit?.shown ?? 0, t - t00, end - t00]); };
  let rec = false, set = 0; for (let n = 0; n < 60; n += 1) pic();
  const sun = () => { ST.goTo(state, +k, w.values, -1); while (state.visit.arrive < 1) pic(); for (let n = 0; n < 60; n += 1) pic(); };
  (async () => {
    let session = null; if (names) { const { Session } = require('node:inspector/promises'); session = new Session(); session.connect(); await session.post('Profiler.enable'); await session.post('Profiler.setSamplingInterval', { interval: 200 }); await session.post('Profiler.start'); const mark = function theMark() { const t = performance.now(); while (performance.now() - t < 12); return performance.now(); }; t00 = mark(); }
    rec = true; if (!click) sun(); set = clock; ST.goTo(state, +k, w.values, +p, !click); while (state.visit.arrive < 1) { if (click && state.visit.arrive > 0.7 && there === null && job !== null) { const m = job.made; job = null; helper.say(m); list.air = clock; } pic(); } there = clock;
    let way = 'zoom-in'; for (let n = 0; n < after * SECOND; n += 1) { if (n % every === 0) { const z = state.visit.zoom; if (way === 'zoom-in' && z <= to) way = 'zoom-out'; else if (way === 'zoom-out' && z >= (to < 0.02 ? 0.03 : 0.6)) way = 'zoom-in'; P.act(w, state, way); } pic(); }
    let did = null; if (session) { const { profile } = await session.post('Profiler.stop'); const nodes = new Map(profile.nodes.map((n) => [n.id, n])), up = new Map(); for (const n of profile.nodes) for (const c of n.children ?? []) up.set(c, n.id); let at = profile.startTime, end = 0; const ts = profile.timeDeltas.map((d, i) => { at += d; if (nodes.get(profile.samples[i]).callFrame.functionName === 'theMark') end = at; return at; });
      did = list.map(([, , , a, b]) => { const by = new Map(), from = end + a * 1000, till = end + b * 1000; for (let i = 0; i < ts.length - 1; i += 1) { if (ts[i] < from || ts[i] >= till) continue; const ms = (ts[i + 1] - ts[i]) / 1000, met = new Set(); for (let id = profile.samples[i]; id !== undefined; id = up.get(id)) { const f = nodes.get(id).callFrame.functionName; if (f && !met.has(f)) by.set(f, (by.get(f) ?? 0) + ms); met.add(f); } } return [...by].filter(([f, ms]) => ms > 0.8 && !/^(\(root\)|\(program\)|pic|run|step|render|renderSteps|drawStars|drawStages|allOf|renderStars|goOn|next)$/.test(f)).sort((x, y) => y[1] - x[1]).slice(0, 13).map(([f, ms]) => `${f} ${ms.toFixed(0)}`).join(', '); }); }
    process.stdout.write(`\n@@${JSON.stringify({ set, there, air: list.air ?? null, list, did })}`, () => process.exit(0));
  })();
} else {
  const sides = [...(root === null ? [] : root.split(',').map((r) => path.resolve(r))), HERE].map((r) => ({ r, all: [] }));
  for (let n = 0; n < rides; n += 1) for (const s of n % 2 ? [...sides].reverse() : sides) { const pass = [k, p, '--one', s.r, '--late', late, '--to', to, '--every', every, '--after', after, ...(off ? ['--off'] : []), ...(click ? ['--click'] : []), ...(names ? ['--names'] : [])].map(String), r = spawnSync(process.execPath, [__filename, ...pass], { encoding: 'utf8', maxBuffer: 1e9 }), at = r.stdout.lastIndexOf('@@'); if (at < 0) { console.log(r.stdout.slice(-500), r.stderr.slice(-1500)); process.exit(1); } s.all.push(JSON.parse(r.stdout.slice(at + 2))); }
  const say = (a) => { const s = [...a].sort((x, y) => x - y); return [s[s.length >> 1], s[Math.floor(s.length * 0.95)], s[s.length - 1]].map((v) => v.toFixed(1)).join(' / '); };
  for (const { r, all } of sides) {
    const { set, there, air, list, did } = all[0], ms = list.map((_, i) => Math.min(...all.map((a) => a.list[i][1]))), at = (c) => (c - there) / 60, part = (a, b) => ms.filter((_, i) => at(list[i][0]) >= a && at(list[i][0]) < b), c = air === null ? 0 : at(air);
    console.log(`${r === HERE ? 'here     ' : `${path.basename(r)} `.padEnd(9)} HOME ${k} ${p}, the air ${air === null ? 'never' : `${c.toFixed(1)} s after arriving`}; ms, middle / one in twenty / worst: ${set > list[0][0] ? `the way to its sun ${say(part(-99, at(set)))}   ` : ''}the way there ${say(part(at(set), 0))}   before the air ${c > 0 ? say(part(0, c)) : '-'}   its first two seconds ${say(part(Math.max(0, c), Math.max(0, c) + 2))}   all ${say(ms)}; over ${over}: ${ms.filter((v) => v > over).length} of ${ms.length}`);
    ms.forEach((v, i) => { if (v > over) console.log(`   ${at(list[i][0]).toFixed(2).padStart(6)} s zoom ${list[i][2].toFixed(4)}: ${v.toFixed(1)} ms${did ? `: ${did[i]}` : ''}`); });
  }
}
