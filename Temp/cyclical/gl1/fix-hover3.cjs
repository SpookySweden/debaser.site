const fs = require('fs');
const f = 'scripts/drive-cyclical.cjs';
let s = fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n');
const start = s.indexOf('    // Only where the page asks the sky (runtime.ts onBareBackground)');
const end = s.indexOf('      if (picked.length >= 10) break;', start);
if (start < 0 || end < 0) throw new Error('find');
s = s.slice(0, start) + `    // Only where the page asks the sky (runtime.ts onBareBackground): the desk round the site window, or the page's body with
    // it put away. Asked a point at a time, of the brightest spaced ones.
    const bareAt = (x, y) => page.evaluate(([px, py]) => {
      const at = document.elementFromPoint(px, py);
      if (!(at instanceof Element) || at.closest('[data-site-window="frame"]') !== null) return false;
      return at.closest('[data-site-window="desk"]') !== null || at === document.body || at === document.documentElement;
    }, [x, y]);
    const picked = [];
    if (page.isClosed()) console.log('      (litSpots: the page is closed already)');
    for (const c of cells) {
      if (!picked.every((p) => Math.hypot(p.x - c.x, p.y - c.y) >= 60)) continue;
      if (await bareAt(c.x + 2, c.y + 2)) picked.push({ x: c.x + 2, y: c.y + 2 });
` + s.slice(end);
fs.writeFileSync(f, s.replace(/\n/g, '\r\n'));
console.log('ok');
