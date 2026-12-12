// C7, THE SCARS (COSMOLOGY.md): applies the edit to rails.ts makeRipples. Run once, after C6 + C8's checks are done.
const fs = require('fs');
const f = 'app/lib/backdrops/cyclical/rails.ts';
let s = fs.readFileSync(f, 'utf8');
const nl = s.includes('\r\n') ? '\r\n' : '\n';
s = s.replace(/\r\n/g, '\n');
const rep = (a, b) => {
  if (s.split(a).length !== 2) throw new Error(`not once: ${a}`);
  s = s.replace(a, b);
};
rep(
  "/** The bump each black hole puts in the next cycle's ripples: height (in the ripples' own spread) and width. */",
  `/**
 * C7, THE SCARS (COSMOLOGY.md; his "each web grows along the last"): from cycle \`from\` on, the random part of a cycle's ripples
 * is its own fresh field and the fields of the \`ages - 1\` cycles before it, weighted \`keep ^ age\` (the same memory the holes and
 * the constants of nature have), set back to spread 1 before the one transform: each web shares about 0.6 of its pattern with
 * the last. \`from\` is the first hour of 2026-12-13 at the default hour's count (\`CYCLE_EPOCH\`), after it went live, so the web
 * people are in did not change under them (a reader with a shorter cycle has a higher count: theirs changes at their next load).
 */
export const SCARS = { from: 192, keep: 0.6, ages: 8 };

/** The bump each black hole puts in the next cycle's ripples: height (in the ripples' own spread) and width. */`,
);
rep(
  `  const random = seeded(hash(CYCLICAL_SEED, 4, u, n));
  for (let i = 0; i < count; i += 1) re[i] = gauss(random);
  fft2(re, im, GW, GH);`,
  `  const random = seeded(hash(CYCLICAL_SEED, 4, u, n));
  for (let i = 0; i < count; i += 1) re[i] = gauss(random);
  if (n >= SCARS.from) {
    // C7: the fields of the cycles before, each as it was made in its own cycle, fainter with age.
    let spread2 = 1;
    for (let age = 1; age < SCARS.ages; age += 1) {
      const weight = SCARS.keep ** age;
      const before = seeded(hash(CYCLICAL_SEED, 4, u, n - age));
      for (let i = 0; i < count; i += 1) re[i] += weight * gauss(before);
      spread2 += weight * weight;
    }
    const back = 1 / Math.sqrt(spread2);
    for (let i = 0; i < count; i += 1) re[i] *= back;
  }
  fft2(re, im, GW, GH);`,
);
fs.writeFileSync(f, s.replace(/\n/g, nl));
console.log('ok');
