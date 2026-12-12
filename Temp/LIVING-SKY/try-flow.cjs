const hash = (i) => { let h = Math.imul(i | 0, 374761393) ^ 0x9e3779b9; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const noise = (x) => { const u = x / 60, i = Math.floor(u), f = u - i, s = f * f * (3 - 2 * f); return hash(i) + (hash(i + 1) - hash(i)) * s; };
const cells = 400, CELL = 20;
for (const wave of [500, 1000, 2000]) for (const spread of [0.3, 0.5, 0.7, 1]) {
  const key = (i) => { const u = (i * CELL) / wave + 40, a = Math.floor(u), q = u - a; return hash(a + 9000) + (hash(a + 9001) - hash(a + 9000)) * q * q * (3 - 2 * q); };
  const sw = [];
  for (let t = 0; t < 40; t += 0.5) {
    let m = 0, v = new Float64Array(cells);
    for (let i = 0; i < cells; i += 1) { const a = (((t / 40 + key(i) * spread) % 1) + 1) % 1, b = (a + 0.5) % 1; v[i] = (1 - Math.abs(1 - 2 * a)) * noise(i * CELL - a * 800) + (1 - Math.abs(1 - 2 * b)) * noise(i * CELL - b * 800); m += v[i]; }
    m /= cells; let s = 0; for (const q of v) s += (q - m) ** 2; sw.push(Math.sqrt(s / cells));
  }
  const mean = sw.reduce((a, b) => a + b) / sw.length;
  console.log(wave, spread, ((Math.max(...sw) - Math.min(...sw)) / mean * 100).toFixed(1) + '%');
}
