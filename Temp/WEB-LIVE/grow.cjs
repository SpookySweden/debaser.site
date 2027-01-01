/* A wide picture whose shelf grew after it was opened is the one with the large shelf from the start, cell for cell; and one that grew without taking its tiles along is not.
 * At GitHub: bash Temp/WEB-LIVE/grow.sh */
'use strict';
const path = require('node:path'); const { pictures } = require('./stills.cjs'); const [cloth, out] = process.argv.slice(2); const SECONDS = ['0', '8', '9.5:120'];
const swap = (file, from, to) => (name, text) => { if (name !== file) return text; if (!text.includes(from)) throw new Error(`no longer fits: ${from}`); return text.split(from).join(to); };
(async () => {
  const run = (name, change) => pictures(cloth, path.join(out, name), '600x323', ['compute'], SECONDS, 1.5, change);
  const [grew, whole, lost] = await Promise.all([run('grew'), run('whole', swap('cloth.worker', 'compute: 31 * 31', 'compute: 31 * 52')), run('lost', swap('cloth-compute', 'e.copyBufferToBuffer(old, 0, now, 0, this.held * TILE_BYTES);', ''))]);
  const off = (a, b) => Object.keys(a).map((k) => { let n = 0; for (let i = 0; i < a[k].w * a[k].h; i += 1) if ([0, 1, 2].some((c) => a[k].px[i * 4 + c] !== b[k].px[i * 4 + c])) n += 1; return n; });
  const same = off(whole, grew), fault = off(whole, lost); const ok = same.length === SECONDS.length && same.every((n) => n === 0), seen = fault.some((n) => n > 0);
  console.log(`${ok ? 'ok  ' : 'RED '} grown against large from the start: ${same.join(', ')} cells differ of ${600 * 323}`); console.log(`${seen ? 'ok  ' : 'FAIL'} the fault 'nothing taken along': ${fault.join(', ')} cells differ`); process.exit(ok && seen ? 0 : 1);
})().catch((e) => { console.log('FAIL', e.message); process.exit(1); });
