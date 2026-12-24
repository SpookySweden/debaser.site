// The middle of three runs of Temp/soft-landing/laptop.cjs: the fall and the first pictures in orbit, apart. Factors: coming down 1.45 / 1.51; standing ground 1.34 / 1.47.
const fs = require('fs');
const mid = (a) => [...a].sort((x, y) => x - y)[a.length >> 1];
const F = { fall: [1.45, 1.51], orbit: [1.34, 1.47] };
const got = { fall: new Map(), orbit: new Map() };
const N = String.raw`([\d.]+) \/ ([\d.]+) \/ ([\d.]+)\s+(\d+), (\d+)`;
const add = (part, key, which, m, late) => {
  if (!got[part].has(key)) got[part].set(key, { old: [], new: [] });
  got[part].get(key)[which].push([...m.slice(0, 5).map(Number), late]);
};
for (const f of process.argv.slice(2)) {
  let key = '';
  for (const l of fs.readFileSync(f, 'utf8').split(/\r?\n/)) {
    const k = l.match(/^(\w+ \d)\s+s\s/);
    if (k) key = k[1];
    if (/^\s+in orbit/.test(l)) {
      for (const m of l.matchAll(new RegExp(`(old|new) ${N}`, 'g'))) add('orbit', key, m[1], m.slice(2));
      continue;
    }
    const m = l.match(new RegExp(`(old|new) ${N}`));
    if (m && key && /tiles asked/.test(l)) add('fall', key, m[1], m.slice(2), Number(l.match(/last tile (-?[\d.]+)/)?.[1]));
  }
}
for (const part of ['fall', 'orbit']) {
  console.log(`== ${part} (factor ${F[part].join(' / ')})`);
  for (const [key, g] of got[part]) {
    const c = (w, i) => mid(g[w].map((r) => r[i]));
    const [o, n] = ['old', 'new'].map((w) => [0, 1, 2, 3, 4, 5].map((i) => c(w, i)));
    const s = (r) => `${(r[0] * F[part][0]).toFixed(1)} / ${(r[1] * F[part][1]).toFixed(1)}`;
    const pct = (i) => `${((n[i] / o[i] - 1) * 100).toFixed(0)}%`;
    console.log(`${key} (${g.new.length} runs)  old ${o.slice(0, 3).join(' / ')} over ${o[3]}, ${o[4]}  new ${n.slice(0, 3).join(' / ')} over ${n[3]}, ${n[4]}  change ${pct(0)} / ${pct(1)} / worst ${pct(2)}  scaled old ${s(o)} new ${s(n)}${part === 'fall' ? `  last tile ${o[5]} -> ${n[5]} s` : ''}`);
    console.log(`      each run, new one in 20: ${g.new.map((r) => r[1]).join(', ')}; old: ${g.old.map((r) => r[1]).join(', ')}; over 16.7 new ${g.new.map((r) => r[3]).join(', ')}, old ${g.old.map((r) => r[3]).join(', ')}`);
  }
}
