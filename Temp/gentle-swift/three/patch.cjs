/* In a throwaway checkout: the proof's page, a word from the slide on which way it drew, and the sky's thread at four tenths of a ten-minute cycle whatever the hour. */
const fs = require('fs'), put = (f, a, b) => { const t = fs.readFileSync(f, 'utf8'); if (t.split(a).length !== 2) throw new Error(`${f}: ${a}`); fs.writeFileSync(f, t.replace(a, () => b)); }, D = 'app/lib/backdrops/cyclical/';
fs.mkdirSync('app/slide-proof', { recursive: true }); fs.writeFileSync('app/slide-proof/page.tsx', fs.readFileSync('keep3/page.txt', 'utf8').replace('//CORE//', () => fs.readFileSync('keep3/core.txt', 'utf8')));
for (const k of ['kernel', 'plain']) put(`${D}slide.ts`, `SLIDING.last = '${k}';`, `SLIDING.last = '${k}'; (globalThis as any).__slid = '${k}'; // eslint-disable-line`);
put(`${D}sim.ts`, 'CYCLICAL_CLOCK = { now: (): number => Date.now()', "CYCLICAL_CLOCK = { now: (): number => (typeof document === 'undefined' && typeof (globalThis as any).WorkerGlobalScope !== 'undefined' ? CYCLE_EPOCH + 505.4 * 600000 + performance.now() : Date.now())");
// Every slide the page or a thread of its own really draws is drawn both ways from one start, on copies, and compared there and then: whatever else a browser does otherwise from run to run, this can't be touched by it.
put(`${D}slide.ts`, '  if (SLIDING.kernel) {\n', `  const G = globalThis as any; // eslint-disable-line
  G.__both ??= { slides: 0, differ: 0, cells: 0, refused: 0 };
  if (SLIDING.kernel) {
    const [A, B] = [0, 1].map(() => ({ p: pixels.slice(), m: mark.slice(), n: no.slice() }));
    const a = byKernel(A.p, A.m, A.n, lit, laid, ways, part, share, seen);
${process.env.PLANT ? '    if (G.__both.slides % 50 === 7) A.p[A.p.length >> 1] ^= 1;\n' : ''}    SLIDING.kernel = false;
    const b = slideAll(B.p, B.m, B.n, lit, laid, ways, part, share, seen);
    SLIDING.kernel = true;
    G.__both.slides += 1;
    if (a < 0) G.__both.refused += 1;
    else { G.__both.cells += b; if (a !== b || A.p.some((v, i) => v !== B.p[i] || A.m[i] !== B.m[i])) G.__both.differ += 1; }
  }
  if (SLIDING.kernel) {
`);
console.log('patched');
