# LOOK BACK, steps 1 and 2: report

**The faint far galaxies behind OMEGA's map are seen as they were when their light set off, and say so when pointed at. One switch, `LOOK_BACK.on` in `app/lib/backdrops/look-back-key.ts`, off; `?lookback=1` in the address turns it on for one tab.**

## What one sees
- **In the picture, next to nothing.** Each is still one faint cell among a thousand other points of light. By the numbers, at 23:12 most of them are orange or gold where they were blue; by eye, two pictures side by side look alike. They stay faint on purpose: the outer universe is not to look close.
- **Rest the pointer on one:** `SEEN AS IT WAS 9.1 BILLION YEARS AGO`, and under it how old the universe was then. Only one whose own light is in the picture answers, never one behind a sun, a cloud or the day. The sky turns by itself (some 20 cells a second at a world, 5 out among the suns), so it is the galaxy that lay under the hand as it came to rest that answers, and goes on answering till the hand moves.
- **In the corner, at a star or a world:** `THE OLDEST LIGHT HERE SET OFF 12.3 BILLION YEARS AGO`. (The design said FAINTEST; it is the oldest that is counted.)
- **On the card WHAT IS REAL:** one line, that they are brighter than an eye would see them and each has a life lent by one on the map.

## How it works
| File, under `app/lib/backdrops/` | What it does |
|---|---|
| `cyclical/looking-back.ts` | the law: how big space was (`sizeAt`), when light set off (`thenOf`), how red it comes (`redOf`); and which specks there are, how far off, whose life each lives (`behindOf`) |
| `cyclical/nightmap.ts` | `withBehind`: the list the night sky draws; `behindUnder`: which one the pointer is at; `oldestLight` |
| `cyclical/light-words.ts` | the words, here and nowhere else |
| `seeing/looking.ts` `stretchedInk` | the red. The map's own ink, less what the stretching takes: a near one looks as it does on the map |
| `cyclical/sim.ts` `lifeInk` | the ink of a life at any moment, without a dot of the map: so it is the same at every DETAIL |

## Where it is not as designed
1. **1,220 directions, not 544.** Only 39 in 100 shine at 23:12, as the map's galaxies light late and a far one is seen earlier still. The first 36 in 100 of the night sky's own dice are used, so no speck moved and today's sky is as full as before.
2. **The sky does not fill in minutes 15 to 18.** It fills from 15:30 to 36:00, and till about 23:00 it is emptier than without the law.
3. `inkThen` is not handed out (it needs a dot, and dots go by DETAIL): `lifeInk` instead.

## Not right, or not known
- **One cannot tell a far galaxy from a faint star before pointing at it.** About one point of light in twenty is one; a star says nothing or gives its name.
- **At a world just come to, before any hand has turned the view, the sky sweeps by at 80 cells a second and more** (the view keeps to the day side): nobody can point then. One press of an arrow or one drag ends that. By the corner's line one meets the law there all the same.
- **From THE TURN (36:00) on, how many are there goes by the old rule**, not by the law: by the law the sky would blaze blue as the map goes dark. A question for the owner, not settled here. Those the old rule shows whose galaxy had not lit yet say nothing.
- The map's own galaxies are all still seen as they are this minute (step 3).
- They are lives lent, not places: one can't fly to them (step 5).
- The laptop is not measured.

## Proof
`Temp/check-omega-look-back.cjs` (`--plants`: sixteen faults, each caught). Benches in `Temp/look-back/`: `same.cjs` (off against main), `cost.cjs`, `page.cjs` (the page as served), `still.cjs`, `film.cjs`, `count.cjs`, `births.cjs`. PROOF_LINES
