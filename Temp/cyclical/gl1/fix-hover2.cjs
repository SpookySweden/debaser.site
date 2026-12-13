const fs = require('fs');
const f = 'scripts/drive-cyclical.cjs';
let s = fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n');
const r = (a, b) => { if (s.split(a).length !== 2) throw new Error(a.slice(0, 80)); s = s.replace(a, b); };
r(`    cells.sort((a, b) => b.light - a.light);
    const picked = [];`, `    cells.sort((a, b) => b.light - a.light);
    // Only where the page asks the sky (runtime.ts onBareBackground): the desk round the site window, or the page's body with it put away.
    const bare = new Set(await page.evaluate((points) => points.map(({ x, y }) => {
      const at = document.elementFromPoint(x, y);
      if (!(at instanceof Element) || at.closest('[data-site-window="frame"]') !== null) return false;
      return at.closest('[data-site-window="desk"]') !== null || at === document.body || at === document.documentElement;
    }), cells.slice(0, 4000).map(({ x, y }) => ({ x: x + 2, y: y + 2 }))).flatMap((ok, i) => (ok ? [i] : [])));
    const picked = [];`);
r(`    for (const c of cells) {
      if (picked.every`, `    for (const [i, c] of cells.slice(0, 4000).entries()) {
      if (!bare.has(i)) continue;
      if (picked.every`);
fs.writeFileSync(f, s.replace(/\n/g, '\r\n'));
console.log('ok');
