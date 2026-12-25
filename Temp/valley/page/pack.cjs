// A valley as one row of bytes (as make.cjs keeps it) taken apart again, into memory all helpers can share where the browser has such.
const { FINE, WIDE } = require('../make.cjs');
module.exports = function unpack(buffer) {
  const Mem = typeof SharedArrayBuffer !== 'undefined' && self.crossOriginIsolated ? SharedArrayBuffer : ArrayBuffer, len = new DataView(buffer).getUint32(0, true), L = JSON.parse(new TextDecoder().decode(new Uint8Array(buffer, 4, len))); let at = 4 + len;
  const take = (type, count) => { const n = count * type.BYTES_PER_ELEMENT, m = new Mem(n); new Uint8Array(m).set(new Uint8Array(buffer, at, n)); at += n; return new type(m); }, f = FINE * FINE, n = WIDE * WIDE;
  for (const k of ['R', 'G', 'S', 'Z']) L[k] = take(Float32Array, f); for (const k of ['worn', 'wet', 'sun', 'snow', 'stuff']) L[k] = take(Uint8Array, f);
  L.wide = { Z: take(Float32Array, n) }; for (const k of ['soil', 'wet', 'sun', 'snow']) L.wide[k] = take(Uint8Array, n); L.rolled = Float64Array.from(L.rolled); return L;
};
