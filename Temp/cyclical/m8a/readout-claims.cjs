// M8a: the corner's chart words in check-cyclical-readout's whereLine table (fixed readings; the anchor's name in chart-to's label).
const fs = require('fs');
const F = 'Temp/check-cyclical-readout.cjs';
const raw = fs.readFileSync(F, 'utf8'); const crlf = raw.includes('\r\n'); let s = raw.replace(/\r\n/g, '\n');
const a = "  // No line without its readings.\n  assert.equal(O.whereLine([]), null, 'no readings: no line');\n";
const b = a + [
  "  // GALAXY MEANING M8a: the chart's words, only when the galaxy sends its chart readings (only while CHART.on: check-cyclical-chart-words",
  "  // holds that), word for word; the nearest anchor's name rides on `chart-to`'s label.",
  "  {",
  "    const named = (pairs, name) => m(pairs).map((r) => (r.id === 'chart-to' ? { ...r, label: name } : r));",
  "    const sys = { scale: 2, kind: 1, 'heart-ly': 26_000, 'next-ly': 6_900 };",
  "    const chartLines = [",
  "      [m({ scale: 1, kind: 1, 'galaxy-ly': 100_000, 'heart-suns': 4e6, 'chart-suns': 171, 'chart-anchors': 7 }), 'SPIRAL · 100,000 LY ACROSS · HEART 4.0 MILLION SUNS · 171 CHARTED SUNS OF 200 BILLION · 7 ANCHORS'],",
  "      [m({ scale: 1, kind: 0, 'galaxy-ly': 32_000, 'heart-suns': 0, 'chart-suns': 0, 'chart-anchors': 0 }), 'DWARF · 32,000 LY ACROSS · NO HEART · 0 CHARTED SUNS OF 2 BILLION · NO ANCHORS'],",
  "      [m({ scale: 1, kind: 2, 'galaxy-ly': 138_000, 'heart-suns': 6e8, 'chart-suns': 1, 'chart-anchors': 1 }), 'GIANT · 140,000 LY ACROSS · HEART 600 MILLION SUNS · 1 CHARTED SUN OF 2 TRILLION · 1 ANCHOR'],",
  "      [named({ ...sys, 'chart-at': 0, 'chart-trunk': 0, 'chart-anchor': 0, 'chart-to': 3, 'chart-lane': -1 }, 'KESH'), \"26,000 LY FROM THE HEART · NEAREST SUN 6,900 LY · ON THE LEAD ARM'S TRUNK · 3 LANES TO KESH\"],",
  "      [named({ ...sys, 'chart-at': 0, 'chart-trunk': 2, 'chart-anchor': 0, 'chart-to': 1, 'chart-lane': -1 }, 'ORRO'), \"26,000 LY FROM THE HEART · NEAREST SUN 6,900 LY · ON THE THIRD ARM'S TRUNK · 1 LANE TO ORRO\"],",
  "      [named({ ...sys, 'chart-at': 0, 'chart-trunk': 0, 'chart-anchor': 1, 'chart-to': -1, 'chart-lane': -1 }, ''), '26,000 LY FROM THE HEART · NEAREST SUN 6,900 LY · AT AN ANCHOR'],",
  "      [named({ ...sys, 'chart-at': 1, 'chart-trunk': -1, 'chart-anchor': 0, 'chart-to': -1, 'chart-lane': 4_100 }, ''), '26,000 LY FROM THE HEART · NEAREST SUN 6,900 LY · OFF THE LANES · NEAREST LANE 4,100 LY'],",
  "      [named({ ...sys, 'chart-at': 2, 'chart-trunk': -1, 'chart-anchor': 0, 'chart-to': -1, 'chart-lane': -1 }, ''), 'UNCHARTED · NO FIX'],",
  "      [named({ scale: 3, kind: 1, 'sun-au': 1.3, 'heart-ly': 26_000, 'chart-at': 2 }, ''), '1.3 AU FROM ITS SUN · UNCHARTED · NO FIX'],",
  "    ];",
  "    for (const [readings, want] of chartLines) assert.equal(O.whereLine(readings), want, `M8a: the line for ${JSON.stringify(readings.map((r) => [r.id, r.value, r.label ?? '']))}`);",
  "    // And the component says it as it is.",
  "    world.meters = chartLines[3][0];",
  "    assert.ok(shown(Date.UTC(2026, 11, 18)).includes(esc(chartLines[3][1])), 'M8a: the corner shows the SYSTEM line with its chart words');",
  "    world.meters = [];",
  "  }",
  "",
].join('\n');
if (s.split(a).length !== 2) throw new Error('not once');
s = s.replace(a, () => b);
fs.writeFileSync(F, crlf ? s.replace(/\n/g, '\r\n') : s);
console.log('ok');
