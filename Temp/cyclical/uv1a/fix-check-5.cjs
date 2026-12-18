// The budget cut is half what the view's stamps cost (an eighth of SMUDGE.cells is more than many small stamps spend).
const fs = require('fs');
const f = require('path').join(__dirname, '..', '..', 'check-cyclical-uv1a.cjs');
let s = fs.readFileSync(f, 'utf8');
const rep = (a, b) => { if (s.split(a).length !== 2) throw new Error(a.slice(0, 70)); s = s.replace(a, () => b); };
rep(`  const full = (() => {
    both(F1, knot1.x, knot1.y, 40);
    return crowdNow().stamped;
  })();
  const cells = S.SMUDGE.cells;
  S.SMUDGE.cells = Math.round(cells / 8);`, `  let spent = 0;
  const full = (() => {
    both(F1, knot1.x, knot1.y, 40);
    const c = crowdNow();
    for (let q = 0; q < c.stamped; q += 1) {
      for (let j = 0; j < c.n; j += 1) {
        if (c.dot[j] !== c.stampedDots[q]) continue;
        const a = (c.trait[j] & 3) === 1 ? c.r[j] * S.longOf(c.zoom[j]) : c.r[j];
        spent += ST.costOf(a, c.stampedStamps[q].flat);
        break;
      }
    }
    return c.stamped;
  })();
  const cells = S.SMUDGE.cells;
  S.SMUDGE.cells = Math.max(1, Math.floor(spent / 2));`);
rep("  say(`budget: ${full} stamped at zoom 40, ${cut} with an eighth of the cells`);", "  say(`budget: ${full} stamped at zoom 40 (${Math.round(spent)} cells), ${cut} with half those cells to spend`);");
rep("`5. with the budget cut to an eighth fewer are stamped (${cut} of ${full})`", "`5. with the budget cut to half what they spend, fewer are stamped (${cut} of ${full})`");
rep(" *      the budget cut to an eighth fewer are stamped; none is under STAMPS.least cells;", " *      the budget cut to half what they spend fewer are stamped; none is under STAMPS.least cells;");
rep(` *   4. THE LIVE INK: a lone stamped galaxy's cells are its own ink's colours (four ages by three tones, worked out here from the
 *      colour table), and a spiral with fuel to spare shows older colours inside (its core and swell) than at its rim;`, ` *   4. THE LIVE INK: every cell a lone stamped galaxy's stamp lights gets the galaxy's own colour for its tone and age (worked out
 *      here from the colour table, its burn and its light), and a spiral is read older inside (its core and swell);`);
fs.writeFileSync(f, s);
console.log('ok');
