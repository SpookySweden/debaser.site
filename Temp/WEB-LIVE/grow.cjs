/* A wide picture whose shelf grew after it was opened is the one with the large shelf from the start, cell for cell; and one that grew without taking its tiles along is not.
 * At GitHub: bash Temp/WEB-LIVE/grow.sh */
'use strict';
const path = require('node:path'); const { pictures } = require('./stills.cjs'); const [cloth, out] = process.argv.slice(2); const SECONDS = ['0', '8', '9.5:120'];
const swap = (file, from, to) => (name, text) => { if (name !== file) return text; if (!text.includes(from)) throw new Error(`no longer fits: ${from}`); return text.split(from).join(to); };
(async () => {
  const run = (name, change) => pictures(cloth, path.join(out, name), '600x323', ['compute'], SECONDS, 1.5, change);
  const large = swap('cloth.worker', 'compute: 31 * 31', 'compute: 31 * 52');
  const [grew, whole, again, lost] = await Promise.all([run('grew'), run('whole', large), run('again', large), run('lost', swap('cloth-compute', 'e.copyBufferToBuffer(old, 0, now, 0, this.held * TILE_BYTES);', ''))]);
  // (The card adds the broad pieces up in whatever order they come, so that even the same picture made twice differs by a hair here and there: 'again' says how much.)
  const off = (a, b) => Object.keys(a).map((k) => { let n = 0, most = 0, far = 0; for (let i = 0; i < a[k].w * a[k].h; i += 1) { const d = Math.max(...[0, 1, 2].map((c) => Math.abs(a[k].px[i * 4 + c] - b[k].px[i * 4 + c]))); if (d) n += 1; if (d > 16) far += 1; most = Math.max(most, d); } return { n, far, most }; });
  const say = (r) => r.map((x) => `${x.n} (by over 16: ${x.far}, at most ${x.most})`).join(', ');
  const twice = off(whole, again), same = off(whole, grew), fault = off(whole, lost); const ok = same.length === SECONDS.length && same.every((x, i) => x.n <= 2 * twice[i].n + 20 && x.far <= 2 * twice[i].far + 2), seen = fault.some((x, i) => x.far > 2 * twice[i].far + 2);
  console.log(`     the same made twice: cells that differ of ${600 * 323}: ${say(twice)}`); console.log(`${ok ? 'ok  ' : 'RED '} grown against large from the start: ${say(same)}`); console.log(`${seen ? 'ok  ' : 'FAIL'} the fault 'nothing taken along': ${say(fault)}`); process.exit(ok && seen ? 0 : 1);
})().catch((e) => { console.log('FAIL', e.message); process.exit(1); });
