// M8a's line in docs/STATE.md, after M4's.
const fs = require('fs');
const F = 'docs/STATE.md';
const raw = fs.readFileSync(F, 'utf8'); const crlf = raw.includes('\r\n'); let s = raw.replace(/\r\n/g, '\n');
const a = 'plants Temp/cyclical/mutate-chart.cjs, mutate-chart-hookup.cjs.\n';
const b = a + "  GALAXY MEANING M8a THE WORDS (CYCLICAL, 2026-12-18): the chart in words, shown only while `CHART.on` (off as shipped: every word as before). A sun's hover reads `ORRO-7 · DIM SUN · 1 WORLD · 2 LANES AWAY · 6,400 LY` (lanes away from the visited sun over the whole chart, whatever the dial shows), `KESH · ANCHOR ...`, `HUB`, OFF THE LANES for an outlier or remote sun, `UNCHARTED SUN · NO LANE`, and only `UNCHARTED SUN` while you stand in the uncharted part; the corner's GALAXY line adds `171 CHARTED SUNS OF 200 BILLION · 7 ANCHORS` (the charted suns on show: it follows the sky dial, R12), its SYSTEM line `ON THE LEAD ARM'S TRUNK · 3 LANES TO KESH`, `OFF THE LANES · NEAREST LANE 4,100 LY` or `UNCHARTED · NO FIX`. `cyclical/chart-words.ts` (from the chart), `chart-lines.ts` (every word in one block, `CHART_WORDS`, for Luke to judge at M5a part 2; the corner's, for the page), wired in `dive.ts` `probeGalaxy` and `chartReadings`, said by `readout.ts` `whereLine`. Checks: check-cyclical-chart-words (a chart by hand, word for word; real galaxies dived into, off and on), check-cyclical-readout; plants Temp/cyclical/m8a/mutate-m8a.cjs.\n";
if (s.split(a).length !== 2) throw new Error('not once');
s = s.replace(a, () => b);
fs.writeFileSync(F, crlf ? s.replace(/\n/g, '\r\n') : s);
console.log('ok');
