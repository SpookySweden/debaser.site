# ONE INK, ONE AIR: report

## What isn't right
- **At noon the two drawings, exactly as the bench draws them, are 12.0 steps apart in the middle, not under 10** (45.5 today). The map has woods and bare rock on the steep slopes; the bench's ground page has no trees and its valley was never told of those woods, so it lays straw there. Where the woods and rock are told to both, it is 8.1. The check holds both: under 10 with the woods told, under 13 without. That second bound is mine, not the brief's.
- **One ink alone was not enough.** With one table, one light and one air, but one ink for all meadow, noon stood at 21. What was left was not colour but place: straw on dry sunny slopes, sedge in hollows. So the map is told how wet each place is and mixes the meadow from the same shares. **On the site this asks one more number of the land** (wetness, every 12 m or so); without it the seam stays near 20.
- **Only the meadow's shares and the water are measured.** Marsh, dry scrub, woods, rock, moss, sand and snow say `measured: false`: they are what the kind means, for the bench's valley is one mild valley with no such land. All of it is one place.
- One cell in twenty is still 28 steps apart or more, with the woods told: the map's rivers are drawn wider, and there are more of them.
- **The planted "air equally thick at every height" doesn't make a jump** (0.93 steps; the bound is 2). It is caught by what else it does: from 400 km the land would be gone altogether. The check asks for both.
- The meadow's mean is its ink to within 2.5 steps, not exactly, under some suns: plants too near the water's lightness are moved aside, and an ink can't go over 255.
- Reeds and sedge are darker than on the ground's page today, or they would be as light as the water. In the 1.7 m picture the reeds are very dark.
- The 1.6 between water and what lives is a law for the inks as a whole. A single lit or shaded blade, or a shore in light and shade, can come closer.
- "Woods a clear step under grass" is 1.49 at the least here; the brief gives no number, so 1.4 in the check is mine.
- How much a meadow close by, with its tufts standing, differs from the same meadow far off in the ground's own page was not measured.
- The card's sums ran in the browser's software drawing, not on a graphics card.
- The straight purple strip in the 4 km pictures is the edge of the bench's land. In "no air" the shade is a guess (a third of the sky's light).

## The choice for the eye: `stills/three-inks.png`
Map above, ground below.
- **A** the ground goes to the map's ink: the freshest green, the meadow close by is loud.
- **B** half way. **My pick, and what the table gives until told otherwise.**
- **C** the map goes to the ground's: olive and quiet, darker woods and water.

The seam is alike in all three (12.3, 12.0, 11.5 as drawn), so it is only a matter of taste. It is one number, `WAY` in `one-ink.ts`.

## What was measured
Middle distance between the two drawings, cells of 8 x 8 from row 160, steps of 255, half way:

| | as drawn | woods told to both |
|---|---|---|
| today, noon | 45.5 | |
| one ink, one light, one air, meadow all alike, noon | 21.4 | |
| and the meadow by its wetness: noon | 12.0 | 8.1 |
| a low sun (9 degrees) | 6.6 | 5.2 |
| a red sun, noon | 7.2 | 5.1 |

- **A meadow is** 68 % grass, 18 % straw, 13 % sedge, 1 % reed. By wetness: under 0.2 it is four fifths straw, at 0.5 nine tenths grass, over 0.85 half sedge.
- **The light:** both drawings read one function (`lightOn`). With every plant one ink, light alone left 4.4 steps in the meadow.
- **Water** 1.62 from all that lives at the least, over 201 suns and all three choices.
- **Air:** from 400 km 16 % of the green is veiled; from 4 km, 7 km away, 12 %; along a valley floor 20 km long, about half. Going up a hundredth at a time, no step over 0.4. Against the sum done the long way, at most 0.5 steps off. Some 200 ns for one way on this machine.
- **The card's sums and the processor's** come from one text (`sums` in `one-air.ts`) and lie 0.001 steps apart.

## The air, what is from a source
The clean air's three numbers: Bucholtz 1995 (Applied Optics 34, 2765), his fitted formula; the blue one's constants were not seen in print here, only checked against the law of the wave's length (2 in 100 apart). Its height: the gas law. The low layer's 1.2 km: Elterman 1966, as used by Noll and others 2012. The short form of the sum: Ren and MacKenzie 2007, from memory, and checked here against the long sum. **Chosen by me:** how much damp there is (a clear day), dust and its height, both hues, and which `thick` is an air like ours (0.8).

## To run it
- `node Temp/check-one-ink.cjs --plants`: the four claims, each with its planted fault, all caught. Seven seconds; needs no bench, for the two drawings' looks are kept beside it (`Temp/one-ink/kept.bin.gz`).
- `Temp/one-ink/look-dump.cjs` writes the looks from the bench (`BENCH=` its folder; 90 seconds a run), `digest.cjs` gathers them, `stills.cjs` draws the sheets, `why.cjs` says what the rest is made of.
- `stills/`: `seam-today`, `three-inks`, `one-air` (five heights; an air like ours, thin, none), `both` (noon, low sun, red sun).

## Joining it, later
Nothing on the site reads the two files. The ground's page would take `inksFor(heat).matters` for its inks, `lightOn` for its light and `VEIL_FOR_CARD` for its haze; the map `inksFor(heat).kinds`, `meadowOf` with the land's wetness, the same light and `veil`. The ground's water needs to go over to the `FRESH` ink with distance: my drawing does it between 300 m and 3 km.
**The merge of main** had two conflicts git saw (`globe.ts`, `check-terrain-sun-air.cjs`) and two it didn't, which the types caught: `globe.ts` had lost the three numbers of the practice before a landing (put back as main has them), and `makeNetHelper` in `ground-net.ts` lacked main's two new fields (`hand: null, practice: undefined`). So these two files hold lines of mine, for the merge alone. Lint, types and the build pass, and so do the checks of the new ground, the soft landing and the sun in the air.
