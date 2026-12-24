// SOFT LANDING 2, the orbit second by second out of the RAW lines (each a page of its own): old (live main), new, old:again (noise only).   node soft2-orbit.cjs <files...>
// Per second: each job's four pages of that side together (as the lane's tool does), then the middle of the three jobs; and all twelve pages together with how far pure chance goes.
const fs = require('fs');
const files = process.argv.slice(2);
const jobs = files.map((f) => fs.readFileSync(f, 'utf8').split(/\r?\n/).filter((l) => l.startsWith('RAW ')).map((l) => JSON.parse(l.slice(4))));
const q = (l, k) => { const s = [...l].sort((a, b) => a - b); return s[Math.min(s.length - 1, Math.floor(s.length * k))]; };
const mid = (a) => q(a, 0.5);
const F = [1.34, 1.47];
const parts = [['flight', (r) => r.flight], ...[0, 1, 2, 3, 4].map((n) => [`second ${n + 1}`, (r) => r.orbit.slice(n * 60, n * 60 + 60)]), ['5 s in all', (r) => r.orbit.slice(0, 300)], ['the fall', (r) => r.fall]];
let seed = 7;
const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
const waits = [...new Set(jobs.flat().map((r) => r.wait))], kinds = [...new Set(jobs.flat().map((r) => r.kind))];
for (const wait of waits) for (const kind of kinds) {
  const of = (job, which) => job.filter((r) => r.kind === kind && r.wait === wait && r.which === which);
  const pages = (which) => jobs.flatMap((j) => of(j, which));
  console.log(`== ${kind}${wait === 'no' ? '' : `, the wheel after ${wait} s`}: ${pages('old').length} pages each; new practised ${pages('new').map((r) => r.practised).join(' ')}`);
  for (const [name, cut] of parts) {
    if (pages('new').flatMap(cut).length === 0) continue;
    if (wait !== 'no' && /second|in all/.test(name)) continue;
    const row = [0.5, 0.95].map((k, i) => {
      const per = (which) => jobs.map((j) => of(j, which).flatMap(cut)).filter((l) => l.length > 0).map((l) => q(l, k));
      const [o, n, a] = [per('old'), per('new'), per('old:again')];
      const each = n.map((x, t) => (x / o[t] - 1) * 100), noise = a.map((x, t) => (x / o[t] - 1) * 100);
      // All pages together, and what chance does: pages drawn again and again (whole pages, since pictures of one page go together).
      const all = (which) => q(pages(which).flatMap(cut), k), draw = (list) => q(Array.from({ length: list.length }, () => list[Math.floor(rnd() * list.length)]).flatMap(cut), k);
      const boot = Array.from({ length: 400 }, () => (draw(pages('new')) / draw(pages('old')) - 1) * 100);
      const s = [mid(o) * F[i], mid(n) * F[i]], lim = i ? 18 : 14;
      const ok = s[1] <= lim || (s[0] > 16.7 && mid(each) <= 5);
      return `${mid(o).toFixed(1)} -> ${mid(n).toFixed(1)} (${mid(each) >= 0 ? '+' : ''}${mid(each).toFixed(0)}%; each ${each.map((x) => x.toFixed(0)).join(', ')}${noise.length ? `; noise ${noise.map((x) => x.toFixed(0)).join(', ')}` : ''}) scaled ${s.map((x) => x.toFixed(1)).join(' -> ')} ${ok ? 'ok' : 'OVER'} | all pages ${all('old').toFixed(1)} -> ${all('new').toFixed(1)} ${((all('new') / all('old') - 1) * 100).toFixed(0)}%, by chance ${q(boot, 0.05).toFixed(0)} to ${q(boot, 0.95).toFixed(0)}%`;
    });
    const worst = (which) => mid(pages(which).map((r) => Math.max(...cut(r)))), top = (which) => Math.max(...pages(which).flatMap(cut));
    console.log(`  ${name.padEnd(10)} middle ${row[0]}\n             1 in 20 ${row[1]}\n             longest, a usual page ${worst('old').toFixed(0)} -> ${worst('new').toFixed(0)}, of all ${top('old').toFixed(0)} -> ${top('new').toFixed(0)}`);
  }
}
