// THINGS FOLLOWED BY NAME through the heights: where each stands on the screen, how large, which level drew it, what that level says lies there, its ink and its ink as shown.
// node Temp/one-land/follow.cjs <folder> <things.json>      things: [{ name, pick: [frame, x, y] } or { name, at: [x,y,z] }, size in metres]
const { open, put, asker } = require('./lib.cjs'), fs = require('node:fs'), path = require('node:path'), D = open(process.argv[2]), ask = asker(process.argv[2]), T = JSON.parse(fs.readFileSync(process.argv[3])), sharp = require('sharp');
(async () => {
  const shown = await Promise.all(D.frames.map((f) => sharp(path.join(D.dir, `shown-${String(f.k).padStart(2, '0')}.png`)).removeAlpha().raw().toBuffer())), out = [];
  for (const t of T) {
    let u = t.at, h = 0; if (t.pick) { const [k, x, y] = t.pick, f = D.frames[k], c = Math.floor(y) * f.w + Math.floor(x); if (f.D[c] === 0) { console.log(t.name, 'picks the sky'); continue; } u = [f.U[c * 3], f.U[c * 3 + 1], f.U[c * 3 + 2]]; h = f.H[c]; }
    const rows = D.frames.map((f) => {
      // (The height it has there, as that picture draws it: a few turns.)
      let hh = h, p = put(f, u, hh); for (let n = 0; n < 4 && p; n += 1) { const c = (p.y | 0) * f.w + (p.x | 0); if (f.D[c] === 0) break; const l0 = f.level(c), s = ask(u, l0); if (!s) break; hh = s.h; p = put(f, u, Math.max(0, hh)); } if (!p) return { k: f.k, up: f.up, out: true };
      const c = (p.y | 0) * f.w + (p.x | 0); if (f.D[c] === 0) return { k: f.k, up: f.up, hidden: true }; const hid = f.D[c] < p.d * 0.94, g = p.d * f.e.cell, l = Math.max(f.level(c), 0), s = ask(u, l) ?? ask(u, l - 1); const m = [0, 0, 0], m2 = [0, 0, 0]; let n = 0; for (let b = -1; b <= 1; b += 1) for (let a = -1; a <= 1; a += 1) { const x = (p.x | 0) + a, y = (p.y | 0) + b; if (x < 0 || y < 0 || x >= f.w || y >= f.h) continue; const q = (y * f.w + x) * 3; n += 1; for (let i = 0; i < 3; i += 1) { m[i] += f.ink[q + i]; m2[i] += shown[f.k][q + i]; } }
      return { k: f.k, up: f.up, x: Math.round(p.x), y: Math.round(p.y), g, cells: t.size ? t.size / g : undefined, hid, level: l, kind: s?.kind, wood: s && Math.round((s.cover / 127) * 100), needle: s?.needle, slope: s && +s.slope.toFixed(2), h: s && Math.round(s.h), river: s?.river && { off: Math.round(s.river.off), wide: +(2 * s.river.half).toFixed(1), cellsWide: +((2 * s.river.half) / g).toFixed(2) }, ink: m.map((v) => Math.round(v / n)), seen: m2.map((v) => Math.round(v / n)) };
    });
    out.push({ name: t.name, u, size: t.size, rows }); console.log(`\n== ${t.name}  ${t.size ?? ''} m`); for (const r of rows) console.log(r.out ? `${r.k} ${(r.up / 1000).toPrecision(3)} km  out of the picture` : r.hidden ? `${r.k} sky` : `${r.k} ${(r.up / 1000).toPrecision(3)} km  (${r.x},${r.y})${r.hid ? ' HIDDEN' : ''} ${r.cells ? r.cells.toPrecision(3) + ' cells' : ''} l${r.level} ${r.kind}${r.wood ? ` wood ${r.wood}${r.needle ? 'n' : 'b'}` : ''} slope ${r.slope} h ${r.h} ${r.river ? `river ${r.river.off} m off, ${r.river.wide} m = ${r.river.cellsWide} c` : 'no river'} ink ${r.ink} seen ${r.seen}`);
  }
  fs.writeFileSync(path.join(D.dir, 'follow.json'), JSON.stringify(out));
})();
