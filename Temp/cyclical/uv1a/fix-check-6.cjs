// Claim 4b: the oval's body is not drawn under its stamp (shapeAt's body = false): the oval's cells the stamp leaves dark (the core's
// cells aside) are not the body's edge or middle colour.
const fs = require('fs');
const f = require('path').join(__dirname, '..', '..', 'check-cyclical-uv1a.cjs');
let s = fs.readFileSync(f, 'utf8');
const rep = (a, b) => { if (s.split(a).length !== 2) throw new Error(a.slice(0, 70)); s = s.replace(a, () => b); };
rep(`  let litCells = 0;
  ST.stampAt = (pixels, w, h, cx, cy, stamp, cells, ink, young, part) => {
    if (Math.abs(cx - v.c.x[j]) > 1e-3 || Math.abs(cy - v.c.y[j]) > 1e-3) return real(pixels, w, h, cx, cy, stamp, cells, ink, young, part);
    const n = real(`, `  let litCells = 0;
  let litAt = new Set();
  ST.stampAt = (pixels, w, h, cx, cy, stamp, cells, ink, young, part) => {
    if (Math.abs(cx - v.c.x[j]) > 1e-3 || Math.abs(cy - v.c.y[j]) > 1e-3) return real(pixels, w, h, cx, cy, stamp, cells, ink, young, part);
    const before = pixels.slice();
    asked.length = 0;
    const n = real(`);
  rep(`    litCells += n;
    return n;
  };
  try {
    both(v.f, v.k.x, v.k.y, v.z);
  } finally {`, `    litCells = n;
    litAt = new Set();
    for (let i = 0; i < pixels.length; i += 1) if (pixels[i] !== before[i]) litAt.add(i);
    return n;
  };
  let now;
  try {
    now = both(v.f, v.k.x, v.k.y, v.z)[1];
  } finally {`);
rep(`  const kind = v.c.trait[j] & 3;
  ok(kind !== 1 || shifts.some((s) => s > 0), \`4. and a spiral is read older inside, its core and swell (shifts \${shifts})\`);`, `  const kind = v.c.trait[j] & 3;
  ok(kind !== 1 || shifts.some((s) => s > 0), \`4. and a spiral is read older inside, its core and swell (shifts \${shifts})\`);
  // Under the stamp, no body: the oval's unlit cells, the core's aside, are not its edge or middle colour.
  const c = v.c;
  const edge = rgbPx(c.colour[j]);
  const middle = rgbPx(E.mix(c.colour[j], E.pixel(255, 255, 255), S.SMUDGE.middle));
  const a = kind === 1 ? c.r[j] * S.longOf(c.zoom[j]) : c.r[j];
  const bb = kind === 1 ? c.r[j] * S.SMUDGE.flat : c.r[j];
  const angle = (((c.trait[j] >> 3) & 31) * Math.PI) / 32;
  const across = a >= 7 ? 3 : a >= 3.5 ? 2 : 1;
  const ix = Math.floor(c.x[j]) - ((across - 1) >> 1);
  const iy = Math.floor(c.y[j]) - ((across - 1) >> 1);
  let dark = 0;
  let bodyCells = 0;
  for (let y = 0; y < H; y += 1) {
    for (let x = 0; x < W; x += 1) {
      const dx = x + 0.5 - c.x[j];
      const dy = y + 0.5 - c.y[j];
      const u = (dx * Math.cos(angle) + dy * Math.sin(angle)) / a;
      const w2 = (dy * Math.cos(angle) - dx * Math.sin(angle)) / bb;
      if (u * u + w2 * w2 >= 0.95) continue;
      const i = y * W + x;
      if (litAt.has(i) || (x >= ix - 1 && x <= ix + across && y >= iy - 1 && y <= iy + across)) continue;
      dark += 1;
      const p = rgbOf(now, i);
      if (p === edge || p === middle) bodyCells += 1;
    }
  }
  say(\`under the stamp: \${dark} oval cells it leaves dark, \${bodyCells} of them the body's colour\`);
  ok(dark > 10 && bodyCells <= dark * 0.05, \`4. and no body under the stamp: of the \${dark} oval cells it leaves dark, \${bodyCells} are the body's colour\`);`);
rep(" *      here from the colour table, its burn and its light), and a spiral is read older inside (its core and swell);", " *      here from the colour table, its burn and its light), a spiral is read older inside (its core and swell), and the oval's\n *      body is not drawn under it (the cells it leaves dark are not the body's colours);");
fs.writeFileSync(f, s);
console.log('ok');
