/*
 * SOFT LANDING: old against new, in turns, in ONE run. Each fall is a page of its own (a process, its code never run before, as a visitor's is).
 *   node Temp/soft-landing/falls.cjs [--kinds green,sand,ocean,ice] [--secs 2,3] [--rounds 2] [--size 384x216] [--wait 90] [--orbit]
 * `--wait`: pictures in orbit before the wheel is touched. `--orbit`: says what those cost too. One fall at a time: nothing beside it.
 */
const { spawnSync } = require('node:child_process');
const arg = (n, or) => { const i = process.argv.indexOf(n); return i < 0 ? or : process.argv[i + 1]; };
if (process.argv[2] === '--one' && require.main === module) {
  const [, , , which, kind, secs, size, wait] = process.argv;
  const B = require('./lib.cjs');
  const [W, H] = size.split('x').map(Number);
  (async () => {
    const p = await B.orbit({ which, kind, W, H, settle: 0, flown: () => {} });
    const up = [];
    await B.play(p, Number(wait), undefined, (i, ms) => up.push(ms));
    const sent0 = p.count.sent;
    // (Between the pictures, not in their time: which tiles came, which of those were ever drawn after, how much memory a picture made.)
    const ts = p.sky().terrain;
    const came = new Map();
    let last = 0;
    let heap = 0;
    const made = [];
    const walk = (t, i) => { if (!t.asked && !came.has(t)) came.set(t, { at: ts.frame, i }); for (const c of t.children) if (c !== null) walk(c, i); };
    const [seen] = [...ts.seen.values()].slice(-1);
    if (seen) for (const t of seen.tiles.roots) walk(t, -1);
    const pictures = await B.fall(p, Number(secs), { before: () => { const m = process.memoryUsage(); heap = m.heapUsed + m.arrayBuffers; }, each: (i) => {
      const m = process.memoryUsage();
      if (m.heapUsed + m.arrayBuffers > heap) made.push((m.heapUsed + m.arrayBuffers - heap) / 1024);
      const wt = [...ts.seen.values()].pop()?.tiles;
      if (wt === undefined) return;
      if (wt.wanted.length > 0) last = i;
      for (const t of wt.roots) walk(t, i);
    } });
    const fresh = [...came].filter(([, c]) => c.i >= 0);
    const passed = fresh.filter(([t, c]) => t.used <= c.at).length;
    made.sort((a, b) => a - b);
    // How long after the camera stands (within a hundredth of where it goes) the last tile was in, in seconds.
    const low = pictures[pictures.length - 1].high;
    const stands = pictures.findIndex((q) => q.high < low * 1.02);
    process.stdout.write(JSON.stringify({ up, fall: pictures.filter((q) => q.down).map((q) => q.ms), below: pictures.filter((q) => !q.down).map((q) => q.ms), sent: p.count.sent - sent0, before: sent0, came: fresh.length, passed, made: made[made.length >> 1] ?? 0, late: (last + 1 - stands) / 60 }));
    process.exit(0);
  })().catch((e) => { console.error(e); process.exit(1); });
} else {
  const B = require('./lib.cjs');
  const kinds = arg('--kinds', 'green,sand,ocean,ice').split(',');
  const secs = arg('--secs', '2,3').split(',');
  const rounds = Number(arg('--rounds', 2));
  const [size, wait] = [arg('--size', '384x216'), arg('--wait', '90')];
  const sides = arg('--sides', 'old,new').split(',');
  const got = new Map();
  for (let r = 0; r < rounds; r += 1) for (const s of secs) for (const k of kinds) for (const which of r % 2 === 0 ? sides : [...sides].reverse()) {
    const c = spawnSync(process.execPath, [__filename, '--one', which, k, s, size, wait], { encoding: 'utf8', maxBuffer: 1e8 });
    if (c.status !== 0) { console.error(c.stderr); process.exit(1); }
    const key = `${k} ${s}`;
    if (!got.has(key)) got.set(key, { old: [], new: [] });
    got.get(key)[which].push(JSON.parse(c.stdout));
  }
  const mean = (l) => l.reduce((a, b) => a + b, 0) / l.length;
  const row = (runs, part) => { const s = runs.map((r) => B.said(part === 'whole' ? [...r.fall, ...r.below] : r[part])); return `${mean(s.map((x) => x.mid)).toFixed(1)} / ${mean(s.map((x) => x.p95)).toFixed(1)} / ${mean(s.map((x) => x.worst)).toFixed(0)}`.padEnd(20) + ` ${mean(s.map((x) => x.over17)).toFixed(0)}, ${mean(s.map((x) => x.over33)).toFixed(0)}`.padEnd(9); };
  console.log(`${size}, ${rounds} rounds, ms a picture: middle / one in twenty / worst, and how many over 16.7, over 33 (the fall and a second below)`);
  for (const [key, g] of got) {
    console.log(`${key.padEnd(9)} s  ${sides.map((w) => `${w} ${row(g[w], 'whole')} tiles asked ${mean(g[w].map((r) => r.sent)).toFixed(0)} (orbit ${mean(g[w].map((r) => r.before)).toFixed(0)}), never drawn ${mean(g[w].map((r) => r.passed)).toFixed(0)}; ${mean(g[w].map((r) => r.made)).toFixed(0)} KB a picture; last tile ${mean(g[w].map((r) => r.late)).toFixed(2)} s after it stands`).join('\n             ')}`);
    if (process.argv.includes('--orbit')) console.log(`   in orbit   ${sides.map((w) => `${w} ${row(g[w], 'up')}`).join('  |  ')}`);
  }
}
