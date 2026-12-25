// What the small ball costs: node Temp/world-afar/time.cjs    milliseconds a picture on this machine, the middle one of 200 (one in twenty), at each size.
const L = require('./lib.cjs'), A = L.afar(), t = performance.now(), sheet = A.smallSheet(L.faces()); console.log('the sheet made in', (performance.now() - t).toFixed(0), 'ms');
const p = L.placeAt(0, 0), H = L.hour(p, { az: 330, high: 38 }), cells = new Uint32Array(600 * 323);
for (const r of [40, 30, 20, 10, 5, 2.5]) { const e = L.eyeOver(p, r, 600, 323), d = L.discOf(e, r, H.look.sun), all = []; for (let k = 0; k < 700; k += 1) { const s = performance.now(); A.drawAfar(cells, 600, 323, sheet, H.look, d); all.push(performance.now() - s); } const s = all.slice(500).sort((a, b) => a - b); console.log(String(r).padStart(4), 'cells:', s[100].toFixed(3), `(${s[190].toFixed(3)}) ms`); }
process.exit(0);
