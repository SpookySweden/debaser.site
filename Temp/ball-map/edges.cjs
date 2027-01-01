// HOW CRISP A PICTURE IS, as edges.py has it, without Python (GitHub's computers have no numpy): of the places where it changes, how many are done with it within one cell. `px`: three colours a cell, row by row.
// A run is four steps along a row or column whose ends differ by over 40 of 255 (the mean of three colours), nothing dark in it: an edge; crisp if one step holds over nine tenths of it. The mean of rows and columns, of 100.
function edges(px, w, h) {
  const part = (wide, tall, at) => { let on = 0, crisp = 0;
    const lit = (x, y) => { const o = at(x, y); return Math.max(px[o], px[o + 1], px[o + 2]) > 12; }, apart = (x, u, y) => { const a = at(x, y), b = at(u, y); return (Math.abs(px[a] - px[b]) + Math.abs(px[a + 1] - px[b + 1]) + Math.abs(px[a + 2] - px[b + 2])) / 3; };
    for (let y = 0; y < tall; y += 1) for (let x = 0; x + 4 < wide; x += 1) { if (apart(x, x + 4, y) <= 40) continue; let all = true, most = 0, sum = 0; for (let k = 0; k <= 4; k += 1) if (!lit(x + k, y)) all = false; if (!all) continue; for (let k = 0; k < 4; k += 1) { const d = apart(x + k, x + k + 1, y); sum += d; if (d > most) most = d; } on += 1; if (most / sum > 0.9) crisp += 1; }
    return (100 * crisp) / on; };
  return Math.round(5 * (part(w, h, (x, y) => (y * w + x) * 3) + part(h, w, (x, y) => (x * w + y) * 3))) / 10;
}
module.exports = { edges };
