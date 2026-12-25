// Does the board's own check see what it should? node Temp/land-board/check.cjs <round there already> [<another>]      Draws two views of a round anew (nothing may differ), then plants faults and wants them seen.
const fs = require('node:fs'), path = require('node:path'), sharp = require('sharp'), V = require('./views.cjs'), B = require('./board.cjs'), M = require('./measure.cjs');
(async () => {
  const r = B.open(process.argv[2]), dir = path.join(B.KEPT, 'rounds', `${r.name}-again`), again = { ...r, dir }; fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true }); for (const f of [...V.VIEWS.map((v) => `${v.key}.png`), 'squares.json', 'rise.json']) fs.copyFileSync(path.join(r.dir, f), path.join(dir, f)); let bad = 0; const claim = (t, ok, more = '') => { console.log(ok ? 'holds ' : 'FAILS ', t, more); if (!ok) bad += 1; };
  const none = V.VIEWS.map((v) => v.key), pick = ['map', 'bank']; await Promise.all(pick.map((k) => B.part(again, `views:${none.indexOf(k)}`))); let d = await B.changed(r, again); claim('drawn twice, the same picture (map, bank)', pick.every((k) => d[k] === 0), JSON.stringify(pick.map((k) => d[k])));
  claim('nothing changed, nothing named: it passes', B.verdict(d, []).unnamed.length === 0);
  // Planted: one small patch of one view another colour (30 by 12 cells, 0.19 in 100).
  const f = path.join(dir, 'coast.png'), was = fs.readFileSync(f), patch = await sharp({ create: { width: 30, height: 12, channels: 3, background: '#808080' } }).png().toBuffer(); fs.writeFileSync(f, await sharp(was).composite([{ input: patch, left: 200, top: 250 }]).png().toBuffer()); d = await B.changed(r, again);
  claim('planted, a small patch in COAST unnamed: seen', B.verdict(d, []).unnamed.join() === 'coast', `${d.coast} in 100`); claim('the same, named: it passes', B.verdict(d, ['coast']).unnamed.length === 0); claim('another view named instead: seen', B.verdict(d, ['map']).unnamed.join() === 'coast'); claim('named but as it was: told', B.verdict(d, ['coast', 'map']).still.join() === 'map');
  // Planted: a blur. The numbers must see it.
  const m = path.join(r.dir, 'bank.png'), soft = path.join(dir, 'soft.png'); await sharp(m).blur(1.4).toFile(soft); const [a, b] = [await M.ofFile(m), await M.ofFile(soft)]; claim('planted, the bank blurred: fewer crisp edges', b.crisp < a.crisp / 2, `${a.crisp} -> ${b.crisp}`);
  fs.rmSync(dir, { recursive: true, force: true }); console.log(bad ? `${bad} FAIL` : 'ALL HOLD'); process.exitCode = bad ? 1 : 0;
})();
