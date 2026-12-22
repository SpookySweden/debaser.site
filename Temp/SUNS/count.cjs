/* How many suns live and die in an hour, by the way they end, at each minute: node Temp/SUNS/count.cjs [how many galaxies]. A law's outcome, never a setting. */
const { load } = require('../SPARKLE/kit.cjs');
const { galaxiesOf } = require('./galaxies.cjs');
const K = load();
const N = K.at('starfieldplus/sun-now');
const n = Number(process.argv[2] || 40);
// As life has them here: every so many of the web's galaxies, whatever kind they are, that light in time.
const all = galaxiesOf(K, (rails) => Array.from({ length: rails.n }, (_, i) => (37 + i * 433) % rails.n).filter((p) => rails.ignite[p] < 0.6 && Math.min(rails.swallow[p], 0.85) > rails.ignite[p] + 0.05).slice(0, n));
const minutes = [16, 18, 20, 22, 24, 26, 28, 30, 33, 36, 40, 45, 50];
const pad = (v, w = 7) => String(v).padStart(w);
for (const kind of ['spiral', 'giant', 'dwarf', 'all']) {
  const these = all.filter((g) => kind === 'all' || g.kind === kind);
  if (these.length === 0) continue;
  const suns = these.reduce((a, g) => a + g.input.suns.length, 0);
  const lines = (what, late = false) => these.reduce((a, g) => a + g.book.lines.filter((l) => l.what === what && Boolean(l.late) === late).length, 0);
  const per = (v) => (v / these.length).toFixed(2);
  console.log(`\n${kind.toUpperCase()}: ${these.length} galaxies, ${suns} suns. In the whole hour, to a galaxy: ${per(lines('BORN'))} born, ${per(lines('SHELL'))} die softly, ${per(lines('BLAST'))} great blasts, ${per(lines('BLAST', true))} late ones; galaxies with no blast at all: ${these.filter((g) => !g.book.lines.some((l) => l.what === 'BLAST')).length}`);
  console.log(' minute  galaxies  unborn  shining  swelling  embers    gone | standing now: shells  blasts | dying a minute: softly  great  late');
  for (const m of minutes) {
    const there = these.filter((g) => m / 60 < Math.min(g.fate.swallow, 0.85));
    if (there.length === 0) continue;
    const c = { unborn: 0, shining: 0, swelling: 0, ember: 0, gone: 0, shell: 0, blast: 0 };
    for (const g of there) g.input.suns.forEach((_, k) => { const s = N.sunNow(g.book, k, m / 60); c[s.state] += 1; if (s.shell >= 0) c[s.state === 'gone' ? 'blast' : 'shell'] += 1; });
    const round = (what, late) => there.reduce((a, g) => a + g.book.lines.filter((l) => l.what === what && Boolean(l.late) === late && Math.abs(l.at - m * 20) <= 20).length, 0) / 2 / there.length;
    const p = (v) => pad((v / there.length).toFixed(1), 8);
    console.log(`${pad(m)} ${pad(there.length, 9)}${p(c.unborn)}${p(c.shining)} ${p(c.swelling)} ${p(c.ember)}${p(c.gone)} | ${pad((c.shell / there.length).toFixed(2), 20)} ${pad((c.blast / there.length).toFixed(2))} | ${pad(round('SHELL', false).toFixed(2), 22)} ${pad(round('BLAST', false).toFixed(3), 6)} ${pad(round('BLAST', true).toFixed(3), 5)}`);
  }
}
