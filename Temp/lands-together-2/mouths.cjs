// Every delta of some worlds laid out as the tiles have it at a height: does each river that comes to it reach the sea there?   node Temp/lands-together-2/mouths.cjs [--worlds desert:1,temperate:6] [--wides 0.012,0.006,0.003,0.0015] [--show] [--on rain,seas,deltas]
const B = require('./lib.cjs'); const args = process.argv.slice(2); const opt = (n, d) => { const i = args.indexOf(`--${n}`); return i < 0 ? d : args[i + 1]; };
/** A square of the ground about a delta, read by the one door with samples `wide` apart: 0 land, 1 sea (or any still water but a river's), 2 river; and which of it the delta built. */
function square(L, W, fan, wide, half = 0.09) {
  const n = 2 * Math.floor(half / wide) + 1, is = new Uint8Array(n * n), on = new Uint8Array(n * n), m = (n - 1) / 2; const { at } = fan;
  for (let y = 0; y < n; y += 1) for (let x = 0; x < n; x += 1) { const [u, v] = [(x - m) * wide, (y - m) * wide]; const q = B.unit([0, 1, 2].map((k) => at[k] + u * at[3 + k] + v * at[6 + k])); const l = L.DOOR.landAt(W.w, ...q, wide); is[y * n + x] = l.water === L.DOOR.WATER.none ? 0 : l.water === L.DOOR.WATER.river ? 2 : 1; on[y * n + x] = L.DELTAS.fanAt(W.w, ...q, wide) && L.DELTAS.FAN[0] > 0 ? 1 : 0; }
  return { n, is, on, wide };
}
/** The rivers in it, side by side or by corners: how many samples each has, on the delta and beyond, and whether it touches the sea or leaves the square. */
function rivers({ n, is, on }) {
  const seen = new Uint8Array(n * n), out = []; for (let s = 0; s < n * n; s += 1) { if (is[s] !== 2 || seen[s]) continue; const at = [s]; seen[s] = 1; const r = { many: 0, built: 0, old: 0, sea: 0, rim: 0 }; for (let k = 0; k < at.length; k += 1) { const i = at[k], x = i % n, y = (i - x) / n; r.many += 1; if (on[i]) r.built += 1; else r.old += 1; if (x === 0 || y === 0 || x === n - 1 || y === n - 1) { r.rim += 1; } for (let b = -1; b <= 1; b += 1) for (let a = -1; a <= 1; a += 1) { if (x + a < 0 || y + b < 0 || x + a >= n || y + b >= n) continue; const j = (y + b) * n + x + a; if (is[j] === 1) r.sea += 1; if (is[j] === 2 && !seen[j]) { seen[j] = 1; at.push(j); } } } out.push(r); }
  return out;
}
const show = ({ n, is, on }) => Array.from({ length: n }, (_, y) => Array.from({ length: n }, (_, x) => { const i = y * n + x; return is[i] === 2 ? 'R' : is[i] === 1 ? '~' : on[i] ? '+' : '.'; }).join('')).join('\n');
module.exports = { square, rivers, show };
if (require.main === module) {
  const L = B.open(opt('on', 'all')); for (const name of opt('worlds', 'desert:1,temperate:6').split(',')) { const W = B.world(L, name); for (const [k, fan] of W.w.deltas.fans.entries()) { B.grow(L, W.land, [...fan.at.subarray(0, 3)], 0.03, 1.6); for (const wide of opt('wides', '0.012,0.006,0.003,0.0015').split(',').map(Number)) { const s = square(L, W, fan, wide); const r = rivers(s).filter((v) => v.built > 0 || v.many > 3); console.log(`${name} delta ${k} (${fan.ends} arms), samples ${wide}: ${r.filter((v) => v.built > 0).length} rivers on it, ${r.filter((v) => v.built > 0 && v.sea === 0).length} of them short of the sea; most samples ${Math.max(0, ...r.map((v) => v.many))}`); if (args.includes('--show')) console.log(show(s)); } } }
}
