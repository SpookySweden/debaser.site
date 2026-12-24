#!/usr/bin/env node
/*
 * NO HITCH: which picture is long, and what it does. One run of the four legs of the brief's table, with the processor's own sampler on; each picture over `--over` ms (20) is
 * cut out of the samples and named: inclusive ms by function (what it calls counted in), the ones inside another left in.
 *   node Temp/no-hitch/prof.cjs [root] [--off] [--f 0.43] [--over 20] [--plain: no sampler, times only]
 */
const inspector = require('node:inspector');
const { side, markAt, said } = require('./kit.cjs');
const argv = process.argv.slice(2);
const opt = (n, or) => { const i = argv.indexOf(n); return i < 0 ? or : Number(argv[i + 1]); };
const root = argv[0] && !argv[0].startsWith('--') ? argv[0] : '.';
const f = opt('--f', 0.43);
const over = opt('--over', 20);
const plain = argv.includes('--plain');
const mark = markAt(root, f);
const me = side(root, { meet: !argv.includes('--off'), f });
const legs = [
  ['opening', 400, () => {}],
  ['rest', 240, () => {}],
  ['click', 360, () => me.down(mark.x, mark.y)],
  ['esc', 120, () => me.act('wide')],
  ['home', 240, () => me.act('wide')],
];
const session = new inspector.Session();
session.connect();
const post = (m, p) => new Promise((ok, no) => session.post(m, p, (e, r) => (e ? no(e) : ok(r))));
(async () => {
  if (!plain) { await post('Profiler.enable'); await post('Profiler.setSamplingInterval', { interval: 200 }); await post('Profiler.start'); }
  const list = [];
  const { PerformanceObserver } = require('node:perf_hooks');
  const us = () => Number(process.hrtime.bigint() / 1000n);
  for (const [name, n, go] of legs) {
    go();
    for (let k = 0; k < n; k += 1) {
      if (name === 'click' && k === 2) me.up();
      const from = us();
      const ms = me.picture();
      list.push({ name, k, ms, from, to: us(), z: me.cosmos.root.cam.z, lens: me.M.lensOf(me.cosmos), rung: me.state.rung });
    }
    const mine = list.filter((p) => p.name === name).map((p) => p.ms);
    console.log(name.padEnd(8), said(mine).map((x) => x.toFixed(1).padStart(6)).join(' / '), ' over 33:', mine.filter((x) => x > 33).length, ' over 16.7:', mine.filter((x) => x > 16.7).length);
  }
  if (plain) { for (const p of list) if (p.ms > over && p.name !== 'opening') console.log(p.name, p.k, p.ms.toFixed(1), 'zoom', p.z.toFixed(2), 'lens', p.lens.toFixed(2)); return; }
  const { profile } = await post('Profiler.stop');
  const nodes = new Map(profile.nodes.map((n) => [n.id, n]));
  const up = new Map();
  for (const n of profile.nodes) for (const c of n.children ?? []) up.set(c, n.id);
  let at = profile.startTime;
  const times = profile.timeDeltas.map((d) => (at += d));
  for (const p of list) {
    if (p.ms <= over || p.name === 'opening') continue;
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
    for (const [key, ms] of [...by].sort((a, b) => b[1] - a[1]).filter(([k]) => !/^\(root|picture|stepOmega|renderOmega|step dive|render dive|nameless\) (prof|async)/.test(k)).slice(0, 16)) if (ms > 0.8) console.log(`   ${ms.toFixed(1).padStart(6)}  ${key}`);
  }
})();
