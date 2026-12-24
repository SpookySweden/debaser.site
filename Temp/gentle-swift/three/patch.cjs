/* In a throwaway checkout: the proof's page, a word from the slide on which way it drew, and the sky's thread at four tenths of a ten-minute cycle whatever the hour. */
const fs = require('fs'), put = (f, a, b) => { const t = fs.readFileSync(f, 'utf8'); if (t.split(a).length !== 2) throw new Error(`${f}: ${a}`); fs.writeFileSync(f, t.replace(a, () => b)); }, D = 'app/lib/backdrops/cyclical/';
fs.mkdirSync('app/slide-proof', { recursive: true }); fs.writeFileSync('app/slide-proof/page.tsx', fs.readFileSync('keep3/page.txt', 'utf8').replace('//CORE//', () => fs.readFileSync('keep3/core.txt', 'utf8')));
for (const k of ['kernel', 'plain']) put(`${D}slide.ts`, `SLIDING.last = '${k}';`, `SLIDING.last = '${k}'; (globalThis as any).__slid = '${k}'; // eslint-disable-line`);
put(`${D}sim.ts`, 'CYCLICAL_CLOCK = { now: (): number => Date.now()', "CYCLICAL_CLOCK = { now: (): number => (typeof document === 'undefined' && typeof (globalThis as any).WorkerGlobalScope !== 'undefined' ? CYCLE_EPOCH + 505.4 * 600000 + performance.now() : Date.now())");
console.log('patched');
