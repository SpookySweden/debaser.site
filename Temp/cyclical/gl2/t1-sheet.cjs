/*
 * The T1 "show me" sheet (GALAXY-LIFE 18.10 T1; Luke 2026-12-13: "show me"): which galaxy meetings would get the full show
 * (great: tails, flyable) under three rules, at minutes 22, 30, 36 and 43 of one cycle, side by side, with the counts.
 *   rows: BIG AND GASSY (the lighter at least a spiral, one of the two lit under 10 minutes) / ONE IN TEN, BY LOT /
 *         EVENED OUT BY THE CLOCK (the lot's total, the same number begun each minute). Every B (lit by the meeting) is
 *         great under all three.
 * Meetings from THE SECOND COUNT's finder (count2.cjs: reach 1, in at 1, out beyond 1.5, held for its own length, fits).
 * The positions are the web's own (comoving: the gaps as the web draws them, not yet spread by OUT AND BACK, GL6).
 * A simulation's picture made by code, not artwork (art.md: a simulated background).
 *   node Temp/cyclical/gl2/t1-sheet.cjs [--cycle 7]   (needs count2.cjs built: run count2.cjs once first)
 */
const path = require('path');
const fs = require('fs');

const ROOT = path.join(__dirname, '..', '..', '..');
const at = process.argv.indexOf('--cycle');
const CYCLE = at >= 0 ? Number(process.argv[at + 1]) : 7;
const OUT_PNG = 'I:/DEBASER/sessions/handovers/cyclical-t1-great-sheet.png';
const MINUTES = [22, 30, 36, 43];

const C2 = require('./count2.cjs');
const { rails, places, countCycle, great, N, W, H } = C2;
const cycle = rails.makeCycle(0, CYCLE, { detail: 'high' });
const pr = rails.patchRailsOf(cycle);
const pl = places.placesOf(cycle);
const lit = countCycle(cycle, [1]).meetings[0].done.filter((m) => m.tally !== 'C');

const lotOf = (m) => (((m.i * 73856093) ^ (m.j * 19349663) ^ (CYCLE * 83492791)) >>> 0) / 4294967296;
const minuteOf = (f) => Math.floor(f * 60 + 1e-9);
const rules = [
  { name: 'BIG AND GASSY', pick: new Set(lit.filter((m) => great(m, 10))) },
  { name: 'ONE IN TEN, BY LOT', pick: new Set(lit.filter((m) => m.tally === 'B' || lotOf(m) < 0.1)) },
];
{
  // The clock: the lot's total, spread evenly over the minutes that have meetings, the same number begun each minute.
  const total = rules[1].pick.size;
  const byMinute = new Map();
  for (const m of lit) {
    const k = minuteOf(m.start);
    if (!byMinute.has(k)) byMinute.set(k, []);
    byMinute.get(k).push(m);
  }
  const minutes = [...byMinute.keys()].sort((a, b) => a - b);
  const each = total / minutes.length;
  const pick = new Set();
  let owed = 0;
  for (const k of minutes) {
    owed += each;
    const list = byMinute.get(k).sort((a, b) => (a.tally === 'B' ? -1 : 0) - (b.tally === 'B' ? -1 : 0) || lotOf(a) - lotOf(b));
    const take = Math.min(list.length, Math.floor(owed));
    for (let q = 0; q < take; q += 1) pick.add(list[q]);
    owed -= take;
  }
  rules.push({ name: 'EVENED OUT BY THE CLOCK', pick });
}

const near = (d, span) => (d > span / 2 ? d - span : d < -span / 2 ? d + span : d);
const wrap = (v, span) => ((v % span) + span) % span;
const panels = [];
for (const rule of rules) {
  for (const minute of MINUTES) {
    const f = minute / 60;
    const P = rails.patchesAt(cycle, pr, f);
    const dots = [];
    for (let i = 0; i < N; i += 1) if (P.gone[i] === 0 && pr.ignite[i] <= f) dots.push(+(wrap(P.x[i], W) / W).toFixed(4), +(wrap(P.y[i], H) / H).toFixed(4), pl.kind[i]);
    const rings = [];
    let greatOn = 0;
    let quietOn = 0;
    for (const m of lit) {
      if (!(m.start <= f && m.start + m.length > f)) continue;
      const isGreat = rule.pick.has(m);
      if (isGreat) greatOn += 1;
      else quietOn += 1;
      const x = wrap(P.x[m.i] + near(P.x[m.j] - P.x[m.i], W) / 2, W) / W;
      const y = wrap(P.y[m.i] + near(P.y[m.j] - P.y[m.i], H) / 2, H) / H;
      rings.push(+x.toFixed(4), +y.toFixed(4), isGreat ? 1 : 0);
    }
    panels.push({ rule: rule.name, minute, dots, rings, greatOn, quietOn, lit: dots.length / 3, greatAll: rule.pick.size });
  }
}

const PW = 460;
const PH = Math.round((PW * H) / W);
const html = `<!doctype html><html><body style="margin:0;background:#0b0a09;color:#e8e2d6;font:13px monospace">
<canvas id="c"></canvas><script>
const panels = ${JSON.stringify(panels)};
const PW = ${PW}, PH = ${PH}, LEFT = 190, TOP = 64, GAP = 14, FOOT = 34;
const c = document.getElementById('c');
c.width = LEFT + ${MINUTES.length} * (PW + GAP);
c.height = TOP + 3 * (PH + FOOT + GAP) + 40;
const g = c.getContext('2d');
g.fillStyle = '#0b0a09'; g.fillRect(0, 0, c.width, c.height);
g.fillStyle = '#e8e2d6'; g.font = 'bold 16px monospace';
g.fillText('WHICH GALAXY MEETINGS GET THE FULL SHOW: cycle ${CYCLE}, one universe, three rules', 12, 24);
g.font = '12px monospace'; g.fillStyle = '#a89f90';
g.fillText('bright gold ring: a great collision (tails, flyable) under way;  dim blue ring: a quiet join (the two fold into one, no tails);  grey dots: lit galaxies (bigger = spiral, giant)', 12, 44);
${JSON.stringify(MINUTES)}.forEach((m, k) => { g.fillStyle = '#e8e2d6'; g.font = 'bold 14px monospace'; g.fillText('MINUTE ' + m + (m === 36 ? ' (the turn)' : m === 43 ? ' (the rush)' : ''), LEFT + k * (PW + GAP), TOP - 6); });
panels.forEach((p, n) => {
  const row = Math.floor(n / ${MINUTES.length}), col = n % ${MINUTES.length};
  const x0 = LEFT + col * (PW + GAP), y0 = TOP + row * (PH + FOOT + GAP);
  if (col === 0) {
    g.fillStyle = '#e8e2d6'; g.font = 'bold 13px monospace';
    const words = p.rule.split(' '); let line = '', y = y0 + 18;
    for (const w of words) { if ((line + w).length > 20) { g.fillText(line, 10, y); y += 16; line = ''; } line += w + ' '; }
    g.fillText(line, 10, y);
    g.font = '12px monospace'; g.fillStyle = '#a89f90'; g.fillText(p.greatAll + ' great this cycle', 10, y + 22);
  }
  g.fillStyle = '#15130f'; g.fillRect(x0, y0, PW, PH);
  for (let i = 0; i < p.dots.length; i += 3) { const s = p.dots[i + 2] === 0 ? 1 : p.dots[i + 2] === 1 ? 1.6 : 2.4; g.fillStyle = 'rgba(200,190,170,0.55)'; g.fillRect(x0 + p.dots[i] * PW - s / 2, y0 + p.dots[i + 1] * PH - s / 2, s, s); }
  for (let i = 0; i < p.rings.length; i += 3) {
    const great = p.rings[i + 2] === 1;
    g.strokeStyle = great ? '#ffc23a' : 'rgba(110,150,230,0.7)'; g.lineWidth = great ? 2 : 1;
    g.beginPath(); g.arc(x0 + p.rings[i] * PW, y0 + p.rings[i + 1] * PH, great ? 6 : 3.5, 0, Math.PI * 2); g.stroke();
  }
  g.fillStyle = '#ffc23a'; g.font = 'bold 13px monospace'; g.fillText(p.greatOn + ' great', x0, y0 + PH + 16);
  g.fillStyle = 'rgba(140,170,240,1)'; g.fillText(p.quietOn + ' quiet', x0 + 110, y0 + PH + 16);
  g.fillStyle = '#a89f90'; g.font = '12px monospace'; g.fillText(p.lit + ' lit galaxies', x0 + 220, y0 + PH + 16);
});
g.fillStyle = '#a89f90'; g.font = '12px monospace';
g.fillText('counts: meetings under way at that minute. Every meeting that lights its galaxies counts as great under all three rules. Positions are the web as drawn, before the spread (GL6).', 12, c.height - 14);
</script></body></html>`;
const htmlFile = path.join(ROOT, 'Temp', 'cyclical', 'gl2', 't1-sheet.html');
fs.writeFileSync(htmlFile, html);

(async () => {
  const { chromium } = require(path.join(ROOT, 'node_modules', 'playwright-core'));
  const { findChrome } = require(path.join(ROOT, 'scripts', 'browser.cjs'));
  const browser = await chromium.launch({ executablePath: findChrome(), headless: true, args: ['--no-first-run'] });
  const page = await browser.newPage({ viewport: { width: 2100, height: 1200 } });
  await page.goto(`file:///${htmlFile.replace(/\\/g, '/')}`);
  await page.locator('#c').screenshot({ path: OUT_PNG });
  await browser.close();
  for (const p of panels) console.log(`${p.rule.padEnd(24)} minute ${p.minute}: ${p.greatOn} great, ${p.quietOn} quiet, ${p.lit} lit (${p.greatAll} great this cycle)`);
  console.log(`written: ${OUT_PNG}`);
})();
