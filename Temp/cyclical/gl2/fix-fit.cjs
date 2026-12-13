const fs = require('fs');
const f = 'Temp/cyclical/gl2/count.cjs';
let s = fs.readFileSync(f, 'utf8');
const r = (a, b) => { if (s.split(a).length !== 2) throw new Error(a.slice(0, 70)); s = s.replace(a, b); };
r(" * of 31 is not 465 collisions), the nearest free pairs matched first.",
  " * of 31 is not 465 collisions), the nearest free pairs matched first. It must FIT (section 12.1): it can end before either\n * galaxy is taken (eight minutes long; the four-minute form from THE TURN, f 0.6, which may begin until f 0.778); one that\n * cannot is the hole's own gathering, counted apart (`unfit`).");
r("const near = (d, span) =>", "const LONG = 8 / 60;\nconst SHORT = 4 / 60;\nconst fits = (start, takenAt) => start + (start >= 0.6 ? SHORT : LONG) <= takenAt;\nconst near = (d, span) =>");
r("        open.set(key, { i, j, start: f, tally, place: PLACE[Math.max(pl.place[i], pl.place[j])], major });",
  "        open.set(key, { i, j, start: f, tally, place: PLACE[Math.max(pl.place[i], pl.place[j])], major, fit: fits(f, Math.min(pr.swallow[i], pr.swallow[j])) });");
r("    const trueOnes = got[r].filter((m) => m.taken);", "    const trueOnes = got[r].filter((m) => m.taken && m.fit);");
r("    const t = { A: 0, B: 0, C: 0, flyby: got[r].length - trueOnes.length };", "    const t = { A: 0, B: 0, C: 0, flyby: got[r].filter((m) => !m.taken).length, unfit: got[r].filter((m) => m.taken && !m.fit).length };");
r("flybys (left reach with both live) ${mean('flyby')}.`);", "flybys (left reach with both live) ${mean('flyby')}; unfit (taken before it could end) ${mean('unfit')}.`);");
fs.writeFileSync(f, s);
console.log('ok');
