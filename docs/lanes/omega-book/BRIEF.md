# THE BOOK: a galaxy's suns are born and die for a reason, written down once (a cloud lane)

You have the public repo and nothing else. No database, no `.env`, no live site. This page is all you need; the code in it has been run.

## Goal
Today every sun of an OMEGA galaxy is there from the start, and which ones go out is a dice throw. You write **the book**: one pure function that, from a galaxy's gas and suns, gives a dated list of every
birth and death in it, each line naming the line that caused it. Then you make **a film** of it, for the site's owner to judge by eye. **Nothing on the site calls it yet**, and no page may change.

**The law:** gas falls together and becomes suns. Suns are born in crowds with great ones among them, and their light pushes the gas next door. A great sun ends in a blast, which pushes harder. Pushed gas makes the next suns.
**No outcome is a setting.** Never tune a number to get more explosions. How many there are follows from how many heavy suns were born.

## Start
1. Your own branch from the newest `origin/main`: `claude/omega-book-1222`. **Push it within 20 minutes and after every step. Never push `main`.**
2. `npm ci`. Read `CLAUDE.md`, `.claude/rules/core.md`, `docs/omega-files.md`, then `app/lib/backdrops/cyclical/`: `fated.ts` (the pattern: a dated list, the same for everyone), `field.ts`, `fate.ts`, and `patchRailsOf` in `rails.ts`.
3. The shape your result must also come in is NOT on main. Read it from the pushed branch: `git fetch origin claude/nebulae-1222-51aa97`, then
   `git show FETCH_HEAD:app/lib/backdrops/cyclical/sun-lives.ts` (`Lives`, `SunLife`). Read only: don't merge it and don't copy the file. Declare the same shape in yours.

## Build
**1. `app/lib/backdrops/cyclical/book.ts`**, new and pure: no clock, no `Math.random`, no DOM, inputs never written.
- `bookOf({ seed, suns, gas, from, tau, until })` gives `{ lines, ... }`; a line is `{ at, what: 'BORN' | 'FRONT' | 'BLAST' | 'SHELL', place, because }`. `because` is the number of an earlier line, or -1: it fell together by itself.
- `livesOf(book)` gives `Lives`: `from`, `to`, `of(k)` a list with one `{ born, dies }`, in shares of the cycle; `Infinity` if it outlives it.
- `birthMass(dealt)`: OMEGA deals masses 0.6 to 3.2 as `0.6 + 2.6 r^2`. So a sun's rank `r` can be read back, and gives the mass it was truly born with, in the mix measured in life. No sun is moved or changed.
- **How a sun ends follows from that one number** (sources below):

| Born with (Sun = 1) | Ends |
|---|---|
| under about 0.5 | not within the cycle: small, red, still alight |
| 0.5 to 8 | swells red, breathes off a shell (`SHELL`), leaves a white dwarf |
| over 8 | explodes (`BLAST`). About 7 in 1,000 born, soon after their birth |

- **Round at the door.** Places, gas and sums become whole numbers as they come in; from there only whole numbers. A chain magnifies tiny differences: with sums that differ in the thirteenth digit, as two browsers' can, 7 of 42 histories came out different. Rounded, none.
- Work it out in slices, a generator, as `great.ts` `searching` is, with the same answer whatever the slices.

The rule, as a draft that runs. Rewrite it properly in TypeScript with the repo's comment style; keep its behaviour. `nudge`, `door`, `push`, `lumpy`, `pair` and `first` are for the check's planted bugs:

```js
// THE RULE, as a draft that runs. Everything after THE DOOR is whole numbers.
export const STEPS = 1200; // steps in a cycle
export const RULE = { reach: 420, delay: 20, fade: 32, blast: 4000, light: 5000, thick: 120, first: 0.1, lumpy: 100, cause: 250, eaten: 0.11 };
/** The mass a sun is born with (Sun = 1), the mix as in life: its place in the dealt masses (0.6 + 2.6 r^2, so r is its rank, 0 to 1) read off the measured mix, 0.1 to 100. */
export function birthMass(dealt) {
  const r = Math.min(0.9999, Math.sqrt(Math.max(0, dealt - 0.6) / 2.6));
  const part = (a, b, p) => (b ** (1 - p) - a ** (1 - p)) / (1 - p);
  const low = part(0.1, 0.5, 1.3), all = low + 0.5 * part(0.5, 100, 2.3), want = r * all;
  return want <= low ? (0.1 ** -0.3 - 0.3 * want) ** (-1 / 0.3) : (0.5 ** -1.3 - 2.6 * (want - low)) ** (-1 / 1.3);
}
/** How long it shines, in steps: 'true' is life's own law at 100 billion years a cycle; 'root' stretches the short ones by the square root. */
export const lifeOf = (mass, lives) => Math.min(1e6, Math.max(1, Math.round((lives === 'true' ? 0.1 * mass ** -2.5 : 0.4 * mass ** -1.25) * STEPS)));
const draw = (k, salt) => { let x = Math.imul(k + 1, 0x9e3779b1) ^ salt; x = Math.imul(x ^ (x >>> 15), 0x85ebca6b); x ^= x >>> 13; x = Math.imul(x, 0xc2b2ae35); x ^= x >>> 16; return (x >>> 0) / 4294967296; };
/** suns: { x, y, z, mass, heat }; gas(sun) 0 to 1; from, tau, until: shares of the cycle. */
export function bookOf({ seed, suns, gas, from, tau, until }, { lives = 'root', nudge = 0, door = true, push = true, lumpy = RULE.lumpy, pair = true, first = RULE.first } = {}) {
  const n = suns.length, wob = (v) => v * (1 + (Math.random() - 0.5) * nudge), whole = door ? Math.round : (v) => v;
  // THE DOOR.
  const at = suns.map((s) => [whole(wob(s.x)), whole(wob(s.y)), whole(wob(s.z))]);
  const cold = suns.map((s) => whole(wob(gas(s) * 1000)));
  const ready = suns.map((_, k) => whole(wob((cold[k] + 80) * 1000 * lumpy ** (draw(k, seed) + draw(k, seed + 7) + draw(k, seed + 13) - 1.5) + draw(k, seed + 29) * 900)));
  const mass = suns.map((s) => birthMass(s.mass));
  const eaten = (k) => Math.round(RULE.eaten * Math.max(0.4, Math.min(1.8, (cold[k] / 400) * 0.6 / (0.04 + 0.96 * suns[k].heat ** 3))) * STEPS) + 1;
  const life = suns.map((s, k) => Math.max(lifeOf(mass[k], lives), pair && s.heat >= 0.7 && cold[k] >= 80 ? eaten(k) : 1));
  const s0 = Math.ceil(from * STEPS), s1 = Math.floor(until * STEPS), sum = [];
  for (let s = s0, t = 0; s < s1; s += 1) sum.push((t += whole(wob(1e6 * Math.exp((-(s / STEPS - from) / tau) / 1.5)))));
  // Who is near whom, and how hard one pushes the other (whole).
  const near = at.map((a, k) => at.flatMap((b, j) => { const d2 = j === k ? Infinity : (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2, R2 = RULE.reach ** 2; return d2 < R2 ? [[j, (R2 - d2) / R2]] : []; }));
  const born = new Int32Array(n).fill(-1), dies = new Int32Array(n).fill(2e9), pushed = new Float64Array(n), last = new Int32Array(n).fill(-1), lines = [];
  const press = (k, how, line) => { if (push) for (const [j, share] of near[k]) { pushed[j] += door ? Math.floor(how * share) : how * share; last[j] = line; } };
  let made = 0;
  for (let s = s0; s < s1; s += 1) {
    for (let k = 0; k < n; k += 1) {
      if (pushed[k] > 0) pushed[k] = door ? Math.floor((pushed[k] * (RULE.fade - 1)) / RULE.fade) : (pushed[k] * (RULE.fade - 1)) / RULE.fade;
      const birth = lines.birth?.[k];
      // Suns are born thousands together, great ones among them: in thick gas a birth pushes, the harder the more gas there is.
      if (born[k] >= 0 && born[k] + RULE.delay === s && cold[k] >= RULE.thick) { lines.push({ at: s, what: 'FRONT', place: k, because: birth }); press(k, (RULE.light * cold[k]) / 1000, lines.length - 1); }
      if (dies[k] === s) { const heavy = mass[k] >= 8; lines.push({ at: s, what: heavy ? 'BLAST' : 'SHELL', place: k, because: birth }); if (heavy) press(k, RULE.blast, lines.length - 1); }
    }
    const want = Math.floor(n * (first + ((1 - first) * sum[s - s0]) / sum[sum.length - 1]));
    while (made < want) {
      let best = -1, most = -1;
      for (let k = 0; k < n; k += 1) if (born[k] < 0) { const q = ready[k] * (1000 + pushed[k]); if (q > most) [most, best] = [q, k]; }
      born[best] = s; dies[best] = s + life[best]; made += 1;
      (lines.birth ??= {})[best] = lines.length;
      lines.push({ at: s, what: 'BORN', place: best, because: pushed[best] > RULE.cause ? last[best] : -1 });
    }
  }
  return { lines, born, dies, mass, cold };
}
```

**2. A real galaxy to try it on.** The site's code makes them. In a script (compile with `typescript` as `Temp/check-omega-fated.cjs` does), with `makeCycle, patchRailsOf, hash` from `rails.ts`, `placesOf, KIND_IDS, heartOf` from `places.ts`,
`buildGalaxy` from `structure.ts`, `fieldFor` from `field.ts`, `RADIUS` from `layout.ts`, `seeded` from `../starfieldplus/universe`:

```js
export function galaxies(n) {
  const c = makeCycle(0, n, { detail: 'low' }), rails = patchRailsOf(c), pl = placesOf(c);
  return { c, rails, pl };
}
export function galaxyOf(cy, patch, n) {
  const { rails, pl } = cy; const kind = KIND_IDS[pl.kind[patch]]; const seed = hash(1205, 12, 0, n, patch % 190, Math.floor(patch / 190));
  const g = buildGalaxy(seed, { kind, heart: heartOf(kind, seed) });
  const f = fieldFor(kind, seed, RADIUS[kind], 'young');
  const rnd = seeded(hash(1205, 77, n, patch)); const place = ['void','thread','knot'][pl.place[patch]];
  const tau = place === 'void' ? 0.12 + 0.08 * rnd() : 0.035 + 0.025 * rnd();
  return { kind, seed, suns: g.systems, gasAt: (s) => f.at(s.x, s.y, s.z).gas, ignite: rails.ignite[patch], swallow: rails.swallow[patch], tau, place };
}
```

Then `bookOf({ seed: g.seed, suns: g.suns, gas: g.gasAt, from: g.ignite, tau: g.tau, until: Math.min(g.swallow, 0.85) })`. `tau` (how fast it uses its gas) isn't kept for each galaxy yet, so the line above deals it: leave it an input.
Use cycle 420 and these places: **648** (the film: an ordinary spiral, alight from minute 17.6 to 43.8 of a 60-minute cycle), 37, 1259, 1870, 4925 (spirals), 3703, 5536 (old round giants), 3092, 4314, 6147 (dwarfs).

**3. The film: `scripts/omega-book-film.cjs`**, on the pattern of `scripts/omega-tide-film.cjs` (`gifenc` and `sharp` are in the package). Galaxy 648 from above, its whole life in about 30 seconds, 900 x 900, on near-black:
- **Dots only.** Gas as faint dots, thicker where there is more. A place not born yet with thick gas round it is a dark patch in them. A sun is a dot in its heat's colour, from `birthMass`: small red, white, blue for the great ones; bigger and redder over its last tenth.
- A `FRONT` is a thin dotted ring opening over about a minute of the cycle, blue. A `BLAST` is a white flash and a faster ring. A `SHELL` is a small ring that fades. A dead sun stays as a dim grey dot.
- A corner line: the minute, suns alight, blasts so far. No other words, no icons, no drawn pictures.
- Twice, side by side or as two files: `lives: 'true'` (a sun like ours shines 6 minutes of the 60) and `lives: 'root'` (short lives stretched, 24 minutes).
- And one still: the longest chain of causes in it, drawn as a dotted line from sun to sun with each one's minute.
**Look at your own film before you hand it in.** Can a stranger see one sun set off the next? If not, make that readable first: slower, fewer gas dots, brighter rings. Never by changing the law.

**4. The check: `Temp/check-omega-book.cjs`** with `--plants`, on the pattern of `Temp/check-omega-fated.cjs`. Over the ten galaxies above it holds:
1. the same book twice; the same in slices of any size; the same with every sum nudged by 1e-13;
2. every `because` is an earlier line, and no later in time; every chain followed back ends at -1;
3. births by each step are the budget's, no more and no less; no place is born twice; nothing after `until`;
4. what a sun ends as is what its birth mass says; `birthMass` never falls as the dealt mass rises, and over 100,000 dealt masses 0.6 to 0.8 in 100 are over 8;
5. a hot sun (heat 0.7 up) born in thick gas shines at least until its cloud is eaten;
6. in the five spirals, between a quarter and half of all births have a cause; in the giants, which have hardly any gas, under 1 in 10. (Ranges to notice a break by, not targets.)
**Plants, each seen red:** no rounding at the door (with the nudge); a cause that is later than its effect; births that ignore the budget; an end drawn by lot and not by mass; nothing pushes; the hot sun's rule off.

What the draft gave, to compare with (blasts and shells: stretched lives / true lives):

| Place | Kind | Blasts | Shells | Set off by a neighbour | Lines |
|---|---|---|---|---|---|
| 648 | spiral | 3 / 3 | 24 / 43 | 38% | 421 |
| 37 | spiral | 3 / 3 | 10 / 30 | 38% | 409 |
| 1259 | spiral | 1 / 1 | 11 / 38 | 38% | 431 |
| 4925 | spiral | 1 / 1 | 16 / 51 | 38% | 407 |
| 3703 | giant | 3 / 3 | 24 / 46 | 3% | 347 |
| 3092 | dwarf | 0 / 0 | 5 / 21 | 12% | 160 |

If your figures differ, find out why before going on: the galaxies are made by the same code, but `main` moves.

## Known and accepted
- The numbers in `RULE` are chosen: how far and how hard a push goes, how lumpy the gas is, 1 sun in 10 in the first falling together. Leave them. The film decides.
- The colours elsewhere on the site still come from a sun's dealt heat. Only the film uses `birthMass` for colour.
- The book doesn't spend gas yet, and knows no meetings of galaxies and no hole in the middle. Those come later. Don't add them.

## Proof, then stop
`npm run typecheck`, `npm run lint`, `node Temp/check-omega-book.cjs --plants`, and `npm run checks -- --names check-omega-fated.cjs,check-omega-field.cjs` to show you moved nothing. No page changes, so no pictures of the site.
Commit in small steps. Files you may touch: `app/lib/backdrops/cyclical/book.ts`, `scripts/omega-book-film.cjs`, `Temp/check-omega-book.cjs`, `Temp/book/` (the films and the still; `git add -f`). Need another? Say so in your report and leave it alone.
The repo is public: nothing private in a commit or a file, and no invented quotes from anybody.

**Report, about 12 lines:** the branch and its last commit; where the films are and what to look at in each; what the check holds and which plants you saw red; figures that differ from the table and why; how long one book takes on your machine; what you couldn't do. Then stop.

## Sources
How many explode: https://arxiv.org/abs/1010.2452 · Worlds round dying suns: https://arxiv.org/abs/2405.09399 · Hot suns' light setting off the next group: https://ui.adsabs.harvard.edu/abs/1977ApJ...214..725E/abstract ·
Suns setting off suns: https://ui.adsabs.harvard.edu/abs/1978ApJ...223..129G/abstract
