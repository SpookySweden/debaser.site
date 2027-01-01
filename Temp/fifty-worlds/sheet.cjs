// The fifty pictures to one sheet (ten across, five down, near-black, a small number and no name), and how alike they are. node Temp/fifty-worlds/sheet.cjs <folder of the pictures> <folder for the sheet>
const fs = require('node:fs'); const path = require('node:path'); const sharp = require('sharp');
const files = []; const walk = (d) => { for (const n of fs.readdirSync(d)) { const p = path.join(d, n); if (fs.statSync(p).isDirectory()) walk(p); else files.push(p); } }; walk(process.argv[2]);
const pick = (n, e) => files.find((f) => path.basename(f) === `w${String(n).padStart(2, '0')}.${e}`);
(async () => {
  const C = 10; const S = 240; const P = 208; const gap = 6; const W = C * (P + gap) + gap; const H = 5 * (P + gap + 16) + gap; const parts = []; const facts = []; let svg = `<svg width="${W}" height="${H}" xmlns="http://www.w3.org/2000/svg">`;
  for (let n = 0; n < 50; n += 1) {
    const f = pick(n, 'png'); if (!f) { console.log('missing', n); continue; } const j = JSON.parse(fs.readFileSync(pick(n, 'json'), 'utf8')); const { data } = await sharp(f).removeAlpha().raw().toBuffer({ resolveWithObject: true });
    // What one sees of it: its colours (in 5 x 5 x 5 boxes) and how light it is, in a grid of 6 x 6 over the ball.
    const hist = new Float64Array(125); const grid = new Float64Array(108); const many = new Float64Array(36); let on = 0; const lum = [];
    for (let i = 0; i < S * S; i += 1) { const [r, g, b] = [data[i * 3], data[i * 3 + 1], data[i * 3 + 2]]; if (r + g + b < 24) { data[i * 3] = 11; data[i * 3 + 1] = 13; data[i * 3 + 2] = 16; continue; } on += 1; hist[Math.min(4, Math.floor(r / 51.2)) * 25 + Math.min(4, Math.floor(g / 51.2)) * 5 + Math.min(4, Math.floor(b / 51.2))] += 1; const c = Math.floor((i % S) / 40) + Math.floor(Math.floor(i / S) / 40) * 6; grid[c * 3] += r; grid[c * 3 + 1] += g; grid[c * 3 + 2] += b; many[c] += 1; lum.push(0.3 * r + 0.6 * g + 0.1 * b); }
    for (let c = 0; c < 36; c += 1) for (let k = 0; k < 3; k += 1) grid[c * 3 + k] /= Math.max(1, many[c]); lum.sort((a, b) => a - b);
    facts.push({ n, kind: j.kind, light: j.light, air: j.air, hist: hist.map((v) => v / on), grid, on, span: lum[Math.floor(lum.length * 0.95)] - lum[Math.floor(lum.length * 0.05)] });
    const X = gap + (n % C) * (P + gap); const Y = gap + Math.floor(n / C) * (P + gap + 16); parts.push({ input: await sharp(data, { raw: { width: S, height: S, channels: 3 } }).extract({ left: 16, top: 16, width: P, height: P }).png().toBuffer(), left: X, top: Y }); svg += `<text x="${X + 4}" y="${Y + P + 13}" font-size="13" font-family="Consolas" fill="#8a8f98">${n + 1}</text>`;
  }
  await sharp({ create: { width: W, height: H, channels: 3, background: '#0b0d10' } }).composite([...parts, { input: Buffer.from(`${svg}</svg>`), left: 0, top: 0 }]).png().toFile(path.join(process.argv[3], 'FIFTY-WORLDS.png'));
  const apart = (a, b) => { let s = 0; for (let k = 0; k < 125; k += 1) s += Math.min(a.hist[k], b.hist[k]); let d = 0; for (let k = 0; k < 108; k += 1) d += Math.abs(a.grid[k] - b.grid[k]); return { colour: 1 - s, place: d / 108 }; };
  const kinds = {}; for (const f of facts) kinds[f.kind] = (kinds[f.kind] ?? 0) + 1; console.log('drawn', facts.length, JSON.stringify(kinds));
  // Twins: seven tenths of the colours the same, and the mean difference at a place under 18 of 255.
  const twin = facts.map(() => []); for (let a = 0; a < facts.length; a += 1) for (let b = 0; b < facts.length; b += 1) if (a !== b) { const d = apart(facts[a], facts[b]); if (d.colour < 0.3 && d.place < 18) twin[a].push(facts[b].n + 1); }
  console.log('worlds with a twin', twin.filter((t) => t.length).length, '· with five or more', twin.filter((t) => t.length >= 5).length); const seen = new Set(); const groups = []; for (let a = 0; a < facts.length; a += 1) { if (seen.has(a)) continue; const todo = [a]; const g = []; seen.add(a); while (todo.length) { const q = todo.pop(); g.push(facts[q].n + 1); for (const m of twin[q]) { const i = facts.findIndex((f) => f.n === m - 1); if (!seen.has(i)) { seen.add(i); todo.push(i); } } } groups.push(g); }
  groups.sort((a, b) => b.length - a.length); console.log('looks', groups.length, '·', groups.slice(0, 8).map((g) => `${g.length}: ${g.sort((x, y) => x - y).join(' ')} (${[...new Set(g.map((m) => facts.find((f) => f.n === m - 1).kind))].join(', ')})`).join(' | '));
  for (const k of Object.keys(kinds)) { const some = facts.filter((f) => f.kind === k); console.log(k, 'light', Math.min(...some.map((f) => f.light)).toFixed(2), 'to', Math.max(...some.map((f) => f.light)).toFixed(2), 'dark to light', Math.round(some.reduce((s, f) => s + f.span, 0) / some.length), ':', some.map((f) => f.n + 1).join(' ')); }
})();
