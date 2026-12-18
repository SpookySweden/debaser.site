// Is the single-thread bake of a world the same the second time (page-thread state: caches, scratch)? And with the rivers by helper?
const D = require('./drive.cjs');
(async () => {
  const kinds = ['temperate', 'desert', 'ice', 'volcanic', 'airless', 'ocean'];
  const worlds = D.worldsOf(kinds, 2).filter((w) => w.kind === 'volcanic');
  for (const w of worlds) {
    const [spot, away] = D.VIEWS[0];
    const a = await D.runView(w, spot, away, null);
    const b = await D.runView(w, spot, away, null);
    const c = await D.runView(D.freshOf(w), spot, away, null);
    console.log(w.key, 'single vs a FRESH world object:', D.diff(a, c).slice(0, 4));
    console.log(w.key, 'single vs single again:', D.diff(a, b).slice(0, 4), 'active rivers:', [...a.ts.seen.values()][0].tiles.rivers.active);
  }
  process.exit(0);
})();
