# THE NEW GROUND, piece E: the light of the hour, and three things about the land
**What he sees:** the ground hears its sun now. As it sinks the land reddens, its shadows go out with it, and what is left is the sky's own light; the river holds that light longest. Then a moon, and every hill has a lit side and a shadow again, by where the moon stands. Under two suns one hill has two colours, each with its own shadow. Under a red sun all of it is rose and wine, sky and sea too. By day, close to the ground, slopes step down in five tones, not three; the lake has bays; and the plain that lay in stripes of water is a plain with one river.

Look at: **`film-E.mp4`** (40 s, near-black round it: 28 s down one river from orbit to its bank, dusk, night, the moon up; 12 s under a red sun), **`hours-E.png`** (ten hours at one lake), `before-and-new-E.png` (D3 left, E right).

## Not met, not proved, first
1. **Two suns, and coming down at dusk, are over 13 for one picture in twenty.** Middle / one in twenty, ms, 384 x 216, E beside D3 in one run, both under the evening's sky. This machine wavers by about a millisecond from run to run, so read the small differences loosely.

| | E | D3 | more |
|---|---|---|---|
| green 1.012, by day | 7.5 / 9.5 | 7.8 / 10.6 | -0.3 / -1.1 |
| green 1.05 | 6.2 / 9.2 | 7.2 / 9.1 | -1.0 / 0.1 |
| green 2.2 | 5.6 / 6.7 | 4.3 / 6.4 | 1.3 / 0.3 |
| sand 1.012 | 4.7 / 6.6 | 4.5 / 6.5 | 0.2 / 0.1 |
| sand 1.5 | 4.8 / 6.5 | 5.0 / 8.4 | -0.2 / -1.9 |
| **coming down, by day** | 6.6 / **14.5** | 6.2 / 12.7 | 0.4 / 1.8 |
| sun 10 degrees up | 8.3 / 13.0 | 8.2 / 11.2 | 0.1 / 1.8 |
| sunset | 8.0 / 11.9 | 7.5 / 10.5 | 0.5 / 1.4 |
| night, no moon | 8.0 / 12.9 | 8.6 / 10.1 | -0.6 / 2.8 |
| full moon | 10.5 / 12.3 | 8.3 / 10.1 | 2.2 / 2.2 |
| **two suns** | 10.6 / **17.4** | 10.3 / 12.8 | 0.3 / 4.6 |
| **two suns, one low** | 10.3 / **15.0** | 9.9 / 12.1 | 0.4 / 2.9 |
| **coming down at dusk** | 9.2 / **20.4** (one of 52) | 7.2 / 15.2 | 2.0 / 5.2 |
| coming down by moonlight | 7.6 / 15.8 (one of 50) | 7.5 / 15.2 | 0.1 / 0.6 |

   Not timed on his laptop: please run `laptop.cjs`, and `hour-time.cjs` with `D_TREE`.
2. **The river can't be read at EVERY height of the sun, as E.md asks.** By day it is darker than open grass, by night lighter, so somewhere it has to pass through the grass's own lightness. Under our sun that is between about 10 degrees and 1 (told by hue alone there, 1.0 at worst); under an orange one 11 to 2, a hot one 5 to 1, a red one never. Once the sun is down: 1.54 at least.
3. **The evening's edges wander more between 0.3 and 0.05 radii** (2.4%, D3 1.4; limit 4). Low down they wander less than in D3 (2.6 and 3.2%, 3.7 and 4.4 before). I set the check's memory (`now.json`) to today's figures, so it now guards these.
4. **Not built** from FITS.md part 8: the sun mirrored in open water in two flat tones; the sheen a water seen flat has BY DAY; shade that leans to the sky's hue (it is still a little navy under a red sun). Clouds over the new ground by dusk were not looked at.
5. **From above 0.1 radii it is the night there was;** the hour comes in evenly from 0.1 down to 0.01. Worlds without air keep D3's hard light.

## To know before it goes on
- **With this ground's switch the new evening sky comes on over it** (`EVENING`, which waits for Luke by itself elsewhere). He liked the ten hours under that sky, and the ground's light is that sky's. If you want them apart it is one word in `globe.ts` (`hours`).
- **The day sky changes** under every sun that is not like ours, as FITS.md says; and today's blue is a touch bluer, for less of the world's own colour goes into it (0.12, not 0.2).
- **The stripes were not lakes** but small rivers, one to every cell of the water's grid, side by side down a smooth slope, each drawn three samples wide. Only water that has gathered itself shows now, and hollows less than 0.055 deep hold no lake. So these worlds have fewer brooks near the ground, and other lakes than in D3's film.

## Still wrong, in words
- White scraps of snow on the lake's far cliff, and a few white teeth by its right shore.
- At ten degrees the mountains' shadows lie on the lake as round dark patches, one of them ragged: D3's own shadows, plainer now that all else is calmer.
- The five tones are left out on sand worlds: against the dunes' own light they cut the plain into squares (seen, so taken out).
- Seen from orbit small river ends lie on the land as short blue strokes.
- After sunset, seen from a little up, the sun's disc still stands in the sky over dark land. That is E.md's "two heights", left as it says.

## How it works, in short
- `ground-hour.ts` is the law of E.md part 2, in numbers; `sun-hue.ts` what a sun's heat does to light and sky; FITS.md's table of twelve heats is in `ground-inks.ts`, water's lightness chosen for each sun. Nothing of the evening is made up: `through`, `sunlightAt`, `shadowBy`, `duskLand`, `duskSea` are called as they stand.
- **The moon needs no map of its own beside the sun's:** a tile has the sun's sides until its sun is down over all of it, then the moon's. Nobody sees them change, for a sun that low throws nothing any more and a moon's sides come in only from 3 degrees after sunset. A second sun has a second map, on the helper; never a third.
- Water asks the drawn sky at the corners of blocks of 8 x 4 cells, from the sky's own function, so there is no line across the river.
- `GROUND.hour`, `GROUND.bands`, `GROUND.shores`, each by itself. **`GROUND.on` is off.** No new library, no database, no artwork.

## Proved
- **`new-ground/hour-law.cjs`**, nine claims, each with its planted fault seen red: noon is noon (2.3% in red and green, 5.3% in blue) · no shadow without a light (none 3 degrees after sunset) · the moon's shadows strong (2.35 times; moved to the other side it changes 82% of the land) · nothing jumps (6 of 255 at most, exactly the limit) · the river once the sun is down (1.54) · two suns, two sides · the sky's hue · the table under 201 suns (1.62) · the plain (a column of the picture crosses 1.0 waters, with the fault 5.3).
  One plant differs from E.md: with `shadowBy` left out nothing shows 3 degrees after sunset, for the sun gives nothing then; so the claim also asks 3 degrees BEFORE it, and there it is seen.
- `helper.cjs`, with real threads: the helper's picture is the page's own, and now also by moonlight, under two suns and at dusk (at most 0.10% of the cells differ enough to be told). `browser.cjs`: a real browser draws it; looked at.
- `check-new-ground.cjs`, `great.cjs`, `inks.cjs`, `crumbs.cjs --prove`, `water.cjs`, `threads.cjs`, `night.cjs`: all pass, planted faults seen. In `water` and `threads` one fault each lay on a shore that has moved; those two are planted on the old shores now.
- **Switch off: the same sky as `main`** (7875b4df), cell for cell: 1,604 pictures in 27 scenes.
- **`npm run verify` in a fresh clone** of the pushed branch (fc6ab307): lint, tokens, types and build pass; after it only checks and this report changed. Built with the switch ON in that clone too. On this machine; GitHub's computers were not tried.
- The older checks that read the same files: `check-paper-land`, and the terrain's `evening-off` (with its plants), `two-suns`, `sun-air`, `night-light`, `dusk-sea`, `blue-noon`, `bake2`. In two of them the wording a fault is planted on was brought up to date.
- Every still of both sheets and twenty of the film's pictures looked at, not each of its 1,200.
