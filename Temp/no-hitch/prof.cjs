#!/usr/bin/env node
/*
 * NO HITCH: which picture is long, and what it does. One run of a road's legs, with the processor's own sampler on; each picture over `--over` ms (20) is
 * cut out of the samples and named: inclusive ms by function (what it calls counted in), the ones inside another left in.
 *   node Temp/no-hitch/prof.cjs [root] [--off] [--f 0.43] [--over 20] [--road meeting|galaxy|wheel (kit.cjs)] [--plain: no sampler, times only]
 */
const inspector = require('node:inspector');
const { side, markAt, said, fly } = require('./kit.cjs');
const argv = process.argv.slice(2);
const opt = (n, or) => { const i = argv.indexOf(n); return i < 0 ? or : Number(argv[i + 1]); };
const root = argv[0] && !argv[0].startsWith('--') ? argv[0] : '.';
const f = opt('--f', 0.43);
const over = opt('--over', 20);
const plain = argv.includes('--plain');
const mark = markAt(root, f);
const me = side(root, { meet: !argv.includes('--off'), f });
const road = argv.includes('--road') ? argv[argv.indexOf('--road') + 1] : 'meeting';
const session = new inspector.Session();
session.connect();
const post = (m, p) => new Promise((ok, no) => session.post(m, p, (e, r) => (e ? no(e) : ok(r))));
(async () => {
  if (!plain) { await post('Profiler.enable'); await post('Profiler.setSamplingInterval', { interval: 200 }); await post('Profiler.start'); }
  const list = [];
  const { PerformanceObserver } = require('node:perf_hooks');
  const us = () => Number(process.hrtime.bigint() / 1000n);
  for (let k = 0; k < 420; k += 1) me.picture();
  for (const _ of fly(me, road, mark, (name, ms, k) => list.push({ name, k, ms, from: us() - ms * 1000, to: us(), z: me.cosmos.root.cam.z, lens: me.M.lensOf(me.cosmos), rung: me.state.rung }))) ;
  for (const name of new Set(list.map((p) => p.name))) {
    const mine = list.filter((p) => p.name === name).map((p) => p.ms);
    console.log(name.padEnd(40), said(mine).map((x) => x.toFixed(1).padStart(6)).join(' / '), ' over 33:', mine.filter((x) => x > 33).length, ' over 16.7:', mine.filter((x) => x > 16.7).length);
  }
  if (plain) { for (const p of list) if (p.ms > over && true) console.log(p.name, p.k, p.ms.toFixed(1), 'zoom', p.z.toFixed(2), 'lens', p.lens.toFixed(2)); return; }
  const { profile } = await post('Profiler.stop');
  const nodes = new Map(profile.nodes.map((n) => [n.id, n]));
  const up = new Map();
  for (const n of profile.nodes) for (const c of n.children ?? []) up.set(c, n.id);
  let at = profile.startTime;
  const times = profile.timeDeltas.map((d) => (at += d));
  for (const p of list) {
    if (p.ms <= over ) continue;
    const by = new Map();
    for (let i = 0; i < times.length - 1; i += 1) {
      if (times[i] < p.from || times[i] >= p.to) continue;
      const ms = (times[i + 1] - times[i]) / 1000;
      const seen = new Set();
      for (let id = profile.samples[i]; id !== undefined; id = up.get(id)) {
        const c = nodes.get(id).callFrame;
        const key = `${c.functionName || '(nameless)'} ${c.url.split('/').pop()}:${c.lineNumber + 1}`;
        if (!seen.has(key)) by.set(key, (by.get(key) ?? 0) + ms);
        seen.add(key);
      }
    }
    console.log(`\n${p.name} picture ${p.k}: ${p.ms.toFixed(1)} ms, zoom ${p.z.toFixed(2)}, lens ${p.lens.toFixed(2)}, ${p.rung}`);
    for (const [key, ms] of [...by].sort((a, b) => b[1] - a[1]).filter(([k]) => !/^\(root|picture|stepOmega|renderOmega|step dive|render dive|nameless\) (prof|async|dive)|seen dive|renderCyc|render sim|renderWeb|renderPane|fly kit|next /.test(k)).slice(0, 16)) if (ms > 0.8) console.log(`   ${ms.toFixed(1).padStart(6)}  ${key}`);
  }
})();
